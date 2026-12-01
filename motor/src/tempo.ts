import { interpolate, spring } from "remotion";
import type { Palavra } from "./tipos";

/** 0..1: quanto o personagem está "falando" no segundo t (sobe no começo de cada palavra e cai). */
export function fala(palavras: Palavra[], t: number): number {
  let v = 0;
  for (const p of palavras) {
    if (p.s > t) break;
    const dt = t - p.s;
    const dur = Math.max(0.12, Math.min(0.45, p.e - p.s));
    if (dt < dur) v = Math.max(v, Math.sin((dt / dur) * Math.PI));
  }
  return v;
}

/** Entrada com mola (0 -> 1, com um pequeno passo além do 1): usada para as peças "nascerem" na cena. */
export function entrada(frame: number, fps: number, atraso = 0, rigidez = 140): number {
  return spring({ frame: frame - atraso, fps, config: { damping: 11, stiffness: rigidez, mass: 0.7 } });
}

export const suave = (t: number) => t * t * (3 - 2 * t);
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const lerp3 = (a: number[], b: number[], k: number): [number, number, number] => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
export const faixa = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

/** Número pseudoaleatório estável (mesma semente = mesmo resultado em todo quadro). */
export function aleatorio(semente: number) {
  let s = Math.abs(Math.floor(semente * 9973)) % 2147483647 || 1;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}
