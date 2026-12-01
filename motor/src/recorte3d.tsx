// Cenário 3D low-poly do estilo Recorte (gênero "bonecos de cartolina num mundo de maquete facetada").
// Aprendido da referência (Desktop/Southcpark.mp4): os bonecos continuam PLANOS (SVG), mas o mundo é 3D de verdade:
// - formas de poucas faces, cores chapadas, sombreamento facetado (flatShading) e sombras macias;
// - luz quente de ambiente, raios de janela (feixes translúcidos), halo/brilho nas lâmpadas, poeira dourada no ar;
// - câmera 3D com empurrões lentos (dolly), fundo desfocado nos closes, objetos de primeiro plano na frente dos bonecos.
// Tudo ORIGINAL: salas, ruas e paisagens genéricas montadas em código.
//
// Camadas: o mesmo mundo é desenhado em duas telas. "fundo" desenha tudo; os bonecos SVG vão por cima;
// "frente" desenha só o que está mais perto da câmera que os bonecos (o resto vira oclusor invisível que só faz sombra).
import React, { createContext, useContext, useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import type { Lugar } from "./tipos";
import { aleatorio } from "./tempo";
import { MundoReceita, temReceita } from "./lugaresMontador";
import { receitaInterna } from "./lugaresCatalogo";
import { BosqueGLB } from "./arvoresGLB";

export type V3 = [number, number, number];
export type Cam3 = { pos: V3; alvo: V3; fov: number; roll?: number };
export type Hora = "manha" | "dia" | "tarde" | "anoitecer" | "noite";
export type Estacao = "primavera" | "verao" | "outono" | "inverno";

/** Altura do boneco de recorte no mundo (m). A cabeçona tem ~0.83 m de largura. */
export const ALT_BONECO = 1.3;

// ---------------------------------------------------------------- projeção (para pôr os bonecos SVG no lugar certo)
export function projetar(cam: Cam3, W: number, H: number, p: V3) {
  const f = new THREE.Vector3(...cam.alvo).sub(new THREE.Vector3(...cam.pos)).normalize();
  const r = new THREE.Vector3().crossVectors(f, new THREE.Vector3(0, 1, 0)).normalize();
  const u = new THREE.Vector3().crossVectors(r, f);
  const v = new THREE.Vector3(...p).sub(new THREE.Vector3(...cam.pos));
  const xc = v.dot(r), yc = v.dot(u), zc = Math.max(0.05, v.dot(f));
  const foco = (H / 2) / Math.tan((cam.fov * Math.PI) / 360);
  return { x: W / 2 + (xc * foco) / zc, y: H / 2 - (yc * foco) / zc, d: zc, pxm: foco / zc };
}

// ---------------------------------------------------------------- camadas e materiais
type Camada = { camada: "fundo" | "frente"; zCorte: number; frente: boolean };
const CamadaCtx = createContext<Camada>({ camada: "fundo", zCorte: 99, frente: false });
const cacheMat = new Map<string, THREE.Material>();
const oclusor = new THREE.MeshBasicMaterial({ colorWrite: false });
function material(cor: string, brilho = 0, vertexColors = false) {
  const k = cor + "|" + brilho + "|" + vertexColors;
  if (!cacheMat.has(k)) cacheMat.set(k, brilho > 0
    ? new THREE.MeshBasicMaterial({ color: new THREE.Color(cor).multiplyScalar(brilho), toneMapped: false })
    : new THREE.MeshLambertMaterial({ color: vertexColors ? "#ffffff" : cor, flatShading: true, vertexColors }));
  return cacheMat.get(k)!;
}
/** Material de acordo com a camada: na tela da frente, o que não é da frente só ocupa profundidade e faz sombra. */
function useMat(cor: string, brilho = 0, vc = false) {
  const c = useContext(CamadaCtx);
  return c.camada === "frente" && !c.frente ? oclusor : material(cor, brilho, vc);
}
/** Agrupa peças pela profundidade z (do mundo): decide se a peça é "da frente" dos bonecos. */
const Z: React.FC<{ z: number; children: React.ReactNode }> = ({ z, children }) => {
  const c = useContext(CamadaCtx);
  return <CamadaCtx.Provider value={{ ...c, frente: z >= c.zCorte }}>{children}</CamadaCtx.Provider>;
};
const useVisivel = () => { const c = useContext(CamadaCtx); return c.camada === "fundo" || c.frente; };

// ---------------------------------------------------------------- formas
const geos = new Map<string, THREE.BufferGeometry>();
const G = (k: string, f: () => THREE.BufferGeometry) => { if (!geos.has(k)) geos.set(k, f()); return geos.get(k)!; };
type PP = { p?: V3; r?: V3; s?: V3 };
const Caixa: React.FC<PP & { cor: string; brilho?: number; sombra?: boolean }> = ({ p, r, s = [1, 1, 1], cor, brilho = 0, sombra = true }) =>
  <mesh geometry={G("caixa", () => new THREE.BoxGeometry(1, 1, 1))} material={useMat(cor, brilho)} position={p} rotation={r} scale={s} castShadow={sombra && !brilho} receiveShadow={!brilho} />;
const Cil: React.FC<PP & { cor: string; n?: number; topo?: number; brilho?: number }> = ({ p, r, s = [1, 1, 1], cor, n = 7, topo = 1, brilho = 0 }) =>
  <mesh geometry={G("cil" + n + "_" + topo, () => new THREE.CylinderGeometry(0.5 * topo, 0.5, 1, n))} material={useMat(cor, brilho)} position={p} rotation={r} scale={s} castShadow receiveShadow />;
const Ico: React.FC<PP & { cor: string; det?: number }> = ({ p, r, s = [1, 1, 1], cor, det = 0 }) =>
  <mesh geometry={G("ico" + det, () => new THREE.IcosahedronGeometry(0.5, det))} material={useMat(cor)} position={p} rotation={r} scale={s} castShadow receiveShadow />;
const Dodeca: React.FC<PP & { cor: string }> = ({ p, r, s = [1, 1, 1], cor }) =>
  <mesh geometry={G("dod", () => new THREE.DodecahedronGeometry(0.5, 0))} material={useMat(cor)} position={p} rotation={r} scale={s} castShadow receiveShadow />;
const Cone: React.FC<PP & { cor: string; n?: number; brilho?: number }> = ({ p, r, s = [1, 1, 1], cor, n = 6, brilho = 0 }) =>
  <mesh geometry={G("cone" + n, () => new THREE.ConeGeometry(0.5, 1, n))} material={useMat(cor, brilho)} position={p} rotation={r} scale={s} castShadow receiveShadow />;

// halo de luz (o "bloom" das lâmpadas da referência): sprite somado com gradiente radial
let texHalo: THREE.Texture | null = null;
function halo() {
  if (texHalo) return texHalo;
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const g = c.getContext("2d")!; const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.18, "rgba(255,255,255,.55)"); gr.addColorStop(0.5, "rgba(255,255,255,.14)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); texHalo = new THREE.CanvasTexture(c); return texHalo;
}
const Halo: React.FC<{ p: V3; tam: number; cor: string; op?: number }> = ({ p, tam, cor, op = 0.75 }) => {
  if (!useVisivel()) return null;
  return <sprite position={p} scale={[tam, tam, 1]} renderOrder={10}><spriteMaterial map={halo()} color={cor} transparent opacity={op} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} /></sprite>;
};
/** Feixe de luz de janela: prisma translúcido somado, da janela até o chão. */
const Feixe: React.FC<{ de: V3; dir: V3; larg: number; alt: number; comp: number; cor?: string; op?: number }> = ({ de, dir, larg, alt, comp, cor = "#ffe2a8", op = 0.09 }) => {
  const geo = useMemo(() => {
    const d = new THREE.Vector3(...dir).normalize().multiplyScalar(comp);
    const a = [new THREE.Vector3(-larg / 2, alt / 2, 0), new THREE.Vector3(larg / 2, alt / 2, 0), new THREE.Vector3(larg / 2, -alt / 2, 0), new THREE.Vector3(-larg / 2, -alt / 2, 0)];
    const b = a.map((v) => v.clone().add(d));
    const pts: number[] = []; const q = (p1: THREE.Vector3, p2: THREE.Vector3, p3: THREE.Vector3, p4: THREE.Vector3) => { for (const v of [p1, p2, p3, p1, p3, p4]) pts.push(v.x, v.y, v.z); };
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; q(a[i], a[j], b[j], b[i]); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3)); return g;
  }, [dir[0], dir[1], dir[2], larg, alt, comp]);
  if (!useVisivel()) return null;
  return <mesh geometry={geo} position={de} renderOrder={9}><meshBasicMaterial color={cor} transparent opacity={op} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} /></mesh>;
};
/** Poeira dourada flutuando no ar (aparece nos raios de luz da referência). */
const Poeira: React.FC<{ t: number; n?: number; caixa: [V3, V3]; cor?: string; tam?: number }> = ({ t, n = 70, caixa, cor = "#ffd77a", tam = 0.035 }) => {
  const base = useMemo(() => { const r = aleatorio(n * 7 + caixa[0][0]); return Array.from({ length: n }, () => [r(), r(), r(), r()]); }, [n, caixa[0][0]]);
  const geo = useMemo(() => new THREE.BufferGeometry(), []);
  const [a, b] = caixa, pos = new Float32Array(n * 3);
  base.forEach(([x, y, z, f], i) => {
    pos[i * 3] = a[0] + (b[0] - a[0]) * ((x + Math.sin(t * 0.3 + f * 9) * 0.03 + t * 0.012) % 1);
    pos[i * 3 + 1] = a[1] + (b[1] - a[1]) * ((y + t * 0.02 * (0.5 + f)) % 1);
    pos[i * 3 + 2] = a[2] + (b[2] - a[2]) * z;
  });
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  if (!useVisivel()) return null;
  return <points geometry={geo} renderOrder={11}><pointsMaterial map={halo()} color={cor} size={tam} transparent opacity={0.9} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} /></points>;
};

