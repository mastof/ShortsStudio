// Catálogo de AÇÕES em formato neutro: cada ação é descrita UMA vez aqui e cada família de boneco converte
// para a sua linguagem de pose com um adaptador pequeno:
//   - anim3d.ts (poseBoneco) → bonecos 3D (técnicas 3d e blocos) e o rosto do palito/cartão;
//   - rigPalito.ts → palito e cartão (esqueleto com IK);
//   - boneco.ts → boneco 2D do papel e do híbrido (projeta o braço 3D na vista do cartão);
//   - recorteChapado.tsx → recorte (braço de uma peça só, em graus).
// As ações antigas (anda, corre, pula, acena...) continuam escritas à mão em cada rig; esta tabela só entra
// quando a ação não é conhecida pelo rig. Nos desenhos 2D, de frente, os braços de uma ação daqui são pintados por
// cima da cabeça (a mão chega no rosto). O braço do boneco 3D é curto: a mão alcança o queixo e o lado da cabeça,
// não o topo. Conferência: motor/conferencia/acoes (gerar.mjs + prancha.sh; ik.mjs acha {a,f,c} para um alvo).
//
// Convenções (as mesmas do anim3d, em radianos):
//   braço {a, f, c}: a = abre para o lado, f = levanta para a frente, c = dobra o cotovelo para a frente.
//     Repouso ≈ {a: 0.12, f: 0.05, c: 0.22}. a negativo cruza o braço na frente do peito.
//   corpo: incl = inclina para a frente (+) / para trás (−); lado = inclina para o lado; giro = torce o tronco;
//     pulo = sobe o corpo inteiro (fração da altura do boneco); agacha = 0..1 (dobra os joelhos);
//     ombros = 0..1 (encolhe os ombros).
//   pernas {a, j}: a = quadril levanta a perna para a frente (− para trás), j = dobra o joelho.
//   cabeça {x, y, z}: x = abaixa (+) / levanta (−), y = vira para o lado, z = inclina de lado.
//   oscilações: valor += amp · forma(2π·hz·t + fase), forma "seno" (−1..1), "abs" (|seno|) ou "meia" (0..1, (1−cos)/2).
import type { Expr } from "./anim3d";

export type BracoN = { a: number; f: number; c: number };
export type PernaN = { a: number; j: number };
type Campo =
  | "bE.a" | "bE.f" | "bE.c" | "bD.a" | "bD.f" | "bD.c"
  | "incl" | "lado" | "giro" | "pulo" | "agacha" | "ombros"
  | "pE.a" | "pE.j" | "pD.a" | "pD.j"
  | "cab.x" | "cab.y" | "cab.z" | "rotZ" | "quadril";
export type Osc = { em: Campo; hz: number; amp: number; fase?: number; forma?: "seno" | "abs" | "meia" | "rampa" };

export type AcaoNeutra = {
  nome: string;
  bE: BracoN; bD: BracoN; // [esquerdo, direito] na mesma ordem do anim3d (Par)
  incl?: number; lado?: number; giro?: number; pulo?: number; agacha?: number; ombros?: number;
  /** corpo INTEIRO gira em volta do quadril no plano da tela (rad; π/2 = deitado de lado, cabeça para a esquerda do boneco) */
  rotZ?: number;
  /** altura do quadril (fração da altura em pé: 1 = em pé, ~0,5 sentado no banco/ajoelhado, ~0,3 deitado) */
  quadril?: number;
  /** apoio desenhado por código junto do boneco (apoioAcao.tsx) */
  apoio?: "banco" | "cama";
  pE?: PernaN; pD?: PernaN;
  cab?: { x?: number; y?: number; z?: number };
  expr?: Expr;
  olhosFechados?: boolean;
  /** boca fixa quando não está falando ("A" grito, "O" bocejo, "U" psiu) */
  boca?: "A" | "O" | "U" | "E";
  /** a boca mexe como se falasse (telefone) */
  falaSozinho?: boolean;
  /** mão aberta (recorte): [esq, dir] */
  maoAberta?: [boolean, boolean];
  /** só nos desenhos 2D vistos de frente (papel, híbrido, recorte), quando a projeção do braço 3D não lê bem
   *  (cabeça 2D é bem maior que a do boneco 3D): [ombro, cotovelo] em radianos; ombro = abre para fora a partir
   *  de "caído", cotovelo = gira o antebraço para dentro (+) ou para fora/cima (−). */
  frente2D?: { bE?: [number, number]; bD?: [number, number] };
  /** na cena "acao" o boneco se vira para a câmera ver o movimento: "lado" (perfil) ou "tres4" */
  vista?: "lado" | "tres4";
  /** braço mais comprido (1 = normal, até ~1,3) nos bonecos 3D, para a mão chegar à testa/topo da cabeça */
  alcance?: number;
  /** efeito de cartum já existente para reaproveitar (reacao3d): "triste", "bravo", "comemora"... */
  reacao?: string;
  osc?: Osc[];
};

const B = (a: number, f: number, c: number): BracoN => ({ a, f, c });
const REP = B(0.12, 0.05, 0.22);

