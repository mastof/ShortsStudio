// Os 12 tipos de cena. Cada um decide onde ficam os personagens e objetos, como a câmera anda e
// que letreiro aparece por cima. O mundo (lugar, luz, chão) vem do plano; a pele vem do estilo.
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { loadFont as fredoka } from "@remotion/google-fonts/Fredoka";
import { loadFont as lilita } from "@remotion/google-fonts/LilitaOne";
import { loadFont as bricolage } from "@remotion/google-fonts/BricolageGrotesque";
import { EstiloCtx, ItemLugar, montarLugar, ObjetoDestaque, Peca, Agua, useEstilo, Mat, fibra } from "./kit";
import { Ceu3D, Chao3D } from "./mundo3d";
import { Pos } from "./pos";
import { cameraCena, type Cam } from "./camera";
import { MundoPapel, LentePapel, plataformaPapelao } from "./papelMundo";
import { luzDe } from "./papelCatalogo";
import { MundoReceita, temReceita } from "./lugaresMontador";
import { BosqueGLB, estiloArvoreDa, type EstacaoArvore } from "./arvoresGLB";
import { Ator, type CamInfo } from "./personagem";
import { ambiente, PELES, misturar } from "./estilos";
import { entrada, lerp, aleatorio } from "./tempo";
import { rumoDaAcao } from "./acoesCatalogo";
import type { Cena, Estilo, Personagem, Palavra, Objeto } from "./tipos";
import { arranjoTipo, camTipo, defTipo, atrasoObjetos, UNID_CARTAO } from "./tiposCenaCatalogo";

export const FONTES = { Fredoka: fredoka("normal", { weights: ["600", "700"] }).fontFamily, LilitaOne: lilita().fontFamily, Bricolage: bricolage("normal", { weights: ["800"] }).fontFamily };

// câmera: camera.ts (variações por tipo de cena, entrada com energia, câmera na mão, inclinação)

const Camera: React.FC<{ cam: Cam; frame: number }> = ({ cam, frame }) => {
  const { camera } = useThree();
  const r = cam.tremor ? (Math.sin(frame * 2.3) * 0.06 + Math.sin(frame * 3.7) * 0.04) * cam.tremor : 0;
  camera.position.set(cam.pos[0] + r, cam.pos[1] + r * 0.6, cam.pos[2]);
  (camera as THREE.PerspectiveCamera).fov = cam.fov;
  (camera as THREE.PerspectiveCamera).updateProjectionMatrix();
  camera.up.set(0, 1, 0);
  camera.lookAt(cam.alvo[0], cam.alvo[1], cam.alvo[2]);
  if (cam.roll) camera.rotateZ(cam.roll); // inclinação holandesa
  return null;
};

/** Papercraft: a câmera olha para baixo (38°) com lente longa, como uma macro de maquete; o chão vai até as bordas. */
function deCima(cam: Cam): Cam {
  const dx = cam.pos[0] - cam.alvo[0], dz = cam.pos[2] - cam.alvo[2];
  const hz = Math.hypot(dx, dz) || 1, d = Math.hypot(dx, cam.pos[1] - cam.alvo[1], dz) * 1.55, a = (33 * Math.PI) / 180;
  return { ...cam, pos: [cam.alvo[0] + (dx / hz) * d * Math.cos(a), cam.alvo[1] + d * Math.sin(a), cam.alvo[2] + (dz / hz) * d * Math.cos(a)], fov: cam.fov * 0.8 };
}

