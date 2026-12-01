// Kit de mundo do motor: chão, peças de cenário e objetos-destaque. Uma peça só, três peles:
//  papel   -> cartões de cartolina (silhuetas finas) que levantam numa dobradiça, sombra macia
//  3d      -> formas de brinquedo arredondadas, sombreado em tons, entram com quique
//  hibrido -> 3D com contorno de nanquim (casca invertida), entram caindo
import React, { createContext, useContext, useMemo } from "react";
import * as THREE from "three";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { PELES, type Pele } from "./estilos";
import type { Estilo, Lugar, Objeto } from "./tipos";
import { aleatorio, entrada } from "./tempo";
import { Arvore3D, Casa3D, Predio3D, Montanha3D, Pedra3D, Nuvem3D } from "./mundo3d";
import { objetoPapel } from "./papelMundo";
import { useThree } from "@react-three/fiber";
import { temObjetoCat } from "./objetosCatalogo";
import { Objeto3DCat } from "./objetosDesenho";

export type Ctx = { estilo: Estilo; pele: Pele };
export const EstiloCtx = createContext<Ctx>({ estilo: "3d", pele: PELES["3d"] });
export const useEstilo = () => useContext(EstiloCtx);

// ---------------------------------------------------------------- materiais
let gradiente: THREE.DataTexture | null = null;
function tons() {
  if (gradiente) return gradiente;
  const d = new Uint8Array([90, 90, 90, 255, 175, 175, 175, 255, 255, 255, 255, 255]);
  gradiente = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat);
  gradiente.minFilter = gradiente.magFilter = THREE.NearestFilter; gradiente.needsUpdate = true;
  return gradiente;
}
// fibra do papel: ruído fino usado como relevo (a cartolina deixa de parecer plástico)
let fibraTx: THREE.CanvasTexture | null = null;
export function fibra() {
  if (fibraTx) return fibraTx;
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const g = c.getContext("2d")!; g.fillStyle = "#808080"; g.fillRect(0, 0, 256, 256);
  const r = aleatorio(5);
  for (let i = 0; i < 9000; i++) { const v = 100 + Math.floor(r() * 56); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(r() * 256, r() * 256, 1 + r() * 2.5, 1); }
  for (let i = 0; i < 120; i++) { g.strokeStyle = `rgba(${r() > 0.5 ? 255 : 0},${r() > 0.5 ? 255 : 0},${r() > 0.5 ? 255 : 0},0.08)`; g.beginPath(); const x = r() * 256, y = r() * 256; g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 30, y + (r() - 0.5) * 8); g.stroke(); }
  fibraTx = new THREE.CanvasTexture(c); fibraTx.wrapS = fibraTx.wrapT = THREE.RepeatWrapping; fibraTx.repeat.set(3, 3);
  return fibraTx;
}

export const Mat: React.FC<{ cor: string; emissivo?: string; lado?: THREE.Side; plano?: boolean; brilho?: number }> = ({ cor, emissivo, lado, plano, brilho }) => {
  const { pele } = useEstilo();
  if (pele.material === "papel")
    return <meshStandardMaterial color={cor} roughness={0.95} metalness={0} flatShading={!plano} bumpMap={fibra()} bumpScale={0.9} envMapIntensity={0.35} emissive={emissivo || "#000"} emissiveIntensity={emissivo ? 0.6 : 0} side={lado} />;
  if (pele.material === "pbr")
    return <meshStandardMaterial color={cor} roughness={brilho != null ? 1 - brilho : 0.62} metalness={0} envMapIntensity={0.9} emissive={emissivo || "#000"} emissiveIntensity={emissivo ? 0.9 : 0} side={lado} />;
  return <meshToonMaterial color={cor} gradientMap={tons()} emissive={emissivo || "#000"} emissiveIntensity={emissivo ? 0.5 : 0} side={lado} />;
};

/** Malha com contorno de nanquim quando a pele pede (casca invertida, só o verso, um pouco maior). */
export const Solido: React.FC<{ geo: React.ReactElement; cor: string; pos?: [number, number, number]; rot?: [number, number, number]; esc?: number | [number, number, number]; emissivo?: string; sombra?: boolean }> = ({ geo, cor, pos, rot, esc, emissivo, sombra = true }) => {
  const { pele } = useEstilo();
  const e = typeof esc === "number" ? [esc, esc, esc] as [number, number, number] : esc;
  return (
    <group position={pos} rotation={rot} scale={e}>
      <mesh castShadow={sombra} receiveShadow>{geo}<Mat cor={cor} emissivo={emissivo} /></mesh>
      {pele.contorno > 0 && (
        <mesh scale={1 + pele.contorno * 2.2}>{geo}<meshBasicMaterial color={pele.corContorno} side={THREE.BackSide} /></mesh>
      )}
    </group>
  );
};

