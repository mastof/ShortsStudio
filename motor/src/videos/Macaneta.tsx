// "A maçaneta" (refação do 4.mp4 do usuário na engine): enfermeira passa gel fluorescente na maçaneta, o chefe
// jura ter mãos limpas, todos riem, ela apaga a luz e a luz negra mostra o gel na caneta, no café e no nariz dele;
// close dos germes pulando da maçaneta para o dedo; fecha na enfermaria com os dois higienizando as mãos.
// Tomadas decupadas do original (tempos da narração medidos pelo Whisper). Usa as peças da engine: bonecos palito
// com rig/pano, cenário de hospital, cena macro dos germes, pós-processamento e o áudio original.
import React from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig, interpolate } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { loadFont } from "@remotion/google-fonts/LilitaOne";
import { BonecoPalito, type PoseExtra } from "../bonecoPalito";
import { Corredor, Enfermaria, LuzInterior } from "../hospital";
import { CenaGermes } from "../germes";
import { Pos } from "../pos";
import type { Personagem } from "../tipos";

const { fontFamily } = loadFont();
type V3 = [number, number, number];

// ---------------------------------------------------------------- elenco (personagens originais)
const ENF: Personagem = { id: "enf", nome: "Enfermeira", tipoRoupa: "pijama", roupa: "#1fa39a", chapeu: "touca", corChapeu: "#e8425a", cabelo: { estilo: "coque", cor: "#5a3420" }, extras: ["cracha"], sapato: "#f4f1ea", altura: 0.95 };
const CHEFE: Personagem = { id: "chefe", nome: "Chefe", tipoRoupa: "jaleco", roupa: "#f4f6f8", cor2: "#9ec1e6", gravata: "#d62839", cabelo: { estilo: "curto", cor: "#9aa0a8" }, bigode: true, extras: ["estetoscopio", "cracha"], calca: "#2b2d42", sapato: "#222222", altura: 1.05 };
const IDOSA: Personagem = { id: "idosa", tipoRoupa: "vestido", roupa: "#8e5cc9", cor2: "#ffd166", cabelo: { estilo: "coque", cor: "#d9d4cc" }, oculos: true, altura: 0.88, sapato: "#5a3a22" };
const AUX: Personagem = { id: "aux", tipoRoupa: "pijama", roupa: "#3f7fd6", chapeu: "touca", corChapeu: "#2f6fd6", cabelo: { estilo: "curto", cor: "#2b2b2b" }, extras: ["cracha"], sapato: "#f4f1ea" };

// ---------------------------------------------------------------- legenda palavra a palavra (tempos da narração)
const LEGENDA: [string, number][] = [["Essa enfermeira", 0], ["lambuzou", 0.74], ["uma maçaneta", 1.12], ["de propósito.", 1.72], ["O chefe", 2.64], ["jurava ter", 3.08], ["mãos limpas.", 3.56], ["Todos riram", 4.4], ["dela.", 4.9], ["Aí ela", 5.38], ["apagou", 5.74], ["a luz.", 6.06], ["Brilhou", 6.54], ["a caneta,", 6.86], ["o café", 7.54], ["e o nariz", 7.88], ["dele!", 8.36], ["Veja bem:", 8.86], ["germe passa", 9.58], ["assim,", 10.12], ["sem ninguém", 10.7], ["ver.", 11.14], ["Higienize", 11.7], ["as mãos", 12.12], ["antes de", 12.54], ["tocar no", 12.94], ["paciente.", 13.38]];
const Legenda: React.FC = () => {
  const f = useCurrentFrame(), { fps } = useVideoConfig(), t = f / fps;
  let i = -1; for (let k = 0; k < LEGENDA.length; k++) if (t >= LEGENDA[k][1]) i = k;
  if (i < 0) return null;
  const desde = t - LEGENDA[i][1], pop = 1 + Math.max(0, 0.18 - desde) * 1.4;
  return <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", top: "68%" }}>
    <div style={{ fontFamily, fontSize: 92, color: "#ffffff", transform: `scale(${pop})`, WebkitTextStroke: "14px #1b1430", paintOrder: "stroke fill", textShadow: "0 8px 0 rgba(20,10,40,0.55)", letterSpacing: 1 }}>{LEGENDA[i][0]}</div>
  </AbsoluteFill>;
};

// ---------------------------------------------------------------- câmera por tomada (chaves interpoladas com suavidade)
type Cam = { pos: V3; alvo: V3; fov: number };
const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const suave = (k: number) => k * k * (3 - 2 * k);
const Camera: React.FC<{ de: Cam; para: Cam; k: number; tremor?: number; t: number }> = ({ de, para, k, tremor = 0, t }) => {
  const { camera } = useThree(); const kk = suave(Math.max(0, Math.min(1, k)));
  const p = lerp3(de.pos, para.pos, kk), a = lerp3(de.alvo, para.alvo, kk);
  camera.position.set(p[0] + Math.sin(t * 1.3) * 0.01 + Math.sin(t * 23) * tremor, p[1] + Math.sin(t * 1.7) * 0.008, p[2]);
  (camera as THREE.PerspectiveCamera).fov = de.fov + (para.fov - de.fov) * kk; (camera as THREE.PerspectiveCamera).updateProjectionMatrix();
  camera.lookAt(a[0], a[1], a[2]);
  return null;
};

