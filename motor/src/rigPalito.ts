// Rig e movimento do boneco palito (e de qualquer pele que use o mesmo esqueleto).
//
// Esqueleto (hierarquia de ossos, como os rigs de captura de movimento): raiz → quadril → coluna → peito →
// cabeça; peito → ombro → braço → antebraço → mão (dos dois lados); quadril → coxa → canela → pé.
// As pernas são resolvidas por IK de dois ossos: o pé tem um alvo no chão e o joelho dobra sozinho — por isso o
// pé fica PLANTADO enquanto o corpo passa por cima, e o peso que muda de perna dobra o joelho de verdade.
//
// O que tira a "dureza" (princípios de animação aplicados no cálculo):
// - arcos e tempo: o ciclo de andar segue poses-chave (contato, descida, passagem, subida) e não um seno puro;
// - sobreposição: cada osso mais longe do centro chega atrasado (ombro → cotovelo → mão; peito → cabeça);
// - contrarrotação: ombros giram ao contrário do quadril; a cabeça compensa e continua olhando para a frente;
// - transições com mola: troca de gesto passa do ponto e assenta (overshoot), nada muda de golpe;
// - antecipação e amortecimento: agacha antes de pular, afunda e estica (squash/stretch) ao aterrissar;
// - peso parado: o corpo troca o apoio de perna devagar (contrapposto), respira e mexe a cabeça.
import { poseBoneco, GESTOS, type Pose } from "./anim3d";
import type { Boca } from "./recorteBoneco";
import { poseAcao } from "./acoesCatalogo";

export type Rot = [number, number, number];
/** medidas do esqueleto (unidades do mundo, personagem de ~1,75) */
export const OSSO = { quadrilY: 0.56, largQuadril: 0.1, coxa: 0.26, canela: 0.25, tornozelo: 0.05, coluna: 0.2, peito: 0.2, largOmbro: 0.17, braco: 0.21, antebraco: 0.19, cabecaR: 0.36 };

export type RigPose = {
  /** rotZ: corpo inteiro girado em volta do quadril (deita, cai); apoio: banco/cama desenhado junto */
  raiz: { y: number; escY: number; escXZ: number; rotZ?: number; apoio?: "banco" | "cama"; assento?: number };
  quadril: { x: number; y: number; z: number; rot: Rot };
  coluna: Rot; peito: Rot; cabeca: Rot;
  ombro: [Rot, Rot]; braco: [Rot, Rot]; antebraco: [Rot, Rot]; mao: [Rot, Rot];
  coxa: [Rot, Rot]; canela: [Rot, Rot]; pe: [Rot, Rot];
  rosto: Pose;
};

// ---------------------------------------------------------------- utilidades de curva
const cl = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const suave = (x: number) => { const k = cl(x); return k * k * (3 - 2 * k); };
const fr = (x: number) => x - Math.floor(x);
/** resposta de mola subamortecida (0→1 com um pouco de passagem do ponto e assentamento) */
export function mola(u: number, w = 13, z = 0.55) { if (u <= 0) return 0; const wd = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * u) * (Math.cos(wd * u) + (z / Math.sqrt(1 - z * z)) * Math.sin(wd * u)); }
/** ruído suave determinístico (soma de senos com fases da semente) */
const ruido = (t: number, s: number) => Math.sin(t * 1.13 + s) * 0.5 + Math.sin(t * 2.31 + s * 1.7) * 0.3 + Math.sin(t * 0.57 + s * 2.9) * 0.2;
/** interpolação por poses-chave com Catmull-Rom cíclico (arcos suaves entre as chaves) */
function chaves(p: number, ks: number[]) { const n = ks.length, x = fr(p) * n, i = Math.floor(x), u = x - i; const a = ks[(i - 1 + n) % n], b = ks[i % n], c = ks[(i + 1) % n], d = ks[(i + 2) % n]; return 0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (-a + 3 * b - 3 * c + d) * u * u * u); }