/** Cartão de cartolina com a silhueta da forma (papel): frente colorida e uma borda branca de corte. */
export const Cartao: React.FC<{ forma: THREE.Shape; cor: string; pos?: [number, number, number]; rot?: [number, number, number]; esc?: number; espessura?: number }> = ({ forma, cor, pos, rot, esc = 1, espessura = 0.035 }) => {
  const geo = useMemo(() => new THREE.ExtrudeGeometry(forma, { depth: espessura, bevelEnabled: false, curveSegments: 18 }), [forma, espessura]);
  const borda = useMemo(() => {
    const g = new THREE.ExtrudeGeometry(forma, { depth: espessura * 0.6, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.035, bevelSegments: 1, curveSegments: 18 });
    return g;
  }, [forma, espessura]);
  return (
    <group position={pos} rotation={rot} scale={esc}>
      <mesh geometry={borda} position={[0, 0, -0.012]} castShadow receiveShadow><meshStandardMaterial color="#fbf6ea" roughness={1} /></mesh>
      <mesh geometry={geo} castShadow receiveShadow><Mat cor={cor} plano /></mesh>
    </group>
  );
};

// ---------------------------------------------------------------- entrada das peças
/** Envolve uma peça e a faz "nascer" no jeito da pele: dobradiça (papel), quique (3D) ou queda (híbrido). */
export const Peca: React.FC<{ x?: number; y?: number; z?: number; giro?: number; escala?: number; atraso?: number; children: React.ReactNode }> = ({ x = 0, y = 0, z = 0, giro = 0, escala = 1, atraso = 0, children }) => {
  const frame = useCurrentFrame(); const { fps } = useVideoConfig();
  const { pele } = useEstilo();
  const k = entrada(frame, fps, atraso);
  if (pele.entrada === "dobradica") {
    // deitada para trás no papel e levanta na dobradiça da base, passando um pouquinho e voltando
    const ang = -(1 - k) * Math.PI / 2;
    return <group position={[x, y, z]} rotation={[0, giro, 0]} scale={escala}><group rotation={[ang, 0, 0]}>{children}</group></group>;
  }
  if (pele.entrada === "queda") {
    const alt = (1 - Math.min(1, k)) * 6;
    const amassa = k > 0.9 ? 1 + (k - 1) * 0.8 : 1;
    return <group position={[x, y + alt, z]} rotation={[0, giro, 0]} scale={[escala * (2 - amassa), escala * amassa, escala * (2 - amassa)]}>{children}</group>;
  }
  const s = Math.max(0.0001, k) * escala;
  return <group position={[x, y, z]} rotation={[0, giro, 0]} scale={s}>{children}</group>;
};

