// Kit de mundo do tema "Blocos": tudo montado com blocos de plástico liso (cantos arredondados), cores vivas,
// chão de placa base com grade suave. Mesmas peças do kit de desenho (árvore, casa, prédio, montanha...),
// com o mesmo jeito de chamar, para a cena 3D trocar de tema sem mudar nada no resto.
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { aleatorio } from "./tempo";
import { texturaRica, type TipoTex } from "./texturas";
import { ArvoreFofa } from "./vegetacao";

const geoCache = new Map<string, THREE.BufferGeometry>();
const caixa = (w: number, h: number, d: number, r: number) => { const k = `${w}|${h}|${d}|${r}`; if (!geoCache.has(k)) geoCache.set(k, new RoundedBoxGeometry(w, h, d, 2, r)); return geoCache.get(k)!; };
export const Bk: React.FC<{ w: number; h: number; d: number; cor: string; p?: [number, number, number]; r?: [number, number, number]; raio?: number; emissivo?: string; ei?: number; rug?: number }> = ({ w, h, d, cor, p = [0, 0, 0], r = [0, 0, 0], raio = 0.06, emissivo, ei = 0, rug = 0.42 }) =>
  <mesh geometry={caixa(w, h, d, Math.min(raio, w / 2.2, h / 2.2, d / 2.2))} position={p} rotation={r} castShadow receiveShadow>
    <meshStandardMaterial color={cor} roughness={rug < 0.25 ? rug : Math.max(rug, 0.82)} metalness={0} envMapIntensity={0.55} emissive={emissivo || "#000"} emissiveIntensity={ei} />
  </mesh>;
const tom = (c: string, k: number) => "#" + new THREE.Color(c).multiplyScalar(k).getHexString();

