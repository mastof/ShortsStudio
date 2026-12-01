// Cenários do estilo Recorte: camadas planas de cartolina com paralaxe (céu quase parado, morros devagar,
// casas e árvores mais rápido, chão junto com os bonecos), estações (neve no inverno, folhas no outono,
// flores na primavera) e hora do dia (manhã rosada, tarde laranja, anoitecer roxo, noite com janelas acesas).
import React, { useMemo } from "react";
import type { Lugar } from "./tipos";
import { aleatorio } from "./tempo";
import { BonecoRecorte } from "./recorteBoneco";
import { VidaCeu, VidaChao } from "./recorteVida";
import type { Personagem } from "./tipos";

const TINTA = "#141414";
const SOMBRA = "drop-shadow(5px 6px 0 rgba(0,0,0,.2))";
export const CHAO_Y = 1180; // linha do chão no mundo

export type Estacao = "primavera" | "verao" | "outono" | "inverno";
export type Hora = "manha" | "dia" | "tarde" | "anoitecer" | "noite";

type Cores = { ceu: string; morro: string; morro2: string; chao: string };
const BASE: Record<Lugar, Cores> = {
  cidade: { ceu: "#8fc9f2", morro: "#9fb3c8", morro2: "#b8c6d6", chao: "#b9b2a6" },
  floresta: { ceu: "#9ed3f0", morro: "#4f8f4a", morro2: "#6aa65e", chao: "#76b04f" },
  campo: { ceu: "#92d0f5", morro: "#7fb85a", morro2: "#9ccc6e", chao: "#8cc152" },
  praia: { ceu: "#79c9f5", morro: "#3a9bd6", morro2: "#5fb5e3", chao: "#f1d38c" },
  montanha: { ceu: "#8ec2ee", morro: "#8d99ae", morro2: "#adb5c4", chao: "#9cc46a" },
  espaco: { ceu: "#14123a", morro: "#3a3470", morro2: "#4b4590", chao: "#8a83b0" },
  mar: { ceu: "#7cc8f5", morro: "#2f86c4", morro2: "#4aa3dc", chao: "#3d97d3" },
  castelo: { ceu: "#a9c2f5", morro: "#7aa65a", morro2: "#94bd70", chao: "#88b960" },
  deserto: { ceu: "#8ccff2", morro: "#e0a95b", morro2: "#ecc07a", chao: "#f0cc84" },
  escola: { ceu: "#96d0f3", morro: "#86ba60", morro2: "#a2cd78", chao: "#8fc35c" },
  estacao: { ceu: "#0b1024", morro: "#2b3a6b", morro2: "#3b4252", chao: "#596275" },
  hospital: { ceu: "#cfe6ee", morro: "#9fd0c8", morro2: "#c4e3dc", chao: "#d6dedb" },
};
const verde = (l: Lugar) => !["cidade", "praia", "espaco", "mar", "deserto"].includes(l);

export function coresDe(lugar: Lugar, est: Estacao): Cores {
  const b = BASE[lugar] || BASE.campo;
  if (est === "inverno" && lugar !== "deserto" && lugar !== "espaco" && lugar !== "praia" && lugar !== "mar") return { ceu: "#b7cfe6", morro: "#dfe8f2", morro2: "#eef3f9", chao: "#f6f8fc" };
  if (est === "outono" && verde(lugar)) return { ...b, morro: "#b9893f", morro2: "#cfa257", chao: "#b7a35a" };
  if (est === "primavera" && verde(lugar)) return { ...b, morro2: "#a8d67a", chao: "#94cc5c" };
  return b;
}

/** Céu por hora: duas cores (alto e horizonte), sol/lua e se tem estrelas. */
function ceuDe(hora: Hora, base: string, lugar: Lugar) {
  if (lugar === "espaco") return { alto: "#0d0b29", baixo: "#24205a", astro: null as null | string, astroY: 0, estrelas: true };
  switch (hora) {
    case "manha": return { alto: "#9fd3f5", baixo: "#ffd9c2", astro: "#ffe58a", astroY: 520, estrelas: false };
    case "tarde": return { alto: "#7fb8e8", baixo: "#ffc785", astro: "#ffb347", astroY: 430, estrelas: false };
    case "anoitecer": return { alto: "#3a3a7c", baixo: "#f28c6b", astro: "#ff8a5c", astroY: 640, estrelas: true };
    case "noite": return { alto: "#0f1a3d", baixo: "#2a3a72", astro: "#fdf6d8", astroY: 260, estrelas: true };
    default: return { alto: base, baixo: misturar(base, "#ffffff", 0.45), astro: "#ffd84d", astroY: 220, estrelas: false };
  }
}
/** Tinta da hora por cima do cenário (multiplica): noite azulada, anoitecer arroxeado, tarde dourada. */
export function tintaDaHora(hora: Hora, lugar: Lugar): { cor: string; op: number } | null {
  if (lugar === "espaco") return null;
  if (hora === "noite") return { cor: "#3f4f9a", op: 0.55 };
  if (hora === "anoitecer") return { cor: "#a8669a", op: 0.32 };
  if (hora === "tarde") return { cor: "#ffcf8a", op: 0.22 };
  if (hora === "manha") return { cor: "#ffe0d0", op: 0.15 };
  return null;
}

