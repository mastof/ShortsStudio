// Vida do estilo Recorte: bichos e pequenos acontecimentos de cada lugar, tudo em degraus (o quadro já vem travado).
// Céu: estrela cadente, avião, gaivotas, urubu, águia, disco voador. Chão: cachorro passeando, gato na cerca
// balançando o rabo, coelho pulando, pombos bicando, caranguejo de lado, bola de feno rolando, coruja à noite,
// peixe saltando do mar. Cada bicho é desenhado aqui, peça por peça, com contorno fino de tinta.
import React from "react";
import type { Lugar } from "./tipos";
import type { Hora, Estacao } from "./recorteCenario";

const TINTA = "#1b1712";
const tr = { stroke: TINTA, strokeWidth: 3.5, strokeLinejoin: "round" as const };
/** Posição que dá a volta num trecho (o bicho sai de um lado e volta pelo outro). */
const volta = (t: number, vel: number, x0: number, w: number, fase = 0) => x0 + ((((t * vel + fase) % w) + w) % w);

// ---------------------------------------------------------------- bichos do chão
const Cachorro: React.FC<{ x: number; y: number; t: number; dir: 1 | -1; cor: string }> = ({ x, y, t, dir, cor }) => {
  const p = Math.floor(t * 8) % 2, rabo = Math.floor(t * 10) % 2;
  return (
    <g transform={`translate(${x},${y + (p ? -4 : 0)}) scale(${dir * 0.9},0.9)`} {...tr}>
      <ellipse cx={0} cy={18} rx={70} ry={8} fill="rgba(0,0,0,.18)" stroke="none" />
      {[-40, -22, 26, 44].map((lx, i) => <rect key={lx} x={lx - 7 + ((i % 2) === p ? 8 : -4)} y={-22} width={14} height={36} rx={6} fill={cor} />)}
      <path d={rabo ? "M-56 -40 Q-84 -70 -76 -86" : "M-56 -40 Q-90 -54 -94 -74"} stroke={TINTA} strokeWidth={13} fill="none" strokeLinecap="round" />
      <path d={rabo ? "M-56 -40 Q-84 -70 -76 -86" : "M-56 -40 Q-90 -54 -94 -74"} stroke={cor} strokeWidth={7} fill="none" strokeLinecap="round" />
      <ellipse cx={0} cy={-36} rx={60} ry={28} fill={cor} />
      <ellipse cx={-10} cy={-40} rx={22} ry={14} fill="rgba(255,255,255,.35)" stroke="none" />
      <g transform={`translate(58,-70) rotate(${p ? -4 : 4})`}>
        <ellipse cx={0} cy={0} rx={32} ry={28} fill={cor} />
        <ellipse cx={26} cy={10} rx={18} ry={13} fill="#f3e2c7" />
        <circle cx={40} cy={4} r={6} fill={TINTA} />
        <circle cx={8} cy={-6} r={6} fill="#ffffff" strokeWidth={2.5} /><circle cx={10} cy={-6} r={2.5} fill={TINTA} stroke="none" />
        <path d={p ? "M-18 -18 Q-34 0 -22 26 Q-10 6 -6 -14 Z" : "M-18 -18 Q-40 -6 -30 20 Q-12 4 -6 -14 Z"} fill={escurece(cor)} />
        {p === 0 && <path d="M30 22 Q36 34 44 24" fill="#e06b78" strokeWidth={2.5} />}
      </g>
    </g>
  );
};
const Gato: React.FC<{ x: number; y: number; t: number }> = ({ x, y, t }) => {
  const r = Math.floor(t * 2.4) % 3, pisca = (t % 3.3) < 0.12;
  return (
    <g transform={`translate(${x},${y})`} {...tr}>
      <path d={["M30 -10 Q70 -20 64 -70", "M30 -10 Q76 -4 84 -50", "M30 -10 Q60 -40 40 -80"][r]} stroke={TINTA} strokeWidth={14} fill="none" strokeLinecap="round" />
      <path d={["M30 -10 Q70 -20 64 -70", "M30 -10 Q76 -4 84 -50", "M30 -10 Q60 -40 40 -80"][r]} stroke="#4a4a52" strokeWidth={8} fill="none" strokeLinecap="round" />
      <path d="M-34 0 Q-40 -60 0 -64 Q40 -60 34 0 Z" fill="#4a4a52" />
      <g transform="translate(0,-82)">
        <polygon points="-30,-14 -24,-46 -6,-24" fill="#4a4a52" /><polygon points="30,-14 24,-46 6,-24" fill="#4a4a52" />
        <ellipse rx={32} ry={27} fill="#4a4a52" />
        {pisca ? <path d="M-18 -2 H-6 M6 -2 H18" strokeWidth={3} /> : <>{[-12, 12].map((ex) => <ellipse key={ex} cx={ex} cy={-2} rx={7} ry={9} fill="#d7f26b" strokeWidth={2} />)}{[-12, 12].map((ex) => <rect key={"p" + ex} x={ex - 1.5} y={-9} width={3} height={14} fill={TINTA} stroke="none" />)}</>}
        <path d="M-4 10 L4 10 L0 15 Z" fill="#ff9bb0" strokeWidth={2} />
        <path d="M-10 12 L-36 8 M-10 16 L-36 18 M10 12 L36 8 M10 16 L36 18" strokeWidth={2} />
      </g>
    </g>
  );
};
const Coelho: React.FC<{ x: number; y: number; t: number }> = ({ x, y, t }) => {
  const fase = Math.floor(t * 6) % 6, alto = [0, 22, 34, 22, 0, 0][fase];
  const xx = x;
  return (
    <g transform={`translate(${xx},${y - alto})`} {...tr}>
      <ellipse cx={0} cy={alto + 6} rx={30 - alto * 0.4} ry={6} fill="rgba(0,0,0,.18)" stroke="none" />
      <ellipse cx={0} cy={-20} rx={30} ry={24} fill="#f4efe8" />
      <circle cx={-30} cy={-22} r={10} fill="#ffffff" />
      <g transform="translate(26,-44)"><ellipse rx={18} ry={16} fill="#f4efe8" /><ellipse cx={-4} cy={-34} rx={7} ry={22} fill="#f4efe8" transform={`rotate(${fase > 2 ? -18 : -6})`} /><ellipse cx={8} cy={-32} rx={7} ry={22} fill="#f4efe8" transform={`rotate(${fase > 2 ? 10 : 18})`} /><circle cx={8} cy={-2} r={3.5} fill={TINTA} stroke="none" /><circle cx={17} cy={5} r={3} fill="#ff9bb0" strokeWidth={1.5} /></g>
    </g>
  );
};
const Pombo: React.FC<{ x: number; y: number; t: number; i: number }> = ({ x, y, t, i }) => {
  const bica = Math.floor(t * 3 + i * 1.7) % 3 === 0, p = Math.floor(t * 4 + i) % 2;
  return (
    <g transform={`translate(${x + (p ? 4 : 0)},${y}) scale(${i % 2 ? -0.8 : 0.8},0.8)`} {...tr}>
      <path d="M-6 0 V10 M6 0 V10" stroke="#e8875b" strokeWidth={4} />
      <path d="M-40 -12 Q-30 -40 6 -36 Q34 -34 34 -14 Q20 4 -20 0 Z" fill="#9aa3b5" />
      <path d="M-40 -12 L-58 -20 L-56 -6 Z" fill="#6f7789" />
      <g transform={bica ? "translate(40,-6) rotate(50)" : "translate(30,-40)"}><circle r={14} fill="#8790a6" /><circle cx={5} cy={-3} r={3} fill={TINTA} stroke="none" /><path d="M12 0 L22 3 L12 6 Z" fill="#e8b25b" strokeWidth={2} /></g>
      <path d="M8 -30 Q20 -26 22 -16" stroke="#7fbf9a" strokeWidth={5} fill="none" />
    </g>
  );
};
const Caranguejo: React.FC<{ x: number; y: number; t: number }> = ({ x, y, t }) => {
  const p = Math.floor(t * 8) % 2, garra = Math.floor(t * 3) % 2;
  return (
    <g transform={`translate(${x},${y})`} {...tr}>
      {[-1, 1].map((k) => [0, 1, 2].map((j) => <path key={k + "" + j} d={`M${k * 18} ${-6 + j * 6} L${k * (40 + j * 4)} ${(p ^ j % 2) ? 6 : 12}`} strokeWidth={4} fill="none" stroke="#c2432c" />))}
      <ellipse cx={0} cy={-10} rx={30} ry={18} fill="#e8573a" />
      {[-1, 1].map((k) => <g key={k} transform={`translate(${k * 30},-30) rotate(${k * (garra ? 20 : -10)})`}><path d={`M0 0 L${k * 10} -14`} strokeWidth={4} stroke="#c2432c" /><path d={`M${k * 4} -14 Q${k * 22} -30 ${k * 12} -38 L${k * 8} -24 Z`} fill="#e8573a" /></g>)}
      {[-8, 8].map((ex) => <g key={ex}><path d={`M${ex} -24 V-34`} strokeWidth={3} /><circle cx={ex} cy={-36} r={5} fill="#ffffff" strokeWidth={2} /><circle cx={ex} cy={-36} r={2} fill={TINTA} stroke="none" /></g>)}
    </g>
  );
};
const BolaDeFeno: React.FC<{ x: number; y: number; t: number }> = ({ x, y, t }) => {
  const q = Math.floor(t * 8), pula = [0, 18, 26, 18, 0, 0, 8, 0][q % 8];
  return (
    <g transform={`translate(${x},${y - pula - 40}) rotate(${q * 45})`} fill="none" stroke="#9b7a46" strokeWidth={5} strokeLinecap="round">
      <circle r={40} fill="rgba(196,160,100,.35)" stroke={TINTA} strokeWidth={3} />
      <path d="M-30 -20 Q0 -46 28 -16 Q40 14 6 30 Q-30 34 -32 4 Q-26 -12 0 -10 Q20 -4 14 12 Q2 22 -10 10" />
      <path d="M-20 26 L22 -28 M-36 -6 L34 10" />
    </g>
  );
};
const Coruja: React.FC<{ x: number; y: number; t: number }> = ({ x, y, t }) => {
  const pisca = (t % 2.6) < 0.15, vira = Math.floor(t / 1.7) % 3;
  return (
    <g transform={`translate(${x},${y})`} {...tr}>
      <rect x={-50} y={-40} width={100} height={40} rx={8} fill="#7a4a2a" /><ellipse cx={0} cy={-40} rx={50} ry={10} fill="#c9935f" />
      <ellipse cx={0} cy={-90} rx={38} ry={46} fill="#8b6b4a" />
      <ellipse cx={0} cy={-80} rx={24} ry={28} fill="#d9c09a" stroke="none" />
      <g transform={`translate(${[0, -8, 8][vira]},0)`}>
        <polygon points="-30,-124 -20,-150 -10,-126" fill="#8b6b4a" /><polygon points="30,-124 20,-150 10,-126" fill="#8b6b4a" />
        {[-16, 16].map((ex) => pisca ? <path key={ex} d={`M${ex - 12} -108 H${ex + 12}`} /> : <g key={ex}><circle cx={ex} cy={-108} r={15} fill="#ffd23f" /><circle cx={ex} cy={-108} r={6} fill={TINTA} stroke="none" /></g>)}
        <path d="M-5 -96 L5 -96 L0 -84 Z" fill="#e8a23b" strokeWidth={2} />
      </g>
    </g>
  );
};
const Peixe: React.FC<{ x: number; y: number; t: number }> = ({ x, y, t }) => {
  const c = (t % 3.2) / 0.9; if (c > 1) return null; // salta uma vez a cada 3,2 s
  const k = Math.floor(c * 8) / 8, px = x + k * 160, py = y - Math.sin(k * Math.PI) * 140;
  return (
    <g>
      <g transform={`translate(${px},${py}) rotate(${(k - 0.5) * 90})`} {...tr}>
        <path d="M-36 0 Q0 -26 36 0 Q0 26 -36 0 Z" fill="#ff9f43" /><path d="M-36 0 L-58 -16 L-56 16 Z" fill="#ff9f43" /><circle cx={20} cy={-4} r={4} fill={TINTA} stroke="none" />
      </g>
      {(k < 0.15 || k > 0.85) && <g fill="#ffffff" stroke={TINTA} strokeWidth={2.5}>{[-20, 0, 20].map((d) => <circle key={d} cx={(k < 0.5 ? x : x + 160) + d} cy={y - 10 - Math.abs(d) * 0.4} r={7} />)}</g>}
    </g>
  );
};

