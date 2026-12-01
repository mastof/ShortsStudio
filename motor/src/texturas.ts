// Texturas procedurais com relevo, em 3 escalas de detalhe (técnica comum de materiais procedurais):
// 1) ESTRUTURA (blocos de pedra por Voronoi, fiadas de tijolo, tábuas, fileiras de telha, sulcos de casca, tufos de grama)
// 2) COR em escala média (ruído fBm que varia o tom de cada peça) + MANCHAS grandes e fracas (quebram a repetição)
// 3) MICRO-RELEVO fino.
// De UM mapa de altura saem: mapa de cor, mapa de normais (Sobel) e mapa de rugosidade — o material ganha relevo de
// verdade na luz. Tudo desenhado em canvas, sem imagens baixadas.
import * as THREE from "three";
import { aleatorio } from "./tempo";

export type TipoTex = "asfalto" | "folhagem" | "pedra" | "tijolo" | "tabua" | "telha" | "casca" | "grama" | "terra" | "areia" | "neve" | "rocha" | "reboco" | "paralelepipedo";
export type Kit = { map: THREE.Texture; normalMap: THREE.Texture; roughnessMap: THREE.Texture };

const N = 256;
const cache = new Map<string, Kit>();

// ---------------------------------------------------------------- ruído
function ruidoValor(semente: number) {
  const r = aleatorio(semente); const T = 64; const g = new Float32Array(T * T).map(() => r());
  let PX = T, PY = T; const at = (x: number, y: number) => { const xx = ((x % PX) + PX) % PX, yy = ((y % PY) + PY) % PY; return g[(yy % T) * T + (xx % T)]; };
  const sua = (t: number) => t * t * (3 - 2 * t);
  return (x: number, y: number, px = T, py = px) => { PX = px; PY = py; const xi = Math.floor(x), yi = Math.floor(y), xf = sua(x - xi), yf = sua(y - yi); const a = at(xi, yi), b = at(xi + 1, yi), c = at(xi, yi + 1), d = at(xi + 1, yi + 1); return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf; };
}
/** fBm repetível (tileable) no quadro N x N: period = quantas células cabem no quadro. */
function fbm(semente: number, periodo: number, oitavas = 4, periodoY = periodo) {
  const n = ruidoValor(semente);
  // a grade do ruído repete exatamente no período de cada oitava: a textura emenda sem costura
  return (x: number, y: number) => { let v = 0, a = 0.5, f = 1; for (let o = 0; o < oitavas; o++) { const p = periodo * f, q = periodoY * f; v += a * n((x / N) * p, (y / N) * q, p, q); a *= 0.5; f *= 2; } return v; };
}
/** Voronoi repetível: distância à borda da célula (0 na junta) e id da célula. */
function voronoi(semente: number, celulas: number) {
  const r = aleatorio(semente); const pts: [number, number, number][] = [];
  for (let j = 0; j < celulas; j++) for (let i = 0; i < celulas; i++) pts.push([(i + 0.15 + r() * 0.7) / celulas, (j + 0.15 + r() * 0.7) / celulas, r()]);
  return (u: number, v: number) => {
    let d1 = 9, d2 = 9, id = 0;
    const ci = Math.floor(u * celulas), cj = Math.floor(v * celulas);
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const i = ((ci + di) % celulas + celulas) % celulas, j = ((cj + dj) % celulas + celulas) % celulas; const p = pts[j * celulas + i];
      const px = p[0] + Math.floor((ci + di) / celulas) * 1, py = p[1] + Math.floor((cj + dj) / celulas) * 1;
      const d = Math.hypot(u - px, v - py); if (d < d1) { d2 = d1; d1 = d; id = p[2]; } else if (d < d2) d2 = d;
    }
    return { borda: (d2 - d1) * celulas, id };
  };
}

