// Vitrine do kit low-poly (lowpoly.tsx): todos os objetos numa prateleira giratória com a luz da estação.
// Uso: remotion still build VitrineLowPoly conferencia/vitrine.png --frame=0
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { CaixaCarga, Cadeira, Planta, Capacete, Extintor, Tanque, MesaNotebook, Privada, Prateleira, CaixaFerramentas, KitSocorro, Bobina, Garrafa } from "../lowpoly";
const Olha: React.FC = () => { const { camera } = useThree(); camera.position.set(0, 4.2, 8.6); camera.lookAt(0, 0.4, 0); return null; };

const ITENS: [React.ReactNode, number][] = [
  [<CaixaCarga key="a" />, 1], [<Cadeira key="b" />, 1], [<Planta key="c" />, 1], [<Capacete key="d" />, 2.2],
  [<Extintor key="e" />, 1.6], [<Tanque key="f" />, 1], [<MesaNotebook key="g" />, 0.9], [<Privada key="h" />, 1.2], [<Prateleira key="i" />, 0.9], [<CaixaFerramentas key="j" />, 2], [<group key="k" position={[0, 0.8, 0]}><KitSocorro /></group>, 2], [<Bobina key="l" />, 1.8], [<Garrafa key="m" />, 3.5],
];
export const VitrineLowPoly: React.FC = () => {
  const f = useCurrentFrame(); const { width, height } = useVideoConfig();
  return <AbsoluteFill style={{ background: "#1a2140" }}>
    <ThreeCanvas width={width} height={height} shadows camera={{ position: [0, 3.2, 7.5], fov: 40 }}>
      <Olha /><hemisphereLight args={["#b9c9ff", "#24345f", 0.5]} />
      <directionalLight position={[3, 6, 5]} intensity={1.6} color="#fff3e0" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-6} shadow-camera-right={6} shadow-camera-top={6} shadow-camera-bottom={-6} />
      <pointLight position={[-4, 2, 3]} intensity={2} color="#3f6dff" distance={12} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[30, 30]} /><meshStandardMaterial color="#2b3c6e" roughness={0.6} /></mesh>
      {ITENS.map(([el, s], i) => { const col = i % 4, lin = Math.floor(i / 4); return <group key={i} position={[(col - 1.5) * 2.0, 0, (lin - 1.5) * 1.8]} rotation={[0, f / 30 * 0.6 + i, 0]} scale={s}>{el}</group>; })}
    </ThreeCanvas>
  </AbsoluteFill>;
};
