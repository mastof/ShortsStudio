// Editar pela referência: o usuário manda um ou mais vídeos de referência (arquivo ou link) e marca o que quer
// imitar (cortes/ritmo, legendas, zoom, transições, cor, SFX, música, textos, motion, b-roll). Este módulo mede o
// ESTILO da referência (nunca reaproveita o conteúdo dela) e devolve uma "receita de edição": operações que o
// editor aplica na linha do tempo do material do próprio usuário.
//
// Medição sem IA (ffmpeg + Node): cortes por mudança de cena, duração média dos planos, punch-ins e zoom lento,
// tipo de passagem nos cortes (flash, fade, borrão), cor (luz, contraste, saturação, temperatura), áudio
// (fala por minuto, pausas, música de fundo, sons nos cortes) e a transcrição pelo Whisper local.
// Com o Claude Code (assinatura) a IA também olha folhas de quadros para ler o estilo da legenda e dos textos.
// A receita sai de uma base calculada aqui e, se houver conexão de texto, é refinada pelo modelo.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import * as cortes from './cortes.mjs';
import * as projetos from './projetos.mjs';
import { RESPONDIDO, rodar } from './util.mjs';

const VERSAO_ANALISE = 5;          // muda quando a medição muda: invalida o cache em data/fontes/<id>/analise/
const LIMITE_S = 180;              // só os primeiros 3 min da referência são medidos
const FPS = 10, LW = 72, LH = 128; // quadros pequenos para medir (cor, cortes, zoom)

export const IMITAR = {
  cortes: 'Cortes e ritmo', legendas: 'Legendas', zoom: 'Zoom / punch-in', transicoes: 'Transições', cor: 'Cor / grade',
  sfx: 'Efeitos sonoros', musica: 'Música', textos: 'Textos na tela', motion: 'Motion graphics', broll: 'B-roll',
};
const LOOKS = ['vivido', 'cinema', 'quente', 'frio', 'sombrio', 'pb', 'retro'];
const MODELOS_LEGENDA = ['classico', 'karaoke', 'caixa', 'marca-texto', 'uma', 'pulo', 'neon', 'maquina', 'faixa', 'minimal', 'gradiente', 'cinema', 'sistema'];
const TRANSICOES = ['nenhuma', 'fade', 'pisca', 'flash', 'desfoca', 'zoom', 'zoomFora', 'soco', 'giro', 'rodopio', 'tremor', 'deslizaE', 'deslizaD', 'deslizaC', 'deslizaB', 'chicote', 'chicoteV', 'elastico', 'pulo', 'cortinaE', 'cortinaC', 'abre', 'iris', 'glitch', 'estica', 'queima'];

const arred = (v, c = 2) => Math.round(v * 10 ** c) / 10 ** c;
const limitar = (v, a, b) => Math.min(b, Math.max(a, v));
const mediana = (l) => { if (!l.length) return 0; const s = [...l].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
const percentil = (l, p) => { if (!l.length) return 0; const s = [...l].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(s.length * p))]; };

// ---------------------------------------------------------------- leitura crua com ffmpeg
function ffmpegBruto(args, limiteMs = 240000) {
  return new Promise((resolve, reject) => {
    const p = spawn('ffmpeg', args, { windowsHide: true });
    const partes = []; let erro = '';
    const relogio = setTimeout(() => { p.kill(); reject(new Error('O ffmpeg passou do tempo limite medindo a referência.')); }, limiteMs);
    p.stdout.on('data', (d) => partes.push(d));
    p.stderr.on('data', (d) => { erro = (erro + d).slice(-1500); });
    p.on('error', (e) => { clearTimeout(relogio); reject(e); });
    p.on('close', (c) => { clearTimeout(relogio); c === 0 ? resolve(Buffer.concat(partes)) : reject(new Error('O ffmpeg falhou: ' + erro.trim().split('\n').pop())); });
  });
}

// ---------------------------------------------------------------- vídeo
/** Quadros RGB pequenos a 10 por segundo. */
async function lerQuadros(arquivo, ate) {
  const buf = await ffmpegBruto(['-v', 'error', '-i', arquivo, '-t', String(ate), '-an', '-vf', `fps=${FPS},scale=${LW}:${LH}:flags=area,format=rgb24`, '-f', 'rawvideo', 'pipe:1']);
  const tam = LW * LH * 3, n = Math.floor(buf.length / tam), quadros = [];
  for (let i = 0; i < n; i++) {
    const rgb = buf.subarray(i * tam, (i + 1) * tam);
    const luma = new Float32Array(LW * LH), hist = new Float32Array(24);
    let sl = 0, sl2 = 0, ss = 0, sq = 0, borda = 0;
    for (let k = 0, j = 0; k < LW * LH; k++, j += 3) {
      const r = rgb[j], g = rgb[j + 1], b = rgb[j + 2];
      const y = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      luma[k] = y; sl += y; sl2 += y * y;
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      ss += mx ? (mx - mn) / mx : 0; sq += (r - b) / 255;
      hist[r >> 5]++; hist[8 + (g >> 5)]++; hist[16 + (b >> 5)]++;
    }
    for (let y = 1; y < LH; y++) for (let x = 1; x < LW; x++) { const k = y * LW + x; borda += Math.abs(luma[k] - luma[k - 1]) + Math.abs(luma[k] - luma[k - LW]); }
    const px = LW * LH;
    for (let h = 0; h < 24; h++) hist[h] /= px;
    const media = sl / px;
    quadros.push({ t: i / FPS, luma, hist, luz: media, contraste: Math.sqrt(Math.max(0, sl2 / px - media * media)), saturacao: ss / px, calor: sq / px, nitidez: borda / px });
  }
  return quadros;
}

const difHist = (a, b) => { let s = 0; for (let i = 0; i < 24; i++) s += Math.abs(a.hist[i] - b.hist[i]); return s / 6; }; // 0..1
const difLuma = (a, b) => { let s = 0; for (let i = 0; i < a.luma.length; i++) s += Math.abs(a.luma[i] - b.luma[i]); return s / a.luma.length; };

