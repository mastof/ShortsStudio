// Cabelo do boneco palito: mechas de verdade em vez de cunhas planas. Cada mecha é um tubo achatado que afina
// da raiz à ponta ao longo de uma curva (barriga para fora + ponta que vira), com sulcos de fios (mapa de
// normais em listras), degradê de cor (raiz mais escura, ponta mais clara), brilho de cabelo (sheen) e balanço
// próprio: pende com a gravidade quando a cabeça inclina, vai para trás quando o boneco anda, sobe na queda do
// pulo e cada mecha oscila no seu tempo. As mechas nascem na superfície da cabeça (coordenadas esféricas).
import React, { useMemo } from "react";
import * as THREE from "three";
import { aleatorio } from "./tempo";
import { toon, matContorno } from "./desenho25d";

const R0 = 0.36; // raio da cabeça
type Mecha = { th: number; ph: number; len: number; larg: number; esp: number; barriga: number; ponta: number; peso: number };

let texFios: THREE.CanvasTexture | null = null;
function fios() { // sulcos dos fios: listras finas na direção da mecha (normal map)
  if (texFios) return texFios;
  const W = 64, H = 8, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d")!; const im = g.createImageData(W, H); const r = aleatorio(71);
  const alt = Array.from({ length: W }, (_, x) => Math.sin(x / W * Math.PI * 2 * 9) * 0.6 + (r() - 0.5) * 0.6);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const d = alt[(x + 1) % W] - alt[(x + W - 1) % W], nx = -d * 0.8, il = 1 / Math.sqrt(nx * nx + 1), i = (y * W + x) * 4; im.data[i] = (nx * il * 0.5 + 0.5) * 255; im.data[i + 1] = 128; im.data[i + 2] = (il * 0.5 + 0.5) * 255; im.data[i + 3] = 255; }
  g.putImageData(im, 0, 0); texFios = new THREE.CanvasTexture(c); texFios.wrapS = texFios.wrapT = THREE.RepeatWrapping; return texFios;
}
const mats = new Map<string, THREE.MeshPhysicalMaterial>();
const matsLisos = new Map<string, THREE.MeshPhysicalMaterial>();
/** material da calota e dos cachos (sem cor por vértice): um tom abaixo das mechas, como a raiz */
function matMassa(cor: string): THREE.Material { return toon("#" + new THREE.Color(cor).multiplyScalar(0.9).getHexString()); }
function matCabelo(cor: string): THREE.Material { return toon(cor, true); }

/** geometria da mecha no seu referencial: pende para -y a partir da raiz (0,0,0); +z é para fora da cabeça */
const geoCache = new Map<string, THREE.BufferGeometry>();
function geoMecha(m: Mecha) {
  const k = [m.len, m.larg, m.esp, m.barriga, m.ponta].map((v) => v.toFixed(3)).join("|"); if (geoCache.has(k)) return geoCache.get(k)!;
  const NV = 10, NU = 8, pos: number[] = [], uv: number[] = [], cor: number[] = [], idx: number[] = [];
  for (let j = 0; j <= NV; j++) {
    const v = j / NV, afina = Math.pow(1 - v, 0.65) * 0.92 + 0.08 * (1 - v);
    const cy = -v * m.len, cz = Math.sin(Math.PI * v) * m.barriga * m.len + v * v * m.ponta * m.len;
    const tom = 0.74 + v * 0.42;
    for (let i = 0; i <= NU; i++) { const a = (i / NU) * Math.PI * 2; pos.push(Math.cos(a) * m.larg * afina, cy, cz + Math.sin(a) * m.esp * afina); uv.push(i / NU * 2, v * 3); cor.push(tom, tom, tom); }
  }
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i; idx.push(a, a + 1, a + NU + 1, a + 1, a + NU + 2, a + NU + 1); } // faces para FORA (invertidas, o corpo sumia e só o contorno preto aparecia)
  // tampa da raiz: o tubo era aberto ali e, pela boca, aparecia o lado de dentro do contorno (dentes pretos no cabelo)
  const c0 = pos.length / 3; pos.push(0, 0, 0); uv.push(0, 0); cor.push(0.74, 0.74, 0.74);
  for (let i = 0; i < NU; i++) idx.push(c0, i, i + 1);
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(cor, 3)); g.setIndex(idx); g.computeVertexNormals();
  geoCache.set(k, g); return g;
}
/** orientação da raiz: +z = normal da cabeça, -y = descendo pelo meridiano, x = de lado */
function base(th: number, ph: number, raio = R0): { p: THREE.Vector3; q: THREE.Quaternion } {
  const n = new THREE.Vector3(Math.sin(th) * Math.sin(ph), Math.cos(th), Math.sin(th) * Math.cos(ph));
  const m = new THREE.Vector3(Math.cos(th) * Math.sin(ph), -Math.sin(th), Math.cos(th) * Math.cos(ph)); // derivada em th (desce)
  const x = new THREE.Vector3().crossVectors(m.clone().negate(), n).normalize();
  const mat = new THREE.Matrix4().makeBasis(x, m.clone().negate(), n);
  return { p: n.clone().multiplyScalar(raio), q: new THREE.Quaternion().setFromRotationMatrix(mat) };
}

