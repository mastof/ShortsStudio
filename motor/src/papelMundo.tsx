// Papercraft v3: o mundo construído com a biblioteca da skill papercraft (papel/, MIT, de Shikhar).
// Cada peça é uma placa de cartolina com espessura, arte impressa (folhas, tábuas, telhas, janelas), linha de
// corte marrom na silhueta, laterais escurecidas, escurecimento de contato na dobra e um tom próprio por folha.
// Luz quente com preenchimento frontal (sombra âmbar, nunca cinza), sombra macia de contato (PCSS), chão impresso
// pálido até as bordas e a lente macro (tilt-shift, grade, vinheta e grão). Bases e plataformas em papelão ondulado.
import React, { useEffect, useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";

import * as kit3 from "./papel/paperkit-3d.js";

import * as kit2 from "./papel/paperkit-2d.js";

import * as campoKit from "./papel/countryside.js";
/* eslint-disable @typescript-eslint/no-explicit-any */
const K: any = kit3, K2: any = kit2, C: any = campoKit;
const { paperTextures, paperMaterial, makeCard, platform, paperLights, enableSoftShadows, PaperPost, PAPER_LIGHT } = K;
const rng = K2.rng;
const { paintFlat } = C;
import { Peca } from "./kit";
import { useCurrentFrame } from "remotion";
import { construirPeca, povoar, paleta, luzDe, type Estacao, type Luz, type Instancia, type TipoPeca } from "./papelCatalogo";
import { misturar } from "./estilos";
import type { Lugar } from "./tipos";
import { temObjetoCat, objetoPapelCat } from "./objetosCatalogo";

type Papel = { sheet: unknown; map: THREE.Texture; normalMap: THREE.Texture };
type Pts = [number, number][];

// escala do mundo: o herói tem ~2 unidades; a skill pede cartão a ~2 % da altura dele e borda a ~1,5 %
const ESP = 0.04, BORDA = 0.03, PX = 150;
const CONTATO = { amount: 0.13, height: 0.28, color: "#4a2a12" };

let papelCache: { gl: THREE.WebGLRenderer; p: Papel } | null = null;
function papelDe(gl: THREE.WebGLRenderer): Papel {
  if (papelCache?.gl === gl) return papelCache.p;
  const p = paperTextures(gl, { color: "#f6efe2", seed: 7, unitsPerTile: 2.2, normalStrength: 2.6 }) as Papel;
  papelCache = { gl, p }; return p;
}

const opc = (papel: Papel, seed: number, paint: unknown, extra: Record<string, unknown> = {}) => ({ paper: papel, thickness: ESP, edgeWidth: BORDA, contact: CONTATO, pxPerUnit: PX, seed, paint, rimLight: [-0.6, 0.8], ...extra });

/** Papelão ondulado: a face de uma plataforma mostra as caneluras do corte (a "borda de papelão"). */
export const pintarPapelao = (cor = "#b98b5a") => (P: { box: { x0: number; x1: number; y0: number; y1: number; w: number; h: number }; fill: (c: string) => void; draw: (fn: (g: CanvasRenderingContext2D) => void) => void; felt?: (k: number) => void }) => {
  P.fill(cor); P.felt?.(0.6);
  P.draw((g) => {
    const { x0, x1, y0, y1, h } = P.box;
    const capa = h * 0.12;
    g.fillStyle = misturar(cor, "#f1dcb8", 0.25); g.fillRect(x0, y1 - capa, x1 - x0, capa); g.fillRect(x0, y0, x1 - x0, capa); // as duas capas lisas
    g.strokeStyle = misturar(cor, "#5a3a1e", 0.45); g.lineWidth = h * 0.045;
    g.beginPath(); const meio0 = y0 + capa, meio1 = y1 - capa, onda = (meio1 - meio0) / 2; // a canelura em onda
    for (let x = x0; x <= x1; x += 0.01) { const y = meio0 + onda + Math.sin((x - x0) / (h * 0.16) * Math.PI) * onda * 0.85; if (x === x0) g.moveTo(x, y); else g.lineTo(x, y); }
    g.stroke();
    g.fillStyle = "rgba(60,35,15,.18)";
    for (let x = x0; x <= x1; x += h * 0.32) g.fillRect(x, meio0, h * 0.02, meio1 - meio0); // sombra entre as caneluras
  });
};

/** Chão impresso por estação: aquarela pálida (mais clara que as peças), tufos, flores, folhas caídas ou neve. */
function chaoImpresso(lugar: Lugar, est: Estacao) {
  const pal = paleta(est, lugar);
  const c = document.createElement("canvas"); c.width = c.height = 2048; const g = c.getContext("2d")!; const r = rng(lugar.length * 7 + est.length * 3);
  const cor = pal.chao;
  g.fillStyle = cor; g.fillRect(0, 0, 2048, 2048);
  for (let i = 0; i < 260; i++) { g.globalAlpha = 0.12 + r() * 0.12; g.fillStyle = r() > 0.5 ? misturar(cor, "#ffffff", 0.3) : pal.chao2; g.beginPath(); g.ellipse(r() * 2048, r() * 2048, 40 + r() * 180, 30 + r() * 110, r() * 3, 0, Math.PI * 2); g.fill(); }
  if (lugar === "cidade") { // calçada de pedra e uma rua
    g.globalAlpha = 0.55; g.fillStyle = misturar(cor, "#8a8070", 0.25); for (let y = 0; y < 2048; y += 80) for (let x = (y / 80) % 2 ? 40 : 0; x < 2048; x += 80) g.fillRect(x + 3, y + 3, 74, 74);
    g.globalAlpha = 0.9; g.fillStyle = "#8c8a86"; g.fillRect(0, 760, 2048, 300); g.fillStyle = "#f3ead6"; for (let x = 0; x < 2048; x += 160) g.fillRect(x, 900, 90, 16);
  } else if (!["mar", "espaco"].includes(lugar)) {
    g.globalAlpha = 0.5; g.strokeStyle = misturar(cor, pal.neve ? "#c9d4e4" : "#d8bf8c", 0.7); g.lineWidth = 120; g.lineCap = "round";
    g.beginPath(); g.moveTo(1024, 2048); g.bezierCurveTo(820, 1500, 1260, 1150, 1050, 600); g.stroke(); // caminho
    const tufo = pal.neve ? "#a9b6c8" : misturar(cor, "#5f7a3a", 0.5);
    for (let i = 0; i < 1600; i++) { g.globalAlpha = pal.neve ? 0.25 : 0.4; g.strokeStyle = tufo; g.lineWidth = 5; const x = r() * 2048, y = r() * 2048; for (let k = -1; k <= 1; k++) { g.beginPath(); g.moveTo(x + k * 6, y); g.lineTo(x + k * 10 + (r() - 0.5) * 8, y - 18 - r() * 16); g.stroke(); } }
    for (let i = 0; i < 420 * pal.floresNoChao; i++) { g.globalAlpha = 0.85; const fx = r() * 2048, fy = r() * 2048, fc = pal.flores[i % pal.flores.length]; for (let k = 0; k < 5; k++) { const a = k * 1.2566; g.fillStyle = fc; g.beginPath(); g.arc(fx + Math.cos(a) * 7, fy + Math.sin(a) * 7, 6, 0, Math.PI * 2); g.fill(); } g.fillStyle = "#e0a63a"; g.beginPath(); g.arc(fx, fy, 4, 0, Math.PI * 2); g.fill(); }
    for (let i = 0; i < 900 * pal.folhasNoChao; i++) { g.globalAlpha = 0.85; g.fillStyle = pal.folhas[i % pal.folhas.length]; const x = r() * 2048, y = r() * 2048; g.beginPath(); g.ellipse(x, y, 9, 5, r() * 3, 0, Math.PI * 2); g.fill(); }
    if (pal.neve) for (let i = 0; i < 300; i++) { g.globalAlpha = 0.5; g.fillStyle = "#ffffff"; g.beginPath(); g.ellipse(r() * 2048, r() * 2048, 30 + r() * 90, 14 + r() * 30, 0, 0, Math.PI * 2); g.fill(); }
  }
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.repeat.set(2.2, 2.2); // a estampa repete (espelhada) no chão grande
  return t;
}

// variações impressas uma vez e reaproveitadas (clone compartilha geometria e materiais)
const pecasCache = new Map<string, THREE.Object3D | null>();
function pecaDe(t: TipoPeca, v: number, est: Estacao, lugar: Lugar, papel: Papel) {
  const k = `${t}|${v}|${est}|${lugar}`;
  if (!pecasCache.has(k)) pecasCache.set(k, construirPeca(t, v, est, lugar, papel));
  const o = pecasCache.get(k); return o ? o.clone() : null;
}

/** Peça com vento: árvores e postes balançam de leve, bichos dão pulinhos (vida no cenário). */
const Viva: React.FC<{ i: Instancia; obj: THREE.Object3D; atraso: number }> = ({ i, obj, atraso }) => {
  const f = useCurrentFrame();
  const bicho = ["raposa", "gato", "pato", "galinha", "ovelha"].includes(i.t);
  const vento = i.balanca ? Math.sin(f / 22 + i.x * 1.7 + i.z) * 0.035 : 0;
  const pulo = bicho ? Math.max(0, Math.sin(f / 9 + i.x * 3)) ** 8 * 0.12 : 0;
  return (
    <Peca x={i.x} y={pulo} z={i.z} escala={i.s} giro={i.g} atraso={atraso}>
      <group rotation={[0, 0, i.incl + vento]}><primitive object={obj} /></group>
    </Peca>
  );
};

export const MundoPapel: React.FC<{ lugar: Lugar; luz: Luz; estacao: Estacao }> = ({ lugar, luz, estacao }) => {
  const { gl, scene } = useThree();
  const papel = papelDe(gl);
  const conf = useMemo(() => luzDe(luz, estacao, lugar), [luz, estacao, lugar]);
  const inst = useMemo(() => povoar(lugar, estacao, 1), [lugar, estacao]);
  const pecas = useMemo(() => inst.map((i) => ({ i, obj: pecaDe(i.t, i.v, estacao, lugar, papel) })).filter((x) => x.obj) as { i: Instancia; obj: THREE.Object3D }[], [inst, estacao, lugar, papel]);
  const chao = useMemo(() => {
    const m = paperMaterial({ map: chaoImpresso(lugar, estacao), normalMap: papel.normalMap, normalScale: 0.35 }) as THREE.Material;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(64, 64), m); mesh.rotation.x = -Math.PI / 2; mesh.position.z = -12; mesh.receiveShadow = true;
    return mesh;
  }, [lugar, estacao, papel]);
  // janelas acesas e postes conforme a luz
  useLayoutEffect(() => { for (const { obj } of pecas) obj.traverse((o) => { const sg = (o as THREE.Object3D & { userData: { setGlow?: (v: number) => void } }).userData.setGlow; if (sg) sg(conf.janelas); }); }, [pecas, conf.janelas]);
  const postes = useMemo(() => pecas.filter(({ i }) => i.t === "poste").slice(0, 6), [pecas]);
  // luz da skill: chave, preenchimento e céu do preset; a sombra vaza a cor do mundo (nunca cinza).
  // useLayoutEffect: a luz entra ANTES do primeiro quadro ser desenhado (com useEffect o 1º quadro de cada tomada saía preto)
  useLayoutEffect(() => {
    scene.environment = null; scene.fog = null;
    PAPER_LIGHT.leak.value.set(conf.leak);
    const l = paperLights(scene, { key: conf.key, keyIntensity: conf.keyIntensity, keyDir: conf.keyDir, fill: conf.fill, fillIntensity: conf.fillIntensity, sky: conf.sky, ground: conf.ground, skyIntensity: conf.skyIntensity, target: new THREE.Vector3(0, 0, -2), distance: 26, shadowExtent: 14, mapSize: 4096 });
    enableSoftShadows(l.key, { softness: 0.26, maxPenumbra: 0.8, sheet: 0.15 });
    return () => { for (const o of [l.key, l.key.target, l.fill, l.fill.target, l.sky]) scene.remove(o); };
  }, [scene, conf]);
  return (
    <>
      <primitive object={chao} />
      {pecas.map(({ i, obj }, k) => <Viva key={k} i={i} obj={obj} atraso={3 + (k % 10) * 2} />)}
      {conf.lampadas > 0 && postes.map(({ i }, k) => <pointLight key={"p" + k} position={[i.x, 1.45 * i.s, i.z + 0.2]} color="#ffb070" intensity={conf.lampadas * 5} distance={3.2} decay={1} />)}
    </>
  );
};

