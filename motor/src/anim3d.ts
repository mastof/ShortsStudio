// Núcleo de animação dos bonecos 3D: calcula a POSE (corpo, pernas, braços, cabeça, expressão, boca, reações)
// a partir da ação, do tempo e da fala. Cada "pele" de boneco (desenho animado, blocos, voxel, massinha...) só
// desenha essa pose do seu jeito; quem quiser um estilo novo escreve só o corpo e reaproveita toda a atuação:
// gestos enquanto fala, tiques parado, quem ouve reage, cabeça que pula na sílaba, andar, corrida, pulos,
// expressões e o movimento secundário (chapéu/cabelo que chegam atrasados).
import type { Boca } from "./recorteBoneco";
import { poseAcao } from "./acoesCatalogo";

/** Braço: a = abre para o lado, f = levanta para a frente, c = dobra o cotovelo para a frente (radianos). */
export type Br = { a: number; f: number; c: number };
export type Par = [Br, Br]; // [esquerdo, direito]
export type Perna = { a: number; j: number }; // a = quadril para a frente, j = joelho dobrando
export type Expr = "neutro" | "feliz" | "triste" | "surpreso" | "pensa" | "bravo";

export type Pose = {
  pulo: number; incl: number; quadril: number; resp: number; // corpo (pulo em unidades do boneco)
  pernas: [Perna, Perna]; bracos: Par;
  cab: { x: number; y: number; z: number }; // rotação da cabeça
  expr: Expr; alegre: boolean; pisca: boolean; olhar: { x: number; y: number }; // olhar: -1..1
  brow: [number, number]; enfase: boolean; raiva: number; // raiva 0..1 (rosto avermelhando)
  boca: Boca; silaba: number; falando: boolean;
  atraso: number; // movimento secundário (ponta do chapéu, pompom, cabelo)
  reage: Expr | null; desdeReacao: number; ouvindo: boolean; tique: string;
  /** braço esticado (1 = normal) para a mão alcançar a cabeça nas ações do catálogo */
  alcance?: number;
  /** corpo inteiro girado em volta do quadril no plano da tela (deitado/caindo) */
  rotZ?: number;
  /** apoio desenhado junto do boneco (banco/cama) e a altura do quadril (fração, 1 = em pé) */
  apoio?: "banco" | "cama"; quadrilFrac?: number;
};

const B = (a: number, f: number, c: number): Br => ({ a, f, c });
export const REPOUSO: Br = B(0.12, 0.05, 0.22);
export const GESTOS: Record<string, Par> = {
  nada: [REPOUSO, REPOUSO],
  um: [REPOUSO, B(0.3, 0.55, 1.35)],
  abre: [B(0.8, 0.4, 0.55), B(0.8, 0.4, 0.55)],
  aponta: [REPOUSO, B(0.12, 1.45, 0.05)],
  peito: [REPOUSO, B(-0.15, 0.55, 2.05)],
  dois: [B(0.32, 0.55, 1.4), B(0.32, 0.55, 1.4)],
  conta: [B(0.2, 0.7, 1.55), B(0.28, 0.6, 1.25)],
  cintura: [B(0.62, -0.3, 1.25), B(0.62, -0.3, 1.25)],
  atras: [B(0.1, -0.55, 0.55), B(0.1, -0.55, 0.55)],
  coca: [REPOUSO, B(0.95, 0.35, 2.45)],
  olha: [B(0.15, 0.1, 0.4), B(0.15, 0.1, 0.4)],
};
const TIQUES = ["nada", "cintura", "olha", "atras", "coca", "nada", "olha", "cintura"];
const FALAS = ["um", "abre", "aponta", "peito", "dois", "conta", "um", "abre"];
// Índice cíclico que aceita negativo: no 1º quadro de uma cena o tempo local pode sair um tiquinho abaixo de zero
// (arredondamento quadro↔segundo); com semente 0, (i * 5 + sem) % 8 dava -5, o gesto vinha undefined e o render caía.
const ciclico = <T,>(l: readonly T[], n: number): T => l[((Math.floor(n) % l.length) + l.length) % l.length];
const suave = (x: number) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };
const mistura = (p: Par, q: Par, k: number): Par => [0, 1].map((i) => ({ a: p[i].a + (q[i].a - p[i].a) * k, f: p[i].f + (q[i].f - p[i].f) * k, c: p[i].c + (q[i].c - p[i].c) * k })) as Par;

