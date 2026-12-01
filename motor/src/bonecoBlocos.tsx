// Pele "Blocos" (avatar de blocos de plástico, gênero dos jogos de construção online), com personagens ORIGINAIS:
// cabeça cúbica arredondada, tronco e membros em blocos com cotovelo e joelho, plástico liso e brilhante.
// O rosto é uma pintura na frente da cabeça (redesenhada a cada quadro): olhos com brilho, sobrancelhas,
// bochechas, boca pela vogal falada, piscar, olhos de alegria, bigode/barba/óculos. A atuação inteira vem
// do núcleo comum (anim3d.ts): gestos, tiques, quem ouve reage, andar, corrida, reações de cartum.
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { pecasDe } from "./boneco";
import type { Personagem } from "./tipos";
import { poseBoneco, type Pose } from "./anim3d";
import { Reacao3D } from "./reacao3d";
import { Apoio3D } from "./apoioAcao";
import type { Pose3D } from "./boneco3d";

const geoCache = new Map<string, THREE.BufferGeometry>();
const caixa = (w: number, h: number, d: number, r = 0.05) => { const k = `${w}|${h}|${d}|${r}`; if (!geoCache.has(k)) geoCache.set(k, new RoundedBoxGeometry(w, h, d, 3, r)); return geoCache.get(k)!; };
const Plast: React.FC<{ cor: string; map?: THREE.Texture | null; rug?: number; emissivo?: string; ei?: number }> = ({ cor, map, rug = 0.38, emissivo, ei = 0 }) =>
  <meshStandardMaterial color={map ? "#ffffff" : cor} map={map || null} roughness={rug < 0.25 ? rug : Math.max(rug, 0.8)} metalness={0} envMapIntensity={0.55} emissive={emissivo || "#000"} emissiveIntensity={ei} />;
const Bloco: React.FC<{ w: number; h: number; d: number; cor: string; p?: [number, number, number]; r?: [number, number, number]; raio?: number; map?: THREE.Texture | null; rug?: number; emissivo?: string; ei?: number }> = ({ w, h, d, cor, p = [0, 0, 0], r = [0, 0, 0], raio = 0.05, map, rug, emissivo, ei }) =>
  <mesh geometry={caixa(w, h, d, raio)} position={p} rotation={r} castShadow receiveShadow><Plast cor={cor} map={map} rug={rug} emissivo={emissivo} ei={ei} /></mesh>;

function escurecer(c: string, k: number) { const x = new THREE.Color(c); x.multiplyScalar(k); return "#" + x.getHexString(); }
function misturar(a: string, b: string, k: number) { return "#" + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString(); }

