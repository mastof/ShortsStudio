import React from "react";
import { AbsoluteFill, Sequence } from "remotion";
import { CenaView, Letreiros, Acabamento } from "./cenas";
import { CenaRecorte } from "./recorte";
import { CenaView3D } from "./cena3d";
import type { Plano } from "./tipos";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EstiloCtx } from "./kit";
import { PELES } from "./estilos";
import { BonecoPalito } from "./bonecoPalito";

// Prancha de conferência dos objetos: até 9 cenas congeladas numa grade 3 x 3 (1080 x 1920, o quadro do vídeo), cada uma desenhada
// pelo MESMO caminho do vídeo (recorte, 3D/blocos/palito/cartão, papel/híbrido). "quadro" = fração da cena congelada.
export const PranchaObjetos: React.FC<Plano & { quadro?: number }> = (p) => (
  <AbsoluteFill style={{ background: "#222", display: "flex", flexDirection: "row", flexWrap: "wrap" }}>
    {p.cenas.slice(0, 9).map((c, i) => {
      const dur = Math.round((c.fim - c.ini) * (p.fps || 30));
      const cena = p.estilo === "recorte"
        ? <CenaRecorte c={c} personagens={p.personagens} palavras={p.palavras} dur={dur} letreiros={<Letreiros c={c} estilo="recorte" dur={dur} />} acabamento={<Acabamento estilo="recorte" />} />
        : p.estilo === "3d" || p.estilo === "blocos" || p.estilo === "palito" || p.estilo === "cartao" ? <CenaView3D c={c} personagens={p.personagens} palavras={p.palavras} dur={dur} estilo={p.estilo} />
        : <CenaView c={c} estilo={p.estilo} personagens={p.personagens} palavras={p.palavras} dur={dur} largura={1080} altura={1920} />;
      return (
        <div key={i} style={{ width: 360, height: 640, overflow: "hidden", position: "relative" }}>
          <div style={{ width: 1080, height: 1920, transform: "scale(0.3333)", transformOrigin: "0 0", position: "absolute" }}>
            <Sequence from={-Math.round(dur * (p.quadro ?? 0.62))} durationInFrames={dur} layout="none">{cena}</Sequence>
          </div>
          <div style={{ position: "absolute", left: 6, top: 4, color: "#fff", font: "700 22px sans-serif", textShadow: "0 1px 3px #000" }}>{c.objeto}</div>
        </div>
      );
    })}
  </AbsoluteFill>
);

/** Conferência do objeto NA MÃO do boneco palito: até 9 bonecos, cada um segurando um objeto (props: { objetos: string[] }). */
export const PranchaMao: React.FC<{ objetos?: string[] }> = ({ objetos = ["martelo", "lupa", "xicara"] }) => {
  const per = { id: "a", pele: "#f1c7a3", cabelo: { cor: "#2b2a5e", estilo: "curto" as const }, roupa: "#118ab2", calca: "#2b2d42" };
  return (
    <AbsoluteFill style={{ background: "#cfe3ee", display: "flex", flexDirection: "row", flexWrap: "wrap", alignContent: "flex-start" }}>
      {objetos.slice(0, 9).map((o, i) => (
        <div key={i} style={{ width: 360, height: 640, position: "relative", borderRight: "1px solid #9ab", borderBottom: "1px solid #9ab" }}>
          <ThreeCanvas width={360} height={640} gl={{ antialias: true, preserveDrawingBuffer: true }} camera={{ fov: 30, position: [0.7, 1.2, 5.2], near: 0.1, far: 50 }}>
            <EstiloCtx.Provider value={{ estilo: "palito", pele: PELES.palito }}>
              <ambientLight intensity={1.2} /><directionalLight position={[2, 4, 3]} intensity={2.2} />
              <MiraCamera alvo={[0.15, 0.85, 0]} />
              <BonecoPalito per={per} x={0} z={0} rumo={0.5} acao="parado" t={0.4} fala={0} escala={1} pose={{ segura: o }} />
            </EstiloCtx.Provider>
          </ThreeCanvas>
          <div style={{ position: "absolute", left: 6, top: 4, color: "#123", font: "700 22px sans-serif" }}>{o}</div>
        </div>
      ))}
    </AbsoluteFill>
  );
};
const MiraCamera: React.FC<{ alvo: [number, number, number] }> = ({ alvo }) => { const { camera } = useThree(); camera.lookAt(...alvo); return null; };