// ---------------------------------------------------------------- chão impresso
function texturaChao(estilo: Estilo, cor: string, cor2: string, semente: number) {
  const c = document.createElement("canvas"); c.width = c.height = 1024;
  const g = c.getContext("2d")!; const r = aleatorio(semente);
  if (estilo === "papel") {
    g.fillStyle = "#f3e9d6"; g.fillRect(0, 0, 1024, 1024); // a folha (só a margem fica creme)
    g.fillStyle = cor; g.beginPath(); // a página inteira impressa, com a borda irregular de tinta
    const m = 26; g.moveTo(m, m);
    for (let x = m; x <= 1024 - m; x += 16) g.lineTo(x, m + (r() - 0.5) * 8);
    for (let y = m; y <= 1024 - m; y += 16) g.lineTo(1024 - m + (r() - 0.5) * 8, y);
    for (let x = 1024 - m; x >= m; x -= 16) g.lineTo(x, 1024 - m + (r() - 0.5) * 8);
    for (let y = 1024 - m; y >= m; y -= 16) g.lineTo(m + (r() - 0.5) * 8, y);
    g.fill();
    // aquarela: manchas mais claras e mais escuras, e um caminho de terra
    for (let i = 0; i < 70; i++) { g.fillStyle = r() > 0.5 ? cor2 : misturar(cor, "#ffffff", 0.25); g.globalAlpha = 0.28; g.beginPath(); g.ellipse(40 + r() * 944, 40 + r() * 944, 30 + r() * 90, 20 + r() * 50, r() * 3, 0, Math.PI * 2); g.fill(); }
    g.globalAlpha = 0.45; g.strokeStyle = misturar(cor, "#c9a77a", 0.6); g.lineWidth = 90; g.lineCap = "round"; g.beginPath(); g.moveTo(512, 1024); g.bezierCurveTo(420, 760, 640, 520, 520, 300); g.stroke();
    g.globalAlpha = 0.05; for (let i = 0; i < 4000; i++) { g.fillStyle = r() > 0.5 ? "#000" : "#fff"; g.fillRect(r() * 1024, r() * 1024, 1 + r() * 3, 1); }
  } else {
    g.fillStyle = cor; g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 70; i++) { g.fillStyle = cor2; g.globalAlpha = 0.5; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 30 + r() * 80, 18 + r() * 40, r() * 3, 0, Math.PI * 2); g.fill(); }
  }
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

// fundo pintado do papercraft: um cartão em pé com céu em aquarela, sol e morros ao longe
function texturaFundo(amb: { ceu: [string, string]; chao: string; chao2: string }, lugar: string) {
  const c = document.createElement("canvas"); c.width = 2048; c.height = 960;
  const g = c.getContext("2d")!; const r = aleatorio(lugar.length + 3);
  const gr = g.createLinearGradient(0, 0, 0, 960); gr.addColorStop(0, amb.ceu[0]); gr.addColorStop(0.8, amb.ceu[1]); g.fillStyle = gr; g.fillRect(0, 0, 2048, 960);
  g.globalAlpha = 0.9; g.fillStyle = "#fff6d8"; g.beginPath(); g.arc(1500, 250, 90, 0, Math.PI * 2); g.fill();
  for (let i = 0; i < 6; i++) { g.globalAlpha = 0.75; g.fillStyle = "#ffffff"; const x = r() * 2048, y = 120 + r() * 260; for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(x + k * 60, y + (k % 2) * 14, 70 + r() * 40, 34 + r() * 14, 0, 0, Math.PI * 2); g.fill(); } }
  const morro = (cor: string, base: number, amp: number) => { g.globalAlpha = 1; g.fillStyle = cor; g.beginPath(); g.moveTo(0, 960); for (let x = 0; x <= 2048; x += 32) g.lineTo(x, base - Math.abs(Math.sin(x * 0.003 + r() * 0.2) * amp) - Math.sin(x * 0.011) * amp * 0.25); g.lineTo(2048, 960); g.fill(); };
  morro(misturar(amb.chao2, "#9fb4d0", 0.55), 700, 220); morro(misturar(amb.chao, "#c9d6c0", 0.35), 820, 140);
  g.globalAlpha = 0.06; for (let i = 0; i < 9000; i++) { g.fillStyle = r() > 0.5 ? "#000" : "#fff"; g.fillRect(r() * 2048, r() * 960, 1 + r() * 3, 1); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// textura de madeira para a mesa onde o livro está aberto
function texturaMesa() {
  const c = document.createElement("canvas"); c.width = c.height = 1024; const g = c.getContext("2d")!; const r = aleatorio(17);
  g.fillStyle = "#7a5236"; g.fillRect(0, 0, 1024, 1024);
  for (let y = 0; y < 1024; y += 3) { g.strokeStyle = `rgba(${r() > 0.5 ? "60,35,20" : "150,105,70"},${0.15 + r() * 0.2})`; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= 1024; x += 64) g.lineTo(x, y + Math.sin(x * 0.01 + y * 0.05) * 3); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); return t;
}

