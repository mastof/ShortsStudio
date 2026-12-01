// Vida do mundo 3D: vento nas árvores, fumaça nas chaminés, nuvens andando, pássaros (ou gaivotas) cruzando o céu,
// borboletas de dia, vaga-lumes à noite, cachorro passeando, carros na cidade, neve e folhas caindo, e peças extras
// para encher o cenário (moitas, flores, cerca, postes). Tudo movido pelo tempo da cena (t, em segundos).
import React, { useMemo } from "react";
import * as THREE from "three";
import { aleatorio } from "./tempo";
import { texturaRica, comSujeiraNaBase } from "./texturas";
import { useNivel } from "./lod";
import { CarroCartoon } from "./carroCartoon";

const Mt: React.FC<{ cor: string; rug?: number; emissivo?: string; ei?: number; op?: number }> = ({ cor, rug = 0.75, emissivo, ei = 0, op }) =>
  <meshStandardMaterial color={cor} roughness={rug} metalness={0} emissive={emissivo || "#000"} emissiveIntensity={ei} transparent={op !== undefined} opacity={op ?? 1} envMapIntensity={0.8} />;

/** Vento: a peça balança devagar, cada uma no seu tempo. */
export const Vento: React.FC<{ t: number; x: number; forca?: number; children: React.ReactNode }> = ({ t, x, forca = 1, children }) =>
  <group rotation={[Math.sin(t * 1.1 + x * 1.3) * 0.018 * forca, 0, Math.sin(t * 1.45 + x * 0.7) * 0.03 * forca]}>{children}</group>;

export const Fumaca: React.FC<{ t: number }> = ({ t }) => (
  <group>{[0, 1, 2, 3, 4].map((i) => { const k = (t * 0.32 + i / 5) % 1; return <mesh key={i} position={[k * 0.45 + Math.sin(t * 2 + i) * 0.05, k * 1.7, 0]} scale={0.1 + k * 0.32}><sphereGeometry args={[1, 14, 10]} /><Mt cor="#eef0f2" rug={1} op={0.8 * (1 - k)} /></mesh>; })}</group>
);

export const Passaros3D: React.FC<{ t: number; cor?: string; n?: number }> = ({ t, cor = "#2b2b3a", n = 4 }) => (
  <group>{Array.from({ length: n }, (_, i) => {
    const x = -16 + ((t * 1.7 + i * 7.3) % 32), y = 6.2 + (i % 3) * 0.6 + Math.sin(t * 0.9 + i) * 0.25, z = -9 - (i % 2) * 3, a = Math.sin(t * 11 + i * 1.7) * 0.75;
    return <group key={i} position={[x, y, z]} scale={0.9}>
      <mesh><sphereGeometry args={[0.09, 10, 8]} /><Mt cor={cor} /></mesh>
      {[-1, 1].map((s) => <group key={s} rotation={[0, 0, s * a]}><mesh position={[s * 0.22, 0, 0]} scale={[1, 0.12, 0.5]}><boxGeometry args={[0.4, 0.2, 0.25]} /><Mt cor={cor} /></mesh></group>)}
    </group>;
  })}</group>
);

export const Borboletas: React.FC<{ t: number }> = ({ t }) => (
  <group>{[0, 1, 2, 3].map((i) => {
    const bx = [-2.6, 2.4, -1.4, 3.2][i], bz = [-0.8, -1.6, 1.4, 0.4][i];
    const x = bx + Math.sin(t * 0.7 + i * 2) * 1.1, y = 0.9 + Math.sin(t * 2.3 + i) * 0.25 + i * 0.12, z = bz + Math.cos(t * 0.55 + i) * 0.7;
    const a = Math.sin(t * 19 + i * 3) * 1.05, cor = ["#ffb703", "#8ecae6", "#ff8fb1", "#c77dff"][i];
    return <group key={i} position={[x, y, z]} rotation={[0, t * 0.6 + i, 0]} scale={1.1}>
      <mesh rotation={[Math.PI / 2, 0, 0]}><capsuleGeometry args={[0.012, 0.07, 4, 6]} /><Mt cor="#2b2b2b" /></mesh>
      {[-1, 1].map((s) => <group key={s} rotation={[0, 0, s * a]}><mesh position={[s * 0.06, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.065, 5]} /><meshStandardMaterial color={cor} side={THREE.DoubleSide} roughness={0.6} /></mesh></group>)}
    </group>;
  })}</group>
);

export const Vagalumes: React.FC<{ t: number }> = ({ t }) => {
  const pts = useMemo(() => { const r = aleatorio(77); return Array.from({ length: 26 }, () => [(r() - 0.5) * 12, 0.3 + r() * 1.8, -6 + r() * 7, r() * 6] as number[]); }, []);
  return <group>{pts.map(([x, y, z, f], i) => { const liga = 0.5 + 0.5 * Math.sin(t * 3 + f * 5); return <mesh key={i} position={[x + Math.sin(t * 0.7 + f) * 0.3, y + Math.sin(t * 1.1 + f) * 0.15, z]}><sphereGeometry args={[0.035, 8, 6]} /><meshBasicMaterial color={new THREE.Color("#fff59d").multiplyScalar(0.4 + liga * 2.2)} toneMapped={false} /></mesh>; })}</group>;
};

