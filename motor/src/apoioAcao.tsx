// Apoios simples desenhados por código para as ações de corpo inteiro do catálogo (acoesCatalogo.ts):
// "banco" (caixote de madeira onde o boneco senta) e "cama" (colchão baixo com travesseiro, para deitar).
// Uma versão para cada família de desenho: malhas 3D, Canvas 2D (papel/híbrido) e SVG (recorte).
// Convenção: o boneco está na origem, de frente para +z; deitado (rotZ = π/2) a cabeça fica para −x.
import React from "react";

export type Apoio = "banco" | "cama";

const MADEIRA = "#a8743f", MADEIRA2 = "#7d522a", LENCOL = "#e9eef5", COLCHAO = "#7fa7d9", FRONHA = "#ffffff";

/** Apoio em 3D. assento = altura do tampo do banco / do colchão (unidades do boneco). */
export const Apoio3D: React.FC<{ tipo?: Apoio; assento: number }> = ({ tipo, assento }) => {
  if (!tipo) return null;
  if (tipo === "banco") {
    const h = assento;
    return <group position={[0, 0, -0.08]}>
      <mesh position={[0, h / 2, 0]} castShadow receiveShadow><boxGeometry args={[0.72, h, 0.48]} /><meshStandardMaterial color={MADEIRA} roughness={0.8} /></mesh>
      <mesh position={[0, h - 0.02, 0]} castShadow><boxGeometry args={[0.78, 0.05, 0.54]} /><meshStandardMaterial color={MADEIRA2} roughness={0.8} /></mesh>
    </group>;
  }
  const h = Math.max(0.06, assento);
  return <group position={[-0.25, 0, -0.05]}>
    <mesh position={[0, h / 2, 0]} castShadow receiveShadow><boxGeometry args={[2.2, h, 0.75]} /><meshStandardMaterial color={COLCHAO} roughness={0.9} /></mesh>
    <mesh position={[0.15, h + 0.01, 0]} receiveShadow><boxGeometry args={[1.7, 0.03, 0.78]} /><meshStandardMaterial color={LENCOL} roughness={0.95} /></mesh>
    <mesh position={[-0.9, h + 0.06, 0]} scale={[1, 0.45, 0.8]} castShadow><sphereGeometry args={[0.24, 16, 10]} /><meshStandardMaterial color={FRONHA} roughness={0.9} /></mesh>
  </group>;
};

/** Apoio no Canvas 2D do boneco de papel (tela 600 x 1000, chão em chaoY). Desenhar ANTES do boneco. */
export function desenharApoio2D(ctx: CanvasRenderingContext2D, tipo: Apoio | undefined, cx: number, chaoY: number, assentoY: number, contorno: number, deLado: boolean) {
  if (!tipo) return;
  ctx.save();
  const tinta = () => { if (contorno > 0) { ctx.strokeStyle = "#2a1f2e"; ctx.lineWidth = contorno; ctx.stroke(); } };
  if (tipo === "banco") {
    const w = deLado ? 170 : 230, x = cx - w / 2 - (deLado ? 40 : 0);
    ctx.beginPath(); ctx.roundRect(x, assentoY, w, chaoY - assentoY, 10); ctx.fillStyle = MADEIRA; ctx.fill(); tinta();
    ctx.beginPath(); ctx.roundRect(x - 10, assentoY - 6, w + 20, 22, 8); ctx.fillStyle = MADEIRA2; ctx.fill(); tinta();
  } else {
    ctx.beginPath(); ctx.roundRect(4, assentoY, 592, chaoY - assentoY, 14); ctx.fillStyle = COLCHAO; ctx.fill(); tinta();
    ctx.beginPath(); ctx.roundRect(4, assentoY - 4, 592, 18, 8); ctx.fillStyle = LENCOL; ctx.fill(); tinta();
    ctx.beginPath(); ctx.ellipse(70, assentoY - 14, 62, 26, 0, 0, Math.PI * 2); ctx.fillStyle = FRONHA; ctx.fill(); tinta();
  }
  ctx.restore();
}

/** Apoio em SVG do recorte (unidades do boneco chapado: chão em y = 0, cabeça em ~ −420). */
export const ApoioSVG: React.FC<{ tipo?: Apoio; assento: number }> = ({ tipo, assento }) => {
  if (!tipo) return null;
  if (tipo === "banco") return <g>
    <rect x={-120} y={-assento} width={240} height={assento} rx={8} fill={MADEIRA} />
    <rect x={-130} y={-assento - 8} width={260} height={20} rx={8} fill={MADEIRA2} />
  </g>;
  return <g>
    <rect x={-330} y={-assento} width={560} height={assento} rx={12} fill={COLCHAO} />
    <rect x={-330} y={-assento - 6} width={560} height={16} rx={8} fill={LENCOL} />
    <ellipse cx={-270} cy={-assento - 16} rx={60} ry={24} fill={FRONHA} />
  </g>;
};
