// Reações de cartum do boneco 3D, em 2.5D: "adesivos" planos (preenchimento + contorno grosso de tinta + brilho
// branco + uma cópia escura deslocada atrás, que dá profundidade) e TEXTO de verdade na fonte do vídeo, sempre de
// frente para a câmera. Animação de desenho: estalo com esmaga-estica, entradas escalonadas que sobem e somem,
// linhas de impacto, gotas que caem com gravidade e respingam, vapor saindo das orelhas, confete que tremula,
// brilhos que piscam.
//   susto: estouro amarelo com "!", linhas de impacto, gotas de suor caindo
//   risada: vários "HÁ!" estalando dos lados e subindo, lágrimas de rir em arco, tremor
//   raiva: veia pulsando e baforadas de vapor saindo das orelhas
//   tristeza: nuvem de chuva com gotas que respingam e lágrimas escorrendo
//   pensando: nuvem de pensamento com bolinhas e "?" balançando (quem ouve: "..." digitando)
//   festa/pulo: brilhos de 4 pontas piscando e confete caindo
//   cochilo: "Z" subindo e bolha de ronco; magia: estrelas em órbita com rastro
//   mostrar (mãos limpas): brilhos em volta; quem ouve e gosta: corações subindo
import React, { useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { loadFont } from "@remotion/google-fonts/LilitaOne";
import { ACOES_NOVAS, ehAcaoNova } from "./acoesCatalogo";

const { fontFamily } = loadFont();
const TINTA = "#1b1430";
const geoCache = new Map<string, THREE.BufferGeometry>();
function geo(nome: string, fazer: () => THREE.BufferGeometry) { if (!geoCache.has(nome)) geoCache.set(nome, fazer()); return geoCache.get(nome)!; }
const forma = (nome: string, desenhar: (s: THREE.Shape) => void) => geo(nome, () => { const s = new THREE.Shape(); desenhar(s); const g = new THREE.ShapeGeometry(s, 20); g.center(); return g; });
const estrelaG = (n: number, r1: number, r2: number) => forma(`estrela${n}-${r1}-${r2}`, (s) => { for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? r2 : r1; if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); });
/** brilho de 4 pontas com lados côncavos (o "✦" de desenho) */
const brilhoG = () => forma("brilho4", (s) => { const R = 0.07, r = 0.012; s.moveTo(0, R); for (let i = 1; i <= 4; i++) { const a = (i / 4) * Math.PI * 2 + Math.PI / 2, am = a - Math.PI / 4; s.quadraticCurveTo(Math.cos(am) * r, Math.sin(am) * r, Math.cos(a) * R, Math.sin(a) * R); } });
const gotaG = () => forma("gota", (s) => { s.moveTo(0, 0.07); s.bezierCurveTo(0.02, 0.03, 0.045, 0.0, 0.04, -0.025); s.bezierCurveTo(0.035, -0.06, -0.035, -0.06, -0.04, -0.025); s.bezierCurveTo(-0.045, 0.0, -0.02, 0.03, 0, 0.07); });
const coracaoG = () => forma("coracao", (s) => { s.moveTo(0, -0.07); s.bezierCurveTo(-0.1, 0, -0.07, 0.07, -0.035, 0.07); s.bezierCurveTo(-0.01, 0.07, 0, 0.05, 0, 0.035); s.bezierCurveTo(0, 0.05, 0.01, 0.07, 0.035, 0.07); s.bezierCurveTo(0.07, 0.07, 0.1, 0, 0, -0.07); });
const veiaG = () => forma("veia", (s) => { s.moveTo(0.012, 0.07); s.quadraticCurveTo(0.015, 0.015, 0.07, 0.012); s.lineTo(0.07, 0.035); s.quadraticCurveTo(0.035, 0.035, 0.035, 0.07); s.closePath(); });
const linhaG = () => forma("linhaImpacto", (s) => { s.moveTo(-0.012, 0); s.lineTo(0.012, 0); s.lineTo(0.003, 0.12); s.lineTo(-0.003, 0.12); s.closePath(); });