function bracosDaAcao(acao: string, t: number, fase: number): Par | null {
  const w = Math.sin(fase);
  switch (acao) {
    case "anda": return [B(0.12, w * 0.6, 0.45 + Math.max(0, w) * 0.75), B(0.12, -w * 0.6, 0.45 + Math.max(0, -w) * 0.75)]; // cotovelo dobra mais quando o braço vai à frente
    case "corre": return [B(0.18, w * 0.9, 1.45), B(0.18, -w * 0.9, 1.45)];
    case "acena": return [REPOUSO, B(2.55, 0.25, 0.55 + Math.sin(t * 11) * 0.35)];
    case "aponta": return [REPOUSO, B(0.12, 1.45, 0.05)];
    case "comemora": case "pula": { const s = Math.sin(t * 7) * 0.18; return [B(2.65 + s, 0.25, 0.25), B(2.65 + s, 0.25, 0.25)]; }
    case "surpreso": return [B(0.95, 0.65, 1.25), B(0.95, 0.65, 1.25)];
    case "pensa": return [B(-0.12, 0.5, 1.6), B(0.08, 0.6, 2.35)];
    case "triste": return [B(0.02, -0.05, 0.05), B(0.02, -0.05, 0.05)];
    case "bravo": { const s = Math.sin(t * 22) * 0.06; return [B(0.5, 0.45 + s, 1.75), B(0.5, 0.45 - s, 1.75)]; }
    case "conjura": { const s = Math.sin(t * 6) * 0.2; return [B(1.3 + s, 0.8, 0.5), B(1.3 - s, 0.8, 0.5)]; }
    case "ri": return [B(-0.1, 0.45, 1.75), B(-0.1, 0.45, 1.75)];
    case "cochila": return [B(0.04, 0, 0.1), B(0.04, 0, 0.1)];
  }
  return null;
}

export type EntradaPose = {
  acao: string; t: number; boca?: Boca; silaba?: number; fala?: number; ouvindo?: boolean; semente: number;
  andar?: string; olharYaw?: number;
  /** rigidez do corpo (0 = desenho animado mole, 1 = boneco de blocos duro: joelhos e quadril quase não dobram) */
  rigidez?: number;
};

