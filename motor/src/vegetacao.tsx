// Vegetação viva do tema Blocos (no espírito dos mundos estilizados dos jogos de construção online):
// mato alto e denso (milhares de folhinhas instanciadas que balançam no vento pelo próprio shader),
// árvores de copa fofa (muitos tufos facetados em vários tons, tronco grosso com galhos e raízes) e um
// paredão de pedra com musgo e cachoeira caindo num poço com espuma.
import React, { useMemo } from "react";
import * as THREE from "three";
import { aleatorio } from "./tempo";
import { texturaRica } from "./texturas";
import { florzinha, matFlor } from "./folhagem";

const tom = (c: string, k: number) => "#" + new THREE.Color(c).multiplyScalar(k).getHexString();

// ---------------------------------------------------------------- mato alto
/** Mato alto: folhinhas finas, mais escuras na base e claras na ponta, em touceiras; o vento é calculado na GPU. */
export const GramaAlta: React.FC<{ t: number; lugar: string; neve: boolean; chao: (x: number, z: number) => number | null; densidade?: number; manchas?: boolean }> = ({ t, lugar, neve, chao, densidade = 1, manchas = false }) => {
  const verde = ["campo", "floresta", "castelo", "escola", "montanha"].includes(lugar) && !neve;
  const pronto = useMemo(() => {
    if (!verde) return null;
    const g = new THREE.BufferGeometry(); const w = 0.042;
    const hs = [0, 0.3, 0.58, 0.82, 1], ls = [1, 0.92, 0.72, 0.42, 0];
    const p: number[] = [], k: number[] = [], idx: number[] = [];
    hs.forEach((h, j) => { const z = h * h * 0.16, lw = w * ls[j]; const cBase = [0.42, 0.5, 0.44], cPonta = [1.22, 1.2, 0.92]; const cc = cBase.map((b, q) => b + (cPonta[q] - b) * Math.pow(h, 0.8));
      if (j < hs.length - 1) { p.push(-lw, h, z, lw, h, z); k.push(...cc, ...cc); } else { p.push(0, h, z); k.push(...cc); } });
    for (let j = 0; j < 3; j++) { const a = j * 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); }
    idx.push(6, 7, 8);
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(k, 3)); g.setIndex(idx);
    // normal sempre para cima: a folhinha é iluminada igual ao chão (sem metade do campo preta)
    g.setAttribute("normal", new THREE.Float32BufferAttribute(new Array(p.length / 3).fill(0).flatMap(() => [0, 1, 0]), 3));
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.9 });
    const tempo = { value: 0 };
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uTempo = tempo; sh.uniforms.uManchas = { value: manchas ? 1 : 0 };
      // manchas de sol que passam pelo dossel (floresta): luz e sombra por posição no chão, andando devagar com o vento
      sh.vertexShader = "varying vec3 vMundoG;\n" + sh.vertexShader.replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\n vMundoG = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;");
      sh.fragmentShader = "uniform float uManchas; uniform float uTempo; varying vec3 vMundoG;\n" +
        "float hashG(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }\n" +
        "float ruidoG(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hashG(i), hashG(i + vec2(1, 0)), f.x), mix(hashG(i + vec2(0, 1)), hashG(i + vec2(1, 1)), f.x), f.y); }\n" +
        sh.fragmentShader.replace("#include <opaque_fragment>", `
          if (uManchas > 0.5) {
            vec2 q = vMundoG.xz * 0.42 + vec2(uTempo * 0.035, uTempo * 0.02);
            float n = ruidoG(q) * 0.62 + ruidoG(q * 2.3 + 7.1) * 0.38;
            float sol = smoothstep(0.5, 0.62, n);
            outgoingLight *= mix(0.5, 1.55, sol) * vec3(1.0, 1.0 - sol * 0.04, 1.0 - sol * 0.16);
          }
          #include <opaque_fragment>`);
      sh.vertexShader = "uniform float uTempo;\n" + sh.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
        vec4 base = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float k = position.y * position.y;
        float fase = fract(sin(dot(base.xz, vec2(12.9898, 78.233))) * 43758.5453) * 6.28;
        transformed.x += (sin(uTempo * 1.15 + base.x * 0.25 + base.z * 0.18) * 0.13 + sin(uTempo * 2.33 + fase) * 0.05) * k; // rajada + ondulação
        transformed.z += cos(uTempo * 1.3 + base.x * 0.35 + fase * 0.3) * 0.07 * k;
        float curvaF = fract(fase * 7.13) * 0.32 - 0.06; transformed.z += curvaF * k; transformed.y -= curvaF * k * 0.35;
        float distCam = distance((modelMatrix * base).xyz, cameraPosition);
        float longe = smoothstep(16.0, 34.0, distCam);
        if (fase / 6.2832 < longe * 0.62) transformed *= 0.0; else transformed.x *= 1.0 + longe * 1.1;`);
    };
    const r = aleatorio(lugar.length * 23 + 7); const o = new THREE.Object3D(); const c = new THREE.Color();
    const pts: { x: number; y: number; z: number; h: number; cor: string }[] = [];
    const cores = lugar === "floresta" ? ["#3f9a45", "#4caf50", "#2f8a3e", "#5bb85f"] : ["#5cbf60", "#6fcf5f", "#4caf50", "#7fd36a", "#8bd66e"];
    // grade com variação cobrindo o chão inteiro (inclusive o alto dos morros); a densidade só varia de leve
    const passo = 0.21 / Math.sqrt(densidade);
    for (let gz = -26; gz < 6.5; gz += passo) for (let gx = -27; gx < 27; gx += passo) {
      const cx = gx + (r() - 0.5) * passo, cz = gz + (r() - 0.5) * passo;
      const y = chao(cx, cz); if (y === null) continue;
      const dens = 0.82 + 0.18 * Math.sin(cx * 0.17 + 0.4) * Math.cos(cz * 0.21 + 1.1);
      if (r() > dens) continue;
      const perto = cz > 2.2; // na frente da câmera fica mais baixa para não tapar os pés de ninguém
      const alta = 0.5 + 0.5 * Math.sin(cx * 0.23 + 1.7) * Math.cos(cz * 0.19); // trechos de capim mais alto
      for (let i = 0; i < 2; i++) pts.push({ x: cx + (r() - 0.5) * passo * 0.6, y, z: cz + (r() - 0.5) * passo * 0.6, h: perto ? 0.12 + r() * 0.1 : 0.2 + alta * 0.18 + r() * 0.22, cor: cores[Math.floor(r() * cores.length)] });
    }
    mat.emissive = new THREE.Color("#2a3a10"); mat.emissiveIntensity = 0.35; // luz que atravessa o capim
    const inst = new THREE.InstancedMesh(g, mat, pts.length);
    pts.forEach((q, i) => { o.position.set(q.x, q.y, q.z); o.rotation.set((r() - 0.5) * 0.35, r() * Math.PI, (r() - 0.5) * 0.35); o.scale.set(0.75 + r() * 0.7, q.h * (0.85 + r() * 0.3), 1); o.updateMatrix(); inst.setMatrixAt(i, o.matrix); const mancha = 0.86 + 0.28 * (0.5 + 0.5 * Math.sin(q.x * 0.35 + 0.2) * Math.cos(q.z * 0.29 + 0.9)); inst.setColorAt(i, c.set(q.cor).lerp(new THREE.Color("#6fae4a"), 0.3).multiplyScalar(mancha * (0.87 + r() * 0.26))); });
    inst.receiveShadow = true; inst.frustumCulled = false;
    // florzinhas do campo no meio do mato (brancas, amarelas, lilás), em manchas
    const nF = lugar === "floresta" ? 220 : 650; const flores = new THREE.InstancedMesh(florzinha(), matFlor, nF); let nf = 0;
    const coresF = ["#ffffff", "#fff3a8", "#ffd23f", "#d9b8ff", "#ffc2d6"];
    for (let i = 0; i < nF * 6 && nf < nF; i++) {
      const q = pts[Math.floor(r() * pts.length)]; if (!q || q.z > 2.2) continue;
      if (Math.sin(q.x * 0.6 + 2.1) * Math.cos(q.z * 0.5 + 0.4) < 0.15) continue; // manchas, não salpicado
      o.position.set(q.x, q.y + q.h * (0.75 + r() * 0.25), q.z); o.rotation.set((r() - 0.5) * 0.5, r() * 6.28, (r() - 0.5) * 0.5); o.scale.setScalar(0.7 + r() * 0.5); o.updateMatrix();
      flores.setMatrixAt(nf, o.matrix); flores.setColorAt(nf, c.set(coresF[Math.floor(r() * coresF.length)])); nf++;
    }
    flores.count = nf; flores.frustumCulled = false;
    return { inst, tempo, flores };
  }, [verde, lugar, chao, densidade, manchas]);
  if (!pronto) return null;
  pronto.tempo.value = t;
  return <><primitive object={pronto.inst} /><primitive object={pronto.flores} /></>;
};

// ---------------------------------------------------------------- árvore de copa fofa
export const ArvoreFofa: React.FC<{ cor?: string; semente?: number }> = ({ cor = "#4caf50", semente = 1 }) => {
  const d = useMemo(() => {
    const r = aleatorio(semente * 7 + 3);
    const alt = 1.7 + r() * 0.6, raio = 1.05 + r() * 0.35;
    const tufos = Array.from({ length: 12 }, (_, i) => {
      const a = (i / 12) * Math.PI * 2 + r() * 0.5, anel = i < 8 ? 1 : 0.45, y = alt + 0.4 + (i < 8 ? r() * 0.5 : 0.8 + r() * 0.4);
      return { p: [Math.cos(a) * raio * anel * (0.75 + r() * 0.3), y, Math.sin(a) * raio * anel * (0.75 + r() * 0.3)] as [number, number, number], s: 0.55 + r() * 0.35, k: i < 8 ? 0.82 + r() * 0.18 : 1.0 + r() * 0.15 };
    });
    tufos.push({ p: [0, alt + 1.55, 0], s: 0.7, k: 1.12 });
    const galhos = [0, 1, 2].map((i) => { const a = i * 2.1 + r(); return { a, y: alt * (0.6 + i * 0.12), inc: 0.75 + r() * 0.3 }; });
    const raizes = [0, 1, 2, 3, 4].map((i) => ({ a: (i / 5) * Math.PI * 2 + r() * 0.4, l: 0.35 + r() * 0.25 }));
    return { alt, tufos, galhos, raizes, torto: (r() - 0.5) * 0.16 };
  }, [semente]);
  const casca = "#7a5034";
  return <group>
    <mesh position={[0, d.alt * 0.5, 0]} rotation={[0, 0, d.torto]} castShadow><cylinderGeometry args={[0.2, 0.32, d.alt, 7]} /><meshStandardMaterial color={casca} roughness={0.95} flatShading /></mesh>
    {d.raizes.map((q, i) => <mesh key={"r" + i} position={[Math.cos(q.a) * 0.3, 0.08, Math.sin(q.a) * 0.3]} rotation={[0, -q.a, Math.PI / 2 - 0.35]} castShadow><cylinderGeometry args={[0.05, 0.12, q.l, 5]} /><meshStandardMaterial color={tom(casca, 0.9)} roughness={0.95} flatShading /></mesh>)}
    {d.galhos.map((g, i) => <group key={"g" + i} position={[0, g.y, 0]} rotation={[0, g.a, g.inc]}><mesh position={[0, 0.4, 0]} castShadow><cylinderGeometry args={[0.05, 0.1, 0.85, 5]} /><meshStandardMaterial color={casca} roughness={0.95} flatShading /></mesh></group>)}
    {d.tufos.map((f, i) => <mesh key={"f" + i} position={f.p} scale={f.s} castShadow receiveShadow><icosahedronGeometry args={[1, 1]} /><meshStandardMaterial color={tom(cor, f.k)} roughness={0.85} flatShading /></mesh>)}
  </group>;
};

// ---------------------------------------------------------------- paredão com cachoeira
function texturaAgua() {
  const c = document.createElement("canvas"); c.width = 64; c.height = 256; const g = c.getContext("2d")!; const r = aleatorio(5);
  g.fillStyle = "#7cc8f0"; g.fillRect(0, 0, 64, 256);
  for (let i = 0; i < 40; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,.85)" : "rgba(200,235,255,.7)"; g.fillRect(Math.floor(r() * 8) * 8, r() * 256, 6, 20 + r() * 50); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1.5, 2); return t;
}
export const Paredao: React.FC<{ t: number; neve: boolean }> = ({ t, neve }) => {
  const d = useMemo(() => {
    const r = aleatorio(91);
    const pedras = Array.from({ length: 16 }, (_, i) => { const col = i % 4, lin = Math.floor(i / 4); return { p: [-4.5 + col * 3 + (r() - 0.5), 1.5 + lin * 2.6 + r() * 0.6, (r() - 0.5) * 1.6] as [number, number, number], s: [1.9 + r() * 0.8, 1.6 + r() * 0.6, 1.6 + r() * 0.6] as [number, number, number], k: 0.85 + r() * 0.25, g: r() * 3 }; });
    return { pedras, agua: texturaAgua() };
  }, []);
  d.agua.offset.y = (t * 1.6) % 1;
  return <group>
    {d.pedras.map((q, i) => <group key={i}>
      <mesh position={q.p} scale={q.s} rotation={[0, q.g, 0]} castShadow receiveShadow><dodecahedronGeometry args={[1, 1]} /><meshStandardMaterial {...texturaRica("rocha", tom("#8e95a3", q.k), [1.2, 1.2], 2)} roughness={0.95} flatShading /></mesh>
      <mesh position={[q.p[0], q.p[1] + q.s[1] * 0.75, q.p[2]]} scale={[q.s[0] * 0.85, 0.35, q.s[2] * 0.85]}><icosahedronGeometry args={[1, 1]} /><meshStandardMaterial color={neve ? "#f4f8fc" : tom("#5aa04f", q.k)} roughness={0.9} flatShading /></mesh>
    </group>)}
    {/* cachoeira descendo do alto, espuma e poço */}
    <mesh position={[0.2, 5.6, 1.9]}><planeGeometry args={[1.6, 10.4]} /><meshStandardMaterial map={d.agua} transparent opacity={0.92} roughness={0.2} emissive="#9fdcff" emissiveIntensity={0.15} /></mesh>
    <mesh position={[0.2, 0.25, 3.0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[2.2, 20]} /><meshStandardMaterial color="#3aa0d8" roughness={0.15} transparent opacity={0.9} /></mesh>
    {Array.from({ length: 9 }, (_, i) => { const k = (t * 1.4 + i / 9) % 1, a = i * 0.7; return <mesh key={"e" + i} position={[0.2 + Math.cos(a) * k * 0.9, 0.35 + Math.sin(k * Math.PI) * 0.5, 2.4 + Math.sin(a) * k * 0.5]} scale={0.18 + k * 0.22}><icosahedronGeometry args={[1, 0]} /><meshStandardMaterial color="#ffffff" transparent opacity={0.85 * (1 - k)} roughness={1} /></mesh>; })}
  </group>;
};