// ---------------------------------------------------------------- céu
const EstrelaCadente: React.FC<{ t: number }> = ({ t }) => {
  const c = (t % 4.5) / 0.7; if (c > 1) return null;
  const k = Math.floor(c * 7) / 7, x = 1300 - k * 900, y = 420 + k * 380;
  return <g><path d={`M${x} ${y} L${x + 220} ${y - 95}`} stroke="#ffffff" strokeWidth={5} strokeLinecap="round" opacity={0.6} /><polygon points={`${x},${y - 16} ${x + 5},${y - 5} ${x + 16},${y} ${x + 5},${y + 5} ${x},${y + 16} ${x - 5},${y + 5} ${x - 16},${y} ${x - 5},${y - 5}`} fill="#fff7c2" /></g>;
};
const Aviao: React.FC<{ t: number }> = ({ t }) => {
  const x = volta(t, 110, -700, 2700, 300);
  return (
    <g transform={`translate(${x},560)`} {...tr} strokeWidth={3}>
      <path d={`M-220 4 H-80`} stroke="#ffffff" strokeWidth={10} strokeLinecap="round" opacity={0.8} />
      <path d="M-70 -6 Q-60 -18 40 -14 Q74 -10 76 0 Q74 10 40 12 L-70 10 Z" fill="#f4f6f8" />
      <path d="M-60 -6 L-80 -36 L-56 -36 L-34 -8 Z M0 0 L-30 30 L-6 30 L24 4 Z" fill="#e63946" />
      {[-30, -14, 2, 18].map((wx) => <circle key={wx} cx={wx} cy={-2} r={4} fill="#8ecae6" strokeWidth={1.5} />)}
    </g>
  );
};
const Ave: React.FC<{ t: number; cx: number; cy: number; raio: number; cor: string; tam: number }> = ({ t, cx, cy, raio, cor, tam }) => {
  const a = Math.floor(t * 4) / 4 * 0.7, x = cx + Math.cos(a) * raio, y = cy + Math.sin(a) * raio * 0.3, bate = Math.floor(t * 3) % 4 === 0;
  return <g transform={`translate(${x},${y}) scale(${tam})`} {...tr}><path d={bate ? "M-60 -10 Q-30 -40 0 0 Q30 -40 60 -10 Q30 -16 0 8 Q-30 -16 -60 -10 Z" : "M-70 4 Q-30 -20 0 0 Q30 -20 70 4 Q30 -4 0 10 Q-30 -4 -70 4 Z"} fill={cor} /><circle cx={0} cy={-2} r={8} fill={cor} /></g>;
};
const Gaivotas: React.FC<{ t: number }> = ({ t }) => (
  <g>{[0, 1].map((i) => { const x = volta(t, 70 + i * 25, -600, 2500, i * 900), y = 600 + i * 70, b = Math.floor(t * 5 + i) % 2;
    return <path key={i} d={b ? `M${x - 30} ${y} Q${x - 15} ${y - 22} ${x} ${y} Q${x + 15} ${y - 22} ${x + 30} ${y}` : `M${x - 30} ${y - 10} Q${x - 15} ${y + 6} ${x} ${y} Q${x + 15} ${y + 6} ${x + 30} ${y - 10}`} fill="none" stroke={TINTA} strokeWidth={9} strokeLinecap="round" />; })}
    {[0, 1].map((i) => { const x = volta(t, 70 + i * 25, -600, 2500, i * 900), y = 600 + i * 70, b = Math.floor(t * 5 + i) % 2;
    return <path key={"w" + i} d={b ? `M${x - 30} ${y} Q${x - 15} ${y - 22} ${x} ${y} Q${x + 15} ${y - 22} ${x + 30} ${y}` : `M${x - 30} ${y - 10} Q${x - 15} ${y + 6} ${x} ${y} Q${x + 15} ${y + 6} ${x + 30} ${y - 10}`} fill="none" stroke="#ffffff" strokeWidth={4} strokeLinecap="round" />; })}</g>
);
const DiscoVoador: React.FC<{ t: number }> = ({ t }) => {
  const x = volta(t, 60, -500, 2200, 200), y = 560 + (Math.floor(t * 3) % 2) * 10;
  return (
    <g transform={`translate(${x},${y})`} {...tr}>
      {Math.floor(t * 2) % 3 === 0 && <polygon points="-40,20 40,20 90,300 -90,300" fill="#c5ffb0" opacity={0.3} stroke="none" />}
      <ellipse cx={0} cy={-18} rx={36} ry={28} fill="#bfe9ff" />
      <ellipse cx={0} cy={4} rx={90} ry={24} fill="#a3a8b8" />
      {[-56, -20, 20, 56].map((lx, i) => <circle key={lx} cx={lx} cy={8} r={6} fill={(Math.floor(t * 6) + i) % 2 ? "#ffd23f" : "#ff6b6b"} strokeWidth={2} />)}
    </g>
  );
};
const Planeta: React.FC = () => (
  <g transform="translate(830,720)" {...tr}><circle r={90} fill="#e0a95b" /><path d="M-90 -10 Q0 10 90 -10" fill="none" stroke="#c98a42" strokeWidth={10} /><path d="M-82 30 Q0 50 82 30" fill="none" stroke="#c98a42" strokeWidth={8} /><ellipse rx={160} ry={30} fill="none" stroke="#f3d7a0" strokeWidth={10} transform="rotate(-14)" /></g>
);

