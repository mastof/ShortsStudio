// Letreiros e filtros da onda 2 dos tipos de cena (as fichas estão em tiposCenaOnda2.ts).
// Mesmo contrato da onda 1: o letreiro lê só campos do plano (texto, itens, numero, a/b, autor) e entra com a
// animação da ficha; o filtro fica por cima da cena e por baixo do letreiro.
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig, spring } from "remotion";
import { Rotulo, FONTES } from "./cenas";
import { PELES } from "./estilos";
import { Entra, POS, digitado, clamp } from "./tiposCenaVisual";
import type { DefTipo } from "./tiposCenaCatalogo";
import type { Cena, Estilo } from "./tipos";

const TINTA = "#1d1a24";
const cartao: React.CSSProperties = { background: "#fffdf6", border: `7px solid ${TINTA}`, borderRadius: 22, boxShadow: `0 10px 0 ${TINTA}, 0 22px 34px rgba(0,0,0,.3)` };
/** "Gatos 60" / "Gatos: 60%" → ["Gatos", 60] */
const rotuloValor = (s: string): [string, number] => { const m = s.match(/^(.*?)[\s:=-]*(\d+(?:[.,]\d+)?)\s*%?\s*$/); return m ? [m[1].trim() || s, parseFloat(m[2].replace(",", "."))] : [s, 0]; };
const numeroDe = (s: string | undefined, padrao: number) => { const n = parseFloat(String(s || "").replace(",", ".").replace(/[^\d.]/g, "")); return isFinite(n) && n > 0 ? n : padrao; };

const Telefone: React.FC<{ tam: number; cor?: string }> = ({ tam, cor = "#fff" }) => (
  <svg width={tam} height={tam} viewBox="0 0 100 100"><path d="M28 12 L40 30 Q42 34 38 38 L32 44 Q40 60 56 68 L62 62 Q66 58 70 60 L88 72 Q92 76 88 82 L80 90 Q74 96 62 92 Q36 82 18 56 Q6 36 10 24 L18 14 Q22 8 28 12 Z" fill={cor} /></svg>
);
const Lampada: React.FC<{ tam: number }> = ({ tam }) => (
  <svg width={tam} height={tam} viewBox="0 0 100 100"><circle cx={50} cy={42} r={28} fill="#ffe066" stroke={TINTA} strokeWidth={6} /><rect x={38} y={66} width={24} height={18} rx={4} fill="#adb5bd" stroke={TINTA} strokeWidth={6} /><path d="M42 44 L50 54 L58 44" fill="none" stroke={TINTA} strokeWidth={5} strokeLinecap="round" />{[0, 1, 2, 3, 4].map((i) => { const a = -Math.PI * (0.1 + i * 0.2); return <line key={i} x1={50 + Math.cos(a) * 36} y1={42 + Math.sin(a) * 36} x2={50 + Math.cos(a) * 46} y2={42 + Math.sin(a) * 46} stroke="#ffb703" strokeWidth={6} strokeLinecap="round" />; })}</svg>
);

