// Cena do estilo 3D: mundo vivo (vento, bichos, fumaça, partículas, estações), bonecos 3D com boca por vogal,
// gestos e reações, e câmera por TOMADAS: cada cena corta entre ângulos de verdade (geral, médio, close,
// contra-plongée, plongée, sobre o ombro, seguindo quem anda, travelling lateral, órbita), sempre enquadrando
// pela posição e altura dos personagens. Cenas de objetos (objeto, número, lista, comparação) usam a câmera
// clássica de camera.ts, que já conhece aqueles arranjos.
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EstiloCtx, montarLugar, ObjetoDestaque, Peca, Agua } from "./kit";
import { Ceu3D } from "./mundo3d";
import { Vento, Fumaca, Passaros3D, Borboletas, Vagalumes, Queda, Carro3D } from "./vida3d";
import { TEMAS_3D, CLAREIRAS_FIXAS, type Tema3D, type BonecoProps } from "./temas3d";
import { solDe, CeuFisico, LuzesReais } from "./luz3d";
import { AmbienteVivo } from "./ambienteVivo";
import { LAGO } from "./terrenoBlocos";
import { bocaEm } from "./recorteBoneco";
import { Pos } from "./pos";
import { nivelPorDistancia } from "./lod";
import { tempoFolhas } from "./folhagem";
import { FlorestaProfunda } from "./florestaProfunda";
import { DesertoCanion, zParedao } from "./desertoCanion";
import { VidaFloresta } from "./vidaFloresta";
import { texturaRica } from "./texturas";
import { Enfermaria, LuzInterior } from "./hospital";
import { EstacaoDentro, EstacaoFora } from "./estacao";
import { MundoReceita, temReceita } from "./lugaresMontador";
import { receitaInterna, RECEITAS } from "./lugaresCatalogo";
import { BosqueGLB } from "./arvoresGLB";
import { cameraCena, type Cam } from "./camera";
import { Letreiros, Acabamento } from "./cenas";
import { ambiente, PELES, misturar } from "./estilos";
import { lerp, aleatorio } from "./tempo";
import { rumoDaAcao, pedeCorpoInteiro } from "./acoesCatalogo";
import type { Cena, Personagem, Palavra, Objeto, Lugar, Estilo } from "./tipos";
import { arranjoTipo, camTipo, velTipo, atrasoObjetos, UNID_3D } from "./tiposCenaCatalogo";

type Estacao = "primavera" | "verao" | "outono" | "inverno";
type V3 = [number, number, number];

const Camera: React.FC<{ cam: Cam }> = ({ cam }) => {
  const { camera } = useThree();
  camera.position.set(cam.pos[0], cam.pos[1], cam.pos[2]);
  (camera as THREE.PerspectiveCamera).fov = cam.fov;
  (camera as THREE.PerspectiveCamera).updateProjectionMatrix();
  camera.up.set(0, 1, 0);
  camera.lookAt(cam.alvo[0], cam.alvo[1], cam.alvo[2]);
  if (cam.roll) camera.rotateZ(cam.roll);
  return null;
};

