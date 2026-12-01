// Ambiente vivo (three.js) para os temas 3D: o que faz o mundo "respirar".
// · sombras de nuvem passando pelo chão (textura de manchas suaves que anda com o vento)
// · pólen/poeira brilhando na luz e raios de sol entre as árvores (floresta, de dia)
// · bichos: abelhas visitando flores, libélulas no lago, coelhos pulando, passarinhos pousando e bicando
// · chão rico perto dos personagens: trevos, pedrinhas lisas, cogumelos e folhas caídas (instanciados)
import React, { useMemo } from "react";
import * as THREE from "three";
import { aleatorio } from "./tempo";

type V3 = [number, number, number];

// ---------------------------------------------------------------- sombras de nuvem
let texNuvem: THREE.Texture | null = null;
function manchasDeNuvem() {
  if (texNuvem) return texNuvem;
  const c = document.createElement("canvas"); c.width = c.height = 512; const g = c.getContext("2d")!; const r = aleatorio(77);
  g.clearRect(0, 0, 512, 512);
  for (let i = 0; i < 14; i++) { const x = r() * 512, y = r() * 512, rr = 50 + r() * 90; for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) { const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, rr); gr.addColorStop(0, "rgba(0,0,0,0.55)"); gr.addColorStop(0.6, "rgba(0,0,0,0.3)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(x + dx - rr, y + dy - rr, rr * 2, rr * 2); } }
  texNuvem = new THREE.CanvasTexture(c); texNuvem.wrapS = texNuvem.wrapT = THREE.RepeatWrapping; texNuvem.repeat.set(2.2, 2.2);
  return texNuvem;
}
export const SombrasDeNuvem: React.FC<{ t: number; forca?: number }> = ({ t, forca = 0.5 }) => {
  const tex = manchasDeNuvem();
  tex.offset.set((t * 0.012) % 1, (t * 0.005) % 1);
  return <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, -20]} renderOrder={2}>
    <planeGeometry args={[160, 120]} />
    <meshBasicMaterial map={tex} transparent opacity={forca} depthWrite={false} color="#1a2440" />
  </mesh>;
};

// ---------------------------------------------------------------- pólen e raios de sol
export const Polen: React.FC<{ t: number; cor?: string }> = ({ t, cor = "#fff6d0" }) => {
  const pts = useMemo(() => { const r = aleatorio(13); return Array.from({ length: 140 }, () => [(r() - 0.5) * 16, 0.3 + r() * 4.5, -8 + r() * 12, r() * 6, 0.012 + r() * 0.02]); }, []);
  return <group>{pts.map(([x, y, z, f, s], i) => <mesh key={i} position={[x + Math.sin(t * 0.4 + f) * 0.6, y + Math.sin(t * 0.7 + f * 2) * 0.25 + ((t * 0.05 + f) % 1) * 0.3, z + Math.cos(t * 0.3 + f) * 0.4]}>
    <sphereGeometry args={[s, 6, 4]} /><meshBasicMaterial color={new THREE.Color(cor).multiplyScalar(1.4 + Math.sin(t * 3 + f * 5) * 0.4)} transparent opacity={0.85} toneMapped={false} />
  </mesh>)}</group>;
};
let alfaRaio: THREE.Texture | null = null;
function degradeRaio() { if (alfaRaio) return alfaRaio; const c = document.createElement("canvas"); c.width = 8; c.height = 128; const g = c.getContext("2d")!; const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, "#000"); gr.addColorStop(0.35, "#fff"); gr.addColorStop(0.7, "#888"); gr.addColorStop(1, "#000"); g.fillStyle = gr; g.fillRect(0, 0, 8, 128); alfaRaio = new THREE.CanvasTexture(c); return alfaRaio; }
export const RaiosDeSol: React.FC<{ t: number; dir: V3 }> = ({ t, dir }) => {
  const raios = useMemo(() => { const r = aleatorio(29); return Array.from({ length: 6 }, () => [(r() - 0.5) * 14, -3 - r() * 8, 0.6 + r() * 0.8, r() * 6]); }, []);
  const inc = Math.atan2(dir[0], dir[1]) * 0.6;
  return <group>{raios.map(([x, z, w, f], i) => <mesh key={i} position={[x, 4, z]} rotation={[0, 0, inc]}>
    <cylinderGeometry args={[w * 0.4, w * 1.5, 9, 24, 1, true]} />
    <meshBasicMaterial color="#fff2c4" alphaMap={degradeRaio()} transparent opacity={0.045 + Math.sin(t * 0.8 + f) * 0.015} depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} />
  </mesh>)}</group>;
};

