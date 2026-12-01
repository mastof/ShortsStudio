// Acabamento de cinema para o 3D e o papercraft: luz de estúdio refletida (RoomEnvironment), tom ACES,
// oclusão de ambiente (GTAO: escurece cantos e contatos), desfoque de lente focado no alvo da câmera
// (Bokeh: no papel vira "lente de miniatura") e um brilho leve nas luzes. Tudo do próprio three (addons).
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { GTAOPass } from "three/examples/jsm/postprocessing/GTAOPass.js";
import { BokehPass } from "three/examples/jsm/postprocessing/BokehPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

export type OpcoesPos = { foco: number; abertura: number; bloom: number; ao: boolean; ambiente: number; exposicao: number; limiar?: number;
  /** a cena já pôs a luz ambiente dela (céu físico): não troca pela luz de estúdio */ envProprio?: boolean; tom?: "aces" | "neutro";
  /** acabamento de cor depois do brilho: saturação e contraste (1 = sem mudança) */ cor?: { sat: number; contraste: number } };

export const Pos: React.FC<{ largura: number; altura: number; op: OpcoesPos }> = ({ largura, altura, op }) => {
  const { gl, scene, camera } = useThree();
  // luz refletida de estúdio (deixa o material "de verdade" sem precisar de imagem HDR)
  useMemo(() => {
    gl.toneMapping = op.tom === "neutro" ? THREE.NeutralToneMapping : THREE.ACESFilmicToneMapping; // aplicado pelo OutputPass no fim
    gl.outputColorSpace = THREE.SRGBColorSpace;
    gl.shadowMap.type = THREE.PCFSoftShadowMap;
    if (op.envProprio) return;
    const pm = new THREE.PMREMGenerator(gl);
    scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = op.ambiente;
    pm.dispose();
  }, [gl, scene, op.ambiente, op.envProprio, op.tom]);

  const comp = useMemo(() => {
    const c = new EffectComposer(gl);
    c.setPixelRatio(1); c.setSize(largura, altura);
    c.addPass(new RenderPass(scene, camera));
    if (op.ao) { const ao = new GTAOPass(scene, camera, largura, altura); ao.blendIntensity = op.envProprio ? 1.0 : 0.85; ao.updateGtaoMaterial({ radius: op.envProprio ? 0.5 : 0.35, distanceExponent: 1.4, thickness: 1, scale: 1 }); c.addPass(ao); }
    const bokeh = new BokehPass(scene, camera, { focus: op.foco, aperture: op.abertura, maxblur: 0.012 });
    if (op.abertura > 0) c.addPass(bokeh);
    if (op.bloom > 0) c.addPass(new UnrealBloomPass(new THREE.Vector2(largura, altura), op.bloom, 0.35, op.limiar ?? 0.97));
    if (op.cor) c.addPass(new ShaderPass({
      uniforms: { tDiffuse: { value: null }, sat: { value: op.cor.sat }, con: { value: op.cor.contraste } },
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
      fragmentShader: "uniform sampler2D tDiffuse; uniform float sat; uniform float con; varying vec2 vUv; void main(){ vec4 c = texture2D(tDiffuse, vUv); float l = dot(c.rgb, vec3(0.2126,0.7152,0.0722)); c.rgb = mix(vec3(l), c.rgb, sat); c.rgb = (c.rgb - 0.18) * con + 0.18; gl_FragColor = max(c, 0.0); }",
    }));
    const out = new OutputPass(); c.addPass(out);
    (c as unknown as { bokeh: BokehPass }).bokeh = bokeh;
    return c;
  }, [gl, scene, camera, largura, altura, op.ao, op.abertura, op.bloom, op.limiar, op.envProprio, op.cor?.sat, op.cor?.contraste]);

  useEffect(() => () => comp.dispose(), [comp]);
  gl.toneMappingExposure = op.exposicao;
  // foco acompanha o alvo da câmera a cada quadro
  const b = (comp as unknown as { bokeh: BokehPass }).bokeh;
  (b.uniforms as Record<string, { value: number }>)["focus"].value = op.foco;
  // prioridade 1: o r3f deixa de desenhar sozinho e quem desenha é o compositor
  useFrame(() => { comp.render(); }, 1);
  return null;
};
