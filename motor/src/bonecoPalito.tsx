// Boneco palito 3D (estilo chibi branco): cabeça grande e redonda direto sobre um tronco em "caixa arredondada",
// braços e pernas curtos em cápsula, sem mãos/pés detalhados. Rosto: olhos pretos, sobrancelhas pretas e a boca
// é um TRAÇO só, que muda de curva com a expressão e com a vogal falada.
//
// Roupa como nos bonecos low-poly de referência: quase toda PINTADA no próprio corpo (camisa = tronco e braço de
// outra cor, calça = perna, bota = fim da perna) — por isso fica justa. Por cima, só o que precisa cair:
// saia/manto/casaco/capa/cabelo comprido são PAINÉIS com dobradiça que pendem com a gravidade (compensam a
// inclinação do corpo), ficam para trás quando o boneco anda, sobem na descida de um pulo e são empurrados pelas
// pernas no passo (não atravessam). A velocidade sai da própria pose em dois instantes (t e t-Δ), sem estado.
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { pecasDe } from "./boneco";
import type { Personagem } from "./tipos";
import type { Pose3D } from "./boneco3d";
import { Reacao3D } from "./reacao3d";
import { CabeloPalito } from "./cabeloPalito";
import { Desenhado, geoBigode, geoBarba } from "./desenho25d";
import { rigPalito, OSSO, type Rot, type RigPose } from "./rigPalito";
import { Apoio3D } from "./apoioAcao";
import { tamNaMao } from "./objetosCatalogo";
import { Objeto3DCat } from "./objetosDesenho";

const BRANCO = "#f3f2ee";
const matCorpo = new THREE.MeshPhysicalMaterial({ color: BRANCO, roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.4, envMapIntensity: 0.6 });
const matTinta = new THREE.MeshStandardMaterial({ color: "#111114", roughness: 0.35 });
const cacheMat = new Map<string, THREE.Material>();
/** material de roupa/cabelo (fosco, facetado como low-poly quando pedido) */
function mat(cor: string, faceta = false, rug = 0.72) { const k = cor + faceta + rug; if (!cacheMat.has(k)) cacheMat.set(k, new THREE.MeshStandardMaterial({ color: cor, roughness: rug, flatShading: faceta, side: THREE.DoubleSide, envMapIntensity: 0.7 })); return cacheMat.get(k)!; }
const listras = new Map<string, THREE.MeshStandardMaterial>();
function matListras(c1: string, c2: string) { const k = c1 + c2; if (!listras.has(k)) { const c = document.createElement("canvas"); c.width = 16; c.height = 128; const g = c.getContext("2d")!; g.fillStyle = c1; g.fillRect(0, 0, 16, 128); g.fillStyle = c2; for (let y = 8; y < 128; y += 22) g.fillRect(0, y, 16, 10); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; listras.set(k, new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 })); } return listras.get(k)!; }
const bolinhas = new Map<string, THREE.MeshPhysicalMaterial>();
function matBolinhas(cor: string) { if (!bolinhas.has(cor)) { const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d")!; g.fillStyle = cor; g.fillRect(0, 0, 256, 256); g.fillStyle = "#ffffff"; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.beginPath(); g.arc(x * 32 + (y % 2) * 16 + 8, y * 32 + 16, 6.5, 0, Math.PI * 2); g.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 1.5); bolinhas.set(cor, new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.8, sheen: 0.6, sheenColor: new THREE.Color("#ffffff"), side: THREE.DoubleSide })); } return bolinhas.get(cor)!; }
const brilho = (cor: string, emis: string, k: number) => { const c = cor + emis + k; if (!cacheMat.has(c)) cacheMat.set(c, new THREE.MeshStandardMaterial({ color: cor, emissive: emis, emissiveIntensity: k, roughness: 0.15, flatShading: true })); return cacheMat.get(c)!; };

// ---------------------------------------------------------------- geometrias reaproveitadas
const geo = {
  peito: new RoundedBoxGeometry(0.33, 0.24, 0.25, 4, 0.1),
  barriga: new RoundedBoxGeometry(0.3, 0.2, 0.235, 4, 0.095),
  cabeca: new THREE.SphereGeometry(OSSO.cabecaR, 36, 26),
  bola: new THREE.SphereGeometry(1, 18, 14),
};
const capsula = new Map<string, THREE.CapsuleGeometry>();
const cap = (r: number, l: number) => { const k = r + "|" + l; if (!capsula.has(k)) capsula.set(k, new THREE.CapsuleGeometry(r, l, 6, 14)); return capsula.get(k)!; };
/** painel de pano: faixa curva (pedaço de cone) que pende da dobradiça (y=0) para baixo, abrindo da cintura à barra */
const paineis = new Map<string, THREE.BufferGeometry>();
function painel(larg0: number, larg1: number, comp: number, curva = 0.06) {
  const k = [larg0, larg1, comp, curva].join("|"); if (paineis.has(k)) return paineis.get(k)!;
  const nx = 4, ny = 5, pos: number[] = [], idx: number[] = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const v = j / ny, u = i / nx - 0.5, w = larg0 + (larg1 - larg0) * v; pos.push(u * w, -v * comp, -Math.pow(u * 2, 2) * curva * (0.5 + v)); }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; idx.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); paineis.set(k, g); return g;
}
/** mecha de cabelo: cunha facetada (larga na raiz, fina na ponta) */
void painel; void mecha;
const mechas = new Map<string, THREE.BufferGeometry>();
function mecha(larg: number, comp: number, esp = 0.05) {
  const k = larg + "|" + comp + "|" + esp; if (mechas.has(k)) return mechas.get(k)!;
  const s = new THREE.Shape(); s.moveTo(-larg / 2, 0); s.quadraticCurveTo(-larg * 0.35, -comp * 0.6, larg * 0.05, -comp); s.quadraticCurveTo(larg * 0.2, -comp * 0.5, larg / 2, 0); s.lineTo(-larg / 2, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: esp, bevelEnabled: true, bevelThickness: esp * 0.3, bevelSize: esp * 0.3, bevelSegments: 1, curveSegments: 4 }); g.translate(0, 0, -esp / 2); g.computeVertexNormals(); mechas.set(k, g); return g;
}

const E = (r: Rot, ordem: THREE.EulerOrder = "XYZ") => new THREE.Euler(r[0], r[1], r[2], ordem);
const cl = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