// ---------------------------------------------------------------- bichos
const Asas: React.FC<{ t: number; vel: number; cor: string; w: number }> = ({ t, vel, cor, w }) => <>{[-1, 1].map((s) => <group key={s} rotation={[0, 0, s * (0.3 + Math.sin(t * vel) * 0.7)]}><mesh position={[s * w * 0.5, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[w * 0.5, 8]} /><meshStandardMaterial color={cor} transparent opacity={0.6} side={THREE.DoubleSide} /></mesh></group>)}</>;

export const Abelhas: React.FC<{ t: number }> = ({ t }) => <group>{[0, 1, 2, 3, 4].map((i) => {
  const cx = [-3.2, 3.6, -5.0, 4.8, 2.4][i], cz = [-2.0, -1.5, -0.6, -3.4, 1.2][i];
  const a = t * (2.2 + i * 0.3) + i, x = cx + Math.cos(a) * 0.6 + Math.sin(a * 2.3) * 0.2, z = cz + Math.sin(a) * 0.5, y = 0.6 + Math.sin(a * 3.1) * 0.15;
  return <group key={i} position={[x, y, z]} rotation={[0, -a, 0]} scale={0.9}>
    <mesh rotation={[0, 0, Math.PI / 2]}><capsuleGeometry args={[0.035, 0.06, 4, 8]} /><meshStandardMaterial color="#ffc93c" roughness={0.6} /></mesh>
    {[-0.02, 0.02].map((k) => <mesh key={k} position={[k, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.037, 0.037, 0.012, 10]} /><meshStandardMaterial color="#2b2b2b" /></mesh>)}
    <group position={[0, 0.04, 0]}><Asas t={t} vel={60} cor="#e8f6ff" w={0.08} /></group>
  </group>;
})}</group>;

export const Libelulas: React.FC<{ t: number; centro: V3 }> = ({ t, centro }) => <group position={centro}>{[0, 1].map((i) => {
  const a = t * 0.9 + i * 3, salto = Math.floor(t * 0.6 + i) % 2, x = Math.cos(a) * 1.4 + salto * 0.3, z = Math.sin(a * 1.3) * 1.0, y = 0.55 + Math.sin(a * 2) * 0.12;
  return <group key={i} position={[x, y, z]} rotation={[0, -a * 1.3, 0]}>
    <mesh rotation={[0, 0, Math.PI / 2]}><capsuleGeometry args={[0.018, 0.22, 4, 8]} /><meshStandardMaterial color={i ? "#2ec4b6" : "#5a189a"} roughness={0.3} metalness={0.3} /></mesh>
    {[0.04, -0.03].map((dx) => <group key={dx} position={[dx, 0.02, 0]}><Asas t={t} vel={45} cor="#dff6ff" w={0.22} /></group>)}
  </group>;
})}</group>;

export const Coelhos: React.FC<{ t: number }> = ({ t }) => <group>{[0, 1].map((i) => {
  const ciclo = (t * 0.9 + i * 0.5) % 1, pulos = Math.floor(t * 0.9 + i * 0.5), alto = Math.sin(ciclo * Math.PI) * (ciclo < 0.5 ? 0.25 : 0.25) * (ciclo < 0.55 ? 1 : 0);
  const x = (i ? 4 : -6) + ((pulos * 0.55) % 9) * (i ? -1 : 1), z = i ? -1.2 : -3.2;
  return <group key={i} position={[x, Math.max(0, alto), z]} rotation={[0, i ? -Math.PI / 2 : Math.PI / 2, 0]} scale={0.8}>
    <mesh position={[0, 0.18, 0]} scale={[1, 0.9, 1.25]} castShadow><sphereGeometry args={[0.16, 14, 10]} /><meshStandardMaterial color="#d8c3a5" roughness={0.9} /></mesh>
    <mesh position={[0, 0.3, 0.17]} castShadow><sphereGeometry args={[0.1, 12, 10]} /><meshStandardMaterial color="#d8c3a5" roughness={0.9} /></mesh>
    {[-1, 1].map((s) => <mesh key={s} position={[s * 0.04, 0.45, 0.14]} rotation={[-0.3 + Math.sin(t * 4 + i) * 0.1, 0, s * 0.15]} scale={[0.35, 1, 0.2]}><sphereGeometry args={[0.1, 10, 8]} /><meshStandardMaterial color="#cdb393" roughness={0.9} /></mesh>)}
    <mesh position={[0, 0.2, -0.2]}><sphereGeometry args={[0.055, 8, 6]} /><meshStandardMaterial color="#ffffff" roughness={1} /></mesh>
    {[-1, 1].map((s) => <mesh key={"o" + s} position={[s * 0.045, 0.33, 0.25]}><sphereGeometry args={[0.016, 8, 6]} /><meshStandardMaterial color="#111" /></mesh>)}
  </group>;
})}</group>;

export const PassarinhosPousados: React.FC<{ t: number; z: number; xs: number[] }> = ({ t, z, xs }) => <group>{xs.map((x, i) => {
  const voa = (t * 0.25 + i * 0.37) % 1 > 0.85, bica = Math.floor(t * 2.5 + i * 1.3) % 3 === 0, pula = Math.abs(Math.sin(t * 3 + i)) * (voa ? 0.6 : 0.03);
  const cor = ["#e63946", "#3a86ff", "#ffb703", "#8d6e63"][i % 4];
  return <group key={i} position={[x + (voa ? Math.sin(t * 2 + i) * 0.5 : 0), 1.14 + pula, z]} rotation={[0, i % 2 ? 1.2 : -1.2, 0]} scale={0.55}>
    <mesh scale={[1, 0.9, 1.3]} castShadow><sphereGeometry args={[0.12, 12, 10]} /><meshStandardMaterial color={cor} roughness={0.7} /></mesh>
    <group position={[0, bica ? 0.02 : 0.12, 0.12]} rotation={[bica ? 0.8 : 0, 0, 0]}><mesh><sphereGeometry args={[0.08, 10, 8]} /><meshStandardMaterial color={cor} roughness={0.7} /></mesh><mesh position={[0, 0, 0.09]} rotation={[Math.PI / 2, 0, 0]}><coneGeometry args={[0.025, 0.07, 6]} /><meshStandardMaterial color="#ffb703" /></mesh>{[-1, 1].map((s) => <mesh key={s} position={[s * 0.045, 0.02, 0.05]}><sphereGeometry args={[0.014, 6, 6]} /><meshStandardMaterial color="#111" /></mesh>)}</group>
    {voa && <Asas t={t} vel={30} cor={cor} w={0.3} />}
  </group>;
})}</group>;

// ---------------------------------------------------------------- chão rico
export const ChaoRico: React.FC<{ lugar: string; neve: boolean; livre: (x: number, z: number) => boolean }> = ({ lugar, neve, livre }) => {
  const malhas = useMemo(() => {
    const verde = ["campo", "floresta", "castelo", "escola", "montanha"].includes(lugar) && !neve;
    const r = aleatorio(lugar.length * 41 + 3); const o = new THREE.Object3D(); const c = new THREE.Color(); const l: THREE.Object3D[] = [];
    const lote = (geo: THREE.BufferGeometry, n: number, cores: string[], y: number, esc: [number, number], achata = 1, rug = 0.8) => {
      const pts: [number, number][] = []; for (let k = 0; k < n * 4 && pts.length < n; k++) { const x = (r() - 0.5) * 22, z = -10 + r() * 15; if (livre(x, z)) pts.push([x, z]); }
      const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: rug }), Math.max(1, pts.length));
      pts.forEach(([x, z], i) => { const s = esc[0] + r() * (esc[1] - esc[0]); o.position.set(x, y * s, z); o.rotation.set(0, r() * Math.PI * 2, 0); o.scale.set(s, s * achata, s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(cores[Math.floor(r() * cores.length)]).multiplyScalar(0.9 + r() * 0.2)); });
      m.count = pts.length; m.receiveShadow = true; m.castShadow = true; l.push(m);
    };
    // pedrinhas lisas (em todo lugar menos espaço/mar)
    if (!["espaco", "mar"].includes(lugar)) lote(new THREE.IcosahedronGeometry(0.07, 1), verde ? 90 : 45, lugar === "deserto" ? ["#a6865a", "#8f744e"] : lugar === "praia" ? ["#c9b28a", "#b39a72", "#d8c39c"] : neve ? ["#c7d0da", "#b5bfca"] : ["#7f7b86", "#8e8a94", "#6f6b76"], 0.025, [0.5, 1.4], 0.5);
    if (verde) {
      // trevos: três folhinhas redondas
      const trevo = (() => { const gs: THREE.BufferGeometry[] = []; for (let k = 0; k < 3; k++) { const g = new THREE.CircleGeometry(0.035, 10); g.rotateX(-Math.PI / 2 + 0.25); const a = (k / 3) * Math.PI * 2; g.translate(Math.cos(a) * 0.035, 0.05, Math.sin(a) * 0.035); gs.push(g); } return mergeSimples(gs); })();
      lote(trevo, 420, ["#3f9a45", "#4caf50", "#5cbf60", "#2f8a3e"], 0, [0.8, 1.6]);
      // cogumelos em grupinhos
      const cog = (() => { const p = new THREE.CylinderGeometry(0.02, 0.025, 0.08, 6); p.translate(0, 0.04, 0); const ch = new THREE.SphereGeometry(0.055, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2); ch.translate(0, 0.075, 0); return mergeSimples([p, ch]); })();
      lote(cog, 40, ["#e63946", "#d4a373", "#f4f1ea"], 0, [0.8, 1.6]);
      // folhas caídas
      const fol = new THREE.CircleGeometry(0.05, 6); fol.rotateX(-Math.PI / 2); fol.scale(1, 1, 0.55); fol.translate(0, 0.012, 0);
      lote(fol, 160, ["#7a5a2a", "#a0522d", "#6b8e23", "#c97b2f"], 0, [0.8, 1.5]);
    }
    if (lugar === "praia") { const concha = new THREE.SphereGeometry(0.05, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2); lote(concha, 60, ["#ffffff", "#ffc8dd", "#f6d6b3", "#bde0fe"], 0, [0.6, 1.3], 0.5, 0.4); }
    return l;
  }, [lugar, neve, livre]);
  return <>{malhas.map((m, i) => <primitive key={i} object={m} />)}</>;
};

