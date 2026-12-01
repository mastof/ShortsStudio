// Cenário do estilo 3D (material físico): formas mais ricas que as do kit básico.
// Árvores em bolhas com variação de cor, casas com beiral/janelas acesas/chaminé, montanhas com relevo,
// pedras irregulares, nuvens fofas, cúpula de céu com brilho do sol e tufos de grama perto da câmera.
import React, { useMemo } from "react";
import * as THREE from "three";
import { aleatorio } from "./tempo";

const MatF: React.FC<{ cor: string; rug?: number; emissivo?: string; ei?: number; vc?: boolean }> = ({ cor, rug = 0.7, emissivo, ei = 0, vc }) =>
  <meshStandardMaterial color={cor} roughness={rug} metalness={0} envMapIntensity={0.9} emissive={emissivo || "#000"} emissiveIntensity={ei} vertexColors={vc} />;

function deformar(geo: THREE.BufferGeometry, forca: number, semente: number) {
  const r = aleatorio(semente); const p = geo.attributes.position as THREE.BufferAttribute; const v = new THREE.Vector3();
  const mapa = new Map<string, number>();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const k = `${v.x.toFixed(3)},${v.y.toFixed(3)},${v.z.toFixed(3)}`;
    if (!mapa.has(k)) mapa.set(k, 1 + (r() - 0.5) * forca);
    v.multiplyScalar(mapa.get(k)!); p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals(); return geo;
}

export const Arvore3D: React.FC<{ cor?: string; pinheiro?: boolean; semente?: number }> = ({ cor = "#5fae54", pinheiro, semente = 1 }) => {
  const r = useMemo(() => aleatorio(semente * 13 + 3), [semente]);
  const cores = useMemo(() => [0.88, 1, 1.12, 0.95].map((k) => "#" + new THREE.Color(cor).multiplyScalar(k).getHexString()), [cor]);
  const bolhas = useMemo(() => Array.from({ length: 6 }, (_, i) => ({ p: [(r() - 0.5) * 0.9, 1.25 + r() * 0.7, (r() - 0.5) * 0.8] as [number, number, number], s: 0.42 + r() * 0.32, c: cores[i % 4], g: deformar(new THREE.IcosahedronGeometry(1, 3), 0.18, semente * 7 + i) })), [r, cores, semente]);
  const pinhas = useMemo(() => [0, 1, 2, 3].map((i) => deformar(new THREE.ConeGeometry(0.85 - i * 0.17, 0.95, 14, 2), 0.1, semente + i)), [semente]);
  return (
    <group>
      <mesh position={[0, 0.5, 0]} castShadow receiveShadow><cylinderGeometry args={[0.08, 0.16, 1.0, 10]} /><MatF cor="#7a5034" rug={0.9} /></mesh>
      {pinheiro
        ? pinhas.map((g, i) => <mesh key={i} geometry={g} position={[0, 1.0 + i * 0.5, 0]} castShadow receiveShadow><MatF cor={cores[i % 4]} rug={0.8} /></mesh>)
        : bolhas.map((b, i) => <mesh key={i} geometry={b.g} position={b.p} scale={b.s} castShadow receiveShadow><MatF cor={b.c} rug={0.75} /></mesh>)}
    </group>
  );
};