export const ACOES_NOVAS: Record<string, AcaoNeutra> = {
  danca: {
    nome: "Dança", bE: B(1.4, 0.3, 0.9), bD: B(1.4, 0.3, 0.9), expr: "feliz", maoAberta: [true, true],
    osc: [
      { em: "bE.a", hz: 1.1, amp: 1.0 }, { em: "bD.a", hz: 1.1, amp: 1.0, fase: Math.PI },
      { em: "lado", hz: 1.1, amp: 0.12 }, { em: "cab.z", hz: 1.1, amp: 0.14, fase: 0.4 },
      { em: "pulo", hz: 2.2, amp: 0.025, forma: "abs" }, { em: "giro", hz: 0.55, amp: 0.25 },
      { em: "pE.j", hz: 1.1, amp: 0.35, forma: "meia" }, { em: "pD.j", hz: 1.1, amp: 0.35, forma: "meia", fase: Math.PI },
    ],
  },
  chora: {
    nome: "Chora", bE: B(-0.55, 1.8, 1.0), bD: B(-0.55, 1.8, 1.0), incl: 0.12, cab: { x: 0.28 }, expr: "triste",
    olhosFechados: true, reacao: "triste",
    osc: [{ em: "ombros", hz: 2.6, amp: 0.5, forma: "abs" }, { em: "cab.x", hz: 2.6, amp: 0.04 }, { em: "pulo", hz: 2.6, amp: 0.006, forma: "abs" }],
  },
  grita: {
    nome: "Grita", bE: B(0.7, -0.4, 0.7), bD: B(0.7, -0.4, 0.7), incl: 0.16, cab: { x: -0.18 }, expr: "bravo", boca: "A",
    maoAberta: [true, true], reacao: "bravo",
    osc: [{ em: "cab.z", hz: 9, amp: 0.035 }, { em: "lado", hz: 9, amp: 0.012 }],
  },
  palmas: {
    nome: "Bate palmas", bE: B(-0.85, 0.95, 0.6), bD: B(-0.85, 0.95, 0.6), expr: "feliz", maoAberta: [true, true],
    osc: [{ em: "bE.a", hz: 2.4, amp: 0.55, forma: "abs" }, { em: "bD.a", hz: 2.4, amp: 0.55, forma: "abs" }, { em: "pulo", hz: 2.4, amp: 0.012, forma: "abs" }],
  },
  digita: {
    nome: "Digita", bE: B(-0.35, 0.45, 1.2), bD: B(-0.35, 0.45, 1.2), incl: 0.1, cab: { x: 0.32 }, expr: "pensa",
    osc: [{ em: "bE.f", hz: 6, amp: 0.06 }, { em: "bD.f", hz: 6, amp: 0.06, fase: Math.PI }, { em: "bE.c", hz: 6, amp: 0.08, fase: 1 }, { em: "bD.c", hz: 6, amp: 0.08, fase: 1 + Math.PI }],
  },
  le: {
    nome: "Lê", bE: B(-0.7, 0.7, 1.05), bD: B(-0.7, 0.7, 1.05), incl: 0.05, cab: { x: 0.3 }, maoAberta: [true, true],
    osc: [{ em: "cab.y", hz: 0.45, amp: 0.12 }, { em: "bE.f", hz: 0.45, amp: 0.03 }],
  },
  bebe: {
    nome: "Bebe", bE: REP, bD: B(-0.75, 1.65, 0.95), cab: { x: -0.3 }, olhosFechados: true, expr: "feliz",
    osc: [{ em: "cab.x", hz: 0.7, amp: 0.06 }, { em: "bD.f", hz: 0.7, amp: 0.06 }],
  },
  telefona: {
    nome: "Telefona", bE: B(0.62, -0.3, 1.25), bD: B(-0.15, 2.5, 0.95), frente2D: { bD: [2.24, -0.94] }, cab: { z: 0.16 }, expr: "feliz", falaSozinho: true,
    osc: [{ em: "cab.y", hz: 0.4, amp: 0.15 }, { em: "lado", hz: 0.4, amp: 0.03 }],
  },
  abraca: {
    nome: "Abraça", bE: B(0.85, 0.95, 0.75), bD: B(0.85, 0.95, 0.75), incl: 0.05, expr: "feliz", olhosFechados: true, maoAberta: [true, true],
    osc: [{ em: "bE.a", hz: 0.5, amp: 0.35, forma: "meia" }, { em: "bD.a", hz: 0.5, amp: 0.35, forma: "meia" }, { em: "lado", hz: 0.5, amp: 0.05 }],
  },
  reverencia: {
    nome: "Reverência", vista: "lado", bE: B(0.1, -0.35, 0.3), bD: B(-0.3, 0.7, 1.55), incl: 0.1, cab: { x: 0.12 }, expr: "feliz", olhosFechados: true,
    osc: [{ em: "incl", hz: 0.45, amp: 0.5, forma: "meia" }, { em: "cab.x", hz: 0.45, amp: 0.15, forma: "meia" }],
  },
  espreguica: {
    nome: "Espreguiça", bE: B(2.75, 0.3, 0.25), bD: B(2.75, 0.3, 0.25), incl: -0.14, cab: { x: -0.22 }, boca: "O", olhosFechados: true,
    maoAberta: [true, true], pulo: 0.015,
    osc: [{ em: "lado", hz: 0.4, amp: 0.1 }, { em: "bE.a", hz: 0.4, amp: 0.12 }, { em: "bD.a", hz: 0.4, amp: 0.12, fase: Math.PI }],
  },
  boceja: {
    nome: "Boceja", bE: B(0.75, 0.2, 0.6), bD: B(-0.75, 1.75, 0.85), incl: -0.06, cab: { x: -0.22 }, boca: "O", olhosFechados: true,
    reacao: "cochila", osc: [{ em: "cab.x", hz: 0.5, amp: 0.05 }],
  },
  coca: {
    nome: "Coça a cabeça", bE: REP, bD: B(-0.1, 2.35, 1.15), alcance: 1.3, frente2D: { bD: [2.56, -0.45] }, cab: { z: -0.22 }, expr: "pensa",
    osc: [{ em: "bD.c", hz: 4, amp: 0.14 }, { em: "bD.a", hz: 4, amp: 0.05, fase: 1 }],
  },
  cruza: {
    nome: "Cruza os braços", bE: B(-0.95, 0.5, 1.45), bD: B(-0.9, 0.58, 1.4), frente2D: { bE: [-0.05, 1.5], bD: [-0.05, 1.68] }, incl: -0.04, cab: { x: -0.06, z: 0.1, y: 0.2 }, expr: "bravo",
    osc: [{ em: "pD.a", hz: 1.8, amp: 0.12, forma: "meia" }],
  },
  cintura: {
    nome: "Mãos na cintura", bE: B(0.7, -0.3, 1.3), bD: B(0.7, -0.3, 1.3), incl: -0.06, cab: { x: -0.1, z: 0.08 }, expr: "feliz",
    osc: [{ em: "lado", hz: 0.5, amp: 0.03 }],
  },
  ombros: {
    nome: "Dá de ombros", bE: B(0.6, 0.45, 1.45), bD: B(0.6, 0.45, 1.45), cab: { z: 0.18 }, expr: "pensa", maoAberta: [true, true],
    osc: [{ em: "ombros", hz: 0.7, amp: 1, forma: "meia" }, { em: "bE.a", hz: 0.7, amp: 0.25, forma: "meia" }, { em: "bD.a", hz: 0.7, amp: 0.25, forma: "meia" }],
  },
  nega: {
    nome: "Nega com a cabeça", bE: REP, bD: B(0.3, 0.95, 1.35), expr: "bravo", maoAberta: [false, true],
    osc: [{ em: "cab.y", hz: 1.6, amp: 0.45 }, { em: "bD.a", hz: 1.6, amp: 0.3, fase: Math.PI }],
  },
  concorda: {
    nome: "Concorda", bE: REP, bD: B(0.15, 0.6, 1.5), expr: "feliz",
    osc: [{ em: "cab.x", hz: 1.6, amp: 0.26, forma: "abs" }, { em: "pulo", hz: 1.6, amp: 0.006, forma: "abs" }],
  },
  silencio: {
    nome: "Faz silêncio", bE: REP, bD: B(-0.75, 1.75, 0.85), incl: 0.08, cab: { x: 0.06 }, boca: "U",
    osc: [{ em: "incl", hz: 0.5, amp: 0.03 }],
  },
  continencia: {
    nome: "Bate continência", bE: B(0.05, 0, 0.05), bD: B(-0.05, 2.3, 1.45), alcance: 1.3, incl: -0.05, cab: { x: -0.06 }, maoAberta: [false, true],
  },
  chuta: {
    nome: "Chuta", vista: "lado", bE: B(0.95, 0.35, 0.4), bD: B(0.45, -0.45, 0.35), incl: -0.1, expr: "bravo", pD: { a: -0.45, j: 0.5 },
    osc: [{ em: "pD.a", hz: 0.8, amp: 1.75, forma: "meia" }, { em: "pD.j", hz: 0.8, amp: -0.45, forma: "meia" }, { em: "bD.f", hz: 0.8, amp: -0.5, forma: "meia" }, { em: "incl", hz: 0.8, amp: -0.15, forma: "meia" }],
  },
  luta: {
    nome: "Luta", bE: B(-0.55, 1.3, 1.5), bD: B(-0.55, 1.3, 1.5), frente2D: { bE: [0.25, 2.5], bD: [0.25, 2.5] }, incl: 0.12, cab: { x: 0.08 }, expr: "bravo", reacao: "bravo", agacha: 0.15,
    osc: [
      { em: "bD.f", hz: 1.4, amp: 0.25, forma: "meia" }, { em: "bD.c", hz: 1.4, amp: -1.4, forma: "meia" }, { em: "bD.a", hz: 1.4, amp: 0.35, forma: "meia" },
      { em: "bE.f", hz: 1.4, amp: 0.25, forma: "meia", fase: Math.PI }, { em: "bE.c", hz: 1.4, amp: -1.4, forma: "meia", fase: Math.PI }, { em: "bE.a", hz: 1.4, amp: 0.35, forma: "meia", fase: Math.PI },
      { em: "giro", hz: 1.4, amp: 0.25 }, { em: "pulo", hz: 2.8, amp: 0.012, forma: "abs" },
    ],
  },
  ora: {
    nome: "Ora", bE: B(-1.05, 0.8, 1.1), bD: B(-1.05, 0.8, 1.1), incl: 0.04, cab: { x: 0.28 }, olhosFechados: true, maoAberta: [true, true],
    osc: [{ em: "cab.x", hz: 0.3, amp: 0.03 }],
  },
  treme: {
    nome: "Treme de medo", bE: B(-0.9, 1.2, 1.2), bD: B(-0.9, 1.2, 1.2), incl: 0.1, agacha: 0.3, ombros: 0.8, cab: { x: 0.05 }, expr: "surpreso",
    osc: [{ em: "lado", hz: 11, amp: 0.025 }, { em: "cab.z", hz: 11, amp: 0.05, fase: 1 }, { em: "bE.a", hz: 11, amp: 0.05 }, { em: "bD.a", hz: 11, amp: 0.05, fase: 2 }],
  },
  empurra: {
    nome: "Empurra", vista: "lado", bE: B(0.15, 1.45, 0.25), bD: B(0.15, 1.45, 0.25), incl: 0.32, cab: { x: -0.15 }, expr: "bravo", maoAberta: [true, true],
    pE: { a: 0.35, j: 0.55 }, pD: { a: -0.45, j: 0.05 },
    osc: [{ em: "incl", hz: 1.1, amp: 0.04 }, { em: "bE.f", hz: 10, amp: 0.025 }, { em: "bD.f", hz: 10, amp: 0.025, fase: 1 }],
  },
  // ---------------------------------------------------------------- onda 2
  relogio: {
    nome: "Olha o relógio", bE: B(-0.8, 0.95, 0.8), bD: REP, cab: { x: 0.32, y: -0.15 }, expr: "pensa",
    osc: [{ em: "bE.f", hz: 0.5, amp: 0.05 }, { em: "pE.a", hz: 1.8, amp: 0.1, forma: "meia" }],
  },
  conta: {
    nome: "Conta nos dedos", bE: B(-0.65, 0.85, 0.95), bD: B(-0.55, 0.9, 1.0), cab: { x: 0.2, z: 0.08 }, expr: "pensa", maoAberta: [true, false],
    osc: [{ em: "bD.f", hz: 1.6, amp: 0.1, forma: "abs" }, { em: "bD.a", hz: 0.4, amp: 0.12 }],
  },
  coracao: {
    nome: "Faz coração com as mãos", bE: B(-0.8, 1.6, 0.55), bD: B(-0.8, 1.6, 0.55), cab: { z: 0.12 }, expr: "feliz", reacao: "coracao",
    frente2D: { bE: [-0.1, 2.6], bD: [-0.1, 2.6] }, osc: [{ em: "lado", hz: 0.6, amp: 0.05 }, { em: "pulo", hz: 1.2, amp: 0.006, forma: "abs" }],
  },
  desespero: {
    nome: "Segura a cabeça", bE: B(-0.1, 2.35, 1.15), bD: B(-0.1, 2.35, 1.15), alcance: 1.3, incl: 0.12, cab: { x: 0.12 }, expr: "triste",
    frente2D: { bE: [2.24, -0.94], bD: [2.24, -0.94] }, osc: [{ em: "cab.y", hz: 1.3, amp: 0.25 }, { em: "lado", hz: 1.3, amp: 0.04 }],
  },
  apontacima: {
    nome: "Aponta para cima", bE: REP, bD: B(0.35, 2.75, 0.05), cab: { x: -0.32 }, expr: "surpreso",
    osc: [{ em: "bD.f", hz: 1.2, amp: 0.06 }],
  },
  punho: {
    nome: "Celebra com o punho", bE: B(0.7, -0.3, 1.3), bD: B(1.9, 0.6, 1.6), expr: "feliz", incl: -0.04,
    osc: [{ em: "bD.c", hz: 1.6, amp: -1.3, forma: "meia" }, { em: "bD.a", hz: 1.6, amp: 0.5, forma: "meia" }, { em: "pulo", hz: 1.6, amp: 0.02, forma: "meia" }],
  },
  esconde: {
    nome: "Se esconde", bE: B(-0.35, 2.9, 0.4), bD: B(-0.35, 2.9, 0.4), alcance: 1.3, agacha: 0.75, incl: 0.3, cab: { x: 0.35 }, expr: "surpreso", olhosFechados: true,
    frente2D: { bE: [2.5, -0.5], bD: [2.5, -0.5] }, osc: [{ em: "lado", hz: 9, amp: 0.015 }],
  },
  espia: {
    nome: "Espia ao longe", bE: B(0.7, -0.3, 1.3), bD: B(-0.4, 2.35, 0.55), alcance: 1.3, lado: 0.12, incl: 0.1, cab: { x: -0.05 }, expr: "pensa",
    frente2D: { bD: [2.35, -1.55] }, osc: [{ em: "cab.y", hz: 0.35, amp: 0.4 }, { em: "giro", hz: 0.35, amp: 0.15 }],
  },
  violao: {
    nome: "Toca violão", bE: B(0.55, 1.05, 0.45), bD: B(-0.65, 0.55, 1.3), cab: { z: 0.18, x: 0.12 }, expr: "feliz", olhosFechados: true, maoAberta: [false, true],
    osc: [{ em: "bD.f", hz: 3, amp: 0.15 }, { em: "lado", hz: 0.8, amp: 0.05 }, { em: "cab.z", hz: 0.8, amp: 0.06 }],
  },
  rema: {
    nome: "Rema", vista: "lado", bE: B(0.15, 1.3, 0.25), bD: B(0.15, 1.3, 0.25), agacha: 0.35, incl: 0.2, expr: "bravo",
    osc: [{ em: "bE.f", hz: 0.8, amp: -1.0, forma: "meia" }, { em: "bD.f", hz: 0.8, amp: -1.0, forma: "meia" }, { em: "bE.c", hz: 0.8, amp: 1.4, forma: "meia" }, { em: "bD.c", hz: 0.8, amp: 1.4, forma: "meia" }, { em: "incl", hz: 0.8, amp: -0.45, forma: "meia" }],
  },
  cava: {
    nome: "Cava", vista: "tres4", bE: B(-0.4, 0.6, 0.4), bD: B(-0.2, 0.5, 0.3), incl: 0.15, cab: { x: 0.2 }, expr: "bravo",
    osc: [{ em: "bE.f", hz: 0.9, amp: 0.7, forma: "meia" }, { em: "bD.f", hz: 0.9, amp: 0.7, forma: "meia" }, { em: "incl", hz: 0.9, amp: 0.35, forma: "meia", fase: Math.PI }, { em: "agacha", hz: 0.9, amp: 0.3, forma: "meia", fase: Math.PI }],
  },
  varre: {
    nome: "Varre", vista: "tres4", bE: B(-0.6, 0.55, 0.5), bD: B(-0.3, 0.6, 0.4), incl: 0.22, cab: { x: 0.25 },
    osc: [{ em: "bE.a", hz: 0.9, amp: 0.35 }, { em: "bD.a", hz: 0.9, amp: -0.35 }, { em: "giro", hz: 0.9, amp: 0.3 }, { em: "lado", hz: 0.9, amp: 0.04 }],
  },
  mexe: {
    nome: "Mexe a panela", bE: B(0.2, 0.6, 1.25), bD: B(-0.35, 0.85, 0.3), cab: { x: 0.3 }, incl: 0.08, expr: "feliz",
    osc: [{ em: "bD.a", hz: 1.3, amp: 0.25 }, { em: "bD.f", hz: 1.3, amp: 0.15, fase: Math.PI / 2 }, { em: "lado", hz: 1.3, amp: 0.02 }],
  },
  martela: {
    nome: "Martela", vista: "tres4", bE: B(-0.3, 0.7, 0.6), bD: B(0.2, 1.3, 1.7), incl: 0.15, cab: { x: 0.3 }, expr: "bravo",
    osc: [{ em: "bD.f", hz: 1.8, amp: 1.0, forma: "meia" }, { em: "bD.c", hz: 1.8, amp: -0.9, forma: "meia" }],
  },
  oferece: {
    nome: "Oferece (mão estendida)", bE: REP, bD: B(-0.15, 1.05, 0.15), incl: 0.08, cab: { z: 0.12, x: 0.05 }, expr: "feliz", maoAberta: [false, true],
    osc: [{ em: "bD.f", hz: 0.5, amp: 0.05 }],
  },
  bate: {
    nome: "Bate na porta", vista: "tres4", bE: REP, bD: B(-0.2, 1.75, 0.9), cab: { x: -0.05 },
    osc: [{ em: "bD.c", hz: 2.6, amp: 0.55, forma: "abs" }, { em: "bD.f", hz: 2.6, amp: 0.1, forma: "abs" }],
  },
  lanca: {
    nome: "Lança", vista: "lado", bE: B(0.5, 1.2, 0.3), bD: B(0.45, -0.9, 1.2), incl: -0.15, expr: "bravo", maoAberta: [true, false],
    osc: [{ em: "bD.f", hz: 0.7, amp: 2.6, forma: "meia" }, { em: "bD.c", hz: 0.7, amp: -1.0, forma: "meia" }, { em: "incl", hz: 0.7, amp: 0.4, forma: "meia" }, { em: "bE.f", hz: 0.7, amp: -1.0, forma: "meia" }, { em: "giro", hz: 0.7, amp: 0.4, forma: "meia" }],
  },
  puxa: {
    nome: "Puxa", vista: "lado", bE: B(-0.1, 1.3, 0.35), bD: B(-0.1, 1.15, 0.5), incl: -0.3, expr: "bravo", pE: { a: 0.45, j: 0.2 }, pD: { a: -0.2, j: 0.4 },
    osc: [{ em: "incl", hz: 1.4, amp: -0.08, forma: "meia" }, { em: "bE.c", hz: 1.4, amp: 0.4, forma: "meia" }, { em: "bD.c", hz: 1.4, amp: 0.4, forma: "meia" }],
  },
  carrega: {
    nome: "Carrega peso", bE: B(-0.35, 0.6, 0.85), bD: B(-0.35, 0.6, 0.85), incl: -0.12, agacha: 0.15, expr: "bravo", maoAberta: [true, true],
    osc: [{ em: "lado", hz: 1.2, amp: 0.05 }, { em: "pulo", hz: 2.4, amp: 0.008, forma: "abs" }],
  },
  peso: {
    nome: "Levanta peso", bE: B(2.2, 0.3, 0.3), bD: B(2.2, 0.3, 0.3), expr: "bravo", maoAberta: [false, false],
    osc: [{ em: "bE.c", hz: 0.7, amp: 1.5, forma: "meia" }, { em: "bD.c", hz: 0.7, amp: 1.5, forma: "meia" }, { em: "bE.a", hz: 0.7, amp: -0.5, forma: "meia" }, { em: "bD.a", hz: 0.7, amp: -0.5, forma: "meia" }, { em: "agacha", hz: 0.7, amp: 0.25, forma: "meia" }],
  },
  nada: {
    nome: "Nada", vista: "lado", bE: B(0.2, 1.3, 0.3), bD: B(0.2, 1.3, 0.3), incl: 0.35, cab: { x: -0.2 }, expr: "feliz", maoAberta: [true, true],
    osc: [{ em: "bE.f", hz: 0.9, amp: 1.5 }, { em: "bD.f", hz: 0.9, amp: 1.5, fase: Math.PI }, { em: "giro", hz: 0.9, amp: 0.2 }, { em: "pE.a", hz: 1.8, amp: 0.25 }, { em: "pD.a", hz: 1.8, amp: -0.25 }],
  },
  voa: {
    nome: "Voa", bE: B(1.5, 0.2, 0.2), bD: B(1.5, 0.2, 0.2), pulo: 0.12, incl: 0.2, expr: "feliz", maoAberta: [true, true], pE: { a: -0.2, j: 0.7 }, pD: { a: -0.1, j: 0.5 },
    osc: [{ em: "bE.a", hz: 1.6, amp: 0.55 }, { em: "bD.a", hz: 1.6, amp: 0.55 }, { em: "pulo", hz: 1.6, amp: 0.03, fase: Math.PI }],
  },
  medita: {
    nome: "Medita", bE: B(0.45, 0.35, 1.25), bD: B(0.45, 0.35, 1.25), pulo: 0.1, olhosFechados: true, maoAberta: [true, true], pE: { a: 0.7, j: 1.3 }, pD: { a: 0.7, j: 1.3 },
    osc: [{ em: "pulo", hz: 0.4, amp: 0.025 }, { em: "cab.x", hz: 0.4, amp: 0.03 }],
  },
  tropeca: {
    nome: "Tropeça", vista: "lado", bE: B(1.6, 0.6, 0.3), bD: B(1.2, 1.0, 0.3), incl: 0.4, expr: "surpreso", maoAberta: [true, true], pD: { a: -0.6, j: 0.4 }, pE: { a: 0.3, j: 0.3 },
    osc: [{ em: "bE.a", hz: 2.2, amp: 0.7 }, { em: "bD.f", hz: 2.2, amp: 0.7, fase: 1.5 }, { em: "incl", hz: 1.1, amp: 0.1 }],
  },
  cumprimenta: {
    nome: "Aperta a mão", vista: "tres4", bE: REP, bD: B(-0.25, 1.0, 0.25), incl: 0.06, expr: "feliz", maoAberta: [false, true],
    osc: [{ em: "bD.f", hz: 2.2, amp: 0.12 }, { em: "cab.x", hz: 1.1, amp: 0.06 }],
  },
  // ---------------------------------------------------------------- onda 3 (corpo inteiro: senta, deita, ajoelha, cai)
  senta: {
    nome: "Senta", apoio: "banco", quadril: 0.5, pE: { a: 1.5, j: 1.5 }, pD: { a: 1.5, j: 1.5 }, bE: B(-0.4, 0.55, 0.1), bD: B(-0.4, 0.55, 0.1), expr: "feliz",
    osc: [{ em: "cab.z", hz: 0.4, amp: 0.06 }, { em: "pD.a", hz: 1.2, amp: 0.08, forma: "meia" }],
  },
  pensativo: {
    nome: "Sentado pensando", apoio: "banco", quadril: 0.5, pE: { a: 1.5, j: 1.5 }, pD: { a: 1.5, j: 1.5 }, incl: 0.15, bE: B(-0.4, 0.55, 0.1), bD: B(-0.85, 1.55, 1.0),
    cab: { x: 0.1, z: 0.12 }, expr: "pensa", osc: [{ em: "cab.y", hz: 0.3, amp: 0.12 }],
  },
  estuda: {
    nome: "Sentado lendo", apoio: "banco", quadril: 0.5, pE: { a: 1.5, j: 1.5 }, pD: { a: 1.5, j: 1.5 }, bE: B(-0.7, 0.7, 1.05), bD: B(-0.7, 0.7, 1.05), cab: { x: 0.32 }, maoAberta: [true, true],
    osc: [{ em: "cab.y", hz: 0.45, amp: 0.12 }],
  },
  dirige: {
    nome: "Dirige", apoio: "banco", quadril: 0.5, pE: { a: 1.5, j: 1.4 }, pD: { a: 1.5, j: 1.4 }, bE: B(-0.45, 0.75, 0.95), bD: B(-0.45, 0.75, 0.95), expr: "feliz",
    osc: [{ em: "bE.f", hz: 0.5, amp: 0.25 }, { em: "bD.f", hz: 0.5, amp: -0.25 }, { em: "lado", hz: 0.5, amp: 0.06 }, { em: "pulo", hz: 3, amp: 0.004, forma: "abs" }],
  },
  relaxa: {
    nome: "Senta no chão", quadril: 0.25, pE: { a: 1.5, j: 0.15 }, pD: { a: 1.45, j: 0.35 }, incl: -0.3, bE: B(0.35, -0.6, 0.1), bD: B(0.35, -0.6, 0.1), cab: { x: -0.1 }, expr: "feliz",
    osc: [{ em: "cab.z", hz: 0.4, amp: 0.08 }],
  },
  deita: {
    nome: "Deita", rotZ: 1.5, quadril: 0.3, bE: B(2.3, 0.3, 1.7), bD: B(2.3, 0.3, 1.7), expr: "feliz",
    osc: [{ em: "pD.a", hz: 0.6, amp: 0.25, forma: "meia" }, { em: "pD.j", hz: 0.6, amp: 0.5, forma: "meia" }],
  },
  dorme: {
    nome: "Deitado dormindo", apoio: "cama", rotZ: 1.5, quadril: 0.42, bE: B(0.15, 0.3, 0.6), bD: B(0.15, 0.3, 0.6), olhosFechados: true, reacao: "cochila",
    osc: [{ em: "ombros", hz: 0.25, amp: 0.3, forma: "meia" }],
  },
  ajoelha: {
    nome: "Ajoelha", quadril: 0.45, pE: { a: 0, j: 1.55 }, pD: { a: 0, j: 1.55 }, bE: B(-1.05, 0.8, 1.1), bD: B(-1.05, 0.8, 1.1), cab: { x: 0.25 }, olhosFechados: true, maoAberta: [true, true],
    osc: [{ em: "cab.x", hz: 0.3, amp: 0.03 }],
  },
  cai: {
    nome: "Cai", bE: B(2.0, 0.5, 0.3), bD: B(1.8, 0.8, 0.3), expr: "surpreso", maoAberta: [true, true],
    osc: [{ em: "rotZ", hz: 1.6, amp: 1.45, forma: "rampa", fase: -0.2 }, { em: "quadril", hz: 1.6, amp: -0.7, forma: "rampa", fase: -0.2 }, { em: "bE.a", hz: 3, amp: 0.3 }, { em: "bD.f", hz: 3, amp: 0.3, fase: 1 }],
  },
  agacha: {
    nome: "Agacha", agacha: 0.9, incl: 0.25, bE: B(-0.1, 0.55, 0.3), bD: B(-0.1, 0.55, 0.3), cab: { x: -0.2 }, expr: "pensa",
    osc: [{ em: "cab.y", hz: 0.4, amp: 0.3 }],
  },
  // ---------------------------------------------------------------- onda 3 (gestos)
  corda: {
    nome: "Pula corda", bE: B(0.55, 0.35, 0.9), bD: B(0.55, 0.35, 0.9), expr: "feliz", pE: { a: 0.05, j: 0.3 }, pD: { a: 0.05, j: 0.3 },
    osc: [{ em: "pulo", hz: 2, amp: 0.06, forma: "abs" }, { em: "bE.f", hz: 2, amp: 0.3 }, { em: "bD.f", hz: 2, amp: 0.3 }, { em: "bE.a", hz: 2, amp: 0.2, fase: Math.PI / 2 }, { em: "bD.a", hz: 2, amp: 0.2, fase: Math.PI / 2 }],
  },
  alonga: {
    nome: "Alonga", bE: B(0.7, -0.3, 1.3), bD: B(2.7, 0.2, 0.5), lado: 0.25, cab: { z: 0.15 }, olhosFechados: true, maoAberta: [false, true],
    osc: [{ em: "lado", hz: 0.4, amp: 0.1, forma: "meia" }],
  },
  chama: {
    nome: "Chama com a mão", bE: REP, bD: B(-0.15, 1.1, 0.4), incl: 0.05, cab: { z: 0.12 }, expr: "feliz", maoAberta: [false, true],
    osc: [{ em: "bD.c", hz: 1.8, amp: 1.2, forma: "meia" }],
  },
  beijo: {
    nome: "Manda beijo", bE: REP, bD: B(-0.5, 1.55, 0.65), expr: "feliz", olhosFechados: true, boca: "U", reacao: "coracao", maoAberta: [false, true],
    osc: [{ em: "bD.a", hz: 0.8, amp: 0.9, forma: "meia" }, { em: "bD.c", hz: 0.8, amp: -0.5, forma: "meia" }],
  },
  vergonha: {
    nome: "Tapa o rosto de vergonha", bE: B(-0.55, 1.8, 1.0), bD: B(-0.55, 1.8, 1.0), incl: 0.1, cab: { x: 0.2, z: 0.12 }, expr: "feliz", olhosFechados: true,
    osc: [{ em: "lado", hz: 0.9, amp: 0.06 }, { em: "giro", hz: 0.9, amp: 0.2 }],
  },
  roi: {
    nome: "Rói a unha", bE: B(-0.5, 0.6, 1.6), bD: B(-0.75, 1.75, 0.85), cab: { x: 0.05 }, expr: "surpreso", ombros: 0.4,
    osc: [{ em: "bD.c", hz: 6, amp: 0.06 }, { em: "pE.a", hz: 2.5, amp: 0.08, forma: "meia" }],
  },
  suor: {
    nome: "Enxuga o suor", bE: B(0.7, -0.3, 1.3), bD: B(-0.4, 2.35, 0.55), alcance: 1.3, cab: { x: 0.05, z: -0.1 }, expr: "triste",
    frente2D: { bD: [2.35, -1.55] }, osc: [{ em: "bD.a", hz: 0.8, amp: 0.4 }],
  },
  escuta: {
    nome: "Escuta com a mão na orelha", bE: REP, bD: B(-0.15, 2.5, 0.95), cab: { z: 0.25, y: 0.25 }, expr: "pensa", maoAberta: [false, true],
    frente2D: { bD: [2.24, -0.94] }, osc: [{ em: "lado", hz: 0.4, amp: 0.05 }],
  },
  foto: {
    nome: "Tira foto", vista: "tres4", bE: B(-0.6, 1.75, 1.1), bD: B(-0.45, 1.75, 1.1), incl: 0.05, cab: { x: 0.05 }, expr: "feliz",
    osc: [{ em: "bD.c", hz: 1.2, amp: 0.15, forma: "abs" }],
  },
  tambor: {
    nome: "Toca tambor", bE: B(0.1, 0.6, 1.0), bD: B(0.1, 0.6, 1.0), cab: { x: 0.2 }, expr: "feliz",
    osc: [{ em: "bE.f", hz: 2.6, amp: 0.4, forma: "meia" }, { em: "bD.f", hz: 2.6, amp: 0.4, forma: "meia", fase: Math.PI }, { em: "bE.c", hz: 2.6, amp: 0.5, forma: "meia" }, { em: "bD.c", hz: 2.6, amp: 0.5, forma: "meia", fase: Math.PI }, { em: "cab.x", hz: 2.6, amp: 0.05 }],
  },
  rege: {
    nome: "Rege a orquestra", bE: B(0.6, 1.1, 0.8), bD: B(0.6, 1.1, 0.8), cab: { x: -0.1 }, olhosFechados: true, expr: "feliz",
    osc: [{ em: "bD.f", hz: 1.3, amp: 0.5 }, { em: "bD.a", hz: 0.65, amp: 0.4 }, { em: "bE.f", hz: 1.3, amp: 0.4, fase: 0.6 }, { em: "cab.z", hz: 0.65, amp: 0.1 }, { em: "lado", hz: 0.65, amp: 0.05 }],
  },
  magica: {
    nome: "Faz mágica", bE: B(0.2, 0.6, 0.6), bD: B(0.3, 1.35, 0.4), expr: "feliz", reacao: "mostra", maoAberta: [true, false],
    osc: [{ em: "bD.a", hz: 1.5, amp: 0.25 }, { em: "bD.f", hz: 1.5, amp: 0.2, fase: Math.PI / 2 }],
  },
  assobia: {
    nome: "Assobia", bE: B(0.05, -0.45, 0.45), bD: B(0.05, -0.45, 0.45), boca: "U", expr: "feliz", olhosFechados: true,
    osc: [{ em: "cab.z", hz: 1, amp: 0.1 }, { em: "lado", hz: 1, amp: 0.04 }, { em: "pE.a", hz: 2, amp: 0.1, forma: "meia" }],
  },
  cheira: {
    nome: "Cheira", bE: B(0.1, -0.5, 0.4), bD: B(0.1, -0.5, 0.4), incl: 0.18, cab: { x: -0.25 }, olhosFechados: true, expr: "feliz", pulo: 0.02,
    osc: [{ em: "cab.x", hz: 1.5, amp: 0.04 }],
  },
  tamanho: {
    nome: "Mostra o tamanho", bE: B(0.2, 1.1, 0.4), bD: B(0.2, 1.1, 0.4), expr: "surpreso", maoAberta: [true, true],
    osc: [{ em: "bE.a", hz: 0.5, amp: 0.55, forma: "meia" }, { em: "bD.a", hz: 0.5, amp: 0.55, forma: "meia" }],
  },
};

