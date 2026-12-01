// Montador genérico dos lugares-receita (lugaresCatalogo.ts). Um só desenho para todas as técnicas:
//  rico    -> 3d, palito, cartão, blocos (cena3d.tsx): céu físico de dia, luz de interior nas salas, texturas ricas
//  simples -> híbrido (cenas.tsx): luz de desenho, contorno de nanquim vem do Solido do kit
//  papel   -> papercraft (cenas.tsx): sala sem teto como maquete, cores de cartolina com fibra
//  recorte -> recorte (recorte3d.tsx): só o mundo, sem luzes próprias (o recorte já acende as dele)
// As peças são formas simples (caixa, cilindro, cone, esfera) do Solido do kit, então ganham a pele da técnica.
import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { Solido, Palmeira } from "./kit";
import { Ceu3D } from "./mundo3d";
import { Vagalumes } from "./vida3d";
import { solDe, CeuFisico, LuzesReais } from "./luz3d";
import { texturaRica, type TipoTex } from "./texturas";
import { BosqueGLB, estiloArvoreDa, type EstacaoArvore } from "./arvoresGLB";
import { RECEITAS, type Receita, type Opc, type TexPiso } from "./lugaresCatalogo";
import { aleatorio } from "./tempo";
import { misturar } from "./estilos";
import { chaoPintado, ArbustoFolhas, FlorCartoon } from "./arvoreCartoon";
import { SombrasDeNuvem } from "./ambienteVivo";

type V3 = [number, number, number];
export type Modo = "rico" | "simples" | "papel" | "recorte";
type Ctx = { t: number; noite: boolean; modo: Modo; est: EstacaoArvore };

// ---------------------------------------------------------------- primitivas (todas passam pelo Solido do kit)
const B = (w: number, h: number, d: number, cor: string, p: V3, r?: V3, em?: string) => <Solido geo={<boxGeometry args={[w, h, d]} />} cor={cor} pos={p} rot={r} emissivo={em} />;
const C = (rt: number, rb: number, h: number, cor: string, p: V3, n = 16, r?: V3) => <Solido geo={<cylinderGeometry args={[rt, rb, h, n]} />} cor={cor} pos={p} rot={r} />;
const E = (rad: number, cor: string, p: V3, esc?: V3, em?: string) => <Solido geo={<sphereGeometry args={[rad, 16, 12]} />} cor={cor} pos={p} esc={esc} emissivo={em} />;
const K = (rad: number, h: number, cor: string, p: V3, n = 12, r?: V3) => <Solido geo={<coneGeometry args={[rad, h, n]} />} cor={cor} pos={p} rot={r} />;
const D = (rad: number, cor: string, p: V3, esc?: V3, det = 0) => <Solido geo={<dodecahedronGeometry args={[rad, det]} />} cor={cor} pos={p} esc={esc} />;
/** luz que brilha sozinha (lâmpada, tela, lava): não recebe sombra nem contorno */
const L = (w: number, h: number, d: number, cor: string, p: V3, forca = 1.6, r?: V3) => <mesh position={p} rotation={r}><boxGeometry args={[w, h, d]} /><meshBasicMaterial color={new THREE.Color(cor).multiplyScalar(forca)} toneMapped={false} /></mesh>;
const LE = (rad: number, cor: string, p: V3, forca = 1.6) => <mesh position={p}><sphereGeometry args={[rad, 14, 10]} /><meshBasicMaterial color={new THREE.Color(cor).multiplyScalar(forca)} toneMapped={false} /></mesh>;
const G: React.FC<{ p?: V3; g?: number; s?: number; children: React.ReactNode }> = ({ p, g = 0, s = 1, children }) => <group position={p} rotation={[0, g, 0]} scale={s}>{children}</group>;
const fixo = (sem: number) => aleatorio(sem);

const MADEIRA = "#a8754a", MADEIRA_ESC = "#6e4630", METAL = "#9aa3ad", BRANCO = "#f4f2ee";
const CORES_LIVRO = ["#c0392b", "#2e6da4", "#3a9a5a", "#e0a030", "#8e5ba8", "#e8e0c8", "#2b2b3a"];

// ---------------------------------------------------------------- peças
// cada uma recebe as opções da receita (já posicionada e girada pelo montador) e o contexto (tempo, noite...)
type Fab = (o: Opc, k: Ctx) => React.ReactNode;
const livrosFila = (w: number, y: number, z: number, sem: number) => { const r = fixo(sem); const l: React.ReactNode[] = []; let x = -w / 2 + 0.06; while (x < w / 2 - 0.08) { const lw = 0.07 + r() * 0.07, lh = 0.3 + r() * 0.14; l.push(<React.Fragment key={x}>{B(lw, lh, 0.26, CORES_LIVRO[Math.floor(r() * CORES_LIVRO.length)], [x + lw / 2, y + lh / 2, z])}</React.Fragment>); x += lw + 0.012; } return l; };

