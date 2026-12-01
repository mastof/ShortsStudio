// Vegetação cartoon com textura (no estilo das árvores de referência): copa feita de CENTENAS de folhas
// individuais (instanciadas), mais escuras por dentro e claras nas pontas de cima; tronco torcido com casca
// sulcada (textura desenhada), galhos que sobem até os grupos de folhas e um tufo na base. Arbusto de folhas,
// pinheiro cartoon com camadas de agulhas, pedra cartoon e flor de pétalas.
import React, { useMemo } from "react";
import * as THREE from "three";
import { aleatorio } from "./tempo";
import { RES, type Nivel } from "./lod";
import { materialFolhagem, comCentros, florzinha, matFlor } from "./folhagem";
import { texturaRica } from "./texturas";

// ---------------------------------------------------------------- texturas desenhadas
const tex = new Map<string, THREE.Texture>();
export function casca(cor = "#7a4f30") {
  if (tex.has("casca" + cor)) return tex.get("casca" + cor)!;
  const c = document.createElement("canvas"); c.width = 128; c.height = 256; const g = c.getContext("2d")!; const r = aleatorio(19);
  const base = new THREE.Color(cor); g.fillStyle = cor; g.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 26; i++) { // sulcos verticais ondulados
    const x0 = r() * 128, w = 3 + r() * 6; g.strokeStyle = base.clone().multiplyScalar(0.62 + r() * 0.12).getStyle(); g.lineWidth = w; g.lineCap = "round";
    g.beginPath(); g.moveTo(x0, 0); for (let y = 0; y <= 256; y += 16) g.lineTo(x0 + Math.sin(y * 0.03 + i) * 6, y); g.stroke();
    g.strokeStyle = base.clone().multiplyScalar(1.18).getStyle(); g.lineWidth = 1.5; g.beginPath(); g.moveTo(x0 + w * 0.6, 0); for (let y = 0; y <= 256; y += 16) g.lineTo(x0 + w * 0.6 + Math.sin(y * 0.03 + i) * 6, y); g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 1.5);
  tex.set("casca" + cor, t); return t;
}
/** Chão pintado: manchas de tons, pinceladas de grama e pontinhos (sem cara de azulejo). */
export function chaoPintado(cor: string, cor2: string, tipo: "grama" | "areia" | "pedra" | "neve" = "grama") {
  const k = `chao|${cor}|${cor2}|${tipo}`; if (tex.has(k)) return tex.get(k)!;
  const c = document.createElement("canvas"); c.width = c.height = 512; const g = c.getContext("2d")!; const r = aleatorio(cor.length + tipo.length * 3);
  g.fillStyle = cor; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 90; i++) { const x = r() * 512, y = r() * 512, rr = 30 + r() * 90; const col = new THREE.Color(r() > 0.5 ? cor2 : cor).multiplyScalar(0.88 + r() * 0.22); g.globalAlpha = 0.55;
    for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) { const X = x + dx, Y = y + dy; if (X + rr < 0 || X - rr > 512 || Y + rr < 0 || Y - rr > 512) continue; const gr = g.createRadialGradient(X, Y, 0, X, Y, rr); gr.addColorStop(0, col.getStyle()); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(X - rr, Y - rr, rr * 2, rr * 2); } }
  g.globalAlpha = 1;
  if (tipo === "grama") for (let i = 0; i < 2600; i++) { const x = r() * 512, y = r() * 512, h = 5 + r() * 9; g.strokeStyle = new THREE.Color(r() > 0.5 ? cor2 : cor).multiplyScalar(0.75 + r() * 0.5).getStyle(); g.lineWidth = 1.6; const qx = (r() - 0.5) * 4, px = (r() - 0.5) * 6; for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) { const X = x + dx, Y = y + dy; if (X < -10 || X > 522 || Y < -10 || Y > 530) continue; g.beginPath(); g.moveTo(X, Y); g.quadraticCurveTo(X + qx, Y - h * 0.6, X + px, Y - h); g.stroke(); } }
  if (tipo === "areia" || tipo === "pedra" || tipo === "neve") for (let i = 0; i < 3000; i++) { g.fillStyle = new THREE.Color(cor).multiplyScalar(0.82 + r() * 0.36).getStyle(); g.fillRect(r() * 512, r() * 512, 2, 2); }
  if (tipo === "pedra") for (let i = 0; i < 40; i++) { g.strokeStyle = "rgba(0,0,0,.12)"; g.lineWidth = 2; g.beginPath(); const x = r() * 512, y = r() * 512; g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 60, y + (r() - 0.5) * 30); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  tex.set(k, t); return t;
}