// ---------------------------------------------------------------- texto de verdade (canvas com a fonte do vídeo)
const textos = new Map<string, { tex: THREE.CanvasTexture; asp: number }>();
function texto(txt: string, cor: string, borda = TINTA) {
  const k = txt + cor + borda; if (textos.has(k)) return textos.get(k)!;
  const H = 220, c = document.createElement("canvas"), g = c.getContext("2d")!;
  g.font = `${H * 0.72}px ${fontFamily}`; const w = Math.ceil(g.measureText(txt).width + H * 0.5);
  c.width = w; c.height = H; const g2 = c.getContext("2d")!; g2.font = `${H * 0.72}px ${fontFamily}`; g2.textAlign = "center"; g2.textBaseline = "middle"; g2.lineJoin = "round";
  g2.fillStyle = "rgba(20,10,40,0.45)"; g2.fillText(txt, w / 2 + 8, H / 2 + 12); // sombra deslocada
  g2.strokeStyle = borda; g2.lineWidth = H * 0.16; g2.strokeText(txt, w / 2, H / 2);
  g2.fillStyle = cor; g2.fillText(txt, w / 2, H / 2);
  g2.save(); g2.beginPath(); g2.rect(0, 0, w, H * 0.46); g2.clip(); g2.fillStyle = "rgba(255,255,255,0.35)"; g2.fillText(txt, w / 2, H / 2); g2.restore(); // brilho na metade de cima
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; const r = { tex, asp: w / H }; textos.set(k, r); return r;
}
const Texto: React.FC<{ txt: string; cor: string; p?: [number, number, number]; alt?: number; r?: number; s?: number | [number, number, number]; op?: number }> = ({ txt, cor, p = [0, 0, 0], alt = 0.16, r = 0, s = 1, op = 1 }) => {
  const T = texto(txt, cor);
  return <mesh position={p} rotation={[0, 0, r]} scale={s}><planeGeometry args={[alt * T.asp, alt]} /><meshBasicMaterial map={T.tex} transparent opacity={op} depthWrite={false} toneMapped={false} /></mesh>;
};