export const Queda: React.FC<{ t: number; tipo: "neve" | "folhas" }> = ({ t, tipo }) => {
  const pts = useMemo(() => { const r = aleatorio(tipo === "neve" ? 5 : 9); return Array.from({ length: tipo === "neve" ? 160 : 45 }, () => [(r() - 0.5) * 14, r() * 7, -7 + r() * 11, 0.6 + r() * 0.8, r() * 6] as number[]); }, [tipo]);
  const cores = ["#e07a2e", "#d4542b", "#f0a73a"];
  return <group>{pts.map(([x, y0, z, v, f], i) => {
    const y = 7 - ((7 - y0 + t * v * (tipo === "neve" ? 0.6 : 0.45)) % 7.2), dx = Math.sin(t * 1.2 + f) * (tipo === "neve" ? 0.15 : 0.5);
    return tipo === "neve"
      ? <mesh key={i} position={[x + dx, y, z]}><sphereGeometry args={[0.025 + (i % 3) * 0.01, 6, 5]} /><meshBasicMaterial color="#ffffff" /></mesh>
      : <mesh key={i} position={[x + dx, y, z]} rotation={[t * 2 + f, t * 1.3 + f, t + f]}><planeGeometry args={[0.09, 0.05]} /><meshStandardMaterial color={cores[i % 3]} side={THREE.DoubleSide} /></mesh>;
  })}</group>;
};

export const Cachorro3D: React.FC<{ t: number; cor?: string; z?: number }> = ({ t, cor = "#b8754a", z = -2.4 }) => {
  const x = -9 + ((t * 1.15) % 18), passo = Math.sin(t * 11), rabo = Math.sin(t * 14) * 0.6;
  const esc = "#" + new THREE.Color(cor).multiplyScalar(0.7).getHexString();
  return (
    <group position={[x, Math.abs(passo) * 0.03, z]} rotation={[0, Math.PI / 2, 0]} scale={0.85}>
      <mesh position={[0, 0.42, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow><capsuleGeometry args={[0.16, 0.42, 8, 14]} /><Mt cor={cor} /></mesh>
      {[[-0.1, 0.22], [0.1, 0.22], [-0.1, -0.2], [0.1, -0.2]].map(([lx, lz], i) => <group key={i} position={[lx, 0.32, lz]} rotation={[(i % 2 === (i < 2 ? 0 : 1) ? 1 : -1) * passo * 0.45, 0, 0]}><mesh position={[0, -0.13, 0]} castShadow><capsuleGeometry args={[0.045, 0.2, 4, 8]} /><Mt cor={cor} /></mesh></group>)}
      <group position={[0, 0.62, 0.36]} rotation={[Math.sin(t * 5) * 0.08, 0, 0]}>
        <mesh castShadow><sphereGeometry args={[0.16, 18, 14]} /><Mt cor={cor} /></mesh>
        <mesh position={[0, -0.04, 0.14]} scale={[0.8, 0.6, 1]}><sphereGeometry args={[0.09, 14, 10]} /><Mt cor="#f3e2c7" /></mesh>
        <mesh position={[0, -0.01, 0.23]}><sphereGeometry args={[0.03, 10, 8]} /><Mt cor="#1b1b1b" rug={0.3} /></mesh>
        {[-1, 1].map((s) => <mesh key={s} position={[s * 0.06, 0.05, 0.13]}><sphereGeometry args={[0.022, 10, 8]} /><Mt cor="#111111" rug={0.2} /></mesh>)}
        {[-1, 1].map((s) => <mesh key={"o" + s} position={[s * 0.13, 0.04, -0.02]} rotation={[0, 0, s * (0.5 + Math.sin(t * 11) * 0.12)]} scale={[0.5, 1, 0.8]}><sphereGeometry args={[0.1, 12, 10]} /><Mt cor={esc} /></mesh>)}
      </group>
      <group position={[0, 0.5, -0.32]} rotation={[0.9, rabo, 0]}><mesh position={[0, 0.12, 0]}><capsuleGeometry args={[0.03, 0.2, 4, 8]} /><Mt cor={cor} /></mesh></group>
    </group>
  );
};

export const Carro3D: React.FC<{ t: number; cor: string; z: number; vel: number; fase: number; noite: boolean; escala?: number }> = ({ t, cor, z, vel, fase, noite, escala = 1.8 }) => {
  const x = vel > 0 ? -16 + ((t * vel + fase) % 32) : 16 - ((t * -vel + fase) % 32);
  const nv = useNivel(x, 0.5, z, escala);
  return (
    <group position={[x, 0, z]} rotation={[0, vel > 0 ? Math.PI / 2 : -Math.PI / 2, 0]}>
      <CarroCartoon cor={cor} noite={noite} detalhe={nv} giro={(t * Math.abs(vel)) / 0.22} semente={Math.round(fase * 3 + 1)} />
    </group>
  );
};

export const Moita3D: React.FC<{ cor: string; semente: number; flor?: string }> = ({ cor, semente, flor }) => {
  const b = useMemo(() => { const r = aleatorio(semente * 5 + 1); return Array.from({ length: 5 }, () => ({ p: [(r() - 0.5) * 0.7, 0.2 + r() * 0.2, (r() - 0.5) * 0.4] as [number, number, number], s: 0.22 + r() * 0.16 })); }, [semente]);
  return <group>{b.map((x, i) => <mesh key={i} position={x.p} scale={x.s} castShadow receiveShadow><icosahedronGeometry args={[1, 2]} /><Mt cor={"#" + new THREE.Color(cor).multiplyScalar(0.9 + (i % 3) * 0.08).getHexString()} /></mesh>)}
    {flor && b.slice(0, 4).map((x, i) => <mesh key={"f" + i} position={[x.p[0], x.p[1] + x.s * 0.85, x.p[2] + 0.1]}><sphereGeometry args={[0.05, 8, 6]} /><Mt cor={flor} /></mesh>)}</group>;
};

export const Flor3D: React.FC<{ cor: string; t: number; x: number }> = ({ cor, t, x }) => (
  <group rotation={[0, 0, Math.sin(t * 2 + x * 3) * 0.08]}>
    <mesh position={[0, 0.14, 0]}><cylinderGeometry args={[0.008, 0.01, 0.28, 5]} /><Mt cor="#4e8f3a" /></mesh>
    {Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * Math.PI * 2; return <mesh key={i} position={[Math.cos(a) * 0.04, 0.29, Math.sin(a) * 0.04]} scale={[1, 0.35, 1]}><sphereGeometry args={[0.035, 8, 6]} /><Mt cor={cor} /></mesh>; })}
    <mesh position={[0, 0.3, 0]}><sphereGeometry args={[0.025, 8, 6]} /><Mt cor="#ffd23f" /></mesh>
  </group>
);

