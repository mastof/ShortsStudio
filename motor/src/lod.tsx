// Nível de detalhe por distância da câmera (LOD). O que está perto ganha mais polígonos e textura de
// resolução maior; o que está longe fica simples (menos folhas, tubos com menos lados, textura pequena e
// sem sombra projetada), o que deixa o quadro mais rico onde o olho está e a renderização mais rápida.
// A câmera é posta no render (Camera em cena3d.tsx é o primeiro filho), então aqui ela já está no lugar.
import { useThree } from "@react-three/fiber";
import * as THREE from "three";

/** 0 = perto (detalhe máximo), 1 = meio, 2 = longe */
export type Nivel = 0 | 1 | 2;
/** limites em unidades do mundo (os personagens têm ~1.9 de altura) */
export const PERTO = 15, MEIO = 32;
const v = new THREE.Vector3();

export function nivelPorDistancia(d: number, perto = PERTO, meio = MEIO): Nivel { return d < perto ? 0 : d < meio ? 1 : 2; }

/** nível de uma peça em coordenadas locais de um grupo com escala uniforme `escala` na origem */
export function useNivel(x: number, y: number, z: number, escala = 1, perto = PERTO, meio = MEIO): Nivel {
  const { camera } = useThree();
  return nivelPorDistancia(camera.position.distanceTo(v.set(x * escala, y * escala, z * escala)), perto, meio);
}

/** resolução de textura para o nível */
export const RES: Record<Nivel, number> = { 0: 512, 1: 256, 2: 96 };