// ---------------------------------------------------------------- folha
let geoFolha: THREE.BufferGeometry | null = null;
export function folha() {
  if (geoFolha) return geoFolha;
  const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(0.1, 0.05, 0.1, 0.16, 0, 0.26); s.bezierCurveTo(-0.1, 0.16, -0.1, 0.05, 0, 0);
  const g = new THREE.ShapeGeometry(s, 6);
  const p = g.attributes.position as THREE.BufferAttribute; const cores: number[] = [];
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, y * y * 0.9 - Math.abs(x) * 0.25); const k = 0.72 + y * 1.2 - Math.abs(x) * 0.8; cores.push(k, k, k); } // curva e nervura central mais clara
  g.setAttribute("color", new THREE.Float32BufferAttribute(cores, 3)); g.computeVertexNormals();
  geoFolha = g; return g;
}
const matFolha = materialFolhagem();

/** Copa de folhas: grupos esféricos cheios de folhas viradas para fora; dentro, uma bola escura tapa os vãos. */
function copaDeFolhas(grupos: { c: THREE.Vector3; r: number }[], cor: string, semente: number, porGrupo = 70, tamFolha = 1) {
  const r = aleatorio(semente * 13 + 5); const n = grupos.length * porGrupo;
  const inst = new THREE.InstancedMesh(folha().clone(), matFolha, n); const centros: number[] = [];
  const o = new THREE.Object3D(), up = new THREE.Vector3(0, 0, 1), d = new THREE.Vector3(), cc = new THREE.Color(), base = new THREE.Color(cor);
  let i = 0;
  for (const gr of grupos) for (let k = 0; k < porGrupo; k++) {
    d.set(r() - 0.5, r() - 0.25, r() - 0.5).normalize(); centros.push(gr.c.x, gr.c.y, gr.c.z);
    o.position.copy(gr.c).addScaledVector(d, gr.r * (0.78 + r() * 0.3));
    o.quaternion.setFromUnitVectors(up, d); o.rotateZ(r() * Math.PI * 2); o.rotateX(0.5 + r() * 0.5);
    o.scale.setScalar((1.6 + r() * 0.9) * tamFolha); o.updateMatrix(); inst.setMatrixAt(i, o.matrix);
    const luz = 0.72 + Math.max(0, d.y) * 0.45 + (gr.c.y - 1.5) * 0.06 + (r() - 0.5) * 0.18; // em cima e por fora: mais claro
    inst.setColorAt(i, cc.copy(base).multiplyScalar(luz)); i++;
  }
  inst.castShadow = true; inst.receiveShadow = true;
  return comCentros(inst, centros);
}

