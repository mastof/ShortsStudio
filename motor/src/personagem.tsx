// O personagem no mundo. Papel e híbrido: cartão 2D (boneco.ts) que vira para a câmera e escolhe a vista
// (frente, 3/4, lado, costas) pelo ângulo entre o rumo dele e a câmera. 3D: boneco de malhas com as mesmas peças.
import React, { useMemo } from "react";
import * as THREE from "three";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { desenharBoneco, pecasDe, type AcaoBoneco, type Vista } from "./boneco";
import { useEstilo } from "./kit";
import { Boneco3DCartoon } from "./boneco3d";
import type { Personagem, Palavra } from "./tipos";
import { fala as falaEm } from "./tempo";

export type CamInfo = { pos: [number, number, number] };

export const Ator: React.FC<{
  per: Personagem; x: number; z: number; rumo?: number; // rumo: para onde ele olha (rad; 0 = para a câmera padrão)
  acao?: AcaoBoneco; falando?: boolean; palavras: Palavra[]; t0: number; // t0: segundo absoluto do começo da cena
  cam: CamInfo; deslocX?: number; escala?: number;
}> = ({ per, x, z, rumo = 0, acao = "parado", falando, palavras, t0, cam, deslocX = 0, escala = 1 }) => {
  const frame = useCurrentFrame(); const { fps } = useVideoConfig();
  const { pele } = useEstilo();
  const t = frame / fps; const tAbs = t0 + t;
  const f = falando ? falaEm(palavras, tAbs) : 0;
  const px = x + deslocX;
  if (!pele.personagem2D) return <Boneco3DCartoon per={per} x={px} z={z} rumo={rumo} acao={falando && acao === "parado" ? "fala" : acao} t={t} fala={f} escala={escala} />;
  return <Cartao2D per={per} x={px} z={z} rumo={rumo} acao={falando && acao === "parado" ? "fala" : acao} t={t} fala={f} cam={cam} escala={escala} />;
};

function vistaPara(rumo: number, x: number, z: number, cam: CamInfo): { vista: Vista; espelho: boolean; yawCam: number } {
  const yawCam = Math.atan2(cam.pos[0] - x, cam.pos[2] - z); // direção do boneco para a câmera
  let rel = yawCam - rumo; while (rel > Math.PI) rel -= Math.PI * 2; while (rel < -Math.PI) rel += Math.PI * 2;
  const a = Math.abs(rel) * 180 / Math.PI;
  // passou do perfil (virado mais para longe do que para a câmera) já é costas: o rosto não pode reaparecer
  const vista: Vista = a < 22 ? "frente" : a < 68 ? "tres4" : a < 118 ? "lado" : "costas";
  // olhando para a direita da tela quando a câmera está do lado esquerdo dele
  return { vista, espelho: a >= 118 ? false : rel > 0, yawCam };
}

const Cartao2D: React.FC<{ per: Personagem; x: number; z: number; rumo: number; acao: AcaoBoneco; t: number; fala: number; cam: CamInfo; escala: number }> = ({ per, x, z, rumo, acao, t, fala, cam, escala }) => {
  const { pele } = useEstilo();
  const { canvas, textura, rascunho } = useMemo(() => {
    const c = document.createElement("canvas"); c.width = 600; c.height = 1000;
    const r = document.createElement("canvas"); r.width = 600; r.height = 1000;
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
    return { canvas: c, textura: tx, rascunho: r };
  }, []);
  const pecas = useMemo(() => pecasDe(per), [per]);
  const { vista, espelho, yawCam } = vistaPara(rumo, x, z, cam);
  // redesenha neste quadro
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, 600, 1000);
  const papel = pele.material === "papel";
  const rc = rascunho.getContext("2d")!; rc.clearRect(0, 0, 600, 1000);
  desenharBoneco(papel ? rc : ctx, pecas, { vista, espelho, acao, andar: per.andar || "normal", t, fala }, papel ? 0 : 9);
  if (papel) {
    // recorte de papel: borda branca grossa em volta e uma linha de corte bem fina
    // cartão recortado: a espessura aparece como uma linha marrom-escura fina na silhueta (nunca borda branca)
    ctx.save(); ctx.filter = "drop-shadow(2.5px 0 0 #4a2f1c) drop-shadow(-2.5px 0 0 #4a2f1c) drop-shadow(0 2.5px 0 #4a2f1c) drop-shadow(0 -2.5px 0 #4a2f1c)";
    ctx.drawImage(rascunho, 0, 0); ctx.restore();
    // fibra do papel impressa por cima (só onde há tinta) e um realce claro no lado da luz
    ctx.save(); ctx.globalCompositeOperation = "source-atop";
    for (let i = 0; i < 2200; i++) { const v = (i * 7919) % 1000 / 1000; ctx.fillStyle = v > 0.5 ? "rgba(255,250,235,.10)" : "rgba(70,45,25,.08)"; ctx.fillRect((i * 263) % 600, (i * 137 + i * i) % 1000, 2 + (i % 3), 1); }
    const gr = ctx.createLinearGradient(0, 0, 600, 0); gr.addColorStop(0, "rgba(255,240,215,.10)"); gr.addColorStop(1, "rgba(60,35,15,.10)"); ctx.fillStyle = gr; ctx.fillRect(0, 0, 600, 1000);
    for (let i = 0; i < 70; i++) { const x = (i * 211) % 600, y = (i * 389) % 1000, rr = 18 + (i % 5) * 9; const m = ctx.createRadialGradient(x, y, 0, x, y, rr); m.addColorStop(0, i % 2 ? "rgba(255,245,225,.10)" : "rgba(80,50,25,.08)"); m.addColorStop(1, "rgba(0,0,0,0)"); ctx.fillStyle = m; ctx.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
    // sombra interna junto à borda (como as peças impressas da skill)
    ctx.globalCompositeOperation = "source-atop"; ctx.filter = "blur(10px)"; ctx.globalAlpha = 0.22; ctx.drawImage(rascunho, 0, 0); ctx.filter = "none"; ctx.globalAlpha = 1;
    ctx.restore();
  }
  textura.needsUpdate = true;
  const alt = 2.0 * escala * (per.altura ?? 1);
  return (
    <group position={[x, 0, z]} rotation={[0, yawCam, 0]}>
      <mesh position={[0, alt / 2, 0]} castShadow>
        <planeGeometry args={[alt * 0.6, alt]} />
        {pele.material === "papel" ? <meshLambertMaterial map={textura} transparent alphaTest={0.4} side={THREE.DoubleSide} /> : <meshStandardMaterial map={textura} transparent alphaTest={0.4} roughness={1} side={THREE.DoubleSide} />}
      </mesh>
      {/* sombra de contato */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}><circleGeometry args={[alt * 0.2, 24]} /><meshBasicMaterial color="#000" transparent opacity={0.18} /></mesh>
    </group>
  );
};
