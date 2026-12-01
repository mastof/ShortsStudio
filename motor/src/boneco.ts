// Boneco 2D de peças, desenhado por código (Canvas2D), no jeito que funcionou para o colega:
// nada de recortar imagem gerada; cada peça (cabelo, chapéu, roupa, adereço, rosto) é desenhada aqui,
// então o boneco fica inteiro em qualquer vista (frente, 3/4, lado, costas) e em qualquer ação.
// Tela de desenho: 600 x 1000, sola dos pés em y = 975.
import { poseAcao, bracoNaTela, frente2DNaTela } from "./acoesCatalogo";
import { desenharApoio2D } from "./apoioAcao";
export type Vista = "frente" | "tres4" | "lado" | "costas";
export type Expressao = "feliz" | "neutro" | "triste" | "surpreso" | "bravo" | "pensando" | "dormindo" | "rindo";
/** Ações conhecidas pelo boneco 2D: as do catálogo (motor/catalogo/acoes.json) mais "fala". */
export type AcaoBoneco = string;
export type JeitoAndar = "normal" | "confiante" | "sorrateiro" | "cansado" | "saltitante";

export type Pecas = {
  pele: string;
  cabelo: { estilo: "curto" | "longo" | "cacheado" | "coque" | "careca" | "espetado"; cor: string };
  chapeu?: "bruxa" | "boina" | "bone" | "coroa" | "capuz" | "touca" | null;
  corChapeu?: string;
  roupa: { tipo: "camiseta" | "listrada" | "manto" | "vestido" | "jaleco" | "terno" | "pijama"; cor: string; cor2?: string };
  calca: string;
  sapato: string;
  rosto?: { bigode?: boolean; barba?: boolean; oculos?: boolean; sardas?: boolean; bochecha?: boolean };
  adereco?: "cajado" | "lanterna" | "livro" | "varinha" | "bolsa" | "espada" | "escudo" | "mochila" | null;
  altura?: number; // 0.85 .. 1.1
  animal?: "lobo";
};

export type Pose = { vista: Vista; espelho: boolean; acao: AcaoBoneco; andar: JeitoAndar; t: number; fala: number; expressao?: Expressao };

const TINTA = "#2a1f2e";

// tela auxiliar onde uma chapa com recorte é montada antes de ser colada no boneco
let camadaTela: HTMLCanvasElement | null = null;
function camada(w: number, h: number): CanvasRenderingContext2D {
  if (!camadaTela) camadaTela = document.createElement("canvas");
  if (camadaTela.width !== w || camadaTela.height !== h) { camadaTela.width = w; camadaTela.height = h; }
  const g = camadaTela.getContext("2d")!;
  g.resetTransform(); g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; g.clearRect(0, 0, w, h);
  return g;
}

function escurecer(c: string, k = 0.78) {
  const n = parseInt(c.slice(1), 16); const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return `rgb(${Math.round(r * k)},${Math.round(g * k)},${Math.round(b * k)})`;
}

