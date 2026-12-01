// Desenhistas genéricos dos objetos descritos em objetosCatalogo.ts (os dados ficam lá; aqui só o "como desenhar").
//  Objeto3DCat -> sólidos com o material da pele (3d, híbrido com contorno, palito, blocos, cartão)
//  ObjetoRCat  -> recorte: silhuetas planas em SVG com contorno de nanquim (o papel é montado em papelMundo.tsx)
import React from "react";
import * as THREE from "three";
import { Mat, useEstilo } from "./kit";
import { OBJETOS_CAT, contornos, geometria, escala } from "./objetosCatalogo";

export const Objeto3DCat: React.FC<{ id: string }> = ({ id }) => {
  const o = OBJETOS_CAT[id], c = contornos(id);
  const { pele } = useEstilo();
  return (
    <group position={[-c.cx * c.k, -c.cy * c.k, 0]} scale={c.k}>
      <group rotation={[0, 0, c.inclina]}>
        {o.formas.map((f, i) => (
          <group key={i} position={f.p} rotation={f.r} scale={escala(f)}>
            <mesh geometry={geometria(f)} castShadow receiveShadow><Mat cor={f.cor} emissivo={f.luz} /></mesh>
            {pele.contorno > 0 && <mesh geometry={geometria(f)} scale={1 + pele.contorno * 2.2}><meshBasicMaterial color={pele.corContorno} side={THREE.BackSide} /></mesh>}
          </group>
        ))}
      </group>
    </group>
  );
};

const PX = 170; // pixels por unidade (os objetos antigos do recorte têm ~200 px)
const caminho = (l: [number, number][]) => "M" + l.map(([x, y]) => `${(x * PX).toFixed(1)} ${(-y * PX).toFixed(1)}`).join(" L") + " Z";

export const ObjetoRCat: React.FC<{ id: string; tinta: string }> = ({ id, tinta }) => {
  const c = contornos(id);
  return <g>{c.pecas.map((p, i) => <path key={i} d={caminho(p.pts) + (p.buraco ? " " + caminho(p.buraco) : "")} fillRule="evenodd" fill={p.cor} stroke={tinta} strokeWidth={5} strokeLinejoin="round" />)}</g>;
};
