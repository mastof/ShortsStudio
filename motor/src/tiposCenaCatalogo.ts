// Tipos de cena novos (onda 1), descritos por DADOS: quem aparece e onde, por onde a câmera anda, que letreiro
// entra e como, e o "filtro" da cena (sépia, câmera lenta, tela dividida…). As três famílias de desenho leem a
// mesma ficha: cena3d.tsx (3d, blocos, palito, cartao), cenas.tsx (papel, hibrido) e recorte.tsx (recorte).
// Cada uma só traduz as unidades (onde fica a cabeça do boneco dela, quão longe a câmera precisa ficar).
// O letreiro e o filtro vêm de tiposCenaVisual.tsx, por cima da cena já pronta.
import type { Cena, Objeto, Personagem } from "./tipos";
import type { Cam } from "./camera";
import { ONDA2 } from "./tiposCenaOnda2";

type V3 = [number, number, number];

/** Animação de entrada do letreiro. */
export type Entrada = "mola" | "digita" | "carimbo" | "desliza" | "queda" | "pisca";
/** Desenho do letreiro (tiposCenaVisual.tsx). */
export type ModeloLetreiro =
  | "titulo" | "tarja" | "contagem" | "citacao" | "pergunta" | "placar" | "manchete" | "checklist"
  | "mitoVerdade" | "alerta" | "ranking" | "antesDepois" | "rota" | "data" | "misterio" | "nenhum"
  // onda 2
  | "nome" | "sonho" | "telefone" | "celular" | "barras" | "pizza" | "contador" | "passos" | "receita" | "seta"
  | "voceSabia" | "dica" | "erroAcerto" | "quiz" | "respostaQuiz" | "fim" | "continua" | "capitulo" | "creditos";
/** Tratamento da imagem inteira (por cima do 3D, por baixo do letreiro). */
export type Filtro = "cinema" | "sepia" | "silhueta" | "alerta" | "olho" | "velocidade" | "foco"
  | "terremoto" | "sonho" | "pesadelo" | "iris" | "desfoca" | "congela";

/** Um ator: quem = índice em cena.quem; x/z em metros do mundo 3D (de onde vai até onde ao longo da cena). */
export type AtorDef = {
  quem: number;
  /** se faltar esse personagem: "pula" (não aparece), "primeiro" (usa quem[0]) ou "figurante" (um da FIGURANTES) */
  seFaltar?: "pula" | "primeiro" | "figurante";
  /** figurante (índice em FIGURANTES): gente de fundo que não está no plano (multidão, plateia) */
  figurante?: number;
  x: number | [number, number];
  z: number | [number, number];
  /** para onde olha (rad): 0 = para a câmera, PI/2 = para a direita, PI = de costas */
  rumo?: number;
  /** ação fixa; sem ela usa cena.acao e depois "padrao" */
  acao?: string;
  padrao?: string;
  /** troca de ação ao longo da cena: [ação, a partir de k] */
  fases?: [string, number][];
};

/** Um objeto: "objeto" = cena.objeto; "a"/"b" = o lado da cena (se o lado tiver personagem, vira ator). */
export type ObjDef = {
  qual: "objeto" | "a" | "b";
  /** objeto quando a cena não disser (ex.: "telefone" no telefone tocando) */
  padrao?: Objeto;
  x: number; y: number; z: number; escala: number;
  /** k (0..1 da cena) em que aparece e some */
  janela?: [number, number];
  /** cor do pedestal (sem pedestal = flutua) */
  pedestal?: string;
  /** vibra (telefone tocando) */
  treme?: boolean;
  /** esteira: n cópias andando em x de "de" até "ate", "voltas" vezes na cena (linha de produção) */
  esteira?: { n: number; de: number; ate: number; voltas: number };
};

