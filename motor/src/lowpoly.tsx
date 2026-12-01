// Kit de objetos low-poly "HD" (referência de estilo: modelos facetados de poucos mil triângulos, cores foscas,
// cada face com o tom levemente diferente, quinas chanfradas e sombra macia). Feito em código:
// - quinas chanfradas de verdade (RoundedBox com 1 segmento = um chanfro facetado);
// - sombreamento chapado (flatShading) e cor por face com variação determinística;
// - oclusão de ambiente "pintada" nos vértices: a base de cada peça escurece, o alto clareia um pouco
//   (o "AO assado" que dá peso aos modelos HD);
// - tubos e mangueiras por curva (TubeGeometry de poucos lados), com anéis sanfonados ao longo dela.
import React, { useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { aleatorio } from "./tempo";

type V3 = [number, number, number];
/** Parte: geometria + cor + transformação. Uma peça = várias partes fundidas numa malha só (um draw call). */
type Parte = { g: THREE.BufferGeometry; cor: string; p?: V3; r?: V3; s?: V3; varia?: number; brilho?: boolean };
const cachePeca = new Map<string, THREE.BufferGeometry>();
const mat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.8, metalness: 0.04 });
const matBrilho = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.32, metalness: 0.3 });

function montar(chave: string, partes: Parte[], sem = 1, ao = 0.38) {
  if (cachePeca.has(chave)) return cachePeca.get(chave)!;
  const r = aleatorio(sem * 97 + chave.length);
  const gs = partes.map((pt) => {
    const g = pt.g.index ? pt.g.toNonIndexed() : pt.g.clone();
    g.deleteAttribute("uv"); g.deleteAttribute("normal"); if (g.getAttribute("uv1")) g.deleteAttribute("uv1");
    const m = new THREE.Matrix4().compose(new THREE.Vector3(...(pt.p || [0, 0, 0])), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(pt.r || [0, 0, 0]))), new THREE.Vector3(...(pt.s || [1, 1, 1])));
    g.applyMatrix4(m);
    const n = g.getAttribute("position").count, cor = new THREE.Color(pt.cor), cs = new Float32Array(n * 3), v = pt.varia ?? 0.06;
    for (let i = 0; i < n; i += 3) { const k = 1 + (r() - 0.5) * 2 * v; for (let j = 0; j < 3; j++) { cs[(i + j) * 3] = cor.r * k; cs[(i + j) * 3 + 1] = cor.g * k; cs[(i + j) * 3 + 2] = cor.b * k; } }
    g.setAttribute("color", new THREE.BufferAttribute(cs, 3));
    return g;
  });
  const out = mergeGeometries(gs, false)!;
  // oclusão de ambiente pela altura na peça inteira (base escura → alto claro)
  out.computeBoundingBox(); const bb = out.boundingBox!, h = Math.max(0.001, bb.max.y - bb.min.y);
  const pos = out.getAttribute("position"), col = out.getAttribute("color");
  for (let i = 0; i < pos.count; i++) {
    const y = (pos.getY(i) - bb.min.y) / h, k = Math.min(1.08, 1 - ao + ao * Math.pow(Math.min(1, y * 1.8), 0.7) + 0.06 * y);
    col.setXYZ(i, Math.min(1, col.getX(i) * k), Math.min(1, col.getY(i) * k), Math.min(1, col.getZ(i) * k));
  }
  out.computeVertexNormals(); cachePeca.set(chave, out); return out;
}
type Props = { position?: V3; rotation?: V3; scale?: number };
const Peca: React.FC<{ geo: THREE.BufferGeometry; brilho?: boolean } & Props> = ({ geo, brilho, ...rest }) =>
  <mesh geometry={geo} material={brilho ? matBrilho : mat} castShadow receiveShadow {...rest} />;