/** "adesivo": sombra escura deslocada, contorno grosso, preenchimento e um brilho branco */
const Tinta: React.FC<{ g: THREE.BufferGeometry; cor: string; p?: [number, number, number]; r?: number; s?: number | [number, number, number]; contorno?: number; op?: number; brilho?: boolean }> = ({ g, cor, p = [0, 0, 0], r = 0, s = 1, contorno = 1.18, op = 1, brilho = false }) => {
  const tr = op < 1;
  return <group position={p} rotation={[0, 0, r]} scale={s}>
    <mesh geometry={g} scale={contorno} position={[0.012, -0.014, -0.004]}><meshBasicMaterial color="#140a28" transparent opacity={0.35 * op} depthWrite={false} toneMapped={false} /></mesh>
    {contorno > 0 && <mesh geometry={g} scale={contorno} position={[0, 0, -0.002]}><meshBasicMaterial color={TINTA} transparent={tr} opacity={op} toneMapped={false} /></mesh>}
    <mesh geometry={g}><meshBasicMaterial color={cor} transparent={tr} opacity={op} toneMapped={false} /></mesh>
    {brilho && <mesh position={[-0.014, 0.018, 0.002]} scale={[0.012, 0.02, 1]} rotation={[0, 0, 0.5]}><circleGeometry args={[1, 12]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.85 * op} toneMapped={false} /></mesh>}
  </group>;
};
const Disco: React.FC<{ p: [number, number, number]; r: number; cor: string; op?: number }> = ({ p, r, cor, op = 1 }) => (
  <group position={p}>
    <mesh position={[0, 0, -0.002]}><circleGeometry args={[r + 0.013, 24]} /><meshBasicMaterial color={TINTA} transparent={op < 1} opacity={op} toneMapped={false} /></mesh>
    <mesh><circleGeometry args={[Math.max(0.0001, r), 24]} /><meshBasicMaterial color={cor} transparent={op < 1} opacity={op} toneMapped={false} /></mesh>
  </group>
);
/** nuvem de desenho: discos com um contorno só, sombra embaixo e brilho em cima */
const Nuvem: React.FC<{ p: [number, number, number]; s?: number; cor?: string; op?: number; sombra?: string }> = ({ p, s = 1, cor = "#ffffff", op = 1, sombra }) => {
  const d: [number, number, number][] = [[-0.09, -0.01, 0.06], [-0.035, 0.035, 0.075], [0.04, 0.03, 0.07], [0.095, -0.01, 0.055], [0, -0.03, 0.065]];
  const sb = sombra || "#" + new THREE.Color(cor).multiplyScalar(0.8).getHexString(); const tr = op < 1;
  return <group position={p} scale={Math.max(0.001, s)}>
    {d.map(([x, y, r], i) => <mesh key={"c" + i} position={[x, y, -0.004]}><circleGeometry args={[r + 0.014, 24]} /><meshBasicMaterial color={TINTA} transparent={tr} opacity={op} toneMapped={false} /></mesh>)}
    {d.map(([x, y, r], i) => <mesh key={"s" + i} position={[x, y - 0.012, -0.002]}><circleGeometry args={[r, 24]} /><meshBasicMaterial color={sb} transparent={tr} opacity={op} toneMapped={false} /></mesh>)}
    {d.map(([x, y, r], i) => <mesh key={"b" + i} position={[x, y + 0.004, 0]}><circleGeometry args={[r * 0.92, 24]} /><meshBasicMaterial color={cor} transparent={tr} opacity={op} toneMapped={false} /></mesh>)}
    <mesh position={[-0.04, 0.05, 0.002]} scale={[0.03, 0.014, 1]}><circleGeometry args={[1, 12]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.7 * op} toneMapped={false} /></mesh>
  </group>;
};
/** grupo sempre de frente para a câmera (desfaz a rotação dos pais) */
const Painel: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const ref = useRef<THREE.Group>(null); const { camera } = useThree();
  useFrame(() => {
    const g = ref.current; if (!g || !g.parent) return;
    g.parent.updateWorldMatrix(true, false);
    const q = new THREE.Quaternion(); g.parent.getWorldQuaternion(q);
    g.quaternion.copy(q.invert().multiply(camera.quaternion));
  });
  return <group ref={ref}>{children}</group>;
};
// ---------------------------------------------------------------- curvas de animação
/** estalo: cresce passando do ponto e assenta */
const pop = (d: number, dur = 0.28) => { const k = d / dur; return k >= 1 ? 1 : Math.max(0.001, (1 - Math.pow(1 - k, 3)) * (1 + 0.4 * Math.sin(k * Math.PI))); };
/** esmaga-estica do estalo: [x, y] */
const estica = (d: number): [number, number] => { const k = Math.min(1, d / 0.35), w = Math.sin(k * Math.PI * 2.2) * (1 - k) * 0.25; return [1 + w, 1 - w]; };
const ciclo = (t: number, per: number, fase = 0) => ((((t + fase * per) % per) + per) % per) / per;

