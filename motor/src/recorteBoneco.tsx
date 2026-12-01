// Boneco do estilo Recorte, no método da animação de recorte de cartolina (gênero South Park), com personagens
// ORIGINAIS: um molde só para todos (cabeçona, corpinho de casaco, pés ovais, mãos de luva) e cada um se distingue
// por roupa, cabelo, pele e chapéu. Contorno fino de tinta, sombra no chão, sombreado leve de um lado.
// Movimento "travado": as poses estalam de uma para outra. Gestos enquanto fala, tiques parado (mão na cintura,
// braços cruzados, coça a cabeça, olha em volta), quem ouve balança a cabeça. Boca por vogal da palavra.
import React, { useId, useMemo } from "react";
import { pecasDe } from "./boneco";
import type { Personagem, Palavra } from "./tipos";

const TINTA = "#1b1712";
const LINHA = 4.5;
export type Boca = "fecha" | "A" | "E" | "I" | "O" | "U" | "M";

/** Forma da boca no segundo t: a letra da palavra falada naquele ponto (vogal = boca aberta daquele jeito). */
export function bocaEm(palavras: Palavra[], t: number): { boca: Boca; silaba: number } {
  const p = palavras.find((w) => t >= w.s && t < w.e + 0.04);
  if (!p) return { boca: "fecha", silaba: -1 };
  const letras = p.w.toLowerCase().normalize("NFD").replace(/[^a-z]/g, "");
  if (!letras) return { boca: "fecha", silaba: -1 };
  const frac = Math.min(0.999, Math.max(0, (t - p.s) / Math.max(0.08, p.e - p.s)));
  const i = Math.floor(frac * letras.length), ch = letras[i];
  const silaba = Math.round(p.s * 100) + Math.floor(frac * Math.max(1, letras.replace(/[^aeiou]/g, "").length));
  const boca: Boca = ch === "a" ? "A" : ch === "e" ? "E" : ch === "i" || ch === "y" ? "I" : ch === "o" ? "O" : ch === "u" ? "U" : "mbpv".includes(ch) ? "M" : i % 2 ? "E" : "I";
  return { boca, silaba };
}

export type PoseRec = { acao: string; t: number; boca: Boca; silaba: number; olhar: number; dir: 1 | -1; perfil: boolean; costas?: boolean; ouvindo?: boolean; semente?: number };

const TIQUES = ["nada", "cintura", "cruza", "olha", "coca", "nada", "olha", "cintura"] as const;
const GESTOS = ["um", "abre", "aponta", "peito", "um", "dois", "nada", "abre"] as const;

/** Ângulo dos braços, em graus "para fora" a partir do braço caído (negativo = cruza na frente). [esquerdo, direito] */
function bracos(acao: string, t: number, fase: number, tique: string, gesto: string | null): [number, number] {
  switch (acao) {
    case "acena": return [6, Math.floor(t * 6) % 2 ? 150 : 118];
    case "aponta": return [6, 92];
    case "comemora": case "pula": return Math.floor(t * 7) % 2 ? [160, 160] : [140, 140];
    case "conjura": return [120, 125];
    case "pensa": return [-20, -150];
    case "surpreso": return [62, 62];
    case "triste": return [-6, -6];
    case "bravo": return [34, 34];
    case "ri": return [-42, -42];
    case "cochila": return [0, 0];
    case "anda": return ([[24, -14], [12, -4], [-14, 24], [-4, 12]] as [number, number][])[fase];
    case "corre": return ([[62, -34], [30, -12], [-34, 62], [-12, 30]] as [number, number][])[fase];
  }
  if (gesto) return gesto === "um" ? [6, 68] : gesto === "abre" ? [92, 92] : gesto === "aponta" ? [6, 96] : gesto === "peito" ? [6, -62] : gesto === "dois" ? [55, 55] : [8, 8];
  return tique === "cintura" ? [32, 32] : tique === "cruza" ? [-58, -58] : tique === "coca" ? [8, 168] : [7, 7];
}

