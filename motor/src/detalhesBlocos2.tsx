// Segunda leva de detalhes do tema Blocos (tudo em blocos foscos, animado pelo tempo):
// campo: horta com canteiros, espantalho, casinha de passarinho, canteiro de flores, banco · escola: cesta de
// basquete, ônibus escolar, bancos · floresta: barraca de acampamento, tocos, samambaias, folhas no chão ·
// praia: torre de salva-vidas, cadeira de praia, bola, caixa térmica, estrelas-do-mar · cidade: carros
// estacionados, banca de jornal, bicicletário, cones, bueiro, placas · castelo: barracas de feira com frutas,
// barris, poço · deserto: oásis com palmeiras e tenda · montanha: cabana de troncos e boneco de neve.
import React, { useMemo } from "react";
import { CarroCartoon } from "./carroCartoon";
import * as THREE from "three";
import { Bk, BkT, estampa, PalmeiraBlocos } from "./mundoBlocos";
import { aleatorio } from "./tempo";

type V3 = [number, number, number];
const G: React.FC<{ p?: V3; r?: number; s?: number; children: React.ReactNode }> = ({ p = [0, 0, 0], r = 0, s = 1, children }) => <group position={p} rotation={[0, r, 0]} scale={s}>{children}</group>;
const tom = (c: string, k: number) => "#" + new THREE.Color(c).multiplyScalar(k).getHexString();

