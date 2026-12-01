// Luz realista para os temas 3D: céu físico (espalhamento atmosférico de Rayleigh/Mie, disco do sol e nuvens
// do próprio shader do three), a luz ambiente vem DESSE céu (mapa de ambiente gerado dele, então o plástico
// reflete o céu certo da hora), o sol muda de altura, direção, cor e força conforme a hora, e a neblina pega a
// cor do horizonte. À noite o céu físico some e fica o céu noturno com lua e estrelas (cena3d.tsx).
import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { Sky } from "three/examples/jsm/objects/Sky.js";

type V3 = [number, number, number];
export type Sol = { dir: V3; elev: number; cor: string; forca: number; noite: boolean; baixo: boolean; horizonte: string; turb: number; ray: number; amb: number; neblina: [number, number]; preenche: number };

/** Sol da hora: elevação (graus), direção (de onde vem), cor (mais quente quanto mais baixo) e força. */
export function solDe(hora: string, lugar: string): Sol {
  const noite = hora === "noite" || lugar === "espaco";
  const tab: Record<string, [number, number, string, number, string, number, number]> = {
    // elevação, azimute (graus, 0 = vem da frente-direita), cor, força, horizonte, turvação, rayleigh
    manha: [11, -60, "#ffc58f", 2.4, "#f1d9c6", 5.5, 2.4],
    dia: [52, 35, "#fff1dc", 2.3, "#c4dbef", 2.2, 1.2],
    tarde: [13, 70, "#ffb070", 2.5, "#f3c9a1", 6.5, 2.8],
    anoitecer: [2.5, 80, "#ff8a50", 1.9, "#d99a86", 9, 3.4],
    noite: [-10, 20, "#9fb4ff", 0.6, "#1c2340", 1, 0.3],
  };
  const [el, az, cor0, forca0, hor, turb, ray] = tab[noite ? "noite" : hora] || tab.dia; const forca = forca0;
  const kk = Math.max(0, Math.min(1, el / 35)); const s = kk * kk * (3 - 2 * kk);
  const cor = noite ? cor0 : "#" + new THREE.Color(1, 0.55 + 0.42 * s, 0.28 + 0.64 * s).lerp(new THREE.Color(cor0), 0.4).getHexString();
  const e = (Math.max(el, noite ? 38 : 8) * Math.PI) / 180, a = (az * Math.PI) / 180; // à noite a "luz da lua" vem do alto
  const dir: V3 = [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)];
  const amb = ({ manha: 0.6, dia: 0.32, tarde: 0.55, anoitecer: 0.85 }[hora as "dia"] ?? 0.5) * (lugar === "floresta" ? 0.45 : 1); // sob o dossel o céu ilumina pouco: sombra e luz recortada ganham força
  const preenche = lugar === "floresta" && !noite ? 0.35 : 1; // sob o dossel quase não há luz de céu: a sombra fica funda
  return { preenche, dir, elev: el, cor, forca, noite, baixo: el < 20 && !noite, horizonte: lugar === "deserto" && !noite ? "#" + new THREE.Color(hor).lerp(new THREE.Color("#f3cdb2"), 0.6).getHexString() : lugar === "floresta" && !noite ? "#" + new THREE.Color(hor).lerp(new THREE.Color("#e6e4c6"), 0.5).getHexString() : hor, turb: lugar === "deserto" ? Math.max(turb, 10) : turb, ray: lugar === "deserto" ? Math.max(ray, 2.6) : ray, amb, neblina: lugar === "deserto" && !noite ? [30, 120] : lugar === "floresta" && !noite ? [20, 95] : hora === "dia" ? [50, 170] : [34, 130] };
}

/** Céu físico + mapa de ambiente gerado dele + neblina da cor do horizonte. */
export const CeuFisico: React.FC<{ sol: Sol; t: number; nuvens?: number }> = ({ sol, t, nuvens = 0.45 }) => {
  const { gl, scene } = useThree();
  const ceu = useMemo(() => { const s = new Sky(); s.scale.setScalar(170); s.frustumCulled = false; s.renderOrder = -1; (s.material as THREE.ShaderMaterial).depthWrite = false; return s; }, []);
  const u = (ceu.material as THREE.ShaderMaterial).uniforms;
  const pos = new THREE.Vector3(...sol.dir).normalize();
  // elevação real do sol no céu (a luz pode vir de outro ângulo para as sombras ficarem bonitas)
  const el = (sol.elev * Math.PI) / 180, az = Math.atan2(sol.dir[0], sol.dir[2]);
  pos.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
  u.sunPosition.value.copy(pos);
  u.turbidity.value = sol.turb; u.rayleigh.value = sol.ray; u.mieCoefficient.value = 0.006; u.mieDirectionalG.value = 0.84;
  u.cloudCoverage.value = nuvens; u.cloudDensity.value = 0.5; u.cloudScale.value = 0.00025; u.time.value = t * 40;
  // luz ambiente vinda do céu (refeita só quando a hora muda)
  useMemo(() => {
    const pm = new THREE.PMREMGenerator(gl); const sc = new THREE.Scene(); const c = ceu.clone(); c.scale.setScalar(50); sc.add(c);
    const rt = pm.fromScene(sc, 0.02, 0.1, 100);
    scene.environment = rt.texture; scene.environmentIntensity = sol.amb;
    pm.dispose();
  }, [gl, scene, ceu, sol.elev, sol.turb, sol.ray, sol.amb]);
  scene.fog = new THREE.Fog(sol.horizonte, sol.neblina[0], sol.neblina[1]);
  return <primitive object={ceu} />;
};

/** Luzes do sol (ou da lua) para o céu físico: chave com sombra suave, contraluz da cor oposta, céu/chão fraco. */
export const LuzesReais: React.FC<{ sol: Sol; chao: string }> = ({ sol, chao }) => {
  const d = sol.dir, k = 60; // longe o bastante para o dossel alto também projetar sombra
  return <>
    <hemisphereLight args={[sol.noite ? "#3a4a8a" : "#bcd8ff", chao, (sol.noite ? 0.35 : 0.3) * sol.preenche]} />
    {/* preenchimento frio do lado oposto ao sol: a sombra fica azulada em vez de só escura */}
    <directionalLight position={[-d[0] * 20, 6, -d[2] * 20 + 12]} intensity={(sol.noite ? 0.25 : sol.forca * 0.28) * sol.preenche} color="#7fa6d8" />
    <ambientLight intensity={(sol.noite ? 0.12 : 0.18) * sol.preenche} color="#c9dcf2" />
    <directionalLight position={[d[0] * k, d[1] * k, d[2] * k]} intensity={sol.forca} color={sol.cor} castShadow
      shadow-mapSize={[4096, 4096]} shadow-camera-left={-24} shadow-camera-right={24} shadow-camera-top={24} shadow-camera-bottom={-24}
      shadow-camera-near={8} shadow-camera-far={92} shadow-bias={-0.0002} shadow-normalBias={0.025} shadow-radius={4} />
    <directionalLight position={[-d[0] * 10, 4, -d[2] * 10 - 6]} intensity={(sol.noite ? 0.5 : sol.baixo ? 0.9 : 0.45) * sol.preenche} color={sol.noite ? "#6f7fff" : sol.baixo ? "#ffd2a8" : "#dbeaff"} />
  </>;
};