// ---------------------------------------------------------------- peças
type P = { x: number; y: number; s: number };
const Nuvem: React.FC<P> = ({ x, y, s }) => (
  <g transform={`translate(${x},${y}) scale(${s})`} style={{ filter: SOMBRA }}>
    <path d="M-120 20 Q-130 -20 -80 -25 Q-70 -70 -10 -60 Q30 -95 75 -55 Q130 -60 125 -10 Q150 20 110 30 Z" fill="#ffffff" />
  </g>
);
const Pinheiro: React.FC<P & { cor?: string; neve?: boolean }> = ({ x, y, s, cor = "#2f6b3a", neve }) => (
  <g transform={`translate(${x},${y}) scale(${s})`} style={{ filter: SOMBRA }}>
    <rect x={-10} y={-40} width={20} height={40} fill="#6b4226" />
    <polygon points="0,-260 -70,-140 -40,-140 -95,-40 95,-40 40,-140 70,-140" fill={cor} />
    {neve && <><polygon points="0,-260 -40,-192 -14,-200 0,-186 16,-200 40,-192" fill="#ffffff" /><path d="M-70 -140 L-40 -140 L-20 -128 L0 -140 L20 -128 L40 -140 L70 -140 L56 -116 L-56 -116 Z" fill="#ffffff" /><path d="M-95 -40 H95 L84 -26 H-84 Z" fill="#ffffff" /></>}
  </g>
);
const Arvore: React.FC<P & { est: Estacao; v: number }> = ({ x, y, s, est, v }) => {
  const copa = est === "outono" ? ["#e07a2e", "#d4542b", "#f0a73a"][v % 3] : est === "primavera" ? "#5fae4e" : "#4e9a44";
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} style={{ filter: SOMBRA }}>
      <rect x={-12} y={-100} width={24} height={100} fill="#7a4a2a" />
      {est === "inverno" ? <g stroke="#7a4a2a" strokeWidth={12} strokeLinecap="round"><path d="M0 -95 L-55 -170 M0 -120 L50 -190 M-30 -135 L-70 -140 M25 -150 L70 -150 M0 -100 V-210" /><path d="M-62 -176 L-48 -176 M44 -196 L58 -194 M-6 -214 H8" stroke="#ffffff" strokeWidth={10} /></g>
        : <><circle cx={0} cy={-160} r={85} fill={copa} /><circle cx={-50} cy={-118} r={50} fill={misturar(copa, "#ffffff", 0.1)} /><circle cx={55} cy={-122} r={55} fill={misturar(copa, "#000000", 0.1)} />
          {est === "primavera" && [[-40, -190], [20, -210], [50, -150], [-60, -130], [0, -120], [30, -180]].map(([fx, fy], i) => <circle key={i} cx={fx} cy={fy} r={10} fill={i % 2 ? "#ffb3c7" : "#ffffff"} />)}
          {est === "verao" && v % 2 === 0 && [[-30, -170], [35, -140], [10, -200]].map(([fx, fy], i) => <circle key={i} cx={fx} cy={fy} r={11} fill="#e63946" />)}</>}
    </g>
  );
};
const Moita: React.FC<P & { cor: string; flor?: string }> = ({ x, y, s, cor, flor }) => (
  <g transform={`translate(${x},${y}) scale(${s})`} style={{ filter: SOMBRA }}>
    <path d="M-80 0 Q-90 -50 -45 -55 Q-30 -95 10 -80 Q50 -100 70 -55 Q100 -40 85 0 Z" fill={cor} />
    {flor && [[-40, -40], [10, -62], [50, -35]].map(([fx, fy], i) => <circle key={i} cx={fx} cy={fy} r={9} fill={flor} />)}
  </g>
);
const Casa: React.FC<P & { cor: string; teto: string; luz: boolean; neve: boolean; t: number }> = ({ x, y, s, cor, teto, luz, neve, t }) => (
  <g transform={`translate(${x},${y}) scale(${s})`} style={{ filter: SOMBRA }}>
    {[0, 1, 2, 3].map((i) => { const k = ((t * 0.7 + i / 4 + x * 0.001) % 1); return <circle key={"f" + i} cx={78 + k * 40 + Math.round(Math.sin((t + i) * 3)) * 6} cy={-270 - k * 180} r={14 + k * 26} fill="#eef0f2" opacity={0.85 * (1 - k)} stroke="none" />; })}
    <rect x={60} y={-260} width={36} height={70} fill="#8d5a44" />
    <rect x={-110} y={-150} width={220} height={150} fill={cor} />
    <polygon points="-135,-150 0,-250 135,-150" fill={teto} />
    {neve && <path d="M-135 -150 L0 -250 L135 -150 L120 -146 L0 -232 L-120 -146 Z" fill="#ffffff" />}
    <rect x={-25} y={-80} width={50} height={80} fill="#6d4c41" />
    {[-68, 68].map((wx) => <g key={wx}><rect x={wx - 22} y={-122} width={44} height={40} fill={luz ? "#ffe27a" : "#bfe3ff"} stroke={TINTA} strokeWidth={4} /><path d={`M${wx} -122 V-82 M${wx - 22} -102 H${wx + 22}`} stroke={TINTA} strokeWidth={3} /></g>)}
  </g>
);
const Predio: React.FC<P & { cor: string; andares: number; luz: boolean; seed: number }> = ({ x, y, s, cor, andares, luz, seed }) => (
  <g transform={`translate(${x},${y}) scale(${s})`} style={{ filter: SOMBRA }}>
    <rect x={-80} y={-andares * 70 - 14} width={160} height={14} fill={misturar(cor, "#000000", 0.2)} />
    <rect x={-80} y={-andares * 70} width={160} height={andares * 70} fill={cor} />
    {Array.from({ length: andares }, (_, i) => [-40, 40].map((ox, j) => <rect key={i + "" + ox} x={ox - 18} y={-i * 70 - 55} width={36} height={34} fill={luz ? ((i * 3 + j + seed) % 3 ? "#ffe27a" : "#34406a") : "#cfe9ff"} />))}
  </g>
);
const Poste: React.FC<P & { luz: boolean }> = ({ x, y, s, luz }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    {luz && <circle cx={0} cy={-300} r={70} fill="#ffe8a0" opacity={0.35} stroke="none" />}
    <rect x={-6} y={-300} width={12} height={300} fill="#3d4152" />
    <rect x={-22} y={-322} width={44} height={30} rx={6} fill={luz ? "#fff1a8" : "#dfe6ee"} stroke={TINTA} strokeWidth={4} />
  </g>
);
const Cerca: React.FC<{ x0: number; x1: number; y: number; cor: string }> = ({ x0, x1, y, cor }) => (
  <g style={{ filter: SOMBRA }}>
    <rect x={x0} y={y - 70} width={x1 - x0} height={14} fill={cor} /><rect x={x0} y={y - 36} width={x1 - x0} height={14} fill={cor} />
    {Array.from({ length: Math.ceil((x1 - x0) / 70) }, (_, i) => <polygon key={i} points={`${x0 + i * 70 - 12},${y} ${x0 + i * 70 - 12},${y - 92} ${x0 + i * 70},${y - 106} ${x0 + i * 70 + 12},${y - 92} ${x0 + i * 70 + 12},${y}`} fill={cor} />)}
  </g>
);
const Montanha: React.FC<P & { cor: string; neve: boolean }> = ({ x, y, s, cor, neve }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <polygon points="-300,0 -40,-380 30,-300 90,-360 320,0" fill={cor} />
    {neve && <polygon points="-40,-380 -95,-300 -50,-310 -10,-280 30,-300 60,-330 90,-360 120,-300 70,-320 30,-300 0,-340" fill="#ffffff" />}
  </g>
);
const Castelo: React.FC<P & { t: number }> = ({ x, y, s, t }) => (
  <g transform={`translate(${x},${y}) scale(${s})`} style={{ filter: SOMBRA }}>
    {[-150, 150].map((ox) => <g key={"b" + ox}><rect x={ox - 3} y={-500} width={6} height={74} fill="#5a3a22" /><path d={Math.floor(t * 5 + ox) % 2 ? `M${ox + 3} -500 Q${ox + 30} -510 ${ox + 60} -496 L${ox + 3} -470 Z` : `M${ox + 3} -500 Q${ox + 30} -488 ${ox + 58} -500 L${ox + 3} -470 Z`} fill="#e63946" /></g>)}
    {[-150, 150].map((ox) => <g key={ox}><rect x={ox - 45} y={-330} width={90} height={330} fill="#c9c2d8" /><polygon points={`${ox - 60},-330 ${ox},-430 ${ox + 60},-330`} fill="#7b5ea7" /><rect x={ox - 12} y={-290} width={24} height={40} fill="#3b3355" /></g>)}
    <rect x={-110} y={-240} width={220} height={240} fill="#ddd6ea" />
    {[-90, -50, -10, 30, 70].map((bx) => <rect key={bx} x={bx} y={-270} width={24} height={30} fill="#ddd6ea" />)}
    <path d="M-40 0 V-70 A40 40 0 0 1 40 -70 V0 Z" fill="#6b4a3a" />
  </g>
);
const Cacto: React.FC<P> = ({ x, y, s }) => (
  <g transform={`translate(${x},${y}) scale(${s})`} style={{ filter: SOMBRA }}>
    <rect x={-22} y={-200} width={44} height={200} rx={22} fill="#4f9a54" /><rect x={-75} y={-140} width={34} height={80} rx={17} fill="#4f9a54" /><rect x={-75} y={-80} width={60} height={26} fill="#4f9a54" /><rect x={40} y={-170} width={34} height={90} rx={17} fill="#4f9a54" /><rect x={15} y={-100} width={58} height={26} fill="#4f9a54" />
  </g>
);
const Palmeira: React.FC<P> = ({ x, y, s }) => (
  <g transform={`translate(${x},${y}) scale(${s})`} style={{ filter: SOMBRA }}>
    <path d="M-12 0 Q10 -150 -5 -300 L12 -300 Q30 -150 12 0 Z" fill="#9b6a3c" />
    {[-150, -100, -40, 20, 80].map((a, i) => { const cx = Math.cos(a * Math.PI / 180) * 80, cy = -300 + Math.sin(a * Math.PI / 180) * 40; return <ellipse key={i} cx={cx} cy={cy} rx={90} ry={22} transform={`rotate(${a + 90} ${cx} ${cy})`} fill="#3f9b5a" />; })}
  </g>
);
const Pedra: React.FC<P & { neve: boolean }> = ({ x, y, s, neve }) => (
  <g transform={`translate(${x},${y}) scale(${s})`} style={{ filter: SOMBRA }}>
    <path d="M-60 0 L-48 -40 L-10 -58 L40 -46 L62 0 Z" fill="#9aa1ad" />{neve && <path d="M-48 -40 L-10 -58 L40 -46 L30 -38 L-10 -48 L-40 -32 Z" fill="#ffffff" />}
  </g>
);

