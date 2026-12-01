// Cena macro dos germes: chão de "digital" (cristas de pele em listras rosa/roxo/azul), maçaneta gigante com gel,
// dedo que desce, encosta e sobe, e germes cartoon (bolinha com espinhos, olhos e boca) que pulam da maçaneta para
// o dedo e vão embora com ele. Fundo rosa-roxo com bolinhas de luz desfocadas.
import React, { useMemo } from "react";
import * as THREE from "three";
import { aleatorio } from "./tempo";

let texDigital: THREE.CanvasTexture | null = null;
function digital() {
  if (texDigital) return texDigital;
  const S = 1024, c = document.createElement("canvas"); c.width = c.height = S; const g = c.getContext("2d")!;
  g.fillStyle = "#c2407a"; g.fillRect(0, 0, S, S);
  const cores = ["#ff6fa5", "#e0467e", "#7b3cc9", "#4f8be0", "#ff9ec4", "#b03ab5"];
  for (let i = 0; i < 70; i++) { g.strokeStyle = cores[i % cores.length]; g.lineWidth = 9; g.beginPath(); for (let a = 0; a <= 400; a++) { const u = a / 400, r = 20 + i * 14 + Math.sin(u * Math.PI * 6 + i * 0.4) * 6; const x = S / 2 + Math.cos(u * Math.PI * 2) * r * 1.25, y = S * 0.85 + Math.sin(u * Math.PI * 2) * r * 0.8; if (a) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke(); }
  texDigital = new THREE.CanvasTexture(c); texDigital.colorSpace = THREE.SRGBColorSpace; return texDigital;
}

/** germe cartoon próprio: corpo redondo, espinhos com bolinha na ponta, olhos grandes e boca */
export const Germe: React.FC<{ cor: string; t: number; fase: number; esc?: number }> = ({ cor, t, fase, esc = 1 }) => {
  const espinhos = useMemo(() => { const r = aleatorio(Math.round(fase * 100)); return Array.from({ length: 11 }, () => { const th = Math.acos(1 - 2 * r()), ph = r() * Math.PI * 2; return new THREE.Vector3(Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)); }); }, [fase]);
  const sq = 1 + Math.sin(t * 9 + fase) * 0.08, pisca = ((t + fase) % 2.3) < 0.1 ? 0.1 : 1;
  const escuro = "#" + new THREE.Color(cor).multiplyScalar(0.7).getHexString();
  return <group scale={[esc / Math.sqrt(sq), esc * sq, esc / Math.sqrt(sq)]}>
    <mesh castShadow><sphereGeometry args={[0.1, 24, 18]} /><meshPhysicalMaterial color={cor} roughness={0.35} clearcoat={0.6} emissive={cor} emissiveIntensity={0.25} /></mesh>
    {espinhos.map((d, i) => <group key={i} position={d.clone().multiplyScalar(0.1)} quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d)}>
      <mesh position={[0, 0.025, 0]}><cylinderGeometry args={[0.008, 0.012, 0.05, 6]} /><meshStandardMaterial color={escuro} roughness={0.5} /></mesh>
      <mesh position={[0, 0.055, 0]}><sphereGeometry args={[0.016, 8, 6]} /><meshStandardMaterial color={cor} roughness={0.4} emissive={cor} emissiveIntensity={0.3} /></mesh>
    </group>)}
    {[-1, 1].map((s) => <group key={s} position={[s * 0.035, 0.03, 0.085]}>
      <mesh scale={[1, pisca, 1]}><sphereGeometry args={[0.028, 14, 10]} /><meshStandardMaterial color="#ffffff" roughness={0.2} /></mesh>
      <mesh position={[0, 0, 0.022]} scale={[1, pisca, 1]}><sphereGeometry args={[0.013, 10, 8]} /><meshStandardMaterial color="#111" roughness={0.1} /></mesh>
    </group>)}
    <mesh position={[0, -0.03, 0.093]} rotation={[0, 0, Math.PI]}><torusGeometry args={[0.025, 0.007, 6, 14, Math.PI]} /><meshStandardMaterial color="#1a1a1a" /></mesh>
  </group>;
};

