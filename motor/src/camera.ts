// Direção de câmera do motor: cada tipo de cena tem 3 movimentos (sorteados pela posição da cena, para duas
// cenas seguidas não repetirem), toda cena "chega" com energia (começa mais longe e assenta com um leve passo
// além), há uma câmera na mão sutil e movimentos especiais: inclinação holandesa e tremor na virada, zoom de
// corte no número, passeio pelos itens da lista e plano por cima do ombro no diálogo.
import type { Cena } from "./tipos";

export type Cam = { pos: [number, number, number]; alvo: [number, number, number]; fov: number; roll?: number; tremor?: number };
type V3 = [number, number, number];

const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const L3 = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const io = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2); // ease in-out cúbico
const out = (t: number) => 1 - Math.pow(1 - t, 3);
const passa = (t: number, s = 1.3) => { const x = t - 1; return 1 + (s + 1) * x * x * x + s * x * x; }; // ease-out com leve passo além
const faixa = (k: number, a: number, b: number) => clamp((k - a) / (b - a));
// ponto numa órbita em volta do alvo
const orbita = (alvo: V3, dist: number, ang: number, alt: number): V3 => [alvo[0] + Math.sin(ang) * dist, alvo[1] + alt, alvo[2] + Math.cos(ang) * dist];

/** Câmera na mão: soma de senos lentos (nunca repete à toa), em unidades do mundo e radianos. */
function naMao(f: number, amp: number): { d: V3; r: number } {
  const s = (a: number, b: number, c: number) => Math.sin(f * a + c) * 0.6 + Math.sin(f * b + c * 1.7) * 0.4;
  return { d: [s(0.031, 0.073, 1.3) * 0.045 * amp, s(0.027, 0.061, 4.1) * 0.03 * amp, s(0.022, 0.05, 2.2) * 0.03 * amp], r: s(0.019, 0.043, 0.7) * 0.006 * amp };
}