export const BonecoRecorte: React.FC<{ per: Personagem; x: number; y: number; s: number; pose: PoseRec; desfoque?: boolean }> = ({ per, x, y, s, pose, desfoque }) => {
  const p = useMemo(() => pecasDe(per), [per]);
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const { acao, t, boca, silaba, dir, perfil, costas, ouvindo } = pose;
  const sem = pose.semente ?? per.id.length * 3;
  const anda = acao === "anda" || acao === "corre";
  const fase = anda ? Math.floor(t * (acao === "corre" ? 13 : 8)) % 4 : 0; // ciclo do passo
  const passo = fase >= 2 ? 1 : 0;
  const forca = acao === "corre" ? 1.5 : 1;
  const falando = boca !== "fecha";
  const ciclo = Math.floor((t + sem * 0.7) / 2.1);
  const tique = acao === "parado" && !falando ? TIQUES[(ciclo * 5 + sem) % TIQUES.length] : "nada";
  // gesto segurado ~2 s (na animação de recorte a pose fica parada e só a boca mexe; troca num estalo)
  const gesto = acao === "parado" && falando ? GESTOS[(Math.floor((t + sem) / 1.9) + sem) % GESTOS.length] : null;
  const [bE, bD] = bracos(acao, t, fase, tique, gesto);
  // corpo: ginga do andar, respiração em degraus, pulos
  const ginga = anda ? [4, 2, -4, -2][fase] * forca : acao === "ri" ? (Math.floor(t * 10) % 2 ? 3 : -3) : acao === "bravo" ? (Math.floor(t * 12) % 2 ? 1.5 : -1.5) : 0;
  const pulo = anda ? [0, 5, -4, -12][fase] * forca : acao === "pula" ? -[0, 60, 110, 60, 0][Math.floor(t * 8) % 5] : acao === "comemora" ? -(Math.floor(t * 7) % 2) * 28 : acao === "surpreso" && (t % 2.5) < 0.3 ? -34 : gesto === "abre" ? -6 : 0;
  const respira = Math.floor(t * 1.2 + sem) % 2 ? 1.018 : 1;
  // cabeça: pulinho por sílaba, aceno de quem ouve, inclinação que muda com o gesto
  const aceno = ouvindo && Math.floor(t * 1.4 + sem) % 3 === 0 ? 7 : 0;
  const balanco = falando ? (silaba % 2 ? -3 : 0) : aceno + (tique === "coca" ? 4 : 0);
  const inclina = falando ? [0, -4, 3, 0, 5, -3, 2, -5][Math.floor((t + sem) / 1.9) % 8] : tique === "coca" ? -7 : tique === "olha" ? (ciclo % 2 ? 4 : -4) : acao === "triste" ? 6 : acao === "pensa" ? -6 : 0;
  const olharX = tique === "olha" ? (Math.floor(t * 1.6) % 2 ? 1 : -1) : pose.olhar;
  const piscar = ((t * 0.55 + (sem % 5) * 0.37) % 3.1) < 0.1 || acao === "cochila";
  const reage = ouvindo && acao === "parado" ? (["neutro", "feliz", "neutro", "pensa", "feliz", "surpreso"] as const)[Math.floor((t + sem) / 1.4) % 6] : null;
  const expr = reage ? reage : acao === "triste" ? "triste" : acao === "surpreso" ? "surpreso" : acao === "ri" || acao === "comemora" || acao === "acena" ? "feliz" : acao === "pensa" ? "pensa" : acao === "bravo" ? "bravo" : "neutro";
  const pele = p.pele, cab = p.cabelo.cor;
  const alegre = acao === "ri" || (acao === "comemora" && Math.floor(t * 2) % 2 === 0);
  const enfase = gesto === "abre" || gesto === "aponta";
  // movimento secundário: o pompom e a ponta do chapéu chegam atrasados
  const atraso = pulo < -5 ? 12 : falando && silaba % 2 ? 6 : anda && passo ? 5 : 0;
  const pontaChapeu = anda ? (passo ? 5 : -4) : falando ? (silaba % 2 ? 3 : -2) : pulo < -5 ? -6 : 0;
  const longo = p.roupa.tipo === "manto" || p.roupa.tipo === "vestido";
  const casaco = p.roupa.cor;
  const manga = p.roupa.tipo === "listrada" ? (p.roupa.cor2 || casaco) : casaco;
  const luva = p.roupa.tipo === "terno" ? pele : escuro(p.roupa.tipo === "listrada" ? (p.roupa.cor2 || casaco) : casaco, 0.55);
  const ox = perfil ? 36 : 0; // perfil: rosto vai para o lado do movimento
  const alt = p.altura || 1;
  const corpoD = longo ? "M-64 -168 Q0 -182 64 -168 Q82 -100 92 -14 Q0 -4 -92 -14 Q-82 -100 -64 -168 Z" : "M-64 -168 Q0 -182 64 -168 Q80 -104 78 -36 Q0 -26 -78 -36 Q-80 -104 -64 -168 Z";
  const traco = { stroke: TINTA, strokeWidth: LINHA, strokeLinejoin: "round" as const };

  const braco = (lado: 0 | 1) => {
    const out = lado ? bD : bE; // rotação SVG: positivo gira o braço caído para a esquerda
    let a = lado ? -out : out, bx = lado ? 60 : -60;
    if (perfil) { const sw = anda ? [28, 10, -24, -8][fase] * forca : 4; a = lado ? -sw : sw; bx = lado ? 12 : -16; }
    const cor = perfil && lado === 0 ? escuro(manga, 0.8) : manga;
    const segura = lado === 1 && p.adereco;
    return (
      <g key={lado} transform={`translate(${bx},-150) rotate(${a})`}>
        <rect x={-15} y={-6} width={30} height={62} rx={13} fill={cor} {...traco} />
        {segura && <g transform={`translate(0,62) rotate(${-a - ginga})`}>
          {p.adereco === "cajado" && <g><rect x={-7} y={-190} width={14} height={300} rx={5} fill="#8a5a3b" {...traco} /><circle cx={0} cy={-202} r={20} fill="#9be7ff" {...traco} /><circle cx={-6} cy={-208} r={6} fill="#ffffff" /></g>}
          {p.adereco === "varinha" && <g transform="rotate(-35)"><rect x={-5} y={-90} width={10} height={95} rx={4} fill="#5a3a22" {...traco} /><polygon points="0,-118 7,-100 26,-100 11,-90 16,-72 0,-82 -16,-72 -11,-90 -26,-100 -7,-100" fill="#ffe066" {...traco} strokeWidth={3} /></g>}
          {p.adereco === "lanterna" && <g><path d="M0 8 V22" stroke={TINTA} strokeWidth={5} /><rect x={-20} y={22} width={40} height={50} rx={6} fill="#ffe680" {...traco} /><rect x={-24} y={18} width={48} height={8} fill="#3d4152" /></g>}
          {p.adereco === "livro" && <g><rect x={-30} y={-6} width={60} height={46} rx={4} fill="#b8433b" {...traco} /><rect x={-24} y={-2} width={6} height={38} fill="#f3e9d2" /></g>}
          {p.adereco === "bolsa" && <g><path d="M-14 10 Q0 -10 14 10" stroke={TINTA} strokeWidth={5} fill="none" /><rect x={-30} y={10} width={60} height={48} rx={12} fill="#b5651d" {...traco} /></g>}
        </g>}
        {/* luva com polegar */}
        <circle cx={lado ? -15 : 15} cy={56} r={9} fill={luva} {...traco} strokeWidth={3.5} />
        <ellipse cx={0} cy={66} rx={19} ry={18} fill={luva} {...traco} strokeWidth={3.5} />
      </g>
    );
  };

  const rp = expr === "surpreso" ? 46 : 40;
  const CAB = "M-124 14 Q-128 -114 0 -118 Q128 -114 124 14 Q122 92 0 96 Q-122 92 -124 14 Z";
  // perfil: o rosto inteiro vai para o lado do movimento, mas fica DENTRO da cabeça redonda (recortado no contorno)
  const rostoPerfil = (
    <g>
      <defs><clipPath id={"cab" + uid}><path d={CAB} /></clipPath></defs>
      {p.cabelo.estilo !== "longo" && p.chapeu !== "capuz" && <g><ellipse cx={-58} cy={6} rx={16} ry={23} fill={pele} {...traco} strokeWidth={3.5} /><path d="M-62 -6 Q-52 6 -62 18" fill="none" stroke={TINTA} strokeWidth={3} /></g>}
      <g clipPath={`url(#cab${uid})`}>
        <ellipse cx={58} cy={34} rx={18} ry={10} fill="rgba(255,110,120,.3)" />
        {alegre ? <path d="M46 -22 Q70 -50 94 -22" stroke={TINTA} strokeWidth={7} fill="none" strokeLinecap="round" />
          : piscar ? <><path d="M16 -26 Q30 -16 44 -26" stroke={TINTA} strokeWidth={5} fill="none" strokeLinecap="round" /><path d="M46 -24 Q70 -10 94 -24" stroke={TINTA} strokeWidth={6} fill="none" strokeLinecap="round" /></>
          : <>
            <ellipse cx={32} cy={-32} rx={21} ry={rp - 4} fill="#ffffff" {...traco} strokeWidth={3.5} />
            <circle cx={42} cy={-30 + (expr === "triste" ? 8 : 0) + (expr === "pensa" ? -12 : 0)} r={6} fill={TINTA} />
            <ellipse cx={70} cy={-30} rx={27} ry={rp} fill="#ffffff" {...traco} strokeWidth={3.5} />
            <circle cx={84} cy={-28 + (expr === "triste" ? 9 : 0) + (expr === "pensa" ? -14 : 0)} r={7} fill={TINTA} />
            {expr === "bravo" && <path d="M10 -62 L100 -48 L100 -80 L10 -80 Z" fill={pele} />}
          </>}
        {expr === "triste" && <path d="M48 -78 L92 -66" stroke={TINTA} strokeWidth={6} strokeLinecap="round" />}
        {expr === "bravo" && <path d="M44 -68 L100 -50" stroke={TINTA} strokeWidth={7} strokeLinecap="round" />}
        {(expr === "pensa" || expr === "surpreso" || (enfase && expr === "neutro")) && <path d="M50 -86 Q70 -98 90 -86" stroke={TINTA} strokeWidth={6} fill="none" strokeLinecap="round" />}
        {p.rosto?.oculos && <g fill="none" stroke={TINTA} strokeWidth={6}><circle cx={70} cy={-30} r={40} /><path d="M30 -32 H-46" /></g>}
        <g transform="translate(78,48) scale(0.75,1)">{desenharBoca(boca, expr)}</g>
        {p.rosto?.bigode && <path d="M48 26 Q70 8 94 18 Q108 22 110 32 Q92 30 78 28 Q62 32 48 26 Z" fill={p.cabelo.estilo === "careca" ? "#3b2a20" : cab} {...traco} strokeWidth={3} />}
        {p.rosto?.barba && <path d="M-40 30 Q20 150 124 30 L124 100 L-40 100 Z" fill={cab} {...traco} strokeWidth={3} />}
        {p.rosto?.sardas && [52, 64, 76].map((sx) => <circle key={sx} cx={sx} cy={16} r={3} fill="rgba(120,60,30,.6)" />)}
      </g>
      <path d={CAB} fill="none" {...traco} />
    </g>
  );

  const cabeca = (
    <g transform={`translate(0,${-272 + balanco}) rotate(${inclina})`}>
      {p.cabelo.estilo === "longo" && p.chapeu !== "capuz" && <path transform={`rotate(${pontaChapeu * 0.6} 0 -30)`} d="M-122 -30 Q-136 96 -100 118 L100 118 Q136 96 122 -30 Z" fill={cab} {...traco} />}
      {p.chapeu === "capuz" && <path d="M-138 30 Q-150 -150 0 -152 Q150 -150 138 30 Q140 104 0 110 Q-140 104 -138 30 Z" fill={p.corChapeu || casaco} {...traco} />}
      <path d="M-124 14 Q-128 -114 0 -118 Q128 -114 124 14 Q122 92 0 96 Q-122 92 -124 14 Z" fill={pele} {...traco} />
      <path d="M-112 46 Q0 118 112 46 Q100 88 0 92 Q-100 88 -112 46 Z" fill="rgba(0,0,0,.07)" />
      {expr === "bravo" && !costas && <path d={`M-120 ${Math.floor(t * 4) % 2 ? -10 : 4} Q0 50 120 ${Math.floor(t * 4) % 2 ? -10 : 4} Q122 92 0 96 Q-122 92 -120 0 Z`} fill="rgba(230,57,70,.38)" />}
      {costas ? <>{p.chapeu === "capuz" ? <><path d="M-138 30 Q-150 -150 0 -152 Q150 -150 138 30 Q140 104 0 110 Q-140 104 -138 30 Z" fill={p.corChapeu || casaco} {...traco} /><path d="M0 -150 Q6 -20 0 108" stroke={escuro(p.corChapeu || casaco, 0.7)} strokeWidth={5} fill="none" /></>
        : cabeloCostas(p.cabelo.estilo, cab, !!p.chapeu, traco)}
        {p.cabelo.estilo === "coque" && p.chapeu !== "capuz" && <g><circle cx={0} cy={-70} r={34} fill={escuro(cab, 0.9)} {...traco} /><path d="M-16 -78 Q0 -92 16 -78" stroke={escuro(cab, 0.7)} strokeWidth={4} fill="none" /></g>}</> : <>
        {!perfil && [-72, 72].map((bx) => <ellipse key={bx} cx={bx} cy={30} rx={20} ry={11} fill="rgba(255,110,120,.28)" />)}
        {perfil && rostoPerfil}
        {/* olhos: dois ovais grandes encostados, pupilas para onde ele olha */}
        {!perfil && [-1, 1].map((k) => {
          const atras = false;
          const ex = k * 36 + ox, ey = -30, ry = expr === "surpreso" ? 48 : 41;
          if (atras) return piscar ? null : <g key={k}><ellipse cx={ox - 14} cy={ey - 2} rx={27} ry={ry - 5} fill="#ffffff" {...traco} strokeWidth={3.5} /><circle cx={ox} cy={ey + 2} r={6.5} fill={TINTA} /></g>;
          return (
            <g key={k}>
              {alegre ? <path d={`M${ex - 30} ${ey + 8} Q${ex} ${ey - 26} ${ex + 30} ${ey + 8}`} stroke={TINTA} strokeWidth={7} fill="none" strokeLinecap="round" />
                : piscar ? <path d={`M${ex - 32} ${ey + 4} Q${ex} ${ey + 18} ${ex + 32} ${ey + 4}`} stroke={TINTA} strokeWidth={6} fill="none" strokeLinecap="round" />
                : <><ellipse cx={ex} cy={ey} rx={36} ry={ry} fill="#ffffff" {...traco} strokeWidth={3.5} />
                  <circle cx={ex + (perfil ? 15 : olharX * 12) + (expr === "pensa" ? 8 : 0)} cy={ey + (expr === "pensa" ? -14 : expr === "triste" ? 9 : 3)} r={7.5} fill={TINTA} />
                  {expr === "bravo" && <path d={`M${ex - 38} ${ey - 26 - k * 10} L${ex + 38} ${ey - 26 + k * 10} L${ex + 38} ${ey - ry - 6} L${ex - 38} ${ey - ry - 6} Z`} fill={pele} />}</>}
              {expr === "triste" && <path d={`M${ex - 26 * k} ${ey - 56} L${ex + 18 * k} ${ey - 46}`} stroke={TINTA} strokeWidth={6} strokeLinecap="round" />}
              {expr === "bravo" && <path d={`M${ex - 34} ${ey - 30 - k * 10} L${ex + 34} ${ey - 30 + k * 10}`} stroke={TINTA} strokeWidth={7} strokeLinecap="round" />}
              {(expr === "pensa" || expr === "surpreso" || (enfase && expr === "neutro")) && <path d={`M${ex - 22} ${ey - 60} Q${ex} ${ey - (expr === "pensa" && k === 1 ? 74 : 66)} ${ex + 22} ${ey - 60}`} stroke={TINTA} strokeWidth={6} fill="none" strokeLinecap="round" />}
            </g>
          );
        })}
        {!perfil && p.rosto?.oculos && <g fill="none" stroke={TINTA} strokeWidth={6}>{[-1, 1].map((k) => <circle key={k} cx={k * 36 + ox} cy={-30} r={46} />)}</g>}
        {/* boca: a forma muda com a vogal */}
        {!perfil && <g transform="translate(0,44)">{acao === "ri" && (boca === "fecha" || boca === "M" || boca === "U") ? <g><path d="M-34 -8 Q0 -14 34 -8 Q30 34 0 36 Q-30 34 -34 -8 Z" fill="#3a0d12" stroke={TINTA} strokeWidth={3.5} /><rect x={-26} y={-10} width={52} height={8} fill="#ffffff" /><ellipse cy={24} rx={16} ry={8} fill="#e06b78" /></g> : desenharBoca(boca, expr)}</g>}
        {!perfil && p.rosto?.bigode && <path d={`M${-46 + ox} 24 Q${-18 + ox} 6 ${ox} 20 Q${18 + ox} 6 ${46 + ox} 24 Q${18 + ox} 32 ${ox} 26 Q${-18 + ox} 32 ${-46 + ox} 24 Z`} fill={p.cabelo.estilo === "careca" ? "#3b2a20" : cab} {...traco} strokeWidth={3} />}
        {!perfil && p.rosto?.barba && <path d="M-104 20 Q0 146 104 20 Q62 84 0 86 Q-62 84 -104 20 Z" fill={cab} {...traco} strokeWidth={3} />}
        {!perfil && p.rosto?.sardas && [-66, -52, 52, 66].map((sx) => <circle key={sx} cx={sx + ox} cy={14} r={3} fill="rgba(120,60,30,.6)" />)}
        {p.chapeu !== "capuz" && p.chapeu !== "bruxa" && p.cabelo.estilo !== "careca" && <path d={cabeloPath(p.cabelo.estilo)} fill={cab} {...traco} />}
        {p.chapeu === "bruxa" && p.cabelo.estilo !== "careca" && <path d="M-124 -22 Q-120 -80 -96 -76 L96 -76 Q120 -80 124 -22 Q90 -60 30 -56 Q-20 -64 -60 -54 Q-100 -54 -124 -22 Z" fill={cab} {...traco} />}
        {p.cabelo.estilo === "coque" && !p.chapeu && <circle cx={perfil ? -60 : 0} cy={perfil ? -110 : -124} r={32} fill={cab} {...traco} />}
      </>}
      {/* chapéus por cima */}
      {(p.chapeu === "boina" || p.chapeu === "bone") && <g>
        <path d="M-124 -66 Q-120 -152 0 -154 Q120 -152 124 -66 Z" fill={p.corChapeu || (p.chapeu === "bone" ? "#118ab2" : "#d62828")} {...traco} />
        <rect x={-128} y={-92} width={256} height={28} rx={12} fill={p.chapeu === "bone" ? "#ffffff" : escuro(p.corChapeu || "#d62828", 1.3)} {...traco} />
        {p.chapeu === "boina" && <circle cx={0} cy={-158 + atraso} r={22} fill="#ffd23f" {...traco} />}
        {p.chapeu === "bone" && !costas && <path d={`M${perfil ? 50 : -40} -90 L${perfil ? 175 : 105} -90 Q${perfil ? 170 : 100} -70 ${perfil ? 150 : 80} -66 L${perfil ? 50 : -40} -66 Z`} fill={escuro(p.corChapeu || "#118ab2", 0.8)} {...traco} />}
      </g>}
      {p.chapeu === "capuz" && !costas && !perfil && <path d="M-126 -10 Q-118 -128 0 -130 Q118 -128 126 -10 Q60 -70 0 -66 Q-60 -70 -126 -10 Z" fill={escuro(p.corChapeu || casaco, 0.8)} {...traco} />}
      {p.chapeu === "capuz" && !costas && perfil && <path d="M-140 30 Q-150 -150 0 -152 Q90 -150 124 -96 Q70 -104 20 -92 Q-14 -84 -22 -40 Q-30 20 -8 70 Q10 100 30 108 Q-30 112 -70 104 Q-140 96 -140 30 Z" fill={p.corChapeu || casaco} {...traco} />}
      {p.chapeu === "bruxa" && <g transform={`rotate(${pontaChapeu} 0 -76)`}>
        <path d="M-96 -76 Q-60 -170 -10 -240 Q20 -276 70 -262 Q30 -244 26 -200 Q40 -130 96 -76 Z" fill={p.corChapeu || "#3d3b8e"} {...traco} />
        <path d="M-84 -92 Q0 -112 84 -92 L90 -76 Q0 -96 -90 -76 Z" fill="#8a5a3b" {...traco} strokeWidth={3} />
        <ellipse cx={0} cy={-76} rx={150} ry={20} fill={p.corChapeu || "#3d3b8e"} {...traco} />
        <polygon points="-30,-150 -24,-136 -9,-136 -21,-128 -16,-114 -30,-122 -44,-114 -39,-128 -51,-136 -36,-136" fill="#ffd23f" />
      </g>}
      {!costas && <Reacao expr={expr} acao={acao} t={t} desde={reage ? (t + sem) % 1.4 : t} ouvindo={!!reage} perfil={perfil} />}
      {p.chapeu === "coroa" && <polygon points="-84,-86 -84,-158 -42,-118 0,-170 42,-118 84,-158 84,-86" fill="#ffc93c" {...traco} />}
    </g>
  );

  return (
    <g transform={`translate(${x},${y}) scale(${s * alt})`} style={desfoque ? { filter: "blur(5px)" } : undefined}>
      {/* sombra no chão (encolhe quando pula) */}
      <ellipse cx={0} cy={4} rx={100 * (1 + pulo / 300)} ry={17} fill="rgba(0,0,0,.2)" />
      <g transform={`translate(0,${pulo}) scale(${dir},1) rotate(${ginga})`}>
        <defs><clipPath id={"cl" + uid}><path d={corpoD} /></clipPath></defs>
        {/* perninhas curtas e pés (sapatos ovais) que se arrastam */}
        {[-1, 1].map((k, i) => {
          const ph = (fase + i * 2) % 4, dx = anda ? [20, 8, -16, -4][ph] * forca : 0, dy = anda ? [0, 0, 0, -18][ph] : 0;
          const fx = (perfil ? k * 14 + 10 : k * 32) + dx, lx = (perfil ? k * 12 : k * 26) + dx * 0.5;
          return <g key={i}>{!longo && <rect x={lx - 17} y={-44 + dy * 0.5} width={34} height={36} fill={p.calca} {...traco} />}
            <ellipse cx={fx} cy={-6 + dy} rx={perfil ? 38 : 34} ry={15} fill={p.sapato || TINTA} {...traco} /></g>;
        })}
        {(costas ? [] : perfil ? [0] : []).map((l) => braco(l as 0 | 1))}
        {p.adereco === "mochila" && (perfil || costas) && !costas && <g transform="translate(-78,-150)"><rect x={-34} y={0} width={44} height={96} rx={16} fill="#c8553d" {...traco} /></g>}
        {/* corpo: casaco de molde único com gola, zíper e sombreado; respira em degraus */}
        <g transform={`translate(0,-20) scale(${perfil ? 0.84 : 1},${respira}) translate(0,20)`}>
          <path d={corpoD} fill={casaco} />
          <g clipPath={`url(#cl${uid})`}>
            {p.roupa.tipo === "listrada" && [0, 1, 2, 3, 4].map((i) => <rect key={i} x={-100} y={-150 + i * 28} width={200} height={12} fill={p.roupa.cor2 || "#ffffff"} />)}
            {p.roupa.tipo === "jaleco" && <rect x={-100} y={-200} width={200} height={200} fill="#f4f6f8" />}
            <path d={`M${costas ? -100 : 30} -200 Q${costas ? -40 : 90} -100 ${costas ? -60 : 70} 0 L120 0 L120 -200 Z`} fill="rgba(0,0,0,.13)" />
            {longo && <rect x={-100} y={-92} width={200} height={16} fill={escuro(casaco, 0.6)} />}
          </g>
          <path d={corpoD} fill="none" {...traco} />
          {!costas && !longo && !perfil && <><path d="M0 -164 V-34" stroke={escuro(casaco, 0.55)} strokeWidth={4} /><rect x={-4} y={-150} width={8} height={14} rx={2} fill="#c9ced6" />
            <path d="M-52 -78 h30 v18 h-30 Z M22 -78 h30 v18 h-30 Z" fill="none" stroke={escuro(casaco, 0.6)} strokeWidth={3.5} /></>}
          {!costas && longo && <rect x={-12} y={-98} width={24} height={28} rx={4} fill="#ffd23f" {...traco} strokeWidth={3} />}
          <path d="M-58 -170 Q0 -146 58 -170 L52 -150 Q0 -128 -52 -150 Z" fill={escuro(casaco, 0.72)} {...traco} strokeWidth={3.5} />
        </g>
        {p.adereco === "mochila" && costas && <g><rect x={-62} y={-160} width={124} height={118} rx={22} fill="#c8553d" {...traco} /><rect x={-44} y={-96} width={88} height={40} rx={10} fill={escuro("#c8553d", 0.8)} {...traco} strokeWidth={3} /></g>}
        {p.adereco === "mochila" && !costas && !perfil && [-1, 1].map((k) => <path key={k} d={`M${k * 44} -168 Q${k * 52} -110 ${k * 40} -70`} stroke="#8a3a28" strokeWidth={10} fill="none" />)}
        {(costas ? [0, 1] : perfil ? [1] : [0, 1]).map((l) => braco(l as 0 | 1))}
        {cabeca}
        {acao === "corre" && <g stroke={TINTA} strokeWidth={5} strokeLinecap="round">
          {[-200, -150, -100].map((ly, i) => <path key={ly} d={`M${-110 - (i % 2) * 30 - passo * 14} ${ly} H${-200 - i * 20 - passo * 14}`} />)}
          {[0, 1, 2].map((i) => <circle key={"p" + i} cx={-70 - i * 34 - passo * 10} cy={-14 - i * 6} r={14 - i * 3 + passo * 3} fill="#eae3d6" strokeWidth={3} />)}
        </g>}
      </g>
    </g>
  );
};