// ---------------------------------------------------------------- texturas de bloco (desenhadas, sem imagem)
const texCache = new Map<string, THREE.Texture>();
const RICA = true;
/** Estampa de superfície: tijolo, tábua, telha, pedra, concreto. rx/ry = quantas vezes repete no bloco. */
export function estampa(tipo: "tijolo" | "tabua" | "telha" | "pedra" | "concreto", cor: string, rx = 1, ry = 1) {
  const k = `${tipo}|${cor}|${rx}|${ry}`;
  if (texCache.has(k)) return texCache.get(k)!;
  if (RICA) { // textura com relevo (texturas.ts): o mapa de normais e o de rugosidade vão junto em userData
    const kit = texturaRica((tipo === "concreto" ? "reboco" : tipo) as TipoTex, cor, [rx, ry]);
    kit.map.userData.normal = kit.normalMap; kit.map.userData.rug = kit.roughnessMap; texCache.set(k, kit.map); return kit.map;
  }
  const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d")!; const r = aleatorio(tipo.length * 31 + cor.length);
  const base = new THREE.Color(cor), var_ = (f: number) => base.clone().multiplyScalar(f).getStyle();
  g.fillStyle = cor; g.fillRect(0, 0, 128, 128);
  if (tipo === "tijolo") {
    for (let y = 0; y < 8; y++) for (let x = -1; x < 5; x++) { g.fillStyle = var_(0.9 + r() * 0.18); g.fillRect(x * 32 + (y % 2) * 16 + 1, y * 16 + 1, 30, 14); }
    g.fillStyle = "rgba(255,255,255,.25)"; for (let y = 0; y < 8; y++) g.fillRect(0, y * 16, 128, 1.5);
  } else if (tipo === "tabua") {
    for (let y = 0; y < 6; y++) { g.fillStyle = var_(0.92 + r() * 0.14); g.fillRect(0, y * 21.3, 128, 20); g.fillStyle = "rgba(0,0,0,.16)"; g.fillRect(0, y * 21.3 + 19, 128, 2.3); }
  } else if (tipo === "telha") {
    for (let y = 0; y < 6; y++) for (let x = -1; x < 6; x++) { g.fillStyle = var_(0.88 + r() * 0.2); g.beginPath(); g.roundRect(x * 24 + (y % 2) * 12 + 1, y * 21.3 + 1, 22, 20, [0, 0, 8, 8]); g.fill(); }
  } else if (tipo === "pedra") {
    for (let y = 0; y < 5; y++) { let x = -r() * 20; while (x < 128) { const w = 18 + r() * 26; g.fillStyle = var_(0.84 + r() * 0.26); g.beginPath(); g.roundRect(x + 1.5, y * 25.6 + 1.5, w - 3, 22.6, 4); g.fill(); x += w; } }
  } else {
    g.fillStyle = "rgba(0,0,0,.08)"; g.fillRect(0, 63, 128, 2); g.fillRect(63, 0, 2, 128);
    for (let i = 0; i < 300; i++) { g.fillStyle = r() > 0.5 ? "rgba(0,0,0,.04)" : "rgba(255,255,255,.05)"; g.fillRect(r() * 128, r() * 128, 2, 2); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8;
  texCache.set(k, t); return t;
}
/** Bloco com estampa (a cor vem toda da textura). */
export const BkT: React.FC<{ w: number; h: number; d: number; tex: THREE.Texture; p?: [number, number, number]; r?: [number, number, number]; raio?: number; rug?: number }> = ({ w, h, d, tex, p = [0, 0, 0], r = [0, 0, 0], raio = 0.04, rug = 0.9 }) =>
  <mesh geometry={caixa(w, h, d, Math.min(raio, w / 2.2, h / 2.2, d / 2.2))} position={p} rotation={r} castShadow receiveShadow>
    <meshStandardMaterial map={tex} normalMap={tex.userData.normal || null} normalScale={new THREE.Vector2(0.9, 0.9)} roughnessMap={tex.userData.rug || null} roughness={rug} metalness={0} envMapIntensity={0.8} />
  </mesh>;

// ---------------------------------------------------------------- árvores
export const ArvoreBlocos: React.FC<{ cor?: string; pinheiro?: boolean; semente?: number }> = ({ cor = "#4caf50", pinheiro, semente = 1 }) => {
  const b = useMemo(() => {
    const r = aleatorio(semente * 3 + 1);
    const folhas = Array.from({ length: 6 }, (_, i) => ({ p: [(r() - 0.5) * 1.1, 1.55 + r() * 0.9 + (i > 3 ? 0.35 : 0), (r() - 0.5) * 1.0] as [number, number, number], s: 0.6 + r() * 0.45, k: 0.86 + r() * 0.26 }));
    const frutos = Array.from({ length: 5 }, () => [(r() - 0.5) * 1.3, 1.4 + r() * 1.0, 0.45 + r() * 0.2] as [number, number, number]);
    return { folhas, frutos, fruto: r() > 0.55, alt: 0.9 + r() * 0.3 };
  }, [semente]);
  if (!pinheiro) return <ArvoreFofa cor={cor} semente={semente} />;
  if (pinheiro) return <group>
    <BkT w={0.32} h={0.9} d={0.32} tex={estampa("tabua", "#7a5034", 1, 2)} p={[0, 0.45, 0]} />
    {[0, 1, 2, 3, 4].map((i) => <Bk key={i} w={1.6 - i * 0.3} h={0.42} d={1.6 - i * 0.3} cor={tom(cor, 0.86 + i * 0.06)} p={[0, 1.0 + i * 0.4, 0]} r={[0, i % 2 ? Math.PI / 4 : 0, 0]} raio={0.08} />)}
    <Bk w={0.18} h={0.3} d={0.18} cor={tom(cor, 1.15)} p={[0, 3.1, 0]} raio={0.06} />
  </group>;
  return <group scale={[1, b.alt, 1]}>
    <BkT w={0.4} h={1.4} d={0.4} tex={estampa("tabua", "#8a5a3b", 1, 3)} p={[0, 0.7, 0]} />
    {[0, 1, 2, 3].map((i) => <Bk key={i} w={0.18} h={0.14} d={0.3} cor="#7a4f30" p={[Math.cos(i * 1.57) * 0.26, 0.07, Math.sin(i * 1.57) * 0.26]} r={[0, -i * 1.57, 0]} raio={0.04} />)}
    <Bk w={0.14} h={0.5} d={0.14} cor="#8a5a3b" p={[0.3, 1.3, 0]} r={[0, 0, -0.7]} raio={0.04} />
    {b.folhas.map((f, i) => <Bk key={"f" + i} w={f.s * 1.25} h={f.s} d={f.s * 1.2} cor={tom(cor, f.k)} p={f.p} raio={0.12} rug={0.6} />)}
    {b.fruto && b.frutos.map((p, i) => <Bk key={"x" + i} w={0.13} h={0.13} d={0.13} cor={cor === "#f4a6c4" ? "#ffffff" : "#e63946"} p={p} raio={0.04} rug={0.3} />)}
  </group>;
};


// ---------------------------------------------------------------- portas e portão (peças pequenas com acabamento)
const Metal: React.FC<{ cor?: string; rug?: number }> = ({ cor = "#c9a227", rug = 0.3 }) => <meshStandardMaterial color={cor} metalness={0.85} roughness={rug} envMapIntensity={1.2} />;
/** Porta de casa: batente com frontão, folha de tábua com 4 almofadas em relevo, maçaneta de latão com espelho e fechadura, tapete. */
export const Porta: React.FC<{ w?: number; h?: number; cor?: string; batente?: string }> = ({ w = 0.48, h = 0.8, cor = "#6d4c41", batente = "#fffaf0" }) => {
  const madeira = estampa("tabua", cor, 1, 1); const alm = tom(cor, 0.82);
  return <group>
    {/* batente e frontão */}
    {[-1, 1].map((s) => <Bk key={s} w={0.07} h={h + 0.05} d={0.08} cor={batente} p={[s * (w / 2 + 0.035), (h + 0.05) / 2, 0.01]} raio={0.015} />)}
    <Bk w={w + 0.22} h={0.07} d={0.1} cor={batente} p={[0, h + 0.06, 0.02]} raio={0.015} />
    <Bk w={w + 0.12} h={0.05} d={0.08} cor={tom(batente, 0.9)} p={[0, h + 0.12, 0.02]} raio={0.015} />
    {/* folha com almofadas */}
    <BkT w={w} h={h} d={0.05} tex={madeira} p={[0, h / 2, 0]} raio={0.012} />
    {[[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([sx, sy], i) => <group key={i} position={[sx * w * 0.22, h / 2 + sy * h * 0.2, 0.03]}>
      <Bk w={w * 0.34} h={h * 0.3} d={0.025} cor={alm} raio={0.012} rug={0.85} />
      <Bk w={w * 0.26} h={h * 0.22} d={0.03} cor={tom(cor, 0.95)} raio={0.01} rug={0.85} />
    </group>)}
    {/* maçaneta de latão: espelho redondo, bola e fechadura */}
    <group position={[w * 0.36, h * 0.48, 0.03]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.028, 0.028, 0.012, 16]} /><Metal /></mesh>
      <mesh position={[0, 0, 0.025]}><cylinderGeometry args={[0.008, 0.008, 0.04, 8]} /><Metal /></mesh>
      <mesh position={[0, 0, 0.045]}><sphereGeometry args={[0.026, 16, 12]} /><Metal /></mesh>
      <mesh position={[0, -0.055, 0.004]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.012, 0.012, 0.01, 12]} /><Metal /></mesh>
      <Bk w={0.008} h={0.018} d={0.012} cor="#1b1b1b" p={[0, -0.06, 0.008]} raio={0.002} />
    </group>
    {/* tapete */}
    <Bk w={w * 0.9} h={0.015} d={0.22} cor="#b5651d" p={[0, 0.008, 0.2]} raio={0.005} rug={0.95} />
    <Bk w={w * 0.75} h={0.017} d={0.15} cor="#8a4b16" p={[0, 0.008, 0.2]} raio={0.005} rug={0.95} />
  </group>;
};

/** Portão de castelo: arco de pedras em leque, duas folhas de tábuas com faixas de ferro e rebites, argolas e grade levadiça no alto. */
export const Portao: React.FC = () => {
  const pedra = estampa("pedra", "#b9b2c6", 0.6, 0.6), madeira = estampa("tabua", "#6b4630", 1, 2);
  const L = 0.5, Hr = 0.78, R = 0.5; // largura de cada folha, altura até o começo do arco, raio do arco
  const aduelas = Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (i + 0.5) / 9; return { x: Math.cos(a) * (R + 0.1), y: Hr + Math.sin(a) * (R + 0.1), a }; });
  const meiaLua = useMemo(() => { const s = new THREE.Shape(); s.absarc(0, 0, R, 0, Math.PI, false); s.lineTo(R, 0); return s; }, []);
  return <group>
    {/* ombreiras e arco */}
    {[-1, 1].map((s) => [0, 1, 2].map((k) => <BkT key={s + "" + k} w={0.2} h={0.26} d={0.2} tex={pedra} p={[s * (R + 0.1), 0.13 + k * 0.26, 0.05]} raio={0.03} />))}
    {aduelas.map((q, i) => <BkT key={"a" + i} w={0.22} h={0.17} d={0.2} tex={pedra} p={[q.x, q.y, 0.05]} r={[0, 0, q.a - Math.PI / 2]} raio={0.03} />)}
    <BkT w={0.2} h={0.22} d={0.22} tex={pedra} p={[0, Hr + R + 0.12, 0.06]} raio={0.03} />
    {/* fundo escuro do vão */}
    <mesh position={[0, Hr, -0.02]}><shapeGeometry args={[meiaLua]} /><meshStandardMaterial color="#1e1612" /></mesh>
    {/* grade levadiça erguida: só as pontas aparecem no alto do arco */}
    {[-0.36, -0.18, 0, 0.18, 0.36].map((x) => <group key={"g" + x}><Bk w={0.035} h={0.3} d={0.035} cor="#4a4a52" p={[x, Hr + 0.3, 0.0]} raio={0.008} rug={0.5} /><mesh position={[x, Hr + 0.12, 0]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.025, 0.08, 6]} /><Metal cor="#4a4a52" rug={0.5} /></mesh></group>)}
    <Bk w={0.8} h={0.035} d={0.035} cor="#4a4a52" p={[0, Hr + 0.38, 0]} raio={0.008} rug={0.5} />
    {/* duas folhas de tábuas */}
    {[-1, 1].map((s) => <group key={"f" + s} position={[s * L / 2, 0, 0.02]}>
      <BkT w={L - 0.02} h={Hr} d={0.06} tex={madeira} p={[0, Hr / 2, 0]} raio={0.01} />
      {[-0.17, 0, 0.17].map((x) => <Bk key={x} w={0.006} h={Hr - 0.04} d={0.065} cor="#3d2a1e" p={[x, Hr / 2, 0]} raio={0.002} />)}
      {[0.14, Hr - 0.14].map((y) => <group key={"b" + y}>
        <Bk w={L - 0.04} h={0.05} d={0.075} cor="#3a3a40" p={[0, y, 0]} raio={0.008} rug={0.55} />
        {[-0.18, -0.06, 0.06, 0.18].map((x) => <mesh key={x} position={[x, y, 0.042]}><sphereGeometry args={[0.013, 8, 6]} /><Metal cor="#55555c" rug={0.45} /></mesh>)}
      </group>)}
      <mesh position={[-s * 0.13, Hr * 0.5, 0.06]}><torusGeometry args={[0.045, 0.009, 8, 20]} /><Metal cor="#55555c" rug={0.4} /></mesh>
      <mesh position={[-s * 0.13, Hr * 0.5 + 0.045, 0.045]}><sphereGeometry args={[0.018, 10, 8]} /><Metal cor="#55555c" rug={0.4} /></mesh>
    </group>)}
    {/* parte de madeira em meia-lua acima das folhas */}
    <mesh position={[0, Hr, 0.0]}><shapeGeometry args={[(() => { const s = new THREE.Shape(); s.absarc(0, 0, R - 0.02, 0, Math.PI, false); s.lineTo(R - 0.02, 0); return s; })()]} /><meshStandardMaterial map={madeira} normalMap={madeira.userData.normal || null} roughness={0.9} /></mesh>
    {/* degrau */}
    <BkT w={1.3} h={0.12} d={0.42} tex={estampa("pedra", "#a7a29a", 2, 0.6)} p={[0, 0.06, 0.24]} raio={0.03} />
  </group>;
};

