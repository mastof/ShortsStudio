// Lugares novos do motor como RECEITAS em dados: chão (ou sala), céu, paleta, neblina/clima e a lista de peças.
// O montador (lugaresMontador.tsx) desenha qualquer receita nas técnicas 3D (3d, palito, cartão, blocos), no
// híbrido, no papel e no recorte, reaproveitando as mesmas peças simples. Para um lugar novo: escreva a receita
// aqui, ponha o item em catalogo/lugares.json e confira numa prancha.
// Medidas na escala dos personagens (pessoa ~2,1 de altura; mesa 0,95; porta 2,6). Personagens ficam perto da
// origem (x -2,5..2,5, z -1,2..1); a câmera fica em z positivo olhando para -z.
import type { Ambiente } from "./estilos";
import type { EspecieArvore } from "./arvoresGLB";

/** Peça: [tipo, x, z, opções]. Tipos: ver PECAS em lugaresMontador.tsx. */
export type Opc = { s?: number; g?: number; y?: number; cor?: string; cor2?: string; n?: number; w?: number; d?: number; h?: number };
export type PecaReceita = [string, number, number, Opc?];
/** Espalhar: [tipo, quantos, zMin, zMax, meia-largura x, escala mín, escala máx, cor?] (deixa o meio livre). */
export type Espalha = [string, number, number, number, number, number, number, string?];
export type TexPiso = "tabua" | "azulejo" | "carpete" | "pedra" | "concreto" | "rocha" | "paralelepipedo" | "terra" | "grama" | "areia" | "neve" | "asfalto";

export type Receita = {
  id: string;
  /** ambiente (céu, chão, luz, neblina) — também alimenta o fundo e a neblina das outras técnicas */
  amb: Ambiente;
  /** sala fechada: paredes, piso e teto (câmera fica dentro) */
  sala?: { parede: string; parede2?: string; piso: TexPiso; corPiso: string; teto: string; rodape?: string; janelas?: number[]; altura?: number; luz?: string; escuro?: boolean; semTeto?: boolean };
  /** exterior: textura do chão */
  terreno?: { tex: TexPiso; cor: string; cor2?: string; grama?: boolean };
  /** água a partir de z0 para o fundo (porto, polo) ou cobrindo tudo (fundo do mar) */
  agua?: { cor: string; z0: number };
  /** hora forçada (rua à noite) */
  hora?: "noite" | "anoitecer";
  /** neblina [perto, longe] (sobrepõe a do céu) */
  neblina?: [number, number];
  clima?: "neve" | "cinza" | "poeira" | "folhas" | "vagalumes";
  /** céu pintado com as cores da receita mesmo no 3D (o céu físico deixaria o vulcão azul) */
  ceuProprio?: boolean;
  pecas: PecaReceita[];
  espalha?: Espalha[];
  /** árvores do tree.js */
  arvores?: { esp: EspecieArvore[]; n: number; z: [number, number]; x: number; alt: [number, number] };
};

const AMB = (ceu: [string, string], chao: string, chao2: string, luz: string, sol: number, neblina: string): Ambiente => ({ ceu, chao, chao2, luz, sol, neblina });
// fileira de n peças iguais ao longo de x
const fila = (tipo: string, n: number, x0: number, x1: number, z: number, o?: Opc): PecaReceita[] => Array.from({ length: n }, (_, i) => [tipo, n === 1 ? x0 : x0 + ((x1 - x0) * i) / (n - 1), z, o]);

