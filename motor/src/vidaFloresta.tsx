// Vida da floresta (lugar "floresta"): riacho que desce serpenteando até o lago (água correndo, espuma nas
// quedas, pedras nas margens, terra molhada, galho caído coberto de musgo atravessando), sapo em cima de uma pedra
// com musgo (papo inflando, piscadas, um pulinho de vez em quando), brotos de samambaia enrolados e folhas
// caindo o tempo todo, girando. Coordenadas do mundo do tema (dentro da escala E).
import React, { useMemo } from "react";
import * as THREE from "three";
import { aleatorio } from "./tempo";
import { texturaRica } from "./texturas";
import { tuboAfinado, copaTufos, PedraCartoon, folha } from "./arvoreCartoon";

type Chao = (x: number, z: number) => number;
// traçado do riacho: do fundo à esquerda até a beira do lago
const PONTOS: [number, number][] = [[4.2, -20], [2.6, -14], [0.7, -10.2], [-1.3, -7.5], [-3.6, -5.7], [-6.6, -4.3]];
const curva = new THREE.CatmullRomCurve3(PONTOS.map(([x, z]) => new THREE.Vector3(x, 0, z)));
const AMOSTRAS = curva.getSpacedPoints(160);
const larguraEm = (k: number) => 0.78 + Math.sin(k * 17) * 0.1 + k * 0.25;
/** distância (no chão) até o eixo do riacho */
export function distRiacho(x: number, z: number) { let m = 1e9; for (const p of AMOSTRAS) { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < m) m = d; } return Math.sqrt(m); }

let texOnda: THREE.CanvasTexture | null = null, texEspuma: THREE.CanvasTexture | null = null;
function ondas() { // normal de ondinhas alongadas na direção da correnteza
  if (texOnda) return texOnda;
  const S = 256, c = document.createElement("canvas"); c.width = c.height = S; const g = c.getContext("2d")!; const im = g.createImageData(S, S); const r = aleatorio(44);
  const ond = Array.from({ length: 14 }, () => [r() * S, r() * S, 6 + r() * 14, r() * 6]);
  const h = (x: number, y: number) => { let v = 0; for (const [cx, cy, rr, f] of ond) { for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) { const d = Math.hypot((x - cx - dx) * 1.0, (y - cy - dy) * 0.45); if (d < rr * 3) v += Math.sin(d / rr * 3 + f) * Math.exp(-d / (rr * 1.5)); } } return v; };
  const H = new Float32Array(S * S); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) H[y * S + x] = h(x, y);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const dx = H[y * S + ((x + 1) % S)] - H[y * S + ((x + S - 1) % S)], dy = H[((y + 1) % S) * S + x] - H[((y + S - 1) % S) * S + x]; const nx = -dx * 0.9, ny = -dy * 0.9, il = 1 / Math.sqrt(nx * nx + ny * ny + 1); const i = (y * S + x) * 4; im.data[i] = (nx * il * 0.5 + 0.5) * 255; im.data[i + 1] = (ny * il * 0.5 + 0.5) * 255; im.data[i + 2] = (il * 0.5 + 0.5) * 255; im.data[i + 3] = 255; }
  g.putImageData(im, 0, 0); texOnda = new THREE.CanvasTexture(c); texOnda.wrapS = texOnda.wrapT = THREE.RepeatWrapping; return texOnda;
}
function espuma() { // riscos de espuma ao longo da correnteza
  if (texEspuma) return texEspuma;
  const S = 256, c = document.createElement("canvas"); c.width = c.height = S; const g = c.getContext("2d")!; const r = aleatorio(45);
  g.fillStyle = "#000"; g.fillRect(0, 0, S, S); g.strokeStyle = "#fff"; g.lineCap = "round";
  for (let i = 0; i < 90; i++) { const x = r() * S, y = r() * S, l = 10 + r() * 40; g.globalAlpha = 0.3 + r() * 0.6; g.lineWidth = 1 + r() * 3; for (const dy of [-S, 0, S]) { g.beginPath(); g.moveTo(x, y + dy); g.quadraticCurveTo(x + (r() - 0.5) * 8, y + dy + l / 2, x + (r() - 0.5) * 6, y + dy + l); g.stroke(); } }
  texEspuma = new THREE.CanvasTexture(c); texEspuma.wrapS = texEspuma.wrapT = THREE.RepeatWrapping; return texEspuma;
}