// ---------------------------------------------------------------- terreno facetado
function ruido(x: number, z: number, sem: number) {
  const h = (i: number, j: number) => { const s = Math.sin(i * 127.1 + j * 311.7 + sem * 74.7) * 43758.5453; return s - Math.floor(s); };
  const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi, sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz);
  return (h(xi, zi) * (1 - sx) + h(xi + 1, zi) * sx) * (1 - sz) + (h(xi, zi + 1) * (1 - sx) + h(xi + 1, zi + 1) * sx) * sz;
}
/** Chão facetado: plano liso perto dos bonecos, ondulado longe; cada triângulo com um tom (cor1↔cor2). */
function terreno(chave: string, cor1: string, cor2: string, amp: number, sem: number, tam = 70, seg = 34, escala = 0.22) {
  return G("ter" + chave, () => {
    const g = new THREE.PlaneGeometry(tam, tam, seg, seg).toNonIndexed(); g.rotateX(-Math.PI / 2);
    const pos = g.getAttribute("position"); const r = aleatorio(sem);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const longe = Math.min(1, Math.max(0, (Math.hypot(x * 0.6, z < 0 ? z : 0) - 4) / 9));
      pos.setY(i, (ruido(x * escala, z * escala, sem) - 0.35) * amp * longe * longe + (z < -12 ? (-12 - z) * 0.04 * amp : 0));
    }
    const cs = new Float32Array(pos.count * 3), a = new THREE.Color(cor1), b = new THREE.Color(cor2), c = new THREE.Color();
    for (let i = 0; i < pos.count; i += 3) { c.copy(a).lerp(b, r()); for (let j = 0; j < 3; j++) cs.set([c.r, c.g, c.b], (i + j) * 3); }
    g.setAttribute("color", new THREE.BufferAttribute(cs, 3)); g.computeVertexNormals(); return g;
  });
}
const Terreno: React.FC<{ chave: string; cor1: string; cor2: string; amp?: number; sem?: number; y?: number }> = ({ chave, cor1, cor2, amp = 3, sem = 3, y = 0 }) =>
  <mesh geometry={terreno(chave, cor1, cor2, amp, sem)} material={useMat("#ffffff", 0, true)} position={[0, y, 0]} receiveShadow />;

// ---------------------------------------------------------------- peças de paisagem
const Arvore: React.FC<{ p: V3; s?: number; cor?: string; sem?: number }> = ({ p, s = 1, cor = "#4f9a45", sem = 1 }) => {
  const r = aleatorio(sem); const c2 = new THREE.Color(cor).multiplyScalar(0.85 + r() * 0.25).getStyle();
  return <group position={p} scale={s} rotation={[0, r() * 6, 0]}>
    <Cil p={[0, 0.6, 0]} s={[0.22, 1.2, 0.22]} cor="#7a5232" n={5} topo={0.7} />
    <Ico p={[0, 1.65, 0]} s={[1.5, 1.35, 1.5]} cor={c2} />
    <Ico p={[0.35, 2.15, 0.1]} s={[0.9, 0.85, 0.9]} cor={cor} />
  </group>;
};
const Pinheiro: React.FC<{ p: V3; s?: number; cor?: string; neve?: boolean }> = ({ p, s = 1, cor = "#2f6b3e", neve }) =>
  <group position={p} scale={s}>
    <Cil p={[0, 0.3, 0]} s={[0.2, 0.6, 0.2]} cor="#6b4429" n={5} />
    {[0, 1, 2].map((i) => <Cone key={i} p={[0, 0.9 + i * 0.62, 0]} s={[1.5 - i * 0.38, 1.1, 1.5 - i * 0.38]} cor={neve && i === 2 ? "#f2f6fb" : cor} n={6} />)}
  </group>;
const Pedra: React.FC<{ p: V3; s?: number; cor?: string; rot?: number }> = ({ p, s = 1, cor = "#9a9a92", rot = 0 }) =>
  <Dodeca p={p} s={[s * 1.2, s * 0.7, s]} r={[0, rot, 0]} cor={cor} />;
const Nuvem: React.FC<{ p: V3; s?: number; cor?: string }> = ({ p, s = 1, cor = "#ffffff" }) =>
  <group position={p} scale={s}>
    <Ico p={[0, 0, 0]} s={[2.4, 1.3, 1.5]} cor={cor} /><Ico p={[1.4, -0.2, 0]} s={[1.6, 1, 1.2]} cor={cor} /><Ico p={[-1.3, -0.25, 0.1]} s={[1.5, 0.9, 1.1]} cor={cor} />
  </group>;
