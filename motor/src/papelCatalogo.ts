// Catálogo do papercraft: estações, luzes e dezenas de peças impressas (com variações), mais o "povoador" que enche
// cada lugar em camadas, como as maquetes da referência (florestas cheias, cidades cheias, vida no chão).
// Peças feitas com a biblioteca da skill papercraft (papel/, MIT). Cada tipo tem 3 variações impressas uma vez e
// reaproveitadas por clone (rápido), com tamanho, giro e inclinação próprios por instância.
import * as THREE from "three";
import * as kit3 from "./papel/paperkit-3d.js";
import * as kit2 from "./papel/paperkit-2d.js";
import * as campoKit from "./papel/countryside.js";
import type { Lugar } from "./tipos";

/* eslint-disable @typescript-eslint/no-explicit-any */
const K: any = kit3, K2: any = kit2, C: any = campoKit;
const { makeCard, crossCard } = K;
const forma2D = K2.shape, rng = K2.rng, mix = K2.mix;
const { shape, props, critter, paintTree, paintPine, paintBush, paintRock, paintHill, paintHouse, paintFlat, paintWall, paintWood, paintMushroom, paintCritter } = C;

export type Estacao = "primavera" | "verao" | "outono" | "inverno";
export type Luz = "manha" | "dia" | "tarde" | "anoitecer" | "noite";
type Pts = [number, number][];
type Papel = { sheet: unknown; map: THREE.Texture; normalMap: THREE.Texture };

// ---------------------------------------------------------------- luzes (presets da skill: assets/lights.json)
export type ConfigLuz = { key: string; keyIntensity: number; fill: string; fillIntensity: number; sky: string; ground: string; skyIntensity: number; keyDir: [number, number, number]; leak: string; lampadas: number; janelas: number; aoTint: string };
export function luzDe(luz: Luz, estacao: Estacao, lugar: Lugar): ConfigLuz {
  const neve = estacao === "inverno" || lugar === "montanha";
  const base: Record<Luz, ConfigLuz> = {
    manha: { key: "#ffe6cc", keyIntensity: 2.6, fill: "#c9b9da", fillIntensity: 0.85, sky: "#fff0e6", ground: "#b39a88", skyIntensity: 0.42, keyDir: [-0.85, 0.7, 0.5], leak: "#8c6c88", lampadas: 0, janelas: 0.3, aoTint: "#5a3a4a" },
    dia: neve ? { key: "#fbf0e0", keyIntensity: 2.9, fill: "#a4bbe0", fillIntensity: 0.9, sky: "#eef4ff", ground: "#aab4c8", skyIntensity: 0.45, keyDir: [-0.8, 0.95, 0.55], leak: "#6c84b0", lampadas: 0, janelas: 0.25, aoTint: "#3a4a6a" }
      : lugar === "deserto" || lugar === "praia" ? { key: "#fff0d2", keyIntensity: 3.1, fill: "#d8b0b4", fillIntensity: 0.9, sky: "#fff4e0", ground: "#c0905c", skyIntensity: 0.45, keyDir: [-0.6, 1.1, 0.5], leak: "#8c6470", lampadas: 0, janelas: 0.2, aoTint: "#5a3a2a" }
      : lugar === "cidade" ? { key: "#f6e8d2", keyIntensity: 2.8, fill: "#c9cbd8", fillIntensity: 0.9, sky: "#f4ecdf", ground: "#a8a094", skyIntensity: 0.42, keyDir: [-0.8, 0.95, 0.55], leak: "#8a6040", lampadas: 0, janelas: 0.3, aoTint: "#4a3424" }
      : { key: "#ffdcb2", keyIntensity: 3.0, fill: "#f2dcc2", fillIntensity: 0.95, sky: "#fff0da", ground: "#b39a78", skyIntensity: 0.42, keyDir: [-0.8, 0.95, 0.55], leak: "#a0602c", lampadas: 0, janelas: 0.3, aoTint: "#5a3214" },
    tarde: { key: "#ffc890", keyIntensity: 2.8, fill: "#b9bcd8", fillIntensity: 0.7, sky: "#ffe2c0", ground: "#a08060", skyIntensity: 0.38, keyDir: [-0.95, 0.42, 0.35], leak: "#8f5034", lampadas: 0.3, janelas: 0.6, aoTint: "#5a2a14" },
    anoitecer: { key: "#ffb38a", keyIntensity: 1.7, fill: "#6f63a8", fillIntensity: 0.65, sky: "#c9a0c0", ground: "#5a4a6a", skyIntensity: 0.36, keyDir: [-0.95, 0.3, 0.3], leak: "#6a4a8a", lampadas: 1, janelas: 1.3, aoTint: "#3a2a5a" },
    noite: { key: "#c8d6ff", keyIntensity: 0.95, fill: "#7890d0", fillIntensity: 0.45, sky: "#5a6aa0", ground: "#2a3050", skyIntensity: 0.3, keyDir: [-0.6, 0.9, 0.4], leak: "#26368a", lampadas: 1.4, janelas: 1.6, aoTint: "#1a2050" },
  };
  return base[luz] || base.dia;
}