// ---------------------------------------------------------------- casa
export const CasaBlocos: React.FC<{ cor?: string; telhado?: string; noite?: boolean }> = ({ cor = "#ffd6a5", telhado = "#c8553d", noite }) => {
  const parede = estampa(cor === "#ffd6a5" || cor === "#fdffb6" ? "tabua" : "tijolo", cor, 2, 1.4);
  const telha = estampa("telha", telhado, 2, 3);
  const empena = useMemo(() => { const f = new THREE.Shape(); f.moveTo(-0.95, 0); f.lineTo(0, 0.62); f.lineTo(0.95, 0); f.closePath(); return f; }, []);
  const janela = (x: number, y: number, z: number, ry = 0) => <group position={[x, y, z]} rotation={[0, ry, 0]}>
    <Bk w={0.5} h={0.48} d={0.06} cor="#ffffff" raio={0.02} />
    <Bk w={0.4} h={0.38} d={0.07} cor="#bfe3ff" emissivo="#ffcc66" ei={noite ? 2.2 : 0.05} rug={0.08} raio={0.01} />
    <Bk w={0.04} h={0.38} d={0.09} cor="#ffffff" raio={0.005} /><Bk w={0.4} h={0.04} d={0.09} cor="#ffffff" raio={0.005} />
    {[-1, 1].map((s) => <Bk key={s} w={0.16} h={0.5} d={0.05} cor={tom(telhado, 0.95)} p={[s * 0.35, 0, 0.01]} raio={0.02} />)}
    <Bk w={0.56} h={0.12} d={0.16} cor="#8a5a3b" p={[0, -0.3, 0.06]} raio={0.02} />
    {[-0.18, -0.06, 0.06, 0.18].map((fx, i) => <Bk key={"fl" + i} w={0.07} h={0.07} d={0.07} cor={["#ff6fa5", "#ffd23f", "#ffffff", "#c77dff"][i]} p={[fx, -0.21, 0.08]} raio={0.02} />)}
  </group>;
  return (
    <group>
      <BkT w={2.15} h={0.22} d={1.75} tex={estampa("pedra", "#a7a29a", 3, 0.5)} p={[0, 0.11, 0]} />
      <BkT w={1.9} h={1.25} d={1.5} tex={parede} p={[0, 0.84, 0]} />
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b], i) => <Bk key={i} w={0.14} h={1.3} d={0.14} cor="#fffaf0" p={[a * 0.93, 0.85, b * 0.73]} raio={0.03} />)}
      <Bk w={1.98} h={0.1} d={1.58} cor="#fffaf0" p={[0, 1.48, 0]} raio={0.02} />
      {[-1, 1].map((s) => <BkT key={s} w={1.3} h={0.14} d={1.85} tex={telha} p={[s * 0.52, 1.82, 0]} r={[0, 0, -s * 0.6]} raio={0.03} />)}
      <Bk w={0.18} h={0.18} d={1.9} cor={tom(telhado, 0.75)} p={[0, 2.2, 0]} raio={0.05} />
      {[-1, 1].map((s) => <mesh key={"e" + s} position={[0, 1.53, s * 0.751]} rotation={[0, s > 0 ? 0 : Math.PI, 0]}><shapeGeometry args={[empena]} /><meshStandardMaterial map={parede} roughness={0.6} side={THREE.DoubleSide} /></mesh>)}
      <Bk w={0.3} h={0.26} d={0.06} cor="#bfe3ff" p={[0, 1.78, 0.77]} emissivo="#ffcc66" ei={noite ? 1.8 : 0.05} rug={0.08} raio={0.06} />
      <BkT w={0.32} h={0.7} d={0.32} tex={estampa("tijolo", "#b55d3c", 1, 1.5)} p={[0.55, 2.2, -0.25]} />
      <Bk w={0.4} h={0.08} d={0.4} cor="#6d6d6d" p={[0.55, 2.58, -0.25]} raio={0.02} />
      {/* porta com batente, degrau e luminária */}
      <group position={[0, 0.22, 0.765]}><Porta w={0.46} h={0.74} cor={["#6d4c41", "#3d6b8a", "#7a2e2e", "#4f6b3a"][Math.abs(Math.round(cor.length + telhado.charCodeAt(2))) % 4]} /></group>
      <BkT w={0.7} h={0.12} d={0.36} tex={estampa("pedra", "#bdb6ab", 1, 0.3)} p={[0, 0.06, 0.95]} />
      <Bk w={0.12} h={0.16} d={0.1} cor="#fff4c4" p={[0.4, 1.1, 0.8]} emissivo="#ffd27a" ei={noite ? 3 : 0.1} raio={0.03} />
      {noite && <pointLight position={[0.4, 1.0, 1.1]} color="#ffc878" intensity={2.2} distance={3.5} decay={1.8} />}
      {janela(-0.58, 0.95, 0.77)}{janela(0.58, 0.95, 0.77)}
      {janela(0.96, 0.95, 0.2, Math.PI / 2)}{janela(-0.96, 0.95, -0.2, -Math.PI / 2)}
    </group>
  );
};

