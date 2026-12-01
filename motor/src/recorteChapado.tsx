// Boneco "chapado" do estilo Recorte — o traço aprendido da referência (Desktop/Southcpark.mp4), com personagens ORIGINAIS:
// vetor chapado SEM contorno preto; cabeçona oval com orelhas; olhos brancos enormes encostados, íris colorida, pupila e brilho;
// sobrancelhas grossas que fazem toda a expressão; cabelo como uma "touca" lisa com listras de brilho; nariz de um traço;
// corpo pequeno (paletó/camisa/jaleco) e mãos simples (punho ou mão aberta com dedos).
// Animação como na referência: a pose do corpo SEGURA (gesto de ~2 s, troca num estalo), cabeça quase parada,
// só a boca troca de forma (por vogal), piscadas, olhos para a câmera no close. Sem sinais de cartum.
import React, { useId, useMemo } from "react";
import { pecasDe } from "./boneco";
import type { Personagem } from "./tipos";
import type { Boca } from "./recorteBoneco";
import { poseAcao, bracoNaTela, frente2DNaTela } from "./acoesCatalogo";
import { ApoioSVG } from "./apoioAcao";

export type PoseChapada = { acao: string; t: number; boca: Boca; silaba: number; olhar: number; dir: 1 | -1; perfil: boolean; costas?: boolean; ouvindo?: boolean; semente?: number; olharCamera?: boolean };

const GESTOS = ["abre1", "nada", "aponta", "peito", "abre2", "nada", "um", "abre1"] as const;

