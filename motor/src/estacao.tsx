// Estação espacial (lugar "estacao"): por DENTRO, um módulo de painéis brancos acolchoados, piso de chapa
// xadrez, painéis de controle com telas que mexem, faixas de luz no teto e janelas redondas para a Terra e as
// estrelas; por FORA (cenas sem personagem), os módulos brancos com anéis laranja, painéis solares, a Terra
// embaixo e, se pedido, o jato de descarga que congela em cristais brilhantes (viram "estrelas").
import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { aleatorio } from "./tempo";
import { CaixaCarga, Cadeira, Planta, Capacete, Extintor, Tanque, MesaNotebook, Privada, Prateleira, CaixaFerramentas, KitSocorro, Bobina, Garrafa } from "./lowpoly";

const cache = new Map<string, THREE.CanvasTexture>();
function tela(chave: string, w: number, h: number, pinta: (g: CanvasRenderingContext2D) => void, rep?: [number, number]) {
  if (cache.has(chave)) return cache.get(chave)!;
  const c = document.createElement("canvas"); c.width = w; c.height = h; pinta(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); }
  cache.set(chave, t); return t;
}
/** vista da janela: estrelas, Terra de baixo (arco azul com nuvens) e, se "novas", um enxame de estrelas a mais */
const vistaJanela = (novas: boolean) => tela("janela" + novas, 512, 512, (g) => {
  g.fillStyle = "#050818"; g.fillRect(0, 0, 512, 512); const r = aleatorio(novas ? 9 : 4);
  for (let i = 0; i < 180; i++) { g.fillStyle = `rgba(255,255,255,${0.4 + r() * 0.6})`; g.beginPath(); g.arc(r() * 512, r() * 330, 0.6 + r() * 1.4, 0, Math.PI * 2); g.fill(); }
  if (novas) for (let i = 0; i < 90; i++) { const x = 300 + (r() - 0.5) * 300, y = 160 + (r() - 0.5) * 220; g.fillStyle = "rgba(220,245,255,0.95)"; g.beginPath(); g.arc(x, y, 1.5 + r() * 3, 0, Math.PI * 2); g.fill(); g.strokeStyle = "rgba(200,240,255,0.6)"; g.lineWidth = 1; g.beginPath(); g.moveTo(x - 6, y); g.lineTo(x + 6, y); g.moveTo(x, y - 6); g.lineTo(x, y + 6); g.stroke(); }
  const gr = g.createRadialGradient(256, 1100, 600, 256, 1100, 780); gr.addColorStop(0, "#1f6fd1"); gr.addColorStop(0.92, "#5fb0ff"); gr.addColorStop(0.97, "#bfe6ff"); gr.addColorStop(1, "rgba(120,190,255,0)");
  g.fillStyle = gr; g.fillRect(0, 300, 512, 212);
  g.fillStyle = "rgba(255,255,255,0.55)"; for (let i = 0; i < 14; i++) { g.beginPath(); g.ellipse(r() * 512, 420 + r() * 90, 30 + r() * 50, 6 + r() * 8, 0, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = "rgba(60,150,80,0.55)"; g.beginPath(); g.ellipse(160, 470, 90, 22, 0.1, 0, Math.PI * 2); g.fill();
});
const telaControle = (k: number, t: number) => {
  const chave = "ctl" + k; let c = cache.get(chave);
  if (!c) { const cv = document.createElement("canvas"); cv.width = 256; cv.height = 160; c = new THREE.CanvasTexture(cv); c.colorSpace = THREE.SRGBColorSpace; cache.set(chave, c); }
  const g = (c.image as HTMLCanvasElement).getContext("2d")!;
  g.fillStyle = "#0d1b3a"; g.fillRect(0, 0, 256, 160);
  if (k % 3 === 0) { g.strokeStyle = "#ffb703"; g.lineWidth = 3; g.beginPath(); for (let x = 0; x < 256; x++) { const y = 80 + Math.sin(x * 0.06 + t * 3 + k) * 28; if (x) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke(); }
  else if (k % 3 === 1) { g.fillStyle = "#2fbf71"; for (let i = 0; i < 6; i++) g.fillRect(20, 18 + i * 22, 40 + ((Math.sin(t * 2 + i + k) + 1) * 80), 10); }
  else { g.strokeStyle = "#5fd3ff"; g.lineWidth = 2; g.beginPath(); g.arc(128, 80, 55, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.moveTo(128, 80); g.lineTo(128 + Math.cos(t * 2) * 55, 80 + Math.sin(t * 2) * 55); g.stroke(); g.fillStyle = "#5fd3ff"; g.beginPath(); g.arc(128 + Math.cos(k) * 30, 80 + Math.sin(k) * 25, 4, 0, Math.PI * 2); g.fill(); }
  c.needsUpdate = true; return c;
};

const rbox = new Map<string, THREE.BufferGeometry>();
const rb = (w: number, h: number, d: number, r = 0.04) => { const k = [w, h, d, r].join("|"); if (!rbox.has(k)) rbox.set(k, new RoundedBoxGeometry(w, h, d, 3, r)); return rbox.get(k)!; };

/** Painel de controle de mesa com telas e botões piscando */
const Console: React.FC<{ t: number; k: number }> = ({ t, k }) => <group>
  <mesh position={[0, 0.45, 0]} castShadow receiveShadow geometry={rb(1.6, 0.9, 0.7, 0.05)}><meshStandardMaterial color="#2b3a6b" roughness={0.5} metalness={0.2} /></mesh>
  <mesh position={[0, 0.93, 0.05]} rotation={[-0.5, 0, 0]} geometry={rb(1.5, 0.08, 0.55, 0.03)}><meshStandardMaterial color="#1c2850" roughness={0.4} /></mesh>
  {[-0.45, 0.45].map((x, i) => <mesh key={x} position={[x, 1.38, -0.22]} rotation={[-0.15, 0, 0]}><planeGeometry args={[0.62, 0.4]} /><meshStandardMaterial map={telaControle(k * 2 + i, t)} emissive="#ffffff" emissiveMap={telaControle(k * 2 + i, t)} emissiveIntensity={1.1} /></mesh>)}
  {[-0.45, 0.45].map((x) => <mesh key={"m" + x} position={[x, 1.38, -0.25]} rotation={[-0.15, 0, 0]} geometry={rb(0.7, 0.48, 0.04, 0.02)}><meshStandardMaterial color="#c9d1dc" roughness={0.4} /></mesh>)}
  {Array.from({ length: 10 }, (_, i) => { const aceso = Math.sin(t * 4 + i * 1.7 + k) > 0.2; const cor = ["#ff4d4d", "#2fbf71", "#ffb703"][i % 3]; return <mesh key={"b" + i} position={[-0.6 + (i % 5) * 0.3, 0.97 - Math.floor(i / 5) * 0.12, 0.18 + Math.floor(i / 5) * 0.06]} rotation={[-0.5, 0, 0]}><cylinderGeometry args={[0.035, 0.035, 0.03, 12]} /><meshStandardMaterial color={cor} emissive={cor} emissiveIntensity={aceso ? 1.6 : 0.1} /></mesh>; })}
</group>;

const Janela: React.FC<{ novas: boolean; r?: number }> = ({ novas, r = 0.62 }) => <group>
  <mesh><circleGeometry args={[r, 40]} /><meshBasicMaterial map={vistaJanela(novas)} toneMapped={false} /></mesh>
  <mesh position={[0, 0, 0.03]}><torusGeometry args={[r + 0.04, 0.07, 12, 40]} /><meshStandardMaterial color="#c9d1dc" roughness={0.3} metalness={0.6} /></mesh>
  <mesh position={[0, 0, 0.05]}><torusGeometry args={[r + 0.13, 0.03, 8, 40]} /><meshStandardMaterial color="#f08a24" roughness={0.5} /></mesh>
  <mesh position={[0, 0, 0.02]}><circleGeometry args={[r, 40]} /><meshPhysicalMaterial color="#bfe6ff" transparent opacity={0.12} roughness={0.05} /></mesh>
</group>;

/** parede técnica densa: painéis pequenos com chanfro, chaves, etiquetas, grelhas, parafusos e LEDs.
 *  Devolve [cor, brilho]: o 2º canvas tem só os LEDs (emissiveMap), que acendem e pegam bloom. */
function paredeTecnica(sem: number): [THREE.CanvasTexture, THREE.CanvasTexture] {
  const k = "pt" + sem; if (cache.has(k)) return [cache.get(k)!, cache.get(k + "e")!];
  const N = 512, c = document.createElement("canvas"), e = document.createElement("canvas"); c.width = e.width = N; c.height = e.height = N;
  const g = c.getContext("2d")!, ge = e.getContext("2d")!, r = aleatorio(sem);
  g.fillStyle = "#c7cfdb"; g.fillRect(0, 0, N, N); ge.fillStyle = "#000"; ge.fillRect(0, 0, N, N);
  const cel = [[0, 0, 256, 192], [256, 0, 256, 192], [0, 192, 170, 192], [170, 192, 172, 192], [342, 192, 170, 192], [0, 384, 256, 128], [256, 384, 256, 128]];
  for (const [x, y, w, h] of cel) {
    const tom = 0.9 + r() * 0.12; g.fillStyle = `rgb(${Math.round(226 * tom)},${Math.round(231 * tom)},${Math.round(238 * tom)})`; g.fillRect(x + 4, y + 4, w - 8, h - 8);
    const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, "rgba(255,255,255,0.35)"); gr.addColorStop(1, "rgba(60,70,95,0.22)"); g.fillStyle = gr; g.fillRect(x + 4, y + 4, w - 8, h - 8);
    g.strokeStyle = "#7d889b"; g.lineWidth = 3; g.strokeRect(x + 4, y + 4, w - 8, h - 8);
    g.fillStyle = "#8a94a6"; [[x + 12, y + 12], [x + w - 12, y + 12], [x + 12, y + h - 12], [x + w - 12, y + h - 12]].forEach(([a, b]) => { g.beginPath(); g.arc(a, b, 3.5, 0, Math.PI * 2); g.fill(); });
    const tipo = Math.floor(r() * 5);
    if (tipo === 0) { g.fillStyle = "#3b4560"; for (let i = 0; i < 6; i++) g.fillRect(x + 30, y + 28 + i * ((h - 56) / 6), w - 60, 5); } // grelha
    if (tipo === 1) { g.fillStyle = "#2b3550"; g.fillRect(x + 24, y + 24, w * 0.5, h * 0.4); for (let i = 0; i < 4; i++) { g.fillStyle = "#596480"; g.fillRect(x + 32 + i * 22, y + 34, 12, 20); } } // chaves
    if (tipo === 2) { g.fillStyle = "#1d2a4f"; g.fillRect(x + w * 0.2, y + h * 0.25, w * 0.6, h * 0.45); ge.fillStyle = ["#2fbf71", "#5fd3ff", "#ffb703"][Math.floor(r() * 3)]; for (let i = 0; i < 5; i++) ge.fillRect(x + w * 0.24, y + h * 0.3 + i * 12, w * (0.15 + r() * 0.35), 5); g.drawImage(e, x + w * 0.2, y + h * 0.25, w * 0.6, h * 0.45, x + w * 0.2, y + h * 0.25, w * 0.6, h * 0.45); }
    if (tipo === 3) { g.fillStyle = "#f2c230"; g.fillRect(x + 20, y + h - 34, w - 40, 12); g.fillStyle = "#1d1a24"; for (let i = 0; i < (w - 40) / 16; i++) { g.beginPath(); g.moveTo(x + 20 + i * 16, y + h - 22); g.lineTo(x + 28 + i * 16, y + h - 34); g.lineTo(x + 34 + i * 16, y + h - 34); g.lineTo(x + 26 + i * 16, y + h - 22); g.fill(); } }
    if (tipo === 4) { g.fillStyle = "#596480"; g.fillRect(x + 22, y + 22, 50, 10); g.fillRect(x + 22, y + 38, 80, 6); g.fillRect(x + 22, y + 50, 60, 6); }
    // LEDs
    for (let i = 0; i < 3 + Math.floor(r() * 4); i++) { const lx = x + 20 + r() * (w - 40), ly = y + 18 + r() * (h - 36), cor = ["#ff4d4d", "#2fbf71", "#ffb703", "#5fd3ff"][Math.floor(r() * 4)]; g.fillStyle = "#222"; g.beginPath(); g.arc(lx, ly, 5, 0, Math.PI * 2); g.fill(); g.fillStyle = cor; g.beginPath(); g.arc(lx, ly, 3.5, 0, Math.PI * 2); g.fill(); ge.fillStyle = cor; ge.beginPath(); ge.arc(lx, ly, 3.5, 0, Math.PI * 2); ge.fill(); }
  }
  // faixas de cor (azul/laranja) como nas estações reais
  g.fillStyle = "#2f5fd6"; g.fillRect(0, 186, N, 6); g.fillStyle = "#f08a24"; g.fillRect(0, 380, N, 4);
  const tc = new THREE.CanvasTexture(c), te = new THREE.CanvasTexture(e); tc.colorSpace = te.colorSpace = THREE.SRGBColorSpace; tc.anisotropy = 8;
  [tc, te].forEach((t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; });
  cache.set(k, tc); cache.set(k + "e", te); return [tc, te];
}
const chapaAzul = () => tela("chapaAzul", 512, 512, (g) => {
  g.fillStyle = "#2b3c6e"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { g.save(); g.translate(x * 32 + 16, y * 32 + 16); g.rotate((x + y) % 2 ? 0.8 : -0.8); g.fillStyle = "#4a5f9a"; g.fillRect(-10, -2.5, 20, 5); g.fillStyle = "#1b2648"; g.fillRect(-10, 2.5, 20, 1.5); g.restore(); }
  g.strokeStyle = "#16203d"; g.lineWidth = 4; for (let i = 0; i <= 512; i += 256) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(512, i); g.stroke(); }
}, [3, 12]);

/** mangueira sanfonada (anéis em fila) */
const Sanfona: React.FC<{ comp: number; raio?: number; cor?: string }> = ({ comp, raio = 0.09, cor = "#8f98ad" }) => {
  const n = Math.round(comp / (raio * 0.7));
  return <group>{Array.from({ length: n }, (_, i) => <mesh key={i} position={[0, 0, -comp / 2 + (i * comp) / n]}><torusGeometry args={[raio, raio * 0.32, 6, 14]} /><meshStandardMaterial color={cor} roughness={0.3} metalness={0.5} /></mesh>)}</group>;
};
/** cápsula de dormir: tubo de vidro com aros laranja/azul acesos e colchão dentro */
const Capsula: React.FC<{ t: number; cor: string }> = ({ t, cor }) => <group>
  <mesh position={[0, 1.15, 0]}><cylinderGeometry args={[0.48, 0.48, 2.2, 28, 1, true]} /><meshPhysicalMaterial color="#cfe9ff" transparent opacity={0.22} roughness={0.05} metalness={0.1} side={THREE.DoubleSide} depthWrite={false} /></mesh>
  {[0.05, 2.25].map((y) => <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.5, 0.05, 10, 28]} /><meshStandardMaterial color={cor} emissive={cor} emissiveIntensity={0.9 + Math.sin(t * 2) * 0.2} roughness={0.4} /></mesh>)}
  <mesh position={[0, 1.15, -0.32]} geometry={rb(0.7, 1.9, 0.18, 0.08)}><meshStandardMaterial color="#5b6c9a" roughness={0.8} /></mesh>
  <mesh position={[0, 2.35, 0]}><cylinderGeometry args={[0.52, 0.52, 0.16, 28]} /><meshStandardMaterial color="#dfe4ec" roughness={0.4} /></mesh>
