// Folha de giro (conferência das chapas): cada personagem do plano numa linha, virado de frente, 3/4, perfil,
// 3/4 de costas e costas, no boneco do próprio estilo. Serve para ver se alguma peça (cabelo de trás, franja,
// capuz, chapéu, óculos, adereço) está na camada errada em alguma vista. Uso:
//   remotion still build Giro saida.png --props=plano.json --frame=N
// props: o plano (estilo + personagens); opcional "acao" (ex.: "anda") para ver o balanço com atraso.
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { EstiloCtx } from "./kit";
import { PELES } from "./estilos";
import { TEMAS_3D } from "./temas3d";
import { Ator } from "./personagem";
import { BonecoRecorte } from "./recorteBoneco";
import type { Plano, Personagem } from "./tipos";

// rumos: 0 = de frente para a câmera; PI = de costas
export const RUMOS = [0, 0.75, Math.PI / 2, 2.4, Math.PI];
const ROTULOS = ["frente", "3/4", "perfil", "3/4 costas", "costas"];

type Props = Plano & { acao?: string };

export const Giro: React.FC<Props> = (p) => {
  const frame = useCurrentFrame(); const { width, height, fps } = useVideoConfig();
  const t = frame / fps;
  const pers = p.personagens.slice(0, 4);
  const acao = p.acao || "parado";
  const linhaH = height / Math.max(1, pers.length);
  const rotulos = (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {ROTULOS.map((r, i) => <div key={i} style={{ position: "absolute", top: 8, left: (i + 0.5) * width / 5 - 90, width: 180, textAlign: "center", font: "600 26px sans-serif", color: "#333" }}>{r}</div>)}
    </AbsoluteFill>
  );
  if (p.estilo === "recorte") {
    return (
      <AbsoluteFill style={{ background: "#efe6d2" }}>
        <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
          {pers.map((per, li) => RUMOS.map((_, ci) => {
            const costas = ci === 4, perfil = ci === 2 || ci === 1 || ci === 3;
            return <BonecoRecorte key={li + "-" + ci} per={per} x={(ci + 0.5) * width / 5} y={(li + 1) * linhaH - 20} s={linhaH / 760}
              pose={{ acao, t, boca: "fecha", silaba: -1, olhar: 0.6, dir: 1, perfil, costas, semente: li }} />;
          }))}
        </svg>
        {rotulos}
      </AbsoluteFill>
    );
  }
  const pele = PELES[p.estilo];
  const tema = TEMAS_3D[p.estilo];
  const passo = 1.25, larg = passo * 5;
  // câmera longe e lente fechada: quase ortográfica, cada coluna mostra só a vista pedida
  const dist = 40;
  const altoTotal = pers.length * 2.6;
  const fov = 2 * Math.atan(Math.max(altoTotal / 2 + 0.3, (larg / 2) * height / width) / dist) * 180 / Math.PI;
  const cam = { pos: [0, altoTotal / 2, dist] as [number, number, number] };
  return (
    <EstiloCtx.Provider value={{ estilo: p.estilo, pele }}>
      <AbsoluteFill style={{ background: "#e9e4da" }}>
        <ThreeCanvas width={width} height={height} shadows gl={{ antialias: true, preserveDrawingBuffer: true }} camera={{ fov, position: cam.pos, rotation: [0, 0, 0], near: 1, far: 200 }}>
          <EstiloCtx.Provider value={{ estilo: p.estilo, pele }}>
            <ambientLight intensity={1.1} />
            <hemisphereLight args={["#ffffff", "#b9a98a", 0.8]} />
            <directionalLight position={[3, 6, 8]} intensity={2.2} />
            {pers.map((per: Personagem, li) => (
              <group key={li} position={[0, altoTotal - (li + 1) * 2.6 + 0.2, 0]}>
                {RUMOS.map((rumo, ci) => {
                  const x = (ci - 2) * passo;
                  if (tema) { const B = tema.Boneco; return <B key={ci} per={per} x={x} z={0} rumo={rumo} acao={acao} t={t + ci * 0.0} fala={0} escala={1} pose={{ semente: li }} />; }
                  return <Ator key={ci} per={per} x={x} z={0} rumo={rumo + Math.atan2(-x, dist)} acao={acao as never} palavras={[]} t0={0} cam={cam} />;
                })}
              </group>
            ))}
          </EstiloCtx.Provider>
        </ThreeCanvas>
        {rotulos}
      </AbsoluteFill>
    </EstiloCtx.Provider>
  );
};
