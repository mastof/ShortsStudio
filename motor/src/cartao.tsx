// Estilo "cartao": personagens 2D (bonecos planos desenhados, contorno de nanquim) vivendo num mundo 3D.
//
// Como funciona: o boneco usa o MESMO rig do palito (rigPalito: IK das pernas, gestos com mola, contrapposto,
// reações). A cada quadro o esqueleto 3D é montado (FK), girado pelo ângulo entre o rumo do personagem e a câmera
// e projetado num plano — assim frente, 3/4, perfil e costas saem sozinhos, com o pé plantado e o braço em
// escorço. O desenho é feito num canvas (feijão de corpo, cabeça redonda, pernas e braços de palito, mão-bolinha,
// sapato), com contorno escuro, e vira a textura de um cartão que sempre encara a câmera (gira só no eixo Y).
// Um segundo canvas desenha o MAPA DE NORMAIS (cabeça e corpo como esferas achatadas): o cartão recebe a luz do
// mundo de verdade (lado de sombra, luz quente do sol, luz roxa de UV), projeta sombra no chão e entra no
// desfoque de lente — como nas referências (desenho chapado com sombreado suave dentro do cenário 3D).
import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { pecasDe } from "./boneco";
import type { Personagem } from "./tipos";
import type { Pose3D } from "./boneco3d";
import { Reacao3D } from "./reacao3d";
import { Apoio3D } from "./apoioAcao";
import { rigPalito, OSSO, type RigPose, type Rot } from "./rigPalito";

// ---------------------------------------------------------------- medidas do cartão (unidades do mundo, alt 1)
const W = 1.7, H = 2.7, CHAO = 0.12; // largura/altura do cartão; folga embaixo do pé
const PX = 620; // pixels por unidade (canvas ~1054 x 1674)
const CW = Math.round(W * PX), CH = Math.round(H * PX);
const PERNA = 1.38; // as pernas do rig (chibi) esticadas para a proporção das referências (~3 cabeças)
const BRACO = 1.18;
const RC = 0.3; // raio da cabeça desenhada
const TINTA = "#1d1a24";
const LT = 0.024; // espessura do contorno (unidades)

// ---------------------------------------------------------------- esqueleto (FK, igual à hierarquia do BonecoPalito)
type P3 = [number, number, number];
type Esq = {
  quadril: P3; pelvis: P3; pescoco: P3; cabeca: P3; nariz: P3; topo: P3;
  ombro: [P3, P3]; cotovelo: [P3, P3]; mao: [P3, P3];
  anca: [P3, P3]; joelho: [P3, P3]; tornozelo: [P3, P3]; ponta: [P3, P3];
};
const E = (r: Rot, o: THREE.EulerOrder = "XYZ") => new THREE.Euler(r[0], r[1], r[2], o);
const tmp = new THREE.Vector3();
function no(pai: THREE.Object3D, pos: P3, rot?: THREE.Euler) { const o = new THREE.Object3D(); o.position.set(...pos); if (rot) o.rotation.copy(rot); pai.add(o); return o; }
const mundo = (o: THREE.Object3D, p: P3 = [0, 0, 0]): P3 => { tmp.set(...p); o.localToWorld(tmp); return [tmp.x, tmp.y, tmp.z]; };

function esqueleto(R: RigPose, yaw: number): Esq {
  const L = OSSO;
  const raiz = new THREE.Object3D(); raiz.position.set(0, R.raiz.y, 0); raiz.rotation.set(0, yaw, 0);
  // corpo inteiro girado em volta do quadril (deita, cai): um pivô entre a raiz e o resto do esqueleto
  const giro = no(raiz, [R.quadril.x, R.quadril.y, 0], new THREE.Euler(0, 0, R.raiz.rotZ ?? 0)), base = no(giro, [-R.quadril.x, -R.quadril.y, 0]);
  const pq = no(base, [R.quadril.x, R.quadril.y, R.quadril.z], new THREE.Euler(0, R.quadril.rot[1], 0));
  const pernas = [0, 1].map((i) => {
    const lado = i === 0 ? 1 : -1;
    const coxa = no(pq, [lado * L.largQuadril, -0.02, 0], E(R.coxa[i], "ZXY"));
    const canela = no(coxa, [0, -L.coxa, 0], E(R.canela[i]));
    const pe = no(canela, [0, -L.canela, 0], E(R.pe[i]));
    return { coxa, canela, pe };
  });
  const corpo = no(base, [R.quadril.x, R.quadril.y, R.quadril.z], E(R.quadril.rot));
  const coluna = no(corpo, [0, 0, 0], E(R.coluna));
  const peito = no(coluna, [0, L.coluna, 0], E(R.peito));
  const bracos = [0, 1].map((i) => {
    const lado = i === 0 ? 1 : -1;
    const om = no(peito, [lado * L.largOmbro, 0.1, 0], E(R.ombro[i]));
    const br = no(om, [0, 0, 0], E(R.braco[i], "ZXY"));
    const ab = no(br, [0, -L.braco, 0], E(R.antebraco[i]));
    const mao = no(ab, [0, -L.antebraco, 0]);
    return { om, ab, mao };
  });
  const cab = no(peito, [0, 0.15, 0], E(R.cabeca));
  const cc = no(cab, [0, L.cabecaR - 0.03, 0]);
  raiz.updateMatrixWorld(true);
  return {
    quadril: mundo(pq), pelvis: mundo(corpo, [0, 0.02, 0]), pescoco: mundo(peito, [0, 0.13, 0]),
    cabeca: mundo(cc), nariz: mundo(cc, [0, 0, 1]), topo: mundo(cc, [0, 1, 0]),
    ombro: [mundo(bracos[0].om), mundo(bracos[1].om)], cotovelo: [mundo(bracos[0].ab), mundo(bracos[1].ab)], mao: [mundo(bracos[0].mao, [0, -0.03, 0]), mundo(bracos[1].mao, [0, -0.03, 0])],
    anca: [mundo(pernas[0].coxa), mundo(pernas[1].coxa)], joelho: [mundo(pernas[0].canela), mundo(pernas[1].canela)],
    tornozelo: [mundo(pernas[0].pe), mundo(pernas[1].pe)], ponta: [mundo(pernas[0].pe, [0, -0.02, 0.16]), mundo(pernas[1].pe, [0, -0.02, 0.16])],
  };
}