// ---------------------------------------------------------------- VOLUME
const passo = (a: number, b: number, x: number) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const PARAM: Record<string, { base: number; frente: number; lado: number; nuca: number; tufo: number; freq: number }> = {
  curto: { base: 0.08, frente: 0.68, lado: 1.3, nuca: 2.02, tufo: 0.12, freq: 3 },
  longo: { base: 0.09, frente: 0.72, lado: 1.4, nuca: 1.98, tufo: 0.1, freq: 3 },
  coque: { base: 0.05, frente: 0.7, lado: 1.3, nuca: 1.92, tufo: 0.05, freq: 3 },
  cacheado: { base: 0.15, frente: 0.62, lado: 1.3, nuca: 1.95, tufo: 0.55, freq: 9 },
};
/** quanto o cabelo sobe da pele em (th, ph): zero fora da linha do cabelo; mais cheio no alto e atrás; tufos no contorno */
export function espessura(estilo: string, th: number, ph: number, chapeu: string | null, sem: number) {
  const P = PARAM[estilo]; if (!P || chapeu === "capuz") return { t: 0, m: 0 };
  const f = Math.abs(Math.atan2(Math.sin(ph), Math.cos(ph))); // 0 = frente, PI = nuca
  let linha = f < 1.6 ? P.frente + (P.lado - P.frente) * passo(0.5, 1.5, f) : P.lado + (P.nuca - P.lado) * passo(1.6, 2.7, f);
  // franja recortada: gomos grandes e redondos na testa e costeletas (o contorno de desenho)
  if (estilo !== "cacheado") linha += (f < 1.5 ? 0.11 : 0.05) * Math.pow(Math.abs(Math.sin(ph * (f < 1.5 ? 4 : 6) + 0.6)), 0.55);
  const m = passo(linha + 0.01, linha - 0.035, th); // degrau curto: a borda do volume aparece (não é pintura)
  const tufo = 0.5 + 0.5 * Math.sin(ph * P.freq + sem) * Math.sin(th * (P.freq + 2) + ph * 2 + sem * 0.7);
  let t = P.base * (0.72 + 0.4 * Math.max(0, Math.cos(th)) + 0.25 * passo(1.2, 2.6, f)) + P.base * P.tufo * tufo * tufo;
  if (chapeu) { const aperta = chapeu === "coroa" ? 0.85 : chapeu === "boina" ? 0.55 : 0.25; t *= th < 1.1 ? aperta : 0.8; } // chapéu grande amassa o alto; coroa e boina quase não
  return { t: t * m, m };
}
const volCache = new Map<string, THREE.BufferGeometry>();
function geoVolume(estilo: string, chapeu: string | null, sem: number) {
  const k = estilo + "|" + chapeu + "|" + sem; if (volCache.has(k)) return volCache.get(k)!;
  const g = new THREE.SphereGeometry(1, 72, 44); const p = g.attributes.position as THREE.BufferAttribute; const cor: number[] = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), th = Math.acos(Math.max(-1, Math.min(1, y))), ph = Math.atan2(x, z);
    // fora da linha do cabelo a casca (e o contorno dela) afunda sob a pele: antes o contorno vazava em dentes pretos
    const e = espessura(estilo, th, ph, chapeu, sem), r = R0 * (0.93 + 0.045 * e.m) + e.t;
    p.setXYZ(i, x * r, y * r, z * r);
    const tom = (0.72 + 0.3 * Math.max(0, Math.cos(th)) + (e.t / (PARAM[estilo]?.base || 1)) * 0.08) * (0.85 + 0.15 * e.m);
    cor.push(tom, tom, tom);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(cor, 3)); g.computeVertexNormals();
  volCache.set(k, g); return g;
}