</group>;

/** Interior: corredor de módulo (x -3..3, z -16..11, teto 3.0) com parede técnica densa, nervuras, piso azul
 *  brilhante, cápsulas de dormir, consoles, mangueiras e janela grande no fundo. Luz: faixas frias no teto,
 *  preenchimento azul de baixo, um toque quente na altura dos rostos e o alerta vermelho pulsando. */
export const EstacaoDentro: React.FC<{ t: number; novas?: boolean }> = ({ t, novas = false }) => {
  const { scene } = useThree();
  scene.fog = new THREE.Fog("#141c3c", 14, 34);
  const X = 3.0, Z0 = -16, Z1 = 11, L = Z1 - Z0, zc = (Z0 + Z1) / 2, TETO = 3.0;
  const paredes = useMemo(() => [1, 2].map((s) => { const [m, e] = paredeTecnica(s); const mm = m.clone(), ee = e.clone(); mm.repeat.set(L / 2.2, 1.35); ee.repeat.copy(mm.repeat); mm.needsUpdate = ee.needsUpdate = true; return new THREE.MeshStandardMaterial({ map: mm, emissive: "#ffffff", emissiveMap: ee, emissiveIntensity: 2.2, roughness: 0.5, metalness: 0.1 }); }), [L]);
  const fundo = useMemo(() => { const [m, e] = paredeTecnica(3); return new THREE.MeshStandardMaterial({ map: m, emissive: "#ffffff", emissiveMap: e, emissiveIntensity: 2.2, roughness: 0.5 }); }, []);
  const nervura = useMemo(() => new THREE.MeshStandardMaterial({ color: "#7f8aa0", roughness: 0.45, metalness: 0.4 }), []);
  const alerta = Math.max(0, Math.sin(t * 4.2));
  return <>
    <color attach="background" args={["#0b1024"]} />
    {/* luz: ambiente azulado, chave fria do teto, preenchimento azul de baixo, quente nos rostos, alerta vermelho */}
    <hemisphereLight args={["#b9c9ff", "#24345f", 0.38]} />
    <directionalLight position={[1.5, 2.9, 5]} intensity={0.85} color="#dfe8ff" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-5} shadow-camera-right={5} shadow-camera-top={5} shadow-camera-bottom={-5} shadow-bias={-0.0004} />
    {[-13, -8, -3, 2, 7].map((z) => <pointLight key={z} position={[0, 2.75, z]} intensity={1.3} distance={6.5} decay={1.7} color="#d6e2ff" />)}
    <pointLight position={[0, 0.25, 3]} intensity={1.6} distance={8} decay={1.5} color="#3f6dff" />
    <pointLight position={[1.8, 1.7, 3.5]} intensity={1.1} distance={6} decay={1.6} color="#ffd6a8" />
    <pointLight position={[-2.4, 2.4, -2.5]} intensity={0.4 + alerta * 3.2} distance={9} decay={1.5} color="#ff2a3a" />
    <pointLight position={[0, 1.8, Z0 + 0.8]} intensity={3} distance={8} decay={1.5} color={novas ? "#bfe8ff" : "#6aa8ff"} />
    {/* piso azul de chapa xadrez, brilhante (reflete as faixas de luz), com faixas de segurança */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, zc]} receiveShadow><planeGeometry args={[X * 2, L]} /><meshStandardMaterial map={chapaAzul()} roughness={0.22} metalness={0.55} envMapIntensity={1.4} /></mesh>
    {[-1, 1].map((s) => <mesh key={s} rotation={[-Math.PI / 2, 0, 0]} position={[s * (X - 0.25), 0.003, zc]}><planeGeometry args={[0.14, L]} /><meshStandardMaterial color="#f2c230" emissive="#f2c230" emissiveIntensity={0.15} roughness={0.5} /></mesh>)}
    {/* paredes técnicas */}
    {[-1, 1].map((s, i) => <mesh key={"p" + s} position={[s * X, TETO / 2, zc]} rotation={[0, -s * Math.PI / 2, 0]} material={paredes[i]} receiveShadow><planeGeometry args={[L, TETO]} /></mesh>)}
    {/* rodapé e canaleta */}
    {[-1, 1].map((s) => <mesh key={"r" + s} position={[s * (X - 0.08), 0.12, zc]}><boxGeometry args={[0.16, 0.24, L]} /><meshStandardMaterial color="#3b4560" roughness={0.5} metalness={0.3} /></mesh>)}
    {/* nervuras (aros estruturais) a cada 2,5 m: dão profundidade e ritmo ao corredor */}
    {Array.from({ length: 11 }, (_, i) => Z0 + 1.2 + i * 2.5).map((z) => <group key={"n" + z} position={[0, 0, z]}>
      {[-1, 1].map((s) => <mesh key={s} position={[s * (X - 0.12), TETO / 2, 0]} geometry={rb(0.24, TETO, 0.22, 0.05)} material={nervura} castShadow />)}
      <mesh position={[0, TETO - 0.12, 0]} geometry={rb(X * 2, 0.24, 0.22, 0.05)} material={nervura} />
      {[-1, 1].map((s) => <mesh key={"l" + s} position={[s * (X - 0.25), 2.4, 0.12]}><boxGeometry args={[0.05, 0.3, 0.02]} /><meshStandardMaterial color="#5fd3ff" emissive="#5fd3ff" emissiveIntensity={1.6} /></mesh>)}
    </group>)}
    {/* teto: painéis e duas faixas de luz contínuas */}
    <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, TETO, zc]}><planeGeometry args={[X * 2, L]} /><meshStandardMaterial color="#8f9ab0" roughness={0.6} metalness={0.2} /></mesh>
    {[-0.9, 0.9].map((x) => <mesh key={x} position={[x, TETO - 0.01, zc]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[0.16, L]} /><meshStandardMaterial color="#ffffff" emissive="#dfe9ff" emissiveIntensity={0.9} /></mesh>)}
    {/* cabos coloridos e mangueira sanfonada no alto das paredes */}
    {[-1, 1].map((s) => [["#2f6fd6", 2.55], ["#e8425a", 2.63], ["#f2c230", 2.71]].map(([c, y]) => <mesh key={s + (c as string)} position={[s * (X - 0.06), y as number, zc]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.028, 0.028, L, 8]} /><meshStandardMaterial color={c as string} roughness={0.35} /></mesh>))}
    <group position={[-X + 0.14, 2.25, zc]}><Sanfona comp={L} raio={0.08} /></group>
    {/* cápsulas de dormir (lado esquerdo, longe da ação) e consoles (direita, no fundo) */}
    {[-11.5, -9.9, -8.3].map((z, i) => <group key={"c" + z} position={[-X + 0.6, 0, z]}><Capsula t={t + i} cor={i === 1 ? "#5fd3ff" : "#f08a24"} /></group>)}
    {[-10.5, -6.5].map((z, i) => <group key={"k" + z} position={[X - 0.5, 0, z]} rotation={[0, -Math.PI / 2, 0]}><Console t={t} k={i} /></group>)}
    {[5.5, 8.5].map((z, i) => <group key={"k2" + z} position={[X - 0.5, 0, z]} rotation={[0, -Math.PI / 2, 0]}><Console t={t + 3} k={i + 2} /></group>)}
    {/* armários e caixas de carga perto da câmera */}
    {[4.8, 6.0].map((z) => <mesh key={"a" + z} position={[-X + 0.32, 0.9, z]} castShadow geometry={rb(0.55, 1.8, 1.1, 0.05)}><meshStandardMaterial color="#dfe4ec" roughness={0.45} /></mesh>)}
    <mesh position={[-X + 0.45, 0.25, 7.6]} castShadow geometry={rb(0.8, 0.5, 0.7, 0.05)}><meshStandardMaterial color="#f2c230" roughness={0.5} /></mesh>
    {/* fundo: parede técnica com a janela grande (Terra e estrelas) e o alerta vermelho */}
    <mesh position={[0, TETO / 2, Z0]} material={fundo}><planeGeometry args={[X * 2, TETO]} /></mesh>
    <group position={[0, 1.6, Z0 + 0.06]}><Janela novas={novas} r={1.05} /></group>
    {[-1.9, 1.9].map((x) => <group key={"j" + x} position={[x, 1.7, -3.95]} />)}
    <group position={[-2.4, 2.55, -2.5]}><mesh><cylinderGeometry args={[0.09, 0.11, 0.14, 14]} /><meshStandardMaterial color="#ff4d4d" emissive="#ff2a2a" emissiveIntensity={0.5 + alerta * 3} toneMapped={false} /></mesh></group>
    {/* objetos low-poly (facetados): carga, cadeira, planta, capacete, extintor, tanques, mesa, privada, prateleiras */}
    <CaixaCarga position={[-2.3, 0, -2.5]} rotation={[0, 0.25, 0]} sem={1} /><CaixaCarga position={[-2.35, 0.6, -2.45]} rotation={[0, -0.15, 0]} cor="#7f8aa0" sem={2} scale={0.85} />
    <Capacete position={[-2.35, 1.11, -2.45]} rotation={[0, 0.9, 0]} />
    <CaixaCarga position={[-2.2, 0, -3.4]} rotation={[0, -0.1, 0]} cor="#2f5fd6" sem={3} />
    <Planta position={[-2.45, 0, -4.4]} sem={4} />
    <MesaNotebook position={[-2.3, 0, -5.9]} rotation={[0, Math.PI / 2, 0]} /><Cadeira position={[-1.6, 0, -5.8]} rotation={[0, -1.3, 0]} />
    <Privada position={[2.35, 0, -2.3]} rotation={[0, -Math.PI / 2, 0]} />
    <Extintor position={[2.78, 0.95, -3.4]} rotation={[0, -Math.PI / 2, 0]} />
    <Tanque position={[2.5, 0, -4.3]} /><Tanque position={[2.55, 0, -4.75]} cor="#e8eef4" />
    <Prateleira position={[-2.82, 0.9, -7.6]} rotation={[0, Math.PI / 2, 0]} sem={7} />
    <Cadeira position={[2.0, 0, -8.6]} rotation={[0, -1.2, 0]} cor="#e8425a" />
    <CaixaCarga position={[-2.3, 0, 3.0]} sem={5} /><Planta position={[2.45, 0, 3.2]} sem={6} /><Prateleira position={[2.82, 0.9, 1.6]} rotation={[0, -Math.PI / 2, 0]} sem={6} />
    <CaixaFerramentas position={[-2.2, 0.83, -2.0]} rotation={[0, 0.5, 0]} /><Bobina position={[1.9, 0, -3.9]} rotation={[0, -0.6, 0]} />
    <KitSocorro position={[2.93, 1.7, -2.4]} rotation={[0, -Math.PI / 2, 0]} /><KitSocorro position={[-2.93, 1.7, 1.2]} rotation={[0, Math.PI / 2, 0]} />
    <Garrafa position={[-2.15, 0.78, -5.6]} /><Garrafa position={[-2.45, 0.78, -6.2]} cor="#2fbf71" />
    <CaixaFerramentas position={[2.3, 0, -9.6]} rotation={[0, -0.3, 0]} cor="#f2c230" />
    <CaixaCarga position={[-2.4, 0, -13.5]} sem={8} /><Planta position={[2.4, 0, -13.8]} sem={9} />
    {/* janelas laterais redondas para a Terra */}
    {[-1, 1].map((s) => [-5.5, 0.5].map((z) => <group key={s + "|" + z} position={[s * (X - 0.02), 1.75, z]} rotation={[0, -s * Math.PI / 2, 0]}><Janela novas={novas} r={0.42} /></group>))}
  </>;
};