// ---------------------------------------------------------------- campo / escola
const Horta: React.FC<{ t: number }> = ({ t }) => (
  <group>
    <BkT w={3.0} h={0.16} d={2.0} tex={estampa("tabua", "#8a5a3b", 3, 0.3)} p={[0, 0.08, 0]} />
    <Bk w={2.8} h={0.1} d={1.8} cor="#5b3a22" p={[0, 0.17, 0]} raio={0.02} />
    {[-0.6, 0, 0.6].map((z, l) => Array.from({ length: 6 }, (_, i) => { const x = -1.15 + i * 0.46; return <group key={l + "" + i} position={[x, 0.22, z]} rotation={[0, 0, Math.sin(t * 2 + i + l) * 0.06]}>
      {l === 1 ? <><Bk w={0.26} h={0.2} d={0.26} cor="#6fbf5c" p={[0, 0.1, 0]} raio={0.08} /><Bk w={0.18} h={0.14} d={0.18} cor="#8fd16f" p={[0, 0.24, 0]} raio={0.06} /></>
        : <><Bk w={0.08} h={0.12} d={0.08} cor="#ff8c42" p={[0, 0.03, 0]} raio={0.02} />{[-1, 0, 1].map((k) => <Bk key={k} w={0.04} h={0.22} d={0.04} cor="#4caf50" p={[k * 0.04, 0.18, 0]} r={[0, 0, k * 0.3]} raio={0.01} />)}</>}
    </group>; }))}
  </group>
);
const Espantalho: React.FC<{ t: number }> = ({ t }) => (
  <group rotation={[0, 0, Math.sin(t * 1.2) * 0.03]}>
    <Bk w={0.1} h={1.9} d={0.1} cor="#7a4f30" p={[0, 0.95, 0]} raio={0.02} />
    <Bk w={1.4} h={0.09} d={0.09} cor="#7a4f30" p={[0, 1.4, 0]} raio={0.02} />
    <Bk w={0.6} h={0.6} d={0.32} cor="#4a7fb5" p={[0, 1.3, 0]} raio={0.05} />
    {[-1, 1].map((s) => <Bk key={s} w={0.36} h={0.22} d={0.22} cor="#c0392b" p={[s * 0.5, 1.4, 0]} raio={0.04} />)}
    {[-1, 1].map((s) => <Bk key={"p" + s} w={0.08} h={0.16} d={0.06} cor="#e9c46a" p={[s * 0.72, 1.32, 0]} raio={0.02} />)}
    <Bk w={0.4} h={0.4} d={0.36} cor="#f1d8a8" p={[0, 1.85, 0]} raio={0.08} />
    {[-0.08, 0.08].map((x) => <Bk key={x} w={0.06} h={0.06} d={0.02} cor="#2b2b2b" p={[x, 1.9, 0.19]} raio={0.01} />)}
    <Bk w={0.6} h={0.05} d={0.6} cor="#c9a24a" p={[0, 2.06, 0]} raio={0.02} /><Bk w={0.34} h={0.22} d={0.34} cor="#c9a24a" p={[0, 2.18, 0]} raio={0.04} />
    <group position={[0.62, 1.55, 0]} rotation={[0, 0, Math.sin(t * 7) * 0.2]}><Bk w={0.14} h={0.1} d={0.1} cor="#2b2b3a" raio={0.03} /></group>
  </group>
);
const CasaPassarinho: React.FC<{ t: number }> = ({ t }) => (
  <group>
    <Bk w={0.08} h={1.5} d={0.08} cor="#7a4f30" p={[0, 0.75, 0]} raio={0.02} />
    <Bk w={0.4} h={0.36} d={0.36} cor="#ffd6a5" p={[0, 1.65, 0]} raio={0.03} />
    {[-1, 1].map((s) => <Bk key={s} w={0.3} h={0.04} d={0.44} cor="#c8553d" p={[s * 0.12, 1.9, 0]} r={[0, 0, -s * 0.6]} raio={0.01} />)}
    <Bk w={0.1} h={0.1} d={0.02} cor="#2b2b2b" p={[0, 1.67, 0.19]} raio={0.04} />
    {Math.floor(t * 0.8) % 2 === 0 && <Bk w={0.1} h={0.08} d={0.12} cor="#ef476f" p={[0, 1.6, 0.26]} raio={0.03} />}
  </group>
);
const Canteiro: React.FC = () => {
  const f = useMemo(() => { const r = aleatorio(13); return Array.from({ length: 14 }, () => [(r() - 0.5) * 1.3, (r() - 0.5) * 0.5, Math.floor(r() * 5)]); }, []);
  return <group>
    {[[0, 0.42, 1.6, 0.1], [0, -0.42, 1.6, 0.1], [0.8, 0, 0.1, 0.94], [-0.8, 0, 0.1, 0.94]].map(([x, z, w, d], i) => <Bk key={i} w={w} h={0.2} d={d} cor="#cfc8bc" p={[x, 0.1, z]} raio={0.02} />)}
    <Bk w={1.5} h={0.12} d={0.74} cor="#5b3a22" p={[0, 0.08, 0]} raio={0.02} />
    {f.map(([x, z, c], i) => <group key={i} position={[x, 0.14, z]}><Bk w={0.03} h={0.2} d={0.03} cor="#4caf50" p={[0, 0.1, 0]} raio={0.01} /><Bk w={0.1} h={0.08} d={0.1} cor={["#ff6fa5", "#ffd23f", "#ffffff", "#c77dff", "#ff8c42"][c]} p={[0, 0.22, 0]} raio={0.03} /></group>)}
  </group>;
};
const Banco: React.FC = () => <group>{[-0.55, 0.55].map((x) => <Bk key={x} w={0.1} h={0.42} d={0.4} cor="#3d4152" p={[x, 0.21, 0]} raio={0.02} />)}<BkT w={1.4} h={0.08} d={0.42} tex={estampa("tabua", "#b5651d", 1, 1)} p={[0, 0.45, 0]} /><BkT w={1.4} h={0.32} d={0.07} tex={estampa("tabua", "#b5651d", 1, 1)} p={[0, 0.72, -0.18]} /></group>;
const Basquete: React.FC = () => (
  <group>
    <Bk w={0.14} h={2.8} d={0.14} cor="#3d4152" p={[0, 1.4, 0]} raio={0.03} />
    <Bk w={1.1} h={0.75} d={0.06} cor="#ffffff" p={[0, 2.9, 0.25]} raio={0.02} />
    <Bk w={0.46} h={0.34} d={0.07} cor="#e63946" p={[0, 2.8, 0.26]} raio={0.01} /><Bk w={0.38} h={0.26} d={0.08} cor="#ffffff" p={[0, 2.8, 0.26]} raio={0.01} />
    <mesh position={[0, 2.55, 0.5]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.2, 0.025, 6, 16]} /><meshStandardMaterial color="#ff6b00" roughness={0.7} /></mesh>
    {[0, 1, 2, 3, 4, 5].map((i) => { const a = (i / 6) * Math.PI * 2; return <Bk key={i} w={0.02} h={0.3} d={0.02} cor="#ffffff" p={[Math.cos(a) * 0.17, 2.4, 0.5 + Math.sin(a) * 0.17]} raio={0.005} />; })}
    <Bk w={0.26} h={0.26} d={0.26} cor="#ff8c42" p={[0.5, 0.13, 0.7]} raio={0.12} />
  </group>
);
const OnibusEscolar: React.FC<{ noite: boolean }> = ({ noite }) => (
  <group>
    <Bk w={1.3} h={1.2} d={3.6} cor="#ffc93c" p={[0, 0.95, 0]} raio={0.12} />
    <Bk w={1.25} h={0.5} d={0.8} cor="#ffc93c" p={[0, 0.6, 2.1]} raio={0.1} />
    <Bk w={1.32} h={0.08} d={3.62} cor="#1b1b1b" p={[0, 0.75, 0]} raio={0.01} />
    {[-1.2, -0.6, 0, 0.6, 1.2].map((z) => [-1, 1].map((s) => <Bk key={z + "" + s} w={0.04} h={0.36} d={0.46} cor="#bfe3ff" p={[s * 0.65, 1.25, z]} rug={0.1} raio={0.02} />))}
    <Bk w={1.1} h={0.42} d={0.05} cor="#bfe3ff" p={[0, 1.25, 1.81]} rug={0.1} raio={0.02} />
    {[[-0.6, 1.4], [0.6, 1.4], [-0.6, -1.1], [0.6, -1.1]].map(([x, z], i) => <mesh key={i} position={[x, 0.3, z]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.3, 0.3, 0.2, 14]} /><meshStandardMaterial color="#222" roughness={0.9} /></mesh>)}
    {[-0.4, 0.4].map((x) => <Bk key={x} w={0.18} h={0.14} d={0.05} cor="#fff6c2" p={[x, 0.65, 2.52]} emissivo="#fff0a0" ei={noite ? 3 : 0.3} raio={0.03} />)}
    <Bk w={0.5} h={0.1} d={0.02} cor="#1b1b1b" p={[0, 1.65, 1.82]} raio={0.01} />
  </group>
);