// ---------------------------------------------------------------- sprites do mapa de normais
let esferaN: HTMLCanvasElement | null = null;
/** esfera achatada em normais tangentes (verde = para cima): pinta cabeça, corpo e cabelo */
function spriteEsfera() {
  if (esferaN) return esferaN;
  const n = 256, c = document.createElement("canvas"); c.width = c.height = n; const g = c.getContext("2d")!; const im = g.createImageData(n, n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = (i + 0.5) / n * 2 - 1, y = (j + 0.5) / n * 2 - 1, r2 = x * x + y * y, k = (j * n + i) * 4;
    if (r2 > 1) { im.data[k + 3] = 0; continue; }
    const z = Math.sqrt(1 - r2) + 0.55, l = Math.hypot(x, y, z); // +0.55: achata (sombreado suave, não bola de bilhar)
    im.data[k] = (x / l * 0.5 + 0.5) * 255; im.data[k + 1] = (-y / l * 0.5 + 0.5) * 255; im.data[k + 2] = (z / l * 0.5 + 0.5) * 255; im.data[k + 3] = 255;
  }
  g.putImageData(im, 0, 0); esferaN = c; return c;
}

// ---------------------------------------------------------------- cores
const hex = (c: string) => new THREE.Color(c);
const escurece = (c: string, k: number) => "#" + hex(c).multiplyScalar(k).getHexString();
const mistura = (a: string, b: string, k: number) => "#" + hex(a).lerp(hex(b), k).getHexString();

// ---------------------------------------------------------------- desenho
type Pt = [number, number];
type Ctx = CanvasRenderingContext2D;
let telaCapuzC: HTMLCanvasElement | null = null;
/** tela auxiliar onde a chapa do capuz é recortada antes de ser colada */
function telaCapuz(w: number, h: number): Ctx {
  if (!telaCapuzC) telaCapuzC = document.createElement("canvas");
  if (telaCapuzC.width !== w || telaCapuzC.height !== h) { telaCapuzC.width = w; telaCapuzC.height = h; }
  const L = telaCapuzC.getContext("2d")!; L.globalCompositeOperation = "source-over"; L.clearRect(0, 0, w, h); return L;
}

