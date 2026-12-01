// Editar pela referência (lado do editor): formulário (referências + o que imitar) e o aplicador da "receita"
// que o servidor devolve (server/estiloref.mjs). Os tempos da receita são da linha do tempo ORIGINAL do material;
// aqui eles são levados para a linha do tempo depois dos cortes (o material vira vários pedaços).
import { api, h, aviso, tarefa, novoId, processo } from '../api.js';
import { seletor } from '../provedores.js';
import { valor } from './compositor.js';
import { aplicarModeloLegenda } from './modelos.js';
import { aplicarOperacoes } from './ia.js';
import { novoClip } from './editor.js';

export const IMITAR = [
  ['cortes', 'Cortes e ritmo', 'Tira pausas e corta no ritmo da referência (jump cuts)'],
  ['legendas', 'Legendas', 'Legenda palavra por palavra no estilo dela'],
  ['zoom', 'Zoom / punch-in', 'Zoom rápido nas palavras fortes e zoom lento'],
  ['transicoes', 'Transições', 'O tipo de passagem entre os cortes'],
  ['cor', 'Cor / grade', 'Luz, contraste, saturação e temperatura'],
  ['sfx', 'Efeitos sonoros', 'Whoosh e impactos nos cortes'],
  ['musica', 'Música', 'Música de fundo da sua biblioteca, no volume dela'],
  ['textos', 'Textos na tela', 'Títulos e chamadas com o SEU conteúdo'],
  ['motion', 'Motion graphics', 'Emojis, setas, números e flashes'],
  ['broll', 'B-roll', 'Vídeos de acervo grátis por cima da fala (baixa do acervo)'],
];
const PADRAO_MARCADOS = ['cortes', 'legendas', 'zoom', 'transicoes', 'cor', 'sfx', 'textos'];
const CHAVE = 'ss.ref-imitar';

const vel = (c) => c.velocidade || 1;
const clona = (c) => JSON.parse(JSON.stringify(c, (k, v) => (k.startsWith('_') ? undefined : v)));
const visuais = (p) => p.trilhas.filter((t) => t.tipo === 'video' && !t.oculto).flatMap((t) => t.clipes).filter((c) => c.tipo === 'video' || c.tipo === 'imagem').sort((a, b) => a.inicio - b.inicio);

/** Clipes do material (com mídia) na ordem do tempo: é o que a análise ouve. */
export function materiaisDo(projeto) {
  const l = [];
  for (const tr of projeto.trilhas) for (const c of tr.clipes) {
    if (!c.midia || !(c.tipo === 'video' || c.tipo === 'audio')) continue;
    if (/m[uú]sica|sfx/i.test(tr.nome)) continue;
    const m = projeto.midia.find((x) => x.id === c.midia);
    if (!m || m.origem === 'acervo' || m.som) continue;
    l.push({ midia: c.midia, inicio: c.inicio, duracao: c.duracao, corte: c.corte || 0, velocidade: vel(c), tipo: c.tipo });
  }
  return l.sort((a, b) => a.inicio - b.inicio);
}