// ---------------------------------------------------------------- prédio
export const PredioBlocos: React.FC<{ cor?: string; andares?: number; noite?: boolean }> = ({ cor = "#9bb7d4", andares = 5, noite }) => {
  const h = 0.62 * andares, H0 = 0.9; // térreo
  const parede = estampa(andares % 2 ? "tijolo" : "concreto", cor, 3, andares * 0.8);
  const semente = andares * 7 + cor.length;
  const toldo = ["#e63946", "#2a9d8f", "#ff8c42", "#5e60ce"][semente % 4];
  return <group>
    <BkT w={1.5} h={h + H0} d={1.3} tex={parede} p={[0, (h + H0) / 2, 0]} />
    {[-1, 1].map((s) => <Bk key={s} w={0.12} h={h + H0} d={1.34} cor={tom(cor, 0.82)} p={[s * 0.75, (h + H0) / 2, 0]} raio={0.02} />)}
    {/* térreo: vitrine, toldo listrado e placa */}
    <Bk w={1.3} h={0.62} d={0.06} cor="#cfefff" p={[0, 0.42, 0.66]} emissivo="#ffe7a8" ei={noite ? 1.6 : 0.15} rug={0.05} raio={0.01} />
    <Bk w={0.06} h={0.62} d={0.08} cor="#3d4152" p={[0, 0.42, 0.67]} raio={0.01} />
    {Array.from({ length: 6 }, (_, i) => <Bk key={"t" + i} w={0.26} h={0.06} d={0.4} cor={i % 2 ? "#ffffff" : toldo} p={[-0.65 + i * 0.26, 0.86, 0.82]} r={[0.35, 0, 0]} raio={0.01} />)}
    <Bk w={0.9} h={0.18} d={0.05} cor={toldo} p={[0, 1.04, 0.67]} emissivo={toldo} ei={noite ? 1.2 : 0.1} raio={0.02} />
    {/* andares: janelas com moldura e peitoril, faixa entre andares, algumas sacadas */}
    {Array.from({ length: andares }, (_, i) => <group key={i} position={[0, H0 + 0.36 + i * 0.62, 0]}>
      <Bk w={1.56} h={0.05} d={1.38} cor={tom(cor, 1.12)} p={[0, -0.33, 0]} raio={0.01} />
      {[-0.38, 0.38].map((x, j) => <group key={x} position={[x, 0, 0.66]}>
        <Bk w={0.38} h={0.38} d={0.04} cor="#fffaf0" raio={0.02} />
        <Bk w={0.3} h={0.3} d={0.05} cor="#cfe9ff" emissivo="#ffcf70" ei={noite ? ((i + j + semente) % 3 ? 1.25 : 0.05) : 0.05} rug={0.05} raio={0.01} />
        <Bk w={0.03} h={0.3} d={0.06} cor="#fffaf0" raio={0.005} />
        <Bk w={0.44} h={0.05} d={0.1} cor="#fffaf0" p={[0, -0.2, 0.03]} raio={0.01} />
        {(i + j + semente) % 4 === 0 && <><Bk w={0.5} h={0.04} d={0.3} cor="#b0aab5" p={[0, -0.22, 0.15]} raio={0.01} />{[-0.22, 0, 0.22].map((bx) => <Bk key={bx} w={0.03} h={0.2} d={0.03} cor="#3d4152" p={[bx, -0.1, 0.28]} raio={0.005} />)}<Bk w={0.5} h={0.03} d={0.03} cor="#3d4152" p={[0, 0, 0.28]} raio={0.005} /></>}
      </group>)}
    </group>)}
    {/* telhado: platibanda, ar-condicionado, caixa d'água e antena */}
    <Bk w={1.6} h={0.16} d={1.4} cor={tom(cor, 0.78)} p={[0, h + H0 + 0.08, 0]} raio={0.03} />
    <Bk w={0.4} h={0.26} d={0.3} cor="#d9dde2" p={[-0.4, h + H0 + 0.29, -0.2]} raio={0.03} />
    <mesh position={[0.35, h + H0 + 0.55, 0.1]} castShadow><cylinderGeometry args={[0.2, 0.2, 0.35, 10]} /><meshStandardMaterial color="#5b8ccf" roughness={0.4} /></mesh>
    {[-1, 1].map((s) => <Bk key={"p" + s} w={0.04} h={0.3} d={0.04} cor="#3d4152" p={[0.35 + s * 0.13, h + H0 + 0.25, 0.1]} raio={0.005} />)}
    <Bk w={0.03} h={0.6} d={0.03} cor="#3d4152" p={[-0.55, h + H0 + 0.45, 0.4]} raio={0.005} />
    <Bk w={0.07} h={0.07} d={0.07} cor="#ff3b30" p={[-0.55, h + H0 + 0.76, 0.4]} emissivo="#ff3b30" ei={noite ? 3 : 0.6} raio={0.02} />
  </group>;
};