export const RECEITAS: Record<string, Receita> = {
  // ------------------------------------------------------------ interiores
  cozinha: {
    id: "cozinha", amb: AMB(["#f3e6d0", "#fbf3e6"], "#e9e1d4", "#d9cfc0", "#fff1dc", 1.0, "#efe4d2"),
    sala: { parede: "#f2dfc0", parede2: "#7fb8a8", piso: "azulejo", corPiso: "#e8e2d8", teto: "#f7f1e6", janelas: [2.6], luz: "#fff0d6" },
    pecas: [
      ["balcao", -2.2, -4.85, { w: 6.2 }], ["fogao", -3.2, -4.8], ["pia", -0.6, -4.8], ["geladeira", -5.0, -4.6], ["armarioAlto", 4.9, -4.6, { cor: "#cfe0d8" }],
      ["prateleira", -2.2, -5.4, { y: 2.3, w: 3.6 }], ["panelas", -2.6, -5.3, { y: 2.42 }],
      ["mesa", 3.2, -2.2, { w: 1.8, d: 1.1, cor: "#b88a5a" }], ["cadeira", 2.5, -1.4, { g: Math.PI }], ["cadeira", 3.9, -1.4, { g: Math.PI }], ["cadeira", 2.5, -3.0], ["cadeira", 3.9, -3.0],
      ["fruteira", 3.2, -2.2, { y: 0.95 }], ["luminaria", 3.2, -2.2], ["luminaria", -2.0, -3.6], ["planta", -5.2, 1.2], ["relogio", 0.6, -5.45, { y: 2.7 }],
      ["balcao", 5.4, 5, { w: 4, g: -Math.PI / 2 }],
    ],
  },
  sala: {
    id: "sala", amb: AMB(["#efe2cf", "#f8efe2"], "#c89a6a", "#b5865a", "#ffe9c8", 1.0, "#e9dcc8"),
    sala: { parede: "#e9d7bd", parede2: "#c97b5a", piso: "tabua", corPiso: "#b98457", teto: "#f6efe4", janelas: [-3.2, 3.2], luz: "#ffe7c4" },
    pecas: [
      ["tapete", 0, -1.6, { w: 6, d: 3.6, cor: "#9d4b4b", cor2: "#e8c27a" }], ["sofa", 0, -4.3, { w: 3.6, cor: "#5b7fa6" }], ["poltrona", -3.8, -2.4, { g: 1.0, cor: "#c98b4a" }],
      ["mesaCentro", 0, -2.6], ["rack", 4.6, -2.2, { g: -Math.PI / 2 }], ["tv", 4.75, -2.2, { g: -Math.PI / 2, y: 0.62 }],
      ["estante", -5.35, 1.0, { g: Math.PI / 2 }], ["planta", 3.0, -4.9], ["planta", -5.2, -4.8, { s: 1.2 }], ["quadro", 0, -5.45, { y: 2.3, w: 1.9, h: 1.1, cor: "#e0a85a" }],
      ["abajur", -2.4, -4.6], ["luminaria", 0, -1.8], ["sofa", 0, 9, { w: 3.6, g: Math.PI, cor: "#5b7fa6" }],
    ],
  },
  quarto: {
    id: "quarto", amb: AMB(["#e7dcef", "#f4eef8"], "#c4a27e", "#b08e6a", "#ffe8cf", 0.95, "#e8dff0"),
    sala: { parede: "#cfd8ef", parede2: "#8e9cc8", piso: "tabua", corPiso: "#c09a70", teto: "#f4f2f8", janelas: [3.4], luz: "#ffe6c8" },
    pecas: [
      ["cama", -2.4, -3.9, { cor: "#f2f2f6", cor2: "#e57373" }], ["criado", -0.5, -4.9], ["abajur", -0.5, -4.9, { y: 0.62, s: 0.6 }], ["criado", -4.3, -4.9],
      ["tapete", -1.6, -1.2, { w: 3.4, d: 2.2, cor: "#7ea7c9", cor2: "#f1e3b8" }], ["armario", 4.9, -3.6, { g: -Math.PI / 2, cor: "#d8b48a" }],
      ["escrivaninha", 4.6, 0.8, { g: -Math.PI / 2 }], ["cadeira", 3.7, 0.8, { g: Math.PI / 2 }], ["quadro", -2.4, -5.45, { y: 2.4, w: 1.4, h: 0.9, cor: "#9bd0a8" }],
      ["estrelasParede", 1.4, -5.45, { y: 2.6 }], ["brinquedos", 1.6, -3.4], ["planta", 2.4, -4.9],
    ],
  },
  salaDeAula: {
    id: "salaDeAula", amb: AMB(["#e3efe6", "#f4f8f2"], "#c9b28e", "#b59c78", "#fff4de", 1.05, "#e6efe6"),
    sala: { parede: "#e8e2c8", parede2: "#7fa88a", piso: "tabua", corPiso: "#c7a77c", teto: "#f6f4ec", janelas: [], luz: "#fff6e4" },
    pecas: [
      ["lousa", 0, -5.42, { w: 5.4 }], ["mesaProfessor", -3.6, -3.6], ["globo", -3.9, -3.6, { y: 0.95 }], ["livros", -3.2, -3.5, { y: 0.95 }],
      ["janelaLateral", 5.95, -2, { n: 3 }], ["relogio", 3.8, -5.42, { y: 2.9 }], ["cartaz", -5.95, -1, { g: Math.PI / 2, cor: "#f6c85f" }],
      ["carteira", -4.6, -2.2], ["carteira", -2.6, -2.2], ["carteira", 2.6, -2.2], ["carteira", 4.6, -2.2], ...fila("carteira", 4, -4.5, 4.5, 3.4), ...fila("carteira", 4, -4.5, 4.5, 6.2),
      ["luminariaTubo", -2, -1], ["luminariaTubo", 2, -1], ["luminariaTubo", -2, 4], ["luminariaTubo", 2, 4], ["estante", 5.35, 4.5, { g: -Math.PI / 2 }],
    ],
  },
  laboratorio: {
    id: "laboratorio", amb: AMB(["#dfeef3", "#f2f8fa"], "#cfd8dc", "#bcc7cc", "#eef8ff", 1.0, "#e2eef2"),
    sala: { parede: "#e6eef0", parede2: "#4f9ab0", piso: "azulejo", corPiso: "#d8e2e4", teto: "#f4f8f8", janelas: [], luz: "#eef7ff" },
    pecas: [
      ["bancadaLab", -3.2, -4.5, { w: 4.4 }], ["bancadaLab", 3.2, -4.5, { w: 4.4 }], ["frascos", -3.6, -4.5, { y: 1.0 }], ["frascos", 2.8, -4.5, { y: 1.0, n: 2 }],
      ["microscopio", -1.8, -4.4, { y: 1.0 }], ["tela", 3.8, -4.7, { y: 1.0 }], ["armarioVidro", 5.2, -1.2, { g: -Math.PI / 2 }], ["armarioVidro", -5.2, -1.0, { g: Math.PI / 2 }],
      ["bancadaLab", -5.1, 2.6, { w: 3.2, g: Math.PI / 2 }], ["frascos", -5.1, 2.6, { y: 1.0, n: 3, g: Math.PI / 2 }], ["bancadaLab", 0, 9.5, { w: 4.8, g: Math.PI }], ["quadroBranco", 0, -5.42, { y: 2.1 }], ["luminariaTubo", -2.6, -2.5], ["luminariaTubo", 2.6, -2.5], ["luminariaTubo", 0, 3],
      ["extintor", -5.6, -4.8],
    ],
  },
  museu: {
    id: "museu", amb: AMB(["#ece6dc", "#f6f1ea"], "#d8cfc2", "#c6bcae", "#fff4e4", 1.0, "#ebe4d8"),
    sala: { parede: "#efe8dc", parede2: "#8a6f5a", piso: "pedra", corPiso: "#d6cbbb", teto: "#f8f4ee", janelas: [], altura: 4.4, luz: "#fff2de" },
    pecas: [
      ["pedestal", -3.4, -3.2, { cor2: "vaso" }], ["pedestal", 3.4, -3.2, { cor2: "busto" }], ["vitrine", 0, -4.4, { cor2: "#e0b040" }],
      ["esqueleto", -3.6, 2.8, { g: 0.4 }], ["pedestal", 3.8, 3.2, { cor2: "vaso", cor: "#3e7dbb" }],
      ["quadro", -2.6, -5.45, { y: 2.4, w: 1.6, h: 1.2, cor: "#6f8fbf" }], ["quadro", 2.6, -5.45, { y: 2.4, w: 1.4, h: 1.7, cor: "#c97b4a" }],
      ["quadro", -5.95, -1.5, { y: 2.4, g: Math.PI / 2, w: 1.8, h: 1.2, cor: "#7fae6a" }], ["quadro", 5.95, -1.5, { y: 2.4, g: -Math.PI / 2, w: 1.2, h: 1.5, cor: "#b06aa8" }],
      ["corda", -1.7, -3.6, { w: 3.4 }], ["banco", 0, 4.2, { w: 2.4 }], ["spot", -2.6, -3], ["spot", 2.6, -3], ["spot", 0, -4.4],
    ],
  },
  biblioteca: {
    id: "biblioteca", amb: AMB(["#e8dcc6", "#f4ecdc"], "#8a5a3a", "#74482c", "#ffe2b8", 0.95, "#dccdb2"),
    sala: { parede: "#d9c6a4", parede2: "#6e4630", piso: "tabua", corPiso: "#8f6040", teto: "#efe4d0", janelas: [], altura: 4.2, luz: "#ffe0b0" },
    pecas: [
      ...fila("estante", 4, -4.6, 4.6, -5.1, { h: 3.6 }),
      ["estante", -5.4, -2.2, { g: Math.PI / 2, h: 3.6 }], ["estante", -5.4, 1.4, { g: Math.PI / 2, h: 3.6 }], ["estante", 5.4, -2.2, { g: -Math.PI / 2, h: 3.6 }], ["estante", 5.4, 1.4, { g: -Math.PI / 2, h: 3.6 }],
      ["mesa", -3.2, -2.4, { w: 2.2, d: 1.1, cor: "#6e4630" }], ["abajurVerde", -3.2, -2.4, { y: 0.95 }], ["livros", -2.6, -2.3, { y: 0.95 }], ["cadeira", -3.2, -1.5, { g: Math.PI, cor: "#5a3a26" }],
      ["mesa", 3.2, -2.4, { w: 2.2, d: 1.1, cor: "#6e4630" }], ["abajurVerde", 3.2, -2.4, { y: 0.95 }], ["cadeira", 3.2, -1.5, { g: Math.PI, cor: "#5a3a26" }],
      ["tapete", 0, -1.2, { w: 3.2, d: 6, cor: "#7a2e2e", cor2: "#d4a95a" }], ["escada", 1.8, -4.4, { g: 0.2 }], ["globo", -1.6, -4.5, { y: 0 , s: 1.5}],
      ...fila("estante", 3, -4, 4, 10, { h: 3.6, g: Math.PI }), ["luminaria", 0, -1.2],
    ],
  },
  tribunal: {
    id: "tribunal", amb: AMB(["#e6dccb", "#f2ebde"], "#7a5236", "#664430", "#ffe6c4", 1.0, "#ddd0ba"),
    sala: { parede: "#e7dcc6", parede2: "#6a4a32", piso: "tabua", corPiso: "#8a5c3c", teto: "#f2ece0", janelas: [], altura: 4.4, luz: "#fff0d8" },
    pecas: [
      ["juiz", 0, -4.4], ["brasao", 0, -5.42, { y: 3.4 }], ["bandeiraMastro", -2.6, -4.9], ["bandeiraMastro", 2.6, -4.9, { cor: "#3a6fb0" }],
      ["depoimento", 3.0, -3.2, { g: -0.5 }], ["mesaAdvogado", -2.6, 1.0], ["mesaAdvogado", 2.6, 1.0], ["cadeira", -2.6, 1.8, { g: Math.PI, cor: "#5a3a26" }], ["cadeira", 2.6, 1.8, { g: Math.PI, cor: "#5a3a26" }],
      ...fila("bancoIgreja", 2, -3.2, 3.2, 6.6, { w: 3.4 }), ...fila("bancoIgreja", 2, -3.2, 3.2, 8.6, { w: 3.4 }), ["grade", 0, 4.8, { w: 10 }],
      ["janelaAlta", -5.95, -2, { g: Math.PI / 2 }], ["janelaAlta", 5.95, -2, { g: -Math.PI / 2 }],
    ],
  },
  palco: {
    id: "palco", amb: AMB(["#1a1420", "#2a1e2e"], "#6a4a34", "#54382a", "#ffe0b8", 0.8, "#1c1520"),
    sala: { parede: "#2a1e26", parede2: "#1a1218", piso: "tabua", corPiso: "#8a6040", teto: "#16101a", janelas: [], altura: 6, escuro: true, luz: "#ffd8a8" },
    pecas: [
      ["cortinaFundo", 0, -5.2, { w: 12 }], ["cortina", -5.2, -2.0, { cor: "#a8202c" }], ["cortina", 5.2, -2.0, { cor: "#a8202c" }], ["bambolina", 0, -1.2, { w: 12 }],
      ["holofote", -3.2, 4.4, { g: Math.PI }], ["holofote", 3.2, 4.4, { g: Math.PI }], ["focoLuz", 0, 0], ["ribalta", 0, 2.4, { w: 10 }],
      ["plateia", 0, 7.0], ["caixaCena", -3.6, -3.6, { cor: "#3e7dbb" }], ["arvoreCena", 3.8, -4.0],
    ],
  },
  caverna: {
    id: "caverna", amb: AMB(["#2a2430", "#3a3240"], "#6e6058", "#5a4e48", "#ffb070", 0.7, "#231d26"),
    sala: { parede: "#5e5250", piso: "rocha", corPiso: "#6e625a", teto: "#4a403e", janelas: [], altura: 5.5, escuro: true, luz: "#ffb070", semTeto: true },
    pecas: [
      ["paredeRocha", 0, -5.4, { w: 16 }], ["paredeRocha", -6.4, 2, { w: 18, g: Math.PI / 2 }], ["paredeRocha", 6.4, 2, { w: 18, g: -Math.PI / 2 }], ["tetoRocha", 0, 3],
      ["estalactite", -2.8, -2.6], ["estalactite", 1.6, -3.8, { s: 1.4 }], ["estalactite", 3.6, -1.2, { s: 0.8 }], ["estalactite", -4.2, 1.4], ["estalactite", 0.6, 4.6, { s: 1.2 }],
      ["estalagmite", -3.8, -3.6, { s: 1.3 }], ["estalagmite", 4.2, -3.2], ["estalagmite", -5.0, 0.4, { s: 0.8 }], ["estalagmite", 4.8, 3.8, { s: 1.1 }],
      ["cristal", -4.6, -4.4, { cor: "#7ad8ff" }], ["cristal", 3.4, -4.7, { cor: "#c58aff", s: 1.3 }], ["cristal", 5.2, 0, { cor: "#7ad8ff", s: 0.8 }],
      ["tocha", -2.2, -5.1], ["tocha", 2.6, -5.1], ["poca", 2.4, -1.6, { cor: "#2f6f8a" }], ["rocha", -1.8, -4.2, { s: 1.4 }], ["rocha", 1.0, -4.6],
    ],
    clima: "poeira",
  },

  // ------------------------------------------------------------ exteriores
  fazenda: {
    id: "fazenda", amb: AMB(["#86ccff", "#fff1d2"], "#a8cf6a", "#90b858", "#fff1d0", 1.3, "#f1efd6"),
    terreno: { tex: "grama", cor: "#a8cf6a", cor2: "#90b858", grama: true },
    pecas: [
      ["celeiro", -4.6, -11, { g: 0.25 }], ["silo", -0.6, -13], ["casaFazenda", 7.4, -12, { g: -0.3 }], ["cerca", 0, -4.2, { w: 22 }],
      ["feno", 4.0, -6.2], ["feno", 5.2, -6.8, { g: 0.6 }], ["feno", 4.5, -7.8, { y: 0 }], ["trator", -6.4, -5.6, { g: 0.6 }], ["carrinho", 3.4, -2.6, { g: -0.4 }],
      ["plantacao", -5, -20, { w: 16 }], ["plantacao", 9, -20, { w: 10 }], ["morro", -16, -34, { s: 1.4 }], ["morro", 14, -38, { s: 1.8 }], ["galinha", 2.6, -3.2], ["galinha", 3.2, -3.6, { g: 2 }],
    ],
    arvores: { esp: ["carvalho", "bordo", "cerejeira"], n: 7, z: [-22, -5], x: 16, alt: [5.5, 8] },
  },
  porto: {
    id: "porto", amb: AMB(["#7cc4f2", "#e8f4fa"], "#a7a29a", "#928c84", "#fff2dc", 1.25, "#dcebf2"),
    terreno: { tex: "concreto", cor: "#a7a29a", cor2: "#938d86" },
    agua: { cor: "#2f7fb6", z0: -4.5 },
    pecas: [
      ["cais", 0, -4.0, { w: 30 }], ["navio", -5.5, -11, { cor: "#c8402e" }], ["navioCarga", 7, -15, { cor: "#2f5f8f" }], ["barco", 1.2, -7.2, { cor: "#f2f2f2" }],
      ["guindaste", 5.2, -2.6], ["container", -5.2, -1.6, { cor: "#d8582e" }], ["container", -5.2, -1.6, { y: 1.3, cor: "#3e7dbb", g: 0.06 }], ["container", -7.6, -0.6, { cor: "#3a9a5a", g: 0.1 }],
      ["caixas", 3.0, -1.6], ["barril", 2.4, -2.6], ["barril", 2.0, -2.2], ["poste", -2.8, -3.4], ["poste", 3.6, -3.4], ["cabeco", -1.2, -3.6], ["cabeco", 1.4, -3.6],
      ["farol", -14, -24], ["gaivotas", 0, -6],
    ],
  },
  estacaoTrem: {
    id: "estacaoTrem", amb: AMB(["#8ec8f0", "#eef4f6"], "#b0aaa2", "#9c968e", "#fff2dc", 1.2, "#e0e8ee"),
    terreno: { tex: "paralelepipedo", cor: "#b0aaa2", cor2: "#9c968e" },
    pecas: [
      ["plataforma", 0, -1.0, { w: 34 }], ["trilhos", 0, -5.6, { w: 60 }], ["trem", -3, -5.6], ["cobertura", 0, -2.2, { w: 18 }],
      ["banco", -3.6, -0.4, { w: 1.8 }], ["banco", 3.8, -0.4, { w: 1.8 }], ["relogioPoste", 1.8, -2.6], ["placa", -1.6, -2.6, { cor: "#2f5f8f" }], ["lixeira", 5.6, -0.6],
      ["predioBaixo", -9, -13, { cor: "#c98b6a" }], ["predioBaixo", 2, -14, { cor: "#d8c09a", h: 6 }], ["predioBaixo", 11, -13, { cor: "#9bb0c8" }], ["poste", -7, -2.6], ["poste", 7.6, -2.6],
      ["estacaoPredio", 0, 15, { g: Math.PI }],
    ],
  },
  mercado: {
    id: "mercado", amb: AMB(["#80c6f4", "#fff0d6"], "#c9b79a", "#b8a486", "#fff0d2", 1.3, "#f4e8d4"),
    terreno: { tex: "paralelepipedo", cor: "#c9b79a", cor2: "#b8a486" },
    pecas: [
      ["barraca", -4.2, -3.4, { cor: "#e0453a", cor2: "laranja" }], ["barraca", 0, -4.6, { cor: "#2f8f5a", cor2: "verde" }], ["barraca", 4.2, -3.4, { cor: "#3e6fc0", cor2: "peixe" }],
      ["barraca", -5.6, 1.8, { cor: "#e8b030", g: Math.PI / 2, cor2: "pao" }], ["barraca", 5.6, 1.8, { cor: "#b04a9a", g: -Math.PI / 2, cor2: "flor" }],
      ["caixas", -2.2, -2.6], ["caixas", 2.4, -2.2, { s: 0.8 }], ["carrinho", -1.4, 2.6, { g: 0.5 }], ["varal", 0, -6.4, { w: 12 }],
      ["predioBaixo", -8, -12, { cor: "#e8a87c" }], ["predioBaixo", -1, -13, { cor: "#f2d4a0", h: 7 }], ["predioBaixo", 7, -12, { cor: "#a8c8d8" }],
      ["barraca", -2.8, 10.5, { cor: "#e0453a", g: Math.PI, cor2: "laranja" }], ["barraca", 2.8, 10.5, { cor: "#2f8f5a", g: Math.PI, cor2: "verde" }],
    ],
  },
  ruaNoite: {
    id: "ruaNoite", amb: AMB(["#0f1838", "#2c3568"], "#4a4a52", "#3c3c44", "#b9c8ff", 0.6, "#1e2448"), hora: "noite",
    terreno: { tex: "asfalto", cor: "#5a5856", cor2: "#4a4846" },
    pecas: [
      ["rua", 0, -4.6, { w: 70 }], ["calcada", 0, -1.6, { w: 70 }], ["calcada", 0, -8.2, { w: 70 }],
      ["predioNoite", -9, -12, { h: 9, cor: "#5a4a6a" }], ["predioNoite", -3.4, -11, { h: 6, cor: "#6a5048" }], ["predioNoite", 2.2, -12, { h: 11, cor: "#48566a" }], ["predioNoite", 8, -11, { h: 7, cor: "#5a5a48" }], ["predioNoite", 14, -12, { h: 10, cor: "#4a4a62" }],
      ["neon", -3.4, -9.4, { y: 3.6, cor: "#ff4fa0" }], ["neon", 8, -9.4, { y: 3.2, cor: "#4ff0ff" }],
      ["poste", -5, -2.4], ["poste", 0.6, -2.4], ["poste", 6, -2.4], ["hidrante", 2.6, -1.4], ["lixeira", -2.6, -1.6], ["carroParado", -6.6, -3.6, { cor: "#c83a3a" }], ["carroParado", 5.0, -5.6, { cor: "#3a6ac8", g: Math.PI }],
      ["predioNoite", -6, 15, { h: 8, cor: "#4a4a62", g: Math.PI }], ["predioNoite", 6, 15, { h: 10, cor: "#5a4a6a", g: Math.PI }],
    ],
  },
  parque: {
    id: "parque", amb: AMB(["#84cdff", "#effae6"], "#94c860", "#80b44e", "#fff3d6", 1.3, "#e4f2da"),
    terreno: { tex: "grama", cor: "#94c860", cor2: "#80b44e", grama: true },
    pecas: [
      ["caminho", 0, -2, { w: 3, d: 40 }], ["chafariz", 0, -7.5], ["banco", -3.4, -2.6, { g: 0.3 }], ["banco", 3.6, -2.8, { g: -0.3 }], ["poste", -2.6, -5.2], ["poste", 2.8, -5.2],
      ["lago", 7, -10, { s: 1.4 }], ["patos", 7, -10], ["canteiro", -5.4, -5.4], ["canteiro", 4.2, 1.6, { g: 0.8 }], ["lixeira", 2.4, -1.2], ["balanço", -8, -9, { g: 0.4 }],
    ],
    arvores: { esp: ["carvalho", "bordo", "betula", "cerejeira"], n: 10, z: [-20, 6], x: 15, alt: [5, 7.5] },
    clima: "folhas",
  },
  piramides: {
    id: "piramides", amb: AMB(["#7cc2ee", "#ffe4b4"], "#e6c07a", "#d6aa62", "#fff0d0", 1.45, "#f8dfb4"),
    terreno: { tex: "areia", cor: "#e6c07a", cor2: "#d8ac62" },
    pecas: [
      ["piramide", -9, -48, { s: 11 }], ["piramide", 12, -64, { s: 15 }], ["piramide", 30, -72, { s: 8 }], ["esfinge", -4.6, -9, { g: 0.5 }], ["obelisco", 4.6, -6.6],
      ["duna", -14, -16, { s: 1.4 }], ["duna", 16, -14], ["palmeira", 6.8, -4.2], ["palmeira", 7.8, -5.4, { s: 0.85 }], ["rocha", -3.4, -2.6, { cor: "#c9a068" }], ["rocha", 3.2, -1.8, { cor: "#c9a068", s: 0.7 }],
      ["camelo", -7.4, -4.4, { g: 0.8 }], ["blocoPedra", 2.6, -4.2], ["blocoPedra", 3.4, -4.6, { g: 0.4 }],
    ],
    neblina: [70, 240], clima: "poeira",
  },
  vulcao: {
    id: "vulcao", amb: AMB(["#5a2a2a", "#e07a4a"], "#4a3a36", "#3a2e2a", "#ffb080", 1.0, "#8a4a3a"),
    terreno: { tex: "rocha", cor: "#4a3e3a", cor2: "#3a302c" },
    pecas: [
      ["vulcao", 0, -78, { s: 1.2 }], ["lavaRio", -3, -12, { w: 2, d: 18, g: 0.35 }], ["lavaRio", 6, -14, { w: 1.4, d: 14, g: -0.5 }], ["poca", 4.2, -4.6, { cor: "lava" }],
      ["rocha", -4.2, -3.6, { cor: "#3a302e", s: 1.6 }], ["rocha", 3.6, -2.4, { cor: "#3a302e" }], ["rocha", -2.4, -6, { cor: "#2e2624" }], ["rocha", 6.4, -8, { cor: "#2e2624", s: 2 }], ["rocha", -8, -10, { cor: "#2e2624", s: 2.4 }],
      ["fumaca", 0, -78, { s: 1.2 }], ["arvoreSeca", -6.4, -4.4], ["arvoreSeca", 7.4, -5.2, { s: 0.8 }], ["morro", -18, -30, { s: 1.6, cor: "#3a2e2a" }], ["morro", 18, -32, { s: 1.8, cor: "#3a2e2a" }],
    ],
    neblina: [26, 110], clima: "cinza", ceuProprio: true,
  },
  polo: {
    id: "polo", amb: AMB(["#8cc4ee", "#eef6fc"], "#eef3f8", "#dfe7f0", "#f4f8ff", 1.2, "#e6eef8"),
    terreno: { tex: "neve", cor: "#f2f6fa", cor2: "#e2eaf2" },
    agua: { cor: "#2a6a96", z0: -12 },
    pecas: [
      ["iglu", -4.4, -5.2, { g: 0.4 }], ["blocoGelo", 3.6, -4.2], ["blocoGelo", 4.6, -5.0, { s: 0.7, g: 0.7 }], ["blocoGelo", -2.4, -3.2, { s: 0.5 }],
      ["pinguim", 2.2, -2.6, { g: -0.4 }], ["pinguim", 2.9, -3.0, { g: 0.2, s: 0.8 }], ["pinguim", 3.6, -2.4, { g: -0.8, s: 0.9 }], ["pinguim", -6, -2.8, { g: 0.6 }],
      ["icebergue", -6, -20, { s: 1.4 }], ["icebergue", 9, -24, { s: 2 }], ["icebergue", 22, -32, { s: 1.2 }], ["montanhaGelo", -18, -42, { s: 2 }], ["montanhaGelo", 14, -48, { s: 2.6 }],
      ["placaGelo", 5, -14], ["placaGelo", -2, -16, { s: 1.4 }], ["bandeiraMastro", -6.4, -6.6, { cor: "#e63946" }],
    ],
    neblina: [40, 140], clima: "neve",
  },
  selva: {
    id: "selva", amb: AMB(["#7cc2a0", "#dff0d4"], "#5e9a44", "#4a8436", "#fff4d6", 1.1, "#bcd8b0"),
    terreno: { tex: "terra", cor: "#6a8a3e", cor2: "#567a32", grama: true },
    pecas: [
      ["palmeira", -5.6, -3.8, { s: 1.4 }], ["palmeira", 6.2, -6.2, { s: 1.6 }], ["palmeira", -9, -10, { s: 1.8 }], ["palmeira", 9.6, -12, { s: 1.5 }],
      ["samambaia", -3.4, -2.4], ["samambaia", 3.8, -2.0, { s: 1.2 }], ["samambaia", -6.6, -1.0], ["samambaia", 5.6, 0.6, { s: 0.9 }], ["samambaia", -2.0, -5.6, { s: 1.3 }], ["samambaia", 2.2, -6.4],
      ["cipo", -3.2, -4.2], ["cipo", 2.8, -5.2, { s: 1.2 }], ["cipo", 0.2, -8, { s: 1.4 }], ["florTropical", -2.6, -1.6], ["florTropical", 3.0, -1.0, { cor: "#ff8c2a" }],
      ["rio", 0, -12, { w: 50, d: 4 }], ["rocha", 4.4, -4.0, { cor: "#6a6a5a" }], ["papagaio", -5.4, -3.6, { y: 3.6 }], ["cogumelo", -1.6, -3.2], ["tronco", 4.8, -2.6, { g: 0.8 }],
    ],
    arvores: { esp: ["mogno", "mogno", "carvalho"], n: 12, z: [-24, 6], x: 16, alt: [9, 13] },
    neblina: [12, 60], clima: "vagalumes",
  },
  cemiterio: {
    id: "cemiterio", amb: AMB(["#5a6a8a", "#b8c0cc"], "#6a7a5a", "#5a6a4c", "#d8dcf0", 0.85, "#9aa4b4"),
    terreno: { tex: "grama", cor: "#6a7a5a", cor2: "#5a6a4c", grama: true },
    pecas: [
      ["lapide", -3.4, -3.0], ["lapide", -1.6, -3.6, { g: 0.1, cor2: "cruz" }], ["lapide", 2.0, -3.2, { g: -0.15 }], ["lapide", 3.8, -3.8, { cor2: "cruz" }], ["lapide", -4.6, -5.6, { g: 0.2 }],
      ["lapide", -2.2, -6.2, { cor2: "cruz" }], ["lapide", 1.2, -6.0], ["lapide", 4.0, -6.6, { g: -0.2 }], ["lapide", -6.0, -2.4, { cor2: "cruz" }], ["lapide", 6.2, -2.6],
      ["mausoleu", 0, -11], ["cercaFerro", 0, -15, { w: 30 }], ["arvoreSeca", -6.6, -7.6, { s: 1.4 }], ["arvoreSeca", 7.4, -8.4, { s: 1.2 }], ["corvo", -6.0, -7.6, { y: 3.1 }],
      ["poste", 3.2, -1.8], ["morro", -16, -30, { s: 1.2, cor: "#4a5a4a" }], ["morro", 16, -32, { s: 1.5, cor: "#4a5a4a" }], ["lua", -10, -60],
    ],
    neblina: [10, 60],
  },
};

/** Ambiente da receita (estilos.ts usa quando o lugar não é um dos antigos). */
export function ambienteReceita(lugar: string): Ambiente | undefined { return RECEITAS[lugar]?.amb; }
/** O lugar é uma sala fechada? (câmera presa dentro, luz de interior) */
export const receitaInterna = (lugar?: string) => !!(lugar && RECEITAS[lugar]?.sala);
