// Terreno do tema Blocos: relevo em degraus feito de colunas de blocos (topo de grama, lateral de terra; neve,
// areia, pedra conforme o lugar), um lago com borda de pedra, vitórias-régias e taboas, e um caminho de terra
// (ou de pedra no castelo) que some no horizonte. A frente (onde ficam os personagens e a câmera) é sempre plana,
// e as construções ficam numa clareira. A função alturaBlocos diz a altura do chão em (x, z) para assentar
// árvores, pedras e flores em cima dos morros.
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { Bk } from "./mundoBlocos";
import { aleatorio } from "./tempo";
import { GramaAlta, Paredao } from "./vegetacao";
import { distRiacho } from "./vidaFloresta";
import { TerrenoLiso, HorizonteLiso, alturaLisa } from "./terrenoLiso";

export type Clareira = [number, number, number]; // x, z, raio
const LISO = true;
/** Clareiras das peças grandes que os extras do tema põem no mundo (moinho, pirâmide, mastro...). */
export const CLAREIRAS_FIXAS: Record<string, Clareira[]> = { campo: [[-11.5, -20.5, 4.6], [-7.5, -10, 2.4], [-5.2, -8.3, 2.0], [3.5, -5.8, 2.1], [6.0, -6.8, 1.0]], escola: [[-3.2, -6.5, 1.2]], deserto: [[7, -16, 4.2]], espaco: [[-6.5, -7, 1.6]], montanha: [[-6.2, -7, 2.6], [-11.5, -20.5, 4.6]], floresta: [[-11.5, -20.5, 4.6], [4.8, -3.4, 1.5], [-5.5, -4.0, 1.0], [4.4, -4.6, 1.0], [-4.4, -4.8, 1.0]], castelo: [[-5.5, -6, 1.1], [5.5, -6, 1.1], [-11.5, -20.5, 4.6]] };
export const AMP: Record<string, number> = { campo: 3, escola: 2, floresta: 4, montanha: 7, deserto: 0, castelo: 3, espaco: 2, praia: 2, cidade: 0, mar: 0 };
export const PASSO = 0.5;
export const LAGO: Record<string, [number, number]> = { campo: [7.2, -3.0], floresta: [-7.4, -2.6] };
export const caminhoX = (z: number) => 0.8 + Math.sin(z * 0.22) * 1.8;
export const temCaminho = (lugar: string) => ["campo", "floresta", "castelo", "escola", "montanha"].includes(lugar);

/** Morros grandes do fundo (em níveis de 0,5): crescem com a distância e desenham a linha do horizonte. */
export const EXTRA: Record<string, number> = { campo: 12, escola: 10, floresta: 14, montanha: 24, deserto: 9, castelo: 12, espaco: 7, praia: 10, cidade: 9, mar: 8 };
/** Onde os morros grandes começam (z): a cidade e a praia têm prédios e mar na frente. */
export const INICIO: Record<string, number> = { cidade: -22, praia: -24, mar: -32 };

export function alturaBlocos(lugar: string, x: number, z: number, clareiras: Clareira[] = []): number {
  const amp = AMP[lugar] ?? 0;
  const cx = Math.round(x), cz = Math.round(z);
  const ini = INICIO[lugar] ?? -14;
  const longe = Math.max(0, Math.min(1, (ini - cz) / 18));
  const s = lugar.length * 1.7;
  const lado = lugar === "praia" && Math.abs(cx) > 7 && cz > -5;
  if (cz > -4.5 && !lado) return 0; // frente plana
  const lago = LAGO[lugar];
  if (lago && Math.hypot(cx - lago[0], cz - lago[1]) < 2.8) return 0;
  if (temCaminho(lugar) && cz > -27 && Math.abs(cx - caminhoX(cz)) < 1.3) return 0;
  if (clareiras.some(([ax, az, r]) => Math.hypot(cx - ax, cz - az) < r)) return 0;
  let niveis = 0;
  // perto: morros baixos atrás dos personagens (na praia, só dunas nas laterais; o mar fica no fundo)
  const emPraia = lugar === "praia" && !lado;
  if (amp && !emPraia) {
    const n = Math.sin(cx * 0.42 + s) * 0.9 + Math.cos(cz * 0.37 + s * 2) * 0.8 + Math.sin((cx - cz) * 0.23 + s) * 0.7 + 1.2;
    const plano = lugar === "praia" ? Math.abs(cx) - 7 : Math.max(0, -4.5 - cz) + Math.max(0, Math.abs(cx) - 6) * 0.6;
    niveis += Math.round((Math.max(0, Math.min(3, n)) / 3) * amp * Math.max(0, Math.min(1, plano / 2.5)));
  }
  // longe: serras grandes com duas ondulações
  if (longe > 0) {
    const g = 0.5 + 0.5 * Math.sin(cx * 0.13 + s) * Math.cos(cz * 0.1 + s * 1.3);
    const m = 0.5 + 0.5 * Math.sin(cx * 0.31 - cz * 0.21 + s * 0.7);
    niveis += Math.round(Math.pow(g, 1.2) * (EXTRA[lugar] ?? 8) * longe * (0.7 + m * 0.6));
  }
  return niveis * PASSO;
}

