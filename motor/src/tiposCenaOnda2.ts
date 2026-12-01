// Tipos de cena da onda 2, nas mesmas fichas de dados da onda 1 (formato em tiposCenaCatalogo.ts).
// Figurantes (FIGURANTES) entram com "figurante": n — gente de fundo que não está no plano.
import type { DefTipo } from "./tiposCenaCatalogo";

const PI = Math.PI;
const fig = (n: number, x: number, z: number, rumo: number, acao: string, fases?: [string, number][]) => ({ quem: 9, figurante: n, x, z, rumo, acao, fases });

export const ONDA2: Record<string, DefTipo> = {
  entrevista: {
    atores: [{ quem: 0, x: -0.35, z: 0, rumo: 0.45, padrao: "parado" }, { quem: 1, seFaltar: "figurante", x: 0.7, z: 1.0, rumo: -1.25, acao: "parado" }],
    tomadas: [{ alvo: "cabeca", de: { ang: 0.5, dist: 4.8, alt: 0.1, fov: 36 }, ate: { ang: 0.42, dist: 4.3, alt: 0.05, fov: 34 }, curva: "io", plano: "medio" }],
    letreiro: { modelo: "nome", pos: "baixo", entrada: "desliza" },
  },
  depoimento: {
    atores: [{ quem: 0, x: 0.55, z: 0, rumo: -0.4, padrao: "parado" }],
    tomadas: [{ alvo: [0.2, 1.7, 0], de: { ang: -0.12, dist: 5.6, alt: 0, fov: 34 }, ate: { ang: -0.05, dist: 5.1, alt: -0.05, fov: 34 }, curva: "io", livre: true, plano: "close" }],
    letreiro: { modelo: "nome", pos: "baixo", entrada: "desliza" }, filtro: "foco",
  },
  reacaoGrupo: {
    atores: [
      { quem: 0, x: -0.75, z: 0.2, rumo: 0.15, acao: "surpreso" },
      { quem: 1, seFaltar: "figurante", x: 0.75, z: 0.1, rumo: -0.15, acao: "surpreso" },
      fig(2, -2.0, -0.7, 0.35, "surpreso"),
      fig(4, 2.0, -0.8, -0.35, "surpreso"),
    ],
    tomadas: [{ alvo: [0, 1.6, 0], de: { ang: -0.35, dist: 8.2, alt: 0.2, fov: 40 }, ate: { ang: 0.35, dist: 7.6, alt: 0.1, fov: 40 }, curva: "io", tremor: 0.8, plano: "medio" }],
    letreiro: { modelo: "titulo", pos: "topo", entrada: "carimbo", quando: 0.08 }, flash: 0.05,
  },
  multidao: {
    atores: [
      { quem: 0, x: 0, z: 0.4, rumo: 0, padrao: "acena" },
      fig(0, -1.4, -0.6, 0.3, "comemora", [["comemora", 0], ["acena", 0.5]]),
      fig(1, 1.3, -0.4, -0.3, "acena", [["acena", 0], ["comemora", 0.4]]),
      fig(2, -0.6, -1.7, 0.1, "comemora"),
      fig(3, 0.8, -1.9, -0.1, "pula"),
      fig(4, -2.3, -1.9, 0.4, "acena"),
      fig(5, 2.2, -1.6, -0.4, "comemora"),
      fig(6, -1.5, -3.0, 0.2, "pula"),
      fig(7, 1.6, -3.1, -0.2, "acena"),
    ],
    tomadas: [{ alvo: [0, 1.0, -1.2], de: { ang: 0.1, dist: 6.5, alt: 0.6, fov: 42 }, ate: { ang: -0.15, dist: 9.0, alt: 6.0, fov: 44 }, curva: "io", plano: "geral" }],
    letreiro: { modelo: "titulo", pos: "topo", entrada: "queda" },
  },
  discursoPlateia: {
    atores: [
      { quem: 0, x: 0, z: -1.6, rumo: 0, fases: [["parado", 0], ["acena", 0.55]] },
      fig(0, -1.0, 1.1, PI, "parado"),
      fig(3, 1.0, 1.2, PI, "parado"),
      fig(6, 0.3, 2.4, PI, "parado"),
      fig(4, -1.9, 2.3, PI, "comemora"),
      fig(1, 1.9, 2.5, PI, "parado"),
    ],
    tomadas: [{ alvo: [0, 1.7, -1.6], de: { ang: 0, dist: 0, alt: 0, fov: 38 }, pos: [[0.4, 4.2, 7.8], [0.2, 4.0, 7.0]], curva: "io", plano: "geral" }],
    letreiro: { modelo: "tarja", pos: "baixo", entrada: "digita" },
  },
  terremoto: {
    atores: [{ quem: 0, x: -0.5, z: 0, rumo: 0.3, acao: "surpreso" }, { quem: 1, seFaltar: "pula", x: 0.8, z: -0.4, rumo: -0.3, acao: "surpreso" }],
    tomadas: [{ alvo: "grupo", de: { ang: 0.15, dist: 6.4, alt: 0.6, fov: 40 }, ate: { ang: -0.1, dist: 5.6, alt: 0.4, fov: 40 }, curva: "linear", roll: [0.05, -0.06], tremor: 9, sobe: 0.4, plano: "medio" }],
    letreiro: { modelo: "titulo", pos: "topo", entrada: "pisca" }, filtro: "terremoto",
  },
  sonho: {
    atores: [{ quem: 0, x: 0, z: 0, rumo: 0, padrao: "ri" }],
    tomadas: [{ alvo: "corpo", de: { ang: -0.7, dist: 5.4, alt: 0.4, fov: 38 }, ate: { ang: 0.5, dist: 5.0, alt: 0.6, fov: 38 }, curva: "linear", sobe: 0.5, plano: "medio" }],
    letreiro: { modelo: "sonho", pos: "topo", entrada: "mola" }, filtro: "sonho", velocidade: 0.6,
  },
  pesadelo: {
    atores: [{ quem: 0, x: 0, z: 0, rumo: 0, padrao: "surpreso" }],
    tomadas: [{ alvo: "cabeca", de: { ang: 0.4, dist: 5.0, alt: -0.6, fov: 40 }, ate: { ang: 0.15, dist: 3.6, alt: -0.7, fov: 34 }, curva: "io", roll: [0.16, -0.12], tremor: 1.5, sobe: 0.3, plano: "medio" }],
    letreiro: { modelo: "misterio", pos: "topo", entrada: "pisca" }, filtro: "pesadelo",
  },
  telefoneTocando: {
    atores: [{ quem: 0, x: -0.7, z: 0.2, rumo: 0.6, fases: [["surpreso", 0], ["aponta", 0.55]] }],
    objetos: [{ qual: "objeto", padrao: "telefone", x: 0.75, y: 0, z: 0.2, escala: 0.75, treme: true }],
    tomadas: [{ alvo: [0.1, 1.5, 0.2], de: { ang: -0.15, dist: 6.0, alt: 0.3, fov: 38 }, ate: { ang: 0.05, dist: 5.4, alt: 0.2, fov: 38 }, curva: "io", sobe: 0.3, plano: "medio" }],
    letreiro: { modelo: "telefone", pos: "topo", entrada: "carimbo" },
  },
  mensagemCelular: {
    atores: [{ quem: 0, x: 0, z: 0, rumo: 0, padrao: "pensa" }],
    tomadas: [{ alvo: "cabeca", de: { ang: 0.2, dist: 4.4, alt: 0.4, fov: 36 }, ate: { ang: 0.1, dist: 4.0, alt: 0.3, fov: 36 }, curva: "io", plano: "medio" }],
    letreiro: { modelo: "celular", pos: "meio", entrada: "queda" }, filtro: "desfoca",
  },
  graficoBarras: {
    atores: [{ quem: 0, x: 0.9, z: 0.6, rumo: -0.5, padrao: "aponta" }],
    tomadas: [{ alvo: [0.3, 2.9, 0], de: { ang: -0.1, dist: 6.6, alt: 0.2, fov: 40 }, ate: { ang: 0.05, dist: 6.2, alt: 0.1, fov: 40 }, curva: "io", plano: "medio" }],
    letreiro: { modelo: "barras", pos: "topo", entrada: "queda" },
  },
  pizza: {
    atores: [{ quem: 0, x: -0.9, z: 0.6, rumo: 0.5, fases: [["aponta", 0], ["surpreso", 0.7]] }],
    tomadas: [{ alvo: [-0.3, 2.9, 0], de: { ang: 0.1, dist: 6.6, alt: 0.2, fov: 40 }, ate: { ang: -0.05, dist: 6.2, alt: 0.1, fov: 40 }, curva: "io", plano: "medio" }],
    letreiro: { modelo: "pizza", pos: "topo", entrada: "mola" },
  },
  linhaProducao: {
    atores: [{ quem: 0, x: 1.7, z: 0.4, rumo: -0.6, fases: [["aponta", 0], ["comemora", 0.7]] }],
    objetos: [{ qual: "objeto", padrao: "presente", x: 0, y: -0.25, z: -0.4, escala: 0.6, esteira: { n: 5, de: -3.2, ate: 3.2, voltas: 1.2 } }],
    tomadas: [{ alvo: [0, 1.4, -0.4], de: { ang: 0.35, dist: 6.4, alt: 0.9, fov: 42 }, ate: { ang: 0.2, dist: 6.0, alt: 0.8, fov: 42 }, curva: "linear", sobe: 0.5, plano: "medio" }],
    letreiro: { modelo: "contador", pos: "topo", entrada: "queda" },
  },
  passoAPasso: {
    atores: [{ quem: 0, x: -2.3, z: 0.9, rumo: 0.7, acao: "aponta" }],
    objetos: [
      { qual: "objeto", x: -1.3, y: 0, z: -0.6, escala: 0.9, janela: [0.02, 1], pedestal: "#ffd166" },
      { qual: "objeto", x: 0, y: 0, z: -0.6, escala: 0.9, janela: [0.35, 1], pedestal: "#06d6a0" },
      { qual: "objeto", x: 1.3, y: 0, z: -0.6, escala: 0.9, janela: [0.68, 1], pedestal: "#ef476f" },
    ],
    tomadas: [
      { alvo: [-1.3, 1.7, -0.6], de: { ang: 0.05, dist: 7.6, alt: 0.4, fov: 38 }, ate: { ang: 0, dist: 7.2, alt: 0.3, fov: 38 }, plano: "medio" },
      { alvo: [0, 1.7, -0.6], de: { ang: 0, dist: 7.6, alt: 0.4, fov: 38 }, ate: { ang: 0, dist: 7.2, alt: 0.3, fov: 38 }, plano: "medio" },
      { alvo: [1.3, 1.7, -0.6], de: { ang: -0.05, dist: 7.6, alt: 0.4, fov: 38 }, ate: { ang: -0.05, dist: 7.2, alt: 0.3, fov: 38 }, plano: "medio" },
    ],
    letreiro: { modelo: "passos", pos: "topo", entrada: "mola" },
  },
  receita: {
    atores: [{ quem: 0, x: 0.95, z: 0.4, rumo: -0.5, fases: [["aponta", 0], ["ri", 0.8]] }],
    objetos: [{ qual: "objeto", padrao: "comida", x: -0.35, y: -0.1, z: 0, escala: 1.0, pedestal: "#e9c46a" }],
    tomadas: [{ alvo: [0.2, 2.7, 0], de: { ang: -0.1, dist: 6.6, alt: 0.2, fov: 40 }, ate: { ang: 0.05, dist: 6.2, alt: 0.1, fov: 40 }, curva: "io", plano: "medio" }],
    letreiro: { modelo: "receita", pos: "topo", entrada: "desliza" },
  },
  tutorial: {
    atores: [{ quem: 0, x: -1.0, z: 0.5, rumo: 0.6, acao: "aponta" }],
    objetos: [{ qual: "objeto", x: 0.55, y: 0.15, z: 0, escala: 1.3 }],
    tomadas: [{ alvo: [0.1, 1.7, 0], de: { ang: -0.12, dist: 5.6, alt: 0.3, fov: 38 }, ate: { ang: 0.02, dist: 5.0, alt: 0.2, fov: 38 }, curva: "io", sobe: 0.2, plano: "medio" }],
    letreiro: { modelo: "seta", pos: "topo", entrada: "queda" },
  },
  voceSabia: {
    atores: [{ quem: 0, x: 0, z: 0, rumo: 0, fases: [["pensa", 0], ["surpreso", 0.45]] }],
    objetos: [{ qual: "objeto", padrao: "lampada", x: 0.55, y: 0.55, z: 0.2, escala: 0.6, janela: [0.4, 1] }],
    tomadas: [{ alvo: "cabeca", de: { ang: -0.2, dist: 5.0, alt: 0.3, fov: 38 }, ate: { ang: 0, dist: 4.2, alt: 0.2, fov: 36 }, curva: "io", sobe: 0.6, plano: "medio" }],
    letreiro: { modelo: "voceSabia", pos: "topo", entrada: "queda" }, flash: 0.45,
  },
  dicaRapida: {
    atores: [{ quem: 0, x: 0.5, z: 0.2, rumo: -0.35, padrao: "aponta" }],
    tomadas: [{ alvo: "cabeca", de: { ang: 0.15, dist: 5.0, alt: 0.3, fov: 38 }, ate: { ang: 0.05, dist: 4.4, alt: 0.2, fov: 36 }, curva: "out", sobe: 0.7, plano: "medio" }],
    letreiro: { modelo: "dica", pos: "topo", entrada: "carimbo" },
  },
  erroAcerto: {
    atores: [{ quem: 0, x: 0, z: 0, rumo: 0, fases: [["triste", 0], ["comemora", 0.5]] }],
    tomadas: [
      { alvo: "cabeca", de: { ang: -0.35, dist: 5.0, alt: 0.3, fov: 38 }, ate: { ang: -0.3, dist: 4.7, alt: 0.3, fov: 38 }, sobe: 0.8, plano: "medio" },
      { alvo: "cabeca", de: { ang: 0.35, dist: 5.0, alt: 0.3, fov: 38 }, ate: { ang: 0.3, dist: 4.7, alt: 0.3, fov: 38 }, sobe: 0.8, plano: "medio" },
    ],
    letreiro: { modelo: "erroAcerto", pos: "topo", entrada: "carimbo" },
  },
  quiz: {
    atores: [{ quem: 0, x: 0, z: 0, rumo: 0, padrao: "pensa" }],
    tomadas: [{ alvo: "cabeca", de: { ang: -0.2, dist: 5.0, alt: 0.3, fov: 38 }, ate: { ang: 0.1, dist: 4.6, alt: 0.2, fov: 38 }, curva: "linear", sobe: 1.0, plano: "medio" }],
    letreiro: { modelo: "quiz", pos: "topo", entrada: "queda" },
  },
  respostaQuiz: {
    atores: [{ quem: 0, x: 0, z: 0, rumo: 0, fases: [["pensa", 0], ["comemora", 0.3]] }],
    tomadas: [{ alvo: "cabeca", de: { ang: 0.1, dist: 5.0, alt: 0.3, fov: 38 }, ate: { ang: -0.1, dist: 4.4, alt: 0.2, fov: 36 }, curva: "out", sobe: 1.0, plano: "medio" }],
    letreiro: { modelo: "respostaQuiz", pos: "topo", entrada: "mola" }, flash: 0.28,
  },
  fimCapitulo: {
    atores: [{ quem: 0, x: 0, z: 0, rumo: 0, padrao: "acena" }],
    tomadas: [{ alvo: "cabeca", de: { ang: 0.2, dist: 5.0, alt: 0.2, fov: 38 }, ate: { ang: 0.05, dist: 4.4, alt: 0.1, fov: 36 }, curva: "io", plano: "medio" }],
    letreiro: { modelo: "fim", pos: "baixo", entrada: "mola", quando: 0.6 }, filtro: "iris",
  },
  continua: {
    atores: [{ quem: 0, x: 0, z: 0, rumo: 0, padrao: "pula" }],
    tomadas: [{ alvo: "corpo", de: { ang: -0.3, dist: 5.4, alt: 0.2, fov: 38 }, ate: { ang: 0.1, dist: 4.6, alt: 0.2, fov: 38 }, curva: "linear", plano: "medio" }],
    letreiro: { modelo: "continua", pos: "baixo", entrada: "desliza", quando: 0.4 }, filtro: "congela", congelaEm: 0.4,
  },
  tituloCapitulo: {
    atores: [{ quem: 0, x: [-1.5, 0.5], z: 1.0, rumo: PI / 2, acao: "anda" }],
    tomadas: [{ alvo: [0, 1.6, -2], de: { ang: -0.1, dist: 10, alt: 2.2, fov: 44 }, ate: { ang: 0.1, dist: 8.5, alt: 1.6, fov: 42 }, curva: "io", plano: "geral" }],
    letreiro: { modelo: "capitulo", pos: "topo", entrada: "mola" }, filtro: "cinema",
  },
  creditos: {
    atores: [{ quem: 0, x: -0.6, z: 0, rumo: 0.2, acao: "acena" }, { quem: 1, seFaltar: "pula", x: 0.6, z: -0.2, rumo: -0.2, acao: "acena" }],
    tomadas: [{ alvo: "grupo", de: { ang: 0.1, dist: 5.6, alt: 0.4, fov: 40 }, ate: { ang: -0.1, dist: 7.0, alt: 1.4, fov: 40 }, curva: "io", sobe: -0.6, plano: "medio" }],
    letreiro: { modelo: "creditos", pos: "topo", entrada: "mola" }, filtro: "foco",
  },
};
