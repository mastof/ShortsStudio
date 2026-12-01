// Detalhes e vida do tema Blocos, por lugar. Tudo em blocos de plástico, animado pelo tempo da cena:
// figurantes de blocos passeando ao fundo, moedas e cristais girando (sensação de jogo), e peças próprias de cada
// lugar — moinho, caixa de correio, caminho de pedras, balões (campo); semáforo que troca de cor, faixa de
// pedestre, meio-fio, banco, lixeira, hidrante, painel luminoso, fonte (cidade); escorregador, balanço e mastro
// com bandeira (escola); fogueira, cogumelos, troncos (floresta/montanha); guarda-sol, toalhas, castelo de areia,
// barco (praia); tochas e bandeiras (castelo); pirâmide, poço (deserto); plataformas e cristais flutuando (espaço).
// Fogueira, tochas e o painel acendem de verdade à noite (luz pontual + brilho).
import React, { useMemo } from "react";
import { ALTURA_CANION } from "./desertoCanion";
import { aleatorio } from "./tempo";
import * as THREE from "three";
import { Bk, BkT, estampa, PredioBlocos, ArvoreBlocos } from "./mundoBlocos";
import { Boneco3DCartoon } from "./boneco3d";
import type { Personagem } from "./tipos";
import type { ExtrasProps } from "./temas3d";
import { MaisDetalhes } from "./detalhesBlocos2";

type V3 = [number, number, number];
const G: React.FC<{ p?: V3; r?: number; s?: number; children: React.ReactNode }> = ({ p = [0, 0, 0], r = 0, s = 1, children }) => <group position={p} rotation={[0, r, 0]} scale={s}>{children}</group>;

// ---------------------------------------------------------------- vida comum
const FIGURANTES: Personagem[] = [
  { id: "f1", nome: "", pele: "#f1c7a3", cabelo: { cor: "#6b3e26", estilo: "curto" }, chapeu: "bone", corChapeu: "#2a9d8f", tipoRoupa: "camiseta", roupa: "#e76f51", calca: "#264653" },
  { id: "f22", nome: "", pele: "#a8714a", cabelo: { cor: "#1b1b1b", estilo: "cacheado" }, tipoRoupa: "camiseta", roupa: "#ffd166", calca: "#3d405b" },
  { id: "f333", nome: "", pele: "#e8b896", cabelo: { cor: "#d9a441", estilo: "longo" }, tipoRoupa: "vestido", roupa: "#f4a7b9", calca: "#3d405b" },
] as Personagem[];
export const Figurantes: React.FC<{ t: number; z: number; sp?: number; escala?: number }> = ({ t, z, sp = 0.9, escala = 1 }) => <>{[0, 1, 2].map((i) => {
  const vel = (i % 2 ? -1 : 1) * (0.9 + i * 0.25) / escala, w = 22, x = -11 + ((((t * vel + i * 7) % w) + w) % w);
  return <Boneco3DCartoon key={i} per={FIGURANTES[i]} x={x} z={z - i * sp} rumo={vel > 0 ? Math.PI / 2 : -Math.PI / 2} acao="anda" t={t + i} fala={0} escala={0.95 / escala} pose={{ semente: i * 4 }} />;
})}</>;