/** Exterior: módulos brancos com anéis laranja, painéis solares, Terra embaixo e o jato de gelo da descarga */
export const EstacaoFora: React.FC<{ t: number; jato: number }> = ({ t, jato }) => {
  const { scene } = useThree();
  scene.fog = null;
  const terra = useMemo(() => tela("terra", 1024, 512, (g) => {
    g.fillStyle = "#1c5fb8"; g.fillRect(0, 0, 1024, 512); const r = aleatorio(21);
    g.fillStyle = "#3f8f4f"; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(r() * 1024, 120 + r() * 280, 60 + r() * 140, 30 + r() * 80, r() * 3, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = "rgba(255,255,255,0.75)"; for (let i = 0; i < 60; i++) { g.beginPath(); g.ellipse(r() * 1024, r() * 512, 20 + r() * 90, 6 + r() * 14, r(), 0, Math.PI * 2); g.fill(); }
  }), []);
  const nuvens = useMemo(() => tela("nuvens", 1024, 512, (g) => { g.clearRect(0, 0, 1024, 512); const r = aleatorio(31); for (let i = 0; i < 140; i++) { g.fillStyle = "rgba(255,255,255," + (0.35 + r() * 0.5) + ")"; g.beginPath(); g.ellipse(r() * 1024, r() * 512, 15 + r() * 70, 4 + r() * 12, r() * 0.6, 0, Math.PI * 2); g.fill(); } }), []);
  const estrelas = useMemo(() => { const r = aleatorio(5); return Array.from({ length: 700 }, () => { const a = r() * Math.PI * 2, b = (r() - 0.3) * Math.PI * 0.9, d = 60; return [Math.cos(a) * Math.cos(b) * d, Math.sin(b) * d + 5, Math.sin(a) * Math.cos(b) * d] as [number, number, number]; }); }, []);
  const cristais = useMemo(() => { const r = aleatorio(13); return Array.from({ length: 220 }, () => ({ v: 0.6 + r() * 1.6, a: (r() - 0.5) * 0.7, b: (r() - 0.5) * 0.7, d: r(), s: 0.015 + r() * 0.03 })); }, []);
  const chapas = useMemo(() => tela("chapasMod", 512, 256, (g) => { g.fillStyle = "#eef1f5"; g.fillRect(0, 0, 512, 256); g.strokeStyle = "#aab3c2"; g.lineWidth = 2; for (let x = 0; x <= 512; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); } for (let y = 0; y <= 256; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); } g.fillStyle = "#9aa3b2"; for (let x = 0; x < 512; x += 16) for (let y = 4; y < 256; y += 64) { g.beginPath(); g.arc(x + 8, y, 1.6, 0, Math.PI * 2); g.fill(); } g.fillStyle = "#c9d1dc"; for (let i = 0; i < 6; i++) g.fillRect(40 + i * 80, 150, 30, 40); }, [3, 2]), []);
  const celulas = useMemo(() => tela("solar", 256, 256, (g) => { g.fillStyle = "#0e2457"; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const gr = g.createLinearGradient(x * 32, y * 32, x * 32 + 32, y * 32 + 32); gr.addColorStop(0, "#2a5bd6"); gr.addColorStop(1, "#163a8f"); g.fillStyle = gr; g.fillRect(x * 32 + 2, y * 32 + 2, 28, 28); } }, [4, 2]), []);
  const branco = <meshStandardMaterial map={chapas} roughness={0.32} metalness={0.2} />;
  const modulo = (x: number, comp: number) => <group position={[x, 0, 0]}>
    <mesh rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow><cylinderGeometry args={[0.7, 0.7, comp, 36]} />{branco}</mesh>
    {[-comp / 2 + 0.15, comp / 2 - 0.15].map((xx) => <mesh key={xx} position={[xx, 0, 0]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.71, 0.05, 10, 36]} /><meshStandardMaterial color="#f08a24" roughness={0.4} /></mesh>)}
    {[-0.6, 0, 0.6].map((xx) => <group key={"j" + xx} position={[xx * comp * 0.4, 0, 0.7]}><mesh><circleGeometry args={[0.13, 20]} /><meshStandardMaterial color="#0b1a3a" emissive="#4a7dff" emissiveIntensity={0.4} /></mesh><mesh><torusGeometry args={[0.14, 0.025, 8, 20]} /><meshStandardMaterial color="#9aa3b2" metalness={0.6} roughness={0.3} /></mesh></group>)}
  </group>;
  return <>
    <color attach="background" args={["#02040d"]} />
    <ambientLight intensity={0.25} color="#8fa6ff" />
    <directionalLight position={[6, 4, 5]} intensity={3.0} color="#fff3e0" castShadow />
    <directionalLight position={[-4, -3, 2]} intensity={0.6} color="#5fa8ff" />
    <pointLight position={[0, -6, 0]} intensity={2} distance={20} color="#5fa8ff" />
    {estrelas.map((p, i) => <mesh key={i} position={p}><sphereGeometry args={[0.07 + (i % 3) * 0.04, 6, 6]} /><meshBasicMaterial color={new THREE.Color("#ffffff").multiplyScalar(0.7 + 0.3 * Math.sin(t * 3 + i))} /></mesh>)}
    {/* Terra */}
    <group position={[-6, -37, -22]} rotation={[0.3, t * 0.02, 0]}>
      <mesh><sphereGeometry args={[30, 64, 48]} /><meshStandardMaterial map={terra} roughness={0.8} emissive="#0d2a5a" emissiveIntensity={0.4} /></mesh>
      <mesh scale={1.012} rotation={[0, t * 0.01, 0]}><sphereGeometry args={[30, 64, 48]} /><meshStandardMaterial map={nuvens} transparent depthWrite={false} roughness={1} /></mesh>
      <mesh scale={1.045}><sphereGeometry args={[30, 64, 48]} /><meshBasicMaterial color="#8fd0ff" transparent opacity={0.28} side={THREE.BackSide} blending={THREE.AdditiveBlending} depthWrite={false} /></mesh>
    </group>
    {/* estação */}
    <group rotation={[0.1, -0.5 + t * 0.03, 0.05]}>
      {modulo(-2.6, 2.4)}{modulo(0, 2.6)}{modulo(2.7, 2.2)}
      <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.12, 0.12, 9, 10]} /><meshStandardMaterial color="#2a2f3b" roughness={0.5} metalness={0.5} /></mesh>
      {[-1, 1].map((s) => <group key={s} position={[0, s * 2.4, 0]}>
        
        {[-1, 1].map((q) => <mesh key={q} position={[q * 1.7, s * 0.6, -0.95]} rotation={[0.15, 0, 0]}><boxGeometry args={[3, 1.6, 0.04]} /><meshStandardMaterial map={celulas} roughness={0.2} metalness={0.6} emissive="#102a66" emissiveIntensity={0.25} /></mesh>)}
      </group>)}
      {/* bocal da descarga e o jato de cristais de gelo */}
      <group position={[1.2, -0.55, 0.45]}>
        <mesh rotation={[0.6, 0, 0]}><cylinderGeometry args={[0.07, 0.1, 0.2, 12]} /><meshStandardMaterial color="#f08a24" roughness={0.4} /></mesh>
        {jato > 0 && cristais.map((c, i) => { const idade = (t * c.v + c.d * 3) % 3, k = Math.min(1, jato * 3 - c.d); if (k <= 0) return null; const d = idade * 1.4; return <mesh key={i} position={[c.a * d, -d * 0.7 + c.b * d * 0.4, d * 0.8]} scale={c.s * (1 + idade * 0.5)}><octahedronGeometry args={[1, 0]} /><meshBasicMaterial color={new THREE.Color("#dff6ff").multiplyScalar(2.2)} toneMapped={false} transparent opacity={k * Math.max(0, 1 - idade / 3)} depthWrite={false} /></mesh>; })}
      </group>
    </group>
  </>;
};