const FIGURANTES: Personagem[] = [
  { id: "fig1", nome: "", pele: "#f1c7a3", cabelo: { cor: "#6b3e26", estilo: "curto" }, chapeu: "bone", corChapeu: "#2a9d8f", tipoRoupa: "camiseta", roupa: "#e76f51", calca: "#264653" },
  { id: "fig22", nome: "", pele: "#a8714a", cabelo: { cor: "#1b1b1b", estilo: "cacheado" }, tipoRoupa: "camiseta", roupa: "#8ecae6", calca: "#3d405b" },
  { id: "fig333", nome: "", pele: "#e8b896", cabelo: { cor: "#d9a441", estilo: "longo" }, tipoRoupa: "vestido", roupa: "#f4a7b9", calca: "#3d405b" },
] as Personagem[];
const Figurante: React.FC<{ i: number; t: number; y: number; s: number; faixa: [number, number] }> = ({ i, t, y, s, faixa }) => {
  const vel = (i % 2 ? -1 : 1) * (55 + i * 12), w = faixa[1] - faixa[0];
  const x = faixa[0] + ((((t * vel + i * 700) % w) + w) % w);
  return <BonecoRecorte per={FIGURANTES[i % FIGURANTES.length]} x={x} y={y} s={s} pose={{ acao: "anda", t: t + i, boca: "fecha", silaba: -1, olhar: 0, dir: vel > 0 ? 1 : -1, perfil: true, semente: i }} />;
};
const Passaros: React.FC<{ t: number }> = ({ t }) => (
  <g fill="none" stroke="#2b2b3a" strokeWidth={5} strokeLinecap="round">
    {[0, 1, 2].map((i) => { const x = -600 + ((t * 90 + i * 70 + 400) % 2600), y = 620 + i * 34 + (i % 2) * 20, a = Math.floor(t * 6 + i) % 2;
      return <path key={i} d={a ? `M${x - 22} ${y} Q${x - 11} ${y - 14} ${x} ${y} Q${x + 11} ${y - 14} ${x + 22} ${y}` : `M${x - 22} ${y - 8} Q${x - 11} ${y + 4} ${x} ${y} Q${x + 11} ${y + 4} ${x + 22} ${y - 8}`} />; })}
  </g>
);
const Carro: React.FC<{ t: number; y: number; luz: boolean; cor: string; vel: number; atraso: number }> = ({ t, y, luz, cor, vel, atraso }) => {
  const x = vel > 0 ? -900 + ((t * vel + atraso) % 3400) : 2000 - ((t * -vel + atraso) % 3400);
  return (
    <g transform={`translate(${x},${y + (Math.floor(t * 8) % 2 ? -3 : 0)}) scale(${vel > 0 ? 1 : -1},1)`} stroke={TINTA} strokeWidth={4} strokeLinejoin="round">
      <path d="M-130 -30 L-120 -70 L-60 -76 L-30 -120 L60 -120 L100 -76 L140 -66 L140 -30 Z" fill={cor} />
      <path d="M-22 -110 L50 -110 L80 -78 L-44 -78 Z" fill="#cfe9ff" />
      {[-80, 90].map((rx) => <circle key={rx} cx={rx} cy={-26} r={26} fill="#2b2b2b" />)}
      {luz && <path d="M140 -60 L420 -100 L420 -10 Z" fill="#fff3b0" opacity={0.4} stroke="none" />}
    </g>
  );
};

