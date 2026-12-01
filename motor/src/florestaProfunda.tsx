// Floresta funda (lugar "floresta"), no clima dos curtas de animação de floresta: colunatas de troncos altos e
// retos que somem na névoa clara do fundo (perspectiva aérea), copas lá no alto quase fora do quadro, fachos de
// sol quentes cortando a névoa entre os troncos, sub-bosque cheio — samambaias em leque, folhagens largas em
// touceira, pedras com musgo, tronco caído coberto de musgo — e folhagem escura e grande na frente da câmera,
// emoldurando. Tudo em coordenadas do mundo do tema (dentro da escala E), assentado no relevo por `chao`.
import React, { useMemo } from "react";
import * as THREE from "three";
import { aleatorio } from "./tempo";
import { texturaRica } from "./texturas";
import { materialFolhagem, comCentros } from "./folhagem";
import { copaTufos, tuboAfinado, folha, PedraCartoon } from "./arvoreCartoon";
import { distRiacho } from "./vidaFloresta";

type Chao = (x: number, z: number) => number;
const matSamambaia = materialFolhagem({ mistura: 0.55, brilho: 0.14, tremor: 0.6, rug: 0.75 });
const matFolhaLarga = materialFolhagem({ mistura: 0.5, brilho: 0.12, tremor: 0.8, rug: 0.6 });

/** fronde de samambaia: nervura que sobe e arqueia, com pares de folíolos que encolhem para a ponta */
let geoFronde: THREE.BufferGeometry | null = null;
function fronde() {
  if (geoFronde) return geoFronde;
  const pos: number[] = [], cor: number[] = [], idx: number[] = []; const n = 16;
  const esp = (t: number) => new THREE.Vector3(0, 0.42 * Math.sin(t * Math.PI * 0.78), t * 0.95);
  for (let i = 1; i < n; i++) {
    const t = i / n, p = esp(t), q = esp(Math.min(1, t + 0.5 / n)), l = 0.19 * Math.sin(Math.PI * (0.12 + 0.88 * t)) * (1 - t * 0.55);
    const k = 0.55 + t * 0.5;
    for (const s of [-1, 1]) {
      const b = pos.length / 3;
      pos.push(p.x, p.y, p.z, q.x, q.y, q.z, s * l, p.y - l * 0.22 + 0.02, p.z + l * 0.35);
      cor.push(k * 0.8, k * 0.85, k * 0.75, k * 0.8, k * 0.85, k * 0.75, k * 1.15, k * 1.15, k * 0.9);
      idx.push(b, b + 1, b + 2);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(cor, 3)); g.setIndex(idx);
  g.setAttribute("normal", new THREE.Float32BufferAttribute(new Array(pos.length / 3).fill(0).flatMap(() => [0, 1, 0]), 3));
  geoFronde = g; return g;
}

/** tronco alto (perfil girado): pé alargado em raízes, fuste quase reto; musgo verde subindo da base */
let geoTronco: THREE.BufferGeometry | null = null;
function troncoAlto() {
  if (geoTronco) return geoTronco;
  const pf = [[2.1, 0], [1.5, 0.012], [1.18, 0.04], [1.04, 0.1], [0.97, 0.3], [0.86, 0.7], [0.74, 1]].map(([r, y]) => new THREE.Vector2(r, y));
  const g = new THREE.LatheGeometry(pf, 16); const p = g.attributes.position as THREE.BufferAttribute; const c: number[] = [];
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), m = Math.max(0, 1 - y / 0.14); c.push(1 - m * 0.45, 1 - m * 0.1, 1 - m * 0.55); }
  g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3));
  geoTronco = g; return g;
}

