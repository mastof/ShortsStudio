// Terreno cartoon liso: em vez de degraus de bloco, uma malha contínua de morros (mesma forma do terreno de
// blocos, sem arredondar) com chão pintado; pedra nas encostas íngremes, neve nos picos, areia no deserto e na
// praia. Floresta de copas redondas cobrindo as encostas de trás e montanhas lisas no horizonte (no deserto,
// mesas de rocha em camadas). A frente, o caminho, o lago e as clareiras ficam planos com transição suave.
import React, { useMemo } from "react";
import * as THREE from "three";
import { aleatorio } from "./tempo";
import { chaoPintado, copaTufos } from "./arvoreCartoon";
import { texturaRica } from "./texturas";
import { AMP, EXTRA, INICIO, LAGO, PASSO, caminhoX, temCaminho, type Clareira } from "./terrenoBlocos";

const passo = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Altura contínua do chão em (x, z), sem degraus, com transições suaves nas áreas planas. */
export function alturaLisa(lugar: string, x: number, z: number, clareiras: Clareira[] = []): number {
  const amp = AMP[lugar] ?? 0, ini = INICIO[lugar] ?? -14, s = lugar.length * 1.7;
  let m = passo(-4.5, -6.5, z); // frente plana
  const lago = LAGO[lugar]; if (lago) m *= passo(2.4, 3.8, Math.hypot(x - lago[0], z - lago[1]));
  if (temCaminho(lugar) && z > -27) m *= passo(1.0, 2.2, Math.abs(x - caminhoX(z)));
  for (const [ax, az, r] of clareiras) m *= passo(r * 0.9, r + 1.5, Math.hypot(x - ax, z - az));
  if (m <= 0) return 0;
  let niveis = 0;
  if (amp && lugar !== "praia") {
    const n = Math.sin(x * 0.42 + s) * 0.9 + Math.cos(z * 0.37 + s * 2) * 0.8 + Math.sin((x - z) * 0.23 + s) * 0.7 + 1.2;
    const plano = Math.max(0, -4.5 - z) + Math.max(0, Math.abs(x) - 6) * 0.6;
    niveis += (Math.max(0, Math.min(3, n)) / 3) * amp * Math.min(1, plano / 2.5);
  }
  const longe = Math.max(0, Math.min(1, (ini - z) / 18));
  if (longe > 0) {
    // deformação do domínio: torce as coordenadas antes de medir o relevo (formas orgânicas, não ondas regulares)
    const wx = x + Math.sin(z * 0.11 + s) * 4.5, wz = z + Math.cos(x * 0.09 + s * 0.6) * 4.5;
    const g = 0.5 + 0.5 * Math.sin(wx * 0.13 + s) * Math.cos(wz * 0.1 + s * 1.3); // base: morros largos
    const mm = 0.5 + 0.5 * Math.sin(wx * 0.31 - wz * 0.21 + s * 0.7);
    // cristas (ridged): 1 - |ruído|, ao quadrado; multiplicadas pela base → só sobem onde o terreno já é alto
    const cr = (f: number, o: number) => { const v = 1 - Math.abs(Math.sin(wx * f + o) * Math.cos(wz * f * 0.83 + o * 1.7)); return v * v; };
    const crista = cr(0.21, s) * 0.65 + cr(0.43, s * 2.1) * 0.35;
    niveis += (Math.pow(g, 1.2) * (0.7 + mm * 0.6) + crista * g * 0.9) * (EXTRA[lugar] ?? 8) * longe;
  }
  return niveis * PASSO * m;
}

const CORES: Record<string, { grama: string; grama2: string; pedra: string; neve: number }> = {
  deserto: { grama: "#e9c27c", grama2: "#dcae63", pedra: "#c9794a", neve: 99 },
  praia: { grama: "#7cc45a", grama2: "#5fae4a", pedra: "#a89f94", neve: 99 },
  espaco: { grama: "#8c86a8", grama2: "#78729a", pedra: "#5e5880", neve: 99 },
  montanha: { grama: "#7cbf5a", grama2: "#69ab4c", pedra: "#8e8a84", neve: 3.2 },
};

