// Objetos novos do catálogo descritos UMA vez, por dados: cada objeto é uma lista de formas básicas (caixa, esfera,
// cilindro, cone, toro, cápsula, prisma ou um perfil 2D extrudado) com posição, rotação, escala e cor.
// Daqui saem as três peles sem desenhar nada de novo à mão:
//  3D (3d, híbrido, palito, blocos, cartão) -> cada forma vira um sólido com o material da pele (objetosDesenho.tsx)
//  papel   -> cada forma vira uma peça de cartolina (a silhueta vista de frente), empilhadas da mais funda para a da frente
//  recorte -> as mesmas silhuetas em SVG plano com contorno de nanquim (objetosDesenho.tsx)
// Todo objeto é normalizado: centrado e com o lado maior = 1,2 × tam (o tamanho dos 20 objetos antigos).
import * as THREE from "three";

export type V3 = [number, number, number];
type P2 = [number, number];
export type Forma = {
  f: "caixa" | "esfera" | "cilindro" | "cone" | "toro" | "capsula" | "prisma" | "perfil" | "torno";
  p?: V3; // posição
  r?: V3; // rotação (rad)
  e?: V3 | number; // tamanho: largura, altura, profundidade (diâmetros)
  cor: string;
  luz?: string; // brilha (emissivo)
  topo?: number; base?: number; // cilindro/prisma: fração do raio em cima e embaixo
  lados?: number; // prisma
  meia?: boolean; // esfera: só a cúpula de cima
  tubo?: number; arco?: number; // toro: raio do tubo (fração do diâmetro) e quanto da volta
  so2d?: boolean; // só na silhueta de frente (papel/recorte): traços que no 3D ficariam soltos no ar
  so3d?: boolean; // só no 3D: some na silhueta de frente (papel/recorte), ex.: pintas nas faces de lado
  pts?: P2[]; prof?: number; // perfil: contorno 2D e espessura; torno: meio perfil (x = raio) girado em volta do eixo y
};
export type ObjetoCat = { formas: Forma[]; inclina?: number; tam?: number };

// ---------------------------------------------------------------- ajudantes de contorno (só montam pontos)
const PI = Math.PI;
const quad = (a: P2, c: P2, b: P2, n = 10): P2[] => Array.from({ length: n }, (_, i) => { const t = (i + 1) / n, u = 1 - t; return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]; });
const estrela = (r: number, r2: number, cx = 0, cy = 0): P2[] => Array.from({ length: 10 }, (_, i) => { const a = PI / 2 + (i * PI) / 5, rr = i % 2 ? r2 : r; return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]; });
/** Gota/chama: ponta em cima, fundo redondo; base em y0, altura h, largura w, "vento" inclina a ponta. */
const gota = (cx: number, y0: number, w: number, h: number, vento = 0): P2[] => Array.from({ length: 36 }, (_, i) => { const t = (i / 36) * 2 * PI, y = Math.cos(t); return [cx + (Math.sin(t) * Math.sin(t / 2) * w) / 1.54 + vento * (y + 1) * 0.5 * h, y0 + ((1 + y) / 2) * h]; });
const escudoPts = (): P2[] => [[-0.45, 0.5], [0, 0.56], [0.45, 0.5], [0.45, 0.1], ...quad([0.45, 0.1], [0.42, -0.35], [0, -0.58], 10), ...quad([0, -0.58], [-0.42, -0.35], [-0.45, 0.1], 10)];
const ESC = (k: number, l: P2[]): P2[] => l.map(([x, y]) => [x * k, y * k]);
/** Faixa (linha grossa) ao longo de uma polilinha: dobras do cérebro, traços. */
const faixa = (l: P2[], w: number): P2[] => { const lado = (s: number) => l.map(([x, y], i): P2 => { const [ax, ay] = l[Math.max(0, i - 1)], [bx, by] = l[Math.min(l.length - 1, i + 1)], dx = bx - ax, dy = by - ay, n = Math.hypot(dx, dy) || 1; return [x - (dy / n) * w * s / 2, y + (dx / n) * w * s / 2]; }); return [...lado(1), ...lado(-1).reverse()]; };

/** As pintas do dado nas 6 faces (1 oposto a 6, 2 a 5, 3 a 4). */
function pintasDado(): Forma[] {
  const q = 0.2, L: Record<number, P2[]> = { 1: [[0, 0]], 2: [[-q, q], [q, -q]], 3: [[-q, q], [0, 0], [q, -q]], 4: [[-q, q], [q, q], [-q, -q], [q, -q]], 5: [[-q, q], [q, q], [0, 0], [-q, -q], [q, -q]], 6: [[-q, q], [q, q], [-q, 0], [q, 0], [-q, -q], [q, -q]] };
  const faces: [number, (u: number, v: number) => V3, V3][] = [[5, (u, v) => [u, v, 0.4], [PI / 2, 0, 0]], [2, (u, v) => [u, v, -0.4], [PI / 2, 0, 0]], [3, (u, v) => [u, 0.4, v], [0, 0, 0]], [4, (u, v) => [u, -0.4, v], [0, 0, 0]], [1, (u, v) => [0.4, u, v], [0, 0, PI / 2]], [6, (u, v) => [-0.4, u, v], [0, 0, PI / 2]]];
  return faces.flatMap(([n, pos, r]) => L[n].map(([u, v]): Forma => ({ f: "cilindro", p: pos(u, v), r, e: [0.15, 0.03, 0.15], cor: n === 1 ? "#e63946" : "#1d1d2b", so3d: n !== 5 })));
}

/** Peça achatada pousada na frente de um elipsoide (semi-eixos e centro): manchas, sementes, dobras, continentes. */
function sobre(eixos: V3, c: V3, x: number, y: number, e: V3, cor: string, afunda = 0): Forma {
  const [ax, ay, az] = eixos, u = (x - c[0]) / ax, v = (y - c[1]) / ay, w = Math.sqrt(Math.max(0, 1 - u * u - v * v));
  const n = new THREE.Vector3(u / ax, v / ay, w / az).normalize();
  const b = Math.asin(n.x), a = -Math.asin(Math.max(-1, Math.min(1, n.y / Math.max(0.01, Math.cos(b)))));
  return { f: "esfera", p: [x, y, c[2] + az * w - afunda], r: [a, b, 0], e, cor };
}

// ---------------------------------------------------------------- os objetos
const C = { ouro: "#ffc93c", ouroE: "#d9a21b", metal: "#8a8f9a", metalE: "#5f6470", escuro: "#2b2d42", madeira: "#a0683f", madeiraE: "#6b3e26", vermelho: "#e63946", branco: "#fffaf0", azul: "#5ec8ff", verde: "#4caf50", tinta: "#141414" };