// ---------------------------------------------------------------- formas (silhuetas para o papel)
const F = {
  arvore: () => { const s = new THREE.Shape(); s.moveTo(-0.12, 0); s.lineTo(-0.12, 0.6); s.bezierCurveTo(-0.9, 0.5, -0.8, 1.6, -0.3, 1.7); s.bezierCurveTo(-0.4, 2.4, 0.4, 2.5, 0.35, 1.8); s.bezierCurveTo(0.95, 1.6, 0.85, 0.55, 0.12, 0.6); s.lineTo(0.12, 0); s.closePath(); return s; },
  pinheiro: () => { const s = new THREE.Shape(); s.moveTo(-0.1, 0); s.lineTo(-0.1, 0.35); s.lineTo(-0.75, 0.35); s.lineTo(-0.3, 1.0); s.lineTo(-0.6, 1.0); s.lineTo(-0.2, 1.6); s.lineTo(-0.42, 1.6); s.lineTo(0, 2.3); s.lineTo(0.42, 1.6); s.lineTo(0.2, 1.6); s.lineTo(0.6, 1.0); s.lineTo(0.3, 1.0); s.lineTo(0.75, 0.35); s.lineTo(0.1, 0.35); s.lineTo(0.1, 0); s.closePath(); return s; },
  montanha: () => { const s = new THREE.Shape(); s.moveTo(-3, 0); s.lineTo(-1.1, 2.4); s.lineTo(-0.6, 1.9); s.lineTo(0, 3.2); s.lineTo(1.2, 1.6); s.lineTo(1.7, 2.0); s.lineTo(3, 0); s.closePath(); return s; },
  neve: () => { const s = new THREE.Shape(); s.moveTo(-0.62, 2.35); s.lineTo(0, 3.2); s.lineTo(0.55, 2.47); s.lineTo(0.3, 2.3); s.lineTo(0.05, 2.55); s.lineTo(-0.25, 2.25); s.closePath(); return s; },
  nuvem: () => { const s = new THREE.Shape(); s.moveTo(-1.2, 0); s.bezierCurveTo(-1.6, 0, -1.6, 0.6, -1.0, 0.6); s.bezierCurveTo(-0.9, 1.2, -0.1, 1.2, 0, 0.8); s.bezierCurveTo(0.3, 1.3, 1.1, 1.1, 1.0, 0.55); s.bezierCurveTo(1.6, 0.6, 1.6, 0, 1.2, 0); s.closePath(); return s; },
  casa: () => { const s = new THREE.Shape(); s.moveTo(-0.8, 0); s.lineTo(-0.8, 1.0); s.lineTo(-0.95, 1.0); s.lineTo(0, 1.8); s.lineTo(0.95, 1.0); s.lineTo(0.8, 1.0); s.lineTo(0.8, 0); s.closePath(); return s; },
  telhado: () => { const s = new THREE.Shape(); s.moveTo(-1.0, 0.98); s.lineTo(0, 1.85); s.lineTo(1.0, 0.98); s.lineTo(0.8, 0.98); s.lineTo(0, 1.6); s.lineTo(-0.8, 0.98); s.closePath(); return s; },
  porta: () => { const s = new THREE.Shape(); s.moveTo(-0.18, 0); s.lineTo(-0.18, 0.5); s.absarc(0, 0.5, 0.18, Math.PI, 0, true); s.lineTo(0.18, 0); s.closePath(); return s; },
  retangulo: (w: number, h: number) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(-w / 2, h); s.lineTo(w / 2, h); s.lineTo(w / 2, 0); s.closePath(); return s; },
  estrela: (r = 0.5, r2 = 0.22) => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i * Math.PI) / 5; const rr = i % 2 ? r2 : r; const p = [Math.cos(a) * rr, Math.sin(a) * rr]; if (i) s.lineTo(p[0], p[1]); else s.moveTo(p[0], p[1]); } s.closePath(); return s; },
  coracao: () => { const s = new THREE.Shape(); s.moveTo(0, -0.45); s.bezierCurveTo(-0.6, -0.05, -0.55, 0.45, -0.25, 0.45); s.bezierCurveTo(-0.08, 0.45, 0, 0.3, 0, 0.22); s.bezierCurveTo(0, 0.3, 0.08, 0.45, 0.25, 0.45); s.bezierCurveTo(0.55, 0.45, 0.6, -0.05, 0, -0.45); return s; },
  cacto: () => { const s = new THREE.Shape(); s.moveTo(-0.15, 0); s.lineTo(-0.15, 0.6); s.lineTo(-0.45, 0.6); s.lineTo(-0.45, 1.1); s.lineTo(-0.3, 1.1); s.lineTo(-0.3, 0.75); s.lineTo(-0.15, 0.75); s.lineTo(-0.15, 1.5); s.absarc(0, 1.5, 0.15, Math.PI, 0, true); s.lineTo(0.15, 0.9); s.lineTo(0.3, 0.9); s.lineTo(0.3, 1.25); s.lineTo(0.45, 1.25); s.lineTo(0.45, 0.75); s.lineTo(0.15, 0.75); s.lineTo(0.15, 0); s.closePath(); return s; },
  palmeira: () => { const s = new THREE.Shape(); s.moveTo(-0.08, 0); s.quadraticCurveTo(0.1, 1.0, 0.0, 1.9); for (let i = 0; i < 5; i++) { const a = -0.3 + i * 0.75; s.quadraticCurveTo(Math.cos(a) * 0.9, 1.9 + Math.sin(a) * 0.9 + 0.3, Math.cos(a) * 1.1, 1.9 + Math.sin(a) * 0.5 - 0.3); s.quadraticCurveTo(Math.cos(a) * 0.5, 1.9 + Math.sin(a) * 0.3, 0, 1.9); } s.quadraticCurveTo(0.2, 1.0, 0.08, 0); s.closePath(); return s; },
};
const formasCache = new Map<string, THREE.Shape>();
export function forma(nome: keyof typeof F, ...args: number[]): THREE.Shape {
  const k = nome + args.join(",");
  if (!formasCache.has(k)) formasCache.set(k, (F[nome] as (...a: number[]) => THREE.Shape)(...args));
  return formasCache.get(k)!;
}