/** Pose neutra já calculada no tempo t. */
export type PoseNeutra = {
  bE: BracoN; bD: BracoN; incl: number; lado: number; giro: number; pulo: number; agacha: number; ombros: number;
  rotZ: number; quadril: number;
  pE: PernaN; pD: PernaN; cab: { x: number; y: number; z: number };
  /** 0..1: quanto já saiu do repouso (entrada) */
  entra: number;
  def: AcaoNeutra;
};

const suave = (x: number) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };
const forma = (o: Osc, t: number) => {
  const w = 2 * Math.PI * o.hz * t + (o.fase || 0);
  if (o.forma === "rampa") { const u = Math.max(0, Math.min(1, o.hz * t + (o.fase || 0))); return u * u * (3 - 2 * u); } // uma vez só: 0 → 1 em 1/hz s (fase = atraso negativo)
  return o.forma === "abs" ? Math.abs(Math.sin(w)) : o.forma === "meia" ? (1 - Math.cos(w)) / 2 : Math.sin(w);
};

export const ehAcaoNova = (id: string) => Object.prototype.hasOwnProperty.call(ACOES_NOVAS, id);

/** Pose da ação no tempo t (null se a ação não está nesta tabela). Entra do repouso em ~0,3 s. */
export function poseAcao(id: string, t: number): PoseNeutra | null {
  const d = ehAcaoNova(id) ? ACOES_NOVAS[id] : null;
  if (!d) return null;
  const v: Record<Campo, number> = {
    "bE.a": d.bE.a, "bE.f": d.bE.f, "bE.c": d.bE.c, "bD.a": d.bD.a, "bD.f": d.bD.f, "bD.c": d.bD.c,
    incl: d.incl || 0, lado: d.lado || 0, giro: d.giro || 0, pulo: d.pulo || 0, agacha: d.agacha || 0, ombros: d.ombros || 0,
    "pE.a": d.pE?.a || 0, "pE.j": d.pE?.j || 0, "pD.a": d.pD?.a || 0, "pD.j": d.pD?.j || 0,
    "cab.x": d.cab?.x || 0, "cab.y": d.cab?.y || 0, "cab.z": d.cab?.z || 0,
    rotZ: d.rotZ || 0, quadril: d.quadril ?? 1,
  };
  for (const o of d.osc || []) v[o.em] += o.amp * forma(o, t);
  // entrada: sai do repouso (braços caídos, corpo reto) e chega na pose
  const k = suave(t / 0.3);
  const mix = (a: number, b: number) => a + (b - a) * k;
  const br = (p: "bE" | "bD"): BracoN => ({ a: mix(REP.a, v[`${p}.a`]), f: mix(REP.f, v[`${p}.f`]), c: mix(REP.c, v[`${p}.c`]) });
  return {
    bE: br("bE"), bD: br("bD"),
    rotZ: v.rotZ * k, quadril: 1 + (Math.max(0.15, Math.min(1, v.quadril)) - 1) * k,
    incl: v.incl * k, lado: v.lado * k, giro: v.giro * k, pulo: Math.max(0, v.pulo) * k, agacha: Math.max(0, Math.min(1, v.agacha)) * k, ombros: Math.max(0, Math.min(1, v.ombros)) * k,
    pE: { a: v["pE.a"] * k, j: Math.max(0, v["pE.j"]) * k }, pD: { a: v["pD.a"] * k, j: Math.max(0, v["pD.j"]) * k },
    cab: { x: v["cab.x"] * k, y: v["cab.y"] * k, z: v["cab.z"] * k },
    entra: k, def: d,
  };
}