/** Desenha o boneco em ctx (já limpo). contorno = espessura da tinta (0 = sem contorno, como no papel). */
export function desenharBoneco(ctx: CanvasRenderingContext2D, p: Pecas, pose: Pose, contorno = 9) {
  const { vista, acao, t } = pose;
  const alt = p.altura ?? 1;
  ctx.save();
  ctx.lineJoin = "round"; ctx.lineCap = "round";
  if (pose.espelho) { ctx.translate(600, 0); ctx.scale(-1, 1); }

  // ---------- ritmo do corpo
  const anda = acao === "anda" || acao === "corre";
  const vel = acao === "corre" ? 2.6 : pose.andar === "cansado" ? 1.0 : pose.andar === "sorrateiro" ? 1.1 : pose.andar === "saltitante" ? 1.7 : 1.5;
  const fase = t * vel * Math.PI * 2;
  const amp = acao === "corre" ? 0.75 : pose.andar === "confiante" ? 0.55 : pose.andar === "sorrateiro" ? 0.35 : pose.andar === "cansado" ? 0.25 : 0.42;
  let pulo = 0, incl = 0, agacha = 0, cabecaInc = 0;
  if (anda) { pulo = Math.abs(Math.sin(fase)) * (acao === "corre" ? 26 : pose.andar === "saltitante" ? 34 : 12); incl = acao === "corre" ? 0.16 : pose.andar === "confiante" ? -0.05 : pose.andar === "cansado" ? 0.1 : 0.03; }
  if (pose.andar === "sorrateiro" && anda) agacha = 40;
  if (pose.andar === "cansado" && anda) cabecaInc = 0.18;
  if (acao === "pula") pulo = Math.max(0, Math.sin((t * 1.6 % 1) * Math.PI)) * 160;
  if (acao === "comemora") pulo = Math.abs(Math.sin(t * 7)) * 50;
  if (acao === "ri") pulo = Math.abs(Math.sin(t * 16)) * 8;
  if (acao === "cochila") { cabecaInc = 0.25 + Math.sin(t * 1.2) * 0.06; }
  if (acao === "surpreso") pulo = Math.max(0, Math.sin(Math.min(1, t * 3) * Math.PI)) * 40;
  const resp = Math.sin(t * 2.2) * 4;

  // pernas e braços (ângulos em radianos; 0 = para baixo)
  let pernaE = 0, pernaD = 0, bracoE = 0.12, bracoD = -0.12, cotoveloE = 0, cotoveloD = 0;
  if (anda) { pernaE = Math.sin(fase) * amp; pernaD = -pernaE; bracoE = -Math.sin(fase) * amp * 1.1 + 0.1; bracoD = Math.sin(fase) * amp * 1.1 - 0.1; if (acao === "corre") { cotoveloE = cotoveloD = -1.2; } if (pose.andar === "sorrateiro") { cotoveloE = cotoveloD = -1.4; bracoE = 0.6; bracoD = -0.6 + Math.sin(fase) * 0.2; } }
  if (acao === "acena") { bracoD = -2.6 + Math.sin(t * 10) * 0.35; cotoveloD = -0.4; }
  if (acao === "aponta") { bracoD = -1.45; }
  if (acao === "comemora") { bracoE = 2.7 + Math.sin(t * 7) * 0.2; bracoD = -2.7 - Math.sin(t * 7) * 0.2; }
  if (acao === "pula") { bracoE = 2.2; bracoD = -2.2; pernaE = 0.3; pernaD = -0.3; }
  if (acao === "pensa") { bracoD = -0.4; cotoveloD = -2.4; }
  if (acao === "surpreso") { bracoE = 1.5; bracoD = -1.5; cotoveloE = 1.2; cotoveloD = -1.2; }
  if (acao === "triste") { bracoE = 0.05; bracoD = -0.05; cabecaInc = 0.15; }
  if (acao === "conjura") { bracoE = 1.6 + Math.sin(t * 6) * 0.25; bracoD = -1.6 - Math.sin(t * 6) * 0.25; cotoveloE = 0.5; cotoveloD = -0.5; }
  if (acao === "ri") { bracoE = 0.5; bracoD = -0.5; cotoveloE = 1.8; cotoveloD = -1.8; cabecaInc = -0.12; }
  if (acao === "fala") { bracoD = -0.35 + Math.sin(t * 3) * 0.25; cotoveloD = -0.9; }

  // ação do catálogo neutro (acoesCatalogo.ts): o braço 3D é projetado na vista do cartão (de frente o "abre"
  // aparece, de lado o "levanta para a frente"); o corpo inclina para onde dá para ver naquela vista
  const N = poseAcao(acao, t);
  let encurta = 0, kE = [1, 1], kD = [1, 1], joelhoE = 0, joelhoD = 0, cabDesce = 0, ombroSobe = 0;
  if (N) {
    const v = vista === "costas" ? "frente" : vista, deLado = vista === "lado" || vista === "tres4";
    const e = (!deLado && frente2DNaTela(N, 0)) || bracoNaTela(N.bE, -1, v), d = (!deLado && frente2DNaTela(N, 1)) || bracoNaTela(N.bD, 1, v);
    bracoE = e.ang; cotoveloE = e.cotovelo; kE = [e.k1, e.k2];
    bracoD = d.ang; cotoveloD = d.cotovelo; kD = [d.k1, d.k2];
    pulo = N.pulo * 610; agacha = N.agacha * 110 + (deLado ? 0 : Math.max(0, N.incl) * 40);
    // quadril baixo (senta, ajoelha, deita): de lado as pernas dobram para a frente; de frente elas encurtam (escorço)
    const queda = (1 - N.quadril) * 150 * alt, deitado = Math.abs(N.rotZ) > 0.3;
    if (deitado) pulo -= queda - Math.abs(Math.sin(N.rotZ)) * 55; else if (deLado) pulo -= queda; else encurta = queda;
    incl = deLado ? N.incl * (vista === "lado" ? 1 : 0.7) + N.lado * 0.3 : N.lado;
    cabecaInc = deLado ? N.cab.x * 0.8 + N.cab.z * 0.3 : -N.cab.z + N.cab.y * 0.35;
    cabDesce = deLado ? 0 : N.cab.x * 45 + Math.max(0, N.incl) * 30; ombroSobe = N.ombros * 16;
    if (deLado) { pernaE = -N.pE.a; pernaD = -N.pD.a; joelhoE = N.pE.j; joelhoD = N.pD.j; }
    else { pernaE = N.pE.a * 0.25; pernaD = -N.pD.a * 0.25; }
  }

  const H = 975, pernaComp = 150 * alt - agacha * 0.5 - encurta, troncoAlt = 190 * alt;
  const quadrilY = H - pernaComp - pulo + agacha * 0.3;
  const ombroY = quadrilY - troncoAlt + resp * 0.3;
  const cx = 300;
  const cabR = 150, cabY = ombroY - cabR + 30;
  const lado = vista === "lado", costas = vista === "costas", tres4 = vista === "tres4";
  const largOmbro = lado ? 40 : tres4 ? 72 : 85;
  const tinta = (lw = contorno) => { if (lw > 0) { ctx.strokeStyle = TINTA; ctx.lineWidth = lw; ctx.stroke(); } };
  const pinta = (cor: string) => { ctx.fillStyle = cor; ctx.fill(); };

  if (N?.def.apoio) desenharApoio2D(ctx, N.def.apoio, cx, H, N.def.apoio === "cama" ? H - 70 : quadrilY + 28, contorno, vista === "lado" || vista === "tres4");
  ctx.translate(cx, H); ctx.rotate(incl); ctx.translate(-cx, -H);
  // corpo inteiro girado em volta do quadril (deita, cai); encolhe um pouco para caber deitado na tela de 600 px
  if (N && N.rotZ) { const kz = 1 - 0.3 * Math.abs(Math.sin(N.rotZ)); ctx.translate(cx, quadrilY); ctx.rotate(-N.rotZ); ctx.scale(kz, kz); ctx.translate(-cx, -quadrilY); }

  // ---------- membros
  const membro = (x: number, y: number, ang: number, comp: number, larg: number, cor: string, cotov = 0, ponta?: (x: number, y: number) => void, k = [1, 1]) => {
    const mx = x + Math.sin(-ang) * comp * 0.5 * k[0], my = y + Math.cos(ang) * comp * 0.5 * k[0];
    const a2 = ang + cotov;
    const ex = mx + Math.sin(-a2) * comp * 0.5 * k[1], ey = my + Math.cos(a2) * comp * 0.5 * k[1];
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(mx, my); ctx.lineTo(ex, ey);
    if (contorno > 0) { ctx.strokeStyle = TINTA; ctx.lineWidth = larg + contorno * 2; ctx.stroke(); }
    ctx.strokeStyle = cor; ctx.lineWidth = larg; ctx.stroke();
    ponta?.(ex, ey);
  };
  const mao = (x: number, y: number) => { ctx.beginPath(); ctx.arc(x, y, 17, 0, Math.PI * 2); pinta(p.pele); tinta(contorno * 0.8); };
  const pe = (x: number, y: number, dir = 1) => { ctx.beginPath(); ctx.ellipse(x + (lado || tres4 ? 14 * dir : 0), y + 6, lado ? 38 : 30, 17, 0, 0, Math.PI * 2); pinta(p.sapato); tinta(contorno * 0.8); };
  const manga = p.roupa.tipo === "manto" || p.roupa.tipo === "jaleco" ? p.roupa.cor : p.roupa.tipo === "listrada" ? p.roupa.cor2 || "#ffffff" : p.roupa.cor;

  const pernas = () => {
    const sep = lado ? 4 : tres4 ? 24 : 34;
    membro(cx - sep, quadrilY, pernaE, pernaComp, 44, p.calca, anda ? Math.max(0, -Math.sin(fase)) * 0.6 : joelhoE, (x, y) => pe(x, y));
    membro(cx + sep, quadrilY, pernaD, pernaComp, 44, escurecer(p.calca, lado ? 0.85 : 1), anda ? Math.max(0, Math.sin(fase)) * 0.6 : joelhoD, (x, y) => pe(x, y));
  };
  const bracoTras = () => membro(cx - largOmbro + (lado ? 30 : 0), ombroY + 22 - ombroSobe, bracoE, 175 * alt, 38, lado || tres4 ? escurecer(manga, 0.85) : manga, cotoveloE, (x, y) => { mao(x, y); }, kE);
  const bracoFrente = () => membro(cx + largOmbro - (lado ? 30 : 0), ombroY + 22 - ombroSobe, bracoD, 175 * alt, 38, manga, cotoveloD, (x, y) => { aderecoNaMao(x, y); mao(x, y); }, kD);

  const aderecoNaMao = (x: number, y: number) => {
    if (!p.adereco || costas && p.adereco !== "cajado") return;
    ctx.save();
    if (p.adereco === "cajado") { ctx.beginPath(); ctx.moveTo(x, y + 230); ctx.lineTo(x, y - 300); ctx.strokeStyle = TINTA; ctx.lineWidth = 22 + contorno; if (contorno) ctx.stroke(); ctx.strokeStyle = "#8a5a3b"; ctx.lineWidth = 18; ctx.stroke(); ctx.beginPath(); ctx.arc(x, y - 315, 26, 0, Math.PI * 2); pinta("#9be7ff"); tinta(); }
    if (p.adereco === "lanterna") { ctx.beginPath(); ctx.roundRect(x - 26, y + 14, 52, 66, 10); pinta("#ffe680"); tinta(); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 14); ctx.strokeStyle = TINTA; ctx.lineWidth = 6; ctx.stroke(); }
    if (p.adereco === "livro") { ctx.beginPath(); ctx.roundRect(x - 40, y - 30, 80, 60, 6); pinta("#c0392b"); tinta(); }
    if (p.adereco === "varinha") { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 70, y - 90); ctx.strokeStyle = TINTA; ctx.lineWidth = 12; ctx.stroke(); ctx.beginPath(); ctx.arc(x + 74, y - 95, 12, 0, Math.PI * 2); pinta("#ffe066"); }
    if (p.adereco === "espada") { ctx.beginPath(); ctx.moveTo(x, y - 12); ctx.lineTo(x + 8, y - 230); ctx.lineTo(x + 16, y - 12); ctx.closePath(); pinta("#d9dee6"); tinta(); ctx.beginPath(); ctx.roundRect(x - 26, y - 18, 68, 16, 6); pinta("#8a5a3b"); tinta(); }
    if (p.adereco === "escudo") { ctx.beginPath(); ctx.arc(x, y + 10, 64, 0, Math.PI * 2); pinta("#8a5a3b"); tinta(); ctx.beginPath(); ctx.arc(x, y + 10, 22, 0, Math.PI * 2); pinta("#d9dee6"); tinta(contorno * 0.6); }
    if (p.adereco === "bolsa") { ctx.beginPath(); ctx.roundRect(x - 30, y + 10, 60, 50, 12); pinta("#b5651d"); tinta(); }
    ctx.restore();
  };

  // ---------- tronco
  const tronco = () => {
    const w = lado ? 120 : tres4 ? 160 : 180;
    const longo = p.roupa.tipo === "manto" || p.roupa.tipo === "vestido" || p.roupa.tipo === "jaleco";
    const baixo = longo ? quadrilY + pernaComp * (p.roupa.tipo === "vestido" ? 0.45 : 0.78) : quadrilY + 18;
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.42, ombroY + 10);
    ctx.quadraticCurveTo(cx - w * 0.52, (ombroY + baixo) / 2, cx - w * (longo ? 0.62 : 0.48), baixo);
    if (longo) { for (let i = 0; i <= 6; i++) { const x = cx - w * 0.62 + (w * 1.24 * i) / 6; ctx.lineTo(x, baixo + (i % 2 ? 14 : 0) + Math.sin(t * 3 + i) * 3); } }
    else ctx.lineTo(cx + w * 0.48, baixo);
    ctx.quadraticCurveTo(cx + w * 0.52, (ombroY + baixo) / 2, cx + w * 0.42, ombroY + 10);
    ctx.quadraticCurveTo(cx, ombroY - 18, cx - w * 0.42, ombroY + 10);
    ctx.closePath();
    pinta(p.roupa.cor);
    if (p.roupa.tipo === "listrada") {
      ctx.save(); ctx.clip();
      for (let y = ombroY + 22; y < baixo; y += 34) { ctx.fillStyle = p.roupa.cor2 || "#ffffff"; ctx.fillRect(cx - w, y, w * 2, 16); }
      ctx.restore();
    }
    if (p.roupa.tipo === "terno" && !costas) { ctx.save(); ctx.clip(); ctx.beginPath(); ctx.moveTo(cx - 30, ombroY); ctx.lineTo(cx, ombroY + 90); ctx.lineTo(cx + 30, ombroY); ctx.closePath(); pinta("#ffffff"); ctx.restore(); }
    if (p.roupa.tipo === "jaleco" && !costas) { ctx.beginPath(); ctx.moveTo(cx, ombroY + 10); ctx.lineTo(cx, baixo); ctx.strokeStyle = escurecer(p.roupa.cor, 0.8); ctx.lineWidth = 5; ctx.stroke(); }
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.42, ombroY + 10); ctx.quadraticCurveTo(cx - w * 0.52, (ombroY + baixo) / 2, cx - w * (longo ? 0.62 : 0.48), baixo);
    ctx.lineTo(cx + w * (longo ? 0.62 : 0.48), baixo); ctx.quadraticCurveTo(cx + w * 0.52, (ombroY + baixo) / 2, cx + w * 0.42, ombroY + 10);
    ctx.quadraticCurveTo(cx, ombroY - 18, cx - w * 0.42, ombroY + 10);
    tinta();
  };

  // ---------- chapas (modelo Live2D): cada peça é uma camada própria, pintada na ordem de profundidade da vista.
  // Uma peça com furo (o capuz que emoldura o rosto) é recortada na própria chapa e só então colada por cima,
  // assim o furo nunca "vaza" o que está atrás e a peça cobre exatamente o que deve cobrir.
  const chapa = (desenho: (g: CanvasRenderingContext2D) => void) => {
    const g = camada(ctx.canvas.width, ctx.canvas.height);
    g.setTransform(ctx.getTransform()); g.lineJoin = "round"; g.lineCap = "round";
    desenho(g);
    ctx.save(); ctx.resetTransform(); ctx.drawImage(g.canvas, 0, 0); ctx.restore();
  };
  // balanço com atraso: mechas, capa e coque seguem o corpo uns quadros depois (o pulo do passo chega atrasado)
  const atraso = anda ? Math.sin(fase - 1.1) : 0;
  const balCabelo = atraso * (acao === "corre" ? 0.09 : 0.05) + Math.sin(t * 1.3 + 0.8) * 0.015 + (acao === "pula" ? -Math.cos((t * 1.6 % 1) * Math.PI) * 0.06 : 0);
  const balCapa = (anda ? (acao === "corre" ? 0.32 : 0.16) + atraso * 0.06 : 0) + Math.sin(t * 1.9) * 0.025;
  const corCapuz = p.corChapeu || p.roupa.cor;
  const temCapuz = p.chapeu === "capuz";

  // mochila: chapa das costas. De costas fica por cima do tronco; de perfil espia atrás dele; de frente só as alças
  const mochila = () => {
    if (p.adereco !== "mochila") return;
    const cor = "#c8553d", balM = anda ? atraso * 4 : 0;
    if (costas) { ctx.beginPath(); ctx.roundRect(cx - 70, ombroY + 20 + balM, 140, 130, 26); pinta(cor); tinta(); ctx.beginPath(); ctx.roundRect(cx - 50, ombroY + 90 + balM, 100, 46, 12); pinta(escurecer(cor, 0.82)); tinta(contorno * 0.6); }
    else if (lado) { ctx.beginPath(); ctx.roundRect(cx - 118, ombroY + 18 + balM, 70, 128, 22); pinta(cor); tinta(); }
    else { for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(cx + sd * (tres4 ? 38 : 48), ombroY + 4); ctx.quadraticCurveTo(cx + sd * 58, ombroY + 70, cx + sd * 50, ombroY + 120); ctx.strokeStyle = escurecer(cor, 0.7); ctx.lineWidth = 14; ctx.stroke(); } }
  };

  // capa do capuz: pano que desce dos ombros; atrás do corpo (frente/3-4/lado) e por cima das costas (costas)
  const capa = () => {
    if (!temCapuz) return;
    const w = lado ? 120 : tres4 ? 170 : 200, baixo = quadrilY + pernaComp * 0.42;
    ctx.save();
    ctx.translate(cx, ombroY); ctx.rotate(lado ? balCapa : 0); ctx.translate(-cx, -ombroY);
    const tras = lado ? -38 : 0; // de perfil a capa fica pendurada nas costas
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.36 + tras, ombroY - 4);
    ctx.quadraticCurveTo(cx - w * 0.62 + tras, (ombroY + baixo) / 2, cx - w * 0.66 + tras * 1.6, baixo);
    for (let i = 1; i <= 6; i++) { const x = cx - w * 0.66 + tras * 1.6 + (w * 1.32 * i) / 6; ctx.lineTo(x, baixo + (i % 2 ? 12 : 0) + Math.sin(t * 3 + i) * 3); }
    ctx.quadraticCurveTo(cx + w * 0.62 + tras * 0.3, (ombroY + baixo) / 2, cx + w * 0.36 + tras * 0.3, ombroY - 4);
    ctx.closePath(); pinta(costas ? corCapuz : escurecer(corCapuz, 0.82)); tinta();
    if (costas) { ctx.beginPath(); ctx.moveTo(cx, ombroY + 30); ctx.lineTo(cx, baixo - 10); ctx.strokeStyle = escurecer(corCapuz, 0.78); ctx.lineWidth = 6; ctx.stroke(); } // a dobra do meio
    ctx.restore();
  };
  // laço do capuz no pescoço (na frente do peito)
  const laco = () => {
    if (!temCapuz || costas) return;
    const lx = cx + (lado ? 40 : tres4 ? 22 : 0), ly = ombroY + 40;
    for (const sd of lado ? [1] : [-1, 1]) { ctx.beginPath(); ctx.moveTo(lx, ly); ctx.quadraticCurveTo(lx + sd * 30, ly - 22, lx + sd * 34, ly + 4); ctx.quadraticCurveTo(lx + sd * 18, ly + 14, lx, ly); pinta(corCapuz); tinta(contorno * 0.6); }
    for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx + sd * 12 + Math.sin(t * 2.4 + sd) * 4, ly + 44); ctx.strokeStyle = corCapuz; ctx.lineWidth = 9; ctx.stroke(); }
  };

  // ---------- cabeça
  const cabeca = () => {
    ctx.save();
    ctx.translate(cx, ombroY + 10 + cabDesce); ctx.rotate(cabecaInc + (acao === "pensa" ? 0.1 : 0) + Math.sin(t * 1.7) * 0.03); ctx.translate(-cx, -(ombroY + 10));
    const off = lado ? 26 : tres4 ? 14 : 0; // a cabeça "vira" um pouco
    const hx = cx + off, hy = cabY;
    // ---- chapa de TRÁS (atrás da cabeça): cabelo comprido nas costas, coque, o forro do capuz
    if (costas && p.cabelo.estilo === "longo" && !temCapuz) { ctx.save(); ctx.translate(hx, hy - 40); ctx.rotate(balCabelo); ctx.translate(-hx, -(hy - 40)); ctx.beginPath(); ctx.ellipse(hx, hy + 70, cabR * 1.02, cabR * 1.15, 0, 0, Math.PI * 2); pinta(p.cabelo.cor); tinta(); ctx.restore(); }
    const coque = () => { const bx = hx - (lado ? 142 : tres4 ? 40 : 0), by = hy - cabR * (lado ? 0.55 : costas ? 0.5 : 0.95) - Math.max(0, atraso) * 6; ctx.beginPath(); ctx.arc(bx, by, 52, 0, Math.PI * 2); pinta(costas ? escurecer(p.cabelo.cor, 0.88) : p.cabelo.cor); tinta(); if (costas) { ctx.beginPath(); ctx.arc(bx, by, 30, 0.6, 2.6); ctx.arc(bx, by, 14, 2.6, 0.6, true); ctx.strokeStyle = escurecer(p.cabelo.cor, 0.72); ctx.lineWidth = 6; ctx.stroke(); } };
    if (p.cabelo.estilo === "coque" && !costas && !temCapuz) coque(); // de costas o coque fica na FRENTE da nuca (vai depois)
    if (temCapuz && !costas) { const tras = lado ? -34 : tres4 ? -16 : 0; ctx.beginPath(); ctx.ellipse(hx + tras, hy + 6, cabR * 1.17, cabR * 1.18, 0, 0, Math.PI * 2); pinta(escurecer(corCapuz, 0.7)); tinta(); } // o forro de dentro do capuz
    // orelhas (com capuz ficam escondidas debaixo dele)
    if (p.animal === "lobo") { // orelhas pontudas com miolo rosado, tremendo de leve
      const tre = Math.sin(t * 3) * 0.06; const ox = lado ? [hx - 30] : [hx - cabR * 0.62, hx + cabR * 0.62];
      ox.forEach((x, i) => { const sd = ox.length > 1 ? (i ? 1 : -1) : -1; ctx.save(); ctx.translate(x, hy - cabR * 0.7); ctx.rotate(sd * 0.32 + tre * sd);
        ctx.beginPath(); ctx.moveTo(-46, 30); ctx.lineTo(0, -95); ctx.lineTo(46, 30); ctx.closePath(); pinta(p.pele); tinta();
        ctx.beginPath(); ctx.moveTo(-24, 20); ctx.lineTo(0, -55); ctx.lineTo(24, 20); ctx.closePath(); pinta("#f2a7b5"); ctx.restore(); });
    } else if (!costas && !temCapuz && !tres4 && !lado) { for (const x of [hx - cabR * 0.97, hx + cabR * 0.97]) { ctx.beginPath(); ctx.ellipse(x, hy + 15, 26, 34, 0, 0, Math.PI * 2); pinta(p.pele); tinta(); } }
    else if (tres4 && !temCapuz) { ctx.beginPath(); ctx.ellipse(hx - cabR * 0.92, hy + 15, 26, 34, 0, 0, Math.PI * 2); pinta(p.pele); tinta(); } // a orelha de trás escapa pela borda
    // ---- chapa da CABEÇA (rosto ou nuca); de costas com capuz a cabeça inteira é o capuz
    ctx.beginPath(); ctx.ellipse(hx, hy, cabR * (lado ? 0.92 : 1), cabR * 1.02, 0, 0, Math.PI * 2); pinta(costas ? (temCapuz ? corCapuz : p.cabelo.estilo === "careca" ? p.pele : p.cabelo.cor) : p.pele); tinta();
    // de perfil a orelha fica EM CIMA da bochecha (antes ela sumia atrás do rosto)
    if (lado && !temCapuz && p.animal !== "lobo") { ctx.beginPath(); ctx.ellipse(hx - 22, hy + 15, 24, 32, 0, 0, Math.PI * 2); pinta(p.pele); tinta(contorno * 0.8); ctx.beginPath(); ctx.ellipse(hx - 20, hy + 15, 9, 14, 0, 0, Math.PI * 2); pinta(escurecer(p.pele, 0.85)); }
    if (p.animal === "lobo" && !costas) { // tufos de pelo nas bochechas (zigue-zague)
      for (const sd of lado ? [-1] : [-1, 1]) { ctx.beginPath(); const bx = hx + sd * cabR * 0.95, by = hy + 30; ctx.moveTo(bx, by - 50); for (let k = 0; k < 4; k++) ctx.lineTo(bx + sd * (k % 2 ? 6 : 34), by - 30 + k * 22); ctx.lineTo(bx - sd * 10, by + 50); ctx.closePath(); pinta(p.pele); tinta(); }
    }
    if (!costas) rosto(hx, hy);
    if (p.animal === "lobo" && !costas) { // focinho comprido mais claro, nariz preto brilhante, boca com presas
      const fx = hx + (lado ? 70 : tres4 ? 30 : 0), fy = hy + cabR * 0.42, fw = lado ? 105 : 78;
      ctx.beginPath(); ctx.ellipse(fx, fy, fw, 54, 0, 0, Math.PI * 2); pinta("#e9e4dc"); tinta();
      const nx = fx + (lado ? fw * 0.85 : 0), ny = fy - 26; ctx.beginPath(); ctx.ellipse(nx, ny, 26, 18, 0, 0, Math.PI * 2); pinta("#1d1a22"); tinta();
      ctx.beginPath(); ctx.ellipse(nx - 7, ny - 6, 8, 5, -0.3, 0, Math.PI * 2); ctx.fillStyle = "rgba(255,255,255,0.8)"; ctx.fill();
      const aberto = pose.fala > 0.1 ? 14 + Math.abs(Math.sin(t * 14)) * 12 : 4;
      ctx.beginPath(); ctx.moveTo(fx - fw * 0.55, fy + 14); ctx.quadraticCurveTo(fx, fy + 14 + aberto * 1.6, fx + fw * 0.55, fy + 14); ctx.quadraticCurveTo(fx, fy + 22, fx - fw * 0.55, fy + 14); pinta("#5a1f2a"); tinta();
      for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(fx + sd * fw * 0.32 - 8, fy + 17); ctx.lineTo(fx + sd * fw * 0.32, fy + 36); ctx.lineTo(fx + sd * fw * 0.32 + 8, fy + 17); ctx.closePath(); pinta("#ffffff"); }
    }
    // ---- chapa da FRENTE: franja, coque visto de costas, capuz, chapéu
    cabeloFrente(hx, hy);
    if (p.cabelo.estilo === "coque" && costas && !temCapuz) coque();
    if (temCapuz) capuzFrente(hx, hy);
    chapeu(hx, hy);
    ctx.restore();
  };

  // cauda peluda do lobo (balança), sai da cintura para o lado
  const cauda = () => {
    if (p.animal !== "lobo") return;
    const bx = cx + (lado ? -60 : 40), by = quadrilY - 20, bal = Math.sin(t * 4) * 0.25 + (anda ? Math.sin(fase) * 0.2 : 0);
    ctx.save(); ctx.translate(bx, by); ctx.rotate(0.9 + bal);
    ctx.beginPath(); ctx.moveTo(-28, 0); ctx.quadraticCurveTo(-60, 120, 10, 230); ctx.quadraticCurveTo(40, 170, 34, 0); ctx.closePath(); pinta(p.pele); tinta();
    ctx.beginPath(); ctx.moveTo(-14, 170); ctx.quadraticCurveTo(-8, 215, 10, 230); ctx.quadraticCurveTo(26, 200, 24, 168); ctx.closePath(); pinta("#e9e4dc"); ctx.restore();
  };

  // cabelo comprido fica ATRÁS do corpo (desenhado antes do tronco), caindo até os ombros
  const cabeloTras = () => {
    if (costas || p.cabelo.estilo !== "longo" || p.chapeu === "capuz") return;
    ctx.save();
    ctx.translate(cx, ombroY + 10 + cabDesce); ctx.rotate(cabecaInc + (acao === "pensa" ? 0.1 : 0) + Math.sin(t * 1.7) * 0.03); ctx.translate(-cx, -(ombroY + 10));
    const hx = cx + (lado ? 26 : tres4 ? 14 : 0) - (lado ? 40 : 0), hy = cabY;
    ctx.translate(hx, hy); ctx.rotate(balCabelo); ctx.translate(-hx, -hy); // a mecha chega atrasada no balanço
    ctx.beginPath(); ctx.moveTo(hx - cabR * 1.05, hy); ctx.lineTo(hx - cabR * 1.0, ombroY + 70); ctx.quadraticCurveTo(hx, ombroY + 95, hx + cabR * (lado ? 0.6 : 1.0), ombroY + 70); ctx.lineTo(hx + cabR * (lado ? 0.7 : 1.05), hy); ctx.closePath();
    pinta(p.cabelo.cor); tinta();
    ctx.restore();
  };

  const rosto = (hx: number, hy: number) => {
    const exN = N?.def.expr, fechaOlhos = !!N?.def.olhosFechados;
    const ex = pose.expressao || (acao === "triste" ? "triste" : acao === "surpreso" ? "surpreso" : acao === "ri" || acao === "comemora" ? "rindo" : acao === "pensa" ? "pensando" : acao === "cochila" ? "dormindo"
      : exN === "pensa" ? "pensando" : exN || "feliz");
    const desloc = lado ? 70 : tres4 ? 38 : 0;
    const olhos = lado ? [hx + desloc] : tres4 ? [hx - 30 + desloc, hx + 50 + desloc] : [hx - 52, hx + 52];
    const oy = hy + 5;
    const pisca = ((t * 0.6 + 0.37) % 2.9) < 0.12;
    olhos.forEach((x, i) => {
      const esc = tres4 && i === 0 ? 0.85 : 1;
      ctx.save(); ctx.translate(x, oy); ctx.scale(esc, 1);
      if (ex === "dormindo" || pisca || fechaOlhos) { ctx.beginPath(); ctx.moveTo(-20, 4); ctx.quadraticCurveTo(0, 14, 20, 4); ctx.strokeStyle = TINTA; ctx.lineWidth = 8; ctx.stroke(); }
      else if (ex === "rindo") { ctx.beginPath(); ctx.moveTo(-20, 8); ctx.quadraticCurveTo(0, -14, 20, 8); ctx.strokeStyle = TINTA; ctx.lineWidth = 8; ctx.stroke(); }
      else {
        const r = ex === "surpreso" ? 30 : 24;
        ctx.beginPath(); ctx.ellipse(0, 0, r * 0.8, r, 0, 0, Math.PI * 2); pinta("#ffffff"); tinta(5);
        const px = lado ? 8 : tres4 ? 6 : (ex === "pensando" ? 8 : 0), py = ex === "pensando" ? -8 : 2;
        ctx.beginPath(); ctx.arc(px, py, ex === "surpreso" ? 9 : 12, 0, Math.PI * 2); pinta(TINTA);
        ctx.beginPath(); ctx.arc(px + 4, py - 4, 4, 0, Math.PI * 2); pinta("#ffffff");
      }
      // sobrancelha
      const sb = ex === "bravo" ? [0.35, -0.35] : ex === "triste" ? [-0.3, 0.3] : ex === "surpreso" ? [0, 0] : [0.05, -0.05];
      const ang = olhos.length === 2 ? sb[i] : sb[1];
      ctx.save(); ctx.translate(0, ex === "surpreso" ? -48 : -40); ctx.rotate(ang); ctx.beginPath(); ctx.moveTo(-22, 0); ctx.lineTo(22, 0); ctx.strokeStyle = escurecer(p.cabelo.estilo === "careca" ? "#6b4a3a" : p.cabelo.cor, 0.7); ctx.lineWidth = 10; ctx.stroke(); ctx.restore();
      ctx.restore();
    });
    if (p.rosto?.oculos) { ctx.save(); olhos.forEach((x) => { ctx.beginPath(); ctx.arc(x, oy, 34, 0, Math.PI * 2); ctx.strokeStyle = TINTA; ctx.lineWidth = 7; ctx.stroke(); }); if (olhos.length === 2) { ctx.beginPath(); ctx.moveTo(olhos[0] + 34, oy); ctx.lineTo(olhos[1] - 34, oy); ctx.stroke(); } ctx.restore(); }
    if (p.rosto?.bochecha !== false) { ctx.globalAlpha = 0.35; for (const x of olhos.length === 2 ? [olhos[0] - 10, olhos[1] + 10] : [olhos[0] - 10]) { ctx.beginPath(); ctx.ellipse(x, oy + 50, 22, 12, 0, 0, Math.PI * 2); pinta("#ff7a8a"); } ctx.globalAlpha = 1; }
    if (p.rosto?.sardas) { ctx.fillStyle = escurecer(p.pele, 0.7); for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(hx - 40 + desloc + (i % 3) * 14 + (i > 2 ? 60 : 0), oy + 40 + (i % 2) * 6, 3, 0, Math.PI * 2); ctx.fill(); } }
    // nariz (no lado e 3/4)
    if (lado || tres4) { ctx.beginPath(); ctx.ellipse(hx + desloc + (lado ? 60 : 28), oy + 32, 16, 14, 0, 0, Math.PI * 2); pinta(escurecer(p.pele, 0.92)); tinta(5); }
    // boca (abre com a fala)
    const bx = hx + desloc * (lado ? 0.8 : 1) + (tres4 ? 10 : 0), by = hy + 72;
    const bocaN = N?.def.boca === "A" ? 0.85 : N?.def.boca === "O" ? 0.65 : N?.def.boca === "E" ? 0.4 : N?.def.boca === "U" ? 0.18 : N?.def.falaSozinho ? Math.abs(Math.sin(t * 9)) * 0.6 : 0;
    const abre = Math.max(pose.fala, bocaN, ex === "surpreso" ? 0.7 : ex === "rindo" ? 0.6 : 0);
    if (p.rosto?.bigode) { ctx.beginPath(); ctx.moveTo(bx - 50, by - 6); ctx.quadraticCurveTo(bx - 20, by - 26, bx, by - 14); ctx.quadraticCurveTo(bx + 20, by - 26, bx + 50, by - 6); ctx.quadraticCurveTo(bx + 20, by - 4, bx, by - 6); ctx.quadraticCurveTo(bx - 20, by - 4, bx - 50, by - 6); pinta(p.cabelo.estilo === "careca" ? "#3b2a20" : p.cabelo.cor); tinta(4); }
    if (abre > 0.08) { ctx.beginPath(); ctx.ellipse(bx, by + 6, 22 + abre * 6, 6 + abre * 22, 0, 0, Math.PI * 2); pinta("#5a1e2a"); tinta(5); ctx.beginPath(); ctx.ellipse(bx, by + 10 + abre * 10, 12, 5 + abre * 6, 0, 0, Math.PI); pinta("#ff7a8a"); }
    else if (ex === "triste") { ctx.beginPath(); ctx.moveTo(bx - 22, by + 12); ctx.quadraticCurveTo(bx, by - 4, bx + 22, by + 12); ctx.strokeStyle = TINTA; ctx.lineWidth = 7; ctx.stroke(); }
    else if (ex === "neutro" || ex === "pensando" || ex === "dormindo") { ctx.beginPath(); ctx.moveTo(bx - 16, by + 6); ctx.lineTo(bx + 16, by + 6); ctx.strokeStyle = TINTA; ctx.lineWidth = 7; ctx.stroke(); }
    else { ctx.beginPath(); ctx.moveTo(bx - 26, by); ctx.quadraticCurveTo(bx, by + 26, bx + 26, by); ctx.strokeStyle = TINTA; ctx.lineWidth = 7; ctx.stroke(); }
    if (p.rosto?.barba) { ctx.beginPath(); ctx.moveTo(hx - cabR * 0.8 + desloc * 0.5, hy + 40); ctx.quadraticCurveTo(hx + desloc * 0.5, hy + cabR * 1.5, hx + cabR * 0.8 + desloc * 0.5, hy + 40); ctx.quadraticCurveTo(hx + desloc * 0.5, hy + cabR * 1.05, hx - cabR * 0.8 + desloc * 0.5, hy + 40); pinta(p.cabelo.estilo === "careca" ? "#3b2a20" : p.cabelo.cor); tinta(5); }
    if (ex === "dormindo") { ctx.font = "bold 60px sans-serif"; ctx.fillStyle = TINTA; ctx.fillText("z", hx + 110, hy - 120 - (t * 30 % 40)); }
  };

  const cabeloFrente = (hx: number, hy: number) => {
    if (p.cabelo.estilo === "careca" || p.chapeu === "capuz") return;
    ctx.beginPath();
    if (costas) { ctx.ellipse(hx, hy - 10, cabR * 1.03, cabR * 1.0, 0, 0, Math.PI * 2); }
    else if (p.cabelo.estilo === "espetado") { ctx.moveTo(hx - cabR, hy - 10); for (let i = 0; i <= 8; i++) { const a = Math.PI + (i * Math.PI) / 8; const rr = i % 2 ? cabR * 1.35 : cabR * 1.02; ctx.lineTo(hx + Math.cos(a) * rr, hy - 20 + Math.sin(a) * rr); } ctx.quadraticCurveTo(hx, hy - cabR * 0.4, hx - cabR, hy - 10); }
    else if (p.cabelo.estilo === "cacheado") { for (let i = 0; i < 9; i++) { const a = Math.PI * 1.05 + (i * Math.PI * 0.9) / 8; ctx.moveTo(hx + Math.cos(a) * cabR * 1.0 + 40, hy + Math.sin(a) * cabR); ctx.arc(hx + Math.cos(a) * cabR * 0.98, hy - 10 + Math.sin(a) * cabR * 0.98, 42, 0, Math.PI * 2); } }
    else { const lad = lado ? -40 : tres4 ? -15 : 0; ctx.moveTo(hx - cabR * 1.02 + lad, hy + 10); ctx.bezierCurveTo(hx - cabR * 1.1 + lad, hy - cabR * 1.3, hx + cabR * 1.1, hy - cabR * 1.3, hx + cabR * 1.02, hy + (lado ? -30 : 10)); ctx.quadraticCurveTo(hx + cabR * 0.5, hy - cabR * 0.45, hx + (tres4 ? 30 : -10), hy - cabR * 0.62); ctx.quadraticCurveTo(hx - cabR * 0.5, hy - cabR * 0.45, hx - cabR * 1.02 + lad, hy + 10); }
    pinta(p.cabelo.cor); tinta();
  };

  // capuz: a franja aparece debaixo dele e o pano emoldura o rosto. É uma chapa com furo: o pano inteiro
  // é pintado e o furo do rosto é recortado (deslocado para onde o rosto aponta), então de perfil ele cobre a
  // nuca e a orelha e deixa o rosto à mostra; de costas cobre a cabeça toda e termina numa pontinha.
  const capuzFrente = (hx: number, hy: number) => {
    const R = cabR;
    const fora = costas ? { x: hx, w: 1.2 } : lado ? { x: hx - 30, w: 1.12 } : tres4 ? { x: hx - 14, w: 1.18 } : { x: hx, w: 1.2 };
    const furo = lado ? { x: hx + 62, w: 0.66 } : tres4 ? { x: hx + 22, w: 0.8 } : { x: hx, w: 0.84 };
    if (!costas && p.cabelo.estilo !== "careca") { // franja aparecendo debaixo do capuz
      const lad = lado ? -30 : tres4 ? -12 : 0, fx = lado ? hx + 30 : hx;
      ctx.beginPath(); ctx.moveTo(fx - R * 0.78 + lad, hy - R * 0.2); ctx.bezierCurveTo(fx - R * 0.7 + lad, hy - R * 0.9, fx + R * 0.7, hy - R * 0.9, fx + R * 0.78, hy - R * 0.2);
      for (let i = 0; i <= 5; i++) { const x = fx + R * 0.78 - (i / 5) * R * 1.56 + lad * (i / 5); ctx.quadraticCurveTo(x + R * 0.12, hy - R * 0.38, x, hy - R * (i % 2 ? 0.18 : 0.3) + Math.sin(t * 2 + i) * 2); }
      ctx.closePath(); pinta(p.cabelo.cor); tinta();
    }
    chapa((g) => {
      g.beginPath(); g.ellipse(fora.x, hy - 8, R * fora.w, R * 1.22, 0, 0, Math.PI * 2);
      if (costas) { g.moveTo(fora.x - 40, hy - R * 1.1); g.quadraticCurveTo(fora.x, hy - R * 1.5, fora.x + 40, hy - R * 1.1); } // a pontinha do capuz
      g.fillStyle = corCapuz; g.fill();
      if (contorno > 0) { g.strokeStyle = TINTA; g.lineWidth = contorno; g.stroke(); }
      g.save(); g.globalCompositeOperation = "source-atop";
      if (costas) { g.beginPath(); g.moveTo(fora.x, hy - R * 1.3); g.quadraticCurveTo(fora.x + 6, hy, fora.x, hy + R * 1.1); g.strokeStyle = escurecer(corCapuz, 0.75); g.lineWidth = 8; g.stroke(); } // a costura
      else { g.beginPath(); g.ellipse(furo.x, hy + R * 0.14, R * (furo.w + 0.07), R * 0.97, 0, Math.PI * 1.05, Math.PI * 1.95); g.strokeStyle = escurecer(corCapuz, 0.75); g.lineWidth = 10; g.stroke(); } // dobra da borda
      g.restore();
      if (!costas) {
        g.save(); g.globalCompositeOperation = "destination-out";
        g.beginPath(); g.ellipse(furo.x, hy + R * 0.14, R * furo.w, R * 0.9, 0, 0, Math.PI * 2); g.fill(); g.restore();
        g.save(); g.globalCompositeOperation = "source-atop"; // o forro escuro na beirada do furo dá a espessura do pano
        g.beginPath(); g.ellipse(furo.x, hy + R * 0.14, R * furo.w, R * 0.9, 0, 0, Math.PI * 2); g.strokeStyle = contorno > 0 ? TINTA : escurecer(corCapuz, 0.6); g.lineWidth = contorno > 0 ? contorno * 2 : 12; g.stroke(); g.restore();
      }
    });
  };

  const chapeu = (hx: number, hy: number) => {
    if (!p.chapeu || p.chapeu === "capuz") return;
    const c = p.corChapeu || "#3d3b8e";
    ctx.save();
    if (p.chapeu === "bruxa") {
      ctx.beginPath(); ctx.ellipse(hx, hy - cabR * 0.62, cabR * 1.55, 42, -0.04, 0, Math.PI * 2); pinta(c); tinta();
      const ponta = Math.sin(t * 2) * 12;
      ctx.beginPath(); ctx.moveTo(hx - cabR * 0.85, hy - cabR * 0.7); ctx.quadraticCurveTo(hx - 40, hy - cabR * 2.2, hx + 90 + ponta, hy - cabR * 2.35); ctx.quadraticCurveTo(hx + 30, hy - cabR * 1.9, hx + cabR * 0.85, hy - cabR * 0.7); ctx.closePath(); pinta(c); tinta();
      ctx.beginPath(); ctx.moveTo(hx - cabR * 0.8, hy - cabR * 0.82); ctx.lineTo(hx + cabR * 0.8, hy - cabR * 0.82); ctx.lineTo(hx + cabR * 0.78, hy - cabR * 0.98); ctx.lineTo(hx - cabR * 0.74, hy - cabR * 0.98); ctx.closePath(); pinta("#8a5a3b");
    }
    if (p.chapeu === "boina") { ctx.beginPath(); ctx.ellipse(hx + 20, hy - cabR * 0.78, cabR * 1.08, 62, -0.15, 0, Math.PI * 2); pinta(c); tinta(); ctx.beginPath(); ctx.arc(hx + 30, hy - cabR * 1.18, 12, 0, Math.PI * 2); pinta(c); tinta(5); }
    if (p.chapeu === "bone") { ctx.beginPath(); ctx.arc(hx, hy - cabR * 0.35, cabR * 1.02, Math.PI, 0); ctx.closePath(); pinta(c); tinta(); if (!costas) { ctx.beginPath(); ctx.ellipse(hx + (lado ? 140 : tres4 ? 70 : 0), hy - cabR * 0.35, lado ? 90 : cabR * 0.9, 24, 0, 0, Math.PI * 2); pinta(escurecer(c, 0.85)); tinta(); } }
    if (p.chapeu === "coroa") { ctx.beginPath(); ctx.moveTo(hx - 90, hy - cabR * 0.8); ctx.lineTo(hx - 90, hy - cabR * 1.3); ctx.lineTo(hx - 45, hy - cabR * 1.05); ctx.lineTo(hx, hy - cabR * 1.45); ctx.lineTo(hx + 45, hy - cabR * 1.05); ctx.lineTo(hx + 90, hy - cabR * 1.3); ctx.lineTo(hx + 90, hy - cabR * 0.8); ctx.closePath(); pinta("#ffc93c"); tinta(); }
    ctx.restore();
  };

  // ---------- ordem de pintura conforme a vista
  ctx.save();
  // (chapas de trás → corpo → cabeça → peças da frente; a capa troca de camada quando ele vira de costas)
  if (costas) { bracoFrente(); pernas(); tronco(); mochila(); bracoTras(); capa(); cabeca(); cauda(); }
  else if (lado) { cauda(); capa(); cabeloTras(); mochila(); bracoTras(); pernas(); tronco(); laco(); cabeca(); bracoFrente(); }
  else if (N) { cauda(); capa(); cabeloTras(); pernas(); tronco(); mochila(); laco(); cabeca(); bracoTras(); bracoFrente(); } // ação do catálogo: braços por cima (a mão chega no rosto, cruza o peito)
  else { cauda(); capa(); cabeloTras(); pernas(); bracoTras(); tronco(); mochila(); bracoFrente(); laco(); cabeca(); }
  ctx.restore();

  // sombra no chão (fica fora da inclinação)
  ctx.restore();
}

