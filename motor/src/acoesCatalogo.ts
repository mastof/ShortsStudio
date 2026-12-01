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
  | "cab.x" | "cab.y" | "cab.z";
export type Osc = { em: Campo; hz: number; amp: number; fase?: number; forma?: "seno" | "abs" | "meia" };

export type AcaoNeutra = {
  nome: string;
  bE: BracoN; bD: BracoN; // [esquerdo, direito] na mesma ordem do anim3d (Par)
  incl?: number; lado?: number; giro?: number; pulo?: number; agacha?: number; ombros?: number;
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
    nome: "Reverência", bE: B(0.1, -0.35, 0.3), bD: B(-0.3, 0.7, 1.55), incl: 0.1, cab: { x: 0.12 }, expr: "feliz", olhosFechados: true,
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
    nome: "Coça a cabeça", bE: REP, bD: B(0.3, 2.6, 1.2), frente2D: { bD: [2.56, -0.45] }, cab: { z: -0.16 }, expr: "pensa",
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
    nome: "Bate continência", bE: B(0.05, 0, 0.05), bD: B(0.6, 2.4, 1.3), incl: -0.05, cab: { x: -0.06 }, maoAberta: [false, true],
  },
  chuta: {
    nome: "Chuta", bE: B(0.95, 0.35, 0.4), bD: B(0.45, -0.45, 0.35), incl: -0.1, expr: "bravo", pD: { a: -0.45, j: 0.5 },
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
    nome: "Empurra", bE: B(0.15, 1.45, 0.25), bD: B(0.15, 1.45, 0.25), incl: 0.32, cab: { x: -0.15 }, expr: "bravo", maoAberta: [true, true],
    pE: { a: 0.35, j: 0.55 }, pD: { a: -0.45, j: 0.05 },
    osc: [{ em: "incl", hz: 1.1, amp: 0.04 }, { em: "bE.f", hz: 10, amp: 0.025 }, { em: "bD.f", hz: 10, amp: 0.025, fase: 1 }],
  },
};

/** Pose neutra já calculada no tempo t. */
export type PoseNeutra = {
  bE: BracoN; bD: BracoN; incl: number; lado: number; giro: number; pulo: number; agacha: number; ombros: number;
  pE: PernaN; pD: PernaN; cab: { x: number; y: number; z: number };
  /** 0..1: quanto já saiu do repouso (entrada) */
  entra: number;
  def: AcaoNeutra;
};

const suave = (x: number) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };
const forma = (o: Osc, t: number) => {
  const w = 2 * Math.PI * o.hz * t + (o.fase || 0);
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
  };
  for (const o of d.osc || []) v[o.em] += o.amp * forma(o, t);
  // entrada: sai do repouso (braços caídos, corpo reto) e chega na pose
  const k = suave(t / 0.3);
  const mix = (a: number, b: number) => a + (b - a) * k;
  const br = (p: "bE" | "bD"): BracoN => ({ a: mix(REP.a, v[`${p}.a`]), f: mix(REP.f, v[`${p}.f`]), c: mix(REP.c, v[`${p}.c`]) });
  return {
    bE: br("bE"), bD: br("bD"),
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
