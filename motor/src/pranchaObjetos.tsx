import React from "react";
import { AbsoluteFill, Sequence } from "remotion";
import { CenaView, Letreiros, Acabamento } from "./cenas";
import { CenaRecorte } from "./recorte";
import { CenaView3D } from "./cena3d";
import type { Plano } from "./tipos";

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