export const OBJETOS_CAT: Record<string, ObjetoCat> = {
  martelo: { inclina: -0.35, formas: [
    { f: "cilindro", p: [0, -0.1, 0], e: [0.14, 1.0, 0.14], cor: C.madeira },
    { f: "cilindro", p: [0, -0.48, 0], e: [0.18, 0.3, 0.18], cor: C.vermelho },
    { f: "caixa", p: [0.08, 0.46, 0], e: [0.62, 0.24, 0.24], cor: C.metal },
    { f: "cilindro", p: [-0.27, 0.46, 0], r: [0, 0, PI / 2], e: [0.32, 0.14, 0.32], cor: C.metalE },
    { f: "perfil", p: [0.39, 0.46, 0], pts: [[0, 0.12], [0.22, 0.02], [0.26, -0.14], [0.14, -0.04], [0, -0.12]], prof: 0.2, cor: C.metal },
  ] },
  lupa: { formas: [
    { f: "cilindro", p: [0.44, -0.19, 0], r: [0, 0, PI / 4], e: [0.13, 0.55, 0.13], cor: C.madeiraE },
    { f: "cilindro", p: [0, 0.25, 0], r: [PI / 2, 0, 0], e: [0.64, 0.04, 0.64], cor: "#bfe8ff", luz: "#9fdcff" },
    { f: "esfera", p: [-0.1, 0.36, 0.03], e: [0.16, 0.1, 0.03], r: [0, 0, 0.6], cor: "#ffffff" },
    { f: "toro", p: [0, 0.25, 0], e: [0.78, 0.78, 0.78], tubo: 0.08, cor: C.escuro },
  ] },
  garrafa: { formas: [
    { f: "torno", pts: [[0, -0.55], [0.2, -0.55], [0.225, -0.5], [0.225, 0.1], [0.19, 0.24], [0.09, 0.36], [0.08, 0.66], [0, 0.66]], cor: "#3fae7a" },
    { f: "cilindro", p: [0, 0.69, 0], e: [0.2, 0.08, 0.2], cor: C.vermelho },
    { f: "cilindro", p: [0, -0.16, 0], e: [0.46, 0.3, 0.46], cor: C.branco },
    { f: "esfera", p: [-0.12, 0.0, 0.2], e: [0.06, 0.34, 0.04], cor: "#bff0d6" },
  ] },
  xicara: { formas: [
    { f: "toro", p: [0.33, 0.04, 0], e: [0.32, 0.32, 0.32], tubo: 0.15, cor: "#f4f1ea" },
    { f: "cilindro", p: [0, 0.02, 0], e: [0.62, 0.56, 0.62], base: 0.74, cor: "#f4f1ea" },
    { f: "cilindro", p: [0, 0.29, 0], e: [0.56, 0.02, 0.56], cor: "#5a3a22" },
    { f: "cilindro", p: [0, 0.12, 0], e: [0.6, 0.08, 0.6], base: 0.95, cor: C.vermelho },
    { f: "cilindro", p: [0, -0.29, 0], e: [0.98, 0.06, 0.98], cor: "#e3ddd0" },
    { f: "perfil", p: [-0.06, 0.38, 0], pts: [[0, 0], [0.05, 0], [0.09, 0.12], [0.03, 0.24], [0.07, 0.34], [0.02, 0.34], [-0.03, 0.24], [0.03, 0.12]], prof: 0.03, cor: "#e9eef5" },
    { f: "perfil", p: [0.08, 0.36, 0], pts: [[0, 0], [0.05, 0], [0.09, 0.1], [0.03, 0.2], [0.07, 0.28], [0.02, 0.28], [-0.03, 0.2], [0.03, 0.1]], prof: 0.03, cor: "#e9eef5" },
  ] },
  pizza: { formas: [
    { f: "perfil", pts: [[-0.48, 0.42], [0.48, 0.42], [0, -0.6]], prof: 0.1, cor: "#e9b872" },
    { f: "perfil", p: [0, 0, 0.04], pts: [[-0.42, 0.38], [0.42, 0.38], [0.22, 0.1], [0.1, 0.06], [0.04, -0.2], [0, -0.5], [-0.08, -0.12], [-0.2, 0.02], [-0.3, 0.2]], prof: 0.06, cor: "#ffd166" },
    { f: "capsula", p: [0, 0.44, 0.02], r: [0, 0, PI / 2], e: [0.16, 1.06, 0.16], cor: "#d9963f" },
    { f: "cilindro", p: [-0.15, 0.2, 0.08], r: [PI / 2, 0, 0], e: [0.17, 0.03, 0.17], cor: "#d1495b" },
    { f: "cilindro", p: [0.16, 0.22, 0.08], r: [PI / 2, 0, 0], e: [0.15, 0.03, 0.15], cor: "#d1495b" },
    { f: "cilindro", p: [0.0, -0.08, 0.08], r: [PI / 2, 0, 0], e: [0.15, 0.03, 0.15], cor: "#d1495b" },
    { f: "esfera", p: [0.04, 0.1, 0.08], e: [0.08, 0.05, 0.03], cor: "#3a8f3a" },
    { f: "esfera", p: [-0.1, -0.02, 0.08], e: [0.07, 0.05, 0.03], r: [0, 0, 0.8], cor: "#3a8f3a" },
  ] },
  maca: { formas: [
    { f: "torno", pts: Array.from({ length: 25 }, (_, i): P2 => { const t = (i / 24) * PI; return [Math.sin(t) * 0.42 * (1 - 0.1 * Math.cos(t)), -Math.cos(t) * 0.36 + (i === 24 ? -0.06 : 0) + (i === 0 ? 0.03 : 0)]; }), cor: C.vermelho },
    { f: "cilindro", p: [0.02, 0.4, 0], r: [0, 0, -0.25], e: [0.05, 0.22, 0.05], cor: C.madeiraE },
    { f: "esfera", p: [0.17, 0.44, 0], r: [0, 0, -0.5], e: [0.26, 0.11, 0.06], cor: C.verde },
    { f: "esfera", p: [-0.2, 0.12, 0.3], r: [0, 0, 0.4], e: [0.1, 0.18, 0.05], cor: "#ff9a9a" },
  ] },
  ovo: { formas: [
    { f: "torno", pts: Array.from({ length: 25 }, (_, i): P2 => { const t = (i / 24) * PI, y = -Math.cos(t); return [Math.sin(t) * (0.3 - 0.045 * y), y * 0.4]; }), cor: "#f7e6c8" },
    { f: "esfera", p: [-0.13, 0.14, 0.24], r: [0, 0, 0.3], e: [0.08, 0.16, 0.04], cor: "#ffffff" },
  ] },
  peixe: { formas: [
    { f: "perfil", p: [0.36, 0, 0], pts: [[0, 0], [0.3, 0.26], [0.24, 0], [0.3, -0.26]], prof: 0.06, cor: "#f3722c" },
    { f: "perfil", p: [0, 0.2, 0], pts: [[-0.16, 0], [0.18, 0], [0.06, 0.16]], prof: 0.05, cor: "#f3722c" },
    { f: "esfera", e: [0.86, 0.52, 0.28], cor: "#ff8c42" },
    { f: "esfera", p: [0.02, -0.08, 0.1], r: [0, 0, 0.5], e: [0.2, 0.1, 0.05], cor: "#f3722c" },
    { f: "esfera", p: [-0.24, 0.07, 0.11], e: [0.13, 0.13, 0.05], cor: "#ffffff" },
    { f: "esfera", p: [-0.26, 0.07, 0.13], e: [0.065, 0.065, 0.03], cor: C.tinta },
  ] },
  aviao: { inclina: -0.6, formas: [
    { f: "perfil", p: [0, 0.02, -0.02], pts: [[-0.66, -0.06], [0, 0.22], [0.66, -0.06], [0.66, -0.17], [0, 0.04], [-0.66, -0.17]], prof: 0.05, cor: "#3a86c8" },
    { f: "perfil", p: [0, -0.5, -0.02], pts: [[-0.26, -0.08], [0, 0.06], [0.26, -0.08], [0.26, -0.15], [0, -0.04], [-0.26, -0.15]], prof: 0.04, cor: "#3a86c8" },
    { f: "capsula", e: [0.24, 1.36, 0.24], cor: "#f1f1f1" },
    { f: "caixa", p: [0, -0.52, 0.1], e: [0.03, 0.18, 0.2], cor: C.vermelho },
    { f: "esfera", p: [0, 0.46, 0.09], e: [0.13, 0.15, 0.06], cor: C.escuro },
  ] },
  mapa: { formas: [
    { f: "caixa", p: [-0.38, 0, 0], r: [0, 0.22, 0], e: [0.4, 0.86, 0.03], cor: "#f6e7c1" },
    { f: "caixa", p: [0, 0, 0], r: [0, -0.22, 0], e: [0.4, 0.86, 0.03], cor: "#e8d4a2" },
    { f: "caixa", p: [0.38, 0, 0], r: [0, 0.22, 0], e: [0.4, 0.86, 0.03], cor: "#f6e7c1" },
    { f: "esfera", p: [-0.36, -0.12, 0.07], e: [0.3, 0.38, 0.02], cor: "#8bc96a" },
    { f: "esfera", p: [0.1, 0.24, 0.07], e: [0.34, 0.24, 0.02], cor: "#8bc96a" },
    { f: "caixa", p: [-0.3, -0.24, 0.08], r: [0, 0, 0.5], e: [0.1, 0.035, 0.01], cor: C.vermelho },
    { f: "caixa", p: [-0.14, -0.14, 0.08], r: [0, 0, 0.5], e: [0.1, 0.035, 0.01], cor: C.vermelho },
    { f: "caixa", p: [0.02, -0.06, 0.08], r: [0, 0, 0.9], e: [0.1, 0.035, 0.01], cor: C.vermelho },
    { f: "caixa", p: [0.14, 0.06, 0.08], r: [0, 0, 0.9], e: [0.1, 0.035, 0.01], cor: C.vermelho },
    { f: "caixa", p: [0.32, 0.16, 0.09], r: [0, 0, PI / 4], e: [0.22, 0.06, 0.01], cor: C.vermelho },
    { f: "caixa", p: [0.32, 0.16, 0.09], r: [0, 0, -PI / 4], e: [0.22, 0.06, 0.01], cor: C.vermelho },
  ] },
  bussola: { formas: [
    { f: "toro", p: [0, 0.5, 0], e: [0.2, 0.2, 0.2], tubo: 0.18, cor: C.ouroE },
    { f: "cilindro", r: [PI / 2, 0, 0], e: [0.92, 0.12, 0.92], cor: C.ouro },
    { f: "cilindro", p: [0, 0, 0.05], r: [PI / 2, 0, 0], e: [0.74, 0.04, 0.74], cor: C.branco },
    { f: "caixa", p: [0, 0.29, 0.075], e: [0.03, 0.1, 0.01], cor: C.escuro },
    { f: "caixa", p: [0, -0.29, 0.075], e: [0.03, 0.1, 0.01], cor: C.escuro },
    { f: "caixa", p: [0.29, 0, 0.075], e: [0.1, 0.03, 0.01], cor: C.escuro },
    { f: "caixa", p: [-0.29, 0, 0.075], e: [0.1, 0.03, 0.01], cor: C.escuro },
    { f: "perfil", p: [0, 0, 0.09], r: [0, 0, -0.5], pts: [[-0.07, 0], [0.07, 0], [0, 0.27]], prof: 0.025, cor: C.vermelho },
    { f: "perfil", p: [0, 0, 0.09], r: [0, 0, -0.5], pts: [[0.07, 0], [-0.07, 0], [0, -0.27]], prof: 0.025, cor: "#3d4155" },
    { f: "cilindro", p: [0, 0, 0.11], r: [PI / 2, 0, 0], e: [0.06, 0.03, 0.06], cor: C.ouroE },
  ] },
  vela: { formas: [
    { f: "cilindro", p: [0, -0.62, 0], e: [0.66, 0.07, 0.66], cor: C.ouro },
    { f: "cilindro", p: [0, -0.2, 0], e: [0.34, 0.8, 0.34], cor: "#fff1d6" },
    { f: "capsula", p: [0.12, 0.1, 0.12], e: [0.07, 0.22, 0.07], cor: "#fff1d6" },
    { f: "cilindro", p: [0, 0.25, 0], e: [0.03, 0.1, 0.03], cor: C.escuro },
    { f: "perfil", p: [0, 0.24, 0], pts: gota(0, 0, 0.24, 0.42, 0.05), prof: 0.1, cor: "#ff9f1c", luz: "#ff9f1c" },
    { f: "perfil", p: [0, 0.25, 0.06], pts: gota(0, 0, 0.12, 0.22, 0.03), prof: 0.05, cor: "#fff3a3", luz: "#fff3a3" },
  ] },
  espada: { formas: [
    { f: "perfil", pts: [[-0.075, -0.1], [0.075, -0.1], [0.075, 0.74], [0, 0.9], [-0.075, 0.74]], prof: 0.05, cor: "#d9dee6" },
    { f: "caixa", p: [0, 0.33, 0.03], e: [0.022, 0.78, 0.01], cor: "#aab3c0" },
    { f: "caixa", p: [0, -0.13, 0], e: [0.52, 0.08, 0.12], cor: C.ouro },
    { f: "cilindro", p: [0, -0.33, 0], e: [0.085, 0.34, 0.085], cor: C.madeiraE },
    { f: "esfera", p: [0, -0.53, 0], e: 0.14, cor: C.ouro },
  ] },
  escudo: { formas: [
    { f: "perfil", p: [0, 0, -0.02], pts: ESC(1.12, escudoPts()), prof: 0.06, cor: "#c9a227" },
    { f: "perfil", pts: escudoPts(), prof: 0.1, cor: "#1d4e89" },
    { f: "perfil", p: [0, 0.05, 0.06], pts: estrela(0.26, 0.11), prof: 0.04, cor: C.ouro },
  ] },
  coroa: { formas: [
    { f: "perfil", pts: [[-0.5, -0.25], [0.5, -0.25], [0.52, 0.3], [0.26, 0.04], [0, 0.42], [-0.26, 0.04], [-0.52, 0.3]], prof: 0.14, cor: C.ouro },
    { f: "caixa", p: [0, -0.17, 0.06], e: [1.02, 0.15, 0.06], cor: C.ouroE },
    { f: "esfera", p: [-0.52, 0.33, 0], e: 0.13, cor: C.vermelho },
    { f: "esfera", p: [0, 0.45, 0], e: 0.14, cor: C.vermelho },
    { f: "esfera", p: [0.52, 0.33, 0], e: 0.13, cor: C.vermelho },
    { f: "esfera", p: [0, -0.17, 0.1], e: [0.13, 0.13, 0.05], cor: "#06d6a0" },
    { f: "esfera", p: [-0.3, -0.17, 0.1], e: [0.09, 0.09, 0.04], cor: "#5ec8ff" },
    { f: "esfera", p: [0.3, -0.17, 0.1], e: [0.09, 0.09, 0.04], cor: "#5ec8ff" },
  ] },
  dinheiro: { formas: [
    { f: "caixa", p: [0.07, 0.06, -0.03], r: [0, 0, 0.14], e: [1.2, 0.6, 0.02], cor: "#5fa463" },
    { f: "caixa", e: [1.2, 0.6, 0.02], cor: "#7bc47f" },
    { f: "caixa", p: [0, 0, 0.012], e: [1.06, 0.46, 0.01], cor: "#a8dba8" },
    { f: "cilindro", p: [0, 0, 0.02], r: [PI / 2, 0, 0], e: [0.3, 0.01, 0.3], cor: "#5a9e5e" },
    { f: "perfil", p: [0, 0, 0.025], pts: [[-0.03, -0.11], [0.03, -0.11], [0.03, 0.11], [-0.03, 0.11]], prof: 0.01, cor: "#e8f5e8" },
    { f: "cilindro", p: [-0.42, 0.14, 0.02], r: [PI / 2, 0, 0], e: [0.1, 0.01, 0.1], cor: "#5a9e5e" },
    { f: "cilindro", p: [0.42, -0.14, 0.02], r: [PI / 2, 0, 0], e: [0.1, 0.01, 0.1], cor: "#5a9e5e" },
  ] },
  carta: { formas: [
    { f: "caixa", e: [1.12, 0.72, 0.04], cor: "#fffaf0" },
    { f: "perfil", p: [0, 0, 0.025], pts: [[-0.56, -0.36], [0, 0.06], [0.56, -0.36]], prof: 0.01, cor: "#efe5cf" },
    { f: "perfil", p: [0, 0, 0.035], pts: [[-0.56, 0.36], [0.56, 0.36], [0, -0.06]], prof: 0.01, cor: "#e6d8b8" },
    { f: "cilindro", p: [0, -0.05, 0.05], r: [PI / 2, 0, 0], e: [0.18, 0.03, 0.18], cor: "#c1121f" },
    { f: "caixa", p: [0.4, 0.22, 0.05], e: [0.16, 0.18, 0.01], cor: "#4a90d9" },
  ] },
  camera: { tam: 0.85, formas: [
    { f: "caixa", p: [-0.22, 0.36, 0], e: [0.34, 0.16, 0.3], cor: "#3d4155" },
    { f: "caixa", e: [1.0, 0.62, 0.4], cor: C.escuro },
    { f: "caixa", p: [0, -0.02, 0.205], e: [1.0, 0.22, 0.01], cor: "#4a4e69" },
    { f: "cilindro", p: [0, -0.02, 0.25], r: [PI / 2, 0, 0], e: [0.48, 0.16, 0.48], cor: C.metal },
    { f: "cilindro", p: [0, -0.02, 0.34], r: [PI / 2, 0, 0], e: [0.32, 0.04, 0.32], cor: "#2a6f97" },
    { f: "esfera", p: [-0.06, 0.04, 0.36], e: [0.08, 0.08, 0.02], cor: "#ffffff" },
    { f: "caixa", p: [0.32, 0.2, 0.21], e: [0.18, 0.1, 0.02], cor: C.branco, luz: "#fff8e0" },
    { f: "cilindro", p: [0.3, 0.34, 0], e: [0.12, 0.08, 0.12], cor: C.vermelho },
  ] },
  televisao: { formas: [
    { f: "cilindro", p: [-0.14, 0.62, 0], r: [0, 0, 0.45], e: [0.03, 0.52, 0.03], cor: C.escuro },
    { f: "cilindro", p: [0.14, 0.62, 0], r: [0, 0, -0.45], e: [0.03, 0.52, 0.03], cor: C.escuro },
    { f: "esfera", p: [0, 0.42, 0], meia: true, e: [0.24, 0.24, 0.24], cor: C.escuro },
    { f: "cilindro", p: [-0.4, -0.48, 0], e: [0.07, 0.18, 0.07], cor: C.escuro },
    { f: "cilindro", p: [0.4, -0.48, 0], e: [0.07, 0.18, 0.07], cor: C.escuro },
    { f: "caixa", e: [1.12, 0.82, 0.46], cor: C.madeira },
    { f: "caixa", p: [-0.12, 0, 0.235], e: [0.74, 0.6, 0.02], cor: "#7fd3f7", luz: "#5ec8ff" },
    { f: "esfera", p: [-0.32, 0.17, 0.25], r: [0, 0, 0.6], e: [0.18, 0.07, 0.02], cor: "#dff4ff" },
    { f: "cilindro", p: [0.39, 0.16, 0.24], r: [PI / 2, 0, 0], e: [0.12, 0.04, 0.12], cor: C.escuro },
    { f: "cilindro", p: [0.39, -0.06, 0.24], r: [PI / 2, 0, 0], e: [0.12, 0.04, 0.12], cor: C.escuro },
    { f: "caixa", p: [0.39, -0.24, 0.24], e: [0.14, 0.06, 0.02], cor: "#6b4a3a" },
  ] },
  dado: { tam: 0.8, formas: [
    { f: "caixa", e: [0.8, 0.8, 0.8], cor: "#fff4e0" },
    ...pintasDado(),
  ] },
  cadeado: { formas: [
    { f: "cilindro", p: [-0.21, 0.08, 0], e: [0.08, 0.2, 0.08], cor: C.metal },
    { f: "cilindro", p: [0.21, 0.08, 0], e: [0.08, 0.2, 0.08], cor: C.metal },
    { f: "toro", p: [0, 0.18, 0], e: [0.5, 0.5, 0.5], tubo: 0.08, arco: PI, cor: C.metal },
    { f: "caixa", p: [0, -0.2, 0], e: [0.76, 0.6, 0.26], cor: C.ouro },
    { f: "cilindro", p: [0, -0.14, 0.135], r: [PI / 2, 0, 0], e: [0.11, 0.02, 0.11], cor: C.escuro },
    { f: "perfil", p: [0, -0.26, 0.135], pts: [[-0.035, -0.08], [0.035, -0.08], [0.02, 0.06], [-0.02, 0.06]], prof: 0.01, cor: C.escuro },
  ] },
  guarda_chuva: { formas: [
    { f: "cilindro", p: [0, -0.18, 0], e: [0.05, 0.86, 0.05], cor: C.escuro },
    { f: "toro", p: [0.09, -0.6, 0], r: [0, 0, PI], e: [0.2, 0.2, 0.2], tubo: 0.14, arco: PI, cor: C.escuro },
    { f: "esfera", p: [0, 0.1, 0], meia: true, e: [1.24, 0.96, 1.24], cor: C.vermelho },
    { f: "cilindro", p: [0, 0.6, 0], e: [0.04, 0.12, 0.04], cor: C.escuro },
  ] },
  atomo: { formas: [
    { f: "toro", e: [1.22, 0.44, 1.22], tubo: 0.03, cor: "#3a86c8" },
    { f: "toro", r: [0, 0, PI / 3], e: [1.22, 0.44, 1.22], tubo: 0.03, cor: "#3a86c8" },
    { f: "toro", r: [0, 0, -PI / 3], e: [1.22, 0.44, 1.22], tubo: 0.03, cor: "#3a86c8" },
    { f: "esfera", p: [0, 0, 0.02], e: 0.3, cor: C.vermelho },
    { f: "esfera", p: [-0.06, 0.06, 0.15], e: [0.08, 0.08, 0.03], cor: "#ff9a9a" },
    { f: "esfera", p: [0.6, 0, 0.03], e: 0.11, cor: C.ouro, luz: "#ffd23f" },
    { f: "esfera", p: [-0.19, 0.11, 0.03], e: 0.11, cor: C.ouro, luz: "#ffd23f" },
    { f: "esfera", p: [-0.3, -0.52, 0.03], e: 0.11, cor: C.ouro, luz: "#ffd23f" },
  ] },
  pilula: { inclina: 0.6, formas: [
    { f: "cilindro", p: [-0.16, 0, 0], r: [0, 0, PI / 2], e: [0.38, 0.32, 0.38], cor: C.vermelho },
    { f: "esfera", p: [-0.32, 0, 0], e: 0.38, cor: C.vermelho },
    { f: "cilindro", p: [0.16, 0, 0], r: [0, 0, PI / 2], e: [0.38, 0.32, 0.38], cor: C.branco },
    { f: "esfera", p: [0.32, 0, 0], e: 0.38, cor: C.branco },
    { f: "capsula", p: [-0.05, 0.09, 0.15], r: [0, 0, PI / 2], e: [0.05, 0.5, 0.04], cor: "#ffffff", so3d: true },
  ] },
  raio: { formas: [
    { f: "perfil", pts: [[-0.05, 0.62], [0.3, 0.62], [0.08, 0.15], [0.3, 0.15], [-0.2, -0.62], [-0.05, -0.08], [-0.28, -0.08]], prof: 0.16, cor: "#ffd23f", luz: "#ffb703" },
  ] },
  fogo: { formas: [
    { f: "cilindro", p: [0, -0.48, -0.04], r: [0, 0.5, PI / 2 - 0.25], e: [0.14, 0.9, 0.14], cor: C.madeira },
    { f: "cilindro", p: [0, -0.48, 0.04], r: [0, -0.5, PI / 2 + 0.25], e: [0.14, 0.9, 0.14], cor: C.madeiraE },
    { f: "perfil", p: [0, -0.5, 0], pts: gota(0, 0, 0.72, 1.05, 0.06), prof: 0.16, cor: "#f3722c", luz: "#f3722c" },
    { f: "perfil", p: [0, -0.46, 0.07], pts: gota(0, 0, 0.48, 0.72, -0.05), prof: 0.1, cor: "#ffb703", luz: "#ffb703" },
    { f: "perfil", p: [0, -0.43, 0.12], pts: gota(0, 0, 0.24, 0.4, 0.04), prof: 0.06, cor: "#fff3a3", luz: "#fff3a3" },
  ] },
  vacina: { inclina: -0.7, formas: [
    { f: "cilindro", p: [0, -0.68, 0], e: [0.025, 0.36, 0.025], cor: "#c0c4cc" },
    { f: "cilindro", p: [0, -0.46, 0], e: [0.1, 0.1, 0.1], topo: 1, base: 0.5, cor: C.metal },
    { f: "cilindro", p: [0, 0.5, 0], e: [0.06, 0.36, 0.06], cor: C.metal },
    { f: "cilindro", p: [0, 0.69, 0], e: [0.3, 0.05, 0.3], cor: C.metalE },
    { f: "caixa", p: [0, 0.31, 0], e: [0.46, 0.06, 0.12], cor: C.metalE },
    { f: "cilindro", p: [0, -0.04, 0], e: [0.24, 0.7, 0.24], cor: "#e8f4ff" },
    { f: "cilindro", p: [0, -0.15, 0.01], e: [0.2, 0.46, 0.2], cor: "#3ec1a5" },
    ...[-0.32, -0.18, -0.04, 0.1].map((y): Forma => ({ f: "caixa", p: [0.06, y, 0.125], e: [0.08, 0.018, 0.01], cor: C.escuro, so3d: true })),
  ] },
  dente: { formas: [
    { f: "cilindro", p: [-0.16, -0.24, 0], r: [0, 0, -0.16], e: [0.22, 0.5, 0.22], base: 0.45, cor: "#f3ead8" },
    { f: "cilindro", p: [0.16, -0.24, 0], r: [0, 0, 0.16], e: [0.22, 0.5, 0.22], base: 0.45, cor: "#f3ead8" },
    { f: "esfera", p: [0, 0.1, 0], e: [0.8, 0.44, 0.56], cor: "#fff6e8" },
    { f: "esfera", p: [-0.19, 0.26, 0], e: [0.4, 0.3, 0.44], cor: "#fff6e8" },
    { f: "esfera", p: [0.19, 0.26, 0], e: [0.4, 0.3, 0.44], cor: "#fff6e8" },
    { f: "esfera", p: [-0.22, 0.18, 0.25], r: [0, 0, 0.5], e: [0.08, 0.16, 0.04], cor: "#ffffff" },
  ] },
  // ---------------------------------------------------------------- onda 2
  cachorro: { formas: [
    { f: "cilindro", p: [-0.28, -0.3, -0.12], e: [0.1, 0.3, 0.1], cor: "#a86f3c" },
    { f: "cilindro", p: [0.25, -0.3, -0.12], e: [0.1, 0.3, 0.1], cor: "#a86f3c" },
    { f: "esfera", p: [-0.36, 0.22, -0.14], r: [0, 0, 0.4], e: [0.12, 0.26, 0.06], cor: "#7a4a26", so3d: true },
    { f: "cilindro", p: [0.44, 0.08, 0], r: [0, 0, -0.7], e: [0.07, 0.3, 0.07], cor: "#c98b4f" },
    { f: "capsula", p: [0, -0.08, 0], r: [0, 0, PI / 2], e: [0.36, 0.82, 0.34], cor: "#d9a066" },
    { f: "cilindro", p: [-0.28, -0.3, 0.12], e: [0.1, 0.3, 0.1], cor: "#c98b4f" },
    { f: "cilindro", p: [0.25, -0.3, 0.12], e: [0.1, 0.3, 0.1], cor: "#c98b4f" },
    { f: "cilindro", p: [-0.3, 0.05, 0], r: [0, 0, -0.6], e: [0.3, 0.06, 0.3], cor: C.vermelho },
    { f: "esfera", p: [-0.42, 0.2, 0], e: [0.36, 0.34, 0.32], cor: "#d9a066" },
    { f: "esfera", p: [-0.6, 0.14, 0.02], e: [0.24, 0.16, 0.18], cor: "#ecc597" },
    { f: "esfera", p: [-0.71, 0.18, 0.06], e: [0.08, 0.07, 0.06], cor: C.tinta },
    { f: "esfera", p: [-0.36, 0.22, 0.14], r: [0, 0, 0.4], e: [0.12, 0.26, 0.06], cor: "#7a4a26" },
    { f: "esfera", p: [-0.5, 0.26, 0.14], e: [0.06, 0.07, 0.03], cor: C.tinta },
  ] },
  gato: { formas: [
    { f: "capsula", p: [0.32, -0.32, -0.05], r: [0, 0, -1.1], e: [0.09, 0.45, 0.09], cor: "#e8893a" },
    { f: "esfera", p: [0, -0.25, 0], e: [0.62, 0.62, 0.5], cor: "#f6a55a" },
    { f: "esfera", p: [0, -0.28, 0.17], e: [0.32, 0.4, 0.16], cor: "#ffe2c0" },
    { f: "esfera", p: [-0.13, -0.54, 0.15], e: [0.16, 0.1, 0.14], cor: "#ffe2c0" },
    { f: "esfera", p: [0.13, -0.54, 0.15], e: [0.16, 0.1, 0.14], cor: "#ffe2c0" },
    { f: "perfil", p: [-0.16, 0.34, 0.04], r: [0, 0, 0.25], pts: [[-0.09, 0], [0.09, 0], [0, 0.2]], prof: 0.05, cor: "#f6a55a" },
    { f: "perfil", p: [0.16, 0.34, 0.04], r: [0, 0, -0.25], pts: [[-0.09, 0], [0.09, 0], [0, 0.2]], prof: 0.05, cor: "#f6a55a" },
    { f: "perfil", p: [-0.16, 0.36, 0.07], r: [0, 0, 0.25], pts: [[-0.045, 0], [0.045, 0], [0, 0.11]], prof: 0.02, cor: "#ffb3c1" },
    { f: "perfil", p: [0.16, 0.36, 0.07], r: [0, 0, -0.25], pts: [[-0.045, 0], [0.045, 0], [0, 0.11]], prof: 0.02, cor: "#ffb3c1" },
    { f: "esfera", p: [0, 0.2, 0.05], e: [0.54, 0.44, 0.44], cor: "#f6a55a" },
    { f: "esfera", p: [-0.11, 0.23, 0.25], e: [0.1, 0.12, 0.04], cor: "#7bc950" },
    { f: "esfera", p: [0.11, 0.23, 0.25], e: [0.1, 0.12, 0.04], cor: "#7bc950" },
    { f: "esfera", p: [-0.11, 0.23, 0.27], e: [0.03, 0.09, 0.02], cor: C.tinta },
    { f: "esfera", p: [0.11, 0.23, 0.27], e: [0.03, 0.09, 0.02], cor: C.tinta },
    { f: "perfil", p: [0, 0.14, 0.27], pts: [[-0.04, 0.03], [0.04, 0.03], [0, -0.02]], prof: 0.02, cor: "#ff8fab" },
    ...[-1, 1].flatMap((s) => [0.06, -0.02].map((dy): Forma => ({ f: "caixa", p: [s * 0.2, 0.13 + dy, 0.24], r: [0, 0, s * (dy > 0 ? -0.12 : 0.12)], e: [0.18, 0.012, 0.01], cor: "#5a3a22" }))),
  ] },
  passaro: { formas: [
    { f: "cilindro", p: [0.0, -0.32, 0], e: [0.025, 0.16, 0.025], cor: "#ff9f1c" },
    { f: "cilindro", p: [0.08, -0.32, 0], e: [0.025, 0.16, 0.025], cor: "#ff9f1c" },
    { f: "perfil", p: [0.18, 0, 0], pts: [[0, 0.02], [0.32, 0.16], [0.3, -0.06]], prof: 0.05, cor: "#2f6fd6" },
    { f: "esfera", p: [0, -0.05, 0], e: [0.52, 0.44, 0.38], cor: "#4a90e2" },
    { f: "esfera", p: [-0.06, -0.11, 0.1], e: [0.32, 0.26, 0.2], cor: "#ffe08a" },
    { f: "esfera", p: [-0.24, 0.16, 0], e: [0.3, 0.3, 0.28], cor: "#4a90e2" },
    { f: "cone", p: [-0.44, 0.14, 0], r: [0, 0, PI / 2], e: [0.1, 0.17, 0.1], cor: "#ff9f1c" },
    { f: "esfera", p: [-0.29, 0.2, 0.13], e: [0.07, 0.07, 0.03], cor: C.tinta },
    { f: "esfera", p: [0.06, 0.0, 0.17], r: [0, 0, -0.35], e: [0.34, 0.18, 0.06], cor: "#2f6fd6" },
  ] },
  abelha: { formas: [
    { f: "esfera", p: [0.04, 0.26, -0.03], r: [0, 0, 0.4], e: [0.22, 0.36, 0.03], cor: "#dff3ff" },
    { f: "cone", p: [0.4, 0, 0], r: [0, 0, -PI / 2], e: [0.06, 0.1, 0.06], cor: C.escuro },
    { f: "esfera", p: [0.05, 0, 0], e: [0.62, 0.42, 0.42], cor: "#ffc93c" },
    { f: "cilindro", p: [0.0, 0, 0], r: [0, 0, PI / 2], e: [0.425, 0.07, 0.425], cor: C.escuro },
    { f: "cilindro", p: [0.18, 0, 0], r: [0, 0, PI / 2], e: [0.39, 0.07, 0.39], cor: C.escuro },
    { f: "cilindro", p: [-0.33, 0.2, 0], r: [0, 0, 0.45], e: [0.02, 0.18, 0.02], cor: C.escuro },
    { f: "esfera", p: [-0.37, 0.28, 0], e: 0.05, cor: C.escuro },
    { f: "esfera", p: [-0.3, 0.03, 0], e: 0.27, cor: C.escuro },
    { f: "esfera", p: [-0.36, 0.07, 0.11], e: [0.07, 0.07, 0.03], cor: "#ffffff" },
    { f: "esfera", p: [0.15, 0.24, 0.06], r: [0, 0, -0.25], e: [0.22, 0.34, 0.03], cor: "#eef9ff" },
  ] },
  guitarra: { inclina: -0.5, formas: [
    { f: "caixa", p: [0, 0.5, 0.03], e: [0.1, 0.72, 0.05], cor: C.madeiraE },
    { f: "caixa", p: [0, 0.92, 0.03], e: [0.17, 0.2, 0.05], cor: "#4a2c18" },
    ...[0.86, 0.94].flatMap((y) => [-1, 1].map((s): Forma => ({ f: "esfera", p: [s * 0.11, y, 0.03], e: 0.05, cor: C.metal }))),
    { f: "cilindro", p: [0, -0.3, 0], r: [PI / 2, 0, 0], e: [0.64, 0.14, 0.64], cor: "#d08a3e" },
    { f: "cilindro", p: [0, 0.06, 0], r: [PI / 2, 0, 0], e: [0.48, 0.14, 0.48], cor: "#d08a3e" },
    { f: "cilindro", p: [0, -0.08, 0.07], r: [PI / 2, 0, 0], e: [0.17, 0.01, 0.17], cor: "#3a2414" },
    { f: "caixa", p: [0, -0.4, 0.075], e: [0.22, 0.05, 0.02], cor: "#4a2c18" },
    ...[-0.025, 0, 0.025].map((x): Forma => ({ f: "caixa", p: [x, 0.22, 0.085], e: [0.007, 1.2, 0.005], cor: "#e8e8e8", so3d: true })),
  ] },
  microfone: { inclina: 0.4, formas: [
    { f: "cilindro", p: [0, -0.28, 0], e: [0.17, 0.62, 0.17], base: 0.7, cor: C.escuro },
    { f: "caixa", p: [0, -0.18, 0.08], e: [0.05, 0.1, 0.02], cor: C.vermelho },
    { f: "cilindro", p: [0, 0.06, 0], e: [0.22, 0.07, 0.22], cor: C.metalE },
    { f: "esfera", p: [0, 0.26, 0], e: 0.38, cor: "#b8bec9" },
    { f: "toro", p: [0, 0.26, 0], r: [PI / 2, 0, 0], e: [0.4, 0.4, 0.4], tubo: 0.06, cor: C.metal },
    { f: "esfera", p: [-0.08, 0.34, 0.14], e: [0.07, 0.1, 0.03], cor: "#ffffff" },
  ] },
  bicicleta: { formas: [
    { f: "toro", p: [-0.45, -0.2, 0], e: 0.64, tubo: 0.06, cor: C.escuro },
    { f: "toro", p: [0.45, -0.2, 0], e: 0.64, tubo: 0.06, cor: C.escuro },
    { f: "cilindro", p: [-0.45, -0.2, 0], r: [PI / 2, 0, 0], e: [0.08, 0.06, 0.08], cor: C.metal },
    { f: "cilindro", p: [0.45, -0.2, 0], r: [PI / 2, 0, 0], e: [0.08, 0.06, 0.08], cor: C.metal },
    { f: "cilindro", p: [-0.225, -0.2, 0], r: [0, 0, PI / 2], e: [0.045, 0.45, 0.045], cor: C.vermelho },
    { f: "cilindro", p: [-0.05, -0.01, 0], r: [0, 0, 0.26], e: [0.045, 0.39, 0.045], cor: C.vermelho },
    { f: "cilindro", p: [0.1, 0.18, 0], r: [0, 0, PI / 2], e: [0.045, 0.4, 0.045], cor: C.vermelho },
    { f: "cilindro", p: [0.15, -0.01, 0], r: [0, 0, -0.67], e: [0.045, 0.48, 0.045], cor: C.vermelho },
    { f: "cilindro", p: [-0.275, -0.01, 0], r: [0, 0, -0.74], e: [0.04, 0.52, 0.04], cor: C.vermelho },
    { f: "cilindro", p: [0.375, -0.01, 0], r: [0, 0, 0.38], e: [0.04, 0.41, 0.04], cor: C.metal },
    { f: "cilindro", p: [0.29, 0.25, 0], e: [0.035, 0.15, 0.035], cor: C.metal },
    { f: "capsula", p: [0.24, 0.33, 0], r: [0, 0, PI / 2], e: [0.05, 0.18, 0.05], cor: C.escuro },
    { f: "esfera", p: [-0.12, 0.22, 0], e: [0.22, 0.07, 0.1], cor: C.escuro },
    { f: "cilindro", p: [0, -0.2, 0.03], r: [PI / 2, 0, 0], e: [0.12, 0.03, 0.12], cor: C.metalE },
  ] },
  trem: { formas: [
    ...[-0.4, -0.12].map((x): Forma => ({ f: "cilindro", p: [x, -0.32, -0.22], r: [PI / 2, 0, 0], e: [0.26, 0.06, 0.26], cor: "#a50f1a", so3d: true })),
    { f: "cilindro", p: [0.3, -0.28, -0.22], r: [PI / 2, 0, 0], e: [0.34, 0.06, 0.34], cor: "#a50f1a", so3d: true },
    { f: "caixa", p: [0.32, 0.08, 0], e: [0.38, 0.6, 0.46], cor: C.vermelho },
    { f: "caixa", p: [0.32, 0.41, 0], e: [0.48, 0.06, 0.54], cor: C.escuro },
    { f: "caixa", p: [0.32, 0.17, 0.235], e: [0.2, 0.18, 0.01], cor: "#bfe8ff" },
    { f: "cilindro", p: [-0.18, -0.02, 0], r: [0, 0, PI / 2], e: [0.4, 0.68, 0.4], cor: "#2b6f4f" },
    { f: "cilindro", p: [-0.53, -0.02, 0], r: [0, 0, PI / 2], e: [0.42, 0.04, 0.42], cor: C.escuro },
    { f: "cilindro", p: [-0.38, 0.3, 0], e: [0.12, 0.24, 0.12], topo: 1.5, cor: C.escuro },
    { f: "esfera", p: [-0.1, 0.17, 0], meia: true, e: 0.16, cor: C.ouro },
    { f: "caixa", p: [0, -0.26, 0], e: [1.08, 0.08, 0.42], cor: C.escuro },
    { f: "perfil", p: [-0.55, -0.3, 0], pts: [[0, 0.07], [0, -0.1], [-0.14, -0.1]], prof: 0.36, cor: C.ouro },
    { f: "cilindro", p: [-0.56, 0.12, 0], r: [0, 0, PI / 2], e: [0.11, 0.04, 0.11], cor: "#fff3a3", luz: "#ffe066" },
    ...[-0.4, -0.12].map((x): Forma => ({ f: "cilindro", p: [x, -0.32, 0.22], r: [PI / 2, 0, 0], e: [0.26, 0.06, 0.26], cor: "#c1121f" })),
    { f: "cilindro", p: [0.3, -0.28, 0.22], r: [PI / 2, 0, 0], e: [0.34, 0.06, 0.34], cor: "#c1121f" },
    { f: "caixa", p: [-0.13, -0.32, 0.26], e: [0.5, 0.03, 0.02], cor: C.metal },
  ] },
  onibus: { formas: [
    ...[-0.35, 0.35].map((x): Forma => ({ f: "cilindro", p: [x, -0.28, -0.2], r: [PI / 2, 0, 0], e: [0.26, 0.08, 0.26], cor: C.escuro, so3d: true })),
    { f: "caixa", e: [1.22, 0.56, 0.46], cor: C.ouro },
    { f: "caixa", p: [0, 0.29, 0], e: [1.16, 0.04, 0.42], cor: "#f0b429" },
    { f: "caixa", p: [-0.55, 0.1, 0.0], e: [0.14, 0.2, 0.42], cor: "#bfe8ff", so3d: true },
    ...[-0.2, 0.04, 0.28, 0.5].map((x): Forma => ({ f: "caixa", p: [x, 0.1, 0.235], e: [0.17, 0.16, 0.01], cor: "#bfe8ff" })),
    { f: "caixa", p: [-0.4, -0.04, 0.235], e: [0.14, 0.38, 0.01], cor: "#3d5a80" },
    { f: "caixa", p: [0.05, -0.08, 0.235], e: [1.12, 0.04, 0.01], cor: C.escuro },
    { f: "esfera", p: [-0.6, -0.14, 0.15], e: [0.05, 0.07, 0.07], cor: "#fff3a3", luz: "#ffe066" },
    ...[-0.35, 0.35].map((x): Forma => ({ f: "cilindro", p: [x, -0.28, 0.2], r: [PI / 2, 0, 0], e: [0.26, 0.08, 0.26], cor: C.escuro })),
    ...[-0.35, 0.35].map((x): Forma => ({ f: "cilindro", p: [x, -0.28, 0.245], r: [PI / 2, 0, 0], e: [0.1, 0.01, 0.1], cor: C.metal })),
  ] },
  navio: { formas: [
    ...[-0.05, 0.2].map((x): Forma => ({ f: "cilindro", p: [x, 0.5, 0], e: [0.13, 0.28, 0.13], cor: C.vermelho })),
    ...[-0.05, 0.2].map((x): Forma => ({ f: "cilindro", p: [x, 0.66, 0], e: [0.135, 0.06, 0.135], cor: C.escuro })),
    { f: "caixa", p: [0.12, 0.22, 0], e: [0.62, 0.26, 0.3], cor: C.branco },
    { f: "caixa", p: [0.16, 0.4, 0], e: [0.38, 0.12, 0.26], cor: C.branco },
    ...[-0.08, 0.06, 0.2, 0.34].map((x): Forma => ({ f: "caixa", p: [x, 0.24, 0.155], e: [0.08, 0.07, 0.01], cor: "#4a90d9" })),
    { f: "perfil", pts: [[-0.66, 0.08], [0.62, 0.08], [0.5, -0.25], [-0.5, -0.25]], prof: 0.4, cor: "#1d4e89" },
    { f: "perfil", p: [0, 0, 0.005], pts: [[-0.56, -0.15], [0.55, -0.15], [0.5, -0.25], [-0.5, -0.25]], prof: 0.42, cor: C.vermelho },
    { f: "caixa", p: [0, 0.08, 0], e: [1.28, 0.04, 0.42], cor: C.branco },
    ...[-0.35, -0.15, 0.05, 0.25].map((x): Forma => ({ f: "cilindro", p: [x, -0.04, 0.215], r: [PI / 2, 0, 0], e: [0.07, 0.01, 0.07], cor: C.branco })),
  ] },
  microscopio: { formas: [
    { f: "caixa", p: [0, -0.5, 0], e: [0.62, 0.1, 0.42], cor: C.escuro },
    { f: "cilindro", p: [-0.05, -0.32, 0], e: [0.12, 0.04, 0.12], cor: "#fff3a3", luz: "#ffe066" },
    { f: "perfil", pts: [[0.1, -0.46], [0.24, -0.46], [0.24, 0.22], [0.06, 0.44], [-0.04, 0.36], [0.1, 0.18]], prof: 0.12, cor: "#dfe4ea" },
    { f: "caixa", p: [-0.06, -0.13, 0], e: [0.42, 0.04, 0.32], cor: C.escuro },
    { f: "caixa", p: [-0.06, -0.1, 0], e: [0.2, 0.012, 0.1], cor: "#9fd8ff" },
    { f: "cilindro", p: [-0.01, -0.03, 0], r: [0, 0, 0.35], e: [0.07, 0.12, 0.07], cor: C.metal },
    { f: "cilindro", p: [-0.1, 0.24, 0], r: [0, 0, 0.35], e: [0.15, 0.5, 0.15], cor: "#eef1f5" },
    { f: "cilindro", p: [-0.2, 0.5, 0], r: [0, 0, 0.35], e: [0.11, 0.12, 0.11], cor: C.escuro },
    { f: "cilindro", p: [0.17, 0.02, 0.08], r: [PI / 2, 0, 0], e: [0.15, 0.04, 0.15], cor: C.escuro },
  ] },
  tubo_ensaio: { inclina: 0.25, formas: [
    { f: "cilindro", p: [0, 0.27, 0], e: [0.24, 0.46, 0.24], cor: "#e4f3ff" },
    { f: "toro", p: [0, 0.5, 0], r: [PI / 2, 0, 0], e: 0.27, tubo: 0.1, cor: "#e4f3ff" },
    { f: "cilindro", p: [0, -0.13, 0], e: [0.235, 0.36, 0.235], cor: "#5cd68a" },
    { f: "esfera", p: [0, -0.31, 0], e: 0.235, cor: "#5cd68a" },
    { f: "esfera", p: [0.03, -0.2, 0.11], e: 0.05, cor: "#c9f7da" },
    { f: "esfera", p: [-0.04, -0.06, 0.11], e: 0.04, cor: "#c9f7da" },
    { f: "esfera", p: [0.02, 0.06, 0.12], e: 0.035, cor: "#c9f7da" },
    { f: "caixa", p: [-0.06, 0.28, 0.12], e: [0.025, 0.32, 0.01], cor: "#ffffff" },
  ] },
  cerebro: { formas: [
    { f: "cilindro", p: [0.12, -0.36, 0], r: [0, 0, 0.3], e: [0.12, 0.26, 0.12], cor: "#e88aa0" },
    { f: "esfera", p: [0.25, -0.26, 0], e: [0.32, 0.2, 0.3], cor: "#e88aa0" },
    { f: "esfera", p: [0, 0.05, 0], e: [0.95, 0.7, 0.7], cor: "#f4a6b7" },
    ...([[-0.3, 0.2], [-0.04, 0.28], [0.22, 0.22], [0.36, 0.02], [-0.38, -0.04], [-0.14, 0.04], [0.1, 0.0], [-0.16, -0.17], [0.12, -0.15]] as P2[]).map(([x, y], i) => sobre([0.475, 0.35, 0.35], [0, 0.05, 0], x, y, [0.26, 0.2, 0.1], i % 2 ? "#ef8fa6" : "#f7b3c2", 0.03)).map((f): Forma => ({ ...f, so3d: true })),
    ...[[[-0.4, 0.12], [-0.25, 0.2], [-0.1, 0.12], [0.06, 0.22], [0.22, 0.14], [0.36, 0.2]], [[-0.36, -0.08], [-0.2, 0.0], [-0.05, -0.08], [0.1, 0.02], [0.28, -0.06]], [[-0.02, 0.36], [0.02, 0.26], [-0.04, 0.16]], [[-0.22, -0.22], [-0.08, -0.16], [0.06, -0.24]]].map((l): Forma => ({ f: "perfil", p: [0, 0, 0.33], pts: faixa(l as P2[], 0.035), prof: 0.02, cor: "#c9607a", so2d: true })),
  ] },
  dna: { formas: Array.from({ length: 10 }, (_, i): Forma[] => { const t = i / 9, y = -0.6 + 1.2 * t, a = t * 2 * PI * 1.25, c = Math.cos(a) * 0.25, s = Math.sin(a) * 0.25;
    return [
      { f: "cilindro", p: [0, y, 0], r: [0, -a, PI / 2], e: [0.045, 0.5, 0.045], cor: i % 2 ? "#ffd166" : "#06d6a0" },
      { f: "esfera", p: [c, y, s], e: 0.13, cor: "#3a86c8" },
      { f: "esfera", p: [-c, y, -s], e: 0.13, cor: C.vermelho },
    ]; }).flat() },
  oculos: { formas: [
    ...[-1, 1].map((s): Forma => ({ f: "caixa", p: [s * 0.48, 0.06, -0.25], e: [0.03, 0.03, 0.5], cor: C.escuro, so3d: true })),
    ...[-1, 1].map((s): Forma => ({ f: "cilindro", p: [s * 0.26, 0, 0], r: [PI / 2, 0, 0], e: [0.36, 0.02, 0.3], cor: "#cfeeff" })),
    ...[-1, 1].map((s): Forma => ({ f: "esfera", p: [s * 0.26 - 0.07, 0.06, 0.02], r: [0, 0, 0.6], e: [0.1, 0.05, 0.01], cor: "#ffffff" })),
    ...[-1, 1].map((s): Forma => ({ f: "toro", p: [s * 0.26, 0, 0], e: [0.44, 0.38, 0.44], tubo: 0.08, cor: C.escuro })),
    { f: "toro", p: [0, 0.03, 0], e: 0.14, tubo: 0.14, arco: PI, cor: C.escuro },
  ] },
  chapeu: { formas: [
    { f: "cilindro", p: [0, -0.3, 0], e: [1.0, 0.06, 1.0], cor: "#22223a" },
    { f: "cilindro", p: [0, 0.03, 0], e: [0.62, 0.62, 0.62], topo: 1.06, cor: C.escuro },
    { f: "cilindro", p: [0, -0.19, 0], e: [0.64, 0.13, 0.64], cor: C.vermelho },
    { f: "cilindro", p: [0, 0.345, 0], e: [0.66, 0.03, 0.66], cor: "#3d3f5c" },
  ] },
  ampulheta: { formas: [
    ...[-1, 1].map((s): Forma => ({ f: "cilindro", p: [s * 0.3, 0, -0.12], e: [0.05, 1.0, 0.05], cor: C.madeira, so3d: true })),
    { f: "torno", pts: [[0, -0.48], [0.22, -0.48], [0.22, -0.35], [0.04, -0.03], [0.04, 0.03], [0.22, 0.35], [0.22, 0.48], [0, 0.48]], cor: "#dff3ff" },
    { f: "torno", pts: [[0, 0.06], [0.06, 0.06], [0.15, 0.22], [0.226, 0.33], [0.226, 0.36], [0, 0.36]], cor: "#e9b949" },
    { f: "torno", pts: [[0, -0.48], [0.226, -0.48], [0.226, -0.37], [0.12, -0.26], [0, -0.22]], cor: "#e9b949" },
    { f: "cilindro", p: [0, -0.12, 0], e: [0.02, 0.2, 0.02], cor: "#e9b949" },
    { f: "caixa", p: [0, 0.53, 0], e: [0.72, 0.08, 0.42], cor: C.madeiraE },
    { f: "caixa", p: [0, -0.53, 0], e: [0.72, 0.08, 0.42], cor: C.madeiraE },
    ...[-1, 1].map((s): Forma => ({ f: "cilindro", p: [s * 0.3, 0, 0.12], e: [0.05, 1.0, 0.05], cor: C.madeira })),
  ] },
  pergaminho: { formas: [
    { f: "caixa", e: [0.8, 0.9, 0.02], cor: "#f3e2b8" },
    ...[0.25, 0.13, 0.01, -0.11].map((y, i): Forma => ({ f: "caixa", p: [i === 3 ? -0.08 : 0, y, 0.015], e: [i === 3 ? 0.34 : 0.5, 0.03, 0.005], cor: "#a08050" })),
    { f: "cilindro", p: [0.2, -0.27, 0.02], r: [PI / 2, 0, 0], e: [0.14, 0.03, 0.14], cor: "#c1121f" },
    ...[0.47, -0.47].map((y): Forma => ({ f: "cilindro", p: [0, y, 0.03], r: [0, 0, PI / 2], e: [0.14, 0.92, 0.14], cor: "#e8d29a" })),
    ...[0.47, -0.47].flatMap((y) => [-1, 1].map((s): Forma => ({ f: "cilindro", p: [s * 0.5, y, 0.03], r: [0, 0, PI / 2], e: [0.09, 0.1, 0.09], cor: C.madeiraE }))),
  ] },
  radio: { formas: [
    { f: "cilindro", p: [0.42, 0.62, 0], r: [0, 0, -0.3], e: [0.025, 0.6, 0.025], cor: C.metal },
    { f: "esfera", p: [0.51, 0.9, 0], e: 0.05, cor: C.metal },
    { f: "toro", p: [0, 0.34, 0], e: [0.6, 0.36, 0.6], tubo: 0.06, arco: PI, cor: C.escuro },
    { f: "caixa", e: [1.1, 0.68, 0.32], cor: "#d9653b" },
    { f: "caixa", p: [0, -0.02, 0.165], e: [1.0, 0.56, 0.01], cor: "#f3e2c0" },
    { f: "cilindro", p: [-0.22, -0.03, 0.175], r: [PI / 2, 0, 0], e: [0.42, 0.02, 0.42], cor: "#6b4a3a" },
    { f: "toro", p: [-0.22, -0.03, 0.185], e: 0.28, tubo: 0.06, cor: "#3a2414" },
    { f: "cilindro", p: [-0.22, -0.03, 0.19], r: [PI / 2, 0, 0], e: [0.08, 0.01, 0.08], cor: "#3a2414" },
    { f: "caixa", p: [0.27, 0.12, 0.175], e: [0.34, 0.14, 0.01], cor: "#fff3a3", luz: "#ffe9a0" },
    { f: "caixa", p: [0.24, 0.12, 0.182], e: [0.015, 0.12, 0.005], cor: C.vermelho },
    ...[0.17, 0.37].map((x): Forma => ({ f: "cilindro", p: [x, -0.15, 0.18], r: [PI / 2, 0, 0], e: [0.13, 0.05, 0.13], cor: C.escuro })),
  ] },
  sorvete: { formas: [
    { f: "cone", p: [0, -0.27, 0], r: [PI, 0, 0], e: [0.42, 0.72, 0.42], cor: "#d9963f" },
    { f: "caixa", p: [-0.04, -0.22, 0.13], r: [0, 0, 0.75], e: [0.02, 0.4, 0.01], cor: "#a86a2a" },
    { f: "caixa", p: [0.04, -0.22, 0.13], r: [0, 0, -0.75], e: [0.02, 0.4, 0.01], cor: "#a86a2a" },
    { f: "esfera", p: [0, 0.16, 0], e: [0.5, 0.42, 0.5], cor: "#fff1d0" },
    { f: "esfera", p: [0, 0.44, 0], e: [0.42, 0.36, 0.42], cor: "#ff8fab" },
    { f: "cilindro", p: [0.03, 0.72, 0], r: [0, 0, -0.4], e: [0.02, 0.12, 0.02], cor: "#3a8f3a" },
    { f: "esfera", p: [0, 0.65, 0], e: 0.13, cor: C.vermelho },
    ...([[-0.1, 0.5, "#06d6a0"], [0.09, 0.42, "#ffd166"], [0.0, 0.36, "#4a90d9"], [-0.13, 0.2, "#ef476f"], [0.12, 0.14, "#06d6a0"]] as [number, number, string][]).map(([x, y, cor], i): Forma => sobre(i < 3 ? [0.21, 0.18, 0.21] : [0.25, 0.21, 0.25], i < 3 ? [0, 0.44, 0] : [0, 0.16, 0], x, y, [0.06, 0.02, 0.02], cor, 0)),
  ] },
  bolo: { formas: [
    { f: "cilindro", p: [0, -0.5, 0], e: [1.06, 0.04, 1.06], cor: C.branco },
    { f: "cilindro", p: [0, -0.3, 0], e: [0.9, 0.36, 0.9], cor: "#f7c6d0" },
    { f: "cilindro", p: [0, -0.13, 0], e: [0.92, 0.06, 0.92], cor: C.branco },
    ...[-1, -0.5, 0, 0.5, 1].map((a): Forma => ({ f: "capsula", p: [0.45 * Math.sin(a), -0.2, 0.45 * Math.cos(a)], e: [0.08, 0.16, 0.06], cor: C.branco })),
    { f: "cilindro", p: [0, 0.03, 0], e: [0.62, 0.3, 0.62], cor: "#f7c6d0" },
    { f: "cilindro", p: [0, 0.18, 0], e: [0.64, 0.05, 0.64], cor: C.branco },
    ...[-0.15, 0, 0.15].flatMap((x, i): Forma[] => [
      { f: "cilindro", p: [x, 0.29, 0], e: [0.05, 0.18, 0.05], cor: ["#4a90d9", "#ffd166", "#06d6a0"][i] },
      { f: "perfil", p: [x, 0.38, 0], pts: gota(0, 0, 0.07, 0.13), prof: 0.03, cor: "#ffb703", luz: "#ffb703" },
    ]),
  ] },
  hamburguer: { formas: [
    { f: "cilindro", p: [0, -0.3, 0], e: [0.9, 0.16, 0.9], base: 0.88, cor: "#e0a15a" },
    { f: "cilindro", p: [0, -0.16, 0], e: [0.96, 0.14, 0.96], cor: "#6b3e26" },
    { f: "caixa", p: [0, -0.08, 0], r: [0, PI / 4, 0], e: [0.76, 0.04, 0.76], cor: C.ouro },
    { f: "cilindro", p: [0, -0.04, 0], e: [1.0, 0.05, 1.0], cor: "#6cc04a" },
    { f: "cilindro", p: [0, 0.0, 0], e: [0.86, 0.05, 0.86], cor: C.vermelho },
    { f: "esfera", p: [0, 0.03, 0], meia: true, e: [0.92, 0.56, 0.92], cor: "#e8a85c" },
    ...([[-0.2, 0.15], [0.05, 0.22], [0.25, 0.12], [-0.05, 0.1], [0.12, 0.27], [-0.25, 0.06]] as P2[]).map(([x, y]) => sobre([0.46, 0.28, 0.46], [0, 0.03, 0], x, y, [0.06, 0.03, 0.025], "#fff1d0", 0)),
  ] },
  banana: { formas: [
    { f: "toro", r: [0, 0, -PI / 2 - 1.0], e: 1.2, tubo: 0.1, arco: 2.0, cor: "#ffd84d" },
    { f: "esfera", p: [-0.48 * Math.sin(1.0), -0.48 * Math.cos(1.0), 0], e: 0.24, cor: "#ffd84d", so3d: true },
    { f: "esfera", p: [0.48 * Math.sin(1.0), -0.48 * Math.cos(1.0), 0], e: 0.24, cor: "#ffd84d", so3d: true },
    { f: "esfera", p: [-0.48 * Math.sin(1.0) - 0.07, -0.48 * Math.cos(1.0) + 0.05, 0], e: 0.09, cor: "#5a3a1a" },
    { f: "cilindro", p: [0.44, -0.2, 0], r: [0, 0, -0.57], e: [0.08, 0.18, 0.08], cor: "#8a6a2a" },
    { f: "caixa", p: [0, -0.48, 0.1], e: [0.5, 0.02, 0.01], cor: "#e0b52f", so3d: true },
  ] },
  globo: { formas: [
    { f: "cilindro", p: [0, -0.62, 0], e: [0.5, 0.06, 0.5], cor: C.madeiraE },
    { f: "cilindro", p: [0, -0.52, 0], e: [0.06, 0.16, 0.06], cor: C.madeiraE },
    { f: "esfera", e: 0.9, cor: "#4aa3df" },
    ...([[-0.12, 0.12, 0.3, 0.36], [0.18, -0.12, 0.2, 0.3], [0.14, 0.26, 0.22, 0.12], [-0.22, -0.22, 0.14, 0.1]] as [number, number, number, number][]).map(([x, y, w, h]) => sobre([0.45, 0.45, 0.45], [0, 0, 0], x, y, [w, h, 0.06], "#6cc04a", 0.015)),
    { f: "toro", r: [0, 0, 0.4], e: 1.06, tubo: 0.03, cor: C.ouro },
  ] },
  diamante: { formas: [
    { f: "prisma", p: [0, -0.18, 0], lados: 8, topo: 1, base: 0, e: [0.9, 0.56, 0.9], cor: "#5ec8ff" },
    { f: "prisma", p: [0, 0.2, 0], lados: 8, topo: 0.6, base: 1, e: [0.9, 0.2, 0.9], cor: "#8fdcff" },
    { f: "perfil", p: [0, 0, 0.3], pts: [[-0.16, 0.1], [0.02, 0.1], [-0.02, -0.3]], prof: 0.01, cor: "#d6f5ff" },
    { f: "perfil", p: [0, 0, 0.42], pts: [[-0.1, 0.12], [0.1, 0.12], [0.06, 0.27], [-0.06, 0.27]], prof: 0.01, cor: "#d6f5ff" },
    { f: "perfil", p: [0.36, 0.36, 0.4], pts: estrela(0.1, 0.03), prof: 0.02, cor: "#ffffff", luz: "#ffffff" },
  ] },
  bau: { formas: [
    { f: "cilindro", p: [0, 0.1, 0], r: [0, 0, PI / 2], e: [0.56, 0.95, 0.56], cor: "#8a5530" },
    ...[-0.3, 0.3].map((x): Forma => ({ f: "cilindro", p: [x, 0.1, 0], r: [0, 0, PI / 2], e: [0.58, 0.08, 0.58], cor: C.ouroE })),
    { f: "caixa", p: [0, -0.15, 0], e: [0.95, 0.5, 0.56], cor: C.madeira },
    ...[-0.3, 0.3].map((x): Forma => ({ f: "caixa", p: [x, -0.15, 0], e: [0.08, 0.52, 0.58], cor: C.ouroE })),
    { f: "caixa", p: [0, 0.1, 0], e: [0.97, 0.04, 0.58], cor: C.ouroE },
    { f: "caixa", p: [0, 0.02, 0.29], e: [0.14, 0.18, 0.03], cor: C.ouro },
    { f: "esfera", p: [0, 0.03, 0.31], e: [0.04, 0.06, 0.02], cor: C.tinta },
  ] },
  bomba: { formas: [
    { f: "esfera", e: 0.8, cor: "#2b2d42" },
    { f: "esfera", p: [-0.16, 0.16, 0.3], r: [0, 0, 0.7], e: [0.16, 0.09, 0.04], cor: "#8d93a8" },
    { f: "cilindro", p: [0.17, 0.35, 0], r: [0, 0, -0.45], e: [0.22, 0.14, 0.22], cor: C.metal },
    { f: "capsula", p: [0.28, 0.5, 0], r: [0, 0, -0.8], e: [0.05, 0.24, 0.05], cor: "#c9a77a" },
    { f: "perfil", p: [0.37, 0.59, 0.02], pts: estrela(0.13, 0.05), prof: 0.03, cor: "#ff9f1c", luz: "#ff9f1c" },
    { f: "perfil", p: [0.37, 0.59, 0.05], pts: estrela(0.07, 0.03), prof: 0.02, cor: "#fff3a3", luz: "#fff3a3" },
  ] },
  lapis: { inclina: -0.7, formas: [
    { f: "prisma", lados: 6, e: [0.18, 0.9, 0.18], cor: C.ouro },
    { f: "cilindro", p: [0, 0.5, 0], e: [0.19, 0.1, 0.19], cor: C.metal },
    { f: "capsula", p: [0, 0.6, 0], e: [0.18, 0.18, 0.18], cor: "#f28ca0" },
    { f: "cilindro", p: [0, -0.55, 0], e: [0.18, 0.2, 0.18], topo: 1, base: 0.28, cor: "#f1d1a0" },
    { f: "cone", p: [0, -0.68, 0], r: [PI, 0, 0], e: [0.05, 0.08, 0.05], cor: C.escuro },
    { f: "caixa", p: [0.03, 0, 0.085], e: [0.03, 0.88, 0.01], cor: "#f0b429" },
  ] },
  arvore_natal: { formas: [
    { f: "cilindro", p: [0, -0.62, 0], e: [0.14, 0.18, 0.14], cor: C.madeiraE },
    { f: "cone", p: [0, -0.3, 0], e: [0.9, 0.52, 0.9], cor: "#2e8b57" },
    { f: "cone", p: [0, 0.0, 0], e: [0.7, 0.46, 0.7], cor: "#33a062" },
    { f: "cone", p: [0, 0.28, 0], e: [0.5, 0.4, 0.5], cor: "#3cb371" },
    ...([[-0.15, -0.42, 0.3, C.vermelho], [0.18, -0.44, 0.28, C.ouro], [0.1, -0.12, 0.23, "#4a90d9"], [-0.12, -0.14, 0.22, C.vermelho], [-0.05, 0.18, 0.15, C.ouro], [0.06, 0.24, 0.12, "#4a90d9"]] as [number, number, number, string][]).map(([x, y, z, cor]): Forma => ({ f: "esfera", p: [x, y, z], e: 0.1, cor })),
    { f: "perfil", p: [0, 0.56, 0], pts: estrela(0.14, 0.06), prof: 0.05, cor: C.ouro, luz: "#ffd23f" },
  ] },
};

