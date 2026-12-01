// Hospital (cenário interno): corredor e enfermaria, no mesmo acabamento do mundo rico (materiais com relevo,
// luz de painel no teto, piso encerado que reflete). Tem "modo UV" (luz negra): a luz vira roxa e o gel
// fluorescente aparece verde e brilhante na maçaneta e em marcas de mão pelas paredes.
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { texturaRica } from "./texturas";
import { ArbustoFolhas } from "./arvoreCartoon";
import { aleatorio } from "./tempo";

const caixa = new Map<string, THREE.BufferGeometry>();
const rbox = (w: number, h: number, d: number, r = 0.03) => { const k = [w, h, d, r].join("|"); if (!caixa.has(k)) caixa.set(k, new RoundedBoxGeometry(w, h, d, 3, r)); return caixa.get(k)!; };
const M = (cor: string, rug = 0.6, met = 0) => <meshStandardMaterial color={cor} roughness={rug} metalness={met} />;
const verde = (k: number) => <meshStandardMaterial color="#8dff5a" emissive="#4dff22" emissiveIntensity={0.12 + k * 2.2} roughness={0.25} transparent opacity={0.25 + k * 0.75} depthWrite={false} />;

function placa(texto: string, fundo: string, cor: string, w = 512, h = 256, tam = 64) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d")!;
  g.fillStyle = fundo; g.fillRect(0, 0, w, h); g.fillStyle = cor; g.font = `bold ${tam}px sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
  const linhas = texto.split("\n"); linhas.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (linhas.length - 1) / 2) * tam * 1.1));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
let texPiso: THREE.CanvasTexture | null = null;
function piso() { // ladrilho vinílico claro com faixa
  if (texPiso) return texPiso;
  const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d")!; const r = aleatorio(3);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const k = 0.93 + r() * 0.07; g.fillStyle = `rgb(${Math.round(214 * k)},${Math.round(222 * k)},${Math.round(218 * k)})`; g.fillRect(x * 64, y * 64, 64, 64); }
  g.strokeStyle = "rgba(120,130,130,0.5)"; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 256); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(256, i * 64); g.stroke(); }
  texPiso = new THREE.CanvasTexture(c); texPiso.colorSpace = THREE.SRGBColorSpace; texPiso.wrapS = texPiso.wrapT = THREE.RepeatWrapping; texPiso.repeat.set(3, 16); return texPiso;
}

/** maçaneta de alavanca (latão) com ou sem gel; `uv` faz o gel acender */
export const Macaneta: React.FC<{ gel?: number; uv?: number; escala?: number }> = ({ gel = 0, uv = 0, escala = 1 }) => <group scale={escala}>
  <mesh castShadow><boxGeometry args={[0.07, 0.22, 0.02]} /><meshStandardMaterial color="#b8923f" roughness={0.25} metalness={0.9} /></mesh>
  <mesh position={[0, 0.02, 0.04]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.022, 0.026, 0.07, 14]} /><meshStandardMaterial color="#c9a24a" roughness={0.2} metalness={0.95} /></mesh>
  <mesh position={[0.07, 0.02, 0.075]} rotation={[0, 0, Math.PI / 2]} castShadow><capsuleGeometry args={[0.02, 0.14, 6, 12]} /><meshStandardMaterial color="#d4ad55" roughness={0.18} metalness={0.95} /></mesh>
  {gel > 0 && <group>{[0, 0.04, 0.08, 0.12].map((xx, i) => <mesh key={i} position={[0.02 + xx * gel, 0.025 + Math.sin(i * 2) * 0.005, 0.078]} scale={[0.035, 0.026, 0.026]}><sphereGeometry args={[1, 12, 8]} />{verde(uv)}</mesh>)}</group>}
</group>;

const Porta: React.FC<{ cor?: string; numero?: string; gel?: number; uv?: number }> = ({ cor = "#a8774a", numero, gel = 0, uv = 0 }) => {
  const madeira = useMemo(() => texturaRica("tabua", cor, [1, 3], 1.2, 256), [cor]);
  const num = useMemo(() => (numero ? placa(numero, "#ffffff", "#1d4e89", 256, 128, 80) : null), [numero]);
  return <group>
    <mesh position={[0, 1.05, -0.02]} receiveShadow><boxGeometry args={[1.12, 2.2, 0.06]} />{M("#e8e2d6", 0.5)}</mesh>
    <mesh position={[0, 1.02, 0.02]} castShadow receiveShadow geometry={rbox(0.96, 2.04, 0.06, 0.02)}><meshStandardMaterial {...madeira} roughness={0.55} /></mesh>
    <mesh position={[0, 1.55, 0.056]}><boxGeometry args={[0.34, 0.46, 0.01]} /><meshStandardMaterial color="#bfe0ee" roughness={0.05} metalness={0.2} /></mesh>
    <group position={[-0.36, 1.0, 0.05]}><Macaneta gel={gel} uv={uv} /></group>
    {num && <mesh position={[0, 2.28, 0.03]}><planeGeometry args={[0.36, 0.18]} /><meshStandardMaterial map={num} roughness={0.4} /></mesh>}
  </group>;
};

/** marcas de mão (gel) — só aparecem com luz negra */
const MaoUV: React.FC<{ uv: number; esc?: number }> = ({ uv, esc = 1 }) => uv <= 0 ? null : <group scale={esc}>
  <mesh scale={[0.06, 0.07, 0.005]}><sphereGeometry args={[1, 12, 8]} />{verde(uv)}</mesh>
  {[-0.045, -0.015, 0.015, 0.045].map((xx, i) => <mesh key={i} position={[xx, 0.085 + (i === 1 || i === 2 ? 0.015 : 0), 0]} scale={[0.014, 0.04, 0.005]}><sphereGeometry args={[1, 8, 6]} />{verde(uv)}</mesh>)}
  <mesh position={[0.075, 0.01, 0]} rotation={[0, 0, -0.7]} scale={[0.014, 0.035, 0.005]}><sphereGeometry args={[1, 8, 6]} />{verde(uv)}</mesh>
</group>;

/** Luzes do interior: painéis do teto e luz de preenchimento; com `uv` tudo vira luz negra roxa */
export const LuzInterior: React.FC<{ uv: number; comp?: number }> = ({ uv, comp = 16 }) => {
  const cor = new THREE.Color("#fff4e2").lerp(new THREE.Color("#6a2cff"), uv), forca = 1 - uv * 0.55;
  return <>
    <hemisphereLight args={[new THREE.Color("#eaf2ff").lerp(new THREE.Color("#3b1aa8"), uv), new THREE.Color("#b9a88f").lerp(new THREE.Color("#1a0d40"), uv), 0.32 * forca]} />
    <directionalLight position={[0.8, 3.0, 1.5]} intensity={1.05 * forca} color={cor} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-4} shadow-camera-right={4} shadow-camera-top={4} shadow-camera-bottom={-4} shadow-bias={-0.0004} />
    {Array.from({ length: Math.ceil(comp / 4) }, (_, i) => <pointLight key={i} position={[0, 2.7, 1 - i * 4]} intensity={(uv ? 1.4 : 1.6) * forca + uv * 1.2} distance={6} decay={1.8} color={cor} />)}
  </>;
};

/** Corredor de hospital ao longo de -z (paredes em x = ±1.8). Porta principal na parede esquerda em z = -1. */
export const Corredor: React.FC<{ uv?: number; gel?: number; interruptor?: boolean; t: number }> = ({ uv = 0, gel = 0, interruptor = false, t }) => {
  const parede = useMemo(() => texturaRica("reboco", "#efe6d2", [4, 2], 0.6, 256), []);
  const barrado = useMemo(() => texturaRica("reboco", "#3aa39a", [4, 1], 0.5, 256), []);
  const sinal = useMemo(() => placa("HIGIENIZE\nAS MÃOS", "#2f9e5a", "#ffffff", 512, 320, 72), []);
  const leitos = useMemo(() => placa("LEITOS 01–12  →", "#1d4e89", "#ffffff", 512, 128, 56), []);
  const W = 1.8, L = 22, z0 = 4;
  const corUV = (c: string) => "#" + new THREE.Color(c).lerp(new THREE.Color("#5b3bd6"), uv * 0.5).getHexString();
  return <group>
    {/* piso encerado */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, z0 - L / 2]} receiveShadow><planeGeometry args={[W * 2, L]} /><meshStandardMaterial map={piso()} roughness={0.18} metalness={0.05} envMapIntensity={1.2} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, z0 - L / 2]}><planeGeometry args={[0.18, L]} />{M("#3aa39a", 0.3)}</mesh>
    {/* paredes: barrado verde-água, corrimão de madeira, parte de cima creme */}
    {[-1, 1].map((s) => <group key={s} position={[s * W, 0, z0 - L / 2]} rotation={[0, -s * Math.PI / 2, 0]}>
      <mesh position={[0, 1.95, 0]} receiveShadow><planeGeometry args={[L, 2.1]} /><meshStandardMaterial {...parede} color={corUV("#ffffff")} roughness={0.85} /></mesh>
      <mesh position={[0, 0.45, 0]} receiveShadow><planeGeometry args={[L, 0.9]} /><meshStandardMaterial {...barrado} color={corUV("#ffffff")} roughness={0.6} /></mesh>
      <mesh position={[0, 0.92, 0.04]} castShadow><boxGeometry args={[L, 0.08, 0.06]} />{M("#b07a45", 0.45)}</mesh>
      <mesh position={[0, 0.05, 0.01]}><boxGeometry args={[L, 0.1, 0.02]} />{M("#2f7f78", 0.4)}</mesh>
    </group>)}
    {/* teto com painéis de luz */}
    <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 3, z0 - L / 2]}><planeGeometry args={[W * 2, L]} />{M("#f4f1ea", 0.9)}</mesh>
    {Array.from({ length: 6 }, (_, i) => <mesh key={i} position={[0, 2.99, 1 - i * 3.6]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[1.2, 0.5]} /><meshStandardMaterial color="#ffffff" emissive={uv ? "#7a4dff" : "#fff6e6"} emissiveIntensity={uv ? 1.2 : 2.2} /></mesh>)}
    {/* portas */}
    <group position={[-W + 0.01, 0, -1]} rotation={[0, Math.PI / 2, 0]}><Porta numero="07" gel={gel} uv={uv} /></group>
    {[[1, -4.5, "#5b8bc9", "08"], [-1, -7.5, "#c96a5b", "09"], [1, -10.5, "#8e6cc9", "10"], [-1, -13.5, "#5bc9a0", "11"]].map(([s, z, c, n]) => <group key={n as string} position={[(s as number) * (W - 0.01), 0, z as number]} rotation={[0, -(s as number) * Math.PI / 2, 0]}><Porta cor={c as string} numero={n as string} /></group>)}
    {/* placa "higienize as mãos", dispenser de álcool, vaso de planta, interruptor */}
    <mesh position={[-W + 0.02, 1.7, 0.2]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[0.55, 0.34]} /><meshStandardMaterial map={sinal} roughness={0.4} /></mesh>
    <group position={[-W + 0.06, 1.1, 0.25]} rotation={[0, Math.PI / 2, 0]}><mesh geometry={rbox(0.16, 0.24, 0.09, 0.03)}>{M("#f4f6f8", 0.3)}</mesh><mesh position={[0, 0.03, 0.047]}><planeGeometry args={[0.1, 0.08]} />{M("#2f9e5a", 0.4)}</mesh><mesh position={[0, -0.1, 0.03]}>{M("#9aa0a8", 0.3)}<boxGeometry args={[0.05, 0.03, 0.04]} /></mesh></group>
    <group position={[-W + 0.35, 0, 0.75]}><mesh position={[0, 0.2, 0]} castShadow><cylinderGeometry args={[0.2, 0.15, 0.4, 18]} />{M("#c96a3b", 0.7)}</mesh><group position={[0, 0.36, 0]} scale={0.75}><ArbustoFolhas cor="#3f9a45" semente={7} detalhe={0} /></group></group>
    <mesh position={[0, 2.55, -2.2]}><planeGeometry args={[1.1, 0.27]} /><meshStandardMaterial map={leitos} roughness={0.4} /></mesh>
    <group position={[W - 0.02, 1.2, 0.4]} rotation={[0, -Math.PI / 2, 0]}>
      <mesh geometry={rbox(0.12, 0.18, 0.02, 0.01)}>{M("#f4f6f8", 0.3)}</mesh>
      <mesh position={[0, 0, 0.018]} rotation={[interruptor ? -0.35 : 0.35, 0, 0]}><boxGeometry args={[0.04, 0.07, 0.03]} />{M("#e8e8e8", 0.3)}</mesh>
    </group>
    {/* marcas de mão com gel pelas paredes e pela porta (luz negra) */}
    {[[-W + 0.015, 1.15, -0.55, 1], [-W + 0.015, 1.35, -1.4, 1], [W - 0.015, 1.05, -2.6, -1], [-W + 0.015, 0.95, -3.4, 1], [W - 0.015, 1.4, -1.0, -1], [W - 0.015, 1.25, 0.6, -1]].map(([x, y, z, s], i) => <group key={i} position={[x, y, z]} rotation={[0, (s as number) * Math.PI / 2, (i % 3 - 1) * 0.4]}><MaoUV uv={uv} esc={1.3} /></group>)}
    {uv > 0 && Array.from({ length: 26 }, (_, i) => { const r = aleatorio(i + 40); return <mesh key={"p" + i} position={[(r() - 0.5) * 3.2, 0.003, 1 - r() * 6]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.04 + r() * 0.05, 0.03 + r() * 0.04, 1]}><circleGeometry args={[1, 10]} />{verde(uv * 0.8)}</mesh>; })}
    {/* poeira no ar da luz do teto */}
    {Array.from({ length: 30 }, (_, i) => { const r = aleatorio(i * 3 + 1); return <mesh key={"d" + i} position={[(r() - 0.5) * 3, 0.6 + ((r() * 2 + t * 0.05) % 2.2), 1 - r() * 6]}><sphereGeometry args={[0.008, 6, 4]} /><meshBasicMaterial color={uv ? "#b9a0ff" : "#fff6e0"} transparent opacity={0.5} /></mesh>; })}
  </group>;
};

/** Monitor cardíaco com a linha do batimento correndo */
const Monitor: React.FC<{ t: number }> = ({ t }) => {
  const c = useMemo(() => { const cv = document.createElement("canvas"); cv.width = 256; cv.height = 160; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; return { cv, tex }; }, []);
  const g = c.cv.getContext("2d")!; g.fillStyle = "#0b1a17"; g.fillRect(0, 0, 256, 160); g.strokeStyle = "#39ff7a"; g.lineWidth = 4; g.beginPath();
  for (let x = 0; x < 256; x++) { const fase = ((x / 256) * 3 + t * 1.2) % 1; const y = 80 - (fase > 0.4 && fase < 0.44 ? 55 : fase > 0.44 && fase < 0.48 ? -30 : Math.sin(fase * 30) * 3); if (x === 0) g.moveTo(x, y); else g.lineTo(x, y); }
  g.stroke(); g.fillStyle = "#39ff7a"; g.font = "bold 34px sans-serif"; g.fillText("72", 190, 40); c.tex.needsUpdate = true;
  return <group><mesh geometry={rbox(0.5, 0.34, 0.12, 0.03)}>{M("#d9dde2", 0.4)}</mesh><mesh position={[0, 0, 0.062]}><planeGeometry args={[0.42, 0.26]} /><meshStandardMaterial map={c.tex} emissive="#ffffff" emissiveMap={c.tex} emissiveIntensity={0.9} /></mesh></group>;
};
const Leito: React.FC<{ cor?: string }> = ({ cor = "#5b8bc9" }) => <group>
  <mesh position={[0, 0.55, 0]} castShadow receiveShadow geometry={rbox(0.95, 0.16, 2.0, 0.06)}>{M("#f4f6f8", 0.6)}</mesh>
  <mesh position={[0, 0.66, 0.15]} castShadow geometry={rbox(0.97, 0.08, 1.5, 0.04)}>{M(cor, 0.85)}</mesh>
  <mesh position={[0, 0.68, -0.78]} castShadow geometry={rbox(0.6, 0.1, 0.32, 0.05)}>{M("#ffffff", 0.8)}</mesh>
  {[-0.95, 0.95].map((z) => <mesh key={z} position={[0, 0.75, z]} castShadow geometry={rbox(1.0, 0.55, 0.05, 0.02)}>{M("#c9d3dc", 0.35, 0.3)}</mesh>)}
  {[[-0.42, -0.9], [0.42, -0.9], [-0.42, 0.9], [0.42, 0.9]].map(([x, z], i) => <mesh key={i} position={[x, 0.24, z]}><cylinderGeometry args={[0.025, 0.025, 0.48, 8]} />{M("#9aa0a8", 0.3, 0.6)}</mesh>)}
  {[-1, 1].map((s) => <mesh key={"g" + s} position={[s * 0.5, 0.75, 0.1]} castShadow><boxGeometry args={[0.03, 0.04, 1.1]} />{M("#c9d3dc", 0.3, 0.5)}</mesh>)}
</group>;

/** Enfermaria: leitos com monitor e suporte de soro, cortina, piso de madeira, placa do leito */
export const Enfermaria: React.FC<{ t: number }> = ({ t }) => {
  const madeira = useMemo(() => texturaRica("tabua", "#b98a5a", [6, 10], 1.2, 512), []);
  const parede = useMemo(() => texturaRica("reboco", "#e4efe9", [5, 2], 0.6, 256), []);
  const leito07 = useMemo(() => placa("LEITO 07", "#1d4e89", "#ffffff", 384, 128, 64), []);
  return <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -2]} receiveShadow><planeGeometry args={[12, 12]} /><meshStandardMaterial {...madeira} roughness={0.35} envMapIntensity={1.1} /></mesh>
    <mesh position={[0, 1.6, -4.2]} receiveShadow><planeGeometry args={[12, 3.2]} /><meshStandardMaterial {...parede} roughness={0.85} /></mesh>
    <mesh position={[0, 0.45, -4.18]}><planeGeometry args={[12, 0.9]} />{M("#7fbfb4", 0.6)}</mesh>
    {[-2.6, 0, 2.6].map((x, i) => <group key={i} position={[x, 0, -3.0]}>
      <Leito cor={["#5b8bc9", "#7fbfb4", "#c9a25b"][i]} />
      <group position={[0.75, 1.45, -0.9]}><Monitor t={t + i} /></group>
      <mesh position={[0.75, 0.6, -0.9]}><cylinderGeometry args={[0.02, 0.02, 1.2, 8]} />{M("#9aa0a8", 0.3, 0.6)}</mesh>
      <group position={[-0.65, 0, -0.5]}><mesh position={[0, 0.9, 0]}><cylinderGeometry args={[0.015, 0.015, 1.8, 6]} />{M("#c9d3dc", 0.3, 0.6)}</mesh><mesh position={[0, 1.75, 0]} geometry={rbox(0.12, 0.2, 0.05, 0.03)}><meshStandardMaterial color="#d8f0ff" transparent opacity={0.7} roughness={0.1} /></mesh></group>
      {i === 1 && <mesh position={[0, 2.35, -1.15]}><planeGeometry args={[0.7, 0.23]} /><meshStandardMaterial map={leito07} roughness={0.4} /></mesh>}
    </group>)}
    {/* cortinas entre os leitos */}
    {[-1.3, 1.3].map((x) => <group key={x} position={[x, 0, -2.6]}>{Array.from({ length: 7 }, (_, i) => <mesh key={i} position={[0, 1.25, -1.1 + i * 0.32]} rotation={[0, Math.PI / 2, 0]}><cylinderGeometry args={[0.07, 0.07, 1.9, 10, 1, true, 0, Math.PI]} /><meshStandardMaterial color="#9fd3c7" roughness={0.85} side={THREE.DoubleSide} /></mesh>)}</group>)}
    {/* dispenser de álcool na parede do fundo */}
    <group position={[-1.3, 1.2, -4.15]}><mesh geometry={rbox(0.18, 0.26, 0.1, 0.03)}>{M("#f4f6f8", 0.3)}</mesh><mesh position={[0, 0.03, 0.052]}><planeGeometry args={[0.11, 0.09]} />{M("#2f9e5a", 0.4)}</mesh></group>
    <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 3.2, -2]}><planeGeometry args={[12, 12]} />{M("#f4f1ea", 0.9)}</mesh>
    {[-2, 2].map((x) => <mesh key={x} position={[x, 3.19, -1.5]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[1.2, 0.5]} /><meshStandardMaterial color="#ffffff" emissive="#fff6e6" emissiveIntensity={2.2} /></mesh>)}
  </group>;
};