const Poste: React.FC<{ p: V3; aceso: boolean }> = ({ p, aceso }) =>
  <group position={p}>
    <Cil p={[0, 1.3, 0]} s={[0.09, 2.6, 0.09]} cor="#2d3038" n={6} />
    <Caixa p={[0, 2.68, 0]} s={[0.3, 0.32, 0.3]} cor={aceso ? "#ffe39a" : "#d9dde3"} brilho={aceso ? 1.1 : 0} />
    <Cone p={[0, 2.95, 0]} s={[0.46, 0.25, 0.46]} cor="#2d3038" n={4} r={[0, Math.PI / 4, 0]} />
    {aceso && <Halo p={[0, 2.68, 0.05]} tam={1.8} cor="#ffcf6b" />}
  </group>;
const Predio: React.FC<{ p: V3; w: number; h: number; d?: number; cor: string; noite: boolean; sem: number }> = ({ p, w, h, d = 3, cor, noite, sem }) => {
  const r = aleatorio(sem), cols = Math.max(1, Math.floor(w / 1.1)), lins = Math.max(1, Math.floor((h - 0.8) / 1.25));
  return <group position={p}>
    <Caixa p={[0, h / 2, 0]} s={[w, h, d]} cor={cor} />
    <Caixa p={[0, h + 0.1, 0]} s={[w + 0.2, 0.2, d + 0.2]} cor={new THREE.Color(cor).multiplyScalar(0.7).getStyle()} />
    {Array.from({ length: cols * lins }, (_, i) => {
      const cx = -w / 2 + (w / cols) * ((i % cols) + 0.5), cy = 1.2 + Math.floor(i / cols) * 1.25, aceso = noite && r() < 0.6;
      return <Caixa key={i} p={[cx, cy, d / 2 + 0.02]} s={[0.55, 0.7, 0.06]} cor={aceso ? "#ffd98a" : "#7fa6c4"} brilho={aceso ? 1 : 0} sombra={false} />;
    })}
    <Caixa p={[w * 0.18, 0.55, d / 2 + 0.03]} s={[0.7, 1.1, 0.06]} cor="#5a3d2b" />
  </group>;
};
const Montanha: React.FC<{ p: V3; s: number; cor: string; neve?: boolean; sem?: number }> = ({ p, s, cor, neve, sem = 1 }) =>
  <group position={p} rotation={[0, sem, 0]}>
    <Cone p={[0, s * 0.5, 0]} s={[s * 1.6, s, s * 1.4]} cor={cor} n={5} />
    {neve && <Cone p={[0, s * 0.86, 0]} s={[s * 0.46, s * 0.29, s * 0.4]} cor="#f3f6fa" n={5} />}
  </group>;
const Cerca: React.FC<{ x0: number; x1: number; z: number }> = ({ x0, x1, z }) => {
  const n = Math.round((x1 - x0) / 0.9);
  return <group>
    {Array.from({ length: n + 1 }, (_, i) => <Caixa key={i} p={[x0 + i * 0.9, 0.4, z]} s={[0.1, 0.8, 0.1]} cor="#a8794c" />)}
    <Caixa p={[(x0 + x1) / 2, 0.55, z]} s={[x1 - x0, 0.08, 0.05]} cor="#b98a5a" /><Caixa p={[(x0 + x1) / 2, 0.28, z]} s={[x1 - x0, 0.08, 0.05]} cor="#b98a5a" />
  </group>;
};
const Casinha: React.FC<{ p: V3; cor: string; teto: string; noite: boolean; r?: number }> = ({ p, cor, teto, noite, r = 0 }) =>
  <group position={p} rotation={[0, r, 0]}>
    <Caixa p={[0, 1, 0]} s={[3, 2, 2.4]} cor={cor} />
    <mesh geometry={G("telhado", () => { const g = new THREE.CylinderGeometry(1, 1, 1, 3); g.rotateZ(Math.PI / 2); g.rotateX(Math.PI / 6); return g; })} material={useMat(teto)} position={[0, 2.45, 0]} scale={[3.3, 1.1, 1.75]} castShadow />
    <Caixa p={[-0.6, 1.1, 1.22]} s={[0.6, 0.6, 0.06]} cor={noite ? "#ffd98a" : "#8fb4cf"} brilho={noite ? 1 : 0} />
    <Caixa p={[0.7, 0.6, 1.22]} s={[0.6, 1.2, 0.06]} cor="#6a432a" />
  </group>;
const Agua: React.FC<{ t: number; cor1: string; cor2: string; y?: number; z0?: number }> = ({ t, cor1, cor2, y = 0, z0 = -6 }) =>
  <group position={[0, y + Math.sin(t * 1.3) * 0.03, z0]}><mesh geometry={terreno("agua" + cor1, cor1, cor2, 0.35, 9, 90, 40, 0.9)} material={useMat("#ffffff", 0, true)} position={[0, 0, -40]} /></group>;

