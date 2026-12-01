import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, interpolate } from "remotion";
import { CenaView, Letreiros, Acabamento } from "./cenas";
import { CenaRecorte } from "./recorte";
import { CenaView3D } from "./cena3d";
import { EnvelopeTipo } from "./tiposCenaVisual";
import type { Plano, Cena } from "./tipos";

/** A cena desenhada pela técnica do plano (o EnvelopeTipo põe por cima o filtro e o letreiro dos tipos novos). */
export const cenaDaTecnica = (p: Plano, c: Cena, dur: number) => p.estilo === "recorte"
  ? <CenaRecorte c={c} personagens={p.personagens} palavras={p.palavras} dur={dur} letreiros={<Letreiros c={c} estilo="recorte" dur={dur} />} acabamento={<Acabamento estilo="recorte" />} />
  : p.estilo === "3d" || p.estilo === "blocos" || p.estilo === "palito" || p.estilo === "cartao" ? <CenaView3D c={c} personagens={p.personagens} palavras={p.palavras} dur={dur} estilo={p.estilo} />
  : <CenaView c={c} estilo={p.estilo} personagens={p.personagens} palavras={p.palavras} dur={dur} />;

// Troca de cena: papel vira a página (entra da direita com sombra); 3D e híbrido entram num chicote borrado.
const Troca: React.FC<{ estilo: Plano["estilo"]; children: React.ReactNode }> = ({ estilo, children }) => {
  const f = useCurrentFrame();
  const k = interpolate(f, [0, 7], [0, 1], { extrapolateRight: "clamp" });
  const e = 1 - Math.pow(1 - k, 3);
  if (estilo === "recorte") return <AbsoluteFill>{children}</AbsoluteFill>; // recorte: corte seco
  if (estilo === "papel") return <AbsoluteFill style={{ transform: `translateX(${(1 - e) * 100}%) rotateY(${(1 - e) * -18}deg)`, transformOrigin: "left center", boxShadow: k < 1 ? "-30px 0 40px rgba(60,40,20,.35)" : "none" }}>{children}</AbsoluteFill>;
  return <AbsoluteFill style={{ transform: `translateX(${(1 - e) * 340}px)`, filter: `blur(${(1 - e) * 18}px)` }}>{children}</AbsoluteFill>;
};

export const Video: React.FC<Plano> = (p) => {
  const fps = p.fps || 30;
  return (
    <AbsoluteFill style={{ background: "#111" }}>
      {p.audio ? <Audio src={staticFile(p.audio)} /> : null}
      {p.cenas.map((c, i) => {
        const from = Math.round(c.ini * fps);
        const dur = Math.max(1, Math.round((i + 1 < p.cenas.length ? p.cenas[i + 1].ini : Math.max(c.fim, p.duracao)) * fps) - from);
        return (
          <Sequence key={i} from={from} durationInFrames={dur} premountFor={fps}>
            <Troca estilo={p.estilo}><EnvelopeTipo c={c} estilo={p.estilo} dur={dur} render={(cc) => cenaDaTecnica(p, cc, dur)} /></Troca>
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