// ---------------------------------------------------------------- castelo
export const CasteloBlocos: React.FC = () => {
  const pedra = estampa("pedra", "#cfc8dc", 4, 3), pedraT = estampa("pedra", "#c2bad3", 1.5, 4);
  const ameias = (w: number, y: number, z: number, n: number) => Array.from({ length: n }, (_, i) => <BkT key={i} w={0.26} h={0.3} d={0.32} tex={pedraT} p={[-w / 2 + (w / (n - 1)) * i, y, z]} raio={0.03} />);
  return <group>
    <BkT w={2.8} h={2.0} d={1.4} tex={pedra} p={[0, 1.0, 0]} />
    {ameias(2.6, 2.15, 0.55, 6)}
    {[-1.5, 1.5].map((x) => <group key={x}>
      <BkT w={1.0} h={3.0} d={1.0} tex={pedraT} p={[x, 1.5, 0]} />
      {[-1, 1].map((s) => [-1, 1].map((q) => <BkT key={s + "" + q} w={0.24} h={0.3} d={0.24} tex={pedraT} p={[x + s * 0.38, 3.15, q * 0.38]} raio={0.03} />))}
      <mesh position={[x, 3.85, 0]} rotation={[0, Math.PI / 4, 0]} castShadow><coneGeometry args={[0.8, 1.1, 4]} /><meshStandardMaterial map={estampa("telha", "#7b5ea7", 3, 2)} roughness={0.5} /></mesh>
      {[0.9, 2.0].map((y) => <Bk key={y} w={0.18} h={0.36} d={0.04} cor="#2b2540" p={[x, y, 0.51]} raio={0.04} emissivo="#ffb347" ei={0.3} />)}
    </group>)}
    <group position={[0, 0, 0.71]}><Portao /></group>
  </group>;
};