/** Livro pop-up aberto sobre a mesa: duas páginas levemente inclinadas, miolo de folhas e capa. */
const Livro: React.FC<{ tex: THREE.Texture }> = ({ tex }) => {
  const mesa = useMemo(() => texturaMesa(), []);
  const pagina = (lado: -1 | 1) => (
    <group position={[0, 0, -6]} rotation={[0, 0, lado * -0.018]}>
      <mesh position={[lado * 6.5, -0.17, 0]} receiveShadow castShadow><boxGeometry args={[13, 0.34, 25]} /><meshStandardMaterial color="#efe4cc" roughness={1} /></mesh>
      <mesh position={[lado * 6.5, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[13, 25]} />
        <meshStandardMaterial map={tex} roughness={1} bumpMap={fibra()} bumpScale={0.6} />
      </mesh>
    </group>
  );
  return <>
    {pagina(-1)}{pagina(1)}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, -6]}><planeGeometry args={[0.7, 25]} /><meshBasicMaterial color="#5a4027" transparent opacity={0.16} /></mesh>
    <mesh position={[0, -0.42, -6]} receiveShadow><boxGeometry args={[27, 0.16, 26]} /><meshStandardMaterial color="#8c2f2f" roughness={0.7} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.52, -6]} receiveShadow><planeGeometry args={[200, 200]} /><meshStandardMaterial map={mesa} roughness={0.75} /></mesh>
  </>;
};

const Mundo: React.FC<{ c: Cena; estilo: Estilo }> = ({ c, estilo }) => {
  const lugar = c.lugar || "campo";
  const amb = ambiente(lugar, c.hora || "dia", estilo);
  const itens = useMemo(() => montarLugar(lugar, 1), [lugar]);
  const tex = useMemo(() => texturaChao(estilo, amb.chao, amb.chao2, lugar.length), [estilo, amb.chao, amb.chao2, lugar]);
  const fundo = useMemo(() => (estilo === "papel" ? texturaFundo(amb, lugar) : null), [estilo, amb, lugar]);
  const { pele } = useEstilo();
  const { scene } = useThree();
  const noite = c.hora === "noite" || lugar === "espaco";
  if (pele.material === "pbr") {
    scene.fog = new THREE.Fog(amb.neblina, 26, 90);
    return (
      <>
        <Ceu3D alto={amb.ceu[0]} horizonte={amb.neblina} />
        <hemisphereLight args={[amb.ceu[1], amb.chao2, noite ? 0.35 : 0.55]} />
        <directionalLight position={[6, 10, 5]} intensity={amb.sol * 2.0} color={amb.luz} castShadow shadow-mapSize={[4096, 4096]} shadow-camera-left={-14} shadow-camera-right={14} shadow-camera-top={14} shadow-camera-bottom={-14} shadow-bias={-0.0003} shadow-normalBias={0.02} />
        <directionalLight position={[-6, 4, -8]} intensity={noite ? 0.9 : 0.7} color={noite ? "#8fa8ff" : "#cfe6ff"} />
        {lugar === "mar" || lugar === "praia" ? null : <Chao3D cor={amb.chao} cor2={amb.chao2} grama={!["deserto", "espaco", "cidade"].includes(lugar)} semente={lugar.length} />}
        {(lugar === "mar" || lugar === "praia") && <><Chao3D cor={amb.chao} cor2={amb.chao2} grama={false} semente={lugar.length} /><group position={[0, 0, lugar === "praia" ? -6 : 0]}><Agua cor={lugar === "mar" ? "#2f8fd0" : "#4fb8ea"} /></group></>}
        {lugar === "espaco" && <Estrelas />}
        {itens.map((it, i) => <ItemLugar key={i} it={it} lugar={lugar} noite={noite} atraso={4 + (i % 8) * 2} />)}
      </>
    );
  }
  if (estilo === "papel") {
    scene.fog = null;
    return (
      <>
        <hemisphereLight args={["#fff4e0", "#8a6a4a", 0.7]} />
        <directionalLight position={[4, 10, 7]} intensity={amb.sol * 1.55} color={noite ? "#b9c8ff" : "#ffe7c2"} castShadow shadow-mapSize={[4096, 4096]} shadow-camera-left={-14} shadow-camera-right={14} shadow-camera-top={14} shadow-camera-bottom={-14} shadow-bias={-0.0003} shadow-normalBias={0.015} />
        <pointLight position={[-6, 5, 4]} intensity={8} color="#ffd9a8" distance={30} />
        <Livro tex={tex} />
        {fundo && <Peca z={-17.5} atraso={2}><mesh position={[0, 6.2, 0]} castShadow receiveShadow><boxGeometry args={[25, 12.4, 0.06]} /><meshStandardMaterial map={fundo} roughness={1} bumpMap={fibra()} bumpScale={0.5} /></mesh></Peca>}
        {(lugar === "mar" || lugar === "praia") && <group position={[0, 0.01, lugar === "praia" ? -6 : 0]}><Agua cor={lugar === "mar" ? "#7fb8d8" : "#8ccbe6"} largura={24} profundidade={18} /></group>}
        {lugar === "espaco" && <Estrelas />}
        {itens.filter((it) => Math.abs(it.x) < 12 && it.z > -17).map((it, i) => <ItemLugar key={i} it={it} lugar={lugar} atraso={4 + (i % 8) * 2} />)}
      </>
    );
  }
  scene.fog = new THREE.Fog(amb.neblina, 14, 42);
  return (
    <>
      <hemisphereLight args={[amb.ceu[1], amb.chao, 0.85]} />
      <directionalLight position={[5, 9, 6]} intensity={amb.sol * 1.6} color={amb.luz} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-12} shadow-camera-right={12} shadow-camera-top={12} shadow-camera-bottom={-12} shadow-bias={-0.0004} shadow-radius={pele.sombraSuave ? 6 : 1} />
      <ambientLight intensity={0.25} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow position={[0, 0, -6]}>
        <planeGeometry args={[90, 90]} />
        <meshStandardMaterial map={tex} roughness={1} />
      </mesh>
      {(lugar === "mar" || lugar === "praia") && <group position={[0, 0, lugar === "praia" ? -6 : 0]}><Agua cor={lugar === "mar" ? "#3d9fd6" : "#5ec8ff"} /></group>}
      {lugar === "espaco" && <Estrelas />}
      {itens.map((it, i) => <ItemLugar key={i} it={it} lugar={lugar} atraso={4 + (i % 8) * 2} />)}
    </>
  );
};