function cabeloCostas(estilo: string, cor: string, chapeu: boolean, traco: object) {
  if (estilo === "careca") return null; void chapeu;
  if (estilo === "longo") return <path d="M-124 10 Q-128 -118 0 -120 Q128 -118 124 10 L122 116 L-122 116 Z" fill={cor} {...traco} />;
  return <path d="M-124 20 Q-128 -118 0 -120 Q128 -118 124 20 Q116 70 60 64 Q0 80 -60 64 Q-116 70 -124 20 Z" fill={cor} {...traco} />;
}

function desenharBoca(b: Boca, expr: string) {
  const r = "#3a0d12", ling = "#e06b78", t = { stroke: TINTA, strokeWidth: 3.5 };
  switch (b) {
    case "A": return <g><ellipse rx={22} ry={19} fill={r} {...t} /><ellipse cy={10} rx={13} ry={6} fill={ling} /></g>;
    case "E": return <g><path d="M-28 -6 Q0 -10 28 -6 Q20 14 0 14 Q-20 14 -28 -6 Z" fill={r} {...t} /><rect x={-20} y={-7} width={40} height={6} fill="#ffffff" /></g>;
    case "I": return <g><path d="M-24 -3 Q0 -6 24 -3 Q14 10 0 10 Q-14 10 -24 -3 Z" fill={r} {...t} /><rect x={-15} y={-4} width={30} height={5} fill="#ffffff" /></g>;
    case "O": return <ellipse rx={13} ry={16} fill={r} {...t} />;
    case "U": return <ellipse rx={9} ry={10} fill={r} {...t} />;
    case "M": return <path d="M-17 0 Q0 4 17 0" stroke={TINTA} strokeWidth={6} fill="none" strokeLinecap="round" />;
    default:
      if (expr === "feliz") return <g><path d="M-28 -6 Q0 26 28 -6 Z" fill={r} {...t} /><path d="M-14 8 Q0 14 14 8" stroke={ling} strokeWidth={5} fill="none" /></g>;
      if (expr === "triste") return <path d="M-20 12 Q0 -6 20 12" stroke={TINTA} strokeWidth={6} fill="none" strokeLinecap="round" />;
      if (expr === "surpreso") return <ellipse rx={14} ry={17} fill={r} {...t} />;
      if (expr === "bravo") return <path d="M-22 6 L-10 0 L0 6 L10 0 L22 6" stroke={TINTA} strokeWidth={5} fill="none" strokeLinejoin="round" />;
      return <path d="M-19 2 Q0 9 19 2" stroke={TINTA} strokeWidth={6} fill="none" strokeLinecap="round" />;
  }
}

