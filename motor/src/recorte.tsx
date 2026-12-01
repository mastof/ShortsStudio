// Estilo "Recorte": bonecos de cartolina PLANOS (SVG, gênero South Park, personagens ORIGINAIS) dentro de um
// mundo 3D low-poly (recorte3d.tsx), como na referência estudada: câmera 3D com empurrões lentos, cortes secos
// entre geral / médio / close / sobre o ombro, fundo desfocado nos closes, objetos de primeiro plano na frente.
// Os bonecos são desenhados no ponto do mundo onde estão (projeção da câmera) e se mexem "travados" (12 q/s),
// enquanto a câmera desliza a 30 q/s, igual à referência.
import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import type { Cena, Personagem, Palavra, Objeto, Lugar } from "./tipos";
import { lerp } from "./tempo";
import { RECEITAS } from "./lugaresCatalogo";
import { temObjetoCat } from "./objetosCatalogo";
import { ObjetoRCat } from "./objetosDesenho";
import { bocaEm } from "./recorteBoneco";
import { BonecoChapado } from "./recorteChapado";
import { rumoDaAcao } from "./acoesCatalogo";
import { NeveCaindo, FolhasCaindo, coresDe, type Hora, type Estacao } from "./recorteCenario";
import { MundoLowPoly, projetar, ehInterior, ALT_BONECO, type Cam3, type V3 } from "./recorte3d";
import { arranjoTipo, camTipo, atrasoObjetos, UNID_RECORTE } from "./tiposCenaCatalogo";

const TINTA = "#141414";
const SOMBRA = "drop-shadow(5px 6px 0 rgba(0,0,0,.22))";