/** Peças de um personagem a partir de um pedido simples (cores e estilos padrão quando faltar). */
export function pecasDe(per: { pele?: string; cabelo?: { cor?: string; estilo?: string }; roupa?: string; calca?: string; altura?: number; oculos?: boolean; chapeu?: string | null; corChapeu?: string; tipoRoupa?: string; cor2?: string; bigode?: boolean; barba?: boolean; adereco?: string | null; sapato?: string; animal?: string }): Pecas {
  return {
    pele: per.pele || "#f1c7a3",
    cabelo: { estilo: (per.cabelo?.estilo as Pecas["cabelo"]["estilo"]) || "curto", cor: per.cabelo?.cor || "#4a3020" },
    chapeu: (per.chapeu as Pecas["chapeu"]) || null, corChapeu: per.corChapeu,
    roupa: { tipo: (per.tipoRoupa as Pecas["roupa"]["tipo"]) || "camiseta", cor: per.roupa || "#118ab2", cor2: per.cor2 },
    calca: per.calca || "#2b2d42", sapato: per.sapato || "#3b2a20",
    rosto: { oculos: per.oculos, bigode: per.bigode, barba: per.barba, bochecha: true },
    adereco: (per.adereco as Pecas["adereco"]) || null, altura: per.altura, animal: per.animal === "lobo" ? "lobo" : undefined,
  };
}