const Moeda: React.FC<{ t: number; p: V3; f: number }> = ({ t, p, f }) => (
  <group position={[p[0], p[1] + Math.sin(t * 2.4 + f) * 0.12, p[2]]} rotation={[0, t * 2.6 + f, 0]}>
    <mesh rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.22, 0.22, 0.07, 20]} /><meshStandardMaterial color="#ffc93c" metalness={0.6} roughness={0.25} emissive="#ff9f1c" emissiveIntensity={0.45} /></mesh>
    <mesh position={[0, 0, 0.04]}><boxGeometry args={[0.08, 0.2, 0.02]} /><meshStandardMaterial color="#e09a1a" metalness={0.5} roughness={0.3} /></mesh>
  </group>
);
const Gema: React.FC<{ t: number; p: V3; cor: string; f: number }> = ({ t, p, cor, f }) => (
  <group position={[p[0], p[1] + Math.sin(t * 2 + f) * 0.15, p[2]]} rotation={[0, t * 1.8 + f, 0]}>
    <mesh castShadow><octahedronGeometry args={[0.22, 0]} /><meshStandardMaterial color={cor} roughness={0.1} metalness={0.1} emissive={cor} emissiveIntensity={0.9} /></mesh>
    {[0, 1, 2].map((i) => { const a = t * 3 + i * 2.1 + f; return <mesh key={i} position={[Math.cos(a) * 0.35, Math.sin(a * 1.3) * 0.25, Math.sin(a) * 0.35]}><boxGeometry args={[0.04, 0.04, 0.04]} /><meshBasicMaterial color={new THREE.Color("#ffffff").multiplyScalar(1.5)} toneMapped={false} /></mesh>; })}
  </group>
);
const Bandeira: React.FC<{ t: number; cor: string; alt?: number }> = ({ t, cor, alt = 3 }) => (
  <group>
    <Bk w={0.1} h={alt} d={0.1} cor="#dfe3e8" p={[0, alt / 2, 0]} raio={0.03} />
    <Bk w={0.16} h={0.16} d={0.16} cor="#ffd23f" p={[0, alt + 0.08, 0]} raio={0.05} />
    {[0, 1, 2, 3].map((i) => <Bk key={i} w={0.3} h={0.55} d={0.04} cor={i % 2 ? new THREE.Color(cor).multiplyScalar(0.88).getStyle() : cor} p={[0.2 + i * 0.29, alt - 0.35, Math.sin(t * 6 - i * 0.9) * 0.08 * i]} r={[0, Math.sin(t * 6 - i * 0.9) * 0.25, 0]} raio={0.01} />)}
  </group>
);
const Balao: React.FC<{ t: number; i: number; cor: string; p: V3 }> = ({ t, i, cor, p }) => {
  const y = p[1] + ((t * 0.35 + i * 0.7) % 3.5), x = p[0] + Math.sin(t * 0.9 + i) * 0.25;
  return <group position={[x, y, p[2]]} rotation={[0, 0, Math.sin(t * 1.3 + i) * 0.12]}>
    <Bk w={0.5} h={0.6} d={0.5} cor={cor} raio={0.2} rug={0.2} />
    <Bk w={0.08} h={0.08} d={0.08} cor={cor} p={[0, -0.34, 0]} raio={0.02} />
    <mesh position={[0, -0.8, 0]}><cylinderGeometry args={[0.008, 0.008, 0.9, 4]} /><meshStandardMaterial color="#eeeeee" /></mesh>
  </group>;
};
const Fogo: React.FC<{ t: number; noite: boolean; s?: number }> = ({ t, noite, s = 1 }) => (
  <group scale={s}>
    {[0, 1, 2, 3].map((i) => { const k = (t * 2.2 + i / 4) % 1; return <Bk key={i} w={0.22 - k * 0.12} h={0.22 - k * 0.12} d={0.22 - k * 0.12} cor={k < 0.5 ? "#ffb703" : "#fb5607"} p={[Math.sin(i * 2 + t * 5) * 0.06, 0.1 + k * 0.55, Math.cos(i * 3 + t * 4) * 0.06]} r={[k * 2, k * 3, 0]} raio={0.03} emissivo={k < 0.5 ? "#ffb703" : "#fb5607"} ei={2.5} rug={0.9} />; })}
    {noite && <pointLight position={[0, 0.5, 0]} color="#ff9a3c" intensity={5 + Math.sin(t * 17) * 1 + Math.sin(t * 7) * 0.7} distance={6} decay={1.6} />}
  </group>
);

// ---------------------------------------------------------------- peças por lugar
const Moinho: React.FC<{ t: number }> = ({ t }) => (
  <group>
    <Bk w={1.3} h={3.2} d={1.3} cor="#f3e9d6" p={[0, 1.6, 0]} />
    <mesh position={[0, 3.6, 0]} rotation={[0, Math.PI / 4, 0]} castShadow><coneGeometry args={[1.05, 0.9, 4]} /><meshStandardMaterial color="#c8553d" roughness={0.42} /></mesh>
    <Bk w={0.5} h={0.8} d={0.06} cor="#6d4c41" p={[0, 0.4, 0.66]} raio={0.02} />
    <group position={[0, 2.9, 0.72]} rotation={[0, 0, t * 1.4]}>
      <Bk w={0.26} h={0.26} d={0.2} cor="#8a5a3b" raio={0.05} />
      {[0, 1, 2, 3].map((i) => <group key={i} rotation={[0, 0, (i * Math.PI) / 2]}><Bk w={0.32} h={1.5} d={0.05} cor="#fffdf5" p={[0, 0.9, 0.02]} raio={0.02} /><Bk w={0.06} h={1.5} d={0.07} cor="#8a5a3b" p={[0.15, 0.9, 0.02]} raio={0.01} /></group>)}
    </group>
  </group>
);
/** Fardos de feno, caixotes e uma carroça perto do moinho. */
const Fazendinha: React.FC = () => <group>
  {[[0, 0], [0.95, 0.1], [0.45, 0.05]].map(([x, z], i) => <group key={i} position={[x, i === 2 ? 0.62 : 0.31, z]}><Bk w={0.9} h={0.6} d={0.6} cor="#e9c46a" raio={0.08} rug={0.85} />{[-0.25, 0.25].map((sx) => <Bk key={sx} w={0.05} h={0.62} d={0.62} cor="#a0522d" p={[sx, 0, 0]} raio={0.01} rug={0.8} />)}</group>)}
  {[[-1.0, 0.6], [-1.0, 1.15]].map(([x, z], i) => <group key={"c" + i} position={[x, 0.25, z]}><Bk w={0.5} h={0.5} d={0.5} cor="#b8834f" raio={0.03} rug={0.8} /><Bk w={0.52} h={0.06} d={0.52} cor="#8a5a3b" p={[0, 0.1, 0]} raio={0.01} /></group>)}
  <group position={[1.6, 0, 1.3]} rotation={[0, -0.6, 0]}>
    <Bk w={1.1} h={0.3} d={0.7} cor="#a7744a" p={[0, 0.55, 0]} raio={0.03} />
    {[-1, 1].map((s) => <mesh key={s} position={[0, 0.32, s * 0.4]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.3, 0.3, 0.08, 10]} /><meshStandardMaterial color="#6d4c41" roughness={0.7} /></mesh>)}
    <Bk w={0.9} h={0.05} d={0.05} cor="#6d4c41" p={[0.95, 0.5, 0]} r={[0, 0, -0.25]} raio={0.01} />
    <Bk w={0.8} h={0.25} d={0.5} cor="#e9c46a" p={[0, 0.8, 0]} raio={0.06} rug={0.85} />
  </group>
