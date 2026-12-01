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

function remotion(args, aoLinha) {
  return new Promise((ok, erro) => {
    const p = spawn(process.execPath, [CLI, ...args], { cwd: PASTA, windowsHide: true });
    let resto = '', tudo = '';
    const ler = (d) => { const s = String(d); tudo = (tudo + s).slice(-6000); resto += s; const ls = resto.split(/\r?\n|\r/); resto = ls.pop(); for (const l of ls) aoLinha?.(l); };
    p.stdout.on('data', ler); p.stderr.on('data', ler);
    p.on('error', erro);
    p.on('close', (c) => (c === 0 ? ok() : erro(new Error('O motor falhou: ' + tudo.split('\n').filter((l) => /error|erro/i.test(l)).slice(-3).join(' ').slice(0, 400)))));
  });
}

/** Gera as cenas do projeto com o motor e registra o vídeo na mídia (e nas Versões). */
export function gerarMotor({ projeto: id, estilo = 'hibrido', provedor, modelo }) {
  return criarTarefa('Motor rápido', async ({ log, progresso }) => {
    if (!fs.existsSync(CLI)) throw new Error('O motor não está instalado. Abra a pasta motor/ e rode: npm install');
    estilo = umDe(estilo, ESTILOS_MOTOR.map((e) => e.id), 'hibrido');
    const look = CAT.estilos.find((e) => e.id === estilo) || {};
    const tecnica = look.tecnica || estilo;
    const p = await projetos.ler(id);
    const frases = p.narracao?.frases;
    if (!frases?.length) throw new Error('Gere a narração antes: as cenas seguem o tempo da voz.');
    const nar = p.midia.find((m) => m.id === p.narracao.midia);
    progresso(0.03, 'Montando o plano das cenas');
    log(`Plano das cenas (${frases.length} frases) com ${provedor || 'regras'}…`);
    const plano = await planejar({ frases, tema: p.roteiro?.tema || p.nome, provedor, modelo, log, tecnica });
    const dur = nar.duracao;
    const cenas = plano.cenas.map((c, i) => ({ ...c, ini: i === 0 ? 0 : frases[i].inicio, fim: i + 1 < frases.length ? frases[i + 1].inicio : dur }));
    for (const [i, c] of cenas.entries()) log(`  ${i + 1}. ${c.tipo} · ${c.lugar} · ${c.estacao} · ${c.hora}${c.texto ? ' · "' + c.texto + '"' : ''}`);
    const pasta = path.join(projetos.pastaDo(id), 'motor', `${estilo}-${novoId(4)}`);
    await fsp.mkdir(pasta, { recursive: true });
    const props = { estilo: tecnica, look: estilo, tema: look.tema || null, largura: p.largura || 1080, altura: p.altura || 1920, fps: p.fps || 30, duracao: dur, audio: null, palavras: p.narracao.palavras || [], personagens: plano.personagens, cenas };
    const arqPlano = path.join(pasta, 'plano.json');
    await fsp.writeFile(arqPlano, JSON.stringify(props, null, 1));
    if (await precisaEmpacotar()) { progresso(0.08, 'Preparando o motor (só na primeira vez)'); log('Preparando o motor (empacotando, ~30 s, só quando o motor muda)…'); await remotion(['bundle', 'src/index.ts', '--out-dir', 'build'], null); }
    progresso(0.12, 'Animando as cenas');
    log(`Animando ${cenas.length} cenas no estilo ${ESTILOS_MOTOR.find((e) => e.id === estilo).nome}…`);
    const mudo = path.join(pasta, 'cenas-mudo.mp4');
    const inicio = Date.now();
    await remotion(['render', 'build', 'Motor', mudo, `--props=${arqPlano}`, '--codec=h264', '--crf=19', '--concurrency=50%'], (l) => {
      const m = /Rendered (\d+)\/(\d+)/.exec(l); if (m) progresso(0.12 + 0.8 * (Number(m[1]) / Number(m[2])), `Animando: quadro ${m[1]} de ${m[2]}`);
    });
    progresso(0.94, 'Juntando a narração');
    const final = await projetos.novoArquivoMidia(id, `cenas-motor-${estilo}`, 'mp4');
    const a = projetos.caminhoMidia(id, nar.arquivo);
    const r = await rodar('ffmpeg', ['-y', '-v', 'error', '-i', mudo, '-i', a, '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', final]);
    if (r.codigo !== 0) throw new Error('Não consegui juntar a narração: ' + r.erro.slice(0, 300));
    await fsp.rm(mudo, { force: true });
    const midia = await projetos.registrarMidia(id, final, `Cenas (motor: ${ESTILOS_MOTOR.find((e) => e.id === estilo).nome})`, { origem: 'motor', pasta, estilo });
    const atual = await projetos.ler(id); atual.midia.push(midia); await projetos.salvar(id, atual);
    log(`✓ Pronto em ${Math.round((Date.now() - inicio) / 1000)} s.`);
    let versao = null;
    try { versao = (await (await import('./versoes.mjs')).salvarVersao(id, { tipo: 'motor', mudanca: `Motor rápido (${ESTILOS_MOTOR.find((e) => e.id === estilo).nome})`, pedido: 'Plano: ' + cenas.map((c) => c.tipo).join(', '), video: final, estilo })).n; } catch (e) { log('Não consegui guardar a versão: ' + e.message); }
    return { midia, plano: props, versao };
  });
}