const geoTopo = new RoundedBoxGeometry(1.0, 0.18, 1.0, 2, 0.05);
const geoColuna = new THREE.BoxGeometry(0.98, 1, 0.98);

export const TerrenoBlocos: React.FC<{ lugar: string; neve: boolean; clareiras: Clareira[]; t: number; noite?: boolean; escala?: number }> = ({ lugar, neve, clareiras, t, noite = false, escala = 1 }) => {
  const malhas = useMemo((): THREE.InstancedMesh[] | null => {
    if (LISO) return null; // terreno cartoon liso (terrenoLiso.tsx); os degraus de bloco ficam para um tema de voxel
    const cel: { x: number; z: number; h: number }[] = [];
    for (let x = -34; x <= 34; x++) for (let z = -50; z <= 4; z++) { const h = alturaBlocos(lugar, x, z, clareiras); if (h > 0) cel.push({ x, z, h }); }
    if (!cel.length) return null;
    const r = aleatorio(lugar.length * 9 + 1); const o = new THREE.Object3D(); const c = new THREE.Color();
    const pico = (h: number) => lugar !== "deserto" && lugar !== "espaco" && h >= (lugar === "montanha" ? 4.5 : 6.5);
    const topoCor = (h: number) => lugar === "deserto" ? (h > 3 ? "#d99a55" : "#e9c27c") : lugar === "espaco" ? "#8c86a8" : neve || pico(h) ? "#f4f8fc" : lugar === "praia" && h < 2 ? "#f2d9a0" : h > 4 ? "#5fa64d" : "#6fbf5c";
    const ladoCor = lugar === "deserto" || lugar === "praia" ? "#d4a35c" : lugar === "espaco" ? "#6d6890" : lugar === "montanha" ? "#8e8e93" : "#9b6b43";
    const topo = new THREE.InstancedMesh(geoTopo, new THREE.MeshStandardMaterial({ roughness: 0.85 }), cel.length);
    const col = new THREE.InstancedMesh(geoColuna, new THREE.MeshStandardMaterial({ roughness: 0.85 }), cel.length);
    cel.forEach((k, i) => {
      o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); o.position.set(k.x, k.h - 0.09, k.z); o.updateMatrix(); topo.setMatrixAt(i, o.matrix);
      topo.setColorAt(i, c.set(topoCor(k.h)).multiplyScalar(0.92 + r() * 0.14));
      o.scale.set(1, k.h - 0.1, 1); o.position.set(k.x, (k.h - 0.1) / 2, k.z); o.updateMatrix(); col.setMatrixAt(i, o.matrix);
      col.setColorAt(i, c.set(k.h > 3.5 && lugar !== "deserto" && lugar !== "espaco" ? "#8e8e93" : ladoCor).multiplyScalar(0.88 + r() * 0.18));
    });
    for (const m of [topo, col]) { m.castShadow = true; m.receiveShadow = true; }
    // enfeites no topo: touceiras de grama, flores e moitinhas (não na neve, no deserto nem na pedra alta)
    const enf: { x: number; y: number; z: number; w: number; h: number; cor: string }[] = [];
    const verdeTopo = (h: number) => !neve && !["deserto", "espaco"].includes(lugar) && !pico(h) && !(lugar === "praia" && h < 2);
    cel.forEach((k) => {
      if (!verdeTopo(k.h)) { if (lugar === "deserto" && r() < 0.12) enf.push({ x: k.x + (r() - 0.5) * 0.6, y: k.h, z: k.z + (r() - 0.5) * 0.6, w: 0.12, h: 0.3, cor: "#5aad5f" }); return; }
      const n = r() < 0.65 ? 1 + Math.floor(r() * 3) : 0;
      for (let i = 0; i < n; i++) { const tx = k.x + (r() - 0.5) * 0.8, tz = k.z + (r() - 0.5) * 0.8; for (let j = 0; j < 3; j++) enf.push({ x: tx + (r() - 0.5) * 0.12, y: k.h, z: tz + (r() - 0.5) * 0.12, w: 0.05, h: 0.12 + r() * 0.1, cor: ["#4caf50", "#5cbf60", "#43a047", "#7cc67e"][Math.floor(r() * 4)] }); }
      if (r() < 0.18) enf.push({ x: k.x + (r() - 0.5) * 0.7, y: k.h, z: k.z + (r() - 0.5) * 0.7, w: 0.09, h: 0.18, cor: ["#ff6fa5", "#ffd23f", "#ffffff", "#c77dff"][Math.floor(r() * 4)] });
      if (r() < 0.1) enf.push({ x: k.x + (r() - 0.5) * 0.5, y: k.h, z: k.z + (r() - 0.5) * 0.5, w: 0.38, h: 0.3, cor: "#3f8f3a" });
    });
    // floresta nas encostas de trás: árvores simples (tronco + copa) instanciadas
    cel.forEach((k) => {
      if (!(k.z < -9 && verdeTopo(k.h) && r() < (lugar === "floresta" ? 0.5 : 0.28))) return;
      const x = k.x + (r() - 0.5) * 0.4, z = k.z + (r() - 0.5) * 0.4, y = k.h, sc = 0.8 + r() * 0.7, pinho = lugar === "montanha" || lugar === "floresta" ? r() < 0.55 : r() < 0.2;
      enf.push({ x, y, z, w: 0.22 * sc, h: 0.6 * sc, cor: "#7a4f30" });
      if (pinho) { enf.push({ x, y: y + 0.45 * sc, z, w: 1.0 * sc, h: 0.5 * sc, cor: "#2f7d4a" }); enf.push({ x, y: y + 0.9 * sc, z, w: 0.66 * sc, h: 0.45 * sc, cor: "#3a8f55" }); enf.push({ x, y: y + 1.3 * sc, z, w: 0.34 * sc, h: 0.36 * sc, cor: "#44a05f" }); }
      else { enf.push({ x, y: y + 0.5 * sc, z, w: 1.15 * sc, h: 0.9 * sc, cor: ["#4caf50", "#5cbf60", "#43a047"][Math.floor(r() * 3)] }); enf.push({ x: x + 0.15 * sc, y: y + 1.2 * sc, z, w: 0.72 * sc, h: 0.55 * sc, cor: "#66c46a" }); }
    });
    const e = new THREE.InstancedMesh(new RoundedBoxGeometry(1, 1, 1, 1, 0.12), new THREE.MeshStandardMaterial({ roughness: 0.6 }), Math.max(1, enf.length));
    enf.forEach((k, i) => { o.rotation.set(0, r() * 3, 0); o.scale.set(k.w, k.h, k.w); o.position.set(k.x, k.y + k.h / 2, k.z); o.updateMatrix(); e.setMatrixAt(i, o.matrix); e.setColorAt(i, c.set(k.cor).multiplyScalar(0.9 + r() * 0.15)); });
    e.castShadow = true; e.receiveShadow = true; e.count = enf.length;
    return [topo, col, e];
  }, [lugar, neve, clareiras]);
  const lago = LAGO[lugar];
  // mato alto só no chão livre (fora dos morros, do caminho, do lago e das clareiras das construções)
  const livre = useMemo(() => (x: number, z: number) => {
    if (alturaLisa(lugar, x, z, clareiras) > 0.06) return false;
    if (lago && Math.hypot(x - lago[0], z - lago[1]) < 2.6) return false;
    if (temCaminho(lugar) && z < -3.8 && Math.abs(x - caminhoX(z)) < 0.95) return false;
    return !clareiras.some(([ax, az, r]) => Math.hypot(x - ax, z - az) < r * 0.75);
  }, [lugar, clareiras, lago]);
  // altura do chão para a grama (em coordenadas do mundo escalado); null onde ela não nasce
  const chaoGrama = useMemo(() => (x: number, z: number): number | null => {
    const lx = x / escala, lz = z / escala;
    if (lago && Math.hypot(lx - lago[0], lz - lago[1]) < 2.6) return null;
    if (lugar === "floresta" && lx < 5 && lz < -3.6 && distRiacho(lx, lz) < 1.45) return null; // leito do riacho
    if (temCaminho(lugar) && lz < -3.8 && Math.abs(lx - caminhoX(lz)) < 0.95) return null;
    if (clareiras.some(([ax, az, r]) => Math.hypot(lx - ax, lz - az) < r * 0.75)) return null;
    const h = alturaLisa(lugar, lx, lz, clareiras);
    const inc = Math.abs(alturaLisa(lugar, lx + 0.4, lz, clareiras) - h) + Math.abs(alturaLisa(lugar, lx, lz + 0.4, clareiras) - h);
    if (inc > 0.3 || h > 4.5) return null; // encosta de pedra e pico ficam sem grama
    return h * escala - 0.02;
  }, [lugar, clareiras, lago, escala]);
  void livre;
  const paredao = ["campo", "floresta", "montanha", "castelo"].includes(lugar);
  return <>
    <group scale={1 / escala}><GramaAlta t={t} lugar={lugar} neve={neve} chao={chaoGrama} densidade={lugar === "floresta" ? 1.15 : 1} manchas={lugar === "floresta"} /></group>
    {paredao && <group position={[-12, 0, -22]} rotation={[0, 0.35, 0]}><Paredao t={t} neve={neve} /></group>}
    <TerrenoLiso lugar={lugar} neve={neve} clareiras={clareiras} />
    <HorizonteLiso lugar={lugar} neve={neve} />
    <NuvensBlocos t={t} lugar={lugar} />
    {malhas && malhas.map((m, i) => <primitive key={i} object={m} />)}
    {lago && !neve && <Lago x={lago[0]} z={lago[1]} t={t} />}
    {lago && neve && <group position={[lago[0], 0, lago[1]]}><Bk w={4.4} h={0.06} d={3.4} cor="#cfe8f7" p={[0, 0.03, 0]} raio={0.03} rug={0.1} /></group>}
    {temCaminho(lugar) && <CaminhoTerra pedra={lugar === "castelo"} neve={neve} />}
    {temCaminho(lugar) && <Lanternas noite={noite} />}
  </>;
};

