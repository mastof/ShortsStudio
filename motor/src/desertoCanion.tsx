// Deserto de cânion estilizado (jogo de fantasia em low-poly bem acabado): paredão em camadas de rocha arenítica
// feitas de blocos facetados (estratos que recuam e avançam), areia macia arredondando a borda de cima e
// acumulada no pé do paredão, platô de dunas lisas lá em cima com pináculos de rocha, chão de areia quente com
// ondulações de vento e placas de barro rachado, pedregulhos facetados com seixos e grupos de cristais.
// Tudo em coordenadas do mundo do tema (dentro da escala E).
import React, { useMemo } from "react";
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { aleatorio } from "./tempo";
import { texturaRica } from "./texturas";

/** altura do platô (topo do paredão) */
export const ALTURA_CANION = 3.4;
const CAMADAS = 4, ALT_CAMADA = (ALTURA_CANION - 0.25) / CAMADAS;
/** linha do pé do paredão (z em função de x) */
export const zParedao = (x: number) => -7.4 - Math.sin(x * 0.21 + 0.6) * 0.9 - Math.sin(x * 0.53) * 0.25 + Math.max(0, x - 7) * 0.55;

const corRocha = ["#b8683a", "#a35a31", "#c4773f", "#9a5430"];
const AREIA = "#f0c48f";