/** Plataforma de papelão ondulado (pedestais das cenas de lista e comparação). */
export function plataformaPapelao(gl: THREE.WebGLRenderer, cor: string, seed: number): THREE.Object3D {
  return platform({ w: 1.2, d: 1.0, h: 0.45, paper: papelDe(gl), seed, thickness: ESP, edgeWidth: BORDA, paints: { face: pintarPapelao("#b98b5a"), deck: paintFlat(cor, "#3a291c"), support: pintarPapelao("#a87b4c") } });
}

/** A lente macro da skill: foco no ponto que importa (o personagem), tilt-shift, grade, vinheta e grão. */
export const LentePapel: React.FC<{ foco: [number, number, number]; aoTint: string }> = ({ foco, aoTint }) => {
  const { gl, scene, camera, size } = useThree();
  const post = useMemo(() => {
    const p = new PaperPost(gl, scene, camera, { focusBand: 0.34, ramp: 0.32, maxBlur: 13, aoRadius: 0.7, aoBias: 0.035, aoTint, vignette: 0.32 });
    p.bandScale = 0.62; // quadro em pé: a faixa nítida é medida na altura de um quadro 16:9
    return p;
  }, [gl, scene, camera, aoTint]);
  useEffect(() => { post.setSize(size.width, size.height); }, [post, size.width, size.height]);
  useEffect(() => () => post.dispose(), [post]);
  post.focus.set(foco[0], foco[1], foco[2]);
  useFrame(() => { post.render(0); }, 1);
  return null;
};