function cabeloPath(estilo: string) {
  if (estilo === "espetado") return "M-121 -30 L-104 -118 L-66 -90 L-40 -138 L-4 -100 L28 -142 L56 -98 L96 -124 L118 -30 Q60 -72 0 -66 Q-60 -72 -121 -30 Z";
  if (estilo === "cacheado") return "M-124 -6 Q-146 -60 -110 -96 Q-104 -136 -56 -128 Q-20 -158 22 -134 Q64 -154 96 -112 Q140 -96 124 -6 Q100 -52 64 -50 Q30 -70 0 -56 Q-34 -72 -64 -52 Q-102 -54 -124 -6 Z";
  if (estilo === "longo") return "M-124 -22 Q-118 -124 0 -124 Q118 -124 124 -22 Q90 -76 20 -78 Q-40 -60 -124 -22 Z";
  return "M-123 -22 Q-116 -124 0 -124 Q116 -124 123 -22 Q86 -72 30 -70 Q-10 -84 -40 -66 Q-84 -66 -123 -22 Z";
}

function escuro(c: string, k: number) {
  if (!c.startsWith("#")) return c;
  const n = parseInt(c.slice(1), 16); const f = (v: number) => Math.max(0, Math.min(255, Math.round(v * k)));
  return `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

/** Sinais de cartum em volta da cabeça. Entram com estalo (pequeno → grande demais → assenta) e ficam vivos em degraus:
 *  susto: estouro amarelo com "!", riscos de choque e gota de suor · pensar: nuvem de pensamento com "?" (ou "..." de quem ouve)
 *  festa: brilhos e confete · raiva: veia pulsando, fumaça saindo da cabeça · tristeza: nuvem de chuva e lágrimas
 *  risada: "HA HA" com riscos e lágrimas de rir · cochilo: "Zzz" e bolha de ronco · quem ouve feliz: coraçãozinho · magia: estrelas em órbita */
const pop = (d: number) => (d < 0.07 ? 0.25 : d < 0.14 ? 1.3 : d < 0.21 ? 0.9 : 1);
const estrela = (x: number, y: number, r: number) => `${x},${y - r} ${x + r * 0.3},${y - r * 0.3} ${x + r},${y} ${x + r * 0.3},${y + r * 0.3} ${x},${y + r} ${x - r * 0.3},${y + r * 0.3} ${x - r},${y} ${x - r * 0.3},${y - r * 0.3}`;
const NUVEM = "M-60 20 Q-84 18 -78 -4 Q-86 -32 -54 -36 Q-46 -62 -14 -54 Q6 -76 34 -56 Q66 -64 70 -34 Q94 -24 82 2 Q90 26 60 26 Q40 40 14 30 Q-14 42 -34 30 Q-50 36 -60 20 Z";

const Reacao: React.FC<{ expr: string; acao: string; t: number; desde: number; ouvindo: boolean; perfil: boolean }> = ({ expr, acao, t, desde, ouvindo, perfil }) => {
  const q = Math.floor(t * 6), tr = { stroke: TINTA, strokeWidth: 4, strokeLinejoin: "round" as const }, fonte = "Arial Black, sans-serif";
  const esc = pop(desde);
  const em = (x: number, y: number, s: number, filho: React.ReactNode, giro = 0) => <g transform={`translate(${x},${y}) rotate(${giro}) scale(${s * esc})`}>{filho}</g>;
  const olhoX = perfil ? 90 : 0;

  if (acao === "cochila") {
    const b = (t % 1.6) / 1.6, rb = 6 + Math.floor(b * 6) * 4;
    return <g>
      <g fill="#ffffff" {...tr} strokeWidth={3} fontFamily={fonte} fontWeight={900}>{[0, 1, 2].map((i) => { const k = Math.floor(((t * 0.7 + i / 3) % 1) * 6) / 6; return <text key={i} x={74 + k * 60 + i * 6} y={-140 - k * 120} fontSize={30 + k * 26} transform={`rotate(${-10 + i * 8} ${90 + k * 60} ${-150 - k * 120})`} opacity={1 - k * 0.5}>Z</text>; })}</g>
      <circle cx={(perfil ? 120 : 26) + rb * 0.6} cy={40} r={rb} fill="rgba(190,230,255,.75)" {...tr} strokeWidth={3} /><circle cx={(perfil ? 116 : 22) + rb * 0.4} cy={36 - rb * 0.4} r={rb * 0.25} fill="#ffffff" />
    </g>;
  }
  if (expr === "surpreso") {
    const s = ouvindo ? 0.6 : 1;
    return <g>
      {em(126, -186, s, <g transform={`rotate(${(q % 2) * 8})`}>
        <polygon points={Array.from({ length: 24 }, (_, i) => { const r = i % 2 ? 46 : 74, a = (i / 24) * Math.PI * 2; return `${Math.cos(a) * r},${Math.sin(a) * r}`; }).join(" ")} fill="#ffd23f" {...tr} />
        <path d="M-11 -46 H11 L7 12 H-7 Z" fill="#e63946" {...tr} strokeWidth={3.5} /><circle cy={30} r={10} fill="#e63946" {...tr} strokeWidth={3.5} />
      </g>, 8)}
      {!ouvindo && q % 2 === 0 && <g stroke={TINTA} strokeWidth={6} strokeLinecap="round">{[[-150, -60, -190, -80], [-140, -120, -170, -160], [150, -40, 192, -48]].map(([a, b, c, d], i) => <path key={i} d={`M${a} ${b} L${c} ${d}`} />)}</g>}
      {em(-112, -50 + Math.floor(desde * 4) * 4, s, <g><path d="M0 -26 Q16 0 0 12 Q-16 0 0 -26 Z" fill="#8fd3ff" {...tr} strokeWidth={3} /><ellipse cx={-4} cy={0} rx={3} ry={6} fill="#ffffff" /></g>)}
    </g>;
  }
  if (expr === "pensa") {
    const pts = Math.floor(desde * 5) % 4;
    return <g>
      <circle cx={60} cy={-120} r={8} fill="#ffffff" {...tr} strokeWidth={3} opacity={q % 3 === 0 ? 0.4 : 1} />
      <circle cx={88} cy={-152} r={13} fill="#ffffff" {...tr} strokeWidth={3} />
      {em(150, -220, ouvindo ? 0.75 : 1, <g>
        <path d={NUVEM} fill="#ffffff" {...tr} />
        {ouvindo ? [0, 1, 2].map((i) => i < pts ? <circle key={i} cx={-26 + i * 26} cy={-12} r={8} fill={TINTA} /> : null)
          : <text x={0} y={14} textAnchor="middle" fontSize={64} fontWeight={900} fontFamily={fonte} fill="#5aa9ff" stroke={TINTA} strokeWidth={4} transform={`rotate(${q % 4 < 2 ? -8 : 8})`}>?</text>}
      </g>)}
    </g>;
  }
  if (acao === "comemora" || acao === "pula") {
    const cores = ["#e63946", "#ffd23f", "#2a9d8f", "#5aa9ff", "#ff8fb1"];
    return <g>
      {[[-150, -150, 22], [150, -170, 26], [-120, -270, 18], [130, -290, 20], [0, -330, 16]].map(([x, y, r], i) => (q + i) % 3 ? <polygon key={i} points={estrela(x, y, r * ((q + i) % 2 ? 1.25 : 0.9))} fill="#ffd23f" {...tr} strokeWidth={3} /> : null)}
      {Array.from({ length: 12 }, (_, i) => { const y = -360 + ((t * 260 + i * 53) % 420), x = -170 + ((i * 97) % 340) + Math.round(Math.sin(t * 3 + i) * 2) * 8;
        return <rect key={"c" + i} x={x} y={y} width={14} height={8} fill={cores[i % 5]} stroke={TINTA} strokeWidth={2} transform={`rotate(${(q + i) * 45} ${x + 7} ${y + 4})`} />; })}
    </g>;
  }
  if (acao === "bravo") {
    const pulsa = q % 2 ? 1.18 : 1;
    return <g>
      {em(88, -96, 0.9 * pulsa, <g fill="#e63946" {...tr} strokeWidth={3}>{[[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([a, b], i) => <path key={i} transform={`scale(${a},${b})`} d="M6 30 Q8 8 30 6 L32 16 Q18 18 16 32 Z" />)}</g>)}
      {[-1, 1].map((k) => [0, 1, 2].map((j) => { const f = Math.floor(((t * 1.6 + j / 3 + (k > 0 ? 0.15 : 0)) % 1) * 5) / 5;
        return <g key={k + "" + j} transform={`translate(${k * (90 + f * 70)},${-150 - f * 130}) scale(${0.35 + f * 0.5})`} opacity={1 - f * 0.6}><path d={NUVEM} fill="#eef0f2" {...tr} strokeWidth={6} /></g>; }))}
    </g>;
  }
  if (acao === "triste") {
    const k = Math.floor(((t % 1) / 1) * 5) / 5;
    return <g>
      {em(0, -330, 1, <g><path d={NUVEM} fill="#8d99ae" {...tr} transform="scale(1.3,1)" />
        {[-50, -10, 30, 60].map((x, i) => { const y = 30 + (((t * 300 + i * 40) % 140)); return <path key={i} d={`M${x} ${y} q6 12 0 18 q-6 -6 0 -18 Z`} fill="#5aa9ff" stroke={TINTA} strokeWidth={2} />; })}</g>)}
      {(perfil ? [olhoX] : [-36, 36]).map((x) => <g key={x}><path d={`M${x - 6} 8 Q${x} ${30 + k * 50} ${x + 6} 8 Z`} fill="#8fd3ff" opacity={0.85} /><path d={`M${x} ${12 + k * 60} q7 12 0 18 q-7 -6 0 -18 Z`} fill="#8fd3ff" {...tr} strokeWidth={2.5} /></g>)}
    </g>;
  }
  if (acao === "ri") {
    return <g fontFamily={fonte} fontWeight={900} fill="#ffd23f" stroke={TINTA} strokeWidth={4}>
      {em(104, -168, 1, <text x={0} y={0} fontSize={42}>HA</text>, q % 2 ? 12 : -4)}
      {em(-150, -138, 1, <text x={0} y={0} fontSize={42}>HA</text>, q % 2 ? -8 : 6)}
      <g stroke={TINTA} strokeWidth={5} strokeLinecap="round" fill="none">{q % 2 ? [[-130, -60, -160, -70], [130, -60, 160, -70]].map(([a, b, c, d], i) => <path key={i} d={`M${a} ${b} L${c} ${d}`} />) : null}</g>
      {(perfil ? [1] : [-1, 1]).map((s) => { const f = (q % 3) / 3; return <path key={s} d={`M${(perfil ? 100 : s * 72) + s * f * 40} ${-30 - f * 30} q6 10 0 16 q-6 -6 0 -16 Z`} fill="#8fd3ff" strokeWidth={2.5} />; })}
    </g>;
  }
  if (acao === "conjura") {
    return <g>{[0, 1, 2, 3, 4].map((i) => { const a = (i / 5) * Math.PI * 2 + Math.floor(t * 6) * 0.35; return <polygon key={i} points={estrela(Math.cos(a) * 170, -60 + Math.sin(a) * 60, 16 + (q + i) % 2 * 6)} fill={["#ffd23f", "#9be7ff", "#ff8fb1"][i % 3]} {...tr} strokeWidth={2.5} />; })}</g>;
  }
  if (ouvindo && expr === "feliz" && desde < 0.8) {
    return em(130, -150 - Math.floor(desde * 6) * 8, 0.8, <path d="M0 26 C-40 0 -30 -30 -12 -30 C-4 -30 0 -22 0 -16 C0 -22 4 -30 12 -30 C30 -30 40 0 0 26 Z" fill="#ff4d6d" stroke={TINTA} strokeWidth={4} />);
  }
  return null;
};