// ---------------------------------------------------------------- floresta
const Barraca: React.FC = () => (
  <group>
    {[-1, 1].map((s) => <Bk key={s} w={1.0} h={0.06} d={1.7} cor={s > 0 ? "#2a9d8f" : "#248a7e"} p={[s * 0.35, 0.5, 0]} r={[0, 0, -s * 0.95]} raio={0.02} />)}
    <mesh position={[0, 0.5, 0.85]} rotation={[0, 0, 0]}><shapeGeometry args={[(() => { const f = new THREE.Shape(); f.moveTo(-0.7, -0.5); f.lineTo(0, 0.42); f.lineTo(0.7, -0.5); f.closePath(); return f; })()]} /><meshStandardMaterial color="#f4a261" side={THREE.DoubleSide} roughness={0.9} /></mesh>
    <mesh position={[0, 0.3, 0.86]}><shapeGeometry args={[(() => { const f = new THREE.Shape(); f.moveTo(-0.22, -0.3); f.lineTo(0, 0.2); f.lineTo(0.22, -0.3); f.closePath(); return f; })()]} /><meshStandardMaterial color="#3d2b22" side={THREE.DoubleSide} /></mesh>
    {[-0.8, 0.8].map((z) => <Bk key={z} w={0.05} h={1.0} d={0.05} cor="#7a4f30" p={[0, 0.5, z]} raio={0.01} />)}
    <Bk w={0.7} h={0.3} d={0.4} cor="#b5651d" p={[1.1, 0.15, 0.6]} raio={0.05} />
  </group>
);
const Toco: React.FC<{ s: number }> = ({ s }) => <group scale={s}><mesh position={[0, 0.2, 0]} castShadow><cylinderGeometry args={[0.28, 0.32, 0.4, 8]} /><meshStandardMaterial color="#7a4f30" roughness={0.9} /></mesh><mesh position={[0, 0.405, 0]}><cylinderGeometry args={[0.26, 0.26, 0.01, 8]} /><meshStandardMaterial color="#d9a96b" roughness={0.9} /></mesh><Bk w={0.2} h={0.06} d={0.14} cor="#5f9e4f" p={[0.1, 0.42, 0.05]} raio={0.02} /></group>;
const Samambaia: React.FC<{ t: number; f: number }> = ({ t, f }) => <group rotation={[0, f, Math.sin(t * 1.5 + f) * 0.05]}>{Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2; return <Bk key={i} w={0.12} h={0.04} d={0.6} cor={tom("#3f8f3a", 0.9 + (i % 3) * 0.08)} p={[Math.sin(a) * 0.25, 0.18, Math.cos(a) * 0.25]} r={[-0.5, a, 0]} raio={0.02} />; })}</group>;
const FolhasChao: React.FC = () => {
  const m = useMemo(() => {
    const r = aleatorio(71); const n = 120; const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.14, 0.015, 0.09), new THREE.MeshStandardMaterial({ roughness: 0.9 }), n);
    const o = new THREE.Object3D(); const c = new THREE.Color();
    for (let i = 0; i < n; i++) { o.position.set((r() - 0.5) * 16, 0.01, -8 + r() * 11); o.rotation.set(0, r() * 3, 0); o.updateMatrix(); inst.setMatrixAt(i, o.matrix); inst.setColorAt(i, c.set(["#a0522d", "#c97b2f", "#7a5a2a", "#6b8e23"][Math.floor(r() * 4)])); }
    inst.receiveShadow = true; return inst;
  }, []);
  return <primitive object={m} />;
};