// ---------------------------------------------------------------- objetos planos
const ObjetoR: React.FC<{ qual?: Objeto; x: number; y: number; s?: number }> = ({ qual = "estrela", x, y, s = 1 }) => {
  const forma = (() => {
    switch (qual) {
      case "estrela": return <polygon points="0,-100 24,-32 95,-31 38,12 59,81 0,40 -59,81 -38,12 -95,-31 -24,-32" fill="#ffd23f" stroke={TINTA} strokeWidth={6} />;
      case "coracao": return <path d="M0 80 C-110 10 -90 -80 -40 -80 C-15 -80 0 -60 0 -45 C0 -60 15 -80 40 -80 C90 -80 110 10 0 80 Z" fill="#ff4d6d" stroke={TINTA} strokeWidth={6} />;
      case "lampada": return <g><circle cx={0} cy={-20} r={70} fill="#fff3a3" stroke={TINTA} strokeWidth={6} /><rect x={-30} y={45} width={60} height={45} fill="#9aa3b2" stroke={TINTA} strokeWidth={6} /></g>;
      case "moeda": return <g><circle r={70} fill="#ffc93c" stroke={TINTA} strokeWidth={6} /><text y={25} textAnchor="middle" fontSize={80} fontWeight={900} fill="#b8860b">$</text></g>;
      case "livro": return <g><rect x={-70} y={-90} width={140} height={180} fill="#e63946" stroke={TINTA} strokeWidth={6} /><rect x={-50} y={-90} width={10} height={180} fill="#9d1d2a" /></g>;
      case "trofeu": return <g><path d="M-60 -80 H60 Q60 20 0 30 Q-60 20 -60 -80 Z" fill="#ffc93c" stroke={TINTA} strokeWidth={6} /><rect x={-12} y={30} width={24} height={40} fill="#ffc93c" /><rect x={-50} y={70} width={100} height={22} fill="#8a5a3b" stroke={TINTA} strokeWidth={5} /></g>;
      case "relogio": return <g><circle r={75} fill="#f6f1e7" stroke={TINTA} strokeWidth={7} /><path d="M0 0 V-50 M0 0 L35 20" stroke={TINTA} strokeWidth={8} strokeLinecap="round" /></g>;
      case "presente": return <g><rect x={-70} y={-55} width={140} height={110} fill="#8e6cff" stroke={TINTA} strokeWidth={6} /><rect x={-12} y={-55} width={24} height={110} fill="#ffd23f" /><rect x={-70} y={-12} width={140} height={24} fill="#ffd23f" /></g>;
      case "foguete": return <g><path d="M0 -110 Q45 -60 40 40 H-40 Q-45 -60 0 -110 Z" fill="#f1f1f1" stroke={TINTA} strokeWidth={6} /><circle cy={-30} r={18} fill="#5ec8ff" stroke={TINTA} strokeWidth={5} /><polygon points="-40,10 -70,60 -40,45" fill="#e63946" /><polygon points="40,10 70,60 40,45" fill="#e63946" /></g>;
      case "planeta": return <g><circle r={65} fill="#8e6cff" stroke={TINTA} strokeWidth={6} /><ellipse rx={110} ry={22} fill="none" stroke="#ffd166" strokeWidth={12} transform="rotate(-15)" /></g>;
      case "bola": return <circle r={65} fill="#ff8c42" stroke={TINTA} strokeWidth={6} />;
      case "computador": return <g><rect x={-90} y={-70} width={180} height={110} fill="#2b2d42" stroke={TINTA} strokeWidth={6} /><rect x={-78} y={-58} width={156} height={86} fill="#5ec8ff" /><rect x={-15} y={40} width={30} height={30} fill="#8d99ae" /><rect x={-55} y={68} width={110} height={14} fill="#8d99ae" /></g>;
      case "telefone": return <g><rect x={-45} y={-90} width={90} height={180} rx={14} fill="#2b2d42" stroke={TINTA} strokeWidth={6} /><rect x={-35} y={-72} width={70} height={135} fill="#8ecae6" /></g>;
      case "comida": return <g><path d="M-80 -10 Q0 -100 80 -10 Z" fill="#e9a35c" stroke={TINTA} strokeWidth={6} /><rect x={-85} y={-10} width={170} height={20} fill="#7bc950" /><rect x={-80} y={10} width={160} height={26} fill="#6b3e26" /><rect x={-80} y={36} width={160} height={24} rx={10} fill="#e9a35c" stroke={TINTA} strokeWidth={5} /></g>;
      default: return temObjetoCat(qual) ? <ObjetoRCat id={qual} tinta={TINTA} /> : <circle r={60} fill="#ffd23f" stroke={TINTA} strokeWidth={6} />;
    }
  })();
  return <g transform={`translate(${x},${y}) scale(${s})`} style={{ filter: SOMBRA }}>{forma}</g>;
};