// ---------------------------------------------------------------- formas básicas (poucos lados)
const caixa = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
/** caixa com chanfro facetado nas quinas */
const cx = (w: number, h: number, d: number, c = 0.03) => new RoundedBoxGeometry(w, h, d, 1, Math.min(c, w / 2.1, h / 2.1, d / 2.1));
const cil = (r0: number, r1: number, h: number, n = 10) => new THREE.CylinderGeometry(r0, r1, h, n);
const esf = (r: number, w = 12, h = 9) => new THREE.SphereGeometry(r, w, h);
const ico = (r: number, d = 0) => new THREE.IcosahedronGeometry(r, d);
const anel = (r: number, t: number, rs = 6, ts = 14) => new THREE.TorusGeometry(r, t, rs, ts);
/** tubo por uma curva de pontos (mangueira, cabo) */
const tubo = (pts: V3[], raio: number, seg = 16, lados = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, raio, lados, false);
/** anéis de sanfona ao longo de uma curva */
const sanfona = (pts: V3[], raio: number, cor: string, n = 12): Parte[] => {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  return Array.from({ length: n }, (_, i) => { const u = (i + 0.5) / n, p = c.getPointAt(u), tg = c.getTangentAt(u); const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), tg); const e = new THREE.Euler().setFromQuaternion(q); return { g: anel(raio * 1.18, raio * 0.32, 4, 10), cor, p: [p.x, p.y, p.z], r: [e.x, e.y, e.z] }; });
};