// ---------------------------------------------------------------- praia
const TorreSalvaVidas: React.FC = () => (
  <group>
    {[[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]].map(([x, z], i) => <Bk key={i} w={0.1} h={1.6} d={0.1} cor="#f4f1ea" p={[x, 0.8, z]} raio={0.02} />)}
    <BkT w={1.3} h={0.1} d={1.3} tex={estampa("tabua", "#e63946", 1, 1)} p={[0, 1.65, 0]} />
    <Bk w={1.2} h={0.7} d={1.2} cor="#e63946" p={[0, 2.05, 0]} raio={0.04} />
    <Bk w={0.8} h={0.35} d={0.04} cor="#bfe3ff" p={[0, 2.12, 0.61]} rug={0.1} raio={0.02} />
    <Bk w={1.5} h={0.1} d={1.5} cor="#f4f1ea" p={[0, 2.45, 0]} raio={0.03} />
    {[0, 1, 2, 3, 4].map((i) => <Bk key={"e" + i} w={0.7} h={0.05} d={0.1} cor="#f4f1ea" p={[0, 0.25 + i * 0.3, 0.95]} raio={0.01} />)}
    {[-0.3, 0.3].map((x) => <Bk key={"t" + x} w={0.06} h={1.7} d={0.06} cor="#f4f1ea" p={[x, 0.85, 0.95]} r={[-0.2, 0, 0]} raio={0.01} />)}
    <Bk w={0.04} h={1.0} d={0.04} cor="#3d4152" p={[0.5, 2.95, 0]} raio={0.01} /><Bk w={0.4} h={0.26} d={0.02} cor="#ffd23f" p={[0.72, 3.3, 0]} raio={0.01} />
  </group>
);
const CadeiraPraia: React.FC<{ cor: string }> = ({ cor }) => <group>{Array.from({ length: 4 }, (_, i) => <Bk key={i} w={0.6} h={0.04} d={0.18} cor={i % 2 ? "#ffffff" : cor} p={[0, 0.32, -0.27 + i * 0.18]} raio={0.01} />)}{Array.from({ length: 3 }, (_, i) => <Bk key={"c" + i} w={0.6} h={0.18} d={0.04} cor={i % 2 ? "#ffffff" : cor} p={[0, 0.48 + i * 0.17, -0.42 - i * 0.07]} r={[-0.4, 0, 0]} raio={0.01} />)}{[[-0.28, 0.3], [0.28, 0.3], [-0.28, -0.4], [0.28, -0.4]].map(([x, z], i) => <Bk key={"p" + i} w={0.04} h={0.32} d={0.04} cor="#c9c3b8" p={[x, 0.16, z]} raio={0.01} />)}</group>;
const BolaPraia: React.FC<{ t: number }> = ({ t }) => <group position={[0, 0.22 + Math.abs(Math.sin(t * 2.4)) * 0.25, 0]} rotation={[t, t * 0.7, 0]}>{[0, 1, 2, 3].map((i) => <mesh key={i} rotation={[0, (i * Math.PI) / 2, 0]}><sphereGeometry args={[0.22, 12, 10, 0, Math.PI / 2]} /><meshStandardMaterial color={["#e63946", "#ffffff", "#3a86ff", "#ffd23f"][i]} roughness={0.85} /></mesh>)}</group>;
const Termica: React.FC = () => <group><Bk w={0.6} h={0.4} d={0.4} cor="#3a86ff" p={[0, 0.2, 0]} raio={0.05} /><Bk w={0.62} h={0.08} d={0.42} cor="#ffffff" p={[0, 0.42, 0]} raio={0.03} /><Bk w={0.3} h={0.05} d={0.05} cor="#2b2b2b" p={[0, 0.5, 0]} raio={0.01} /></group>;
const EstrelaMar: React.FC<{ cor: string }> = ({ cor }) => <group>{[0, 1, 2, 3, 4].map((i) => <Bk key={i} w={0.08} h={0.04} d={0.22} cor={cor} p={[Math.sin((i * 2 * Math.PI) / 5) * 0.09, 0.02, Math.cos((i * 2 * Math.PI) / 5) * 0.09]} r={[0, (i * 2 * Math.PI) / 5, 0]} raio={0.015} />)}</group>;

