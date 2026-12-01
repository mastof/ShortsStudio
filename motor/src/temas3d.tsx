// Registro dos temas 3D. A cena 3D (cena3d.tsx), a câmera por tomadas, a atuação (anim3d.ts), as reações
// (reacao3d.tsx) e a vida do mundo (vida3d.tsx) são as mesmas para todos; cada tema só traz o BONECO (que
// desenha a pose do núcleo comum) e o KIT de mundo (árvore, casa, chão...). Para um tema novo (voxel,
// massinha...): escreva o boneco e o kit e acrescente uma linha em TEMAS_3D.
import React from "react";
import * as THREE from "three";
import type { Estilo, Personagem, Lugar } from "./tipos";
import { ExtrasBlocos } from "./detalhesBlocos";
import { TerrenoBlocos, CLAREIRAS_FIXAS, type Clareira } from "./terrenoBlocos";
import { alturaLisa, geoMontanha } from "./terrenoLiso";
import { texturaRica } from "./texturas";
import { aleatorio } from "./tempo";
import { Boneco3DCartoon, type Pose3D } from "./boneco3d";
import { BonecoBlocos } from "./bonecoBlocos";
import { BonecoPalito } from "./bonecoPalito";
import { BonecoCartao } from "./cartao";
import { Arvore3D, Casa3D, Predio3D, Montanha3D, Pedra3D, Nuvem3D, Chao3D } from "./mundo3d";
import { Flor3D, Moita3D, Cerca3D, Poste3D, Cachorro3D } from "./vida3d";
import { Palmeira, Cacto, Castelo } from "./kit";
import { ArvoreBlocos, CasaBlocos, PredioBlocos, MontanhaBlocos, PedraBlocos, NuvemBlocos, FlorBlocos, MoitaBlocos, PosteBlocos, PalmeiraBlocos, CactoBlocos, CasteloBlocos, Cachorro3DBlocos, ChaoBlocos } from "./mundoBlocos";
import { ArvoreFolhas, ArbustoFolhas, PinheiroCartoon, PedraCartoon, FlorCartoon, chaoPintado } from "./arvoreCartoon";

export type BonecoProps = { per: Personagem; x: number; z: number; rumo: number; acao: string; t: number; fala: number; escala: number; pose?: Pose3D };
export type Kit = {
  Arvore: React.FC<{ cor?: string; pinheiro?: boolean; semente?: number; detalhe?: number }>;
  Casa: React.FC<{ cor?: string; telhado?: string; noite?: boolean }>;
  Predio: React.FC<{ cor?: string; andares?: number; noite?: boolean }>;
  Montanha: React.FC<{ cor?: string; neve?: boolean; semente?: number }>;
  Pedra: React.FC<{ cor?: string; semente?: number }>;
  Nuvem: React.FC<{ semente?: number }>;
  Flor: React.FC<{ cor: string; t: number; x: number }>;
  Moita: React.FC<{ cor: string; semente: number; flor?: string; detalhe?: number }>;
  Cerca: React.FC<{ x0: number; x1: number; z: number; cor: string }>;
  Poste: React.FC<{ noite: boolean }>;
  Palmeira: React.FC; Cacto: React.FC; Castelo: React.FC;
  Cachorro: React.FC<{ t: number; cor?: string; z?: number }>;
  Chao: React.FC<{ cor: string; cor2: string; grama: boolean; semente?: number }>;
};
export { CLAREIRAS_FIXAS };
export type ExtrasProps = { lugar: Lugar; hora: string; est: string; t: number; noite: boolean; neve: boolean; escala?: number };
/** Extras: detalhes e vida próprios do tema (opcional), desenhados junto com o mundo. */
export type Tema3D = {
  Boneco: React.FC<BonecoProps>; kit: Kit; chamine: [number, number, number]; Extras?: React.FC<ExtrasProps>;
  /** relevo opcional: o chão com morros e a altura dele em (x, z) para assentar as peças pequenas */
  Terreno?: React.FC<{ lugar: string; neve: boolean; clareiras: Clareira[]; t: number; noite?: boolean; escala?: number }>;
  altura?: (lugar: string, x: number, z: number, clareiras: Clareira[]) => number;
  /** tipos de peça do montarLugar que o tema substitui pelos seus extras, por lugar */
  semItens?: Record<string, string[]>;
  /** luz realista: céu físico, ambiente vindo do céu, sol por hora (luz3d.tsx) */
  luzReal?: boolean;
  /** proporção: o mundo (terreno, construções, árvores, props) cresce em volta dos personagens */
  escalaMundo?: number;
  /** crescimento extra por tipo de peça (ex.: casa maior para a porta ficar na altura da pessoa) */
  escalaItem?: Record<string, number>;
  /** boneco dos personagens que não são o principal (o principal usa Boneco) */
  BonecoOutros?: React.FC<BonecoProps>;
  /** altura do centro da cabeça (alt 1) para as tomadas de câmera; padrão 1.94 */
  cabecaY?: number;
  /** ambiente vivo: sombras de nuvem, pólen, raios de sol, bichos e chão rico (ambienteVivo.tsx) */
  vivo?: boolean;
};