// ---------------------------------------------------------------- cores por estação
type Paleta = { folhas: string[]; pinho: string; flores: string[]; chao: string; chao2: string; neve: boolean; floresNoChao: number; folhasNoChao: number };
export function paleta(estacao: Estacao, lugar: Lugar): Paleta {
  const p: Record<Estacao, Paleta> = {
    primavera: { folhas: ["#8cc66a", "#a3d07a", "#79b85e"], pinho: "#4f8a5a", flores: ["#f6b6c8", "#ffffff", "#f6d36a", "#c9b6f0"], chao: "#c3d99a", chao2: "#a9c884", neve: false, floresNoChao: 1, folhasNoChao: 0 },
    verao: { folhas: ["#5d9a4a", "#6aa651", "#4f8f44"], pinho: "#467f4a", flores: ["#f6d36a", "#e86a5a", "#ffffff", "#f39ab4"], chao: "#b9cf8f", chao2: "#9fbd78", neve: false, floresNoChao: 0.6, folhasNoChao: 0 },
    outono: { folhas: ["#d9822b", "#c8452c", "#e0b13a", "#b5651d"], pinho: "#3f6f4a", flores: ["#e0b13a", "#c8452c"], chao: "#cdbf8c", chao2: "#b8a36a", neve: false, floresNoChao: 0.1, folhasNoChao: 1 },
    inverno: { folhas: ["#eef2f6", "#e3e9f2", "#f4f6fa"], pinho: "#3d6655", flores: ["#ffffff"], chao: "#eef1f6", chao2: "#d6dde9", neve: true, floresNoChao: 0, folhasNoChao: 0 },
  };
  const r = { ...p[estacao] };
  if (lugar === "deserto") Object.assign(r, { chao: "#efd6a2", chao2: "#e2c084", neve: false, floresNoChao: 0.05 });
  if (lugar === "praia") Object.assign(r, { chao: "#f1dcb0", chao2: "#e6cc98", neve: false, floresNoChao: 0 });
  if (lugar === "cidade") Object.assign(r, { chao: estacao === "inverno" ? "#e4e8ee" : "#d8d2c2", chao2: "#c8c0ae", floresNoChao: 0 });
  if (lugar === "espaco") Object.assign(r, { chao: "#b7b0cf", chao2: "#9c93bf", neve: false, floresNoChao: 0 });
  if (lugar === "mar") Object.assign(r, { chao: "#a9cde0", chao2: "#8fbcd6", floresNoChao: 0 });
  return r;
}