/** cópia da casca só para o contorno: normais RADIAIS. Com as normais da própria casca, os degraus da linha do
 *  cabelo empurravam o casco de lado e ele furava a casca em dentes pretos (no meio do cabelo, de costas). */
const contCache = new Map<string, THREE.BufferGeometry>();
function geoVolumeContorno(estilo: string, chapeu: string | null, sem: number) {
  const k = estilo + "|" + chapeu + "|" + sem; if (contCache.has(k)) return contCache.get(k)!;
  const g = geoVolume(estilo, chapeu, sem).clone(); const p = g.attributes.position as THREE.BufferAttribute; const n = g.attributes.normal as THREE.BufferAttribute; const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.set(p.getX(i), p.getY(i), p.getZ(i)).normalize(); n.setXYZ(i, v.x, v.y, v.z); }
  n.needsUpdate = true; contCache.set(k, g); return g;
}

function penteado(estilo: string, temChapeu: boolean, capuz: boolean, sem: number): Mecha[] {
  const r = aleatorio(sem * 13 + estilo.length * 7); const l: Mecha[] = [];
  const M = (th: number, ph: number, len: number, larg: number, barriga = 0.18, ponta = 0.25, peso = 0.5, esp = 0.055) => l.push({ th, ph, len: len * (0.9 + r() * 0.2), larg: larg * 1.3 * (0.9 + r() * 0.2), esp, barriga, ponta, peso });
  const franja = (n: number, len: number) => { for (let i = 0; i < n; i++) { const ph = -0.7 + (1.4 * i) / (n - 1); M(0.4 + Math.abs(ph) * 0.22, ph, len, 0.1, 0.12, 0.3, 0.2, 0.05); } };
  if (estilo === "careca") return l;
  if (estilo === "curto") {

  } else if (estilo === "longo") {
    if (!temChapeu) franja(4, 0.17);
    if (capuz) { for (const s of [-1, 1]) { M(1.0, s * 0.8, 0.3, 0.075, 0.06, 0.05, 0.8); M(1.1, s * 0.95, 0.27, 0.065, 0.05, 0.05, 0.8); } } // só as mechas que escapam do capuz, junto ao rosto
    else {
      for (let a = 0; a < 7; a++) { const ph = Math.PI * 0.6 + (a / 6) * Math.PI * 0.8; M(0.85 + r() * 0.15, ph, 0.46, 0.13, 0.12, 0.18, 1, 0.06); }
      for (const s of [-1, 1]) { M(1.05, s * 1.25, 0.4, 0.085, 0.1, 0.2, 0.9); M(1.2, s * 1.45, 0.42, 0.08, 0.08, 0.22, 1); }
    }

  } else if (estilo === "coque") {
    if (!temChapeu) franja(4, 0.13);
    if (!capuz) for (let a = 0; a < 6; a++) { const ph = 1.2 + (a / 5) * (Math.PI * 2 - 2.4); M(1.2, ph, 0.12, 0.1, 0.02, -0.05, 0.1, 0.03); } // nuca bem presa
    for (const s of [-1, 1]) M(1.15, s * 1.2, 0.22, 0.03, 0.1, 0.3, 1, 0.015); // fiozinhos soltos
  } else if (estilo === "cacheado") {
    if (!temChapeu) franja(5, 0.1);
  }
  return l;
}

/** raiz da mecha: assentada SOBRE a casca do volume (enterrada, só o contorno dela furava a casca em dentes pretos) */
const raizMecha = (e: { t: number; m: number }) => R0 * (0.93 + 0.045 * e.m) + e.t * 0.97;

