// Árvores procedurais do tree.js (Casmo, MIT — https://github.com/casmo/tree.js), já "assadas" em .glb pela
// ferramenta motor/ferramentas/arvores (a biblioteca só desenha em WebGPU; o .glb assado roda no WebGL comum).
// Aqui: carregar o .glb com GLTFLoader de staticFile (o render do Remotion espera pelo Suspense do ThreeCanvas), escolher o
// arquivo pela estação do plano e pela técnica, e balançar de leve com o vento (por código, a cada quadro).
import React, { useMemo, use } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { staticFile } from "remotion";

export type EspecieArvore = "carvalho" | "betula" | "bordo" | "cerejeira" | "pinheiro" | "mogno";
export type EstiloArvore = "lowpoly" | "stylized" | "painterly";
export type EstacaoArvore = "primavera" | "verao" | "outono" | "inverno";

type Carregada = { cena: THREE.Group; altura: number };
const cache = new Map<string, Promise<Carregada>>();
const prontas = new Map<string, Carregada>();

function carregar(arq: string): Promise<Carregada> {
  let p = cache.get(arq);
  if (!p) {
    p = new GLTFLoader().loadAsync(staticFile("arvores/" + arq)).then((g) => {
      const cena = g.scene as THREE.Group;
      cena.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh) return;
        m.castShadow = true; m.receiveShadow = true;
        const mat = m.material as THREE.MeshStandardMaterial;
        // folhas de cartão (painterly) têm recorte por alfa; sem isso o fundo do cartão aparece
        if (mat.map && mat.transparent) { mat.alphaTest = 0.5; mat.transparent = false; }
        mat.envMapIntensity = 0.6;
      });
      const caixa = new THREE.Box3().setFromObject(cena);
      const r = { cena, altura: Math.max(0.1, caixa.max.y - caixa.min.y) };
      prontas.set(arq, r);
      return r;
    });
    cache.set(arq, p);
  }
  return p;
}

/** Nome do arquivo para a espécie, o estilo e a estação. */
export const arquivoArvore = (esp: EspecieArvore, estilo: EstiloArvore, est: EstacaoArvore) => `${esp}-${estilo}-${est}.glb`;

/** Uma árvore do tree.js: `altura` em unidades do mundo (o .glb vem em metros e é reescalado), balanço de vento leve. */
export const ArvoreGLB: React.FC<{ esp: EspecieArvore; estilo?: EstiloArvore; est?: EstacaoArvore; altura?: number; t: number; fase?: number; giro?: number; vento?: number }> = ({ esp, estilo = "stylized", est = "verao", altura = 6, t, fase = 0, giro = 0, vento = 1 }) => {
  const arq = arquivoArvore(esp, estilo, est);
  // use() suspende até o .glb chegar: o <ThreeCanvas> do Remotion segura o quadro (delayRender) e, quando volta,
  // remonta o renderizador de quadros e desenha de novo (com frameloop "never" um setState não redesenharia)
  const dado = use(carregar(arq));
  const copia = useMemo(() => dado.cena.clone(true), [dado]);
  const k = altura / dado.altura;
  // vento: o tronco inclina pouco a partir da base; duas frequências para não parecer metrônomo
  const a = (Math.sin(t * 1.3 + fase) * 0.6 + Math.sin(t * 2.7 + fase * 1.7) * 0.4) * 0.022 * vento;
  const b = Math.sin(t * 1.05 + fase * 0.7) * 0.014 * vento;
  return <group rotation={[b, giro, a]} scale={k}><primitive object={copia} /></group>;
};

/** Escolha da espécie por lugar (receitas) e do estilo da árvore pela técnica do vídeo. */
export function estiloArvoreDa(tecnica: string): EstiloArvore {
  if (tecnica === "papel") return "painterly";
  if (tecnica === "hibrido" || tecnica === "recorte") return "lowpoly";
  return "stylized";
}

/** Bosque de árvores do tree.js espalhadas de forma determinística, fora do meio onde ficam os personagens. */
export const BosqueGLB: React.FC<{ especies: EspecieArvore[]; n: number; z: [number, number]; x: number; alt: [number, number]; t: number; est: EstacaoArvore; estilo: EstiloArvore; semente?: number; livre?: (x: number, z: number) => boolean; chao?: (x: number, z: number) => number }> = ({ especies, n, z, x, alt, t, est, estilo, semente = 3, livre, chao }) => {
  const lista = useMemo(() => {
    let s = semente * 9301 + 49297; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    const l: { x: number; z: number; e: EspecieArvore; h: number; g: number }[] = [];
    for (let i = 0, tent = 0; i < n && tent < n * 8; tent++) {
      const px = (r() - 0.5) * 2 * x, pz = z[0] + r() * (z[1] - z[0]);
      if (Math.abs(px) < 3.2 && pz > -3.5 && pz < 3) continue; // o meio é dos personagens
      if (pz > -8 && Math.abs(px) < 3.6 + Math.max(0, pz + 8) * 0.35) continue; // e o corredor até a câmera (nada tapa a vista)
      if (livre && !livre(px, pz)) continue;
      if (l.some((o) => Math.hypot(o.x - px, o.z - pz) < 2.2)) continue;
      l.push({ x: px, z: pz, e: especies[i % especies.length], h: alt[0] + r() * (alt[1] - alt[0]), g: r() * 6.28 }); i++;
    }
    return l;
  }, [especies, n, z, x, alt, semente, livre]);
  return <>{lista.map((a, i) => <group key={i} position={[a.x, chao ? chao(a.x, a.z) : 0, a.z]}><ArvoreGLB esp={a.e} estilo={estilo} est={est} altura={a.h} t={t} fase={i * 1.37} giro={a.g} /></group>)}</>;
};