/** fita ao longo do riacho (água, espuma ou terra molhada), assentada no relevo */
function fita(chao: Chao, alarga: number, dy: number, comAlfa: boolean) {
  const pos: number[] = [], uv: number[] = [], cor: number[] = [], idx: number[] = []; const n = AMOSTRAS.length; let comp = 0;
  for (let i = 0; i < n; i++) {
    const p = AMOSTRAS[i], k = i / (n - 1), tg = curva.getTangentAt(Math.min(0.999, k)); const nx = -tg.z, nz = tg.x, w = larguraEm(k) * alarga;
    if (i) comp += p.distanceTo(AMOSTRAS[i - 1]);
    const y = chao(p.x, p.z) + dy, yAnt = i ? chao(AMOSTRAS[i - 1].x, AMOSTRAS[i - 1].z) : y - dy, desce = Math.min(1, Math.abs(y - dy - yAnt) * 6);
    for (const s of [-1, 1]) { const x = p.x + nx * w * s, z = p.z + nz * w * s; pos.push(x, Math.max(y, chao(x, z) + dy * 0.6), z); uv.push((s + 1) / 2, comp * 0.35); if (comAlfa) cor.push(1, 1, 1, Math.min(1, 0.25 + desce * 0.9)); }
  }
  for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); if (comAlfa) g.setAttribute("color", new THREE.Float32BufferAttribute(cor, 4)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

/** Sapo cartoon próprio: corpo em gota, barriga clara, olhos grandes no alto que piscam, papo que infla. */
const Sapo: React.FC<{ t: number }> = ({ t }) => {
  const pulo = Math.max(0, Math.sin(((t % 6.5) / 6.5) * Math.PI * 2 * 1 - 4.6)) ; const salto = (t % 6.5) > 5.6 ? Math.sin(((t % 6.5) - 5.6) / 0.9 * Math.PI) * 0.18 : 0; void pulo;
  const papo = 1 + Math.max(0, Math.sin(t * 5.2)) * 0.55 * ((t % 3.2) < 1.6 ? 1 : 0);
  const pisca = (t % 3.7) < 0.12 ? 0.15 : 1;
  const verde = "#6cbf3c", escuro = "#4e9a2e", claro = "#e8f2b8";
  return <group position={[0, salto, 0]} scale={0.32}>
    <mesh position={[0, 0.32, 0]} scale={[0.62, 0.42, 0.55]} castShadow><sphereGeometry args={[1, 24, 18]} /><meshStandardMaterial color={verde} roughness={0.45} /></mesh>
    <mesh position={[0, 0.25, 0.22]} scale={[0.48, 0.3, 0.4]}><sphereGeometry args={[1, 20, 14]} /><meshStandardMaterial color={claro} roughness={0.5} /></mesh>
    <mesh position={[0, 0.2, 0.42]} scale={[0.22 * papo, 0.16 * papo, 0.2 * papo]}><sphereGeometry args={[1, 16, 12]} /><meshStandardMaterial color="#f4f6c8" roughness={0.3} transparent opacity={0.92} /></mesh>
    {[-1, 1].map((s) => <group key={s}>
      <group position={[s * 0.3, 0.68, 0.18]}>
        <mesh castShadow><sphereGeometry args={[0.2, 18, 14]} /><meshStandardMaterial color={verde} roughness={0.45} /></mesh>
        <mesh position={[0, 0.02, 0.09]} scale={[1, pisca, 1]}><sphereGeometry args={[0.15, 18, 14]} /><meshStandardMaterial color="#fffdf0" roughness={0.2} /></mesh>
        <mesh position={[0, 0.02, 0.22]} scale={[1, pisca, 0.5]}><sphereGeometry args={[0.07, 12, 10]} /><meshStandardMaterial color="#1a1a1a" roughness={0.1} /></mesh>
      </group>
      <mesh position={[s * 0.45, 0.12, 0.05]} rotation={[0, 0, s * 0.5]} scale={[0.32, 0.14, 0.3]} castShadow><sphereGeometry args={[1, 14, 10]} /><meshStandardMaterial color={escuro} roughness={0.5} /></mesh>
      <mesh position={[s * 0.25, 0.06, 0.45]} scale={[0.14, 0.06, 0.18]}><sphereGeometry args={[1, 12, 8]} /><meshStandardMaterial color={escuro} roughness={0.5} /></mesh>
    </group>)}
    <mesh position={[0, 0.44, 0.48]} rotation={[0.2, 0, 0]} scale={[0.26, 0.03, 0.05]}><sphereGeometry args={[1, 12, 6]} /><meshStandardMaterial color="#2f5a1c" /></mesh>
  </group>;
};

export const VidaFloresta: React.FC<{ t: number; chao: Chao; dia: boolean }> = ({ t, chao, dia }) => {
  const d = useMemo(() => {
    const r = aleatorio(5150);
    const agua = fita(chao, 1, 0.05, false), terra = fita(chao, 1.55, 0.02, false), esp = fita(chao, 0.95, 0.065, true);
    // pedras nas margens
    const pedras: { x: number; z: number; s: number; sem: number }[] = [];
    AMOSTRAS.forEach((p, i) => { if (i % 5) return; const k = i / (AMOSTRAS.length - 1), tg = curva.getTangentAt(Math.min(0.999, k)); for (const s of [-1, 1]) if (r() < 0.75) { const w = larguraEm(k) * (1.05 + r() * 0.35); pedras.push({ x: p.x - tg.z * w * s, z: p.z + tg.x * w * s, s: 0.22 + r() * 0.3, sem: 500 + i * 2 + (s > 0 ? 1 : 0) }); } });
    // pedras dentro da água (a correnteza contorna)
    for (let i = 0; i < 6; i++) { const p = AMOSTRAS[20 + i * 22]; if (p) pedras.push({ x: p.x + (r() - 0.5) * 0.4, z: p.z + (r() - 0.5) * 0.4, s: 0.2 + r() * 0.15, sem: 800 + i }); }
    // galho caído atravessando
    const k0 = 0.42, pc = curva.getPointAt(k0), tg = curva.getTangentAt(k0), nx = -tg.z, nz = tg.x;
    const a = new THREE.Vector3(pc.x - nx * 1.9, chao(pc.x - nx * 1.9, pc.z - nz * 1.9) + 0.18, pc.z - nz * 1.9), b = new THREE.Vector3(pc.x + nx * 2.1, chao(pc.x + nx * 2.1, pc.z + nz * 2.1) + 0.3, pc.z + nz * 2.1);
    const meio = a.clone().lerp(b, 0.5).add(new THREE.Vector3(0, 0.22, 0));
    const galhoC = new THREE.CatmullRomCurve3([a, a.clone().lerp(meio, 0.5).add(new THREE.Vector3(0, 0.08, 0.05)), meio, b]);
    const galho = tuboAfinado(galhoC, 0.16, 0.09, 22, 10);
    const ramo = tuboAfinado(new THREE.CatmullRomCurve3([meio, meio.clone().add(new THREE.Vector3(0.3, 0.35, 0.15)), meio.clone().add(new THREE.Vector3(0.5, 0.62, 0.1))]), 0.05, 0.02, 8, 6);
    const musgo = copaTufos(Array.from({ length: 6 }, (_, i) => ({ c: galhoC.getPointAt(0.1 + i * 0.15).add(new THREE.Vector3(0, 0.12, 0)), r: 0.16 + r() * 0.06 })), "#86c94e", 61, 40, 0.35);
    // sapo numa pedra com musgo, na margem de dentro
    const kS = 0.78, ps = curva.getPointAt(kS), ts = curva.getTangentAt(kS); const sx = ps.x + ts.z * 0.95, sz = ps.z - ts.x * 0.95;
    // brotos de samambaia enrolados (báculos)
    const brotos: { x: number; z: number; s: number; rot: number; g: THREE.BufferGeometry }[] = [];
    for (let i = 0; i < 40 && brotos.length < 16; i++) {
      const x = -3.4 + r() * 6.8 + (r() < 0.5 ? -4 : 4) * r(), z = -4.6 - r() * 3.2; if (Math.abs(x) < 2.4 && z > -4.2) continue; if (chao(x, z) > 0.12 || distRiacho(x, z) < 1.2) continue;
      const pts: THREE.Vector3[] = []; const h = 0.35 + r() * 0.25; for (let k = 0; k <= 22; k++) { const u = k / 22; if (u < 0.55) pts.push(new THREE.Vector3(Math.sin(u * 2) * 0.03, (u / 0.55) * h, 0)); else { const v = (u - 0.55) / 0.45, ang = v * Math.PI * 2.2, rr = 0.07 * (1 - v * 0.75); pts.push(new THREE.Vector3(rr * Math.sin(ang), h + rr - rr * Math.cos(ang), 0)); } }
      brotos.push({ x, z, s: 0.8 + r() * 0.5, rot: r() * 6, g: tuboAfinado(new THREE.CatmullRomCurve3(pts), 0.018, 0.012, 30, 6) });
    }
    // folhas caindo
    const folhas = Array.from({ length: 34 }, () => ({ x: (r() - 0.5) * 16, z: -9 + r() * 12, y0: r() * 9, v: 0.35 + r() * 0.35, f: r() * 6, cor: ["#8bc34a", "#c5d65a", "#e0b84a", "#6fae3e"][Math.floor(r() * 4)] }));
    return { agua, terra, esp, pedras, galho, ramo, musgo, sx, sz, brotos, folhas };
  }, [chao]);
  const onda = ondas(), esp = espuma();
  onda.offset.set(0, -t * 0.35); esp.offset.set(0, -t * 0.9);
  const casca = texturaRica("casca", "#7a5e44", [2, 1], 2, 256);
  return <group>
    <mesh geometry={d.terra} receiveShadow><meshStandardMaterial color="#4a3b2c" roughness={0.6} /></mesh>
    <mesh geometry={d.agua} receiveShadow><meshStandardMaterial color="#2f8fb8" roughness={0.06} metalness={0.15} normalMap={onda} normalScale={new THREE.Vector2(0.7, 0.7)} transparent opacity={0.86} envMapIntensity={1.5} /></mesh>
    <mesh geometry={d.esp}><meshBasicMaterial color="#f2fbff" alphaMap={esp} vertexColors transparent depthWrite={false} opacity={0.85} /></mesh>
    {d.pedras.map((p, i) => <group key={i} position={[p.x, chao(p.x, p.z) - 0.04, p.z]} scale={p.s} rotation={[0, i * 1.7, 0]}><PedraCartoon cor="#8d8a9c" semente={p.sem} musgo={i % 3 === 0} /></group>)}
    <mesh geometry={d.galho} castShadow receiveShadow><meshStandardMaterial {...casca} roughness={0.9} /></mesh>
    <mesh geometry={d.ramo} castShadow><meshStandardMaterial {...casca} roughness={0.9} /></mesh>
    <primitive object={d.musgo} />
    <group position={[d.sx, chao(d.sx, d.sz), d.sz]} rotation={[0, 0.4, 0]}>
      <group scale={0.55}><PedraCartoon cor="#8d8a9c" semente={77} musgo /></group>
      <group position={[0, 0.3, 0]}><Sapo t={t} /></group>
    </group>
    {d.brotos.map((b, i) => <mesh key={"b" + i} geometry={b.g} position={[b.x, chao(b.x, b.z), b.z]} rotation={[Math.sin(t * 1.3 + i) * 0.05, b.rot, Math.sin(t * 1.1 + i * 2) * 0.06]} scale={b.s} castShadow><meshStandardMaterial color="#7cc24a" roughness={0.6} /></mesh>)}
    {dia && d.folhas.map((f, i) => { const y = 9 - ((9 - f.y0 + t * f.v) % 9.2); return <mesh key={"f" + i} geometry={folha()} position={[f.x + Math.sin(t * 0.9 + f.f) * 0.7, Math.max(0.05, y + chao(f.x, f.z)), f.z + Math.cos(t * 0.7 + f.f) * 0.3]} rotation={[t * 1.6 + f.f, t * 1.1 + f.f, Math.sin(t * 2 + f.f)]} scale={0.9}><meshStandardMaterial color={f.cor} side={THREE.DoubleSide} roughness={0.7} /></mesh>; })}
  </group>;
};