const Estrelas: React.FC = () => {
  const pts = useMemo(() => { const r = aleatorio(7); return Array.from({ length: 160 }, () => [(r() - 0.5) * 80, 4 + r() * 30, -20 - r() * 30] as [number, number, number]); }, []);
  return <>{pts.map((p, i) => <mesh key={i} position={p}><sphereGeometry args={[0.06 + (i % 3) * 0.03, 6, 6]} /><meshBasicMaterial color="#ffffff" /></mesh>)}</>;
};

// ---------------------------------------------------------------- arranjo de cada tipo de cena
const Pedestal: React.FC<{ x: number; z?: number; cor: string; atraso: number; children?: React.ReactNode }> = ({ x, z = 0, cor, atraso, children }) => {
  const { estilo } = useEstilo(); const { gl } = useThree();
  const papelao = useMemo(() => (estilo === "papel" ? plataformaPapelao(gl, cor, Math.round(x * 10 + 50)) : null), [estilo, gl, cor, x]);
  return (
    <Peca x={x} z={z} atraso={atraso}>
      {papelao ? <primitive object={papelao} position={[0, 0, -0.5]} /> : <mesh position={[0, 0.25, 0]} castShadow receiveShadow><cylinderGeometry args={[0.55, 0.62, 0.5, 24]} /><Mat cor={cor} /></mesh>}
      <group position={[0, papelao ? 1.1 : 1.15, 0]}>{children}</group>
    </Peca>
  );
};