export const TerrenoLiso: React.FC<{ lugar: string; neve: boolean; clareiras: Clareira[] }> = ({ lugar, neve, clareiras }) => {
  const malha = useMemo(() => {
    const W = 76, Dp = 62, g = new THREE.PlaneGeometry(W, Dp, 190, 150); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position as THREE.BufferAttribute; const uvs = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { // remapeia a grade: linhas juntas na frente, espaçadas no fundo; colunas juntas no centro
      const sx = p.getX(i) / (W / 2), u = (Dp / 2 - p.getZ(i)) / Dp;
      const x = sx * (0.45 + 0.55 * Math.abs(sx)) * (W / 2), z = Dp / 2 - (0.35 * u + 0.65 * u * u) * Dp;
      p.setX(i, x); p.setZ(i, z); uvs.setXY(i, x / W + 0.5, z / Dp + 0.5);
    }
    g.translate(0, 0, -23);
    for (let i = 0; i < p.count; i++) p.setY(i, alturaLisa(lugar, p.getX(i), p.getZ(i), clareiras) - 0.03); // o plano fica sob o chão; só os morros aparecem
    g.computeVertexNormals();
    const nrm = g.attributes.normal as THREE.BufferAttribute; const cores: number[] = []; const c = new THREE.Color(), pedra = new THREE.Color(), branco = new THREE.Color("#f4f8fc");
    const k = CORES[lugar] || { grama: "#7cc45a", grama2: "#69b04c", pedra: "#8e8a84", neve: 5.5 };
    const r = aleatorio(lugar.length + 3);
    const sx = 0.42, sz = 0.6, tanSol = 0.55; // direção horizontal do sol (normalizada) e inclinação dos raios
    const arv = plantioFloresta(lugar, neve, clareiras);
    const H = (x: number, z: number) => alturaLisa(lugar, x, z, clareiras);
    for (let i = 0; i < p.count; i++) {
      const h = p.getY(i), inc = 1 - nrm.getY(i);
      const vx = p.getX(i), vz = p.getZ(i);
      let ocl = 0; if (h > 0.02) for (let d = 1.2; d <= 9; d += 1.2) ocl = Math.max(ocl, H(vx + sx * d, vz + sz * d) - (h + 0.03 + tanSol * d));
      const media = (H(vx + 2, vz) + H(vx - 2, vz) + H(vx, vz + 2) + H(vx, vz - 2)) / 4;
      let sombra = 1 - passo(0, 1.6, ocl) * 0.42; // lado sem sol
      sombra *= 1 - Math.max(0, Math.min(0.22, (media - h) * 0.35)); // baixadas
      for (const a of arv) { const dx = vx - (a.x - sx * 0.8), dz = vz - (a.z - sz * 0.8); const d2 = dx * dx + dz * dz; if (d2 < 2.6 * a.s * a.s) sombra *= 0.72 + 0.28 * (d2 / (2.6 * a.s * a.s)); }
      c.set(neve && lugar !== "deserto" ? "#f4f8fc" : k.grama).lerp(new THREE.Color(k.grama2), r() * 0.5);
      pedra.set(k.pedra).multiplyScalar(0.9 + r() * 0.2);
      c.lerp(pedra, passo(0.18, 0.4, inc)); // encosta íngreme vira pedra
      if (h > k.neve) c.lerp(branco, passo(k.neve, k.neve + 0.8, h)); // pico nevado
      c.multiplyScalar(sombra);
      cores.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(cores, 3));
    const tex = chaoPintado("#ffffff", "#d8d8d8", "grama").clone(); tex.needsUpdate = true; tex.repeat.set(30, 25); tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    const rel = texturaRica("rocha", "#ffffff", [22, 18], 1.2, 512);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, map: tex, normalMap: rel.normalMap, roughnessMap: rel.roughnessMap, normalScale: new THREE.Vector2(0.9, 0.9), roughness: 0.95 }));
    m.receiveShadow = true; m.castShadow = false; return m; // o relevo já vem sombreado nas cores; projetar sombra dos morros de trás da câmera apagava a cena
  }, [lugar, neve, clareiras]);
  // floresta de copas redondas nas encostas de trás
  const floresta = useMemo(() => {
    const pts = plantioFloresta(lugar, neve, clareiras); if (!pts.length) return null;
    const r = aleatorio(lugar.length * 37);
    const tufos: { c: THREE.Vector3; r: number }[] = [];
    const tronco = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.11, 0.2, 1, 7), new THREE.MeshStandardMaterial({ color: "#8d6a4f", roughness: 0.9 }), pts.length);
    const o = new THREE.Object3D(), c = new THREE.Color(), verdes = ["#4c9a3a", "#5cae44", "#3f8a36", "#6abb4c"];
    pts.forEach((q, i) => {
      o.rotation.set(0, 0, (r() - 0.5) * 0.25); o.scale.set(q.s, q.s * 1.25, q.s); o.position.set(q.x, q.y + 0.6 * q.s, q.z); o.updateMatrix(); tronco.setMatrixAt(i, o.matrix);
      // copa em 3 tufos achatados (guarda-chuva), não uma bola: um em cima e dois dos lados
      const giro = r() * Math.PI * 2;
      for (let j = 0; j < 3; j++) { const sc = q.s * (j ? 0.62 : 0.8), ax = j ? Math.cos(giro + j * 2.2) * 0.55 * q.s : 0, az = j ? Math.sin(giro + j * 2.2) * 0.5 * q.s : 0; tufos.push({ c: new THREE.Vector3(q.x + ax, q.y + (j ? 1.25 : 1.6) * q.s, q.z + az), r: sc }); }
    });
    const copa = copaTufos(tufos, verdes[1], lugar.length + 5, 46, 1.85); void c; // longe: poucas folhas grandes
    tronco.castShadow = true;
    return [copa, tronco];
  }, [lugar, neve, clareiras]);
  return <>
    <primitive object={malha} />
    {floresta && floresta.map((m, i) => <primitive key={i} object={m} />)}
  </>;
};

