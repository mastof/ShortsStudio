// Tela "Editar pela referência": o usuário manda o material dele + uma ou mais referências, marca o que quer
// imitar e o ShortsStudio cria o projeto, põe o material na linha do tempo e abre o editor, que analisa a
// referência e aplica a edição (web/editor/referencia.js).
import { api, h, aviso, comProcesso, enviarArquivo } from './api.js';

export async function abrir(tela) {
  const { formReferencia } = await import('./editor/referencia.js');
  const arquivos = [];
  const lista = h('div.ref-lista');
  const pintar = () => lista.replaceChildren(...(arquivos.length ? arquivos.map((a, i) => h('div.ref-item',
    h('span.ref-icone', a.type.startsWith('audio') ? '🎙' : a.type.startsWith('image') ? '🖼' : '🎬'),
    h('div', h('b', a.name), h('small', `${(a.size / 1e6).toFixed(1)} MB`)),
    h('button.botao.pequeno', { type: 'button', onclick: () => { arquivos.splice(i, 1); pintar(); } }, '×'))) : [h('p.dica', 'Nenhum arquivo ainda. Os vídeos entram em sequência, na ordem da lista.')]));
  const entrada = h('input', { type: 'file', accept: 'video/*,audio/*,image/*', multiple: true, style: { display: 'none' } });
  entrada.addEventListener('change', () => { arquivos.push(...entrada.files); entrada.value = ''; pintar(); });
  const formato = h('select', h('option', { value: 'short' }, 'Vertical 9:16 (Shorts, Reels, TikTok)'), h('option', { value: 'quadrado' }, 'Quadrado 1:1'), h('option', { value: 'paisagem' }, 'Horizontal 16:9'));
  const nome = h('input', { type: 'text', placeholder: 'Nome do projeto (opcional)' });
  const form = await formReferencia();
  const bIr = h('button.botao.primario', '✦ Criar e editar no estilo da referência');
  bIr.addEventListener('click', async () => {
    const pedido = form.valor();
    if (!arquivos.length) return aviso('Envie o seu vídeo (o material) primeiro.', 'info');
    if (!pedido.fontes.length) return aviso('Adicione pelo menos uma referência (link ou vídeo).', 'info');
    if (!pedido.imitar.length) return aviso('Marque o que você quer imitar.', 'info');
    bIr.disabled = true;
    try {
      const p = await api('/projetos', { metodo: 'POST', corpo: { nome: nome.value.trim() || arquivos[0].name.replace(/\.[^.]+$/, '').slice(0, 48), formato: formato.value } });
      const midias = [];
      for (const a of arquivos) midias.push(await comProcesso('Enviando ' + a.name, (pr) => enviarArquivo(p.id, a, (fr) => pr.progresso(fr, fr >= 1 ? 'Lendo o arquivo…' : null))));
      const proj = await api(`/projetos/${p.id}`);
      proj.midia.push(...midias.filter((m) => !proj.midia.some((x) => x.id === m.id)));
      const trVideo = proj.trilhas.find((t) => t.tipo === 'video');
      const trVoz = proj.trilhas.find((t) => t.tipo === 'audio');
      let t = 0, tAudio = 0;
      const id = () => Math.random().toString(36).slice(2, 10);
      for (const m of midias) {
        const base = { id: id(), midia: m.id, nome: m.nome, x: 0, y: 0, escala: 1, rot: 0, opacidade: 1 };
        if (m.tipo === 'audio') { trVoz.clipes.push({ id: id(), tipo: 'audio', midia: m.id, nome: m.nome, inicio: tAudio, duracao: m.duracao || 4, corte: 0, velocidade: 1, volume: 1, fadeIn: 0, fadeOut: 0 }); tAudio += m.duracao || 4; continue; }
        const dur = m.tipo === 'imagem' ? 4 : Math.max(0.2, m.duracao || 4);
        trVideo.clipes.push({ ...base, tipo: m.tipo === 'imagem' ? 'imagem' : 'video', inicio: t, duracao: dur, ajuste: 'cobrir', ...(m.tipo === 'imagem' ? {} : { corte: 0, velocidade: 1, volume: 1, fadeIn: 0, fadeOut: 0 }) });
        t += dur;
      }
      proj.nomeado = true;
      proj.pedidoReferencia = pedido;
      await api(`/projetos/${p.id}`, { metodo: 'PUT', corpo: proj });
      location.hash = `#/editor/${p.id}`;
    } catch (e) { aviso(e.message, 'erro', 9000); }
    bIr.disabled = false;
  });
  pintar();
  tela.replaceChildren(h('div.pagina.ref-pagina',
    h('h1', 'Editar pela referência'),
    h('p', 'Mande o seu vídeo e um ou mais vídeos de referência. O ShortsStudio estuda o estilo da referência (ritmo dos cortes, legenda, zoom, transições, cor, sons, textos) e edita o SEU vídeo desse jeito, pronto no editor para ajustar e exportar.'),
    h('div.ref-colunas',
      h('section.ref-bloco', h('h2', '1. Seu material'), lista, h('div.linha-botoes', h('button.botao', { type: 'button', onclick: () => entrada.click() }, 'Escolher arquivos'), entrada), h('label.campo', h('span', 'Formato'), formato), h('label.campo', h('span', 'Nome'), nome)),
      h('section.ref-bloco', h('h2', '2. Referência e o que imitar'), form.el)),
    h('div.linha-botoes', bIr)));
}