// ---------------------------------------------------------------- contornos próprios
const capim = (r: () => number, w = 0.55, h = 0.4): Pts => { const p: Pts = [[-w / 2, 0]]; const n = 7; for (let i = 0; i < n; i++) { const x0 = -w / 2 + (w * i) / n, x1 = -w / 2 + (w * (i + 1)) / n; p.push([(x0 + x1) / 2 + (r() - 0.5) * 0.05, h * (0.55 + r() * 0.45)], [x1, h * 0.12]); } p.push([w / 2, 0]); return p; };
const poste = (): Pts => [[-0.05, 0], [0.05, 0], [0.05, 1.25], [0.13, 1.3], [0.13, 1.55], [0.04, 1.62], [-0.04, 1.62], [-0.13, 1.55], [-0.13, 1.3], [-0.05, 1.25]];
const toco = (): Pts => [[-0.26, 0], [0.26, 0], [0.24, 0.3], [0.27, 0.34], [-0.27, 0.34], [-0.24, 0.3]];
const loja = (w: number, h: number): Pts => [[-w / 2, 0], [w / 2, 0], [w / 2, h], [w * 0.3, h], [w * 0.3, h + 0.18], [-w * 0.3, h + 0.18], [-w * 0.3, h], [-w / 2, h]];
const guardaSol = (): Pts => [[-0.03, 0], [0.03, 0], [0.03, 0.95], [0.6, 0.95], [0.45, 1.15], [0, 1.28], [-0.45, 1.15], [-0.6, 0.95], [-0.03, 0.95]];
const torre = (): Pts => [[-0.5, 0], [0.5, 0], [0.5, 2.2], [0.62, 2.2], [0, 3.1], [-0.62, 2.2], [-0.5, 2.2]];
const cacto = (v: number): Pts => v % 2 ? [[-0.14, 0], [0.14, 0], [0.14, 1.2], [0.08, 1.32], [-0.08, 1.32], [-0.14, 1.2]]
  : [[-0.16, 0], [0.16, 0], [0.16, 0.7], [0.32, 0.7], [0.32, 1.15], [0.46, 1.15], [0.46, 0.58], [0.16, 0.58], [0.16, 1.55], [0.11, 1.68], [0, 1.72], [-0.11, 1.68], [-0.16, 1.55], [-0.16, 0.9], [-0.42, 0.9], [-0.42, 1.3], [-0.28, 1.3], [-0.28, 1.02], [-0.16, 1.02]];

// janelas por andar (prédio, loja, castelo)
const janelas = (cols: number, linhas: number, w: number, h: number, base = 0.35, acesas = 0.4) => (P: any) => P.draw((g: CanvasRenderingContext2D) => {
  const cw = w / cols, lh = (h - base) / linhas;
  for (let i = 0; i < cols; i++) for (let j = 0; j < linhas; j++) {
    const x = -w / 2 + cw * (i + 0.5), y = base + lh * (j + 0.45), ww = Math.min(cw * 0.42, 0.32), wh = ww * 1.25;
    g.fillStyle = "#5b4636"; g.fillRect(x - ww / 2 - 0.025, y - wh / 2 - 0.025, ww + 0.05, wh + 0.05);
    g.fillStyle = ((i * 7 + j * 3) % 10) / 10 < acesas ? "#f5d98a" : "#9fbfd0"; g.fillRect(x - ww / 2, y - wh / 2, ww, wh);
    g.fillStyle = "rgba(90,60,40,.55)"; g.fillRect(x - 0.012, y - wh / 2, 0.024, wh); g.fillRect(x - ww / 2, y - 0.012, ww, 0.024);
  }
});
const toldo = (w: number, y: number, cor: string) => (P: any) => P.draw((g: CanvasRenderingContext2D) => {
  const n = 6; for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? "#f3ead6" : cor; g.beginPath(); const x0 = -w / 2 + (w * i) / n, x1 = x0 + w / n; g.moveTo(x0, y); g.lineTo(x1, y); g.lineTo(x1, y - 0.2); g.quadraticCurveTo((x0 + x1) / 2, y - 0.3, x0, y - 0.2); g.fill(); }
});
// neve por cima: manchas brancas nas bordas de cima da peça
const nevePor = (k = 1) => (P: any) => P.draw((g: CanvasRenderingContext2D) => {
  const { box } = P; const r = rng(7 + Math.round(box.w * 100));
  g.fillStyle = "rgba(250,252,255,.92)";
  for (let i = 0; i < 26 * k; i++) { const x = box.x0 + r() * box.w, y = box.y0 + box.h * (0.25 + r() * 0.75); g.beginPath(); g.ellipse(x, y, box.w * (0.05 + r() * 0.06), box.h * 0.018, 0, 0, Math.PI * 2); g.fill(); }
});