/** Onde plantar a floresta das encostas: só em terreno manso, em bosques (ruído de duas escalas) e clareiras. */
export function plantioFloresta(lugar: string, neve: boolean, clareiras: Clareira[]) {
  if (["deserto", "espaco", "cidade"].includes(lugar) || neve) return [];
  const r = aleatorio(lugar.length * 31); const pts: { x: number; y: number; z: number; s: number }[] = [];
  const bosque = (x: number, z: number) => Math.sin(x * 0.17 + 1.3) * Math.cos(z * 0.21 + 0.7) + Math.sin((x + z) * 0.43) * 0.35;
  for (let i = 0; i < 4200 && pts.length < (lugar === "floresta" ? 460 : 300); i++) {
    const x = (r() - 0.5) * 70, z = -52 + r() * 44, h = alturaLisa(lugar, x, z, clareiras);
    if (h < 0.4 || h > 5 || z > -9 || bosque(x, z) < -0.15) continue;
    const hx = alturaLisa(lugar, x + 0.5, z, clareiras), hz = alturaLisa(lugar, x, z + 0.5, clareiras);
    if (Math.abs(hx - h) + Math.abs(hz - h) > 0.45) continue;
    pts.push({ x, y: h, z, s: 0.8 + r() * 0.7 });
  }
  return pts;
}