export function cameraCena(c: Cena, k: number, f: number, dur: number, amp = 1): Cam {
  const v = Math.floor(Math.abs(c.ini * 7.31 + c.tipo.length * 3)) % 3; // variação da cena
  const e = io(k);
  const quem = c.quem || [];
  let cam: Cam;
  switch (c.tipo) {
    case "gancho": {
      const alvo: V3 = [0, 1.45, 0];
      if (v === 0) { const t = passa(faixa(k, 0, 0.45), 1.6); cam = { pos: L3([0.2, 0.9, 7.5], [0.1, 1.75, 3.0], t), alvo, fov: 38 }; } // dolly rápido de baixo, assenta
      else if (v === 1) { const t = out(faixa(k, 0, 0.7)); cam = { pos: L3([0, 5.5, 5.2], [0.15, 1.9, 3.2], t), alvo: L3([0, 0.6, 0], alvo, t), fov: 38, roll: lerp(0.09, 0, t) }; } // grua descendo até o rosto
      else { const a = lerp(-0.7, 0.15, e); cam = { pos: orbita(alvo, lerp(5.4, 3.2, out(k)), a, 0.35), alvo, fov: 38 }; } // órbita aproximando
      break;
    }
    case "fala": {
      const alvo: V3 = [0, 1.3, 0];
      if (v === 0) { const a = lerp(-0.45, 0.35, e); cam = { pos: orbita(alvo, 4.2, a, 0.45), alvo, fov: 38 }; }
      else if (v === 1) { cam = { pos: L3([0.6, 1.9, 5.0], [-0.2, 1.7, 3.6], e), alvo: L3([0.25, 1.35, 0], [0, 1.4, 0], e), fov: 38 }; }
      else { const a = lerp(0.5, -0.1, e); cam = { pos: orbita(alvo, lerp(4.6, 3.8, e), a, lerp(0.1, 0.9, e)), alvo, fov: 36 }; }
      // "soco" de ênfase no meio da frase: um zoom curto que volta
      const soco = Math.max(0, Math.sin(faixa(k, 0.5, 0.62) * Math.PI)) * 3;
      cam.fov -= soco;
      break;
    }
    case "dialogo": {
      // por cima do ombro de quem ouve, mirando quem fala (A em [-0.55, 0.5], B em [0.6, -0.4])
      const falaA = !c.fala || c.fala === quem[0];
      const fala: V3 = falaA ? [-0.55, 1.4, 0.5] : [0.6, 1.4, -0.4];
      const ouve: V3 = falaA ? [0.6, 1.5, -0.4] : [-0.55, 1.5, 0.5];
      if (v === 2) { cam = { pos: L3([1.0, 1.8, 6.4], [0.4, 1.7, 5.0], e), alvo: [0, 1.25, 0], fov: 38 }; break; } // plano dos dois
      const dir: V3 = [ouve[0] - fala[0], 0, ouve[2] - fala[2]]; const n = Math.hypot(dir[0], dir[2]) || 1;
      const lado = v === 0 ? 1 : -1;
      // quem ouve fica na beira do quadro (mais perto, desfocado) e quem fala no centro, um pouco atrás
      void dir; void n; void lado;
      cam = falaA
        ? { pos: L3([1.3, 1.85, 4.3], [1.05, 1.8, 3.7], e), alvo: L3([-0.35, 1.4, 0.3], [-0.5, 1.4, 0.4], e), fov: 38 }
        : { pos: L3([-1.95, 1.95, 4.4], [-1.65, 1.85, 3.8], e), alvo: L3([0.3, 1.4, -0.2], [0.45, 1.4, -0.3], e), fov: 38 };
      break;
    }
    case "lugar": {
      if (v === 0) cam = { pos: L3([0, 8.5, 15], [0, 3.0, 9.0], out(k)), alvo: L3([0, 1.5, -9], [0, 1.2, -3], e), fov: 42 }; // grua revelando
      else if (v === 1) cam = { pos: L3([-4.5, 3.6, 9.5], [4.0, 3.2, 9.0], e), alvo: L3([-2.5, 1.2, -3], [2.5, 1.2, -3], e), fov: 42 }; // travelling lateral
      else cam = { pos: L3([0, 0.9, 11], [0, 2.6, 6.5], e), alvo: L3([0, 1.0, -2], [0, 1.4, -5], e), fov: 44 }; // sobrevoo baixo pelo primeiro plano, subindo
      break;
    }
    case "objeto": {
      const alvo: V3 = [0.15, 1.3, 0];
      const a = v === 0 ? lerp(-0.6, 0.5, e) : v === 1 ? lerp(0.6, -0.3, e) : lerp(-0.2, 0.2, e);
      const dist = v === 2 ? lerp(6, 3.0, passa(faixa(k, 0, 0.5), 1.4)) : lerp(4.6, 3.6, e);
      cam = { pos: orbita(alvo, dist, a, v === 1 ? 0.1 : 0.55), alvo, fov: 36 };
      break;
    }
    case "numero": {
      const t = passa(faixa(k, 0, 0.18), 1.8); // zoom de corte nos primeiros quadros
      cam = { pos: L3([0, 4.2, 11], [0.3 * (v - 1), 2.8, 7.0], t), alvo: [0, 1.3, -1.2], fov: lerp(46, 38, t) };
      cam.pos = L3(cam.pos, [cam.pos[0] + (v === 1 ? 0.6 : -0.6), cam.pos[1] + 0.3, cam.pos[2] - 0.6], faixa(k, 0.2, 1)); // deriva depois
      break;
    }
    case "lista": {
      const n = Math.max(1, Math.min(3, (c.itens || []).length || 3));
      const i = Math.min(n - 1, Math.floor(k * n)), kk = (k * n) % 1;
      const xi = (j: number) => (j - (n - 1) / 2) * 1.6;
      const x = lerp(xi(Math.max(0, i - 1)), xi(i), i === 0 ? 1 : out(clamp(kk * 2.2)));
      const zoom = 0.4 * Math.max(0, Math.sin(clamp(kk * 1.6) * Math.PI)); // aproxima um pouco em cada item
      cam = { pos: [x * 0.75, 2.3 - zoom * 0.3, 6.2 - zoom], alvo: [x, 1.2, -0.6], fov: 40 };
      if (k > 0.9) cam = { pos: L3(cam.pos, [0, 2.6, 7.4], out(faixa(k, 0.9, 1))), alvo: L3(cam.alvo, [0, 1.2, -0.6], out(faixa(k, 0.9, 1))), fov: 40 }; // recua mostrando todos
      break;
    }
    case "comparacao": {
      if (k < 0.3) cam = { pos: [-0.8, 1.9, 4.6], alvo: [-1.0, 1.3, 0], fov: 38 };
      else if (k < 0.6) { const t = out(faixa(k, 0.3, 0.4)); cam = { pos: L3([-0.8, 1.9, 4.6], [0.8, 1.9, 4.6], t), alvo: L3([-1.0, 1.3, 0], [1.0, 1.3, 0], t), fov: 38 }; }
      else { const t = out(faixa(k, 0.6, 0.8)); cam = { pos: L3([0.8, 1.9, 4.6], [0, 2.3, 6.6], t), alvo: L3([1.0, 1.3, 0], [0, 1.2, 0], t), fov: 40 }; }
      break;
    }
    case "linhaDoTempo": {
      const x = lerp(-4.5, 4.5, e);
      cam = { pos: [x - 0.9, 2.0 + Math.sin(k * Math.PI * 3) * 0.12, 5.2], alvo: [x + 0.5, 1.1, 0], fov: 40 };
      break;
    }
    case "acao": {
      if (c.acao && c.acao !== "anda" && c.acao !== "corre") {
        const a = v === 0 ? lerp(0.45, -0.25, e) : lerp(-0.4, 0.3, e);
        cam = { pos: orbita([0, 1.2, 0.3], lerp(5.0, 3.8, e), a, v === 2 ? -0.35 : 0.45), alvo: [0, 1.3, 0.3], fov: 38 }; // ângulo baixo na v2
      } else {
        const x = lerp(-2.2, 2.2, k);
        const lead = 0.8; // folga na frente de quem corre
        cam = v === 1 ? { pos: [x - 2.6, 1.3, 2.6], alvo: [x + lead, 1.1, 0.3], fov: 40 } : { pos: [x - 0.3, 1.9, 5.2], alvo: [x + lead, 1.15, 0.3], fov: 38 };
      }
      cam.tremor = 0.35; // a ação treme mais
      break;
    }
    case "virada": {
      const t = passa(faixa(k, 0, 0.12), 2.2); // chega bruto
      cam = { pos: L3([0, 1.7, 6.0], [0, 1.75, 2.7], t), alvo: [0, 1.45, 0], fov: 36, roll: lerp(0, v === 1 ? -0.14 : 0.14, out(faixa(k, 0.05, 0.3))), tremor: Math.max(0, 1 - f / 16) };
      cam.pos = L3(cam.pos, [cam.pos[0], cam.pos[1], cam.pos[2] - 0.5], faixa(k, 0.2, 1));
      break;
    }
    case "final": {
      const t = io(k);
      cam = v === 1 ? { pos: L3([0, 1.8, 3.4], [0, 5.0, 8.5], t), alvo: L3([0, 1.3, 0], [0, 0.9, -1.5], t), fov: 38 } // grua subindo, revela o mundo
        : { pos: orbita([0, 1.3, 0], lerp(3.4, 6.6, t), lerp(0.3, -0.25, t), lerp(0.5, 1.4, t)), alvo: [0, 1.3, 0], fov: 38 };
      break;
    }
    default: cam = { pos: [0, 2, 6], alvo: [0, 1.2, 0], fov: 40 };
  }
  // toda cena "chega": começa ~8 % mais longe e assenta nos primeiros 10 quadros (menos na virada, que já chega bruto)
  if (c.tipo !== "virada" && c.tipo !== "numero") {
    const ch = 1 - passa(clamp(f / 10), 1.2);
    const d: V3 = [cam.pos[0] - cam.alvo[0], cam.pos[1] - cam.alvo[1], cam.pos[2] - cam.alvo[2]];
    cam.pos = [cam.pos[0] + d[0] * 0.09 * ch, cam.pos[1] + d[1] * 0.09 * ch, cam.pos[2] + d[2] * 0.09 * ch];
  }
  // câmera na mão (sutil), por cima de tudo
  const m = naMao(f + c.ini * 30, amp * (cam.tremor ? 1.6 : 1));
  cam.pos = [cam.pos[0] + m.d[0], cam.pos[1] + m.d[1], cam.pos[2] + m.d[2]];
  cam.roll = (cam.roll || 0) + m.r;
  void dur;
  return cam;
}