// ---------------------------------------------------------------- tomadas 3D
// Atores ficam no mundo em metros (x de -1.6 a 1.6, z perto de 0). Cabeça no centro a ~0.9 m.
type Ator = { i: number; x: number; z: number; acao: string; dir: 1 | -1; costas?: boolean; fig?: Personagem };
type Tomada = Cam3 & { ots?: number; desf: number; tipo: "geral" | "medio" | "close" | "ombro" | "seguir" | "baixo" };
const CAB = ALT_BONECO * 0.7;
const media = (as: Ator[]) => as.reduce((m, a) => m + a.x, 0) / Math.max(1, as.length);
// cada tomada empurra a câmera devagar (dolly) do começo ao fim, como na referência
let FD = 1; // fator de distância: paisagem (16:9) enquadra mais perto, como a referência
const OBJ_X = () => (FD < 1 ? 0.75 : 0.42); // x do objeto na cena "objeto" (em pé ele cortava na borda)
const geral = (as: Ator[], int: boolean) => (kk: number): Tomada => { const mx = as.length ? media(as) : 0; return { pos: [mx + 1.1 - 0.5 * kk, int ? 1.9 : 2.3, (7.2 - 0.8 * kk) * (FD < 1 ? 0.85 : 1)], alvo: [mx * 0.6, 0.8, -0.8], fov: FD < 1 ? 52 : 46, desf: 0, tipo: "geral" }; };
const medio = (as: Ator[]) => (kk: number): Tomada => { const mx = media(as), sp = Math.max(...as.map((a) => a.x)) - Math.min(...as.map((a) => a.x)), zf = Math.max(...as.map((a) => a.z)), zm = as.reduce((m, a) => m + a.z, 0) / as.length; const d = (3.9 + sp * (FD < 1 ? 0.5 : 1.2)) * FD; return { pos: [mx + 0.35 - 0.4 * kk, 1.2 + 0.05 * kk, zf + d - 0.55 * kk], alvo: [mx, 0.78, zm], fov: 42, desf: 1.4, tipo: "medio" }; };
const close = (a: Ator, lado = 1) => (kk: number): Tomada => ({ pos: [a.x + (0.2 - 0.12 * kk) * a.dir * lado, 0.98, a.z + (FD < 1 ? 2.2 : 3.25) - 0.32 * kk], alvo: [a.x, CAB - 0.06, a.z], fov: 40, desf: 3, tipo: "close" });
const ombro = (fala: Ator, ouve: Ator, idx: number) => (kk: number): Tomada => ({ pos: [ouve.x + (ouve.x - fala.x) * 0.22, 1.12, ouve.z + 1.55 - 0.15 * kk], alvo: [fala.x, CAB - 0.08, fala.z], fov: 40, desf: 4, tipo: "ombro", ots: idx });
const seguir = (a: Ator) => (kk: number): Tomada => ({ pos: [a.x + (0.55 - 0.3 * kk) * a.dir, 1.45, a.z + 4.4 - 0.3 * kk], alvo: [a.x + 0.35 * a.dir, 0.72, a.z], fov: 42, desf: 1.2, tipo: "seguir" });
const baixo = (a: Ator, r: number) => (kk: number): Tomada => ({ pos: [a.x - 0.3, 0.42, a.z + 2.5 - 0.35 * kk], alvo: [a.x, 1.0, a.z], fov: 46, roll: r, desf: 3, tipo: "baixo" });
const fixo = (pos: V3, alvo: V3, fov = 42, desf = 1.5) => (kk: number): Tomada => ({ pos: [pos[0] + 0.2 - 0.4 * kk, pos[1], pos[2] - 0.4 * kk], alvo, fov, desf, tipo: "medio" });

const passo12 = (f: number) => Math.floor(f / 2.5) * 2.5; // animação dos bonecos "travada" em ~12 q/s

