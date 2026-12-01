// Carro cartoon detalhado: lataria arredondada (perfil lateral extrudado com chanfro), caixas de roda,
// vidros escuros com reflexo, colunas, frisos das portas, maçanetas, retrovisores, faróis e lanternas,
// grade, para-choques, placa, pneus com banda de rodagem e rodas de raios. A pintura tem leve variação de
// tom e verniz, e sujeira de estrada embaixo. O nível de detalhe (0 perto, 1 meio, 2 longe) muda o número
// de segmentos e tira as peças pequenas de longe.
import React, { useMemo } from "react";
import * as THREE from "three";
import { texturaRica, comSujeiraNaBase } from "./texturas";
import { RES, type Nivel } from "./lod";
import { aleatorio } from "./tempo";

const LARG = 0.84, CHANF = 0.06; // largura extrudada e chanfro: a lataria tem LARG + 2*CHANF de largura
const LADO = LARG / 2 + CHANF; // face lateral

function perfil() {
  const s = new THREE.Shape();
  s.moveTo(-0.97, 0.2); s.lineTo(-0.88, 0.16); s.lineTo(-0.86, 0.22);
  s.absarc(-0.6, 0.22, 0.26, Math.PI, 0, true); s.lineTo(-0.32, 0.16); s.lineTo(0.32, 0.16); s.lineTo(0.34, 0.22);
  s.absarc(0.6, 0.22, 0.26, Math.PI, 0, true); s.lineTo(0.88, 0.16); s.lineTo(0.97, 0.2);
  s.lineTo(0.99, 0.4); s.quadraticCurveTo(0.99, 0.56, 0.85, 0.58); s.lineTo(0.5, 0.63);
  s.quadraticCurveTo(0.44, 0.65, 0.4, 0.69); s.lineTo(0.16, 0.94); s.quadraticCurveTo(0.1, 0.99, -0.02, 0.99);
  s.lineTo(-0.3, 0.98); s.quadraticCurveTo(-0.38, 0.97, -0.42, 0.92); s.lineTo(-0.62, 0.67); s.lineTo(-0.88, 0.62);
  s.quadraticCurveTo(-0.99, 0.6, -0.99, 0.46); s.lineTo(-0.97, 0.2);
  return s;
}
const geoCache = new Map<string, any>();
function geos(n: Nivel) {
  const k = "g" + n; if (geoCache.has(k)) return geoCache.get(k);
  const curva = n === 0 ? 20 : n === 1 ? 10 : 5, chanf = n === 0 ? 5 : n === 1 ? 3 : 1, roda = n === 0 ? 36 : n === 1 ? 20 : 10;
  const corpo = new THREE.ExtrudeGeometry(perfil(), { depth: LARG, bevelEnabled: true, bevelThickness: CHANF, bevelSize: 0.05, bevelSegments: chanf, curveSegments: curva });
  corpo.translate(0, 0, -LARG / 2); corpo.computeVertexNormals();
  // vidro lateral (um só bloco fino um pouco mais largo que a lataria, aparece pelos dois lados)
  const jan = new THREE.Shape(); jan.moveTo(0.45, 0.67); jan.lineTo(0.17, 0.915); jan.quadraticCurveTo(0.12, 0.945, 0.0, 0.945); jan.lineTo(-0.28, 0.94); jan.lineTo(-0.55, 0.67); jan.lineTo(0.45, 0.67);
  const vidro = new THREE.ExtrudeGeometry(jan, { depth: LADO * 2 + 0.012, bevelEnabled: false, curveSegments: Math.max(3, curva / 2) }); vidro.translate(0, 0, -(LADO * 2 + 0.012) / 2);
  // pneu: perfil girado (ombro arredondado), eixo em Z
  const pp = [[0.13, -0.085], [0.19, -0.085], [0.212, -0.072], [0.222, -0.04], [0.222, 0.04], [0.212, 0.072], [0.19, 0.085], [0.13, 0.085]].map(([a, b]) => new THREE.Vector2(a, b));
  const pneu = new THREE.LatheGeometry(pp, roda); pneu.rotateX(Math.PI / 2);
  const aro = new THREE.CylinderGeometry(0.135, 0.135, 0.15, roda); aro.rotateX(Math.PI / 2);
  const g = { corpo, vidro, pneu, aro }; geoCache.set(k, g); return g;
}