/** Ponto da câmera em volta do alvo: ângulo (0 = de frente), distância e altura em metros do 3D, lente. */
type Pto = { ang: number; dist: number; alt: number; fov: number };
export type Alvo = "cabeca" | "corpo" | "grupo" | V3;
export type Tomada = {
  alvo: Alvo;
  de: Pto;
  ate?: Pto;
  /** posição fixa no mundo em vez da órbita (de → até), em metros do 3D */
  pos?: [V3, V3];
  /** linear, io (suave), out (chega e assenta), crash (zoom brusco em k 0.28–0.34), degraus (um passo por número da contagem) */
  curva?: "linear" | "io" | "out" | "crash" | "degraus";
  roll?: [number, number];
  /** no papel, não força a vista de cima (close de verdade) */
  livre?: boolean;
  /** sobe o ponto de mira (m do 3D): o personagem desce no quadro e sobra céu para o letreiro do topo */
  sobe?: number;
  /** câmera na mão mais forte (0 = sutil) */
  tremor?: number;
  plano: "close" | "medio" | "geral";
};

export type DefTipo = {
  atores: AtorDef[];
  objetos?: ObjDef[];
  /** os lados a/b viram atores (personagem) ou objetos em pedestal (como na comparação) */
  lados?: { x: number; acaoA?: string; acaoB?: string };
  tomadas: Tomada[];
  letreiro: { modelo: ModeloLetreiro; pos: "topo" | "meio" | "baixo"; entrada: Entrada; quando?: number };
  filtro?: Filtro;
  /** câmera lenta: o tempo dos bonecos anda nessa velocidade (a câmera segue no tempo normal) */
  velocidade?: number;
  /** tela dividida: metade de cima = quem[0], metade de baixo = quem[1] */
  dividida?: boolean;
  /** luz forçada (a silhueta pede o contraluz do fim de tarde, seja qual for a hora do plano) */
  hora?: Cena["hora"];
  /** clarão branco em k (0..1) */
  flash?: number;
  /** a cena para (quadro congelado) a partir de k (o "continua…") */
  congelaEm?: number;
};

/** Gente de fundo (multidão, plateia, reação em grupo): variada e estável. */
export const FIGURANTES: Personagem[] = [
  { id: "fig0", pele: "#f1c7a3", cabelo: { cor: "#6b3a1e", estilo: "curto" }, roupa: "#2a9d8f", calca: "#264653", tipoRoupa: "camiseta" },
  { id: "fig1", pele: "#8a5a3c", cabelo: { cor: "#1b1b1b", estilo: "cacheado" }, roupa: "#e76f51", calca: "#2b2d42", tipoRoupa: "camiseta" },
  { id: "fig2", pele: "#d9a074", cabelo: { cor: "#c9a227", estilo: "longo" }, roupa: "#8e7dbe", calca: "#3d405b", tipoRoupa: "vestido" },
  { id: "fig3", pele: "#f3d2b5", cabelo: { cor: "#3b2a20", estilo: "coque" }, roupa: "#f4a261", calca: "#2b2d42", tipoRoupa: "listrada", cor2: "#ffffff" },
  { id: "fig4", pele: "#6e4630", cabelo: { cor: "#111111", estilo: "careca" }, roupa: "#457b9d", calca: "#1d3557", tipoRoupa: "terno", altura: 1.08 },
  { id: "fig5", pele: "#e8b896", cabelo: { cor: "#a0522d", estilo: "cacheado" }, roupa: "#90be6d", calca: "#495057", tipoRoupa: "camiseta", altura: 0.85 },
  { id: "fig6", pele: "#c68a62", cabelo: { cor: "#2a1a10", estilo: "longo" }, roupa: "#ef476f", calca: "#22223b", tipoRoupa: "camiseta" },
  { id: "fig7", pele: "#f1c7a3", cabelo: { cor: "#d8d8d8", estilo: "curto" }, roupa: "#577590", calca: "#343a40", tipoRoupa: "camiseta", oculos: true, altura: 0.98 },
];

const PI = Math.PI;