// ---------------------------------------------------------------- mundo vivo
const Mundo3DVivo: React.FC<{ c: Cena; t: number; tema: Tema3D }> = ({ c, t, tema }) => {
  const K = tema.kit;
  const E = tema.escalaMundo ?? 1;
  const lugar = (c.lugar || "campo") as Lugar;
  const est = (c.estacao || "verao") as Estacao;
  const hora = c.hora || "dia";
  const amb0 = ambiente(lugar, hora, "3d");
  const neve = est === "inverno" && !["deserto", "praia", "mar", "espaco"].includes(lugar);
  const verde = ["campo", "floresta", "castelo", "escola", "montanha"].includes(lugar);
  const amb = { ...amb0 };
  if (neve) { amb.chao = "#eef3f8"; amb.chao2 = "#dfe7f0"; }
  else if (est === "outono" && verde) { amb.chao = misturar(amb.chao, "#c9a24a", 0.45); amb.chao2 = misturar(amb.chao2, "#b8862f", 0.45); }
  const noite = hora === "noite" || lugar === "espaco";
  const baixo = hora === "manha" || hora === "tarde" || hora === "anoitecer"; // sol baixo: luz mais quente e sombras longas
  const sol = solDe(hora, lugar), real = !!tema.luzReal && !sol.noite;
  const solDir: V3 = hora === "manha" ? [-9, 5, 6] : hora === "tarde" || hora === "anoitecer" ? [10, 4.2, 5] : noite ? [-5, 10, 4] : [5, 11, 6];
  const { scene, camera } = useThree();
  tempoFolhas.value = t;
  scene.fog = new THREE.Fog(amb.neblina, 26, 90);
  const itens = useMemo(() => {
    const base = montarLugar(lugar, 1).filter((it) => !(tema.semItens?.[lugar] || []).includes(it.t));
    // o mundo também existe atrás da câmera (para os contraplanos e o "sobre o ombro")
    const atras = base.filter((it) => it.z < -3 && it.t !== "nuvem" && it.t !== "castelo").map((it) => ({ ...it, z: 7 - it.z * 0.8, x: -it.x }));
    const todos = [...base, ...atras];
    // deserto de cânion: o que cairia dentro do paredão ou em cima do platô sai
    return lugar === "deserto" && tema.vivo ? todos.filter((it) => it.t === "nuvem" || it.z > zParedao(it.x) + 0.7) : todos;
  }, [lugar, tema]);
  // construções grandes ficam numa clareira (o relevo do tema não passa por cima delas)
  const clareiras = useMemo(() => [...(CLAREIRAS_FIXAS[lugar] || []), ...itens.filter((it) => ["casa", "predio", "castelo", "bandeira"].includes(it.t)).map((it) => [it.x, it.z, it.t === "castelo" ? 3.6 : it.t === "bandeira" ? 0.9 : 2.0 * it.s] as [number, number, number])], [itens, lugar]);
  const chao = (x: number, z: number) => tema.altura ? tema.altura(lugar, x, z, clareiras) : 0;
  const chaoFixo = useMemo(() => (x: number, z: number) => tema.altura ? tema.altura(lugar, x, z, clareiras) : 0, [tema, lugar, clareiras]);
  // chão livre em coordenadas do mundo já escalado (para o ambiente vivo, que fica no tamanho dos personagens)
  const livreMundo = useMemo(() => (x: number, z: number) => {
    const lx = x / E, lz = z / E; const lg = LAGO[lugar];
    if (lugar === "cidade") return false;
    if (lg && Math.hypot(lx - lg[0], lz - lg[1]) < 2.8) return false;
    return (tema.altura ? tema.altura(lugar, lx, lz, clareiras) : 0) < 0.05;
  }, [lugar, clareiras, tema, E]);
  const extras = useMemo(() => {
    const r = aleatorio(lugar.length * 11 + 3); const l: { t: string; x: number; z: number; s: number; v: number }[] = [];
    const livre = (x: number, z: number) => !(Math.abs(x) < 2.6 && z > -2.5 && z < 2.5);
    const poe = (t: string, n: number, xr: number, z0: number, z1: number, s0 = 0.8, s1 = 1.2) => { for (let i = 0, k = 0; i < n && k < n * 6; k++) { const x = (r() - 0.5) * 2 * xr, z = z0 + r() * (z1 - z0); if (livre(x, z)) { l.push({ t, x, z, s: s0 + r() * (s1 - s0), v: i }); i++; } } };
    if (verde) { poe("moita", 9, 8, -7, 2); if (!neve) poe("flor", 26, 6, -4, 3, 0.9, 1.3); }
    if (lugar === "campo" || lugar === "escola") l.push({ t: "cerca", x: 0, z: -3.2, s: 1, v: 0 });
    if (lugar === "cidade") { [-5, -2.8, 2.8, 5].forEach((x, i) => l.push({ t: "poste", x, z: -2.6, s: 1, v: i })); poe("moita", 4, 7, -4, 0); }
    if (lugar === "praia") poe("moita", 3, 7, -5, -1);
    return l;
  }, [lugar, verde, neve]);
  const corArvore = (sem: number) => neve ? "#e8eef4" : est === "outono" ? ["#e07a2e", "#d4542b", "#f0a73a"][sem % 3] : est === "primavera" && sem % 3 === 0 ? "#f4a6c4" : lugar === "deserto" ? "#8ab04f" : ["#5fae54", "#6cbf5a", "#4f9e4a"][sem % 3];
  const moitaCor = neve ? "#dfe8ee" : est === "outono" ? "#b8742f" : "#4f9e4a";
  const flor = est === "primavera" ? "#ff8fb1" : est === "verao" ? "#ffd23f" : undefined;
  return (
    <>
      {real ? <><CeuFisico sol={sol} t={t} nuvens={lugar === "deserto" ? 0.2 : 0.45} /><LuzesReais sol={sol} chao={amb.chao2} /></> : <>
      <Ceu3D alto={amb.ceu[0]} horizonte={amb.neblina} sol={[solDir[0], Math.max(0.12, solDir[1] * 0.04), -1]} />
      <hemisphereLight args={[amb.ceu[1], amb.chao2, noite ? 0.32 : 0.55]} />
      <directionalLight position={solDir} intensity={noite ? 0.9 : amb.sol * (baixo ? 1.8 : 2.1)} color={noite ? "#a8b8ff" : amb.luz} castShadow shadow-mapSize={[4096, 4096]} shadow-camera-left={-14} shadow-camera-right={14} shadow-camera-top={14} shadow-camera-bottom={-14} shadow-bias={-0.0003} shadow-normalBias={0.02} />
      <directionalLight position={[-solDir[0] * 0.7, 3.5, -9]} intensity={noite ? 1.1 : baixo ? 1.4 : 0.8} color={noite ? "#7f8cff" : baixo ? "#ffb070" : "#d6ecff"} />
      <directionalLight position={[0, 3, 10]} intensity={noite ? 0.35 : 0.45} color="#ffffff" />
      </>}
      <K.Chao cor={amb.chao} cor2={amb.chao2} grama={!neve && !["deserto", "espaco", "cidade", "praia", "mar"].includes(lugar)} semente={lugar.length} />
      <group scale={E}>
      {tema.Terreno && <tema.Terreno lugar={lugar} neve={neve} clareiras={clareiras} t={t} noite={noite || hora === "anoitecer"} escala={E} />}
      {(lugar === "mar" || lugar === "praia") && <group position={[0, 0, lugar === "praia" ? -6 : 0]}><Agua cor={lugar === "mar" ? "#2f8fd0" : "#4fb8ea"} /></group>}
      {lugar === "cidade" && <Asfalto />}
      {(lugar === "espaco" || noite || hora === "anoitecer") && <EstrelasPiscando t={t} />}
      {(noite || hora === "anoitecer") && lugar !== "espaco" && <group position={[-14, 17, -45]}><mesh><sphereGeometry args={[2.4, 24, 18]} /><meshBasicMaterial color={new THREE.Color("#fff6d8").multiplyScalar(1.6)} toneMapped={false} /></mesh><mesh><sphereGeometry args={[3.4, 24, 18]} /><meshBasicMaterial color="#c9d6ff" transparent opacity={0.12} /></mesh></group>}
      {lugar === "deserto" && tema.vivo && <DesertoCanion t={t} />}
      {lugar === "floresta" && tema.vivo && !neve && <VidaFloresta t={t} chao={chaoFixo} dia={!noite} />}
      {lugar === "floresta" && tema.vivo && !neve && <FlorestaProfunda t={t} chao={chaoFixo} dia={!noite && hora !== "anoitecer"} lago={LAGO[lugar]} />}
      {(lugar === "floresta" || lugar === "campo") && <BosqueGLB especies={lugar === "floresta" ? ["pinheiro", "carvalho", "betula"] : ["carvalho", "bordo", "cerejeira"]} n={lugar === "floresta" ? 6 : 4} z={[-16, -6]} x={10} alt={[3.2, 4.6]} t={t} est={est} estilo="stylized" semente={lugar.length + 5} chao={chaoFixo} livre={(x, z) => chaoFixo(x, z) < 0.6 && !clareiras.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r + 1)} />}{/* árvores do tree.js (arvoresGLB.tsx) */}
      {tema.Extras && <tema.Extras lugar={lugar} hora={hora} est={est} t={t} noite={noite} neve={neve} escala={E} />}
      {itens.map((it, i) => {
        const sem = Math.round(Math.abs(it.x * 17 + it.z * 31));
        const nv = nivelPorDistancia(camera.position.distanceTo(new THREE.Vector3(it.x * E, 1.5 * E, it.z * E)));
        const filho = (() => {
          switch (it.t) {
            case "predio": return <K.Predio cor={it.cor || ["#9bb7d4", "#c9b6e4", "#f2c6a0", "#a8d5ba"][sem % 4]} andares={3 + Math.floor(Math.abs(it.z)) % 4} noite={noite || hora === "anoitecer"} />;
            case "casa": return <group><K.Casa cor={["#ffd6a5", "#fdffb6", "#caffbf", "#ffc6ff"][sem % 4]} telhado={["#c8553d", "#5b8e7d", "#7d5ba6"][sem % 3]} noite={noite} />{neve && <mesh position={[0, 1.75, 0]} scale={[1.15, 0.12, 0.9]}><sphereGeometry args={[1, 20, 10]} /><meshStandardMaterial color="#ffffff" roughness={0.6} /></mesh>}<group position={tema.chamine}><Fumaca t={t + i} /></group></group>;
            case "arvore": return <Vento t={t} x={it.x + it.z}><K.Arvore cor={corArvore(sem)} semente={sem} detalhe={nv} /></Vento>;
            case "pinheiro": return lugar !== "montanha" && !neve && sem % 3 !== 0 ? <Vento t={t} x={it.x + it.z}><K.Arvore cor={corArvore(sem)} semente={sem} detalhe={nv} /></Vento> : <Vento t={t} x={it.x + it.z} forca={0.7}><K.Arvore pinheiro cor={neve ? "#cfdde6" : "#3f8f5a"} semente={sem} detalhe={nv} /></Vento>;
            case "nuvem": return <group position={[((t * 0.18 + 30) % 8) - 4, 6 + (it.s * 3) % 3, 0]}><K.Nuvem semente={sem} /></group>;
            case "montanha": return <K.Montanha cor={it.cor || (lugar === "deserto" ? "#e2b06e" : "#8fa6c8")} neve={lugar !== "deserto"} semente={sem} />;
            case "pedra": return <K.Pedra cor={neve ? "#dfe5ec" : it.cor} semente={sem} />;
            case "flor": return neve ? null : <K.Flor cor={["#ff6fa5", "#ffd23f", "#ffffff", "#c77dff"][sem % 4]} t={t} x={it.x} />;
            case "palmeira": return <Vento t={t} x={it.x} forca={1.8}><K.Palmeira /></Vento>;
            case "cacto": return <K.Cacto />;
            case "castelo": return <K.Castelo />;
            case "bandeira": return <group position={[0, 0.8, 0]}><ObjetoDestaque qual="bandeira" /></group>;
            default: return null;
          }
        })();
        return filho ? <group key={i} position={[it.x, ["casa", "predio", "castelo", "bandeira", "nuvem", "montanha"].includes(it.t) ? 0 : chao(it.x, it.z), it.z]} rotation={[0, it.g, 0]} scale={it.s * (tema.escalaItem?.[it.t] ?? 1)}>{filho}</group> : null;
      })}
      {extras.map((e, i) => <group key={"e" + i} position={[e.x, chao(e.x, e.z), e.z]} scale={e.s}>
        {e.t === "moita" && <Vento t={t} x={e.x} forca={0.6}><K.Moita cor={moitaCor} semente={i + 1} flor={flor} detalhe={nivelPorDistancia(camera.position.distanceTo(new THREE.Vector3(e.x * E, 0.5 * E, e.z * E)), 9, 22)} /></Vento>}
        {e.t === "flor" && <K.Flor cor={["#ff6fa5", "#ffd23f", "#ffffff", "#c77dff", "#ff9f43"][i % 5]} t={t} x={e.x} />}
        {e.t === "cerca" && <K.Cerca x0={-9} x1={9} z={0} cor={neve ? "#e9e2d6" : "#f1e3c6"} />}
        {e.t === "poste" && <K.Poste noite={noite || hora === "anoitecer"} />}
        {e.t === "poste" && (noite || hora === "anoitecer") && <pointLight position={[0, 2.7, 0.3]} color="#ffc878" intensity={3.2} distance={5} decay={1.8} />}
      </group>)}
      {lugar === "cidade" && <><Carro3D t={t} cor="#e63946" z={-4.2} vel={3.2} fase={0} noite={noite} escala={E} /><Carro3D t={t} cor="#2f6fd6" z={-5.0} vel={-2.6} fase={11} noite={noite} escala={E} /></>}
      </group>
      {tema.vivo && <AmbienteVivo lugar={lugar} hora={hora} est={est} t={t} noite={noite} neve={neve} solDir={sol.dir} livre={livreMundo} lago={LAGO[lugar] ? [LAGO[lugar][0] * E, 0, LAGO[lugar][1] * E] : undefined} />}
      {/* vida */}
      {!noite && <Passaros3D t={t} cor={lugar === "praia" || lugar === "mar" ? "#f4f4f4" : "#2b2b3a"} />}
      {!noite && verde && (est === "primavera" || est === "verao") && <Borboletas t={t} />}
      {(noite || hora === "anoitecer") && verde && !neve && <Vagalumes t={t} />}
      {!noite && ["campo", "escola", "cidade", "praia", "castelo"].includes(lugar) && <K.Cachorro t={t} cor={lugar === "praia" ? "#e0b07a" : "#b8754a"} z={lugar === "cidade" ? -3.4 : -2.2} />}
      {neve && <Queda t={t} tipo="neve" />}
      {est === "outono" && verde && <Queda t={t} tipo="folhas" />}
    </>
  );
};