let banda: THREE.CanvasTexture | null = null;
function texBanda() { // banda de rodagem: sulcos em V e ranhura central (cor e relevo)
  if (banda) return banda;
  const c = document.createElement("canvas"); c.width = 256; c.height = 64; const g = c.getContext("2d")!;
  g.fillStyle = "#3a3a3c"; g.fillRect(0, 0, 256, 64); g.strokeStyle = "#151516"; g.lineWidth = 3.2;
  for (let i = 0; i < 16; i++) { const x = i * 16; g.beginPath(); g.moveTo(x, 14); g.lineTo(x + 7, 32); g.lineTo(x, 50); g.stroke(); }
  g.fillStyle = "#151516"; g.fillRect(0, 30, 256, 4); g.fillStyle = "#2a2a2c"; g.fillRect(0, 0, 256, 9); g.fillRect(0, 55, 256, 9);
  banda = new THREE.CanvasTexture(c); banda.wrapS = banda.wrapT = THREE.RepeatWrapping; banda.repeat.set(6, 1); banda.colorSpace = THREE.SRGBColorSpace; return banda;
}
const placas = new Map<number, THREE.CanvasTexture>();
function texPlaca(sem: number) { // placa inventada: 3 letras e 4 caracteres, faixa azul em cima
  if (placas.has(sem)) return placas.get(sem)!;
  const r = aleatorio(sem * 7 + 3), L = "ABCDEFGHJKLMNPRSTUVWXYZ", D = "0123456789";
  const txt = [0, 1, 2].map(() => L[Math.floor(r() * L.length)]).join("") + D[Math.floor(r() * 10)] + L[Math.floor(r() * L.length)] + D[Math.floor(r() * 10)] + D[Math.floor(r() * 10)];
  const c = document.createElement("canvas"); c.width = 256; c.height = 80; const g = c.getContext("2d")!;
  g.fillStyle = "#f4f4f0"; g.fillRect(0, 0, 256, 80); g.fillStyle = "#2a4fa8"; g.fillRect(0, 0, 256, 18);
  g.strokeStyle = "#222"; g.lineWidth = 4; g.strokeRect(2, 2, 252, 76);
  g.fillStyle = "#1c1c1c"; g.font = "bold 48px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, 128, 50);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; placas.set(sem, t); return t;
}

const pinturas = new Map<string, THREE.MeshPhysicalMaterial>();
function pintura(cor: string, n: Nivel) {
  const k = cor + "|" + n; if (pinturas.has(k)) return pinturas.get(k)!;
  const tx = texturaRica("reboco", "#ffffff", [2, 2], 0.25, RES[n]);
  const m = new THREE.MeshPhysicalMaterial({ color: cor, map: tx.map, roughnessMap: tx.roughnessMap, roughness: 0.42, metalness: 0.08, clearcoat: 0.45, clearcoatRoughness: 0.3 });
  comSujeiraNaBase(m, 0.5, 0.45, new THREE.Color("#4a3c2c")); pinturas.set(k, m); return m;
}