/** Cena completa. `toque` = tempo (s) em que o dedo encosta na maçaneta; o tempo `t` é o da tomada. */
export const CenaGermes: React.FC<{ t: number; toque: number }> = ({ t, toque }) => {
  const germes = useMemo(() => { const r = aleatorio(17); const cores = ["#7dff4a", "#5bdc3c", "#a8ff6a", "#9b6bff", "#59c3ff"]; return Array.from({ length: 12 }, (_, i) => ({ x: -0.55 + r() * 1.1, z: -0.06 + r() * 0.1, cor: cores[i % cores.length], fase: r() * 6, pula: toque + 0.08 + r() * 0.6, esc: 0.8 + r() * 0.5, alvo: new THREE.Vector3(-0.15 + r() * 0.3, 0.12 + r() * 0.25, 0.1 + r() * 0.06) })); }, [toque]);
  const bokeh = useMemo(() => { const r = aleatorio(23); const cores = ["#ff8fd0", "#ffd166", "#7dff4a", "#59c3ff", "#c58cff", "#ffffff"]; return Array.from({ length: 50 }, () => ({ p: [(r() - 0.5) * 9, 0.4 + r() * 4.5, -2.5 - r() * 5] as [number, number, number], s: 0.04 + r() * 0.12, cor: cores[Math.floor(r() * cores.length)], f: r() * 6 })); }, []);
  // dedo: desce até encostar (em 'toque'), fica um instante, sobe levando os germes
  const desce = Math.min(1, Math.max(0, (t - (toque - 0.7)) / 0.7)), sobe = Math.max(0, (t - (toque + 0.9)) / 1.2);
  const ease = (k: number) => 1 - Math.pow(1 - k, 3);
  const dedoY = 2.6 - ease(desce) * 2.0 + ease(Math.min(1, sobe)) * 2.2, dedoX = -0.9 + ease(desce) * 0.85 - Math.min(1, sobe) * 0.6;
  const ponta = new THREE.Vector3(dedoX + Math.sin(0.55) * 0.0, dedoY - 0.02, 0.05);
  return <group>
    <color attach="background" args={["#3a1150"]} />
    <hemisphereLight args={["#ffb3e0", "#4a1b7a", 0.6]} />
    <directionalLight position={[2, 4, 3]} intensity={1.3} color="#fff0f6" castShadow />
    <pointLight position={[-1.5, 1.2, 1.5]} intensity={3} color="#ff5fb0" distance={6} />
    <pointLight position={[1.8, 0.8, -0.5]} intensity={2.5} color="#6b8bff" distance={6} />
    {/* chão de digital, curvo como a ponta de um dedo */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, -2]} receiveShadow><planeGeometry args={[14, 12, 60, 60]} /><meshStandardMaterial map={digital()} roughness={0.45} /></mesh>
    {/* maçaneta gigante com o gel */}
    <group position={[0.1, 0.42, 0]}>
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow><capsuleGeometry args={[0.13, 1.6, 10, 24]} /><meshStandardMaterial color="#e27a2e" roughness={0.22} metalness={0.7} /></mesh>
      <mesh position={[0.95, -0.1, -0.2]} castShadow><cylinderGeometry args={[0.2, 0.24, 0.6, 24]} /><meshStandardMaterial color="#c96424" roughness={0.25} metalness={0.7} /></mesh>
      {Array.from({ length: 9 }, (_, i) => <mesh key={i} position={[-0.7 + i * 0.17, 0.11, 0.04 * Math.sin(i)]} scale={[0.1, 0.05, 0.1]}><sphereGeometry args={[1, 12, 8]} /><meshStandardMaterial color="#9dff6a" emissive="#5bff2a" emissiveIntensity={1.4} transparent opacity={0.8} roughness={0.15} /></mesh>)}
    </group>
    {/* dedo (branco como os bonecos) */}
    <group position={[dedoX, dedoY, 0.05]} rotation={[0, 0, 0.55]}>
      <mesh position={[0, 0.9, 0]} castShadow><capsuleGeometry args={[0.2, 1.6, 10, 24]} /><meshPhysicalMaterial color="#d9d3de" roughness={0.6} clearcoat={0.15} /></mesh>
      <mesh position={[0.0, 0.02, 0.16]} rotation={[-0.3, 0, 0]} scale={[0.13, 0.11, 0.04]}><sphereGeometry args={[1, 16, 10]} /><meshStandardMaterial color="#ffd6e0" roughness={0.3} /></mesh>
    </group>
    {/* germes: na maçaneta pulando; depois do toque saltam para o dedo e vão com ele */}
    {germes.map((g, i) => {
      const k = Math.min(1, Math.max(0, (t - g.pula) / 0.35));
      const naMac = new THREE.Vector3(0.1 + g.x, 0.6 + Math.abs(Math.sin(t * 5 + g.fase)) * 0.05, g.z);
      const noDedo = ponta.clone().add(g.alvo);
      const p = k <= 0 ? naMac : k >= 1 ? noDedo : naMac.clone().lerp(noDedo, ease(k)).add(new THREE.Vector3(0, Math.sin(k * Math.PI) * 0.35, 0));
      return <group key={i} position={p} rotation={[0, Math.sin(t * 2 + g.fase) * 0.4, k > 0 && k < 1 ? k * 6 : 0]}><Germe cor={g.cor} t={t} fase={g.fase} esc={g.esc} /></group>;
    })}
    {bokeh.map((b, i) => <mesh key={i} position={[b.p[0] + Math.sin(t * 0.4 + b.f) * 0.2, b.p[1] + Math.sin(t * 0.6 + b.f) * 0.15, b.p[2]]}><sphereGeometry args={[b.s, 12, 8]} /><meshBasicMaterial color={new THREE.Color(b.cor).multiplyScalar(1.1)} toneMapped={false} transparent opacity={0.6} /></mesh>)}
  </group>;
};