// ---------------------------------------------------------------- objetos-destaque impressos em cartão
const circulo = (cx: number, cy: number, r: number, a0 = 0, a1 = Math.PI * 2, n = 40): Pts => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r] as [number, number]; });
const estrelaPts = (r: number, r2: number, cy: number): Pts => Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r2 : r; return [Math.cos(a) * rr, cy + Math.sin(a) * rr] as [number, number]; });
const coracaoPts = (): Pts => Array.from({ length: 60 }, (_, i) => { const t = (i / 60) * Math.PI * 2; return [0.034 * 16 * Math.pow(Math.sin(t), 3), 0.55 + 0.034 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))] as [number, number]; });

type Desenho = (g: CanvasRenderingContext2D) => void;
const FORMAS_OBJ: Record<string, { pts: () => Pts; cor: string; det?: Desenho }> = {
  estrela: { pts: () => estrelaPts(0.62, 0.27, 0.6), cor: "#f2c14e", det: (g) => { g.fillStyle = "rgba(255,255,255,.35)"; g.beginPath(); g.moveTo(0, 0.6); for (const [x, y] of estrelaPts(0.4, 0.17, 0.6)) g.lineTo(x, y); g.fill(); } },
  coracao: { pts: coracaoPts, cor: "#e0505f", det: (g) => { g.fillStyle = "rgba(255,255,255,.35)"; g.beginPath(); g.ellipse(-0.18, 0.72, 0.1, 0.07, -0.5, 0, Math.PI * 2); g.fill(); } },
  lampada: { pts: () => [[-0.18, 0], [0.18, 0], [0.18, 0.3], ...circulo(0, 0.72, 0.44, -Math.PI / 3, (4 * Math.PI) / 3, 30).slice(1, -1), [-0.18, 0.3]], cor: "#f6e08a", det: (g) => { g.fillStyle = "#9aa3b2"; g.fillRect(-0.18, 0, 0.36, 0.3); g.strokeStyle = "rgba(120,90,40,.6)"; g.lineWidth = 0.03; g.beginPath(); g.moveTo(-0.08, 0.32); g.lineTo(-0.03, 0.62); g.lineTo(0.03, 0.55); g.lineTo(0.08, 0.32); g.stroke(); } },
  moeda: { pts: () => circulo(0, 0.5, 0.5), cor: "#e9b949", det: (g) => { g.strokeStyle = "rgba(140,90,20,.55)"; g.lineWidth = 0.04; g.beginPath(); g.arc(0, 0.5, 0.38, 0, Math.PI * 2); g.stroke(); g.fillStyle = "rgba(140,90,20,.5)"; g.fillRect(-0.05, 0.3, 0.1, 0.4); } },
  bola: { pts: () => circulo(0, 0.5, 0.5), cor: "#e8833a", det: (g) => { g.strokeStyle = "rgba(90,40,10,.5)"; g.lineWidth = 0.035; g.beginPath(); g.moveTo(-0.5, 0.5); g.lineTo(0.5, 0.5); g.moveTo(0, 0); g.lineTo(0, 1); g.stroke(); } },
  relogio: { pts: () => circulo(0, 0.55, 0.55), cor: "#f3ead6", det: (g) => { g.strokeStyle = "#5b4636"; g.lineWidth = 0.05; g.beginPath(); g.arc(0, 0.55, 0.45, 0, Math.PI * 2); g.moveTo(0, 0.55); g.lineTo(0, 0.88); g.moveTo(0, 0.55); g.lineTo(0.2, 0.45); g.stroke(); } },
  livro: { pts: () => [[-0.45, 0], [0.45, 0], [0.45, 1.2], [-0.45, 1.2]], cor: "#b8433b", det: (g) => { g.fillStyle = "#7a2a24"; g.fillRect(-0.45, 0, 0.12, 1.2); g.fillStyle = "#f1e3c4"; g.fillRect(-0.15, 0.75, 0.45, 0.22); } },
  presente: { pts: () => [[-0.45, 0], [0.45, 0], [0.45, 0.8], [0.12, 0.8], ...circulo(0.16, 0.92, 0.14, -Math.PI / 2, Math.PI, 12).slice(1), [0, 0.86], ...circulo(-0.16, 0.92, 0.14, 0, (3 * Math.PI) / 2, 12), [-0.12, 0.8], [-0.45, 0.8]], cor: "#8d6cd6", det: (g) => { g.fillStyle = "#f2c14e"; g.fillRect(-0.07, 0, 0.14, 0.8); g.fillRect(-0.45, 0.38, 0.9, 0.12); } },
  trofeu: { pts: () => [[-0.3, 0], [0.3, 0], [0.3, 0.1], [0.08, 0.2], [0.08, 0.45], [0.3, 0.55], [0.47, 1.05], [-0.47, 1.05], [-0.3, 0.55], [-0.08, 0.45], [-0.08, 0.2], [-0.3, 0.1]], cor: "#e3b341", det: (g) => { g.fillStyle = "#8a5a3b"; g.fillRect(-0.3, 0, 0.6, 0.1); g.fillStyle = "rgba(255,255,255,.3)"; g.fillRect(-0.3, 0.65, 0.12, 0.32); } },
  foguete: { pts: () => [[-0.42, 0], [-0.2, 0.25], [-0.2, 0.9], [0, 1.35], [0.2, 0.9], [0.2, 0.25], [0.42, 0], [0.12, 0.12], [-0.12, 0.12]], cor: "#eae4da", det: (g) => { g.fillStyle = "#d1495b"; g.beginPath(); g.moveTo(-0.2, 0.9); g.lineTo(0, 1.35); g.lineTo(0.2, 0.9); g.fill(); g.fillStyle = "#6fb7dd"; g.beginPath(); g.arc(0, 0.62, 0.1, 0, Math.PI * 2); g.fill(); } },
  chave: { pts: () => [...circulo(0, 0.95, 0.26, -Math.PI / 2 + 0.35, (3 * Math.PI) / 2 - 0.35, 24), [-0.07, 0.6], [-0.07, 0], [0.07, 0], [0.07, 0.12], [0.2, 0.12], [0.2, 0.22], [0.07, 0.22], [0.07, 0.3], [0.17, 0.3], [0.17, 0.4], [0.07, 0.4], [0.07, 0.6]], cor: "#d9a838", det: (g) => { g.fillStyle = "#7a5a2a"; g.beginPath(); g.arc(0, 0.95, 0.1, 0, Math.PI * 2); g.fill(); } },
  planeta: { pts: () => circulo(0, 0.5, 0.5), cor: "#8a72c9", det: (g) => { g.strokeStyle = "#e3b341"; g.lineWidth = 0.07; g.beginPath(); g.ellipse(0, 0.5, 0.48, 0.12, -0.25, 0, Math.PI * 2); g.stroke(); } },
  bandeira: { pts: () => [[-0.03, 0], [0.03, 0], [0.03, 0.9], [0.65, 0.9], [0.65, 1.3], [-0.03, 1.3]], cor: "#e76f51" },
  carro: { pts: () => [[-0.65, 0.1], [0.65, 0.1], [0.65, 0.45], [0.3, 0.48], [0.18, 0.75], [-0.3, 0.75], [-0.42, 0.48], [-0.65, 0.45]], cor: "#d1495b", det: (g) => { g.fillStyle = "#2b2d42"; for (const x of [-0.38, 0.38]) { g.beginPath(); g.arc(x, 0.12, 0.13, 0, Math.PI * 2); g.fill(); } g.fillStyle = "#cfe3ee"; g.fillRect(-0.25, 0.5, 0.18, 0.2); g.fillRect(-0.02, 0.5, 0.18, 0.2); } },
  barco: { pts: () => [[-0.6, 0.25], [-0.42, 0], [0.42, 0], [0.6, 0.25], [0.06, 0.25], [0.06, 1.2], [0.5, 0.35], [0.06, 0.35], [-0.02, 0.35], [-0.02, 0.25]], cor: "#8a5a3b", det: (g) => { g.fillStyle = "#f3ead6"; g.beginPath(); g.moveTo(0.06, 1.2); g.lineTo(0.5, 0.35); g.lineTo(0.06, 0.35); g.fill(); } },
  computador: { pts: () => [[-0.12, 0], [0.12, 0], [0.12, 0.25], [0.6, 0.25], [0.6, 0.95], [-0.6, 0.95], [-0.6, 0.25], [-0.12, 0.25]], cor: "#3d4155", det: (g) => { g.fillStyle = "#79b9dd"; g.fillRect(-0.52, 0.33, 1.04, 0.54); } },
  telefone: { pts: () => [[-0.28, 0], [0.28, 0], [0.28, 1.05], [-0.28, 1.05]], cor: "#3d4155", det: (g) => { g.fillStyle = "#9ad0ea"; g.fillRect(-0.22, 0.1, 0.44, 0.85); } },
  comida: { pts: () => [[-0.55, 0], [0.55, 0], [0.55, 0.2], [0.58, 0.32], ...circulo(0, 0.38, 0.56, 0, Math.PI, 20), [-0.58, 0.32], [-0.55, 0.2]], cor: "#d99a55", det: (g) => { g.fillStyle = "#6b3e26"; g.fillRect(-0.55, 0.14, 1.1, 0.12); g.fillStyle = "#7bc950"; g.fillRect(-0.58, 0.27, 1.16, 0.06); } },
};