const PECAS: Record<string, Fab> = {
  // ---------- casa
  mesa: (o) => { const w = o.w ?? 1.6, d = o.d ?? 1, c = o.cor ?? MADEIRA; return <>{B(w, 0.08, d, c, [0, 0.92, 0])}{[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b], i) => <React.Fragment key={i}>{B(0.08, 0.9, 0.08, misturar(c, "#000000", 0.2), [a * (w / 2 - 0.1), 0.45, b * (d / 2 - 0.1)])}</React.Fragment>)}</>; },
  cadeira: (o) => { const c = o.cor ?? MADEIRA; return <>{B(0.5, 0.06, 0.5, c, [0, 0.55, 0])}{B(0.5, 0.6, 0.06, c, [0, 0.88, -0.22])}{[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b], i) => <React.Fragment key={i}>{B(0.05, 0.55, 0.05, misturar(c, "#000000", 0.25), [a * 0.2, 0.27, b * 0.2])}</React.Fragment>)}</>; },
  balcao: (o) => { const w = o.w ?? 4; return <>{B(w, 0.95, 0.75, o.cor ?? "#e8e2d4", [0, 0.475, 0])}{B(w + 0.06, 0.06, 0.8, "#6b6b70", [0, 0.98, 0])}{Array.from({ length: Math.floor(w / 0.8) }, (_, i) => <React.Fragment key={i}>{B(0.02, 0.6, 0.01, "#b9b2a4", [-w / 2 + 0.8 * (i + 1), 0.5, 0.38])}</React.Fragment>)}</>; },
  fogao: () => <>{B(0.9, 0.95, 0.75, "#e9e9ea", [0, 0.475, 0.02])}{B(0.92, 0.04, 0.78, "#2b2b30", [0, 0.99, 0.02])}{[[-0.2, -0.15], [0.2, -0.15], [-0.2, 0.18], [0.2, 0.18]].map(([x, z], i) => <React.Fragment key={i}>{C(0.12, 0.12, 0.02, "#444", [x, 1.02, z])}</React.Fragment>)}{B(0.7, 0.45, 0.02, "#30343a", [0, 0.45, 0.4])}{C(0.22, 0.25, 0.22, "#c0392b", [-0.2, 1.13, 0.18])}</>,
  pia: () => <>{B(0.8, 0.05, 0.5, "#c9ced3", [0, 1.0, 0])}{C(0.02, 0.02, 0.32, METAL, [0, 1.17, -0.2])}{B(0.02, 0.02, 0.18, METAL, [0, 1.32, -0.12])}</>,
  geladeira: () => <>{B(0.95, 2.1, 0.8, "#eef1f4", [0, 1.05, 0])}{B(0.96, 0.02, 0.82, "#c9ced3", [0, 1.4, 0])}{B(0.04, 0.5, 0.05, METAL, [-0.36, 1.75, 0.42])}{B(0.04, 0.5, 0.05, METAL, [-0.36, 0.95, 0.42])}</>,
  armarioAlto: (o) => <>{B(1.2, 2.4, 0.7, o.cor ?? "#d9c9ae", [0, 1.2, 0])}{B(0.02, 2.3, 0.01, "#8a7a64", [0, 1.2, 0.36])}{[-0.08, 0.08].map((x) => <React.Fragment key={x}>{B(0.03, 0.25, 0.04, METAL, [x, 1.2, 0.38])}</React.Fragment>)}</>,
  prateleira: (o) => B(o.w ?? 3, 0.06, 0.35, MADEIRA, [0, 0, 0]),
  panelas: () => <>{C(0.16, 0.16, 0.2, "#c0392b", [0, 0.1, 0])}{C(0.13, 0.13, 0.16, "#2e6da4", [0.45, 0.08, 0])}{C(0.1, 0.12, 0.26, "#e8e0c8", [0.9, 0.13, 0])}{C(0.1, 0.12, 0.26, "#e8e0c8", [1.2, 0.13, 0])}</>,
  fruteira: () => <>{C(0.3, 0.18, 0.12, "#e8e0c8", [0, 0.06, 0])}{E(0.1, "#e74c3c", [-0.08, 0.17, 0])}{E(0.1, "#f1c40f", [0.1, 0.17, 0.05])}{E(0.09, "#e67e22", [0.02, 0.2, -0.1])}</>,
  luminaria: (o, k) => <group position={[0, (o.y ?? 3.4), 0]}>{C(0.01, 0.01, 0.9, "#333", [0, -0.45, 0])}{K(0.34, 0.3, o.cor ?? "#2f4f4f", [0, -1.0, 0], 18)}{LE(0.11, "#fff2c8", [0, -1.16, 0], 2.2)}{k.modo === "rico" && <pointLight position={[0, -1.3, 0]} intensity={1.6} distance={6} decay={1.8} color="#ffe2b0" />}</group>,
  luminariaTubo: (o) => <group position={[0, (o.y ?? 3.4) - 0.06, 0]}>{L(1.6, 0.05, 0.26, "#f4fbff", [0, 0, 0], 1.8)}{B(1.7, 0.06, 0.34, "#d0d4d8", [0, 0.05, 0])}</group>,
  abajur: (o) => <>{C(0.1, 0.14, 0.05, "#7a5a3a", [0, 0.025, 0])}{C(0.02, 0.02, o.y ? 0.4 : 1.4, "#7a5a3a", [0, o.y ? 0.2 : 0.7, 0])}<group position={[0, o.y ? 0.45 : 1.45, 0]}>{C(0.18, 0.28, 0.32, "#f3dfb6", [0, 0, 0], 18)}{LE(0.07, "#ffe8b0", [0, -0.05, 0], 2)}</group></>,
  abajurVerde: () => <>{C(0.09, 0.09, 0.03, "#c9a64a", [0, 0.015, 0])}{C(0.015, 0.015, 0.38, "#c9a64a", [0, 0.2, 0])}{B(0.5, 0.1, 0.18, "#1f6a3a", [0, 0.42, 0.04])}{L(0.42, 0.02, 0.12, "#ffe9b0", [0, 0.365, 0.04], 2)}</>,
  sofa: (o) => { const w = o.w ?? 3, c = o.cor ?? "#5b7fa6"; return <>{B(w, 0.45, 1.0, c, [0, 0.32, 0])}{B(w, 0.8, 0.25, misturar(c, "#000000", 0.12), [0, 0.7, -0.4])}{[-1, 1].map((s) => <React.Fragment key={s}>{B(0.25, 0.65, 1.0, misturar(c, "#000000", 0.12), [s * (w / 2 - 0.12), 0.42, 0])}</React.Fragment>)}{Array.from({ length: Math.max(2, Math.round(w / 1.1)) }, (_, i) => { const n = Math.max(2, Math.round(w / 1.1)); return <React.Fragment key={i}>{B((w - 0.5) / n - 0.06, 0.14, 0.8, misturar(c, "#ffffff", 0.1), [-w / 2 + 0.25 + (i + 0.5) * ((w - 0.5) / n), 0.6, 0.06])}</React.Fragment>; })}{B(0.5, 0.4, 0.14, "#e8c27a", [-w / 2 + 0.6, 0.85, -0.22], [0.2, 0.3, 0])}</>; },
  poltrona: (o) => { const c = o.cor ?? "#c98b4a"; return <>{B(1.1, 0.45, 1.0, c, [0, 0.32, 0])}{B(1.1, 0.85, 0.22, misturar(c, "#000000", 0.12), [0, 0.75, -0.4])}{[-1, 1].map((s) => <React.Fragment key={s}>{B(0.2, 0.6, 1.0, misturar(c, "#000000", 0.12), [s * 0.45, 0.45, 0])}</React.Fragment>)}</>; },
  mesaCentro: () => <>{B(1.6, 0.06, 0.8, "#7a5236", [0, 0.45, 0])}{B(1.4, 0.4, 0.06, "#5a3a26", [0, 0.22, 0])}{C(0.08, 0.06, 0.16, "#e8e0c8", [0.4, 0.56, 0])}{B(0.36, 0.06, 0.26, "#2e6da4", [-0.3, 0.51, 0.05])}</>,
  rack: () => <>{B(2.4, 0.55, 0.5, MADEIRA_ESC, [0, 0.275, 0])}{B(0.02, 0.4, 0.01, "#3a2618", [0, 0.28, 0.26])}</>,
  tv: (o) => <group position={[0, o.y ?? 0, 0]}>{B(2.0, 1.15, 0.08, "#1c1c22", [0, 0.6, 0])}{L(1.88, 1.03, 0.01, "#5aa8e8", [0, 0.6, 0.045], 0.9)}{B(0.5, 0.05, 0.25, "#1c1c22", [0, 0.025, 0])}</group>,
  estante: (o) => { const h = o.h ?? 2.6, w = 2.1; return <>{B(w, h, 0.42, MADEIRA_ESC, [0, h / 2, -0.04])}{Array.from({ length: Math.floor(h / 0.55) }, (_, i) => <React.Fragment key={i}>{B(w - 0.1, 0.04, 0.4, MADEIRA, [0, 0.12 + i * 0.55, 0.02])}{livrosFila(w - 0.16, 0.14 + i * 0.55, 0.06, i * 7 + Math.round((o.s ?? 1) * 13 + h))}</React.Fragment>)}</>; },
  planta: (o) => <group scale={o.s ?? 1}>{C(0.24, 0.18, 0.42, "#c96a3a", [0, 0.21, 0])}{[0, 1, 2, 3, 4].map((i) => <React.Fragment key={i}>{E(0.28, i % 2 ? "#3f8f4a" : "#4fa85a", [Math.cos(i * 1.3) * 0.2, 0.75 + (i % 3) * 0.18, Math.sin(i * 1.3) * 0.2], [1, 1.3, 1])}</React.Fragment>)}</group>,
  quadro: (o) => <group position={[0, o.y ?? 2.3, 0.04]}>{B((o.w ?? 1.4) + 0.12, (o.h ?? 1) + 0.12, 0.05, "#c9a64a", [0, 0, 0])}{B(o.w ?? 1.4, o.h ?? 1, 0.02, o.cor ?? "#6f8fbf", [0, 0, 0.03])}{E(0.18 * (o.h ?? 1), "#f4e8c8", [-(o.w ?? 1.4) * 0.22, (o.h ?? 1) * 0.18, 0.04], [1, 1, 0.1])}{K((o.w ?? 1.4) * 0.3, (o.h ?? 1) * 0.5, misturar(o.cor ?? "#6f8fbf", "#000000", 0.35), [(o.w ?? 1.4) * 0.15, -(o.h ?? 1) * 0.22, 0.04], 3)}</group>,
  relogio: (o) => <group position={[0, o.y ?? 2.6, 0.04]} rotation={[Math.PI / 2, 0, 0]}>{C(0.32, 0.32, 0.06, "#2b2b30", [0, 0, 0], 28)}{C(0.28, 0.28, 0.07, BRANCO, [0, 0, 0], 28)}{B(0.03, 0.02, 0.2, "#222", [0, -0.05, -0.08])}{B(0.15, 0.02, 0.03, "#222", [0.06, -0.05, 0])}</group>,
  tapete: (o) => <>{B(o.w ?? 3, 0.02, o.d ?? 2, o.cor ?? "#9d4b4b", [0, 0.012, 0])}{B((o.w ?? 3) - 0.4, 0.022, (o.d ?? 2) - 0.4, o.cor2 ?? "#e8c27a", [0, 0.014, 0])}{B((o.w ?? 3) - 0.6, 0.024, (o.d ?? 2) - 0.6, o.cor ?? "#9d4b4b", [0, 0.016, 0])}</>,
  cama: (o) => <>{B(2.0, 0.42, 2.5, MADEIRA, [0, 0.21, 0])}{B(1.9, 0.25, 2.4, o.cor ?? BRANCO, [0, 0.55, 0])}{B(1.96, 0.12, 1.6, o.cor2 ?? "#e57373", [0, 0.68, 0.4])}{B(0.7, 0.18, 0.42, BRANCO, [-0.45, 0.76, -0.9])}{B(0.7, 0.18, 0.42, BRANCO, [0.45, 0.76, -0.9])}{B(2.1, 1.2, 0.12, MADEIRA_ESC, [0, 0.6, -1.25])}</>,
  criado: () => <>{B(0.6, 0.6, 0.5, MADEIRA, [0, 0.3, 0])}{B(0.02, 0.01, 0.2, METAL, [0, 0.42, 0.26])}</>,
  armario: (o) => <>{B(2.0, 2.6, 0.7, o.cor ?? "#d8b48a", [0, 1.3, 0])}{B(0.02, 2.5, 0.01, "#8a6a4a", [0, 1.3, 0.36])}{[-0.1, 0.1].map((x) => <React.Fragment key={x}>{C(0.03, 0.03, 0.04, METAL, [x, 1.3, 0.38], 8, [Math.PI / 2, 0, 0])}</React.Fragment>)}</>,
  escrivaninha: () => <>{B(1.6, 0.06, 0.8, "#e0c49a", [0, 0.86, 0])}{B(0.5, 0.82, 0.76, "#d0b48a", [0.5, 0.42, 0])}{B(0.05, 0.82, 0.7, "#d0b48a", [-0.75, 0.42, 0])}{B(0.6, 0.4, 0.04, "#2b2b30", [-0.2, 1.12, -0.2])}{L(0.54, 0.34, 0.01, "#9ad0ff", [-0.2, 1.12, -0.17], 0.9)}</>,
  estrelasParede: (o) => <group position={[0, o.y ?? 2.6, 0.03]}>{[[0, 0], [0.5, 0.3], [-0.6, 0.2], [0.9, -0.2], [-0.2, 0.5]].map(([x, y], i) => <React.Fragment key={i}>{L(0.12, 0.12, 0.01, "#fff3a0", [x, y, 0], 1.4, [0, 0, 0.785])}</React.Fragment>)}</group>,
  brinquedos: () => <>{E(0.2, "#e74c3c", [0, 0.2, 0])}{B(0.3, 0.3, 0.3, "#3498db", [0.5, 0.15, 0.1], [0, 0.4, 0])}{B(0.2, 0.2, 0.2, "#f1c40f", [0.5, 0.4, 0.1], [0, 0.9, 0])}</>,
  // ---------- escola, laboratório, biblioteca
  lousa: (o) => <group position={[0, 1.75, 0.04]}>{B((o.w ?? 5) + 0.2, 1.7, 0.06, "#7a5236", [0, 0, 0])}{B(o.w ?? 5, 1.5, 0.03, "#2f5a44", [0, 0, 0.03])}{B(o.w ?? 5, 0.06, 0.16, "#7a5236", [0, -0.78, 0.08])}{[[-1.4, 0.3, 1.4], [-1.1, 0, 0.9], [0.9, 0.35, 1.2], [1.1, 0.05, 0.6], [0.6, -0.3, 1.5]].map(([x, y, w], i) => <React.Fragment key={i}>{B(w, 0.05, 0.005, "#e8f0e8", [x, y, 0.05])}</React.Fragment>)}</group>,
  mesaProfessor: () => <>{B(2.0, 0.08, 0.9, MADEIRA, [0, 0.92, 0])}{B(1.96, 0.85, 0.05, misturar(MADEIRA, "#000000", 0.15), [0, 0.46, 0.42])}{B(0.05, 0.88, 0.86, MADEIRA, [-0.97, 0.44, 0])}{B(0.05, 0.88, 0.86, MADEIRA, [0.97, 0.44, 0])}</>,
  carteira: () => <>{B(0.8, 0.05, 0.55, "#d8b88a", [0, 0.78, 0])}{B(0.05, 0.78, 0.05, METAL, [-0.32, 0.39, -0.22])}{B(0.05, 0.78, 0.05, METAL, [0.32, 0.39, -0.22])}{B(0.05, 0.78, 0.05, METAL, [-0.32, 0.39, 0.22])}{B(0.05, 0.78, 0.05, METAL, [0.32, 0.39, 0.22])}<group position={[0, 0, 0.65]}>{B(0.48, 0.05, 0.45, "#3e7dbb", [0, 0.5, 0])}{B(0.48, 0.45, 0.05, "#3e7dbb", [0, 0.78, 0.22])}{B(0.04, 0.5, 0.04, METAL, [-0.2, 0.25, -0.18])}{B(0.04, 0.5, 0.04, METAL, [0.2, 0.25, -0.18])}{B(0.04, 0.5, 0.04, METAL, [-0.2, 0.25, 0.18])}{B(0.04, 0.5, 0.04, METAL, [0.2, 0.25, 0.18])}</group></>,
  globo: (o) => <group scale={o.s ?? 1}>{C(0.12, 0.14, 0.04, "#7a5236", [0, 0.02, 0])}{C(0.015, 0.015, 0.16, "#c9a64a", [0, 0.1, 0])}{E(0.2, "#3e8fd0", [0, 0.38, 0])}{E(0.12, "#4fae5a", [0.08, 0.44, 0.1], [1, 0.8, 0.6])}</group>,
  livros: () => <>{B(0.36, 0.08, 0.26, "#c0392b", [0, 0.04, 0])}{B(0.34, 0.07, 0.25, "#2e6da4", [0.02, 0.115, 0], [0, 0.2, 0])}{B(0.3, 0.07, 0.22, "#e0a030", [-0.01, 0.185, 0], [0, -0.15, 0])}</>,
  janelaLateral: (o, k) => <group rotation={[0, -Math.PI / 2, 0]}>{Array.from({ length: o.n ?? 3 }, (_, i) => <group key={i} position={[(i - ((o.n ?? 3) - 1) / 2) * 2.8, 2.0, -0.03]}>{B(2.0, 1.7, 0.08, BRANCO, [0, 0, 0])}{L(1.8, 1.5, 0.02, k.noite ? "#2a3a6a" : "#cfe8ff", [0, 0, 0.04], k.noite ? 0.6 : 1.3)}{B(0.05, 1.5, 0.04, BRANCO, [0, 0, 0.06])}{B(1.8, 0.05, 0.04, BRANCO, [0, 0, 0.06])}</group>)}</group>,
  cartaz: (o) => <group position={[0, 2.0, 0.03]}>{B(1.2, 1.5, 0.02, o.cor ?? "#f6c85f", [0, 0, 0])}{E(0.25, "#3e7dbb", [0, 0.25, 0.02], [1, 1, 0.1])}{B(0.8, 0.08, 0.01, "#333", [0, -0.3, 0.02])}{B(0.6, 0.08, 0.01, "#333", [0, -0.5, 0.02])}</group>,
  bancadaLab: (o) => { const w = o.w ?? 3; return <>{B(w, 0.92, 0.85, "#e8eef0", [0, 0.46, 0])}{B(w + 0.05, 0.08, 0.9, "#2b2f36", [0, 0.96, 0])}{Array.from({ length: Math.floor(w / 0.9) }, (_, i) => <React.Fragment key={i}>{B(0.02, 0.7, 0.01, "#b9c2c6", [-w / 2 + 0.9 * (i + 1), 0.46, 0.43])}</React.Fragment>)}</>; },
  frascos: (o) => { const cores = [["#3ae07a", "#ff4fa0", "#4fc8ff"], ["#ffd23f", "#8e6cff", "#3ae07a"], ["#ff8c42", "#4fc8ff", "#ff4fa0"]][(o.n ?? 1) - 1] || ["#3ae07a", "#ff4fa0", "#4fc8ff"]; return <>{cores.map((c, i) => <group key={i} position={[i * 0.42 - 0.42, 0, (i % 2) * 0.15]}>{C(0.06, 0.16, 0.3, "#dff4ff", [0, 0.15, 0], 14)}{LE(0.12, c, [0, 0.12, 0], 1.3)}{C(0.04, 0.04, 0.16, "#dff4ff", [0, 0.38, 0], 10)}</group>)}{C(0.05, 0.05, 0.4, "#dff4ff", [0.9, 0.2, 0], 10)}{LE(0.045, cores[0], [0.9, 0.12, 0], 1.3)}</>; },
  microscopio: () => <>{B(0.3, 0.05, 0.36, "#2b2f36", [0, 0.025, 0])}{B(0.06, 0.4, 0.08, "#e8eef0", [0, 0.22, -0.12])}{C(0.05, 0.05, 0.3, "#2b2f36", [0, 0.4, -0.02], 12, [0.5, 0, 0])}{B(0.18, 0.03, 0.18, "#2b2f36", [0, 0.2, 0.02])}</>,
  tela: () => <>{B(0.9, 0.55, 0.05, "#1c1c22", [0, 0.45, 0])}{L(0.84, 0.49, 0.01, "#3ae07a", [0, 0.45, 0.03], 0.8)}{B(0.1, 0.18, 0.1, "#1c1c22", [0, 0.09, 0])}</>,
  armarioVidro: () => <>{B(1.8, 2.4, 0.55, "#e8eef0", [0, 1.2, 0])}{[0.5, 1.2, 1.9].map((y) => <React.Fragment key={y}>{B(1.7, 0.03, 0.5, "#cfd8dc", [0, y, 0])}{C(0.08, 0.08, 0.3, "#9ad0ff", [-0.5, y + 0.16, 0])}{C(0.06, 0.06, 0.24, "#ffb0c8", [0.1, y + 0.13, 0])}{B(0.3, 0.2, 0.2, "#ffe08a", [0.55, y + 0.11, 0])}</React.Fragment>)}<mesh position={[0, 1.2, 0.28]}><boxGeometry args={[1.7, 2.3, 0.02]} /><meshStandardMaterial color="#cfefff" transparent opacity={0.25} roughness={0.1} /></mesh></>,
  quadroBranco: (o) => <group position={[0, o.y ?? 2, 0.04]}>{B(3.6, 1.5, 0.05, "#d0d4d8", [0, 0, 0])}{B(3.5, 1.4, 0.02, "#fbfbfb", [0, 0, 0.03])}{[[-1, 0.3, 1.2, "#2e6da4"], [0.6, 0.2, 1.4, "#c0392b"], [-0.5, -0.25, 1.8, "#2e6da4"]].map(([x, y, w, c], i) => <React.Fragment key={i}>{B(w as number, 0.05, 0.005, c as string, [x as number, y as number, 0.05])}</React.Fragment>)}</group>,
  extintor: () => <>{C(0.13, 0.13, 0.55, "#d02a2a", [0, 0.3, 0])}{C(0.05, 0.05, 0.1, "#222", [0, 0.62, 0])}</>,
  escada: () => <>{[-0.3, 0.3].map((x) => <React.Fragment key={x}>{B(0.06, 3.0, 0.06, MADEIRA, [x, 1.5, 0], [-0.25, 0, 0])}</React.Fragment>)}{[0.4, 0.9, 1.4, 1.9, 2.4].map((y) => <React.Fragment key={y}>{B(0.6, 0.05, 0.05, MADEIRA, [0, y, -0.4 + y * 0.25 - 0.35 * 0.25 * 0], [0, 0, 0])}</React.Fragment>)}</>,
  // ---------- museu, tribunal, palco
  pedestal: (o) => <>{B(0.9, 1.1, 0.9, BRANCO, [0, 0.55, 0])}{B(1.0, 0.06, 1.0, "#d8d2c8", [0, 1.13, 0])}{o.cor2 === "busto" ? <>{C(0.18, 0.28, 0.4, "#e8e4dc", [0, 1.36, 0])}{E(0.22, "#ece8e0", [0, 1.75, 0], [0.9, 1.1, 1])}</> : <>{E(0.3, o.cor ?? "#c96a3a", [0, 1.5, 0], [1, 1.15, 1])}{C(0.12, 0.2, 0.3, o.cor ?? "#c96a3a", [0, 1.85, 0])}{C(0.23, 0.12, 0.08, misturar(o.cor ?? "#c96a3a", "#000000", 0.25), [0, 2.02, 0])}</>}</>,
  vitrine: (o) => <>{B(1.6, 0.9, 0.9, "#5a4636", [0, 0.45, 0])}{B(0.5, 0.35, 0.3, o.cor2 ?? "#e0b040", [0, 1.1, 0], [0, 0.4, 0], "#6a5010")}<mesh position={[0, 1.35, 0]}><boxGeometry args={[1.5, 0.9, 0.8]} /><meshStandardMaterial color="#dff4ff" transparent opacity={0.2} roughness={0.05} /></mesh>{B(1.6, 0.04, 0.9, "#5a4636", [0, 1.82, 0])}</>,
  esqueleto: () => <group scale={1.1}>{B(0.6, 0.12, 1.8, "#d8d2c8", [0, 0.06, 0])}{[-0.5, 0.5].flatMap((z) => [-0.15, 0.15].map((x) => <React.Fragment key={x + "|" + z}>{C(0.04, 0.04, 1.1, "#efe6cf", [x, 0.65, z])}</React.Fragment>))}{C(0.07, 0.07, 1.6, "#efe6cf", [0, 1.25, 0], 10, [Math.PI / 2, 0, 0])}{[-0.4, -0.2, 0, 0.2].map((z) => <React.Fragment key={z}>{C(0.025, 0.025, 0.5, "#efe6cf", [0, 1.05, z], 8, [0, 0, Math.PI / 2])}</React.Fragment>)}{C(0.05, 0.05, 1.0, "#efe6cf", [0, 1.7, -1.1], 10, [0.6, 0, 0])}{B(0.28, 0.26, 0.5, "#efe6cf", [0, 2.05, -1.5])}{C(0.04, 0.01, 1.2, "#efe6cf", [0, 1.1, 1.3], 8, [-1.2, 0, 0])}</group>,
  corda: (o) => <>{[0, 1].map((i) => <React.Fragment key={i}>{C(0.04, 0.08, 0.95, "#c9a64a", [i * (o.w ?? 3), 0.47, 0])}{E(0.07, "#c9a64a", [i * (o.w ?? 3), 0.98, 0])}</React.Fragment>)}{C(0.025, 0.025, o.w ?? 3, "#a8202c", [(o.w ?? 3) / 2, 0.82, 0], 8, [0, 0, Math.PI / 2])}</>,
  banco: (o) => <>{B(o.w ?? 2, 0.08, 0.5, MADEIRA, [0, 0.5, 0])}{B(o.w ?? 2, 0.4, 0.06, MADEIRA, [0, 0.8, -0.22], [-0.15, 0, 0])}{[-1, 1].map((s) => <React.Fragment key={s}>{B(0.08, 0.5, 0.45, "#3a3a40", [s * ((o.w ?? 2) / 2 - 0.15), 0.25, 0])}</React.Fragment>)}</>,
  spot: (o, k) => <group position={[0, (o.y ?? 4.2), 0]}>{C(0.12, 0.16, 0.3, "#222", [0, 0, 0], 12, [0.5, 0, 0])}{LE(0.1, "#fff2d0", [0, -0.12, 0.08], 2)}{k.modo === "rico" && <spotLight position={[0, -0.1, 0]} intensity={14} distance={9} angle={0.45} penumbra={0.6} decay={1.6} color="#fff0d0" />}</group>,
  juiz: () => <>{B(4.4, 1.6, 1.2, MADEIRA_ESC, [0, 0.8, 0])}{B(4.6, 0.1, 1.4, "#4a2e1e", [0, 1.65, 0])}{B(4.0, 1.2, 0.05, "#7a5236", [0, 0.8, 0.62])}{B(1.0, 1.6, 0.9, "#3a2418", [0, 1.6, -0.6])}{C(0.06, 0.08, 0.1, "#7a5236", [0.8, 1.75, 0.1])}{B(0.3, 0.06, 0.06, "#7a5236", [0.8, 1.86, 0.1])}</>,
  brasao: (o) => <group position={[0, o.y ?? 3.4, 0.04]}>{C(0.7, 0.7, 0.06, "#c9a64a", [0, 0, 0], 32, [Math.PI / 2, 0, 0])}{C(0.58, 0.58, 0.07, "#7a5236", [0, 0, 0], 32, [Math.PI / 2, 0, 0])}{/* balança da justiça */}{B(0.05, 0.62, 0.05, "#e0c060", [0, -0.02, 0.06])}{B(0.7, 0.04, 0.05, "#e0c060", [0, 0.24, 0.06])}{[-0.33, 0.33].map((x) => <React.Fragment key={x}>{B(0.015, 0.22, 0.02, "#e0c060", [x, 0.12, 0.06])}{C(0.13, 0.08, 0.05, "#e0c060", [x, 0.0, 0.06])}</React.Fragment>)}{B(0.3, 0.05, 0.05, "#e0c060", [0, -0.32, 0.06])}</group>,
  bandeiraMastro: (o) => <>{C(0.03, 0.03, 2.6, "#c9a64a", [0, 1.3, 0])}{E(0.06, "#c9a64a", [0, 2.62, 0])}{B(0.9, 0.6, 0.02, o.cor ?? "#2f8f5a", [0.47, 2.2, 0])}</>,
  depoimento: () => <>{B(1.2, 1.0, 1.0, MADEIRA_ESC, [0, 0.5, 0])}{B(1.3, 0.06, 1.1, "#4a2e1e", [0, 1.03, 0])}{C(0.015, 0.015, 0.3, "#222", [0.3, 1.2, 0.2])}{E(0.04, "#222", [0.3, 1.36, 0.2])}</>,
  mesaAdvogado: () => <>{B(2.2, 0.08, 0.9, MADEIRA_ESC, [0, 0.92, 0])}{B(2.1, 0.86, 0.05, "#5a3a26", [0, 0.45, -0.4])}{B(0.05, 0.9, 0.86, "#5a3a26", [-1.05, 0.45, 0])}{B(0.05, 0.9, 0.86, "#5a3a26", [1.05, 0.45, 0])}{B(0.4, 0.06, 0.3, "#f4f2ee", [0.3, 0.98, 0.1])}</>,
  bancoIgreja: (o) => <>{B(o.w ?? 3, 0.08, 0.6, MADEIRA_ESC, [0, 0.52, 0])}{B(o.w ?? 3, 0.6, 0.08, MADEIRA_ESC, [0, 0.85, 0.3])}{[-1, 1].map((s) => <React.Fragment key={s}>{B(0.08, 1.1, 0.7, "#4a2e1e", [s * ((o.w ?? 3) / 2), 0.55, 0])}</React.Fragment>)}</>,
  grade: (o) => <>{B(o.w ?? 8, 0.08, 0.1, MADEIRA_ESC, [0, 0.95, 0])}{Array.from({ length: Math.round((o.w ?? 8) / 0.3) }, (_, i) => Math.abs(-(o.w ?? 8) / 2 + i * 0.3) < 0.7 ? null : <React.Fragment key={i}>{C(0.03, 0.03, 0.9, "#7a5236", [-(o.w ?? 8) / 2 + i * 0.3, 0.45, 0], 8)}</React.Fragment>)}</>,
  janelaAlta: (o, k) => <group position={[0, 2.6, -0.03]}>{B(1.6, 2.8, 0.08, "#6a4a32", [0, 0, 0])}{L(1.4, 2.6, 0.02, k.noite ? "#2a3a6a" : "#e8f2ff", [0, 0, 0.04], k.noite ? 0.6 : 1.3)}{B(1.4, 0.05, 0.04, "#6a4a32", [0, 0.4, 0.06])}{B(0.05, 2.6, 0.04, "#6a4a32", [0, 0, 0.06])}</group>,
  cortina: (o) => <>{Array.from({ length: 7 }, (_, i) => <React.Fragment key={i}>{C(0.2, 0.2, 6, misturar(o.cor ?? "#a8202c", "#000000", (i % 2) * 0.18), [(i - 3) * 0.32 * (o.s ?? 1), 3, 0], 10)}</React.Fragment>)}</>,
  cortinaFundo: (o) => <>{Array.from({ length: Math.round((o.w ?? 12) / 0.5) }, (_, i) => <React.Fragment key={i}>{C(0.28, 0.28, 6, misturar("#7a1420", "#000000", (i % 2) * 0.2), [-(o.w ?? 12) / 2 + i * 0.5, 3, 0], 10)}</React.Fragment>)}</>,
  bambolina: (o) => <>{Array.from({ length: Math.round((o.w ?? 12) / 0.6) }, (_, i) => <React.Fragment key={i}>{C(0.32, 0.32, 1.2, misturar("#a8202c", "#000000", (i % 2) * 0.18), [-(o.w ?? 12) / 2 + i * 0.6, 5.3, 0], 10)}</React.Fragment>)}{B(o.w ?? 12, 0.12, 0.3, "#c9a64a", [0, 4.7, 0.2])}</>,
  holofote: (o, k) => <group position={[0, 5.2, 0]}>{B(0.4, 0.1, 0.1, "#222", [0, 0.3, 0])}{C(0.22, 0.3, 0.6, "#222", [0, 0, 0], 14, [1.0, 0, 0])}{k.modo !== "recorte" && <spotLight position={[0, 0, 0]} intensity={k.modo === "rico" ? 60 : 30} distance={14} angle={0.42} penumbra={0.5} decay={1.4} color="#fff0d8" castShadow />}</group>,
  focoLuz: (_o, k) => <>{k.modo !== "simples" && <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[2.6, 40]} /><meshBasicMaterial color="#fff2d0" transparent opacity={0.18} depthWrite={false} toneMapped={false} /></mesh>}</>,
  ribalta: (o) => <>{B(o.w ?? 10, 0.25, 0.3, "#1a1218", [0, 0.12, 0])}{Array.from({ length: 10 }, (_, i) => <React.Fragment key={i}>{LE(0.06, "#ffe2a0", [-(o.w ?? 10) / 2 + 0.5 + i * ((o.w ?? 10) - 1) / 9, 0.28, 0.05], 2)}</React.Fragment>)}</>,
  plateia: () => <>{[0, 1, 2, 3].flatMap((f) => Array.from({ length: 8 }, (_, i) => <group key={f + "|" + i} position={[-3.5 + i, f * 0.3, f * 1.1]}>{B(0.7, 0.45, 0.6, "#8a1a24", [0, 0.45, 0])}{B(0.7, 0.7, 0.12, "#8a1a24", [0, 0.85, 0.28])}</group>))}</>,
  caixaCena: (o) => <>{B(1.2, 1.2, 1.2, o.cor ?? "#3e7dbb", [0, 0.6, 0], [0, 0.4, 0])}{B(0.8, 0.8, 0.8, "#e0a030", [0.1, 1.6, 0], [0, 0.9, 0])}</>,
  arvoreCena: () => <>{B(0.25, 2.2, 0.05, "#7a5236", [0, 1.1, 0])}{E(1.0, "#3f8f4a", [0, 2.6, 0], [1, 1, 0.08])}{E(0.7, "#4fa85a", [0.5, 3.1, 0.02], [1, 1, 0.08])}{B(0.8, 0.5, 0.5, "#5a3a26", [0, 0.25, -0.2])}</>,
  // ---------- caverna
  paredeRocha: (o) => { const w = o.w ?? 14, r = fixo(Math.round(w * 7 + (o.g ?? 0) * 3)); return <>{Array.from({ length: Math.round(w / 1.6) }, (_, i) => <React.Fragment key={i}>{D(1.6 + r() * 0.8, misturar("#5e5250", "#2a2422", r() * 0.5), [-w / 2 + i * 1.6, 1.4 + r() * 2.8, (r() - 0.5) * 0.8], [1, 2.2 + r(), 0.9])}</React.Fragment>)}</>; },
  tetoRocha: () => { const r = fixo(41); return <>{Array.from({ length: 30 }, (_, i) => <React.Fragment key={i}>{D(2 + r() * 1.5, misturar("#4a403e", "#1e1a1a", r() * 0.5), [(r() - 0.5) * 13, 5.6 + r() * 0.8, -6 + r() * 16], [1.3, 0.6, 1.3])}</React.Fragment>)}</>; },
  estalactite: (o) => <group scale={o.s ?? 1}>{K(0.32, 1.6, "#7a6c64", [0, 5.0, 0], 7, [Math.PI, 0, 0])}{K(0.18, 0.9, "#8a7c72", [0.4, 5.3, 0.2], 6, [Math.PI, 0, 0])}</group>,
  estalagmite: (o) => <group scale={o.s ?? 1}>{K(0.4, 1.4, "#7a6c64", [0, 0.7, 0], 7)}{K(0.22, 0.8, "#8a7c72", [0.42, 0.4, 0.1], 6)}</group>,
  cristal: (o, k) => <group scale={o.s ?? 1}>{[[0, 0, 0, 1.1], [0.25, 0.15, 0.35, 0.7], [-0.22, 0.1, -0.4, 0.8]].map(([x, z, rz, h], i) => <mesh key={i} position={[x, h * 0.5, z]} rotation={[0, 0, rz]}><octahedronGeometry args={[0.28 * h, 0]} /><meshStandardMaterial color={o.cor ?? "#7ad8ff"} emissive={o.cor ?? "#7ad8ff"} emissiveIntensity={1.1} roughness={0.2} /></mesh>)}{k.modo === "rico" && <pointLight position={[0, 0.8, 0.4]} intensity={2.2} distance={5} decay={1.8} color={o.cor ?? "#7ad8ff"} />}</group>,
  tocha: (_o, k) => <>{C(0.04, 0.05, 0.6, "#5a3a26", [0, 1.8, 0.1], 8, [0.3, 0, 0])}{LE(0.1, "#ffb050", [0, 2.15, 0.22], 2.4)}{LE(0.06, "#fff0b0", [0, 2.22, 0.24], 2.6)}{k.modo !== "recorte" && <pointLight position={[0, 2.2, 0.5]} intensity={k.modo === "rico" ? 6 : 3} distance={8} decay={1.6} color="#ff9a40" />}</>,
  poca: (o, k) => o.cor === "lava" ? <><mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[1.3, 24]} /><meshBasicMaterial color={new THREE.Color("#ff6a1a").multiplyScalar(1.6 + 0.3 * Math.sin(k.t * 3))} toneMapped={false} /></mesh>{k.modo !== "recorte" && <pointLight position={[0, 0.8, 0]} intensity={4} distance={6} color="#ff6a1a" />}</> : <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><circleGeometry args={[1.2, 24]} /><meshStandardMaterial color={o.cor ?? "#2f6f8a"} roughness={0.05} metalness={0.2} /></mesh>,
  rocha: (o) => D(0.5, o.cor ?? "#7a7470", [0, 0.3 * (o.s ?? 1), 0], [(o.s ?? 1) * 1.3, (o.s ?? 1) * 0.8, (o.s ?? 1)], 0),
  // ---------- campo e fazenda
  celeiro: () => <>{B(5, 3.2, 4, "#b8322a", [0, 1.6, 0])}<Solido geo={<cylinderGeometry args={[2.9, 2.9, 4.2, 3, 1, false]} />} cor="#5a3a30" pos={[0, 3.2, 0]} rot={[Math.PI / 2, 0, Math.PI / 2]} esc={[0.5, 1, 1]} />{B(1.8, 2.2, 0.1, "#f4f2ee", [0, 1.1, 2.02])}{B(1.6, 0.1, 0.12, "#f4f2ee", [0, 1.1, 2.05], [0, 0, 0.9])}{B(1.6, 0.1, 0.12, "#f4f2ee", [0, 1.1, 2.05], [0, 0, -0.9])}{B(0.8, 0.8, 0.1, "#f4f2ee", [0, 3.4, 2.02])}</>,
  silo: () => <>{C(1.2, 1.2, 6, "#c9ced3", [0, 3, 0], 20)}<Solido geo={<sphereGeometry args={[1.2, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />} cor="#9aa3ad" pos={[0, 6, 0]} />{[1.5, 3, 4.5].map((y) => <React.Fragment key={y}>{C(1.23, 1.23, 0.08, "#8a929a", [0, y, 0], 20)}</React.Fragment>)}</>,
  casaFazenda: () => <>{B(4, 2.6, 3.2, "#f2e6cc", [0, 1.3, 0])}{K(3.2, 1.6, "#6a4a3a", [0, 3.4, 0], 4, [0, Math.PI / 4, 0])}{B(0.9, 1.8, 0.08, "#7a5236", [0, 0.9, 1.62])}{[-1.3, 1.3].map((x) => <React.Fragment key={x}>{B(0.7, 0.7, 0.06, "#bfe3ff", [x, 1.5, 1.62], undefined, "#bfe3ff")}</React.Fragment>)}{B(4.4, 0.12, 1.2, "#7a5236", [0, 2.0, 2.1])}{[-2, 2].map((x) => <React.Fragment key={x}>{B(0.12, 2.0, 0.12, "#f4f2ee", [x, 1.0, 2.6])}</React.Fragment>)}</>,
  cerca: (o) => { const w = o.w ?? 12; return <>{Array.from({ length: Math.round(w / 1.4) + 1 }, (_, i) => Math.abs(-w / 2 + i * 1.4) < 1.6 ? null : <React.Fragment key={i}>{B(0.12, 1.0, 0.12, "#f1e3c6", [-w / 2 + i * 1.4, 0.5, 0])}</React.Fragment>)}{[-1, 1].map((s) => <React.Fragment key={s}>{B(w / 2 - 1.5, 0.1, 0.06, "#f1e3c6", [s * (w / 4 + 0.75), 0.75, 0.06])}{B(w / 2 - 1.5, 0.1, 0.06, "#f1e3c6", [s * (w / 4 + 0.75), 0.4, 0.06])}</React.Fragment>)}</>; },
  feno: () => C(0.55, 0.55, 1.1, "#e8c45a", [0, 0.55, 0], 18, [0, 0, Math.PI / 2]),
  trator: (o) => <>{B(1.6, 0.8, 1.0, o.cor ?? "#2f8f4a", [0.2, 0.9, 0])}{B(0.9, 0.9, 0.9, "#2f8f4a", [-0.5, 1.6, 0])}{B(0.8, 0.5, 0.86, "#bfe3ff", [-0.5, 1.75, 0], undefined, "#6a8aa0")}{C(0.6, 0.6, 0.4, "#222", [-0.7, 0.6, 0.6], 18, [Math.PI / 2, 0, 0])}{C(0.6, 0.6, 0.4, "#222", [-0.7, 0.6, -0.6], 18, [Math.PI / 2, 0, 0])}{C(0.35, 0.35, 0.3, "#222", [0.9, 0.35, 0.55], 14, [Math.PI / 2, 0, 0])}{C(0.35, 0.35, 0.3, "#222", [0.9, 0.35, -0.55], 14, [Math.PI / 2, 0, 0])}{C(0.06, 0.06, 0.7, "#333", [0.6, 1.6, 0.2])}</>,
  carrinho: () => <>{B(1.1, 0.45, 0.7, MADEIRA, [0, 0.6, 0])}{C(0.3, 0.3, 0.1, "#3a3a40", [0.2, 0.3, 0], 14, [Math.PI / 2, 0, 0])}{B(0.9, 0.05, 0.05, MADEIRA_ESC, [-0.9, 0.7, 0.25])}{B(0.9, 0.05, 0.05, MADEIRA_ESC, [-0.9, 0.7, -0.25])}{E(0.13, "#e74c3c", [0.1, 0.9, 0.1])}{E(0.13, "#e74c3c", [-0.2, 0.9, -0.1])}{E(0.13, "#f1c40f", [0.3, 0.92, -0.15])}</>,
  plantacao: (o) => { const w = o.w ?? 12; return <>{Array.from({ length: 8 }, (_, i) => <React.Fragment key={i}>{B(w, 0.25, 0.5, i % 2 ? "#6aa040" : "#8a6a3a", [0, 0.12, i * 0.9])}</React.Fragment>)}</>; },
  morro: (o) => <group scale={o.s ?? 1}><Solido geo={<sphereGeometry args={[8, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />} cor={o.cor ?? "#86b45a"} pos={[0, -1, 0]} esc={[1.4, 0.55, 1]} /></group>,
  galinha: () => <>{E(0.22, BRANCO, [0, 0.3, 0], [1.2, 1, 1])}{E(0.12, BRANCO, [0.2, 0.5, 0])}{K(0.04, 0.1, "#f0a030", [0.32, 0.5, 0], 6, [0, 0, -Math.PI / 2])}{B(0.04, 0.08, 0.03, "#e04040", [0.2, 0.64, 0])}{C(0.015, 0.015, 0.16, "#f0a030", [0, 0.08, 0.08])}{C(0.015, 0.015, 0.16, "#f0a030", [0, 0.08, -0.08])}</>,
  // ---------- porto
  cais: (o) => <>{B(o.w ?? 24, 0.3, 1.6, "#8a6a4a", [0, 0.05, 0])}{Array.from({ length: Math.round((o.w ?? 24) / 2) }, (_, i) => <React.Fragment key={i}>{C(0.14, 0.14, 1.6, "#5a4030", [-(o.w ?? 24) / 2 + i * 2, -0.5, -0.7], 8)}</React.Fragment>)}</>,
  navio: (o, k) => <group position={[0, Math.sin(k.t * 0.9) * 0.08, 0]} rotation={[0, 0, Math.sin(k.t * 0.7) * 0.015]}>{B(8, 1.6, 2.6, o.cor ?? "#c8402e", [0, 0.3, 0])}{B(8.2, 0.2, 2.7, "#f4f2ee", [0, 1.15, 0])}{B(2.4, 1.6, 2.0, "#f4f2ee", [1.8, 2.0, 0])}{[1.0, 1.8, 2.6].map((x) => <React.Fragment key={x}>{L(0.3, 0.3, 0.02, "#bfe3ff", [x, 2.3, 1.01], 1)}</React.Fragment>)}{C(0.3, 0.35, 1.4, "#2b2b30", [1.8, 3.4, 0])}{C(0.31, 0.31, 0.3, o.cor ?? "#c8402e", [1.8, 3.9, 0])}</group>,
  navioCarga: (o, k) => <group position={[0, Math.sin(k.t * 0.6 + 1) * 0.06, 0]}>{B(16, 2.4, 4, o.cor ?? "#2f5f8f", [0, 0.6, 0])}{[-5, -2.5, 0, 2.5].map((x, i) => <React.Fragment key={x}>{B(2.2, 1.2, 3.4, ["#d8582e", "#e0b030", "#3a9a5a", "#c8402e"][i], [x, 2.4, 0])}</React.Fragment>)}{B(2.6, 3.2, 3.4, "#f4f2ee", [6, 3.4, 0])}</group>,
  barco: (o, k) => <group position={[0, Math.sin(k.t * 1.4) * 0.07, 0]} rotation={[Math.sin(k.t * 1.1) * 0.03, 0, Math.sin(k.t * 0.9) * 0.04]}>{B(2.6, 0.6, 1.1, o.cor ?? "#f2f2f2", [0, 0.1, 0])}{C(0.04, 0.04, 2.4, MADEIRA_ESC, [0, 1.5, 0])}{K(0.8, 1.8, "#fffaf0", [0.4, 1.6, 0], 3, [0, 0, 0])}</group>,
  guindaste: () => <>{B(0.6, 8, 0.6, "#e0b030", [0, 4, 0])}{B(7, 0.5, 0.5, "#e0b030", [-1.6, 8, 0])}{B(1.4, 1.2, 1.4, "#e0b030", [1.6, 7.4, 0])}{C(0.02, 0.02, 4, "#333", [-4.6, 5.8, 0], 6)}{B(0.5, 0.3, 0.3, "#333", [-4.6, 3.7, 0])}{B(1.6, 0.3, 1.6, "#888", [0, 0.15, 0])}</>,
  container: (o) => <>{B(2.6, 1.3, 1.2, o.cor ?? "#d8582e", [0, 0.65, 0])}{Array.from({ length: 8 }, (_, i) => <React.Fragment key={i}>{B(0.04, 1.2, 0.02, misturar(o.cor ?? "#d8582e", "#000000", 0.2), [-1.15 + i * 0.33, 0.65, 0.61])}</React.Fragment>)}</>,
  caixas: (o) => <group scale={o.s ?? 1}>{B(0.8, 0.8, 0.8, "#b8864a", [0, 0.4, 0])}{B(0.8, 0.8, 0.8, "#a8764a", [0.9, 0.4, 0.1], [0, 0.2, 0])}{B(0.7, 0.7, 0.7, "#c8965a", [0.4, 1.15, 0.05], [0, 0.5, 0])}</group>,
  barril: () => <>{C(0.36, 0.36, 0.95, "#8a5a36", [0, 0.48, 0], 14)}{C(0.38, 0.38, 0.06, "#555", [0, 0.2, 0], 14)}{C(0.38, 0.38, 0.06, "#555", [0, 0.76, 0], 14)}</>,
  cabeco: () => <>{C(0.18, 0.22, 0.5, "#3a3a40", [0, 0.25, 0], 12)}{C(0.25, 0.25, 0.08, "#3a3a40", [0, 0.52, 0], 12)}</>,
  farol: (_o, k) => <>{C(1.0, 1.6, 9, BRANCO, [0, 4.5, 0], 16)}{[2, 5, 8].map((y) => <React.Fragment key={y}>{C(1.0 - y * 0.06 + 0.5, 1.0 - y * 0.06 + 0.52, 1.0, "#c8402e", [0, y, 0], 16)}</React.Fragment>)}{LE(0.8, "#fff2a0", [0, 9.6, 0], k.noite ? 2.4 : 1.2)}{K(1.2, 1, "#c8402e", [0, 10.6, 0], 16)}</>,
  gaivotas: (_o, k) => <>{[0, 1, 2].map((i) => { const a = k.t * 0.5 + i * 2.1; return <group key={i} position={[Math.cos(a) * 4, 6 + i * 0.8, Math.sin(a) * 2]} rotation={[0, -a, 0]}><mesh rotation={[0, 0, 0.35 * Math.sin(k.t * 6 + i)]} position={[-0.25, 0, 0]}><boxGeometry args={[0.5, 0.02, 0.12]} /><meshStandardMaterial color="#f4f4f4" /></mesh><mesh rotation={[0, 0, -0.35 * Math.sin(k.t * 6 + i)]} position={[0.25, 0, 0]}><boxGeometry args={[0.5, 0.02, 0.12]} /><meshStandardMaterial color="#f4f4f4" /></mesh></group>; })}</>,
  // ---------- estação de trem, rua, mercado
  plataforma: (o) => <>{B(o.w ?? 30, 0.5, 4.4, "#9a948c", [0, -0.25, -0.2])}{B(o.w ?? 30, 0.04, 0.3, "#e8c030", [0, 0.02, -2.2])}</>,
  trilhos: (o) => <group position={[0, -0.5, 0]}>{B(o.w ?? 50, 0.12, 2.6, "#7a6a5a", [0, 0.06, 0])}{Array.from({ length: Math.round((o.w ?? 50) / 0.7) }, (_, i) => <React.Fragment key={i}>{B(0.25, 0.1, 2.4, "#5a4030", [-(o.w ?? 50) / 2 + i * 0.7, 0.15, 0])}</React.Fragment>)}{[-0.7, 0.7].map((z) => <React.Fragment key={z}>{B(o.w ?? 50, 0.12, 0.1, "#8a929a", [0, 0.26, z])}</React.Fragment>)}</group>,
  trem: (_o, k) => <group position={[((k.t * 0.6) % 1) * 0 , -0.2, 0]}>{[0, 1, 2].map((i) => <group key={i} position={[i * 7.4 - 4, 0, 0]}>{B(7, 2.8, 2.6, i === 0 ? "#c8402e" : "#2f6f8f", [0, 1.8, 0])}{B(7.1, 0.3, 2.7, "#2b2b30", [0, 0.35, 0])}{Array.from({ length: 4 }, (_, j) => <React.Fragment key={j}>{L(1.1, 0.9, 0.02, k.noite ? "#ffe2a0" : "#bfe3ff", [-2.4 + j * 1.6, 2.2, 1.31], k.noite ? 1.6 : 0.9)}</React.Fragment>)}{B(7.2, 0.2, 2.8, "#f4f2ee", [0, 3.25, 0])}{[-2.4, 2.4].map((x) => <React.Fragment key={x}>{C(0.35, 0.35, 2.4, "#222", [x, 0.3, 0], 14, [Math.PI / 2, 0, 0])}</React.Fragment>)}</group>)}</group>,
  cobertura: (o) => <>{B(o.w ?? 16, 0.2, 3.6, "#5a6a7a", [0, 4.2, 0])}{Array.from({ length: Math.round((o.w ?? 16) / 4) + 1 }, (_, i) => Math.abs(-(o.w ?? 16) / 2 + i * 4) < 1.5 ? null : <React.Fragment key={i}>{C(0.12, 0.12, 4.2, "#3a4a5a", [-(o.w ?? 16) / 2 + i * 4, 2.1, -1.2], 10)}</React.Fragment>)}</>,
  relogioPoste: () => <>{C(0.08, 0.1, 3.0, "#2b2b30", [0, 1.5, 0])}<group position={[0, 3.1, 0]} rotation={[Math.PI / 2, 0, 0]}>{C(0.4, 0.4, 0.15, "#2b2b30", [0, 0, 0], 24)}{C(0.34, 0.34, 0.17, BRANCO, [0, 0, 0], 24)}</group></>,
  placa: (o) => <>{C(0.05, 0.05, 2.6, "#2b2b30", [-0.8, 1.3, 0])}{C(0.05, 0.05, 2.6, "#2b2b30", [0.8, 1.3, 0])}{B(1.9, 0.6, 0.06, o.cor ?? "#2f5f8f", [0, 2.5, 0])}{B(1.2, 0.12, 0.01, BRANCO, [0, 2.55, 0.04])}</>,
  lixeira: () => <>{C(0.25, 0.22, 0.7, "#3a7a4a", [0, 0.35, 0], 12)}{C(0.27, 0.27, 0.06, "#2a5a3a", [0, 0.72, 0], 12)}</>,
  predioBaixo: (o, k) => { const h = o.h ?? 5, c = o.cor ?? "#c98b6a"; return <>{B(5, h, 4, c, [0, h / 2, 0])}{B(5.2, 0.3, 4.2, misturar(c, "#000000", 0.25), [0, h + 0.15, 0])}{Array.from({ length: Math.floor(h / 1.6) }, (_, j) => [-1.5, 0, 1.5].map((x) => <React.Fragment key={j + "|" + x}>{L(0.8, 0.9, 0.02, k.noite && (j + x) % 2 ? "#ffd890" : "#bcd4e4", [x, 1.4 + j * 1.6, 2.02], k.noite ? 1.4 : 0.85)}</React.Fragment>))}</>; },
  estacaoPredio: () => <>{B(12, 5, 4, "#c98b6a", [0, 2.5, 0])}{K(7, 2, "#6a4a3a", [0, 6, 0], 4, [0, Math.PI / 4, 0])}{[-4, -1.3, 1.3, 4].map((x) => <React.Fragment key={x}>{B(1.4, 2.6, 0.06, "#3a2a20", [x, 1.3, 2.02])}</React.Fragment>)}</>,
  rua: (o) => <>{B(o.w ?? 60, 0.02, 4.4, "#3e3e44", [0, 0.01, 0])}{Array.from({ length: Math.round((o.w ?? 60) / 3) }, (_, i) => <React.Fragment key={i}>{B(1.4, 0.022, 0.14, "#e8e0c8", [-(o.w ?? 60) / 2 + i * 3, 0.013, 0])}</React.Fragment>)}</>,
  calcada: (o) => B(o.w ?? 60, 0.2, 2.2, "#8a8a90", [0, 0.1, 0]),
  predioNoite: (o, k) => { const h = o.h ?? 8, c = o.cor ?? "#4a4a62", r = fixo(Math.round(h * 13 + (o.cor ?? "").length)); return <>{B(5.4, h, 4, c, [0, h / 2, 0])}{Array.from({ length: Math.floor((h - 1) / 1.4) }, (_, j) => [-1.7, -0.55, 0.6, 1.75].map((x) => { const acesa = r() > (k.noite ? 0.45 : 1.1); return <React.Fragment key={j + "|" + x}>{L(0.7, 0.85, 0.02, acesa ? ["#ffd890", "#ffe8b0", "#bfe0ff"][Math.floor(r() * 3)] : "#2a3048", [x, 1.3 + j * 1.4, 2.02], acesa ? 1.6 : 0.7)}</React.Fragment>; }))}{B(5.6, 0.3, 4.2, misturar(c, "#000000", 0.3), [0, h + 0.15, 0])}</>; },
  neon: (o, k) => <group position={[0, o.y ?? 3.4, 0]}>{B(2.4, 0.8, 0.1, "#1a1a22", [0, 0, 0])}{L(2.1, 0.12, 0.04, o.cor ?? "#ff4fa0", [0, 0.2, 0.08], 2.2 + 0.4 * Math.sin(k.t * 9))}{L(1.6, 0.12, 0.04, o.cor ?? "#ff4fa0", [0, -0.15, 0.08], 2.0)}{k.modo === "rico" && <pointLight position={[0, 0, 1]} intensity={4} distance={6} color={o.cor ?? "#ff4fa0"} />}</group>,
  hidrante: () => <>{C(0.14, 0.16, 0.6, "#d02a2a", [0, 0.3, 0], 12)}{E(0.15, "#d02a2a", [0, 0.62, 0])}{C(0.06, 0.06, 0.4, "#d02a2a", [0, 0.4, 0], 8, [0, 0, Math.PI / 2])}</>,
  carroParado: (o, k) => <>{B(3.6, 0.8, 1.6, o.cor ?? "#c83a3a", [0, 0.65, 0])}{B(2.0, 0.7, 1.5, o.cor ?? "#c83a3a", [-0.2, 1.4, 0])}{B(1.9, 0.55, 1.52, "#2a3a52", [-0.2, 1.42, 0])}{[-1.2, 1.2].flatMap((x) => [-0.8, 0.8].map((z) => <React.Fragment key={x + "|" + z}>{C(0.38, 0.38, 0.26, "#1a1a1e", [x, 0.38, z], 14, [Math.PI / 2, 0, 0])}</React.Fragment>))}{[-0.55, 0.55].map((z) => <React.Fragment key={z}>{L(0.05, 0.18, 0.3, k.noite ? "#fff6c8" : "#e8e8e0", [1.81, 0.8, z], k.noite ? 2.2 : 1)}{L(0.05, 0.16, 0.26, "#ff3030", [-1.81, 0.8, z], k.noite ? 1.8 : 0.9)}</React.Fragment>)}</>,
  barraca: (o) => { const c = o.cor ?? "#e0453a"; const prod = o.cor2 ?? "laranja"; const pc = ({ laranja: ["#f08a24", "#f5a030"], verde: ["#4fae3a", "#7ac043"], peixe: ["#9ab4c8", "#c8d8e4"], pao: ["#d89a50", "#c88040"], flor: ["#ff6fa5", "#ffd23f"] } as Record<string, string[]>)[prod] || ["#f08a24", "#e74c3c"]; return <>{B(2.6, 0.9, 1.1, MADEIRA, [0, 0.45, 0])}{B(2.7, 0.06, 1.2, MADEIRA_ESC, [0, 0.92, 0])}{[-1.25, 1.25].flatMap((x) => [-0.5, 0.5].map((z) => <React.Fragment key={x + "|" + z}>{C(0.05, 0.05, 2.4, MADEIRA_ESC, [x, 1.2, z], 8)}</React.Fragment>))}{Array.from({ length: 6 }, (_, i) => <React.Fragment key={i}>{B(0.46, 0.06, 1.5, i % 2 ? c : BRANCO, [-1.15 + i * 0.46, 2.45, 0.15], [0.25, 0, 0])}</React.Fragment>)}{Array.from({ length: 12 }, (_, i) => <React.Fragment key={"p" + i}>{E(0.11, pc[i % 2], [-1.0 + (i % 6) * 0.4, 1.04 + Math.floor(i / 6) * 0.12, -0.2 + Math.floor(i / 6) * 0.3])}</React.Fragment>)}</>; },
  varal: (o) => <>{C(0.015, 0.015, o.w ?? 10, "#555", [0, 3.6, 0], 6, [0, 0, Math.PI / 2])}{Array.from({ length: Math.round((o.w ?? 10) / 0.7) }, (_, i) => <React.Fragment key={i}>{K(0.16, 0.3, ["#e0453a", "#ffd23f", "#3e7dbb", "#4fae3a"][i % 4], [-(o.w ?? 10) / 2 + 0.35 + i * 0.7, 3.42, 0], 3, [Math.PI, 0, 0])}</React.Fragment>)}</>,
  // ---------- parque
  caminho: (o, k) => <Piso tex={k.modo === "rico" ? "paralelepipedo" : "terra"} cor={k.modo === "rico" ? "#c8b8a0" : "#c9b48a"} w={o.w ?? 3} d={o.d ?? 30} pos={[0, 0.015, 0]} modo={k.modo} />,
  chafariz: (_o, k) => <>{C(2.2, 2.4, 0.6, "#a89e90", [0, 0.3, 0], 28)}<mesh position={[0, 0.58, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[2.0, 28]} /><meshStandardMaterial color="#4fa8d8" roughness={0.1} /></mesh>{C(0.25, 0.35, 1.6, "#a89e90", [0, 1.2, 0])}{C(0.9, 0.6, 0.25, "#a89e90", [0, 2.05, 0], 20)}{Array.from({ length: 10 }, (_, i) => { const f = ((k.t * 1.2 + i / 10) % 1); return <mesh key={i} position={[Math.cos(i * 0.63) * f * 1.2, 2.3 + Math.sin(f * Math.PI) * 0.8 - f * 0.9, Math.sin(i * 0.63) * f * 1.2]}><sphereGeometry args={[0.07, 8, 6]} /><meshStandardMaterial color="#cfeeff" transparent opacity={0.8} /></mesh>; })}</>,
  lago: (o) => <group scale={o.s ?? 1}><mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.6, 1, 1]} receiveShadow><circleGeometry args={[2.6, 32]} /><meshStandardMaterial color="#3f98c8" roughness={0.08} metalness={0.1} /></mesh></group>,
  patos: (_o, k) => <>{[0, 1, 2].map((i) => { const a = k.t * 0.3 + i * 2.1; return <group key={i} position={[Math.cos(a) * 2.2, 0.05, Math.sin(a) * 1.2]} rotation={[0, -a, 0]}>{E(0.2, i ? "#f4f2ee" : "#8a6a3a", [0, 0.12, 0], [1.4, 0.8, 1])}{E(0.11, i ? "#f4f2ee" : "#2f6f4a", [0, 0.34, 0.22])}{K(0.04, 0.12, "#f0a030", [0, 0.33, 0.36], 6, [Math.PI / 2, 0, 0])}</group>; })}</>,
  canteiro: () => <>{C(1.2, 1.3, 0.4, "#b8864a", [0, 0.2, 0], 18)}{Array.from({ length: 14 }, (_, i) => <React.Fragment key={i}>{E(0.14, ["#ff6fa5", "#ffd23f", "#ffffff", "#c77dff"][i % 4], [Math.cos(i * 1.7) * (0.3 + (i % 3) * 0.3), 0.5, Math.sin(i * 1.7) * (0.3 + (i % 3) * 0.3)])}</React.Fragment>)}</>,
  ["balanço"]: (_o, k) => <>{[-1.2, 1.2].map((x) => <React.Fragment key={x}>{B(0.1, 2.6, 0.1, "#c8402e", [x, 1.3, -0.5], [0.2, 0, 0])}{B(0.1, 2.6, 0.1, "#c8402e", [x, 1.3, 0.5], [-0.2, 0, 0])}</React.Fragment>)}{B(2.6, 0.12, 0.12, "#c8402e", [0, 2.55, 0])}<group position={[0, 2.5, 0]} rotation={[Math.sin(k.t * 1.6) * 0.35, 0, 0]}>{C(0.01, 0.01, 1.9, "#555", [-0.3, -0.95, 0], 4)}{C(0.01, 0.01, 1.9, "#555", [0.3, -0.95, 0], 4)}{B(0.7, 0.05, 0.3, MADEIRA, [0, -1.9, 0])}</group></>,
  poste: (_o, k) => <>{C(0.06, 0.09, 3.2, "#2b2b30", [0, 1.6, 0], 10)}{B(0.5, 0.06, 0.08, "#2b2b30", [0.2, 3.2, 0])}<group position={[0.42, 3.05, 0]}>{K(0.2, 0.25, "#2b2b30", [0, 0.1, 0], 10)}{LE(0.11, k.noite ? "#ffd890" : "#f4f2e8", [0, -0.03, 0], k.noite ? 3 : 1)}</group>{k.noite && k.modo !== "recorte" && <pointLight position={[0.42, 2.8, 0.2]} intensity={k.modo === "rico" ? 7 : 3} distance={8} decay={1.6} color="#ffc878" />}</>,
  // ---------- deserto
  piramide: (o) => { const s = o.s ?? 10; return <group scale={s}><Solido geo={<coneGeometry args={[0.75, 0.95, 4, 1]} />} cor="#cf9f5c" pos={[0, 0.475, 0]} rot={[0, Math.PI / 4, 0]} />{[0.2, 0.4, 0.6].map((y) => <mesh key={y} position={[0, y * 0.95, 0]} rotation={[0, Math.PI / 4, 0]}><cylinderGeometry args={[0.75 * (1 - y) + 0.002, 0.75 * (1 - y) + 0.002, 0.004, 4]} /><meshStandardMaterial color="#c8a060" roughness={1} /></mesh>)}</group>; },
  esfinge: () => <group scale={1.4}>{B(4, 1.2, 1.6, "#c99a58", [0, 0.6, 0])}{B(1.4, 1.8, 1.5, "#c99a58", [1.6, 1.4, 0])}{B(1.0, 1.1, 1.2, "#d0a868", [2.0, 2.4, 0])}{B(0.7, 1.4, 1.6, "#c8a060", [1.8, 2.5, 0])}{B(1.6, 0.4, 0.4, "#c99a58", [2.6, 0.2, 0.5])}{B(1.6, 0.4, 0.4, "#c99a58", [2.6, 0.2, -0.5])}</group>,
  obelisco: () => <>{B(0.9, 5.4, 0.9, "#c49a5c", [0, 2.7, 0])}{K(0.64, 0.7, "#e8c888", [0, 5.75, 0], 4, [0, Math.PI / 4, 0])}{B(1.6, 0.4, 1.6, "#c8a060", [0, 0.2, 0])}</>,
  duna: (o) => <group scale={o.s ?? 1}><Solido geo={<sphereGeometry args={[6, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />} cor="#e2b06e" pos={[0, -0.6, 0]} esc={[1.6, 0.35, 1]} /></group>,
  palmeira: (o) => <group scale={(o.s ?? 1) * 1.6}><Palmeira /></group>,
  camelo: () => <group scale={1.2}>{E(0.5, "#c8945a", [0, 1.3, 0], [1.5, 0.8, 0.8])}{E(0.3, "#c8945a", [0, 1.75, 0])}{C(0.1, 0.12, 0.9, "#c8945a", [0.8, 1.6, 0], 8, [0, 0, -0.5])}{E(0.18, "#c8945a", [1.05, 2.05, 0], [1.4, 0.9, 0.9])}{[[-0.45, -0.2], [-0.45, 0.2], [0.45, -0.2], [0.45, 0.2]].map(([x, z], i) => <React.Fragment key={i}>{C(0.06, 0.07, 1.1, "#b8844a", [x, 0.55, z], 8)}</React.Fragment>)}</group>,
  blocoPedra: () => B(1.0, 0.7, 0.8, "#d0a868", [0, 0.35, 0]),
  // ---------- vulcão
  vulcao: (_o, k) => <group>{<Solido geo={<cylinderGeometry args={[4, 26, 20, 18, 1, true]} />} cor="#3a2e2a" pos={[0, 10, 0]} />}<mesh position={[0, 19.6, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[4, 18]} /><meshBasicMaterial color={new THREE.Color("#ff5a1a").multiplyScalar(2 + 0.4 * Math.sin(k.t * 2))} toneMapped={false} /></mesh>{[0, 1, 2].map((i) => <mesh key={i} position={[Math.cos(i * 2.1) * 3.2, 14 - i * 2, Math.sin(i * 2.1) * 3 + 2.2]} rotation={[0.3, i * 2.1, 0.1]}><boxGeometry args={[0.9, 9 - i * 2, 0.3]} /><meshBasicMaterial color={new THREE.Color("#ff6a1a").multiplyScalar(1.8)} toneMapped={false} /></mesh>)}{k.modo !== "recorte" && <pointLight position={[0, 24, 6]} intensity={k.modo === "rico" ? 300 : 120} distance={70} decay={1.4} color="#ff6a2a" />}</group>,
  lavaRio: (o, k) => <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[o.w ?? 2, o.d ?? 14]} /><meshBasicMaterial color={new THREE.Color("#ff5a14").multiplyScalar(1.4 + 0.25 * Math.sin(k.t * 2.4 + (o.w ?? 2)))} toneMapped={false} /></mesh>,
  fumaca: (_o, k) => <group position={[0, 21, 0]}>{Array.from({ length: 9 }, (_, i) => { const f = (k.t * 0.08 + i / 9) % 1; return <mesh key={i} position={[Math.sin(i * 2.3) * 2 + f * 6, f * 22, Math.cos(i * 1.7) * 2]} scale={2 + f * 7}><sphereGeometry args={[1, 12, 10]} /><meshStandardMaterial color="#5a4a48" transparent opacity={0.55 * (1 - f)} depthWrite={false} roughness={1} /></mesh>; })}</group>,
  arvoreSeca: (o) => <group scale={o.s ?? 1}>{C(0.12, 0.2, 2.6, "#3a2e28", [0, 1.3, 0], 7)}{C(0.05, 0.09, 1.4, "#3a2e28", [0.4, 2.4, 0], 6, [0, 0, -0.7])}{C(0.04, 0.08, 1.2, "#3a2e28", [-0.35, 2.6, 0.1], 6, [0.2, 0, 0.8])}{C(0.03, 0.05, 0.8, "#3a2e28", [0.1, 3.0, -0.2], 6, [-0.5, 0, -0.2])}</group>,
  // ---------- polo
  iglu: () => <><Solido geo={<sphereGeometry args={[1.8, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />} cor="#eef4fa" pos={[0, 0, 0]} />{[0.45, 0.9, 1.3].map((y) => <mesh key={y} position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]}><torusGeometry args={[Math.sqrt(1.8 * 1.8 - y * y) + 0.005, 0.015, 4, 40]} /><meshStandardMaterial color="#c8d8e6" /></mesh>)}<Solido geo={<cylinderGeometry args={[0.6, 0.6, 1.2, 16, 1, false, 0, Math.PI]} />} cor="#e2ecf6" pos={[0, 0.3, 1.6]} rot={[Math.PI / 2, Math.PI / 2, 0]} />{B(0.8, 0.9, 0.1, "#2a3a4a", [0, 0.45, 2.21])}</>,
  blocoGelo: (o) => <group scale={o.s ?? 1}><mesh position={[0, 0.6, 0]} castShadow receiveShadow><boxGeometry args={[1.4, 1.2, 1.2]} /><meshStandardMaterial color="#bfe6f6" roughness={0.15} transparent opacity={0.85} /></mesh></group>,
  pinguim: (o) => <group scale={o.s ?? 1}>{E(0.36, "#1e2330", [0, 0.55, 0], [1, 1.5, 0.9])}{E(0.28, "#f4f6f8", [0, 0.5, 0.12], [1, 1.4, 0.7])}{E(0.22, "#1e2330", [0, 1.12, 0])}{E(0.05, "#ffffff", [-0.08, 1.16, 0.18])}{E(0.05, "#ffffff", [0.08, 1.16, 0.18])}{K(0.06, 0.16, "#f0a030", [0, 1.08, 0.26], 6, [Math.PI / 2, 0, 0])}{E(0.1, "#f0a030", [-0.12, 0.04, 0.1], [1, 0.4, 1.4])}{E(0.1, "#f0a030", [0.12, 0.04, 0.1], [1, 0.4, 1.4])}{B(0.08, 0.5, 0.2, "#1e2330", [-0.36, 0.6, 0], [0, 0, 0.3])}{B(0.08, 0.5, 0.2, "#1e2330", [0.36, 0.6, 0], [0, 0, -0.3])}</group>,
  icebergue: (o, k) => <group scale={o.s ?? 1} position={[0, Math.sin(k.t * 0.5 + (o.s ?? 1)) * 0.1, 0]}>{D(2.4, "#eaf6fc", [0, 0.8, 0], [1.4, 1, 1.1])}{D(1.6, "#d4ecf8", [1.6, 1.6, 0.4], [1, 1.4, 1])}</group>,
  montanhaGelo: (o) => <group scale={o.s ?? 1}>{K(6, 9, "#dce8f2", [0, 4.5, 0], 7)}{K(2.6, 3, "#ffffff", [0, 7.6, 0], 7)}</group>,
  placaGelo: (o) => <group scale={o.s ?? 1}><Solido geo={<cylinderGeometry args={[1.6, 1.8, 0.3, 7]} />} cor="#f2f8fc" pos={[0, 0.05, 0]} /></group>,
  // ---------- selva
  samambaia: (o) => <group scale={o.s ?? 1}>{Array.from({ length: 7 }, (_, i) => <React.Fragment key={i}>{K(0.16, 1.4, i % 2 ? "#3f9a3a" : "#4fb04a", [Math.cos(i * 0.9) * 0.35, 0.55, Math.sin(i * 0.9) * 0.35], 4, [Math.sin(i * 0.9) * 0.9, 0, -Math.cos(i * 0.9) * 0.9])}</React.Fragment>)}</group>,
  cipo: (o, k) => <group scale={o.s ?? 1} rotation={[0, 0, Math.sin(k.t * 0.8 + (o.s ?? 1)) * 0.03]}>{Array.from({ length: 5 }, (_, i) => <React.Fragment key={i}>{C(0.03, 0.03, 1.4, "#3a6a2a", [Math.sin(i * 0.7) * 0.15, 6.3 - i * 1.3, 0], 5, [0, 0, Math.sin(i) * 0.15])}{E(0.12, "#4fa040", [Math.sin(i * 0.7) * 0.15 + 0.1, 6 - i * 1.3, 0.05], [1, 0.5, 0.6])}</React.Fragment>)}</group>,
  florTropical: (o) => <>{C(0.03, 0.03, 0.8, "#3a7a2a", [0, 0.4, 0], 5)}{K(0.2, 0.5, "#4fa040", [0.2, 0.4, 0], 4, [0, 0, -0.9])}{Array.from({ length: 5 }, (_, i) => <React.Fragment key={i}>{E(0.12, o.cor ?? "#ff3a6a", [Math.cos(i * 1.256) * 0.13, 0.85, Math.sin(i * 1.256) * 0.13], [1, 0.4, 0.7])}</React.Fragment>)}{E(0.06, "#ffd23f", [0, 0.88, 0])}</>,
  rio: (o, k) => <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[o.w ?? 40, o.d ?? 4]} /><meshStandardMaterial color={k.modo === "papel" ? "#7fb8d8" : "#3a8aa8"} roughness={0.08} metalness={0.1} /></mesh>,
  papagaio: (o, k) => <group position={[Math.sin(k.t * 0.6) * 0.2, (o.y ?? 3), 0]}>{E(0.16, "#e8302a", [0, 0, 0], [0.8, 1.3, 0.8])}{E(0.1, "#e8302a", [0, 0.22, 0.04])}{K(0.04, 0.1, "#f0e0a0", [0, 0.2, 0.15], 6, [Math.PI / 2, 0, 0])}{B(0.06, 0.28, 0.14, "#2f6fd6", [-0.14, -0.02, 0], [0, 0, 0.3])}{B(0.06, 0.28, 0.14, "#2f6fd6", [0.14, -0.02, 0], [0, 0, -0.3])}{B(0.08, 0.32, 0.04, "#ffd23f", [0, -0.3, -0.08], [0.4, 0, 0])}</group>,
  cogumelo: () => <>{C(0.06, 0.08, 0.3, "#f4ecd8", [0, 0.15, 0])}<Solido geo={<sphereGeometry args={[0.2, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />} cor="#d8402a" pos={[0, 0.28, 0]} /></>,
  tronco: () => C(0.35, 0.35, 3.2, "#6a4a30", [0, 0.35, 0], 12, [0, 0, Math.PI / 2]),
  // ---------- cemitério
  lapide: (o) => o.cor2 === "cruz" ? <>{B(0.16, 1.3, 0.16, "#9aa0a8", [0, 0.65, 0])}{B(0.7, 0.16, 0.16, "#9aa0a8", [0, 0.95, 0])}{B(0.6, 0.1, 0.5, "#7a8088", [0, 0.05, 0])}</> : <>{B(0.8, 1.0, 0.18, "#a8aeb6", [0, 0.5, 0])}<Solido geo={<cylinderGeometry args={[0.4, 0.4, 0.18, 18, 1, false, 0, Math.PI]} />} cor="#a8aeb6" pos={[0, 1.0, 0]} rot={[Math.PI / 2, Math.PI / 2, 0]} />{B(0.4, 0.05, 0.02, "#6a7078", [0, 0.8, 0.1])}{B(0.3, 0.05, 0.02, "#6a7078", [0, 0.65, 0.1])}{B(0.9, 0.08, 1.4, "#5a6a4c", [0, 0.04, 0.6])}</>,
  mausoleu: () => <>{B(4, 3.4, 3, "#a8aeb6", [0, 1.7, 0])}{K(3.0, 1.4, "#8a9098", [0, 4.1, 0], 4, [0, Math.PI / 4, 0])}{[-1.4, -0.5, 0.5, 1.4].map((x) => <React.Fragment key={x}>{C(0.16, 0.18, 3.0, "#c8ccd2", [x, 1.6, 1.6], 10)}</React.Fragment>)}{B(1.2, 2.0, 0.06, "#2a2e36", [0, 1.0, 1.52])}{B(4.4, 0.3, 3.6, "#8a9098", [0, 0.15, 0.2])}</>,
  cercaFerro: (o) => <>{Array.from({ length: Math.round((o.w ?? 24) / 0.35) }, (_, i) => <React.Fragment key={i}>{C(0.025, 0.025, 1.6, "#22252c", [-(o.w ?? 24) / 2 + i * 0.35, 0.8, 0], 5)}{K(0.05, 0.14, "#22252c", [-(o.w ?? 24) / 2 + i * 0.35, 1.66, 0], 4)}</React.Fragment>)}{B(o.w ?? 24, 0.05, 0.05, "#22252c", [0, 1.35, 0])}{B(o.w ?? 24, 0.05, 0.05, "#22252c", [0, 0.25, 0])}</>,
  corvo: (o, k) => <group position={[0.6, (o.y ?? 3), 0]} rotation={[0, Math.sin(k.t * 0.7) * 0.6, 0]}>{E(0.14, "#16161c", [0, 0, 0], [1.4, 1, 1])}{E(0.09, "#16161c", [0.16, 0.1, 0])}{K(0.03, 0.1, "#3a3a40", [0.28, 0.1, 0], 5, [0, 0, -Math.PI / 2])}</group>,
  lua: () => <>{LE(5, "#fff4d8", [0, 30, 0], 1.6)}{<mesh position={[0, 30, 0]}><sphereGeometry args={[7, 20, 14]} /><meshBasicMaterial color="#c9d6ff" transparent opacity={0.12} /></mesh>}</>,
};

/** Lista de tipos de peça que o montador conhece (para conferir as receitas). */
export const TIPOS_PECA = Object.keys(PECAS);

// ---------------------------------------------------------------- chão e sala
let azulejoTx: THREE.CanvasTexture | null = null;
function texAzulejo() {
  if (azulejoTx) return azulejoTx;
  const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d")!;
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, 256, 256);
  g.fillStyle = "#d8d8d8"; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) g.fillRect(i * 128, j * 128, 128, 128);
  g.strokeStyle = "#b8b8b8"; g.lineWidth = 6; for (let i = 0; i <= 2; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 256); g.stroke(); g.beginPath(); g.moveTo(0, i * 128); g.lineTo(256, i * 128); g.stroke(); }
  azulejoTx = new THREE.CanvasTexture(c); azulejoTx.colorSpace = THREE.SRGBColorSpace; azulejoTx.wrapS = azulejoTx.wrapT = THREE.RepeatWrapping; return azulejoTx;
}
const TEX_RICA: Partial<Record<TexPiso, TipoTex>> = { tabua: "tabua", pedra: "pedra", rocha: "rocha", paralelepipedo: "paralelepipedo", terra: "terra", grama: "grama", areia: "areia", neve: "neve", asfalto: "asfalto", concreto: "reboco", carpete: "reboco" };

const PINTADO: Partial<Record<TexPiso, "grama" | "areia" | "neve" | "pedra">> = { grama: "grama", terra: "grama", areia: "areia", neve: "neve" };
const Piso: React.FC<{ tex: TexPiso; cor: string; cor2?: string; w: number; d: number; pos: V3; modo: Modo; repete?: number }> = ({ tex, cor, cor2, w, d, pos, modo, repete = 1 }) => {
  const pint = modo === "rico" && PINTADO[tex];
  const mat = useMemo(() => {
    if (modo === "papel" || modo === "recorte") return { map: undefined as THREE.Texture | undefined };
    if (pint) { // o mesmo chão pintado do mundo rico (arvoreCartoon.tsx) com relevo da textura rica
      const m = chaoPintado(cor, cor2 || misturar(cor, "#000000", 0.12), pint).clone(); m.repeat.set(w / 5.5, d / 5.5); m.needsUpdate = true;
      const rel = texturaRica(TEX_RICA[tex]!, "#ffffff", [w / 3.3, d / 3.3], pint === "grama" ? 1.3 : 0.55, 512);
      return { map: m, normalMap: rel.normalMap, roughnessMap: rel.roughnessMap };
    }
    if (tex === "azulejo") { const t = texAzulejo().clone(); t.repeat.set(w / 1.2, d / 1.2); t.needsUpdate = true; return { map: t }; }
    const tipo = TEX_RICA[tex]; if (!tipo) return { map: undefined };
    const k = texturaRica(tipo, "#ffffff", [(w / 4) * repete, (d / 4) * repete], 1.2, modo === "rico" ? 512 : 256);
    return modo === "rico" ? k : { map: k.map };
  }, [tex, w, d, modo, repete, pint, cor, cor2]);
  return <mesh rotation={[-Math.PI / 2, 0, 0]} position={pos} receiveShadow><planeGeometry args={[w, d]} /><meshStandardMaterial color={pint ? "#ffffff" : cor} {...mat} roughness={tex === "azulejo" ? 0.35 : 0.92} envMapIntensity={0.6} /></mesh>;
};

const Sala: React.FC<{ r: Receita; modo: Modo; noite: boolean; t: number }> = ({ r, modo, noite }) => {
  const s = r.sala!; const alt = modo === "rico" || modo === "papel" ? (s.altura ?? 3.6) : Math.max(6.5, s.altura ?? 3.6);
  const Z0 = -5.5, Z1 = 12.5, X = 6, comp = Z1 - Z0;
  const parede = useMemo(() => (modo === "rico" ? texturaRica("reboco", "#ffffff", [5, 2], 0.5, 256) : null), [modo]);
  const pm = (cor: string) => <meshStandardMaterial color={cor} {...(parede || {})} roughness={0.9} />;
  const teto = modo === "rico" && !s.semTeto;
  return <>
    <Piso tex={s.piso} cor={s.corPiso} w={X * 2} d={comp} pos={[0, 0, (Z0 + Z1) / 2]} modo={modo} />
    {/* parede do fundo e laterais (a da frente só no 3D, para os contraplanos) */}
    {!s.semTeto && <>
      <mesh position={[0, alt / 2, Z0]} receiveShadow>{<planeGeometry args={[X * 2, alt]} />}{pm(s.parede)}</mesh>
      {[-1, 1].map((l) => <mesh key={l} position={[l * X, alt / 2, (Z0 + Z1) / 2]} rotation={[0, -l * Math.PI / 2, 0]} receiveShadow><planeGeometry args={[comp, alt]} />{pm(misturar(s.parede, "#000000", 0.06))}</mesh>)}
      {modo === "rico" && <mesh position={[0, alt / 2, Z1]} rotation={[0, Math.PI, 0]}><planeGeometry args={[X * 2, alt]} />{pm(s.parede)}</mesh>}
      {s.parede2 && <>
        <mesh position={[0, 0.5, Z0 + 0.01]}><planeGeometry args={[X * 2, 1.0]} /><meshStandardMaterial color={s.parede2} roughness={0.7} /></mesh>
        {[-1, 1].map((l) => <mesh key={l} position={[l * (X - 0.01), 0.5, (Z0 + Z1) / 2]} rotation={[0, -l * Math.PI / 2, 0]}><planeGeometry args={[comp, 1.0]} /><meshStandardMaterial color={s.parede2} roughness={0.7} /></mesh>)}
        <mesh position={[0, 1.02, Z0 + 0.03]}><boxGeometry args={[X * 2, 0.05, 0.05]} /><meshStandardMaterial color={s.rodape || "#ffffff"} /></mesh>
      </>}
      {/* rodapé */}
      <mesh position={[0, 0.06, Z0 + 0.03]}><boxGeometry args={[X * 2, 0.12, 0.05]} /><meshStandardMaterial color={s.rodape || "#f4f0e6"} /></mesh>
    </>}
    {teto && <mesh position={[0, alt, (Z0 + Z1) / 2]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[X * 2, comp]} /><meshStandardMaterial color={s.teto} emissive={s.teto} emissiveIntensity={s.escuro ? 0.05 : 0.38} roughness={0.95} /></mesh>}
    {(s.janelas || []).map((x, i) => <group key={i} position={[x, 1.9, Z0 + 0.04]}>
      <mesh><boxGeometry args={[2.0, 1.7, 0.08]} /><meshStandardMaterial color="#f4f2ee" /></mesh>
      <mesh position={[0, 0, 0.045]}><planeGeometry args={[1.8, 1.5]} /><meshBasicMaterial color={new THREE.Color(noite ? "#24305a" : "#cfe8ff").multiplyScalar(noite ? 0.8 : 1.25)} toneMapped={false} /></mesh>
      <mesh position={[0, 0, 0.06]}><boxGeometry args={[0.05, 1.5, 0.03]} /><meshStandardMaterial color="#f4f2ee" /></mesh>
      <mesh position={[0, 0, 0.06]}><boxGeometry args={[1.8, 0.05, 0.03]} /><meshStandardMaterial color="#f4f2ee" /></mesh>
    </group>)}
  </>;
};

// ---------------------------------------------------------------- luzes e céu
const LuzesSala: React.FC<{ r: Receita; modo: Modo; noite: boolean }> = ({ r, modo, noite }) => {
  const s = r.sala!; const luz = s.luz || "#fff1dc"; const esc = s.escuro ? (modo === "rico" ? 0.45 : 0.85) : 1; const alt = s.altura ?? 3.6;
  const f = modo === "rico" ? 1 : 1.25;
  return <>
    <hemisphereLight args={["#f2f4ff", misturar(s.corPiso, "#000000", 0.3), (s.escuro ? (modo === "rico" ? 0.25 : 0.6) : 0.55) * f]} />
    <ambientLight intensity={(s.escuro ? 0.08 : 0.18) * f} color={luz} />
    <directionalLight position={[2.5, alt + 3, 6]} intensity={1.1 * esc * f} color={luz} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={8} shadow-camera-bottom={-8} shadow-bias={-0.0004} shadow-normalBias={0.02} />
    {[-3, 3].flatMap((x) => [-2.5, 4.5].map((z) => <pointLight key={x + "|" + z} position={[x, alt - 0.4, z]} intensity={(noite ? 1.3 : 1.0) * esc * (modo === "rico" ? 1.4 : 1)} distance={9} decay={1.6} color={luz} />))}
  </>;
};

const CeuNoite: React.FC<{ amb: Receita["amb"] }> = ({ amb }) => {
  const pts = useMemo(() => { const r = aleatorio(17); return Array.from({ length: 140 }, () => [(r() - 0.5) * 120, 8 + r() * 40, -30 - r() * 40] as V3); }, []);
  return <>
    <Ceu3D alto={amb.ceu[0]} horizonte={amb.neblina} sol={[-0.3, 0.3, -1]} />
    {pts.map((p, i) => <mesh key={i} position={p}><sphereGeometry args={[0.08 + (i % 3) * 0.04, 6, 6]} /><meshBasicMaterial color="#ffffff" /></mesh>)}
    <group position={[-16, 20, -55]}><mesh><sphereGeometry args={[2.6, 24, 18]} /><meshBasicMaterial color={new THREE.Color("#fff6d8").multiplyScalar(1.6)} toneMapped={false} /></mesh></group>
  </>;
};

/** Partículas do clima (cinza, poeira, neve): pontinhos que descem/flutuam devagar. */
const Clima: React.FC<{ tipo: Receita["clima"]; t: number; noite: boolean; est: EstacaoArvore }> = ({ tipo, t, noite, est }) => {
  const cfg = tipo === "neve" ? { n: 170, cor: "#ffffff", v: 0.55, r: 0.03 } : tipo === "cinza" ? { n: 140, cor: "#6a5e5a", v: 0.25, r: 0.035 } : tipo === "poeira" ? { n: 70, cor: "#fff0c8", v: 0.05, r: 0.02 } : tipo === "folhas" && est === "outono" ? { n: 50, cor: "#d4742b", v: 0.4, r: 0.05 } : null;
  const pts = useMemo(() => { const r = aleatorio(23); return Array.from({ length: 200 }, () => [(r() - 0.5) * 16, r() * 7, -8 + r() * 12, 0.6 + r() * 0.8, r() * 6]); }, []);
  if (tipo === "vagalumes") return noite ? <Vagalumes t={t} /> : null;
  if (!cfg) return null;
  return <group>{pts.slice(0, cfg.n).map(([x, y0, z, v, f], i) => {
    const y = tipo === "poeira" ? y0 * 0.5 + 0.4 + Math.sin(t * 0.4 + f) * 0.3 : 7 - ((7 - y0 + t * v * cfg.v * 2) % 7.2);
    return <mesh key={i} position={[x + Math.sin(t * 0.9 + f) * 0.2, y, z]}><sphereGeometry args={[cfg.r * (1 + (i % 3) * 0.4), 6, 5]} /><meshBasicMaterial color={cfg.cor} transparent={tipo === "poeira"} opacity={tipo === "poeira" ? 0.6 : 1} /></mesh>;
  })}</group>;
};

// ---------------------------------------------------------------- o mundo inteiro
export type PropsReceita = { lugar: string; modo: Modo; tecnica: string; hora?: string; est?: string; t: number; luzes?: boolean };

/** Desenha um lugar-receita. `luzes=false` quando a técnica já acende as dela (recorte). */
export const MundoReceita: React.FC<PropsReceita> = ({ lugar, modo, tecnica, hora: hora0 = "dia", est: est0 = "verao", t, luzes = true }) => {
  const r = RECEITAS[lugar];
  const { scene } = useThree();
  if (!r) return null;
  const hora = r.hora || hora0;
  const est = (["primavera", "verao", "outono", "inverno"].includes(est0) ? est0 : "verao") as EstacaoArvore;
  const noite = hora === "noite";
  const k: Ctx = { t, noite: noite || hora === "anoitecer", modo, est };
  const interior = !!r.sala;
  // chão do exterior conforme a estação (grama vira neve no inverno, ocre no outono)
  const neve = !interior && est === "inverno" && !!r.terreno?.grama;
  const corChao = !r.terreno ? "#888" : neve ? "#eef3f8" : est === "outono" && r.terreno.grama ? misturar(r.terreno.cor, "#c9a24a", 0.4) : r.terreno.cor;
  const sol = solDe(hora, lugar);
  const ceuReal = modo === "rico" && !interior && !sol.noite && !r.ceuProprio;
  // neblina: depois do céu (o céu físico põe a dele)
  const neb = r.neblina || (interior ? [18, 50] : [30, 140]);
  const fundoSala = interior ? (r.sala!.escuro ? r.amb.ceu[0] : r.sala!.parede) : null;
  return <>
    {luzes && (interior ? <>
      <color attach="background" args={[fundoSala!]} />
      <LuzesSala r={r} modo={modo} noite={noite} />
    </> : ceuReal ? <>
      <CeuFisico sol={sol} t={t} nuvens={lugar === "piramides" ? 0.15 : lugar === "vulcao" ? 0.7 : 0.45} />
      <LuzesReais sol={sol} chao={corChao} />
    </> : <>
      {modo !== "papel" && (noite ? <CeuNoite amb={r.amb} /> : <Ceu3D alto={r.amb.ceu[0]} horizonte={r.amb.neblina} />)}
      <hemisphereLight args={[noite ? "#3a4a8a" : r.amb.ceu[1], misturar(corChao, "#000000", 0.3), noite ? 0.4 : 0.85]} />
      <ambientLight intensity={noite ? 0.12 : 0.25} />
      <directionalLight position={noite ? [-5, 10, 4] : [5, 9, 6]} intensity={(noite ? 0.7 : r.amb.sol * 1.6)} color={noite ? "#a8b8ff" : r.amb.luz} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-16} shadow-camera-right={16} shadow-camera-top={16} shadow-camera-bottom={-16} shadow-bias={-0.0004} shadow-normalBias={0.02} />
    </>)}
    <Neblina cor={interior ? (fundoSala as string) : ceuReal ? null : r.amb.neblina} perto={neb[0]} longe={neb[1]} forcar={!!r.neblina} cena={scene} papel={modo === "papel"} />
    {interior ? <Sala r={r} modo={modo} noite={noite} t={t} /> : <>
      <Piso tex={neve ? "neve" : r.terreno!.tex} cor={corChao} cor2={neve ? "#dfe7f0" : r.terreno!.cor2} w={modo === "papel" ? 40 : 200} d={modo === "papel" ? 34 : 200} pos={[0, 0, modo === "papel" ? -8 : -20]} modo={modo} repete={1.5} />
      {r.agua && <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, r.agua.z0 - 60]} receiveShadow><planeGeometry args={[220, 120]} /><meshStandardMaterial color={r.agua.cor} roughness={0.12} metalness={0.15} /></mesh>}
    </>}
    {r.pecas.map(([tipo, x, z, o = {}], i) => {
      const fab = PECAS[tipo]; if (!fab) return null;
      if (modo === "papel" && ["tetoRocha", "estalactite", "cobertura", "bambolina"].includes(tipo)) return null; // a câmera do papel olha de cima: teto tapa a maquete
      if (modo === "papel" && (z < -26 || Math.abs(x) > 22) && !["piramide", "vulcao", "fumaca", "montanhaGelo", "icebergue", "lua", "farol", "navioCarga"].includes(tipo)) return null; // a maquete do papel é menor (o fundo grande fica)
      const semPos = ["luminaria", "luminariaTubo", "spot", "holofote", "tocha", "quadro", "relogio", "brasao", "estrelasParede", "quadroBranco", "neon", "lousa", "cartaz", "janelaAlta", "papagaio", "corvo", "prateleira", "panelas"].includes(tipo);
      const y = semPos && tipo !== "prateleira" && tipo !== "panelas" ? 0 : (o.y ?? 0);
      const altTeto = r.sala?.altura ?? 3.6;
      const oo = (tipo === "luminaria" || tipo === "luminariaTubo" || tipo === "spot") && o.y == null ? { ...o, y: altTeto } : o;
      return <G key={i} p={[x, y, z]} g={o.g ?? 0} s={["palmeira", "pedestal", "lapide", "rocha", "caixas", "cristal", "estalactite", "estalagmite", "samambaia", "cipo", "piramide", "morro", "duna", "icebergue", "montanhaGelo", "placaGelo", "blocoGelo", "pinguim", "planta", "globo", "arvoreSeca"].includes(tipo) ? 1 : (o.s ?? 1)}>{fab(oo, k)}</G>;
    })}
    {r.arvores && <BosqueGLB especies={r.arvores.esp} n={modo === "papel" ? Math.ceil(r.arvores.n * 0.6) : r.arvores.n} z={modo === "papel" ? [Math.max(-18, r.arvores.z[0]), r.arvores.z[1]] : r.arvores.z} x={modo === "papel" ? Math.min(12, r.arvores.x) : r.arvores.x} alt={r.arvores.alt} t={t} est={est} estilo={estiloArvoreDa(tecnica)} semente={lugar.length} livre={(px, pz) => !r.pecas.some(([tp, x, z]) => !["poste", "banco", "lixeira", "caminho", "lago", "rio"].includes(tp) && Math.hypot(px - x, pz - z) < (["celeiro", "casaFazenda", "silo", "chafariz"].includes(tp) ? 5 : 1.8)) && !(r.pecas.some(([tp]) => tp === "lago") && Math.hypot(px - 7, pz + 10) < 6) && !(r.pecas.some(([tp]) => tp === "rio") && Math.abs(pz + 12) < 3.5)} />}
    {modo === "rico" && !interior && r.terreno?.grama && !neve && <VerdeRico lugar={lugar} cor={corChao} est={est} t={t} pecas={r.pecas} />}
    {modo === "rico" && !interior && !k.noite && lugar !== "vulcao" && <SombrasDeNuvem t={t} forca={0.35} />}
    {(r.clima || neve) && <Clima tipo={neve ? "neve" : r.clima} t={t} noite={k.noite} est={est} />}
  </>;
};