/** caminho do feijão (corpo): de baixo (b) para cima (t), larguras de baixo/cima */
function feijao(g: Ctx, b: Pt, t: Pt, lb: number, lt: number) {
  const dx = t[0] - b[0], dy = t[1] - b[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
  const P = (s: number, w: number): Pt => [b[0] + ux * s + nx * w, b[1] + uy * s + ny * w];
  g.beginPath();
  const a = P(0, -lb), bb = P(0, lb);
  g.moveTo(...P(L * 0.55, lt));
  g.bezierCurveTo(...P(L * 0.95, lt * 1.02), ...P(L * 1.08, lt * 0.55), ...P(L * 1.1, 0));
  g.bezierCurveTo(...P(L * 1.08, -lt * 0.55), ...P(L * 0.95, -lt * 1.02), ...P(L * 0.55, -lt));
  g.bezierCurveTo(...P(L * 0.3, -lb * 1.05), ...P(L * 0.05, -lb * 1.08), ...a);
  g.bezierCurveTo(...P(-L * 0.2, -lb * 1.0), ...P(-L * 0.24, lb * 1.0), ...bb);
  g.bezierCurveTo(...P(L * 0.05, lb * 1.08), ...P(L * 0.3, lb * 1.05), ...P(L * 0.55, lt));
  g.closePath();
}

type Rosto = ReturnType<typeof rigPalito>["rosto"];
type Pecas = ReturnType<typeof pecasDe>;

/** pinta o boneco inteiro nos dois canvas (cor e normais) */
function pintar(g: Ctx, gn: Ctx, S: Esq, F: Rosto, p: Pecas, per: Personagem, t: number, opt: { uv: number; segura?: string }) {
  // projeção: x do cartão = x girado; y = altura; profundidade = z (para a câmera)
  const legY = S.quadril[1];
  const ajY = (y: number) => (y <= legY ? y * PERNA : y + legY * (PERNA - 1));
  const Q = (q: P3): Pt => [CW / 2 + q[0] * PX, CH - (ajY(q[1]) + CHAO) * PX];
  const prof = (q: P3) => q[2];
  const u = (v: number) => v * PX;
  g.clearRect(0, 0, CW, CH); gn.fillStyle = "rgb(128,128,255)"; gn.fillRect(0, 0, CW, CH);
  g.lineJoin = "round"; g.lineCap = "round";
  const pele = per.pele || "#f6f1e8";
  const corRoupa = p.roupa.cor, cor2 = p.roupa.cor2 || "#ffffff";

  // cabeça projetada: centro, deslocamento do rosto (nariz) e se o rosto está de frente
  const hc = Q(S.cabeca), nz = Q(S.nariz), tp = Q(S.topo);
  const rel = [S.nariz[0] - S.cabeca[0], S.nariz[2] - S.cabeca[2]];
  const frenteK = rel[1]; // 1 = de frente, 0 = perfil, -1 = costas
  const lado = rel[0];     // -1..1: para que lado o rosto vira
  const roll = Math.atan2(tp[0] - hc[0], hc[1] - tp[1]);
  const pitch = (nz[1] - hc[1]) / PX; // + = olhando para baixo
  const r = u(RC);
  // corpo: da pelve ao pescoço (pescoço vai para baixo da cabeça)
  const pb = Q(S.pelvis), pc = Q(S.pescoco);
  const largura = 0.245 * (0.84 + 0.16 * Math.abs(frenteK));
  const lb = u(largura * 1.04), lt = u(largura * 0.88);
  const base: Pt = [pb[0], pb[1] + u(0.1)], cima: Pt = [pc[0], pc[1] - u(0.02)];

  const tinta = (w = LT) => { g.strokeStyle = TINTA; g.lineWidth = u(w); };
  const normal = (cx: number, cy: number, rx: number, ry: number, rot = 0, clip?: () => void) => {
    gn.save(); if (clip) { clip(); gn.clip(); } gn.translate(cx, cy); gn.rotate(rot); gn.drawImage(spriteEsfera(), -rx, -ry, rx * 2, ry * 2); gn.restore();
  };

  // ---------- membros
  const membro = (a: P3, b: P3, c: P3, esp: number, cor = TINTA) => {
    const A = Q(a), B = Q(b), C = Q(c);
    g.strokeStyle = cor; g.lineWidth = u(esp); g.beginPath(); g.moveTo(...A); g.quadraticCurveTo(B[0] * 2 - (A[0] + C[0]) / 2 * 1, B[1] * 2 - (A[1] + C[1]) / 2 * 1, ...C);
    // curva passando pelo joelho/cotovelo (controle = 2B - média), suaviza o "palito" quebrado
    g.stroke();
  };
  const perna = (i: number) => {
    const a = S.anca[i], j = S.joelho[i], k = S.tornozelo[i], pt = S.ponta[i];
    membro(a, j, k, 0.042);
    // sapato: oval do tornozelo para a ponta (encurta de frente)
    const K = Q(k), T = Q(pt), dx = T[0] - K[0], dy = T[1] - K[1], comp = Math.max(u(0.075), Math.hypot(dx, dy));
    const ang = Math.hypot(dx, dy) < u(0.03) ? 0 : Math.atan2(dy, dx);
    g.save(); g.translate(K[0] + Math.cos(ang) * comp * 0.42, K[1] + u(0.018)); g.rotate(Math.abs(dx) < u(0.03) ? 0 : ang * 0.25);
    g.beginPath(); g.ellipse(0, 0, Math.max(u(0.07), comp * 0.62), u(0.045), 0, 0, Math.PI * 2);
    g.fillStyle = p.sapato; g.fill(); tinta(0.02); g.stroke(); g.restore();
  };
  const braco = (i: number) => {
    // ombro puxado para a borda do feijão (o corpo desenhado é mais largo que o tronco do rig)
    const mid = S.ombro.map((_, k) => (S.ombro[0][k] + S.ombro[1][k]) / 2), dl = [0, 1, 2].map((k) => (S.ombro[i][k] - mid[k]) * 0.45 + (k === 1 ? -0.05 : 0));
    const mv = (q: P3): P3 => [q[0] + dl[0], q[1] + dl[1], q[2] + dl[2]];
    const o = mv(S.ombro[i]), c = mv(S.cotovelo[i]), m = mv(S.mao[i]);
    const ext = (a: P3, b: P3, k: number): P3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
    const c2 = ext(o, c, BRACO), m2: P3 = [c2[0] + (m[0] - c[0]) * BRACO, c2[1] + (m[1] - c[1]) * BRACO, c2[2] + (m[2] - c[2]) * BRACO];
    const mangaCor = ["jaleco", "terno", "manto", "pijama"].includes(p.roupa.tipo) ? corRoupa : null;
    if (mangaCor) { // manga comprida: braço de pano com contorno, até o cotovelo
      const A = Q(o), B = Q(c2); g.lineWidth = u(0.11); g.strokeStyle = TINTA; g.beginPath(); g.moveTo(...A); g.lineTo(...B); g.stroke();
      g.lineWidth = u(0.11 - LT * 1.6); g.strokeStyle = mangaCor; g.beginPath(); g.moveTo(...A); g.lineTo(...B); g.stroke();
      membro(c2, ext(c2, m2, 0.5), m2, 0.042);
    } else membro(o, c2, m2, 0.042);
    const M = Q(m2); g.beginPath(); g.arc(M[0], M[1], u(0.05), 0, Math.PI * 2); g.fillStyle = TINTA; g.fill();
    return M;
  };

  // ---------- chapas das costas (modelo Live2D): capa do capuz e mochila ficam ATRÁS do corpo de frente/perfil e
  // passam para a FRENTE dele quando o boneco está de costas
  const costasC = frenteK < -0.2, perfilC = Math.abs(lado) > 0.55 && !costasC;
  const temCapuz = p.chapeu === "capuz", corCapuz = p.corChapeu || corRoupa;
  const capa = () => {
    if (!temCapuz) return;
    const tras = -lado * u(0.13), sw = (F.atraso || 0) * u(0.08) * Math.sign(lado || 1);
    const top = cima[1] + u(0.01), fundo = base[1] + u(0.2), w0 = lt * 1.2, w1 = lb * (perfilC ? 1.05 : 1.55);
    g.beginPath(); g.moveTo(cima[0] - w0 + tras * 0.3, top); g.lineTo(cima[0] + w0 + tras * 0.3, top);
    g.quadraticCurveTo(base[0] + w1 * 1.02 + tras, (top + fundo) / 2, base[0] + w1 + tras - sw, fundo);
    g.lineTo(base[0] - w1 + tras - sw, fundo); g.quadraticCurveTo(base[0] - w1 * 1.02 + tras, (top + fundo) / 2, cima[0] - w0 + tras * 0.3, top); g.closePath();
    g.fillStyle = costasC ? corCapuz : escurece(corCapuz, 0.78); g.fill(); tinta(); g.stroke();
    if (costasC) { g.strokeStyle = escurece(corCapuz, 0.75); g.lineWidth = u(0.012); g.beginPath(); g.moveTo(cima[0], top + u(0.06)); g.lineTo(base[0] - sw * 0.5, fundo - u(0.04)); g.stroke(); }
  };
  const mochila = () => {
    if (p.adereco !== "mochila") return;
    const cor = "#c8553d", mx = (base[0] + cima[0]) / 2 - lado * u(0.16), my = (base[1] + cima[1]) / 2 - u(0.02);
    const w = u(perfilC ? 0.11 : 0.2), h = u(0.26);
    g.beginPath(); g.roundRect(mx - w / 2, my - h / 2, w, h, u(0.04)); g.fillStyle = cor; g.fill(); tinta(); g.stroke();
    if (costasC) { g.beginPath(); g.roundRect(mx - w * 0.35, my + h * 0.05, w * 0.7, h * 0.32, u(0.02)); g.fillStyle = escurece(cor, 0.82); g.fill(); tinta(0.014); g.stroke(); }
  };
  const cabeloComprido = () => { // cabelo comprido: cai nas costas (debaixo de chapéu também; só o capuz esconde)
    if (p.cabelo.estilo !== "longo" || temCapuz) return;
    const bal = (F.atraso || 0) * u(0.03);
    g.save(); g.beginPath(); g.ellipse(hc[0] - lado * r * 0.25 - bal, hc[1] + r * 0.55, r * 1.02, r * 1.25, 0, 0, Math.PI * 2);
    g.fillStyle = p.cabelo.cor; g.fill(); tinta(); g.stroke(); g.restore();
  };

  // ---------- corpo (feijão vestido)
  const corpo = () => {
    if (!costasC) { cabeloComprido(); capa(); mochila(); }
    const saia = p.roupa.tipo === "vestido" || p.roupa.tipo === "manto";
    const caminho = (gg: Ctx) => {
      if (!saia) { feijao(gg, base, cima, lb, lt); return; }
      // vestido/manto: o feijão abre embaixo e cobre parte da perna
      const desce = p.roupa.tipo === "manto" ? u(0.34) : u(0.2), abre = p.roupa.tipo === "manto" ? 1.25 : 1.45;
      feijao(gg, [base[0], base[1] + desce], cima, lb * abre, lt);
    };
    // mapa de normais do corpo
    const cx = (base[0] + cima[0]) / 2, cy = (base[1] + cima[1]) / 2, ang = Math.atan2(cima[0] - base[0], base[1] - cima[1]);
    const alt = Math.hypot(cima[0] - base[0], cima[1] - base[1]);
    normal(cx, cy + u(0.03), lb * 1.25, alt * 0.66, ang, () => caminho(gn));
    g.save(); caminho(g); g.fillStyle = corRoupa; g.fill(); g.clip();
    const fx = cx + lado * lb * 0.5; // linha do meio da frente (vira com o corpo)
    const mostraFrente = frenteK > -0.25;
    const roupa = p.roupa.tipo;
    if (roupa === "listrada") { g.fillStyle = cor2; for (let k = -6; k < 12; k++) { g.save(); g.translate(cx, cy); g.rotate(ang); g.fillRect(-lb * 2, -alt * 0.9 + k * u(0.085), lb * 4, u(0.042)); g.restore(); } }
    if (roupa === "pijama") { g.fillStyle = mistura(corRoupa, "#ffffff", 0.45); for (let k = -6; k < 7; k++) g.fillRect(cx + k * u(0.07), cy - alt, u(0.025), alt * 2); }
    // calça/short: faixa de baixo
    if (!saia) { g.fillStyle = p.calca; g.save(); g.translate(base[0], base[1]); g.rotate(ang); g.fillRect(-lb * 1.5, -alt * 0.3, lb * 3, alt); g.restore();
      g.strokeStyle = escurece(p.calca, 0.7); g.lineWidth = u(0.012); g.save(); g.translate(base[0], base[1]); g.rotate(ang); g.beginPath(); g.moveTo(-lb * 1.5, -alt * 0.3); g.lineTo(lb * 1.5, -alt * 0.3); g.stroke(); g.restore(); }
    if (roupa === "jaleco" && mostraFrente) {
      // jaleco branco: camisa (cor2) no V, gravata, abertura e bolsos
      g.fillStyle = cor2; g.beginPath(); g.moveTo(fx - u(0.075), cima[1]); g.lineTo(fx + u(0.075), cima[1]); g.lineTo(fx, cima[1] + u(0.17)); g.closePath(); g.fill();
      tinta(0.014); g.beginPath(); g.moveTo(fx - u(0.075), cima[1]); g.lineTo(fx, cima[1] + u(0.17)); g.lineTo(fx + u(0.075), cima[1]); g.stroke();
      g.beginPath(); g.moveTo(fx, cima[1] + u(0.17)); g.lineTo(fx + u(0.005), base[1]); g.stroke();
      [[-1, 0.34], [1, 0.34], [-1, 0.13]].forEach(([s, y]) => { g.strokeRect(fx + s * u(0.1) - u(0.045), base[1] - u(y as number) , u(0.09), u(0.07)); });
      g.fillStyle = "#3b6fd1"; g.fillRect(fx - u(0.1) - u(0.03), base[1] - u(0.37), u(0.012), u(0.05)); g.fillStyle = "#e8425a"; g.fillRect(fx - u(0.1) - u(0.01), base[1] - u(0.37), u(0.012), u(0.05));
    }
    if (roupa === "terno" && mostraFrente) {
      g.fillStyle = "#f4f1ea"; g.beginPath(); g.moveTo(fx - u(0.08), cima[1]); g.lineTo(fx + u(0.08), cima[1]); g.lineTo(fx, cima[1] + u(0.24)); g.closePath(); g.fill();
      tinta(0.014); g.stroke();
      g.strokeStyle = escurece(corRoupa, 0.6); g.beginPath(); g.moveTo(fx, cima[1] + u(0.24)); g.lineTo(fx, base[1]); g.stroke();
    }
    const gravata = per.gravata || (roupa === "terno" ? (p.roupa.cor2 || "#c0392b") : roupa === "jaleco" ? "#d62839" : null);
    if (gravata && mostraFrente) {
      g.fillStyle = gravata; g.beginPath(); g.moveTo(fx - u(0.022), cima[1] + u(0.012)); g.lineTo(fx + u(0.022), cima[1] + u(0.012)); g.lineTo(fx + u(0.03), cima[1] + u(0.2)); g.lineTo(fx, cima[1] + u(0.24)); g.lineTo(fx - u(0.03), cima[1] + u(0.2)); g.closePath(); g.fill(); tinta(0.012); g.stroke();
    }
    const extras = per.extras || [];
    if (extras.includes("cracha") && mostraFrente) { const x0 = fx + u(0.09), y0 = cima[1] + u(0.12); g.fillStyle = "#ffffff"; g.fillRect(x0, y0, u(0.075), u(0.06)); g.fillStyle = "#3b6fd1"; g.fillRect(x0, y0, u(0.075), u(0.016)); tinta(0.01); g.strokeRect(x0, y0, u(0.075), u(0.06)); }
    if (extras.includes("estetoscopio") && mostraFrente) {
      g.strokeStyle = "#2a2d35"; g.lineWidth = u(0.018); g.beginPath(); g.moveTo(fx - u(0.12), cima[1] - u(0.01)); g.quadraticCurveTo(fx - u(0.13), cima[1] + u(0.2), fx - u(0.06), cima[1] + u(0.27)); g.stroke();
      g.beginPath(); g.moveTo(fx + u(0.12), cima[1] - u(0.01)); g.quadraticCurveTo(fx + u(0.12), cima[1] + u(0.14), fx + u(0.05), cima[1] + u(0.22)); g.stroke();
      g.fillStyle = "#c0c4cc"; g.beginPath(); g.arc(fx - u(0.06), cima[1] + u(0.29), u(0.028), 0, Math.PI * 2); g.fill(); tinta(0.01); g.stroke();
    }
    if (roupa === "camiseta" && mostraFrente) { g.strokeStyle = escurece(corRoupa, 0.72); g.lineWidth = u(0.016); g.beginPath(); g.arc(fx, cima[1] - u(0.02), u(0.07), 0.25, Math.PI - 0.25); g.stroke(); }
    if (opt.uv > 0) { g.fillStyle = `rgba(150,255,90,${0.85 * opt.uv})`; [[-0.08, 0.3], [0.07, 0.42], [-0.02, 0.55]].forEach(([x, y]) => { g.beginPath(); g.ellipse(fx + u(x), base[1] - u(y), u(0.03), u(0.024), 0.4, 0, Math.PI * 2); g.fill(); }); }
    g.restore();
    caminho(g); tinta(); g.stroke();
    if (costasC) { mochila(); capa(); }
  };

  // ---------- cabeça
  // ---------- cabelo (como nas referências: UMA peça chapada, cor fosca, sem brilho de "capacete"; silhueta
  // irregular com tufos que passam do contorno da cabeça no espetado/cacheado; franja com pontas que balançam;
  // poucos traços finos de fio. Nos lisos o cabelo fica dentro do contorno da cabeça, que passa por cima.)
  const estC = p.cabelo.estilo;
  const temCabelo = estC !== "careca" && p.chapeu !== "touca" && p.chapeu !== "capuz";
  const corC = p.cabelo.cor, corEsc = escurece(corC, 0.68), corClara = mistura(corC, "#ffffff", 0.35);
  const trasK = Math.max(0, Math.min(1, (0.35 - frenteK) / 1.1)); // 0 de frente, 1 de costas
  const kF = Math.max(0.35, Math.min(1, 0.45 + 0.55 * Math.abs(frenteK)));
  const fxr = lado * 0.62;
  const balanco = (i: number) => (F.atraso || 0) * 0.35 + Math.sin(t * 2.1 + i * 1.3) * 0.02;
  const naCabeca = (gg: Ctx, f: () => void) => { gg.save(); gg.translate(hc[0], hc[1]); gg.rotate(roll); gg.scale(r, r); f(); gg.restore(); };
  const lw = (w: number) => u(w) / r;
  const volume = estC === "espetado" || estC === "cacheado"; // passa do contorno da cabeça
  const yBase = (estC === "espetado" ? -0.42 : estC === "coque" ? -0.42 : estC === "cacheado" ? -0.3 : -0.34) + trasK * 0.72;
  /** altura da linha do cabelo em x (do lado de trás da cabeça desce até a nuca) */
  const linhaY = (x: number) => {
    const lateral = lado === 0 ? 0 : Math.max(0, Math.min(1, -x * Math.sign(lado) * 1.5 * Math.min(1, Math.abs(lado) * 1.6)));
    const w = lateral * lateral * (3 - 2 * lateral);
    let y = yBase + (0.36 - yBase) * w;
    if (trasK < 0.6) { // franja: pontas/ondas em volta do centro do rosto
      const d0 = (x - fxr) / kF, forca = 1 - trasK / 0.6;
      if (estC === "espetado") { [-0.52, -0.24, 0.04, 0.3, 0.55].forEach((c, i) => { const d = Math.abs(d0 - c - balanco(i)) / 0.15; if (d < 1) y += (0.16 + (i % 2) * 0.06) * forca * Math.pow(1 - d, 0.75); }); }
      else if (estC === "cacheado") y += 0.06 * forca * Math.abs(Math.sin(d0 * 9));
      else if (estC === "coque") y -= 0.07 * forca * Math.max(0, 1 - Math.abs(d0 - 0.12) / 0.25); // risca no meio
      else { [-0.32, 0.02, 0.34].forEach((c, i) => { const d = Math.abs(d0 - c - balanco(i) * 0.5) / 0.19; if (d < 1) y += (estC === "longo" ? 0.08 : 0.065) * forca * Math.sin((1 - d) * Math.PI / 2); }); }
    }
    return Math.min(y, Math.sqrt(Math.max(0, 1 - x * x)) * 0.985);
  };
  /** raio do contorno de cima no ângulo a (tufos irregulares no espetado, cachos no cacheado) */
  const raioCima = (a: number) => {
    if (estC === "espetado") {
      const base = -Math.PI / 2 - lado * 0.35; let k = 0;
      [-1.3, -0.95, -0.6, -0.25, 0.1, 0.45, 0.8, 1.15].forEach((o, j) => { const d = (a - (base + o)) / 0.19; if (Math.abs(d) < 1) { const pico = 0.14 + ((j * 7) % 5) * 0.035; k = Math.max(k, pico * (1 - Math.abs(d + 0.25 * Math.sign(lado || 1))) ); } });
      return 1.02 + Math.max(0, k);
    }
    if (estC === "cacheado") return 1.04 + 0.07 * Math.abs(Math.sin(a * 8));
    return 0.995;
  };
  const silhueta = (gg: Ctx) => {
    const X = 0.985, N = 60, M = 90;
    gg.beginPath();
    for (let i = 0; i <= N; i++) { const x = -X + (2 * X * i) / N; if (i) gg.lineTo(x, linhaY(x)); else gg.moveTo(x, linhaY(x)); }
    const aR = Math.atan2(linhaY(X), X), aL0 = Math.atan2(linhaY(-X), -X), aL = aL0 > aR ? aL0 - Math.PI * 2 : aL0;
    for (let i = 0; i <= M; i++) { const a = aR + ((aL - aR) * i) / M, rr = raioCima(a); gg.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    gg.closePath();
  };
  const cabeloTras = () => {
    if (!temCabelo || estC !== "coque") return;
    const bx = hc[0] - lado * r * 0.35, by = hc[1] - r * (1.02 - trasK * 0.2);
    g.beginPath(); g.arc(bx, by, r * 0.34, 0, Math.PI * 2); g.fillStyle = corC; g.fill(); tinta(); g.stroke();
    g.strokeStyle = corEsc; g.lineWidth = u(0.012); g.beginPath(); g.arc(bx, by, r * 0.2, Math.PI * 1.05, Math.PI * 1.8); g.stroke();
  };
  const cabeloFrente = () => {
    if (!temCabelo) return;
    naCabeca(g, () => {
      silhueta(g); g.fillStyle = corC; g.fill();
      // fios: poucos traços finos e curtos saindo da franja para cima, e dois riscos claros de luz
      g.save(); silhueta(g); g.clip(); g.lineCap = "round";
      if (trasK < 0.6) {
        g.strokeStyle = corEsc; g.lineWidth = lw(0.012);
        [[-0.3, 0.42], [0.08, 0.5], [0.38, 0.36]].forEach(([o, h]) => { const x = fxr + o * kF, y = linhaY(x); g.beginPath(); g.moveTo(x, y - 0.05); g.quadraticCurveTo(x - 0.06 - lado * 0.05, y - h * 0.6, x - 0.02 - lado * 0.12, y - h); g.stroke(); });
      }
      g.strokeStyle = corClara; g.lineWidth = lw(0.016);
      [[-0.45, -0.72, -0.2, -0.86], [-0.12, -0.8, 0.12, -0.88]].forEach(([x0, y0, x1, y1]) => { g.beginPath(); g.moveTo(x0 - lado * 0.2, y0); g.quadraticCurveTo((x0 + x1) / 2 - lado * 0.2, Math.min(y0, y1) - 0.05, x1 - lado * 0.2, y1); g.stroke(); });
      g.restore();
      silhueta(g); g.lineWidth = lw(0.022); g.strokeStyle = TINTA; g.lineJoin = "round"; g.stroke();
    });
    // nos lisos o contorno da cabeça passa por cima do cabelo (como nas referências)
    if (!volume) { g.beginPath(); g.arc(hc[0], hc[1], r, 0, Math.PI * 2); tinta(); g.stroke(); }
  };

  const cabeca = () => {
    const costas = frenteK < -0.2;
    // mapa de normais da cabeça
    if (temCapuz && !costas) { const cx = hc[0] - lado * r * 0.3; normal(cx, hc[1], r * 1.16, r * 1.16); g.beginPath(); g.arc(cx, hc[1] - r * 0.02, r * 1.16, 0, Math.PI * 2); g.fillStyle = escurece(corCapuz, 0.55); g.fill(); tinta(); g.stroke(); } // forro do capuz
    cabeloTras();
    normal(hc[0], hc[1], r, r);
    g.beginPath(); g.arc(hc[0], hc[1], r, 0, Math.PI * 2);
    const raiva = F.raiva || 0;
    g.fillStyle = raiva > 0 ? mistura(pele, "#ff6b6b", raiva * 0.35) : pele; g.fill();
    // rosto
    const k = Math.max(0.3, Math.min(1, 0.45 + 0.55 * Math.abs(frenteK))); // espaçamento encolhe de perfil
    const ox = hc[0] + lado * r * 0.62, oy = hc[1] + Math.max(-0.2, Math.min(0.3, pitch)) * r * 0.35;
    if (!costas) {
      g.save(); g.beginPath(); g.arc(hc[0], hc[1], r, 0, Math.PI * 2); g.clip();
      g.translate(ox, oy); g.rotate(roll);
      const E2 = (dx: number) => dx * k;
      const sus = F.expr === "surpreso";
      const olhar = [F.olhar.x * u(0.012), -F.olhar.y * u(0.012)];
      // bochechas (alegre)
      if (F.alegre || F.expr === "feliz") { g.fillStyle = "rgba(255,120,140,0.35)"; [-1, 1].forEach((s) => { g.beginPath(); g.ellipse(E2(s * u(0.15)), u(0.065), u(0.05), u(0.03), 0, 0, Math.PI * 2); g.fill(); }); }
      // olhos
      [-1, 1].forEach((s, i) => {
        const ex = E2(s * u(0.095)), ey = -u(0.02);
        g.save(); g.translate(ex, ey);
        if (F.pisca && !sus) { tinta(0.016); g.beginPath(); g.moveTo(-u(0.03), 0); g.quadraticCurveTo(0, u(0.012), u(0.03), 0); g.stroke(); }
        else if (F.alegre) { tinta(0.017); g.beginPath(); g.arc(0, u(0.012), u(0.03), Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
        else if (sus) { g.fillStyle = "#ffffff"; g.beginPath(); g.ellipse(0, 0, u(0.05) * k, u(0.058), 0, 0, Math.PI * 2); g.fill(); tinta(0.012); g.stroke(); g.fillStyle = TINTA; g.beginPath(); g.arc(olhar[0], olhar[1], u(0.018), 0, Math.PI * 2); g.fill(); }
        else { g.fillStyle = TINTA; g.beginPath(); g.ellipse(olhar[0], olhar[1], u(0.022) * (0.7 + 0.3 * k), u(F.expr === "bravo" ? 0.026 : 0.033), 0, 0, Math.PI * 2); g.fill(); }
        // sobrancelha
        const b = F.brow[i] * (s < 0 ? 1 : -1), by = -u(0.075) - (sus ? u(0.025) : 0) + (F.expr === "bravo" ? u(0.012) : 0);
        tinta(F.expr === "bravo" ? 0.024 : 0.018); g.beginPath(); g.save(); g.translate(0, by); g.rotate(s * b * 0.9);
        g.moveTo(-u(0.038), 0); g.lineTo(u(0.038), 0); g.stroke(); g.restore();
        g.restore();
      });
      // óculos
      if (p.rosto?.oculos) { tinta(0.012); [-1, 1].forEach((s) => { g.beginPath(); g.ellipse(E2(s * u(0.095)), -u(0.02), u(0.06) * k, u(0.055), 0, 0, Math.PI * 2); g.stroke(); }); g.beginPath(); g.moveTo(E2(-u(0.035)), -u(0.03)); g.lineTo(E2(u(0.035)), -u(0.03)); g.stroke(); }
      // boca
      const v = F.boca, humor = F.expr === "feliz" || F.alegre ? 1 : F.expr === "triste" ? -1 : F.expr === "bravo" ? -0.6 : 0.25;
      const my = u(0.1);
      g.save(); g.translate(0, my);
      if (v === "fecha" || v === "M") {
        if (sus) { g.fillStyle = TINTA; g.beginPath(); g.ellipse(0, 0, u(0.022) * k, u(0.028), 0, 0, Math.PI * 2); g.fill(); }
        else { tinta(0.016); g.beginPath(); const w = u(0.055) * k; g.moveTo(-w, -humor * u(0.012)); g.quadraticCurveTo(0, humor * u(0.03), w, -humor * u(0.012)); g.stroke(); }
      } else {
        const [bw, bh] = v === "A" ? [0.055, 0.05] : v === "E" ? [0.062, 0.032] : v === "I" ? [0.058, 0.022] : v === "O" ? [0.032, 0.042] : [0.022, 0.03];
        const w = u(bw) * k, hh = u(bh);
        g.beginPath();
        if (v === "O" || v === "U") g.ellipse(0, hh * 0.3, w, hh * 0.7, 0, 0, Math.PI * 2);
        else { g.moveTo(-w, 0); g.quadraticCurveTo(0, -hh * 0.18 * (humor < 0 ? -1 : 1), w, 0); g.quadraticCurveTo(w * 0.9, hh * 1.2, 0, hh * 1.25); g.quadraticCurveTo(-w * 0.9, hh * 1.2, -w, 0); }
        g.closePath(); g.fillStyle = "#3a1d24"; g.fill();
        g.save(); g.clip(); g.fillStyle = "#e8737f"; g.beginPath(); g.ellipse(0, hh * 1.1, w * 0.6, hh * 0.45, 0, 0, Math.PI * 2); g.fill();
        if (F.alegre && v !== "O" && v !== "U") { g.fillStyle = "#ffffff"; g.fillRect(-w, -hh * 0.1, w * 2, hh * 0.32); } g.restore();
      }
      g.restore();
      if (p.rosto?.bigode) { g.fillStyle = p.cabelo.cor === "#ffffff" ? "#cfcfcf" : p.cabelo.cor; g.beginPath(); g.ellipse(-u(0.032) * k, my - u(0.03), u(0.038) * k, u(0.017), -0.25, 0, Math.PI * 2); g.ellipse(u(0.032) * k, my - u(0.03), u(0.038) * k, u(0.017), 0.25, 0, Math.PI * 2); g.fill(); }
      if (p.rosto?.barba) { g.fillStyle = p.cabelo.cor; g.beginPath(); g.arc(0, 0, r * 1.02, 0.25, Math.PI - 0.25); g.quadraticCurveTo(-u(0.06), my + u(0.02), 0, my + u(0.05)); g.quadraticCurveTo(u(0.06), my + u(0.02), r * 0.96, u(0.08)); g.fill(); }
      g.restore();
    }
    // contorno da cabeça; o cabelo da frente (calota, costeletas e mechas) vem por cima
    g.beginPath(); g.arc(hc[0], hc[1], r, 0, Math.PI * 2); tinta(); g.stroke();
    if (costas) cabeloComprido(); // de costas o cabelo comprido cobre a nuca (vem depois da cabeça)
    cabeloFrente();
    if (temCapuz) capuz(costas, k);
    chapeu();
  };

  // capuz: chapa com furo. O pano inteiro é pintado numa tela à parte e o furo do rosto é recortado onde o rosto
  // aponta: de frente emoldura o rosto, de perfil cobre nuca e orelha, de costas cobre a cabeça toda.
  const capuz = (costas: boolean, k: number) => {
    const cx = hc[0] - lado * r * 0.22, fx = hc[0] + lado * r * 0.5, fy = hc[1] + r * 0.1;
    if (!costas && p.cabelo.estilo !== "careca") { // franja aparecendo debaixo do capuz
      g.save(); g.beginPath(); g.arc(hc[0], hc[1], r, 0, Math.PI * 2); g.clip();
      g.beginPath(); g.ellipse(fx, hc[1] - r * 0.78, r * 0.95 * k, r * 0.42, 0, 0, Math.PI * 2); g.fillStyle = p.cabelo.cor; g.fill();
      g.strokeStyle = escurece(p.cabelo.cor, 0.68); g.lineWidth = u(0.01); [-0.3, 0, 0.3].forEach((o) => { g.beginPath(); g.moveTo(fx + o * r * k, hc[1] - r * 0.38); g.lineTo(fx + o * r * k - r * 0.06, hc[1] - r * 0.6); g.stroke(); });
      g.restore();
    }
    const L = telaCapuz(g.canvas.width, g.canvas.height);
    L.beginPath(); L.arc(cx, hc[1] - r * 0.02, r * 1.16, 0, Math.PI * 2);
    if (costas) { L.moveTo(cx - r * 0.3, hc[1] - r * 1.1); L.quadraticCurveTo(cx, hc[1] - r * 1.45, cx + r * 0.3, hc[1] - r * 1.1); }
    L.fillStyle = corCapuz; L.fill(); L.strokeStyle = TINTA; L.lineWidth = u(LT); L.lineJoin = "round"; L.stroke();
    L.save(); L.globalCompositeOperation = "source-atop"; L.strokeStyle = escurece(corCapuz, 0.75); L.lineWidth = u(0.014);
    if (costas) { L.beginPath(); L.moveTo(cx, hc[1] - r * 1.3); L.quadraticCurveTo(cx + r * 0.04, hc[1], cx, hc[1] + r * 1.1); L.stroke(); }
    else { L.beginPath(); L.ellipse(fx, fy, r * 0.88 * k + u(0.03), r * 0.96, 0, Math.PI * 1.05, Math.PI * 1.95); L.stroke(); }
    L.restore();
    if (!costas) {
      L.save(); L.globalCompositeOperation = "destination-out"; L.beginPath(); L.ellipse(fx, fy, r * 0.84 * k, r * 0.9, 0, 0, Math.PI * 2); L.fill(); L.restore();
      L.save(); L.globalCompositeOperation = "source-atop"; L.beginPath(); L.ellipse(fx, fy, r * 0.84 * k, r * 0.9, 0, 0, Math.PI * 2); L.strokeStyle = TINTA; L.lineWidth = u(LT) * 2; L.stroke(); L.restore();
    }
    g.drawImage(L.canvas, 0, 0);
    if (!costas) { // laço no pescoço
      const lx = hc[0] + lado * r * 0.35, ly = hc[1] + r * 1.08;
      [-1, 1].forEach((sd) => { g.beginPath(); g.ellipse(lx + sd * r * 0.16, ly, r * 0.15, r * 0.08, sd * 0.4, 0, Math.PI * 2); g.fillStyle = corCapuz; g.fill(); tinta(0.012); g.stroke(); });
    }
  };

  const chapeu = () => {
    const ch = p.chapeu; if (!ch) return;
    const cor = p.corChapeu || "#d62839";
    g.save(); g.translate(hc[0], hc[1]); g.rotate(roll);
    if (ch === "touca") { // touca de bolinhas cobrindo o alto da cabeça
      g.beginPath(); g.moveTo(-r * 1.06, -r * 0.18); g.bezierCurveTo(-r * 1.15, -r * 1.35, r * 1.15, -r * 1.35, r * 1.06, -r * 0.18); g.quadraticCurveTo(0, -r * 0.34, -r * 1.06, -r * 0.18); g.closePath();
      g.fillStyle = cor; g.fill(); g.save(); g.clip(); g.fillStyle = "#ffffff"; for (let y = -1.3; y < 0; y += 0.22) for (let x = -1.2; x < 1.2; x += 0.24) { g.beginPath(); g.arc(r * (x + (Math.round(y * 5) % 2 ? 0.12 : 0)), r * y, r * 0.05, 0, Math.PI * 2); g.fill(); } g.restore(); tinta(); g.stroke();
      g.beginPath(); g.moveTo(-r * 1.06, -r * 0.18); g.quadraticCurveTo(0, -r * 0.34, r * 1.06, -r * 0.18); g.lineWidth = u(0.05); g.strokeStyle = escurece(cor, 0.8); g.stroke(); tinta(0.014); g.stroke();
    }
    if (ch === "bone") {
      // boné chapado: copa que assenta no alto da cabeça (um pouco maior que ela) até a faixa; costura, botão;
      // aba que fica do lado do rosto (meia-lua de frente, bico para fora de perfil); de costas só a copa
      const R1 = r * 1.06, yb = -r * 0.28, xb = Math.sqrt(R1 * R1 - yb * yb);
      const a0 = Math.atan2(yb, xb), a1 = Math.atan2(yb, -xb);
      const copa = () => { g.beginPath(); g.moveTo(xb, yb); g.arc(0, 0, R1, a0, a1, true); g.quadraticCurveTo(0, yb + r * 0.07, xb, yb); g.closePath(); };
      copa(); g.fillStyle = cor; g.fill();
      g.save(); copa(); g.clip();
      g.strokeStyle = escurece(cor, 0.72); g.lineWidth = u(0.045); g.beginPath(); g.moveTo(-xb, yb); g.quadraticCurveTo(0, yb + r * 0.07, xb, yb); g.stroke(); // faixa
      g.lineWidth = u(0.01); const fx0 = lado * r * 0.55; g.beginPath(); g.moveTo(-lado * r * 0.25, -R1); g.quadraticCurveTo(fx0 * 0.6, -r * 0.7, fx0, yb); g.stroke(); // costura
      g.strokeStyle = "rgba(255,255,255,0.25)"; g.lineWidth = u(0.02); g.beginPath(); g.arc(0, 0, R1 * 0.82, Math.PI * 1.2, Math.PI * 1.4); g.stroke();
      g.restore();
      copa(); tinta(); g.stroke();
      g.beginPath(); g.arc(-lado * r * 0.25, -R1 + r * 0.02, r * 0.06, 0, Math.PI * 2); g.fillStyle = escurece(cor, 0.85); g.fill(); tinta(0.012); g.stroke();
      if (frenteK > -0.3) {
        const corAba = mistura(cor, "#ffffff", 0.08);
        g.beginPath();
        if (Math.abs(lado) < 0.55) { // de frente: meia-lua embaixo da faixa, larga, que acompanha o rosto
          const cx = lado * r * 0.5, w = r * (0.52 + 0.3 * kF);
          g.moveTo(cx - w, yb); g.quadraticCurveTo(cx, yb + r * 0.62, cx + w, yb); g.quadraticCurveTo(cx, yb + r * 0.16, cx - w, yb);
        } else { // de perfil: bico que sai para o lado do rosto
          const s = Math.sign(lado);
          g.moveTo(s * r * 0.45, yb - r * 0.02); g.quadraticCurveTo(s * r * 1.25, yb - r * 0.02, s * r * 1.5, yb + r * 0.12); g.quadraticCurveTo(s * r * 1.1, yb + r * 0.16, s * r * 0.55, yb + r * 0.1); g.closePath();
        }
        g.closePath(); g.fillStyle = corAba; g.fill(); tinta(); g.stroke();
      }
    }
    if (ch === "boina") { g.beginPath(); g.ellipse(r * 0.1, -r * 0.75, r * 1.05, r * 0.36, -0.15, 0, Math.PI * 2); g.fillStyle = cor; g.fill(); tinta(); g.stroke(); g.beginPath(); g.moveTo(r * 0.1, -r * 1.1); g.lineTo(r * 0.14, -r * 1.25); tinta(0.03); g.stroke(); }
    if (ch === "coroa") { g.beginPath(); g.moveTo(-r * 0.6, -r * 0.8); for (let i = 0; i <= 4; i++) { const x = -r * 0.6 + i * r * 0.3; g.lineTo(x, i % 2 ? -r * 1.05 : -r * 1.38); } g.lineTo(r * 0.6, -r * 0.8); g.closePath(); g.fillStyle = "#ffc93c"; g.fill(); tinta(); g.stroke(); }
    if (ch === "bruxa") { g.beginPath(); g.ellipse(0, -r * 0.7, r * 1.45, r * 0.22, 0, 0, Math.PI * 2); g.fillStyle = cor; g.fill(); tinta(); g.stroke(); g.beginPath(); g.moveTo(-r * 0.75, -r * 0.75); g.quadraticCurveTo(-r * 0.2, -r * 1.6, r * 0.55, -r * 2.1); g.quadraticCurveTo(r * 0.2, -r * 1.4, r * 0.75, -r * 0.75); g.closePath(); g.fill(); g.stroke(); }
    g.restore();
  };

  // ---------- ordem por profundidade (o que está mais longe da câmera é desenhado antes)
  const itens: { z: number; f: () => void }[] = [
    { z: Math.max(prof(S.joelho[0]), prof(S.tornozelo[0])) - 1, f: () => perna(0) },
    { z: Math.max(prof(S.joelho[1]), prof(S.tornozelo[1])) - 1, f: () => perna(1) },
    { z: 0, f: corpo },
    { z: 0.25, f: cabeca },
  ];
  [0, 1].forEach((i) => { const zf = Math.max(prof(S.cotovelo[i]), prof(S.mao[i])) - S.pelvis[2]; itens.push({ z: zf < -0.04 ? -0.5 : zf > 0.2 && S.mao[i][1] > S.pescoco[1] - 0.05 && prof(S.mao[i]) > S.cabeca[2] + 0.15 ? 0.5 : 0.1 + zf * 0.01, f: () => { braco(i); } }); });
  itens.sort((a, b) => a.z - b.z).forEach((it) => it.f());
  void t;
  return { cabeca: [(hc[0] - CW / 2) / PX, (CH - hc[1]) / PX - CHAO] as Pt };
}

// ---------------------------------------------------------------- componente
const sombraMat = new THREE.MeshBasicMaterial({ color: "#000", transparent: true, opacity: 0.28, depthWrite: false });
const geoSombra = new THREE.CircleGeometry(1, 28);

export const BonecoCartao: React.FC<{ per: Personagem; x: number; z: number; rumo: number; acao: string; t: number; fala: number; escala: number; pose?: Pose3D & { uv?: number; segura?: string } }> = ({ per, x, z, rumo, acao, t, fala, escala, pose = {} }) => {
  const { camera } = useThree();
  const p = useMemo(() => pecasDe(per), [per]);
  const tela = useMemo(() => {
    const mk = () => { const c = document.createElement("canvas"); c.width = CW; c.height = CH; return c; };
    const cor = mk(), nor = mk();
    const tc = new THREE.CanvasTexture(cor); tc.colorSpace = THREE.SRGBColorSpace; tc.anisotropy = 4;
    const tn = new THREE.CanvasTexture(nor);
    const m = new THREE.MeshStandardMaterial({ map: tc, normalMap: tn, transparent: true, alphaTest: 0.35, roughness: 0.78, metalness: 0, side: THREE.DoubleSide, emissive: "#ffffff", emissiveMap: tc, emissiveIntensity: 0.16, envMapIntensity: 0.55 });
    const prof = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tc, alphaTest: 0.35 });
    return { cor, nor, g: cor.getContext("2d")!, gn: nor.getContext("2d")!, tc, tn, m, prof };
  }, []);
  const sem = pose.semente ?? per.id.length * 3;
  const R = rigPalito({ acao: String(acao), fala, boca: pose.boca, silaba: pose.silaba, ouvindo: pose.ouvindo, semente: sem, andar: per.andar, olharYaw: pose.olharYaw, vel: pose.vel, t });
  const alt = (p.altura ?? 1) * escala;
  // cartão gira para a câmera (só no eixo Y); o boneco desenhado gira o "rumo" relativo à câmera
  const camYaw = Math.atan2(camera.position.x - x, camera.position.z - z);
  const S = esqueleto(R, rumo - camYaw);
  const info = pintar(tela.g, tela.gn, S, R.rosto, p, per, t, { uv: (pose as { uv?: number }).uv ?? 0, segura: (pose as { segura?: string }).segura });
  tela.tc.needsUpdate = true; tela.tn.needsUpdate = true;
  const sq = [R.raiz.escXZ, R.raiz.escY];
  const [hx, hy] = info.cabeca;
  return (
    <group position={[x, 0, z]} scale={alt}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]} scale={[0.36 * (1 - Math.min(0.5, R.raiz.y)), 0.2 * (1 - Math.min(0.5, R.raiz.y)), 1]} geometry={geoSombra} material={sombraMat} />
      {R.raiz.apoio && <group rotation={[0, rumo, 0]}><Apoio3D tipo={R.raiz.apoio} assento={R.raiz.assento ?? 0.25} /></group>}
      <group rotation={[0, camYaw, 0]}>
        <mesh position={[0, H / 2 - CHAO, 0]} scale={[sq[0], sq[1], 1]} material={tela.m} customDepthMaterial={tela.prof} castShadow receiveShadow>
          <planeGeometry args={[W, H]} />
        </mesh>
        <group position={[hx * sq[0], hy * sq[1], 0.05]} scale={RC / OSSO.cabecaR}>
          <Reacao3D acao={String(acao)} expr={R.rosto.expr} t={t} desde={R.rosto.desdeReacao} ouvindo={!!R.rosto.reage} />
        </group>
      </group>
    </group>
  );
};