// ---------------------------------------------------------------- objetos
/** Caixa de carga: corpo chanfrado, cantoneiras, cintas, alças e etiqueta */
export const CaixaCarga: React.FC<{ cor?: string; sem?: number } & Props> = ({ cor = "#d9a441", sem = 1, ...rest }) => {
  const geo = useMemo(() => montar("caixa" + cor + sem, [
    { g: cx(0.8, 0.58, 0.6, 0.05), cor, p: [0, 0.3, 0] },
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].flatMap(([sx, sz]): Parte[] => [0.06, 0.54].map((y) => ({ g: cx(0.12, 0.12, 0.12, 0.02), cor: "#3b4252", p: [sx * 0.36, y, sz * 0.26] }))),
    ...[-0.2, 0.2].map((x): Parte => ({ g: cx(0.07, 0.62, 0.63, 0.01), cor: "#2b3c6e", p: [x, 0.3, 0] })),
    ...[-1, 1].map((s): Parte => ({ g: cx(0.05, 0.06, 0.22, 0.015), cor: "#3b4252", p: [s * 0.41, 0.44, 0] })),
    { g: cx(0.24, 0.15, 0.02, 0.005), cor: "#f4f1ea", p: [0, 0.33, 0.305], varia: 0.01 },
    { g: caixa(0.16, 0.02, 0.005), cor: "#d62839", p: [0, 0.37, 0.317], varia: 0 },
  ], sem), [cor, sem]);
  return <Peca geo={geo} {...rest} />;
};
/** Cadeira giratória: assento e encosto chanfrados, braços, coluna a gás e base estrela com rodinhas */
export const Cadeira: React.FC<{ cor?: string } & Props> = ({ cor = "#2f5fd6", ...rest }) => {
  const geo = useMemo(() => montar("cadeira" + cor, [
    { g: cx(0.5, 0.1, 0.48, 0.04), cor, p: [0, 0.5, 0] }, { g: cx(0.44, 0.05, 0.4, 0.02), cor: "#3b4252", p: [0, 0.43, 0] },
    { g: cx(0.46, 0.55, 0.09, 0.04), cor, p: [0, 0.9, -0.24], r: [-0.12, 0, 0] },
    { g: cx(0.1, 0.32, 0.05, 0.015), cor: "#3b4252", p: [0, 0.6, -0.26], r: [-0.12, 0, 0] },
    { g: cil(0.03, 0.03, 0.34, 8), cor: "#9aa3b2", p: [0, 0.26, 0] }, { g: cil(0.05, 0.05, 0.12, 8), cor: "#3b4252", p: [0, 0.36, 0] },
    ...[0, 1, 2, 3, 4].map((i): Parte => ({ g: cx(0.05, 0.04, 0.3, 0.012), cor: "#3b4252", p: [Math.sin(i * 1.2566) * 0.15, 0.06, Math.cos(i * 1.2566) * 0.15], r: [0, i * 1.2566, 0] })),
    ...[0, 1, 2, 3, 4].map((i): Parte => ({ g: esf(0.035, 7, 5), cor: "#1d1a24", p: [Math.sin(i * 1.2566) * 0.29, 0.035, Math.cos(i * 1.2566) * 0.29] })),
    ...[-1, 1].flatMap((s): Parte[] => [{ g: cx(0.05, 0.05, 0.3, 0.015), cor: "#3b4252", p: [s * 0.27, 0.68, 0.0] }, { g: cil(0.015, 0.015, 0.16, 5), cor: "#9aa3b2", p: [s * 0.27, 0.6, -0.08] }]),
  ]), [cor]);
  return <Peca geo={geo} {...rest} />;
};
/** Planta em vaso: vaso facetado com borda, terra, caule e copa de folhas em icosaedros */
export const Planta: React.FC<{ sem?: number } & Props> = ({ sem = 3, ...rest }) => {
  const geo = useMemo(() => { const r = aleatorio(sem); return montar("planta" + sem, [
    { g: cil(0.19, 0.14, 0.34, 8), cor: "#c96a3b", p: [0, 0.17, 0] }, { g: cil(0.215, 0.205, 0.07, 8), cor: "#b25a30", p: [0, 0.36, 0] },
    { g: cil(0.18, 0.18, 0.02, 8), cor: "#4a3020", p: [0, 0.385, 0] },
    ...Array.from({ length: 3 }, (_, i): Parte => ({ g: cil(0.012, 0.016, 0.3, 5), cor: "#4f7a2f", p: [Math.cos(i * 2.1) * 0.04, 0.52, Math.sin(i * 2.1) * 0.04], r: [Math.sin(i * 2.1) * 0.3, 0, Math.cos(i * 2.1) * 0.3] })),
    ...Array.from({ length: 9 }, (_, i): Parte => { const a = i * 0.75 + r(), hh = 0.55 + r() * 0.4, d = 0.04 + r() * 0.16; return { g: ico(0.11 + r() * 0.07), cor: ["#3f9a45", "#5cb84a", "#2f7f3c", "#6cc455"][i % 4], p: [Math.cos(a) * d, hh, Math.sin(a) * d], s: [1, 1.25, 1], r: [r(), r(), r()], varia: 0.1 }; }),
  ], sem, 0.3); }, [sem]);
  return <Peca geo={geo} {...rest} />;
};
/** Capacete de astronauta: casco, anel de pescoço, viseira dourada (meia-esfera), lanterna e conectores */
export const Capacete: React.FC<Props> = (rest) => {
  const geo = useMemo(() => montar("capacete", [
    { g: esf(0.2, 14, 10), cor: "#eef1f5", p: [0, 0.22, 0] },
    { g: cil(0.16, 0.18, 0.08, 14), cor: "#9aa3b2", p: [0, 0.04, 0] }, { g: anel(0.175, 0.02, 5, 14), cor: "#f08a24", p: [0, 0.08, 0], r: [Math.PI / 2, 0, 0] },
    { g: new THREE.SphereGeometry(0.205, 14, 8, -Math.PI * 0.42, Math.PI * 0.84, Math.PI * 0.28, Math.PI * 0.42), cor: "#d9a441", p: [0, 0.22, 0], varia: 0.12 },
    { g: cx(0.07, 0.05, 0.06, 0.01), cor: "#3b4252", p: [0.19, 0.3, -0.02] }, { g: cil(0.018, 0.018, 0.02, 8), cor: "#fff3c4", p: [0.225, 0.3, -0.02], r: [0, 0, Math.PI / 2] },
    { g: cil(0.025, 0.025, 0.06, 6), cor: "#3b4252", p: [-0.12, 0.06, -0.1], r: [0.8, 0, 0] },
  ], 1, 0.25), []);
  return <Peca geo={geo} brilho {...rest} />;
};
/** Extintor: corpo, ombro, válvula, gatilho, mangueira curva com bico e etiqueta */
export const Extintor: React.FC<Props> = (rest) => {
  const geo = useMemo(() => montar("extintor", [
    { g: cil(0.09, 0.09, 0.44, 12), cor: "#d62839", p: [0, 0.24, 0] }, { g: esf(0.09, 12, 6), cor: "#d62839", p: [0, 0.46, 0], s: [1, 0.55, 1] },
    { g: cil(0.092, 0.092, 0.04, 12), cor: "#3b4252", p: [0, 0.03, 0] },
    { g: cil(0.03, 0.03, 0.08, 8), cor: "#c0c4cc", p: [0, 0.53, 0] }, { g: cx(0.16, 0.025, 0.035, 0.008), cor: "#3b4252", p: [0.04, 0.58, 0], r: [0, 0, -0.15] },
    { g: tubo([[0.03, 0.54, 0], [0.13, 0.5, 0.02], [0.12, 0.3, 0.06], [0.1, 0.2, 0.08]], 0.014, 12, 5), cor: "#1d1a24" },
    { g: cil(0.022, 0.012, 0.07, 6), cor: "#1d1a24", p: [0.1, 0.17, 0.08] },
    { g: cx(0.1, 0.13, 0.01, 0.003), cor: "#f4f1ea", p: [0, 0.26, 0.09], varia: 0.01 },
  ], 1, 0.3), []);
  return <Peca geo={geo} brilho {...rest} />;
};
/** Tanque de oxigênio com faixa, válvula e manômetro */
export const Tanque: React.FC<{ cor?: string } & Props> = ({ cor = "#2fa36a", ...rest }) => {
  const geo = useMemo(() => montar("tanque" + cor, [
    { g: new THREE.CapsuleGeometry(0.13, 0.6, 3, 12), cor, p: [0, 0.44, 0] },
    { g: cil(0.132, 0.132, 0.06, 12), cor: "#f4f1ea", p: [0, 0.55, 0] },
    { g: cil(0.04, 0.05, 0.1, 8), cor: "#9aa3b2", p: [0, 0.9, 0] }, { g: cx(0.14, 0.03, 0.03, 0.008), cor: "#3b4252", p: [0, 0.95, 0] },
    { g: cil(0.04, 0.04, 0.02, 10), cor: "#f4f1ea", p: [0.06, 0.88, 0.04], r: [Math.PI / 2, 0, 0] },
  ], 1, 0.3), [cor]);
  return <Peca geo={geo} brilho {...rest} />;
};
/** Mesa com tampo chanfrado, pés, notebook (tela acesa), caneca e papéis */
export const MesaNotebook: React.FC<Props> = (rest) => {
  const geo = useMemo(() => montar("mesa", [
    { g: cx(1.1, 0.06, 0.6, 0.02), cor: "#dfe4ec", p: [0, 0.75, 0] },
    ...[[-0.48, -0.24], [0.48, -0.24], [-0.48, 0.24], [0.48, 0.24]].map(([x, z]): Parte => ({ g: cil(0.025, 0.02, 0.72, 6), cor: "#7f8aa0", p: [x, 0.37, z] })),
    { g: cx(1.0, 0.03, 0.02, 0.005), cor: "#7f8aa0", p: [0, 0.2, -0.24] },
    { g: cx(0.42, 0.02, 0.3, 0.008), cor: "#3b4252", p: [-0.1, 0.79, 0.05] },
    { g: cx(0.42, 0.28, 0.02, 0.008), cor: "#3b4252", p: [-0.1, 0.93, -0.1], r: [-0.25, 0, 0] },
    { g: cil(0.045, 0.04, 0.1, 10), cor: "#f08a24", p: [0.32, 0.83, 0.08] }, { g: anel(0.03, 0.01, 4, 8), cor: "#f08a24", p: [0.37, 0.83, 0.08] },
    { g: cx(0.22, 0.008, 0.28, 0.002), cor: "#f4f1ea", p: [0.32, 0.785, -0.12], r: [0, 0.3, 0], varia: 0.01 },
  ], 1, 0.3), []);
  return <group {...rest}>
    <Peca geo={geo} />
    <mesh position={[-0.1, 0.935, -0.087]} rotation={[-0.25, 0, 0]}><planeGeometry args={[0.38, 0.24]} /><meshStandardMaterial color="#1d3a7a" emissive="#5fa8ff" emissiveIntensity={0.9} /></mesh>
  </group>;
};
/** Privada espacial: pedestal, bacia oval, assento, tampa aberta, caixa de trás, funil com mangueira sanfonada
 *  curva até a parede, alavanca e luzes */