// ---------------------------------------------------------------- cidade
const CarroParado: React.FC<{ cor: string }> = ({ cor }) => <CarroCartoon cor={cor} detalhe={0} semente={cor.length * 5 + cor.charCodeAt(2)} />;
const Banca: React.FC<{ noite: boolean }> = ({ noite }) => (
  <group>
    <Bk w={1.6} h={1.5} d={1.0} cor="#2a9d8f" p={[0, 0.75, 0]} raio={0.05} />
    <Bk w={1.8} h={0.1} d={1.3} cor="#21867a" p={[0, 1.55, 0.1]} raio={0.03} />
    <Bk w={1.4} h={0.8} d={0.05} cor="#3d2b22" p={[0, 0.85, 0.51]} raio={0.02} />
    {Array.from({ length: 8 }, (_, i) => <Bk key={i} w={0.28} h={0.34} d={0.03} cor={["#e63946", "#ffd23f", "#3a86ff", "#06d6a0", "#ff8fb1", "#ffffff", "#8338ec", "#ff8c42"][i]} p={[-0.5 + (i % 4) * 0.33, 1.05 - Math.floor(i / 4) * 0.38, 0.54]} raio={0.01} />)}
    <Bk w={1.2} h={0.22} d={0.04} cor="#ffd23f" p={[0, 1.38, 0.53]} emissivo="#ffd23f" ei={noite ? 1.4 : 0.1} raio={0.02} />
  </group>
);
const Bicicletario: React.FC = () => <group><Bk w={1.6} h={0.06} d={0.06} cor="#9aa0a8" p={[0, 0.5, 0]} raio={0.01} />{[0, 1, 2].map((i) => <group key={i} position={[-0.5 + i * 0.5, 0, 0.1]}>{[-0.28, 0.28].map((z) => <mesh key={z} position={[0, 0.3, z]}><torusGeometry args={[0.26, 0.025, 6, 16]} /><meshStandardMaterial color="#2b2b2b" roughness={0.8} /></mesh>)}<Bk w={0.05} h={0.05} d={0.6} cor={["#e63946", "#3a86ff", "#06d6a0"][i]} p={[0, 0.48, 0]} raio={0.01} /><Bk w={0.05} h={0.3} d={0.05} cor={["#e63946", "#3a86ff", "#06d6a0"][i]} p={[0, 0.5, 0.2]} raio={0.01} /><Bk w={0.2} h={0.04} d={0.04} cor="#2b2b2b" p={[0, 0.66, 0.24]} raio={0.01} /></group>)}</group>;
const Cone: React.FC = () => <group><Bk w={0.34} h={0.04} d={0.34} cor="#ff6b00" p={[0, 0.02, 0]} raio={0.01} /><mesh position={[0, 0.25, 0]}><coneGeometry args={[0.13, 0.46, 8]} /><meshStandardMaterial color="#ff6b00" roughness={0.85} /></mesh><mesh position={[0, 0.25, 0]}><cylinderGeometry args={[0.09, 0.1, 0.07, 8]} /><meshStandardMaterial color="#ffffff" roughness={0.85} /></mesh></group>;
const Placa: React.FC<{ cor: string; texto?: string }> = ({ cor }) => <group><Bk w={0.07} h={2.0} d={0.07} cor="#9aa0a8" p={[0, 1.0, 0]} raio={0.01} /><Bk w={0.7} h={0.22} d={0.04} cor={cor} p={[0.25, 1.9, 0]} raio={0.02} /><Bk w={0.5} h={0.04} d={0.05} cor="#ffffff" p={[0.25, 1.9, 0]} raio={0.005} /></group>;