/** Erro entre B e A ampliado s vezes pelo centro (s > 1: B é um zoom de A). */
function erroEscala(A, B, s) {
  const cx = LW / 2, cy = LH / 2; let e = 0, n = 0;
  for (let y = 22; y < LH - 22; y += 2) for (let x = 12; x < LW - 12; x += 2) {
    const ax = Math.round(cx + (x - cx) / s), ay = Math.round(cy + (y - cy) / s);
    if (ax < 0 || ay < 0 || ax >= LW || ay >= LH) continue;
    e += Math.abs(B.luma[y * LW + x] - A.luma[ay * LW + ax]); n++;
  }
  return n ? e / n : 1;
}
function melhorEscala(A, B, escalas) {
  const e1 = erroEscala(A, B, 1); let melhor = { s: 1, e: e1 };
  for (const s of escalas) { if (s === 1) continue; const e = erroEscala(A, B, s); if (e < melhor.e) melhor = { s, e }; }
  return { ...melhor, e1, ganho: e1 > 0 ? 1 - melhor.e / e1 : 0 };
}

function medirVideo(quadros, duracao) {
  const cortes = [], punch = [], passagens = { flash: 0, fade: 0, borrao: 0, seco: 0 };
  const ESC_PUNCH = [0.8, 0.85, 0.9, 1.1, 1.15, 1.2, 1.25, 1.3, 1.4];
  for (let i = 1; i < quadros.length; i++) {
    const a = quadros[i - 1], b = quadros[i];
    const dh = difHist(a, b), dl = difLuma(a, b);
    if (dl < 0.06 && dh < 0.18) continue;
    const z = melhorEscala(a, b, ESC_PUNCH);
    if (z.s !== 1 && z.ganho > 0.35 && dh < 0.3) { punch.push({ t: arred(b.t), escala: arred(z.s) }); continue; } // mesmo plano, enquadramento mudou de uma vez
    if (dh > 0.33 || (dl > 0.16 && dh > 0.2)) {
      if (cortes.length && b.t - cortes.at(-1) < 0.25) continue;
      cortes.push(arred(b.t));
      // como foi a passagem: clarão, escurecida ou borrão (chicote/desfoque) nos quadros vizinhos
      const viz = quadros.slice(Math.max(0, i - 2), Math.min(quadros.length, i + 2));
      const nitMedia = mediana(quadros.slice(Math.max(0, i - 15), i + 15).map((q) => q.nitidez)) || 1;
      if (viz.some((q) => q.luz > 0.85)) passagens.flash++;
      else if (viz.some((q) => q.luz < 0.06) && Math.max(a.luz, b.luz) > 0.15) passagens.fade++;
      else if (viz.some((q) => q.nitidez < nitMedia * 0.45)) passagens.borrao++;
      else passagens.seco++;
    }
  }
  // planos e zoom lento (compara o começo do plano com 1 s depois)
  const limites = [0, ...cortes, duracao];
  const planos = []; let zoomLento = 0, planosMedidos = 0;
  for (let i = 0; i < limites.length - 1; i++) {
    const a = limites[i], b = limites[i + 1]; planos.push(b - a);
    if (b - a < 1.3) continue;
    const qa = quadros[Math.round(a * FPS) + 1], qb = quadros[Math.round((a + 1) * FPS) + 1];
    if (!qa || !qb) continue;
    planosMedidos++;
    const z = melhorEscala(qa, qb, [0.94, 0.96, 0.98, 1.02, 1.04, 1.06, 1.08]);
    if (z.s > 1 && z.ganho > 0.12) zoomLento++;
  }
  const passagensTotal = Math.max(1, cortes.length);
  return {
    cortes, planoMedio: arred(planos.length ? planos.reduce((s, x) => s + x, 0) / planos.length : duracao), planoMediana: arred(mediana(planos)),
    cortesPorMinuto: arred(cortes.length / (duracao / 60), 1),
    punchIns: punch.slice(0, 60), punchPorMinuto: arred(punch.length / (duracao / 60), 1), escalaPunch: arred(mediana(punch.map((p) => Math.max(p.escala, 1 / p.escala))) || 1.15),
    zoomLento: planosMedidos ? arred(zoomLento / planosMedidos) : 0,
    passagens: Object.fromEntries(Object.entries(passagens).map(([k, v]) => [k, arred(v / passagensTotal)])),
    energia: arred(mediana(quadros.slice(1).map((q, i) => difLuma(quadros[i], q))) * 100, 1),
  };
}

function medirCor(quadros) {
  const m = (k) => arred(quadros.reduce((s, q) => s + q[k], 0) / Math.max(1, quadros.length), 3);
  return { luz: m('luz'), contraste: m('contraste'), saturacao: m('saturacao'), calor: m('calor') };
}

