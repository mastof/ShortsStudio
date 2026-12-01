import React from "react";
import { AbsoluteFill, Freeze } from "remotion";
import { cenaDaTecnica } from "./Video";
import { EnvelopeTipo } from "./tiposCenaVisual";
import type { Plano } from "./tipos";

// Prancha de conferência dos tipos de cena em QUALQUER técnica (a Prancha antiga só desenha papel/híbrido):
// até 9 cenas numa grade 3 x 3 (1080 x 1920), cada uma congelada em "fracao" da sua duração. A composição tem
// 600 quadros de propósito: com 1 quadro o Remotion prende o Freeze no quadro 0 (renderize com --frame=0).
export const PranchaTipos: React.FC<Plano & { fracao?: number }> = (p) => (
  <AbsoluteFill style={{ background: "#222", display: "flex", flexDirection: "row", flexWrap: "wrap", alignContent: "flex-start" }}>
    {p.cenas.slice(0, 9).map((c, i) => {
      const dur = Math.round((c.fim - c.ini) * (p.fps || 30));
      return (
        <div key={i} style={{ width: 360, height: 640, overflow: "hidden", position: "relative" }}>
          <div style={{ width: 1080, height: 1920, transform: "scale(0.3333)", transformOrigin: "0 0", position: "absolute" }}>
            <Freeze frame={Math.round(dur * (p.fracao ?? 0.62))}><EnvelopeTipo c={c} estilo={p.estilo} dur={dur} render={(cc) => cenaDaTecnica(p, cc, dur)} /></Freeze>
          </div>
          <div style={{ position: "absolute", left: 6, bottom: 6, background: "rgba(0,0,0,.7)", color: "#fff", font: "600 20px sans-serif", padding: "2px 8px", borderRadius: 4 }}>{c.tipo}</div>
        </div>
      );
    })}
  </AbsoluteFill>
);