// ---------------------------------------------------------------- receitas: altura (0..1) e cor por pixel
type Receita = (x: number, y: number) => { h: number; c: [number, number, number]; rug: number };
function receita(tipo: TipoTex, base: THREE.Color, semente: number): Receita {
  const cor = fbm(semente + 1, 6), mancha = fbm(semente + 2, 2, 3), fino = fbm(semente + 3, 40, 2);
  const tom = (k: number, extra = 0): [number, number, number] => { const m = 1 + (mancha(0, 0) * 0) + extra; return [base.r * k * m, base.g * k * m, base.b * k * m]; };
  switch (tipo) {
    case "pedra": case "rocha": case "paralelepipedo": {
      const vor = voronoi(semente, tipo === "paralelepipedo" ? 8 : tipo === "rocha" ? 4 : 5);
      return (x, y) => { const { borda, id } = vor(x / N, y / N); const junta = Math.min(1, borda / 0.12); const h = junta * (0.7 + cor(x, y) * 0.3) + fino(x, y) * 0.08; const k = (0.76 + id * 0.3 + (cor(x, y) - 0.5) * 0.25) * (0.88 + mancha(x, y) * 0.24) * (junta < 1 ? 0.55 + junta * 0.45 : 1); return { h, c: tom(k), rug: junta < 1 ? 0.95 : 0.78 + fino(x, y) * 0.15 }; };
    }
    case "tijolo": {
      return (x, y) => { const lin = Math.floor(y / 16), off = lin % 2 ? 16 : 0, col = Math.floor((x + off) / 32); const bx = ((x + off) % 32) / 32, by = (y % 16) / 16; const junta = Math.min(1, Math.min(bx, 1 - bx) * 32 / 2.2, Math.min(by, 1 - by) * 16 / 2.2); const id = aleatorio(lin * 31 + col * 7 + semente)(); const k = junta < 1 ? 0.62 + junta * 0.15 : (0.84 + id * 0.3) * (0.9 + (cor(x, y) - 0.5) * 0.35) * (0.9 + mancha(x, y) * 0.2); return { h: junta * (0.85 + fino(x, y) * 0.15), c: junta < 1 ? [0.82, 0.79, 0.74] : tom(k), rug: junta < 1 ? 1 : 0.8 }; };
    }
    case "tabua": {
      const veio = fbm(semente + 9, 3, 3);
      return (x, y) => { const t = Math.floor(y / 32), by = (y % 32) / 32, junta = Math.min(1, Math.min(by, 1 - by) * 32 / 2); const id = aleatorio(t * 13 + semente)(); const w = Math.sin((x / N) * 40 + veio(x, y) * 14 + id * 6) * 0.5 + 0.5; const no = Math.max(0, 1 - Math.hypot(x - id * N, (y % 32) - 16) / 9); const k = (0.82 + id * 0.18 + w * 0.12 - no * 0.35) * (0.9 + mancha(x, y) * 0.2) * (junta < 1 ? 0.6 : 1); return { h: junta * (0.8 + w * 0.15 - no * 0.2), c: tom(k), rug: 0.82 }; };
    }
    case "telha": {
      return (x, y) => { const TH = N / 12, TW = N / 10; const lin = Math.floor(y / TH), off = lin % 2 ? TW / 2 : 0, bx = ((x + off) % TW) / TW, by = (y % TH) / TH; const arco = Math.sqrt(Math.max(0, 1 - Math.pow(bx * 2 - 1, 2))); const sombra = by > 0.82 ? 0.65 : 1; const id = aleatorio(lin * 17 + (Math.floor((x + off) / TW) % 10) * 5 + semente)(); const k = (0.85 + id * 0.22) * (0.88 + (cor(x, y) - 0.5) * 0.3) * sombra * (0.92 + mancha(x, y) * 0.16); return { h: arco * (1 - by * 0.4) * sombra, c: tom(k), rug: 0.7 }; };
    }
    case "folhagem": { // aglomerado de folhas: cada célula é uma folha em domo; folhas de baixo mais escuras
      const vor = voronoi(semente, 18);
      return (x, y) => { const { borda, id } = vor(x / N, y / N); const dom = Math.sqrt(Math.min(1, borda / 0.45)); const veio = Math.abs(Math.sin((x + y) * 0.35 + id * 9)) < 0.08 ? 0.9 : 1; const k = (0.68 + dom * 0.32) * (0.8 + id * 0.36) * veio * (0.9 + mancha(x, y) * 0.2); return { h: dom, c: tom(k), rug: 0.7 }; };
    }
    case "asfalto": { // agregado fino, manchas de óleo, remendos e rachaduras
      const vor = voronoi(semente + 5, 3), grao = fbm(semente + 7, 64, 2), placa = fbm(semente + 8, 4, 2);
      return (x, y) => { const g = grao(x, y) * 0.6 + fino(x, y) * 0.4, { borda } = vor(x / N, y / N); const racha = borda < 0.025 ? 0.55 : 1; const remendo = placa(x, y) > 0.66 ? 0.86 : 1; const k = (0.78 + g * 0.35) * (0.9 + mancha(x, y) * 0.18) * racha * remendo; return { h: g * 0.6 + (racha < 1 ? 0 : 0.4), c: tom(k), rug: 0.92 - (remendo < 1 ? 0.1 : 0) }; };
    }
    case "casca": {
      const ond = fbm(semente + 4, 3, 3);
      return (x, y) => { const s = Math.sin((x / N) * Math.PI * 2 * 9 + ond(x, y) * 6) * 0.5 + 0.5; const sulco = Math.pow(s, 2.2); const k = (0.6 + sulco * 0.55) * (0.9 + (cor(x, y) - 0.5) * 0.3); return { h: sulco * 0.9 + fino(x, y) * 0.1, c: tom(k), rug: 0.92 }; };
    }
    case "grama": {
      const tufoG = fbm(semente + 6, 32, 2, 96);
      return (x, y) => { const tufo = tufoG(x, y); const k = (0.8 + tufo * 0.35) * (0.86 + mancha(x, y) * 0.3) * (0.92 + (cor(x, y) - 0.5) * 0.3); return { h: tufo, c: tom(k), rug: 0.95 }; };
    }
    case "reboco": {
      return (x, y) => { const k = (0.92 + (cor(x, y) - 0.5) * 0.18) * (0.94 + mancha(x, y) * 0.12); return { h: fino(x, y) * 0.6 + cor(x, y) * 0.4, c: tom(k), rug: 0.9 }; };
    }
    default: { // terra, areia, neve
      const grao = tipo === "neve" ? 0.12 : tipo === "areia" ? 0.25 : 0.4;
      return (x, y) => { const k = (0.86 + (cor(x, y) - 0.5) * 0.3 + (fino(x, y) - 0.5) * grao) * (0.88 + mancha(x, y) * 0.24); return { h: fino(x, y) * 0.7 + cor(x, y) * 0.3, c: tom(k), rug: tipo === "neve" ? 0.6 : 0.95 }; };
    }
  }
}