// ---------------------------------------------------------------- áudio
async function medirAudio(arquivo, ate, palavras) {
  const buf = await ffmpegBruto(['-v', 'error', '-i', arquivo, '-t', String(ate), '-vn', '-ac', '1', '-ar', '16000', '-f', 's16le', 'pipe:1']);
  const n = Math.floor(buf.length / 2), jan = 320; // 20 ms
  const db = [];
  for (let i = 0; i + jan <= n; i += jan) {
    let s = 0; for (let k = 0; k < jan; k++) { const v = buf.readInt16LE((i + k) * 2) / 32768; s += v * v; }
    db.push(10 * Math.log10(s / jan + 1e-10));
  }
  const tDe = (i) => i * 0.02;
  // fala x silêncio pelas palavras do Whisper
  const fala = new Uint8Array(db.length);
  for (const w of palavras) for (let i = Math.floor(w.s / 0.02); i < Math.min(db.length, Math.ceil(w.e / 0.02)); i++) fala[i] = 1;
  const nivelFala = mediana(db.filter((_, i) => fala[i]));
  const lacunas = db.filter((_, i) => !fala[i] && tDe(i) > 0.3 && tDe(i) < tDe(db.length) - 0.3);
  const fundo = lacunas.length > 25 ? percentil(lacunas, 0.5) : percentil(db, 0.1);
  // pancadas curtas (SFX): sobe 10 dB acima dos 120 ms anteriores e passa de -32 dB, FORA das palavras
  // (o começo de cada sílaba também é uma subida brusca e não é efeito sonoro)
  const dentroDaFala = (t) => palavras.some((w) => t >= w.s - 0.12 && t <= w.e);
  const pancadas = [];
  for (let i = 6; i < db.length; i++) {
    const antes = db.slice(i - 6, i).reduce((s, x) => s + x, 0) / 6;
    if (db[i] - antes > 10 && db[i] > -32 && (!pancadas.length || tDe(i) - pancadas.at(-1) > 0.25) && !dentroDaFala(tDe(i))) pancadas.push(arred(tDe(i)));
  }
  return { nivelFala: arred(nivelFala, 1), fundo: arred(fundo, 1), pancadas };
}

function medirFala(palavras, duracao) {
  if (!palavras.length) return { temFala: false };
  let pausas = 0, pausaTotal = 0;
  for (let i = 1; i < palavras.length; i++) { const g = palavras[i].s - palavras[i - 1].e; if (g > 0.45) { pausas++; pausaTotal += g; } }
  const falado = palavras.at(-1).e - palavras[0].s;
  return { temFala: true, palavrasPorMinuto: Math.round(palavras.length / (Math.max(1, falado) / 60)), pausasPorMinuto: arred(pausas / (duracao / 60), 1), pausaMedia: arred(pausas ? pausaTotal / pausas : 0), comecaEm: arred(palavras[0].s) };
}

// ---------------------------------------------------------------- folhas de quadros (para a tela e para a IA olhar)
async function folhas(arquivo, duracao, cortesT, pasta) {
  const tempos = [0.4];
  for (const c of cortesT) { if (tempos.length >= 8) break; if (c + 0.2 < duracao && c - tempos.at(-1) > 0.8) tempos.push(c + 0.2); }
  for (let k = 1; tempos.length < 12; k++) { const t = (duracao * k) / 13; if (tempos.every((x) => Math.abs(x - t) > 0.6)) tempos.push(t); if (k > 40) break; }
  tempos.sort((a, b) => a - b);
  const q = [];
  for (const [i, t] of tempos.slice(0, 12).entries()) {
    const saida = path.join(pasta, `q${String(i + 1).padStart(2, '0')}.jpg`);
    const r = await rodar('ffmpeg', ['-y', '-v', 'error', '-ss', t.toFixed(2), '-i', arquivo, '-frames:v', '1', '-vf', 'scale=540:-2', '-q:v', '4', saida], { limiteMs: 60000 });
    if (r.codigo === 0) q.push({ t: arred(t, 1), arquivo: path.basename(saida) });
  }
  if (!q.length) return { quadros: [], folha: null };
  // folha 4x3 com tudo, em tamanho de miniatura
  const folha = path.join(pasta, 'folha.jpg');
  await rodar('ffmpeg', ['-y', '-v', 'error', '-framerate', '1', '-start_number', '1', '-i', path.join(pasta, 'q%02d.jpg'), '-vf', 'scale=270:480:force_original_aspect_ratio=decrease,pad=270:480:(ow-iw)/2:(oh-ih)/2:color=black,tile=4x3:padding=4:color=white', '-frames:v', '1', '-q:v', '4', folha], { limiteMs: 60000 });
  return { quadros: q, folha: fs.existsSync(folha) ? 'folha.jpg' : null };
}

// ---------------------------------------------------------------- análise completa de uma referência
async function pastaAnalise(fonteId) {
  const f = await cortes.lerFonte(fonteId);
  const pasta = path.join(path.dirname(f.caminho), 'analise');
  await fsp.mkdir(pasta, { recursive: true });
  return { f, pasta };
}