/** o que o corpo veste, a partir do personagem */
function guardaRoupa(p: ReturnType<typeof pecasDe>) {
  const tipo = p.roupa.tipo, roupa = p.roupa.cor, calca = p.calca, sapato = p.sapato;
  const base = { tronco: roupa, listras: tipo === "listrada" ? (p.roupa.cor2 || "#1d4e89") : null as string | null, bracoSup: roupa, bracoInf: BRANCO, coxa: calca, canela: calca, bota: sapato, cinto: null as string | null, saia: null as null | { comp: number; abre: number; cor: string }, casaco: null as null | { cor: string; comp: number }, gravata: null as string | null, capa: null as string | null, peito: null as string | null, barra: null as string | null, gola: true, lapela: false, decote: null as string | null, bolso: false };
  switch (tipo) {
    case "manto": return { ...base, bracoInf: roupa, barra: p.roupa.cor2 || "#c9973b", cinto: p.roupa.cor2 || "#c9973b", saia: { comp: 0.42, abre: 0.17, cor: roupa }, capa: p.chapeu === "bruxa" ? p.corChapeu || roupa : null };
    case "vestido": return { ...base, saia: { comp: 0.3, abre: 0.24, cor: roupa }, coxa: BRANCO, canela: BRANCO, cinto: p.roupa.cor2 || null, barra: "#ffffff" };
    case "jaleco": return { ...base, tronco: roupa, bracoInf: roupa, peito: p.roupa.cor2 || "#7aa6c2", casaco: { cor: roupa, comp: 0.36 }, lapela: true, gola: false };
    case "terno": return { ...base, bracoInf: roupa, peito: "#ffffff", gravata: p.roupa.cor2 || "#c0392b", casaco: { cor: roupa, comp: 0.13 }, lapela: true, gola: false };
    case "camiseta": return { ...base, cinto: "#6b4a2b" };
    case "pijama": return { ...base, coxa: roupa, canela: roupa, gola: false, decote: escurece(roupa, 0.8), bolso: true };
    default: return base;
  }
}

type Sinais = { vz: number; vx: number; vy: number; t: number };
/** sinais de movimento para a roupa e o cabelo: da pose em t e em t-Δ (velocidades), + a velocidade da cena */
function sinais(R: RigPose, Rp: RigPose, vel: number, t: number, dt: number): Sinais {
  return { vz: vel + (R.quadril.z - Rp.quadril.z) / dt, vx: (R.quadril.x - Rp.quadril.x) / dt, vy: (R.raiz.y + R.quadril.y - Rp.raiz.y - Rp.quadril.y) / dt, t };
}

// ---------------------------------------------------------------- tecido
/** pano: material físico com "sheen" (o brilho aveludado de tecido na borda da luz) e cor por vértice (barra) */
let texTrama: THREE.CanvasTexture | null = null;
function trama() { // sarja: diagonais finas em relevo (normal map), repetível
  if (texTrama) return texTrama;
  const S = 64, c = document.createElement("canvas"); c.width = c.height = S; const g = c.getContext("2d")!; const im = g.createImageData(S, S);
  const h = (x: number, y: number) => Math.sin(((x + y) / S) * Math.PI * 2 * 8) * 0.5 + Math.sin((x / S) * Math.PI * 2 * 16) * 0.15;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const dx = h(x + 1, y) - h(x - 1, y), dy = h(x, y + 1) - h(x, y - 1), nx = -dx * 0.9, ny = -dy * 0.9, il = 1 / Math.sqrt(nx * nx + ny * ny + 1), i = (y * S + x) * 4; im.data[i] = (nx * il * 0.5 + 0.5) * 255; im.data[i + 1] = (ny * il * 0.5 + 0.5) * 255; im.data[i + 2] = (il * 0.5 + 0.5) * 255; im.data[i + 3] = 255; }
  g.putImageData(im, 0, 0); texTrama = new THREE.CanvasTexture(c); texTrama.wrapS = texTrama.wrapT = THREE.RepeatWrapping; texTrama.repeat.set(5, 5); return texTrama;
}
let texPesponto: THREE.CanvasTexture | null = null;
function pesponto() { // tracejado branco em fundo transparente (costura)
  if (texPesponto) return texPesponto;
  const c = document.createElement("canvas"); c.width = 64; c.height = 8; const g = c.getContext("2d")!; g.clearRect(0, 0, 64, 8); g.fillStyle = "#ffffff"; for (let x = 2; x < 64; x += 16) g.fillRect(x, 2, 9, 4);
  texPesponto = new THREE.CanvasTexture(c); texPesponto.wrapS = texPesponto.wrapT = THREE.RepeatWrapping; return texPesponto;
}
const matCostura = new Map<string, THREE.MeshStandardMaterial>();
function costura(cor: string, voltas = 10) { const k = cor + voltas; if (!matCostura.has(k)) { const t = pesponto().clone(); t.repeat.set(voltas, 1); t.needsUpdate = true; matCostura.set(k, new THREE.MeshStandardMaterial({ color: cor, map: t, alphaMap: t, transparent: true, alphaTest: 0.4, roughness: 0.6 })); } return matCostura.get(k)!; }
const matPano = new Map<string, THREE.MeshPhysicalMaterial>();
function pano(cor = "#ffffff", vertCor = false) { const k = cor + vertCor; if (!matPano.has(k)) matPano.set(k, new THREE.MeshPhysicalMaterial({ color: vertCor ? "#ffffff" : cor, vertexColors: vertCor, roughness: 0.82, sheen: 0.7, sheenRoughness: 0.55, sheenColor: new THREE.Color(cor === "#ffffff" ? "#ffffff" : cor).lerp(new THREE.Color("#ffffff"), 0.55), side: THREE.DoubleSide, envMapIntensity: 0.6, normalMap: trama(), normalScale: new THREE.Vector2(0.35, 0.35) })); return matPano.get(k)!; }
const escurece = (c: string, k: number) => "#" + new THREE.Color(c).multiplyScalar(k).getHexString();

/** Saia/manto/aba de casaco em PANO CONTÍNUO: uma malha (anéis × colunas) refeita a cada quadro. Cada coluna pende
 *  da cintura num ângulo que soma gravidade (compensa a inclinação do quadril), abertura própria, rastro do
 *  movimento, subida na queda do pulo e o empurrão do joelho daquele lado; o pano desce em curva (mais aberto na
 *  barra), tem pregas suaves e uma barra de outra cor. `vao` (rad) deixa a frente aberta (casaco). */