/** Gera o kit (cor + normais + rugosidade) de um tipo de superfície numa cor base. */
export function texturaRica(tipo: TipoTex, cor: string, repete: [number, number] = [1, 1], forca = 1.6, res = 256): Kit {
  const chave = `${tipo}|${cor}|${forca}|${res}`;
  let k = cache.get(chave);
  if (!k) {
    const base = new THREE.Color(cor); const rec = receita(tipo, base, tipo.length * 17 + cor.length);
    // o desenho é calculado no máximo em N x N; acima disso é ampliado (bilinear) e ganha micro-relevo próprio,
    // o que deixa a textura de perto nítida sem pagar a receita inteira em 512
    const R = res, B = Math.min(R, N), esc = N / B; forca = forca * (R / N);
    const hb = new Float32Array(B * B), cb = new Float32Array(B * B * 3), rb = new Float32Array(B * B);
    for (let y = 0; y < B; y++) for (let x = 0; x < B; x++) { const p = rec(x * esc, y * esc), i = y * B + x; hb[i] = p.h; cb[i * 3] = p.c[0]; cb[i * 3 + 1] = p.c[1]; cb[i * 3 + 2] = p.c[2]; rb[i] = p.rug; }
    const H = new Float32Array(R * R);
    const cc = document.createElement("canvas"), cn = document.createElement("canvas"), cr = document.createElement("canvas");
    for (const c of [cc, cn, cr]) { c.width = c.height = R; }
    const ic = cc.getContext("2d")!.createImageData(R, R), inn = cn.getContext("2d")!.createImageData(R, R), ir = cr.getContext("2d")!.createImageData(R, R);
    const amp = R / B, micro = ruidoValor(tipo.length * 31 + 5);
    for (let y = 0; y < R; y++) for (let x = 0; x < R; x++) {
      const i = y * R + x; let hh: number, c0: number, c1: number, c2: number, rg: number;
      if (amp === 1) { hh = hb[i]; c0 = cb[i * 3]; c1 = cb[i * 3 + 1]; c2 = cb[i * 3 + 2]; rg = rb[i]; }
      else {
        const fx = x / amp, fy = y / amp, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0, x1 = (x0 + 1) % B, y1 = (y0 + 1) % B;
        const a0 = y0 * B + x0, a1 = y0 * B + x1, a2 = y1 * B + x0, a3 = y1 * B + x1;
        const bl = (A: Float32Array, o: number, st: number) => (A[a0 * st + o] * (1 - tx) + A[a1 * st + o] * tx) * (1 - ty) + (A[a2 * st + o] * (1 - tx) + A[a3 * st + o] * tx) * ty;
        const m = micro((x / R) * 128, (y / R) * 128) - 0.5; // grão fino, repetível no quadro (128 células)
        hh = bl(hb, 0, 1) + m * 0.07; const t = 1 + m * 0.06; c0 = bl(cb, 0, 3) * t; c1 = bl(cb, 1, 3) * t; c2 = bl(cb, 2, 3) * t; rg = bl(rb, 0, 1) + m * 0.04;
      }
      H[i] = hh;
      ic.data[i * 4] = Math.min(255, c0 * 255); ic.data[i * 4 + 1] = Math.min(255, c1 * 255); ic.data[i * 4 + 2] = Math.min(255, c2 * 255); ic.data[i * 4 + 3] = 255;
      const rv = Math.min(255, Math.max(0, rg * 255)); ir.data[i * 4] = rv; ir.data[i * 4 + 1] = rv; ir.data[i * 4 + 2] = rv; ir.data[i * 4 + 3] = 255;
    }
    // normais por Sobel no mapa de altura (repetível)
    const h = (x: number, y: number) => H[((y + R) % R) * R + ((x + R) % R)];
    for (let y = 0; y < R; y++) for (let x = 0; x < R; x++) {
      const dx = (h(x + 1, y - 1) + 2 * h(x + 1, y) + h(x + 1, y + 1)) - (h(x - 1, y - 1) + 2 * h(x - 1, y) + h(x - 1, y + 1));
      const dy = (h(x - 1, y + 1) + 2 * h(x, y + 1) + h(x + 1, y + 1)) - (h(x - 1, y - 1) + 2 * h(x, y - 1) + h(x + 1, y - 1));
      const nx = -dx * forca, ny = -dy * forca, il = 1 / Math.sqrt(nx * nx + ny * ny + 1); const i = (y * R + x) * 4;
      inn.data[i] = (nx * il * 0.5 + 0.5) * 255; inn.data[i + 1] = (ny * il * 0.5 + 0.5) * 255; inn.data[i + 2] = (il * 0.5 + 0.5) * 255; inn.data[i + 3] = 255;
    }
    cc.getContext("2d")!.putImageData(ic, 0, 0); cn.getContext("2d")!.putImageData(inn, 0, 0); cr.getContext("2d")!.putImageData(ir, 0, 0);
    const tx = (c: HTMLCanvasElement, srgb: boolean) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
    k = { map: tx(cc, true), normalMap: tx(cn, false), roughnessMap: tx(cr, false) };
    cache.set(chave, k);
  }
  // cada uso pode repetir diferente: clona as texturas (compartilham a imagem)
  if (repete[0] === 1 && repete[1] === 1) return k;
  const cl = (t: THREE.Texture) => { const c = t.clone(); c.repeat.set(repete[0], repete[1]); c.needsUpdate = true; return c; };
  return { map: cl(k.map), normalMap: cl(k.normalMap), roughnessMap: cl(k.roughnessMap) };
}

/** Sujeira na base: escurece a parte de baixo do objeto (altura no espaço do objeto) com ruído, como poeira/umidade. */
export function comSujeiraNaBase(mat: THREE.MeshStandardMaterial, alturaObj: number, forca = 0.35, cor = new THREE.Color("#3b2f22")) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uAltSuj = { value: alturaObj }; sh.uniforms.uForcaSuj = { value: forca }; sh.uniforms.uCorSuj = { value: cor };
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying float vAltLocal;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvAltLocal = position.y;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vAltLocal; uniform float uAltSuj; uniform float uForcaSuj; uniform vec3 uCorSuj;")
      .replace("#include <map_fragment>", "#include <map_fragment>\nfloat kSuj = (1.0 - smoothstep(0.0, uAltSuj, vAltLocal)) * uForcaSuj; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * uCorSuj * 2.2, kSuj);");
  };
  return mat;
}