// ---------------------------------------------------------------- construtores
const ESP = 0.04, BORDA = 0.03;
const opc = (papel: Papel, seed: number, paint: unknown, extra: Record<string, unknown> = {}) => ({ paper: papel, thickness: ESP, edgeWidth: BORDA, contact: { amount: 0.13, height: 0.25, color: "#4a2a12" }, pxPerUnit: 140, seed, paint, rimLight: [-0.6, 0.8], ...extra });
const com = (...ps: any[]) => (P: any) => { for (const p of ps) if (p) p(P); };

export type TipoPeca = "carvalho" | "alamo" | "betula" | "cerejeira" | "pinheiro" | "palmeira" | "moita" | "cercaViva" | "florTufo" | "capim" | "cogumelo" | "toco" | "pedra" | "cerca" | "poste" | "banco" | "placa" | "barril" | "casa" | "predio" | "loja" | "torre" | "castelo" | "morro" | "cacto" | "guardaSol" | "raposa" | "gato" | "pato" | "galinha" | "ovelha" | "bandeira";

export function construirPeca(tipo: TipoPeca, v: number, est: Estacao, lugar: Lugar, papel: Papel): THREE.Object3D | null {
  const pal = paleta(est, lugar);
  const r = rng(500 + v * 97 + tipo.length * 13);
  const seed = 40 + v * 17 + tipo.length;
  const folha = pal.folhas[v % pal.folhas.length];
  const neve = pal.neve;
  switch (tipo) {
    case "carvalho": return crossCard(shape.tree(r, { w: 1.6 + v * 0.15, h: 2.3 + v * 0.2, lobes: 6 + v }), opc(papel, seed, com(paintTree({ leaf: folha, trunk: "#6e4a2e" }, { berries: est === "verao" && v === 1 ? "#c8392b" : null }), neve && nevePor(0.6))));
    case "alamo": return crossCard(shape.tree(r, { w: 0.9, h: 3.0 + v * 0.2, canopy: 0.8, lobes: 9, depth: 0.1 }), opc(papel, seed, com(paintTree({ leaf: est === "outono" ? "#e0b13a" : folha, trunk: "#6e4a2e" }, { trunkTop: 0.2, branches: 3 }), neve && nevePor(0.5))));
    case "betula": return crossCard(shape.tree(r, { w: 1.3, h: 2.6, trunk: 0.14, lobes: 8 }), opc(papel, seed, com(paintTree({ leaf: est === "outono" ? "#efc24a" : folha, trunk: "#ece6dc" }), (P: any) => P.draw((g: CanvasRenderingContext2D) => { g.fillStyle = "#3a2a20"; for (let i = 0; i < 6; i++) g.fillRect(-0.06 + (i % 2) * 0.05, 0.1 + i * 0.12, 0.05, 0.02); }), neve && nevePor(0.5))));
    case "cerejeira": return crossCard(shape.tree(r, { w: 1.8, h: 2.3, lobes: 8 }), opc(papel, seed, paintTree({ leaf: est === "inverno" ? "#eef2f6" : "#f2a7c3", trunk: "#5a3a2a", accents: ["#fbe3ec", "#e57fa5"] }, { leaves: 26 })));
    case "pinheiro": return crossCard(shape.pine(r, { w: 1.3 + v * 0.15, h: 2.5 + v * 0.3, tiers: 4 + (v % 2) }), opc(papel, seed, com(paintPine({ leaf: pal.pinho }), neve && nevePor(1.2))));
    case "palmeira": return crossCard(shape.tree(r, { w: 1.8, h: 2.7, canopy: 0.36, trunk: 0.12, lobes: 9, depth: 0.3 }), opc(papel, seed, paintTree({ leaf: "#4f9a54", trunk: "#9b6a3c" }, { trunkTop: 0.64, leaves: 14, branches: 0 })));
    case "moita": return makeCard(forma2D.mound(r, { w: 0.9 + v * 0.3, h: 0.5 + v * 0.1, lobes: 6 }), opc(papel, seed, com(paintBush({ leaf: neve ? "#6d8a78" : folha }, { flowers: !neve && est !== "outono" && v !== 1 }), neve && nevePor(1))));
    case "cercaViva": return makeCard(forma2D.mound(r, { w: 2.2, h: 0.62, lobes: 9, depth: 0.08 }), opc(papel, seed, com(paintBush({ leaf: neve ? "#5f7f6a" : "#5d9a4a" }, { bands: 2, flowers: est === "primavera" || est === "verao" }), neve && nevePor(1.2))));
    case "florTufo": return makeCard(forma2D.mound(r, { w: 0.5, h: 0.32, lobes: 5 }), opc(papel, seed, paintBush({ leaf: "#6aa651", accents: [pal.flores[v % pal.flores.length], pal.flores[(v + 1) % pal.flores.length]] }, { flowers: true, grass: true }), { pxPerUnit: 200 }));
    case "capim": return makeCard(capim(r), opc(papel, seed, paintFlat(neve ? "#9fb0a0" : est === "outono" ? "#b8a04a" : "#6f9e48", "#2e4a2a"), { pxPerUnit: 200, back: "mirror" }));
    case "cogumelo": { const [pts, paint] = [props.mushroom(0.42 + v * 0.08), paintMushroom({ cap: ["#c8392b", "#d9822b", "#8a5a3b"][v % 3] })]; return makeCard(pts, opc(papel, seed, paint, { pxPerUnit: 220, back: "mirror" })); }
    case "toco": return makeCard(toco(), opc(papel, seed, com(paintWood({ wood: "#8a5a3b" }, { planks: 2, vertical: true }), neve && nevePor(0.8)), { pxPerUnit: 200 }));
    case "pedra": return makeCard(forma2D.mound(r, { w: 0.7 + v * 0.25, h: 0.4 + v * 0.12, lobes: 5 }), opc(papel, seed, com(paintRock({ stone: lugar === "deserto" ? "#c9a068" : "#a7a19a" }, { moss: lugar === "floresta" && !neve }), neve && nevePor(1))));
    case "cerca": return makeCard(shape.fence({ w: 2.2, h: 0.55, pickets: 7 }), opc(papel, seed, com(paintWood({ wood: v % 2 ? "#e9dcc4" : "#9b6a3c" }), neve && nevePor(0.6)), { back: "mirror" }));
    case "poste": return makeCard(poste(), opc(papel, seed, (P: any) => { paintFlat("#3d3a40", "#1a1a1a")(P); P.draw((g: CanvasRenderingContext2D) => { g.fillStyle = "#ffe08a"; g.fillRect(-0.09, 1.33, 0.18, 0.2); }); }, { back: "mirror", pxPerUnit: 220, glow: 0.4 }));
    case "banco": return makeCard(props.bench(0.42), opc(papel, seed, com(paintWood({ wood: "#8a5a3b" }, { planks: 2 }), neve && nevePor(0.6)), { back: "mirror", pxPerUnit: 200 }));
    case "placa": return makeCard(props.signpost(0.8), opc(papel, seed, paintWood({ wood: "#a87b4c" }, { planks: 1 }), { back: "mirror", pxPerUnit: 200 }));
    case "barril": return makeCard(props.barrel(0.5), opc(papel, seed, paintWood({ wood: "#8a5a3b" }, { planks: 4, vertical: true }), { back: "mirror", pxPerUnit: 200 }));
    case "casa": return makeCard(shape.house({ w: 1.8 + v * 0.2, wallH: 1.25, roofH: 0.9, chimney: v !== 1 }), opc(papel, seed, com(paintHouse({ wall: ["#efd9b5", "#f3e2c0", "#e9cfa8"][v % 3], roof: neve ? "#e8eef5" : ["#b5523b", "#7c5a9e", "#4f7f6b"][v % 3], door: "#6d4a33", window: "#f5d98a", frame: "#5b4636", trim: "#efe6d2", glow: "#ffcf70", chimney: "#9b5b42" }, { wallH: 1.25, windows: 2 }), neve && nevePor(0.4)), { back: "mirror" }));
    case "predio": { const h = 1.8 + ((v * 7) % 4) * 0.5; return makeCard(loja(1.25, h), opc(papel, seed, com(paintWall({ wall: ["#c9d6e3", "#e3d2ea", "#f0d6bc", "#cfe3d2", "#e8c8b8"][v % 5], course: "brick" }), janelas(2, Math.max(2, Math.round(h / 0.6)), 1.25, h)), { back: "mirror" })); }
    case "loja": return makeCard(loja(1.5, 1.4), opc(papel, seed, com(paintWall({ wall: ["#f0d6bc", "#e3d2ea", "#cfe3d2"][v % 3] }), janelas(2, 1, 1.5, 1.4, 0.25, 1), toldo(1.5, 1.05, ["#c8452c", "#3d7ea6", "#2f8f5a"][v % 3])), { back: "mirror" }));
    case "torre": return makeCard(torre(), opc(papel, seed, com(paintWall({ wall: "#d8cfe2", course: "stone" }), janelas(1, 2, 1, 2.2, 0.6, 0.6), (P: any) => P.draw((g: CanvasRenderingContext2D) => { g.fillStyle = "#6c4f9a"; g.beginPath(); g.moveTo(-0.62, 2.2); g.lineTo(0, 3.1); g.lineTo(0.62, 2.2); g.fill(); })), { back: "mirror" }));
    case "castelo": { const p: Pts = [[-1.8, 0], [1.8, 0], [1.8, 1.9]]; for (let i = 0; i < 7; i++) { const x = 1.8 - i * 0.52; p.push([x, 2.15], [x - 0.26, 2.15], [x - 0.26, 1.9]); } p.push([-1.8, 1.9]); return makeCard(p, opc(papel, seed, com(paintWall({ wall: "#d8cfe2", course: "stone" }), janelas(4, 1, 3.6, 1.9, 0.5, 0.5)), { back: "mirror" })); }
    case "morro": return makeCard(forma2D.hill(r, { w: 5 + v, h: 1.6 + v * 0.4, bumps: 2 + v }), opc(papel, seed, com(paintHill({ ground: neve ? "#e3e9f2" : lugar === "deserto" ? "#e2b06e" : mix(pal.chao2, "#7d9a5a", 0.4) }), neve && nevePor(1.5))));
    case "cacto": return makeCard(cacto(v), opc(papel, seed, paintFlat("#5a9e58", "#2e4a2a"), { back: "mirror" }));
    case "guardaSol": return makeCard(guardaSol(), opc(papel, seed, (P: any) => { paintFlat(["#e76f51", "#3d7ea6", "#f2c14e"][v % 3], "#3a291c")(P); P.draw((g: CanvasRenderingContext2D) => { g.fillStyle = "#f3ead6"; g.fillRect(-0.2, 0.95, 0.14, 0.3); g.fillRect(0.14, 0.95, 0.14, 0.3); g.fillStyle = "#7a5a3a"; g.fillRect(-0.03, 0, 0.06, 0.95); }); }, { back: "mirror" }));
    case "bandeira": return makeCard([[-0.03, 0], [0.03, 0], [0.03, 1.1], [0.7, 1.1], [0.7, 1.55], [-0.03, 1.55]], opc(papel, seed, paintFlat(["#e76f51", "#3d7ea6", "#2f8f5a"][v % 3], "#5a2a1a"), { back: "mirror" }));
    case "raposa": case "gato": case "pato": case "galinha": case "ovelha": {
      const nome = { raposa: "fox", gato: "cat", pato: "duck", galinha: "hen", ovelha: "sheep" }[tipo];
      const fn = critter?.[nome];
      if (fn) { const [pts, paint] = fn(tipo === "ovelha" ? 0.7 : 0.55); return makeCard(pts, opc(papel, seed, paint, { back: "mirror", pxPerUnit: 240 })); }
      const pts = props[nome] ? props[nome](0.5) : props.cat(0.5);
      return makeCard(pts, opc(papel, seed, paintCritter({ coat: "#d9772e" }), { back: "mirror", pxPerUnit: 240 }));
    }
  }
  return null;
}