/** Hospital (interno): a enfermaria do hospital.tsx com o salão estendido para a frente (piso, paredes e teto),
 *  para as tomadas de câmera caberem dentro da sala; luz de painel no teto. */
const MundoHospital: React.FC<{ t: number }> = ({ t }) => {
  const { scene } = useThree();
  scene.fog = new THREE.Fog("#e9e2d2", 14, 40);
  const madeira = useMemo(() => texturaRica("tabua", "#b98a5a", [6, 7], 1.2, 512), []);
  const parede = useMemo(() => texturaRica("reboco", "#e4efe9", [5, 2], 0.6, 256), []);
  return <>
    <color attach="background" args={["#e9e2d2"]} />
    <LuzInterior uv={0} comp={16} />
    {[5, 9].map((z) => <pointLight key={z} position={[0, 2.7, z]} intensity={1.4} distance={7} decay={1.8} color="#fff4e2" />)}
    <Enfermaria t={t} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.001, 8]} receiveShadow><planeGeometry args={[12, 8]} /><meshStandardMaterial {...madeira} roughness={0.35} envMapIntensity={1.1} /></mesh>
    {[-6, 6].map((x) => <group key={x}>
      <mesh position={[x, 1.6, 3.8]} rotation={[0, -Math.sign(x) * Math.PI / 2, 0]} receiveShadow><planeGeometry args={[16, 3.2]} /><meshStandardMaterial {...parede} roughness={0.85} /></mesh>
      <mesh position={[x - Math.sign(x) * 0.01, 0.45, 3.8]} rotation={[0, -Math.sign(x) * Math.PI / 2, 0]}><planeGeometry args={[16, 0.9]} /><meshStandardMaterial color="#7fbfb4" roughness={0.6} /></mesh>
    </group>)}
    <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 3.2, 8]}><planeGeometry args={[12, 8]} /><meshStandardMaterial color="#f4f1ea" roughness={0.9} /></mesh>
    {[-2, 2].map((x) => [3, 7].map((z) => <mesh key={x + "|" + z} position={[x, 3.19, z]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[1.2, 0.5]} /><meshStandardMaterial color="#ffffff" emissive="#fff6e6" emissiveIntensity={2.2} /></mesh>))}
  </>;
};

