// Motor rápido: em vez do agente escrever a animação do zero (30–100 min, milhões de tokens), um modelo de texto
// barato escreve um PLANO curto (uma cena por frase, escolhida de um catálogo) e o motor em motor/ renderiza com
// componentes prontos nos 3 estilos (papercraft, 3D, mundo 3D com personagens 2D). Ver motor/README.md.
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { RAIZ, novoId, rodar } from './util.mjs';
import * as projetos from './projetos.mjs';
import { criarTarefa, provedores, cfgDe } from './gerar.mjs';

const PASTA = path.join(RAIZ, 'motor');
const BUILD = path.join(PASTA, 'build');
const CLI = path.join(PASTA, 'node_modules', '@remotion', 'cli', 'remotion-cli.js');

// Catálogo do motor em dados (motor/catalogo/*.json): cada item diz em que técnicas já está desenhado ("pronto":
// "*" ou lista) e qual item "parecido" usar onde ainda não está. Assim o catálogo cresce em ondas sem quebrar vídeo.
const PASTA_CATALOGO = path.join(PASTA, 'catalogo');
function lerCatalogo(nome) {
  try { return JSON.parse(fs.readFileSync(path.join(PASTA_CATALOGO, nome + '.json'), 'utf8')).itens || []; }
  catch (e) { console.error(`Catálogo do motor ${nome}.json não abriu: ${e.message}`); return []; }
}
const CAT = { tiposCena: lerCatalogo('tiposCena'), lugares: lerCatalogo('lugares'), acoes: lerCatalogo('acoes'), objetos: lerCatalogo('objetos'), estilos: lerCatalogo('estilos') };
export const ESTILOS_MOTOR = CAT.estilos.map(({ id, nome, resumo, tecnica }) => ({ id, nome, resumo, tecnica: tecnica || id }));
const ids = (l) => l.map((x) => x.id);
const TIPOS = ids(CAT.tiposCena), LUGARES = ids(CAT.lugares), ACOES = ids(CAT.acoes), OBJETOS = ids(CAT.objetos);
/** Item do catálogo para a técnica: se ainda não estiver desenhado nela, segue a corrente de "parecido". */
function paraTecnica(lista, id, tecnica) {
  for (let i = 0, atual = id; atual && i < 6; i++) {
    const it = lista.find((x) => x.id === atual);
    if (!it) return undefined;
    if (it.pronto === '*' || (Array.isArray(it.pronto) && it.pronto.includes(tecnica))) return atual;
    atual = it.parecido;
  }
  return undefined;
}
/** "id (dica)" para o pedido ao modelo; sem dica, só o id. */
const comDica = (l) => l.map((x) => (x.dica ? `${x.id} (${x.dica})` : x.id)).join(', ');
const CHAPEUS = ['bruxa', 'boina', 'bone', 'coroa', 'capuz'];
const ROUPAS = ['camiseta', 'listrada', 'manto', 'vestido', 'jaleco', 'terno'];
const CABELOS = ['curto', 'longo', 'cacheado', 'coque', 'careca', 'espetado'];
const ADERECOS = ['cajado', 'lanterna', 'livro', 'varinha', 'bolsa'];
const ANDARES = ['normal', 'confiante', 'sorrateiro', 'cansado', 'saltitante'];