type Ator = { per: Personagem; x: number; z: number; rumo: number; acao: string; pose?: PoseExtra; sem: number };
type Tomada = { ini: number; fim: number; cena: "corredor" | "enfermaria" | "germes"; de: Cam; para: Cam; atores: (t: number) => Ator[]; uv?: (t: number) => number; gel?: number; interruptor?: (t: number) => boolean; bloom?: number; chicote?: boolean; brilhos?: (t: number) => V3[] };

const TOMADAS: Tomada[] = [
  { // 1. close: ela lambuza a maçaneta, com cara de quem apronta
    ini: 0, fim: 1.45, cena: "corredor", gel: 1,
    de: { pos: [-1.3, 1.32, 1.75], alvo: [-1.5, 1.1, -0.5], fov: 42 }, para: { pos: [-1.32, 1.3, 1.45], alvo: [-1.5, 1.12, -0.5], fov: 40 },
    atores: () => [{ per: ENF, x: -1.25, z: -0.38, rumo: -1.05, acao: "passa", pose: { segura: "tubo" }, sem: 1 }],
  },
  { // 2. mais aberto: ela no corredor, ao lado da porta, vira para a câmera
    ini: 1.45, fim: 2.62, cena: "corredor", gel: 1,
    de: { pos: [0.35, 1.45, 2.4], alvo: [-1.2, 1.05, -0.5], fov: 46 }, para: { pos: [0.25, 1.42, 2.15], alvo: [-1.2, 1.08, -0.5], fov: 44 },
    atores: (t) => [{ per: ENF, x: -1.2, z: -0.3, rumo: -1.05 + Math.min(1, t * 1.6) * 1.6, acao: "parado", pose: { segura: "tubo" }, sem: 1 }],
  },
  { // 3. o chefe jura que tem as mãos limpas
    ini: 2.62, fim: 4.35, cena: "corredor", gel: 1, chicote: true,
    de: { pos: [0, 1.32, 2.5], alvo: [0, 1.2, -1.2], fov: 42 }, para: { pos: [0, 1.32, 2.0], alvo: [0, 1.22, -1.2], fov: 40 },
    atores: () => [
      { per: CHEFE, x: 0, z: -1.2, rumo: 0, acao: "mostra", sem: 2 },
      { per: IDOSA, x: 1.0, z: -4.2, rumo: -0.4, acao: "parado", sem: 3 },
      { per: AUX, x: -0.9, z: -6.2, rumo: 0.3, acao: "parado", sem: 4 },
    ],
  },
  { // 4. todos riem dela
    ini: 4.35, fim: 5.3, cena: "corredor", gel: 1,
    de: { pos: [0, 1.38, 2.3], alvo: [0, 1.2, -0.8], fov: 44 }, para: { pos: [0.1, 1.38, 2.05], alvo: [0, 1.22, -0.8], fov: 42 },
    atores: () => [
      { per: IDOSA, x: -0.6, z: -0.7, rumo: 0.25, acao: "ri", sem: 3 },
      { per: AUX, x: 0.05, z: -1.2, rumo: 0, acao: "ri", sem: 4 },
      { per: CHEFE, x: 0.62, z: -0.75, rumo: -0.25, acao: "ri", sem: 2 },
    ],
  },
  { // 5. ela vai ao interruptor e apaga a luz (no fim, luz negra)
    ini: 5.3, fim: 6.45, cena: "corredor", gel: 1,
    de: { pos: [-0.75, 1.45, 3.0], alvo: [1.3, 1.15, 0.2], fov: 44 }, para: { pos: [-0.6, 1.45, 2.7], alvo: [1.35, 1.17, 0.25], fov: 42 },
    atores: () => [{ per: ENF, x: 1.3, z: 0.15, rumo: Math.PI / 2 - 0.35, acao: "aperta", sem: 1 }],
    interruptor: (t) => t > 0.95, uv: (t) => (t < 0.95 ? 0 : t < 1.02 ? 0.4 : t < 1.06 ? 0.1 : 1),
  },
  { // 6. luz negra: a caneta, o café e o nariz do chefe brilham
    ini: 6.45, fim: 8.8, cena: "corredor", gel: 1, bloom: 0.45,
    de: { pos: [0, 1.42, 1.6], alvo: [0, 1.3, -0.8], fov: 42 }, para: { pos: [0, 1.5, 0.75], alvo: [0, 1.45, -0.8], fov: 40 },
    atores: (t) => [
      { per: CHEFE, x: 0, z: -0.8, rumo: 0, acao: "olhaObjeto", pose: { segura: "caneta", seguraE: t > 1.0 ? "xicara" : undefined, uv: 1, manchas: ["caneta", ...(t > 1.05 ? ["xicara"] : []), ...(t > 1.45 ? ["nariz"] : [])] }, sem: 2 },
      { per: ENF, x: -1.2, z: -1.7, rumo: 0.6, acao: "parado", pose: { uv: 1 }, sem: 1 },
    ],
    uv: () => 1,
  },
  { // 7. macro: o germe passa da maçaneta para o dedo sem ninguém ver
    ini: 8.8, fim: 11.6, cena: "germes", bloom: 0.25, chicote: true,
    de: { pos: [0.35, 0.95, 2.9], alvo: [0.05, 0.7, 0], fov: 44 }, para: { pos: [0.1, 1.05, 2.5], alvo: [-0.1, 0.85, 0], fov: 42 },
    atores: () => [],
  },
  { // 8. enfermaria: os dois higienizam as mãos antes de tocar no paciente
    ini: 11.6, fim: 14.37, cena: "enfermaria", chicote: true,
    de: { pos: [0, 1.35, 2.5], alvo: [0, 1.1, -0.8], fov: 40 }, para: { pos: [0, 1.33, 2.1], alvo: [0, 1.12, -0.8], fov: 39 },
    atores: (t) => [
      { per: ENF, x: -0.42, z: -0.6, rumo: 0.15, acao: t < 1.9 ? "lava" : "mostra", sem: 1 },
      { per: CHEFE, x: 0.45, z: -0.7, rumo: -0.15, acao: t < 2.0 ? "lava" : "mostra", sem: 2 },
      { per: IDOSA, x: 0.05, z: -3.0, rumo: 0, acao: "parado", sem: 3 },
    ],
  },
];