/** pedra facetada: icosaedro irregular, cada face com a sua cor (lado escuro, topo coberto de areia) */
function geoPedraFacetada(semente: number, achata = 0.6, detalhe = 1) {
  let g: THREE.BufferGeometry = new THREE.IcosahedronGeometry(1, detalhe); g.deleteAttribute("normal"); g.deleteAttribute("uv"); g = mergeVertices(g);
  const r = aleatorio(semente); const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const k = 0.8 + r() * 0.35; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * achata, p.getZ(i) * k); }
  g = g.toNonIndexed(); g.computeVertexNormals();
  const n = g.attributes.normal as THREE.BufferAttribute, cores: number[] = [], c = new THREE.Color();
  for (let f = 0; f < n.count; f += 3) {
    const ny = n.getY(f); c.setRGB(1, 1, 1).multiplyScalar(0.82 + r() * 0.3);
    if (ny > 0.72) c.setRGB(1.32, 1.22, 1.08); // topo empoeirado de areia
    else if (ny < -0.2) c.multiplyScalar(0.7);
    for (let k = 0; k < 3; k++) cores.push(c.r, c.g, c.b);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(cores, 3)); return g;
}
/** bloco de arenito: caixa chanfrada e torta, faces planas (topo com areia, base escura) */
function geoBloco(semente: number) {
  let g: THREE.BufferGeometry = new THREE.BoxGeometry(1, 1, 1, 2, 2, 2); g.deleteAttribute("normal"); g.deleteAttribute("uv"); g = mergeVertices(g);
  const r = aleatorio(semente); const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const canto = (Math.abs(x) > 0.45 ? 1 : 0) + (Math.abs(y) > 0.45 ? 1 : 0) + (Math.abs(z) > 0.45 ? 1 : 0); const k = canto >= 2 ? 0.86 : 1; const k2 = canto >= 2 ? 0.8 : 1; x = x * k2 + (r() - 0.5) * 0.16; y = y * k2 + (r() - 0.5) * 0.12; z = z * k2 + (r() - 0.5) * 0.16; if (z > 0.3) z += (r() - 0.3) * 0.16; void k; p.setXYZ(i, x, y, z); }
  g = g.toNonIndexed(); g.computeVertexNormals();
  const n = g.attributes.normal as THREE.BufferAttribute, cores: number[] = [];
  for (let f = 0; f < n.count; f += 3) { const ny = n.getY(f), v = 0.88 + r() * 0.24; const c = ny > 0.75 ? [1.32 * v, 1.22 * v, 1.08 * v] : ny < -0.4 ? [0.62, 0.6, 0.62] : [v, v, v]; for (let k = 0; k < 3; k++) cores.push(c[0], c[1], c[2]); }
  g.setAttribute("color", new THREE.Float32BufferAttribute(cores, 3)); return g;
}
/** cristal: prisma hexagonal com ponta */
function geoCristal() {
  const corpo = new THREE.CylinderGeometry(0.07, 0.09, 0.6, 6, 1); corpo.translate(0, 0.3, 0);
  const ponta = new THREE.ConeGeometry(0.07, 0.2, 6, 1); ponta.translate(0, 0.7, 0);
  const pos = [...(corpo.toNonIndexed().attributes.position.array as Float32Array), ...(ponta.toNonIndexed().attributes.position.array as Float32Array)];
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}
let texChao: THREE.CanvasTexture | null = null, texRacha: THREE.CanvasTexture | null = null;
function areiaDoChao() { // areia quente lisa: manchas largas, ondulações de vento, quase sem pontinhos
  if (texChao) return texChao;
  const S = 512, c = document.createElement("canvas"); c.width = c.height = S; const g = c.getContext("2d")!; const r = aleatorio(515);
  g.fillStyle = "#eab184"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 70; i++) { const x = r() * S, y = r() * S, rr = 40 + r() * 110, col = ["#f2c294", "#e3a275", "#efb98a", "#dc9a6e"][Math.floor(r() * 4)]; g.globalAlpha = 0.35;
    for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) { const X = x + dx, Y = y + dy; if (X + rr < 0 || X - rr > S || Y + rr < 0 || Y - rr > S) continue; const gr = g.createRadialGradient(X, Y, 0, X, Y, rr); gr.addColorStop(0, col); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(X - rr, Y - rr, rr * 2, rr * 2); } }
  g.globalAlpha = 0.16; g.strokeStyle = "#c98660"; g.lineWidth = 2;
  for (let i = 0; i < 46; i++) { const y0 = r() * S, a = 6 + r() * 6, f = 0.02 + r() * 0.02, x0 = r() * S, l = 80 + r() * 160; g.beginPath(); for (let x = 0; x <= l; x += 6) { const X = (x0 + x) % S, Y = y0 + Math.sin((x0 + x) * f) * a; if (x === 0 || X < 6) g.moveTo(X, Y); else g.lineTo(X, Y); } g.stroke(); }
  g.globalAlpha = 1;
  texChao = new THREE.CanvasTexture(c); texChao.colorSpace = THREE.SRGBColorSpace; texChao.wrapS = texChao.wrapT = THREE.RepeatWrapping; texChao.anisotropy = 8; return texChao;
}
function barroRachado() { // placa de barro seco: polígonos separados por rachaduras, borda que some
  if (texRacha) return texRacha;
  const S = 512, c = document.createElement("canvas"); c.width = c.height = S; const g = c.getContext("2d")!; const r = aleatorio(616);
  const pts = Array.from({ length: 46 }, () => [r() * S, r() * S]);
  const img = g.createImageData(S, S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let d1 = 1e9, d2 = 1e9; for (const [px, py] of pts) { const d = (x - px) ** 2 + (y - py) ** 2; if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
    const borda = Math.sqrt(d2) - Math.sqrt(d1), racha = borda < 3 ? 1 : borda < 6 ? 0.4 : 0;
    const cx = x / S - 0.5, cy = y / S - 0.5, fade = Math.max(0, 1 - Math.pow(Math.hypot(cx, cy) * 2.1, 3));
    const i = (y * S + x) * 4; img.data[i] = 150; img.data[i + 1] = 80; img.data[i + 2] = 50; img.data[i + 3] = 255 * fade * (0.1 + racha * 0.42);
  }
  g.putImageData(img, 0, 0); texRacha = new THREE.CanvasTexture(c); texRacha.colorSpace = THREE.SRGBColorSpace; return texRacha;
}

export const DesertoCanion: React.FC<{ t: number }> = ({ t }) => {
  const d = useMemo(() => {
    const r = aleatorio(7070);
    const grao = texturaRica("rocha", "#ffffff", [1, 1], 0.7, 256);
    const matRocha = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.93, map: grao.map });
    // ---- paredão: blocos em camadas ao longo do pé, duas fileiras de profundidade
    const variantes = [0, 1, 2].map((k) => geoPedraFacetada(900 + k, 0.62)); const tijolos = [0, 1, 2].map((k) => geoBloco(950 + k));
    const listas: THREE.Matrix4[][] = [[], [], []]; const coresB: THREE.Color[][] = [[], [], []];
    const o = new THREE.Object3D();
    for (let L = 0; L < CAMADAS; L++) {
      const recuo = [0, 0.32, 0.12, 0.45][L] + (L === CAMADAS - 1 ? 0.15 : 0), cor = corRocha[L % corRocha.length];
      for (let fila = 0; fila < 2; fila++) for (let x = -44 + L * 0.37, w = 1; x < 44; x += w * 0.82) {
        w = 0.75 + Math.pow(r(), 1.6) * 1.5; const salta = (r() < 0.25 ? 0.18 + r() * 0.2 : 0) - (r() < 0.2 ? 0.15 : 0);
        const z = zParedao(x), dz = (zParedao(x + 0.1) - z) / 0.1, ang = Math.atan2(-dz, 1);
        const nx = Math.sin(ang), nz = Math.cos(ang); // normal para a frente (para a clareira)
        const tras = recuo + Math.sin(x * 0.37 + L * 1.9) * 0.22 + fila * 0.9 - salta;
        const hh = ALT_CAMADA * (0.78 + r() * 0.36);
        o.position.set(x - nx * tras, 0.25 + L * ALT_CAMADA + ALT_CAMADA * 0.5 + (r() - 0.5) * 0.12, z - nz * tras);
        o.rotation.set((r() - 0.5) * 0.06, ang + (r() - 0.5) * 0.12, (r() - 0.5) * 0.05);
        o.scale.set(w, hh, 0.95 + r() * 0.35); o.updateMatrix();
        const v = Math.floor(r() * 3); listas[v].push(o.matrix.clone()); coresB[v].push(new THREE.Color(cor).multiplyScalar(0.86 + r() * 0.24));
      }
    }
    const blocos = listas.map((l, v) => { const m = new THREE.InstancedMesh(tijolos[v], matRocha, l.length); l.forEach((mt, i) => { m.setMatrixAt(i, mt); m.setColorAt(i, coresB[v][i]); }); m.castShadow = true; m.receiveShadow = true; return m; });
    // ---- platô de areia em cima (forma que segue a borda) e lábio arredondado de areia sobre a borda
    const sh = new THREE.Shape(); const xs: number[] = []; for (let x = -60; x <= 60; x += 0.8) xs.push(x);
    xs.forEach((x, i) => { const z = zParedao(Math.max(-44, Math.min(44, x))) - 0.55; if (i === 0) sh.moveTo(x, -z); else sh.lineTo(x, -z); });
    sh.lineTo(60, 95); sh.lineTo(-60, 95); sh.lineTo(-60, -(zParedao(-44) - 0.55));
    const plato = new THREE.ShapeGeometry(sh, 2); plato.rotateX(-Math.PI / 2);
    const borda = new THREE.CatmullRomCurve3(xs.filter((x) => x >= -44 && x <= 44).map((x) => new THREE.Vector3(x, ALTURA_CANION - 0.02, zParedao(x) - 0.62)));
    const labio = new THREE.TubeGeometry(borda, 220, 0.34, 10, false); labio.scale(1, 0.55, 1); labio.translate(0, ALTURA_CANION * 0.45, 0);
    // areia acumulada no pé (rampa macia que liga o chão ao paredão)
    const pe = new THREE.CatmullRomCurve3(xs.filter((x) => x >= -44 && x <= 44).map((x) => new THREE.Vector3(x, 0, zParedao(x) + 0.25)));
    const rampa = new THREE.TubeGeometry(pe, 220, 0.75, 12, false); rampa.scale(1, 0.38, 1);
    // ---- pináculos de rocha no platô
    const pinac: { x: number; z: number; pecas: { y: number; s: [number, number, number]; g: number }[] }[] = [];
    for (let i = 0; i < 9; i++) { const x = (r() - 0.5) * 50, z = zParedao(x) - 4 - r() * 22; const n = 3 + Math.floor(r() * 3); let y = ALTURA_CANION - 0.2; const pecas = []; for (let k = 0; k < n; k++) { const s = (1 - k / (n + 1)) * (0.55 + r() * 0.3); const h = 0.7 + r() * 0.5; pecas.push({ y: y + h * 0.5, s: [s, h * 0.75, s * (0.8 + r() * 0.3)] as [number, number, number], g: Math.floor(r() * 3) }); y += h * 0.85; } pinac.push({ x, z, pecas }); }
    // ---- pedregulhos, seixos e cristais na clareira
    const livre = (x: number, z: number) => !(Math.abs(x) < 2.4 && z > -3.2 && z < 3.5) && z > zParedao(x) + 0.3;
    const pedras: { x: number; z: number; s: number; g: THREE.BufferGeometry; rot: number }[] = [];
    for (let k = 0; k < 300 && pedras.length < 16; k++) { const x = (r() - 0.5) * 22, z = zParedao(x) + 0.6 + r() * 9; if (!livre(x, z)) continue; pedras.push({ x, z, s: 0.28 + Math.pow(r(), 2) * 0.5, g: geoPedraFacetada(1200 + k, 0.7), rot: r() * 6 }); }
    const seixos = new THREE.InstancedMesh(geoPedraFacetada(77, 0.6, 0), matRocha, 70); let ns = 0;
    for (let k = 0; k < 600 && ns < 70; k++) { const x = (r() - 0.5) * 20, z = zParedao(x) + 0.4 + r() * 11; if (!livre(x, z)) continue; o.position.set(x, 0.02, z); o.rotation.set(r(), r() * 6, r()); o.scale.setScalar(0.05 + r() * 0.09); o.updateMatrix(); seixos.setMatrixAt(ns, o.matrix); seixos.setColorAt(ns, new THREE.Color(corRocha[ns % 4]).multiplyScalar(0.9 + r() * 0.2)); ns++; }
    seixos.count = ns; seixos.castShadow = true;
    const cristais: { x: number; z: number; pontas: { r: [number, number, number]; s: number }[] }[] = [];
    [[-3.6, -3.9], [3.9, -3.3], [5.6, -5.4], [-5.8, -1.6], [2.3, -5.9]].forEach(([x, z]) => { const n = 4 + Math.floor(r() * 4); cristais.push({ x, z: Math.min(z, zParedao(x) + 1.6), pontas: Array.from({ length: n }, () => ({ r: [(r() - 0.5) * 1.1, r() * 6, (r() - 0.5) * 1.1] as [number, number, number], s: 0.55 + r() * 0.75 })) }); });
    // ---- placas de barro rachado
    const rachas = Array.from({ length: 9 }, () => { const x = (r() - 0.5) * 18, z = zParedao(x) + 1.2 + r() * 9; return { x, z, s: 2.2 + r() * 3, rot: r() * 6 }; });
    const matPedra = matRocha.clone(); matPedra.color.set("#b4673b"); matPedra.map = grao.map;
    return { matPedra, matRocha, blocos, plato, labio, rampa, pinac, variantes, pedras, seixos, cristais, cristal: geoCristal(), rachas };
  }, []);
  const areiaRel = texturaRica("areia", "#ffffff", [40, 40], 0.5, 512);
  const chao = areiaDoChao(); chao.repeat.set(14, 14);
  const matAreia = <meshStandardMaterial color={AREIA} roughness={0.95} normalMap={areiaRel.normalMap} normalScale={new THREE.Vector2(0.5, 0.5)} />;
  return <group>
    {/* chão de areia quente (cobre o chão comum na clareira) */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, -6]} receiveShadow><planeGeometry args={[140, 110]} /><meshStandardMaterial color="#e2a985" map={chao} normalMap={areiaRel.normalMap} normalScale={new THREE.Vector2(0.22, 0.22)} roughness={0.95} /></mesh>
    {d.rachas.map((q, i) => <mesh key={"r" + i} rotation={[-Math.PI / 2, 0, q.rot]} position={[q.x, 0.012, q.z]}><planeGeometry args={[q.s, q.s]} /><meshBasicMaterial map={barroRachado()} transparent depthWrite={false} polygonOffset polygonOffsetFactor={-2} /></mesh>)}
    {d.blocos.map((m, i) => <primitive key={"b" + i} object={m} />)}
    <mesh geometry={d.plato} position={[0, ALTURA_CANION, 0]} receiveShadow>{matAreia}</mesh>
    <mesh geometry={d.labio} castShadow receiveShadow>{matAreia}</mesh>
    <mesh geometry={d.rampa} receiveShadow>{matAreia}</mesh>
    {d.pinac.map((p, i) => <group key={"p" + i} position={[p.x, 0, p.z]}>{p.pecas.map((q, k) => <mesh key={k} geometry={d.variantes[q.g]} material={d.matPedra} position={[0, q.y, 0]} scale={q.s} rotation={[0, k * 1.3 + i, 0]} castShadow />)}</group>)}
    {d.pedras.map((p, i) => <mesh key={"s" + i} geometry={p.g} material={d.matPedra} position={[p.x, p.s * 0.35, p.z]} scale={p.s} rotation={[0, p.rot, 0]} castShadow receiveShadow />)}
    <primitive object={d.seixos} />
    {d.cristais.map((c, i) => <group key={"c" + i} position={[c.x, 0, c.z]}>
      <mesh geometry={d.variantes[i % 3]} material={d.matPedra} position={[0, 0.12, 0]} scale={[0.42, 0.5, 0.38]} castShadow receiveShadow />
      {c.pontas.map((p, k) => <mesh key={k} geometry={d.cristal} position={[0, 0.15, 0]} rotation={p.r} scale={p.s} castShadow>
        <meshStandardMaterial color="#8fe9f5" emissive="#3ccbe6" emissiveIntensity={0.35 + Math.sin(t * 2 + i + k) * 0.08} roughness={0.12} metalness={0.05} flatShading />
      </mesh>)}
    </group>)}
  </group>;
};