export const temObjetoCat = (id?: string): id is string => !!id && Object.prototype.hasOwnProperty.call(OBJETOS_CAT, id);

/** Tamanho (lado maior, em metros) dos objetos que cabem na mão do boneco palito; os outros não vão para a mão. */
const NA_MAO: Record<string, number> = {
  martelo: 0.3, lupa: 0.26, garrafa: 0.26, xicara: 0.16, pizza: 0.24, maca: 0.14, ovo: 0.1, peixe: 0.3, mapa: 0.3, bussola: 0.16, vela: 0.24,
  espada: 0.7, escudo: 0.5, coroa: 0.26, dinheiro: 0.22, carta: 0.24, camera: 0.24, dado: 0.12, cadeado: 0.16, guarda_chuva: 0.75, pilula: 0.1,
  vacina: 0.2, dente: 0.14, microfone: 0.24, tubo_ensaio: 0.2, oculos: 0.18, chapeu: 0.32, ampulheta: 0.22, pergaminho: 0.3, sorvete: 0.24,
  hamburguer: 0.16, banana: 0.2, diamante: 0.14, bomba: 0.24, lapis: 0.22,
};
export const tamNaMao = (id: string): number => (temObjetoCat(id) ? (NA_MAO[id] || 0) * 1.8 : 0); // o palito tem ~2 m de altura de desenho

