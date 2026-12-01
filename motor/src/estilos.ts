// As três peles do motor. Cada uma decide material, luz, céu, contorno, entrada das peças e tipografia;
// os tipos de cena e o kit de mundo são os mesmos para as três.
import type { Estilo, Lugar } from "./tipos";
import { ambienteReceita } from "./lugaresCatalogo";

export type Pele = {
  nome: string;
  material: "papel" | "toon" | "pbr";
  pos?: { ao: boolean; abertura: number; bloom: number; ambiente: number; exposicao: number }; // acabamento de cinema (pos.tsx)
  contorno: number; // espessura do contorno de tinta (0 = sem)
  corContorno: string;
  personagem2D: boolean; // personagens planos (cartões) ou 3D
  entrada: "dobradica" | "quique" | "queda";
  sombraSuave: boolean;
  fonte: "Fredoka" | "LilitaOne" | "Bricolage";
  rotulo: { fundo: string; texto: string; borda: string; sombra: string };
  granulado: number; // textura de grão por cima (0..1)
  vinheta: number;
  miniatura: boolean; // "lente de miniatura" (desfoca em cima e embaixo)
};

export const PELES: Record<Estilo, Pele> = {
  // Livro pop-up: cartolina impressa, peças que levantam numa dobradiça, sombra macia, lente de miniatura.
  papel: {
    nome: "Papercraft", material: "papel", contorno: 0, corContorno: "#ffffff", personagem2D: true, entrada: "dobradica",
    sombraSuave: true, fonte: "Fredoka", rotulo: { fundo: "#fffaf0", texto: "#3a2a1e", borda: "#e8dcc6", sombra: "rgba(60,40,20,.35)" },
    granulado: 0, vinheta: 0, miniatura: false, // grão, vinheta e tilt-shift vêm da lente da skill (papelMundo.tsx)
  },
  // 3D de desenho animado: material físico, luz de estúdio refletida, oclusão de ambiente e desfoque de lente.
  "3d": {
    nome: "3D", material: "pbr", contorno: 0, corContorno: "#1a1a2e", personagem2D: false, entrada: "quique",
    sombraSuave: true, fonte: "LilitaOne", rotulo: { fundo: "#ffffff", texto: "#1d2340", borda: "#1d2340", sombra: "rgba(10,15,40,.35)" },
    granulado: 0.04, vinheta: 0.3, miniatura: false,
    pos: { ao: true, abertura: 0.0009, bloom: 0, ambiente: 0.4, exposicao: 0.95 },
  },
  // Boneco palito 3D (chibi preto lustroso) no mundo rico: o foco é a atuação (rig com IK e movimento fluido).
  palito: {
    nome: "Palito", material: "pbr", contorno: 0, corContorno: "#1a1a2e", personagem2D: false, entrada: "quique",
    sombraSuave: true, fonte: "LilitaOne", rotulo: { fundo: "#ffffff", texto: "#16161c", borda: "#16161c", sombra: "rgba(10,15,40,.35)" },
    granulado: 0.02, vinheta: 0.22, miniatura: false,
    pos: { ao: true, abertura: 0.0007, bloom: 0, ambiente: 0.45, exposicao: 0.98 },
  },
  // Blocos de plástico (gênero dos jogos de construção online): mesma cena 3D, boneco e kit de blocos (temas3d.tsx).
  blocos: {
    nome: "Blocos", material: "pbr", contorno: 0, corContorno: "#1a1a2e", personagem2D: false, entrada: "quique",
    sombraSuave: true, fonte: "LilitaOne", rotulo: { fundo: "#ffffff", texto: "#1b1f2e", borda: "#1b1f2e", sombra: "rgba(0,0,0,.35)" },
    granulado: 0.0, vinheta: 0.18, miniatura: false,
    pos: { ao: true, abertura: 0.0005, bloom: 0, ambiente: 0.55, exposicao: 1.0 },
  },
  // Cartão 2.5D: bonecos 2D desenhados (feijão, cabeça redonda, palitos, contorno de nanquim) que vivem no mundo 3D
  // rico: recebem a luz do mundo (mapa de normais), fazem sombra no chão e entram no desfoque de lente (cartao.tsx).
  cartao: {
    nome: "Cartão 2.5D", material: "pbr", contorno: 0, corContorno: "#1d1a24", personagem2D: true, entrada: "quique",
    sombraSuave: true, fonte: "LilitaOne", rotulo: { fundo: "#ffffff", texto: "#1d1a24", borda: "#1d1a24", sombra: "rgba(10,10,30,.4)" },
    granulado: 0.0, vinheta: 0.26, miniatura: false,
    pos: { ao: true, abertura: 0.0016, bloom: 0.12, ambiente: 0.45, exposicao: 1.0 },
  },
  // Recorte de cartolina plano (gênero South Park): desenhado em SVG por recorte.tsx, não usa o 3D.
  recorte: {
    nome: "Recorte", material: "toon", contorno: 0, corContorno: "#000000", personagem2D: true, entrada: "quique",
    sombraSuave: false, fonte: "LilitaOne", rotulo: { fundo: "#fffdf3", texto: "#111111", borda: "#111111", sombra: "rgba(0,0,0,.35)" },
    granulado: 0.06, vinheta: 0.0, miniatura: false,
  },
  // Mundo 3D com contorno de nanquim e personagens 2D de cartão (estilo desenho animado em mundo 3D).
  hibrido: {
    nome: "Mundo 3D com personagens 2D", material: "toon", contorno: 0.035, corContorno: "#1b1424", personagem2D: true, entrada: "queda",
    sombraSuave: false, fonte: "Bricolage", rotulo: { fundo: "#fff4d6", texto: "#1b1424", borda: "#1b1424", sombra: "rgba(27,20,36,.55)" },
    granulado: 0.08, vinheta: 0.3, miniatura: false,
  },
};