export const TIPOS_NOVOS: Record<string, DefTipo> = {
  closeDramatico: {
    atores: [{ quem: 0, x: 0, z: 0, rumo: 0, padrao: "parado" }],
    tomadas: [{ alvo: "cabeca", de: { ang: 0.38, dist: 4.0, alt: 0.05, fov: 34 }, ate: { ang: 0.12, dist: 2.9, alt: -0.1, fov: 30 }, curva: "io", livre: true, plano: "close" }],
    letreiro: { modelo: "tarja", pos: "baixo", entrada: "desliza" }, filtro: "cinema",
  },
  deCostas: {
    atores: [{ quem: 0, x: 0.2, z: 0.8, rumo: PI, acao: "parado" }],
    tomadas: [{ alvo: [0.2, 1.4, -6], de: { ang: 0, dist: 0, alt: 0, fov: 44 }, pos: [[1.1, 2.5, 4.0], [0.8, 2.3, 3.3]], curva: "io", plano: "medio" }],
    letreiro: { modelo: "titulo", pos: "topo", entrada: "mola" },
  },
  subjetiva: {
    atores: [{ quem: 1, seFaltar: "primeiro", x: [0.25, 0], z: [-3.6, -1.0], rumo: 0, acao: "anda", fases: [["anda", 0], ["acena", 0.78]] }],
    tomadas: [{ alvo: "cabeca", de: { ang: 0, dist: 0, alt: 0, fov: 42 }, pos: [[0, 1.8, 2.4], [0, 1.75, 2.2]], tremor: 2.2, plano: "medio" }],
    letreiro: { modelo: "tarja", pos: "baixo", entrada: "digita" }, filtro: "olho",
  },
  zoomRevelacao: {
    atores: [{ quem: 0, x: 0, z: 0, rumo: 0, acao: "surpreso" }],
    tomadas: [{ alvo: "cabeca", de: { ang: 0.22, dist: 6.5, alt: 0.4, fov: 40 }, ate: { ang: 0.04, dist: 2.9, alt: -0.2, fov: 30 }, curva: "crash", sobe: 0.3, plano: "close" }],
    letreiro: { modelo: "titulo", pos: "topo", entrada: "carimbo", quando: 0.32 }, flash: 0.31,
  },
  contagem: {
    atores: [{ quem: 0, x: 0, z: 0, rumo: 0, padrao: "pensa" }],
    tomadas: [{ alvo: "cabeca", de: { ang: -0.28, dist: 5.6, alt: 0.2, fov: 40 }, ate: { ang: -0.06, dist: 3.4, alt: -0.25, fov: 34 }, curva: "degraus", sobe: 0.55, plano: "medio" }],
    letreiro: { modelo: "contagem", pos: "topo", entrada: "carimbo" },
  },
  antesDepois: {
    atores: [{ quem: 0, x: -1.25, z: 0.6, rumo: 0.55, acao: "aponta" }],
    objetos: [
      { qual: "a", x: 0.55, y: 0, z: 0, escala: 0.8, janela: [0, 0.5], pedestal: "#118ab2" },
      { qual: "b", x: 0.55, y: 0, z: 0, escala: 0.8, janela: [0.5, 1], pedestal: "#ef476f" },
    ],
    tomadas: [{ alvo: [-0.3, 1.8, 0], de: { ang: -0.22, dist: 7.6, alt: 0.3, fov: 38 }, ate: { ang: 0.2, dist: 6.8, alt: 0.2, fov: 38 }, curva: "io", plano: "medio" }],
    letreiro: { modelo: "antesDepois", pos: "topo", entrada: "desliza" },
  },
  top3: {
    atores: [{ quem: 0, x: -2.4, z: -0.2, rumo: 0.7, acao: "aponta" }],
    objetos: [
      { qual: "objeto", x: 1.3, y: 0, z: -0.6, escala: 1.3, janela: [0.04, 1], pedestal: "#cd7f32" },
      { qual: "objeto", x: -1.3, y: 0, z: -0.6, escala: 1.4, janela: [0.34, 1], pedestal: "#c0c7d0" },
      { qual: "objeto", x: 0, y: 0, z: -0.6, escala: 1.6, janela: [0.64, 1], pedestal: "#ffd166" },
    ],
    tomadas: [
      { alvo: [1.3, 1.4, -0.6], de: { ang: -0.15, dist: 8.6, alt: 0.5, fov: 38 }, ate: { ang: -0.05, dist: 8.0, alt: 0.4, fov: 38 }, plano: "medio" },
      { alvo: [-1.3, 1.4, -0.6], de: { ang: 0.15, dist: 8.6, alt: 0.5, fov: 38 }, ate: { ang: 0.05, dist: 8.0, alt: 0.4, fov: 38 }, plano: "medio" },
      { alvo: [-0.3, 1.8, -0.6], de: { ang: 0, dist: 6.4, alt: 0.3, fov: 40 }, ate: { ang: 0, dist: 10.0, alt: 1.0, fov: 42 }, curva: "out", plano: "geral" },
    ],
    letreiro: { modelo: "ranking", pos: "topo", entrada: "queda" },
  },
  mapaRota: {
    atores: [{ quem: 0, x: [-2.2, 2.2], z: 0.6, rumo: PI / 2, acao: "anda" }],
    tomadas: [{ alvo: "grupo", de: { ang: -0.45, dist: 8.5, alt: 7.5, fov: 46 }, ate: { ang: 0.15, dist: 8.0, alt: 6.8, fov: 44 }, curva: "linear", plano: "geral" }],
    letreiro: { modelo: "rota", pos: "meio", entrada: "mola" },
  },
  citacao: {
    atores: [{ quem: 0, x: 0, z: 0, rumo: 0.2, padrao: "parado" }],
    tomadas: [{ alvo: "cabeca", de: { ang: 0.45, dist: 4.6, alt: -0.45, fov: 36 }, ate: { ang: 0.28, dist: 3.8, alt: -0.5, fov: 34 }, curva: "io", sobe: 0.35, plano: "medio" }],
    letreiro: { modelo: "citacao", pos: "topo", entrada: "digita" }, filtro: "foco",
  },
  pergunta: {
    atores: [{ quem: 0, x: 0, z: 0, rumo: 0, padrao: "pensa" }],
    tomadas: [{ alvo: "cabeca", de: { ang: -0.32, dist: 5.0, alt: 0.45, fov: 38 }, ate: { ang: 0, dist: 3.4, alt: 0.1, fov: 34 }, curva: "out", sobe: 0.5, plano: "medio" }],
    letreiro: { modelo: "pergunta", pos: "topo", entrada: "queda" },
  },
  telaDividida: {
    atores: [{ quem: 0, x: 0, z: 0, rumo: 0.15, padrao: "parado" }],
    tomadas: [{ alvo: "cabeca", de: { ang: 0.3, dist: 4.2, alt: 0.1, fov: 34 }, ate: { ang: 0.15, dist: 3.7, alt: 0.05, fov: 34 }, curva: "io", plano: "close" }],
    letreiro: { modelo: "nenhum", pos: "meio", entrada: "desliza" }, dividida: true,
  },
  flashback: {
    atores: [{ quem: 0, x: 0, z: 0, rumo: 0.1, padrao: "parado" }, { quem: 1, seFaltar: "pula", x: 1.35, z: -1.1, rumo: -0.5, acao: "parado" }],
    tomadas: [{ alvo: "grupo", de: { ang: -0.38, dist: 5.6, alt: 0.8, fov: 40 }, ate: { ang: -0.12, dist: 4.9, alt: 0.7, fov: 40 }, curva: "linear", plano: "medio" }],
    letreiro: { modelo: "data", pos: "baixo", entrada: "digita" }, filtro: "sepia", flash: 0,
  },
  cameraLenta: {
    atores: [{ quem: 0, x: 0, z: 0, rumo: 0, padrao: "pula" }],
    tomadas: [{ alvo: "corpo", de: { ang: -0.95, dist: 6.0, alt: -0.3, fov: 38 }, ate: { ang: 0.65, dist: 5.4, alt: -0.3, fov: 38 }, curva: "linear", sobe: 0.6, plano: "medio" }],
    letreiro: { modelo: "tarja", pos: "baixo", entrada: "desliza" }, filtro: "cinema", velocidade: 0.3,
  },
  perseguicao: {
    atores: [
      { quem: 0, x: [-0.4, 3.0], z: -0.2, rumo: PI / 2, acao: "corre" },
      { quem: 1, seFaltar: "pula", x: [-2.6, 1.2], z: 1.0, rumo: PI / 2, acao: "corre" },
    ],
    tomadas: [
      { alvo: "grupo", de: { ang: 0.12, dist: 6.2, alt: -0.5, fov: 42 }, ate: { ang: 0.18, dist: 6.0, alt: -0.5, fov: 42 }, tremor: 3, plano: "geral" },
      { alvo: "grupo", de: { ang: 0.6, dist: 6.6, alt: -0.6, fov: 44 }, ate: { ang: 0.48, dist: 6.2, alt: -0.6, fov: 44 }, tremor: 3, plano: "medio" },
    ],
    letreiro: { modelo: "titulo", pos: "topo", entrada: "desliza" }, filtro: "velocidade",
  },
  planoAereo: {
    atores: [{ quem: 0, x: [-1.2, 1.2], z: 0.6, rumo: PI / 2, acao: "anda" }],
    tomadas: [{ alvo: [0, 0.5, -5], de: { ang: -0.35, dist: 12, alt: 7.5, fov: 46 }, ate: { ang: 0.3, dist: 11, alt: 6.5, fov: 44 }, curva: "linear", plano: "geral" }],
    letreiro: { modelo: "titulo", pos: "topo", entrada: "queda" },
  },
  silhueta: {
    atores: [{ quem: 0, x: 0, z: 0, rumo: 0, acao: "parado" }],
    tomadas: [{ alvo: "corpo", de: { ang: 0.12, dist: 7.4, alt: -0.3, fov: 38 }, ate: { ang: 0, dist: 6.4, alt: -0.3, fov: 36 }, curva: "io", sobe: 0.4, plano: "medio" }],
    letreiro: { modelo: "misterio", pos: "topo", entrada: "pisca" }, filtro: "silhueta", hora: "tarde",
  },
  placar: {
    atores: [], lados: { x: 0.8, acaoA: "comemora", acaoB: "triste" },
    tomadas: [{ alvo: [0, 1.7, 0], de: { ang: -0.08, dist: 7.4, alt: 0.4, fov: 40 }, ate: { ang: 0.08, dist: 6.8, alt: 0.3, fov: 40 }, curva: "io", plano: "medio" }],
    letreiro: { modelo: "placar", pos: "topo", entrada: "queda" },
  },
  manchete: {
    atores: [{ quem: 0, x: 0.4, z: 0.3, rumo: -0.3, padrao: "surpreso" }],
    tomadas: [{ alvo: "cabeca", de: { ang: -0.2, dist: 5.8, alt: 0.3, fov: 40 }, ate: { ang: -0.05, dist: 5.0, alt: 0.2, fov: 38 }, curva: "io", sobe: 0.9, plano: "medio" }],
    letreiro: { modelo: "manchete", pos: "topo", entrada: "carimbo", quando: 0.05 },
  },
  checklist: {
    atores: [{ quem: 0, x: 0.9, z: 0.3, rumo: -0.45, padrao: "aponta", fases: [["aponta", 0], ["comemora", 0.85]] }],
    tomadas: [{ alvo: "cabeca", de: { ang: -0.15, dist: 5.4, alt: 0.4, fov: 40 }, ate: { ang: 0.05, dist: 5.0, alt: 0.3, fov: 38 }, curva: "io", sobe: 0.7, plano: "medio" }],
    letreiro: { modelo: "checklist", pos: "topo", entrada: "desliza" },
  },
  mitoVerdade: {
    atores: [{ quem: 0, x: 0, z: 0, rumo: 0, fases: [["pensa", 0], ["aponta", 0.5]] }],
    tomadas: [
      { alvo: "cabeca", de: { ang: -0.3, dist: 4.8, alt: 0.3, fov: 38 }, ate: { ang: -0.2, dist: 4.6, alt: 0.25, fov: 38 }, sobe: 0.7, plano: "medio" },
      { alvo: "cabeca", de: { ang: 0.25, dist: 3.4, alt: 0.1, fov: 34 }, ate: { ang: 0.15, dist: 3.4, alt: 0.05, fov: 34 }, sobe: 0.6, plano: "close" },
    ],
    letreiro: { modelo: "mitoVerdade", pos: "topo", entrada: "carimbo" },
  },
  alerta: {
    atores: [{ quem: 0, x: 0, z: 0, rumo: 0, acao: "surpreso" }],
    tomadas: [{ alvo: "cabeca", de: { ang: 0.2, dist: 4.2, alt: 0.2, fov: 38 }, ate: { ang: 0.12, dist: 3.4, alt: 0.1, fov: 36 }, curva: "out", roll: [0.1, 0.05], tremor: 2.5, sobe: 0.4, plano: "medio" }],
    letreiro: { modelo: "alerta", pos: "topo", entrada: "pisca" }, filtro: "alerta",
  },
  // ---------------------------------------------------------------- onda 2 (fichas em tiposCenaOnda2.ts)
  ...ONDA2,
};