const Lago: React.FC<{ x: number; z: number; t: number }> = ({ x, z, t }) => {
  const borda = useMemo(() => { const r = aleatorio(31); return Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * Math.PI * 2; return { p: [Math.cos(a) * 2.25, 0.1, Math.sin(a) * 1.75] as [number, number, number], s: 0.35 + r() * 0.2, k: 0.85 + r() * 0.25, g: r() * 3 }; }); }, []);
  return <group position={[x, 0, z]}>
    <mesh position={[0, 0.07, 0]} receiveShadow><cylinderGeometry args={[2.15, 2.15, 0.04, 28]} /><meshStandardMaterial color="#3aa0d8" roughness={0.05} metalness={0.1} transparent opacity={0.88} envMapIntensity={1.4} /></mesh>
    <mesh position={[0, 0.02, 0]} scale={[1, 1, 0.8]}><cylinderGeometry args={[2.2, 2.2, 0.03, 28]} /><meshStandardMaterial color="#1f6f9e" roughness={0.6} /></mesh>
    <group position={[-1.2, 0, 1.4]} rotation={[0, 0.5, 0]}>{Array.from({ length: 6 }, (_, i) => <Bk key={"d" + i} w={0.9} h={0.06} d={0.2} cor={i % 2 ? "#a7744a" : "#b8834f"} p={[0, 0.2, -i * 0.22]} raio={0.01} />)}{[[-0.4, 0], [0.4, 0], [-0.4, -1.1], [0.4, -1.1]].map(([px, pz], i) => <Bk key={"pp" + i} w={0.09} h={0.4} d={0.09} cor="#6d4c41" p={[px, 0.1, pz]} raio={0.02} />)}</group>
    {borda.map((b, i) => <Bk key={i} w={b.s} h={0.22} d={b.s * 0.9} cor={new THREE.Color("#9e9aa6").multiplyScalar(b.k).getStyle()} p={b.p} r={[0, b.g, 0]} raio={0.06} />)}
    {[[-0.8, 0.3], [0.6, -0.5], [0.2, 0.7]].map(([lx, lz], i) => <group key={"v" + i} position={[lx, 0.1 + Math.sin(t * 1.5 + i) * 0.01, lz]} rotation={[0, t * 0.1 + i, 0]}><Bk w={0.5} h={0.03} d={0.5} cor="#4caf50" raio={0.01} />{i !== 1 && <Bk w={0.12} h={0.1} d={0.12} cor="#ff8fb1" p={[0.05, 0.06, 0.05]} raio={0.03} />}</group>)}
    {[[1.7, 0.9], [1.9, 0.6], [-1.9, -0.7]].map(([lx, lz], i) => <group key={"c" + i} position={[lx, 0, lz]} rotation={[Math.sin(t * 1.2 + i) * 0.06, 0, 0]}><Bk w={0.05} h={0.9} d={0.05} cor="#5f8f3a" p={[0, 0.45, 0]} raio={0.01} /><Bk w={0.09} h={0.22} d={0.09} cor="#7a4f30" p={[0, 0.85, 0]} raio={0.03} /></group>)}
    {Array.from({ length: 6 }, (_, i) => { const a = i * 1.1 + t * 0.4, k = ((t * 0.7 + i / 6) % 1); return <mesh key={"b" + i} position={[Math.cos(a) * 1.2 * k, 0.1, Math.sin(a) * 0.9 * k]}><boxGeometry args={[0.14, 0.005, 0.03]} /><meshBasicMaterial color="#e8f7ff" transparent opacity={0.8 * (1 - k)} /></mesh>; })}
  </group>;
};

