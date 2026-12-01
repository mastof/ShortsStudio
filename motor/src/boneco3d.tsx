// Boneco 3D de desenho animado (material físico), com as mesmas peças do boneco 2D (boneco.ts):
// cabeça grande, olhos com íris/pupila/brilho que olham para os lados, pálpebras (pisca, alegria, raiva),
// sobrancelhas, bochechas, boca que muda de forma pela vogal da palavra falada, tronco torneado, manto em sino,
// braços com ombro e cotovelo (gestos que se misturam suavemente), mãos com polegar, cabelo e chapéus.
// Vida: gesticula enquanto fala, tiques quando está parado (mão na cintura, coça a cabeça, olha em volta,
// mãos para trás), quem ouve balança a cabeça e reage, a cabeça pula a cada sílaba, a ponta do chapéu atrasa.
import React, { useMemo } from "react";
import * as THREE from "three";
import { pecasDe, type AcaoBoneco } from "./boneco";
import type { Personagem } from "./tipos";
import type { Boca } from "./recorteBoneco";
import { Reacao3D } from "./reacao3d";
import { poseBoneco } from "./anim3d";
import { Apoio3D } from "./apoioAcao";

const M: React.FC<{ cor: string; rug?: number; sheen?: boolean; emissivo?: string; ei?: number; map?: THREE.Texture | null; transp?: number }> = ({ cor, rug = 0.7, sheen, emissivo, ei = 0, map, transp }) =>
  sheen
    ? <meshPhysicalMaterial color={cor} roughness={0.55} sheen={0.6} sheenColor="#ff9a8a" sheenRoughness={0.6} envMapIntensity={0.7} />
    : <meshStandardMaterial color={map ? "#ffffff" : cor} map={map || null} roughness={rug} metalness={0} envMapIntensity={0.8} emissive={emissivo || "#000"} emissiveIntensity={ei} transparent={transp !== undefined} opacity={transp ?? 1} />;

function escurecer(c: string, k: number) { const x = new THREE.Color(c); x.multiplyScalar(k); return "#" + x.getHexString(); }
function misturarCor(a: string, b: string, k: number) { return "#" + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString(); }

// tronco torneado (perfil de lado girado): quadril, cintura, peito, ombro e pescoço
function troncoGeo(longo: boolean, sino: boolean) {
  const pts = longo
    ? [[sino ? 0.46 : 0.32, -0.55], [sino ? 0.4 : 0.3, -0.3], [0.27, 0.0], [0.26, 0.22], [0.29, 0.42], [0.24, 0.52], [0.1, 0.6], [0.0, 0.61]]
    : [[0.24, -0.02], [0.245, 0.08], [0.225, 0.2], [0.26, 0.38], [0.28, 0.48], [0.22, 0.57], [0.1, 0.62], [0.0, 0.63]];
  return new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 32);
}