</group>;
const CaixaCorreio: React.FC = () => <group><Bk w={0.1} h={0.9} d={0.1} cor="#8a5a3b" p={[0, 0.45, 0]} raio={0.02} /><Bk w={0.34} h={0.26} d={0.5} cor="#2a6fdb" p={[0, 1.0, 0]} raio={0.08} /><Bk w={0.04} h={0.18} d={0.06} cor="#e63946" p={[0.19, 1.1, -0.1]} raio={0.01} /></group>;
const Caminho: React.FC<{ de: V3; ate: V3; cor?: string }> = ({ de, ate, cor = "#c9c1b2" }) => {
  const n = Math.max(2, Math.round(Math.hypot(ate[0] - de[0], ate[2] - de[2]) / 0.75));
  return <>{Array.from({ length: n }, (_, i) => { const k = i / (n - 1); return <Bk key={i} w={0.62} h={0.06} d={0.5} cor={i % 2 ? cor : new THREE.Color(cor).multiplyScalar(0.92).getStyle()} p={[de[0] + (ate[0] - de[0]) * k + (i % 2 ? 0.08 : -0.08), 0.03, de[2] + (ate[2] - de[2]) * k]} r={[0, i * 0.3, 0]} raio={0.02} rug={0.8} />; })}</>;
};
const Escorregador: React.FC = () => (
  <group>
    {[-0.4, 0.4].map((x) => <Bk key={x} w={0.1} h={1.6} d={0.1} cor="#e63946" p={[x, 0.8, -0.6]} raio={0.03} />)}
    <Bk w={0.9} h={0.08} d={0.7} cor="#ffd23f" p={[0, 1.6, -0.6]} raio={0.02} />
    <Bk w={0.8} h={0.06} d={2.1} cor="#2a9d8f" p={[0, 0.85, 0.35]} r={[0.72, 0, 0]} raio={0.02} rug={0.2} />
    {[0, 1, 2, 3].map((i) => <Bk key={"d" + i} w={0.7} h={0.05} d={0.12} cor="#8a5a3b" p={[0, 0.3 + i * 0.35, -1.0]} raio={0.01} />)}
  </group>
);
const Balanco: React.FC<{ t: number }> = ({ t }) => (
  <group>
    {[-1, 1].map((s) => <group key={s} position={[s * 0.9, 0, 0]}><Bk w={0.1} h={2.0} d={0.1} cor="#118ab2" p={[0, 1.0, 0.3]} r={[-0.15, 0, 0]} raio={0.03} /><Bk w={0.1} h={2.0} d={0.1} cor="#118ab2" p={[0, 1.0, -0.3]} r={[0.15, 0, 0]} raio={0.03} /></group>)}
    <Bk w={2.0} h={0.1} d={0.1} cor="#118ab2" p={[0, 1.95, 0]} raio={0.03} />
    <group position={[0, 1.9, 0]} rotation={[Math.sin(t * 2.2) * 0.45, 0, 0]}>
      {[-0.25, 0.25].map((x) => <mesh key={x} position={[x, -0.6, 0]}><cylinderGeometry args={[0.01, 0.01, 1.2, 4]} /><meshStandardMaterial color="#666" /></mesh>)}
      <Bk w={0.6} h={0.06} d={0.3} cor="#ff8c42" p={[0, -1.2, 0]} raio={0.02} />
    </group>
  </group>
);
const Semaforo: React.FC<{ t: number }> = ({ t }) => {
  const ciclo = Math.floor(t / 1.2) % 3; // verde → amarelo → vermelho
  return <group>
    <Bk w={0.12} h={2.4} d={0.12} cor="#2b2d42" p={[0, 1.2, 0]} raio={0.03} />
    <Bk w={0.34} h={0.9} d={0.3} cor="#1b1b1b" p={[0, 2.6, 0]} raio={0.05} />
    {[["#ff3b30", 2], ["#ffcc00", 1], ["#34c759", 0]].map(([cor, i]) => <Bk key={String(cor)} w={0.18} h={0.18} d={0.06} cor={String(cor)} p={[0, 2.88 - Number(i) * 0.28, 0.16]} raio={0.04} emissivo={String(cor)} ei={ciclo === 2 - Number(i) ? 3 : 0.05} />)}
  </group>;
};
const Banco: React.FC = () => <group>{[-0.55, 0.55].map((x) => <Bk key={x} w={0.1} h={0.42} d={0.4} cor="#3d4152" p={[x, 0.21, 0]} raio={0.02} />)}<Bk w={1.4} h={0.08} d={0.42} cor="#b5651d" p={[0, 0.45, 0]} raio={0.02} /><Bk w={1.4} h={0.32} d={0.07} cor="#b5651d" p={[0, 0.72, -0.18]} raio={0.02} /></group>;
const Lixeira: React.FC = () => <group><Bk w={0.45} h={0.7} d={0.45} cor="#2a9d8f" p={[0, 0.35, 0]} raio={0.06} /><Bk w={0.5} h={0.08} d={0.5} cor="#21867a" p={[0, 0.74, 0]} raio={0.03} /></group>;
const Hidrante: React.FC = () => <group><Bk w={0.3} h={0.55} d={0.3} cor="#e63946" p={[0, 0.28, 0]} raio={0.08} /><Bk w={0.22} h={0.12} d={0.22} cor="#c1121f" p={[0, 0.62, 0]} raio={0.05} /><Bk w={0.46} h={0.1} d={0.12} cor="#c1121f" p={[0, 0.36, 0]} raio={0.03} /></group>;
const Painel: React.FC<{ t: number; noite: boolean }> = ({ t, noite }) => {
  const cores = ["#ff006e", "#3a86ff", "#ffbe0b", "#8338ec", "#06d6a0"];
  return <group>
    {[-0.9, 0.9].map((x) => <Bk key={x} w={0.14} h={2.6} d={0.14} cor="#3d4152" p={[x, 1.3, 0]} raio={0.03} />)}
    <Bk w={2.4} h={1.3} d={0.16} cor="#1b1b2f" p={[0, 3.1, 0]} raio={0.04} />
    {[0, 1, 2, 3].map((i) => { const c = cores[(i + Math.floor(t * 1.5)) % cores.length]; return <Bk key={i} w={0.48} h={0.9 - (i % 2) * 0.3} d={0.04} cor={c} p={[-0.8 + i * 0.53, 3.1 - (i % 2) * 0.15, 0.09]} raio={0.02} emissivo={c} ei={noite ? 2.4 : 0.9} />; })}
  </group>;
};
const Fonte: React.FC<{ t: number }> = ({ t }) => (
  <group>
    <Bk w={2.0} h={0.4} d={2.0} cor="#c9c1b2" p={[0, 0.2, 0]} raio={0.06} />
    <Bk w={1.7} h={0.06} d={1.7} cor="#5ec8ff" p={[0, 0.38, 0]} raio={0.02} rug={0.05} />
    <Bk w={0.3} h={0.9} d={0.3} cor="#c9c1b2" p={[0, 0.8, 0]} raio={0.05} />
    {[0, 1, 2, 3, 4].map((i) => { const k = (t * 1.6 + i / 5) % 1, a = (i / 5) * Math.PI * 2; return <Bk key={i} w={0.1} h={0.1} d={0.1} cor="#9bdcff" p={[Math.cos(a) * k * 0.6, 1.3 + Math.sin(k * Math.PI) * 0.5 - k * 0.6, Math.sin(a) * k * 0.6]} raio={0.03} rug={0.05} />; })}
  </group>
);
const Cogumelo: React.FC<{ s?: number }> = ({ s = 1 }) => <G s={s}><Bk w={0.14} h={0.3} d={0.14} cor="#f3e9d6" p={[0, 0.15, 0]} raio={0.04} /><Bk w={0.42} h={0.2} d={0.42} cor="#e63946" p={[0, 0.36, 0]} raio={0.08} />{[[-0.1, 0.08], [0.11, -0.06], [0, 0.14]].map(([x, z], i) => <Bk key={i} w={0.07} h={0.03} d={0.07} cor="#ffffff" p={[x, 0.47, z]} raio={0.01} />)}</G>;
const Tronco: React.FC = () => <group><mesh position={[0, 0.22, 0]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.22, 0.22, 1.6, 8]} /><meshStandardMaterial color="#8a5a3b" roughness={0.6} /></mesh>{[-1, 1].map((s) => <mesh key={s} position={[s * 0.81, 0.22, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.2, 0.2, 0.02, 8]} /><meshStandardMaterial color="#d9a96b" /></mesh>)}<Cogumelo s={0.5} /></group>;
const Fogueira: React.FC<{ t: number; noite: boolean }> = ({ t, noite }) => <group>{[0, 1, 2, 3, 4, 5].map((i) => { const a = (i / 6) * Math.PI * 2; return <Bk key={i} w={0.22} h={0.18} d={0.22} cor="#8e8e93" p={[Math.cos(a) * 0.42, 0.09, Math.sin(a) * 0.42]} raio={0.05} />; })}{[0, 1].map((i) => <Bk key={"l" + i} w={0.7} h={0.12} d={0.12} cor="#7a4f30" p={[0, 0.12, 0]} r={[0, i * 1.6 + 0.4, 0]} raio={0.03} />)}<Fogo t={t} noite={noite} /></group>;
const GuardaSol: React.FC<{ cor: string }> = ({ cor }) => <group><Bk w={0.08} h={2.2} d={0.08} cor="#f4f1ea" p={[0, 1.1, 0]} r={[0, 0, 0.12]} raio={0.02} /><mesh position={[0.13, 2.2, 0]} rotation={[0, Math.PI / 4, 0.12]} castShadow><coneGeometry args={[1.2, 0.55, 4]} /><meshStandardMaterial color={cor} roughness={0.4} /></mesh></group>;
const Toalha: React.FC<{ cor: string }> = ({ cor }) => <group><Bk w={0.8} h={0.03} d={1.6} cor={cor} p={[0, 0.02, 0]} raio={0.01} />{[0, 1, 2].map((i) => <Bk key={i} w={0.8} h={0.032} d={0.16} cor="#ffffff" p={[0, 0.021, -0.5 + i * 0.5]} raio={0.005} />)}</group>;
const CasteloAreia: React.FC = () => <group><Bk w={0.9} h={0.35} d={0.9} cor="#e8c98a" p={[0, 0.17, 0]} raio={0.03} />{[[-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]].map(([x, z], i) => <Bk key={i} w={0.26} h={0.6} d={0.26} cor="#dcb978" p={[x, 0.3, z]} raio={0.03} />)}<Bk w={0.3} h={0.45} d={0.3} cor="#e8c98a" p={[0, 0.55, 0]} raio={0.03} /></group>;
const Barco: React.FC<{ t: number }> = ({ t }) => <group position={[0, Math.sin(t * 1.6) * 0.08, 0]} rotation={[Math.sin(t * 1.3) * 0.05, 0, Math.sin(t * 1.6) * 0.06]}><Bk w={1.0} h={0.4} d={2.2} cor="#f4f1ea" p={[0, 0.2, 0]} raio={0.1} /><Bk w={1.02} h={0.1} d={2.22} cor="#e63946" p={[0, 0.35, 0]} raio={0.03} /><Bk w={0.08} h={1.8} d={0.08} cor="#8a5a3b" p={[0, 1.2, 0]} raio={0.02} /><Bk w={0.05} h={1.3} d={1.0} cor="#ffffff" p={[0.05, 1.35, 0.45]} raio={0.01} /></group>;
const Tocha: React.FC<{ t: number; noite: boolean }> = ({ t, noite }) => <group><Bk w={0.12} h={1.6} d={0.12} cor="#5a3a22" p={[0, 0.8, 0]} raio={0.03} /><Bk w={0.22} h={0.18} d={0.22} cor="#3d4152" p={[0, 1.65, 0]} raio={0.03} /><group position={[0, 1.7, 0]}><Fogo t={t} noite={noite} s={0.7} /></group></group>;
const Piramide: React.FC = () => <group>{[0, 1, 2, 3, 4, 5].map((i) => <Bk key={i} w={6 - i} h={0.6} d={6 - i} cor={i % 2 ? "#e2b06e" : "#d9a35c"} p={[0, 0.3 + i * 0.6, 0]} raio={0.06} />)}<Bk w={0.6} h={1.0} d={0.1} cor="#5d4037" p={[0, 0.5, 3.0]} raio={0.02} /></group>;
const Poco: React.FC = () => <group>{[0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = (i / 8) * Math.PI * 2; return <Bk key={i} w={0.4} h={0.6} d={0.3} cor="#b0a99f" p={[Math.cos(a) * 0.6, 0.3, Math.sin(a) * 0.6]} r={[0, -a, 0]} raio={0.04} />; })}<Bk w={0.9} h={0.06} d={0.9} cor="#2f6fa8" p={[0, 0.45, 0]} raio={0.02} rug={0.05} />{[-0.6, 0.6].map((x) => <Bk key={x} w={0.1} h={1.3} d={0.1} cor="#8a5a3b" p={[x, 0.95, 0]} raio={0.02} />)}<mesh position={[0, 1.75, 0]} rotation={[0, Math.PI / 4, 0]}><coneGeometry args={[1.0, 0.5, 4]} /><meshStandardMaterial color="#c8553d" roughness={0.42} /></mesh></group>;
const Plataforma: React.FC<{ t: number; f: number; cor: string }> = ({ t, f, cor }) => <group position={[0, Math.sin(t * 1.2 + f) * 0.25, 0]} rotation={[0, t * 0.3 + f, 0]}><Bk w={1.6} h={0.3} d={1.6} cor={cor} raio={0.06} /><Bk w={1.3} h={0.06} d={1.3} cor="#ffffff" p={[0, 0.17, 0]} raio={0.02} emissivo="#9be7ff" ei={0.6} /></group>;
const Cristal: React.FC<{ cor: string }> = ({ cor }) => <group>{[[0, 0.9, 0, 0], [0.3, 0.55, 0.1, 0.4], [-0.28, 0.6, -0.1, -0.35]].map(([x, h, z, r], i) => <Bk key={i} w={0.22} h={h} d={0.22} cor={cor} p={[x, h / 2, z]} r={[0, 0.6, r]} raio={0.04} emissivo={cor} ei={1.2} rug={0.1} />)}</group>;
const Foguete: React.FC<{ t: number }> = ({ t }) => <group><Bk w={0.7} h={2.4} d={0.7} cor="#f4f1ea" p={[0, 1.5, 0]} raio={0.2} /><mesh position={[0, 3.0, 0]} rotation={[0, Math.PI / 4, 0]}><coneGeometry args={[0.5, 0.7, 4]} /><meshStandardMaterial color="#e63946" roughness={0.3} /></mesh>{[0, 1, 2, 3].map((i) => <Bk key={i} w={0.08} h={0.6} d={0.4} cor="#e63946" p={[Math.cos(i * Math.PI / 2) * 0.4, 0.5, Math.sin(i * Math.PI / 2) * 0.4]} r={[0, -i * Math.PI / 2, 0]} raio={0.02} />)}<Bk w={0.3} h={0.3} d={0.06} cor="#5ec8ff" p={[0, 2.0, 0.36]} raio={0.1} emissivo="#5ec8ff" ei={0.6} />{[0, 1, 2].map((i) => { const k = (t * 3 + i / 3) % 1; return <Bk key={"f" + i} w={0.3 - k * 0.2} h={0.3 - k * 0.2} d={0.3 - k * 0.2} cor="#ffb703" p={[0, 0.25 - k * 0.5, 0]} raio={0.03} emissivo="#fb5607" ei={2.5} />; })}</group>;