const Saia: React.FC<{ R: RigPose; S: Sinais; comp: number; abre: number; cor: string; barra?: string; vao?: number; raio?: number; pregas?: number }> = ({ R, S, comp, abre, cor, barra, vao = 0, raio = 0.15, pregas = 9 }) => {
  const NA = 40, NV = 9;
  const g = useMemo(() => {
    const geo = new THREE.BufferGeometry(); const n = (NA + 1) * (NV + 1);
    geo.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    const cores: number[] = [], uv: number[] = [], c1 = new THREE.Color(cor), c2 = new THREE.Color(barra || escurece(cor, 0.72));
    for (let j = 0; j <= NV; j++) for (let i = 0; i <= NA; i++) { const a = (i / NA) * Math.PI * 2, vale = 0.86 + 0.14 * (0.5 + 0.5 * Math.cos(a * pregas)) * (j / NV); const c = (j >= NV - 1 ? c2.clone() : c1.clone().multiplyScalar(0.92 + (j / NV) * 0.08)).multiplyScalar(j ? vale : 1); cores.push(c.r, c.g, c.b); uv.push((i / NA) * 6, (j / NV) * 2); }
    geo.setAttribute("color", new THREE.Float32BufferAttribute(cores, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    const idx: number[] = []; for (let j = 0; j < NV; j++) for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i; idx.push(a, a + NA + 1, a + 1, a + 1, a + NA + 1, a + NA + 2); }
    geo.setIndex(idx); return geo;
  }, [cor, barra, pregas]);
  const gP = useMemo(() => { const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array((NA + 1) * 2 * 3), 3)); const uv: number[] = [], idx: number[] = []; for (let h = 0; h < 2; h++) for (let i = 0; i <= NA; i++) uv.push(i / NA, h); for (let i = 0; i < NA; i++) idx.push(i, i + NA + 1, i + 1, i + 1, i + NA + 1, i + NA + 2); geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); return geo; }, []);
  const joelhos = [0, 1].map((i) => { const c = R.coxa[i]; return { x: (i === 0 ? 1 : -1) * 0.5 + Math.sin(c[2]), z: Math.sin(-c[0]) * 1.6, k: Math.abs(c[0]) }; });
  const trail = cl(S.vz * 0.14, -0.3, 0.75), sobe = cl(-S.vy * 0.3, -0.15, 0.7), lado = cl(-S.vx * 0.35, -0.3, 0.3);
  const pos = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i <= NA; i++) {
    const a = vao ? vao / 2 + ((Math.PI * 2 - vao) * i) / NA : (i / NA) * Math.PI * 2;
    const dx = Math.sin(a), dz = Math.cos(a);
    let empurra = 0; for (const j of joelhos) { const d = (j.x * dx + j.z * dz) / Math.max(0.3, Math.hypot(j.x, j.z)); empurra = Math.max(empurra, d * j.k * 1.25); }
    const balanco = Math.sin(S.t * 3.1 - a * 1.6) * 0.025 * (1 + Math.abs(S.vz));
    const th = cl(abre + sobe * 0.5 + trail * Math.max(0, -dz) * 1.1 + lado * dx + Math.max(0, empurra) + balanco, -0.05, 1.3);
    let rr = raio, y = 0;
    for (let j = 0; j <= NV; j++) {
      const v = j / NV, seg = comp / NV, ang = th * (0.55 + 0.6 * v); // curva: abre mais embaixo
      if (j) { rr += Math.sin(ang) * seg; y -= Math.cos(ang) * seg; }
      const prega = Math.sin(a * pregas + S.t * 0.6) * 0.011 * v * (1 + th);
      pos.setXYZ(j * (NA + 1) + i, dx * (rr + prega), y, dz * (rr + prega));
    }
  }
  pos.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere();
  // pesponto: copia o anel logo acima da barra, um tiquinho para fora
  const pp = gP.attributes.position as THREE.BufferAttribute, nrm = g.attributes.normal as THREE.BufferAttribute;
  for (let i = 0; i <= NA; i++) { const k = (NV - 1) * (NA + 1) + i, k2 = (NV - 2) * (NA + 1) + i; for (let h = 0; h < 2; h++) { const kk = h ? k : k2, f = h ? 0.15 : 0.35; const x = pos.getX(k) * (1 - f) + pos.getX(k2) * f, y = pos.getY(k) * (1 - f) + pos.getY(k2) * f, z = pos.getZ(k) * (1 - f) + pos.getZ(k2) * f; pp.setXYZ(h * (NA + 1) + i, x + nrm.getX(kk) * 0.004, y + nrm.getY(kk) * 0.004, z + nrm.getZ(kk) * 0.004); } }
  pp.needsUpdate = true; gP.computeBoundingSphere();
  return <group rotation={[-R.quadril.rot[0], 0, -R.quadril.rot[2]]}><mesh geometry={g} material={pano("#ffffff", true)} castShadow receiveShadow /><mesh geometry={gP} material={costura(barra ? escurece(barra, 1.25) : "#f4f1ea", 26)} /></group>;
};

/** Capa em pano contínuo presa nos ombros: cada fileira dobra um pouco mais (curva de pano pesado), pende na vertical,
 *  voa para trás com a velocidade, ondula de lado a lado e sobe na queda; gola dobrada e barra de outra cor. */
const Capa: React.FC<{ R: RigPose; S: Sinais; cor: string; barra?: string }> = ({ R, S, cor, barra }) => {
  const NX = 10, NY = 10, comp = 0.62;
  const g = useMemo(() => {
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array((NX + 1) * (NY + 1) * 3), 3));
    const cores: number[] = [], c1 = new THREE.Color(cor), c2 = new THREE.Color(barra || escurece(cor, 0.7));
    for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { const c = j >= NY - 1 ? c2 : c1; cores.push(c.r, c.g, c.b); }
    geo.setAttribute("color", new THREE.Float32BufferAttribute(cores, 3));
    const idx: number[] = []; for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i; idx.push(a, a + 1, a + NX + 1, a + 1, a + NX + 2, a + NX + 1); }
    geo.setIndex(idx); return geo;
  }, [cor, barra]);
  const incl = R.quadril.rot[0] + R.coluna[0] + R.peito[0];
  const trail = cl(S.vz * 0.22, 0, 1.0), sobe = cl(-S.vy * 0.35, -0.1, 0.8);
  const pos = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i <= NX; i++) {
    const u = i / NX - 0.5;
    let y = 0, z = 0, ang = -incl + 0.12 + trail * 0.75 + sobe * 0.35;
    for (let j = 0; j <= NY; j++) {
      const v = j / NY, seg = comp / NY;
      if (j) { ang += (trail * 0.06 + sobe * 0.05 + 0.012) + Math.sin(S.t * 3.6 - v * 4 + u * 2.5) * 0.02 * (1 + trail * 2.5); y -= Math.cos(ang) * seg; z -= Math.sin(ang) * seg; }
      const larg = 0.34 + v * 0.16, envolve = -Math.pow(u * 2, 2) * (0.07 + v * 0.05) * (1 - trail * 0.4);
      pos.setXYZ(j * (NX + 1) + i, u * larg, y, z + envolve);
    }
  }
  pos.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere();
  return <group position={[0, 0.13, -0.12]}>
    <mesh geometry={g} material={pano("#ffffff", true)} castShadow receiveShadow />
    <mesh position={[0, 0.0, 0.05]} rotation={[Math.PI / 2 - 0.25, 0, 0]} scale={[1, 1, 0.55]} material={pano(escurece(cor, 0.85))}><torusGeometry args={[0.16, 0.035, 8, 22, Math.PI]} /></mesh>
  </group>;
};