// ---------------------------------------------------------------- peças de cenário
type P = { cor?: string; s?: number };
export const Arvore: React.FC<P & { pinheiro?: boolean }> = ({ cor = "#5fae54", pinheiro }) => {
  const { pele } = useEstilo();
  if (pele.material === "papel") return <><Cartao forma={forma(pinheiro ? "pinheiro" : "arvore")} cor={cor} /><Cartao forma={forma(pinheiro ? "pinheiro" : "arvore")} cor={misturarCor(cor, 0.85)} rot={[0, Math.PI / 2, 0]} /></>;
  return (
    <group>
      <Solido geo={<cylinderGeometry args={[0.1, 0.14, 0.8, 8]} />} cor="#8a5a3b" pos={[0, 0.4, 0]} />
      {pinheiro ? [0, 1, 2].map((i) => <Solido key={i} geo={<coneGeometry args={[0.75 - i * 0.18, 0.9, 8]} />} cor={cor} pos={[0, 0.95 + i * 0.45, 0]} />)
        : <><Solido geo={<icosahedronGeometry args={[0.7, 1]} />} cor={cor} pos={[0, 1.35, 0]} /><Solido geo={<icosahedronGeometry args={[0.45, 1]} />} cor={misturarCor(cor, 1.12)} pos={[0.35, 1.75, 0.1]} /></>}
    </group>
  );
};
export const Casa: React.FC<P & { telhado?: string }> = ({ cor = "#ffd6a5", telhado = "#e05d5d" }) => {
  const { pele } = useEstilo();
  if (pele.material === "papel") return <><Cartao forma={forma("casa")} cor={cor} /><Cartao forma={forma("telhado")} cor={telhado} pos={[0, 0, 0.04]} /><Cartao forma={forma("porta")} cor="#7a4b2e" pos={[0, 0, 0.05]} /><Cartao forma={forma("retangulo", 0.3, 0.28)} cor="#bfe3ff" pos={[0.45, 0.45, 0.05]} /><Cartao forma={forma("retangulo", 0.3, 0.28)} cor="#bfe3ff" pos={[-0.45, 0.45, 0.05]} /></>;
  return (
    <group>
      <Solido geo={<boxGeometry args={[1.6, 1.1, 1.3]} />} cor={cor} pos={[0, 0.55, 0]} />
      <Solido geo={<coneGeometry args={[1.25, 0.8, 4]} />} cor={telhado} pos={[0, 1.5, 0]} rot={[0, Math.PI / 4, 0]} />
      <Solido geo={<boxGeometry args={[0.38, 0.62, 0.05]} />} cor="#7a4b2e" pos={[0, 0.31, 0.66]} />
      <Solido geo={<boxGeometry args={[0.32, 0.3, 0.05]} />} cor="#bfe3ff" pos={[0.48, 0.65, 0.66]} emissivo="#bfe3ff" />
      <Solido geo={<boxGeometry args={[0.32, 0.3, 0.05]} />} cor="#bfe3ff" pos={[-0.48, 0.65, 0.66]} emissivo="#bfe3ff" />
    </group>
  );
};
export const Predio: React.FC<P & { andares?: number }> = ({ cor = "#9bb7d4", andares = 5 }) => {
  const { pele } = useEstilo();
  const h = 0.55 * andares;
  if (pele.material === "papel") return <><Cartao forma={forma("retangulo", 1.2, h)} cor={cor} />{Array.from({ length: andares - 1 }, (_, i) => [-0.3, 0.3].map((x) => <Cartao key={i + "" + x} forma={forma("retangulo", 0.28, 0.24)} cor="#fff3b0" pos={[x, 0.35 + i * 0.55, 0.045]} />))}</>;
  return (
    <group>
      <Solido geo={<boxGeometry args={[1.2, h, 1.1]} />} cor={cor} pos={[0, h / 2, 0]} />
      {Array.from({ length: andares - 1 }, (_, i) => [-0.3, 0.3].map((x) => <mesh key={i + "" + x} position={[x, 0.45 + i * 0.55, 0.56]}><boxGeometry args={[0.28, 0.24, 0.02]} /><meshBasicMaterial color="#fff3b0" /></mesh>))}
    </group>
  );
};
export const Montanha: React.FC<P & { neve?: boolean }> = ({ cor = "#8fa6c8", neve = true }) => {
  const { pele } = useEstilo();
  if (pele.material === "papel") return <><Cartao forma={forma("montanha")} cor={cor} />{neve && <Cartao forma={forma("neve")} cor="#ffffff" pos={[0, 0, 0.04]} />}</>;
  return <group><Solido geo={<coneGeometry args={[2.6, 3.2, 6]} />} cor={cor} pos={[0, 1.6, 0]} />{neve && <Solido geo={<coneGeometry args={[0.95, 1.15, 6]} />} cor="#ffffff" pos={[0, 2.66, 0]} />}</group>;
};
export const Nuvem: React.FC<P> = ({ cor = "#ffffff" }) => {
  const { pele } = useEstilo();
  if (pele.material === "papel") return <Cartao forma={forma("nuvem")} cor={cor} />;
  return <group>{[[-0.6, 0, 0.5], [0, 0.25, 0.7], [0.65, 0, 0.5], [0.25, -0.1, 0.55]].map(([x, y, r], i) => <Solido key={i} geo={<sphereGeometry args={[r, 12, 10]} />} cor={cor} pos={[x, y, 0]} sombra={false} />)}</group>;
};
export const Pedra: React.FC<P> = ({ cor = "#a3a0a8" }) => <Solido geo={<dodecahedronGeometry args={[0.35, 0]} />} cor={cor} pos={[0, 0.2, 0]} esc={[1.2, 0.7, 1]} />;
export const Flor: React.FC<P> = ({ cor = "#ff6fa5" }) => {
  const { pele } = useEstilo();
  if (pele.material === "papel") return <><Cartao forma={forma("retangulo", 0.04, 0.4)} cor="#4f9a45" /><Cartao forma={forma("estrela", 0.16, 0.1)} cor={cor} pos={[0, 0.45, 0.01]} /></>;
  return <group><Solido geo={<cylinderGeometry args={[0.02, 0.02, 0.4, 5]} />} cor="#4f9a45" pos={[0, 0.2, 0]} /><Solido geo={<sphereGeometry args={[0.1, 8, 6]} />} cor={cor} pos={[0, 0.43, 0]} /></group>;
};
export const Palmeira: React.FC<P> = () => {
  const { pele } = useEstilo();
  if (pele.material === "papel") return <Cartao forma={forma("palmeira")} cor="#3f9b5a" />;
  return <group><Solido geo={<cylinderGeometry args={[0.08, 0.14, 2, 7]} />} cor="#a0703f" pos={[0, 1, 0]} rot={[0, 0, 0.08]} />{[0, 1, 2, 3, 4].map((i) => <Solido key={i} geo={<coneGeometry args={[0.22, 1.3, 4]} />} cor="#3fae5a" pos={[Math.cos(i * 1.26) * 0.5, 2.0, Math.sin(i * 1.26) * 0.5]} rot={[Math.sin(i * 1.26) * 1.2, 0, -Math.cos(i * 1.26) * 1.2]} />)}</group>;
};
export const Cacto: React.FC<P> = () => {
  const { pele } = useEstilo();
  if (pele.material === "papel") return <Cartao forma={forma("cacto")} cor="#4f9a54" />;
  return <group><Solido geo={<capsuleGeometry args={[0.16, 1.1, 4, 8]} />} cor="#4f9a54" pos={[0, 0.75, 0]} /><Solido geo={<capsuleGeometry args={[0.1, 0.4, 4, 8]} />} cor="#4f9a54" pos={[-0.32, 0.9, 0]} /><Solido geo={<capsuleGeometry args={[0.1, 0.35, 4, 8]} />} cor="#4f9a54" pos={[0.3, 1.05, 0]} /></group>;
};
export const Castelo: React.FC<P> = ({ cor = "#cfc6dd" }) => {
  const { pele } = useEstilo();
  if (pele.material === "papel") return <>{[-1.1, 1.1].map((x) => <Cartao key={x} forma={forma("retangulo", 0.7, 2.6)} cor={misturarCor(cor, 0.92)} pos={[x, 0, -0.05]} />)}<Cartao forma={forma("retangulo", 1.6, 1.8)} cor={cor} /><Cartao forma={forma("porta")} cor="#6b4a3a" pos={[0, 0, 0.05]} esc={1.6} />{[-1.1, 1.1].map((x) => <Cartao key={"t" + x} forma={forma("estrela", 0.5, 0.5)} cor="#7b5ea7" pos={[x, 2.75, 0]} />)}</>;
  return <group><Solido geo={<boxGeometry args={[1.8, 1.8, 1.2]} />} cor={cor} pos={[0, 0.9, 0]} />{[-1.15, 1.15].map((x) => <group key={x}><Solido geo={<cylinderGeometry args={[0.38, 0.42, 2.6, 10]} />} cor={misturarCor(cor, 0.92)} pos={[x, 1.3, 0]} /><Solido geo={<coneGeometry args={[0.5, 0.8, 10]} />} cor="#7b5ea7" pos={[x, 3.0, 0]} /></group>)}<Solido geo={<boxGeometry args={[0.55, 0.85, 0.05]} />} cor="#6b4a3a" pos={[0, 0.42, 0.61]} /></group>;
};
export const Agua: React.FC<{ cor?: string; largura?: number; profundidade?: number }> = ({ cor = "#4fb3e8", largura = 60, profundidade = 30 }) => {
  const frame = useCurrentFrame();
  const { pele } = useEstilo();
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, -profundidade / 2 - 2]} receiveShadow><planeGeometry args={[largura, profundidade]} /><Mat cor={cor} plano /></mesh>
      {Array.from({ length: 14 }, (_, i) => { const r = aleatorio(i + 3); const x = (r() - 0.5) * 18; const z = -3 - r() * 16; const fase = Math.sin(frame / 12 + i) * 0.25;
        return pele.material === "papel" ? <Cartao key={i} forma={forma("retangulo", 0.9, 0.06)} cor="#e9f7ff" pos={[x + fase, 0.03, z]} rot={[-Math.PI / 2, 0, 0]} /> : <mesh key={i} position={[x + fase, 0.04, z]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.9, 0.06]} /><meshBasicMaterial color="#e9f7ff" /></mesh>; })}
    </group>
  );
};