export const Cerca3D: React.FC<{ x0: number; x1: number; z: number; cor: string }> = ({ x0, x1, z, cor }) => {
  // madeira pintada e gasta: veio de tábua com relevo, ripas levemente tortas, sujeira subindo do chão
  const m = useMemo(() => {
    const tx = texturaRica("tabua", cor, [1, 1], 1.8, 256);
    const ripa = (rep: [number, number]) => { const k = texturaRica("tabua", cor, rep, 1.8, 256); return comSujeiraNaBase(new THREE.MeshStandardMaterial({ ...k, roughness: 0.9 }), 0.35, 0.5); };
    return { trave: ripa([Math.max(1, (x1 - x0) / 1.4), 0.2]), poste: ripa([0.25, 1]), tx };
  }, [cor, x0, x1]);
  const r = aleatorio(Math.round(x0 * 7 + z * 13 + 5));
  return <group position={[0, 0, z]}>
    {[0.32, 0.6].map((y) => <mesh key={y} position={[(x0 + x1) / 2, y, 0]} castShadow receiveShadow material={m.trave}><boxGeometry args={[x1 - x0, 0.07, 0.05]} /></mesh>)}
    {Array.from({ length: Math.ceil((x1 - x0) / 0.7) + 1 }, (_, i) => <group key={i} position={[x0 + i * 0.7, 0, 0.03]} rotation={[(r() - 0.5) * 0.05, 0, (r() - 0.5) * 0.06]}><mesh position={[0, 0.38, 0]} castShadow receiveShadow material={m.poste}><boxGeometry args={[0.12, 0.76, 0.06]} /></mesh><mesh position={[0, 0.8, 0]} rotation={[0, 0, Math.PI / 4]} material={m.poste}><boxGeometry args={[0.085, 0.085, 0.06]} /></mesh>{[0.32, 0.6].map((y) => <mesh key={y} position={[0, y, 0.035]}><sphereGeometry args={[0.012, 6, 5]} /><meshStandardMaterial color="#5b5550" metalness={0.6} roughness={0.5} /></mesh>)}</group>)}
  </group>;
};

export const Poste3D: React.FC<{ noite: boolean }> = ({ noite }) => (
  <group>
    <mesh position={[0, 1.4, 0]} castShadow><cylinderGeometry args={[0.04, 0.06, 2.8, 10]} /><Mt cor="#3d4152" rug={0.4} /></mesh>
    <mesh position={[0, 2.85, 0]}><sphereGeometry args={[0.16, 14, 10]} /><Mt cor="#fff4c4" emissivo="#ffd27a" ei={noite ? 3.5 : 0.2} /></mesh>
  </group>
);