// ---------------------------------------------------------------- castelo / deserto / montanha
const BarracaFeira: React.FC<{ cor: string; t: number }> = ({ cor, t }) => (
  <group>
    {[[-0.75, -0.45], [0.75, -0.45], [-0.75, 0.45], [0.75, 0.45]].map(([x, z], i) => <Bk key={i} w={0.08} h={1.6} d={0.08} cor="#7a4f30" p={[x, 0.8, z]} raio={0.02} />)}
    {Array.from({ length: 6 }, (_, i) => <Bk key={"t" + i} w={0.3} h={0.06} d={1.2} cor={i % 2 ? "#ffffff" : cor} p={[-0.75 + i * 0.3, 1.68 + Math.sin(t * 3 + i) * 0.01, 0]} r={[0.15, 0, 0]} raio={0.01} />)}
    <BkT w={1.6} h={0.5} d={0.8} tex={estampa("tabua", "#a7744a", 2, 1)} p={[0, 0.5, 0.1]} />
    {Array.from({ length: 10 }, (_, i) => <Bk key={"f" + i} w={0.14} h={0.14} d={0.14} cor={["#e63946", "#ffd23f", "#ff8c42", "#6fbf5c"][i % 4]} p={[-0.6 + (i % 5) * 0.3, 0.82, -0.05 + Math.floor(i / 5) * 0.25]} raio={0.06} />)}
  </group>
);
const Barril: React.FC = () => <group><mesh position={[0, 0.35, 0]} castShadow><cylinderGeometry args={[0.28, 0.28, 0.7, 10]} /><meshStandardMaterial map={estampa("tabua", "#8a5a3b", 2, 1)} roughness={0.9} /></mesh>{[0.12, 0.58].map((y) => <mesh key={y} position={[0, y, 0]}><cylinderGeometry args={[0.29, 0.29, 0.05, 10]} /><meshStandardMaterial color="#3d4152" roughness={0.8} /></mesh>)}</group>;
const Oasis: React.FC<{ t: number }> = ({ t }) => (
  <group>
    <mesh position={[0, 0.05, 0]}><cylinderGeometry args={[1.6, 1.6, 0.04, 20]} /><meshStandardMaterial color="#3aa0d8" roughness={0.15} transparent opacity={0.9} /></mesh>
    {Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 2; return <Bk key={i} w={0.4} h={0.14} d={0.3} cor={i % 2 ? "#8fbf5c" : "#6fae4a"} p={[Math.cos(a) * 1.7, 0.07, Math.sin(a) * 1.7]} r={[0, -a, 0]} raio={0.04} />; })}
    {[[-1.4, -1.1, 0], [1.5, -0.9, 1], [0.2, -1.8, 2]].map(([x, z, i]) => <group key={i} position={[x, 0, z]} rotation={[0, 0, Math.sin(t * 1.3 + i) * 0.03]}><PalmeiraBlocos /></group>)}
  </group>
);
const Tenda: React.FC = () => <group><mesh position={[0, 0.8, 0]} rotation={[0, Math.PI / 4, 0]} castShadow><coneGeometry args={[1.4, 1.6, 4]} /><meshStandardMaterial map={estampa("tabua", "#e9d5b0", 2, 2)} roughness={0.95} /></mesh><Bk w={0.5} h={0.7} d={0.04} cor="#7a2e2e" p={[0, 0.35, 0.95]} raio={0.02} /><Bk w={0.06} h={2.0} d={0.06} cor="#7a4f30" p={[0, 1.0, 0]} raio={0.01} /><Bk w={0.4} h={0.25} d={0.02} cor="#c0392b" p={[0.2, 1.85, 0]} raio={0.01} /></group>;
const Cabana: React.FC<{ noite: boolean; neve: boolean }> = ({ noite, neve }) => (
  <group>
    {Array.from({ length: 6 }, (_, i) => <group key={i}>{[-1, 1].map((s) => <mesh key={s} position={[0, 0.15 + i * 0.27, s * 0.9]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.14, 0.14, 2.4, 8]} /><meshStandardMaterial color={i % 2 ? "#8a5a3b" : "#7a4f30"} roughness={0.9} /></mesh>)}{[-1, 1].map((s) => <mesh key={"l" + s} position={[s * 1.1, 0.28 + i * 0.27, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.14, 0.14, 2.0, 8]} /><meshStandardMaterial color={i % 2 ? "#7a4f30" : "#8a5a3b"} roughness={0.9} /></mesh>)}</group>)}
    {[-1, 1].map((s) => <Bk key={"t" + s} w={1.5} h={0.14} d={2.3} cor={neve ? "#f4f8fc" : "#5d4037"} p={[s * 0.62, 2.05, 0]} r={[0, 0, -s * 0.62]} raio={0.04} />)}
    <Bk w={0.5} h={0.9} d={0.08} cor="#5d4037" p={[0, 0.5, 1.02]} raio={0.03} />
    {[-0.6, 0.6].map((x) => <Bk key={x} w={0.36} h={0.34} d={0.06} cor="#fff3c4" p={[x, 0.95, 1.02]} emissivo="#ffb347" ei={noite ? 2.2 : 0.2} raio={0.02} />)}
    <BkT w={0.36} h={0.9} d={0.36} tex={estampa("pedra", "#9e9aa6", 1, 2)} p={[0.7, 2.2, -0.4]} />
  </group>
);
const BonecoNeve: React.FC<{ t: number }> = ({ t }) => (
  <group rotation={[0, Math.sin(t * 0.5) * 0.1, 0]}>
    <Bk w={0.8} h={0.7} d={0.8} cor="#ffffff" p={[0, 0.35, 0]} raio={0.3} />
    <Bk w={0.6} h={0.55} d={0.6} cor="#ffffff" p={[0, 0.95, 0]} raio={0.24} />
    <Bk w={0.44} h={0.42} d={0.44} cor="#ffffff" p={[0, 1.42, 0]} raio={0.18} />
    {[-0.08, 0.08].map((x) => <Bk key={x} w={0.06} h={0.06} d={0.03} cor="#1b1b1b" p={[x, 1.48, 0.22]} raio={0.02} />)}
    <mesh position={[0, 1.42, 0.3]} rotation={[Math.PI / 2, 0, 0]}><coneGeometry args={[0.05, 0.22, 6]} /><meshStandardMaterial color="#ff8c42" roughness={0.8} /></mesh>
    <Bk w={0.66} h={0.12} d={0.66} cor="#e63946" p={[0, 1.2, 0]} raio={0.04} />
    <Bk w={0.12} h={0.4} d={0.08} cor="#e63946" p={[0.2, 1.0, 0.3]} raio={0.03} />
    {[-1, 1].map((s) => <Bk key={s} w={0.5} h={0.05} d={0.05} cor="#7a4f30" p={[s * 0.5, 1.05, 0]} r={[0, 0, s * 0.5]} raio={0.01} />)}
    <Bk w={0.4} h={0.05} d={0.4} cor="#1b1b1b" p={[0, 1.64, 0]} raio={0.01} /><Bk w={0.26} h={0.24} d={0.26} cor="#1b1b1b" p={[0, 1.78, 0]} raio={0.02} />
  </group>
);