// ---------------------------------------------------------------- povoador: o lugar cheio, em camadas
export type Instancia = { t: TipoPeca; v: number; x: number; z: number; s: number; g: number; incl: number; balanca: number };
type Mix = [TipoPeca, number][]; // tipo e peso

function sorteio(m: Mix, r: () => number): TipoPeca { const tot = m.reduce((a, [, p]) => a + p, 0); let x = r() * tot; for (const [t, p] of m) { if ((x -= p) <= 0) return t; } return m[0][0]; }

export function povoar(lugar: Lugar, est: Estacao, semente = 1): Instancia[] {
  const r = rng(semente * 101 + lugar.length * 7 + est.length);
  const L: Instancia[] = [];
  const add = (t: TipoPeca, x: number, z: number, s = 1, balanca = 0) => {
    if (Math.abs(x) < 1.25 && z > -1.3 && z < 1.3) return; // palco livre para os personagens
    L.push({ t, v: Math.floor(r() * 3), x, z, s: s * (0.85 + r() * 0.3), g: (r() - 0.5) * 0.35, incl: (r() - 0.5) * 0.07, balanca });
  };
  const inv = est === "inverno";
  const arvores: Mix = lugar === "floresta" ? [["pinheiro", 4], ["carvalho", 2], ["alamo", 1], ["betula", 1]]
    : lugar === "montanha" ? [["pinheiro", 6], ["betula", 1]]
    : lugar === "praia" ? [["palmeira", 1]] : lugar === "deserto" ? [["cacto", 3], ["palmeira", 1]]
    : [["carvalho", 3], ["alamo", 1], ["betula", 1], ...(est === "primavera" ? [["cerejeira", 3]] as Mix : [])];
  const miudos: Mix = lugar === "deserto" ? [["pedra", 3], ["capim", 1]] : lugar === "praia" ? [["pedra", 2], ["capim", 1]]
    : lugar === "cidade" ? [["moita", 2], ["florTufo", 1]] : lugar === "espaco" ? [["pedra", 1]]
    : [["moita", 3], ["florTufo", inv ? 0 : 3], ["capim", 2], ["pedra", 1], ["cogumelo", lugar === "floresta" && !inv ? 2 : 0], ["toco", 1]];

  // 1) fundo: fileiras densas (o que aparece na metade de cima do quadro)
  if (lugar === "cidade") {
    for (let fila = 0; fila < 3; fila++) for (let i = 0; i < 9; i++) add(fila === 0 && i % 3 === 1 ? "loja" : "predio", -4 + i * 1.0 + (r() - 0.5) * 0.3, -3.2 - fila * 1.5 - r() * 0.3, 0.75 - fila * 0.05);
    for (let i = 0; i < 8; i++) { add(i % 2 ? "poste" : "carvalho", -3.5 + i * 1.0, -2.2, i % 2 ? 0.9 : 0.6, 1); }
    for (let i = 0; i < 4; i++) add("banco", -3 + i * 2, -1.9, 0.9);
  } else if (lugar === "castelo") {
    add("castelo", 0, -4.6, 1.1); add("torre", -2.1, -4.2, 0.95); add("torre", 2.1, -4.2, 0.95); add("bandeira", -2.1, -2.2, 0.7); add("bandeira", 2.1, -2.2, 0.7);
    for (let i = 0; i < 18; i++) add(sorteio(arvores, r), -5 + r() * 10, -6.5 - r() * 3, 0.8);
  } else if (lugar === "escola") {
    add("predio", -0.8, -4, 0.9); add("predio", 0.6, -4.1, 0.85); add("loja", 1.9, -3.9, 0.8); add("bandeira", 2.5, -2.6, 0.75);
    for (let i = 0; i < 10; i++) add(sorteio(arvores, r), -5 + r() * 10, -5.5 - r() * 2.5, 0.75);
    for (let i = 0; i < 3; i++) add("cerca", -3 + i * 2.2, -2.4, 0.8);
  } else if (lugar === "campo") {
    add("casa", -1.6, -3.6, 0.95); add("casa", 1.5, -4.4, 0.9); if (r() > 0.4) add("casa", 3.4, -5.6, 0.85);
    for (let i = 0; i < 4; i++) add("cerca", -3.4 + i * 2.2, -2.5, 0.8);
    for (let i = 0; i < 16; i++) add(sorteio(arvores, r), -5 + r() * 10, -4.5 - r() * 4, 0.85);
    for (let i = 0; i < 3; i++) add(inv ? "galinha" : (["ovelha", "galinha", "pato"] as TipoPeca[])[i % 3], -3 + r() * 6, -2.0 - r() * 1.2, 1);
  } else if (lugar === "deserto") {
    for (let i = 0; i < 5; i++) add("morro", -6 + i * 3, -8 - r() * 2, 1);
    for (let i = 0; i < 14; i++) add(sorteio(arvores, r), -5 + r() * 10, -3 - r() * 4.5, 0.9);
  } else if (lugar === "praia") {
    for (let i = 0; i < 9; i++) add("palmeira", -5 + r() * 10, -3.4 - r() * 3, 0.95, 1);
    for (let i = 0; i < 4; i++) add("guardaSol", -3.6 + i * 2.4 + (r() - 0.5) * 0.4, -2.2 - r() * 0.6, 0.9);
  } else if (lugar === "montanha") {
    for (let i = 0; i < 5; i++) add("morro", -6 + i * 3, -8.5 - r() * 2, 1.2);
    for (let i = 0; i < 28; i++) add(sorteio(arvores, r), -5.5 + r() * 11, -2.8 - r() * 5, 0.85, 1);
  } else if (lugar === "espaco") {
    for (let i = 0; i < 16; i++) add("pedra", -5 + r() * 10, -2.5 - r() * 5, 1 + r());
  } else { // floresta (e o padrão): mata cheia, em camadas, com clareira no meio
    for (let i = 0; i < 40; i++) add(sorteio(arvores, r), -5.5 + r() * 11, -2.4 - Math.pow(r(), 0.7) * 6.5, 0.95, 1);
    for (let i = 0; i < 2; i++) add(i ? "raposa" : "toco", -2.5 + r() * 5, -2.0 - r(), 1);
  }

  // 2) meio: laterais do palco (árvores menores, moitas, bichos e adereços)
  for (let i = 0; i < 10; i++) { const lado = i % 2 ? 1 : -1; add(i < 4 && lugar !== "cidade" && lugar !== "espaco" ? sorteio(arvores, r) : sorteio(miudos, r), lado * (1.5 + r() * 2.2), -1.4 + r() * 2.6, i < 4 ? 0.75 : 1); }
  if (["campo", "floresta", "escola", "castelo"].includes(lugar)) add(r() > 0.5 ? "gato" : "pato", (r() > 0.5 ? 1 : -1) * (1.6 + r()), 0.2 + r(), 1);
  if (lugar !== "espaco" && lugar !== "praia" && lugar !== "deserto") add(r() > 0.5 ? "placa" : "banco", (r() > 0.5 ? 1 : -1) * (1.7 + r() * 0.8), -0.8 + r() * 0.6, 1);

  // 3) frente: miúdos grandes nos cantos de baixo (a lente desfoca: é o que vende a maquete)
  for (let i = 0; i < 7; i++) add(sorteio(miudos, r), (i % 2 ? 1 : -1) * (0.9 + r() * 2.2), 1.5 + r() * 1.6, 1.15);

  // 4) o chão: tufos e florzinhas pequenos espalhados por todo canto
  if (!["cidade", "espaco", "mar"].includes(lugar)) for (let i = 0; i < 26; i++) add(inv ? "capim" : r() > 0.45 ? "florTufo" : "capim", -4.5 + r() * 9, -5 + r() * 7.5, 0.75);
  return L;
}