export const defTipo = (tipo: string): DefTipo | undefined => TIPOS_NOVOS[tipo];

// ---------------------------------------------------------------- leitura genérica
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const io = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const out = (t: number) => 1 - Math.pow(1 - t, 3);
const val = (v: number | [number, number], k: number) => (Array.isArray(v) ? lerp(v[0], v[1], k) : v);

/** k da câmera e dos movimentos: na câmera lenta o tempo dos bonecos anda devagar, mas a câmera não. */
export const kReal = (c: Cena, k: number) => { const d = defTipo(c.tipo); return d?.velocidade ? clamp(k / d.velocidade) : k; };

/** Número de partida da contagem regressiva ("numero": "3" → 3, 2, 1). */
export const contagemDe = (c: Cena) => Math.max(1, Math.min(10, parseInt(String(c.numero || "").replace(/\D/g, "")) || 3));

/** fig: figurante (gente de fundo, i = -1) */
export type AtorTipo = { i: number; x: number; z: number; rumo: number; acao: string; anda: boolean; vx: number; fig?: Personagem };
export type ObjTipo = { qual: Objeto; x: number; y: number; z: number; escala: number; pedestal?: string; atraso: number; chave: string };

/** Quem aparece e onde (em metros do 3D), no instante k da cena. null = não é tipo novo. */
export function arranjoTipo(c: Cena, k: number, nQuem: number, ladoPersonagem?: (id: string) => number): { atores: AtorTipo[]; objetos: ObjTipo[] } | null {
  const d = defTipo(c.tipo); if (!d) return null;
  const atores: AtorTipo[] = []; const objetos: ObjTipo[] = [];
  for (const a of d.atores) {
    let i = a.quem; let fig: Personagem | undefined = a.figurante !== undefined ? FIGURANTES[a.figurante % FIGURANTES.length] : undefined;
    if (fig) i = -1;
    else if (i >= nQuem) { const sf = a.seFaltar || "primeiro"; if (sf === "pula") continue; if (sf === "figurante" || nQuem === 0) { fig = FIGURANTES[i % FIGURANTES.length]; i = -1; } else i = 0; }
    let acao = a.acao || c.acao || a.padrao || "parado";
    if (a.fases) for (const [ac, k0] of a.fases) if (k >= k0) acao = ac;
    const x = val(a.x, k), z = val(a.z, k);
    const anda = acao === "anda" || acao === "corre";
    const vx = Array.isArray(a.x) ? a.x[1] - a.x[0] : 0;
    atores.push({ i, x, z, rumo: a.rumo ?? 0, acao, anda, vx, fig });
  }
  if (d.lados) {
    const placar = String(c.numero || "").match(/(\d+)\D+(\d+)/);
    const ganhaA = placar ? +placar[1] >= +placar[2] : true;
    [c.a, c.b].forEach((l, j) => {
      const x = j ? d.lados!.x : -d.lados!.x;
      const ip = l?.personagem && ladoPersonagem ? ladoPersonagem(l.personagem) : -1;
      if (ip >= 0) atores.push({ i: ip, x, z: 0, rumo: j ? -0.35 : 0.35, acao: (j ? !ganhaA : ganhaA) ? d.lados!.acaoA || "comemora" : d.lados!.acaoB || "triste", anda: false, vx: 0 });
      else objetos.push({ qual: (l?.objeto || (j ? "trofeu" : "bola")) as Objeto, x, y: 0, z: 0, escala: 0.65, pedestal: j ? "#ef476f" : "#118ab2", atraso: 4 + j * 10, chave: "l" + j });
    });
  }
  (d.objetos || []).forEach((o, j) => {
    if (o.janela && (k < o.janela[0] || k >= o.janela[1])) return;
    const qual = (o.qual === "a" ? c.a?.objeto || "bola" : o.qual === "b" ? c.b?.objeto || "trofeu" : c.objeto || o.padrao || "estrela") as Objeto;
    if (o.esteira) { const e = o.esteira; for (let n = 0; n < e.n; n++) { const p = (k * e.voltas + n / e.n) % 1; objetos.push({ qual, x: lerp(e.de, e.ate, p), y: o.y, z: o.z, escala: o.escala * Math.min(1, p * 8, (1 - p) * 8), atraso: 1, chave: "e" + j + "_" + n }); } return; }
    const tr = o.treme ? Math.sin(k * 900) * 0.05 * (Math.sin(k * 40) > 0 ? 1 : 0) : 0;
    objetos.push({ qual, x: o.x + tr, y: o.y + Math.abs(tr) * 0.5, z: o.z, escala: o.escala, pedestal: o.pedestal, atraso: 0, chave: "o" + j });
  });
  return { atores, objetos };
}