export async function analisarReferencia(fonteId, { log = () => {}, P, comVisao, cfgClaude, modeloVisao } = {}) {
  const { f, pasta } = await pastaAnalise(fonteId);
  const arqCache = path.join(pasta, 'analise.json');
  let a = null;
  try { a = JSON.parse(await fsp.readFile(arqCache, 'utf8')); if (a.versao !== VERSAO_ANALISE) a = null; } catch { /* mede de novo */ }
  const ate = Math.min(LIMITE_S, f.duracao || LIMITE_S);
  if (!a) {
    log(`Medindo "${f.nome}" (${Math.round(ate)} s): cortes, zoom e cor…`);
    const quadros = await lerQuadros(f.caminho, ate);
    if (quadros.length < 5) throw new Error('Não consegui ler os quadros da referência.');
    const video = medirVideo(quadros, ate);
    const cor = medirCor(quadros);
    let palavras = [];
    if (f.temAudio && P?.tempos) {
      log('Ouvindo a referência com o Whisper (ritmo da fala)…');
      try { palavras = (await P.tempos({ audio: f.caminho, idioma: 'pt', timeout: 15 * 60000 })).palavras.filter((w) => w.s < ate); } catch (e) { log('Sem transcrição: ' + e.message); }
    }
    let audio = null;
    if (f.temAudio) { log('Medindo o áudio: música de fundo e efeitos…'); audio = await medirAudio(f.caminho, ate, palavras); }
    const fala = medirFala(palavras, ate);
    if (audio) {
      audio.musica = (audio.fundo > -42 && (!fala.temFala || audio.fundo > audio.nivelFala - 26)) || (!fala.temFala && audio.nivelFala > -35);
      const perto = audio.pancadas.filter((p) => video.cortes.some((c) => Math.abs(c - p) < 0.2)).length;
      audio.sfxNosCortes = video.cortes.length ? arred(perto / video.cortes.length) : 0;
      audio.sfxPorMinuto = arred(audio.pancadas.length / (ate / 60), 1);
      audio.pancadas = audio.pancadas.slice(0, 80);
    }
    log('Separando quadros para olhar o estilo…');
    const fl = await folhas(f.caminho, ate, video.cortes, pasta);
    a = { versao: VERSAO_ANALISE, fonte: fonteId, nome: f.nome, origem: f.origem, duracao: arred(f.duracao), medida: arred(ate), largura: f.largura, altura: f.altura, video, cor, audio, fala, quadros: fl.quadros, folha: fl.folha, visao: null };
    await fsp.writeFile(arqCache, JSON.stringify(a, null, 1));
  } else log(`"${f.nome}": medição já feita antes (reaproveitada).`);

  if (comVisao && !a.visao && a.quadros.length) {
    log('O Claude está olhando os quadros da referência (legenda, textos, motion)…');
    try {
      const { verImagensClaude } = await import('./provedores/agente.mjs');
      const lista = a.quadros.map((q) => `${q.arquivo} (em ${q.t}s)`).join(', ');
      const txt = await verImagensClaude({
        pasta, cfg: cfgClaude, modelo: modeloVisao || 'sonnet',
        mensagem: [
          `Nesta pasta há quadros de um vídeo curto (Short) de referência: ${lista}. Use a ferramenta Read para abrir CADA um (são imagens).`,
          'Descreva só o ESTILO DE EDIÇÃO (forma), sem copiar o conteúdo: não transcreva falas, nomes nem textos longos da referência.',
          'Responda SÓ com JSON, em português do Brasil, neste formato:',
          JSON.stringify({
            legenda: { tem: true, posicao: 'baixo|meio|topo', palavrasPorVez: 2, caixaAlta: true, fonte: 'grossa|arredondada|serifada|fina|monoespacada', cor: '#ffffff', corDestaque: '#ffd60a', fundo: 'nenhum|caixa na palavra|faixa escura|marca-texto', contorno: true, animacao: 'pop|cresce|aparece|nenhuma', modeloParecido: MODELOS_LEGENDA.join('|') },
            textos: [{ tipo: 'titulo|pergunta|numero|faixa|rotulo|emoji|seta', posicao: 'topo|meio|baixo', momento: 'abertura|meio|fim|varios', exemploDeForma: 'ex.: 3 palavras em caixa alta amarela' }],
            motion: ['descrições curtas de motion graphics vistos (ex.: emoji que pula, seta animada, contador, caixa de destaque, tela dividida, moldura)'],
            broll: { usa: false, tipo: 'acervo|capturas de tela|imagens|nenhum', frequencia: 'pouco|medio|muito' },
            cor: { look: LOOKS.join('|') + '|natural', descricao: 'curta' },
            enquadramento: 'ex.: rosto em close, plano médio, tela cheia de imagens',
            resumo: '2 frases sobre o estilo de edição',
          }),
        ].join('\n'),
      });
      const ini = txt.indexOf('{'), fim = txt.lastIndexOf('}');
      a.visao = JSON.parse(txt.slice(ini, fim + 1));
      await fsp.writeFile(arqCache, JSON.stringify(a, null, 1));
    } catch (e) { log('A IA não conseguiu olhar os quadros: ' + e.message); }
  }
  return a;
}

/** Resumo em português que a tela mostra e o modelo lê. */
export function resumoAnalise(a) {
  const v = a.video, l = [];
  l.push(`"${a.nome}": ${a.medida} s medidos, ${a.largura}x${a.altura}.`);
  l.push(`Cortes: ${v.cortes.length} (${v.cortesPorMinuto}/min), plano médio ${v.planoMedio} s (mediana ${v.planoMediana} s).`);
  l.push(`Punch-ins (mudança brusca de enquadramento no mesmo plano): ${v.punchIns.length} (${v.punchPorMinuto}/min, escala típica ${v.escalaPunch}x). Zoom lento em ${Math.round(v.zoomLento * 100)}% dos planos.`);
  l.push(`Passagens nos cortes: seco ${Math.round(v.passagens.seco * 100)}%, flash ${Math.round(v.passagens.flash * 100)}%, escurecer ${Math.round(v.passagens.fade * 100)}%, borrão/chicote ${Math.round(v.passagens.borrao * 100)}%.`);
  l.push(`Cor média: luz ${a.cor.luz}, contraste ${a.cor.contraste}, saturação ${a.cor.saturacao}, temperatura ${a.cor.calor > 0.04 ? 'quente' : a.cor.calor < -0.03 ? 'fria' : 'neutra'} (${a.cor.calor}).`);
  if (a.fala?.temFala) l.push(`Fala: ${a.fala.palavrasPorMinuto} palavras/min, ${a.fala.pausasPorMinuto} pausas/min (média ${a.fala.pausaMedia} s), começa a falar em ${a.fala.comecaEm} s.`);
  else l.push('Sem fala detectada.');
  if (a.audio) l.push(`Áudio: música de fundo ${a.audio.musica ? 'SIM' : 'não'} (fundo ${a.audio.fundo} dB, fala ${a.audio.nivelFala} dB); efeitos ${a.audio.sfxPorMinuto}/min, ${Math.round(a.audio.sfxNosCortes * 100)}% dos cortes com som de impacto/whoosh.`);
  if (a.visao) l.push('O que a IA viu nos quadros: ' + JSON.stringify(a.visao));
  return l.join('\n');
}