function pedidoPlano(frases, tema) {
  return {
    sistema: 'Você é diretor de animação. Responde SOMENTE com JSON válido, sem texto antes ou depois.',
    mensagem: [
      'Monte o plano de cenas de um Short animado. Uma cena por frase da narração, na mesma ordem. Escolha SÓ do catálogo.',
      tema ? `Tema: ${tema}` : '',
      `Tipos de cena: ${comDica(CAT.tiposCena)}.`,
      `Lugares: ${comDica(CAT.lugares)}. Hora (a luz): manha, dia, tarde (dourada), anoitecer (janelas acendendo), noite (lua e postes). Estação: primavera (flores, cerejeiras), verao, outono (folhas laranja e vermelhas), inverno (neve). Escolha a estação e a hora que combinam com a história e mantenha as mesmas em cenas seguidas, a não ser que a história mude de lugar ou de tempo.`,
      `Ações: ${comDica(CAT.acoes)}.`,
      `Objetos: ${comDica(CAT.objetos)}.`,
      `Personagens (no máximo 3, use "id" curto): pele (hex), cabelo {estilo: ${CABELOS.join('|')}, cor hex}, chapeu (${CHAPEUS.join('|')} ou null), corChapeu, tipoRoupa (${ROUPAS.join('|')}), roupa (cor hex), cor2 (2ª cor, para listrada), calca, bigode, barba, oculos (true/false), adereco (${ADERECOS.join('|')} ou null), andar (${ANDARES.join('|')}), altura (0.8 criança .. 1.1 alto). Vista-os de acordo com a história (época, profissão).`,
      'Textos na tela são curtos (até 5 palavras), em português, e só quando ajudam: não repita a narração (a legenda já mostra).',
      'Formato: {"personagens":[{"id":"a","nome":"...", ...}],"cenas":[{"n":1,"tipo":"gancho","lugar":"floresta","hora":"dia","estacao":"verao","quem":["a"],"fala":"a","acao":"surpreso","objeto":"estrela","texto":"...","numero":"","itens":[],"a":{"rotulo":"","objeto":""},"b":{"rotulo":"","objeto":""},"anos":[],"autor":""}]}',
      'Frases:', ...frases.map((f, i) => `${i + 1}. ${f.texto}`),
    ].filter(Boolean).join('\n'),
  };
}