/** IK de dois ossos: devolve rotação da coxa (ZXY), dobra do joelho e inclinação do pé para ficar no ângulo pedido. */
function ikPerna(dx: number, dy: number, dz: number, pePitch: number): { coxa: Rot; canela: Rot; pe: Rot } {
  const L1 = OSSO.coxa, L2 = OSSO.canela;
  const rol = Math.atan2(dx, -dy), baixo = Math.hypot(dx, dy);
  const D = cl(Math.hypot(baixo, dz), 0.05, L1 + L2 - 0.002);
  const joelho = Math.PI - Math.acos(cl((L1 * L1 + L2 * L2 - D * D) / (2 * L1 * L2), -1, 1));
  const beta = Math.atan2(dz, baixo) + Math.acos(cl((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1));
  return { coxa: [-beta, 0, rol], canela: [joelho, 0, 0], pe: [beta - joelho + pePitch, 0, -rol] };
}

type Br = { a: number; f: number; c: number };
const br = (a: number, f: number, c: number): Br => ({ a, f, c });
const misturaBr = (p: Br, q: Br, k: number): Br => ({ a: p.a + (q.a - p.a) * k, f: p.f + (q.f - p.f) * k, c: p.c + (q.c - p.c) * k });
/** braço em FK: abre (a), levanta à frente (f), cotovelo (c); lado +1 esquerdo (+x), -1 direito */
const rotBraco = (b: Br, lado: number): Rot => [-b.f, 0, lado * b.a];

export type EntradaRig = { acao: string; t: number; fala: number; boca?: Boca; silaba?: number; ouvindo?: boolean; semente: number; andar?: string; olharYaw?: number; vel?: number };

/** gestos de fala no tempo, com troca por mola e atraso por osso (o cotovelo e a mão chegam depois) */
const FALAS = ["um", "abre", "aponta", "peito", "dois", "conta", "um", "abre"];
const TIQUES = ["nada", "cintura", "olha", "atras", "coca", "nada", "olha", "cintura"];
function gestoNoTempo(t: number, sem: number, falando: boolean): [Br, Br] {
  const ciclo = falando ? 0.95 : 2.3, lista = falando ? FALAS : TIQUES;
  const tt = t + sem * 0.37, i = Math.floor(tt / ciclo), u = tt - i * ciclo;
  const de = GESTOS[lista[((i - 1) * 3 + sem + 64) % lista.length]] || GESTOS.nada, para = GESTOS[lista[(i * 3 + sem + 64) % lista.length]] || GESTOS.nada;
  const k = mola(u, falando ? 12 : 8, 0.6);
  return [0, 1].map((j) => misturaBr(de[j], para[j], k)) as [Br, Br];
}

export function rigPalito(e: EntradaRig): RigPose {
  const { acao, t, semente: sem } = e;
  const rosto = poseBoneco({ acao, t, boca: e.boca, silaba: e.silaba, fala: e.fala, ouvindo: e.ouvindo, semente: sem, andar: e.andar, olharYaw: e.olharYaw });
  if (acao === "mostra") { rosto.expr = "feliz"; rosto.alegre = true; }
  if (acao === "lava") { rosto.expr = "feliz"; }
  if (acao === "passa") { rosto.expr = "feliz"; rosto.brow = [0.35, -0.1]; rosto.olhar = { x: -0.6, y: -0.3 }; }
  if (acao === "olhaObjeto") { rosto.expr = "surpreso"; rosto.olhar = { x: 0.3, y: 0.2 }; }
  if (acao === "aperta") { rosto.expr = "feliz"; rosto.olhar = { x: 0.9, y: 0 }; }
  const L = OSSO, ladoE = 1, ladoD = -1;
  let hipX = 0, hipY = L.quadrilY, hipZ = 0, hipRot: Rot = [0, 0, 0];
  let coluna: Rot = [0, 0, 0], peito: Rot = [0, 0, 0], cabeca: Rot = [rosto.cab.x, rosto.cab.y, rosto.cab.z];
  let ombro: [Rot, Rot] = [[0, 0, 0], [0, 0, 0]];
  let pes: [[number, number, number, number], [number, number, number, number]] = [[L.largQuadril + 0.02, 0, 0.02, 0], [-L.largQuadril - 0.02, 0, -0.03, 0]]; // x, y, z (no chão), inclinação do pé
  let raizY = 0, escY = 1, escXZ = 1, rotZ = 0, apoio: "banco" | "cama" | undefined, assento = 0;
  let bE: Br, bD: Br, bEatr: Br, bDatr: Br; // braço agora e braço "um pouco antes" (para cotovelo/mão atrasados)
  const falando = rosto.falando || (e.fala > 0.05 && (acao === "parado" || acao === "fala"));

  const anda = acao === "anda" || acao === "corre";
  if (anda) {
    // ---------- locomoção: o passo segue a velocidade da cena (pé plantado, sem patinar)
    const corre = acao === "corre", jeito = e.andar || "normal";
    const v = Math.max(0.6, e.vel ?? (corre ? 3.2 : 1.6));
    const passada = corre ? cl(v * 0.5, 1.1, 1.9) : cl(v * 0.6, 0.55, 1.05) * (jeito === "confiante" ? 1.1 : jeito === "sorrateiro" ? 0.8 : 1); // distância de um ciclo (2 passos)
    const freq = v / passada, p = fr(t * freq + sem * 0.13);
    const apoio = corre ? 0.38 : 0.6; // fração do ciclo com o pé no chão
    const pe = (fase: number, lado: number): [number, number, number, number] => {
      const q = fr(fase);
      if (q < apoio) { const u = q / apoio; return [lado * (L.largQuadril + 0.01), 0, passada * (0.5 - u) * apoio, u < 0.12 ? 0.25 * (1 - u / 0.12) : u > 0.8 ? -0.5 * (u - 0.8) / 0.2 : 0]; } // contato (calcanhar) → chapado → sai na ponta
      const u = (q - apoio) / (1 - apoio), s = suave(u);
      return [lado * (L.largQuadril + 0.01), Math.sin(u * Math.PI) * (corre ? 0.2 : 0.1) * (jeito === "saltitante" ? 1.6 : 1), passada * apoio * (-0.5 + s), -0.5 * (1 - u) + 0.35 * Math.max(0, u - 0.6) / 0.4];
    };
    pes = [pe(p, ladoE), pe(p + 0.5, ladoD)];
    // corpo: desce logo depois do contato, sobe na passagem (2 vezes por ciclo); balança para a perna de apoio
    const desce = corre ? 0.07 : 0.035, sobe = corre ? 0.06 : 0.025;
    hipY = L.quadrilY - 0.02 + chaves(p * 2, [-desce * 0.4, -desce, 0, sobe]) - (corre ? 0.05 : 0) - (jeito === "sorrateiro" ? 0.08 : 0) - (jeito === "cansado" ? 0.03 : 0);
    hipX = Math.cos(2 * Math.PI * (p - 0.25)) * (corre ? 0.012 : 0.028);
    const giro = (corre ? 0.22 : 0.16), incl = corre ? 0.3 : jeito === "cansado" ? 0.16 : jeito === "sorrateiro" ? 0.22 : 0.06;
    hipRot = [0, -Math.cos(2 * Math.PI * p) * giro, -Math.cos(2 * Math.PI * (p - 0.25)) * 0.06];
    coluna = [incl * 0.6 + chaves(p * 2 - 0.05, [0.02, 0.05, 0, -0.02]), Math.cos(2 * Math.PI * p) * giro * 0.9, -hipRot[2] * 0.7];
    peito = [incl * 0.4, Math.cos(2 * Math.PI * (p - 0.04)) * giro * 1.1, Math.cos(2 * Math.PI * (p - 0.3)) * 0.03];
    // cabeça segura o olhar e balança atrasada com o pulo do corpo
    cabeca = [-incl * 0.7 + chaves(p * 2 - 0.12, [0.01, 0.04, -0.01, -0.03]) + rosto.cab.x * 0.5, -(coluna[1] + peito[1]) * 0.85 + rosto.cab.y, -coluna[2] * 0.6 + Math.cos(2 * Math.PI * (p - 0.35)) * 0.03];
    // braços balançam ao contrário das pernas, com atraso; o cotovelo dobra mais quando o braço vai à frente
    const braco = (fase: number): Br => { const w = Math.cos(2 * Math.PI * fase); return corre ? br(0.2, w * 0.95, 1.55 + Math.max(0, w) * 0.25) : jeito === "sorrateiro" ? br(0.35, 0.55 + w * 0.15, 1.6) : br(0.13, w * (jeito === "confiante" ? 0.62 : 0.45), 0.3 + Math.max(0, w) * 0.55); };
    bE = braco(p + 0.5 - 0.06); bD = braco(p - 0.06); bEatr = braco(p + 0.5 - 0.14); bDatr = braco(p - 0.14);
    ombro = [[0, 0, Math.cos(2 * Math.PI * p) * 0.04], [0, 0, -Math.cos(2 * Math.PI * p) * 0.04]];
    if (corre) { escY = 1 + chaves(p * 2, [-0.03, -0.05, 0.02, 0.05]); escXZ = 1 / Math.sqrt(escY); }
  } else {
    // ---------- parado: peso que troca de perna (os pés ficam, o joelho livre dobra), respiração e olhar
    const peso = ruido(t * 0.55, sem) * 0.9, respira = Math.sin(t * 2 * Math.PI / 3.6 + sem);
    hipX = peso * 0.035; hipY = L.quadrilY - 0.02 - Math.abs(peso) * 0.018; hipRot = [0, ruido(t * 0.4, sem + 3) * 0.08, -peso * 0.06];
    coluna = [0.02 + respira * 0.012, -hipRot[1] * 0.5, peso * 0.07]; peito = [-respira * 0.02, ruido(t * 0.5, sem + 5) * 0.05, peso * 0.02];
    ombro = [[0, 0, respira * 0.02], [0, 0, -respira * 0.02]];
    cabeca = [rosto.cab.x, rosto.cab.y + ruido(t * 0.35, sem + 9) * 0.12, rosto.cab.z - peso * 0.05];
    const g = gestoNoTempo(t, sem, falando), gA = gestoNoTempo(t - 0.07, sem, falando);
    bE = g[0]; bD = g[1]; bEatr = gA[0]; bDatr = gA[1];
    // ação por cima da base
    const desde = t; // tempo desde o começo da tomada
    switch (acao) {
      case "pula": case "comemora": {
        const per = acao === "pula" ? 1.5 : 0.9, q = fr(t / per), alto = acao === "pula" ? 0.55 : 0.22;
        // antecipação (agacha) → impulso → voo → aterrissa (afunda) → volta
        const ag = q < 0.22 ? suave(q / 0.22) : q < 0.3 ? 1 - suave((q - 0.22) / 0.08) : q > 0.78 && q < 0.9 ? Math.sin((q - 0.78) / 0.12 * Math.PI) : 0;
        const voo = q >= 0.3 && q < 0.8 ? Math.sin((q - 0.3) / 0.5 * Math.PI) : 0;
        raizY = voo * alto; hipY = L.quadrilY - 0.02 - ag * 0.16 + voo * 0.0;
        escY = 1 - ag * 0.08 + (q >= 0.28 && q < 0.45 ? 0.08 * Math.sin((q - 0.28) / 0.17 * Math.PI) : 0); escXZ = 1 / Math.sqrt(escY);
        coluna = [0.25 * ag - 0.08 * voo, 0, 0]; cabeca = [-0.15 * ag + 0.05 * voo + rosto.cab.x, rosto.cab.y, rosto.cab.z];
        pes = [[L.largQuadril + 0.03, voo > 0 ? 0 : 0, 0.02 + voo * 0.06, voo * -0.3], [-L.largQuadril - 0.03, 0, -0.02 + voo * 0.06, voo * -0.3]];
        const bracosCima = acao === "comemora" ? br(2.6 + Math.sin(t * 9) * 0.15, 0.3, 0.35 + Math.sin(t * 9 - 0.6) * 0.25) : br(0.5 - ag * 0.6 + voo * 1.6, -0.6 * ag + voo * 0.6, 0.3);
        bE = bracosCima; bD = bracosCima; bEatr = acao === "comemora" ? br(2.6 + Math.sin(t * 9 - 0.7) * 0.15, 0.3, 0.35 + Math.sin(t * 9 - 1.3) * 0.25) : bracosCima; bDatr = bEatr;
        break;
      }
      case "acena": {
        const onda = Math.sin(t * 9), ondaA = Math.sin(t * 9 - 0.9);
        bD = br(2.45, 0.3, 0.55 + onda * 0.4); bDatr = br(2.45, 0.3, 0.55 + ondaA * 0.4);
        coluna = [coluna[0], coluna[1], coluna[2] + 0.07]; peito = [peito[0], peito[1] - 0.1, 0.05]; hipX -= 0.015;
        break;
      }
      case "aponta": {
        const u = mola(desde - 0.15, 10, 0.5), ant = desde < 0.15 ? suave(desde / 0.15) : 1 - suave((desde - 0.15) / 0.2);
        bD = br(0.15, -0.3 * ant + 1.45 * u, 1.2 * ant + 0.05 * u); bDatr = br(0.15, -0.3 * ant + 1.45 * mola(desde - 0.22, 10, 0.5), 1.2 * ant);
        peito = [0.05 * u, -0.25 * u, 0]; cabeca = [cabeca[0], cabeca[1] - 0.25 * u, cabeca[2]];
        break;
      }
      case "surpreso": {
        // susto: encolhe (antecipação), pula para trás com os braços para cima, fica com os ombros erguidos
        const enc = desde < 0.12 ? suave(desde / 0.12) : 1 - suave((desde - 0.12) / 0.1), salto = desde > 0.18 && desde < 0.55 ? Math.sin((desde - 0.18) / 0.37 * Math.PI) : 0, u = mola(desde - 0.18, 12, 0.45);
        raizY = salto * 0.18; hipZ = -0.12 * u; hipY -= enc * 0.08; escY = 1 - enc * 0.07 + salto * 0.06; escXZ = 1 / Math.sqrt(escY);
        coluna = [-0.18 * u, 0, 0]; peito = [-0.1 * u, 0, 0]; cabeca = [-0.12 * u + rosto.cab.x, rosto.cab.y, rosto.cab.z];
        ombro = [[0, 0, 0.18 * u], [0, 0, -0.18 * u]];
        bE = br(0.9 * u, 0.5 * u, 1.6 * u); bD = bE; bEatr = br(0.9 * mola(desde - 0.26, 12, 0.45), 0.5 * u, 1.6 * mola(desde - 0.26, 12, 0.45)); bDatr = bEatr;
        pes = [[L.largQuadril + 0.06, 0, 0.0, 0], [-L.largQuadril - 0.06, 0, -0.06, 0]];
        break;
      }
      case "triste": {
        // desânimo: peito cai, ombros para frente e para baixo, cabeça baixa, balança devagar
        const bal = Math.sin(t * 1.1 + sem) * 0.03;
        coluna = [0.22, bal, 0]; peito = [0.18, 0, 0]; cabeca = [0.32 + bal, rosto.cab.y * 0.3, rosto.cab.z]; hipY -= 0.03;
        ombro = [[0.2, 0, -0.12], [0.2, 0, 0.12]];
        bE = br(0.02, 0.1, 0.15); bD = bE; bEatr = bE; bDatr = bE;
        break;
      }
      case "pensa": {
        // mão no queixo, outro braço cruzado, peso numa perna, pé batendo
        bD = br(0.05, 0.95, 2.35); bDatr = bD; bE = br(-0.15, 0.55, 1.75); bEatr = bE;
        cabeca = [-0.12, 0.18 + ruido(t * 0.6, sem) * 0.06, 0.14]; hipX = 0.04; hipRot = [0, 0.1, -0.08];
        const bate = Math.max(0, Math.sin(t * 7)) * (fr(t / 3) < 0.5 ? 1 : 0);
        pes = [[L.largQuadril + 0.02, 0, 0.02, 0], [-L.largQuadril - 0.05, 0, 0.06, bate * 0.35]];
        break;
      }
      case "bravo": {
        // bravo: inclina para frente, punhos fechados ao lado, pisa forte de tempos em tempos (o corpo treme no impacto)
        const q = fr(t / 1.6), pisa = q < 0.2 ? Math.sin(q / 0.2 * Math.PI) : 0, imp = q >= 0.2 && q < 0.32 ? 1 - (q - 0.2) / 0.12 : 0;
        coluna = [0.14, 0, 0]; peito = [0.08 + imp * 0.05, Math.sin(t * 30) * 0.02 * imp, 0]; hipY -= imp * 0.03; escY = 1 - imp * 0.04; escXZ = 1 / Math.sqrt(escY);
        cabeca = [0.06 + imp * 0.05 + rosto.cab.x * 0.3, rosto.cab.y, rosto.cab.z];
        pes = [[L.largQuadril + 0.05, pisa * 0.14, 0.06, -pisa * 0.2], [-L.largQuadril - 0.05, 0, -0.03, 0]];
        const tr = Math.sin(t * 24) * 0.05; bE = br(0.45, 0.35 + tr, 1.7); bD = br(0.45, 0.35 - tr, 1.7); bEatr = bE; bDatr = bD;
        break;
      }
      case "ri": {
        // gargalhada: joga o corpo para trás, ombros sacodem, mão na barriga
        const sac = Math.abs(Math.sin(t * 15)), sacA = Math.abs(Math.sin(t * 15 - 0.7));
        coluna = [-0.16 - sac * 0.04, 0, 0]; peito = [-0.08, 0, 0]; cabeca = [-0.25 - sacA * 0.05, rosto.cab.y, rosto.cab.z]; hipY += sac * 0.012;
        ombro = [[0, 0, sac * 0.1], [0, 0, -sac * 0.1]];
        bE = br(-0.05, 0.4, 1.9); bD = br(0.3 + sac * 0.1, 0.5, 1.5); bEatr = bE; bDatr = br(0.3 + sacA * 0.1, 0.5, 1.5);
        break;
      }
      case "conjura": {
        // feitiço: braços à frente girando em círculos, corpo flutua um pouco
        const c = t * 5, cA = c - 0.6;
        raizY = 0.04 + Math.sin(t * 2.2) * 0.03; coluna = [-0.08, 0, 0]; cabeca = [-0.08 + rosto.cab.x, rosto.cab.y, rosto.cab.z];
        bE = br(0.6 + Math.sin(c) * 0.25, 1.1 + Math.cos(c) * 0.25, 0.4); bD = br(0.6 + Math.sin(c + Math.PI) * 0.25, 1.1 + Math.cos(c + Math.PI) * 0.25, 0.4);
        bEatr = br(0.6 + Math.sin(cA) * 0.25, 1.1 + Math.cos(cA) * 0.25, 0.4); bDatr = br(0.6 + Math.sin(cA + Math.PI) * 0.25, 1.1 + Math.cos(cA + Math.PI) * 0.25, 0.4);
        break;
      }
      case "passa": {
        // passa algo numa superfície à frente e abaixo (maçaneta): braço estendido, antebraço esfregando, corpo inclinado
        const esfrega = Math.sin(t * 9), esfregaA = Math.sin(t * 9 - 0.8);
        bD = br(0.05, 0.95 + esfrega * 0.08, 0.55 + esfrega * 0.25); bDatr = br(0.05, 0.95 + esfregaA * 0.08, 0.55 + esfregaA * 0.25);
        bE = br(0.25, 0.35, 1.2); bEatr = bE;
        coluna = [0.12, -0.12, 0]; peito = [0.06, -0.1, 0]; cabeca = [0.18 + rosto.cab.x * 0.3, -0.15, 0.08];
        break;
      }
      case "mostra": {
        // mostra as mãos "limpas": braços à frente com as palmas para fora, mãos balançando, peito estufado
        const bal = Math.sin(t * 7), balA = Math.sin(t * 7 - 0.7), u = mola(desde - 0.05, 9, 0.5);
        bE = br(0.55 * u, 0.95 * u, 1.35 * u + bal * 0.1); bD = br(0.55 * u, 0.95 * u, 1.35 * u - bal * 0.1);
        bEatr = br(0.55 * u, 0.95 * u, 1.35 * u + balA * 0.1); bDatr = br(0.55 * u, 0.95 * u, 1.35 * u - balA * 0.1);
        coluna = [-0.1, 0, 0]; peito = [-0.08, Math.sin(t * 2) * 0.05, 0]; cabeca = [-0.12 + rosto.cab.x * 0.4, rosto.cab.y, rosto.cab.z + 0.06];
        break;
      }
      case "aperta": {
        // aperta um interruptor na parede (à direita): leva a mão, pausa e aperta com um tranco
        const leva = mola(desde - 0.1, 8, 0.6), tranco = desde > 0.75 && desde < 0.95 ? Math.sin((desde - 0.75) / 0.2 * Math.PI) : 0;
        bD = br(0.55 + 0.3 * leva, 0.3 + 0.95 * leva + tranco * 0.12, 1.1 - 0.6 * leva - tranco * 0.2); bDatr = br(0.55 + 0.3 * mola(desde - 0.18, 8, 0.6), 0.3 + 0.95 * mola(desde - 0.18, 8, 0.6), 1.1 - 0.6 * leva);
        peito = [0, -0.2 * leva, 0.04]; cabeca = [rosto.cab.x, -0.35 * leva, rosto.cab.z]; hipX -= 0.02 * leva;
        break;
      }
      case "lava": {
        // esfrega as mãos (álcool em gel): mãos juntas à frente da barriga, girando uma sobre a outra
        const g = t * 8, gA = g - 0.7;
        bE = br(-0.2, 0.55 + Math.sin(g) * 0.1, 1.55 + Math.cos(g) * 0.15); bD = br(-0.2, 0.55 - Math.sin(g) * 0.1, 1.55 - Math.cos(g) * 0.15);
        bEatr = br(-0.2, 0.55 + Math.sin(gA) * 0.1, 1.55 + Math.cos(gA) * 0.15); bDatr = br(-0.2, 0.55 - Math.sin(gA) * 0.1, 1.55 - Math.cos(gA) * 0.15);
        cabeca = [0.15 + rosto.cab.x * 0.5, rosto.cab.y, rosto.cab.z]; peito = [0.04, Math.sin(g) * 0.03, 0];
        break;
      }
      case "olhaObjeto": {
        // segura um objeto na frente do rosto e o encara (caneta, xícara): olhos arregalados, recua a cabeça
        const u = mola(desde - 0.05, 10, 0.5);
        bD = br(0.15, 0.85 * u + 0.3, 2.0 * u); bDatr = br(0.15, 0.85 * mola(desde - 0.12, 10, 0.5) + 0.3, 2.0 * mola(desde - 0.12, 10, 0.5));
        bE = br(0.3, 0.6 * u, 1.7 * u); bEatr = bE;
        coluna = [-0.06, 0, 0]; cabeca = [0.05 - 0.08 * u, -0.1, 0.05]; ombro = [[0, 0, 0.1 * u], [0, 0, -0.1 * u]];
        break;
      }
      case "cochila": {
        // cochilo em pé: cabeça despenca e volta, respiração funda, joelhos frouxos
        const q = fr(t / 3.2), cai = q < 0.7 ? suave(q / 0.7) : 1 - mola(q - 0.7, 18, 0.35);
        cabeca = [0.15 + cai * 0.4, 0, 0.08 * cai]; coluna = [0.08 + cai * 0.1 + Math.sin(t * 1.6) * 0.03, 0, 0]; hipY -= 0.04 + cai * 0.02;
        bE = br(0.05, 0.05, 0.12); bD = bE; bEatr = bE; bDatr = bE;
        break;
      }
      default: {
        // ação do catálogo neutro (acoesCatalogo.ts) convertida para este esqueleto
        const N = poseAcao(acao, t), NA = poseAcao(acao, t - 0.07); // NA: um pouco antes (cotovelo e mão atrasados)
        if (!N || !NA) break;
        bE = N.bE; bD = N.bD; bEatr = NA.bE; bDatr = NA.bD;
        coluna = [coluna[0] + N.incl * 0.6, coluna[1] + N.giro * 0.5, coluna[2] + N.lado * 0.6];
        peito = [peito[0] + N.incl * 0.4, peito[1] + N.giro * 0.5, peito[2] + N.lado * 0.4];
        ombro = [[0, 0, ombro[0][2] + N.ombros * 0.25], [0, 0, ombro[1][2] - N.ombros * 0.25]];
        raizY = N.pulo * 1.75; hipY -= N.agacha * 0.17;
        // senta/ajoelha/deita: o quadril desce; deitado, o corpo inteiro gira em volta dele e as pernas ficam esticadas
        hipY -= (1 - N.quadril) * L.quadrilY; rotZ = N.rotZ; apoio = N.def.apoio; assento = hipY - (apoio === "cama" ? 0.12 : 0.05);
        const livre = Math.abs(N.rotZ) > 0.3;
        // perna levantada: o pé vai para onde a coxa (a) e o joelho (j) mandam; perna parada fica plantada
        ([N.pE, N.pD] as const).forEach((pn, i) => {
          if (!livre && Math.abs(pn.a) < 0.02 && pn.j < 0.02) return;
          const y = hipY - 0.02 - (L.coxa * Math.cos(pn.a) + L.canela * Math.cos(pn.a - pn.j)) - L.tornozelo;
          pes[i] = [pes[i][0], livre ? y : Math.max(0, y), L.coxa * Math.sin(pn.a) + L.canela * Math.sin(pn.a - pn.j), y > 0.01 ? -0.3 * Math.sign(pn.a) : 0];
        });
        break;
      }
    }
  }

  // ---------- pernas por IK (pé no alvo; o quadril se mexe, o joelho resolve)
  const pernas = ([ladoE, ladoD] as const).map((lado, i) => {
    const [fx, fy, fz, pp] = pes[i];
    const hx = hipX + lado * L.largQuadril, hy = hipY - 0.02, hz = hipZ;
    const yaw = hipRot[1], cx = fx - hipX, cz = fz - hipZ; // pé no referencial do quadril (só o giro em y)
    const lx = cx * Math.cos(yaw) - cz * Math.sin(yaw) + hipX, lz = cx * Math.sin(yaw) + cz * Math.cos(yaw) + hipZ;
    return ikPerna(lx - hx, fy + L.tornozelo - hy, lz - hz, pp);
  });

  return {
    raiz: { y: raizY, escY, escXZ, rotZ, apoio, assento },
    quadril: { x: hipX, y: hipY, z: hipZ, rot: hipRot },
    coluna, peito, cabeca, ombro,
    braco: [rotBraco(bE, ladoE), rotBraco(bD, ladoD)],
    antebraco: [[-bEatr.c, 0, 0], [-bDatr.c, 0, 0]],
    mao: [[-(bEatr.c - bE.c) * 0.8 - 0.1, 0, 0.1], [-(bDatr.c - bD.c) * 0.8 - 0.1, 0, -0.1]],
    coxa: [pernas[0].coxa, pernas[1].coxa], canela: [pernas[0].canela, pernas[1].canela], pe: [pernas[0].pe, pernas[1].pe],
    rosto,
  };
}