const objCache = new Map<string, THREE.Object3D>();
/** Objeto-destaque do papercraft: um cartão impresso (não uma peça de plástico), com borda de corte. */
export function objetoPapel(gl: THREE.WebGLRenderer, qual: string): { obj: THREE.Object3D; alt: number } {
  // objetos descritos por dados (objetosCatalogo.ts): uma peça de cartolina por forma, empilhadas
  if (!(qual in FORMAS_OBJ) && temObjetoCat(qual)) return objetoPapelCat(qual, (pts, cor, seed, holes, esp) => makeCard(pts, opc(papelDe(gl), seed, paintFlat(cor, "#3a291c", { speckle: true, shadeAmt: 0.3 }), { back: "mirror", contact: { amount: 0, height: 0.1 }, pxPerUnit: 260, folds: [], edgeWidth: 0.022, holes, thickness: esp ?? ESP })));
  const chave = qual in FORMAS_OBJ ? qual : "estrela";
  const f = FORMAS_OBJ[chave];
  if (!objCache.has(chave)) {
    const card = makeCard(f.pts(), opc(papelDe(gl), 300 + chave.length * 7, (P: any) => { paintFlat(f.cor, "#3a291c", { speckle: true, shadeAmt: 0.35 })(P); if (f.det) P.draw(f.det); }, { back: "mirror", contact: { amount: 0, height: 0.1 }, pxPerUnit: 260 }));
    objCache.set(chave, card);
  }
  const alt = Math.max(...f.pts().map((p) => p[1]));
  return { obj: objCache.get(chave)!.clone(), alt };
}