/** Rua de asfalto: agregado com relevo, rachaduras e remendos; trilhas mais escuras onde passam as rodas. */
const Asfalto: React.FC = () => {
  const k = useMemo(() => { const tx = texturaRica("asfalto", "#7a7774", [26, 1.15], 1.5, 512); return tx; }, []);
  return <>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, -4.6]} receiveShadow><planeGeometry args={[60, 2.6]} /><meshStandardMaterial {...k} roughness={0.95} /></mesh>
    {[-4.2, -5.0].flatMap((z) => [-0.2, 0.2].map((o) => <mesh key={z + "|" + o} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.014, z + o]}><planeGeometry args={[60, 0.16]} /><meshStandardMaterial color="#2b2a28" transparent opacity={0.18} roughness={0.6} depthWrite={false} /></mesh>))}
  </>;
};

const EstrelasPiscando: React.FC<{ t: number }> = ({ t }) => {
  const pts = useMemo(() => { const r = aleatorio(7); return Array.from({ length: 160 }, () => [(r() - 0.5) * 80, 4 + r() * 30, -20 - r() * 30] as V3); }, []);
  return <>{pts.map((p, i) => <mesh key={i} position={p}><sphereGeometry args={[0.06 + (i % 3) * 0.03, 6, 6]} /><meshBasicMaterial color={new THREE.Color("#ffffff").multiplyScalar(0.55 + 0.45 * Math.sin(t * 3 + i * 1.7))} /></mesh>)}</>;
};