export const PedraBlocos: React.FC<{ cor?: string; semente?: number }> = ({ cor = "#9e9aa6", semente = 1 }) => (
  <group rotation={[0, semente, 0]}>
    <Bk w={0.8} h={0.45} d={0.6} cor={cor} p={[0, 0.22, 0]} r={[0, 0, 0.12]} raio={0.1} />
    <Bk w={0.4} h={0.3} d={0.4} cor={tom(cor, 1.08)} p={[0.35, 0.15, 0.2]} raio={0.08} />
    <Bk w={0.6} h={0.06} d={0.42} cor="#5f9e4f" p={[-0.04, 0.46, 0]} r={[0, 0, 0.12]} raio={0.03} />
  </group>
);

export const MontanhaBlocos: React.FC<{ cor?: string; neve?: boolean; semente?: number }> = ({ cor = "#8fa6c8", neve = true }) => (
  <group>{[0, 1, 2, 3, 4].map((i) => <Bk key={i} w={5 - i * 1.05} h={0.8} d={5 - i * 1.05} cor={neve && i >= 3 ? "#ffffff" : tom(cor, 0.88 + i * 0.05)} p={[0, 0.4 + i * 0.78, 0]} r={[0, i * 0.2, 0]} raio={0.1} />)}</group>
);