/** Montanha com 2–3 picos, esporas (cristas que descem) e ravinas; neve que desce pelas ravinas. Centro em y = 0 (altura alt). */
export function geoMontanha(rad: number, alt: number, sem: number, neve: boolean, r: () => number) {
  const g = new THREE.ConeGeometry(rad, alt, 48, 28); const p = g.attributes.position as THREE.BufferAttribute; const v = new THREE.Vector3();
  const picos = [[0, 0, 1], [(r() - 0.5) * rad * 0.7, (r() - 0.5) * rad * 0.5, 0.62 + r() * 0.2], [(r() - 0.5) * rad * 0.8, (r() - 0.5) * rad * 0.6, 0.45 + r() * 0.15]];
  const cores: number[] = []; const c = new THREE.Color(); const linha = neve ? 0.42 : 0.66;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const k = (v.y + alt / 2) / alt, a = Math.atan2(v.z, v.x);
    // esporas: cristas em ângulos fixos que descem pela encosta; entre elas, ravinas
    const espora = Math.pow(Math.abs(Math.sin(a * 2.5 + sem)), 3) * 0.22 + Math.pow(Math.abs(Math.sin(a * 6 + sem * 2)), 4) * 0.08;
    const f = 1 + espora * (1 - k) + Math.sin(a * 11 + k * 9 + sem) * 0.025;
    v.x *= f; v.z *= f;
    // picos secundários: puxam o topo para os lados e criam ombros
    let extra = 0; for (const [px, pz, ph] of picos.slice(1)) { const d = Math.hypot(v.x - px, v.z - pz) / rad; extra = Math.max(extra, (ph - k) > 0 ? Math.max(0, 1 - d * 2.4) * alt * 0.12 : 0); }
    v.y += extra;
    p.setXYZ(i, v.x, v.y, v.z);
    const ravina = 1 - Math.pow(Math.abs(Math.sin(a * 2.5 + sem)), 2);
    const neva = k > linha - ravina * 0.14 + Math.sin(a * 7 + sem) * 0.03;
    if (neva) c.set("#f4f8fc").multiplyScalar(0.94 + r() * 0.06);
    else if (k > linha - 0.24) c.set("#8e95a3").lerp(new THREE.Color("#a3a8b3"), r() * 0.4).multiplyScalar(0.85 + espora * 1.2);
    else c.set("#6f9e62").lerp(new THREE.Color("#58884f"), r() * 0.4).lerp(new THREE.Color("#8e95a3"), Math.max(0, (k - (linha - 0.4)) * 3) * 0.6);
    cores.push(c.r, c.g, c.b);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(cores, 3)); g.computeVertexNormals();
  return g;
}
/** Mesa de rocha do deserto: camadas de cor, borda irregular. */
function mesaDeRocha(rad: number, alt: number, r: () => number) {
  const g = new THREE.CylinderGeometry(rad * 0.7, rad, alt, 28, 12); const p = g.attributes.position as THREE.BufferAttribute; const v = new THREE.Vector3(); const cores: number[] = []; const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = (v.y + alt / 2) / alt, a = Math.atan2(v.z, v.x); const f = 1 + Math.sin(a * 5 + k * 3) * 0.06 + Math.floor(k * 6) * 0.0 + (Math.floor(k * 6) % 2 ? 0.03 : 0); if (Math.hypot(v.x, v.z) > 0.01) { v.x *= f; v.z *= f; } p.setXYZ(i, v.x, v.y, v.z); c.set(Math.floor(k * 6) % 2 ? "#d9874a" : "#c96f3b").multiplyScalar(0.92 + r() * 0.12); cores.push(c.r, c.g, c.b); }
  g.setAttribute("color", new THREE.Float32BufferAttribute(cores, 3)); g.computeVertexNormals(); return g;
}

/** Montanhas em volta do mapa (deserto: mesas de rocha em camadas). */
export const HorizonteLiso: React.FC<{ lugar: string; neve: boolean }> = ({ lugar, neve }) => {
  const monts = useMemo(() => {
    if (lugar === "espaco") return [];
    const r = aleatorio(lugar.length * 5 + 9); const l: { x: number; z: number; rad: number; alt: number; geo: THREE.BufferGeometry }[] = [];
    const deserto = lugar === "deserto";
    const faz = (x: number, z: number, esc: number) => {
      const rad = (8 + r() * 6) * esc, alt = (deserto ? 5 + r() * 4 : 10 + r() * 9) * esc;
      const g = deserto ? mesaDeRocha(rad, alt, r) : geoMontanha(rad, alt, x * 0.37 + z * 0.11, neve, r);
      l.push({ x, z, rad, alt, geo: g });
    };
    for (let i = 0; i < 11; i++) faz(-95 + i * 19 + (r() - 0.5) * 6, -66 - r() * 16, 1.0 + r() * 0.6);
    for (const lado of [-1, 1]) for (let i = 0; i < 4; i++) faz(lado * (54 + r() * 10), -40 + i * 22, 0.8 + r() * 0.5);
    for (let i = 0; i < 6; i++) faz(-60 + i * 24, 64 + r() * 12, 0.9 + r() * 0.5);
    return l;
  }, [lugar, neve]);
  const rocha = texturaRica("rocha", "#ffffff", [16, 9], 1.4);
  return <>{monts.map((m, i) => <mesh key={i} geometry={m.geo} position={[m.x, m.alt / 2 - 0.5, m.z]} receiveShadow><meshStandardMaterial vertexColors map={rocha.map} normalMap={rocha.normalMap} roughness={0.92} /></mesh>)}</>;
};