export const CenaRecorte: React.FC<{ c: Cena; personagens: Personagem[]; palavras: Palavra[]; dur: number; letreiros: React.ReactNode; acabamento: React.ReactNode }> = ({ c, personagens, palavras, dur, letreiros, acabamento }) => {
  const frameReal = useCurrentFrame(); const { fps, width: W, height: H } = useVideoConfig();
  const frame = passo12(frameReal);
  FD = W > H ? 0.74 : 1;
  const t = frame / fps;
  const kSuave = Math.min(1, frameReal / Math.max(1, dur));
  const per = useMemo(() => Object.fromEntries(personagens.map((p) => [p.id, p])), [personagens]);
  const quem = (c.quem || []).filter((id) => per[id]);
  const P = (i: number) => per[quem[i]] || personagens[0];
  const falante = (i: number) => (c.fala ? quem[i] === c.fala : i === 0);
  const v = Math.floor(Math.abs(c.ini * 7.31 + c.tipo.length * 3)) % 3;
  const lugar = (c.lugar || "campo") as Lugar;
  const hora = (RECEITAS[c.lugar || ""]?.hora || c.hora || "dia") as Hora; // lugar-receita pode fixar a hora (rua à noite)
  const est = (c.estacao || "verao") as Estacao;
  const int = ehInterior(lugar);
  // deslocamento CONTÍNUO (a 30 q/s): na referência o boneco desliza liso e a câmera acompanha sem tranco;
  // só o desenho do boneco (boca, passo, gesto) é que troca a ~12 q/s
  const passos = (a: number, b: number) => lerp(a, b, kSuave);
  const tr = frameReal / fps;
  const entra = (x: number, dir: 1 | -1, ac: string): [number, string] => { const d = 0.8; const e = 1 - Math.pow(1 - Math.min(1, tr / d), 2); return tr < d ? [x - dir * 2.2 * (1 - e), "anda"] : [x, ac]; };
  const chega = (atraso: number) => { const f = frame - atraso; return f < 0 ? 3 : f < 4 ? 0.5 : f < 8 ? 0.12 : 0; };

  // ---- arranjo no mundo
  const atores: Ator[] = [];
  type Extra = { p: V3; tam: number; no: (x: number, y: number, s: number) => React.ReactNode };
  const extras: Extra[] = [];
  const obj = (qual: Objeto | undefined, p: V3, tam: number, key: number | string) => extras.push({ p, tam, no: (x, y, s) => <ObjetoR key={key} qual={qual} x={x} y={y} s={s} /> });
  const A = (i: number, x: number, acao: string, dir: 1 | -1 = 1, z = 0) => { if (P(i)) atores.push({ i, x, z, acao, dir }); };
  let bancada: V3 | null = null;
  // tipos novos (tiposCenaCatalogo.ts): atores e objetos vêm da ficha, nas unidades do recorte
  const arrT = arranjoTipo(c, kSuave, quem.length, (id) => quem.indexOf(id)); const U = UNID_RECORTE;
  if (arrT) { const atr = atrasoObjetos(c, dur);
    arrT.atores.forEach((a) => { if (a.fig || P(a.i)) atores.push({ i: a.i, x: a.x * U.esc, z: a.z * U.esc, acao: a.acao, dir: Math.sin(a.rumo) < -0.1 ? -1 : 1, costas: Math.cos(a.rumo) < -0.5, fig: a.fig }); });
    arrT.objetos.forEach((o) => obj(o.qual, [o.x * U.esc + chega(o.atraso || atr[+o.chave.slice(1)] || 3), o.pedestal ? 0.85 : 1.05 + o.y * U.yObj, o.z * U.esc], 0.9 * o.escala, o.chave)); }
  else switch (c.tipo) {
    case "objeto": obj(c.objeto, [OBJ_X() + chega(4), 1.05, 0.25], 0.5, "o"); A(0, FD < 1 ? -0.55 : -0.5, c.acao || "aponta"); break; // em pé o quadro é estreito: objeto mais perto do meio
    case "numero": { const n = Math.max(1, Math.min(9, parseInt(String(c.numero || "").replace(/\D/g, "")) || 5)); for (let i = 0; i < n; i++) obj(c.objeto || "moeda", [-1.15 + (i % 5) * 0.42 + chega(4 + i * 2), 1.25 - Math.floor(i / 5) * 0.42, 0.3], 0.3, i); A(0, 1.15, c.acao || "comemora", -1); break; }
    case "lista": (c.itens || ["", "", ""]).slice(0, 3).forEach((_, i) => obj(c.objeto || "livro", [-0.15 + i * 0.6 + chega(Math.round(dur * i / 3)), 1.0, 0.2], 0.4, i)); A(0, -1.05, "aponta"); break;
    case "comparacao": [c.a, c.b].forEach((l, i) => { if (l?.personagem && per[l.personagem]) { const idx = quem.indexOf(l.personagem); if (idx >= 0) A(idx, i ? 0.8 : -0.8, "parado", i ? -1 : 1); else obj(l?.objeto || "estrela", [i ? 0.8 : -0.8, 0.9, 0], 0.7, i); } else obj(l?.objeto || (i ? "trofeu" : "bola"), [i ? 0.8 : -0.8, 0.9, 0], 0.7, i); }); break;
    case "linhaDoTempo": (c.anos || ["", ""]).slice(0, 4).forEach((_, i, a) => obj(i === a.length - 1 ? "trofeu" : "relogio", [-1.4 + (2.8 * i) / Math.max(1, a.length - 1), 1.75, -0.3], 0.28, i)); A(0, passos(-1.6, 1.6), "anda"); break;
    case "dialogo": if (v === 1) { A(0, -0.72, c.acao || "parado", 1); A(1, 0.72, "parado", -1); } else { A(0, 0.42, c.acao || "parado", -1, 0.7); A(1, -0.7, "parado", 1, -1.5); } break;
    case "lugar": if (quem.length) A(0, passos(-1.8, 1.4), "anda", 1, 0.3); break;
    case "acao": { const move = c.acao === "anda" || c.acao === "corre" || !c.acao; A(0, move ? passos(-1.8, 1.8) : 0, c.acao || "corre"); break; }
    case "virada": A(0, 0, "surpreso"); break;
    case "final": { const [x0, a0] = entra(quem[1] ? -0.7 : 0, 1, "acena"); A(0, x0, a0); if (quem[1]) { const [x1, a1] = entra(0.75, -1, "acena"); A(1, x1, a1, -1); } break; }
    case "fala": if (v === 2 && !int) { const [x0, a0] = entra(0, 1, c.acao || "parado"); A(0, x0, a0); } else A(0, 0, c.acao || "parado"); if (quem[1]) A(1, 1.15, "parado", -1, -0.2);
      if (int && !quem[1]) bancada = [0, 0, 0.62]; // "sentou atrás da bancada": móvel entre a câmera e o boneco
      break;
    default: A(0, 0, c.acao || "parado"); if (quem[1]) A(1, 1.15, "parado", -1, -0.2);
  }

  // ---- tomadas por tipo de cena (cortes secos a cada ~2 s)
  const durS = dur / fps;
  const fa = atores.find((a) => falante(a.i)) || atores[0], ou = atores.find((a) => a !== fa);
  let lista: ((kk: number) => Tomada)[];
  if (!atores.length) lista = [geral(atores, int)];
  else switch (c.tipo) {
    case "gancho": lista = [[medio(atores), close(fa)], [geral(atores, int), close(fa)], [close(fa), baixo(fa, 0)]][v]; break;
    case "fala": lista = bancada ? [fixo([0.3, 1.4, 3.4], [0, 0.72, 0], 40, 3), close(fa)] : [[medio(atores), close(fa), geral(atores, int)], [close(fa), medio(atores), close(fa, -1)], [geral(atores, int), close(fa), medio(atores)]][v]; break;
    case "dialogo": if (ou) { const oi = atores.indexOf(ou), fi = atores.indexOf(fa); lista = [[medio(atores), close(fa), close(ou)], [medio(atores), close(fa), close(ou)], [close(fa), medio(atores), close(fa, -1)]][v]; void oi; void fi; void ombro; } else lista = [medio(atores)]; break;
    case "lugar": lista = [geral(atores, int), seguir(fa)]; break;
    case "linhaDoTempo": lista = [seguir(fa), geral(atores, int)]; break;
    case "acao": lista = fa.acao === "anda" || fa.acao === "corre" ? [seguir(fa), geral(atores, int), seguir(fa)] : [medio(atores), close(fa)]; break;
    case "objeto": lista = [fixo([0.15, 1.2, 3.4], [FD < 1 ? 0.1 : -0.02, 0.9, 0]), fixo([OBJ_X() + 0.1, 1.1, 1.7], [OBJ_X(), 1.0, 0.25], 40, 4), close(fa)]; break;
    case "numero": case "lista": lista = [fixo([0.05, 1.25, 3.9], [0.05, 0.95, 0], 42, 1.5)]; break;
    case "comparacao": lista = [fixo([0, 1.25, 3.7], [0, 0.85, 0], 42, 1.5)]; break;
    case "virada": lista = [baixo(fa, v === 1 ? -0.09 : 0.09), close(fa)]; break;
    case "final": lista = atores.length > 1 ? [geral(atores, int), medio(atores)] : [medio(atores), close(fa)]; break;
    default: lista = [medio(atores), close(fa)];
  }
  const n = Math.max(1, Math.min(lista.length, Math.round(durS / 1.9)));
  const idxT = Math.min(n - 1, Math.floor(kSuave * n));
  const camT = camTipo(c, kSuave, frameReal, atores.map((a) => ({ x: a.x, z: a.z })), UNID_RECORTE);
  const cam: Tomada = camT ? { pos: camT.pos, alvo: camT.alvo, fov: camT.fov, roll: camT.roll, desf: camT.plano === "close" ? 3 : camT.plano === "medio" ? 1.4 : 0, tipo: camT.plano } : lista[idxT](Math.min(1, kSuave * n - idxT)); // movimento linear, sem parar (a câmera da referência nunca fica parada)
  const tremor = c.tipo === "virada" && frameReal < 12 ? ((frame / 2) % 2 ? 0.04 : -0.04) : 0;
  if (tremor) cam.pos = [cam.pos[0] + tremor, cam.pos[1], cam.pos[2]];

  // ---- bonecos projetados (de trás para a frente)
  const noite = hora === "noite" || hora === "anoitecer";
  const tt = c.ini + t, naFala = palavras.some((w) => w.s >= c.ini - 0.05 && w.s < c.fim && tt > w.s - 0.25 && tt < w.e + 0.45);
  const pxBoneco = 406; // altura do molde do BonecoChapado em unidades (s = 1)
  type Item = { d: number; no: React.ReactNode; frente: boolean };
  const itens: Item[] = [];
  atores.forEach((a, idx) => {
    const pr = projetar(cam, W, H, [a.x, 0, a.z]);
    const s = (ALT_BONECO * pr.pxm) / pxBoneco;
    const ots = cam.ots === idx;
    let b = falante(a.i) && !ots ? bocaEm(palavras, c.ini + t) : { boca: "fecha" as const, silaba: -1 };
    // entre palavras da mesma frase a boca fecha ("M"), mas o boneco continua "falando": o gesto fica segurado
    if (falante(a.i) && !ots && b.boca === "fecha" && naFala) b = { boca: "M", silaba: 0 };
    const anda = a.acao === "anda" || a.acao === "corre";
    const ouvindo = !falante(a.i) && c.tipo === "dialogo";
    // quem não está na tomada de ombro olha para a câmera nos closes (como na referência) e para o outro no médio
    const olhar = cam.tipo === "close" || cam.tipo === "baixo" ? 0 : a.dir === 1 ? 0.6 : -0.6;
    itens.push({ d: pr.d, frente: ots, no: <g key={"a" + idx}>
      <BonecoChapado per={a.fig || P(a.i)} x={pr.x} y={pr.y} s={s} desfoque={ots ? 4 : pr.d > 4.5 && cam.desf >= 3 ? 2 : 0} tom={noite ? (int ? 0.92 : 0.8) : undefined} pose={{ acao: ots ? "parado" : a.acao, t: t + idx * 0.37, boca: b.boca, silaba: b.silaba, olhar, dir: a.dir, perfil: (anda || (c.tipo === "acao" && rumoDaAcao(a.acao) > 1)) && !ots, costas: ots || !!a.costas, ouvindo: ouvindo || ots, semente: idx * 3 + quem.length, olharCamera: !anda }} />
    </g> });
  });
  extras.forEach((e, i) => { const pr = projetar(cam, W, H, e.p); itens.push({ d: pr.d, frente: false, no: e.no(pr.x, pr.y, (e.tam * pr.pxm) / 200) }); void i; });
  itens.sort((a, b) => b.d - a.d);
  const zCorte = Math.max(0.35, ...atores.map((a) => a.z + 0.35));
  const neveCai = est === "inverno" && coresDe(lugar, est).chao === "#f6f8fc" && !int;
  // rótulo como o da referência: palavra em branco, minúscula, com uma seta curva fina apontando para a cabeça
  let rotulo: React.ReactNode = null;
  if (c.texto && fa) {
    const cab = projetar(cam, W, H, [fa.x, ALT_BONECO * 0.82, fa.z]), raio = 0.38 * cab.pxm;
    const lado = cab.x + raio + W * 0.2 < W ? 1 : -1;
    const ax = cab.x + lado * raio * 0.95, ay = cab.y - raio * 0.15; // ponta da seta (beira da cabeça)
    const tx = ax + lado * W * 0.11, ty = ay - H * 0.11; // texto
    const fs = Math.round(Math.min(W, H) * 0.06);
    // como na referência: letra escura sobre fundo claro (janelas de dia), branca sobre fundo escuro
    const tinta = int && !noite ? "#1d1a18" : "#ffffff", sombraR = int && !noite ? "none" : "drop-shadow(0 2px 3px rgba(0,0,0,.45))";
    if (cab.x > -W * 0.1 && cab.x < W * 1.1) rotulo = <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: "absolute", inset: 0 }}>
      <text x={tx} y={ty} textAnchor={lado > 0 ? "start" : "end"} fontSize={fs} fontWeight={700} fontFamily="Nunito, 'Arial Rounded MT Bold', Arial, sans-serif" fill={tinta} style={{ filter: sombraR }}>{c.texto.toLowerCase()}</text>
      <path d={`M${tx + lado * fs * 0.2} ${ty + fs * 0.35} Q${tx - lado * fs * 0.6} ${ty + fs * 1.6} ${ax} ${ay}`} stroke={tinta} strokeWidth={Math.max(2, fs * 0.07)} fill="none" strokeLinecap="round" style={{ filter: sombraR }} />
      <path d={`M${ax + lado * fs * 0.42} ${ay - fs * 0.05} L${ax} ${ay} L${ax + lado * fs * 0.22} ${ay - fs * 0.36}`} stroke={tinta} strokeWidth={Math.max(2, fs * 0.07)} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>;
  }
  const svg = (lista: Item[]) => <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: "absolute", inset: 0 }}>{lista.map((x) => x.no)}</svg>;
  return (
    <AbsoluteFill style={{ background: "#222" }}>
      <MundoLowPoly lugar={lugar} hora={hora} est={est} cam={cam} t={frameReal / fps} W={W} H={H} camada="fundo" zCorte={zCorte} bancada={bancada} desfoque={cam.desf} />
      {svg(itens.filter((x) => !x.frente))}
      <MundoLowPoly lugar={lugar} hora={hora} est={est} cam={cam} t={frameReal / fps} W={W} H={H} camada="frente" zCorte={zCorte} bancada={bancada} desfoque={cam.tipo === "close" || cam.tipo === "ombro" ? 3 : 0} />
      {svg(itens.filter((x) => x.frente))}
      {/* vinheta quente e leve, como a da referência */}
      <AbsoluteFill style={{ background: int ? "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(40,18,6,.42) 100%)" : "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 60%, rgba(0,0,0,.28) 100%)", pointerEvents: "none" }} />
      {neveCai && <NeveCaindo t={t} />}
      {est === "outono" && !int && lugar !== "cidade" && lugar !== "espaco" && <FolhasCaindo t={t} />}
      {acabamento}
      {arrT ? null : rotulo ?? (c.texto ? null : letreiros)}
      {c.tipo === "virada" && <AbsoluteFill style={{ background: "#fff", opacity: frameReal < 4 ? 0.8 : 0 }} />}
    </AbsoluteFill>
  );
};