/** Mundo rico ao ar livre com grama: moitas e flores do kit cartoon, tufos de capim perto da câmera. */
const VerdeRico: React.FC<{ lugar: string; cor: string; est: EstacaoArvore; t: number; pecas: Receita["pecas"] }> = ({ lugar, cor, est, t, pecas }) => {
  const { moitas, flores, tufos } = useMemo(() => {
    const r = aleatorio(lugar.length * 31 + 7);
    const livre = (x: number, z: number) => !(Math.abs(x) < 2.6 && z > -2.6 && z < 2.6) && !pecas.some(([tp, px, pz]) => Math.hypot(px - x, pz - z) < (["celeiro", "casaFazenda", "silo", "chafariz", "mausoleu", "lago"].includes(tp) ? 4.5 : 1.3)) && !(pecas.some(([tp]) => tp === "caminho") && Math.abs(x) < 2) && !(pecas.some(([tp]) => tp === "rio") && Math.abs(z + 12) < 3);
    const pts = (n: number, xr: number, z0: number, z1: number) => { const l: [number, number][] = []; for (let k = 0; k < n * 8 && l.length < n; k++) { const x = (r() - 0.5) * 2 * xr, z = z0 + r() * (z1 - z0); if (livre(x, z)) l.push([x, z]); } return l; };
    const n = 1400, m = new THREE.InstancedMesh(new THREE.ConeGeometry(0.035, 0.26, 4), new THREE.MeshStandardMaterial({ color: misturar(cor, "#000000", 0.18), roughness: 0.9 }), n); const o = new THREE.Object3D();
    pts(n, 9, -9, 7).forEach(([x, z], i) => { o.position.set(x, 0.1, z); o.rotation.set((r() - 0.5) * 0.4, r() * 3, (r() - 0.5) * 0.4); o.scale.setScalar(0.6 + r() * 0.9); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
    m.receiveShadow = true;
    return { moitas: pts(10, 10, -12, 5), flores: pts(34, 8, -8, 5), tufos: m };
  }, [lugar, cor, pecas]);
  const corMoita = est === "outono" ? "#b8742f" : lugar === "cemiterio" ? "#4a6a40" : "#58b63e";
  return <>
    <primitive object={tufos} />
    {moitas.map(([x, z], i) => <group key={i} position={[x, 0, z]} scale={1.1 + (i % 3) * 0.25}><ArbustoFolhas cor={corMoita} semente={i + 3} flor={est === "primavera" ? "#ff8fb1" : undefined} /></group>)}
    {lugar !== "cemiterio" && flores.map(([x, z], i) => <group key={i} position={[x, 0, z]} scale={1.6}><FlorCartoon cor={["#ff6fa5", "#ffd23f", "#ffffff", "#c77dff", "#ff9f43"][i % 5]} t={t} x={x} /></group>)}
  </>;
};

/** Neblina da receita (cada técnica põe a sua; aqui sobrepõe quando a receita pede ou quando não há céu físico). */
const Neblina: React.FC<{ cor: string | null; perto: number; longe: number; forcar: boolean; cena: THREE.Scene; papel: boolean }> = ({ cor, perto, longe, forcar, cena, papel }) => {
  if (papel) { cena.fog = null; return null; }
  if (cor) cena.fog = new THREE.Fog(cor, perto, longe);
  else if (forcar && cena.fog) { (cena.fog as THREE.Fog).near = perto; (cena.fog as THREE.Fog).far = longe; }
  return null;
};

/** A receita existe? */
export const temReceita = (lugar?: string) => !!(lugar && RECEITAS[lugar]);