/** Lanternas de madeira ao longo do caminho (acendem ao anoitecer). */
const Lanternas: React.FC<{ noite: boolean }> = ({ noite }) => <>{[-6, -10, -14, -18].map((z, i) => { const x = caminhoX(z) + (i % 2 ? 1.05 : -1.05); return <group key={z} position={[x, 0, z]}>
  <Bk w={0.1} h={1.3} d={0.1} cor="#6d4c41" p={[0, 0.65, 0]} raio={0.02} />
  <Bk w={0.4} h={0.07} d={0.1} cor="#6d4c41" p={[0.15, 1.28, 0]} raio={0.02} />
  <Bk w={0.18} h={0.24} d={0.18} cor="#fff1b8" p={[0.3, 1.1, 0]} emissivo="#ffbf5e" ei={noite ? 3.2 : 0.15} raio={0.04} />
  <Bk w={0.22} h={0.05} d={0.22} cor="#3d4152" p={[0.3, 1.25, 0]} raio={0.02} />
</group>; })}</>;

const CaminhoTerra: React.FC<{ pedra: boolean; neve: boolean }> = ({ pedra, neve }) => {
  const m = useMemo(() => {
    const r = aleatorio(57); const pts: [number, number, number][] = [];
    for (let z = -4.5; z > -26; z -= 0.55) for (const dx of [-0.5, 0, 0.5]) pts.push([caminhoX(z) + dx + (r() - 0.5) * 0.12, z + (r() - 0.5) * 0.12, r()]);
    const inst = new THREE.InstancedMesh(new RoundedBoxGeometry(0.5, 0.05, 0.5, 2, 0.04), new THREE.MeshStandardMaterial({ roughness: 0.85 }), pts.length);
    const o = new THREE.Object3D(); const c = new THREE.Color(); const base = neve ? "#d8d2c8" : pedra ? "#aaa49a" : "#b88a5a";
    pts.forEach(([x, z, k], i) => { o.position.set(x, 0.025, z); o.rotation.set(0, k * 0.6, 0); o.updateMatrix(); inst.setMatrixAt(i, o.matrix); inst.setColorAt(i, c.set(base).multiplyScalar(0.86 + k * 0.2)); });
    inst.receiveShadow = true; return inst;
  }, [pedra, neve]);
  return <primitive object={m} />;
};