void copaDeFolhas;
/** Tubo que afina (tronco e galhos): anéis ao longo de uma curva, raio de r0 (base) a r1 (ponta), com UV para a casca. */
export function tuboAfinado(curva: THREE.Curve<THREE.Vector3>, r0: number, r1: number, segs = 14, lados = 10) {
  const quadros = curva.computeFrenetFrames(segs, false); const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const comp = curva.getLength();
  for (let i = 0; i <= segs; i++) {
    const t = i / segs, p = curva.getPointAt(t), N = quadros.normals[i], B = quadros.binormals[i];
    const r = r0 + (r1 - r0) * Math.pow(t, 0.8) + (i === 0 ? r0 * 0.25 : 0); // base um pouco mais larga (encontro com o chão)
    for (let j = 0; j <= lados; j++) {
      const a = (j / lados) * Math.PI * 2, rr = r * (1 + Math.sin(a * 3 + t * 5) * 0.06); // seção levemente irregular
      pos.push(p.x + (Math.cos(a) * N.x + Math.sin(a) * B.x) * rr, p.y + (Math.cos(a) * N.y + Math.sin(a) * B.y) * rr, p.z + (Math.cos(a) * N.z + Math.sin(a) * B.z) * rr);
      uv.push(j / lados * 2, t * comp * 1.2);
    }
  }
  for (let i = 0; i < segs; i++) for (let j = 0; j < lados; j++) { const a = i * (lados + 1) + j, b = a + lados + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

/** Tufo de folhas em domo achatado (embaixo reto, em cima arredondado): folhas na casca do domo viradas para fora,
 *  claras e amareladas em cima, escuras embaixo e por dentro. */
export function copaTufos(tufos: { c: THREE.Vector3; r: number }[], cor: string, semente: number, porTufo: number, tamFolha: number) {
  const r = aleatorio(semente * 19 + 7); const n = tufos.length * porTufo;
  const inst = new THREE.InstancedMesh(folha().clone(), matFolha, n); const centros: number[] = [];
  const o = new THREE.Object3D(), up = new THREE.Vector3(0, 0, 1), d = new THREE.Vector3(), cc = new THREE.Color(), base = new THREE.Color(cor), sol = new THREE.Color("#d9ef7a");
  let i = 0;
  for (const tf of tufos) for (let k = 0; k < porTufo; k++) {
    centros.push(tf.c.x, tf.c.y - tf.r * 0.25, tf.c.z); // centro um pouco abaixo: a copa fica com cara de domo
    // direção na metade de cima de um elipsoide (y achatado); poucas folhas embaixo
    d.set(r() - 0.5, Math.pow(r(), 0.7) * 0.9 - 0.18, r() - 0.5).normalize();
    const camada = k % 3 === 0 ? 0.35 + r() * 0.35 : 0.72 + Math.pow(r(), 0.45) * 0.34; // 1/3 das folhas enchem o miolo
    o.position.set(tf.c.x + d.x * tf.r * camada, tf.c.y + d.y * tf.r * 0.62 * camada, tf.c.z + d.z * tf.r * camada);
    const normal = new THREE.Vector3(d.x, d.y * 1.6, d.z).normalize();
    o.quaternion.setFromUnitVectors(up, normal); o.rotateZ(r() * Math.PI * 2); o.rotateX(0.25 + r() * 0.55);
    o.scale.setScalar((0.9 + r() * 0.55) * tamFolha); o.updateMatrix(); inst.setMatrixAt(i, o.matrix);
    const cima = Math.max(0, normal.y), dentro = Math.max(0, (camada - 0.35) / 0.71);
    cc.copy(base).multiplyScalar(0.5 + dentro * 0.32 + cima * 0.28).lerp(sol, cima * cima * 0.32 * (0.6 + r() * 0.4));
    inst.setColorAt(i, cc); i++;
  }
  inst.castShadow = true; inst.receiveShadow = true;
  return comCentros(inst, centros);
}

/** Árvore estilizada: tronco de feixes entrelaçados em espiral, base larga com raízes e montinho de grama com
 *  pedras, galhos grossos e tortos saindo para os lados, copa em vários tufos achatados, hera subindo pelo tronco. */
const cacheArv = new Map<string, any>();
export const ArvoreFolhas: React.FC<{ cor?: string; semente?: number; detalhe?: number }> = ({ cor = "#6cbf3c", semente = 1, detalhe = 1 }) => {
  // detalhe 0 (perto): tubos lisos e muitas folhas pequenas; 1 (meio); 2 (longe): poucas folhas grandes, sem hera/pedras/raízes
  const L = detalhe === 0 ? { seg: 1.5, lad: 1.35, folhas: 430, tam: 0.78, hera: 64 } : detalhe === 1 ? { seg: 0.7, lad: 0.8, folhas: 190, tam: 1.08, hera: 24 } : { seg: 0.4, lad: 0.6, folhas: 75, tam: 1.6, hera: 0 };
  const sg = (n: number) => Math.max(3, Math.round(n * L.seg)), ld = (n: number) => Math.max(4, Math.round(n * L.lad));
  const d = useMemo(() => {
    const ck = cor + "|" + semente + "|" + detalhe; if (cacheArv.has(ck)) return cacheArv.get(ck);
    const r = aleatorio(semente * 3 + 11);
    const alt = 1.45 + r() * 0.45, giro = (1 + r() * 0.8) * (r() < 0.5 ? -1 : 1), s1 = (r() - 0.5) * 0.7, s2 = (r() - 0.5) * 0.5;
    const eixo = (t: number) => new THREE.Vector3(Math.sin(t * Math.PI) * s1 + t * s2 * 0.6, t * alt, Math.sin(t * Math.PI * 1.3) * s2 * 0.5);
    // feixes do tronco: 3 a 4 tubos girando em volta do eixo, bem abertos na base (viram raízes)
    const nF = 3 + Math.floor(r() * 2); const feixes: THREE.BufferGeometry[] = [];
    for (let f = 0; f < nF; f++) {
      const a0 = (f / nF) * Math.PI * 2 + r() * 0.4; const pts: THREE.Vector3[] = [];
      for (let k = 0; k <= 9; k++) { const t = k / 9, raio = 0.13 * (1 - t * 0.45) + Math.max(0, 0.18 - t) * 1.8, a = a0 + t * giro * Math.PI * 2; const e = eixo(t); pts.push(new THREE.Vector3(e.x + Math.cos(a) * raio, Math.max(-0.05, e.y - (t === 0 ? 0.08 : 0)), e.z + Math.sin(a) * raio)); }
      if (detalhe < 2) feixes.push(tuboAfinado(new THREE.CatmullRomCurve3(pts), 0.13, 0.075, sg(22), ld(9)));
    }
    const miolo = tuboAfinado(new THREE.CatmullRomCurve3([0, 0.25, 0.5, 0.75, 1].map((t) => eixo(t))), detalhe < 2 ? 0.2 : 0.27, detalhe < 2 ? 0.12 : 0.15, sg(16), ld(10));
    // raízes
    const raizes = Array.from({ length: detalhe < 2 ? 5 : 0 }, (_, i) => { const a = (i / 5) * Math.PI * 2 + r() * 0.5, l = 0.45 + r() * 0.3; return tuboAfinado(new THREE.CatmullRomCurve3([new THREE.Vector3(Math.cos(a) * 0.1, 0.32, Math.sin(a) * 0.1), new THREE.Vector3(Math.cos(a) * 0.3, 0.1, Math.sin(a) * 0.3), new THREE.Vector3(Math.cos(a) * l, -0.04, Math.sin(a) * l)]), 0.1, 0.03, sg(8), ld(7)); });
    // galhos grossos e tortos saindo do alto para os lados, cada um terminando num tufo
    const topo = eixo(1); const nG = 3 + Math.floor(r() * 2); const galhos: THREE.BufferGeometry[] = []; const tufos: { c: THREE.Vector3; r: number }[] = [];
    for (let g = 0; g < nG; g++) {
      const a = (g / nG) * Math.PI * 2 + r() * 0.8, sai = 0.8 + r() * 0.55, sobe = 0.35 + r() * 0.45, y0 = alt * (0.72 + r() * 0.22);
      const ini = eixo(y0 / alt), meio = new THREE.Vector3(ini.x + Math.cos(a) * sai * 0.5, y0 + sobe * 0.25 + (r() - 0.5) * 0.15, ini.z + Math.sin(a) * sai * 0.45);
      const fim = new THREE.Vector3(ini.x + Math.cos(a) * sai, y0 + sobe, ini.z + Math.sin(a) * sai * 0.9);
      galhos.push(tuboAfinado(new THREE.CatmullRomCurve3([ini, meio, fim]), 0.09, 0.035, sg(12), ld(8)));
      tufos.push({ c: fim.clone().add(new THREE.Vector3(0, 0.18, 0)), r: 0.62 + r() * 0.2 });
      if (r() < 0.75) { const g2 = new THREE.Vector3(meio.x + Math.cos(a + 1.1) * 0.4, meio.y + 0.35, meio.z + Math.sin(a + 1.1) * 0.35); galhos.push(tuboAfinado(new THREE.CatmullRomCurve3([meio, meio.clone().lerp(g2, 0.5).add(new THREE.Vector3(0, 0.05, 0)), g2]), 0.045, 0.02, sg(7), ld(6))); tufos.push({ c: g2.clone().add(new THREE.Vector3(0, 0.12, 0)), r: 0.42 + r() * 0.14 }); }
    }
    tufos.push({ c: topo.clone().add(new THREE.Vector3(0, 0.55, 0)), r: 0.78 });
    // hera subindo pelo tronco: folhinhas numa espiral
    const hera: THREE.Vector3[] = [], heraC: number[] = []; const aH = r() * 6;
    for (let k = 0; k < L.hera; k++) { const t = 0.08 + (k / L.hera) * 0.65, e = eixo(t), a = aH + t * 9; hera.push(new THREE.Vector3(e.x + Math.cos(a) * 0.24, e.y, e.z + Math.sin(a) * 0.24)); heraC.push(e.x, e.y, e.z); }
    const heraInst = comCentros(new THREE.InstancedMesh(folha().clone(), matFolha, Math.max(1, hera.length)), heraC); heraInst.count = hera.length; const o = new THREE.Object3D(); const cH = new THREE.Color();
    hera.forEach((p, k) => { o.position.copy(p); o.lookAt(p.clone().multiplyScalar(2).setY(p.y)); o.rotateZ(r() * 6); o.scale.setScalar(0.55 + r() * 0.3); o.updateMatrix(); heraInst.setMatrixAt(k, o.matrix); heraInst.setColorAt(k, cH.set("#3f8f2e").multiplyScalar(0.8 + r() * 0.35)); });
    heraInst.castShadow = true;
    const pedras = Array.from({ length: detalhe === 0 ? 5 : detalhe === 1 ? 3 : 0 }, (_, i) => { const a = (i / 4) * Math.PI * 2 + r(); return { p: [Math.cos(a) * (0.55 + r() * 0.2), 0.02, Math.sin(a) * (0.5 + r() * 0.2)] as [number, number, number], s: 0.35 + r() * 0.3, sem: semente * 7 + i }; });
    const copa = copaTufos(tufos, cor, semente, L.folhas, L.tam); if (detalhe === 2) { copa.castShadow = true; copa.receiveShadow = false; }
    const res = { feixes, miolo, raizes, galhos, tufos, copa, heraInst, pedras }; cacheArv.set(ck, res); return res;
  }, [cor, semente, detalhe]);
  const casca = texturaRica("casca", "#a3805e", [1, 1], 2.4, RES[(detalhe as Nivel)] ?? 256);
  const mat = <meshStandardMaterial {...casca} roughness={0.9} normalScale={new THREE.Vector2(1.6, 1.6)} />;
  return <group>
    <mesh geometry={d.miolo} castShadow receiveShadow>{mat}</mesh>
    {[...d.feixes, ...d.raizes, ...d.galhos].map((g, i) => <mesh key={i} geometry={g} castShadow receiveShadow>{mat}</mesh>)}
    {/* volume escuro dentro de cada tufo (achatado), só para não ver o céu pelos vãos */}
    <primitive object={d.copa} />
    <primitive object={d.heraInst} />
    {/* montinho de grama com pedras na base */}
    {detalhe < 2 && <mesh position={[0, 0.02, 0]} scale={[0.95, 0.14, 0.85]} receiveShadow><sphereGeometry args={[1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial {...texturaRica("grama", "#5fae44", [3, 3], 1.6, RES[(detalhe as Nivel)] ?? 256)} roughness={0.95} /></mesh>}
    {d.pedras.map((q: { p: [number, number, number]; s: number; sem: number }, i: number) => <group key={"p" + i} position={q.p} scale={q.s}><PedraCartoon cor="#a8a3ae" semente={q.sem} musgo={i % 2 === 0} /></group>)}
  </group>;
};

const cacheMoita = new Map<string, any>();
let texSombraMoita: THREE.CanvasTexture | null = null;
function sombraMacia() { // mancha escura de contato com o chão, de borda macia
  if (texSombraMoita) return texSombraMoita;
  const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d")!; const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, "rgba(20,30,10,0.75)"); gr.addColorStop(0.55, "rgba(20,30,10,0.35)"); gr.addColorStop(1, "rgba(20,30,10,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  texSombraMoita = new THREE.CanvasTexture(c); return texSombraMoita;
}
/** Moita: um domo de 4 a 7 tufos que se sobrepõem (mais alto no meio, mais baixo e largo nas bordas), folhas
 *  com a luz macia da copa e tremendo no vento, raminhos aparecendo embaixo, sombra de contato no chão e
 *  florzinhas viradas para fora quando é época. Detalhe por distância (0 perto, 1 meio, 2 longe). */
export const ArbustoFolhas: React.FC<{ cor: string; semente: number; flor?: string; detalhe?: number }> = ({ cor, semente, flor, detalhe = 1 }) => {
  const d = useMemo(() => {
    const ck = cor + "|" + semente + "|" + flor + "|" + detalhe; if (cacheMoita.has(ck)) return cacheMoita.get(ck);
    const r = aleatorio(semente * 5 + 3); const nT = 4 + Math.floor(r() * 4), larg = 0.45 + r() * 0.2;
    const tufos: { c: THREE.Vector3; r: number }[] = [];
    for (let i = 0; i < nT; i++) { const a = (i / nT) * Math.PI * 2 + r() * 0.6, rr = larg * (0.55 + r() * 0.35); tufos.push({ c: new THREE.Vector3(Math.cos(a) * rr, 0.2 + r() * 0.1, Math.sin(a) * rr * 0.75), r: 0.26 + r() * 0.1 }); }
    tufos.push({ c: new THREE.Vector3((r() - 0.5) * 0.15, 0.38 + r() * 0.12, (r() - 0.5) * 0.1), r: 0.36 + r() * 0.08 });
    const L = detalhe === 0 ? { f: 190, t: 0.5 } : detalhe === 1 ? { f: 95, t: 0.66 } : { f: 38, t: 1.0 };
    const copa = copaTufos(tufos, cor, semente + 40, L.f, L.t);
    const ramos = detalhe === 0 ? Array.from({ length: 6 }, () => { const a = r() * Math.PI * 2, l = larg * (0.4 + r() * 0.5); return tuboAfinado(new THREE.CatmullRomCurve3([new THREE.Vector3(0, -0.02, 0), new THREE.Vector3(Math.cos(a) * l * 0.4, 0.1, Math.sin(a) * l * 0.4), new THREE.Vector3(Math.cos(a) * l, 0.22 + r() * 0.1, Math.sin(a) * l * 0.8)]), 0.025, 0.008, 6, 5); }) : [];
    let flores: THREE.InstancedMesh | null = null;
    if (flor && detalhe < 2) {
      const n = detalhe === 0 ? 18 : 10; flores = new THREE.InstancedMesh(florzinha(), matFlor, n);
      const o = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3(), c = new THREE.Color();
      for (let i = 0; i < n; i++) {
        const tf = tufos[Math.floor(r() * tufos.length)]; dir.set(r() - 0.5, 0.35 + r() * 0.8, r() - 0.5).normalize();
        o.position.set(tf.c.x + dir.x * tf.r * 1.02, tf.c.y + dir.y * tf.r * 0.68, tf.c.z + dir.z * tf.r * 1.02);
        o.quaternion.setFromUnitVectors(up, dir); o.scale.setScalar(0.8 + r() * 0.5); o.updateMatrix(); flores.setMatrixAt(i, o.matrix);
        flores.setColorAt(i, c.set(flor).lerp(new THREE.Color("#ffffff"), r() * 0.35));
      }
    }
    const res = { copa, ramos, flores, larg }; cacheMoita.set(ck, res); return res;
  }, [cor, semente, flor, detalhe]);
  const casca = texturaRica("casca", "#7d5f45", [1, 1], 1.6, 96);
  return <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]} scale={[d.larg * 2.9, d.larg * 2.3, 1]}><planeGeometry args={[1, 1]} /><meshBasicMaterial map={sombraMacia()} transparent depthWrite={false} /></mesh>
    {d.ramos.map((g: THREE.BufferGeometry, i: number) => <mesh key={i} geometry={g}><meshStandardMaterial {...casca} roughness={0.9} /></mesh>)}
    <primitive object={d.copa} />
    {d.flores && <primitive object={d.flores} />}
  </group>;
};

/** Pinheiro cartoon: camadas de "saias" de agulhas com borda irregular e textura riscada. */
export const PinheiroCartoon: React.FC<{ cor?: string; semente?: number; neve?: boolean; detalhe?: number }> = ({ cor = "#2f7d4a", semente = 1, neve, detalhe = 1 }) => {
  const lados = detalhe === 0 ? 64 : detalhe === 1 ? 36 : 18, anel = detalhe === 0 ? 5 : detalhe === 1 ? 3 : 1;
  const d = useMemo(() => {
    const r = aleatorio(semente * 9 + 1); const n = 7;
    const base = new THREE.Color(cor), claro = base.clone().lerp(new THREE.Color("#a6d86a"), 0.35), escuro = base.clone().multiplyScalar(0.45);
    // camadas fechadas com borda em dentes fundos e caída; cor escura embaixo, clara nas pontas de cima
    const camadas = Array.from({ length: n }, (_, i) => {
      const raio = 1.05 - i * 0.13, alt = 0.62 - i * 0.03;
      const g = new THREE.ConeGeometry(raio, alt, lados, anel, false); const p = g.attributes.position as THREE.BufferAttribute; const cores: number[] = []; const c = new THREE.Color();
      const fase = r() * 6;
      for (let k = 0; k < p.count; k++) {
        const y = p.getY(k), x = p.getX(k), z = p.getZ(k), a = Math.atan2(z, x), rr = Math.hypot(x, z), kk = (y + alt / 2) / alt;
        if (y < -alt * 0.3 && rr > 0.01) { const dente = Math.pow(Math.abs(Math.sin(a * 9 + fase)), 0.6); const f = 0.86 + dente * 0.24; p.setX(k, x * f); p.setZ(k, z * f); p.setY(k, y - dente * 0.12 - 0.04); }
        const embaixo = y < -alt * 0.45 && rr < raio * 0.9; // tampa de baixo: escura
        c.copy(embaixo ? escuro : base).lerp(claro, embaixo ? 0 : Math.max(0, kk - 0.2) * 0.8).multiplyScalar(0.92 + r() * 0.16);
        cores.push(c.r, c.g, c.b);
      }
      g.setAttribute("color", new THREE.Float32BufferAttribute(cores, 3)); g.computeVertexNormals(); return { g, raio, alt };
    });
    return { camadas, alt: 0.8 + r() * 0.3 };
  }, [cor, semente, lados, anel]);
  const agulhas = useMemo(() => { const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d")!; const r = aleatorio(semente); g.fillStyle = "#ffffff"; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 700; i++) { g.strokeStyle = `rgba(0,0,0,${0.06 + r() * 0.14})`; g.lineWidth = 1.4; const x = r() * 128, y = r() * 128; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 3, y + 5 + r() * 6); g.stroke(); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 1); return t; }, [semente]);
  return <group>
    <mesh position={[0, 0.5 * d.alt, 0]} castShadow><cylinderGeometry args={[0.09, 0.17, d.alt + 0.4, 8]} /><meshStandardMaterial {...texturaRica("casca", "#8d6a4f", [1, 1], 2, RES[(detalhe as Nivel)] ?? 256)} roughness={0.9} /></mesh>
    {d.camadas.map((c, i) => <group key={i} position={[0, d.alt + 0.2 + i * 0.36, 0]} rotation={[0, i * 0.7, 0]}>
      <mesh geometry={c.g} castShadow receiveShadow><meshStandardMaterial vertexColors map={agulhas} roughness={0.85} /></mesh>
      {neve && <mesh position={[0, c.alt * 0.12, 0]} scale={[0.7, 0.55, 0.7]}><coneGeometry args={[c.raio, c.alt, 18]} /><meshStandardMaterial color="#ffffff" roughness={0.7} /></mesh>}
    </group>)}
  </group>;
};

/** Pedra cartoon: pedra arredondada facetada de leve, com textura de pedra e musgo no topo. */
export const PedraCartoon: React.FC<{ cor?: string; semente?: number; musgo?: boolean }> = ({ cor = "#9a96a3", semente = 1, musgo = true }) => {
  const g = useMemo(() => { const r = aleatorio(semente + 5); const g = new THREE.IcosahedronGeometry(0.5, 2); const p = g.attributes.position as THREE.BufferAttribute; const m = new Map<string, number>(); const v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = v.toArray().map((x) => x.toFixed(3)).join(); if (!m.has(k)) m.set(k, 0.85 + r() * 0.3); v.multiplyScalar(m.get(k)!); p.setXYZ(i, v.x, v.y * 0.7, v.z); } g.computeVertexNormals(); return g; }, [semente]);
  return <group>
    <mesh geometry={g} position={[0, 0.25, 0]} castShadow receiveShadow><meshStandardMaterial {...texturaRica("rocha", cor, [1.5, 1.5])} roughness={0.95} /></mesh>
    {musgo && <mesh position={[0.05, 0.5, 0]} scale={[0.38, 0.1, 0.32]}><sphereGeometry args={[1, 12, 8]} /><meshStandardMaterial map={chaoPintado("#5fa64d", "#4c8f3e", "grama")} roughness={0.9} /></mesh>}
  </group>;
};

/** Flor cartoon de pétalas. */
export const FlorCartoon: React.FC<{ cor: string; t: number; x: number }> = ({ cor, t, x }) => (
  <group rotation={[0, x, Math.sin(t * 2 + x * 3) * 0.08]}>
    <mesh position={[0, 0.14, 0]}><cylinderGeometry args={[0.008, 0.012, 0.28, 5]} /><meshStandardMaterial color="#4e8f3a" /></mesh>
    <mesh position={[0.04, 0.08, 0]} rotation={[0, 0, -0.8]} scale={[0.5, 1, 0.2]}><sphereGeometry args={[0.05, 8, 6]} /><meshStandardMaterial color="#5cbf3c" /></mesh>
    {Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2; return <mesh key={i} position={[Math.cos(a) * 0.045, 0.29, Math.sin(a) * 0.045]} rotation={[0, -a, 0.3]} scale={[1, 0.3, 0.6]}><sphereGeometry args={[0.04, 8, 6]} /><meshStandardMaterial color={cor} roughness={0.55} /></mesh>; })}
    <mesh position={[0, 0.3, 0]}><sphereGeometry args={[0.028, 8, 6]} /><meshStandardMaterial color="#ffd23f" roughness={0.5} /></mesh>
  </group>
);