/** Chão cheio: tufos de grama, pedrinhas e florzinhas de bloco (instanciados, baratos), e degraus de relevo ao fundo. */
const ChaoCheio: React.FC<{ lugar: string; neve: boolean }> = ({ lugar, neve }) => {
  const verde = ["campo", "floresta", "castelo", "escola", "montanha"].includes(lugar) && !neve;
  const malhas = useMemo(() => {
    const r = aleatorio(lugar.length * 17 + (neve ? 5 : 0)); const o = new THREE.Object3D(); const c = new THREE.Color(); const l: THREE.InstancedMesh[] = [];
    const lote = (n: number, w: number, h: number, cores: string[], y: (s: number) => number, alcance: [number, number, number, number], escala: [number, number], tufo = 1) => {
      const m = new THREE.InstancedMesh(new THREE.BoxGeometry(w, h, w), new THREE.MeshStandardMaterial({ roughness: 0.6 }), n);
      let cx = 0, cz = 0;
      for (let i = 0; i < n; i++) {
        const s = escala[0] + r() * (escala[1] - escala[0]);
        if (i % tufo === 0) { cx = alcance[0] + r() * (alcance[1] - alcance[0]); cz = alcance[2] + r() * (alcance[3] - alcance[2]); }
        o.position.set(cx + (tufo > 1 ? (r() - 0.5) * 0.18 : 0), y(s), cz + (tufo > 1 ? (r() - 0.5) * 0.18 : 0)); o.rotation.set(0, r() * Math.PI, 0); o.scale.set(s, s * (0.7 + r() * 0.8), s); o.updateMatrix();
        m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(cores[Math.floor(r() * cores.length)]));
      }
      m.castShadow = true; m.receiveShadow = true; l.push(m);
    };
    if (verde) {
      lote(90, 0.09, 0.09, ["#ff6fa5", "#ffd23f", "#ffffff", "#c77dff", "#ff9f43", "#5ec8ff"], (s) => 0.16 * s, [-9, 9, -9, 3.5], [0.8, 1.3]);
    }
    if (neve) lote(160, 0.16, 0.06, ["#ffffff", "#eef3f8", "#e3ebf3"], (s) => 0.03 * s, [-10, 10, -10, 4], [0.8, 2]);
    if (lugar === "praia") lote(70, 0.09, 0.05, ["#ffffff", "#ffc8dd", "#f6d6b3", "#bde0fe"], (s) => 0.025 * s, [-9, 9, -6, 4], [0.8, 1.4]);
    if (lugar === "deserto") lote(60, 0.14, 0.2, ["#a68a64", "#8d7a5a", "#b89c6e"], (s) => 0.1 * s, [-10, 10, -10, 4], [0.6, 1.6]);
    if (!["espaco", "mar", "cidade"].includes(lugar)) lote(50, 0.16, 0.12, ["#9e9aa6", "#b0aab5", "#8a8794"], (s) => 0.06 * s, [-10, 10, -10, 4], [0.5, 1.4]);
    return l;
  }, [lugar, neve]);
  const relevo = false; // o relevo de verdade vem do terreno (terrenoBlocos.tsx)
  const corRelevo = neve ? "#f4f8fc" : lugar === "deserto" ? "#e3b66f" : "#6fbf5c", lado = neve ? "#d8e2ec" : lugar === "deserto" ? "#c9944f" : "#9b6b43";
  return <>
    {malhas.map((m, i) => <primitive key={i} object={m} />)}
    {relevo && [[-8.5, -8, 3.2, 0.5], [8.8, -9, 3.6, 0.8], [-6.5, -11, 4.4, 1.1], [6.2, -12.5, 3, 1.4], [0, -15, 6, 0.6]].map(([x, z, w, h], i) => <group key={"r" + i} position={[x, 0, z]}>
      <Bk w={w} h={h} d={w * 0.8} cor={lado} p={[0, h / 2 - 0.08, 0]} raio={0.06} />
      <Bk w={w + 0.04} h={0.16} d={w * 0.8 + 0.04} cor={corRelevo} p={[0, h, 0]} raio={0.05} />
    </group>)}
  </>;
};