// ---------------------------------------------------------------- montagem por camadas
/** Uma camada que anda com fator f da câmera (0 = parada no céu, 1 = presa ao chão). */
const Camada: React.FC<{ f: number; camX: number; camY: number; children: React.ReactNode }> = ({ f, camX, camY, children }) => (
  <g transform={`translate(${(camX - 540) * (1 - f)},${(camY - 1360) * (1 - f) * 0.6})`}>{children}</g>
);

export const CenarioRecorte: React.FC<{ lugar: Lugar; hora: Hora; est: Estacao; camX: number; camY: number; t: number }> = ({ lugar, hora, est, camX, camY, t }) => {
  // vento: árvores e moitas balançam em degraus (cada uma no seu tempo)
  const vento = (n: React.ReactNode, x: number, y: number, k = 1) => <g key={"v" + x} transform={`rotate(${(Math.floor(t * 2.2 + x * 0.013) % 2 ? 1.6 : -1.4) * k} ${x} ${y})`}>{n}</g>;
  const cor = coresDe(lugar, est);
  const ceu = ceuDe(hora, cor.ceu, lugar);
  const luz = hora === "noite" || hora === "anoitecer";
  const neve = est === "inverno" && cor.chao === "#f6f8fc";
  const H = CHAO_Y;
  const camadas = useMemo(() => {
    const r = aleatorio(lugar.length * 13 + est.length * 5);
    const fundo: React.ReactNode[] = [], meio: React.ReactNode[] = [], frente: React.ReactNode[] = [];
    const xs = (n: number, x0 = -650, x1 = 1730) => Array.from({ length: n }, (_, i) => x0 + ((x1 - x0) * (i + 0.5)) / n + (r() - 0.5) * 70);
    const moitaCor = est === "outono" ? "#a8742f" : neve ? "#e8eef6" : "#3f8a3a";
    const flor = est === "primavera" ? "#ff8fb1" : est === "verao" ? "#ffd23f" : undefined;
    if (lugar === "cidade") {
      xs(9).forEach((x, i) => fundo.push(<Predio key={"f" + i} x={x} y={H - 40} s={0.75 + r() * 0.3} cor={["#8aa5c4", "#b4a3d1", "#9dc2b4", "#c7b29a"][i % 4]} andares={5 + Math.floor(r() * 4)} luz={luz} seed={i} />));
      xs(7).forEach((x, i) => meio.push(<Predio key={"m" + i} x={x} y={H} s={0.95 + r() * 0.35} cor={["#9bb7d4", "#c9b6e4", "#f2c6a0", "#a8d5ba", "#f4a7a7"][i % 5]} andares={3 + Math.floor(r() * 3)} luz={luz} seed={i + 3} />));
      xs(5).forEach((x, i) => frente.push(<Poste key={"p" + i} x={x} y={H + 30} s={1} luz={luz} />));
    } else if (lugar === "floresta" || lugar === "montanha") {
      xs(14).forEach((x, i) => fundo.push(vento(<Pinheiro key={"f" + i} x={x} y={H - 50} s={0.6 + r() * 0.3} cor={misturar("#2f6b3a", cor.morro, 0.45)} neve={neve} />, x, H - 50, 0.6)));
      xs(10).forEach((x, i) => meio.push(vento(i % 3 === 1 && lugar === "floresta" ? <Arvore key={"m" + i} x={x} y={H} s={0.9 + r() * 0.4} est={est} v={i} /> : <Pinheiro key={"m" + i} x={x} y={H + (i % 2) * 14} s={0.85 + r() * 0.5} neve={neve} />, x, H)));
      xs(6).forEach((x, i) => frente.push(i % 2 ? <Pedra key={"r" + i} x={x} y={H + 60} s={0.9 + r() * 0.5} neve={neve} /> : <Moita key={"b" + i} x={x} y={H + 50} s={0.8 + r() * 0.4} cor={moitaCor} flor={flor} />));
    } else if (lugar === "campo" || lugar === "escola") {
      xs(8).forEach((x, i) => fundo.push(vento(<Arvore key={"f" + i} x={x} y={H - 50} s={0.55 + r() * 0.25} est={est} v={i} />, x, H - 50, 0.7)));
      meio.push(<Casa key="c1" x={260} y={H} s={1} cor={lugar === "escola" ? "#f4a261" : "#ffd6a5"} teto="#c8553d" luz={luz} neve={neve} t={t} />);
      meio.push(<Casa key="c2" x={1250} y={H} s={0.9} cor="#cde7b0" teto="#5c7aa8" luz={luz} neve={neve} t={t} />);
      meio.push(<Casa key="c3" x={-420} y={H} s={0.95} cor="#f7c6d0" teto="#7b5ea7" luz={luz} neve={neve} t={t} />);
      [-80, 580, 840, 1560].forEach((x, i) => meio.push(vento(<Arvore key={"m" + i} x={x} y={H + 10} s={0.85 + r() * 0.3} est={est} v={i + 1} />, x, H + 10)));
      frente.push(<Cerca key="cerca" x0={-700} x1={1800} y={H + 40} cor={neve ? "#e9e2d6" : "#f1e3c6"} />);
      xs(6).forEach((x, i) => frente.push(<Moita key={"b" + i} x={x} y={H + 70} s={0.7 + r() * 0.3} cor={moitaCor} flor={flor} />));
    } else if (lugar === "castelo") {
      xs(10).forEach((x, i) => fundo.push(vento(<Pinheiro key={"f" + i} x={x} y={H - 50} s={0.55 + r() * 0.3} cor={misturar("#2f6b3a", cor.morro, 0.4)} neve={neve} />, x, H - 50, 0.6)));
      meio.push(<Castelo key="c" x={540} y={H} s={1.2} t={t} />);
      [-200, 80, 1000, 1300].forEach((x, i) => meio.push(vento(<Pinheiro key={"m" + i} x={x} y={H} s={1 + r() * 0.2} neve={neve} />, x, H)));
      xs(5).forEach((x, i) => frente.push(<Moita key={"b" + i} x={x} y={H + 60} s={0.8} cor={moitaCor} flor={flor} />));
    } else if (lugar === "deserto") {
      xs(6).forEach((x, i) => meio.push(<Cacto key={"m" + i} x={x} y={H + 10} s={0.8 + r() * 0.5} />));
      xs(4).forEach((x, i) => frente.push(<Pedra key={"r" + i} x={x} y={H + 60} s={0.8 + r() * 0.4} neve={false} />));
    } else if (lugar === "praia") {
      [-300, 60, 900, 1060, 1500].forEach((x, i) => meio.push(vento(<Palmeira key={i} x={x} y={H + 20} s={1 + r() * 0.3} />, x, H + 20, 1.5)));
    }
    return { fundo, meio, frente };
  }, [lugar, est, luz, neve, cor.morro, H, t]);
  const estrelas = useMemo(() => Array.from({ length: 70 }, (_, i) => ({ x: (i * 197) % 2400 - 650, y: (i * 131) % 1000 - 200, r: 2.5 + (i % 3) })), []);
  return (
    <g>
      <defs><linearGradient id="ceuR" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={ceu.alto} /><stop offset="1" stopColor={ceu.baixo} /></linearGradient></defs>
      <Camada f={0.05} camX={camX} camY={camY}>
        <rect x={-900} y={-900} width={2900} height={H + 900} fill="url(#ceuR)" />
        {ceu.estrelas && estrelas.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r * ((i + Math.floor(t * 3)) % 7 === 0 ? 1.6 : 1)} fill="#ffffff" opacity={(hora === "anoitecer" ? 0.5 : 1) * ((i * 3 + Math.floor(t * 4)) % 5 === 0 ? 0.25 : 1)} />)}
        {ceu.astro && (hora === "noite" ? <g><circle cx={860} cy={ceu.astroY} r={70} fill={ceu.astro} /><circle cx={890} cy={ceu.astroY - 16} r={60} fill={ceu.alto} /></g> : <circle cx={hora === "manha" ? 220 : 880} cy={ceu.astroY} r={80} fill={ceu.astro} />)}
      </Camada>
      {!ceu.estrelas || hora === "anoitecer" ? <Camada f={0.12} camX={camX} camY={camY}><g stroke={TINTA} strokeWidth={3}>{[[160, 300, 1], [760, 190, 0.8], [1300, 340, 0.7], [-380, 220, 0.9]].map(([nx, ny, ns], i) => <Nuvem key={i} x={((nx + Math.floor(t * 4) * 4 * (1 + i * 0.3) + 900) % 2600) - 900} y={ny} s={ns} />)}</g>{hora !== "noite" && lugar !== "espaco" && <Passaros t={t} />}</Camada> : null}
      <Camada f={0.15} camX={camX} camY={camY}><VidaCeu lugar={lugar} hora={hora} t={t} /></Camada>
      <Camada f={0.3} camX={camX} camY={camY}><g stroke={TINTA} strokeWidth={2.5} strokeLinejoin="round">
        {(lugar === "montanha" || lugar === "deserto" || lugar === "floresta") && <><Montanha x={-200} y={H - 60} s={1.4} cor={misturar(cor.morro, ceu.baixo, 0.35)} neve={lugar === "montanha" || neve} /><Montanha x={520} y={H - 60} s={1.7} cor={misturar(cor.morro, ceu.baixo, 0.25)} neve={lugar === "montanha" || neve} /><Montanha x={1300} y={H - 60} s={1.3} cor={misturar(cor.morro, ceu.baixo, 0.35)} neve={lugar === "montanha" || neve} /></>}
        {lugar !== "espaco" && <path d={`M-900 ${H - 70} Q -300 ${H - 260} 200 ${H - 110} Q 700 ${H - 280} 1200 ${H - 100} Q 1600 ${H - 230} 2000 ${H - 90} L2000 ${H + 10} L-900 ${H + 10} Z`} fill={cor.morro} />}
      </g></Camada>
      <Camada f={0.55} camX={camX} camY={camY}>
        {lugar !== "espaco" && <path d={`M-900 ${H - 30} Q -100 ${H - 150} 450 ${H - 50} Q 1000 ${H - 170} 2000 ${H - 40} L2000 ${H + 10} L-900 ${H + 10} Z`} fill={cor.morro2} />}
        <g stroke={TINTA} strokeWidth={2.5} strokeLinejoin="round">{camadas.fundo}</g>
      </Camada>
      <Camada f={0.8} camX={camX} camY={camY}>
        <g stroke={TINTA} strokeWidth={3.5} strokeLinejoin="round">{camadas.meio}</g>
        {["cidade", "campo", "escola", "castelo"].includes(lugar) && hora !== "noite" && [0, 1].map((i) => <Figurante key={i} i={i + (lugar.length % 2)} t={t} y={H + 24} s={0.42} faixa={[-700, 1800]} />)}
      </Camada>
      {/* chão: anda com os bonecos */}
      <rect x={-900} y={H} width={2900} height={1200} fill={lugar === "mar" ? cor.morro : cor.chao} />
      {lugar === "cidade" && <><rect x={-900} y={H + 150} width={2900} height={260} fill="#7d7b78" />{Array.from({ length: 24 }, (_, i) => <rect key={i} x={-880 + i * 130} y={H + 272} width={70} height={14} fill="#f3ead6" />)}<rect x={-900} y={H + 140} width={2900} height={14} fill="#9b978f" /></>}
      {lugar === "praia" && <><rect x={-900} y={H - 30} width={2900} height={60} fill="#4fb3e8" /><path transform={`translate(${(Math.floor(t * 3) % 2) * 50},0)`} d={`M-950 ${H + 30} ${Array.from({ length: 31 }, (_, i) => `Q ${-910 + i * 100} ${H + 50} ${-860 + i * 100} ${H + 30}`).join(" ")}`} stroke="#ffffff" strokeWidth={8} fill="none" /></>}
      {verde(lugar) && lugar !== "montanha" && !neve && <path d={`M505 ${H} L575 ${H} Q 640 ${H + 300} 900 ${H + 1200} L 180 ${H + 1200} Q 440 ${H + 300} 505 ${H} Z`} fill={misturar(cor.chao, "#e6c88f", 0.55)} />}
      {est === "primavera" && verde(lugar) && Array.from({ length: 40 }, (_, i) => <circle key={i} cx={(i * 263) % 2600 - 760} cy={H + 60 + ((i * 97) % 600)} r={9} fill={i % 3 ? "#ff8fb1" : "#ffffff"} />)}
      {est === "outono" && verde(lugar) && Array.from({ length: 50 }, (_, i) => <ellipse key={i} cx={(i * 211) % 2600 - 760} cy={H + 50 + ((i * 89) % 620)} rx={13} ry={7} fill={["#e07a2e", "#d4542b", "#f0a73a"][i % 3]} transform={`rotate(${i * 37} ${(i * 211) % 2600 - 760} ${H + 50 + ((i * 89) % 620)})`} />)}
      {neve && Array.from({ length: 18 }, (_, i) => <ellipse key={i} cx={(i * 331) % 2600 - 760} cy={H + 80 + ((i * 113) % 560)} rx={60 + (i % 4) * 20} ry={12} fill="#dfe7f2" />)}
      <path d={`M-900 ${H} L2000 ${H}`} stroke="rgba(0,0,0,.12)" strokeWidth={6} />
      {verde(lugar) && !neve && <g fill="none" stroke={misturar(cor.chao, "#000000", 0.25)} strokeWidth={4} strokeLinecap="round">{Array.from({ length: 46 }, (_, i) => { const gx = (i * 157) % 2700 - 800, gy = H + 70 + ((i * 89) % 640), v = Math.floor(t * 2 + i) % 2 ? 3 : 0; return <path key={"g" + i} d={`M${gx - 12} ${gy} l${-4 + v} -18 M${gx} ${gy} l${v} -26 M${gx + 12} ${gy} l${4 + v} -18`} />; })}</g>}
      <g stroke={TINTA} strokeWidth={3.5} strokeLinejoin="round">{camadas.frente}</g>
      <VidaChao lugar={lugar} hora={hora} est={est} t={t} H={H} />
      {lugar === "cidade" && <><Carro t={t} y={H + 250} luz={luz} cor="#e63946" vel={520} atraso={0} /><Carro t={t} y={H + 380} luz={luz} cor="#ffd23f" vel={-430} atraso={1500} /></>}
      {/* vaga-lumes à noite, borboletas de dia na primavera e no verão */}
      {(hora === "noite" || hora === "anoitecer") && verde(lugar) && !neve && Array.from({ length: 16 }, (_, i) => <circle key={"vg" + i} cx={(i * 233) % 2200 - 560 + Math.round(Math.sin(t * 1.3 + i) * 4) * 8} cy={H - 40 + ((i * 71) % 300) + Math.round(Math.cos(t + i) * 3) * 8} r={7} fill="#fff59d" opacity={Math.floor(t * 3 + i) % 3 ? 1 : 0.2} />)}
      {(est === "primavera" || est === "verao") && verde(lugar) && hora !== "noite" && [0, 1, 2].map((i) => { const bx = (i * 520 + t * 60 * (i % 2 ? -1 : 1) + 3000) % 2400 - 600, by = H - 60 + i * 90 + Math.round(Math.sin(t * 2 + i) * 3) * 14, a = Math.floor(t * 10 + i) % 2;
        return <g key={"bb" + i} transform={`translate(${bx},${by})`} stroke={TINTA} strokeWidth={2.5}><ellipse cx={-10} cy={0} rx={a ? 12 : 5} ry={14} fill={["#ffb703", "#8ecae6", "#ff8fb1"][i]} /><ellipse cx={10} cy={0} rx={a ? 12 : 5} ry={14} fill={["#ffb703", "#8ecae6", "#ff8fb1"][i]} /></g>; })}
    </g>
  );
};