// ---------------------------------------------------------------- material do usuário
async function transcreverMidia(projetoId, midia, P, log) {
  const caminho = projetos.caminhoMidia(projetoId, midia.arquivo);
  const cache = caminho + '.palavras.json';
  try { const st = await fsp.stat(caminho); const c = JSON.parse(await fsp.readFile(cache, 'utf8')); if (c.tam === st.size) return c.palavras; } catch { /* transcreve */ }
  log(`Ouvindo o seu material "${midia.nome || midia.arquivo}" com o Whisper…`);
  const r = await P.tempos({ audio: caminho, idioma: 'pt', timeout: 20 * 60000 });
  const st = await fsp.stat(caminho);
  await fsp.writeFile(cache, JSON.stringify({ tam: st.size, palavras: r.palavras }));
  return r.palavras;
}

async function corDoMaterial(projetoId, midia) {
  try {
    const q = await lerQuadros(projetos.caminhoMidia(projetoId, midia.arquivo), Math.min(60, midia.duracao || 60));
    return medirCor(q.filter((_, i) => i % 5 === 0));
  } catch { return null; }
}

// ---------------------------------------------------------------- receita
const tem = (imitar, k) => imitar.includes(k);

/** Receita calculada só com as medidas (funciona sem nenhuma IA). Tempos na linha do tempo ORIGINAL do material. */
export function receitaBase(refs, imitar, { palavras = [], duracao = 0, corMaterial = null, sons = {} } = {}) {
  const ops = [];
  const media = (fn) => { const l = refs.map(fn).filter((x) => x != null && isFinite(x)); return l.length ? l.reduce((s, x) => s + x, 0) / l.length : null; };
  const visao = refs.map((r) => r.visao).find(Boolean) || null;
  const plano = media((r) => r.video.planoMediana) || 2.5;
  const punchMin = media((r) => r.video.punchPorMinuto) || 0;
  const escPunch = media((r) => r.video.escalaPunch) || 1.15;
  const zoomLento = media((r) => r.video.zoomLento) || 0;
  const pausasMin = media((r) => r.fala?.temFala ? r.fala.pausasPorMinuto : null);

  if (tem(imitar, 'cortes')) {
    ops.push({ tipo: 'tirar_silencios', minimo: pausasMin != null && pausasMin < 4 ? 0.35 : 0.6 });
    ops.push({ tipo: 'ritmo_cortes', media: arred(limitar(plano, 0.8, 6)), escalas: punchMin > 1 ? [1, arred(limitar(escPunch, 1.08, 1.3))] : [1, 1.08] });
  }
  if (tem(imitar, 'legendas')) {
    const lv = visao?.legenda;
    const modelo = MODELOS_LEGENDA.includes(lv?.modeloParecido) ? lv.modeloParecido : 'classico';
    ops.push({ tipo: 'legenda', modelo, posicao: ['baixo', 'meio', 'topo'].includes(lv?.posicao) ? lv.posicao : 'baixo', ...(lv?.palavrasPorVez ? { porVez: limitar(Number(lv.palavrasPorVez) || 2, 1, 6) } : {}), ...(/^#[0-9a-f]{6}$/i.test(lv?.corDestaque || '') ? { corDestaque: lv.corDestaque } : {}) });
  }
  if (tem(imitar, 'zoom')) {
    if (punchMin > 0.5 && palavras.length) {
      const cada = limitar(60 / punchMin, 1.5, 12); const pontos = []; let prox = Math.min(1.2, cada / 2);
      for (const w of palavras) { if (w.s >= prox && w.e - w.s > 0.18) { pontos.push({ t: arred(w.s), escala: arred(limitar(escPunch, 1.08, 1.35)), modo: 'soco', dur: 0.12 }); prox = w.s + cada; } }
      if (pontos.length) ops.push({ tipo: 'zoom', pontos: pontos.slice(0, 40) });
    }
    if (zoomLento > 0.3) ops.push({ tipo: 'movimento', movimento: 'aprox', videos: true });
    if (!(punchMin > 0.5) && !(zoomLento > 0.3)) ops.push({ tipo: 'movimento', movimento: 'aprox', videos: true });
  }
  if (tem(imitar, 'transicoes')) {
    const p = { seco: 0, flash: 0, fade: 0, borrao: 0 };
    for (const r of refs) for (const k of Object.keys(p)) p[k] += (r.video.passagens[k] || 0) / refs.length;
    const lista = [], prop = 1 - p.seco;
    if (p.flash > 0.08) lista.push('flash');
    if (p.fade > 0.08) lista.push('pisca');
    if (p.borrao > 0.08) lista.push('chicote', 'desfoca');
    if (lista.length && prop > 0.05) ops.push({ tipo: 'transicoes', lista, proporcao: arred(limitar(prop, 0.1, 1)), duracao: 0.25 });
    else ops.push({ tipo: 'transicoes', transicao: 'nenhuma' });
  }
  if (tem(imitar, 'cor')) {
    const c = { luz: media((r) => r.cor.luz), contraste: media((r) => r.cor.contraste), saturacao: media((r) => r.cor.saturacao), calor: media((r) => r.cor.calor) };
    const m = corMaterial || { luz: 0.45, contraste: 0.22, saturacao: 0.32, calor: 0 };
    const op = { tipo: 'cor', brilho: arred(limitar(c.luz / Math.max(0.05, m.luz), 0.8, 1.25)), contraste: arred(limitar(c.contraste / Math.max(0.03, m.contraste), 0.8, 1.4)), saturacao: arred(limitar(c.saturacao / Math.max(0.03, m.saturacao), 0, 1.6)) };
    const dc = c.calor - (m.calor || 0);
    if (dc > 0.03) op.sepia = arred(limitar(dc * 2.5, 0, 0.35));
    if (dc < -0.03) op.matiz = 350;
    ops.push(op);
  }
  if (tem(imitar, 'sfx')) {
    const nosCortes = media((r) => r.audio?.sfxNosCortes);
    ops.push({ tipo: 'sfx', nosCortes: { som: sons.whoosh || 'whoosh-rapido', proporcao: arred(limitar(nosCortes ?? 0.4, 0.2, 1)), volume: 0.45 } });
  }
  if (tem(imitar, 'musica') && refs.some((r) => r.audio?.musica)) {
    const r = refs.find((x) => x.audio?.musica);
    const vol = r.fala?.temFala ? limitar(10 ** ((r.audio.fundo - r.audio.nivelFala) / 20) * 1.3, 0.06, 0.3) : 0.25;
    ops.push({ tipo: 'musica', som: sons.musica || null, volume: arred(vol) });
  }
  if (tem(imitar, 'textos') && palavras.length) {
    const gancho = palavras.slice(0, 6).map((w) => w.w).join(' ').replace(/[.,!?…]+$/, '');
    ops.push({ tipo: 'texto', conteudo: gancho.toUpperCase(), inicio: 0, duracao: Math.min(3, duracao || 3), posicao: 'topo', faixa: true });
  }
  return ops;
}

const DOC_OPERACOES = [
  'Tempos em segundos na linha do tempo ORIGINAL do material (os mesmos tempos da fala abaixo). O programa ajusta sozinho depois dos cortes.',
  '- cortar: {"tipo":"cortar","trechos":[{"de":0,"ate":1.4}]}  tira trechos (enrolação no começo, repetição). Use para deixar o gancho forte se a referência começa direto na frase de impacto.',
  '- tirar_silencios: {"tipo":"tirar_silencios","minimo":0.4}  pausas maiores que "minimo" saem (0.3 = corte bem seco, 0.7 = respira).',
  '- ritmo_cortes: {"tipo":"ritmo_cortes","media":1.8,"escalas":[1,1.15]}  divide planos longos em cortes de ~media s nas pausas entre palavras e alterna o enquadramento (jump cut).',
  '- legenda: {"tipo":"legenda","modelo":"<modelo>","posicao":"baixo|meio|topo","porVez":2,"corDestaque":"#ffd60a","destaques":["palavra"]}  legenda palavra por palavra do material.',
  '- zoom: {"tipo":"zoom","pontos":[{"t":3.2,"escala":1.18,"modo":"soco|lento","dur":0.15}]}  punch-in nas palavras fortes (soco = rápido; lento = até o fim do plano).',
  '- movimento: {"tipo":"movimento","movimento":"aprox|afasta|variar","videos":true}  zoom lento contínuo em cada plano.',
  '- transicoes: {"tipo":"transicoes","lista":["flash","chicote"],"proporcao":0.3,"duracao":0.25} ou {"tipo":"transicoes","transicao":"nenhuma"}  ids: ' + TRANSICOES.join(', '),
  '- cor: {"tipo":"cor","look":"<look>"} ou {"tipo":"cor","brilho":1.05,"contraste":1.15,"saturacao":1.2,"sepia":0,"matiz":0}  looks: ' + LOOKS.join(', '),
  '- texto: {"tipo":"texto","conteudo":"TEXTO CURTO","inicio":0,"duracao":2.5,"posicao":"topo|meio|baixo","faixa":true,"cor":"#ffffff","fundo":"#ffd60a","fonte":"Anton|Luckiest Guy|Montserrat","tamanho":"grande|medio|pequeno","entrada":"pulo|soco|deslizaE|zoom"}  textos do SEU conteúdo (nunca copie os da referência).',
  '- motion: {"tipo":"motion","itens":[{"t":4.1,"tipo":"emoji|seta|numero|palavra|flash|tremor","conteudo":"🔥","duracao":1.2,"posicao":"topo|meio|baixo"}]}  grafismos rápidos que reforçam a fala.',
  '- broll: {"tipo":"broll","itens":[{"t":5,"duracao":2,"busca":"termo em inglês para acervo grátis"}]}  vídeos de acervo por cima da fala.',
  '- sfx: {"tipo":"sfx","nosCortes":{"som":"<id>","proporcao":0.5,"volume":0.45},"itens":[{"t":2.1,"som":"<id>","volume":0.6}]}  sons da biblioteca.',
  '- musica: {"tipo":"musica","som":"<id de música>","volume":0.12}  música de fundo do começo ao fim.',
];

const FAMILIA_OP = { cortar: 'cortes', tirar_silencios: 'cortes', ritmo_cortes: 'cortes', legenda: 'legendas', zoom: 'zoom', movimento: 'zoom', transicoes: 'transicoes', cor: 'cor', texto: 'textos', motion: 'motion', broll: 'broll', sfx: 'sfx', musica: 'musica' };
const ORDEM_OP = ['cortar', 'tirar_silencios', 'legenda', 'ritmo_cortes', 'movimento', 'zoom', 'transicoes', 'broll', 'cor', 'texto', 'motion', 'sfx', 'musica'];
export const ordenar = (ops) => ops.filter((o) => ORDEM_OP.includes(o.tipo)).sort((a, b) => ORDEM_OP.indexOf(a.tipo) - ORDEM_OP.indexOf(b.tipo));

function frasesDe(palavras) {
  const frases = []; let atual = null;
  for (const w of palavras) {
    if (!atual) atual = { s: w.s, t: [] };
    atual.t.push(w.w); atual.e = w.e;
    if (/[.!?…]$/.test(w.w) || atual.t.length >= 12) { frases.push(atual); atual = null; }
  }
  if (atual) frases.push(atual);
  return frases;
}

// ---------------------------------------------------------------- tarefa: analisar + receita
export async function analisarEReceitar(corpo, { log, progresso, provedores, cfgDe }) {
  const fontes = [...new Set((corpo.fontes || []).map(String))].slice(0, 4);
  const imitar = (corpo.imitar || []).filter((k) => IMITAR[k]);
  if (!fontes.length) throw new Error('Adicione pelo menos uma referência (link ou vídeo).');
  if (!imitar.length) throw new Error('Marque o que você quer imitar da referência.');
  const P = await provedores();
  const provedor = String(corpo.provedor || '');
  const comVisao = provedor === 'claude-cli' && ['legendas', 'textos', 'motion', 'broll', 'cor'].some((k) => imitar.includes(k));
  const cfgClaude = comVisao ? await cfgDe('claude-cli') : null;

  const refs = [];
  for (const [i, id] of fontes.entries()) {
    progresso(i / (fontes.length + 2), `Analisando a referência ${i + 1} de ${fontes.length}…`);
    refs.push(await analisarReferencia(id, { log, P, comVisao, cfgClaude }));
  }

  // material: transcrição de cada mídia com fala, posta na linha do tempo original
  progresso(fontes.length / (fontes.length + 2), 'Ouvindo o seu material…');
  const projetoId = String(corpo.projeto || '');
  const proj = await projetos.ler(projetoId);
  const palavrasLinha = []; let corMaterial = null;
  for (const c of (corpo.materiais || []).slice(0, 12)) {
    const m = proj.midia.find((x) => x.id === c.midia);
    if (!m) continue;
    if (!corMaterial && m.tipo === 'video') corMaterial = await corDoMaterial(projetoId, m);
    if (!m.temAudio && m.tipo !== 'audio') continue;
    let ws; try { ws = await transcreverMidia(projetoId, m, P, log); } catch (e) { log('Não consegui ouvir o material: ' + e.message); continue; }
    const vel = Number(c.velocidade) || 1, corte = Number(c.corte) || 0;
    for (const w of ws) {
      const t0 = c.inicio + (w.s - corte) / vel, t1 = c.inicio + (w.e - corte) / vel;
      if (t1 <= c.inicio || t0 >= c.inicio + c.duracao) continue;
      palavrasLinha.push({ w: w.w, s: arred(t0, 3), e: arred(t1, 3) });
    }
  }
  palavrasLinha.sort((a, b) => a.s - b.s);
  const duracao = Number(corpo.duracao) || palavrasLinha.at(-1)?.e || 0;

  const sons = corpo.sons || {};
  const base = ordenar(receitaBase(refs, imitar, { palavras: palavrasLinha, duracao, corMaterial, sons: { whoosh: sons.whoosh?.[0]?.id, musica: sons.musicas?.[0]?.id } }));
  let receita = base, explicacao = 'Receita calculada pelas medidas da referência (sem IA).', usouIA = false;

  if (provedor) {
    progresso((fontes.length + 1) / (fontes.length + 2), 'A IA está montando a receita de edição…');
    log(`Pedindo a receita a ${provedor}…`);
    const frases = frasesDe(palavrasLinha);
    const lista = (l) => (l || []).slice(0, 40).map((s) => `${s.id} (${s.nome}${s.duracao ? `, ${Math.round(s.duracao)} s` : ''})`).join('; ');
    try {
      const r = await P.llm({
        provedor, modelo: corpo.modelo, json: true, cfg: await cfgDe(provedor),
        sistema: 'Você é um editor de vídeo de Shorts. Você estuda o ESTILO de edição de vídeos de referência e aplica esse estilo no material do usuário, sem copiar o conteúdo da referência (nada de frases, nomes, músicas ou clipes dela). Você não edita nada diretamente: responde só com JSON válido de operações que o programa aplica.',
        mensagem: [
          'O usuário quer imitar da referência: ' + imitar.map((k) => IMITAR[k]).join(', ') + '. Só use operações dessas famílias.',
          corpo.pedido ? 'Pedido extra do usuário: ' + String(corpo.pedido).slice(0, 800) : '',
          '',
          'MEDIDAS DA(S) REFERÊNCIA(S):', ...refs.map(resumoAnalise),
          '',
          `MATERIAL DO USUÁRIO: ${arred(duracao, 1)} s, ${corpo.largura || 1080}x${corpo.altura || 1920}.`,
          frases.length ? 'Fala do material (tempos em segundos):\n' + frases.slice(0, 80).map((f) => `[${f.s.toFixed(1)}–${f.e.toFixed(1)}] ${f.t.join(' ')}`).join('\n') : 'O material não tem fala.',
          '',
          'RECEITA BASE calculada pelas medidas (ajuste, complete e melhore; mantenha o que já combina com a referência):', JSON.stringify(base),
          '',
          'Operações permitidas:', ...DOC_OPERACOES,
          'Modelos de legenda: ' + MODELOS_LEGENDA.join(', '),
          imitar.includes('sfx') ? 'Sons de whoosh/transição: ' + lista(sons.whoosh) + '\nSons de impacto: ' + lista(sons.impacto) + '\nSons de clique/pop: ' + lista(sons.pop) : '',
          imitar.includes('musica') ? 'Músicas (escolha pelo clima do material): ' + lista(sons.musicas) : '',
          '',
          'Regras: siga as MEDIDAS (ritmo de cortes, quantidade de zoom e de efeitos por minuto, cor). Para zoom, textos, motion, b-roll e destaques use os tempos da fala do material e escolha as palavras mais fortes. Textos e destaques vêm do conteúdo do MATERIAL. Não corte mais de 35% do vídeo.',
          'Formato: {"explicacao":"2 frases em português do que você vai imitar e como","operacoes":[...]}',
        ].filter((x) => x !== '').join('\n'),
      });
      const j = typeof r.texto === 'string' ? JSON.parse(r.texto) : (r.texto || {}); // o llm() devolve o JSON já limpo, mas como texto
      const ops = Array.isArray(j.operacoes) ? j.operacoes.filter((o) => o && FAMILIA_OP[o.tipo] && imitar.includes(FAMILIA_OP[o.tipo])) : [];
      if (ops.length) { receita = ordenar(ops).slice(0, 40); explicacao = String(j.explicacao || explicacao); usouIA = true; }
      else log('A IA não devolveu operações válidas: fico com a receita base.');
    } catch (e) { log('A IA falhou (' + e.message + '): fico com a receita base.'); }
  }
  progresso(1, 'Receita pronta');
  log(`Receita: ${receita.map((o) => o.tipo).join(', ')}`);
  return {
    explicacao, usouIA, receita, base, palavrasLinha,
    analises: refs.map((a) => ({ fonte: a.fonte, nome: a.nome, resumo: resumoAnalise(a), folha: a.folha ? `/api/estiloref/arquivo/${a.fonte}/${a.folha}` : null, video: a.video && { cortes: a.video.cortes.length, cortesPorMinuto: a.video.cortesPorMinuto, planoMedio: a.video.planoMedio, punchPorMinuto: a.video.punchPorMinuto, zoomLento: a.video.zoomLento }, audio: a.audio && { musica: a.audio.musica, sfxPorMinuto: a.audio.sfxPorMinuto }, fala: a.fala, visao: a.visao })),
  };
}

// ---------------------------------------------------------------- rotas /api/estiloref/...
async function corpoJson(req) {
  const partes = []; for await (const b of req) partes.push(b);
  const t = Buffer.concat(partes).toString('utf8');
  return t ? JSON.parse(t) : {};
}

// Referência repetida (mesmo arquivo ou mesmo link) reaproveita a fonte já medida: não mede nem gasta a IA de novo.
async function referenciasGuardadas() {
  const base = path.join((await import('./util.mjs')).PASTA_DADOS, 'fontes');
  const l = [];
  for (const id of await fsp.readdir(base).catch(() => [])) {
    try { const m = JSON.parse(await fsp.readFile(path.join(base, id, 'fonte.json'), 'utf8')); if (m.referencia) l.push({ ...m, id, pasta: path.join(base, id) }); } catch { /* pasta sem fonte */ }
  }
  return l;
}
function hashDe(arquivo) {
  return new Promise((resolve, reject) => {
    const h = createHash('sha1'); fs.createReadStream(arquivo).on('data', (d) => h.update(d)).on('end', () => resolve(h.digest('hex'))).on('error', reject);
  });
}
async function semRepetir(r) {
  const nova = await cortes.lerFonte(r.fonte);
  const hash = await hashDe(nova.caminho);
  const tamanho = (await fsp.stat(nova.caminho)).size;
  let igual = null;
  for (const m of await referenciasGuardadas()) {
    if (m.id === r.fonte) continue;
    let hm = m.hash;
    if (!hm) { // referência guardada antes da impressão digital: calcula só se o tamanho bater
      const arqM = path.join(m.pasta, m.arquivo);
      if ((await fsp.stat(arqM).catch(() => null))?.size !== tamanho) continue;
      hm = await hashDe(arqM);
      const { id, pasta, ...meta } = m; await fsp.writeFile(path.join(pasta, 'fonte.json'), JSON.stringify({ ...meta, hash: hm }, null, 1));
    }
    if (hm === hash) { igual = m; break; }
  }
  const pastaNova = path.dirname(nova.caminho);
  if (igual) { await fsp.rm(pastaNova, { recursive: true, force: true }); return { ...r, fonte: igual.id, nome: igual.nome, repetida: true }; }
  const arq = path.join(pastaNova, 'fonte.json');
  await fsp.writeFile(arq, JSON.stringify({ ...JSON.parse(await fsp.readFile(arq, 'utf8')), hash }, null, 1));
  return r;
}

export async function api(p, M, q, req, res) {
  const g = await import('./gerar.mjs');
  if (p[1] === 'enviar' && M === 'POST') return semRepetir(await cortes.receberFonte(q.get('nome') || 'referencia.mp4', req, { referencia: true }));
  if (p[1] === 'link' && M === 'POST') {
    const { url } = await corpoJson(req);
    if (!/^https?:\/\//i.test(String(url || '').trim())) throw new Error('Cole o link completo (https://...).');
    const ja = (await referenciasGuardadas()).find((m) => m.origem === String(url).trim());
    if (ja) return g.criarTarefa('Baixar referência', async ({ log }) => { log('Esse link já foi baixado antes: reaproveitando.'); return { fonte: ja.id, arquivo: ja.arquivo, nome: ja.nome, duracao: ja.duracao, largura: ja.largura, altura: ja.altura, temAudio: ja.temAudio }; });
    return g.criarTarefa('Baixar referência', (ctx) => cortes.baixarFonte({ url: String(url).trim(), referencia: true }, ctx).then(semRepetir).catch((e) => {
      if (/no video|There's no video|Unsupported URL|No media/i.test(e.message)) throw new Error('Esse link não tem vídeo (é só texto ou imagem). Mande um link de vídeo ou envie o arquivo.');
      throw e;
    }));
  }
  if (p[1] === 'fonte' && p[2] && M === 'GET') {
    const f = await cortes.lerFonte(p[2]);
    let analise = null; try { analise = JSON.parse(await fsp.readFile(path.join(path.dirname(f.caminho), 'analise', 'analise.json'), 'utf8')); } catch { /* ainda não */ }
    return { fonte: p[2], nome: f.nome, duracao: f.duracao, largura: f.largura, altura: f.altura, origem: f.origem, analisada: !!analise, folha: analise?.folha ? `/api/estiloref/arquivo/${p[2]}/${analise.folha}` : null };
  }
  if (p[1] === 'arquivo' && p.length === 4 && M === 'GET') {
    if (!/^(folha|q\d{2})\.jpg$/.test(p[3])) return undefined;
    const { pasta } = await pastaAnalise(p[2]);
    const alvo = path.join(pasta, p[3]);
    try {
      const b = await fsp.readFile(alvo);
      res.writeHead(200, { 'content-type': 'image/jpeg', 'content-length': b.length, 'cache-control': 'no-cache' }); res.end(b);
    } catch { res.writeHead(404); res.end(); }
    return RESPONDIDO;
  }
  if (p[1] === 'analisar' && M === 'POST') {
    const corpo = await corpoJson(req);
    return g.criarTarefa('Editar pela referência', (ctx) => analisarEReceitar(corpo, { ...ctx, provedores: g.provedores, cfgDe: g.cfgDe }));
  }
  return undefined;
}