/** Cidade de verdade: fileiras contínuas de prédios dos dois lados, calçada de ladrilho com árvores em canteiros,
 *  ponto de ônibus e a praça da frente em piso de pedra. */
const Quarteirao: React.FC<{ noite: boolean }> = ({ noite }) => {
  const cores = ["#9bb7d4", "#f2c6a0", "#c9b6e4", "#a8d5ba", "#f4a7a7", "#ffe29a", "#b5c7d3"];
  const piso = estampa("pedra", "#cfc7b8", 26, 6), calcada = estampa("concreto", "#d6d1c7", 40, 2);
  return <>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 1.4]} receiveShadow><planeGeometry args={[40, 9.2]} /><meshStandardMaterial map={piso} normalMap={piso.userData.normal} roughnessMap={piso.userData.rug} roughness={0.85} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.17, -7.4]} receiveShadow><planeGeometry args={[40, 2.9]} /><meshStandardMaterial map={calcada} normalMap={calcada.userData.normal} roughnessMap={calcada.userData.rug} roughness={0.85} /></mesh>
    <Bk w={40} h={0.16} d={2.9} cor="#cfcac0" p={[0, 0.08, -7.4]} raio={0.02} />
    {Array.from({ length: 13 }, (_, i) => { const x = -15.6 + i * 2.6, a = 3 + ((i * 5) % 4); return <group key={i} position={[x, 0.16, -10.0]}><PredioBlocos cor={cores[i % cores.length]} andares={a} noite={noite} /></group>; })}
    {Array.from({ length: 9 }, (_, i) => { const x = -16 + i * 4, a = 7 + ((i * 3) % 4); return <group key={"t" + i} position={[x, 0, -17]} scale={1.3}><PredioBlocos cor={cores[(i + 3) % cores.length]} andares={a} noite={noite} /></group>; })}
    {[-10.4, -5.2, 5.2, 10.4].map((x) => <group key={"a" + x} position={[x, 0.16, -6.6]}><BkT w={0.9} h={0.4} d={0.9} tex={estampa("tijolo", "#b55d3c", 1, 0.5)} p={[0, 0.2, 0]} /><Bk w={0.8} h={0.06} d={0.8} cor="#6b4a2a" p={[0, 0.41, 0]} raio={0.02} /><group scale={0.55} position={[0, 0.4, 0]}><ArvoreBlocos semente={Math.abs(x) * 3} /></group></group>)}
    <group position={[-2.4, 0.16, -7.0]}>
      {[-0.8, 0.8].map((x) => <Bk key={x} w={0.08} h={2.0} d={0.08} cor="#3d4152" p={[x, 1.0, -0.3]} raio={0.02} />)}
      <Bk w={1.9} h={0.08} d={0.9} cor="#3d4152" p={[0, 2.02, 0]} raio={0.02} />
      <Bk w={1.7} h={1.4} d={0.04} cor="#cfe9ff" p={[0, 1.15, -0.32]} rug={0.05} raio={0.01} />
      <Bk w={1.4} h={0.08} d={0.36} cor="#b5651d" p={[0, 0.48, -0.1]} raio={0.02} />
      <Bk w={0.5} h={0.5} d={0.06} cor="#ffd23f" p={[0.6, 1.6, -0.29]} emissivo="#ffd23f" ei={noite ? 1.5 : 0.2} raio={0.02} />
    </group>
  </>;
};
const Mesa: React.FC<{ s: number }> = ({ s }) => <group scale={s}>{[0, 1, 2, 3].map((i) => <Bk key={i} w={4 - i * 0.6 + (i % 2) * 0.3} h={0.9} d={3 - i * 0.4} cor={i % 2 ? "#d9874a" : "#c96f3b"} p={[i * 0.15, 0.45 + i * 0.88, 0]} raio={0.1} />)}</group>;