export const LetreiroOnda2: React.FC<{ c: Cena; estilo: Estilo; dur: number; d: DefTipo }> = ({ c, estilo, dur, d }) => {
  const frame = useCurrentFrame(); const { fps } = useVideoConfig();
  const k = clamp(frame / Math.max(1, dur));
  const fonte = FONTES[PELES[estilo].fonte];
  const L = d.letreiro; const at = (q: number) => Math.round(q * dur);
  const base = at(L.quando ?? 0) + 3;
  const pos = POS[L.pos];
  const txt = c.texto || "";
  const itens = (c.itens || []).filter(Boolean);
  const R = (p: { children: React.ReactNode; tam?: number; giro?: number; style?: React.CSSProperties }) => <Rotulo k={1} estilo={estilo} tam={p.tam} giro={p.giro} style={p.style}>{p.children}</Rotulo>;
  const mola = (atraso: number, rig = 170) => { const g = frame - atraso; return g < 0 ? 0 : spring({ frame: g, fps, config: { damping: 12, stiffness: rig, mass: 0.7 } }); };
  switch (L.modelo) {
    case "nome": { const nome = c.autor || txt; const sub = c.autor ? txt : "";
      return nome ? <div style={{ ...pos, alignItems: "flex-start", left: 50 }}><Entra modo={L.entrada} atraso={base}>
        <div style={{ display: "flex", alignItems: "stretch", boxShadow: "0 12px 30px rgba(0,0,0,.35)" }}>
          <div style={{ width: 18, background: "#ef476f" }} />
          <div style={{ background: "rgba(255,255,255,.96)", padding: "14px 30px 16px" }}>
            <div style={{ fontFamily: fonte, fontSize: 62, color: TINTA, lineHeight: 1.05 }}>{nome}</div>
            {sub ? <div style={{ fontFamily: fonte, fontSize: 38, color: "#fff", background: TINTA, padding: "4px 14px", marginTop: 8, display: "inline-block", opacity: clamp((frame - base - 8) / 6) }}>{sub}</div> : null}
          </div></div></Entra></div> : null; }
    case "sonho": return <div style={pos}><Entra modo={L.entrada} atraso={base}>
      <div style={{ position: "relative", padding: "50px 60px", maxWidth: 860 }}>
        {[[0, 30, 260, 170], [180, 0, 300, 200], [420, 20, 280, 180], [80, 120, 300, 150], [360, 120, 340, 150]].map(([x, y, w, h], i) => <div key={i} style={{ position: "absolute", left: x, top: y, width: w, height: h, borderRadius: "50%", background: "rgba(255,255,255,.93)", boxShadow: "0 10px 30px rgba(140,110,200,.35)" }} />)}
        <div style={{ position: "relative", fontFamily: "Georgia, serif", fontStyle: "italic", fontSize: 64, color: "#5a3e8e", textAlign: "center", minWidth: 560, lineHeight: 1.1 }}>{txt || "Era um sonho…"}</div>
      </div>
      <div style={{ display: "flex", justifyContent: "center", gap: 18, marginTop: 6 }}>{[40, 28, 18].map((s, i) => <div key={i} style={{ width: s, height: s, borderRadius: "50%", background: "rgba(255,255,255,.9)", transform: `translateY(${Math.sin(frame / 8 + i) * 6}px)` }} />)}</div></Entra></div>;
    case "telefone": { const toca = Math.floor(frame / 6) % 2 === 0;
      return <div style={pos}><Entra modo={L.entrada} atraso={base}>
        <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
          <div style={{ position: "relative", width: 190, height: 190 }}>
            {[0, 1, 2].map((i) => { const p = ((frame / 20) + i / 3) % 1; return <div key={i} style={{ position: "absolute", inset: 0, borderRadius: "50%", border: "8px solid #06d6a0", transform: `scale(${1 + p * 0.9})`, opacity: 1 - p }} />; })}
            <div style={{ position: "absolute", inset: 0, borderRadius: "50%", background: "#06d6a0", border: `7px solid ${TINTA}`, display: "flex", alignItems: "center", justifyContent: "center", transform: `rotate(${toca ? -12 : 12}deg)` }}><Telefone tam={110} /></div>
          </div>
          <div style={{ fontFamily: fonte, fontSize: 92, color: "#fff", WebkitTextStroke: `4px ${TINTA}`, transform: `rotate(-4deg) scale(${toca ? 1.06 : 1})` }}>TRIIIM!</div>
        </div></Entra>
        {txt ? <Entra modo="desliza" atraso={base + 10}><R tam={56}>{txt}</R></Entra> : null}</div>; }
    case "celular": { const msgs = itens.slice(0, 5); const n = Math.max(1, msgs.length);
      return <div style={pos}><Entra modo={L.entrada} atraso={base}>
        <div style={{ width: 600, height: 1040, background: "#16161c", borderRadius: 70, padding: 22, boxShadow: "0 30px 60px rgba(0,0,0,.5)" }}>
          <div style={{ width: "100%", height: "100%", background: "#efe7dc", borderRadius: 50, overflow: "hidden", display: "flex", flexDirection: "column" }}>
            <div style={{ background: "#128c7e", color: "#fff", padding: "40px 30px 22px", display: "flex", alignItems: "center", gap: 18 }}>
              <div style={{ width: 70, height: 70, borderRadius: "50%", background: "#cfd8dc", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: fonte, fontSize: 40, color: "#128c7e" }}>{(txt || "?").slice(0, 1).toUpperCase()}</div>
              <div style={{ fontFamily: fonte, fontSize: 46 }}>{txt || "Mensagem"}</div>
            </div>
            <div style={{ flex: 1, padding: "26px 22px", display: "flex", flexDirection: "column", gap: 18 }}>
              {msgs.map((m, j) => { const a0 = 6 + Math.round((j / n) * dur * 0.65); const s = mola(a0, 220); const eu = j % 2 === 1;
                return s > 0 ? <div key={j} style={{ alignSelf: eu ? "flex-end" : "flex-start", maxWidth: "80%", background: eu ? "#dcf8c6" : "#fff", borderRadius: 24, padding: "16px 22px", fontFamily: fonte, fontSize: 40, color: TINTA, boxShadow: "0 3px 0 rgba(0,0,0,.12)", transform: `scale(${0.6 + s * 0.4})`, transformOrigin: eu ? "right bottom" : "left bottom", opacity: Math.min(1, s * 1.5) }}>{m}</div> : null; })}
              {k > 0.75 ? <div style={{ alignSelf: "flex-start", background: "#fff", borderRadius: 24, padding: "14px 22px", display: "flex", gap: 10 }}>{[0, 1, 2].map((i) => <div key={i} style={{ width: 16, height: 16, borderRadius: "50%", background: "#8d99ae", transform: `translateY(${Math.sin(frame / 4 + i) * 5}px)` }} />)}</div> : null}
            </div>
          </div>
        </div></Entra></div>; }
    case "barras": { const dados = itens.slice(0, 5).map(rotuloValor); const max = Math.max(1, ...dados.map((x) => x[1])); const cores = ["#118ab2", "#ef476f", "#06d6a0", "#ffd166", "#8e7dbe"];
      return <div style={pos}><Entra modo={L.entrada} atraso={base}>
        <div style={{ ...cartao, width: 900, padding: "26px 34px 22px" }}>
          {txt ? <div style={{ fontFamily: fonte, fontSize: 54, color: TINTA, textAlign: "center", marginBottom: 16 }}>{txt}</div> : null}
          <div style={{ height: 420, display: "flex", alignItems: "flex-end", justifyContent: "space-around", borderBottom: `6px solid ${TINTA}` }}>
            {dados.map(([r, v], j) => { const g = clamp((k - 0.08 - j * 0.07) / 0.35); const e = 1 - Math.pow(1 - g, 3);
              return <div key={j} style={{ display: "flex", flexDirection: "column", alignItems: "center", width: `${70 / Math.max(1, dados.length)}%` }}>
                <div style={{ fontFamily: fonte, fontSize: 40, color: TINTA, opacity: g }}>{Math.round(v * e)}{/%/.test(itens[j]) ? "%" : ""}</div>
                <div style={{ width: "100%", height: (v / max) * 330 * e, background: cores[j % 5], border: `5px solid ${TINTA}`, borderBottom: "none", borderRadius: "12px 12px 0 0" }} /></div>; })}
          </div>
          <div style={{ display: "flex", justifyContent: "space-around", marginTop: 10 }}>{dados.map(([r], j) => <div key={j} style={{ fontFamily: fonte, fontSize: 34, color: TINTA, width: `${90 / Math.max(1, dados.length)}%`, textAlign: "center", lineHeight: 1.05 }}>{r}</div>)}</div>
        </div></Entra></div>; }
    case "pizza": { const alvo = Math.min(100, numeroDe(c.numero, 50)); const g = clamp((k - 0.08) / 0.45); const e = 1 - Math.pow(1 - g, 3); const v = alvo * e;
      return <div style={pos}><Entra modo={L.entrada} atraso={base}>
        <div style={{ ...cartao, padding: "30px 40px", display: "flex", flexDirection: "column", alignItems: "center" }}>
          <div style={{ position: "relative", width: 420, height: 420 }}>
            <svg width={420} height={420} viewBox="0 0 100 100" style={{ transform: "rotate(-90deg)" }}>
              <circle cx={50} cy={50} r={38} fill="none" stroke="#e9ecef" strokeWidth={20} />
              <circle cx={50} cy={50} r={38} fill="none" stroke="#ef476f" strokeWidth={20} pathLength={100} strokeDasharray={`${v} 100`} />
              <circle cx={50} cy={50} r={48} fill="none" stroke={TINTA} strokeWidth={2.4} /><circle cx={50} cy={50} r={28} fill="none" stroke={TINTA} strokeWidth={2.4} />
            </svg>
            <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: fonte, fontSize: 104, color: TINTA }}>{Math.round(v)}%</div>
          </div>
          {txt ? <div style={{ fontFamily: fonte, fontSize: 52, color: TINTA, marginTop: 14, textAlign: "center", maxWidth: 760 }}>{txt}</div> : null}
        </div></Entra></div>; }
    case "contador": { const alvo = numeroDe(c.numero, 100); const g = clamp((k - 0.05) / 0.8); const v = Math.round(alvo * (1 - Math.pow(1 - g, 2)));
      return <div style={pos}><Entra modo={L.entrada} atraso={base}>
        <div style={{ background: "#14182b", border: "8px solid #ffd166", borderRadius: 24, padding: "16px 40px", boxShadow: "0 14px 0 #0a0c18", display: "flex", flexDirection: "column", alignItems: "center" }}>
          <div style={{ fontFamily: "'Courier New', monospace", fontWeight: 900, fontSize: 140, color: "#ffd166", letterSpacing: 6, fontVariantNumeric: "tabular-nums" }}>{v.toLocaleString("pt-BR")}</div>
          {txt ? <div style={{ fontFamily: fonte, fontSize: 48, color: "#fff" }}>{txt}</div> : null}
        </div></Entra></div>; }
    case "passos": { const it = itens.slice(0, 3); const n = Math.max(1, it.length); const ativo = Math.min(n - 1, Math.floor(k * n)); const cores = ["#ffd166", "#06d6a0", "#ef476f"];
      return <div style={pos}><Entra modo={L.entrada} atraso={base}>
        <div style={{ display: "flex", alignItems: "center" }}>{it.map((_, j) => <React.Fragment key={j}>
          {j ? <div style={{ width: 120, height: 12, background: j <= ativo ? TINTA : "rgba(29,26,36,.25)" }} /> : null}
          <div style={{ width: 130, height: 130, borderRadius: "50%", background: j <= ativo ? cores[j] : "#fff", border: `8px solid ${TINTA}`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: fonte, fontSize: 76, color: TINTA, transform: `scale(${j === ativo ? 1.12 + Math.sin(frame / 5) * 0.03 : 0.9})` }}>{j + 1}</div>
        </React.Fragment>)}</div></Entra>
        {it[ativo] ? <Entra key={ativo} modo="queda" atraso={at(ativo / n) + 4}><R tam={70}>{it[ativo]}</R></Entra> : null}</div>; }
    case "receita": { const it = itens.slice(0, 5); const n = Math.max(1, it.length);
      return <div style={pos}><Entra modo={L.entrada} atraso={base}>
        <div style={{ width: 860, background: "repeating-linear-gradient(#fffdf3 0 62px, #a8d0e6 62px 64px)", borderLeft: "10px solid #ef476f", borderRadius: 14, padding: "20px 40px 26px 60px", boxShadow: "0 18px 40px rgba(0,0,0,.35)", transform: "rotate(-1.5deg)" }}>
          <div style={{ fontFamily: "Georgia, serif", fontWeight: 900, fontSize: 64, color: "#9d1d2a", marginBottom: 6 }}>{txt || "Receita"}</div>
          {it.map((t, j) => { const g = clamp((k - 0.08 - (j / n) * 0.6) / 0.08); return <div key={j} style={{ fontFamily: fonte, fontSize: 48, color: TINTA, height: 64, display: "flex", alignItems: "center", gap: 16, opacity: g, transform: `translateX(${(1 - g) * -40}px)` }}><span style={{ color: "#ef476f" }}>●</span>{t}</div>; })}
        </div></Entra></div>; }
    case "seta": { const p = clamp((k - 0.15) / 0.3);
      return <AbsoluteFill>
        <div style={pos}><Entra modo={L.entrada} atraso={base}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <div style={{ fontFamily: fonte, fontSize: 46, color: "#fff", background: "#118ab2", border: `6px solid ${TINTA}`, borderRadius: 999, padding: "8px 26px" }}>{c.numero ? `PASSO ${c.numero}` : "COMO FAZER"}</div>
            {txt ? <R tam={60}>{txt}</R> : null}
          </div></Entra></div>
        <svg viewBox="0 0 1080 1920" width="100%" height="100%" style={{ position: "absolute", inset: 0 }}>
          <path d="M360 520 C 300 700, 420 860, 610 900" fill="none" stroke="#fff" strokeWidth={22} strokeLinecap="round" pathLength={1} strokeDasharray={`${p} 2`} style={{ filter: "drop-shadow(0 4px 4px rgba(0,0,0,.45))" }} />
          {p > 0.95 ? <path d="M560 850 L630 905 L560 955" fill="none" stroke="#fff" strokeWidth={22} strokeLinecap="round" strokeLinejoin="round" style={{ filter: "drop-shadow(0 4px 4px rgba(0,0,0,.45))" }} /> : null}
        </svg></AbsoluteFill>; }
    case "voceSabia": return <div style={pos}>
      <Entra modo={L.entrada} atraso={base}><div style={{ display: "flex", alignItems: "center", gap: 10, background: "#ffd166", border: `7px solid ${TINTA}`, borderRadius: 999, padding: "6px 34px 6px 14px", boxShadow: `0 9px 0 ${TINTA}`, transform: "rotate(-3deg)" }}><Lampada tam={96} /><span style={{ fontFamily: fonte, fontSize: 64, color: TINTA }}>VOCÊ SABIA?</span></div></Entra>
      {txt ? <Entra modo="mola" atraso={base + 10}><div style={{ ...cartao, maxWidth: 900, padding: "22px 34px", fontFamily: fonte, fontSize: 56, color: TINTA, lineHeight: 1.12, textAlign: "center" }}>{digitado(txt, k, 0.12, 0.55)}</div></Entra> : null}</div>;
    case "dica": return <div style={pos}><Entra modo={L.entrada} atraso={base}>
      <div style={{ position: "relative", width: 760, background: "linear-gradient(#fff38a, #ffe45c)", padding: "50px 46px 44px", boxShadow: "0 22px 30px rgba(0,0,0,.35)", transform: "rotate(2.5deg)", clipPath: "polygon(0 0, 100% 0, 100% 88%, 90% 100%, 0 100%)" }}>
        <div style={{ position: "absolute", top: 14, left: "50%", width: 46, height: 46, marginLeft: -23, borderRadius: "50%", background: "#ef476f", border: `5px solid ${TINTA}` }} />
        <div style={{ fontFamily: fonte, fontSize: 56, color: "#c1121f" }}>DICA RÁPIDA</div>
        <div style={{ fontFamily: fonte, fontSize: 58, color: TINTA, lineHeight: 1.1, marginTop: 8 }}>{txt || "Faça assim!"}</div>
      </div></Entra></div>;
    case "erroAcerto": {
      const card = (rot: string, cor: string, t: string, marca: string, a0: number, km: number) => <Entra modo="queda" atraso={a0}><div style={{ position: "relative", width: 470, minHeight: 300, background: "#fffdf6", border: `8px solid ${cor}`, borderRadius: 22, padding: "16px 22px", boxShadow: "0 12px 24px rgba(0,0,0,.3)" }}>
        <div style={{ fontFamily: fonte, fontSize: 46, color: cor }}>{rot}</div>
        <div style={{ fontFamily: fonte, fontSize: 48, color: TINTA, lineHeight: 1.08 }}>{t}</div>
        {k >= km ? <Entra modo="carimbo" atraso={at(km)} style={{ position: "absolute", right: -18, bottom: -30 }}><div style={{ width: 120, height: 120, borderRadius: "50%", background: cor, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 84, fontFamily: fonte, border: "7px solid #fff" }}>{marca}</div></Entra> : null}
      </div></Entra>;
      return <div style={{ ...pos, flexDirection: "row", alignItems: "flex-start", justifyContent: "center", gap: 24, left: 20, right: 20 }}>
        {card("ERRADO", "#d62828", c.a?.rotulo || "Do jeito errado", "✕", 2, 0.2)}
        {k >= 0.45 ? card("CERTO", "#06a77d", c.b?.rotulo || txt || "Do jeito certo", "✓", at(0.45), 0.62) : <div style={{ width: 470 }} />}
      </div>; }
    case "quiz": case "respostaQuiz": {
      const op = itens.slice(0, 3); const certa = Math.max(1, Math.min(op.length || 1, Math.round(numeroDe(c.numero, 1)))) - 1;
      const resp = L.modelo === "respostaQuiz"; const rev = resp && k >= 0.25; const timer = resp ? 0 : 1 - clamp(k / 0.95);
      return <div style={pos}>
        <Entra modo={L.entrada} atraso={base}><div style={{ fontFamily: fonte, fontSize: 52, color: "#fff", background: resp ? "#06a77d" : "#8e44ad", border: `6px solid ${TINTA}`, borderRadius: 999, padding: "6px 34px", transform: "rotate(-3deg)" }}>{resp ? "RESPOSTA" : "QUIZ"}</div></Entra>
        {txt ? <Entra modo="mola" atraso={base + 6}><div style={{ ...cartao, maxWidth: 920, padding: "18px 30px", fontFamily: fonte, fontSize: 56, color: TINTA, textAlign: "center", lineHeight: 1.1 }}>{txt}</div></Entra> : null}
        {op.map((o, j) => { const ok = rev && j === certa, fora = rev && j !== certa;
          return <Entra key={j} modo="desliza" atraso={base + 12 + j * 5}><div style={{ width: 820, display: "flex", alignItems: "center", gap: 20, background: ok ? "#06d6a0" : "#fff", border: `7px solid ${TINTA}`, borderRadius: 20, padding: "10px 22px", opacity: fora ? 0.45 : 1, transform: `scale(${ok ? 1.06 + Math.sin(frame / 4) * 0.02 : 1})`, boxShadow: `0 8px 0 ${TINTA}` }}>
            <div style={{ width: 74, height: 74, borderRadius: 16, background: ok ? "#fff" : ["#118ab2", "#ef476f", "#ffd166"][j], display: "flex", alignItems: "center", justifyContent: "center", fontFamily: fonte, fontSize: 52, color: ok ? "#06a77d" : "#fff", border: `5px solid ${TINTA}` }}>{ok ? "✓" : "ABC"[j]}</div>
            <div style={{ fontFamily: fonte, fontSize: 52, color: TINTA }}>{o}</div></div></Entra>; })}
        {!resp ? <div style={{ width: 820, height: 26, background: "rgba(0,0,0,.25)", borderRadius: 13, overflow: "hidden", border: `4px solid ${TINTA}` }}><div style={{ width: `${timer * 100}%`, height: "100%", background: timer < 0.3 ? "#ef476f" : "#ffd166" }} /></div> : null}
        {rev ? <svg viewBox="0 0 1080 1920" width="1080" height="1920" style={{ position: "absolute", left: -40, top: -230, pointerEvents: "none" }}>{Array.from({ length: 40 }, (_, i) => { const t = (frame - at(0.25)) / fps; const x = ((i * 271) % 1080), y = -40 + t * (300 + (i % 7) * 60) + ((i * 97) % 300); return <rect key={i} x={x + Math.sin(t * 3 + i) * 30} y={y} width={18} height={10} fill={["#ef476f", "#ffd166", "#06d6a0", "#118ab2"][i % 4]} transform={`rotate(${t * 200 + i * 30} ${x} ${y})`} />; })}</svg> : null}
      </div>; }
    case "fim": { const s = mola(base, 120);
      return <div style={{ ...pos, bottom: 380 }}><div style={{ opacity: s, transform: `scale(${0.7 + s * 0.3})`, textAlign: "center" }}>
        <div style={{ fontFamily: "Georgia, serif", fontWeight: 900, fontSize: 96, color: "#fff6e0", letterSpacing: 4, textShadow: "0 4px 18px rgba(0,0,0,.7)" }}>FIM</div>
        <div style={{ fontFamily: "Georgia, serif", fontSize: 50, color: "#fff6e0", letterSpacing: 6, textShadow: "0 3px 12px rgba(0,0,0,.7)" }}>{txt || "do capítulo"}</div></div></div>; }
    case "continua": return k >= (L.quando ?? 0) ? <div style={{ position: "absolute", right: 40, bottom: 260 }}><Entra modo={L.entrada} atraso={base}>
      <div style={{ display: "flex", alignItems: "center", filter: "drop-shadow(0 10px 14px rgba(0,0,0,.45))" }}>
        <div style={{ background: "#e9c46a", border: `6px solid ${TINTA}`, borderRight: "none", padding: "16px 26px 16px 36px", fontFamily: fonte, fontSize: 66, color: "#3d2b1f", letterSpacing: 2 }}>{txt || "CONTINUA..."}</div>
        <div style={{ width: 0, height: 0, borderTop: "62px solid transparent", borderBottom: "62px solid transparent", borderLeft: `70px solid ${TINTA}`, marginLeft: -2 }} />
      </div></Entra></div> : null;
    case "capitulo": { const s = mola(base, 90); const linha = clamp((frame - base) / 18);
      return <div style={pos}><div style={{ textAlign: "center", opacity: s }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 20 }}><div style={{ width: 160 * linha, height: 4, background: "#fff6e0" }} />
          <div style={{ fontFamily: "Georgia, serif", fontSize: 46, color: "#fff6e0", letterSpacing: 12 }}>CAPÍTULO {c.numero || "1"}</div><div style={{ width: 160 * linha, height: 4, background: "#fff6e0" }} /></div>
        <div style={{ fontFamily: "Georgia, serif", fontWeight: 900, fontSize: 104, color: "#fff", lineHeight: 1.02, marginTop: 14, textShadow: "0 6px 24px rgba(0,0,0,.65)", transform: `translateY(${(1 - s) * 30}px)` }}>{txt || "O começo"}</div>
      </div></div>; }
    case "creditos": { const nomes = itens.slice(0, 6); const y = 1500 - k * 1550;
      return <AbsoluteFill style={{ overflow: "hidden" }}><div style={{ position: "absolute", left: 0, right: 0, top: y, textAlign: "center", color: "#fff", textShadow: "0 3px 10px rgba(0,0,0,.8)" }}>
        <div style={{ fontFamily: "Georgia, serif", fontWeight: 900, fontSize: 84, marginBottom: 50 }}>{txt || "Créditos"}</div>
        {nomes.map((nm, j) => <div key={j} style={{ fontFamily: fonte, fontSize: 56, lineHeight: 1.7 }}>{nm}</div>)}
        <div style={{ fontFamily: fonte, fontSize: 44, opacity: 0.8, marginTop: 40 }}>obrigado por assistir!</div>
      </div></AbsoluteFill>; }
  }
  return null;
};