// ---------------------------------------------------------------- geometria (uma por forma, em tamanho 1)
const geoCache = new Map<string, THREE.BufferGeometry>();
export function geometria(f: Forma): THREE.BufferGeometry {
  const e = escala0(f), alongada = f.f === "capsula" ? Math.max(0, e[1] / e[0] - 1) : 0;
  const k = JSON.stringify([f.f, f.topo, f.base, f.lados, f.meia, f.tubo, f.arco, f.pts, f.prof, alongada]);
  const g0 = geoCache.get(k); if (g0) return g0;
  let g: THREE.BufferGeometry;
  switch (f.f) {
    case "caixa": g = new THREE.BoxGeometry(1, 1, 1); break;
    case "esfera": g = f.meia ? new THREE.SphereGeometry(0.5, 28, 14, 0, 2 * PI, 0, PI / 2) : new THREE.SphereGeometry(0.5, 28, 20); break;
    case "cilindro": g = new THREE.CylinderGeometry(0.5 * (f.topo ?? 1), 0.5 * (f.base ?? 1), 1, 28); break;
    case "prisma": g = new THREE.CylinderGeometry(0.5 * (f.topo ?? 1), 0.5 * (f.base ?? 1), 1, f.lados ?? 6); break;
    case "cone": g = new THREE.ConeGeometry(0.5, 1, 28); break;
    case "capsula": g = new THREE.CapsuleGeometry(0.5, alongada, 8, 20); break; // pontas redondas de verdade: escala [e0, e0, e2]
    case "toro": { const t = f.tubo ?? 0.12; g = new THREE.TorusGeometry(0.5 - t, t, 12, 40, f.arco ?? 2 * PI); break; }
    case "perfil": {
      const prof = f.prof ?? 0.1, s = new THREE.Shape((f.pts || []).map(([x, y]) => new THREE.Vector2(x, y)));
      g = new THREE.ExtrudeGeometry(s, { depth: prof, bevelEnabled: true, bevelThickness: Math.min(0.025, prof * 0.3), bevelSize: 0.012, bevelSegments: 2, curveSegments: 12 });
      g.translate(0, 0, -prof / 2); break;
    }
    case "torno": g = new THREE.LatheGeometry((f.pts || []).map(([x, y]) => new THREE.Vector2(Math.max(0, x), y)), 32); break;
  }
  geoCache.set(k, g); return g;
}
function escala0(f: Forma): V3 { return typeof f.e === "number" ? [f.e, f.e, f.e] : f.e || [1, 1, 1]; }
/** Escala do sólido: e = [largura, altura, profundidade]; a cápsula já nasce com o comprimento certo. */
export const escala = (f: Forma): V3 => { const e = escala0(f); return f.f === "capsula" ? [e[0], e[0], e[2]] : e; };