export const CabeloPalito: React.FC<{ estilo: string; cor: string; chapeu: string | null; sem: number; pitch: number; rolagem: number; trail: number; sobe: number; t: number }> = ({ estilo, cor, chapeu, sem, pitch, rolagem, trail, sobe, t }) => {
  const capuz = chapeu === "capuz", temChapeu = !!chapeu;
  const lista = useMemo(() => penteado(estilo, temChapeu, capuz, sem).map((m) => ({ m, b: base(m.th, m.ph, raizMecha(espessura(estilo, m.th, m.ph, chapeu, sem))), g: geoMecha(m) })), [estilo, temChapeu, capuz, sem, chapeu]);
  const cachos = useMemo(() => { if (estilo !== "cacheado") return []; const r = aleatorio(sem + 99); return Array.from({ length: 34 }, () => { const th = 0.15 + r() * 1.25, ph = r() * Math.PI * 2; if (Math.abs(((ph + Math.PI) % (Math.PI * 2)) - Math.PI) < 0.9 && th > 0.6) return null; const b = base(th, ph, R0 * 0.975 + espessura("cacheado", th, ph, chapeu, sem).t * 0.92); return { p: b.p, q: b.q, s: 0.06 + r() * 0.04, g: r() * 6 }; }).filter(Boolean) as { p: THREE.Vector3; q: THREE.Quaternion; s: number; g: number }[]; }, [estilo, sem, chapeu]);
  const material = matCabelo(cor);
  if (estilo === "careca") return null;
  return <group>
    {/* volume: casca grossa com tufos, saindo da linha do cabelo (a borda tem espessura) */}
    {!capuz && <><mesh geometry={geoVolume(estilo, chapeu, sem)} material={material} castShadow receiveShadow /><mesh geometry={geoVolumeContorno(estilo, chapeu, sem)} material={matContorno(0.012)} /></>}
    {lista.map(({ m, b, g }, i) => {
      // balanço: mechas pesadas pendem contra a inclinação da cabeça e ficam para trás no movimento
      const atras = Math.max(0, -Math.cos(m.ph));
      const swing = m.peso * (-pitch * Math.cos(m.ph) * 0.8 + trail * (0.25 + atras * 0.6) + sobe * 0.35) + Math.sin(t * 3.2 + i * 1.7) * 0.04 * m.peso + Math.sin(t * 7 + i) * 0.01;
      const lado = m.peso * (-rolagem * Math.sin(m.ph) * 0.6) * Math.cos(m.ph) + Math.sin(t * 2.7 + i * 2.3) * 0.03 * m.peso;
      return <group key={i} position={b.p} quaternion={b.q}><group rotation={[swing, 0, lado]}><mesh geometry={g} material={material} castShadow /><mesh geometry={g} material={matContorno(0.007)} /></group></group>;
    })}
    {estilo === "coque" && !capuz && <group position={[0, 0.3, -0.18]} rotation={[-0.5, 0, 0]}>
      <mesh scale={[0.13, 0.12, 0.13]} material={matMassa(cor)}><sphereGeometry args={[1, 20, 14]} /></mesh><mesh scale={[0.13, 0.12, 0.13]} material={matContorno(0.08)}><sphereGeometry args={[1, 20, 14]} /></mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.04, 0]} material={matMassa(cor)}><torusGeometry args={[0.1, 0.025, 8, 20]} /></mesh>
      <mesh rotation={[0.3, 0.4, 0]} material={new THREE.MeshStandardMaterial({ color: "#e85d75", roughness: 0.5 })}><torusGeometry args={[0.135, 0.014, 6, 18]} /></mesh>
    </group>}
    {cachos.map((c, i) => <group key={"c" + i} position={c.p} quaternion={c.q}><group rotation={[Math.PI / 2, c.g, Math.sin(t * 2 + i) * 0.1]}><mesh material={matMassa(cor)}><torusGeometry args={[c.s * 0.7, c.s * 0.45, 8, 14]} /></mesh><mesh material={matContorno(0.008)}><torusGeometry args={[c.s * 0.7, c.s * 0.45, 8, 14]} /></mesh></group></group>)}
  </group>;
};

void fios; void mats; void matsLisos;