// ---------------------------------------------------------------- salas (interiores): o visual-chave da referência
type Sala = { parede: string; rodape: string; piso: [string, string]; teto: string; moldura: string; vidro: string; quente: boolean };
const SALAS: Partial<Record<Lugar, Sala>> = {
  escola: { parede: "#e6d8b8", rodape: "#7a4630", piso: ["#8a6a4a", "#7a5c40"], teto: "#6b4a33", moldura: "#5a3c26", vidro: "#fff2c2", quente: true },
  hospital: { parede: "#d8ece8", rodape: "#7fb7ad", piso: ["#cfd8d6", "#bfcac8"], teto: "#e9f1f0", moldura: "#8aa6a2", vidro: "#e8fbff", quente: false },
  castelo: { parede: "#8e8a82", rodape: "#6c665e", piso: ["#77706a", "#686058"], teto: "#4a3a2c", moldura: "#3d2e22", vidro: "#ffe9a8", quente: true },
  estacao: { parede: "#4a5672", rodape: "#2c3448", piso: ["#5b6478", "#4e566a"], teto: "#2a3042", moldura: "#9aa6c0", vidro: "#0b1230", quente: false },
};
const Janela: React.FC<{ p: V3; w: number; h: number; sala: Sala; noite: boolean; t: number }> = ({ p, w, h, sala, noite }) => {
  const vidro = noite && sala.vidro !== "#0b1230" ? "#1c2850" : sala.vidro;
  return <group position={p}>
    <Caixa p={[0, 0, 0]} s={[w, h, 0.05]} cor={vidro} brilho={noite ? 0.9 : 1.05} sombra={false} />
    {[-w / 2, 0, w / 2].map((x) => <Caixa key={"v" + x} p={[x, 0, 0.05]} s={[0.1, h + 0.1, 0.1]} cor={sala.moldura} />)}
    {[-h / 2, 0, h / 2].map((y) => <Caixa key={"h" + y} p={[0, y, 0.05]} s={[w + 0.1, 0.1, 0.1]} cor={sala.moldura} />)}
    <Caixa p={[0, -h / 2 - 0.08, 0.14]} s={[w + 0.3, 0.08, 0.25]} cor={sala.moldura} />
  </group>;
};
const Estante: React.FC<{ p: V3; r?: number; cor?: string; sem?: number }> = ({ p, r = 0, cor = "#6e4a2e", sem = 2 }) => {
  const rr = aleatorio(sem), cores = ["#9a4a3a", "#c8b48a", "#5a6a88", "#6a7a54", "#d0c6b0", "#8a5a3a"];
  return <group position={p} rotation={[0, r, 0]}>
    <Caixa p={[0, 1, -0.05]} s={[1.3, 2, 0.08]} cor={cor} />
    {[-0.62, 0.62].map((x) => <Caixa key={x} p={[x, 1, 0.12]} s={[0.07, 2, 0.4]} cor={cor} />)}
    {[0.05, 0.6, 1.15, 1.7, 1.98].map((y) => <Caixa key={y} p={[0, y, 0.12]} s={[1.3, 0.06, 0.4]} cor={cor} />)}
    {[0.6, 1.15, 1.7].flatMap((y, j) => Array.from({ length: 6 }, (_, i) => { const hh = 0.3 + rr() * 0.14; return rr() < 0.82 ? <Caixa key={j + "-" + i} p={[-0.48 + i * 0.17 + j * 0.02, y + 0.03 + hh / 2, 0.14]} s={[0.12, hh, 0.28]} r={[0, 0, i === 5 ? 0.25 : 0]} cor={cores[Math.floor(rr() * cores.length)]} /> : null; }))}
  </group>;
};
const Luminaria: React.FC<{ p: V3; cor?: string; acesa: boolean }> = ({ p, cor = "#3a2d22", acesa }) =>
  <group position={p}>
    <Cil p={[0, -0.6, 0]} s={[0.02, 1.2, 0.02]} cor={cor} n={4} />
    <Cone p={[0, -1.25, 0]} s={[0.5, 0.26, 0.5]} cor={cor} n={7} />
    <Ico p={[0, -1.38, 0]} s={[0.16, 0.16, 0.16]} cor="#ffe9a8" />
    {acesa && <><Halo p={[0, -1.4, 0]} tam={1.5} cor="#ffc66b" op={0.85} /><Caixa p={[0, -1.38, 0]} s={[0.14, 0.14, 0.14]} cor="#fff1c4" brilho={1.3} /></>}
  </group>;
const Abajur: React.FC<{ p: V3 }> = ({ p }) =>
  <group position={p}>
    <Cil p={[0, 0.02, 0]} s={[0.24, 0.04, 0.24]} cor="#b88a3a" n={6} />
    <Cil p={[0, 0.25, 0]} s={[0.03, 0.46, 0.03]} cor="#b88a3a" n={4} />
    <Cil p={[0, 0.55, 0]} s={[0.34, 0.3, 0.34]} cor="#efe1bf" n={5} topo={0.6} brilho={1.05} />
    <Halo p={[0, 0.52, 0.05]} tam={1.2} cor="#ffcb70" op={0.8} />
  </group>;
/** Bancada / mesa de trabalho (a da referência fica entre a câmera e o boneco, cobrindo o corpo). */
export const Bancada: React.FC<{ p: V3; w?: number; cor?: string; sem?: number }> = ({ p, w = 1.9, cor = "#8a5a36", sem = 4 }) => {
  const r = aleatorio(sem), cores = ["#9a4a3a", "#d8cbb0", "#6a6e78", "#c09a48", "#a85a40"];
  return <Z z={p[2]}><group position={p}>
    <Caixa p={[0, 0.48, 0]} s={[w, 0.07, 0.8]} cor={cor} />
    <Caixa p={[0, 0.25, 0.36]} s={[w - 0.1, 0.4, 0.06]} cor={new THREE.Color(cor).multiplyScalar(0.8).getStyle()} />
    {[-w / 2 + 0.07, w / 2 - 0.07].map((x) => <Caixa key={x} p={[x, 0.24, 0]} s={[0.1, 0.48, 0.78]} cor={new THREE.Color(cor).multiplyScalar(0.72).getStyle()} />)}
    {Array.from({ length: 4 }, (_, i) => <Caixa key={i} p={[-w / 2 + 0.2 + i * 0.13, 0.52 + 0.17, 0.1]} s={[0.11, 0.34 + r() * 0.08, 0.26]} r={[0, 0, i === 3 ? -0.18 : 0]} cor={cores[i % cores.length]} />)}
    <Abajur p={[w / 2 - 0.3, 0.52, 0]} />
  </group></Z>;
};