// ---------------------------------------------------------------- tomadas
type Ator = { i: number; x: number; z: number; rumo: number; acao: string; alt: number; hy: number; fig?: Personagem };
const cabeca = (a: Ator): V3 => [a.x, a.hy, a.z];
const frente = (a: Ator, k = 0.62): [number, number] => { const fx = Math.sin(a.rumo) * k, fz = Math.cos(a.rumo) * k + (1 - k); const n = Math.hypot(fx, fz) || 1; return [fx / n, fz / n]; };
type Tom = (kk: number) => Cam;
const geral = (cx: number): Tom => (kk) => ({ pos: [cx + lerp(-1.3, 1.3, kk), 3.3, 9.6], alvo: [cx, 1.3, -1.5], fov: 44 });
const medio = (as: Ator[]): Tom => (kk) => {
  const cx = as.reduce((m, a) => m + a.x, 0) / as.length, cz = as.reduce((m, a) => m + a.z, 0) / as.length;
  const xs = as.map((a) => a.x), al = Math.max(...as.map((a) => a.alt)), d = Math.max(5.2, Math.min(10, (Math.max(...xs) - Math.min(...xs) + 1.7) / 0.41)) * (1 - 0.05 * kk);
  return { pos: [cx + 0.5, 1.45 * al + 0.35, cz + d], alvo: [cx, 1.2 * al, cz], fov: 40 };
};
const close = (a: Ator, roll = 0): Tom => (kk) => { const [fx, fz] = frente(a), h = cabeca(a), d = 3.1 * a.alt * (1 - 0.06 * kk); return { pos: [h[0] + fx * d, h[1] + 0.12, h[2] + fz * d], alvo: [h[0], h[1] - 0.14 * a.alt, h[2]], fov: 34, roll }; };
const baixo = (a: Ator): Tom => (kk) => { const [fx, fz] = frente(a), h = cabeca(a), d = 3.4 * a.alt * (1 - 0.05 * kk); return { pos: [a.x + fx * d, 0.5, a.z + fz * d], alvo: [h[0], h[1] * 0.78, h[2]], fov: 44 }; };
const alto = (a: Ator): Tom => (kk) => { const [fx, fz] = frente(a), d = 3.6 * a.alt; return { pos: [a.x + fx * d, a.hy + 2.9 - kk * 0.3, a.z + fz * d], alvo: [a.x, a.hy * 0.55, a.z], fov: 40 }; };
const orbita = (a: Ator): Tom => (kk) => { const h = cabeca(a), ang = a.rumo * 0.5 + lerp(-0.55, 0.45, kk), d = 3.7 * a.alt; return { pos: [h[0] + Math.sin(ang) * d, h[1] * 0.85, h[2] + Math.cos(ang) * d], alvo: [h[0], h[1] * 0.78, h[2]], fov: 38 }; };
const ombro = (fala: Ator, ouve: Ator): Tom => (kk) => {
  const dx = ouve.x - fala.x, dz = ouve.z - fala.z, n = Math.hypot(dx, dz) || 1, fx = dx / n, fz = dz / n;
  let px = -fz, pz = fx; if (pz < 0) { px = -px; pz = -pz; } // do lado da câmera
  const h = cabeca(ouve), hf = cabeca(fala), d = 2.3 + kk * 0.1;
  return { pos: [h[0] + fx * d + px * 1.0, h[1] + 0.3, h[2] + fz * d + pz * 1.0], alvo: [hf[0], hf[1] - 0.2, hf[2]], fov: 36 };
};
const seguir = (a: Ator): Tom => () => ({ pos: [a.x - 0.3, 1.5 * a.alt, a.z + 4.8], alvo: [a.x + 0.35, 1.1 * a.alt, a.z], fov: 40 });
// corpo inteiro (senta, deita, ajoelha): câmera de frente, à meia altura, acima da grama
const inteiro = (a: Ator): Tom => (kk) => ({ pos: [a.x + lerp(0.5, -0.3, kk), 1.35, a.z + 4.6], alvo: [a.x, 0.62 * a.alt, a.z], fov: 42 });
const lateral = (a: Ator): Tom => (kk) => ({ pos: [a.x - 2.6 + kk * 0.6, 0.95, a.z + 3.6], alvo: [a.x + 0.3, 1.2 * a.alt, a.z], fov: 42 });