export const NuvemBlocos: React.FC<{ semente?: number }> = ({ semente = 1 }) => {
  const r = useMemo(() => aleatorio(semente + 5), [semente]);
  const b = useMemo(() => Array.from({ length: 4 }, (_, i) => ({ p: [(i - 1.5) * 0.9 + (r() - 0.5) * 0.3, (r() - 0.3) * 0.4, (r() - 0.5) * 0.4] as [number, number, number], s: 0.9 + r() * 0.6 })), [r]);
  return <group>{b.map((x, i) => <Bk key={i} w={1.2 * x.s} h={0.7 * x.s} d={0.9 * x.s} cor="#ffffff" p={x.p} raio={0.2} emissivo="#ffffff" ei={0.15} rug={0.9} />)}</group>;
};

export const FlorBlocos: React.FC<{ cor: string; t: number; x: number }> = ({ cor, t, x }) => (
  <group rotation={[0, 0, Math.sin(t * 2 + x * 3) * 0.06]}><Bk w={0.04} h={0.26} d={0.04} cor="#4e8f3a" p={[0, 0.13, 0]} raio={0.01} /><Bk w={0.12} h={0.12} d={0.12} cor={cor} p={[0, 0.3, 0]} r={[0, 0.6, 0]} raio={0.03} /></group>
);

export const MoitaBlocos: React.FC<{ cor: string; semente: number; flor?: string }> = ({ cor, semente, flor }) => {
  const r = useMemo(() => aleatorio(semente * 7 + 2), [semente]);
  const b = useMemo(() => Array.from({ length: 3 }, (_, i) => ({ p: [(i - 1) * 0.36 + (r() - 0.5) * 0.1, 0.22 + r() * 0.12, (r() - 0.5) * 0.2] as [number, number, number], s: 0.4 + r() * 0.15 })), [r]);
  return <group>{b.map((x, i) => <Bk key={i} w={x.s} h={x.s} d={x.s} cor={tom(cor, 0.92 + i * 0.07)} p={x.p} raio={0.08} />)}{flor && b.map((x, i) => <Bk key={"f" + i} w={0.09} h={0.09} d={0.09} cor={flor} p={[x.p[0], x.p[1] + x.s * 0.5, x.p[2] + 0.12]} raio={0.02} />)}</group>;
};

export const PosteBlocos: React.FC<{ noite: boolean }> = ({ noite }) => (
  <group><Bk w={0.14} h={2.8} d={0.14} cor="#3d4152" p={[0, 1.4, 0]} raio={0.03} /><Bk w={0.34} h={0.3} d={0.34} cor="#fff4c4" p={[0, 2.9, 0]} emissivo="#ffd27a" ei={noite ? 3 : 0.2} raio={0.05} /></group>
);

export const PalmeiraBlocos: React.FC = () => (
  <group>{[0, 1, 2, 3, 4].map((i) => <Bk key={i} w={0.3} h={0.5} d={0.3} cor={tom("#9b6a3c", 0.9 + (i % 2) * 0.1)} p={[i * 0.06, 0.25 + i * 0.48, 0]} raio={0.05} />)}
    {[0, 1, 2, 3, 4].map((i) => { const a = (i / 5) * Math.PI * 2; return <Bk key={"f" + i} w={1.2} h={0.08} d={0.32} cor="#3f9b5a" p={[0.24 + Math.cos(a) * 0.55, 2.45, Math.sin(a) * 0.55]} r={[0, -a, -0.35]} raio={0.03} />; })}</group>
);