function texturaListras(cor: string, cor2: string) {
  const c = document.createElement("canvas"); c.width = 64; c.height = 256; const g = c.getContext("2d")!;
  g.fillStyle = cor; g.fillRect(0, 0, 64, 256); g.fillStyle = cor2;
  for (let y = 18; y < 236; y += 30) g.fillRect(0, y, 64, 14);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export type Pose3D = { boca?: Boca; silaba?: number; ouvindo?: boolean; semente?: number; olharYaw?: number; /** velocidade de deslocamento na cena (unid./s), para o passo casar com o chão */ vel?: number };

export const Boneco3DCartoon: React.FC<{ per: Personagem; x: number; z: number; rumo: number; acao: AcaoBoneco | string; t: number; fala: number; escala: number; pose?: Pose3D }> = ({ per, x, z, rumo, acao, t, fala, escala, pose = {} }) => {
  const p = useMemo(() => pecasDe(per), [per]);
  const longo = p.roupa.tipo === "manto" || p.roupa.tipo === "vestido" || p.roupa.tipo === "jaleco";
  const tronco = useMemo(() => troncoGeo(longo, p.roupa.tipo !== "jaleco"), [longo, p.roupa.tipo]);
  const listras = useMemo(() => (p.roupa.tipo === "listrada" ? texturaListras(p.roupa.cor, p.roupa.cor2 || "#ffffff") : null), [p.roupa.tipo, p.roupa.cor, p.roupa.cor2]);
  const sem = pose.semente ?? per.id.length * 3;
  const P = poseBoneco({ acao: String(acao), t, boca: pose.boca, silaba: pose.silaba, fala, ouvindo: pose.ouvindo, semente: sem, andar: per.andar, olharYaw: pose.olharYaw });
  const { pulo, incl, quadril, resp, bracos, expr, alegre, pisca, brow, enfase, boca, falando, atraso, reage } = P;
  const [pE, jE] = [P.pernas[0].a, P.pernas[0].j], [pD, jD] = [P.pernas[1].a, P.pernas[1].j];
  const cabX = P.cab.x, cabY = P.cab.y, cabZ = P.cab.z;
  const browY = expr === "surpreso" || enfase ? 0.2 : expr === "bravo" ? 0.13 : 0.155;
  const olharX = P.olhar.x * 0.02, olharY = P.olhar.y * 0.02;
  const pele = P.raiva ? misturarCor(p.pele, "#e8574a", 0.4 * P.raiva) : p.pele;
  const cab = p.cabelo.cor;

  const alt = (p.altura ?? 1) * escala;
  const quadrilY = 0.86;

  const mao = <group><mesh castShadow><sphereGeometry args={[0.075, 14, 10]} /><M cor={pele} sheen /></mesh><mesh position={[0.05, 0.02, 0.03]} rotation={[0, 0, -0.6]}><capsuleGeometry args={[0.022, 0.05, 4, 6]} /><M cor={pele} sheen /></mesh></group>;
  const pe = <mesh position={[0, -0.02, 0.06]} scale={[1, 0.62, 1.55]} castShadow><sphereGeometry args={[0.1, 16, 12]} /><M cor={p.sapato} rug={0.4} /></mesh>;
  const manga = p.roupa.tipo === "listrada" ? p.roupa.cor2 || "#ffffff" : p.roupa.cor;
  const adereco = (giroBraco: number) => {
    switch (p.adereco) {
      case "cajado": return <group rotation={[giroBraco, 0, 0]}><mesh position={[0, 0.1, 0.02]} castShadow><cylinderGeometry args={[0.028, 0.035, 1.9, 8]} /><M cor="#7a4f30" rug={0.8} /></mesh><mesh position={[0, 1.08, 0.02]}><octahedronGeometry args={[0.1, 0]} /><M cor="#9be7ff" rug={0.1} emissivo="#5fd4ff" ei={1.6} /></mesh></group>;
      case "lanterna": return <group position={[0, -0.18, 0]}><mesh><boxGeometry args={[0.16, 0.22, 0.16]} /><M cor="#3b3b3b" rug={0.4} /></mesh><mesh><boxGeometry args={[0.12, 0.17, 0.12]} /><M cor="#ffe28a" emissivo="#ffb347" ei={2.5} /></mesh></group>;
      case "varinha": return <group rotation={[0.9, 0, 0]}><mesh position={[0, 0.2, 0]}><cylinderGeometry args={[0.012, 0.016, 0.42, 6]} /><M cor="#5a3a22" /></mesh><mesh position={[0, 0.43, 0]}><sphereGeometry args={[0.03, 8, 6]} /><M cor="#fff2a8" emissivo="#ffd84d" ei={3} /></mesh></group>;
      case "livro": return <mesh position={[0, 0, 0.06]} rotation={[0.2, 0, 0]}><boxGeometry args={[0.26, 0.32, 0.06]} /><M cor="#a93226" /></mesh>;
      case "espada": return <group rotation={[0.3, 0, 0]}><mesh position={[0, 0.42, 0]} castShadow><boxGeometry args={[0.05, 0.7, 0.015]} /><M cor="#d9dee6" rug={0.25} /></mesh><mesh position={[0, 0.06, 0]}><boxGeometry args={[0.2, 0.04, 0.05]} /><M cor="#8a5a3b" /></mesh></group>;
      case "escudo": return <group position={[0.08, 0, 0]} rotation={[0, 0, Math.PI / 2]}><mesh castShadow><cylinderGeometry args={[0.22, 0.22, 0.04, 24]} /><M cor="#8a5a3b" /></mesh></group>;
      case "bolsa": return <mesh position={[0, -0.12, 0]}><boxGeometry args={[0.24, 0.2, 0.1]} /><M cor="#8d5524" /></mesh>;
      default: return null;
    }
  };
  // braço: ombro abre (z) e levanta para a frente (x); cotovelo dobra para a frente
  const braco = (lado: 0 | 1) => {
    const s = lado ? 1 : -1, b = bracos[lado], k = P.alcance ?? 1; // k: braço esticado (ações do catálogo que levam a mão à cabeça)
    return (
      <group key={lado} position={[s * 0.36, quadrilY + 0.53, 0]} rotation={[-b.f, 0, s * (b.a + 0.06)]}>
        <mesh position={[0, -0.135 * k, 0]} scale={[1, k, 1]} castShadow><capsuleGeometry args={[0.062, 0.27, 6, 12]} /><M cor={manga} /></mesh>
        <group position={[0, -0.27 * k, 0]} rotation={[-b.c, 0, 0]}>
          <mesh position={[0, -0.125 * k, 0]} scale={[1, k, 1]} castShadow><capsuleGeometry args={[0.056, 0.25, 6, 12]} /><M cor={manga} /></mesh>
          <group position={[0, -0.28 * k, 0]}>{mao}{lado === 1 && <group rotation={[b.c, 0, 0]}><group rotation={[0, 0, -s * (b.a + 0.06)]}><group rotation={[b.f, 0, 0]}><group position={[0.06, 0, 0]} rotation={[0.08, 0, -0.06]}>{adereco(0)}</group></group></group></group>}</group>
        </group>
      </group>
    );
  };
  const bocaForma = (() => {
    const esc = (sx: number, sy: number, dentes = true, lingua = true) => <>
      <mesh scale={[sx, sy, 0.5]}><sphereGeometry args={[0.07, 20, 14]} /><meshStandardMaterial color="#4a1419" roughness={0.5} /></mesh>
      {lingua && sy > 0.45 && <mesh position={[0, -0.04 * sy, 0.026]} scale={[sx * 0.65, 0.3, 0.35]}><sphereGeometry args={[0.05, 12, 8]} /><meshStandardMaterial color="#e06b75" roughness={0.5} /></mesh>}
      {dentes && <mesh position={[0, 0.05 * sy, 0.026]} scale={[sx * 0.85, 0.22, 0.3]}><sphereGeometry args={[0.05, 12, 8]} /><meshStandardMaterial color="#ffffff" roughness={0.3} /></mesh>}
    </>;
    if (acao === "ri" && (boca === "fecha" || boca === "M")) return <group position={[0, -0.01, 0]}>{esc(1.5, 1.05)}</group>;
    switch (boca) {
      case "A": return esc(1.05, 1.0);
      case "E": return esc(1.45, 0.55);
      case "I": return esc(1.3, 0.34);
      case "O": return esc(0.72, 0.85, false);
      case "U": return esc(0.5, 0.55, false, false);
      case "M": return <mesh scale={[1, 0.6, 1]}><torusGeometry args={[0.05, 0.013, 8, 20, Math.PI]} /><meshStandardMaterial color="#5a1e24" roughness={0.5} /></mesh>;
    }
    if (expr === "surpreso") return esc(0.6, 0.75, false);
    if (expr === "feliz") return <group rotation={[0, 0, Math.PI]}><mesh scale={[1.25, 1, 1]}><torusGeometry args={[0.065, 0.015, 8, 24, Math.PI]} /><meshStandardMaterial color="#5a1e24" roughness={0.5} /></mesh></group>;
    if (expr === "triste") return <mesh position={[0, -0.03, 0]}><torusGeometry args={[0.055, 0.013, 8, 20, Math.PI]} /><meshStandardMaterial color="#5a1e24" roughness={0.5} /></mesh>;
    if (expr === "bravo") return <group><mesh scale={[1.3, 0.3, 0.4]}><sphereGeometry args={[0.07, 16, 10]} /><meshStandardMaterial color="#4a1419" /></mesh><mesh position={[0, 0, 0.02]} scale={[1.15, 0.18, 0.3]}><sphereGeometry args={[0.065, 12, 8]} /><meshStandardMaterial color="#ffffff" /></mesh></group>;
    if (expr === "pensa") return <mesh position={[0.03, 0, 0]} rotation={[0, 0, Math.PI + 0.35]}><torusGeometry args={[0.04, 0.012, 8, 16, Math.PI * 0.8]} /><meshStandardMaterial color="#5a1e24" roughness={0.5} /></mesh>;
    return <group rotation={[0, 0, Math.PI]}><mesh><torusGeometry args={[0.05, 0.012, 8, 20, Math.PI]} /><meshStandardMaterial color="#5a1e24" roughness={0.5} /></mesh></group>;
  })();

  return (
    <group position={[x, pulo * alt, z]} rotation={[0, rumo, 0]} scale={alt}>
      {P.apoio && <group position={[0, -pulo, 0]}><Apoio3D tipo={P.apoio} assento={quadrilY * (P.quadrilFrac ?? 1) - (P.apoio === "cama" ? 0.14 : 0.06)} /></group>}
      <group position={[0, quadrilY, 0]} rotation={[0, 0, P.rotZ ?? 0]}><group position={[0, -quadrilY, 0]}>{/* corpo inteiro gira em volta do quadril (deita, cai) */}
      <group rotation={[incl, 0, quadril]}>
        {/* pernas (some debaixo do manto) */}
        {[[-0.11, pE, jE], [0.11, pD, jD]].map(([lx, a, j], i) => (
          <group key={i} position={[lx, quadrilY, 0]} rotation={[-a, 0, 0]}>
            <mesh position={[0, -0.16, 0]} castShadow><capsuleGeometry args={[0.075, 0.32, 6, 12]} /><M cor={p.calca} /></mesh>
            <group position={[0, -0.32, 0]} rotation={[j, 0, 0]}>
              <mesh position={[0, -0.15, 0]} castShadow><capsuleGeometry args={[0.068, 0.3, 6, 12]} /><M cor={p.calca} /></mesh>
              <group position={[0, -0.3, 0]}>{pe}</group>
            </group>
          </group>
        ))}
        {/* tronco */}
        <mesh geometry={tronco} position={[0, quadrilY + (longo ? 0.5 : 0.0), 0]} scale={[1, 1 + resp, 0.82]} castShadow receiveShadow>
          <M cor={p.roupa.cor} rug={0.85} map={listras} />
        </mesh>
        {longo && <mesh position={[0, quadrilY + 0.38, 0]} scale={[1, 1, 0.82]}><torusGeometry args={[0.275, 0.03, 8, 32]} /><M cor={escurecer(p.roupa.cor, 0.6)} /></mesh>}
        {longo && <mesh position={[0, quadrilY + 0.38, 0.23]}><boxGeometry args={[0.1, 0.09, 0.03]} /><M cor="#ffd23f" rug={0.3} /></mesh>}
        {p.roupa.tipo === "terno" && <mesh position={[0, quadrilY + 0.42, 0.21]} rotation={[-0.15, 0, 0]}><coneGeometry args={[0.07, 0.3, 3]} /><M cor="#ffffff" /></mesh>}
        {/* pescoço */}
        <mesh position={[0, quadrilY + 0.66, 0]}><cylinderGeometry args={[0.075, 0.085, 0.12, 12]} /><M cor={pele} sheen /></mesh>
        {braco(0)}{braco(1)}
        {p.chapeu === "capuz" && <group position={[0, quadrilY + 0.64, -0.02]} rotation={[-0.06 - atraso * 0.35, 0, 0]}><mesh position={[0, -0.38, 0]} castShadow><cylinderGeometry args={[0.27, 0.5, 0.76, 28, 1, true, Math.PI * 0.55, Math.PI * 0.9]} /><meshStandardMaterial color={p.corChapeu || p.roupa.cor} roughness={0.85} side={THREE.DoubleSide} /></mesh></group>}
        {p.adereco === "mochila" && <group position={[0, quadrilY + 0.36, -0.24]} rotation={[-atraso * 0.15, 0, 0]}><mesh castShadow><boxGeometry args={[0.38, 0.42, 0.17]} /><M cor="#c8553d" rug={0.8} /></mesh><mesh position={[0, -0.09, -0.1]}><boxGeometry args={[0.28, 0.16, 0.06]} /><M cor="#a3412d" rug={0.8} /></mesh>{[-1, 1].map((s) => <mesh key={s} position={[s * 0.13, 0.05, 0.24]} rotation={[0, 0, 0]}><boxGeometry args={[0.05, 0.42, 0.03]} /><M cor="#8a3a28" /></mesh>)}</group>}
        {/* cabeça */}
        <group position={[0, quadrilY + 1.08, 0]} rotation={[cabX, cabY, cabZ]}>
          <mesh scale={[0.96, 1.04, 0.94]} castShadow receiveShadow><sphereGeometry args={[0.36, 40, 30]} /><M cor={pele} sheen /></mesh>
          {[-1, 1].map((s) => <mesh key={s} position={[s * 0.345, -0.02, 0]} scale={[0.5, 1, 0.8]}><sphereGeometry args={[0.08, 14, 10]} /><M cor={escurecer(pele, 0.96)} sheen /></mesh>)}
          {/* bochechas */}
          {[-1, 1].map((s) => <mesh key={"b" + s} position={[s * 0.2, -0.1, 0.285]} rotation={[0, s * 0.55, 0]} scale={[1, 0.55, 0.2]}><sphereGeometry args={[0.06, 14, 10]} /><meshStandardMaterial color="#ff7a85" transparent opacity={0.45} roughness={0.8} /></mesh>)}
          {/* olhos */}
          {[-1, 1].map((s) => (
            <group key={s} position={[s * 0.125, 0.03, 0.3]} scale={expr === "surpreso" ? 1.14 : 1}>
              <mesh scale={[1, 1.18, 0.62]}><sphereGeometry args={[0.085, 24, 18]} /><meshStandardMaterial color="#f4f1ea" roughness={0.35} envMapIntensity={0.5} /></mesh>
              {!pisca && <group position={[olharX, olharY - 0.005, 0]}>
                <mesh position={[0, 0, 0.0545]}><circleGeometry args={[0.046, 24]} /><meshStandardMaterial color="#5b3a1e" roughness={0.3} /></mesh>
                <mesh position={[0, 0, 0.0552]}><circleGeometry args={[expr === "surpreso" ? 0.018 : 0.025, 20]} /><meshBasicMaterial color="#0d0a08" /></mesh>
                <mesh position={[0.016, 0.02, 0.0558]}><circleGeometry args={[0.011, 12]} /><meshBasicMaterial color="#ffffff" /></mesh>
              </group>}
              {/* pálpebra de cima: pisca, pesa na tristeza, fecha em ângulo na raiva */}
              <mesh rotation={[pisca ? 0.15 : -1.15 + (expr === "triste" ? 0.35 : expr === "bravo" ? 0.45 : acao === "cochila" ? 1.3 : 0), 0, expr === "bravo" ? s * 0.3 : expr === "triste" ? -s * 0.25 : 0]} scale={[1.08, 1.25, 0.7]}><sphereGeometry args={[0.088, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /><M cor={escurecer(pele, 0.94)} sheen /></mesh>
              {/* pálpebra de baixo: sobe no sorriso (olhos de alegria) */}
              {alegre && !pisca && <mesh rotation={[Math.PI + 1.0, 0, 0]} scale={[1.08, 1.25, 0.7]}><sphereGeometry args={[0.088, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /><M cor={escurecer(pele, 0.96)} sheen /></mesh>}
              <mesh position={[0, browY, 0.02]} rotation={[0, 0, Math.PI / 2 + s * (s < 0 ? brow[0] : brow[1])]}><capsuleGeometry args={[0.019, 0.095, 4, 8]} /><M cor={p.cabelo.estilo === "careca" ? "#4a3428" : escurecer(cab, 0.85)} /></mesh>
            </group>
          ))}
          {/* nariz */}
          <mesh position={[0, -0.06, 0.345]} scale={p.rosto?.bigode ? [1.2, 1, 1.25] : [1, 1, 1]}><sphereGeometry args={[0.055, 18, 14]} /><M cor={escurecer(pele, 0.97)} sheen /></mesh>
          {/* boca pela vogal */}
          <group position={[0, -0.17, 0.315]} rotation={[-0.25, 0, 0]}>{bocaForma}</group>
          {p.rosto?.bigode && <group position={[0, -0.11, 0.35]}>{[-1, 1].map((s) => <mesh key={s} position={[s * 0.055, -0.012, 0]} rotation={[0, 0, Math.PI / 2 - s * (0.3 + (falando ? Math.sin(t * 14) * 0.08 : 0))]}><capsuleGeometry args={[0.024, 0.08, 4, 8]} /><M cor={p.cabelo.estilo === "careca" ? "#3b2a20" : cab} rug={0.6} /></mesh>)}</group>}
          {p.rosto?.barba && <mesh position={[0, -0.2, 0.12]} scale={[1, 0.75, 0.9]}><sphereGeometry args={[0.27, 24, 16, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55]} /><M cor={cab} rug={0.8} /></mesh>}
          {p.rosto?.oculos && <group position={[0, 0.03, 0.37]}>{[-1, 1].map((s) => <mesh key={s} position={[s * 0.125, 0, 0]}><torusGeometry args={[0.075, 0.011, 8, 28]} /><M cor="#222222" rug={0.3} /></mesh>)}<mesh><boxGeometry args={[0.08, 0.012, 0.012]} /><M cor="#222222" /></mesh>{[-1, 1].map((s) => <mesh key={"h" + s} position={[s * 0.27, 0.01, -0.19]} rotation={[0, s * 0.36, 0]}><boxGeometry args={[0.012, 0.014, 0.38]} /><M cor="#222222" /></mesh>)}</group>}
          {/* cabelo em volumes */}
          {p.cabelo.estilo !== "careca" && p.chapeu !== "capuz" && <group>
            <mesh position={[0, 0.07, -0.025]} scale={[1.04, 0.95, 1.04]}><sphereGeometry args={[0.37, 36, 20, 0, Math.PI * 2, 0, Math.PI * 0.48]} /><M cor={cab} rug={0.55} /></mesh>
            {/* nuca: a parte de trás que só aparece quando ele vira (antes a cabeça ficava careca atrás) */}
            {p.cabelo.estilo !== "longo" && <mesh position={[0, 0.07, -0.025]} scale={[1.04, 0.95, 1.04]}><sphereGeometry args={[0.37, 36, 10, Math.PI * 1.1, Math.PI * 0.8, Math.PI * 0.44, Math.PI * 0.2]} /><M cor={cab} rug={0.55} /></mesh>}
            {p.cabelo.estilo === "curto" && [-0.16, 0, 0.16].map((ox, i) => <mesh key={i} position={[ox, 0.2, 0.25]} rotation={[0.6, 0, ox * 2]} scale={[1, 0.6, 0.8]}><sphereGeometry args={[0.1, 14, 10]} /><M cor={cab} rug={0.55} /></mesh>)}
            {p.cabelo.estilo === "espetado" && Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * Math.PI * 2; return <mesh key={i} position={[Math.cos(a) * 0.2, 0.3, Math.sin(a) * 0.2]} rotation={[Math.sin(a) * 0.7 + atraso * 0.3, 0, -Math.cos(a) * 0.7]}><coneGeometry args={[0.07, 0.22, 8]} /><M cor={cab} /></mesh>; })}
            {p.cabelo.estilo === "cacheado" && Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; const y = 0.18 + (i % 3) * 0.06; return <mesh key={i} position={[Math.cos(a) * 0.3, y, Math.sin(a) * 0.28 - 0.02]}><sphereGeometry args={[0.1, 12, 10]} /><M cor={cab} rug={0.7} /></mesh>; })}
            {p.cabelo.estilo === "longo" && <group position={[0, 0.1, -0.1]} rotation={[atraso * 0.4, 0, 0]}><mesh position={[0, -0.25, -0.04]} scale={[1, 1.4, 0.7]}><sphereGeometry args={[0.33, 24, 16]} /><M cor={cab} rug={0.55} /></mesh></group>}
            {p.cabelo.estilo === "coque" && <mesh position={[0, 0.36, -0.15]}><sphereGeometry args={[0.13, 18, 14]} /><M cor={cab} rug={0.55} /></mesh>}
          </group>}
          {/* chapéus (a ponta do de bruxa e o pompom da boina balançam atrasados) */}
          {p.chapeu === "bruxa" && <group position={[0, 0.24, -0.02]} rotation={[-0.12, 0, 0.05]}>
            <mesh castShadow><cylinderGeometry args={[0.62, 0.66, 0.035, 40]} /><M cor={p.corChapeu || "#3d3b8e"} rug={0.8} /></mesh>
            <mesh position={[0, 0.03, 0]}><cylinderGeometry args={[0.33, 0.34, 0.08, 32]} /><M cor="#8a5a3b" rug={0.6} /></mesh>
            <mesh position={[0, 0.3, 0]} castShadow><coneGeometry args={[0.33, 0.62, 32, 1, true]} /><M cor={p.corChapeu || "#3d3b8e"} rug={0.8} /></mesh>
            <group position={[0, 0.58, 0]} rotation={[atraso * 0.6, 0, -0.9 + atraso]}><mesh position={[0, 0.13, 0]} castShadow><coneGeometry args={[0.11, 0.3, 20]} /><M cor={p.corChapeu || "#3d3b8e"} rug={0.8} /></mesh></group>
            <mesh position={[0.2, 0.18, 0.24]} rotation={[0.3, 0.6, 0]}><octahedronGeometry args={[0.055, 0]} /><M cor="#ffd23f" rug={0.3} emissivo="#ffb703" ei={0.3} /></mesh>
          </group>}
          {p.chapeu === "boina" && <group position={[0.04, 0.27, -0.02]} rotation={[-0.15, 0, -0.18]}><mesh scale={[1, 0.32, 1]} castShadow><sphereGeometry args={[0.4, 32, 18]} /><M cor={p.corChapeu || "#d62828"} rug={0.85} /></mesh><group position={[0, 0.12, 0]} rotation={[atraso, 0, atraso * 0.5]}><mesh position={[0, 0.02, 0]}><cylinderGeometry args={[0.015, 0.02, 0.05, 8]} /><M cor={p.corChapeu || "#d62828"} /></mesh></group></group>}
          {p.chapeu === "bone" && <group position={[0, 0.17, 0]}><mesh scale={[1.04, 0.7, 1.04]} castShadow><sphereGeometry args={[0.37, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2]} /><M cor={p.corChapeu || "#118ab2"} /></mesh><mesh position={[0, 0.0, 0.33]} rotation={[0.15, 0, 0]} scale={[1, 0.1, 1]}><cylinderGeometry args={[0.24, 0.24, 0.2, 24, 1, false, -Math.PI / 2, Math.PI]} /><M cor={escurecer(p.corChapeu || "#118ab2", 0.85)} /></mesh></group>}
          {p.chapeu === "coroa" && <group position={[0, 0.34, 0]}><mesh><cylinderGeometry args={[0.24, 0.24, 0.12, 24, 1, true]} /><M cor="#ffc93c" rug={0.25} /></mesh>{Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2; return <mesh key={i} position={[Math.cos(a) * 0.24, 0.1, Math.sin(a) * 0.24]}><coneGeometry args={[0.04, 0.1, 8]} /><M cor="#ffc93c" rug={0.25} /></mesh>; })}</group>}
          {/* capuz: casca com a abertura virada para a FRENTE (o rosto aparece; nuca, orelhas e topo ficam cobertos) */}
          {p.chapeu === "capuz" && <group position={[0, 0.02, -0.04]} rotation={[0, Math.PI / 2, 0]} scale={1.12}>
            <mesh castShadow><sphereGeometry args={[0.37, 40, 24, Math.PI * 0.26, Math.PI * 1.48, 0, Math.PI * 0.74]} /><meshStandardMaterial color={p.corChapeu || p.roupa.cor} roughness={0.85} side={THREE.DoubleSide} /></mesh>
            <mesh rotation={[0, 0, 0]}><sphereGeometry args={[0.355, 40, 24, Math.PI * 0.26, Math.PI * 1.48, 0, Math.PI * 0.74]} /><meshStandardMaterial color={escurecer(p.corChapeu || p.roupa.cor, 0.55)} roughness={0.9} side={THREE.BackSide} /></mesh>
          </group>}
          {p.chapeu === "capuz" && p.cabelo.estilo !== "careca" && <mesh position={[0, 0.17, 0.2]} rotation={[0.95, 0, 0]} scale={[1.25, 0.55, 0.6]}><sphereGeometry args={[0.2, 20, 12]} /><M cor={cab} rug={0.55} /></mesh>}
          {/* reações de cartum (estalam na entrada, ficam viradas para a câmera) */}
          <Reacao3D acao={String(acao)} expr={expr} t={t} desde={P.desdeReacao} ouvindo={!!reage} />
        </group>
      </group>
      </group></group>
    </group>
  );
};