export type Ambiente = { ceu: [string, string]; chao: string; chao2: string; luz: string; sol: number; neblina: string };

const BASE: Record<Lugar, Ambiente> = {
  cidade: { ceu: ["#7cc6ff", "#e6f5ff"], chao: "#9fb4a8", chao2: "#8aa194", luz: "#fff3dc", sol: 1.25, neblina: "#d7ecff" },
  floresta: { ceu: ["#8fd3ff", "#eafbe9"], chao: "#7fbf6a", chao2: "#6aa957", luz: "#fff6dc", sol: 1.2, neblina: "#dcf3e1" },
  campo: { ceu: ["#86d0ff", "#fff3d6"], chao: "#a8d46f", chao2: "#94c25d", luz: "#fff1d0", sol: 1.3, neblina: "#f3f0d8" },
  praia: { ceu: ["#5ec8ff", "#fff0cc"], chao: "#f2d9a0", chao2: "#e8c98a", luz: "#fff2d2", sol: 1.35, neblina: "#fff0d8" },
  montanha: { ceu: ["#79b8f0", "#eef6ff"], chao: "#9cc183", chao2: "#86ab70", luz: "#f5f8ff", sol: 1.15, neblina: "#e6eef9" },
  espaco: { ceu: ["#0b0f2e", "#2a1a55"], chao: "#8c86a8", chao2: "#78729a", luz: "#dfe6ff", sol: 0.95, neblina: "#1d1640" },
  mar: { ceu: ["#58bff7", "#e9f8ff"], chao: "#3d9fd6", chao2: "#2f8cc2", luz: "#fff6e2", sol: 1.25, neblina: "#dff3ff" },
  castelo: { ceu: ["#9ab8ff", "#ffe9d6"], chao: "#a6c47c", chao2: "#91b06a", luz: "#ffe9cc", sol: 1.15, neblina: "#f1e4f0" },
  deserto: { ceu: ["#7fc9f5", "#ffe7bd"], chao: "#e9c27c", chao2: "#dcae63", luz: "#fff0d0", sol: 1.4, neblina: "#fbe6c4" },
  escola: { ceu: ["#86ccff", "#f2fbff"], chao: "#a5cf7a", chao2: "#91bb67", luz: "#fff5de", sol: 1.25, neblina: "#e5f4ff" },
  estacao: { ceu: ["#0b1024", "#1a2140"], chao: "#3b4252", chao2: "#2a2f3b", luz: "#eef3ff", sol: 1.0, neblina: "#1a2140" },
  hospital: { ceu: ["#e9e2d2", "#f4efe4"], chao: "#d6dedb", chao2: "#c8d2cf", luz: "#fff4e2", sol: 1.0, neblina: "#e9e2d2" },
};

/** Ambiente do lugar na hora pedida (tarde = dourado, noite = azul com luz de lua). */
export function ambiente(lugar: Lugar = "campo", hora0: "manha" | "dia" | "tarde" | "anoitecer" | "noite" = "dia", estilo: Estilo = "3d"): Ambiente {
  const hora = hora0 === "manha" ? "dia" : hora0 === "anoitecer" ? "tarde" : hora0;
  const a = { ...(BASE[lugar] || ambienteReceita(lugar) || BASE.campo) }; // lugares novos: receita (lugaresCatalogo.ts)
  if (hora === "tarde" && lugar !== "espaco") Object.assign(a, { ceu: ["#ff9f6b", "#ffe1a8"], luz: "#ffd39a", sol: 1.1, neblina: "#ffd9b0" });
  if (hora === "noite" && lugar !== "espaco") Object.assign(a, { ceu: ["#0f1b45", "#3b3f7a"], luz: "#b9c8ff", sol: 0.55, neblina: "#232a5a" });
  if (estilo === "papel") {
    // papel: cores mais quentes e menos saturadas, como tinta impressa em cartolina
    a.ceu = [misturar(a.ceu[0], "#f6ead2", 0.35), misturar(a.ceu[1], "#fbf3e2", 0.35)];
    a.chao = misturar(a.chao, "#efe2c8", 0.25); a.chao2 = misturar(a.chao2, "#e6d6b8", 0.25);
  }
  return a;
}

export function misturar(c1: string, c2: string, k: number): string {
  const p = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const a = p(c1), b = p(c2);
  return "#" + a.map((v, i) => Math.round(v + (b[i] - v) * k).toString(16).padStart(2, "0")).join("");
}

export const PELES_PESSOA = ["#f8d5b8", "#eebd94", "#d9a074", "#b97a52", "#8a5a3c", "#5e3b26"];
export const ROUPAS = ["#ef476f", "#118ab2", "#06d6a0", "#ffd166", "#8e6cff", "#ff8c42", "#2ec4b6", "#e63946"];