/** Atraso (em quadros) de cada objeto: nasce no começo da sua janela. */
export function atrasoObjetos(c: Cena, dur: number): number[] {
  const d = defTipo(c.tipo); return (d?.objetos || []).map((o) => Math.round((o.janela?.[0] || 0) * dur) + 3);
}

/** Unidades de cada família. esc: posições x/z dos atores; cabeca: altura da cabeça; fd: distância da câmera em órbita;
 *  escCam: posições fixas de câmera (x/z); yObj: altura dos objetos. */
export type Unidades = { esc: number; cabeca: number; fd: number; escCam: number; yObj: number };
export const UNID_3D: Unidades = { esc: 1, cabeca: 1.94, fd: 1, escCam: 1, yObj: 1 };
export const UNID_CARTAO: Unidades = { esc: 1, cabeca: 1.0, fd: 0.95, escCam: 1, yObj: 1 }; // cabeça do cartão 2D (boneco.ts) fica a ~0,97 m
export const UNID_RECORTE: Unidades = { esc: 0.62, cabeca: 0.86, fd: 1.15, escCam: 1.15, yObj: 0.78 }; // cabeçona: a câmera recua mais

/** Câmera do tipo novo no instante k (null = não é tipo novo). atores: posição atual de cada um (no mundo da família). */
export function camTipo(c: Cena, k0: number, frame: number, atores: { x: number; z: number; alt?: number }[], u: Unidades): (Cam & { plano: Tomada["plano"]; livre: boolean }) | null {
  const d = defTipo(c.tipo); if (!d) return null;
  const k = kReal(c, k0);
  const n = d.tomadas.length;
  const idx = Math.min(n - 1, Math.floor(k * n));
  const tm = d.tomadas[idx];
  const kk = clamp(k * n - idx);
  let t: number;
  switch (tm.curva) {
    case "io": t = io(kk); break;
    case "out": t = out(clamp(kk * 1.6)); break;
    case "crash": t = kk < 0.28 ? kk * 0.25 : kk > 0.34 ? 0.92 + (kk - 0.34) * 0.12 : lerp(0.07, 0.92, out((kk - 0.28) / 0.06)); break;
    case "degraus": { const p = contagemDe(c) + 1; const s = Math.floor(kk * p), f = (kk * p) % 1; t = clamp((s + out(clamp(f * 4))) / p); break; }
    default: t = kk;
  }
  // alvo
  const cab = (a: { x: number; z: number; alt?: number }): V3 => [a.x, u.cabeca * (a.alt ?? 1), a.z];
  let alvo: V3;
  if (Array.isArray(tm.alvo)) alvo = [tm.alvo[0] * u.esc, tm.alvo[1] * (u.cabeca / 1.94), tm.alvo[2] * u.esc];
  else if (!atores.length) alvo = [0, u.cabeca * 0.7, 0];
  else if (tm.alvo === "grupo") { const m = atores.reduce((s, a) => [s[0] + a.x, s[1] + a.z], [0, 0]); alvo = [m[0] / atores.length, u.cabeca * 0.72, m[1] / atores.length]; }
  else { const h = cab(atores[0]); alvo = tm.alvo === "corpo" ? [h[0], h[1] * 0.62, h[2]] : [h[0], h[1] - 0.05 * u.fd, h[2]]; }
  if (tm.sobe) alvo = [alvo[0], alvo[1] + tm.sobe * (u.cabeca / 1.94), alvo[2]];
  // posição
  const a = tm.de, b = tm.ate || tm.de;
  const fov = lerp(a.fov, b.fov, t);
  let pos: V3;
  if (tm.pos) { const p = tm.pos; pos = [lerp(p[0][0], p[1][0], t) * u.escCam, lerp(p[0][1], p[1][1], t) * (u.cabeca / 1.94), lerp(p[0][2], p[1][2], t) * u.escCam]; }
  else {
    const ang = lerp(a.ang, b.ang, t), dist = lerp(a.dist, b.dist, t) * u.fd, alt = lerp(a.alt, b.alt, t) * u.fd;
    pos = [alvo[0] + Math.sin(ang) * dist, Math.max(0.15, alvo[1] + alt), alvo[2] + Math.cos(ang) * dist];
  }
  // câmera na mão (mais forte com tremor) e balanço de passo na subjetiva
  const tr = tm.tremor || 0;
  const s = (p: number, q: number, f0: number) => Math.sin(frame * p + f0 + c.ini) * 0.6 + Math.sin(frame * q + f0 * 1.7 + c.ini) * 0.4;
  const amp = 0.02 + tr * 0.018;
  pos = [pos[0] + s(0.031, 0.073, 1.3) * amp * u.fd + (tr ? s(0.41, 0.67, 0.2) * tr * 0.006 : 0), pos[1] + s(0.027, 0.061, 4.1) * amp * 0.8 * u.fd + (tr > 2 ? Math.abs(Math.sin(frame * 0.32)) * 0.03 * u.fd : 0), pos[2]];
  const roll = (tm.roll ? lerp(tm.roll[0], tm.roll[1], t) : 0) + s(0.019, 0.043, 0.7) * 0.005 * (1 + tr);
  // chega com energia (começa um pouco mais longe), menos no crash, que tem o próprio tranco
  if (tm.curva !== "crash" && idx === 0) {
    const ch = Math.max(0, 1 - frame / 10); const e = ch * ch * 0.08;
    pos = [pos[0] + (pos[0] - alvo[0]) * e, pos[1] + (pos[1] - alvo[1]) * e, pos[2] + (pos[2] - alvo[2]) * e];
  }
  return { pos, alvo, fov, roll, plano: tm.plano, livre: !!tm.pos || !!tm.livre }; // livre: posição fixa (o papel não força a vista de cima)
}

/** Velocidade de passada (m/s do mundo) para quem anda/corre no tipo novo (cena3d usa para casar pés e chão). */
export function velTipo(c: Cena, idx: number, dur: number, fps: number): number | undefined {
  const d = defTipo(c.tipo); const a = d?.atores[idx]; if (!a || !Array.isArray(a.x)) return undefined;
  return (Math.abs(a.x[1] - a.x[0]) * fps) / Math.max(1, dur);
}
