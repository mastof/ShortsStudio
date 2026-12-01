// Letreiros, filtros e envelope dos tipos de cena novos (fichas em tiposCenaCatalogo.ts).
// O envelope fica em volta de QUALQUER técnica: aplica a câmera lenta (tempo dos bonecos mais devagar), a tela
// dividida (a mesma técnica desenhada duas vezes, uma por personagem), o filtro da imagem e, por cima de tudo,
// o letreiro, para o filtro (sépia, silhueta…) não sujar o texto.
import React from "react";
import { AbsoluteFill, Freeze, useCurrentFrame, useVideoConfig, spring } from "remotion";
import { Rotulo, FONTES } from "./cenas";
import { PELES } from "./estilos";
import { defTipo, contagemDe, type Entrada, type DefTipo } from "./tiposCenaCatalogo";
import type { Cena, Estilo } from "./tipos";
import { LetreiroOnda2, FiltroOnda2 } from "./tiposCenaVisual2";

export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));

/** Estilo de entrada do letreiro (atraso em quadros). */
function entrada(modo: Entrada, f: number, fps: number, atraso: number): React.CSSProperties {
  const g = f - atraso;
  if (g < 0) return { opacity: 0 };
  const s = spring({ frame: g, fps, config: { damping: 11, stiffness: 170, mass: 0.7 } });
  switch (modo) {
    case "carimbo": { const t = spring({ frame: g, fps, config: { damping: 14, stiffness: 320, mass: 0.6 } }); return { transform: `scale(${2.4 - 1.4 * t}) rotate(${-14 + 11 * t}deg)`, opacity: clamp(g / 3) }; }
    case "desliza": return { transform: `translateX(${(1 - s) * -1100}px)` };
    case "queda": return { transform: `translateY(${(1 - s) * -800}px)` };
    case "pisca": return { opacity: g < 18 ? (Math.floor(g / 3) % 2 ? 0.15 : 1) : 1 };
    case "digita": return { opacity: clamp(g / 4) };
    default: return { transform: `scale(${0.4 + Math.min(1.08, s) * 0.6})`, opacity: clamp(s * 2) };
  }
}

/** Texto que vai sendo digitado (até o fim em "fim" da cena). */
export const digitado = (t: string, k: number, ini = 0.02, fim = 0.55) => t.slice(0, Math.ceil(t.length * clamp((k - ini) / (fim - ini))));

export const Entra: React.FC<{ modo: Entrada; atraso: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ modo, atraso, children, style }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  return <div style={{ ...entrada(modo, f, fps, atraso), ...style }}>{children}</div>;
};

export const POS: Record<"topo" | "meio" | "baixo", React.CSSProperties> = {
  topo: { position: "absolute", top: 230, left: 40, right: 40, display: "flex", flexDirection: "column", alignItems: "center", gap: 22 },
  meio: { position: "absolute", top: 0, bottom: 0, left: 40, right: 40, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 22 },
  baixo: { position: "absolute", bottom: 300, left: 40, right: 40, display: "flex", flexDirection: "column", alignItems: "center", gap: 18 },
};

