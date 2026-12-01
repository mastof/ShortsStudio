// Folhagem macia (técnica usual de vegetação estilizada): cada folha recebe a normal "da copa" — a direção do
// centro do tufo até ela — misturada com a sua própria. A luz então desenha a copa como uma forma redonda e
// macia, em vez de centenas de facetas duras. Junto: as duas faces com a mesma luz (sem verso preto), um pouco
// de luz atravessando a folha (translucidez) e cada folha tremulando no vento, mais na ponta que no talo.
import * as THREE from "three";

/** tempo do vento das folhas (a cena atualiza a cada quadro) */
export const tempoFolhas = { value: 0 };

export function materialFolhagem(opc: { mistura?: number; brilho?: number; tremor?: number; rug?: number } = {}) {
  const { mistura = 0.72, brilho = 0.1, tremor = 1, rug = 0.7 } = opc;
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: rug });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTempoF = tempoFolhas;
    sh.vertexShader = "attribute vec3 aCentro;\nuniform float uTempoF;\n" + sh.vertexShader
      .replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>
        #ifdef USE_INSTANCING
          vec3 posInstF = (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
          vec3 nCopa = normalize(posInstF - aCentro + vec3(0.0, 0.0001, 0.0));
          objectNormal = normalize(mix(normalize(objectNormal), normalize(inverse(mat3(instanceMatrix)) * nCopa), ${mistura.toFixed(3)}));
        #endif`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 pI = (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
          float faseF = dot(pI, vec3(1.7, 2.3, 1.1));
          float ponta = clamp(position.y / 0.26, 0.0, 1.0);
          transformed.z += (sin(uTempoF * 3.1 + faseF) * 0.045 + sin(uTempoF * 7.3 + faseF * 2.1) * 0.012) * ponta * ${tremor.toFixed(3)};
          transformed.x += cos(uTempoF * 2.3 + faseF * 1.3) * 0.02 * ponta * ${tremor.toFixed(3)};
        #endif`);
    sh.fragmentShader = sh.fragmentShader
      .replace("float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;", "float faceDirection = 1.0;")
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        totalEmissiveRadiance += diffuseColor.rgb * ${brilho.toFixed(3)};`);
  };
  m.customProgramCacheKey = () => `folhagem|${mistura}|${brilho}|${tremor}`;
  return m;
}

/** põe o centro do tufo de cada instância (para a normal da copa) */
export function comCentros(inst: THREE.InstancedMesh, centros: number[]) {
  const n = inst.instanceMatrix.count; const a = new Float32Array(n * 3); a.set(centros.slice(0, n * 3));
  inst.geometry.setAttribute("aCentro", new THREE.InstancedBufferAttribute(a, 3));
  return inst;
}

/** florzinha de 5 pétalas (uma geometria só, para instanciar): pétalas claras na ponta, miolo amarelo */
let geoFlor: THREE.BufferGeometry | null = null;
export function florzinha() {
  if (geoFlor) return geoFlor;
  const pos: number[] = [], cor: number[] = [], idx: number[] = [];
  const add = (x: number, y: number, z: number, c: [number, number, number]) => { pos.push(x, y, z); cor.push(...c); return pos.length / 3 - 1; };
  for (let k = 0; k < 5; k++) { // pétala: leque de 6 triângulos, levemente em concha
    const a = (k / 5) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
    const c0 = add(ca * 0.012, 0.004, sa * 0.012, [0.78, 0.78, 0.78]); const borda: number[] = [];
    for (let j = 0; j <= 6; j++) { const b = a + ((j / 6) - 0.5) * 1.05, rr = 0.05 * (0.75 + 0.25 * Math.sin((j / 6) * Math.PI)); borda.push(add(Math.cos(b) * rr, 0.012 + rr * 0.25, Math.sin(b) * rr, [1, 1, 1])); }
    for (let j = 0; j < 6; j++) idx.push(c0, borda[j + 1], borda[j]);
  }
  const m0 = add(0, 0.016, 0, [1.4, 1.1, 0.2]); const anel: number[] = [];
  for (let j = 0; j < 8; j++) { const b = (j / 8) * Math.PI * 2; anel.push(add(Math.cos(b) * 0.016, 0.01, Math.sin(b) * 0.016, [1.2, 0.8, 0.1])); }
  for (let j = 0; j < 8; j++) idx.push(m0, anel[(j + 1) % 8], anel[j]);
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(cor, 3)); g.setIndex(idx);
  g.setAttribute("normal", new THREE.Float32BufferAttribute(new Array(pos.length / 3).fill(0).flatMap(() => [0, 1, 0]), 3));
  geoFlor = g; return g;
}
export const matFlor = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.6, emissive: "#ffffff", emissiveIntensity: 0.04 });