export function poseBoneco(e: EntradaPose): Pose {
  const { acao, t, semente: sem } = e;
  const fala = e.fala ?? 0, rig = e.rigidez ?? 0, andarJeito = e.andar || "normal";
  // ação do catálogo neutro (acoesCatalogo.ts): só entra quando a ação não é uma das escritas aqui
  const N = poseAcao(acao, t);
  let boca: Boca = e.boca ?? (fala > 0.1 || N?.def.falaSozinho ? (Math.floor(t * 8) % 2 ? "A" : "E") : "fecha");
  const silaba = e.silaba ?? Math.floor(t * 6);
  const falando = boca !== "fecha";
  if (N?.def.boca && boca === "fecha") boca = N.def.boca;
  const ouvindo = !!e.ouvindo;
  const parado = acao === "parado" || acao === "fala";

  // ---------- corpo
  const anda = acao === "anda" || acao === "corre";
  const vel = acao === "corre" ? 2.6 : andarJeito === "cansado" ? 1.0 : andarJeito === "saltitante" ? 1.7 : 1.5;
  const fase = t * vel * Math.PI * 2;
  const amp = (acao === "corre" ? 0.85 : andarJeito === "confiante" ? 0.6 : andarJeito === "sorrateiro" ? 0.35 : 0.45) * (1 + rig * 0.25);
  let pulo = anda ? Math.abs(Math.sin(fase)) * (acao === "corre" ? 0.09 : andarJeito === "saltitante" ? 0.14 : 0.045) * (1 - rig * 0.5) : 0;
  if (acao === "pula") pulo = Math.max(0, Math.sin((t * 1.6 % 1) * Math.PI)) * 0.55;
  if (acao === "comemora") pulo = Math.abs(Math.sin(t * 7)) * 0.16;
  if (acao === "surpreso") pulo = Math.max(0, Math.sin(Math.min(1, t * 3) * Math.PI)) * 0.12;
  if (acao === "ri") pulo = Math.abs(Math.sin(t * 16)) * 0.025;
  const incl = N ? N.incl : (anda ? (acao === "corre" ? 0.2 : andarJeito === "cansado" ? 0.12 : 0.05) : acao === "triste" ? 0.08 : acao === "bravo" ? 0.1 : 0) * (1 - rig * 0.6);
  const quadril = N ? N.lado : (anda ? Math.sin(fase) * 0.07 : acao === "ri" ? Math.sin(t * 16) * 0.04 : 0) * (1 - rig * 0.7);
  let pE = 0, pD = 0, jE = 0, jD = 0;
  if (N) {
    // agachar: coxa para a frente e joelho dobrando o dobro deixam o pé debaixo do quadril; o corpo desce junto
    const ag = N.agacha * 1.1;
    pE = N.pE.a + ag; jE = N.pE.j + ag * 2; pD = N.pD.a + ag; jD = N.pD.j + ag * 2;
    pulo = N.pulo * 2 - 0.62 * (1 - Math.cos(ag)) + (N.quadril - 1) * 0.86; // quadril < 1: senta, ajoelha, deita
  }
  if (anda) { pE = Math.sin(fase) * amp; pD = -pE; const kj = 0.9 * (1 - rig * 0.85); jE = Math.max(0, -Math.sin(fase)) * kj; jD = Math.max(0, Math.sin(fase)) * kj; }

  // ---------- braços
  const ciclo = 0.9, cicloT = 2.1;
  let bracos = bracosDaAcao(acao, t, fase) ?? (N ? [N.bE, N.bD] as Par : null);
  let tique = "nada";
  if (!bracos) {
    if (falando || (parado && fala > 0.05)) {
      const i = Math.floor((t + sem) / ciclo), k = suave(((t + sem) % ciclo) / 0.25);
      bracos = mistura(GESTOS[ciclico(FALAS, i + sem + 7)], GESTOS[ciclico(FALAS, i + sem)], k);
    } else {
      const i = Math.floor((t + sem * 0.7) / cicloT), k = suave(((t + sem * 0.7) % cicloT) / 0.35);
      tique = ciclico(TIQUES, i * 5 + sem);
      bracos = mistura(GESTOS[ciclico(TIQUES, (i - 1) * 5 + sem)], GESTOS[tique], k);
    }
  }
  if (andarJeito === "sorrateiro" && anda) bracos = [B(0.3, 0.6, 1.6), B(0.3, 0.6, 1.6)];

  // ---------- cabeça
  const silabaPulo = falando ? (silaba % 2 ? -0.045 : 0.015) : 0;
  const aceno = ouvindo ? Math.max(0, Math.sin(((t + sem) % 1.4) / 1.4 * Math.PI * 2)) * 0.12 : 0;
  const gestoInclina = falando ? ciclico([0, -0.08, 0.06, 0, 0.1, -0.06, 0.04, -0.09], (t + sem) / ciclo) : 0;
  const cab = { x: silabaPulo + aceno, y: e.olharYaw ?? 0, z: Math.sin(t * 1.7 + sem) * 0.035 + gestoInclina };
  if (tique === "olha") cab.y += Math.sin(t * 2.2) * 0.45;
  if (tique === "coca") { cab.z -= 0.12; cab.x -= 0.05; }
  if (acao === "pensa") { cab.x = -0.15; cab.z = 0.12; }
  if (acao === "triste") cab.x = 0.3;
  if (acao === "ri") cab.x = -0.2 + Math.sin(t * 16) * 0.04;
  if (acao === "cochila") cab.x = 0.34 + Math.sin(t * 1.2) * 0.05;
  if (acao === "bravo") cab.x = 0.08;
  if (N) { cab.x += N.cab.x; cab.y += N.cab.y; cab.z += N.cab.z; }
  const resp = Math.sin(t * 2.2) * 0.014;
  const pisca = ((t * 0.6 + 0.37 + sem * 0.13) % 2.9) < 0.12 || acao === "cochila" || !!N?.def.olhosFechados;
  const reage: Expr | null = ouvindo && parado ? ciclico(["neutro", "feliz", "neutro", "pensa", "feliz", "surpreso"] as const, (t + sem) / 1.4) : null;
  const expr: Expr = reage ?? (acao === "triste" ? "triste" : acao === "surpreso" ? "surpreso" : acao === "ri" || acao === "comemora" || acao === "acena" ? "feliz" : acao === "pensa" ? "pensa" : acao === "bravo" ? "bravo" : N?.def.expr ?? "neutro");
  const enfase = falando && Math.floor((t + sem) / ciclo) % 3 === 1;
  const brow: [number, number] = expr === "triste" ? [-0.35, 0.35] : expr === "surpreso" ? [0.15, -0.15] : expr === "pensa" ? [0.3, 0.05] : expr === "bravo" ? [0.45, -0.45] : [0.05, -0.05];
  const alegre = acao === "ri" || acao === "comemora" || reage === "feliz" || (!!N && expr === "feliz");
  const olhar = { x: tique === "olha" ? Math.sin(t * 2.2) : 0, y: expr === "pensa" ? 0.8 : expr === "triste" ? -0.6 : 0 };
  const raiva = expr === "bravo" ? (0.8 + Math.sin(t * 8) * 0.2) * (N ? 0.45 : 1) : 0;
  const atraso = anda ? Math.sin(fase - 0.8) * 0.22 : falando ? Math.sin(t * 9) * 0.06 : acao === "pula" || acao === "comemora" ? Math.sin(t * 7 - 0.8) * 0.25 : 0;

  return {
    pulo, incl, quadril, resp, pernas: [{ a: pE, j: jE }, { a: pD, j: jD }], bracos, cab,
    expr, alegre, pisca, olhar, brow, enfase, raiva, boca, silaba, falando, atraso,
    reage, desdeReacao: reage ? (t + sem) % 1.4 : t, ouvindo: !!reage, tique,
    alcance: N?.def.alcance ? 1 + (N.def.alcance - 1) * N.entra : undefined,
    rotZ: N?.rotZ || undefined, apoio: N?.def.apoio, quadrilFrac: N?.quadril,
  };
}