export const Reacao3D: React.FC<{ acao: string; expr: string; t: number; desde: number; ouvindo: boolean }> = ({ acao: acaoPedida, expr, t, desde, ouvindo }) => {
  // ações do catálogo neutro reaproveitam o efeito de uma ação antiga (chora → nuvem e lágrimas do "triste")
  const acao = ehAcaoNova(acaoPedida) ? ACOES_NOVAS[acaoPedida].reacao || acaoPedida : acaoPedida;
  const s = pop(desde), [ex, ey] = estica(desde);
  let painel: React.ReactNode = null, rosto: React.ReactNode = null;

  if (acao === "cochila") {
    painel = <>{[0, 1, 2].map((i) => { const k = ciclo(t, 2.2, i / 3); return <Texto key={i} txt="Z" cor="#ffffff" p={[0.32 + k * 0.22 + Math.sin(k * 6) * 0.03, 0.4 + k * 0.42, 0.1]} r={-0.25 + Math.sin(k * 5) * 0.2} alt={0.1 + k * 0.1} op={Math.min(1, k * 6) * (1 - k * 0.8)} />; })}</>;
    const b = ciclo(t, 1.8);
    rosto = <mesh position={[0.04, -0.09, 0.39 + b * 0.04]} scale={0.02 + b * 0.075 * (b < 0.92 ? 1 : 0)}><sphereGeometry args={[1, 18, 14]} /><meshPhysicalMaterial color="#cfefff" transparent opacity={0.55} roughness={0.05} transmission={0.3} /></mesh>;
  } else if (expr === "surpreso") {
    const e = ouvindo ? 0.6 : 1, tremor = Math.sin(t * 40) * 0.01 * Math.max(0, 1 - desde * 2);
    painel = <group>
      {!ouvindo && Array.from({ length: 9 }, (_, i) => { const a = -1.2 + (i / 8) * 2.4, k = Math.min(1, desde / 0.25), fora = 0.44 + k * 0.1 + Math.max(0, desde - 0.25) * 0.05, some = Math.max(0, 1 - Math.max(0, desde - 0.7) * 2);
        return some > 0 ? <Tinta key={"l" + i} g={linhaG()} cor="#ffffff" p={[Math.sin(a) * fora, 0.05 + Math.cos(a) * fora, 0.05]} r={-a} s={[1, k * some + 0.001, 1]} contorno={1.35} op={some} /> : null; })}
      <group position={[0.36 + tremor, 0.38, 0.2]} scale={[s * e * ex, s * e * ey, 1]} rotation={[0, 0, 0.12 + Math.sin(t * 7) * 0.08]}>
        <Tinta g={estrelaG(12, 0.2, 0.14)} cor="#ffd23f" />
        <Texto txt="!" cor="#e63946" p={[0, -0.005, 0.006]} alt={0.26} />
      </group>
    </group>;
    rosto = !ouvindo ? <Painel>{[0, 1].map((i) => { const k = ciclo(t, 0.9, i * 0.5); return <Tinta key={i} g={gotaG()} cor="#8fd3ff" p={[(i ? 0.37 : -0.37) + (i ? 0.02 : -0.02) * k, 0.18 - k * k * 0.3, 0.28]} s={Math.max(0.001, (0.8 + 0.2 * Math.sin(k * 6)) * Math.min(1, k * 5))} op={1 - k * k} brilho />; })}</Painel> : null;
  } else if (expr === "pensa") {
    const pts = Math.floor(desde * 4) % 4, bal = Math.sin(t * 2.5) * 0.02;
    painel = <group position={[0, bal, 0]}>
      <Disco p={[0.3, 0.22, 0.12]} r={0.022 * Math.min(1, desde * 6)} cor="#ffffff" />
      <Disco p={[0.37, 0.31, 0.12]} r={0.035 * Math.min(1, Math.max(0, desde - 0.08) * 6)} cor="#ffffff" />
      <group position={[0.5, 0.46, 0.12]} scale={[s * (ouvindo ? 0.8 : 1.2) * ex, s * (ouvindo ? 0.8 : 1.2) * ey, 1]}>
        <Nuvem p={[0, 0, 0]} s={1.35} />
        {ouvindo ? [0, 1, 2].map((i) => <mesh key={i} position={[-0.06 + i * 0.06, (i === pts - 1 ? 0.012 : 0), 0.01]}><circleGeometry args={[i < pts ? 0.019 : 0.012, 16]} /><meshBasicMaterial color={TINTA} toneMapped={false} /></mesh>)
          : <Texto txt="?" cor="#5aa9ff" p={[0, 0.005, 0.01]} alt={0.2} r={Math.sin(t * 4) * 0.25} />}
      </group>
    </group>;
  } else if (acao === "comemora" || acao === "pula" || acao === "mostra") {
    const cores = ["#e63946", "#ffd23f", "#2a9d8f", "#5aa9ff", "#ff8fb1"];
    const pontos: [number, number][] = acao === "mostra" ? [[-0.42, -0.25], [0.45, -0.2], [-0.5, 0.15], [0.52, 0.22], [0.0, 0.5], [-0.3, 0.42]] : [[-0.5, 0.35], [0.5, 0.45], [-0.35, 0.75], [0.4, 0.85], [0, 1.0]];
    painel = <group>
      {pontos.map(([x, y], i) => { const k = ciclo(t, 0.8, i * 0.29), pis = Math.sin(k * Math.PI); return <Tinta key={i} g={brilhoG()} cor={i % 3 ? "#ffd23f" : "#ffffff"} p={[x, y, 0.15]} r={k * 1.2} s={Math.max(0.001, (0.6 + pis * 0.9) * s)} contorno={1.25} />; })}
      {acao !== "mostra" && Array.from({ length: 16 }, (_, i) => { const k = ciclo(t, 1.7, i * 0.113), y = 1.25 - k * 1.7, x = -0.6 + ((i * 0.377) % 1.2) + Math.sin(t * 3 + i) * 0.06;
        return <mesh key={"c" + i} position={[x, y, 0.2]} rotation={[0, 0, t * 5 + i]} scale={[1, Math.abs(Math.cos(t * 7 + i * 2)) + 0.1, 1]}><planeGeometry args={[0.04, 0.022]} /><meshBasicMaterial color={cores[i % 5]} side={THREE.DoubleSide} toneMapped={false} /></mesh>; })}
    </group>;
  } else if (acao === "bravo") {
    const bate = ciclo(t, 0.55), pulsa = 1 + Math.max(0, Math.sin(bate * Math.PI * 2)) * 0.25;
    painel = <group>
      <group position={[0.27, 0.27, 0.3]} scale={s * pulsa}>{[[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([a, b], i) => <group key={i} scale={[a, b, 1]}><Tinta g={veiaG()} cor="#e63946" p={[0.045, 0.045, 0]} contorno={1.3} /></group>)}</group>
      {[-1, 1].map((k) => [0, 1, 2].map((j) => { const f = ciclo(t, 0.9, j / 3 + (k > 0 ? 0.15 : 0));
        return <Nuvem key={k + "" + j} p={[k * (0.36 + f * 0.22), 0.05 + f * 0.6, 0.05]} s={(0.2 + f * 0.55) * Math.min(1, f * 5)} cor="#f4f4f4" op={1 - f * 0.85} />; }))}
    </group>;
  } else if (acao === "triste") {
    painel = <group position={[0, 0.72 + Math.sin(t * 1.4) * 0.02, 0.1]}>
      <Nuvem p={[0, 0, 0]} s={1.8 * s} cor="#7d8aa6" sombra="#5c6784" />
      {[-0.13, -0.05, 0.04, 0.12].map((x, i) => { const k = ciclo(t, 0.75, i * 0.27), y = -0.08 - k * k * 0.55; return k < 0.85 ? <Tinta key={i} g={gotaG()} cor="#5aa9ff" p={[x, y, 0.01]} s={0.42} contorno={1.25} brilho /> : <mesh key={i} position={[x, -0.55, 0.01]} scale={[(k - 0.85) * 4 + 0.01, (k - 0.85) * 1.5 + 0.01, 1]}><ringGeometry args={[0.04, 0.055, 18]} /><meshBasicMaterial color="#9fd0ff" transparent opacity={1 - (k - 0.85) * 6} toneMapped={false} /></mesh>; })}
    </group>;
    rosto = <>{[-1, 1].map((sd) => { const k = ciclo(t, 1.1, sd > 0 ? 0.4 : 0); return <mesh key={sd} position={[sd * 0.13, -0.06 - k * 0.22, 0.33 - k * 0.05]} scale={[0.6, 1 + k * 0.4, 0.6]}><sphereGeometry args={[0.022, 12, 10]} /><meshPhysicalMaterial color="#9fdcff" roughness={0.05} transmission={0.2} transparent opacity={0.9 - k * 0.5} /></mesh>; })}</>;
  } else if (acao === "ri") {
    // vários "HÁ!" estalando dos dois lados, cada um sobe girando e some; lágrimas de rir em arco; tremor
    const ondas = [0, 1, 2].map((i) => { const per = 1.3, k = ciclo(t, per, i / 3), d = k * per, lado = i % 2 ? -1 : 1;
      const [sx, sy] = estica(d); const sc = pop(d, 0.2) * (0.85 + (i % 3) * 0.12);
      return <Texto key={i} txt={i === 1 ? "HÁ HÁ!" : "HÁ!"} cor={i % 2 ? "#ffd23f" : "#ffb703"} p={[lado * (0.4 + k * 0.1), 0.3 + k * 0.3 + (i === 2 ? 0.12 : 0), 0.2]} r={lado * (-0.25 + Math.sin(t * 9 + i) * 0.08)} alt={0.15} s={[sc * sx, sc * sy, 1]} op={1 - Math.max(0, k - 0.65) * 2.8} />; });
    painel = <group>
      {ondas}
      {[-1, 1].map((sd) => { const k = ciclo(t, 0.6, sd > 0 ? 0.5 : 0); return <Tinta key={sd} g={gotaG()} cor="#8fd3ff" p={[sd * (0.3 + k * 0.22), 0.06 + Math.sin(k * Math.PI) * 0.12 - k * 0.05, 0.3]} s={0.45 * (1 - k * 0.4)} r={sd * (0.5 + k)} op={1 - k} brilho />; })}
      {[-1, 1].map((sd) => [0, 1].map((j) => <mesh key={sd + "" + j} position={[sd * (0.44 + j * 0.05), -0.02 + j * 0.06, 0.1]} rotation={[0, 0, sd * 0.3]}><planeGeometry args={[0.012, 0.07]} /><meshBasicMaterial color={TINTA} transparent opacity={0.4 + 0.6 * Math.abs(Math.sin(t * 15 + j))} toneMapped={false} /></mesh>))}
    </group>;
  } else if (acao === "conjura") {
    painel = <group>{[0, 1, 2, 3, 4].map((i) => { const a = (i / 5) * Math.PI * 2 + t * 2.2; return <group key={i}>
      {[0.12, 0.24].map((atr, j) => { const b = a - atr; return <mesh key={j} position={[Math.cos(b) * 0.62, -0.1 + Math.sin(b) * 0.22, 0.29]}><circleGeometry args={[0.018 - j * 0.006, 12]} /><meshBasicMaterial color="#fff3b0" transparent opacity={0.6 - j * 0.25} toneMapped={false} /></mesh>; })}
      <Tinta g={estrelaG(5, 0.06, 0.026)} cor={["#ffd23f", "#9be7ff", "#ff8fb1"][i % 3]} p={[Math.cos(a) * 0.62, -0.1 + Math.sin(a) * 0.22, Math.sin(a) > 0 ? 0.3 : -0.3]} r={t * 3 + i} s={1 + Math.sin(t * 8 + i) * 0.2} brilho />
    </group>; })}</group>;
  } else if ((ouvindo && expr === "feliz") || acao === "coracao") { // corações subindo (também na ação "coracao" do catálogo)
    painel = <>{[0, 1].map((i) => { const k = ciclo(t, 1.6, i * 0.5); return <Tinta key={i} g={coracaoG()} cor="#ff4d6d" p={[0.36 + Math.sin(k * 7) * 0.04 + i * 0.06, 0.25 + k * 0.4, 0.2]} s={Math.max(0.001, (0.8 + Math.sin(k * 12) * 0.08) * Math.min(1, k * 6))} op={1 - Math.max(0, k - 0.6) * 2.5} brilho />; })}</>;
  }
  if (!painel && !rosto) return null;
  return <>{painel && <Painel>{painel}</Painel>}{rosto}</>;
};
