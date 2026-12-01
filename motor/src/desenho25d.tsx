// Acabamento 2.5D para os detalhes pequenos (cabelo, bigode, barba): cor em poucos tons chapados (material "toon"
// com rampa de 3 degraus) e contorno preto desenhado em volta (casca invertida empurrada pela normal), como os
// desenhos animados 2D. O volume continua 3D (gira, recebe luz), mas a leitura é de desenho, limpa e nítida.
import React from "react";
import * as THREE from "three";

let rampa: THREE.DataTexture | null = null;
function degraus() { // sombra, meio-tom, luz
  if (rampa) return rampa;
  const d = new Uint8Array([150, 150, 150, 255, 205, 205, 205, 255, 255, 255, 255, 255]);
  rampa = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat); rampa.minFilter = rampa.magFilter = THREE.NearestFilter; rampa.needsUpdate = true; return rampa;
}
const toons = new Map<string, THREE.MeshToonMaterial>();
/** cor chapada em 3 tons (aceita cor por vértice para degradê raiz→ponta) */
export function toon(cor: string, porVertice = false) {
  const k = cor + porVertice; if (!toons.has(k)) toons.set(k, new THREE.MeshToonMaterial({ color: cor, gradientMap: degraus(), vertexColors: porVertice }));
  return toons.get(k)!;
}
const contornos = new Map<string, THREE.MeshBasicMaterial>();
/** material do contorno: faces de trás, empurradas pela normal (espessura fixa em unidades do mundo) */
export function matContorno(esp = 0.012, cor = "#17141f") {
  const k = esp + cor; if (contornos.has(k)) return contornos.get(k)!;
  const m = new THREE.MeshBasicMaterial({ color: cor, side: THREE.BackSide });
  m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>\n transformed += normalize(normal) * ${esp.toFixed(4)};`); };
  m.customProgramCacheKey = () => "contorno" + esp;
  contornos.set(k, m); return m;
}
/** malha desenhada: o preenchimento em toon + o contorno em volta */
export const Desenhado: React.FC<{ geometry: THREE.BufferGeometry; cor: string; contorno?: number; porVertice?: boolean; position?: [number, number, number]; rotation?: [number, number, number]; scale?: number | [number, number, number] }> = ({ geometry, cor, contorno = 0.012, porVertice, position, rotation, scale }) =>
  <group position={position} rotation={rotation} scale={scale}>
    <mesh geometry={geometry} material={toon(cor, porVertice)} castShadow />
    {contorno > 0 && <mesh geometry={geometry} material={matContorno(contorno)} />}
  </group>;

/** forma 2D extrudada fininha e curvada para assentar numa superfície redonda (rosto de raio `raio`) */
export function formaCurvada(shape: THREE.Shape, esp: number, raio: number) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: esp, bevelEnabled: true, bevelThickness: esp * 0.6, bevelSize: esp * 0.5, bevelSegments: 3, curveSegments: 14 });
  g.translate(0, 0, -esp / 2);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, p.getZ(i) - (x * x + y * y * 0.6) / (2 * raio)); } // curva acompanhando o rosto
  g.computeVertexNormals(); return g;
}

/** bigode de desenho: dois gomos cheios que se encontram no meio, pontas que viram para cima */
const bigodes = new Map<string, THREE.BufferGeometry>();
export function geoBigode(tipo: "cheio" | "fino" = "cheio") {
  if (bigodes.has(tipo)) return bigodes.get(tipo)!;
  const L = tipo === "cheio" ? 1 : 0.8, s = new THREE.Shape();
  s.moveTo(0, -0.004 * L);
  s.bezierCurveTo(0.02 * L, 0.03 * L, 0.06 * L, 0.035 * L, 0.085 * L, 0.012 * L);   // gomo de cima
  s.bezierCurveTo(0.1 * L, 0.002 * L, 0.11 * L, 0.012 * L, 0.118 * L, 0.03 * L);    // ponta que vira
  s.bezierCurveTo(0.122 * L, 0.006 * L, 0.11 * L, -0.022 * L, 0.08 * L, -0.026 * L); // volta por baixo
  s.bezierCurveTo(0.05 * L, -0.03 * L, 0.02 * L, -0.018 * L, 0, -0.012 * L);
  s.bezierCurveTo(-0.02 * L, -0.018 * L, -0.05 * L, -0.03 * L, -0.08 * L, -0.026 * L);
  s.bezierCurveTo(-0.11 * L, -0.022 * L, -0.122 * L, 0.006 * L, -0.118 * L, 0.03 * L);
  s.bezierCurveTo(-0.11 * L, 0.012 * L, -0.1 * L, 0.002 * L, -0.085 * L, 0.012 * L);
  s.bezierCurveTo(-0.06 * L, 0.035 * L, -0.02 * L, 0.03 * L, 0, -0.004 * L);
  const g = formaCurvada(s, 0.022, 0.36); bigodes.set(tipo, g); return g;
}
/** barba de desenho: queixo arredondado com pontinhas */
let barbaG: THREE.BufferGeometry | null = null;
export function geoBarba() {
  if (barbaG) return barbaG;
  const s = new THREE.Shape(); s.moveTo(-0.2, 0.06);
  s.bezierCurveTo(-0.21, -0.06, -0.12, -0.17, -0.04, -0.19); s.lineTo(0, -0.215); s.lineTo(0.04, -0.19);
  s.bezierCurveTo(0.12, -0.17, 0.21, -0.06, 0.2, 0.06);
  s.bezierCurveTo(0.14, 0.0, 0.08, -0.04, 0, -0.04); s.bezierCurveTo(-0.08, -0.04, -0.14, 0.0, -0.2, 0.06);
  barbaG = formaCurvada(s, 0.04, 0.36); return barbaG;
}