const Arranjo: React.FC<{ c: Cena; per: Record<string, Personagem>; palavras: Palavra[]; cam: CamInfo; dur: number }> = ({ c, per, palavras, cam, dur }) => {
  const frame = useCurrentFrame();
  const k = Math.min(1, frame / Math.max(1, dur));
  const quem = (c.quem || []).filter((id) => per[id]);
  const P = (i: number) => per[quem[i]] || per[Object.keys(per)[0]];
  const fala = (i: number) => !!c.fala && quem[i] === c.fala || (!c.fala && i === 0);
  const ator = (i: number, x: number, z: number, rumo = 0, acao = c.acao || "parado", desloc = 0) =>
    P(i) ? <Ator key={i} per={P(i)} x={x} z={z} rumo={rumo} acao={acao} falando={fala(i)} palavras={palavras} t0={c.ini} cam={cam} deslocX={desloc} /> : null;
  const obj = (c.objeto || "estrela") as Objeto;
  const giroObj = frame / 30;
  switch (c.tipo) {
    case "gancho": case "fala": case "virada":
      return <>{ator(0, 0, 0, 0, c.tipo === "virada" ? "surpreso" : c.acao || "parado")}{quem[1] && ator(1, 1.3, -1.2, -0.5, "parado")}</>;
    case "dialogo": { const A: [number, number] = [-0.55, 0.5], B: [number, number] = [0.6, -0.4];
      const rA = Math.atan2(B[0] - A[0], B[1] - A[1]), rB = Math.atan2(A[0] - B[0], A[1] - B[1]);
      return <>{ator(0, A[0], A[1], rA * 0.6)}{ator(1, B[0], B[1], rB * 0.6)}</>; }
    case "lugar": { const x = lerp(-2.5, 2.5, k); return quem.length ? ator(0, 0, 1.0, Math.PI / 2, "anda", x) : null; }
    case "objeto": return <><Peca x={0.25} y={1.25 + Math.sin(frame / 12) * 0.08} atraso={3}><ObjetoDestaque qual={obj} giro={giroObj} /></Peca>{ator(0, -1.0, 0.4, 0.5, c.acao || "aponta")}</>;
    case "numero": { const n = Math.max(1, Math.min(12, parseInt(String(c.numero || "").replace(/\D/g, "")) || 6));
      return <>{Array.from({ length: n }, (_, i) => <Peca key={i} x={(i % 4 - 1.5) * 1.0} y={0.5 + Math.floor(i / 4) * 0} z={-1.2 - Math.floor(i / 4) * 1.1} escala={0.55} atraso={6 + i * 3}><group position={[0, 0.5, 0]}><ObjetoDestaque qual={obj} giro={giroObj + i} /></group></Peca>)}{ator(0, 1.4, 1.0, -0.4, c.acao || "comemora")}</>; }
    case "lista": { const itens = (c.itens || []).slice(0, 3); const n = Math.max(1, itens.length);
      return <>{Array.from({ length: n }, (_, i) => <Pedestal key={i} x={(i - (n - 1) / 2) * 1.6} z={-0.6} cor={["#ffd166", "#06d6a0", "#ef476f"][i]} atraso={Math.round(dur * (i / n)) + 3}><group scale={0.6}><ObjetoDestaque qual={obj} giro={giroObj} /></group></Pedestal>)}{ator(0, -2.4, 0.9, 0.7, "aponta")}</>; }
    case "comparacao": { const lado = (l: Cena["a"], x: number, i: number) => l?.personagem && per[l.personagem]
        ? <Ator key={i} per={per[l.personagem]} x={x} z={0} rumo={x < 0 ? 0.35 : -0.35} acao="parado" falando={c.fala === l.personagem} palavras={palavras} t0={c.ini} cam={cam} />
        : <Pedestal key={i} x={x} cor={i ? "#ef476f" : "#118ab2"} atraso={4 + i * 10}><group scale={0.65}><ObjetoDestaque qual={(l?.objeto || (i ? "planeta" : "estrela")) as Objeto} giro={giroObj} /></group></Pedestal>;
      return <>{lado(c.a, -1.0, 0)}{lado(c.b, 1.0, 1)}</>; }
    case "linhaDoTempo": { const anos = (c.anos || []).slice(0, 4); const n = Math.max(2, anos.length);
      return <>{Array.from({ length: n }, (_, i) => <Pedestal key={i} x={-4.5 + (9 * i) / (n - 1)} z={-0.5} cor="#f4a261" atraso={Math.round(dur * (i / n))}><group scale={0.5}><ObjetoDestaque qual={i === n - 1 ? "trofeu" : "relogio"} giro={giroObj} /></group></Pedestal>)}
        {ator(0, 0, 1.0, Math.PI / 2, "anda", lerp(-4.5, 4.5, k))}</>; }
    case "acao": { const corre = (c.acao || "corre") === "corre" || c.acao === "anda"; return ator(0, 0, 0.3, corre ? Math.PI / 2 : rumoDaAcao(c.acao), c.acao || "corre", corre ? lerp(-2.2, 2.2, k) : 0); }
    case "final": return <>{ator(0, 0, 0, 0, "acena")}{quem[1] && ator(1, 1.0, -0.6, -0.3, "acena")}</>;
  }
  // tipos novos (tiposCenaCatalogo.ts): quem aparece e onde vem da ficha
  const arr = arranjoTipo(c, k, quem.length, (id) => quem.indexOf(id));
  if (arr) { const atrasos = atrasoObjetos(c, dur); return <>
    {arr.atores.map((a, j) => <Ator key={"t" + j} per={a.fig || P(a.i)} x={a.x} z={a.z} rumo={a.rumo} acao={a.acao} falando={!a.fig && fala(a.i)} palavras={palavras} t0={c.ini} cam={cam} />)}
    {arr.objetos.map((o, j) => { const at = o.atraso || atrasos[+o.chave.slice(1)] || 3; const filho = <group scale={o.escala}><ObjetoDestaque qual={o.qual} giro={giroObj + j} /></group>;
      return o.pedestal ? <Pedestal key={o.chave} x={o.x} z={o.z} cor={o.pedestal} atraso={at}>{filho}</Pedestal> : <Peca key={o.chave} x={o.x} y={1.25 + o.y + Math.sin(frame / 12) * 0.08} z={o.z} atraso={at}>{filho}</Peca>; })}
  </>; }
  return null;
};