type P = { cor: string; noite?: boolean; detalhe?: number; giro?: number; semente?: number };
/** Carro com a frente para +Z, ~2 de comprimento e ~1 de altura. `giro` é o ângulo das rodas (rad). */
export const CarroCartoon: React.FC<P> = ({ cor, noite = false, detalhe = 1, giro = 0, semente = 1 }) => {
  const n = (Math.max(0, Math.min(2, detalhe)) as Nivel);
  const g = geos(n);
  const mat = pintura(cor, n);
  const vidro = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#1b2833", roughness: 0.06, metalness: 0.3, clearcoat: 1 }), []);
  const cromo = <meshStandardMaterial color="#d9dde2" metalness={0.9} roughness={0.28} />;
  const borracha = <meshStandardMaterial color="#2a2a2c" roughness={0.88} />;
  const pneuMat = useMemo(() => new THREE.MeshStandardMaterial({ map: texBanda(), bumpMap: texBanda(), bumpScale: 2.5, roughness: 0.92 }), []);
  const farol = noite ? 3.2 : 0.35;
  const lados = [-1, 1];
  const vidroInclinado = (a: [number, number], b: [number, number], larg: number) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), nx = dy / l, ny = -dx / l;
    return <mesh position={[(a[0] + b[0]) / 2 + nx * 0.052, (a[1] + b[1]) / 2 + ny * 0.052, 0]} rotation={[0, 0, Math.atan2(dy, dx)]} material={vidro}><boxGeometry args={[l * 0.92, 0.012, larg]} /></mesh>;
  };
  // tudo montado com o comprimento em X; o grupo gira para a frente ficar em +Z
  return <group rotation={[0, -Math.PI / 2, 0]}>
    <mesh geometry={g.corpo} material={mat} castShadow receiveShadow />
    <mesh geometry={g.vidro} material={vidro} />
    {vidroInclinado([0.48, 0.65], [0.16, 0.95], LARG * 0.92)}
    {vidroInclinado([-0.42, 0.93], [-0.63, 0.66], LARG * 0.9)}
    {/* coluna do meio entre as janelas */}
    {lados.map((s) => <mesh key={"c" + s} position={[-0.06, 0.8, s * (LADO + 0.008)]} material={mat}><boxGeometry args={[0.07, 0.28, 0.01]} /></mesh>)}
    {/* rodas */}
    {[0.6, -0.6].flatMap((x) => lados.map((s) => <group key={x + "|" + s} position={[x, 0.22, s * 0.4]} rotation={[0, 0, -giro]}>
      <mesh geometry={g.pneu} material={pneuMat} castShadow />
      <mesh geometry={g.aro} position={[0, 0, s * 0.005]}><meshStandardMaterial color="#b8bec6" metalness={0.85} roughness={0.32} /></mesh>
      {n < 2 && [0, 1, 2, 3, 4].map((k) => <mesh key={k} position={[0, 0, s * 0.082]} rotation={[0, 0, k * Math.PI * 0.4]}><boxGeometry args={[0.24, 0.035, 0.012]} />{cromo}</mesh>)}
      <mesh position={[0, 0, s * 0.085]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.04, 0.045, 0.02, 12]} />{cromo}</mesh>
      {n < 2 && <mesh position={[0, 0, s * 0.06]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.11, 0.11, 0.01, 18]} /><meshStandardMaterial color="#555a60" metalness={0.6} roughness={0.5} /></mesh>}
    </group>))}
    {/* para-choques */}
    {[1, -1].map((f) => <mesh key={"pc" + f} position={[f * 1.02, 0.24, 0]} castShadow><boxGeometry args={[0.1, 0.12, LADO * 2 + 0.02]} />{borracha}</mesh>)}
    {/* faróis e lanternas */}
    {lados.map((s) => <group key={"l" + s}>
      <mesh position={[1.035, 0.45, s * 0.3]}><boxGeometry args={[0.03, 0.09, 0.2]} /><meshStandardMaterial color="#fffbe6" emissive="#fff1b8" emissiveIntensity={farol} roughness={0.15} /></mesh>
      <mesh position={[-1.035, 0.49, s * 0.32]}><boxGeometry args={[0.03, 0.08, 0.17]} /><meshStandardMaterial color="#d61f1f" emissive="#ff2a1a" emissiveIntensity={noite ? 1.8 : 0.25} roughness={0.2} /></mesh>
    </group>)}
    {/* grade */}
    <mesh position={[1.03, 0.34, 0]}><boxGeometry args={[0.03, 0.1, 0.36]} /><meshStandardMaterial color="#1e1f22" roughness={0.6} /></mesh>
    {n < 2 && [0.31, 0.34, 0.37].map((y) => <mesh key={y} position={[1.05, y, 0]}><boxGeometry args={[0.01, 0.01, 0.36]} />{cromo}</mesh>)}
    {n < 2 && <>
      {/* placas */}
      {[1, -1].map((f) => <mesh key={"pl" + f} position={[f * 1.075, 0.26, 0]} rotation={[0, f > 0 ? Math.PI / 2 : -Math.PI / 2, 0]}><planeGeometry args={[0.24, 0.075]} /><meshStandardMaterial map={texPlaca(semente)} roughness={0.5} /></mesh>)}
      {/* retrovisores, maçanetas, frisos das portas */}
      {lados.map((s) => <group key={"d" + s}>
        <mesh position={[0.44, 0.67, s * (LADO + 0.05)]} material={mat}><boxGeometry args={[0.08, 0.06, 0.08]} /></mesh>
        <mesh position={[0.44, 0.67, s * (LADO + 0.09)]} material={vidro}><boxGeometry args={[0.065, 0.045, 0.004]} /></mesh>
        {[0.1, -0.38].map((x) => <mesh key={x} position={[x, 0.6, s * (LADO + 0.006)]}><boxGeometry args={[0.09, 0.022, 0.012]} />{cromo}</mesh>)}
        {[0.38, -0.1, -0.56].map((x) => <mesh key={"f" + x} position={[x, 0.42, s * (LADO + 0.002)]}><boxGeometry args={[0.006, 0.44, 0.004]} /><meshStandardMaterial color="#1b1b1b" roughness={0.8} /></mesh>)}
        <mesh position={[0, 0.2, s * (LADO + 0.002)]}><boxGeometry args={[1.0, 0.035, 0.008]} />{borracha}</mesh>
      </group>)}
      {n === 0 && <mesh position={[-0.3, 1.1, -0.25]} rotation={[0, 0, 0.15]}><cylinderGeometry args={[0.005, 0.008, 0.26, 5]} />{borracha}</mesh>}
    </>}
  </group>;
};