// ---------------------------------------------------------------- letreiros
export const LetreiroTipo: React.FC<{ c: Cena; estilo: Estilo; dur: number; d: DefTipo }> = ({ c, estilo, dur, d }) => {
  const frame = useCurrentFrame(); const { fps } = useVideoConfig();
  const k = clamp(frame / Math.max(1, dur));
  const pele = PELES[estilo]; const fonte = FONTES[pele.fonte];
  const L = d.letreiro; const at = (q: number) => Math.round(q * dur);
  const base = at(L.quando ?? 0) + 3;
  const pos = POS[L.pos];
  const R = (p: { children: React.ReactNode; tam?: number; giro?: number; style?: React.CSSProperties }) => <Rotulo k={1} estilo={estilo} tam={p.tam} giro={p.giro} style={p.style}>{p.children}</Rotulo>;
  const txt = c.texto || "";
  switch (L.modelo) {
    case "nenhum": return null;
    case "titulo": return txt ? <div style={pos}><Entra modo={L.entrada} atraso={base}><R tam={84}>{txt}</R></Entra></div> : null;
    case "tarja": return txt ? <div style={{ ...pos, alignItems: "flex-start" }}><Entra modo={L.entrada} atraso={base}>
      <div style={{ fontFamily: fonte, fontSize: 58, color: "#fff", background: "rgba(12,12,20,.78)", borderLeft: "14px solid #ffd166", padding: "16px 30px", borderRadius: 6, boxShadow: "0 10px 26px rgba(0,0,0,.35)" }}>{L.entrada === "digita" ? digitado(txt, k, 0.05, 0.5) : txt}</div></Entra></div> : null;
    case "contagem": {
      const n = contagemDe(c), p = n + 1; const i = Math.min(p - 1, Math.floor(k * p)); const ini = Math.round((i * dur) / p);
      const g = frame - ini; const anel = clamp(g / 14);
      return <div style={{ ...pos, top: 200 }}>
        <div style={{ position: "relative", width: 380, height: 380, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ position: "absolute", inset: 0, borderRadius: "50%", border: "14px solid #ffd166", transform: `scale(${0.7 + anel * 0.6})`, opacity: 1 - anel }} />
          <Entra key={i} modo="carimbo" atraso={ini}><R tam={i < n ? 230 : 130} giro={-3} style={i < n ? { borderRadius: "50%", minWidth: 300, padding: "10px 40px" } : undefined}>{i < n ? String(n - i) : (txt || "JÁ!")}</R></Entra>
        </div>
      </div>;
    }
    case "citacao": return <div style={pos}><Entra modo="mola" atraso={2}>
      <div style={{ position: "relative", background: "rgba(255,252,244,.95)", borderRadius: 26, padding: "70px 60px 44px", maxWidth: 900, boxShadow: "0 18px 40px rgba(0,0,0,.35)", fontFamily: "Georgia, 'Times New Roman', serif" }}>
        <div style={{ position: "absolute", top: -70, left: 30, fontSize: 220, lineHeight: 1, color: "#ef476f", fontFamily: "Georgia, serif" }}>“</div>
        <div style={{ fontSize: 64, lineHeight: 1.15, color: "#1d1a24", fontStyle: "italic", minHeight: 150 }}>{digitado(txt, k, 0.04, 0.55)}</div>
        {c.autor ? <div style={{ marginTop: 26, fontSize: 44, color: "#5a4a3a", textAlign: "right", fontFamily: fonte, opacity: clamp((k - 0.55) / 0.1) }}>— {c.autor}</div> : null}
      </div></Entra></div>;
    case "pergunta": { const op = (c.itens || []).slice(0, 3); const pulo = Math.abs(Math.sin(frame / 7)) * 18;
      return <div style={pos}>
        <Entra modo={L.entrada} atraso={2}><div style={{ width: 170, height: 170, borderRadius: "50%", background: "#ffd166", border: "8px solid #1d1a24", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: fonte, fontSize: 130, color: "#1d1a24", transform: `translateY(${-pulo}px)`, boxShadow: "0 12px 0 #1d1a24" }}>?</div></Entra>
        {txt ? <Entra modo={L.entrada} atraso={8}><R tam={66}>{txt}</R></Entra> : null}
        {op.map((o, j) => <Entra key={j} modo="desliza" atraso={14 + j * 6}><R tam={48} giro={j % 2 ? 1.5 : -1.5}>{`${"ABC"[j]}) ${o}`}</R></Entra>)}
      </div>; }
    case "placar": {
      const m = String(c.numero || "").match(/(\d+)\D+(\d+)/); const sa = m ? +m[1] : 0, sb = m ? +m[2] : 0;
      const t = clamp((k - 0.15) / 0.4); const na = Math.round(sa * t), nb = Math.round(sb * t);
      const cx: React.CSSProperties = { fontFamily: fonte, color: "#fff", textAlign: "center" };
      return <div style={pos}><Entra modo={L.entrada} atraso={2}>
        <div style={{ display: "flex", alignItems: "center", gap: 18, background: "#14182b", border: "8px solid #ffd166", borderRadius: 24, padding: "18px 26px", boxShadow: "0 14px 0 #0a0c18, 0 26px 40px rgba(0,0,0,.4)" }}>
          <div style={{ ...cx, fontSize: 44, width: 230, lineHeight: 1.05 }}>{c.a?.rotulo || "Time A"}</div>
          <div style={{ ...cx, fontSize: 130, background: "#0a0c18", borderRadius: 14, padding: "0 22px", color: "#ffd166", fontVariantNumeric: "tabular-nums" }}>{na}</div>
          <div style={{ ...cx, fontSize: 70, color: "#8d99ae" }}>×</div>
          <div style={{ ...cx, fontSize: 130, background: "#0a0c18", borderRadius: 14, padding: "0 22px", color: "#ffd166", fontVariantNumeric: "tabular-nums" }}>{nb}</div>
          <div style={{ ...cx, fontSize: 44, width: 230, lineHeight: 1.05 }}>{c.b?.rotulo || "Time B"}</div>
        </div></Entra>
        {txt ? <Entra modo="mola" atraso={at(0.6)}><R tam={52} giro={2}>{txt}</R></Entra> : null}
      </div>;
    }
    case "manchete": {
      const g = frame - base; const s = g < 0 ? 0 : spring({ frame: g, fps, config: { damping: 15, stiffness: 120, mass: 0.8 } });
      const sub = (c.itens || [])[0];
      return <div style={pos}><div style={{ transform: `rotate(${(1 - s) * 720 - 3}deg) scale(${0.05 + s * 0.95})`, opacity: g < 0 ? 0 : 1 }}>
        <div style={{ width: 860, background: "#f4efe3", padding: "28px 36px 34px", boxShadow: "0 24px 50px rgba(0,0,0,.45)", fontFamily: "Georgia, 'Times New Roman', serif", color: "#1a1a1a" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "6px double #1a1a1a", paddingBottom: 10 }}>
            <span style={{ fontSize: 58, fontWeight: 900, letterSpacing: 1 }}>O Diário</span>
            <span style={{ fontFamily: fonte, fontSize: 40, background: "#d62828", color: "#fff", padding: "4px 18px", transform: "rotate(4deg)" }}>EXTRA!</span>
          </div>
          <div style={{ fontSize: 92, fontWeight: 900, lineHeight: 1.0, margin: "22px 0 14px", textTransform: "uppercase" }}>{txt || "Notícia urgente"}</div>
          {sub ? <div style={{ fontSize: 40, fontStyle: "italic", marginBottom: 16 }}>{sub}</div> : null}
          <div style={{ display: "flex", gap: 22 }}>{[0, 1, 2].map((col) => <div key={col} style={{ flex: 1 }}>{Array.from({ length: 6 }, (_, l) => <div key={l} style={{ height: 9, background: "#b9b1a0", marginTop: 11, width: `${70 + ((l * 37 + col * 13) % 30)}%` }} />)}</div>)}</div>
        </div></div></div>;
    }
    case "checklist": { const it = (c.itens || []).slice(0, 3); const n = Math.max(1, it.length);
      return <div style={{ ...pos, alignItems: "stretch", left: 90, right: 90 }}>{it.map((t, j) => {
        const k0 = (j / n) * 0.75 + 0.03, kc = k0 + 0.12; const ok = clamp((k - kc) / 0.06);
        return <Entra key={j} modo={L.entrada} atraso={at(k0)}><div style={{ display: "flex", alignItems: "center", gap: 26, background: "#fffdf6", borderRadius: 18, padding: "16px 26px", border: "6px solid #1d1a24", boxShadow: "0 9px 0 #1d1a24" }}>
          <svg width={86} height={86} viewBox="0 0 86 86"><rect x={5} y={5} width={76} height={76} rx={14} fill={ok > 0 ? "#06d6a0" : "#fff"} stroke="#1d1a24" strokeWidth={7} />
            <path d="M20 45 L37 62 L67 24" fill="none" stroke="#fff" strokeWidth={11} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - ok} /></svg>
          <span style={{ fontFamily: fonte, fontSize: 56, color: "#1d1a24", textDecoration: ok >= 1 ? "line-through" : "none", textDecorationThickness: 5, opacity: ok >= 1 ? 0.75 : 1 }}>{t}</span></div></Entra>;
      })}</div>; }
    case "mitoVerdade": {
      const cartao = (rot: string, cor: string, texto: string, atraso: number, marca: "x" | "v", kMarca: number, apaga: boolean) =>
        <Entra modo="desliza" atraso={atraso}><div style={{ position: "relative", width: 840, background: "#fffdf6", borderRadius: 22, border: `8px solid ${cor}`, padding: "18px 30px 24px", boxShadow: "0 12px 26px rgba(0,0,0,.3)", opacity: apaga ? 0.55 : 1 }}>
          <div style={{ fontFamily: fonte, fontSize: 42, color: cor, letterSpacing: 2 }}>{rot}</div>
          <div style={{ fontFamily: fonte, fontSize: 58, color: "#1d1a24", lineHeight: 1.08 }}>{texto}</div>
          {k >= kMarca ? <Entra modo="carimbo" atraso={at(kMarca)} style={{ position: "absolute", right: -26, top: -40 }}>
            <div style={{ width: 150, height: 150, borderRadius: "50%", background: cor, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 110, fontFamily: fonte, border: "8px solid #fff", boxShadow: "0 8px 18px rgba(0,0,0,.35)" }}>{marca === "x" ? "✕" : "✓"}</div></Entra> : null}
        </div></Entra>;
      return <div style={pos}>
        {cartao("MITO", "#d62828", c.a?.rotulo || txt || "O que dizem", 2, "x", 0.24, k > 0.5)}
        {k >= 0.48 ? cartao("VERDADE", "#06a77d", c.b?.rotulo || "O que é de fato", at(0.48), "v", 0.68, false) : null}
      </div>;
    }
    case "alerta": { const pisca = Math.floor(frame / 8) % 2 === 0;
      return <div style={{ ...pos, left: 0, right: 0 }}><Entra modo={L.entrada} atraso={2} style={{ width: "100%" }}>
        <div style={{ background: "repeating-linear-gradient(-45deg, #ffd000 0 46px, #16161c 46px 92px)", padding: "18px 0", transform: "rotate(-4deg) scale(1.08)", boxShadow: "0 14px 30px rgba(0,0,0,.4)" }}>
          <div style={{ margin: "0 70px", background: pisca ? "#16161c" : "#d62828", color: "#ffd000", fontFamily: fonte, fontSize: 76, textAlign: "center", padding: "14px 20px", borderRadius: 8 }}>⚠ {txt || "ATENÇÃO!"}</div>
        </div></Entra></div>; }
    case "ranking": { const it = (c.itens || []).slice(0, 3); const tempos = [0.64, 0.34, 0.04]; const cores = ["#ffd166", "#c0c7d0", "#cd7f32"];
      return <div style={{ ...pos, gap: 16 }}>{it.map((t, j) => k >= tempos[j] - 0.001 || j === it.length - 1 && it.length < 3 ? <Entra key={j} modo={L.entrada} atraso={at(tempos[j])}>
        <div style={{ display: "flex", alignItems: "center", gap: 20, background: "#fffdf6", border: `8px solid ${cores[j]}`, borderRadius: 20, padding: j ? "10px 28px" : "16px 34px", boxShadow: `0 10px 0 ${cores[j]}` }}>
          <span style={{ fontFamily: fonte, fontSize: j ? 70 : 96, color: cores[j], WebkitTextStroke: "3px #1d1a24" }}>{j + 1}º</span>
          <span style={{ fontFamily: fonte, fontSize: j ? 52 : 68, color: "#1d1a24" }}>{t}</span></div></Entra> : <div key={j} style={{ height: j ? 108 : 140 }} />)}</div>; }
    case "antesDepois": { const depois = k >= 0.5; const w = clamp((k - 0.44) / 0.12);
      return <>
        <div style={pos}><Entra key={depois ? 1 : 0} modo={L.entrada} atraso={depois ? at(0.5) : 2}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <R tam={46} giro={-3} style={{ background: depois ? "#ef476f" : "#118ab2", color: "#fff" }}>{depois ? "DEPOIS" : "ANTES"}</R>
            <R tam={62} giro={2}>{(depois ? c.b?.rotulo : c.a?.rotulo) || txt || (depois ? "Depois" : "Antes")}</R></div></Entra></div>
        {w > 0 && w < 1 ? <div style={{ position: "absolute", top: 0, bottom: 0, left: `${-15 + w * 130}%`, width: 70, background: "linear-gradient(to right, transparent, rgba(255,255,255,.95), transparent)", transform: "skewX(-12deg)" }} /> : null}
      </>; }
    case "rota": {
      const p = clamp((k - 0.08) / 0.62); const caminho = "M200 1460 C 260 1150, 620 1260, 640 1000 S 860 760, 860 640";
      const g = frame - at(0.7); const pino = g < 0 ? 0 : spring({ frame: g, fps, config: { damping: 9, stiffness: 160, mass: 0.6 } });
      const chip = (x: number, y: number, t: string, cor: string) => <div style={{ position: "absolute", left: x, top: y, transform: "translate(-50%,-100%)", fontFamily: fonte, fontSize: 44, background: cor, color: "#fff", padding: "8px 20px", borderRadius: 999, border: "5px solid #fff", boxShadow: "0 8px 18px rgba(0,0,0,.35)", whiteSpace: "nowrap" }}>{t}</div>;
      return <AbsoluteFill>
        <svg viewBox="0 0 1080 1920" width="100%" height="100%" style={{ position: "absolute", inset: 0 }}>
          <defs><mask id="rotaMask"><path d={caminho} fill="none" stroke="#fff" strokeWidth={40} pathLength={1} strokeDasharray={`${p} 2`} /></mask></defs>
          <path d={caminho} fill="none" stroke="rgba(0,0,0,.35)" strokeWidth={26} strokeLinecap="round" mask="url(#rotaMask)" transform="translate(6,8)" />
          <path d={caminho} fill="none" stroke="#ef476f" strokeWidth={20} strokeLinecap="round" strokeDasharray="38 26" mask="url(#rotaMask)" />
          <circle cx={200} cy={1460} r={30} fill="#118ab2" stroke="#fff" strokeWidth={9} />
          {pino > 0 ? <g transform={`translate(860 ${640 - (1 - pino) * 300}) scale(${0.6 + pino * 0.4})`}><path d="M0 0 C -48 -60 -60 -90 -60 -118 A 60 60 0 1 1 60 -118 C 60 -90 48 -60 0 0 Z" fill="#d62828" stroke="#fff" strokeWidth={8} /><circle cy={-118} r={22} fill="#fff" /></g> : null}
        </svg>
        {chip(200, 1410, c.a?.rotulo || "Saída", "#118ab2")}
        {pino > 0.5 ? chip(860, 470, c.b?.rotulo || "Chegada", "#d62828") : null}
        {txt ? <div style={POS.topo}><Entra modo="mola" atraso={4}><R tam={70}>{txt}</R></Entra></div> : null}
      </AbsoluteFill>;
    }
    case "data": return txt ? <div style={{ position: "absolute", left: 60, bottom: 280 }}><Entra modo="digita" atraso={4}>
      <div style={{ fontFamily: "Georgia, 'Times New Roman', serif", fontSize: 78, color: "#fff6e0", textShadow: "0 3px 10px rgba(40,20,0,.7)", letterSpacing: 2 }}>
        <div style={{ fontSize: 34, letterSpacing: 8, opacity: 0.85 }}>◀◀ LEMBRANÇA</div>{digitado(txt, k, 0.06, 0.4)}<span style={{ opacity: frame % 16 < 8 ? 1 : 0 }}>|</span></div></Entra></div> : null;
    case "misterio": { const gl = frame % 23 < 3 ? 8 : 0;
      return <div style={pos}><Entra modo="pisca" atraso={4}><div style={{ fontFamily: fonte, fontSize: txt ? 96 : 170, color: "#f2f2f2", textShadow: `${gl}px 0 0 #ff2d55, ${-gl}px 0 0 #2de1ff, 0 0 30px rgba(255,255,255,.35)`, textAlign: "center", lineHeight: 1.05 }}>{txt || "???"}</div></Entra></div>; }
    default: return <LetreiroOnda2 c={c} estilo={estilo} dur={dur} d={d} />; // onda 2 (tiposCenaVisual2.tsx)
  }
};