/** Junta geometrias simples (mesmo tipo de atributo) numa só, para instanciar peças de várias partes. */
function mergeSimples(gs: THREE.BufferGeometry[]) {
  const pos: number[] = [], nor: number[] = [];
  for (const g0 of gs) { const g = g0.index ? g0.toNonIndexed() : g0; const p = g.attributes.position.array as ArrayLike<number>, n = g.attributes.normal.array as ArrayLike<number>; for (let i = 0; i < p.length; i++) { pos.push(p[i]); nor.push(n[i]); } }
  const out = new THREE.BufferGeometry(); out.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); return out;
}

/** Tudo junto, conforme o lugar e a hora. */
export const AmbienteVivo: React.FC<{ lugar: string; hora: string; est: string; t: number; noite: boolean; neve: boolean; solDir: V3; livre: (x: number, z: number) => boolean; lago?: V3 }> = ({ lugar, hora, est, t, noite, neve, solDir, livre, lago }) => {
  const verde = ["campo", "floresta", "castelo", "escola", "montanha"].includes(lugar) && !neve;
  const dia = !noite && hora !== "anoitecer";
  return <>
    {dia && lugar !== "espaco" && <SombrasDeNuvem t={t} forca={hora === "dia" ? 0.5 : 0.3} />}
    {dia && verde && <Polen t={t} />}
    {false && dia && lugar === "floresta" && <RaiosDeSol t={t} dir={solDir} />}
    {dia && verde && (est === "primavera" || est === "verao") && <Abelhas t={t} />}
    {dia && lago && !neve && <Libelulas t={t} centro={lago} />}
    {dia && (lugar === "campo" || lugar === "floresta") && !neve && <Coelhos t={t} />}
    {dia && (lugar === "campo" || lugar === "escola") && <PassarinhosPousados t={t} z={-5.76} xs={[-6.5, -3.9, 4.6, 7.2]} />}
    <ChaoRico lugar={lugar} neve={neve} livre={livre} />
  </>;
};