/** Monta os detalhes e a vida do lugar (posições fora do miolo onde ficam os personagens). */
export const ExtrasBlocos: React.FC<ExtrasProps> = ({ lugar, hora, t, noite, neve, escala = 1 }) => {
  const anoitece = noite || hora === "anoitecer";
  void Moeda; void Gema; void ChaoCheio; void Mesa; // guardados para um tema de jogo/voxel
  const comum = <>
    {!noite && lugar !== "espaco" && <Figurantes t={t} z={lugar === "cidade" ? -2.55 : -4.6} sp={lugar === "cidade" ? 0.3 : 0.9} escala={escala} />}
  </>;
  let lugarNode: React.ReactNode = null;
  switch (lugar) {
    case "campo": case "escola": lugarNode = <>
      {lugar === "campo" && <G p={[-7.5, 0, -10]}><Moinho t={t} /></G>}
      {lugar === "campo" && <G p={[-5.4, 0, -8.6]} r={0.4}><Fazendinha /></G>}
      <G p={[2.9, 0, -2.6]}><CaixaCorreio /></G>
      <Caminho de={[0.6, 0, -2.4]} ate={[1.5, 0, -8]} />
      {lugar === "escola" && <><G p={[4.8, 0, -1.2]} r={-0.5}><Escorregador /></G><G p={[-5.0, 0, -1.6]} r={0.3}><Balanco t={t} /></G><G p={[-3.2, 0, -6.5]}><Bandeira t={t} cor="#2a9d8f" alt={3.6} /></G></>}
      {!neve && [0, 1, 2].map((i) => <Balao key={i} t={t} i={i} cor={["#ff006e", "#ffbe0b", "#3a86ff"][i]} p={[-4.4 + i * 0.5, 1.4, -3.4 - i * 0.3]} />)}
    </>; break;
    case "cidade": lugarNode = <>
      <Quarteirao noite={anoitece} />
      <BkT w={60} h={0.16} d={0.3} tex={estampa("concreto", "#b8b3aa", 40, 0.2)} p={[0, 0.08, -3.3]} />
      <BkT w={60} h={0.16} d={0.3} tex={estampa("concreto", "#b8b3aa", 40, 0.2)} p={[0, 0.08, -5.9]} />
      {Array.from({ length: 6 }, (_, i) => <Bk key={i} w={0.45} h={0.02} d={2.2} cor="#f4f1ea" p={[-1.4 + i * 0.6, 0.025, -4.6]} raio={0.005} />)}
      {Array.from({ length: 14 }, (_, i) => <Bk key={"m" + i} w={0.9} h={0.02} d={0.12} cor="#ffd23f" p={[-14 + i * 2.1, 0.025, -4.6]} raio={0.005} />)}
      <G p={[2.4, 0, -3.1]}><Semaforo t={t} /></G>
      <G p={[-3.6, 0, -2.4]}><Banco /></G>
      <G p={[4.4, 0, -2.4]}><Lixeira /></G>
      <G p={[-5.6, 0, -2.3]}><Hidrante /></G>
      <G p={[6.2, 0, -7.5]} r={-0.3}><Painel t={t} noite={anoitece} /></G>
      <G p={[-6.6, 0, -1.2]}><Fonte t={t} /></G>
    </>; break;
    case "floresta": case "montanha": lugarNode = <>
      <G p={[-3.8, 0, -1.4]}><Fogueira t={t} noite={anoitece} /></G>
      <G p={[-4.8, 0, -0.6]} r={0.5}><Tronco /></G>
      {[[3.2, -1.2], [4.1, -0.4], [-2.9, -3.6], [5.6, -3.0], [2.7, -4.8]].map(([x, z], i) => <G key={i} p={[x, 0, z]} r={i}><Cogumelo s={0.8 + (i % 3) * 0.3} /></G>)}
    </>; break;
    case "praia": lugarNode = <>
      <G p={[-3.6, 0, -1.8]}><GuardaSol cor="#ff006e" /></G><G p={[-3.1, 0, -1.4]} r={0.3}><Toalha cor="#3a86ff" /></G>
      <G p={[4.2, 0, -2.2]}><GuardaSol cor="#ffbe0b" /></G><G p={[3.6, 0, -1.6]} r={-0.4}><Toalha cor="#06d6a0" /></G>
      <G p={[2.8, 0, -0.2]}><CasteloAreia /></G>
      <G p={[-2.5, 0, -11]} r={1.2}><Barco t={t} /></G>
    </>; break;
    case "castelo": lugarNode = <>
      {[-2.6, 2.6].map((x) => <G key={x} p={[x, 0, -3.2]}><Tocha t={t} noite={anoitece} /></G>)}
      {[-5.5, 5.5].map((x, i) => <G key={"b" + x} p={[x, 0, -6]}><Bandeira t={t + i} cor={i ? "#7b5ea7" : "#e63946"} alt={3.2} /></G>)}
    </>; break;
    case "deserto": lugarNode = <><G p={[7, ALTURA_CANION, -18]} r={0.3}><Piramide /></G><G p={[-4.6, 0, -2.8]}><Poco /></G></>; break;
    case "espaco": lugarNode = <>
      {[[-4.2, 1.6, -3.5, "#8338ec"], [4.6, 2.2, -4.5, "#3a86ff"], [-1.8, 3.4, -8, "#ff006e"]].map(([x, y, z, c], i) => <G key={i} p={[Number(x), Number(y), Number(z)]}><Plataforma t={t} f={i * 2} cor={String(c)} /></G>)}
      {[[3.2, -1.4, "#9be7ff"], [-3.4, -0.6, "#ff8fb1"], [5.6, -3.2, "#c77dff"]].map(([x, z, c], i) => <G key={"c" + i} p={[Number(x), 0, Number(z)]}><Cristal cor={String(c)} /></G>)}
      <G p={[-6.5, 0, -7]}><Foguete t={t} /></G>
    </>; break;
  }
  return <>{comum}{lugarNode}<MaisDetalhes lugar={lugar} t={t} noite={anoitece} neve={neve} /></>;
};