// ---------------------------------------------------------------- letreiros (por cima do 3D)
export const Rotulo: React.FC<{ children: React.ReactNode; k: number; estilo: Estilo; tam?: number; giro?: number; style?: React.CSSProperties }> = ({ children, k, estilo, tam = 64, giro = -2, style }) => {
  const pele = PELES[estilo];
  const fonte = FONTES[pele.fonte];
  const s = 0.4 + Math.min(1.08, k) * 0.6;
  const base: React.CSSProperties = { display: "inline-block", fontFamily: fonte, fontSize: tam, lineHeight: 1.05, color: pele.rotulo.texto, background: pele.rotulo.fundo, padding: "14px 30px", transform: `rotate(${giro}deg) scale(${s})`, opacity: Math.min(1, k * 2), textAlign: "center" };
  if (estilo === "papel") Object.assign(base, { borderRadius: 6, boxShadow: `0 10px 0 -2px #e8dcc6, 0 18px 28px ${pele.rotulo.sombra}`, fontWeight: 700 });
  if (estilo === "3d") Object.assign(base, { borderRadius: 999, border: `6px solid ${pele.rotulo.borda}`, boxShadow: `0 12px 0 ${pele.rotulo.borda}`, fontWeight: 400 });
  if (estilo === "blocos") Object.assign(base, { borderRadius: 10, border: `6px solid ${pele.rotulo.borda}`, boxShadow: `0 9px 0 ${pele.rotulo.borda}, 0 16px 22px rgba(0,0,0,.25)`, fontWeight: 400 });
  if (estilo === "recorte") Object.assign(base, { borderRadius: 4, border: "5px solid #111", boxShadow: "7px 9px 0 rgba(0,0,0,.3)", fontWeight: 400 });
  if (estilo === "hibrido") Object.assign(base, { borderRadius: 12, border: `6px solid ${pele.rotulo.borda}`, boxShadow: `10px 12px 0 ${pele.rotulo.sombra}`, fontWeight: 800, textTransform: "uppercase" });
  return <div style={{ ...base, ...style }}>{children}</div>;
};