/** Neve caindo em tela cheia, no ritmo travado (o quadro já vem em degraus). */
export const NeveCaindo: React.FC<{ t: number }> = ({ t }) => (
  <svg viewBox="0 0 1080 1920" width="100%" height="100%" style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
    {Array.from({ length: 90 }, (_, i) => {
      const vel = 90 + (i % 5) * 35, x = (i * 173) % 1120 - 20 + Math.round(Math.sin(t * 1.5 + i) * 3) * 6;
      const y = ((i * 241) % 2100 + t * vel) % 2100 - 90;
      return <circle key={i} cx={x} cy={y} r={5 + (i % 4) * 2.5} fill="#ffffff" opacity={0.92} />;
    })}
  </svg>
);
/** Folhas caindo no outono. */
export const FolhasCaindo: React.FC<{ t: number }> = ({ t }) => (
  <svg viewBox="0 0 1080 1920" width="100%" height="100%" style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
    {Array.from({ length: 22 }, (_, i) => {
      const x = (i * 197) % 1080 + Math.sin(t * 2 + i) * 60, y = ((i * 311) % 2100 + t * (110 + (i % 3) * 30)) % 2100 - 90;
      return <ellipse key={i} cx={x} cy={y} rx={16} ry={8} fill={["#e07a2e", "#d4542b", "#f0a73a"][i % 3]} transform={`rotate(${Math.round(t * 4 + i) * 45} ${x} ${y})`} />;
    })}
  </svg>
);

export function misturar(a: string, b: string, k: number) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const c = (s: number) => Math.round(((pa >> s) & 255) * (1 - k) + ((pb >> s) & 255) * k);
  return "#" + ((c(16) << 16) | (c(8) << 8) | c(0)).toString(16).padStart(6, "0");
}