export const Casa3D: React.FC<{ cor?: string; telhado?: string; noite?: boolean }> = ({ cor = "#ffd6a5", telhado = "#c8553d", noite }) => {
  const telhadoGeo = useMemo(() => { const s = new THREE.Shape(); s.moveTo(-1.05, 0); s.lineTo(0, 0.85); s.lineTo(1.05, 0); s.lineTo(0.95, -0.06); s.lineTo(0, 0.72); s.lineTo(-0.95, -0.06); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 1.55, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 }); }, []);
  const luzJanela = noite ? 2.2 : 0.6;
  return (
    <group>
      <mesh position={[0, 0.6, 0]} castShadow receiveShadow><boxGeometry args={[1.7, 1.2, 1.35]} /><MatF cor={cor} rug={0.85} /></mesh>
      <mesh geometry={telhadoGeo} position={[0, 1.2, -0.78]} castShadow receiveShadow><MatF cor={telhado} rug={0.6} /></mesh>
      <mesh position={[0.5, 1.75, -0.2]} castShadow><boxGeometry args={[0.22, 0.55, 0.22]} /><MatF cor="#8d6e63" /></mesh>
      <mesh position={[0, 0.36, 0.69]}><boxGeometry args={[0.36, 0.7, 0.04]} /><MatF cor="#6d4c41" rug={0.5} /></mesh>
      <mesh position={[0.12, 0.36, 0.72]}><sphereGeometry args={[0.025, 8, 6]} /><MatF cor="#ffd54f" rug={0.3} /></mesh>
      {[-0.5, 0.5].map((x) => <group key={x} position={[x, 0.72, 0.69]}>
        <mesh><boxGeometry args={[0.36, 0.34, 0.03]} /><MatF cor="#fff3c4" emissivo="#ffcc66" ei={luzJanela} /></mesh>
        <mesh position={[0, 0, 0.02]}><boxGeometry args={[0.4, 0.04, 0.03]} /><MatF cor="#ffffff" /></mesh>
        <mesh position={[0, 0, 0.02]}><boxGeometry args={[0.04, 0.38, 0.03]} /><MatF cor="#ffffff" /></mesh>
      </group>)}
    </group>
  );
};

export const Predio3D: React.FC<{ cor?: string; andares?: number; noite?: boolean }> = ({ cor = "#9bb7d4", andares = 5, noite }) => {
  const h = 0.6 * andares;
  return (
    <group>
      <mesh position={[0, h / 2, 0]} castShadow receiveShadow><boxGeometry args={[1.3, h, 1.2]} /><MatF cor={cor} rug={0.8} /></mesh>
      <mesh position={[0, h + 0.05, 0]} castShadow><boxGeometry args={[1.4, 0.1, 1.3]} /><MatF cor="#e0e0e0" /></mesh>
      {Array.from({ length: andares }, (_, i) => [-0.33, 0.33].map((x) => <mesh key={i + "" + x} position={[x, 0.42 + i * 0.6, 0.61]}><boxGeometry args={[0.3, 0.3, 0.02]} /><MatF cor="#fff6d0" emissivo="#ffcf70" ei={noite ? 2 : (i + x > 1 ? 0.5 : 0.15)} rug={0.2} /></mesh>))}
    </group>
  );
};

export const Montanha3D: React.FC<{ cor?: string; neve?: boolean; semente?: number }> = ({ cor = "#8fa6c8", neve = true, semente = 1 }) => {
  const g = useMemo(() => deformar(new THREE.ConeGeometry(2.7, 3.4, 18, 8), 0.12, semente + 31), [semente]);
  const n = useMemo(() => deformar(new THREE.ConeGeometry(1.0, 1.15, 18, 3), 0.06, semente + 7), [semente]);
  return <group><mesh geometry={g} position={[0, 1.7, 0]} castShadow receiveShadow><MatF cor={cor} rug={0.95} /></mesh>{neve && <mesh geometry={n} position={[0, 2.86, 0]} castShadow><MatF cor="#ffffff" rug={0.5} /></mesh>}</group>;
};

export const Pedra3D: React.FC<{ cor?: string; semente?: number }> = ({ cor = "#9e9aa6", semente = 1 }) => {
  const g = useMemo(() => deformar(new THREE.IcosahedronGeometry(0.4, 2), 0.35, semente + 3), [semente]);
  return <mesh geometry={g} position={[0, 0.18, 0]} scale={[1.3, 0.75, 1]} castShadow receiveShadow><MatF cor={cor} rug={0.95} /></mesh>;
};