/** extras de cena: o que segura em cada mão e o quanto brilha sob luz negra (gel fluorescente) */
export type PoseExtra = { segura?: string; seguraE?: string; uv?: number; manchas?: string[] };
const verdeUV = (k: number) => { const c = "uv" + k.toFixed(2); if (!cacheMat.has(c)) cacheMat.set(c, new THREE.MeshStandardMaterial({ color: "#7dff4a", emissive: "#52ff2a", emissiveIntensity: 0.15 + k * 2.2, roughness: 0.4, transparent: true, opacity: 0.15 + k * 0.85, depthWrite: false })); return cacheMat.get(c)!; };
export const BonecoPalito: React.FC<{ per: Personagem; x: number; z: number; rumo: number; acao: string; t: number; fala: number; escala: number; pose?: Pose3D & PoseExtra }> = ({ per, x, z, rumo, acao, t, fala, escala, pose = {} }) => {
  const p = useMemo(() => pecasDe(per), [per]);
  const V = useMemo(() => guardaRoupa(p), [p]);
  const sem = pose.semente ?? per.id.length * 3;
  const entrada = { acao: String(acao), fala, boca: pose.boca, silaba: pose.silaba, ouvindo: pose.ouvindo, semente: sem, andar: per.andar, olharYaw: pose.olharYaw, vel: pose.vel };
  const R = rigPalito({ ...entrada, t }), Rp = rigPalito({ ...entrada, t: t - 0.07 });
  const S = sinais(R, Rp, (acao === "anda" || acao === "corre") ? (pose.vel ?? (acao === "corre" ? 3.2 : 1.6)) : 0, t, 0.07);
  const F = R.rosto, L = OSSO;
  const alt = (p.altura ?? 1) * escala;

  // ---------------------------------------------------------------- rosto: olhos e sobrancelhas pretos, boca de traço
  const sus = F.expr === "surpreso" ? 1.25 : 1;
  const olho = (lado: number) => <group position={[lado * 0.115, 0.04, 0.322]} rotation={[0, lado * 0.33, 0]}>
    {F.alegre && !F.pisca
      ? <mesh position={[0, -0.01, 0]} material={matTinta}><torusGeometry args={[0.042, 0.014, 6, 14, Math.PI]} /></mesh>
      : <mesh scale={[0.05 * sus, (F.pisca ? 0.008 : 0.074) * sus * (F.expr === "bravo" ? 0.75 : 1), 0.03]} position={[F.olhar.x * 0.02, F.olhar.y * 0.025, 0]} geometry={geo.bola} material={matTinta} />}
    {!F.pisca && !F.alegre && <mesh position={[F.olhar.x * 0.02 + 0.016, F.olhar.y * 0.025 + 0.025, 0.026]} scale={0.011} geometry={geo.bola} material={mat("#ffffff", false, 0.2)} />}
  </group>;
  const sobr = (lado: number) => { const k = F.brow[lado > 0 ? 0 : 1]; return <mesh position={[lado * 0.115, 0.15 + (sus > 1 ? 0.035 : 0) - (F.expr === "bravo" ? 0.025 : 0), 0.3]} rotation={[-0.2, lado * 0.33, Math.PI / 2 - lado * k * 0.95]} geometry={cap(0.015, 0.075)} material={matTinta} />; };
  // boca: um traço (arco de tubo). Expressão dá a curva; a vogal dá largura e abertura do arco ("o" vira anelzinho)
  const v = F.boca, falaAberta = v !== "fecha" && v !== "M";
  const humor = F.expr === "feliz" || F.alegre ? 1 : F.expr === "triste" ? -0.9 : F.expr === "bravo" ? -0.55 : F.expr === "surpreso" ? 0 : 0.3;
  const [raioB, arco] = !falaAberta ? [0.075, Math.PI * (0.18 + 0.32 * Math.abs(humor))] : v === "O" ? [0.032, Math.PI * 1.85] : v === "U" ? [0.024, Math.PI * 1.8] : v === "A" ? [0.06, Math.PI * 0.95] : v === "E" ? [0.085, Math.PI * 0.5] : [0.08, Math.PI * 0.42];
  const sorri = humor >= 0 || falaAberta; // sorriso: arco com a barriga para baixo
  const boca = <group position={[0, -0.115, 0.332]} rotation={[0.36, 0, 0]}>
    {F.expr === "surpreso" && !falaAberta
      ? <mesh material={matTinta}><torusGeometry args={[0.026, 0.012, 6, 16]} /></mesh>
      : <mesh position={[0, sorri ? raioB * Math.cos(arco / 2) * 0.9 : -raioB * Math.cos(arco / 2) * 0.9, 0]} rotation={[0, 0, sorri ? -Math.PI / 2 - arco / 2 : Math.PI / 2 - arco / 2]} material={matTinta}><torusGeometry args={[raioB, 0.012, 6, 20, arco]} /></mesh>}
  </group>;

  // ---------------------------------------------------------------- cabelo (mechas facetadas) e chapéus
  const corCab = p.cabelo.cor, est = p.cabelo.estilo as string;
  const cabPend = -(R.cabeca[0]) + cl(S.vz * 0.12, 0, 0.6) + cl(-S.vy * 0.2, -0.1, 0.5) + Math.sin(t * 3 + 1) * 0.03; // cabelo comprido pende e voa para trás
  const cabelo = <CabeloPalito estilo={est} cor={corCab} chapeu={p.chapeu || null} sem={sem} pitch={R.cabeca[0] + R.peito[0] * 0.5} rolagem={R.cabeca[2]} trail={cl(S.vz * 0.12, 0, 0.6)} sobe={cl(-S.vy * 0.2, -0.1, 0.5)} t={t} />;
  const corChap = p.corChapeu || "#3d3b8e", atraso = F.atraso;
  const chapeu = (() => {
    switch (p.chapeu) {
      case "bruxa": return <group position={[0, 0.3, -0.02]} rotation={[-0.12, 0, 0.08]}>
        <mesh castShadow material={pano(corChap)}><cylinderGeometry args={[0.5, 0.53, 0.03, 20]} /></mesh>
        <mesh position={[0, -0.025, 0]} rotation={[Math.PI / 2, 0, 0]} material={pano(escurece(corChap, 0.8))}><torusGeometry args={[0.51, 0.02, 6, 28]} /></mesh>
        <mesh position={[0, 0.035, 0]} material={pano("#c9973b")}><cylinderGeometry args={[0.272, 0.282, 0.075, 18]} /></mesh>
        <group position={[0, 0.035, 0.27]}><mesh material={mat("#ffd23f", true, 0.3)}><torusGeometry args={[0.035, 0.011, 4, 4]} /></mesh></group>
        <mesh position={[0, 0.25, 0]} castShadow material={pano(corChap)}><cylinderGeometry args={[0.13, 0.27, 0.4, 18, 1, true]} /></mesh>
        <group position={[0, 0.44, 0]} rotation={[atraso * 0.3, 0, -0.35 + atraso * 0.5 - R.cabeca[2] * 0.5]}>
          <mesh position={[0, 0.08, 0]} castShadow material={pano(corChap)}><cylinderGeometry args={[0.07, 0.13, 0.18, 14, 1, true]} /></mesh>
          <group position={[0, 0.16, 0]} rotation={[atraso * 0.6, 0, -0.7 + atraso]}><mesh position={[0, 0.08, 0]} castShadow material={pano(corChap)}><coneGeometry args={[0.07, 0.18, 12]} /></mesh></group>
        </group>
        <mesh position={[0.17, 0.2, 0.17]} rotation={[0.3, 0.8, 0]} material={brilho("#ffd23f", "#ffb703", 0.4)}><octahedronGeometry args={[0.04, 0]} /></mesh>
      </group>;
      case "boina": return <group position={[0.03, 0.3 + (est === "careca" ? 0 : est === "cacheado" ? 0.08 : 0.04), -0.02]} rotation={[-0.15, 0, -0.2]}><mesh scale={[0.36, 0.11, 0.36]} castShadow geometry={geo.bola} material={mat(p.corChapeu || "#d62828", true)} /><mesh position={[0, 0.12, 0]} rotation={[atraso, 0, atraso * 0.5]} material={mat(p.corChapeu || "#d62828", true)}><cylinderGeometry args={[0.015, 0.02, 0.07, 6]} /></mesh></group>;
      case "bone": return <group position={[0, 0.15, 0]}><mesh scale={[1.06, 0.74, 1.06]} castShadow material={mat(corChap, true)}><sphereGeometry args={[0.36, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh><mesh position={[0, 0.0, 0.33]} rotation={[0.18, 0, 0]} scale={[1, 0.08, 1]} material={mat(corChap, true)}><cylinderGeometry args={[0.2, 0.2, 0.3, 12, 1, false, -Math.PI / 2, Math.PI]} /></mesh><mesh position={[0, 0.27, 0]} scale={0.035} geometry={geo.bola} material={mat(escurece(corChap, 0.8), true)} /><mesh position={[0, 0.14, 0.33]} rotation={[-0.5, 0, 0]} material={mat("#ffffff", true)}><circleGeometry args={[0.06, 6]} /></mesh></group>;
      case "coroa": return <group position={[0, 0.33 + (est === "careca" ? 0 : est === "cacheado" ? 0.13 : 0.075), 0]}><mesh position={[0, -0.05, 0]} rotation={[Math.PI / 2, 0, 0]} material={pano("#f4f1ea")}><torusGeometry args={[0.205, 0.035, 8, 22]} /></mesh>{[[0, 0.21, "#d62839"], [0.21, 0, "#2f6fd6"], [-0.21, 0, "#2f9e5a"]].map(([xx, zz, c], i) => <mesh key={"g" + i} position={[xx as number, 0.01, zz as number]} scale={0.03} geometry={geo.bola} material={brilho(c as string, c as string, 0.3)} />)}<mesh material={mat("#ffc93c", true, 0.3)}><cylinderGeometry args={[0.2, 0.2, 0.1, 12, 1, true]} /></mesh>{Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2; return <mesh key={i} position={[Math.cos(a) * 0.2, 0.09, Math.sin(a) * 0.2]} material={mat("#ffc93c", true, 0.3)}><coneGeometry args={[0.04, 0.09, 5]} /></mesh>; })}</group>;
      case "touca": return <group position={[0, 0.06, -0.01]} rotation={[-0.08, 0, 0]}>
        <mesh scale={[1.14, 0.95, 1.12]} castShadow material={matBolinhas(p.corChapeu || "#e8425a")}><sphereGeometry args={[0.37, 32, 18, 0, Math.PI * 2, 0, Math.PI * 0.4]} /></mesh>
        <mesh position={[0, 0.11, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[0.92, 0.9, 1]} material={pano(escurece(p.corChapeu || "#e8425a", 0.82))}><torusGeometry args={[0.37, 0.03, 8, 32]} /></mesh>
        <group position={[0.02, 0.05, -0.41]} rotation={[0.4 + atraso * 0.3, 0, 0]}><mesh scale={[0.11, 0.05, 0.06]} geometry={geo.bola} material={matBolinhas(p.corChapeu || "#e8425a")} /></group>
      </group>;
      case "capuz": return <group><mesh position={[0, 0.02, -0.04]} scale={1.12} material={mat(p.corChapeu || V.tronco, true)}><sphereGeometry args={[0.36, 16, 10, Math.PI * 0.72, Math.PI * 1.56, 0, Math.PI * 0.72]} /></mesh>
        <group position={[0, 0.25, -0.3]} rotation={[cabPend * 0.6 + 0.5, 0, 0]}><mesh position={[0, -0.12, 0]} rotation={[0.2, 0, 0]} material={mat(p.corChapeu || V.tronco, true)}><coneGeometry args={[0.12, 0.3, 8]} /></mesh></group></group>;
      default: return null;
    }
  })();

  // ---------------------------------------------------------------- adereços (na mão direita / nas costas)
  const adereco = (() => {
    switch (p.adereco as string) {
      case "cajado": return <group rotation={[1.25, 0, 0]}>
        <mesh position={[0, 0.1, 0]} castShadow material={mat("#7a4f30", true)}><cylinderGeometry args={[0.022, 0.03, 1.4, 7]} /></mesh>
        {[0.62, 0.68, 0.74].map((yy) => <mesh key={yy} position={[0, yy, 0]} rotation={[Math.PI / 2, 0, 0]} material={pano("#c9973b")}><torusGeometry args={[0.027, 0.008, 4, 10]} /></mesh>)}
        <mesh position={[0, 0.86, 0]} rotation={[0, 0, 0.3]} material={mat("#7a4f30", true)}><torusGeometry args={[0.1, 0.02, 6, 14, Math.PI * 1.5]} /></mesh>
        <mesh position={[0, 0.86, 0]} rotation={[t * 0.8, t, 0]} material={brilho("#9be7ff", "#5bd1ff", 1.4 + Math.sin(t * 3) * 0.3)}><octahedronGeometry args={[0.065, 0]} /></mesh>
        <mesh position={[Math.cos(t * 2.5) * 0.13, 0.86 + Math.sin(t * 5) * 0.03, Math.sin(t * 2.5) * 0.13]} scale={0.014} geometry={geo.bola} material={brilho("#ffffff", "#bff4ff", 3)} />
      </group>;
      case "varinha": return <group rotation={[1.2, 0, 0]}><mesh position={[0, 0.16, 0]} material={mat("#5a3a22")}><cylinderGeometry args={[0.01, 0.014, 0.34, 6]} /></mesh><mesh position={[0, 0.34, 0]} scale={0.026} geometry={geo.bola} material={brilho("#fff2a8", "#ffd84d", 3)} /></group>;
      case "lanterna": return <group position={[0, -0.13, 0]}><mesh material={mat("#3b3b3b", true)}><boxGeometry args={[0.12, 0.16, 0.12]} /></mesh><mesh material={brilho("#ffe28a", "#ffb347", 2.5)}><boxGeometry args={[0.09, 0.12, 0.09]} /></mesh></group>;
      case "livro": return <mesh position={[0, -0.02, 0.05]} rotation={[0.2, 0, 0]} material={mat("#a93226", true)}><boxGeometry args={[0.2, 0.25, 0.05]} /></mesh>;
      case "bolsa": return <mesh position={[0, -0.1, 0]} material={mat("#8d5524", true)}><boxGeometry args={[0.18, 0.15, 0.08]} /></mesh>;
      default: return null;
    }
  })();
  const uv = pose.uv ?? 0, manchas = pose.manchas || [];
  const objetoNaMao = (o: string) => {
    const brilho_ = manchas.includes(o) ? uv : 0;
    switch (o) {
      case "tubo": return <group position={[0, -0.06, 0.05]} rotation={[1.1, 0, 0.3]}><mesh material={mat("#2fa05a", true, 0.4)}><cylinderGeometry args={[0.035, 0.04, 0.2, 10]} /></mesh><mesh position={[0, -0.12, 0]} material={mat("#ffffff", true)}><cylinderGeometry args={[0.018, 0.03, 0.05, 8]} /></mesh><mesh position={[0, 0.11, 0]} scale={[0.04, 0.012, 0.02]} geometry={geo.bola} material={mat("#2fa05a", true)} /><mesh position={[0, -0.16, 0]} scale={0.022} geometry={geo.bola} material={verdeUV(0.35)} /></group>;
      case "caneta": return <group position={[0, -0.05, 0.04]} rotation={[1.3, 0, -0.4]}><mesh material={mat("#2f6fd6", true, 0.3)}><cylinderGeometry args={[0.012, 0.012, 0.18, 8]} /></mesh><mesh position={[0, 0.1, 0]} material={mat("#c0c4cc", true, 0.2)}><coneGeometry args={[0.012, 0.03, 8]} /></mesh>{brilho_ > 0 && [0.02, -0.04, 0.06].map((yy, k) => <mesh key={k} position={[0.01, yy, 0.01]} scale={[0.018, 0.026, 0.016]} geometry={geo.bola} material={verdeUV(brilho_)} />)}</group>;
      case "xicara": return <group position={[0, -0.07, 0.06]}><mesh material={mat("#f4f1ea", false, 0.3)}><cylinderGeometry args={[0.055, 0.045, 0.1, 18]} /></mesh><mesh position={[0, 0.045, 0]} rotation={[Math.PI / 2, 0, 0]} material={mat("#5a3a22", false, 0.2)}><circleGeometry args={[0.05, 18]} /></mesh><mesh position={[0.065, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={mat("#f4f1ea", false, 0.3)}><torusGeometry args={[0.025, 0.008, 6, 12]} /></mesh>{brilho_ > 0 && [[0.03, 0.01, 0.045], [-0.025, -0.02, 0.048], [0.0, 0.03, 0.05]].map((q, k) => <mesh key={k} position={q as [number, number, number]} scale={[0.022, 0.02, 0.006]} geometry={geo.bola} material={verdeUV(brilho_)} />)}</group>;
      default: { const m = tamNaMao(o); return m ? <group position={[0, -0.06 - m * 0.3, 0.07]} scale={m / 1.2}><Objeto3DCat id={o} /></group> : null; } // objetos do catálogo que cabem na mão
    }
  };
  const extras = per.extras || [];
  const costas = (() => {
    switch (p.adereco as string) {
      case "espada": return <group position={[0, 0.06, -0.15]} rotation={[0, 0, 0.75]}>
        <mesh position={[0, -0.05, 0]} material={mat("#5b3a24", true)}><boxGeometry args={[0.07, 0.5, 0.04]} /></mesh>
        {[0.12, -0.12].map((yy) => <mesh key={yy} position={[0, yy, 0]} material={mat("#b8bec6", true, 0.3)}><boxGeometry args={[0.078, 0.025, 0.046]} /></mesh>)}
        <mesh position={[0, -0.3, 0]} material={mat("#b8bec6", true, 0.3)}><coneGeometry args={[0.04, 0.06, 4]} /></mesh>
        <mesh position={[0, 0.23, 0]} material={mat("#c9973b", true, 0.35)}><boxGeometry args={[0.2, 0.035, 0.05]} /></mesh>
        <mesh position={[0, 0.31, 0]} material={mat("#3b2a20", true)}><cylinderGeometry args={[0.022, 0.022, 0.13, 6]} /></mesh>
        {[0.27, 0.3, 0.33].map((yy) => <mesh key={"w" + yy} position={[0, yy, 0]} rotation={[Math.PI / 2, 0, 0.4]} material={mat("#6b4a2b", true)}><torusGeometry args={[0.024, 0.006, 4, 8]} /></mesh>)}
        <mesh position={[0, 0.39, 0]} material={mat("#c9973b", true)}><octahedronGeometry args={[0.03, 0]} /></mesh>
      </group>;
      case "escudo": return <group position={[0, 0.02, -0.16]}><mesh rotation={[Math.PI / 2, 0, 0]} material={mat("#8b5a2b", true)}><cylinderGeometry args={[0.19, 0.19, 0.04, 10]} /></mesh><mesh position={[0, 0, -0.02]} material={mat("#b8bec6", true, 0.3)}><torusGeometry args={[0.19, 0.016, 4, 10]} /></mesh><mesh position={[0, 0, -0.025]} rotation={[Math.PI / 2, 0, 0]} material={mat("#b8bec6", true, 0.35)}><cylinderGeometry args={[0.06, 0.06, 0.03, 8]} /></mesh></group>;
      case "mochila": return <group position={[0, 0.0, -0.17]}>
        <mesh geometry={geo.barriga} scale={[0.85, 1.35, 0.5]} material={pano("#e07a2e")} />
        <mesh position={[0, 0.07, -0.06]} rotation={[0.25, 0, 0]} scale={[0.8, 0.55, 0.12]} geometry={geo.barriga} material={pano("#c4621d")} />
        <mesh position={[0, -0.07, -0.065]} scale={[0.55, 0.35, 0.12]} geometry={geo.barriga} material={pano("#c4621d")} />
        {[-0.05, 0.05].map((xx) => <mesh key={xx} position={[xx, 0.0, -0.09]} material={mat("#e8c252", true, 0.3)}><boxGeometry args={[0.025, 0.02, 0.01]} /></mesh>)}
        <mesh position={[0, 0.19, -0.01]} rotation={[0, 0, Math.PI / 2]} material={pano("#3f7a4a")}><cylinderGeometry args={[0.045, 0.045, 0.3, 12]} /></mesh>
      </group>;
      default: return null;
    }
  })();
  const correia = (p.adereco as string) === "espada" || (p.adereco as string) === "mochila";

  // ---------------------------------------------------------------- esqueleto vestido
  const roupa = (c: string) => (c === BRANCO ? matCorpo : pano(c));
  const anel = (r: number, tubo: number, c: string, y: number, key?: string) => <group key={key}><mesh position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} material={pano(c)}><torusGeometry args={[r, tubo, 8, 22]} /></mesh><mesh position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} material={costura("#f4f1ea", 8)}><torusGeometry args={[r + tubo * 0.15, tubo * 0.95, 4, 32]} /></mesh></group>;
  const dobra = (r: number, c: string, y: number, ang: number) => c === BRANCO ? null : <mesh position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 1]} material={pano(escurece(c, 0.9))}><torusGeometry args={[r, 0.008 + Math.min(0.012, Math.abs(ang) * 0.01), 5, 18, Math.PI * 1.1]} /></mesh>;
  const bracoLado = (i: number) => { const lado = i === 0 ? 1 : -1; return <group position={[lado * L.largOmbro, 0.1, 0]} rotation={E(R.ombro[i])}>
    <group rotation={E(R.braco[i], "ZXY")}>
      <mesh position={[0, -L.braco / 2, 0]} castShadow geometry={cap(0.074, L.braco)} material={roupa(V.bracoSup)} />
      {V.bracoSup !== BRANCO && V.bracoInf === BRANCO && anel(0.074, 0.017, escurece(V.bracoSup, 0.82), -L.braco + 0.02)}
      <group position={[0, -L.braco, 0]} rotation={E(R.antebraco[i])}>
        <mesh position={[0, -L.antebraco / 2, 0]} castShadow geometry={cap(0.07, L.antebraco)} material={roupa(V.bracoInf)} />
        {V.bracoInf !== BRANCO && <group rotation={[0, Math.PI, 0]}>{dobra(0.071, V.bracoInf, -0.03, R.antebraco[i][0])}{dobra(0.071, V.bracoInf, -0.06, R.antebraco[i][0])}</group>}
        {V.bracoInf !== BRANCO && anel(0.073, 0.019, escurece(V.bracoInf, 0.8), -L.antebraco + 0.025)}
        <group position={[0, -L.antebraco, 0]} rotation={E(R.mao[i])}>
          <mesh position={[0, -0.04, 0.005]} scale={[0.082, 0.088, 0.075]} castShadow geometry={geo.bola} material={matCorpo} />
          {i === 1 && (pose.segura ? objetoNaMao(pose.segura) : adereco)}
          {i === 0 && pose.seguraE && objetoNaMao(pose.seguraE)}
        </group>
      </group>
    </group>
  </group>; };
  const pernaLado = (i: number) => { const lado = i === 0 ? 1 : -1; return <group position={[lado * L.largQuadril, -0.02, 0]} rotation={E(R.coxa[i], "ZXY")}>
    <mesh position={[0, -L.coxa / 2, 0]} castShadow geometry={cap(0.085, L.coxa)} material={roupa(V.coxa)} />
    <group position={[0, -L.coxa, 0]} rotation={E(R.canela[i])}>
      <mesh position={[0, -L.canela / 2, 0]} castShadow geometry={cap(0.08, L.canela)} material={roupa(V.canela)} />
      <group rotation={[0, Math.PI, 0]}>{dobra(0.081, V.canela, -0.03, R.canela[i][0])}{dobra(0.081, V.canela, -0.065, R.canela[i][0])}</group>
      <mesh position={[0, -L.canela + 0.02, 0]} castShadow geometry={cap(0.088, 0.07)} material={mat(V.bota, true)} />
      {anel(0.09, 0.02, escurece(V.bota, 1.35), -L.canela + 0.085)}
      <group position={[0, -L.canela, 0]} rotation={E(R.pe[i])}>
        <mesh position={[0, -0.01, 0.045]} scale={[0.092, 0.062, 0.135]} castShadow geometry={geo.bola} material={mat(V.bota, true)} />
        <mesh position={[0, -0.045, 0.045]} scale={[0.096, 0.022, 0.14]} geometry={geo.bola} material={mat("#2a2420", true)} />
      </group>
    </group>
  </group>; };
  const corTronco = V.listras ? matListras(V.tronco, V.listras) : roupa(V.tronco);

  return (
    <group position={[x, R.raiz.y * alt, z]} rotation={[0, rumo, 0]} scale={[alt * R.raiz.escXZ, alt * R.raiz.escY, alt * R.raiz.escXZ]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[R.quadril.x * 0.5, 0.01 - R.raiz.y, R.quadril.z * 0.5]} scale={1 - Math.min(0.5, R.raiz.y)}><circleGeometry args={[0.3, 24]} /><meshBasicMaterial color="#000" transparent opacity={0.2} depthWrite={false} /></mesh>
      {R.raiz.apoio && <group position={[0, -R.raiz.y, 0]}><Apoio3D tipo={R.raiz.apoio} assento={R.raiz.assento ?? 0.25} /></group>}
      <group position={[R.quadril.x, R.quadril.y, 0]} rotation={[0, 0, R.raiz.rotZ ?? 0]}><group position={[-R.quadril.x, -R.quadril.y, 0]}>{/* corpo inteiro gira em volta do quadril (deita, cai) */}
      <group position={[R.quadril.x, R.quadril.y, R.quadril.z]} rotation={[0, R.quadril.rot[1], 0]}>{pernaLado(0)}{pernaLado(1)}</group>
      <group position={[R.quadril.x, R.quadril.y, R.quadril.z]} rotation={E(R.quadril.rot)}>
        <mesh position={[0, 0.03, 0]} scale={[0.16, 0.11, 0.125]} castShadow geometry={geo.bola} material={roupa(V.coxa)} />
        {V.saia && <group position={[0, 0.1, 0]}><Saia R={R} S={S} comp={V.saia.comp} abre={V.saia.abre} cor={V.saia.cor} barra={V.barra || undefined} raio={0.155} pregas={V.saia.comp > 0.35 ? 7 : 11} /></group>}
        {V.casaco && <group position={[0, 0.1, 0]}><Saia R={R} S={S} comp={V.casaco.comp} abre={V.casaco.comp > 0.2 ? 0.08 : 0.12} cor={V.casaco.cor} vao={V.casaco.comp > 0.2 ? 0.8 : 1.0} raio={0.162} pregas={4} /></group>}
        <group rotation={E(R.coluna)}>
          <mesh position={[0, 0.1, 0]} castShadow geometry={geo.barriga} material={corTronco} />
          {!V.saia && V.tronco !== BRANCO && <mesh position={[0, 0.03, 0]} scale={[1.05, 0.2, 1.06]} geometry={geo.barriga} material={V.listras ? corTronco : pano(V.tronco)} />}
          {V.cinto && <mesh position={[0, 0.06, 0]} scale={[1.04, 0.22, 1.05]} geometry={geo.barriga} material={mat(V.cinto, true)} />}
          {V.cinto && <mesh position={[0, 0.06, 0]} scale={[1.05, 0.12, 1.06]} geometry={geo.barriga} material={costura(escurece(V.cinto, 1.6), 30)} />}
          {V.cinto && <mesh position={[0, 0.06, 0.122]} material={mat("#e8c252", true, 0.3)}><torusGeometry args={[0.026, 0.009, 4, 4]} /></mesh>}
          {V.cinto && [-0.1, 0.1].map((xx) => <mesh key={xx} position={[xx, 0.06, 0.118]} material={mat(escurece(V.cinto!, 0.75), true)}><boxGeometry args={[0.018, 0.05, 0.012]} /></mesh>)}
          <group position={[0, L.coluna, 0]} rotation={E(R.peito)}>
            <mesh position={[0, 0.02, 0]} castShadow geometry={geo.peito} material={corTronco} />
            {V.gola && V.tronco !== BRANCO && <mesh position={[0, 0.125, 0.0]} rotation={[Math.PI / 2 - 0.1, 0, 0]} material={pano(escurece(V.tronco, 0.85))}><torusGeometry args={[0.105, 0.028, 8, 22]} /></mesh>}
            {V.peito && <mesh position={[0, 0.02, 0.118]} scale={[0.09, 0.2, 0.02]} geometry={geo.bola} material={pano(V.peito)} />}
            {V.lapela && [1, -1].map((sx) => <mesh key={"l" + sx} position={[sx * 0.065, 0.05, 0.124]} rotation={[0.08, sx * 0.25, sx * 0.42]} material={pano(escurece(V.tronco, 0.86))}><boxGeometry args={[0.05, 0.2, 0.014]} /></mesh>)}
            {V.lapela && [0.02, -0.06, -0.14].map((yy) => <mesh key={"bt" + yy} position={[0.085, yy, 0.128]} scale={0.014} geometry={geo.bola} material={mat("#2b2b2b", false, 0.3)} />)}
            {V.casaco && V.casaco.comp > 0.2 && <group position={[-0.1, -0.02, 0.124]}><mesh material={pano(escurece(V.tronco, 0.93))}><boxGeometry args={[0.07, 0.065, 0.01]} /></mesh><mesh position={[0.015, 0.035, 0.008]} material={mat("#2f6fd6", false, 0.3)}><cylinderGeometry args={[0.006, 0.006, 0.06, 6]} /></mesh></group>}
            {V.peito && <mesh position={[0, -0.18, 0.112]} scale={[0.07, 0.12, 0.018]} geometry={geo.bola} material={pano(V.peito)} />}
            {V.gravata && <group position={[0, 0.09, 0.13]} rotation={[0.1 + cl(S.vz * 0.05, 0, 0.3), 0, 0]}><mesh position={[0, 0.0, 0.004]} scale={[0.024, 0.02, 0.014]} geometry={geo.bola} material={pano(escurece(V.gravata, 0.85))} /><mesh position={[0, -0.09, 0]} scale={[0.032, 0.11, 0.012]} geometry={geo.bola} material={pano(V.gravata)} /></group>}
            {correia && [1, -1].map((s) => <mesh key={s} position={[0, 0.01, 0]} rotation={[0, 0, s * 0.75]} scale={[0.02, 0.42, 1.04]} material={mat("#5b3a24", true)}><boxGeometry args={[1, 1, 0.27]} /></mesh>)}
            {costas}
            {V.decote && <mesh position={[0, 0.07, 0.127]} rotation={[0, 0, Math.PI]} scale={[1, 1.3, 1]} material={pano(V.decote)}><circleGeometry args={[0.06, 3]} /></mesh>}
            {V.bolso && <group position={[-0.085, -0.02, 0.126]}><mesh material={pano(escurece(V.tronco, 0.9))}><boxGeometry args={[0.08, 0.07, 0.01]} /></mesh>{[["#e8425a", -0.02], ["#2f6fd6", 0.0], ["#ffd23f", 0.02]].map(([c, xx]) => <mesh key={c as string} position={[xx as number, 0.05, -0.002]} material={mat(c as string, false, 0.3)}><cylinderGeometry args={[0.006, 0.006, 0.06, 6]} /></mesh>)}</group>}
            {(extras.includes("cracha")) && <group position={[0.085, 0.0, 0.13]} rotation={[0, 0, -0.05]}><mesh position={[0, 0.045, 0]} material={mat("#3b3b3b")}><boxGeometry args={[0.012, 0.03, 0.004]} /></mesh><mesh material={mat("#ffffff", false, 0.35)}><boxGeometry args={[0.065, 0.075, 0.006]} /></mesh><mesh position={[-0.014, 0.008, 0.004]} material={mat("#6fa8dc")}><boxGeometry args={[0.024, 0.03, 0.002]} /></mesh>{[0.012, -0.004].map((yy) => <mesh key={yy} position={[0.016, yy, 0.004]} material={mat("#9aa0a8")}><boxGeometry args={[0.022, 0.006, 0.002]} /></mesh>)}<mesh position={[0, -0.028, 0.004]} material={mat("#e8425a")}><boxGeometry args={[0.055, 0.008, 0.002]} /></mesh></group>}
            {per.gravata && <group position={[0, 0.1, 0.13]} rotation={[0.08 + cl(S.vz * 0.05, 0, 0.3), 0, 0]}><mesh position={[0, 0.0, 0.004]} scale={[0.024, 0.02, 0.014]} geometry={geo.bola} material={pano(escurece(per.gravata, 0.85))} /><mesh position={[0, -0.1, 0]} scale={[0.03, 0.12, 0.012]} geometry={geo.bola} material={pano(per.gravata)} /></group>}
            {extras.includes("estetoscopio") && <group position={[0, 0.12, 0.0]}>
              <mesh rotation={[Math.PI / 2 - 0.15, 0, 0]} material={mat("#22252b", false, 0.35)}><torusGeometry args={[0.15, 0.012, 6, 28, Math.PI * 1.1]} /></mesh>
              {[1, -1].map((sx) => <mesh key={sx} position={[sx * 0.07, -0.13, 0.13]} rotation={[0.15, 0, -sx * 0.25]} material={mat("#22252b", false, 0.35)}><cylinderGeometry args={[0.011, 0.011, 0.2, 6]} /></mesh>)}
              <mesh position={[0.02, -0.25, 0.14]} rotation={[Math.PI / 2, 0, 0]} material={mat("#c0c4cc", false, 0.2)}><cylinderGeometry args={[0.035, 0.035, 0.018, 16]} /></mesh>
            </group>}
            {V.capa && <Capa R={R} S={S} cor={V.capa} barra={V.barra || undefined} />}
            {bracoLado(0)}{bracoLado(1)}
            <group position={[0, 0.15, 0]} rotation={E(R.cabeca)}>
              <group position={[0, L.cabecaR - 0.03, 0]}>
                <mesh castShadow geometry={geo.cabeca} material={matCorpo} />
                {manchas.includes("nariz") && uv > 0 && <group position={[0, -0.04, 0.345]}><mesh scale={[0.045, 0.032, 0.015]} geometry={geo.bola} material={verdeUV(uv)} />{[[-0.06, 0.03], [0.05, -0.02], [0.07, 0.04]].map(([xx, yy], k) => <mesh key={k} position={[xx, yy, -0.008]} scale={0.015} geometry={geo.bola} material={verdeUV(uv)} />)}</group>}
                {olho(1)}{olho(-1)}{sobr(1)}{sobr(-1)}{boca}
                {p.rosto?.oculos && [1, -1].map((s) => <mesh key={s} position={[s * 0.115, 0.04, 0.345]} rotation={[0, s * 0.33, 0]} material={matTinta}><torusGeometry args={[0.085, 0.01, 6, 20]} /></mesh>)}
                {p.rosto?.bigode && <Desenhado geometry={geoBigode()} cor={corCab} contorno={0.006} position={[0, -0.075 + (F.boca !== "fecha" ? 0.008 : 0), 0.338]} rotation={[0.25, 0, 0]} scale={[1, 1 + (F.boca !== "fecha" ? 0.08 : 0), 1]} />}
                {p.rosto?.barba && <Desenhado geometry={geoBarba()} cor={corCab} contorno={0.007} position={[0, -0.13, 0.33]} rotation={[0.55, 0, 0]} />}
                {cabelo}{chapeu}
                <Reacao3D acao={String(acao)} expr={F.expr} t={t} desde={F.desdeReacao} ouvindo={!!F.reage} />
              </group>
            </group>
          </group>
        </group>
      </group>
      </group></group>
    </group>
  );
};