export const Letreiros: React.FC<{ c: Cena; estilo: Estilo; dur: number }> = ({ c, estilo, dur }) => {
  const frame = useCurrentFrame(); const { fps } = useVideoConfig();
  const k = (atraso = 0) => entrada(frame, fps, atraso, 170);
  const topo: React.CSSProperties = { position: "absolute", top: 230, left: 40, right: 40, textAlign: "center" };
  if (defTipo(c.tipo)) return null; // tipos novos: o letreiro vem do EnvelopeTipo (tiposCenaVisual.tsx)
  switch (c.tipo) {
    case "gancho": case "virada": return c.texto ? <div style={topo}><Rotulo k={k(4)} estilo={estilo} tam={c.tipo === "virada" ? 92 : 76}>{c.texto}</Rotulo></div> : null;
    case "objeto": return c.texto ? <div style={{ ...topo, top: 300 }}><Rotulo k={k(8)} estilo={estilo} tam={64} giro={2}>{c.texto}</Rotulo></div> : null;
    case "numero": return <div style={{ ...topo, top: 260 }}><Rotulo k={k(2)} estilo={estilo} tam={150} giro={-3}>{c.numero || c.texto || "?"}</Rotulo>{c.texto && c.numero ? <div style={{ marginTop: 26 }}><Rotulo k={k(10)} estilo={estilo} tam={52} giro={2}>{c.texto}</Rotulo></div> : null}</div>;
    case "lista": { const itens = (c.itens || []).slice(0, 3); return <div style={{ ...topo, top: 200, display: "flex", flexDirection: "column", gap: 22, alignItems: "center" }}>{itens.map((t, i) => <Rotulo key={i} k={k(Math.round(dur * (i / Math.max(1, itens.length))) + 4)} estilo={estilo} tam={54} giro={i % 2 ? 2 : -2}>{`${i + 1}. ${t}`}</Rotulo>)}</div>; }
    case "comparacao": return <div style={{ position: "absolute", top: 250, left: 30, right: 30, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
      <Rotulo k={k(4)} estilo={estilo} tam={50} giro={-3}>{c.a?.rotulo || "Antes"}</Rotulo>
      <Rotulo k={k(9)} estilo={estilo} tam={64} giro={0} style={{ background: "#ef476f", color: "#fff", padding: "10px 22px" }}>VS</Rotulo>
      <Rotulo k={k(14)} estilo={estilo} tam={50} giro={3}>{c.b?.rotulo || "Depois"}</Rotulo></div>;
    case "linhaDoTempo": { const anos = (c.anos || []).slice(0, 4); const atual = Math.min(anos.length - 1, Math.floor((frame / Math.max(1, dur)) * anos.length)); return anos.length ? <div style={topo}><Rotulo k={k(2)} estilo={estilo} tam={120}>{anos[Math.max(0, atual)]}</Rotulo>{c.texto ? <div style={{ marginTop: 22 }}><Rotulo k={k(8)} estilo={estilo} tam={50} giro={2}>{c.texto}</Rotulo></div> : null}</div> : null; }
    case "lugar": return c.texto ? <div style={{ ...topo, top: 300 }}><Rotulo k={k(10)} estilo={estilo} tam={60}>{c.texto}</Rotulo></div> : null;
    case "final": return <div style={{ position: "absolute", bottom: 330, left: 40, right: 40, textAlign: "center" }}><Rotulo k={k(10)} estilo={estilo} tam={58} giro={-2}>{c.texto || "Comenta aí!"}</Rotulo></div>;
  }
  return null;
};

// ---------------------------------------------------------------- acabamento (grão, vinheta, lente de miniatura)
export const Acabamento: React.FC<{ estilo: Estilo; virada?: boolean }> = ({ estilo, virada }) => {
  const frame = useCurrentFrame();
  const pele = PELES[estilo];
  const ruido = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' seed='${frame % 7}'/><feColorMatrix values='0 0 0 0 0.5  0 0 0 0 0.45  0 0 0 0 0.4  0 0 0 0.6 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>")`;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {pele.miniatura && <>
        <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: "26%", backdropFilter: "blur(7px)", WebkitMaskImage: "linear-gradient(to bottom, black, transparent)", maskImage: "linear-gradient(to bottom, black, transparent)" }} />
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: "20%", backdropFilter: "blur(6px)", WebkitMaskImage: "linear-gradient(to top, black, transparent)", maskImage: "linear-gradient(to top, black, transparent)" }} />
      </>}
      <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 45%, transparent 55%, rgba(20,10,30,${pele.vinheta}) 100%)` }} />
      <AbsoluteFill style={{ backgroundImage: ruido, opacity: pele.granulado, mixBlendMode: "overlay" }} />
      {virada && <AbsoluteFill style={{ background: "#fff", opacity: Math.max(0, 1 - frame / 6) }} />}
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- a cena inteira
export const CenaView: React.FC<{ c: Cena; estilo: Estilo; personagens: Personagem[]; palavras: Palavra[]; dur: number; largura?: number; altura?: number }> = ({ c, estilo, personagens, palavras, dur, largura, altura }) => {
  const frame = useCurrentFrame(); const cfg = useVideoConfig(); const width = largura || cfg.width, height = altura || cfg.height;
  const k = Math.min(1, frame / Math.max(1, dur));
  const arrT = arranjoTipo(c, k, (c.quem || []).length);
  const camT = camTipo(c, k, frame, arrT ? arrT.atores : [], UNID_CARTAO);
  const cam0 = camT || cameraCena(c, k, frame, dur, estilo === "papel" ? 0.7 : 1);
  const cam = estilo === "papel" && !camT?.livre ? deCima(cam0) : cam0;
  const per = useMemo(() => Object.fromEntries(personagens.map((p) => [p.id, p])), [personagens]);
  const amb = ambiente(c.lugar || "campo", c.hora || "dia", estilo);
  const pele = PELES[estilo];
  const foco = Math.hypot(cam.pos[0] - cam.alvo[0], cam.pos[1] - cam.alvo[1], cam.pos[2] - cam.alvo[2]);
  const fundoCss = estilo === "papel" ? "radial-gradient(ellipse at 50% 30%, #6b4a33, #2e1f16)" : `linear-gradient(to bottom, ${amb.ceu[0]}, ${amb.ceu[1]} 62%)`;
  return (
    <EstiloCtx.Provider value={{ estilo, pele: PELES[estilo] }}>
      <AbsoluteFill style={{ background: fundoCss }}>
        <ThreeCanvas width={width} height={height} shadows gl={{ alpha: true, antialias: true, preserveDrawingBuffer: true }} camera={{ fov: cam.fov, position: cam.pos, near: 0.1, far: 200 }}>
          <EstiloCtx.Provider value={{ estilo, pele: PELES[estilo] }}>
            <Camera cam={cam} frame={frame} />
            {!temReceita(c.lugar) && (c.lugar === "floresta" || c.lugar === "campo") && (estilo === "papel" ? <BosqueGLB especies={c.lugar === "floresta" ? ["pinheiro", "carvalho", "betula"] : ["carvalho", "bordo", "cerejeira"]} n={5} z={[-12, -6]} x={7} alt={[2.4, 3.4]} t={frame / cfg.fps} est={(c.estacao || "verao") as EstacaoArvore} estilo="painterly" semente={c.lugar.length + 2} /> : <BosqueGLB especies={c.lugar === "floresta" ? ["pinheiro", "carvalho", "betula"] : ["carvalho", "bordo", "cerejeira"]} n={5} z={[-20, -9]} x={12} alt={[4, 6]} t={frame / cfg.fps} est={(c.estacao || "verao") as EstacaoArvore} estilo={estiloArvoreDa(estilo)} semente={c.lugar.length + 2} />)}{/* árvores do tree.js */}
            {temReceita(c.lugar) ? <MundoReceita lugar={c.lugar!} modo={estilo === "papel" ? "papel" : "simples"} tecnica={estilo} hora={c.hora} est={c.estacao} t={frame / cfg.fps} /> : estilo === "papel" ? <MundoPapel lugar={c.lugar || "campo"} luz={c.lugar === "espaco" ? "noite" : (c.hora || "dia")} estacao={c.estacao || "verao"} /> : <Mundo c={c} estilo={estilo} />}
            <Arranjo c={c} per={per} palavras={palavras} cam={{ pos: cam.pos }} dur={dur} />
            {estilo === "papel" ? <LentePapel foco={[cam.alvo[0], Math.max(0.8, cam.alvo[1] - 0.2), cam.alvo[2]]} aoTint={luzDe(c.lugar === "espaco" ? "noite" : (c.hora || "dia"), c.estacao || "verao", c.lugar || "campo").aoTint} /> : pele.pos && <Pos largura={width} altura={height} op={{ ...pele.pos, foco }} />}
          </EstiloCtx.Provider>
        </ThreeCanvas>
        <Acabamento estilo={estilo} virada={c.tipo === "virada"} />
        <Letreiros c={c} estilo={estilo} dur={dur} />
      </AbsoluteFill>
    </EstiloCtx.Provider>
  );
};