/** Segunda leva de detalhes por lugar (posições fora do miolo dos personagens e do caminho). */
export const MaisDetalhes: React.FC<{ lugar: string; t: number; noite: boolean; neve: boolean }> = ({ lugar, t, noite, neve }) => {
  switch (lugar) {
    case "campo": return <>
      {!neve && <G p={[3.5, 0, -5.8]} r={-0.1}><Horta t={t} /></G>}
      <G p={[6.0, 0, -6.8]} r={-0.5}><Espantalho t={t} /></G>
      <G p={[3.4, 0, -3.3]}><CasaPassarinho t={t} /></G>
      {!neve && <G p={[-3.3, 0, -3.6]} r={0.15}><Canteiro /></G>}
      <G p={[-4.9, 0, -2.4]} r={0.4}><Banco /></G>
    </>;
    case "escola": return <>
      <G p={[6.6, 0, -3.0]} r={-0.6}><Basquete /></G>
      <G p={[-7.4, 0, -3.6]} r={0.3}><OnibusEscolar noite={noite} /></G>
      <G p={[3.2, 0, -3.6]}><Banco /></G>
      {!neve && <G p={[-3.4, 0, -4.2]}><Canteiro /></G>}
    </>;
    case "floresta": return <>
      <G p={[4.8, 0, -3.4]} r={-0.6}><Barraca /></G>
      {[[3.0, -2.6, 0.9], [-3.0, -3.2, 1.2], [5.8, -1.0, 0.8], [-5.5, -4.0, 1.0]].map(([x, z, s], i) => <G key={i} p={[x, 0, z]}><Toco s={s} /></G>)}
      {[[2.8, -0.8], [-2.9, -1.0], [3.8, 0.6], [-3.6, 0.8], [6.2, -2.6], [-6.4, -1.6], [4.4, -4.6], [-4.4, -4.8]].map(([x, z], i) => <G key={"s" + i} p={[x, 0, z]}><Samambaia t={t} f={i * 1.3} /></G>)}
      <FolhasChao />
    </>;
    case "praia": return <>
      <G p={[6.4, 0, -3.4]} r={-0.4}><TorreSalvaVidas /></G>
      <G p={[-4.8, 0, -0.6]} r={0.5}><CadeiraPraia cor="#ff006e" /></G>
      <G p={[5.0, 0, -0.4]} r={-0.6}><CadeiraPraia cor="#06d6a0" /></G>
      <G p={[3.4, 0, 1.2]}><BolaPraia t={t} /></G>
      <G p={[-3.4, 0, 0.6]} r={0.3}><Termica /></G>
      {[[-2.9, 2.0, "#ff8c42"], [4.1, 2.6, "#ff6fa5"], [-5.6, 1.6, "#ffd23f"]].map(([x, z, c], i) => <G key={i} p={[Number(x), 0, Number(z)]} r={i}><EstrelaMar cor={String(c)} /></G>)}
    </>;
    case "cidade": return <>
      {[[-8.2, "#3a86ff"], [-5.4, "#ffd23f"], [5.6, "#06d6a0"], [8.6, "#e63946"]].map(([x, c], i) => <G key={i} p={[Number(x), 0, -5.45]} r={Math.PI / 2}><CarroParado cor={String(c)} /></G>)}
      <G p={[-7.0, 0.16, -7.4]}><Banca noite={noite} /></G>
      <G p={[2.2, 0.16, -7.6]}><Bicicletario /></G>
      {[[1.2, -3.7], [1.8, -3.9], [-1.0, -3.8]].map(([x, z], i) => <G key={"c" + i} p={[x, 0, z]}><Cone /></G>)}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[3.4, 0.022, -4.4]}><circleGeometry args={[0.32, 12]} /><meshStandardMaterial color="#3d3d3d" roughness={0.9} /></mesh>
      <G p={[-3.0, 0, -3.15]}><Placa cor="#2a9d8f" /></G>
      <G p={[7.5, 0, -3.15]}><Placa cor="#3a86ff" /></G>
    </>;
    case "castelo": return <>
      <G p={[-4.4, 0, -3.4]} r={0.3}><BarracaFeira cor="#e63946" t={t} /></G>
      <G p={[4.4, 0, -3.6]} r={-0.3}><BarracaFeira cor="#2a9d8f" t={t + 1} /></G>
      {[[-5.8, -2.6], [-6.2, -2.0], [5.9, -2.4]].map(([x, z], i) => <G key={i} p={[x, 0, z]}><Barril /></G>)}
    </>;
    case "deserto": return <>
      <G p={[6.2, 0, -2.6]}><Oasis t={t} /></G>
      <G p={[-6.8, 0, -3.6]} r={0.4}><Tenda /></G>
    </>;
    case "montanha": return <>
      <G p={[-6.2, 0, -7]} r={0.5}><Cabana noite={noite} neve={neve} /></G>
      {neve && <G p={[4.2, 0, -2.4]} r={-0.4}><BonecoNeve t={t} /></G>}
    </>;
  }
  return null;
};