let alfaFacho: THREE.CanvasTexture | null = null;
function texFacho() { // facho: bordas laterais macias e some nas duas pontas
  if (alfaFacho) return alfaFacho;
  const c = document.createElement("canvas"); c.width = 64; c.height = 256; const g = c.getContext("2d")!; const im = g.createImageData(64, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 64; x++) { const u = (x / 63) * 2 - 1, v = y / 255; const a = Math.exp(-u * u * 3.2) * Math.pow(Math.sin(Math.PI * v), 0.7) * (0.55 + 0.45 * v); const i = (y * 64 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255 * a; im.data[i + 3] = 255; }
  g.putImageData(im, 0, 0); alfaFacho = new THREE.CanvasTexture(c); return alfaFacho;
}

let texSalpico: THREE.CanvasTexture | null = null;
function salpicoDeLuz() { // luz que passa pelas folhas: manchas claras e macias de vários tamanhos sobre fundo escuro
  if (texSalpico) return texSalpico;
  const c = document.createElement("canvas"); c.width = c.height = 2048; const g = c.getContext("2d")!; const r = aleatorio(808);
  g.fillStyle = "#0b0b0b"; g.fillRect(0, 0, 2048, 2048);
  for (let i = 0; i < 760; i++) { const x = r() * 2048, y = r() * 2048, rr = 12 + Math.pow(r(), 2) * 62; const gr = g.createRadialGradient(x, y, 0, x, y, rr); const k = 0.55 + r() * 0.45; gr.addColorStop(0, `rgba(255,250,235,${k})`); gr.addColorStop(0.7, `rgba(255,250,235,${k * 0.85})`); gr.addColorStop(1, "rgba(255,250,235,0)"); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
  texSalpico = new THREE.CanvasTexture(c); texSalpico.colorSpace = THREE.SRGBColorSpace; return texSalpico;
}
/** Sol filtrado pelo dossel: um holofote vindo da direção do sol que projeta a textura de manchas de luz em tudo
 *  (chão, mato, plantas e personagens) e faz a sombra própria; as manchas andam devagar com o vento. */
export const LuzDeDossel: React.FC<{ t: number; dir: [number, number, number]; cor: string; forca: number }> = ({ t, dir, cor, forca }) => {
  const luz = useMemo(() => {
    const s = new THREE.SpotLight(cor, forca, 0, 0.36, 0.25, 0); s.map = salpicoDeLuz(); s.castShadow = false;
    s.shadow.mapSize.set(2048, 2048); s.shadow.bias = -0.0004; s.shadow.normalBias = 0.03; s.shadow.camera.near = 5; s.shadow.camera.far = 120; return s;
  }, [cor, forca]);
  const n = new THREE.Vector3(...dir).normalize();
  luz.position.set(n.x * 45 + Math.sin(t * 0.25) * 0.6, n.y * 45, n.z * 45 + Math.cos(t * 0.2) * 0.6);
  luz.target.position.set(0, 0, -3);
  return <><primitive object={luz} /><primitive object={luz.target} /></>;
};

export const FlorestaProfunda: React.FC<{ t: number; chao: Chao; dia: boolean; lago?: [number, number] }> = ({ t, chao, dia, lago }) => {
  const d = useMemo(() => {
    const r = aleatorio(4242);
    const livre = (x: number, z: number, folga = 0) => { if (x < 5 && z < -3.5 && distRiacho(x, z) < 1.3 + Math.max(0, folga)) return false; if (Math.abs(x) < 3.4 + folga && z > -4.2 && z < 4) return false; if (lago && Math.hypot(x - lago[0], z - lago[1]) < 3.2 + folga) return false; return true; };
    // ---- troncos altos em fileiras, mais juntos ao fundo
    const troncos: { x: number; y: number; z: number; r: number; h: number }[] = [];
    for (let k = 0; k < 900 && troncos.length < 78; k++) {
      const z = -4.5 - Math.pow(r(), 0.8) * 34, larg = 7 + Math.abs(z) * 0.9, x = (r() - 0.5) * 2 * larg;
      if (!livre(x, z, 0.6)) continue; if (troncos.some((q) => Math.hypot(q.x - x, q.z - z) < 1.5 + Math.abs(z) * 0.03)) continue;
      const grosso = r() < 0.15; troncos.push({ x, z, y: chao(x, z) - 0.05, r: grosso ? 0.42 + r() * 0.15 : 0.16 + r() * 0.16, h: 9 + r() * 5 });
    }
    const casca = texturaRica("casca", "#ffffff", [2, 9], 2.2, 256);
    const matT = new THREE.MeshStandardMaterial({ map: casca.map, normalMap: casca.normalMap, roughness: 0.92, vertexColors: true, color: "#9c8068" });
    const instT = new THREE.InstancedMesh(troncoAlto(), matT, troncos.length); const o = new THREE.Object3D(), cc = new THREE.Color();
    troncos.forEach((q, i) => { o.position.set(q.x, q.y, q.z); o.rotation.set((r() - 0.5) * 0.05, r() * 6.28, (r() - 0.5) * 0.05); o.scale.set(q.r, q.h, q.r); o.updateMatrix(); instT.setMatrixAt(i, o.matrix); instT.setColorAt(i, cc.setHSL(0.07 + r() * 0.03, 0.18 + r() * 0.12, 0.42 + r() * 0.16)); });
    instT.castShadow = true; instT.receiveShadow = true;
    // ---- copas lá no alto
    const tufos: { c: THREE.Vector3; r: number }[] = [];
    troncos.forEach((q) => { const n = 2 + Math.floor(r() * 2); for (let j = 0; j < n; j++) { const a = r() * 6.28, rr = r() * 1.2; tufos.push({ c: new THREE.Vector3(q.x + Math.cos(a) * rr, q.y + q.h * (0.78 + r() * 0.2), q.z + Math.sin(a) * rr), r: 1.5 + r() * 1.1 }); } });
    // algumas copas cor-de-rosa/magenta no meio do verde (como as árvores floridas da floresta de referência)
    const rosa = tufos.filter((_, i) => Math.floor(i / 3) % 7 === 3), verdes = tufos.filter((_, i) => Math.floor(i / 3) % 7 !== 3);
    const copa = copaTufos(verdes, "#4b8c3c", 77, 30, 2.7); copa.castShadow = false; // longe e no alto: sem sombra
    const copaRosa = copaTufos(rosa.length ? rosa : tufos.slice(0, 1), "#d65a86", 78, 34, 2.6); copaRosa.castShadow = false;
    // ---- samambaias (touceiras de frondes em leque) no sub-bosque e na beira da clareira; maiores e escuras na frente
    const touceiras: { x: number; z: number; s: number; cor: string; frente?: boolean }[] = [];
    for (let k = 0; k < 600 && touceiras.length < 56; k++) {
      const z = 3 - Math.pow(r(), 1.3) * 24, x = (r() - 0.5) * (14 + Math.abs(z) * 1.2);
      if (!livre(x, z, -0.4)) continue;
      touceiras.push({ x, z, s: 0.75 + r() * 0.4, cor: ["#4e9a3c", "#5aa842", "#3f8a36", "#6cb84a"][Math.floor(r() * 4)] });
    }
    for (let k = 0; k < 9; k++) touceiras.push({ x: -3.2 + k * 0.8 + (r() - 0.5) * 0.4, z: -4.6 - r() * 2.4, s: 0.8 + r() * 0.35, cor: ["#4e9a3c", "#5aa842", "#3f8a36"][k % 3] }); // logo atrás de quem fala
    troncos.slice(0, 30).forEach((q) => { if (r() < 0.6) touceiras.push({ x: q.x + (r() - 0.5) * 1.2, z: q.z + 0.6 + r() * 0.6, s: 0.8 + r() * 0.4, cor: "#4a9440" }); });
    [[-3.9, 2.6], [4.3, 2.9], [-4.8, 1.2], [5.2, 0.6]].forEach(([x, z]) => touceiras.push({ x, z, s: 1.25 + r() * 0.25, cor: "#2f6a2c", frente: true })); // moldura escura na frente
    const nF = touceiras.reduce((m, q) => m + (q.frente ? 12 : 9), 0);
    const instF = new THREE.InstancedMesh(fronde().clone(), matSamambaia, nF); const centF: number[] = []; let i = 0;
    for (const q of touceiras) {
      const y = chao(q.x, q.z), n = q.frente ? 12 : 9, base = new THREE.Color(q.cor);
      for (let j = 0; j < n; j++) {
        o.position.set(q.x, y, q.z); o.rotation.set(0, (j / n) * 6.28 + r() * 0.5, 0); o.rotateX(-0.25 + r() * 0.35); const s = q.s * (0.75 + r() * 0.45); o.scale.set(s, s * (0.85 + r() * 0.35), s); o.updateMatrix();
        instF.setMatrixAt(i, o.matrix); instF.setColorAt(i, cc.copy(base).multiplyScalar(0.85 + r() * 0.3)); centF.push(q.x, y - 0.1, q.z); i++;
      }
    }
    comCentros(instF, centF); instF.castShadow = false; instF.receiveShadow = true;
    // ---- folhagens largas em touceira (lâminas compridas em pé, abrindo para fora)
    const nL = 26, lam = 11; const instL = new THREE.InstancedMesh(folha().clone(), matFolhaLarga, nL * lam); const centL: number[] = []; let j2 = 0; const up = new THREE.Vector3(0, 1, 0);
    for (let k = 0; k < 400 && j2 < nL * lam; k++) {
      const z = 2 - r() * 18, x = (r() - 0.5) * (16 + Math.abs(z)); if (!livre(x, z, -0.2)) continue; const y = chao(x, z), base = new THREE.Color(["#5fae3e", "#4c9a36", "#71bd4a"][Math.floor(r() * 3)]);
      for (let m = 0; m < lam; m++) {
        const a = (m / lam) * 6.28 + r() * 0.4, inc = 0.15 + r() * 0.5; o.position.set(x + Math.cos(a) * 0.05, y, z + Math.sin(a) * 0.05);
        o.quaternion.setFromUnitVectors(up, new THREE.Vector3(Math.cos(a) * inc, 1, Math.sin(a) * inc).normalize()); o.rotateY(r() * 6.28); o.rotateX(-0.2 + r() * 0.3);
        const s = 1.2 + r() * 0.9; o.scale.set(s * 0.9, s * 1.9, s); o.updateMatrix(); instL.setMatrixAt(j2, o.matrix); instL.setColorAt(j2, cc.copy(base).multiplyScalar(0.8 + r() * 0.35)); centL.push(x, y - 0.3, z); j2++;
        if (j2 >= nL * lam) break;
      }
    }
    instL.count = j2; comCentros(instL, centL); instL.castShadow = true;
    // ---- pedras com musgo e tronco caído
    const pedras: { x: number; z: number; s: number; sem: number }[] = [];
    for (let k = 0; k < 200 && pedras.length < 12; k++) { const z = 1 - r() * 16, x = (r() - 0.5) * (14 + Math.abs(z)); if (!livre(x, z)) continue; pedras.push({ x, z, s: 0.5 + r() * 0.9, sem: 300 + k }); }
    const lx = 3.5, lz = -9; const curva = new THREE.CatmullRomCurve3([new THREE.Vector3(lx - 4.5, chao(lx - 4.5, lz - 1) + 0.25, lz - 1), new THREE.Vector3(lx - 1, chao(lx - 1, lz) + 0.55, lz), new THREE.Vector3(lx + 2.5, chao(lx + 2.5, lz + 0.8) + 0.4, lz + 0.8), new THREE.Vector3(lx + 4.5, chao(lx + 4.5, lz + 1.4) + 0.2, lz + 1.4)]);
    const tronco = tuboAfinado(curva, 0.42, 0.3, 26, 14);
    const musgoTufos = Array.from({ length: 9 }, (_, k) => { const p = curva.getPointAt(0.06 + k * 0.11); return { c: p.clone().add(new THREE.Vector3(0, 0.3, 0)), r: 0.32 + r() * 0.12 }; });
    const musgo = copaTufos(musgoTufos, "#7cbf4a", 91, 70, 0.55);
    // ---- fachos de luz
    const fachos = Array.from({ length: 8 }, () => ({ x: (r() - 0.5) * 20, z: -9 - r() * 14, w: 0.7 + r() * 1.3, f: r() * 6 }));
    // dossel sobre a clareira (fora do quadro, lá em cima): só para a luz do sol passar recortada, em manchas
    const dTufos: { c: THREE.Vector3; r: number }[] = [];
    for (let k = 0; k < 900 && dTufos.length < 95; k++) { const x = (r() - 0.5) * 32, z = 14 - r() * 34; if (dTufos.some((q) => Math.hypot(q.c.x - x, q.c.z - z) < 2.3)) continue; dTufos.push({ c: new THREE.Vector3(x, 9.5 + r() * 2, z), r: 1.0 + r() * 0.8 }); }
    const dossel = null; void dTufos; // as manchas de sol agora vêm do shader do mato (mais barato que sombra de dossel) dossel.receiveShadow = false; // ralo: o sol passa pelos vãos e desenha manchas
    return { copaRosa, instT, copa, instF, instL, pedras, tronco, musgo, fachos, dossel };
  }, [chao, lago]);
  const cascaT = texturaRica("casca", "#8a6f56", [3, 2], 2.2, 256);
  return <group>
    <primitive object={d.instT} />
    <primitive object={d.copa} />
    <primitive object={d.copaRosa} />
    <primitive object={d.instF} />
    <primitive object={d.instL} />
    <mesh geometry={d.tronco} castShadow receiveShadow><meshStandardMaterial {...cascaT} roughness={0.92} /></mesh>
    <primitive object={d.musgo} />
    {d.pedras.map((p, i) => <group key={i} position={[p.x, chao(p.x, p.z) - 0.08, p.z]} scale={p.s} rotation={[0, i * 1.3, 0]}><PedraCartoon cor="#8f8ca3" semente={p.sem} musgo /></group>)}
    {false && dia && d.fachos.map((f, i) => <mesh key={"f" + i} position={[f.x, 6, f.z]} rotation={[0, 0, -0.42]}>
      <planeGeometry args={[f.w, 16]} />
      <meshBasicMaterial color="#ffe2a6" alphaMap={texFacho()} transparent opacity={0.12 + Math.sin(t * 0.6 + f.f) * 0.04} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} fog={false} />
    </mesh>)}
  </group>;
};