const KIT_DESENHO: Kit = {
  Arvore: Arvore3D, Casa: Casa3D, Predio: Predio3D, Montanha: Montanha3D, Pedra: Pedra3D, Nuvem: Nuvem3D,
  Flor: Flor3D, Moita: Moita3D, Cerca: Cerca3D, Poste: Poste3D, Cachorro: Cachorro3D, Chao: Chao3D,
  Palmeira: () => <Palmeira />, Cacto: () => <Cacto />, Castelo: () => <Castelo />,
};
const geoMontCache = new Map<string, THREE.BufferGeometry>();
const MontanhaRica: React.FC<{ cor?: string; neve?: boolean; semente?: number }> = ({ neve = true, semente = 1 }) => {
  const k = semente + "|" + neve; if (!geoMontCache.has(k)) geoMontCache.set(k, geoMontanha(2.8, 3.6, semente * 0.7, !!neve, aleatorio(semente + 9)));
  const rocha = texturaRica("rocha", "#ffffff", [8, 5], 1.4);
  return <mesh geometry={geoMontCache.get(k)} position={[0, 1.8, 0]} castShadow receiveShadow><meshStandardMaterial vertexColors map={rocha.map} normalMap={rocha.normalMap} roughness={0.92} /></mesh>;
};
/** Mundo 3D cartoon com textura (árvores de folhas, arbustos, pedras e flores cartoon, chão pintado),
 *  mantendo as construções de blocos texturizadas e os props. Só o personagem principal é de blocos. */
const KIT_CARTOON_TEX: Kit = {
  Arvore: ({ cor, pinheiro, semente, detalhe }) => pinheiro ? <PinheiroCartoon cor={cor === "#cfdde6" ? "#3f8f5a" : cor} semente={semente} neve={cor === "#cfdde6"} detalhe={detalhe} /> : <ArvoreFolhas cor={cor === "#e8eef4" ? "#dfe9f2" : cor === "#4caf50" || !cor ? "#5cbf3c" : cor} semente={semente} detalhe={detalhe} />,
  Casa: CasaBlocos, Predio: PredioBlocos, Montanha: MontanhaRica, Pedra: ({ cor, semente }) => <PedraCartoon cor={cor || "#9a96a3"} semente={semente} />, Nuvem: Nuvem3D,
  Flor: FlorCartoon, Moita: ({ cor, semente, flor, detalhe }) => <ArbustoFolhas cor={cor === "#4f9e4a" ? "#58b63e" : cor} semente={semente} flor={flor} detalhe={detalhe} />, Cerca: Cerca3D, Poste: PosteBlocos, Cachorro: Cachorro3D,
  Chao: ({ cor, cor2, grama }) => { const rel = texturaRica(grama ? "terra" : cor === "#f6f8fc" ? "neve" : "areia", "#ffffff", [60, 60], grama ? 1.3 : 0.55, 512); return <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -6]} receiveShadow><planeGeometry args={[200, 200]} /><meshStandardMaterial map={(() => { const t = chaoPintado(cor, cor2, grama ? "grama" : cor === "#f6f8fc" ? "neve" : "areia"); t.repeat.set(36, 36); return t; })()} normalMap={rel.normalMap} roughnessMap={rel.roughnessMap} normalScale={new THREE.Vector2(1.2, 1.2)} roughness={0.95} /></mesh>; },
  Palmeira: () => <Palmeira />, Cacto: () => <Cacto />, Castelo: CasteloBlocos,
};
const KIT_BLOCOS: Kit = {
  Arvore: ArvoreBlocos, Casa: CasaBlocos, Predio: PredioBlocos, Montanha: MontanhaBlocos, Pedra: PedraBlocos, Nuvem: NuvemBlocos,
  Flor: FlorBlocos, Moita: MoitaBlocos, Cerca: Cerca3D, Poste: PosteBlocos, Cachorro: Cachorro3DBlocos,
  Chao: ({ cor, cor2 }) => <ChaoBlocos cor={cor} cor2={cor2} />,
  Palmeira: PalmeiraBlocos, Cacto: CactoBlocos, Castelo: CasteloBlocos,
};

void KIT_BLOCOS;
/** Mundo 3D cartoon rico (texturas, terreno, vegetação, luz realista e ambiente vivo), usado por 3D e Blocos. */
const MUNDO_RICO: Omit<Tema3D, "Boneco" | "BonecoOutros"> = {
  kit: KIT_CARTOON_TEX, escalaMundo: 1.8, escalaItem: { casa: 1.55, predio: 1.3, castelo: 1.25 }, chamine: [0.55, 2.55, -0.25],
  Extras: ExtrasBlocos, Terreno: TerrenoBlocos, altura: alturaLisa, semItens: { cidade: ["predio", "casa"], deserto: ["montanha"] }, luzReal: true, vivo: true,
};
export const TEMAS_3D: Partial<Record<Estilo, Tema3D>> = {
  // 3D: todos os personagens em desenho animado 3D, no mesmo mundo rico do Blocos
  "3d": { Boneco: (p) => <Boneco3DCartoon {...p} />, ...MUNDO_RICO },
  // Blocos: só o personagem principal é de blocos; os outros e o mundo são 3D cartoon
  // Palito: todos os personagens são bonecos palito (rig com IK e animação por mola/atraso), no mesmo mundo rico
  // (cabeça do rig do palito: quadril 0,56 + coluna 0,20 + pescoço 0,15 + raio 0,33 ≈ 1,24 m)
  palito: { Boneco: (p) => <BonecoPalito {...p} />, ...MUNDO_RICO, cabecaY: 1.24 },
  // Cartão 2.5D: bonecos 2D desenhados (rig do palito projetado num cartão) no mesmo mundo rico; também no hospital
  cartao: { Boneco: (p) => <BonecoCartao {...p} />, ...MUNDO_RICO, cabecaY: 1.24 },
  blocos: { Boneco: BonecoBlocos, BonecoOutros: (p) => <Boneco3DCartoon {...p} />, ...MUNDO_RICO },
};
void KIT_DESENHO; // kit de desenho sem textura, guardado