const SalaInterna: React.FC<{ lugar: Lugar; sala: Sala; noite: boolean; t: number }> = ({ lugar, sala, noite, t }) => {
  const pr = aleatorio(11); const W = 13, ZP = -3.4;
  const tabuas = Array.from({ length: 16 }, (_, i) => i);
  const janelas = lugar === "estacao" ? [-2.6, 0.2, 3] : lugar === "hospital" ? [-2.2, 2.4] : lugar === "escola" ? [-1.3, 1.3, 3.9] : [-3.4, -0.6, 2.2];
  const dia = !noite && sala.quente;
  return <group>
    {/* piso de tábuas (cor alternada, como os assoalhos facetados da referência) */}
    {tabuas.map((i) => <Caixa key={i} p={[0, -0.05, ZP + 0.35 + i * 0.7]} s={[W, 0.1, 0.66]} cor={sala.piso[(i + Math.floor(pr() * 2)) % 2]} sombra={false} />)}
    <Caixa p={[0, -0.08, 2]} s={[W, 0.05, 12]} cor="#3a2a20" sombra={false} />
    {lugar !== "estacao" && lugar !== "hospital" && <Caixa p={[0.2, 0.005, -0.6]} s={[3.6, 0.02, 2.4]} cor={lugar === "castelo" ? "#6a2a26" : "#6e3a28"} sombra={false} />}
    {lugar !== "estacao" && lugar !== "hospital" && <Caixa p={[0.2, 0.01, -0.6]} s={[3.3, 0.02, 2.1]} cor="#b89040" sombra={false} />}
    {lugar !== "estacao" && lugar !== "hospital" && <Caixa p={[0.2, 0.015, -0.6]} s={[3.15, 0.02, 1.95]} cor={lugar === "castelo" ? "#6a3430" : "#6a4a3c"} sombra={false} />}
    {/* parede do fundo: duas cores (rodapé alto escuro + parte de cima clara) */}
    <Caixa p={[0, 0.65, ZP]} s={[W, 1.3, 0.2]} cor={sala.rodape} sombra={false} />
    <Caixa p={[0, 1.32, ZP + 0.13]} s={[W, 0.08, 0.08]} cor={sala.moldura} sombra={false} />
    <Caixa p={[0, 2.8, ZP - 0.02]} s={[W, 3.6, 0.2]} cor={sala.parede} sombra={false} />
    {/* parede lateral esquerda (dá o canto da sala) */}
    <Caixa p={[-5.2, 2.2, 1]} s={[0.2, 4.4, 9]} cor={new THREE.Color(sala.parede).multiplyScalar(0.82).getStyle()} sombra={false} />
    <Caixa p={[-5.08, 0.5, 1]} s={[0.1, 1.0, 9]} cor={new THREE.Color(sala.rodape).multiplyScalar(0.85).getStyle()} sombra={false} />
    {/* vigas do teto e pilar */}
    {[-1.5, 1.8].map((z) => <Caixa key={z} p={[0, 4.4, z]} s={[W, 0.3, 0.3]} cor={sala.teto} />)}
    <Z z={1.6}><Caixa p={[3.4, 2.2, 1.6]} s={[0.36, 4.4, 0.36]} cor={sala.teto} /></Z>
    {janelas.map((x, i) => <Janela key={i} p={[x, 2.55, ZP + 0.12]} w={lugar === "estacao" ? 1.6 : 2.1} h={lugar === "estacao" ? 1.1 : 2.1} sala={sala} noite={noite} t={t} />)}
    {dia && janelas.map((x, i) => <Feixe key={"f" + i} de={[x, 2.55, ZP + 0.2]} dir={[0.5, -1.0, 1.4]} larg={2.0} alt={2.0} comp={3.6} op={0.05} />)}
    {lugar === "estacao" && janelas.map((x, i) => <group key={"e" + i}>{[0, 1, 2, 3, 4].map((j) => <Caixa key={j} p={[x - 0.6 + ((j * 37 + i * 13) % 12) / 10, 2.4 + ((j * 23) % 9) / 10, ZP + 0.16]} s={[0.03, 0.03, 0.01]} cor="#ffffff" brilho={1.2} sombra={false} />)}</group>)}
    {/* móveis por lugar */}
    {lugar === "escola" && <>
      {/* sala de estudo / oficina antiga, entulhada como a da referência (tudo original) */}
      <group position={[-5.06, 2.3, -0.6]} rotation={[0, Math.PI / 2, 0]}><Caixa p={[0, 0, 0]} s={[2.4, 1.2, 0.05]} cor="#2f4a3a" /><Caixa p={[0, 0, -0.03]} s={[2.6, 1.4, 0.04]} cor="#6e4a2e" /></group>
      <Estante p={[-3.7, 0, ZP + 0.4]} sem={3} />
      <Estante p={[-4.75, 0, 1.4]} r={Math.PI / 2} sem={7} />
      <group position={[-2.3, 0, -2.7]}><Cil p={[0, 0.02, 0]} s={[0.36, 0.04, 0.36]} cor="#3a2a1e" n={6} /><Cil p={[0, 0.8, 0]} s={[0.04, 1.6, 0.04]} cor="#3a2a1e" n={4} /><Cil p={[0, 1.72, 0]} s={[0.46, 0.38, 0.46]} cor="#efdcb0" n={6} topo={0.62} brilho={1.05} /><Halo p={[0, 1.66, 0.1]} tam={1.6} cor="#ffc66b" op={0.75} /></group>
      <group position={[-1.3, 0, -2.5]} rotation={[0, 0.4, 0]}><Caixa p={[0, 0.44, 0]} s={[0.5, 0.06, 0.5]} cor="#7a5232" />{[[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]].map(([x, z], i) => <Caixa key={i} p={[x, 0.21, z]} s={[0.05, 0.42, 0.05]} cor="#5a3c26" />)}<Caixa p={[0, 0.78, -0.22]} s={[0.5, 0.62, 0.05]} cor="#7a5232" /></group>
      <Bancada p={[1.5, 0, -2.4]} w={1.7} cor="#6e5644" sem={9} />
      <group position={[3.9, 0, -2.6]}>
        <Caixa p={[0, 0.5, 0]} s={[1.1, 0.06, 0.7]} cor="#7a5232" />{[[-0.48, -0.28], [0.48, -0.28], [-0.48, 0.28], [0.48, 0.28]].map(([x, z], i) => <Caixa key={i} p={[x, 0.25, z]} s={[0.06, 0.5, 0.06]} cor="#5a3c26" />)}
        <Caixa p={[0, 0.6, 0]} s={[0.7, 0.14, 0.5]} cor="#2e2a30" />
        <Cil p={[0, 1.0, 0]} s={[0.26, 0.7, 0.26]} cor="#b8643a" n={10} />
        {[0.75, 0.88, 1.01, 1.14, 1.27].map((y) => <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} geometry={G("bob", () => new THREE.TorusGeometry(0.17, 0.025, 4, 12))} material={material("#e0a050")} castShadow />)}
        {[-0.26, 0.26].map((x) => <Cil key={x} p={[x, 0.9, 0.12]} s={[0.05, 0.5, 0.05]} cor="#7fb8c8" n={6} />)}
        <Cil p={[0, 1.42, 0]} s={[0.5, 0.1, 0.5]} cor="#d8b060" n={12} />
        <Ico p={[0, 1.62, 0]} s={[0.22, 0.22, 0.22]} det={1} cor="#f6e6b8" /><Halo p={[0, 1.62, 0.05]} tam={0.9} cor="#ffe08a" op={0.5} />
      </group>
      {[0, 2.6].map((x) => <group key={x} position={[x, 3.15, ZP + 0.2]}><Caixa p={[0, 0, 0]} s={[0.1, 0.24, 0.12]} cor="#6e4a2e" /><Cil p={[0, 0.2, 0.12]} s={[0.24, 0.2, 0.24]} cor="#f4e2b8" n={6} topo={0.7} brilho={1.1} /><Halo p={[0, 0.18, 0.2]} tam={1.9} cor="#ffbf5e" op={0.8} /></group>)}
      <Z z={1.3}><group position={[-3.4, 0, 1.3]} rotation={[0, 0.5, 0]}>
        <Caixa p={[0, 0.35, 0]} s={[1.0, 0.7, 0.8]} cor="#9a5a32" />
        <Cil p={[0.2, 0.95, 0]} s={[0.55, 0.9, 0.55]} r={[0, 0, Math.PI / 2]} cor="#7d8090" n={10} />
        {[-0.25, 0.65].map((x) => <Cil key={x} p={[x, 0.95, 0]} s={[0.72, 0.1, 0.72]} r={[0, 0, Math.PI / 2]} cor="#5a5d6a" n={8} />)}
        <Cil p={[-0.3, 1.25, 0.1]} s={[0.06, 0.5, 0.06]} r={[0, 0, 0.6]} cor="#4a3a30" n={5} /><Ico p={[-0.45, 1.45, 0.1]} s={[0.13, 0.18, 0.13]} cor="#e08a2a" />
      </group></Z>
    </>}
    {lugar === "castelo" && <>
      {Array.from({ length: 22 }, (_, i) => <Caixa key={i} p={[-6 + (i % 11) * 1.2 + (Math.floor(i / 11) % 2) * 0.6, 2.2 + Math.floor(i / 11) * 1.6, ZP + 0.13]} s={[1.1, 0.5, 0.06]} cor={i % 3 ? "#9a958c" : "#837e76"} sombra={false} />)}
      {[-2, 2.2].map((x) => <group key={x} position={[x, 2.2, ZP + 0.3]}><Caixa p={[0, 0, 0]} s={[0.1, 0.5, 0.2]} cor="#4a3a2c" /><Cone p={[0, 0.4, 0]} s={[0.22, 0.4, 0.22]} cor="#ffb040" brilho={1.4} /><Halo p={[0, 0.45, 0.05]} tam={1.6} cor="#ff9c3a" op={0.9} /></group>)}
      {[-3.6, 4].map((x) => <Caixa key={x} p={[x, 2.5, ZP + 0.18]} s={[0.9, 1.9, 0.04]} cor="#7a2232" />)}
      <group position={[0, 0, -2.2]}><Caixa p={[0, 0.5, 0]} s={[1.2, 1, 0.8]} cor="#6a3a2a" /><Caixa p={[0, 1.4, -0.35]} s={[1.2, 1.4, 0.15]} cor="#7a2232" /><Caixa p={[0, 2.15, -0.35]} s={[0.5, 0.2, 0.18]} cor="#e0b040" /></group>
    </>}
    {lugar === "hospital" && <>
      <group position={[-3, 0, -1.8]}><Caixa p={[0, 0.6, 0]} s={[2, 0.16, 0.95]} cor="#f4f6f8" /><Caixa p={[-0.95, 0.9, 0]} s={[0.08, 0.7, 0.95]} cor="#9aaab0" />{[-0.9, 0.9].map((x) => <Caixa key={x} p={[x, 0.27, 0]} s={[0.06, 0.55, 0.06]} cor="#9aaab0" />)}<Caixa p={[-0.7, 0.75, 0]} s={[0.45, 0.14, 0.7]} cor="#ffffff" /><Caixa p={[0.2, 0.72, 0]} s={[1.2, 0.1, 0.9]} cor="#8ac6e0" /></group>
      <Caixa p={[3.4, 1.4, -2.6]} s={[1.6, 2.8, 0.05]} cor="#a8d8e0" />
      <group position={[2.5, 0, -2.8]}><Caixa p={[0, 0.55, 0]} s={[0.8, 1.1, 0.5]} cor="#e8eef0" /><Caixa p={[0, 0.85, 0.26]} s={[0.6, 0.04, 0.02]} cor="#9aaab0" /></group>
      <Caixa p={[0, 2.6, ZP + 0.16]} s={[0.7, 0.7, 0.04]} cor="#ffffff" /><Caixa p={[0, 2.6, ZP + 0.2]} s={[0.4, 0.12, 0.02]} cor="#e05050" /><Caixa p={[0, 2.6, ZP + 0.2]} s={[0.12, 0.4, 0.02]} cor="#e05050" />
    </>}
    {lugar === "estacao" && <>
      {[-3.6, 3.8].map((x) => <group key={x} position={[x, 0, -2.4]}><Caixa p={[0, 0.5, 0]} s={[1.5, 1, 0.8]} cor="#39425a" /><Caixa p={[0, 1.1, -0.2]} s={[1.3, 0.6, 0.06]} r={[-0.3, 0, 0]} cor="#5ee0ff" brilho={0.9} /><Halo p={[0, 1.1, 0]} tam={1.4} cor="#5ee0ff" op={0.45} /></group>)}
      {Array.from({ length: 6 }, (_, i) => <Caixa key={i} p={[-4.5 + i * 1.8, 1.65, ZP + 0.14]} s={[0.12, 0.12, 0.04]} cor={["#ff5a5a", "#5aff8a", "#ffd04a"][i % 3]} brilho={1.2} />)}
    </>}
    {/* luminárias penduradas (halo de luz quente) */}
    {(lugar === "escola" || lugar === "hospital") && [-2.4, 1.2].map((x) => <Luminaria key={x} p={[x, 4.25, -0.6]} acesa={noite || lugar === "escola"} cor={lugar === "hospital" ? "#9aaab0" : "#3a2d22"} />)}
    {sala.quente && <Poeira t={t} caixa={[[-4, 0.3, -2.8], [4, 3.6, 2.4]]} />}
  </group>;
};