// ---------------------------------------------------------------- objetos-destaque (o "assunto" da cena)
export const ObjetoDestaque: React.FC<{ qual?: Objeto; giro?: number }> = ({ qual = "estrela", giro = 0 }) => {
  const { pele } = useEstilo();
  if (pele.material === "papel") return <ObjetoPapelR qual={qual} giro={giro} />;
  const papel = (pele.material as string) === "papel";
  const ex = (shape: THREE.Shape, cor: string, d = 0.25) => papel ? <Cartao forma={shape} cor={cor} espessura={0.06} /> : <Solido geo={<extrudeGeometry args={[shape, { depth: d, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 3 }]} />} cor={cor} pos={[0, 0, -d / 2]} />;
  const corpo = (() => {
    switch (qual) {
      case "estrela": return ex(forma("estrela", 0.6, 0.27), "#ffd23f");
      case "coracao": return ex(forma("coracao"), "#ff4d6d");
      case "lampada": return <group><Solido geo={<sphereGeometry args={[0.42, 18, 14]} />} cor="#fff3a3" emissivo="#ffe066" pos={[0, 0.25, 0]} /><Solido geo={<cylinderGeometry args={[0.2, 0.2, 0.32, 12]} />} cor="#9aa3b2" pos={[0, -0.28, 0]} /></group>;
      case "moeda": return <Solido geo={<cylinderGeometry args={[0.5, 0.5, 0.12, 28]} />} cor="#ffc93c" rot={[Math.PI / 2, 0, 0]} />;
      case "livro": return <group><Solido geo={<boxGeometry args={[0.9, 1.2, 0.22]} />} cor="#e63946" /><Solido geo={<boxGeometry args={[0.82, 1.12, 0.2]} />} cor="#fffaf0" pos={[0.06, 0, 0]} /></group>;
      case "presente": return <group><Solido geo={<boxGeometry args={[0.9, 0.8, 0.9]} />} cor="#8e6cff" /><Solido geo={<boxGeometry args={[0.95, 0.82, 0.16]} />} cor="#ffd23f" /><Solido geo={<boxGeometry args={[0.16, 0.82, 0.95]} />} cor="#ffd23f" /></group>;
      case "relogio": return <group><Solido geo={<cylinderGeometry args={[0.55, 0.55, 0.12, 28]} />} cor="#f6f1e7" rot={[Math.PI / 2, 0, 0]} /><mesh position={[0, 0.13, 0.08]}><boxGeometry args={[0.05, 0.32, 0.02]} /><meshBasicMaterial color="#222" /></mesh><mesh position={[0.1, 0, 0.08]} rotation={[0, 0, -1.2]}><boxGeometry args={[0.04, 0.24, 0.02]} /><meshBasicMaterial color="#222" /></mesh></group>;
      case "trofeu": return <group><Solido geo={<cylinderGeometry args={[0.45, 0.15, 0.6, 18]} />} cor="#ffc93c" pos={[0, 0.3, 0]} /><Solido geo={<cylinderGeometry args={[0.06, 0.06, 0.3, 8]} />} cor="#ffc93c" pos={[0, -0.15, 0]} /><Solido geo={<boxGeometry args={[0.5, 0.15, 0.3]} />} cor="#8a5a3b" pos={[0, -0.35, 0]} /></group>;
      case "foguete": return <group><Solido geo={<capsuleGeometry args={[0.28, 0.8, 6, 14]} />} cor="#f1f1f1" /><Solido geo={<coneGeometry args={[0.28, 0.4, 14]} />} cor="#e63946" pos={[0, 0.75, 0]} /><Solido geo={<sphereGeometry args={[0.11, 10, 8]} />} cor="#5ec8ff" pos={[0, 0.2, 0.26]} />{[0, 1, 2].map((i) => <Solido key={i} geo={<boxGeometry args={[0.04, 0.35, 0.3]} />} cor="#e63946" pos={[Math.cos(i * 2.1) * 0.3, -0.45, Math.sin(i * 2.1) * 0.3]} rot={[0, -i * 2.1, 0]} />)}</group>;
      case "chave": return <group><Solido geo={<torusGeometry args={[0.25, 0.08, 10, 20]} />} cor="#ffc93c" pos={[0, 0.4, 0]} /><Solido geo={<boxGeometry args={[0.1, 0.8, 0.08]} />} cor="#ffc93c" pos={[0, -0.15, 0]} /><Solido geo={<boxGeometry args={[0.22, 0.08, 0.08]} />} cor="#ffc93c" pos={[0.1, -0.45, 0]} /></group>;
      case "bola": return <Solido geo={<sphereGeometry args={[0.5, 20, 16]} />} cor="#ff8c42" />;
      case "planeta": return <group><Solido geo={<sphereGeometry args={[0.5, 22, 16]} />} cor="#8e6cff" /><Solido geo={<torusGeometry args={[0.8, 0.05, 6, 40]} />} cor="#ffd166" rot={[1.3, 0.2, 0]} /></group>;
      case "bandeira": return <group><Solido geo={<cylinderGeometry args={[0.03, 0.03, 1.6, 6]} />} cor="#8a8a8a" pos={[0, 0, 0]} /><Solido geo={<boxGeometry args={[0.8, 0.5, 0.03]} />} cor="#06d6a0" pos={[0.42, 0.5, 0]} /></group>;
      case "casa": return <group position={[0, -0.6, 0]} scale={0.7}><Casa /></group>;
      case "arvore": return <group position={[0, -0.8, 0]} scale={0.7}><Arvore /></group>;
      case "carro": return <group><Solido geo={<boxGeometry args={[1.3, 0.4, 0.6]} />} cor="#e63946" pos={[0, 0, 0]} /><Solido geo={<boxGeometry args={[0.7, 0.35, 0.55]} />} cor="#e63946" pos={[-0.05, 0.35, 0]} />{[-0.42, 0.42].map((x) => <Solido key={x} geo={<cylinderGeometry args={[0.17, 0.17, 0.66, 14]} />} cor="#2b2d42" pos={[x, -0.2, 0]} rot={[Math.PI / 2, 0, 0]} />)}</group>;
      case "barco": return <group><Solido geo={<boxGeometry args={[1.3, 0.3, 0.55]} />} cor="#8a5a3b" /><Solido geo={<cylinderGeometry args={[0.03, 0.03, 1.1, 6]} />} cor="#5c3d2e" pos={[0, 0.65, 0]} />{papel ? <Cartao forma={forma("estrela", 0.4, 0.4)} cor="#fffaf0" pos={[0.05, 0.7, 0]} /> : <Solido geo={<coneGeometry args={[0.4, 0.8, 3]} />} cor="#fffaf0" pos={[0.18, 0.7, 0]} esc={[0.6, 1, 0.08]} />}</group>;
      case "computador": return <group><Solido geo={<boxGeometry args={[1.2, 0.75, 0.08]} />} cor="#2b2d42" pos={[0, 0.25, 0]} /><mesh position={[0, 0.25, 0.05]}><boxGeometry args={[1.08, 0.63, 0.01]} /><meshBasicMaterial color="#5ec8ff" /></mesh><Solido geo={<boxGeometry args={[0.12, 0.35, 0.1]} />} cor="#8d99ae" pos={[0, -0.27, 0]} /><Solido geo={<boxGeometry args={[0.6, 0.05, 0.35]} />} cor="#8d99ae" pos={[0, -0.45, 0]} /></group>;
      case "telefone": return <group><Solido geo={<boxGeometry args={[0.55, 1.05, 0.08]} />} cor="#2b2d42" /><mesh position={[0, 0, 0.05]}><boxGeometry args={[0.47, 0.9, 0.01]} /><meshBasicMaterial color="#8ecae6" /></mesh></group>;
      case "comida": return <group><Solido geo={<sphereGeometry args={[0.5, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />} cor="#e9a35c" pos={[0, 0.12, 0]} /><Solido geo={<cylinderGeometry args={[0.52, 0.52, 0.12, 20]} />} cor="#6b3e26" /><Solido geo={<cylinderGeometry args={[0.55, 0.55, 0.04, 20]} />} cor="#7bc950" pos={[0, 0.08, 0]} /><Solido geo={<cylinderGeometry args={[0.5, 0.46, 0.16, 20]} />} cor="#e9a35c" pos={[0, -0.14, 0]} /></group>;
      default: return temObjetoCat(qual) ? <Objeto3DCat id={qual} /> : ex(forma("estrela", 0.6, 0.27), "#ffd23f"); // objetos descritos por dados (objetosCatalogo.ts)
    }
  })();
  return <group rotation={[0, giro, 0]}>{corpo}</group>;
};

/** Papercraft: o objeto vira um cartão impresso que balança de leve (não gira como uma peça sólida). */
const ObjetoPapelR: React.FC<{ qual: Objeto; giro: number }> = ({ qual, giro }) => {
  const { gl } = useThree();
  const { obj, alt } = useMemo(() => objetoPapel(gl, qual), [gl, qual]);
  return <group rotation={[0, Math.sin(giro * 1.3) * 0.35, Math.sin(giro * 0.9) * 0.05]}><primitive object={obj} position={[0, -alt / 2, 0]} /></group>;
};

// ---------------------------------------------------------------- lugares (cenário de fundo)
type Item = { t: string; x: number; z: number; s: number; g: number; cor?: string };
export function montarLugar(lugar: Lugar, semente = 1): Item[] {
  const r = aleatorio(semente + lugar.length * 7);
  const l: Item[] = [];
  const espalha = (t: string, n: number, zMin: number, zMax: number, xL = 9, sMin = 0.8, sMax = 1.3, cor?: string) => {
    for (let i = 0; i < n; i++) {
      let x = (r() - 0.5) * 2 * xL; const z = zMin + r() * (zMax - zMin);
      if (Math.abs(x) < 2.2 && z > -4) x += Math.sign(x || 1) * 2.6; // deixa o meio livre para os personagens
      l.push({ t, x, z, s: sMin + r() * (sMax - sMin), g: (r() - 0.5) * 0.5, cor });
    }
  };
  switch (lugar) {
    case "cidade": espalha("predio", 7, -16, -6, 10, 0.8, 1.4); espalha("casa", 3, -6, -3); espalha("arvore", 4, -5, 0); espalha("nuvem", 3, -22, -14, 12); break;
    case "floresta": espalha("pinheiro", 10, -16, -3, 10, 0.9, 1.6); espalha("arvore", 6, -6, 1); espalha("pedra", 4, -4, 1); espalha("flor", 8, -3, 2, 5, 0.8, 1.2); break;
    case "campo": espalha("casa", 1, -9, -8); espalha("arvore", 6, -12, -2); espalha("flor", 12, -3, 2, 6); espalha("nuvem", 3, -22, -14, 12); espalha("montanha", 2, -30, -24, 14, 1.2, 1.6); break;
    case "praia": espalha("palmeira", 5, -9, -2, 8); espalha("pedra", 3, -4, 1); espalha("nuvem", 3, -22, -14, 12); break;
    case "montanha": espalha("montanha", 5, -24, -10, 12, 1.0, 1.8); espalha("pinheiro", 7, -9, -2); espalha("pedra", 4, -4, 1); break;
    case "espaco": espalha("pedra", 6, -10, 1, 8, 0.8, 1.6, "#9a94b8"); break;
    case "mar": espalha("nuvem", 4, -22, -12, 12); break;
    case "castelo": l.push({ t: "castelo", x: 0, z: -9, s: 1.6, g: 0 }); espalha("pinheiro", 6, -12, -3); espalha("flor", 8, -3, 2, 6); espalha("nuvem", 3, -22, -14, 12); break;
    case "deserto": espalha("cacto", 6, -10, -1, 8); espalha("pedra", 3, -5, 1, 6, 0.8, 1.2, "#c9a068"); espalha("montanha", 3, -28, -20, 14, 1.0, 1.4, "#e2b06e"); break;
    case "escola": l.push({ t: "predio", x: 0, z: -9, s: 1.5, g: 0, cor: "#f4a261" }); l.push({ t: "bandeira", x: 2.6, z: -6, s: 1.4, g: 0 }); espalha("arvore", 5, -8, -2); espalha("nuvem", 3, -22, -14, 12); break;
  }
  return l;
}

export const ItemLugar: React.FC<{ it: Item; atraso: number; lugar: Lugar; noite?: boolean }> = ({ it, atraso, lugar, noite }) => {
  const { pele } = useEstilo();
  const sem = Math.round(Math.abs(it.x * 17 + it.z * 31));
  const filho3D = pele.material !== "pbr" ? null : (() => {
    switch (it.t) {
      case "predio": return <Predio3D cor={it.cor || ["#9bb7d4", "#c9b6e4", "#f2c6a0", "#a8d5ba"][sem % 4]} andares={3 + Math.floor(Math.abs(it.z)) % 4} noite={noite} />;
      case "casa": return <Casa3D cor={["#ffd6a5", "#fdffb6", "#caffbf", "#ffc6ff"][sem % 4]} telhado={["#c8553d", "#5b8e7d", "#7d5ba6"][sem % 3]} noite={noite} />;
      case "arvore": return <Arvore3D cor={lugar === "deserto" ? "#8ab04f" : ["#5fae54", "#6cbf5a", "#4f9e4a"][sem % 3]} semente={sem} />;
      case "pinheiro": return <Arvore3D pinheiro cor="#3f8f5a" semente={sem} />;
      case "nuvem": return <group position={[0, 6 + (it.s * 3) % 3, 0]}><Nuvem3D semente={sem} /></group>;
      case "montanha": return <Montanha3D cor={it.cor || (lugar === "deserto" ? "#e2b06e" : "#8fa6c8")} neve={lugar !== "deserto"} semente={sem} />;
      case "pedra": return <Pedra3D cor={it.cor} semente={sem} />;
      default: return undefined;
    }
  })();
  const filho = filho3D !== undefined && filho3D !== null ? filho3D : (() => {
    switch (it.t) {
      case "predio": return <Predio cor={it.cor || ["#9bb7d4", "#c9b6e4", "#f2c6a0", "#a8d5ba"][Math.floor(Math.abs(it.x * 7)) % 4]} andares={3 + Math.floor(Math.abs(it.z)) % 4} />;
      case "casa": return <Casa cor={["#ffd6a5", "#fdffb6", "#caffbf", "#ffc6ff"][Math.floor(Math.abs(it.x * 3)) % 4]} />;
      case "arvore": return <Arvore cor={lugar === "deserto" ? "#8ab04f" : undefined} />;
      case "pinheiro": return <Arvore pinheiro cor="#3f8f5a" />;
      case "nuvem": return <group position={[0, 6 + (it.s * 3) % 3, 0]}><Nuvem /></group>;
      case "montanha": return <Montanha cor={it.cor || (lugar === "deserto" ? "#e2b06e" : "#8fa6c8")} neve={lugar !== "deserto"} />;
      case "pedra": return <Pedra cor={it.cor} />;
      case "flor": return <Flor cor={["#ff6fa5", "#ffd23f", "#ffffff", "#c77dff"][Math.floor(Math.abs(it.x * 11)) % 4]} />;
      case "palmeira": return <Palmeira />;
      case "cacto": return <Cacto />;
      case "castelo": return <Castelo />;
      case "bandeira": return <group position={[0, 0.8, 0]}><ObjetoDestaque qual="bandeira" /></group>;
      default: return null;
    }
  })();
  return <Peca x={it.x} z={it.z} escala={it.s} giro={it.g} atraso={atraso}>{filho}</Peca>;
};

export function misturarCor(c: string, k: number): string {
  const col = new THREE.Color(c); col.multiplyScalar(k); return "#" + col.getHexString();
}