function escuro(c: string, k: number) {
  if (!c.startsWith("#")) return c;
  const n = parseInt(c.slice(1), 16); const f = (v: number) => Math.max(0, Math.min(255, Math.round(v * k)));
  return `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
const claro = (c: string) => { if (!c.startsWith("#")) return false; const n = parseInt(c.slice(1), 16); return ((n >> 16) & 255) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11 > 150; };

/** Braços: ângulo "para fora" a partir do braço caído (graus), e se a mão está aberta. [esq, dir] */
function bracos(acao: string, t: number, fase: number, gesto: string | null): { a: [number, number]; aberta: [boolean, boolean] } {
  const A = (e: number, d: number, ae = false, ad = false) => ({ a: [e, d] as [number, number], aberta: [ae, ad] as [boolean, boolean] });
  switch (acao) {
    case "acena": return A(8, Math.floor(t * 5) % 2 ? 150 : 128, false, true);
    case "aponta": return A(6, 84, false, true);
    case "comemora": case "pula": return A(150, 150, true, true);
    case "conjura": return A(110, 115, true, true);
    case "pensa": return A(-10, -150);
    case "surpreso": return A(58, 58, true, true);
    case "triste": return A(-4, -4);
    case "bravo": return A(46, 46, true, true);
    case "ri": return A(-30, -30);
    case "anda": return A(...([[22, -12], [8, -2], [-12, 22], [-2, 8]][fase] as [number, number]));
    case "corre": return A(...([[55, -30], [24, -10], [-30, 55], [-10, 24]][fase] as [number, number]));
  }
  switch (gesto) {
    case "abre1": return A(40, 44, true, true);
    case "abre2": return A(8, 62, false, true);
    case "aponta": return A(6, 86, false, true);
    case "peito": return A(6, -70);
    case "um": return A(6, 52, false, true);
  }
  return A(5, 5);
}

export const BonecoChapado: React.FC<{ per: Personagem; x: number; y: number; s: number; pose: PoseChapada; desfoque?: number; tom?: number }> = ({ per, x, y, s, pose, desfoque, tom }) => {
  const p = useMemo(() => pecasDe(per), [per]);
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const { acao, t, boca, dir, perfil, costas, ouvindo } = pose;
  const sem = pose.semente ?? per.id.length * 3;
  const anda = acao === "anda" || acao === "corre";
  const fase = anda ? Math.floor(t * (acao === "corre" ? 12 : 7)) % 4 : 0;
  const falando = boca !== "fecha";
  const gesto = acao === "parado" && falando ? GESTOS[(Math.floor((t + sem) / 2.1) + sem) % GESTOS.length] : null;
  const br = bracos(acao, t, fase, gesto);
  // ação do catálogo neutro (acoesCatalogo.ts): o braço 3D projetado vira o ângulo da peça única; o tempo anda em
  // degraus de 1/8 s (como o resto do recorte, a pose segura e troca no estalo)
  const N = poseAcao(acao, Math.floor(t * 8) / 8);
  const NB = N ? ([N.bE, N.bD] as const).map((b, l) => (!perfil && frente2DNaTela(N, l as 0 | 1)) || bracoNaTela(b, l ? 1 : -1, perfil ? "lado" : costas ? "costas" : "frente")) : null;
  if (N?.def.maoAberta) br.aberta = [N.def.maoAberta[0], N.def.maoAberta[1]];
  const expr = acao === "triste" ? "triste" : acao === "surpreso" ? "surpreso" : acao === "bravo" ? "bravo" : acao === "pensa" ? "pensa" : acao === "ri" || acao === "comemora" || acao === "acena" ? "feliz"
    : N?.def.expr ? N.def.expr
    : ouvindo ? (["neutro", "neutro", "desconfia", "neutro", "feliz"] as const)[Math.floor((t + sem) / 2.3) % 5] : "neutro";
  const pele = p.pele, cab = p.cabelo.cor, estilo = p.cabelo.estilo;
  const peleSombra = escuro(pele, 0.86);
  const alt = p.altura || 1;
  // corpo quase parado: só o passo do andar e o pulo de comemorar mexem
  const bob = anda ? [0, -5, 0, -5][fase] * (acao === "corre" ? 1.6 : 1) : acao === "comemora" || acao === "pula" ? -(Math.floor(t * 6) % 2) * 22 : N ? -N.pulo * 420 + N.agacha * 40 + (1 - N.quadril) * (Math.abs(N.rotZ) > 0.3 ? 30 : 46) : 0; // quadril baixo: senta/ajoelha/deita
  const inclina = N ? (-N.cab.z + N.cab.y * 0.3 + (perfil ? N.cab.x * 0.7 : 0)) * 57 : falando ? [0, -2, 2, 0, -3, 1][Math.floor((t + sem) / 2.1) % 6] : expr === "triste" ? 4 : expr === "pensa" ? -4 : 0;
  const cabDesce = N && !perfil ? N.cab.x * 30 + N.ombros * 10 + Math.max(0, N.incl) * 80 : 0; // de frente o "abaixa a cabeça" vira descer um pouco
  const corpoInc = N ? (N.lado + (perfil ? N.incl : 0)) * 57 : 0;
  const giroZ = N ? -N.rotZ * 57.3 : 0; // corpo inteiro em volta do quadril (deita, cai)
  const piscar = ((t * 0.5 + (sem % 5) * 0.41) % 3.4) < 0.1 || acao === "cochila" || !!N?.def.olhosFechados;
  const sac = [[0, 0], [0, 0], [0.45, 0.1], [0, 0], [-0.35, -0.1], [0, 0], [0.2, 0.25], [0, 0]][Math.floor((t + sem * 0.7) / 0.85) % 8];
  const olharX = (pose.olharCamera ? 0 : pose.olhar) + sac[0], olharY = sac[1];
  const ox = perfil ? 34 : 0; // de perfil o rosto vai para o lado do movimento

  // ---- roupa
  const tipo = p.roupa.tipo; const corR = p.roupa.cor;
  const longo = tipo === "manto" || tipo === "vestido";
  const temGravata = tipo === "terno" || tipo === "jaleco" || !!per.gravata;
  const corGravata = per.gravata || "#b3202c";
  const camisa = tipo === "jaleco" ? (p.roupa.cor2 || "#dfe9f2") : "#f3f3f0";
  const corpoD = longo
    ? "M-62 -176 Q0 -186 62 -176 Q80 -120 96 -18 Q0 -8 -96 -18 Q-80 -120 -62 -176 Z"
    : "M-64 -178 Q0 -188 64 -178 Q84 -150 86 -62 Q0 -52 -86 -62 Q-84 -150 -64 -178 Z";
  const manga = tipo === "listrada" ? corR : corR;
  const mao = (lado: 0 | 1, aberta: boolean) => aberta
    ? <g>{/* mão aberta: palma + 4 dedos + polegar (como os gestos da referência) */}
      <ellipse cx={0} cy={6} rx={19} ry={17} fill={pele} />
      {[-12, -4, 4, 12].map((fx, i) => <rect key={i} x={fx - 4.5} y={14} width={9} height={i === 0 || i === 3 ? 16 : 20} rx={4.5} fill={pele} transform={`rotate(${(fx) * 0.9} ${fx} 14)`} />)}
      <rect x={lado ? -26 : 14} y={-4} width={14} height={8} rx={4} fill={pele} transform={`rotate(${lado ? -30 : 30} ${lado ? -19 : 21} 0)`} />
      <path d="M-8 4 Q0 9 8 4" stroke={peleSombra} strokeWidth={2} fill="none" />
    </g>
    : <g><circle cx={0} cy={6} r={18} fill={pele} /><path d={lado ? "M-6 -2 Q-14 6 -8 14" : "M6 -2 Q14 6 8 14"} stroke={peleSombra} strokeWidth={2.5} fill="none" /></g>;
  const braco = (lado: 0 | 1) => {
    const out = br.a[lado];
    let a = lado ? -out : out, bx = lado ? 62 : -62;
    if (perfil) { const sw = anda ? [24, 8, -20, -6][fase] * (acao === "corre" ? 1.5 : 1) : 4; a = lado ? -sw : sw; bx = lado ? 10 : -14; }
    let k = 1; // comprimento (o braço encolhe quando aponta para a câmera ou dobra até o rosto)
    if (NB) { a = NB[lado].inteiro * 57.3; k = Math.max(0.7, Math.min(1, NB[lado].kInteiro * 1.15)); }
    const cor = (perfil && lado === 0) || costas ? escuro(manga, 0.85) : manga;
    return (
      <g key={lado} transform={`translate(${bx},-160) rotate(${a})`}>
        <rect x={-17} y={-8} width={34} height={86 * k} rx={17} fill={cor} />
        {tipo === "terno" && <rect x={-16} y={66 * k} width={32} height={10} rx={4} fill="#f3f3f0" />}
        <g transform={`translate(0,${(tipo === "terno" ? 82 : 76) * k})`}>{mao(lado, br.aberta[lado])}</g>
      </g>
    );
  };

  // ---- olhos (o centro da expressão)
  const olho = (k: -1 | 1) => {
    const ex = k * 39 + ox, ey = -283, rx = 40, ry = expr === "surpreso" ? 50 : 45;
    if (piscar) return <path key={k} d={`M${ex - 30} ${ey + 2} Q${ex} ${ey + 16} ${ex + 30} ${ey + 2}`} stroke={escuro(cab, 0.6)} strokeWidth={6} fill="none" strokeLinecap="round" />;
    if (expr === "feliz" && !falando) return <path key={k} d={`M${ex - 30} ${ey + 10} Q${ex} ${ey - 22} ${ex + 30} ${ey + 10}`} stroke="#2a2420" strokeWidth={7} fill="none" strokeLinecap="round" />;
    const px = ex + (perfil ? 14 : olharX * 12) + (expr === "pensa" ? 8 : 0), py = ey + (expr === "pensa" ? -16 : expr === "triste" ? 8 : 6) + olharY * 8;
    const irisR = expr === "surpreso" ? 14 : 19;
    const palpebra = expr === "surpreso" ? 0 : expr === "feliz" ? 0.2 : 0.17; // topo do olho cortado pela pálpebra (como na referência)
    return (
      <g key={k}>
        <ellipse cx={ex} cy={ey} rx={rx} ry={ry} fill="#fbfbf8" />
        <ellipse cx={ex} cy={ey - ry * 0.55} rx={rx * 0.86} ry={ry * 0.42} fill="rgba(120,120,140,.10)" />
        <circle cx={px} cy={py} r={irisR} fill={escuro(per.olhos || "#3f74c8", 0.62)} />
        <circle cx={px} cy={py} r={irisR * 0.84} fill={per.olhos || "#3f74c8"} />
        <circle cx={px} cy={py} r={irisR * 0.5} fill="#151515" />
        <circle cx={px - irisR * 0.35} cy={py - irisR * 0.4} r={irisR * 0.22} fill="#ffffff" />
        {palpebra > 0 && <path d={`M${ex - rx - 3} ${ey - ry - 4} L${ex + rx + 3} ${ey - ry - 4} L${ex + rx + 3} ${ey - ry + ry * 2 * palpebra} Q${ex} ${ey - ry + ry * 2 * palpebra + 3} ${ex - rx - 3} ${ey - ry + ry * 2 * palpebra} Z`} fill={pele} />}
        {/* pálpebra de pele: bravo (diagonal), desconfia/cansado (reta), triste (cai para fora) */}
        {expr === "bravo" && <path d={`M${ex - rx - 4} ${ey - ry - 4} L${ex + rx + 4} ${ey - ry - 4} L${ex + rx + 4} ${ey - 18 + k * 16} L${ex - rx - 4} ${ey - 18 - k * 16} Z`} fill={pele} />}
        {expr === "desconfia" && <rect x={ex - rx - 2} y={ey - ry - 4} width={rx * 2 + 4} height={ry * 0.75} fill={pele} />}
        {expr === "triste" && <path d={`M${ex - rx - 4} ${ey - ry - 4} L${ex + rx + 4} ${ey - ry - 4} L${ex + rx + 4} ${ey - 26 - k * 12} L${ex - rx - 4} ${ey - 26 + k * 12} Z`} fill={pele} />}
      </g>
    );
  };
  const sobrancelha = (k: -1 | 1) => {
    const ex = k * 39 + ox;
    const [y0, y1] = expr === "bravo" ? [-336, -318] : expr === "triste" ? [-322, -340] : expr === "surpreso" ? [-352, -350] : expr === "desconfia" ? [-322, -326] : expr === "pensa" ? (k === 1 ? [-352, -348] : [-332, -330]) : [-338, -334];
    // y0 = ponta de dentro (perto do nariz), y1 = ponta de fora
    const xi = ex - k * 30, xo = ex + k * 30;
    return <path key={"s" + k} d={`M${xi} ${y0} Q${ex} ${Math.min(y0, y1) - 9} ${xo} ${y1} L${xo} ${y1 + 13} Q${ex} ${Math.min(y0, y1) + 5} ${xi} ${y0 + 13} Z`} fill={claro(cab) ? escuro(cab, 0.7) : "#2a2420"} strokeLinejoin="round" />;
  };
  const bocaD = (() => {
    const r = "#5a1a22", ling = "#e07a86";
    const bx = ox * 0.8, by = -206;
    const b = acao === "ri" && !falando ? "A" : !falando && N?.def.boca ? N.def.boca : !falando && N?.def.falaSozinho ? (["A", "E", "O", "fecha"] as const)[Math.floor(t * 7) % 4] : boca;
    switch (b) {
      case "A": return <g transform={`translate(${bx},${by})`}><ellipse rx={24} ry={20} fill={r} /><ellipse cy={9} rx={14} ry={8} fill={ling} /><rect x={-16} y={-19} width={32} height={6} rx={3} fill="#fff" /></g>;
      case "E": return <g transform={`translate(${bx},${by})`}><path d="M-28 -6 Q0 -10 28 -6 Q20 15 0 15 Q-20 15 -28 -6 Z" fill={r} /><rect x={-20} y={-8} width={40} height={7} rx={3} fill="#fff" /></g>;
      case "I": return <g transform={`translate(${bx},${by})`}><path d="M-24 -4 Q0 -6 24 -4 Q14 9 0 9 Q-14 9 -24 -4 Z" fill={r} /><rect x={-17} y={-6} width={34} height={6} rx={3} fill="#fff" /></g>;
      case "O": return <g transform={`translate(${bx},${by})`}><ellipse rx={15} ry={19} fill={r} /><ellipse cy={9} rx={9} ry={6} fill={ling} /></g>;
      case "U": return <g transform={`translate(${bx},${by})`}><ellipse rx={10} ry={11} fill={r} /></g>;
      case "M": return <path d={`M${bx - 16} ${by} Q${bx} ${by + 3} ${bx + 16} ${by}`} stroke="#3a1a18" strokeWidth={6} fill="none" strokeLinecap="round" />;
      default:
        if (expr === "surpreso") return <g transform={`translate(${bx},${by})`}><ellipse rx={17} ry={22} fill={r} /><ellipse cy={10} rx={10} ry={7} fill={ling} /></g>;
        if (expr === "bravo") return <g transform={`translate(${bx},${by + 4})`}><path d="M-26 6 Q0 -14 26 6 L22 12 Q0 0 -22 12 Z" fill={r} /><path d="M-20 2 Q0 -10 20 2 L18 6 Q0 -4 -18 6 Z" fill="#fff" /></g>;
        if (expr === "feliz") return <g transform={`translate(${bx},${by - 4})`}><path d="M-28 -4 Q0 26 28 -4 Q0 4 -28 -4 Z" fill={r} /><path d="M-14 8 Q0 14 14 8" stroke={ling} strokeWidth={5} fill="none" /></g>;
        if (expr === "triste") return <path d={`M${bx - 18} ${by + 8} Q${bx} ${by - 6} ${bx + 18} ${by + 8}`} stroke="#3a1a18" strokeWidth={6} fill="none" strokeLinecap="round" />;
        return <path d={`M${bx - 15} ${by + 1} Q${bx} ${by + 5} ${bx + 15} ${by + 1}`} stroke="#3a1a18" strokeWidth={5.5} fill="none" strokeLinecap="round" />;
    }
  })();

  // ---- cabeça
  const CAB = "M0 -397 C72 -397 110 -352 112 -286 C114 -214 76 -168 0 -166 C-76 -168 -114 -214 -112 -286 C-110 -352 -72 -397 0 -397 Z";
  const corCab = cab, brilhoCab = claro(cab) ? "rgba(255,255,255,.55)" : "rgba(255,255,255,.13)";
  const touca = estilo === "careca" ? null
    : estilo === "cacheado" ? "M-116 -282 Q-136 -330 -104 -360 Q-100 -404 -52 -402 Q-20 -428 16 -406 Q60 -424 92 -390 Q132 -372 116 -282 Q104 -312 82 -322 Q50 -340 0 -338 Q-52 -340 -84 -322 Q-104 -312 -116 -282 Z"
      : estilo === "espetado" ? "M-114 -284 L-110 -362 L-82 -350 L-70 -404 L-34 -378 L-6 -420 L22 -380 L58 -408 L72 -360 L104 -370 L114 -284 Q96 -314 64 -324 Q0 -340 -64 -324 Q-96 -314 -114 -284 Z"
        : "M-115 -282 C-120 -364 -72 -406 0 -406 C72 -406 120 -364 115 -282 C104 -306 90 -320 66 -326 C30 -340 -18 -340 -44 -330 C-74 -322 -98 -306 -115 -282 Z";
  const listras = estilo !== "careca" && !costas && (!claro(cab)
    ? <path d="M-78 -372 Q-40 -398 10 -397 Q60 -394 86 -366 Q50 -384 8 -385 Q-40 -385 -78 -372 Z" fill="rgba(255,255,255,.16)" />
    : <g fill="none" stroke={brilhoCab} strokeWidth={4} strokeLinecap="round">
    {[-44, -16, 14, 42].map((lx, i) => <path key={i} d={`M${lx * 0.4} -398 Q${lx * 0.9} ${-380 + Math.abs(lx) * 0.2} ${lx} -336`} />)}
  </g>);
  const orelha = (k: -1 | 1) => <g key={"o" + k}><ellipse cx={k * 110 + (perfil ? -ox * 0.6 : 0)} cy={-270} rx={15} ry={23} fill={pele} /><ellipse cx={k * 112 + (perfil ? -ox * 0.6 : 0)} cy={-270} rx={6} ry={12} fill={peleSombra} /></g>;
  const cabeca = (
    <g transform={`translate(0,${cabDesce}) rotate(${inclina} 0 -190)`}>
      {estilo === "longo" && !p.chapeu && <path d="M-118 -300 Q-130 -190 -104 -150 L104 -150 Q130 -190 118 -300 Z" fill={escuro(corCab, 0.88)} />}
      {(perfil ? [-1] : [-1, 1]).map((k) => orelha(k as -1 | 1))}
      <path d={CAB} fill={pele} />
      {/* sombra leve sob o cabelo e no queixo */}
      <path d="M-100 -230 Q0 -150 100 -230 Q76 -170 0 -167 Q-76 -170 -100 -230 Z" fill="rgba(120,60,30,.07)" />
      {costas ? <path d="M-114 -250 C-122 -364 -72 -408 0 -408 C72 -408 122 -364 114 -250 C90 -228 40 -220 0 -220 C-40 -220 -90 -228 -114 -250 Z" fill={estilo === "careca" ? pele : corCab} /> : <>
        <path d={`M${ox - 4} -247 Q${ox + 2} -238 ${ox + 8} -246`} stroke={peleSombra} strokeWidth={4} fill="none" strokeLinecap="round" />
        {([-1, 1] as const).map(olho)}
        {([-1, 1] as const).map(sobrancelha)}
        {p.rosto?.oculos && <g fill="none" stroke="#3a2a22" strokeWidth={3.2}>{[-1, 1].map((k) => <ellipse key={k} cx={k * 39 + ox} cy={-283} rx={45} ry={49} />)}</g>}
        {bocaD}
        {p.rosto?.bigode && <path d={`M${ox - 44} -214 Q${ox - 30} -238 ${ox} -226 Q${ox + 30} -238 ${ox + 44} -214 Q${ox + 34} -208 ${ox + 18} -214 Q${ox} -210 ${ox - 18} -214 Q${ox - 34} -208 ${ox - 44} -214 Z`} fill={estilo === "careca" ? "#3b2a20" : escuro(corCab, claro(corCab) ? 0.85 : 1)} />}
        {p.rosto?.barba && <path d="M-108 -250 Q-100 -150 0 -146 Q100 -150 108 -250 Q90 -190 40 -186 Q20 -196 0 -192 Q-20 -196 -40 -186 Q-90 -190 -108 -250 Z" fill={corCab} />}
      </>}
      {touca && !p.chapeu && !costas && <path d={touca} fill={corCab} />}
      {!p.chapeu && listras}
      {estilo === "coque" && !p.chapeu && <circle cx={0} cy={costas ? -260 : -410} r={30} fill={corCab} />}
      {estilo === "careca" && !costas && <><path d="M-114 -300 Q-118 -250 -104 -228 L-96 -232 Q-104 -270 -100 -300 Z" fill={corCab} /><path d="M114 -300 Q118 -250 104 -228 L96 -232 Q104 -270 100 -300 Z" fill={corCab} /></>}
      {/* chapéus chapados */}
      {(p.chapeu === "bone" || p.chapeu === "boina" || p.chapeu === "touca") && <g>
        <path d="M-116 -318 C-118 -380 -70 -418 0 -418 C70 -418 118 -380 116 -318 Z" fill={p.corChapeu || "#d0453a"} />
        {p.chapeu === "bone" && !costas && <path d={`M${perfil ? 0 : -70} -322 L${perfil ? 160 : 112} -322 Q${perfil ? 150 : 100} -304 ${perfil ? 120 : 70} -302 L${perfil ? 0 : -70} -302 Z`} fill={escuro(p.corChapeu || "#d0453a", 0.78)} />}
        {p.chapeu === "touca" && <rect x={-118} y={-330} width={236} height={20} rx={10} fill={escuro(p.corChapeu || "#d0453a", 0.8)} />}
        {p.chapeu === "boina" && <circle cx={0} cy={-418} r={14} fill={escuro(p.corChapeu || "#d0453a", 0.8)} />}
        <path d="M-60 -404 Q-30 -414 -10 -412" stroke="rgba(255,255,255,.25)" strokeWidth={5} fill="none" strokeLinecap="round" />
      </g>}
      {p.chapeu === "capuz" && <path d="M-132 -170 C-150 -330 -96 -430 0 -430 C96 -430 150 -330 132 -170 L104 -180 C112 -290 76 -352 0 -354 C-76 -352 -112 -290 -104 -180 Z" fill={p.corChapeu || corR} />}
      {p.chapeu === "coroa" && <polygon points="-70,-392 -70,-450 -36,-418 0,-462 36,-418 70,-450 70,-392" fill="#f0b93a" />}
      {p.chapeu === "bruxa" && <g><path d="M-90 -380 Q-50 -470 0 -540 Q20 -560 60 -548 Q24 -520 24 -480 Q44 -420 90 -380 Z" fill={p.corChapeu || "#3d3b8e"} /><ellipse cx={0} cy={-380} rx={150} ry={20} fill={escuro(p.corChapeu || "#3d3b8e", 0.8)} /></g>}
    </g>
  );

  return (
    <g transform={`translate(${x},${y}) scale(${s * alt})`} style={desfoque || tom ? { filter: `${desfoque ? `blur(${desfoque}px)` : ""} ${tom ? `brightness(${tom})` : ""}` } : undefined}>
      <ellipse cx={0} cy={2} rx={92 * (1 + bob / 200)} ry={15} fill="rgba(30,15,5,.28)" />
      {N?.def.apoio && <ApoioSVG tipo={N.def.apoio} assento={N.def.apoio === "cama" ? 60 : 58} />}
      <g transform={`translate(0,${bob}) scale(${dir},1) rotate(${corpoInc}) rotate(${giroZ} 0 -70)`}>
        {/* pernas curtas e sapatos */}
        {[-1, 1].map((k, i) => {
          const ph = (fase + i * 2) % 4, pn = N ? (i ? N.pD : N.pE) : null; // perna da ação do catálogo: levanta o pé (chute)
          const dx = anda ? [18, 6, -14, -4][ph] : pn ? Math.sin(pn.a) * (perfil ? 40 : 8) : 0, dy = anda ? [0, 0, 0, -14][ph] : pn ? -Math.max(0, 1 - Math.cos(pn.a)) * 45 : 0;
          const fx = (perfil ? k * 10 + 12 : k * 30) + dx, lx = (perfil ? k * 10 : k * 28) + dx * 0.5;
          return <g key={i}>{!longo && <rect x={lx - 19} y={-66 + dy * 0.4} width={38} height={56} rx={6} fill={escuro(p.calca, i ? 1 : 0.92)} />}
            <ellipse cx={fx + (perfil ? 8 : 0)} cy={-9 + dy} rx={perfil ? 34 : 30} ry={13} fill={p.sapato || "#2a1a10"} /></g>;
        })}
        {(costas ? [0, 1] : perfil ? [0] : []).map((l) => braco(l as 0 | 1))}
        {/* tronco */}
        <g transform={perfil ? "scale(0.82,1)" : undefined}>
          <defs><clipPath id={"cc" + uid}><path d={corpoD} /></clipPath></defs>
          <path d={corpoD} fill={tipo === "jaleco" ? "#f6f7f8" : corR} />
          {tipo === "listrada" && <g clipPath={`url(#cc${uid})`}>{[0, 1, 2, 3].map((i) => <rect key={i} x={-100} y={-164 + i * 28} width={200} height={12} fill={p.roupa.cor2 || "#ffffff"} />)}</g>}
          {!costas && !perfil && (tipo === "terno" || tipo === "jaleco") && <>
            <path d="M-30 -182 L0 -120 L30 -182 Z" fill={camisa} />
            {temGravata && <path d="M-8 -170 L8 -170 L12 -118 L0 -104 L-12 -118 Z" fill={corGravata} />}
            <path d="M-34 -182 L0 -118 L-14 -112 L-46 -170 Z" fill={escuro(tipo === "jaleco" ? "#f6f7f8" : corR, 0.84)} />
            <path d="M34 -182 L0 -118 L14 -112 L46 -170 Z" fill={escuro(tipo === "jaleco" ? "#f6f7f8" : corR, 0.84)} />
            {tipo === "terno" && <circle cx={-40} cy={-140} r={7} fill="#e8c860" />}
          </>}
          {!costas && !perfil && tipo !== "terno" && tipo !== "jaleco" && <path d="M-30 -180 Q0 -160 30 -180" stroke={escuro(corR, 0.7)} strokeWidth={7} fill="none" />}
          {temGravata && tipo !== "terno" && tipo !== "jaleco" && !costas && !perfil && <path d="M-8 -172 L8 -172 L12 -124 L0 -110 L-12 -124 Z" fill={corGravata} />}
          {/* sombra lateral chapada (o paletó da referência tem um lado mais escuro) */}
          <path d={longo ? "M30 -180 Q70 -110 60 -14 L96 -18 Q80 -120 62 -176 Z" : "M34 -182 Q74 -120 62 -58 L86 -62 Q84 -150 64 -178 Z"} fill="rgba(0,0,0,.09)" />
        </g>
        {!N && (costas ? [] : perfil ? [1] : [0, 1]).map((l) => braco(l as 0 | 1))}
        {cabeca}
        {!!N && (costas ? [] : perfil ? [1] : [0, 1]).map((l) => braco(l as 0 | 1))}{/* ação do catálogo: braços por cima da cabeça (mão no rosto, braços para cima) */}
      </g>
    </g>
  );
};