// ---------------------------------------------------------------- exteriores
type Ext = { chao: [string, string]; amp: number };
const EXT: Partial<Record<Lugar, Ext>> = {
  campo: { chao: ["#8cc152", "#79ad45"], amp: 3.5 }, floresta: { chao: ["#6aa44a", "#5a913e"], amp: 3 },
  cidade: { chao: ["#b9b2a6", "#aaa398"], amp: 0 }, praia: { chao: ["#f1d38c", "#e5c47a"], amp: 1.2 },
  montanha: { chao: ["#9cc46a", "#87ae58"], amp: 7 }, deserto: { chao: ["#f0cc84", "#e2b86c"], amp: 5 },
  espaco: { chao: ["#8a83b0", "#77709c"], amp: 2.2 }, mar: { chao: ["#3d97d3", "#2f86c4"], amp: 0.6 },
};
function corEstacao(c: [string, string], est: Estacao, lugar: Lugar): [string, string] {
  const verde = ["campo", "floresta", "montanha", "castelo", "escola"].includes(lugar);
  if (est === "inverno" && !["deserto", "espaco", "praia", "mar"].includes(lugar)) return ["#f2f5f9", "#e2e9f1"];
  if (est === "outono" && verde) return ["#c2a050", "#b08c40"];
  return c;
}
const Exterior: React.FC<{ lugar: Lugar; est: Estacao; noite: boolean; t: number }> = ({ lugar, est, noite, t }) => {
  const e = EXT[lugar] || EXT.campo!; const [c1, c2] = corEstacao(e.chao, est, lugar);
  const neve = est === "inverno" && !["deserto", "espaco", "praia", "mar"].includes(lugar);
  const copa = est === "outono" ? "#d9822e" : est === "primavera" ? "#6cbf55" : "#4f9a45";
  const r = aleatorio(lugar.length * 13 + 5);
  const deriva = (t * 0.15) % 30;
  const nuvens = lugar !== "espaco" && <>{[[-8, 9, -26, 1.4], [6, 11, -30, 1.8], [16, 8, -24, 1.1], [-20, 10, -34, 2]].map(([x, y, z, s], i) => <Nuvem key={i} p={[((x + deriva + 30) % 60) - 30, y, z]} s={s} cor={noite ? "#5b6a96" : "#ffffff"} />)}</>;
  if (lugar === "cidade") return <group>
    <Caixa p={[0, -0.05, 0]} s={[60, 0.1, 40]} cor={neve ? "#eef2f7" : "#9c958a"} sombra={false} />
    <Caixa p={[0, 0, 3.6]} s={[60, 0.02, 3.2]} cor="#4a4d55" sombra={false} />
    {[-9, -5, -1, 3, 7].map((x) => <Caixa key={x} p={[x, 0.012, 3.6]} s={[1.6, 0.02, 0.14]} cor="#e8e2c8" sombra={false} />)}
    <Caixa p={[0, 0.06, 1.85]} s={[60, 0.12, 0.3]} cor="#c7c1b5" sombra={false} />
    {[[-9.5, 3.2, 6.5, "#d98c6a"], [-5.6, 3.6, 4.6, "#8fb0d1"], [-1.8, 3.2, 7.5, "#e6c27a"], [2, 3.8, 5.2, "#b5d18f"], [6, 3.4, 8, "#c99ad6"], [10, 3.6, 5.6, "#e0a06a"]].map(([x, w, h, cor], i) =>
      <Predio key={i} p={[x as number, 0, -4.6 - (i % 2) * 0.6]} w={w as number} h={h as number} cor={cor as string} noite={noite} sem={i + 3} />)}
    {[-9, 13].map((x, i) => <Predio key={"f" + i} p={[x, 0, -15]} w={5} h={12 + i * 3} cor="#a7b4c4" noite={noite} sem={i + 20} />)}
    {[-2.1, 2.4].map((x) => <Poste key={x} p={[x, 0, -1.3]} aceso={noite} />)}
    <Z z={2.2}><Arvore p={[-4.6, 0, 2.2]} s={0.9} cor={copa} sem={4} /></Z>
    <Arvore p={[5.6, 0, -2.4]} s={0.8} cor={copa} sem={8} />
    {nuvens}
  </group>;
  if (lugar === "espaco") return <group>
    <Terreno chave={"esp"} cor1={c1} cor2={c2} amp={e.amp} sem={7} />
    {[[-3, -4, 1.4], [4, -6, 2], [-6, 1.6, 1]].map(([x, z, s], i) => <group key={i} position={[x, 0.02, z]}><Cil p={[0, 0, 0]} s={[s * 1.4, 0.12, s * 1.4]} cor="#6d6690" n={8} /><Cil p={[0, 0.02, 0]} s={[s, 0.12, s]} cor="#5d5680" n={8} /></group>)}
    <Ico p={[-7, 14, -40]} s={[14, 14, 14]} det={1} cor="#e08a5a" />
    <mesh rotation={[1.2, 0, 0.3]} position={[-7, 14, -40]} geometry={G("anelP", () => new THREE.TorusGeometry(11, 0.9, 3, 24))} material={useMat("#f0d08a")} />
    <Ico p={[9, 18, -55]} s={[5, 5, 5]} det={1} cor="#9ad0f0" />
    {Array.from({ length: 70 }, (_, i) => <Caixa key={i} p={[-40 + r() * 80, 6 + r() * 34, -60]} s={[0.15, 0.15, 0.05]} cor="#ffffff" brilho={1.2} sombra={false} />)}
    <group position={[3.6, 0, -3]}><Cil p={[0, 0.9, 0]} s={[1.2, 1.8, 1.2]} cor="#e8ecf2" n={8} /><Ico p={[0, 1.8, 0]} s={[1.2, 1.2, 1.2]} det={1} cor="#d0d6e0" /><Caixa p={[0, 1.1, 0.6]} s={[0.4, 0.4, 0.06]} cor="#5ee0ff" brilho={1} /></group>
  </group>;
  return <group>
    {(lugar === "mar") ? <Agua t={t} cor1={c1} cor2={c2} z0={30} y={0} /> : <Terreno chave={lugar + est} cor1={c1} cor2={c2} amp={e.amp} sem={lugar.length} />}
    {lugar === "praia" && <Agua t={t} cor1="#3aa0d8" cor2="#56b6e6" y={-0.25} z0={-4} />}
    {lugar === "mar" && <group position={[0, Math.sin(t * 1.4) * 0.06, -1.2]} rotation={[0, 0, Math.sin(t * 1.1) * 0.03]}>
      <Caixa p={[0, 0.15, 0]} s={[6, 0.5, 2.2]} cor="#8a5a36" /><Caixa p={[0, -0.25, 0]} s={[5.2, 0.4, 1.6]} cor="#6e4529" />
      <Cil p={[-1, 2.2, -0.4]} s={[0.12, 4, 0.12]} cor="#5a3c26" n={5} />
      <mesh geometry={G("vela", () => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, 0, 3.2, 0, 2.2, 0.2, 0], 3)); g.computeVertexNormals(); return g; })} material={useMat("#f6f1e2")} position={[-0.9, 0.7, -0.4]} />
    </group>}
    {(lugar === "campo" || lugar === "montanha" || lugar === "floresta") && <>
      <Montanha p={[-14, 0, -32]} s={12} cor={lugar === "montanha" ? "#8d99ae" : "#6f9a66"} neve={lugar === "montanha" || neve} sem={0.4} />
      <Montanha p={[6, 0, -38]} s={16} cor={lugar === "montanha" ? "#7d889e" : "#5f8a5a"} neve={lugar === "montanha" || neve} sem={1.3} />
      <Montanha p={[22, 0, -30]} s={10} cor={lugar === "montanha" ? "#97a2b6" : "#7aa26c"} neve={neve} sem={2.1} />
    </>}
    {lugar === "campo" && <><Casinha p={[4.6, 0, -5.4]} cor="#e6d3b0" teto="#b8433b" noite={noite} r={-0.3} /><Cerca x0={-6} x1={2.2} z={-2.6} />
      {[[-5.5, -6], [-8, -3], [8, -8], [-3, -10], [11, -4]].map(([x, z], i) => <Arvore key={i} p={[x, 0, z]} s={0.9 + (i % 3) * 0.2} cor={copa} sem={i + 2} />)}</>}
    {lugar === "floresta" && <>
      {Array.from({ length: 26 }, (_, i) => { const x = (r() - 0.5) * 26, z = -2.5 - r() * 14; return Math.abs(x) < 2.4 && z > -5 ? null : i % 3 ? <Pinheiro key={i} p={[x, 0, z]} s={1 + r() * 0.8} neve={neve} cor={i % 2 ? "#2f6b3e" : "#3a7a46"} /> : <Arvore key={i} p={[x, 0, z]} s={1 + r() * 0.5} cor={copa} sem={i} />; })}
      <Z z={2.4}><Pinheiro p={[-3.2, 0, 2.4]} s={1.3} neve={neve} /></Z>
      {[[-2, -1.5], [2.6, -2]].map(([x, z], i) => <Pedra key={i} p={[x, 0.15, z]} s={0.5} rot={i} />)}
    </>}
    {lugar === "montanha" && <>{Array.from({ length: 12 }, (_, i) => <Pinheiro key={i} p={[(i % 2 ? 1 : -1) * (3 + r() * 8), 0, -3 - r() * 10]} s={0.9 + r() * 0.6} neve />)}{[[-2.4, -1], [3, -2.2]].map(([x, z], i) => <Pedra key={i} p={[x, 0.2, z]} s={0.7} rot={i} cor="#8a8a88" />)}</>}
    {lugar === "praia" && <>{[[-3.8, -1.6, 0.3], [4.2, -2.4, -0.25]].map(([x, z, inc], i) => <group key={i} position={[x, 0, z]} rotation={[0, 0, inc]}>
      {Array.from({ length: 6 }, (_, j) => <Cil key={j} p={[0, 0.3 + j * 0.55, 0]} s={[0.24 - j * 0.015, 0.55, 0.24 - j * 0.015]} r={[0, 0, j * 0.03]} cor={j % 2 ? "#a07850" : "#8a6440"} n={6} />)}
      {Array.from({ length: 6 }, (_, j) => <Cone key={"f" + j} p={[Math.cos(j) * 0.7, 3.4, Math.sin(j) * 0.7]} s={[0.4, 1.6, 0.18]} r={[Math.sin(j) * 1.2, j, -Math.cos(j) * 1.2]} cor="#4f9a45" n={4} />)}</group>)}
      <group position={[1.6, 0, -1.4]}><Cil p={[0, 1.1, 0]} s={[0.05, 2.2, 0.05]} cor="#ffffff" /><Cone p={[0, 2.3, 0]} s={[2.2, 0.5, 2.2]} cor="#e85a5a" n={8} /></group></>}
    {lugar === "deserto" && <>{[[-3.2, -1.8, 1.2], [3.8, -3, 1.6], [-7, -6, 1.4]].map(([x, z, s], i) => <group key={i} position={[x, 0, z]} scale={s}>
      <Cil p={[0, 0.8, 0]} s={[0.36, 1.6, 0.36]} cor="#5c9a4a" n={7} /><Cil p={[0.36, 1, 0]} s={[0.22, 0.24, 0.22]} r={[0, 0, Math.PI / 2]} cor="#5c9a4a" n={6} /><Cil p={[0.5, 1.3, 0]} s={[0.22, 0.6, 0.22]} cor="#5c9a4a" n={6} /></group>)}
      {[[-12, -26, 7], [10, -30, 9]].map(([x, z, s], i) => <group key={"m" + i} position={[x, 0, z]}><Caixa p={[0, s / 2, 0]} s={[s * 1.6, s, s]} cor="#c9764a" /><Caixa p={[0, s + 0.3, 0]} s={[s * 1.7, 0.6, s * 1.1]} cor="#b8653e" /></group>)}
      {[[-1.8, -0.8], [2.6, -1]].map(([x, z], i) => <Pedra key={i} p={[x, 0.12, z]} s={0.35} rot={i} cor="#c09a6a" />)}</>}
    {nuvens}
  </group>;
};