// ---------------------------------------------------------------- filtros (por cima da cena, por baixo do letreiro)
const filtroCss: Partial<Record<NonNullable<DefTipo["filtro"]>, string>> = {
  cinema: "contrast(1.08) saturate(0.92)",
  sepia: "sepia(0.85) saturate(0.85) contrast(1.06) brightness(1.03)",
  silhueta: "brightness(0.5) contrast(1.6) saturate(0.4)",
  alerta: "saturate(1.15) contrast(1.05)",
  foco: "saturate(0.9)",
  sonho: "blur(1.4px) saturate(1.15) brightness(1.08)",
  pesadelo: "hue-rotate(-25deg) saturate(1.5) contrast(1.3) brightness(0.85)",
  desfoca: "blur(7px) brightness(0.72)",
  congela: "grayscale(0.6) contrast(1.12) sepia(0.2)",
};

const Filtro: React.FC<{ d: DefTipo; dur: number }> = ({ d, dur }) => {
  const f = useCurrentFrame(); const { width: W, height: H } = useVideoConfig();
  const k = clamp(f / Math.max(1, dur));
  const flash = d.flash !== undefined ? clamp(1 - Math.abs(f - d.flash * dur) / 6) : 0;
  let camada: React.ReactNode = null;
  switch (d.filtro) {
    case "cinema": { const e = 1 - Math.pow(1 - clamp(f / 10), 3); const b = H * 0.085 * e;
      camada = <><div style={{ position: "absolute", left: 0, right: 0, top: 0, height: b, background: "#000" }} /><div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: b, background: "#000" }} /></>; break; }
    case "sepia": {
      const riscos = Array.from({ length: 3 }, (_, i) => { const x = ((f * 37 + i * 311) % 997) / 997; return f % (5 + i) < 2 ? <div key={i} style={{ position: "absolute", top: 0, bottom: 0, left: `${x * 100}%`, width: 2, background: "rgba(255,245,220,.35)" }} /> : null; });
      camada = <><AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 45%, rgba(60,35,10,.62) 100%)" }} />
        <AbsoluteFill style={{ background: "rgba(255,225,170,.08)", opacity: 0.8 + Math.sin(f * 1.7) * 0.2 }} />{riscos}</>; break; }
    case "silhueta": camada = <>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 75% 45% at 50% 18%, rgba(190,215,255,.55), rgba(120,150,220,.18) 55%, rgba(0,0,0,0) 80%)", mixBlendMode: "screen" }} />
      <AbsoluteFill style={{ background: "linear-gradient(to top, rgba(150,170,210,.28), rgba(0,0,0,0) 30%)", mixBlendMode: "screen" }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 50%, rgba(5,5,15,.7) 100%)" }} /></>; break;
    case "alerta": { const p = 0.5 + 0.5 * Math.sin(f / 4.5);
      camada = <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(255,0,0,0) 45%, rgba(230,20,20,.7) 100%)", opacity: 0.45 + p * 0.55 }} />; break; }
    case "olho": camada = <AbsoluteFill style={{ background: "radial-gradient(ellipse 62% 48% at 50% 48%, rgba(0,0,0,0) 60%, rgba(0,0,0,.9) 100%)" }} />; break;
    case "foco": camada = <AbsoluteFill style={{ background: "linear-gradient(to bottom, rgba(10,8,20,.55), rgba(10,8,20,0) 45%), radial-gradient(ellipse at 50% 60%, rgba(0,0,0,0) 55%, rgba(0,0,0,.45) 100%)" }} />; break;
    case "velocidade": camada = <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: "absolute", inset: 0 }}>{Array.from({ length: 16 }, (_, i) => {
      const y = ((i * 0.618) % 1) * H, borda = i % 2 ? 0 : 1, len = 180 + (i * 53) % 220, x = W - ((f * (60 + (i % 5) * 18) + i * 300) % (W + len));
      const perto = Math.abs(y / H - 0.5) > 0.22 || borda; return perto ? <rect key={i} x={x} y={y} width={len} height={4 + (i % 3) * 2} rx={3} fill="#fff" opacity={0.55} /> : null; })}</svg>; break;
  }
  if (!camada) camada = <FiltroOnda2 d={d} dur={dur} />;
  void k;
  return <>{camada}{flash > 0 ? <AbsoluteFill style={{ background: "#fff", opacity: flash * 0.9 }} /> : null}</>;
};