const CenaTomada: React.FC<{ tm: Tomada }> = ({ tm }) => {
  const f = useCurrentFrame(), { fps, width, height } = useVideoConfig(), t = f / fps, dur = tm.fim - tm.ini;
  const uv = tm.uv ? tm.uv(t) : 0;
  const foco = Math.hypot(tm.para.pos[0] - tm.para.alvo[0], tm.para.pos[1] - tm.para.alvo[1], tm.para.pos[2] - tm.para.alvo[2]);
  const ent = tm.chicote ? interpolate(f, [0, 7], [1, 0], { extrapolateRight: "clamp" }) : 0;
  return <AbsoluteFill style={{ transform: `translateX(${ent * 320}px)`, filter: `blur(${ent * 16}px)` }}>
    <ThreeCanvas width={width} height={height} shadows gl={{ antialias: true, preserveDrawingBuffer: true }} camera={{ fov: tm.de.fov, near: 0.03, far: 80 }}>
      <Camera de={tm.de} para={tm.para} k={t / dur} t={t} />
      {tm.cena === "corredor" && <><color attach="background" args={[uv ? "#1a0b3a" : "#e9e2d2"]} /><LuzInterior uv={uv} /><Corredor uv={uv} gel={tm.gel} interruptor={tm.interruptor ? tm.interruptor(t) : false} t={t} /></>}
      {tm.cena === "enfermaria" && <><color attach="background" args={["#e4efe9"]} /><LuzInterior uv={0} comp={8} /><Enfermaria t={t + tm.ini} /></>}
      {tm.cena === "germes" && <CenaGermes t={t} toque={1.05} />}
      {tm.atores(t).map((a, i) => <BonecoPalito key={i} per={a.per} x={a.x} z={a.z} rumo={a.rumo} acao={a.acao} t={t + a.sem * 0.37} fala={0} escala={1} pose={{ semente: a.sem, ...(a.pose || {}) }} />)}
      {tm.brilhos && tm.brilhos(t).map((p, i) => <mesh key={"b" + i} position={p} rotation={[0, 0, t * 3 + i]} scale={0.04 + 0.02 * Math.sin(t * 8 + i)}><octahedronGeometry args={[1, 0]} /><meshBasicMaterial color={new THREE.Color("#fff3a0").multiplyScalar(2)} toneMapped={false} /></mesh>)}
      <Pos largura={width} altura={height} op={{ foco, abertura: tm.cena === "germes" ? 0.006 : 0.0012, bloom: tm.bloom ?? 0, limiar: 0.85, ao: true, ambiente: uv ? 0.12 : 0.35, exposicao: uv ? 1.05 : 0.88, tom: "aces", cor: { sat: 1.12, contraste: 1.05 } }} />
    </ThreeCanvas>
  </AbsoluteFill>;
};

export const Macaneta: React.FC = () => {
  const { fps } = useVideoConfig();
  return <AbsoluteFill style={{ background: "#111" }}>
    <Audio src={staticFile("macaneta-audio.m4a")} />
    {TOMADAS.map((tm, i) => <Sequence key={i} from={Math.round(tm.ini * fps)} durationInFrames={Math.round((tm.fim - tm.ini) * fps)} premountFor={fps}><CenaTomada tm={tm} /></Sequence>)}
    <Legenda />
  </AbsoluteFill>;
};