// ---------------------------------------------------------------- luz por hora (+ interior quente)
function ceuCss(hora: Hora, lugar: Lugar): string {
  if (lugar === "espaco") return "linear-gradient(#070818, #1c1a48)";
  if (SALAS[lugar]) return lugar === "estacao" ? "#0b1230" : "#3a2a20";
  return ({ manha: "linear-gradient(#9fd3f5, #ffd9c2 60%)", dia: "linear-gradient(#5fb4ee, #c4e6fa 60%)", tarde: "linear-gradient(#7fb0e0, #ffc27a 62%)", anoitecer: "linear-gradient(#2e2f6e, #e8826a 64%)", noite: "linear-gradient(#070d26, #1d2a5a 64%)" } as Record<Hora, string>)[hora];
}
const Luzes: React.FC<{ hora: Hora; lugar: Lugar; noite: boolean }> = ({ hora, lugar, noite }) => {
  const sala = SALAS[lugar];
  if (sala) {
    const q = sala.quente;
    return <>
      <hemisphereLight args={[q ? "#f6ead8" : "#e4f0ff", q ? "#5a4a3e" : "#4a5468", noite ? 1.3 : 2.2]} />
      <directionalLight position={[3.5, 7, 6]} intensity={noite ? 1.0 : 2.5} color={q ? "#ffd9a8" : "#f4f8ff"} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0006} shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={8} shadow-camera-bottom={-4} shadow-radius={4} />
      <pointLight position={[0.6, 2.6, 0.6]} intensity={noite ? 5 : 2} distance={9} color={q ? "#ffcf8a" : "#bfe6ff"} />
    </>;
  }
  const L = ({ manha: ["#ffe2c8", 2.2, [-8, 5, 6], "#cfe8ff", 1.3], dia: ["#fff4dc", 2.8, [6, 10, 7], "#d8ecff", 1.5], tarde: ["#ffc27a", 2.4, [-9, 5, 5], "#ffe1b8", 1.3], anoitecer: ["#ff8a5c", 1.3, [-9, 3, 5], "#7a6aaa", 1.1], noite: ["#a8bcff", 1.1, [5, 9, 6], "#46559a", 1.5] } as Record<Hora, [string, number, V3, string, number]>)[lugar === "espaco" ? "dia" : hora];
  return <>
    <hemisphereLight args={[L[3], noite ? "#1a1f38" : "#6a6048", L[4]]} />
    <directionalLight position={L[2]} intensity={L[1]} color={L[0]} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0006} shadow-camera-left={-12} shadow-camera-right={12} shadow-camera-top={10} shadow-camera-bottom={-6} shadow-radius={4} />
  </>;
};