// ---------------------------------------------------------------- filtros da onda 2
export const FiltroOnda2: React.FC<{ d: DefTipo; dur: number }> = ({ d, dur }) => {
  const f = useCurrentFrame(); const { width: W, height: H } = useVideoConfig();
  const k = clamp(f / Math.max(1, dur));
  switch (d.filtro) {
    case "sonho": return <>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(255,255,255,0) 48%, rgba(255,236,255,.85) 100%)" }} />
      <AbsoluteFill style={{ background: "linear-gradient(160deg, rgba(255,180,230,.18), rgba(150,200,255,.18))", mixBlendMode: "screen" }} />
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: "absolute", inset: 0 }}>{Array.from({ length: 22 }, (_, i) => { const x = (i * 397) % W, y = (i * 613 + f * (2 + (i % 3))) % H, b = 0.4 + 0.6 * Math.abs(Math.sin(f / 9 + i)); return <circle key={i} cx={x} cy={H - y} r={4 + (i % 4) * 2} fill="#fff" opacity={b} />; })}</svg></>;
    case "pesadelo": { const p = 0.5 + 0.5 * Math.sin(f / 6); const pisca = f % 37 < 2;
      return <><AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 35%, rgba(70,0,20,.85) 100%)", opacity: 0.7 + p * 0.3 }} />
        {pisca ? <AbsoluteFill style={{ background: "rgba(0,0,0,.55)" }} /> : null}</>; }
    case "iris": { const r = 110 - 74 * clamp((k - 0.3) / 0.3) * (2 - clamp((k - 0.3) / 0.3));
      return <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 47%, rgba(0,0,0,0) ${r * 0.5}%, #000 ${r * 0.5 + 0.4}%)` }} />; }
    case "desfoca": return <AbsoluteFill style={{ background: "rgba(10,10,25,.25)" }} />;
    case "congela": { const fz = (d.congelaEm ?? 0) * dur; const g = f - fz;
      return g >= 0 ? <><AbsoluteFill style={{ background: "#fff", opacity: clamp(1 - g / 5) * 0.85 }} /><AbsoluteFill style={{ boxShadow: "inset 0 0 0 18px rgba(255,255,255,.85)" }} /></> : null; }
    case "terremoto": return <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: "absolute", inset: 0 }}>{Array.from({ length: 26 }, (_, i) => { const x = (i * 211) % W, y = ((i * 431) + f * (14 + (i % 5) * 5)) % H; return <rect key={i} x={x} y={y} width={6 + (i % 4) * 4} height={6 + (i % 3) * 4} fill="#6b5a4a" opacity={0.7} transform={`rotate(${f * 9 + i * 40} ${x} ${y})`} />; })}</svg>;
  }
  return null;
};