// ---------------------------------------------------------------- silhueta vista de frente (papel e recorte)
export type Peca2D = { pts: P2[]; buraco?: P2[]; cor: string; luz?: string; z: number };
export type Contornos = { pecas: Peca2D[]; k: number; cx: number; cy: number; larg: number; alt: number; inclina: number };

function casco(l: P2[]): P2[] { // casco convexo (cadeia monótona)
  const p = [...l].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return p;
  const cruz = (o: P2, a: P2, b: P2) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const baixo: P2[] = [], cima: P2[] = [];
  for (const q of p) { while (baixo.length >= 2 && cruz(baixo[baixo.length - 2], baixo[baixo.length - 1], q) <= 0) baixo.pop(); baixo.push(q); }
  for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (cima.length >= 2 && cruz(cima[cima.length - 2], cima[cima.length - 1], q) <= 0) cima.pop(); cima.push(q); }
  return baixo.slice(0, -1).concat(cima.slice(0, -1));
}

const contCache = new Map<string, Contornos>();
export function contornos(id: string): Contornos {
  const c0 = contCache.get(id); if (c0) return c0;
  const o = OBJETOS_CAT[id];
  const inc = new THREE.Matrix4().makeRotationZ(o.inclina || 0);
  const brutas: Peca2D[] = o.formas.filter((f) => !f.so3d).map((f, i) => {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(...(f.p || [0, 0, 0])), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(f.r || [0, 0, 0]))), new THREE.Vector3(...escala(f))).premultiply(inc);
    const proj = (x: number, y: number, z = 0): P2 => { const v = new THREE.Vector3(x, y, z).applyMatrix4(m); return [v.x, v.y]; };
    const nz = Math.abs(new THREE.Vector3(0, 0, 1).applyEuler(new THREE.Euler(...(f.r || [0, 0, 0]))).z); // a face plana olha para a câmera?
    const z = (f.p?.[2] || 0) + i * 1e-4;
    if (f.f === "perfil" && nz > 0.5) return { pts: (f.pts || []).map(([x, y]) => proj(x, y)), cor: f.cor, luz: f.luz, z };
    if (f.f === "torno" && nz > 0.5) { const l = f.pts || []; return { pts: [...l.map(([x, y]) => proj(x, y)), ...[...l].reverse().map(([x, y]) => proj(-x, y))], cor: f.cor, luz: f.luz, z }; } // eixo de pé: o perfil espelhado
    if (f.f === "toro" && nz > 0.3) {
      const t = f.tubo ?? 0.12, R = 0.5 - t, arco = f.arco ?? 2 * PI, n = 40, cheio = arco >= 2 * PI - 1e-3;
      const fora = Array.from({ length: n + (cheio ? 0 : 1) }, (_, j) => { const a = (arco * j) / n; return proj(Math.cos(a) * (R + t), Math.sin(a) * (R + t)); });
      const dentro = Array.from({ length: n + (cheio ? 0 : 1) }, (_, j) => { const a = (arco * j) / n; return proj(Math.cos(a) * (R - t), Math.sin(a) * (R - t)); });
      return cheio ? { pts: fora, buraco: dentro, cor: f.cor, luz: f.luz, z } : { pts: [...fora, ...dentro.reverse()], cor: f.cor, luz: f.luz, z };
    }
    const pos = geometria(f).getAttribute("position"), l: P2[] = [];
    for (let j = 0; j < pos.count; j++) l.push(proj(pos.getX(j), pos.getY(j), pos.getZ(j)));
    return { pts: casco(l), cor: f.cor, luz: f.luz, z };
  });
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const p of brutas) for (const [x, y] of p.pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const k = (1.2 * (o.tam ?? 1)) / Math.max(x1 - x0, y1 - y0), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const n = (l: P2[]) => l.map(([x, y]) => [(x - cx) * k, (y - cy) * k] as P2);
  const pecas = brutas.map((p) => ({ ...p, pts: n(p.pts), buraco: p.buraco && n(p.buraco) })).sort((a, b) => a.z - b.z);
  const r: Contornos = { pecas, k, cx, cy, larg: (x1 - x0) * k, alt: (y1 - y0) * k, inclina: o.inclina || 0 };
  contCache.set(id, r); return r;
}