/**
 * Projeção do braço 3D numa vista 2D (para os bonecos desenhados de papel/recorte): devolve o ângulo do braço e do
 * antebraço no jeito "0 = para baixo, positivo = gira para a esquerda da tela" e quanto cada osso encurta.
 * sx = +1 quando o braço sai para a direita da tela, −1 para a esquerda. vista: frente (x da tela = lado do corpo),
 * lado (x da tela = frente do corpo), tres4 (meio a meio).
 */
export function bracoNaTela(b: BracoN, sx: 1 | -1, vista: "frente" | "lado" | "tres4" | "costas") {
  // ombro → cotovelo: Rx(−f)·Rz(sx·a) aplicado a (0,−1,0) (igual ao boneco 3D)
  const rot = (x: number, y: number, z: number) => {
    // Rz(sx·a)
    const ca = Math.cos(sx * b.a), sa = Math.sin(sx * b.a);
    const x1 = x * ca - y * sa, y1 = x * sa + y * ca, z1 = z;
    // Rx(−f)
    const cf = Math.cos(-b.f), sf = Math.sin(-b.f);
    return [x1, y1 * cf - z1 * sf, y1 * sf + z1 * cf];
  };
  const cot = rot(0, -1, 0);
  // antebraço no osso do braço: Rx(−c)·(0,−1,0) = (0, −cos c, sin c)
  const ant = rot(0, -Math.cos(b.c), Math.sin(b.c));
  const tela = (p: number[]) => {
    const hx = vista === "lado" ? p[2] : vista === "tres4" ? p[0] * 0.75 + p[2] * 0.66 : p[0];
    return [hx, -p[1]]; // y da tela para baixo
  };
  const [ux, uy] = tela(cot), [vx, vy] = tela(ant);
  const ang = (x: number, y: number) => Math.atan2(-x, y);
  const a1 = ang(ux, uy), a2 = ang(vx, vy);
  let dc = a2 - a1; while (dc > Math.PI) dc -= Math.PI * 2; while (dc < -Math.PI) dc += Math.PI * 2;
  // braço inteiro (para quem desenha o braço numa peça só): direção ombro → mão e o comprimento relativo
  const mx = ux + vx, my = uy + vy;
  return { ang: a1, cotovelo: dc, k1: Math.max(0.45, Math.hypot(ux, uy)), k2: Math.max(0.45, Math.hypot(vx, vy)), inteiro: ang(mx, my), kInteiro: Math.max(0.5, Math.hypot(mx, my) / 2) };
}