export const Privada: React.FC<{ aperta?: number } & Props> = ({ aperta = 0, ...rest }) => {
  const geo = useMemo(() => {
    const curva: V3[] = [[0.18, 0.45, -0.32], [0.32, 0.55, -0.42], [0.36, 0.9, -0.45], [0.3, 1.25, -0.5]];
    return montar("privada", [
      { g: cil(0.17, 0.2, 0.3, 12), cor: "#dfe4ec", p: [0, 0.15, 0], s: [1, 1, 1.25] },
      { g: cil(0.22, 0.17, 0.16, 14), cor: "#eef1f5", p: [0, 0.38, 0.02], s: [1, 1, 1.3] },
      { g: anel(0.19, 0.04, 5, 16), cor: "#f4f1ea", p: [0, 0.465, 0.02], r: [Math.PI / 2, 0, 0], s: [1, 1.3, 1] },
      { g: cil(0.14, 0.08, 0.06, 14), cor: "#2b3c6e", p: [0, 0.455, 0.02], s: [1, 1, 1.3] },
      { g: cx(0.42, 0.04, 0.5, 0.015), cor: "#c7cfdb", p: [0, 0.68, -0.27], r: [-1.35, 0, 0] },
      { g: cx(0.5, 0.42, 0.2, 0.04), cor: "#dfe4ec", p: [0, 0.6, -0.42] },
      { g: cx(0.3, 0.1, 0.03, 0.01), cor: "#3b4252", p: [0, 0.68, -0.31] },
      { g: cx(0.46, 0.05, 0.06, 0.012), cor: "#f2c230", p: [0, 0.3, 0.27] },
      { g: tubo(curva, 0.05, 20, 7), cor: "#7f8aa0" }, ...sanfona(curva, 0.05, "#9aa3b2", 11),
      { g: cx(0.12, 0.09, 0.07, 0.015), cor: "#3b4252", p: [-0.3, 0.55, -0.1] },
    ], 1, 0.3);
  }, []);
  return <group {...rest}>
    <Peca geo={geo} />
    <group position={[-0.3, 0.6, -0.1]} rotation={[0, 0, -0.5 + aperta * 0.9]}><mesh position={[0, 0.08, 0]} castShadow><cylinderGeometry args={[0.015, 0.015, 0.16, 6]} /><meshStandardMaterial color="#d62839" flatShading /></mesh><mesh position={[0, 0.17, 0]}><sphereGeometry args={[0.03, 8, 6]} /><meshStandardMaterial color="#d62839" flatShading /></mesh></group>
    {[[-0.1, "#2fbf71"], [0, "#ffb703"], [0.1, "#ff4d4d"]].map(([x, c]) => <mesh key={c as string} position={[x as number, 0.68, -0.295]}><circleGeometry args={[0.018, 8]} /><meshStandardMaterial color={c as string} emissive={c as string} emissiveIntensity={1.4} /></mesh>)}
  </group>;
};
/** Prateleira de parede com potes e bolsas de comida */
export const Prateleira: React.FC<{ sem?: number } & Props> = ({ sem = 5, ...rest }) => {
  const geo = useMemo(() => { const r = aleatorio(sem); return montar("prat" + sem, [
    ...[0.4, 0.85].map((y): Parte => ({ g: cx(1.0, 0.04, 0.3, 0.01), cor: "#9aa3b2", p: [0, y, 0] })),
    ...[-0.48, 0.48].map((x): Parte => ({ g: cx(0.04, 0.95, 0.3, 0.01), cor: "#7f8aa0", p: [x, 0.5, 0] })),
    ...[0.42, 0.87].map((y): Parte => ({ g: cx(0.92, 0.012, 0.012, 0.003), cor: "#f2c230", p: [0, y + 0.06, 0.15] })),
    ...Array.from({ length: 8 }, (_, i): Parte => { const pote = r() > 0.5; return pote
      ? { g: cil(0.06, 0.06, 0.17, 8), cor: ["#e8425a", "#f2c230", "#2fa36a", "#2f6fd6"][Math.floor(r() * 4)], p: [-0.36 + (i % 4) * 0.24, (i < 4 ? 0.42 : 0.87) + 0.1, 0], varia: 0.08 }
      : { g: cx(0.15, 0.2, 0.07, 0.03), cor: ["#f08a24", "#c7cfdb", "#2f6fd6"][Math.floor(r() * 3)], p: [-0.36 + (i % 4) * 0.24, (i < 4 ? 0.42 : 0.87) + 0.12, 0], r: [0, (r() - 0.5) * 0.4, (r() - 0.5) * 0.2], varia: 0.08 }; }),
  ], sem, 0.25); }, [sem]);
  return <Peca geo={geo} {...rest} />;
};
/** Caixa de ferramentas: corpo, tampa, alça, travas e uma chave inglesa em cima */
export const CaixaFerramentas: React.FC<{ cor?: string } & Props> = ({ cor = "#d62839", ...rest }) => {
  const geo = useMemo(() => montar("ferr" + cor, [
    { g: cx(0.5, 0.2, 0.24, 0.03), cor, p: [0, 0.1, 0] }, { g: cx(0.52, 0.07, 0.26, 0.025), cor, p: [0, 0.235, 0] },
    { g: cx(0.3, 0.03, 0.04, 0.01), cor: "#3b4252", p: [0, 0.33, 0] }, ...[-1, 1].map((s): Parte => ({ g: cx(0.03, 0.08, 0.03, 0.008), cor: "#3b4252", p: [s * 0.14, 0.29, 0] })),
    ...[-1, 1].map((s): Parte => ({ g: cx(0.05, 0.05, 0.02, 0.008), cor: "#c0c4cc", p: [s * 0.16, 0.2, 0.125] })),
    { g: cx(0.26, 0.02, 0.04, 0.006), cor: "#9aa3b2", p: [0.05, 0.28, 0.07], r: [0, 0.4, 0] }, { g: anel(0.028, 0.012, 4, 8), cor: "#9aa3b2", p: [0.17, 0.28, 0.12], r: [Math.PI / 2, 0, 0] },
  ], 1, 0.3), [cor]);
  return <Peca geo={geo} brilho {...rest} />;
};
/** Kit de primeiros socorros na parede (caixa branca com cruz vermelha) */
export const KitSocorro: React.FC<Props> = (rest) => {
  const geo = useMemo(() => montar("socorro", [
    { g: cx(0.36, 0.28, 0.12, 0.03), cor: "#f4f6f8", p: [0, 0, 0] },
    { g: cx(0.08, 0.2, 0.01, 0.003), cor: "#d62839", p: [0, 0, 0.062], varia: 0 }, { g: cx(0.2, 0.08, 0.01, 0.003), cor: "#d62839", p: [0, 0, 0.063], varia: 0 },
    { g: cx(0.1, 0.03, 0.03, 0.008), cor: "#9aa3b2", p: [0, 0.155, 0] },
  ], 1, 0.15), []);
  return <Peca geo={geo} {...rest} />;
};
/** Bobina de cabo com o fio solto em curva */
export const Bobina: React.FC<{ cor?: string } & Props> = ({ cor = "#f2c230", ...rest }) => {
  const geo = useMemo(() => montar("bobina" + cor, [
    ...[-0.1, 0.1].map((z): Parte => ({ g: cil(0.2, 0.2, 0.03, 12), cor: "#7f8aa0", p: [0, 0.2, z], r: [Math.PI / 2, 0, 0] })),
    { g: cil(0.15, 0.15, 0.17, 12), cor, p: [0, 0.2, 0], r: [Math.PI / 2, 0, 0], varia: 0.1 },
    { g: tubo([[0.12, 0.3, 0], [0.3, 0.15, 0.1], [0.45, 0.02, 0.05], [0.7, 0.015, 0.25]], 0.015, 16, 5), cor },
  ], 1, 0.3), [cor]);
  return <Peca geo={geo} {...rest} />;
};
/** Garrafa de água com canudo (para a mesa e as prateleiras) */
export const Garrafa: React.FC<{ cor?: string } & Props> = ({ cor = "#5fd3ff", ...rest }) => {
  const geo = useMemo(() => montar("garrafa" + cor, [
    { g: cil(0.04, 0.04, 0.18, 10), cor, p: [0, 0.09, 0], varia: 0.04 }, { g: cil(0.03, 0.04, 0.03, 10), cor: "#3b4252", p: [0, 0.195, 0] },
    { g: cil(0.006, 0.006, 0.08, 4), cor: "#f08a24", p: [0.01, 0.24, 0], r: [0, 0, 0.2] },
  ], 1, 0.2), [cor]);
  return <Peca geo={geo} brilho {...rest} />;
};