// ---------------------------------------------------------------- formulário
/** Caixa com as referências (link ou arquivo), o que imitar e a IA. valor() → { fontes, imitar, provedor, modelo, acervo, pedido }. */
export async function formReferencia({ comPedido = true } = {}) {
  const fontes = [];
  const lista = h('div.ref-lista');
  const pintarLista = () => lista.replaceChildren(...(fontes.length ? fontes.map((f, i) => h('div.ref-item',
    f.folha ? h('img', { src: f.folha, alt: '' }) : h('span.ref-icone', '🎞'),
    h('div', h('b', f.nome), h('small', `${Math.round(f.duracao || 0)} s${f.origem && f.origem !== 'envio' ? ' · link' : ' · arquivo'}`)),
    h('button.botao.pequeno', { type: 'button', title: 'Tirar esta referência', onclick: () => { fontes.splice(i, 1); pintarLista(); } }, '×'))) : [h('p.dica', 'Nenhuma referência ainda.')]));
  const link = h('input', { type: 'url', placeholder: 'Link do vídeo de referência (YouTube, X, TikTok, Instagram)' });
  const bLink = h('button.botao', { type: 'button' }, 'Adicionar link');
  bLink.addEventListener('click', async () => {
    const url = link.value.trim();
    if (!/^https?:\/\//i.test(url)) return aviso('Cole o link completo (https://...).', 'info');
    bLink.disabled = true;
    try {
      const r = await tarefa('/estiloref/link', { url }, null, null, { titulo: 'Baixando a referência' });
      fontes.push({ fonte: r.fonte, nome: r.nome, duracao: r.duracao, origem: url }); link.value = ''; pintarLista();
    } catch (e) { aviso(e.message, 'erro', 9000); }
    bLink.disabled = false;
  });
  const arq = h('input', { type: 'file', accept: 'video/*', multiple: true, style: { display: 'none' } });
  const bArq = h('button.botao', { type: 'button', onclick: () => arq.click() }, 'Enviar vídeo de referência');
  arq.addEventListener('change', async () => {
    for (const a of arq.files) {
      const proc = processo('Enviando ' + a.name);
      try {
        const r = await new Promise((resolve, reject) => {
          const x = new XMLHttpRequest();
          x.open('POST', `/api/estiloref/enviar?nome=${encodeURIComponent(a.name)}`);
          x.upload.onprogress = (e) => proc.progresso(e.loaded / Math.max(1, e.total));
          x.onload = () => { try { const j = JSON.parse(x.responseText); x.status < 300 ? resolve(j) : reject(new Error(j.erro || 'Falha no envio')); } catch { reject(new Error('Falha no envio')); } };
          x.onerror = () => reject(new Error('Falha no envio'));
          x.send(a);
        });
        proc.ok(); fontes.push({ fonte: r.fonte, nome: r.nome, duracao: r.duracao, origem: 'envio' }); pintarLista();
      } catch (e) { proc.erro(e.message); aviso(e.message, 'erro', 8000); }
    }
    arq.value = '';
  });
  let marcados; try { marcados = JSON.parse(localStorage.getItem(CHAVE) || 'null'); } catch { marcados = null; }
  marcados = new Set(Array.isArray(marcados) ? marcados : PADRAO_MARCADOS);
  const caixaAcervo = h('div');
  const checks = h('div.ref-imitar', IMITAR.map(([id, nome, dica]) => {
    const cb = h('input', { type: 'checkbox', checked: marcados.has(id) });
    cb.addEventListener('change', () => { cb.checked ? marcados.add(id) : marcados.delete(id); try { localStorage.setItem(CHAVE, JSON.stringify([...marcados])); } catch { /* sem armazenamento */ } caixaAcervo.style.display = marcados.has('broll') ? '' : 'none'; });
    return h('label.ref-check', { title: dica }, cb, h('span', nome));
  }));
  const sLlm = await seletor('llm');
  let sAc = null;
  try { sAc = await seletor('acervo', { comModelo: false }); caixaAcervo.append(h('small.dica', 'Acervo para o b-roll:'), sAc.el); } catch { /* sem acervo */ }
  caixaAcervo.style.display = marcados.has('broll') ? '' : 'none';
  const pedido = comPedido ? h('textarea', { rows: 2, placeholder: 'Opcional: algo a mais (ex.: "gancho mais forte", "menos efeitos", "legenda no meio")' }) : null;
  pintarLista();
  const el = h('div.ref-form',
    h('p.dica', 'A referência serve para aprender o ESTILO (ritmo, legenda, zoom, cor, sons). O conteúdo dela nunca entra no seu vídeo.'),
    lista, h('div.linha-botoes', link, bLink), h('div.linha-botoes', bArq, arq),
    h('h5', 'O que imitar'), checks, caixaAcervo,
    h('h5', 'IA que monta a receita'), sLlm.el,
    h('small.dica', 'Com o Claude Code a IA também olha os quadros da referência (estilo da legenda e dos textos).'),
    pedido);
  return {
    el, fontes,
    adicionar: (f) => { fontes.push(f); pintarLista(); },
    valor: () => ({ fontes: fontes.map((f) => f.fonte), imitar: [...marcados], ...sLlm.valor(), acervo: sAc?.valor().provedor, pedido: pedido?.value.trim() || '' }),
  };
}

// ---------------------------------------------------------------- mapa de tempos (original → depois dos cortes)
// `foto` é o projeto antes dos cortes; `vivo()` devolve o projeto como está agora (o editor pode trocar o objeto).
function criarMapa(foto, vivo) {
  const orig = materiaisDo(foto);
  return (T, estrito = false) => {
    const projeto = vivo();
    const o = orig.find((c) => T >= c.inicio - 1e-3 && T < c.inicio + c.duracao) || (T >= (orig.at(-1)?.inicio ?? 0) ? null : orig.find((c) => c.inicio > T));
    if (!o) return null;
    const tau = o.corte + Math.max(0, T - o.inicio) * o.velocidade;
    const atuais = projeto.trilhas.flatMap((tr) => tr.clipes).filter((c) => c.midia === o.midia && c.tipo === o.tipo);
    let depois = null;
    for (const c of atuais) {
      const a = c.corte || 0, b = a + c.duracao * vel(c);
      if (tau >= a - 1e-3 && tau < b) return c.inicio + (tau - a) / vel(c);
      if (a > tau && (!depois || a < (depois.corte || 0))) depois = c;
    }
    return estrito || !depois ? null : depois.inicio;
  };
}

/** Divide um clipe visual no tempo t (da linha do tempo); devolve o pedaço da direita. */
function dividirEm(projeto, c, t) {
  const corte = t - c.inicio;
  if (corte < 0.15 || corte > c.duracao - 0.15) return null;
  const tr = projeto.trilhas.find((x) => x.clipes.includes(c));
  const b = clona(c); b.id = novoId(); b.inicio = t; b.duracao = c.duracao - corte;
  if ('corte' in c) b.corte = (c.corte || 0) + corte * vel(c);
  for (const p of Object.keys(c.kf || {})) {
    const v = valor(c, p, corte);
    b.kf[p] = [{ t: 0, v, e: 'suave' }, ...c.kf[p].filter((k) => k.t > corte).map((k) => ({ ...k, t: k.t - corte }))];
    c.kf[p] = [...c.kf[p].filter((k) => k.t < corte), { t: corte, v, e: 'suave' }];
  }
  b.entrada = { tipo: 'nenhuma', dur: 0.2 }; c.saida = { tipo: 'nenhuma', dur: 0.2 };
  c.duracao = corte; c.fadeOut = 0; b.fadeIn = 0;
  tr.clipes.push(b);
  return b;
}

const clipeEm = (projeto, t) => visuais(projeto).filter((c) => t >= c.inicio - 1e-3 && t < c.inicio + c.duracao).pop() || null;

async function somNoProjeto(ed, id) {
  const ja = ed.projeto.midia.find((m) => m.som === id);
  if (ja) return ja;
  const r = await api(`/sons/${encodeURIComponent(id)}/usar`, { metodo: 'POST', corpo: { projeto: ed.projeto.id } });
  if (!ed.projeto.midia.some((m) => m.id === r.midia.id)) ed.projeto.midia.push(r.midia);
  return r.midia;
}
function trilhaAudio(projeto, nome) {
  let tr = projeto.trilhas.find((x) => x.tipo === 'audio' && x.nome === nome);
  if (!tr) { tr = { id: novoId(), tipo: 'audio', nome, clipes: [] }; projeto.trilhas.push(tr); }
  return tr;
}
function trilhaVideoNoTopo(projeto, nome) {
  let tr = projeto.trilhas.find((x) => x.tipo === 'video' && x.nome === nome);
  if (!tr) { tr = { id: novoId(), tipo: 'video', nome, clipes: [] }; const i = projeto.trilhas.findIndex((x) => x.tipo === 'video'); projeto.trilhas.splice(i < 0 ? 0 : i, 0, tr); }
  return tr;
}
const posY = (pos, H) => (pos === 'topo' ? -Math.round(H * 0.3) : pos === 'meio' ? -Math.round(H * 0.04) : Math.round(H * 0.24));

// ---------------------------------------------------------------- aplicar a receita
export async function aplicarReceita(ed, receita, { palavrasLinha = [], acervo } = {}, log = () => {}) {
  const feito = [];
  const P = ed.projeto, W = P.largura, H = P.altura;
  const mapa = criarMapa(clona(P), () => ed.projeto); // foto do material antes de qualquer corte
  // Textos e motion não podem cair na faixa da legenda: se cair, vão para o lado oposto da tela.
  const faixaLegenda = () => {
    const op = receita.find((o) => o.tipo === 'legenda'); if (op) return op.posicao || 'baixo';
    const c = P.trilhas.flatMap((t) => t.clipes).find((x) => x.tipo === 'legenda'); if (!c) return null;
    return c.y < -H * 0.15 ? 'topo' : c.y > H * 0.12 ? 'baixo' : 'meio';
  };
  const desvia = (pos) => { const l = faixaLegenda(); if (pos !== l) return pos; return l === 'topo' ? 'baixo' : 'topo'; };
  const proc = processo('Aplicando a edição da referência');
  const palavrasAgora = () => palavrasLinha.map((w) => { const m = mapa((w.s + w.e) / 2, true); if (m == null) return null; const d = (w.e - w.s) / 2; return { w: w.w, s: m - d, e: m + d }; }).filter(Boolean);
  for (const [n, op] of receita.entries()) {
    proc.progresso(n / receita.length, `Passo ${n + 1} de ${receita.length}: ${String(op.tipo).replace(/_/g, ' ')}`);
    try {
      switch (op.tipo) {
        case 'cortar': case 'tirar_silencios': case 'volume': feito.push(...(await aplicarOperacoes(ed, [op]))); break;
        case 'legenda': {
          const existentes = P.trilhas.flatMap((t) => t.clipes).filter((c) => c.tipo === 'legenda' && c.legenda?.palavras?.length);
          const estilo = (c) => {
            aplicarModeloLegenda(c, op.modelo || 'classico', W);
            c.y = posY(op.posicao || 'baixo', H);
            if (op.porVez) c.legenda.porVez = Math.max(1, Math.min(6, Number(op.porVez) || 2));
            if (/^#[0-9a-f]{6}$/i.test(op.corDestaque || '')) c.legenda.corDestaque = op.corDestaque;
            if (Array.isArray(op.destaques)) c.legenda.destaques = [...new Set([...(c.legenda.destaques || []), ...op.destaques.map(String)])];
          };
          if (existentes.length) { ed.mudar(() => existentes.forEach(estilo)); feito.push(`Legenda existente no estilo "${op.modelo || 'classico'}".`); break; }
          const ws = palavrasAgora();
          if (!ws.length) { const { legendarFala } = await import('./ia.js'); const k = await legendarFala(ed, op.modelo || 'classico'); feito.push(`Legenda criada com ${k} palavras.`); break; }
          const ini = Math.max(0, ws[0].s - 0.05), fim = ws.at(-1).e + 0.3;
          const clip = novoClip('legenda', { inicio: ini, duracao: fim - ini, legenda: { palavras: ws.map((w) => ({ w: w.w, s: w.s - ini, e: w.e - ini })), porVez: 2, corDestaque: '#ffd60a', destaques: [] } });
          estilo(clip);
          ed.adicionarClip(clip);
          feito.push(`Legenda "${op.modelo || 'classico'}" com ${ws.length} palavras (${op.posicao || 'baixo'}).`); break;
        }
        case 'ritmo_cortes': {
          const media = Math.min(6, Math.max(0.7, Number(op.media) || 2));
          const escalas = (Array.isArray(op.escalas) && op.escalas.length ? op.escalas : [1, 1.1]).map((x) => Math.min(1.5, Math.max(1, Number(x) || 1)));
          const ws = palavrasAgora();
          const pausas = []; for (let i = 1; i < ws.length; i++) pausas.push((ws[i - 1].e + ws[i].s) / 2);
          let novos = 0;
          ed.mudar(() => {
            const midias = new Set(materiaisDo(P).filter((m) => m.tipo === 'video').map((m) => m.midia));
            for (const c of visuais(P).filter((x) => x.tipo === 'video' && midias.has(x.midia))) {
              let atual = c;
              while (atual && atual.duracao > media * 1.6) {
                const alvo = atual.inicio + media;
                const cand = pausas.filter((t) => t > atual.inicio + media * 0.6 && t < atual.inicio + atual.duracao - 0.6);
                const t = cand.length ? cand.reduce((a, b) => (Math.abs(b - alvo) < Math.abs(a - alvo) ? b : a)) : alvo;
                if (t > atual.inicio + media * 2.2 && !cand.length) break;
                atual = dividirEm(P, atual, t); if (atual) novos++;
              }
            }
            // jump cut: cada pedaço com um enquadramento diferente
            visuais(P).filter((x) => x.tipo === 'video' && midias.has(x.midia)).forEach((c, i) => { if (!c.kf?.escala) c.escala = escalas[i % escalas.length]; });
          });
          feito.push(`Ritmo: ${novos} corte(s) novos, planos de ~${media.toFixed(1)} s alternando o enquadramento.`); break;
        }
        case 'movimento': {
          const l = visuais(P).filter((c) => op.videos || c.tipo === 'imagem');
          const tipos = ['aprox', 'afasta'];
          ed.mudar(() => l.forEach((c, i) => {
            const m = op.movimento === 'variar' ? tipos[i % 2] : op.movimento === 'afasta' ? 'afasta' : 'aprox';
            const b = c.escala || 1, k = Math.min(1.12, 1 + 0.035 * c.duracao);
            c.kf = c.kf || {}; c.kf.escala = m === 'aprox' ? [{ t: 0, v: b, e: 'linear' }, { t: c.duracao, v: b * k, e: 'linear' }] : [{ t: 0, v: b * k, e: 'linear' }, { t: c.duracao, v: b, e: 'linear' }];
          }));
          feito.push(`Zoom lento em ${l.length} plano(s).`); break;
        }
        case 'zoom': {
          let k = 0;
          ed.mudar(() => {
            for (const pt of (op.pontos || []).slice(0, 60)) {
              const t = mapa(Number(pt.t), true); if (t == null) continue;
              const c = clipeEm(P, t); if (!c) continue;
              const tl = t - c.inicio; if (tl < 0.05 || tl > c.duracao - 0.2) continue;
              const esc = Math.min(1.5, Math.max(1.03, Number(pt.escala) || 1.15));
              const base = valor(c, 'escala', tl), fimV = valor(c, 'escala', c.duracao);
              const antes = (c.kf?.escala || []).filter((q) => q.t < tl - 0.02);
              if (!antes.length) antes.push({ t: 0, v: c.kf?.escala ? valor(c, 'escala', 0) : (c.escala ?? 1), e: 'linear' });
              c.kf = c.kf || {};
              if (pt.modo === 'lento') c.kf.escala = [...antes, { t: tl, v: base, e: 'suave' }, { t: c.duracao, v: fimV * esc, e: 'linear' }];
              else { const d = Math.min(0.5, Math.max(0.05, Number(pt.dur) || 0.12)); c.kf.escala = [...antes, { t: tl, v: base, e: 'sai' }, { t: Math.min(c.duracao, tl + d), v: base * esc, e: 'linear' }, ...(tl + d < c.duracao - 0.01 ? [{ t: c.duracao, v: fimV * esc, e: 'linear' }] : [])]; }
              k++;
            }
          });
          feito.push(`${k} zoom(s) / punch-in(s) nas palavras fortes.`); break;
        }
        case 'transicoes': {
          if (!Array.isArray(op.lista)) { feito.push(...(await aplicarOperacoes(ed, [op]))); break; }
          const ids = op.lista.map(String).filter(Boolean); const p = Math.min(1, Math.max(0, Number(op.proporcao) || 0.3));
          const dur = Math.min(1, Math.max(0.08, Number(op.duracao) || 0.25));
          let k = 0;
          ed.mudar(() => visuais(P).forEach((c, i) => { if (i === 0) return; if (Math.floor(i * p) !== Math.floor((i - 1) * p) && ids.length) { c.entrada = { tipo: ids[k++ % ids.length], dur }; } else c.entrada = { tipo: 'nenhuma', dur: 0.2 }; }));
          feito.push(`Transições (${ids.join(', ')}) em ${k} corte(s); o resto é corte seco.`); break;
        }
        case 'cor': feito.push(...(await aplicarOperacoes(ed, [op]))); break;
        case 'texto': {
          const t = mapa(Number(op.inicio) || 0) ?? 0;
          const n = String(op.conteudo || '').length;
          // texto comprido encolhe para caber em até 3 linhas
          const tam = Math.min({ grande: 0.1, medio: 0.075, pequeno: 0.055 }[op.tamanho] || 0.09, n > 28 ? 0.06 : n > 16 ? 0.075 : 1);
          const fundo = op.fundo || (op.faixa ? '#ffd60a' : '');
          ed.adicionarClip(novoClip('texto', { inicio: Math.max(0, t), duracao: Math.max(0.5, Math.min(8, Number(op.duracao) || 2.5)), y: posY(desvia(op.posicao || 'topo'), H), entrada: { tipo: op.entrada || 'pulo', dur: 0.3 },
            texto: { conteudo: String(op.conteudo || '').slice(0, 120), fonte: op.fonte || 'Anton', tamanho: Math.round(W * tam), cor: op.cor || (fundo ? '#111111' : '#ffffff'), contorno: fundo ? 0 : Math.round(W * 0.008), corContorno: '#000000', fundo, caixaAlta: op.caixaAlta !== false, sombra: 0, alinhamento: 'centro' } }));
          feito.push(`Texto "${String(op.conteudo || '').slice(0, 30)}".`); break;
        }
        case 'motion': {
          let k = 0;
          for (const it of (op.itens || []).slice(0, 30)) {
            const t = mapa(Number(it.t)); if (t == null) continue;
            const dur = Math.max(0.4, Math.min(4, Number(it.duracao) || 1.2)), y = posY(desvia(it.posicao || 'meio'), H);
            if (it.tipo === 'flash' || it.tipo === 'tremor') {
              ed.mudar(() => {
                const c = clipeEm(P, t); if (!c) return;
                const alvo = Math.abs(c.inicio - t) < 0.35 ? c : dividirEm(P, c, t);
                if (alvo) { alvo.entrada = { tipo: it.tipo === 'flash' ? 'flash' : 'tremor', dur: it.tipo === 'flash' ? 0.2 : 0.35 }; k++; }
              });
              continue;
            }
            const conteudo = String(it.conteudo || (it.tipo === 'seta' ? '👇' : it.tipo === 'emoji' ? '🔥' : '')).slice(0, 40);
            if (!conteudo) continue;
            const ehEmoji = it.tipo === 'emoji' || it.tipo === 'seta';
            ed.adicionarClip(novoClip('texto', { inicio: t, duracao: dur, y, entrada: { tipo: it.tipo === 'numero' ? 'soco' : it.tipo === 'palavra' ? 'chicote' : 'pulo', dur: 0.3 }, saida: { tipo: 'zoomFora', dur: 0.2 },
              texto: { conteudo, fonte: 'Anton', tamanho: Math.round(W * (it.tipo === 'numero' ? 0.22 : ehEmoji ? 0.16 : 0.11)), cor: it.tipo === 'palavra' ? '#111111' : '#ffffff', contorno: ehEmoji || it.tipo === 'palavra' ? 0 : Math.round(W * 0.01), corContorno: '#000000', fundo: it.tipo === 'palavra' ? '#ffd60a' : '', caixaAlta: true, sombra: ehEmoji ? 0 : 18, alinhamento: 'centro' } }));
            k++;
          }
          feito.push(`${k} elemento(s) de motion.`); break;
        }
        case 'broll': {
          if (!acervo) { feito.push('B-roll: escolha um acervo (Pexels/Pixabay) em Conexões.'); break; }
          let k = 0;
          for (const it of (op.itens || []).slice(0, 8)) {
            const t = mapa(Number(it.t)); if (t == null || !String(it.busca || '').trim()) continue;
            const dur = Math.max(1, Math.min(6, Number(it.duracao) || 2.5));
            log(`B-roll: buscando "${it.busca}"…`);
            const achados = await api('/acervo/buscar', { metodo: 'POST', corpo: { provedor: acervo, busca: String(it.busca), tipo: 'video', orientacao: H > W ? 'vertical' : 'horizontal', quantidade: 5 } }).catch(() => []);
            const escolha = achados.find((x) => (x.duracao || 0) >= dur) || achados[0];
            if (!escolha) { log('  nada encontrado.'); continue; }
            const r = await tarefa('/gerar/acervo', { projeto: P.id, url: escolha.url, nome: String(it.busca).slice(0, 40), autor: escolha.autor, pagina: escolha.pagina }, null, null, { quieto: true });
            if (!P.midia.some((m) => m.id === r.midia.id)) P.midia.push(r.midia);
            ed.mudar(() => { trilhaVideoNoTopo(P, 'B-roll').clipes.push(novoClip('video', { midia: r.midia.id, nome: r.midia.nome, inicio: t, duracao: Math.min(dur, r.midia.duracao || dur), volume: 0, entrada: { tipo: 'nenhuma', dur: 0.2 } })); });
            k++;
          }
          feito.push(`${k} b-roll(s) de acervo.`); break;
        }
        case 'sfx': {
          const itens = [];
          if (op.nosCortes?.som) {
            const p = Math.min(1, Math.max(0, Number(op.nosCortes.proporcao) || 0.5));
            visuais(P).forEach((c, i) => { if (i > 0 && Math.floor(i * p) !== Math.floor((i - 1) * p)) itens.push({ tAgora: Math.max(0, c.inicio - 0.12), som: op.nosCortes.som, volume: op.nosCortes.volume ?? 0.45 }); });
          }
          for (const it of op.itens || []) { const t = mapa(Number(it.t)); if (t != null && it.som) itens.push({ tAgora: t, som: it.som, volume: it.volume ?? 0.6 }); }
          let k = 0;
          for (const it of itens.slice(0, 80)) {
            let m; try { m = await somNoProjeto(ed, String(it.som)); } catch (e) { log(`Som "${it.som}": ${e.message}`); continue; }
            ed.mudar(() => { trilhaAudio(P, 'SFX').clipes.push(novoClip('audio', { midia: m.id, nome: m.nome, inicio: it.tAgora, duracao: Math.max(0.1, m.duracao || 0.6), volume: Math.min(1, Math.max(0.05, Number(it.volume) || 0.5)) })); });
            k++;
          }
          feito.push(`${k} efeito(s) sonoro(s).`); break;
        }
        case 'musica': {
          if (!op.som) { feito.push('Música: nenhuma escolhida.'); break; }
          const m = await somNoProjeto(ed, String(op.som));
          const fim = ed.fim(), dm = Math.max(1, m.duracao || 30), vol = Math.min(0.6, Math.max(0.03, Number(op.volume) || 0.12));
          ed.mudar(() => {
            const tr = trilhaAudio(P, 'Música'); tr.clipes = tr.clipes.filter((c) => !(c.midia && P.midia.find((x) => x.id === c.midia)?.som));
            for (let t = 0; t < fim - 0.05; t += dm) tr.clipes.push(novoClip('audio', { midia: m.id, nome: m.nome, inicio: t, duracao: Math.min(dm, fim - t), volume: vol, fadeIn: t === 0 ? 0.5 : 0, fadeOut: t + dm >= fim ? 1.2 : 0 }));
          });
          feito.push(`Música "${m.nome}" a ${Math.round(vol * 100)}%.`); break;
        }
        default: feito.push(`Não sei fazer "${op.tipo}".`);
      }
    } catch (e) { feito.push(`✗ ${op.tipo}: ${e.message}`); }
  }
  proc.ok(`${receita.length} passo(s) aplicados.`);
  return feito;
}

// ---------------------------------------------------------------- fluxo completo
async function catalogoSons() {
  try {
    const { sons } = await api('/sons');
    const curto = (s) => ({ id: s.id, nome: s.nome, duracao: s.duracao });
    return {
      whoosh: sons.filter((s) => s.categoria === 'Transição/whoosh').slice(0, 30).map(curto),
      impacto: sons.filter((s) => s.categoria === 'Impacto' && (s.duracao || 0) < 4).slice(0, 30).map(curto),
      pop: sons.filter((s) => s.categoria === 'UI/clique').slice(0, 20).map(curto),
      musicas: sons.filter((s) => s.categoria === 'Músicas' && (s.duracao || 0) > 20).slice(0, 40).map(curto),
    };
  } catch { return {}; }
}

/** Analisa a(s) referência(s), pede a receita e aplica no projeto aberto. */
export async function editarPelaReferencia(ed, pedido, log = () => {}) {
  if (!pedido.fontes?.length) throw new Error('Adicione pelo menos uma referência (link ou vídeo).');
  if (!pedido.imitar?.length) throw new Error('Marque o que você quer imitar.');
  const materiais = materiaisDo(ed.projeto);
  if (!materiais.length) throw new Error('Ponha o seu vídeo (o material) na linha do tempo primeiro.');
  await ed.salvar?.();
  const r = await tarefa('/estiloref/analisar', {
    projeto: ed.projeto.id, fontes: pedido.fontes, imitar: pedido.imitar, provedor: pedido.provedor, modelo: pedido.modelo, pedido: pedido.pedido,
    materiais, duracao: ed.fim(), largura: ed.projeto.largura, altura: ed.projeto.altura, sons: await catalogoSons(),
  }, log, null, { titulo: 'Estudando a referência' });
  for (const a of r.analises) log(a.resumo);
  log((r.usouIA ? 'IA: ' : '') + r.explicacao);
  const feito = await aplicarReceita(ed, r.receita, { palavrasLinha: r.palavrasLinha, acervo: pedido.acervo }, log);
  ed.mudar((p) => { p.referencia = { quando: Date.now(), fontes: pedido.fontes, imitar: pedido.imitar, explicacao: r.explicacao, receita: r.receita, analises: r.analises.map((a) => ({ nome: a.nome, folha: a.folha, video: a.video, audio: a.audio })) }; });
  return { ...r, feito };
}

/** Cartão com o resumo da análise (folha de quadros + números). */
export function cartaoAnalise(a) {
  const v = a.video || {};
  return h('div.ref-analise',
    a.folha ? h('img', { src: a.folha, alt: 'Quadros da referência' }) : null,
    h('div', h('b', a.nome),
      h('small', `${v.cortes ?? '?'} cortes (${v.cortesPorMinuto ?? '?'}/min) · plano ~${v.planoMedio ?? '?'} s · ${v.punchPorMinuto ?? 0} punch-in/min · ${a.audio?.musica ? 'com música' : 'sem música'} · ${a.audio?.sfxPorMinuto ?? 0} SFX/min`)));
}