const umDe = (v, l, padrao) => (l.includes(v) ? v : padrao);
const cor = (v, padrao) => (/^#[0-9a-f]{6}$/i.test(String(v || '')) ? v : padrao);
const curto = (v, n = 40) => String(v || '').trim().slice(0, n);

/** Plano à prova de modelo: tudo que vier fora do catálogo vira um valor válido. */
function limparPlano(bruto, frases, tecnica = 'hibrido') {
  const doCat = (lista, v, padrao) => paraTecnica(lista, v, tecnica) ?? padrao;
  const pers = (Array.isArray(bruto?.personagens) ? bruto.personagens : []).slice(0, 3).map((p, i) => ({
    id: curto(p.id || 'p' + i, 12) || 'p' + i, nome: curto(p.nome, 30),
    pele: cor(p.pele, ['#f1c7a3', '#d9a074', '#8a5a3c'][i % 3]),
    cabelo: { estilo: umDe(p.cabelo?.estilo, CABELOS, 'curto'), cor: cor(p.cabelo?.cor, '#3b2a20') },
    chapeu: umDe(p.chapeu, CHAPEUS, null), corChapeu: cor(p.corChapeu, undefined),
    tipoRoupa: umDe(p.tipoRoupa, ROUPAS, 'camiseta'), roupa: cor(p.roupa, ['#118ab2', '#ef476f', '#06d6a0'][i % 3]), cor2: cor(p.cor2, '#ffffff'),
    calca: cor(p.calca, '#2b2d42'), bigode: !!p.bigode, barba: !!p.barba, oculos: !!p.oculos,
    adereco: umDe(p.adereco, ADERECOS, null), andar: umDe(p.andar, ANDARES, 'normal'), altura: Math.max(0.75, Math.min(1.15, Number(p.altura) || 1)),
  }));
  if (!pers.length) pers.push({ id: 'a', nome: 'Narrador', pele: '#f1c7a3', cabelo: { estilo: 'curto', cor: '#3b2a20' }, chapeu: null, tipoRoupa: 'camiseta', roupa: '#118ab2', calca: '#2b2d42', andar: 'normal', altura: 1 });
  const ids = new Set(pers.map((p) => p.id));
  const lista = Array.isArray(bruto?.cenas) ? bruto.cenas : [];
  let lugarAnt = 'campo', horaAnt = 'dia', estAnt = umDe(bruto?.estacao, ['primavera', 'verao', 'outono', 'inverno'], 'verao');
  const cenas = frases.map((f, i) => {
    const c = lista.find((x) => Number(x.n) === i + 1) || lista[i] || {};
    const quem = (Array.isArray(c.quem) ? c.quem : []).filter((x) => ids.has(x)).slice(0, 2);
    const lugar = doCat(CAT.lugares, c.lugar, lugarAnt); lugarAnt = lugar;
    horaAnt = umDe(c.hora, ['manha', 'dia', 'tarde', 'anoitecer', 'noite'], horaAnt); estAnt = umDe(c.estacao, ['primavera', 'verao', 'outono', 'inverno'], estAnt);
    let tipo = doCat(CAT.tiposCena, c.tipo, i === 0 ? 'gancho' : i === frases.length - 1 ? 'final' : 'fala');
    if (tipo === 'dialogo' && quem.length < 2) tipo = 'fala';
    return {
      tipo, lugar, hora: umDe(c.hora, ['manha', 'dia', 'tarde', 'anoitecer', 'noite'], horaAnt), estacao: umDe(c.estacao, ['primavera', 'verao', 'outono', 'inverno'], estAnt),
      quem: quem.length ? quem : [pers[0].id], fala: ids.has(c.fala) ? c.fala : (quem[0] || pers[0].id),
      acao: doCat(CAT.acoes, c.acao, undefined), objeto: doCat(CAT.objetos, c.objeto, undefined),
      texto: curto(c.texto, ['citacao', 'voceSabia', 'dicaRapida', 'quiz', 'respostaQuiz'].includes(tipo) ? 90 : 42) || undefined, numero: curto(c.numero, 12) || undefined,
      autor: ['citacao', 'entrevista', 'depoimento'].includes(tipo) ? curto(c.autor, 30) || undefined : undefined,
      itens: Array.isArray(c.itens) ? c.itens.slice(0, ['creditos', 'graficoBarras', 'mensagemCelular', 'receita'].includes(tipo) ? 5 : 3).map((x) => curto(x, 28)).filter(Boolean) : undefined,
      a: c.a ? { rotulo: curto(c.a.rotulo, tipo === 'mitoVerdade' ? 48 : 18), objeto: doCat(CAT.objetos, c.a.objeto, undefined), personagem: ids.has(c.a.personagem) ? c.a.personagem : undefined } : undefined,
      b: c.b ? { rotulo: curto(c.b.rotulo, tipo === 'mitoVerdade' ? 48 : 18), objeto: doCat(CAT.objetos, c.b.objeto, undefined), personagem: ids.has(c.b.personagem) ? c.b.personagem : undefined } : undefined,
      anos: Array.isArray(c.anos) ? c.anos.slice(0, 4).map((x) => curto(x, 10)).filter(Boolean) : undefined,
    };
  });
  return { personagens: pers, cenas };
}

/** Sem modelo (ou se ele falhar): plano por regras simples, para o motor nunca ficar sem saída. */
function planoPorRegras(frases, tema, tecnica) {
  const txt = (s) => s.toLowerCase();
  const lugarDe = (s) => (/cidade|rua|prédio|paris|loja/.test(s) ? 'cidade' : /floresta|mata|bosque/.test(s) ? 'floresta' : /praia|areia/.test(s) ? 'praia' : /mar|oceano|navio|barco/.test(s) ? 'mar' : /montanha|neve/.test(s) ? 'montanha' : /estação espacial|astronauta|nave/.test(s) ? 'estacao' : /espaço|planeta|lua|estrela|foguete/.test(s) ? 'espaco' : /castelo|rei|rainha|princesa/.test(s) ? 'castelo' : /deserto|areia/.test(s) ? 'deserto' : /escola|aula|professor/.test(s) ? 'escola' : /hospital|médic|enfermei|paciente|cirurgi/.test(s) ? 'hospital' : null);
  let lugar = lugarDe(txt(tema || '')) || 'campo';
  const bruto = { personagens: [], cenas: frases.map((f, i) => {
    const s = txt(f.texto); lugar = lugarDe(s) || lugar;
    const num = /\b(\d[\d.]*)\b/.exec(f.texto);
    const tipo = i === 0 ? 'gancho' : i === frases.length - 1 ? 'final' : num ? 'numero' : /mas |porém|só que|de repente|até que/.test(s) ? 'virada' : i % 3 === 1 ? 'lugar' : i % 3 === 2 ? 'acao' : 'fala';
    return { n: i + 1, tipo, lugar, numero: num?.[1], acao: tipo === 'acao' ? 'anda' : undefined, texto: tipo === 'gancho' ? f.texto.split(/\s+/).slice(0, 5).join(' ') : undefined };
  }) };
  return limparPlano(bruto, frases, tecnica);
}

/** Primeiro objeto JSON completo do texto (o modelo às vezes escreve algo antes ou depois). */
function primeiroJson(texto) {
  const t = String(texto).replace(/```(?:json)?/g, '');
  for (let ini = t.indexOf('{'); ini >= 0; ini = t.indexOf('{', ini + 1)) {
    let prof = 0, emTexto = false, escape = false;
    for (let i = ini; i < t.length; i++) {
      const ch = t[i];
      if (emTexto) { if (escape) escape = false; else if (ch === '\\') escape = true; else if (ch === '"') emTexto = false; continue; }
      if (ch === '"') emTexto = true; else if (ch === '{') prof++; else if (ch === '}' && --prof === 0) {
        try { const o = JSON.parse(t.slice(ini, i + 1)); if (o && (o.cenas || o.personagens)) return o; } catch { /* tenta o próximo */ }
        break;
      }
    }
  }
  return null;
}

async function planejar({ frases, tema, provedor, modelo, log, tecnica }) {
  if (!provedor) { log('Sem modelo de texto escolhido: plano por regras.'); return planoPorRegras(frases, tema, tecnica); }
  try {
    const P = await provedores();
    const r = await P.llm({ provedor, modelo, ...pedidoPlano(frases, tema), cfg: await cfgDe(provedor) });
    const obj = primeiroJson(r.texto || '');
    if (!obj) throw new Error('o modelo não devolveu JSON');
    return limparPlano(obj, frases, tecnica);
  } catch (e) {
    log('⚠ O modelo não montou o plano (' + e.message + '). Usando o plano por regras.');
    return planoPorRegras(frases, tema, tecnica);
  }
}

// ---------------------------------------------------------------- render
async function precisaEmpacotar() {
  try {
    const st = await fsp.stat(path.join(BUILD, 'index.html'));
    // src/ inteiro (com subpastas) e o catálogo: qualquer arquivo mais novo que o pacote pede para empacotar de novo
    for (const base of ['src', 'catalogo']) {
      for (const f of await fsp.readdir(path.join(PASTA, base), { recursive: true })) {
        if ((await fsp.stat(path.join(PASTA, base, f))).mtimeMs > st.mtimeMs) return true;
      }
    }
    return false;
  } catch { return true; }
}

// Sem cores nem cursor de terminal: o log fica legível no arquivo e na tela.
const semAnsi = (s) => String(s).replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '');
// Avisos do three.js e do Chrome que não são erro (não entram na mensagem de falha).
const RUIDO = /THREE\.|deprecated|has been removed|^\s*Tab \d+,|Rendered \d+\/\d+|Encoded \d+\/\d+|time remaining/i;
const SEM_SAIDA_MS = 5 * 60 * 1000; // o render imprime a cada quadro; 5 min calado é travamento

/** Mata o processo e os filhos (o Remotion abre um Chrome por aba e o ffmpeg). */
function matar(p) {
  if (!p || p.exitCode != null) return;
  if (process.platform === 'win32') spawn('taskkill', ['/PID', String(p.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' }).on('error', () => {});
  else { try { process.kill(p.pid, 'SIGKILL'); } catch { /* já saiu */ } }
}

/** Explica a falha do motor para quem não é programador, a partir do que o Remotion escreveu. */
export function explicarFalhaMotor(texto) {
  const t = semAnsi(texto);
  if (/ENOTFOUND|getaddrinfo|ECONNRESET|ETIMEDOUT|socket hang up|download.*(fail|erro)|Failed to download/i.test(t)) return 'Na primeira vez o motor baixa um navegador sem janela (Chrome Headless Shell, ~100 MB) e não conseguiu. Confira a internet (e se o antivírus ou um proxy não bloqueia) e tente de novo.';
  if (/delayRender|Timeout.*exceeded|timed out after/i.test(t)) return 'Uma cena demorou demais para carregar (fonte do Google, modelo 3D ou textura). Confira a internet e tente de novo; se repetir, troque de estilo.';
  if (/out of memory|ENOMEM|Target closed|Page crashed|crashed|Protocol error|Session closed|browser has disconnected/i.test(t)) return 'O navegador do motor caiu no meio do render (geralmente falta de memória ou de placa de vídeo). Feche outros programas e tente de novo.';
  if (/WebGL|GL_|angle|swiftshader|context lost/i.test(t)) return 'A placa de vídeo não conseguiu desenhar as cenas 3D (WebGL).';
  if (/ENOSPC|no space left/i.test(t)) return 'O disco está cheio: libere espaço e tente de novo.';
  if (/EPERM|EACCES|operation not permitted|access is denied|acesso negado/i.test(t)) return 'O Windows não deixou o motor gravar ou abrir um arquivo (antivírus ou pasta protegida). Tente tirar o ShortsStudio de pastas sincronizadas (OneDrive) ou liberar no antivírus.';
  return '';
}

/**
 * Roda a CLI do Remotion. Tudo o que ela escreve vai para `logArq`; se ficar calada por 5 min é dada como travada.
 * `tarefa.cancelar` passa a matar o processo (antes o render seguia sozinho depois de cancelar).
 */
function remotion(args, { aoLinha, logArq, tarefa, etapa = 'o render' } = {}) {
  return new Promise((ok, erro) => {
    const p = spawn(process.execPath, [CLI, ...args], { cwd: PASTA, windowsHide: true });
    const arq = logArq ? fs.createWriteStream(logArq, { flags: 'a' }) : null;
    arq?.write(`\n=== ${new Date().toISOString()} remotion ${args.join(' ')}\n`);
    let resto = '', util = [], ultimaSaida = Date.now(), travou = false, cabecaErro = [];
    const ler = (d) => {
      ultimaSaida = Date.now();
      const s = semAnsi(d); resto += s;
      const ls = resto.split(/\r?\n|\r/); resto = ls.pop();
      for (const l of ls) {
        if (!l.trim()) continue;
        if (!/Rendered \d+\/\d+|Encoded \d+\/\d+/.test(l)) arq?.write(l + '\n');
        // A 1ª linha do erro do Remotion (quadro e tipo) fica à parte: a pilha que vem depois a tiraria das 40 últimas.
        if (cabecaErro.length === 1) cabecaErro.push(l.trim());
        if (!cabecaErro.length && /error occurred while rendering frame \d+/i.test(l)) cabecaErro.push(l.trim());
        if (!RUIDO.test(l)) { util.push(l.trim()); if (util.length > 40) util.shift(); }
        aoLinha?.(l);
      }
    };
    p.stdout.on('data', ler); p.stderr.on('data', ler);
    const vigia = setInterval(() => { if (Date.now() - ultimaSaida > SEM_SAIDA_MS) { travou = true; matar(p); } }, 15000);
    const cancelarAntes = tarefa?.cancelar;
    if (tarefa) tarefa.cancelar = () => { matar(p); cancelarAntes?.(); };
    const fim = () => { clearInterval(vigia); if (tarefa) tarefa.cancelar = cancelarAntes; arq?.end(); };
    p.on('error', (e) => { fim(); erro(e); });
    p.on('close', (c) => {
      fim();
      if (c === 0 && !travou) return ok();
      const e = new Error();
      e.saida = [...cabecaErro, ...util].join('\n');
      if (tarefa?.estado === 'erro') e.message = 'Cancelada';
      else if (travou) e.message = `O motor parou de responder durante ${etapa} (5 min sem nenhum sinal) e foi encerrado.`;
      else {
        const linhas = cabecaErro.length ? cabecaErro : util.filter((l) => /error|erro|exception|failed|falhou|cannot|could not/i.test(l));
        e.message = `O motor falhou durante ${etapa}: ${(linhas.length ? linhas : util).slice(-3).join(' | ').slice(0, 500) || 'código ' + c}`;
      }
      e.travou = travou;
      erro(e);
    });
  });
}

// ffmpeg para juntar a narração: o do sistema (PATH ou SHORTS_FFMPEG) e, se não houver, o que vem dentro do Remotion.
let ffmpegAchado = null;
async function ffmpegDoMotor() {
  if (ffmpegAchado) return ffmpegAchado;
  const { PADRAO } = await import('./provedores/comum.mjs');
  try { const r = await rodar(PADRAO.ffmpeg, ['-version'], { limiteMs: 15000 }); if (r.codigo === 0) return (ffmpegAchado = PADRAO.ffmpeg); } catch { /* não está no PATH */ }
  const base = path.join(PASTA, 'node_modules', '@remotion');
  for (const d of fs.existsSync(base) ? fs.readdirSync(base) : []) {
    if (!d.startsWith('compositor-')) continue;
    const exe = path.join(base, d, process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg');
    if (fs.existsSync(exe)) return (ffmpegAchado = exe);
  }
  throw new Error('Não achei o ffmpeg para juntar a narração. Instale com: winget install Gyan.FFmpeg (depois feche e abra o ShortsStudio).');
}

/** Primeira vez: baixa as dependências do motor (npm ci em motor/), sem o usuário precisar abrir terminal. */
async function instalarMotor(log, progresso) {
  const npm = path.join(path.dirname(process.execPath), 'node_modules', 'npm', 'bin', 'npm-cli.js');
  if (!fs.existsSync(npm)) throw new Error('O motor não está instalado e não achei o npm junto do Node. Abra um terminal na pasta motor/ e rode: npm install');
  progresso(0.04, 'Instalando o motor (só na primeira vez, 1–3 min)');
  log('Instalando o motor (npm ci em motor/, ~300 MB, só na primeira vez)…');
  const r = await rodar(process.execPath, [npm, 'ci', '--no-fund', '--no-audit'], { cwd: PASTA, limiteMs: 15 * 60 * 1000 });
  if (r.codigo !== 0 || !fs.existsSync(CLI)) {
    const fim = semAnsi(r.erro || r.saida).trim().split(/\r?\n/).slice(-4).join(' | ');
    throw new Error('Não consegui instalar o motor (npm ci em motor/): ' + fim.slice(0, 400) + ' — confira a internet ou rode "npm install" na pasta motor/.');
  }
  log('✓ Motor instalado.');
}

/** Gera as cenas do projeto com o motor e registra o vídeo na mídia (e nas Versões). */
export function gerarMotor({ projeto: id, estilo = 'hibrido', provedor, modelo }) {
  return criarTarefa('Motor rápido', async ({ log, progresso, tarefa }) => {
    estilo = umDe(estilo, ESTILOS_MOTOR.map((e) => e.id), 'hibrido');
    const look = CAT.estilos.find((e) => e.id === estilo) || {};
    const tecnica = look.tecnica || estilo;
    const p = await projetos.ler(id);
    const frases = p.narracao?.frases;
    if (!frases?.length) throw new Error('Gere a narração antes: as cenas seguem o tempo da voz.');
    const nar = p.midia.find((m) => m.id === p.narracao.midia);
    if (!nar) throw new Error('Não achei o áudio da narração na mídia do projeto. Gere a narração de novo.');
    if (!fs.existsSync(CLI)) await instalarMotor(log, progresso);
    // Antes de animar: sem ffmpeg/ffprobe o render inteiro se perdia no último passo (o erro aparecia depois de 92%).
    const ffmpeg = await ffmpegDoMotor();
    const { PADRAO } = await import('./provedores/comum.mjs');
    const temFfprobe = await rodar(PADRAO.ffprobe, ['-version'], { limiteMs: 15000 }).then((r) => r.codigo === 0, () => false);
    if (!temFfprobe) throw new Error('Não achei o ffprobe (vem junto com o FFmpeg), que mede o vídeo pronto. Instale com: winget install Gyan.FFmpeg e depois feche e abra o ShortsStudio.');
    progresso(0.06, 'Montando o plano das cenas');
    log(`Plano das cenas (${frases.length} frases) com ${provedor || 'regras'}…`);
    const plano = await planejar({ frases, tema: p.roteiro?.tema || p.nome, provedor, modelo, log, tecnica });
    const dur = nar.duracao;
    const cenas = plano.cenas.map((c, i) => ({ ...c, ini: i === 0 ? 0 : frases[i].inicio, fim: i + 1 < frases.length ? frases[i + 1].inicio : dur }));
    for (const [i, c] of cenas.entries()) log(`  ${i + 1}. ${c.tipo} · ${c.lugar} · ${c.estacao} · ${c.hora}${c.texto ? ' · "' + c.texto + '"' : ''}`);
    const pasta = path.join(projetos.pastaDo(id), 'motor', `${estilo}-${novoId(4)}`);
    await fsp.mkdir(pasta, { recursive: true });
    const logArq = path.join(pasta, 'render.log');
    const props = { estilo: tecnica, look: estilo, tema: look.tema || null, largura: p.largura || 1080, altura: p.altura || 1920, fps: p.fps || 30, duracao: dur, audio: null, palavras: p.narracao.palavras || [], personagens: plano.personagens, cenas };
    const arqPlano = path.join(pasta, 'plano.json');
    await fsp.writeFile(arqPlano, JSON.stringify(props, null, 1));
    const comLog = (e) => { e.message += ` (detalhes em ${logArq})`; return e; };
    if (await precisaEmpacotar()) {
      progresso(0.08, 'Preparando o motor (só na primeira vez)'); log('Preparando o motor (empacotando, ~30 s, só quando o motor muda)…');
      try { await remotion(['bundle', 'src/index.ts', '--out-dir', 'build'], { logArq, tarefa, etapa: 'a preparação do motor' }); }
      catch (e) { throw comLog(e); }
    }
    const nomeEstilo = ESTILOS_MOTOR.find((e) => e.id === estilo).nome;
    const mudo = path.join(pasta, 'cenas-mudo.mp4');
    const inicio = Date.now();
    const animar = (extra) => {
      progresso(0.12, 'Animando as cenas (na primeira vez baixa o navegador do motor)');
      let ultimo = 0;
      return remotion(['render', 'build', 'Motor', mudo, `--props=${arqPlano}`, '--codec=h264', '--crf=19', ...extra], {
        logArq, tarefa, etapa: 'a animação das cenas',
        aoLinha: (l) => {
          let m = /Rendered (\d+)\/(\d+)/.exec(l);
          if (m) { const f = Number(m[1]) / Number(m[2]); progresso(0.12 + 0.74 * f, `Animando: quadro ${m[1]} de ${m[2]}`); if (f - ultimo >= 0.25 || f === 1) { ultimo = f; log(`  quadro ${m[1]} de ${m[2]}`); } return; }
          m = /Encoded (\d+)\/(\d+)/.exec(l);
          if (m) { progresso(0.86 + 0.04 * (Number(m[1]) / Number(m[2])), `Fechando o vídeo: ${m[1]} de ${m[2]}`); return; }
          if (/Downloading|Chrome Headless|Getting composition|Stitching|Muxing|Combining/i.test(l)) log('  ' + l.trim().slice(0, 160));
        },
      });
    };
    log(`Animando ${cenas.length} cenas no estilo ${nomeEstilo}…`);
    try { await animar(['--concurrency=50%']); }
    catch (e) {
      if (e.message === 'Cancelada' || tarefa.estado === 'erro') throw e;
      const saida = e.saida || e.message, dica = explicarFalhaMotor(saida);
      // Erro de código numa cena (o mesmo quadro falha sempre): repetir só gastaria tempo. Diz qual quadro e para.
      const quadro = /error occurred while rendering frame (\d+)/i.exec(saida)?.[1];
      if (quadro && /TypeError|ReferenceError|RangeError|SyntaxError|Cannot read properties|is not a function|is not defined/.test(saida)) {
        const seg = (Number(quadro) / props.fps).toFixed(1).replace('.', ',');
        e.message = `Uma cena do motor deu erro no quadro ${quadro} (perto de ${seg} s): ${e.message.replace(/^O motor falhou durante a animação das cenas: /, '')}. É um defeito do motor, não do seu PC: tente outro estilo (ou gere de novo, para sair outro plano) e, se puder, mande o render.log para o autor.`;
        throw comLog(e);
      }
      // Falha do ambiente (memória, navegador que caiu, travamento): 2ª tentativa mais leve, com 2 abas; se o erro for
      // de WebGL, desenha o 3D por software (bem mais lento, mas funciona sem placa de vídeo boa).
      const gl = /WebGL|GL_|angle|context lost|GPU/i.test(saida);
      log('⚠ ' + e.message + (dica ? ' ' + dica : ''));
      log(gl ? 'Tentando de novo em modo seguro (bem mais devagar: 2 abas e desenho 3D por software)…' : 'Tentando de novo em modo seguro (mais devagar: 2 abas por vez)…');
      try { await animar(gl ? ['--concurrency=2', '--gl=swangle'] : ['--concurrency=2']); }
      catch (e2) { const d2 = explicarFalhaMotor(e2.saida || e2.message) || dica; e2.message += d2 ? ' ' + d2 : ''; throw comLog(e2); }
    }
    progresso(0.92, 'Juntando a narração');
    log('Juntando a narração…');
    const final = await projetos.novoArquivoMidia(id, `cenas-motor-${estilo}`, 'mp4');
    const a = projetos.caminhoMidia(id, nar.arquivo);
    const r = await rodar(ffmpeg, ['-y', '-v', 'error', '-i', mudo, '-i', a, '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', final], { limiteMs: 5 * 60 * 1000 })
      .catch((e) => ({ codigo: 1, erro: e.message }));
    if (r.codigo !== 0) throw new Error(`Não consegui juntar a narração com ${path.basename(ffmpeg)}: ${String(r.erro).trim().slice(-300)} (o vídeo sem som ficou em ${mudo})`);
    await fsp.rm(mudo, { force: true });
    progresso(0.97, 'Guardando o vídeo');
    const midia = await projetos.registrarMidia(id, final, `Cenas (motor: ${nomeEstilo})`, { origem: 'motor', pasta, estilo });
    const atual = await projetos.ler(id); atual.midia.push(midia); await projetos.salvar(id, atual);
    log(`✓ Pronto em ${Math.round((Date.now() - inicio) / 1000)} s.`);
    let versao = null;
    try { versao = (await (await import('./versoes.mjs')).salvarVersao(id, { tipo: 'motor', mudanca: `Motor rápido (${nomeEstilo})`, pedido: 'Plano: ' + cenas.map((c) => c.tipo).join(', '), video: final, estilo })).n; } catch (e) { log('Não consegui guardar a versão: ' + e.message); }
    progresso(1, 'Pronto');
    return { midia, plano: props, versao };
  });
}