export const CactoBlocos: React.FC = () => (
  <group><Bk w={0.36} h={1.5} d={0.36} cor="#4f9a54" p={[0, 0.75, 0]} raio={0.08} /><Bk w={0.26} h={0.6} d={0.26} cor="#5aad5f" p={[-0.36, 0.95, 0]} raio={0.07} /><Bk w={0.3} h={0.2} d={0.26} cor="#5aad5f" p={[-0.2, 0.7, 0]} raio={0.05} /><Bk w={0.26} h={0.5} d={0.26} cor="#5aad5f" p={[0.36, 1.1, 0]} raio={0.07} /><Bk w={0.3} h={0.2} d={0.26} cor="#5aad5f" p={[0.2, 0.9, 0]} raio={0.05} /></group>
);

export const Cachorro3DBlocos: React.FC<{ t: number; cor?: string; z?: number }> = ({ t, cor = "#b8754a", z = -2.4 }) => {
  const x = -9 + ((t * 1.15) % 18), passo = Math.sin(t * 11), rabo = Math.sin(t * 14) * 0.6;
  return (
    <group position={[x, Math.abs(passo) * 0.03, z]} rotation={[0, Math.PI / 2, 0]} scale={0.85}>
      <Bk w={0.36} h={0.32} d={0.72} cor={cor} p={[0, 0.45, 0]} raio={0.06} />
      {[[-0.12, 0.24], [0.12, 0.24], [-0.12, -0.24], [0.12, -0.24]].map(([lx, lz], i) => <group key={i} position={[lx, 0.32, lz]} rotation={[(i % 3 === 0 ? 1 : -1) * passo * 0.45, 0, 0]}><Bk w={0.11} h={0.28} d={0.11} cor={cor} p={[0, -0.14, 0]} raio={0.03} /></group>)}
      <group position={[0, 0.66, 0.4]} rotation={[Math.sin(t * 5) * 0.08, 0, 0]}>
        <Bk w={0.34} h={0.3} d={0.32} cor={cor} raio={0.06} />
        <Bk w={0.2} h={0.14} d={0.14} cor="#f3e2c7" p={[0, -0.06, 0.2]} raio={0.03} />
        <Bk w={0.07} h={0.06} d={0.04} cor="#1b1b1b" p={[0, -0.01, 0.28]} raio={0.015} />
        {[-1, 1].map((s) => <Bk key={s} w={0.05} h={0.05} d={0.02} cor="#111111" p={[s * 0.08, 0.05, 0.165]} raio={0.01} />)}
        {[-1, 1].map((s) => <Bk key={"o" + s} w={0.08} h={0.18} d={0.12} cor={tom(cor, 0.7)} p={[s * 0.19, 0.06, -0.02]} r={[0, 0, s * (0.2 + Math.sin(t * 11) * 0.1)]} raio={0.02} />)}
      </group>
      <group position={[0, 0.55, -0.36]} rotation={[0.9, rabo, 0]}><Bk w={0.07} h={0.26} d={0.07} cor={cor} p={[0, 0.12, 0]} raio={0.02} /></group>
    </group>
  );
};

/** Chão de placa base: cor do lugar com uma grade suave a cada bloco e variação de tom entre as placas. */
export const ChaoBlocos: React.FC<{ cor: string; cor2: string }> = ({ cor, cor2 }) => {
  const tex = useMemo(() => {
    const c = document.createElement("canvas"); c.width = c.height = 512; const g = c.getContext("2d")!; const r = aleatorio(4);
    // mosaico: cada placa tem 4x4 quadradinhos de tons vizinhos (textura de bloco, não de azulejo)
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const base = new THREE.Color(cor).lerp(new THREE.Color(cor2), r() * 0.8); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { g.fillStyle = base.clone().multiplyScalar(0.9 + r() * 0.16).getStyle(); g.fillRect(x * 64 + i * 16, y * 64 + j * 16, 16, 16); } }
    for (let i = 0; i < 40; i++) { g.fillStyle = r() > 0.5 ? "rgba(0,0,0,.05)" : "rgba(255,255,255,.06)"; g.fillRect(Math.floor(r() * 32) * 16, Math.floor(r() * 32) * 16, 16, 16); }
    g.strokeStyle = "rgba(0,0,0,.07)"; g.lineWidth = 2; for (let i = 0; i <= 512; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(512, i); g.stroke(); }
    g.strokeStyle = "rgba(255,255,255,.12)"; g.lineWidth = 2; for (let i = 3; i <= 512; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(512, i); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(40, 40); t.anisotropy = 8; return t;
  }, [cor, cor2]);
  return <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -6]} receiveShadow><planeGeometry args={[160, 160]} /><meshStandardMaterial map={tex} roughness={0.55} envMapIntensity={0.6} /></mesh>;
};
