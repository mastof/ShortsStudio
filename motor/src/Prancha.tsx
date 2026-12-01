import React from "react";
import { AbsoluteFill, Freeze } from "remotion";
import { CenaView } from "./cenas";
import type { Plano } from "./tipos";

// Prancha de conferência: cada cena congelada no meio, numa grade 4 x 3 (1080 x 1440).
export const Prancha: React.FC<Plano> = (p) => (
  <AbsoluteFill style={{ background: "#222", display: "flex", flexWrap: "wrap" }}>
    {p.cenas.slice(0, 12).map((c, i) => {
      const dur = Math.round((c.fim - c.ini) * (p.fps || 30));
      return (
        <div key={i} style={{ width: 270, height: 480, overflow: "hidden", position: "relative" }}>
          <div style={{ width: 1080, height: 1920, transform: "scale(0.25)", transformOrigin: "0 0", position: "absolute" }}>
            <Freeze frame={Math.round(dur * 0.62)}><CenaView c={c} estilo={p.estilo} personagens={p.personagens} palavras={p.palavras} dur={dur} largura={1080} altura={1920} /></Freeze>
          </div>
        </div>
      );
    })}
  </AbsoluteFill>
);