// ---------------------------------------------------------------- papel: peças de cartolina empilhadas
export type FazCartao = (pts: P2[], cor: string, semente: number, buracos?: P2[][], espessura?: number) => THREE.Object3D;
const papelCache = new Map<string, THREE.Object3D>();
/** Monta o objeto como peças de cartolina (base em y = 0), da mais funda para a da frente. */
export function objetoPapelCat(id: string, cartao: FazCartao): { obj: THREE.Object3D; alt: number } {
  const c = contornos(id);
  if (!papelCache.has(id)) {
    const n = c.pecas.length, g = new THREE.Group(), passo = Math.min(0.045, 0.32 / Math.max(1, n - 1)); // muitas peças: pilha mais rasa (senão elas se descolam vistas de cima)
    c.pecas.forEach((p, i) => {
      const sobe = (l: P2[]) => l.map(([x, y]) => [x, y + c.alt / 2] as P2);
      const card = cartao(sobe(p.pts), p.cor, 400 + i * 13 + id.length * 7, p.buraco ? [sobe(p.buraco)] : undefined, Math.min(0.04, passo * 0.85));
      card.position.z = (i - (n - 1) / 2) * passo;
      g.add(card);
    });
    papelCache.set(id, g);
  }
  return { obj: papelCache.get(id)!.clone(), alt: c.alt };
}