const CameraR3F: React.FC<{ cam: Cam3 }> = ({ cam }) => {
  const { camera } = useThree();
  camera.position.set(...cam.pos);
  (camera as THREE.PerspectiveCamera).fov = cam.fov;
  (camera as THREE.PerspectiveCamera).near = 0.08; (camera as THREE.PerspectiveCamera).far = 260;
  (camera as THREE.PerspectiveCamera).updateProjectionMatrix();
  camera.up.set(0, 1, 0); camera.lookAt(...cam.alvo);
  if (cam.roll) camera.rotateZ(cam.roll);
  return null;
};

export const ehInterior = (l: Lugar) => !!SALAS[l] || receitaInterna(l);

/** Mundo low-poly numa tela (camada "fundo" ou "frente"). bancada: x de uma bancada na frente dos bonecos. */
export const MundoLowPoly: React.FC<{ lugar: Lugar; hora: Hora; est: Estacao; cam: Cam3; t: number; W: number; H: number; camada: "fundo" | "frente"; zCorte: number; bancada?: V3 | null; desfoque?: number }> = ({ lugar, hora, est, cam, t, W, H, camada, zCorte, bancada, desfoque = 0 }) => {
  const sala = SALAS[lugar];
  const noite = hora === "noite" || hora === "anoitecer";
  const fundo = camada === "fundo";
  return (
    <div style={{ position: "absolute", inset: 0, background: fundo ? ceuCss(hora, lugar) : "transparent", filter: desfoque ? `blur(${desfoque}px)` : undefined }}>
      <ThreeCanvas width={W} height={H} shadows flat gl={{ alpha: true, antialias: true, preserveDrawingBuffer: true }} camera={{ fov: cam.fov, position: cam.pos, near: 0.08, far: 260 }}>
        <CameraR3F cam={cam} />
        <Luzes hora={hora} lugar={lugar} noite={noite} />
        {!sala && !fundo ? null : null}
        <CamadaCtx.Provider value={{ camada, zCorte, frente: false }}>
          {fundo && (lugar === "floresta" || lugar === "campo") && <BosqueGLB especies={lugar === "floresta" ? ["pinheiro", "carvalho", "betula"] : ["carvalho", "bordo", "cerejeira"]} n={5} z={[-18, -8]} x={12} alt={[4, 6]} t={t} est={est} estilo="lowpoly" semente={lugar.length + 2} />}{/* árvores do tree.js */}
          {temReceita(lugar) ? (fundo ? <MundoReceita lugar={lugar} modo="recorte" tecnica="recorte" hora={hora} est={est} t={t} luzes={false} /> : null) : sala ? <SalaInterna lugar={lugar} sala={sala} noite={noite} t={t} /> : <Exterior lugar={lugar} est={est} noite={noite} t={t} />}
          {bancada && <Bancada p={bancada} cor={lugar === "hospital" ? "#c8d2d6" : lugar === "estacao" ? "#5a6478" : "#6e5644"} />}
        </CamadaCtx.Provider>
      </ThreeCanvas>
    </div>
  );
};