export const Nuvem3D: React.FC<{ semente?: number }> = ({ semente = 1 }) => {
  const r = useMemo(() => aleatorio(semente + 11), [semente]);
  const b = useMemo(() => Array.from({ length: 7 }, () => ({ p: [(r() - 0.5) * 2.2, (r() - 0.3) * 0.45, (r() - 0.5) * 0.6] as [number, number, number], s: 0.45 + r() * 0.4 })), [r]);
  return <group>{b.map((x, i) => <mesh key={i} position={x.p} scale={x.s}><sphereGeometry args={[1, 18, 14]} /><MatF cor="#ffffff" rug={1} emissivo="#ffffff" ei={0.25} /></mesh>)}</group>;
};

/** Cúpula do céu: gradiente do alto ao horizonte e um brilho em volta do sol. */
export const Ceu3D: React.FC<{ alto: string; horizonte: string; sol?: [number, number, number] }> = ({ alto, horizonte, sol = [0.45, 0.35, -1] }) => {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { cAlto: { value: new THREE.Color(alto) }, cHor: { value: new THREE.Color(horizonte) }, dirSol: { value: new THREE.Vector3(...sol).normalize() } },
    vertexShader: "varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: "uniform vec3 cAlto; uniform vec3 cHor; uniform vec3 dirSol; varying vec3 vDir; void main(){ float h = clamp(vDir.y*1.6, 0.0, 1.0); vec3 c = mix(cHor, cAlto, pow(h, 0.7)); float s = max(dot(normalize(vDir), dirSol), 0.0); c += vec3(1.0,0.9,0.7) * (pow(s, 64.0)*0.9 + pow(s, 6.0)*0.18); gl_FragColor = vec4(c, 1.0); }",
  }), [alto, horizonte, sol]);
  return <mesh material={mat} scale={150} renderOrder={-1}><sphereGeometry args={[1, 32, 16]} /></mesh>;
};

/** Chão com leve relevo ao longe e cores misturadas, mais tufos de grama perto da câmera. */
export const Chao3D: React.FC<{ cor: string; cor2: string; grama: boolean; semente?: number }> = ({ cor, cor2, grama, semente = 1 }) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(140, 140, 140, 140); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position as THREE.BufferAttribute; const cores: number[] = [];
    const c1 = new THREE.Color(cor), c2 = new THREE.Color(cor2), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i); const d = Math.hypot(x, z + 4);
      const ruido = Math.sin(x * 0.35 + semente) * Math.cos(z * 0.3) + Math.sin(x * 0.11 - z * 0.13) * 1.6;
      p.setY(i, d > 14 ? ruido * Math.min(1.6, (d - 14) * 0.08) : 0);
      const k = 0.5 + 0.5 * Math.sin(x * 0.7 + Math.cos(z * 0.9) * 2 + semente);
      c.copy(c1).lerp(c2, k * 0.8); cores.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(cores, 3)); g.computeVertexNormals(); return g;
  }, [cor, cor2, semente]);
  const tufos = useMemo(() => {
    if (!grama) return null;
    const n = 900; const m = new THREE.InstancedMesh(new THREE.ConeGeometry(0.03, 0.22, 4), new THREE.MeshStandardMaterial({ color: new THREE.Color(cor2).multiplyScalar(0.85), roughness: 0.9 }), n);
    const r = aleatorio(semente + 99); const o = new THREE.Object3D();
    for (let i = 0; i < n; i++) { o.position.set((r() - 0.5) * 12, 0.08, -6 + r() * 9); o.rotation.set((r() - 0.5) * 0.4, r() * 3, (r() - 0.5) * 0.4); o.scale.setScalar(0.6 + r() * 0.9); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }
    m.receiveShadow = true; return m;
  }, [grama, cor2, semente]);
  return <>
    <mesh geometry={geo} position={[0, 0, -6]} receiveShadow><meshStandardMaterial vertexColors roughness={0.95} envMapIntensity={0.4} /></mesh>
    {tufos && <primitive object={tufos} />}
  </>;
};
