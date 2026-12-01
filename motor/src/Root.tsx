import React from "react";
import { Composition } from "remotion";
import { Video } from "./Video";
import { Prancha } from "./Prancha";
import { Giro } from "./giro";
import { EXEMPLO } from "./exemplo";
import type { Plano } from "./tipos";
import { Macaneta } from "./videos/Macaneta";
import { VitrineLowPoly } from "./videos/VitrineLowPoly";
import { PranchaObjetos, PranchaMao } from "./pranchaObjetos";
import { PranchaTipos } from "./pranchaTipos";

// "Motor": recebe o plano por --props (o ShortsStudio grava plano.json). Sem props, toca o exemplo dos 12 tipos.
export const RemotionRoot: React.FC = () => (
  <>
  <Composition id="Prancha" component={Prancha as unknown as React.FC<Record<string, unknown>>} defaultProps={EXEMPLO as unknown as Record<string, unknown>} fps={30} width={1080} height={1440} durationInFrames={1} />
  <Composition
    id="Motor"
    component={Video as unknown as React.FC<Record<string, unknown>>}
    defaultProps={EXEMPLO as unknown as Record<string, unknown>}
    fps={30} width={1080} height={1920} durationInFrames={Math.round(EXEMPLO.duracao * 30)}
    calculateMetadata={({ props }) => {
      const p = props as unknown as Plano;
      return { durationInFrames: Math.max(1, Math.round((p.duracao || 1) * (p.fps || 30))), fps: p.fps || 30, width: p.largura || 1080, height: p.altura || 1920 };
    }}
  />
  <Composition id="Giro" component={Giro as unknown as React.FC<Record<string, unknown>>} defaultProps={EXEMPLO as unknown as Record<string, unknown>} fps={30} width={1500} height={1100} durationInFrames={90}
    calculateMetadata={({ props }) => ({ height: 120 + 540 * Math.min(4, Math.max(1, ((props as unknown as Plano).personagens || []).length)) })} />
  <Composition id="VitrineLowPoly" component={VitrineLowPoly} fps={30} width={1080} height={1080} durationInFrames={90} />
  <Composition id="Macaneta" component={Macaneta} fps={30} width={1080} height={1920} durationInFrames={431} />
  <Composition id="PranchaObjetos" component={PranchaObjetos as unknown as React.FC<Record<string, unknown>>} defaultProps={EXEMPLO as unknown as Record<string, unknown>} fps={30} width={1080} height={1920} durationInFrames={1} />
  <Composition id="PranchaMao" component={PranchaMao as unknown as React.FC<Record<string, unknown>>} defaultProps={{ objetos: ["martelo", "lupa", "xicara"] }} fps={30} width={1080} height={1920} durationInFrames={1} />
  <Composition id="PranchaTipos"component={PranchaTipos as unknown as React.FC<Record<string, unknown>>} defaultProps={EXEMPLO as unknown as Record<string, unknown>} fps={30} width={1080} height={1920} durationInFrames={600} />
  </>
);
