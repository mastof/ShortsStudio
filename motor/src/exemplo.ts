// Plano de exemplo: os 12 tipos de cena em sequência, 2,5 s cada, sem narração. Serve para testar os estilos.
import type { Plano, Cena } from "./tipos";

const tipos: Omit<Cena, "ini" | "fim">[] = [
  { tipo: "gancho", lugar: "floresta", hora: "tarde", estacao: "outono", quem: ["ana"], texto: "A bruxa perdeu o chapéu?", acao: "surpreso" },
  { tipo: "fala", lugar: "floresta", hora: "dia", estacao: "inverno", quem: ["ana"], fala: "ana" },
  { tipo: "dialogo", lugar: "castelo", hora: "manha", estacao: "primavera", quem: ["ana", "teo"], fala: "teo" },
  { tipo: "lugar", lugar: "cidade", hora: "noite", estacao: "verao", quem: ["teo"], texto: "Paris, 1889" },
  { tipo: "objeto", lugar: "campo", hora: "dia", estacao: "primavera", quem: ["ana"], objeto: "lampada", texto: "A grande ideia" },
  { tipo: "numero", lugar: "campo", hora: "tarde", estacao: "outono", quem: ["teo"], objeto: "moeda", numero: "7", texto: "moedas de ouro" },
  { tipo: "lista", lugar: "escola", hora: "dia", estacao: "verao", quem: ["ana"], objeto: "livro", itens: ["Ler", "Treinar", "Errar"] },
  { tipo: "comparacao", lugar: "praia", a: { rotulo: "Antes", objeto: "bola" }, b: { rotulo: "Depois", objeto: "trofeu" } },
  { tipo: "linhaDoTempo", lugar: "deserto", quem: ["teo"], anos: ["1500", "1800", "2026"], texto: "300 anos depois" },
  { tipo: "acao", lugar: "montanha", hora: "dia", estacao: "inverno", quem: ["ana"], acao: "corre" },
  { tipo: "virada", lugar: "espaco", hora: "noite", quem: ["teo"], texto: "Era tudo mentira!" },
  { tipo: "final", lugar: "cidade", hora: "anoitecer", estacao: "inverno", quem: ["ana", "teo"], texto: "Comenta qual a próxima!" },
];

export const EXEMPLO: Plano = {
  estilo: "hibrido", largura: 1080, altura: 1920, fps: 30, duracao: tipos.length * 2.5, audio: null,
  palavras: Array.from({ length: 60 }, (_, i) => ({ w: "la", s: i * 0.5, e: i * 0.5 + 0.3 })),
  personagens: [
    { id: "ana", nome: "Ana", pele: "#f1c7a3", cabelo: { cor: "#2b2a5e", estilo: "longo" }, chapeu: "bruxa", corChapeu: "#3d3b8e", tipoRoupa: "manto", roupa: "#6c4ab6", calca: "#2b2d42", adereco: "cajado" },
    { id: "teo", nome: "Teo", pele: "#d9a074", cabelo: { cor: "#2a1a10", estilo: "curto" }, chapeu: "boina", corChapeu: "#d62828", tipoRoupa: "listrada", roupa: "#ffffff", cor2: "#1d4e89", calca: "#1b1b2f", bigode: true, altura: 1.08, andar: "confiante" },
  ],
  cenas: tipos.map((c, i) => ({ ...c, ini: i * 2.5, fim: (i + 1) * 2.5 })),
};