// ---------------------------------------------------------------- horizonte, paredões, cachoeira e nuvens
const geoDegrau = new RoundedBoxGeometry(1, 1, 1, 2, 0.04);
/** Cordilheira em degraus em volta do mapa (fora da grade do terreno), também atrás da câmera. */
export const Horizonte: React.FC<{ lugar: string; neve: boolean }> = ({ lugar, neve }) => {
  const m = useMemo(() => {
    if (lugar === "espaco") return null;
    const r = aleatorio(lugar.length * 5 + 9); const o = new THREE.Object3D(); const c = new THREE.Color();
    const blocos: { x: number; y: number; z: number; w: number; h: number; d: number; cor: string }[] = [];
    const deserto = lugar === "deserto";
    const base = deserto ? ["#d9874a", "#c96f3b"] : ["#7d9e70", "#6b8d65"];
    const serra = (x: number, z: number, esc: number) => {
      const niveis = 5 + Math.floor(r() * 4), larg = (9 + r() * 6) * esc;
      for (let i = 0; i < niveis; i++) {
        const w = larg * (1 - i / (niveis + 0.6)), hh = 1.6 * esc;
        const cor = !deserto && (i >= niveis - 1 || (neve && i >= niveis - 3)) ? "#f4f8fc" : !deserto && i >= niveis - 3 ? "#8e95a3" : base[i % 2];
        blocos.push({ x: x + (r() - 0.5) * esc, y: i * hh + hh / 2, z: z + (r() - 0.5) * esc, w, h: hh, d: w * (0.7 + r() * 0.3), cor });
      }
    };
    for (let i = 0; i < 11; i++) serra(-95 + i * 19 + (r() - 0.5) * 6, -64 - r() * 16, 1.1 + r() * 0.7);
    for (const lado of [-1, 1]) for (let i = 0; i < 4; i++) serra(lado * (52 + r() * 10), -40 + i * 22, 0.9 + r() * 0.5);
    for (let i = 0; i < 6; i++) serra(-60 + i * 24, 62 + r() * 12, 1.0 + r() * 0.6);
    const inst = new THREE.InstancedMesh(geoDegrau, new THREE.MeshStandardMaterial({ roughness: 0.9 }), blocos.length);
    blocos.forEach((b, i) => { o.position.set(b.x, b.y, b.z); o.rotation.set(0, (r() - 0.5) * 0.4, 0); o.scale.set(b.w, b.h, b.d); o.updateMatrix(); inst.setMatrixAt(i, o.matrix); inst.setColorAt(i, c.set(b.cor).multiplyScalar(0.92 + r() * 0.12)); });
    inst.receiveShadow = true; return inst;
  }, [lugar, neve]);
  return m ? <primitive object={m} /> : null;
};