/** Estampa da camisa (listras, terno com gravata, jaleco aberto) numa textura. */
function texturaCamisa(tipo: string, cor: string, cor2: string) {
  if (!["listrada", "terno", "jaleco"].includes(tipo)) return null;
  const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d")!;
  g.fillStyle = cor; g.fillRect(0, 0, 128, 128);
  if (tipo === "listrada") { g.fillStyle = cor2; for (let y = 10; y < 128; y += 26) g.fillRect(0, y, 128, 12); }
  if (tipo === "terno") { g.fillStyle = "#ffffff"; g.beginPath(); g.moveTo(44, 0); g.lineTo(84, 0); g.lineTo(64, 70); g.fill(); g.fillStyle = "#c0392b"; g.fillRect(58, 4, 12, 60); }
  if (tipo === "jaleco") { g.fillStyle = "#cfd6de"; g.fillRect(60, 0, 8, 128); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; return t;
}

/** Pinta o rosto no canvas a partir da pose. */
function pintarRosto(g: CanvasRenderingContext2D, P: Pose, acao: string, p: ReturnType<typeof pecasDe>) {
  g.clearRect(0, 0, 256, 256);
  const tinta = "#1d1a1f", ox = P.olhar.x * 7, oy = -P.olhar.y * 6;
  // bochechas
  g.fillStyle = "rgba(255,105,120,.38)"; for (const x of [62, 194]) { g.beginPath(); g.ellipse(x, 168, 20, 11, 0, 0, Math.PI * 2); g.fill(); }
  // olhos
  for (const [i, x] of [[0, 90], [1, 166]] as [number, number][]) {
    g.strokeStyle = tinta; g.fillStyle = tinta; g.lineCap = "round";
    if (P.alegre && !P.pisca) { g.lineWidth = 9; g.beginPath(); g.arc(x, 128, 17, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
    else if (P.pisca) { g.lineWidth = 8; g.beginPath(); g.moveTo(x - 17, 122); g.quadraticCurveTo(x, 130, x + 17, 122); g.stroke(); }
    else {
      const ry = P.expr === "surpreso" ? 30 : 24, rx = P.expr === "surpreso" ? 17 : 15;
      g.beginPath(); g.ellipse(x + ox, 118 + oy, rx, ry, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#ffffff"; g.beginPath(); g.arc(x + ox - 5, 108 + oy, 5.5, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(x + ox + 5, 128 + oy, 2.5, 0, Math.PI * 2); g.fill();
      if (P.expr === "bravo") { g.fillStyle = misturar(p.pele, "#e8574a", 0.4); g.beginPath(); g.moveTo(x - 22, 88); g.lineTo(x + 22, 88); g.lineTo(i ? x - 22 : x + 22, 108); g.closePath(); g.fill(); }
    }
    // sobrancelha
    const ang = (i ? P.brow[1] : P.brow[0]) * -1, by = P.expr === "surpreso" || P.enfase ? 74 : P.expr === "bravo" ? 90 : 82;
    g.strokeStyle = p.cabelo.estilo === "careca" ? "#4a3428" : escurecer(p.cabelo.cor, 0.8); g.lineWidth = 9;
    g.beginPath(); g.moveTo(x - 17 * Math.cos(ang), by - 17 * Math.sin(ang) * (i ? -1 : 1)); g.lineTo(x + 17 * Math.cos(ang), by + 17 * Math.sin(ang) * (i ? -1 : 1)); g.stroke();
  }
  if (p.rosto?.oculos) { g.strokeStyle = tinta; g.lineWidth = 6; for (const x of [90, 166]) { g.beginPath(); g.arc(x, 120, 30, 0, Math.PI * 2); g.stroke(); } g.beginPath(); g.moveTo(120, 118); g.lineTo(136, 118); g.stroke(); }
  // boca pela vogal
  const mx = 128, my = 184, esc = "#4a1419";
  const oval = (rx: number, ry: number, dentes: boolean, lingua: boolean) => {
    g.fillStyle = esc; g.beginPath(); g.ellipse(mx, my, rx, ry, 0, 0, Math.PI * 2); g.fill();
    if (lingua && ry > 12) { g.fillStyle = "#e06b78"; g.beginPath(); g.ellipse(mx, my + ry * 0.45, rx * 0.6, ry * 0.4, 0, 0, Math.PI * 2); g.fill(); }
    if (dentes) { g.fillStyle = "#ffffff"; g.fillRect(mx - rx * 0.7, my - ry + 2, rx * 1.4, Math.min(8, ry * 0.5)); }
  };
  if (acao === "ri" && (P.boca === "fecha" || P.boca === "M")) { g.fillStyle = esc; g.beginPath(); g.moveTo(mx - 34, my - 10); g.quadraticCurveTo(mx, my - 14, mx + 34, my - 10); g.quadraticCurveTo(mx + 30, my + 30, mx, my + 32); g.quadraticCurveTo(mx - 30, my + 30, mx - 34, my - 10); g.fill(); g.fillStyle = "#ffffff"; g.fillRect(mx - 26, my - 12, 52, 8); g.fillStyle = "#e06b78"; g.beginPath(); g.ellipse(mx, my + 20, 15, 8, 0, 0, Math.PI * 2); g.fill(); }
  else switch (P.boca) {
    case "A": oval(20, 19, true, true); break;
    case "E": oval(28, 11, true, false); break;
    case "I": oval(24, 7, true, false); break;
    case "O": oval(13, 16, false, false); break;
    case "U": oval(9, 10, false, false); break;
    case "M": g.strokeStyle = tinta; g.lineWidth = 7; g.beginPath(); g.moveTo(mx - 16, my); g.lineTo(mx + 16, my); g.stroke(); break;
    default: {
      g.strokeStyle = tinta; g.lineWidth = 7; g.lineCap = "round"; g.beginPath();
      if (P.expr === "feliz") { g.fillStyle = esc; g.moveTo(mx - 28, my - 8); g.quadraticCurveTo(mx, my + 30, mx + 28, my - 8); g.closePath(); g.fill(); break; }
      if (P.expr === "triste") g.arc(mx, my + 18, 18, Math.PI * 1.15, Math.PI * 1.85);
      else if (P.expr === "surpreso") { oval(12, 15, false, false); break; }
      else if (P.expr === "bravo") { g.moveTo(mx - 22, my + 4); g.lineTo(mx - 11, my - 4); g.lineTo(mx, my + 4); g.lineTo(mx + 11, my - 4); g.lineTo(mx + 22, my + 4); }
      else if (P.expr === "pensa") { g.moveTo(mx - 14, my + 2); g.quadraticCurveTo(mx + 6, my + 4, mx + 20, my - 6); }
      else g.arc(mx, my - 14, 20, Math.PI * 0.2, Math.PI * 0.8);
      g.stroke();
    }
  }
  const pelo = p.cabelo.estilo === "careca" ? "#3b2a20" : p.cabelo.cor;
  if (p.rosto?.bigode) { g.fillStyle = pelo; g.beginPath(); g.moveTo(mx - 40, my - 10); g.quadraticCurveTo(mx - 20, my - 30, mx, my - 18); g.quadraticCurveTo(mx + 20, my - 30, mx + 40, my - 10); g.quadraticCurveTo(mx + 18, my - 12, mx, my - 12); g.quadraticCurveTo(mx - 18, my - 12, mx - 40, my - 10); g.fill(); }
  if (p.rosto?.barba) { g.fillStyle = pelo; g.beginPath(); g.moveTo(10, 150); g.quadraticCurveTo(128, 300, 246, 150); g.lineTo(246, 256); g.lineTo(10, 256); g.fill(); }
  if (p.rosto?.sardas) { g.fillStyle = "rgba(120,60,30,.55)"; for (const [x, y] of [[54, 146], [66, 154], [190, 146], [202, 154]]) { g.beginPath(); g.arc(x, y, 3.5, 0, Math.PI * 2); g.fill(); } }
}

export const BonecoBlocos: React.FC<{ per: Personagem; x: number; z: number; rumo: number; acao: string; t: number; fala: number; escala: number; pose?: Pose3D }> = ({ per, x, z, rumo, acao, t, fala, escala, pose = {} }) => {
  const p = useMemo(() => pecasDe(per), [per]);
  const sem = pose.semente ?? per.id.length * 3;
  const P = poseBoneco({ acao, t, boca: pose.boca, silaba: pose.silaba, fala, ouvindo: pose.ouvindo, semente: sem, andar: per.andar, olharYaw: pose.olharYaw, rigidez: 0.15 });
  const { canvas, tex } = useMemo(() => { const c = document.createElement("canvas"); c.width = c.height = 256; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return { canvas: c, tex: t }; }, []);
  pintarRosto(canvas.getContext("2d")!, P, acao, p); tex.needsUpdate = true;
  const camisa = useMemo(() => texturaCamisa(p.roupa.tipo, p.roupa.cor, p.roupa.cor2 || "#ffffff"), [p.roupa.tipo, p.roupa.cor, p.roupa.cor2]);
  const longo = p.roupa.tipo === "manto" || p.roupa.tipo === "vestido";
  const pele = P.raiva ? misturar(p.pele, "#e8574a", 0.4 * P.raiva) : p.pele;
  const manga = p.roupa.tipo === "listrada" ? (p.roupa.cor2 || p.roupa.cor) : p.roupa.tipo === "terno" ? "#2b2d42" : p.roupa.cor;
  const tronco = p.roupa.tipo === "terno" ? "#2b2d42" : p.roupa.cor;
  const cab = p.cabelo.cor, alt = (p.altura ?? 1) * escala;
  const QY = 0.9; // quadril

  const adereco = (() => {
    switch (p.adereco) {
      case "cajado": return <group><Bloco w={0.1} h={2.0} d={0.1} cor="#7a4f30" p={[0, 0.2, 0]} raio={0.02} /><Bloco w={0.2} h={0.2} d={0.2} cor="#9be7ff" p={[0, 1.25, 0]} r={[0.6, 0.6, 0]} raio={0.03} emissivo="#5fd4ff" ei={1.2} /></group>;
      case "lanterna": return <group position={[0, -0.25, 0]}><Bloco w={0.2} h={0.26} d={0.2} cor="#ffe28a" emissivo="#ffb347" ei={2} /></group>;
      case "varinha": return <group rotation={[0.9, 0, 0]}><Bloco w={0.04} h={0.5} d={0.04} cor="#5a3a22" p={[0, 0.25, 0]} raio={0.01} /><Bloco w={0.08} h={0.08} d={0.08} cor="#fff2a8" p={[0, 0.52, 0]} raio={0.01} emissivo="#ffd84d" ei={2} /></group>;
      case "livro": return <Bloco w={0.3} h={0.36} d={0.08} cor="#a93226" p={[0, 0, 0.1]} />;
      case "espada": return <group rotation={[0.3, 0, 0]}><Bloco w={0.08} h={0.8} d={0.03} cor="#d9dee6" p={[0, 0.45, 0]} raio={0.01} rug={0.25} /><Bloco w={0.26} h={0.06} d={0.08} cor="#8a5a3b" p={[0, 0.06, 0]} raio={0.01} /></group>;
      case "escudo": return <Bloco w={0.06} h={0.5} d={0.44} cor="#8a5a3b" p={[0.14, 0, 0]} raio={0.04} />;
      case "bolsa": return <Bloco w={0.28} h={0.24} d={0.12} cor="#8d5524" p={[0, -0.16, 0]} />;
      default: return null;
    }
  })();
  // braço em dois blocos (ombro e cotovelo); a mão é o fim do bloco de baixo, cor de pele
  const braco = (lado: 0 | 1) => {
    const s = lado ? 1 : -1, b = P.bracos[lado];
    return (
      <group key={lado} position={[s * 0.62, QY + 0.66, 0]} rotation={[-b.f, 0, s * (b.a + 0.02)]}>
        <Bloco w={0.38} h={0.4} d={0.38} cor={manga} p={[0, -0.16, 0]} />
        <group position={[0, -0.36, 0]} rotation={[-b.c * 0.85, 0, 0]}>
          <Bloco w={0.36} h={0.26} d={0.36} cor={manga} p={[0, -0.1, 0]} />
          <Bloco w={0.34} h={0.16} d={0.34} cor={pele} p={[0, -0.3, 0]} raio={0.06} />
          {lado === 1 && <group position={[0, -0.3, 0.05]}><group rotation={[b.c * 0.85, 0, 0]}><group rotation={[0, 0, -s * (b.a + 0.02)]}><group rotation={[b.f, 0, 0]}>{adereco}</group></group></group></group>}
        </group>
      </group>
    );
  };
  // chapéus e cabelo de blocos
  const cabelo = (() => {
    if (p.cabelo.estilo === "careca" || p.chapeu === "capuz") return null;
    const topo = <Bloco w={0.68} h={0.2} d={0.68} cor={cab} p={[0, 0.27, -0.01]} raio={0.06} />;
    switch (p.cabelo.estilo) {
      case "espetado": return <group>{topo}<Bloco w={0.68} h={0.36} d={0.14} cor={cab} p={[0, 0.08, -0.28]} raio={0.04} />{[[-0.2, 0.15], [0, 0.0], [0.2, -0.15], [-0.1, -0.2], [0.15, 0.2]].map(([a, b], i) => <Bloco key={i} w={0.16} h={0.2} d={0.16} cor={cab} p={[a, 0.42, b]} r={[b * 1.5, 0, -a * 1.5]} raio={0.03} />)}</group>;
      case "cacheado": return <group>{topo}{Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2; return <Bloco key={i} w={0.2} h={0.2} d={0.2} cor={cab} p={[Math.cos(a) * 0.33, 0.2 + (i % 2) * 0.08, Math.sin(a) * 0.33 - 0.03]} raio={0.07} />; })}</group>;
      case "longo": return <group>{topo}<Bloco w={0.7} h={0.78} d={0.18} cor={cab} p={[0, -0.12, -0.27]} r={[P.atraso * 0.3, 0, 0]} raio={0.05} />{[-1, 1].map((s) => <Bloco key={s} w={0.08} h={0.42} d={0.34} cor={cab} p={[s * 0.33, 0.06, -0.14]} raio={0.03} />)}</group>;
      case "coque": return <group>{topo}<Bloco w={0.68} h={0.36} d={0.14} cor={cab} p={[0, 0.08, -0.28]} raio={0.04} /><Bloco w={0.26} h={0.24} d={0.26} cor={cab} p={[0, 0.48, -0.16]} raio={0.08} /></group>;
      default: return <group>{topo}<Bloco w={0.68} h={0.1} d={0.16} cor={cab} p={[0, 0.2, 0.27]} raio={0.04} /><Bloco w={0.68} h={0.4} d={0.14} cor={cab} p={[0, 0.06, -0.28]} raio={0.04} /></group>;
    }
  })();
  const chapeu = (() => {
    const c = p.corChapeu;
    switch (p.chapeu) {
      case "bruxa": return <group position={[0, 0.34, 0]} rotation={[-0.06, 0, 0.04]}>
        <Bloco w={1.1} h={0.06} d={1.1} cor={c || "#3d3b8e"} raio={0.02} />
        <Bloco w={0.66} h={0.1} d={0.66} cor="#8a5a3b" p={[0, 0.07, 0]} raio={0.02} />
        <mesh position={[0, 0.42, 0]} rotation={[0, Math.PI / 4, 0]} castShadow><coneGeometry args={[0.46, 0.7, 4, 1]} /><Plast cor={c || "#3d3b8e"} /></mesh>
        <group position={[0, 0.74, 0]} rotation={[P.atraso * 0.5, 0, -0.8 + P.atraso]}><mesh position={[0, 0.14, 0]} rotation={[0, Math.PI / 4, 0]} castShadow><coneGeometry args={[0.13, 0.3, 4, 1]} /><Plast cor={c || "#3d3b8e"} /></mesh></group>
        <Bloco w={0.12} h={0.12} d={0.04} cor="#ffd23f" p={[0, 0.3, 0.3]} r={[0, 0, Math.PI / 4]} raio={0.01} emissivo="#ffb703" ei={0.3} />
      </group>;
      case "boina": return <group position={[0.04, 0.33, 0]} rotation={[-0.1, 0, -0.14]}><Bloco w={0.78} h={0.18} d={0.78} cor={c || "#d62828"} raio={0.08} /><group rotation={[P.atraso, 0, P.atraso * 0.5]}><Bloco w={0.12} h={0.12} d={0.12} cor="#ffd23f" p={[0, 0.14, 0]} raio={0.04} /></group></group>;
      case "bone": return <group position={[0, 0.3, 0]}><Bloco w={0.7} h={0.22} d={0.7} cor={c || "#118ab2"} raio={0.08} /><Bloco w={0.56} h={0.05} d={0.36} cor={escurecer(c || "#118ab2", 0.8)} p={[0, -0.08, 0.46]} raio={0.02} /></group>;
      case "coroa": return <group position={[0, 0.38, 0]}>{[[-0.24, 0], [0.24, 0], [0, -0.24], [0, 0.24]].map(([a, b], i) => <Bloco key={i} w={a ? 0.08 : 0.56} h={0.18} d={a ? 0.56 : 0.08} cor="#ffc93c" p={[a, 0, b]} raio={0.02} rug={0.2} />)}{[[-0.24, -0.24], [0.24, -0.24], [-0.24, 0.24], [0.24, 0.24]].map(([a, b], i) => <Bloco key={"p" + i} w={0.1} h={0.16} d={0.1} cor="#ffc93c" p={[a, 0.14, b]} raio={0.02} rug={0.2} />)}</group>;
      // capuz: caixa atrás da cabeça + moldura na frente (testa e laterais), o rosto fica no vão
      case "capuz": return <group><Bloco w={0.76} h={0.76} d={0.6} cor={c || p.roupa.cor} p={[0, 0.06, -0.1]} raio={0.12} />
        <Bloco w={0.76} h={0.14} d={0.14} cor={escurecer(c || p.roupa.cor, 0.85)} p={[0, 0.37, 0.27]} raio={0.05} />
        {[-1, 1].map((s) => <Bloco key={s} w={0.12} h={0.66} d={0.14} cor={escurecer(c || p.roupa.cor, 0.85)} p={[s * 0.33, 0.02, 0.27]} raio={0.05} />)}</group>;
      default: return null;
    }
  })();

  return (
    <group position={[x, P.pulo * alt, z]} rotation={[0, rumo, 0]} scale={alt}>
      {P.apoio && <group position={[0, -P.pulo, 0]}><Apoio3D tipo={P.apoio} assento={QY * (P.quadrilFrac ?? 1) - (P.apoio === "cama" ? 0.2 : 0.08)} /></group>}
      <group position={[0, QY, 0]} rotation={[0, 0, P.rotZ ?? 0]}><group position={[0, -QY, 0]}>{/* corpo inteiro gira em volta do quadril (deita, cai) */}
      <group rotation={[P.incl, 0, P.quadril]}>
        {/* pernas: coxa e canela em blocos, sapato na ponta */}
        {[0, 1].map((i) => { const s = i ? 1 : -1, pe = P.pernas[i]; return (
          <group key={i} position={[s * 0.21, QY, 0]} rotation={[-pe.a, 0, 0]}>
            <Bloco w={0.4} h={0.46} d={0.4} cor={p.calca} p={[0, -0.22, 0]} />
            <group position={[0, -0.44, 0]} rotation={[pe.j, 0, 0]}>
              <Bloco w={0.38} h={0.34} d={0.38} cor={p.calca} p={[0, -0.15, 0]} />
              <Bloco w={0.4} h={0.14} d={0.44} cor={p.sapato} p={[0, -0.38, 0.03]} />
            </group>
          </group>); })}
        {/* tronco (e saia do manto/vestido) */}
        <group position={[0, QY + 0.37, 0]} scale={[1, 1 + P.resp, 1]}>
          <Bloco w={0.86} h={0.76} d={0.44} cor={tronco} map={camisa} raio={0.06} />
          {p.roupa.tipo === "terno" && <Bloco w={0.3} h={0.5} d={0.02} cor="#ffffff" p={[0, 0.1, 0.225]} raio={0.005} />}
          {p.roupa.tipo === "terno" && <Bloco w={0.08} h={0.4} d={0.02} cor="#c0392b" p={[0, 0.06, 0.24]} raio={0.005} />}
        </group>
        {longo && <mesh position={[0, QY - 0.18, 0]} rotation={[0, Math.PI / 4, 0]} castShadow><cylinderGeometry args={[0.66, 0.86, 0.5, 4, 1]} /><Plast cor={p.roupa.cor} /></mesh>}
        {longo && <Bloco w={0.9} h={0.1} d={0.48} cor={escurecer(p.roupa.cor, 0.6)} p={[0, QY + 0.06, 0]} raio={0.03} />}
        {longo && <Bloco w={0.14} h={0.12} d={0.04} cor="#ffd23f" p={[0, QY + 0.06, 0.25]} raio={0.02} rug={0.2} />}
        {braco(0)}{braco(1)}
        {/* chapas das costas: capa do capuz e mochila (balançam atrasadas) */}
        {p.chapeu === "capuz" && <group position={[0, QY + 0.74, -0.24]} rotation={[0.08 - P.atraso * 0.3, 0, 0]}><Bloco w={0.96} h={0.98} d={0.06} cor={p.corChapeu || p.roupa.cor} p={[0, -0.46, 0]} raio={0.02} /></group>}
        {p.adereco === "mochila" && <group position={[0, QY + 0.42, -0.34]} rotation={[-P.atraso * 0.1, 0, 0]}><Bloco w={0.6} h={0.62} d={0.24} cor="#c8553d" raio={0.06} /><Bloco w={0.44} h={0.22} d={0.06} cor="#a3412d" p={[0, -0.12, -0.14]} raio={0.03} /></group>}
        {p.adereco === "mochila" && [-1, 1].map((s) => <Bloco key={"al" + s} w={0.08} h={0.66} d={0.03} cor="#8a3a28" p={[s * 0.22, QY + 0.4, 0.235]} raio={0.01} />)}
        {/* cabeça cúbica arredondada com o rosto pintado */}
        <group position={[0, 1.95, 0]} rotation={[P.cab.x, P.cab.y, P.cab.z]}>
          <Bloco w={0.24} h={0.1} d={0.24} cor={pele} p={[0, -0.35, 0]} raio={0.03} />
          <Bloco w={0.62} h={0.62} d={0.62} cor={pele} raio={0.13} />
          <mesh position={[0, -0.02, 0.313]}><planeGeometry args={[0.6, 0.6]} /><meshStandardMaterial map={tex} transparent roughness={0.85} polygonOffset polygonOffsetFactor={-2} /></mesh>
          {cabelo}{chapeu}
          {/* hastes dos óculos até as orelhas (de perfil os óculos pintados no rosto sumiam) */}
          {p.rosto?.oculos && [-1, 1].map((s) => <Bloco key={"h" + s} w={0.02} h={0.03} d={0.3} cor="#222222" p={[s * 0.318, 0.03, 0.15]} raio={0.005} />)}
          <Reacao3D acao={acao} expr={P.expr} t={t} desde={P.desdeReacao} ouvindo={P.ouvindo} />
        </group>
      </group>
      </group></group>
    </group>
  );
};