export const CenaView3D: React.FC<{ c: Cena; personagens: Personagem[]; palavras: Palavra[]; dur: number; estilo?: Estilo }> = ({ c, personagens, palavras, dur, estilo = "3d" }) => {
  const tema = TEMAS_3D[estilo] || TEMAS_3D["3d"]!;
  const principal = personagens[0]?.id;
  // só o personagem principal (1º do plano) usa o boneco do tema; os outros usam BonecoOutros (se o tema tiver)
  const Boneco = useMemo(() => { const C: React.FC<BonecoProps> = (p) => { const B = tema.BonecoOutros && p.per.id !== principal ? tema.BonecoOutros : tema.Boneco; return <B {...p} />; }; return C; }, [tema, principal]);
  const frame = useCurrentFrame(); const { fps, width, height } = useVideoConfig();
  const t = frame / fps, k = Math.min(1, frame / Math.max(1, dur));
  const per = useMemo(() => Object.fromEntries(personagens.map((p) => [p.id, p])), [personagens]);
  const quem = (c.quem || []).filter((id) => per[id]);
  const P = (i: number) => per[quem[i]] || personagens[0];
  const falante = (i: number) => (c.fala ? quem[i] === c.fala : i === 0);
  const v = Math.floor(Math.abs(c.ini * 7.31 + c.tipo.length * 3)) % 3;
  const obj = (c.objeto || "estrela") as Objeto;
  const giro = frame / 30;

  // ---------- arranjo
  const atores: Ator[] = []; let extra: React.ReactNode = null;
  const A = (i: number, x: number, z: number, rumo: number, acao: string) => { if (P(i)) { const alt = P(i).altura ?? 1; atores.push({ i, x, z, rumo, acao, alt, hy: (tema.cabecaY ?? 1.94) * alt }); } };
  const ped = (x: number, z: number, cor: string, atraso: number, filho: React.ReactNode, key: number) => <Peca key={key} x={x} z={z} atraso={atraso}><mesh position={[0, 0.25, 0]} castShadow receiveShadow><cylinderGeometry args={[0.55, 0.62, 0.5, 24]} /><meshStandardMaterial color={cor} roughness={0.6} /></mesh><group position={[0, 1.15, 0]}>{filho}</group></Peca>;
  switch (c.tipo) {
    case "gancho": case "fala": case "virada": A(0, 0, 0, 0, c.tipo === "virada" ? "surpreso" : c.acao || "parado"); if (quem[1]) A(1, 1.35, -1.1, -0.5, "parado"); break;
    case "dialogo": A(0, -0.62, 0.1, 0.95, c.acao || "parado"); A(1, 0.62, -0.1, -0.95, "parado"); break;
    case "lugar": if (quem.length) A(0, lerp(-2.5, 2.5, k), 1.0, 1.1, "anda"); break;
    case "objeto": extra = <Peca x={0.25} y={1.25 + Math.sin(frame / 12) * 0.08} atraso={3}><ObjetoDestaque qual={obj} giro={giro} /></Peca>; A(0, -1.0, 0.4, 0.5, c.acao || "aponta"); break;
    case "numero": { const n = Math.max(1, Math.min(12, parseInt(String(c.numero || "").replace(/\D/g, "")) || 6)); extra = Array.from({ length: n }, (_, i) => <Peca key={i} x={(i % 4 - 1.5) * 1.0} z={-1.2 - Math.floor(i / 4) * 1.1} escala={0.55} atraso={6 + i * 3}><group position={[0, 0.5, 0]}><ObjetoDestaque qual={obj} giro={giro + i} /></group></Peca>); A(0, 1.4, 1.0, -0.4, c.acao || "comemora"); break; }
    case "lista": { const n = Math.max(1, (c.itens || []).slice(0, 3).length); extra = Array.from({ length: n }, (_, i) => ped((i - (n - 1) / 2) * 1.6, -0.6, ["#ffd166", "#06d6a0", "#ef476f"][i], Math.round(dur * (i / n)) + 3, <group scale={0.6}><ObjetoDestaque qual={obj} giro={giro} /></group>, i)); A(0, -2.4, 0.9, 0.7, "aponta"); break; }
    case "comparacao": extra = [c.a, c.b].map((l, i) => l?.personagem && per[l.personagem]
      ? <Boneco key={i} per={per[l.personagem]} x={i ? 1 : -1} z={0} rumo={i ? -0.35 : 0.35} acao="parado" t={t} fala={0} escala={1} pose={{ semente: i * 5 }} />
      : ped(i ? 1 : -1, 0, i ? "#ef476f" : "#118ab2", 4 + i * 10, <group scale={0.65}><ObjetoDestaque qual={(l?.objeto || (i ? "planeta" : "estrela")) as Objeto} giro={giro} /></group>, i)); break;
    case "linhaDoTempo": { const n = Math.max(2, (c.anos || []).slice(0, 4).length); extra = Array.from({ length: n }, (_, i) => ped(-4.5 + (9 * i) / (n - 1), -0.5, "#f4a261", Math.round(dur * (i / n)), <group scale={0.5}><ObjetoDestaque qual={i === n - 1 ? "trofeu" : "relogio"} giro={giro} /></group>, i)); A(0, lerp(-4.5, 4.5, k), 1.0, 1.1, "anda"); break; }
    case "acao": { const move = !c.acao || c.acao === "anda" || c.acao === "corre"; A(0, move ? lerp(-2.2, 2.2, k) : 0, 0.3, move ? 1.1 : rumoDaAcao(c.acao), c.acao || "corre"); break; }
    case "final": if (quem[1]) { A(0, -0.6, 0, 0.25, "acena"); A(1, 0.6, -0.2, -0.25, "acena"); } else A(0, 0, 0, 0, "acena"); break;
  }
  // tipos novos (tiposCenaCatalogo.ts): atores e objetos vêm da ficha
  const arrT = arranjoTipo(c, k, quem.length, (id) => quem.indexOf(id));
  if (arrT) { arrT.atores.forEach((a) => { if (!a.fig) A(a.i, a.x, a.z, a.rumo, a.acao); else { const alt = a.fig.altura ?? 1; atores.push({ i: -1, x: a.x, z: a.z, rumo: a.rumo, acao: a.acao, alt, hy: (tema.cabecaY ?? 1.94) * alt, fig: a.fig }); } }); const atr = atrasoObjetos(c, dur);
    extra = arrT.objetos.map((o, j) => { const at = o.atraso || atr[+o.chave.slice(1)] || 3; const filho = <group scale={o.escala}><ObjetoDestaque qual={o.qual} giro={giro + j} /></group>;
      return o.pedestal ? ped(o.x, o.z, o.pedestal, at, filho, j) : <Peca key={j} x={o.x} y={1.25 + o.y + Math.sin(frame / 12) * 0.08} z={o.z} atraso={at}>{filho}</Peca>; }); }

  // ---------- tomadas (cortes secos entre ângulos)
  const fa = atores.find((a) => falante(a.i)) || atores[0], ou = atores.find((a) => a !== fa);
  let lista: Tom[] | null = null;
  if (fa) switch (c.tipo) {
    case "gancho": lista = [[baixo(fa), close(fa)], [geral(fa.x), close(fa)], [medio(atores), close(fa, 0.12)]][v]; break;
    case "fala": lista = [[geral(fa.x), close(fa), medio(atores)], [medio(atores), close(fa), orbita(fa)], [baixo(fa), close(fa), alto(fa)]][v]; break;
    case "dialogo": if (ou) lista = [[medio(atores), ombro(fa, ou), close(ou)], [ombro(fa, ou), close(fa), ombro(ou, fa)], [close(fa), ombro(fa, ou), medio(atores)]][v]; break;
    case "lugar": lista = v === 1 ? [geral(fa.x), lateral(fa)] : [geral(fa.x), seguir(fa)]; break;
    case "acao": lista = fa.acao === "anda" || fa.acao === "corre" ? [seguir(fa), lateral(fa), geral(fa.x)] : pedeCorpoInteiro(fa.acao) ? [inteiro(fa), orbita(fa)] : [baixo(fa), close(fa), orbita(fa)]; break;
    case "linhaDoTempo": lista = [seguir(fa), lateral(fa)]; break;
    case "virada": lista = [close(fa, 0.14), baixo(fa)]; break;
    case "objeto": lista = [(kk) => ({ pos: [-0.35 + kk * 0.3, 1.9, 4.9], alvo: [-0.35, 1.2, 0.2], fov: 40 }), close(fa)]; break;
    case "final": lista = atores.length > 1 ? [medio(atores), alto(fa)] : [close(fa), medio(atores)]; break;
  }
  let cam: Cam;
  if (lista) { const n = Math.max(1, Math.min(lista.length, Math.round(dur / fps / 1.5))); const idx = Math.min(n - 1, Math.floor(k * n)); cam = lista[idx](k * n - idx); }
  else cam = camTipo(c, k, frame, atores.map((a) => ({ x: a.x, z: a.z, alt: a.hy / UNID_3D.cabeca })), UNID_3D) || cameraCena(c, k, frame, dur, 1);
  if (c.tipo === "virada" && frame < 16) { const r = Math.sin(frame * 2.3) * 0.06 * (1 - frame / 16); cam = { ...cam, pos: [cam.pos[0] + r, cam.pos[1] + r * 0.6, cam.pos[2]] }; }
  // câmera na mão bem leve
  const m = (a: number, b: number) => Math.sin(frame * a + c.ini) * 0.6 + Math.sin(frame * b + c.ini * 1.7) * 0.4;
  cam = { ...cam, pos: [cam.pos[0] + m(0.031, 0.073) * 0.02, cam.pos[1] + m(0.027, 0.061) * 0.015, cam.pos[2]], roll: (cam.roll || 0) + m(0.019, 0.043) * 0.004 };
  // hospital é interno: a câmera fica abaixo do teto e dentro da sala
  if (c.lugar === "estacao" && !atores.length) cam = { pos: [lerp(-8.5, -7, k), lerp(-0.6, 0.2, k), lerp(12, 10.5, k)], alvo: [0.9, -0.6, 0], fov: 40 };
  else if (c.lugar === "estacao") cam = { ...cam, pos: [Math.max(-2.55, Math.min(2.55, cam.pos[0])), Math.min(2.85, cam.pos[1]), Math.min(10.5, cam.pos[2])] };
  if (c.lugar === "hospital") cam = { ...cam, pos: [Math.max(-5.2, Math.min(5.2, cam.pos[0])), Math.min(2.85, cam.pos[1]), Math.min(10.5, cam.pos[2])] };
  if (receitaInterna(c.lugar)) cam = { ...cam, pos: [Math.max(-5.3, Math.min(5.3, cam.pos[0])), Math.min((RECEITAS[c.lugar!].sala!.altura ?? 3.6) - 0.5, cam.pos[1]), Math.min(11.6, cam.pos[2])] }; // salas-receita: câmera dentro

  const pele = PELES[estilo];
  const amb = ambiente(c.lugar || "campo", c.hora || "dia", "3d");
  const luzReal = !!tema.luzReal && !solDe(c.hora || "dia", c.lugar || "campo").noite && c.lugar !== "hospital" && c.lugar !== "estacao" && !receitaInterna(c.lugar) && RECEITAS[c.lugar || ""]?.hora !== "noite" && !RECEITAS[c.lugar || ""]?.ceuProprio;
  const foco = Math.hypot(cam.pos[0] - cam.alvo[0], cam.pos[1] - cam.alvo[1], cam.pos[2] - cam.alvo[2]);
  const b = bocaEm(palavras, c.ini + t);
  return (
    <EstiloCtx.Provider value={{ estilo, pele }}>
      <AbsoluteFill style={{ background: `linear-gradient(to bottom, ${amb.ceu[0]}, ${amb.ceu[1]} 62%)` }}>
        <ThreeCanvas width={width} height={height} shadows gl={{ alpha: true, antialias: true, preserveDrawingBuffer: true }} camera={{ fov: cam.fov, position: cam.pos, near: 0.1, far: 200 }}>
          <EstiloCtx.Provider value={{ estilo, pele }}>
            <Camera cam={cam} />
            {c.lugar === "hospital" ? <MundoHospital t={t} /> : c.lugar === "estacao" ? (atores.length ? <EstacaoDentro t={t} novas={c.objeto === "estrela"} /> : <EstacaoFora t={t} jato={c.objeto === "estrela" ? Math.min(1, k * 2.5) : 0} />) : temReceita(c.lugar) ? <MundoReceita lugar={c.lugar!} modo="rico" tecnica={estilo} hora={c.hora} est={c.estacao} t={t} /> : <Mundo3DVivo c={c} t={t} tema={tema} />}
            {extra}
            {atores.map((a, idx) => {
              const fala = falante(a.i);
              return <Boneco key={idx} per={a.fig || P(a.i)} x={a.x} z={a.z} rumo={a.rumo} acao={a.acao} t={t + idx * 0.37} fala={0} escala={1}
                pose={{ boca: fala ? b.boca : "fecha", silaba: b.silaba, ouvindo: !fala && c.tipo === "dialogo", semente: idx * 3 + quem.length,
                  vel: c.tipo === "lugar" ? (5 * fps) / Math.max(1, dur) : c.tipo === "linhaDoTempo" ? (9 * fps) / Math.max(1, dur) : c.tipo === "acao" && (a.acao === "anda" || a.acao === "corre") ? (4.4 * fps) / Math.max(1, dur) : velTipo(c, idx, dur, fps) }} />;
            })}
            {pele.pos && <Pos largura={width} altura={height} op={{ ...pele.pos, foco, bloom: c.hora === "noite" || c.hora === "anoitecer" || c.lugar === "espaco" || c.lugar === "estacao" ? (tema.luzReal ? 0.3 : 0.45) : pele.pos.bloom, limiar: 1.6, envProprio: luzReal, tom: tema.luzReal ? "neutro" : "aces", cor: tema.luzReal ? { sat: 1.12, contraste: 1.06 } : undefined, exposicao: tema.luzReal ? (luzReal ? 0.78 : 1.0) : pele.pos.exposicao }} />}
          </EstiloCtx.Provider>
        </ThreeCanvas>
        <Acabamento estilo={estilo} virada={c.tipo === "virada"} />
        <Letreiros c={c} estilo={estilo} dur={dur} />
      </AbsoluteFill>
    </EstiloCtx.Provider>
  );
};