/** Braço da pose 2D de frente (frente2D), no mesmo formato de bracoNaTela; null se a ação não tem. lado 0 = esquerda da tela. */
export function frente2DNaTela(N: PoseNeutra, lado: 0 | 1) {
  const par = lado ? N.def.frente2D?.bD : N.def.frente2D?.bE;
  if (!par) return null;
  const o = 0.12 + (par[0] - 0.12) * N.entra, c = par[1] * N.entra; // sai do braço caído
  const sx = lado ? 1 : -1; // sentido de "para fora" na tela
  const dx = sx * (Math.sin(o) + Math.sin(o - c)), dy = Math.cos(o) + Math.cos(o - c);
  return { ang: -sx * o, cotovelo: sx * c, k1: 1, k2: 1, inteiro: Math.atan2(-dx, dy), kInteiro: Math.max(0.5, Math.hypot(dx, dy) / 2) };
}

/** Rumo (rad) do boneco parado na cena "acao" para a ação ser vista de lado/3-4 (0 = de frente; ações antigas: 0). */
export function rumoDaAcao(id: string | undefined): number {
  const v = id && ehAcaoNova(id) ? ACOES_NOVAS[id].vista : undefined;
  return v === "lado" ? 1.25 : v === "tres4" ? 0.7 : 0;
}

/** A ação precisa do corpo inteiro no quadro (senta, deita, ajoelha, pernas): a cena "acao" sobe a câmera. */
export function pedeCorpoInteiro(id: string | undefined): boolean {
  const d = id && ehAcaoNova(id) ? ACOES_NOVAS[id] : undefined;
  return !!d && ((d.quadril ?? 1) < 1 || !!d.rotZ || !!d.apoio || !!d.pE || !!d.pD || (d.agacha ?? 0) >= 0.3 || !!d.osc?.some((o) => o.em === "rotZ" || o.em === "quadril"));
}