/** Nuvens grandes em várias alturas e distâncias, andando devagar. */
const NuvensBlocos: React.FC<{ t: number; lugar: string }> = ({ t, lugar }) => {
  const ns = useMemo(() => { const r = aleatorio(lugar.length * 3 + 2); return Array.from({ length: 22 }, () => { const a = -Math.PI * 0.95 + r() * Math.PI * 1.9 + (r() < 0.25 ? Math.PI : 0), d = 42 + r() * 45; return { x: Math.sin(a) * d, z: -Math.cos(a) * d, y: 17 + r() * 14, s: 1.6 + r() * 2.2, k: Array.from({ length: 5 }, () => [(r() - 0.5) * 3, (r() - 0.3) * 0.8, (r() - 0.5) * 1.5, 1 + r() * 1.2]) }; }); }, [lugar]);
  if (lugar === "espaco") return null;
  return <>{ns.map((n, i) => <group key={i} position={[((n.x + t * 0.35 + 120) % 240) - 120, n.y, n.z]} scale={n.s}>
    {n.k.map(([x, y, z, w], j) => <mesh key={j} position={[x, y, z]} scale={[w * 1.3, w * 0.8, w * 1.0]}><icosahedronGeometry args={[1, 3]} /><meshStandardMaterial color="#ffffff" roughness={1} emissive="#eef4ff" emissiveIntensity={0.45} fog={false} /></mesh>)}
  </group>)}</>;
};