// ---------------------------------------------------------------- envelope (vale para qualquer técnica)
export const EnvelopeTipo: React.FC<{ c: Cena; estilo: Estilo; dur: number; render: (c: Cena) => React.ReactNode }> = ({ c: c0, estilo, dur, render }) => {
  const d = defTipo(c0.tipo);
  const frame = useCurrentFrame();
  if (!d) return <>{render(c0)}</>;
  const c = d.hora ? { ...c0, hora: d.hora } : c0;
  let cena: React.ReactNode;
  if (d.dividida) {
    const q = c.quem || [];
    const meia = (qq: string | undefined, j: number) => (
      <div key={j} style={{ position: "absolute", left: 0, right: 0, top: j ? "50%" : 0, height: "50%", overflow: "hidden" }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: "-50%", height: "200%" }}>{render({ ...c, quem: qq ? [qq] : [], fala: qq, texto: undefined, ini: c.ini + j * 0.37 })}</div>
      </div>
    );
    const lado = (t: string | undefined, j: number) => t ? <div style={{ position: "absolute", left: j ? undefined : 40, right: j ? 40 : undefined, top: j ? undefined : 120, bottom: j ? 120 : undefined }}>
      <Entra modo="desliza" atraso={4 + j * 6}><Rotulo k={1} estilo={estilo} tam={58} giro={j ? 2 : -2}>{t}</Rotulo></Entra></div> : null;
    cena = <AbsoluteFill>
      {meia(q[0], 0)}{meia(q[1] || q[0], 1)}
      <div style={{ position: "absolute", left: -20, right: -20, top: "50%", height: 16, marginTop: -8, background: "#fff", transform: "rotate(-2deg)", boxShadow: "0 0 18px rgba(0,0,0,.45)" }} />
      {lado(c.a?.rotulo, 0)}{lado(c.b?.rotulo, 1)}
      {c.texto ? <div style={{ position: "absolute", left: 0, right: 0, top: "50%", transform: "translateY(-50%)", textAlign: "center" }}><Entra modo="carimbo" atraso={10}><Rotulo k={1} estilo={estilo} tam={64} giro={-3} style={{ background: "#ef476f", color: "#fff" }}>{c.texto}</Rotulo></Entra></div> : null}
    </AbsoluteFill>;
  } else if (d.velocidade) cena = <Freeze frame={frame * d.velocidade}>{render(c)}</Freeze>;
  else if (d.congelaEm !== undefined) cena = <Freeze frame={Math.min(frame, Math.round(d.congelaEm * dur))}>{render(c)}</Freeze>;
  else cena = render(c);
  // o filtro de "congela" só entra quando a imagem para
  const css = d.filtro && (d.filtro !== "congela" || frame >= (d.congelaEm ?? 0) * dur) ? filtroCss[d.filtro] : undefined;
  // terremoto: a imagem inteira sacode (por cima do tremor da câmera)
  const sac = d.filtro === "terremoto" ? `translate(${Math.sin(frame * 2.7) * 14 + Math.sin(frame * 5.1) * 8}px, ${Math.cos(frame * 3.3) * 12}px) rotate(${Math.sin(frame * 1.9) * 0.8}deg) scale(1.06)` : undefined;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={css || sac ? { filter: css, transform: sac } : undefined}>{cena}</AbsoluteFill>
      <Filtro d={d} dur={dur} />
      <LetreiroTipo c={c} estilo={estilo} dur={dur} d={d} />
    </AbsoluteFill>
  );
};