/** Bichos e acontecimentos do céu (camada lenta). */
export const VidaCeu: React.FC<{ lugar: Lugar; hora: Hora; t: number }> = ({ lugar, hora, t }) => {
  const noite = hora === "noite";
  return (
    <g>
      {lugar === "espaco" && <><Planeta /><DiscoVoador t={t} /></>}
      {(noite || lugar === "espaco") && <EstrelaCadente t={t} />}
      {!noite && lugar === "cidade" && <Aviao t={t} />}
      {!noite && lugar === "praia" && <Gaivotas t={t} />}
      {!noite && lugar === "deserto" && <Ave t={t} cx={700} cy={640} raio={260} cor="#3b2f2f" tam={0.9} />}
      {!noite && lugar === "montanha" && <Ave t={t + 2} cx={300} cy={600} raio={320} cor="#6b4a2a" tam={1.1} />}
    </g>
  );
};

/** Bichos do chão (andam junto com os bonecos, atrás deles). */
export const VidaChao: React.FC<{ lugar: Lugar; hora: Hora; est: Estacao; t: number; H: number }> = ({ lugar, hora, est, t, H }) => {
  const noite = hora === "noite";
  const neve = est === "inverno";
  const l: React.ReactNode[] = [];
  if (!noite && ["campo", "escola", "cidade", "praia", "castelo"].includes(lugar)) l.push(<Cachorro key="dog" x={volta(t, 150, -700, 2600, lugar.length * 200)} y={H + 150} t={t} dir={1} cor={lugar === "praia" ? "#e0b07a" : "#b8754a"} />);
  if (lugar === "campo" || lugar === "escola") l.push(<Gato key="gato" x={1010} y={H - 50} t={t} />);
  if (!noite && !neve && (lugar === "floresta" || (lugar === "campo" && est === "primavera"))) l.push(<Coelho key="coelho" x={-300 + ((Math.floor(t * 1) * 70) % 1600)} y={H + 110} t={t} />);
  if (lugar === "cidade" && !noite) [0, 1, 2].forEach((i) => l.push(<Pombo key={"pb" + i} x={-120 + i * 70 + (i === 2 ? 820 : 0)} y={H + 90} t={t} i={i} />));
  if (lugar === "praia") l.push(<Caranguejo key="car" x={volta(t, 45, -500, 2200, 600)} y={H + 130} t={t} />);
  if (lugar === "praia" || lugar === "mar") l.push(<Peixe key="peixe" x={760} y={H - 10} t={t} />);
  if (lugar === "deserto") l.push(<BolaDeFeno key="feno" x={volta(t, 210, -700, 2700, 100)} y={H + 140} t={t} />);
  if ((noite || hora === "anoitecer") && (lugar === "floresta" || lugar === "castelo" || lugar === "campo")) l.push(<Coruja key="coruja" x={lugar === "campo" ? 1250 : 860} y={H + 60} t={t} />);
  return <g>{l}</g>;
};

function escurece(c: string) {
  const n = parseInt(c.slice(1), 16); const f = (v: number) => Math.round(v * 0.7);
  return `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
