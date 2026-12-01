// O plano que o ShortsStudio entrega ao motor (motor/README.md descreve cada campo).
// A IA só escreve "o que" acontece em cada frase; "como" desenhar fica nos componentes de cada estilo.
export type Estilo = "papel" | "3d" | "hibrido" | "recorte" | "blocos" | "palito" | "cartao";
export type Lugar = "cidade" | "floresta" | "campo" | "praia" | "montanha" | "espaco" | "mar" | "castelo" | "deserto" | "escola" | "hospital" | "estacao";
export type TipoCena = "gancho" | "fala" | "dialogo" | "lugar" | "objeto" | "numero" | "lista" | "comparacao" | "linhaDoTempo" | "acao" | "virada" | "final";
export type Acao = "parado" | "anda" | "corre" | "pula" | "acena" | "comemora" | "pensa" | "surpreso" | "triste" | "aponta" | "conjura" | "ri" | "cochila";
export type Objeto = "estrela" | "coracao" | "lampada" | "moeda" | "livro" | "presente" | "relogio" | "trofeu" | "foguete" | "chave" | "bola" | "planeta" | "bandeira" | "casa" | "arvore" | "carro" | "barco" | "computador" | "telefone" | "comida";

export type Personagem = {
  id: string;
  nome?: string;
  tipo?: "pessoa" | "robo" | "mascote";
  /** bicho falante (mesmo corpo, cabeça e cauda de bicho): por enquanto "lobo" */
  animal?: "lobo";
  pele?: string; // cor
  cabelo?: { cor?: string; estilo?: "curto" | "longo" | "careca" | "coque" | "cacheado" };
  roupa?: string; // cor da camisa
  calca?: string;
  sapato?: string;
  altura?: number; // 0.8 criança .. 1.1 adulto alto
  oculos?: boolean;
  chapeu?: "bruxa" | "boina" | "bone" | "coroa" | "capuz" | "touca" | null;
  corChapeu?: string;
  tipoRoupa?: "camiseta" | "listrada" | "manto" | "vestido" | "jaleco" | "terno" | "pijama";
  /** gravata (cor) por cima da roupa, ex.: médico de jaleco */
  gravata?: string;
  /** adereços a mais, ao mesmo tempo: "estetoscopio", "cracha" */
  extras?: string[];
  cor2?: string; // segunda cor da roupa (listras)
  /** cor da íris (estilo recorte chapado) */
  olhos?: string;
  bigode?: boolean;
  barba?: boolean;
  adereco?: "cajado" | "lanterna" | "livro" | "varinha" | "bolsa" | "espada" | "escudo" | "mochila" | null;
  andar?: "normal" | "confiante" | "sorrateiro" | "cansado" | "saltitante";
};

export type Lado = { rotulo?: string; objeto?: Objeto; personagem?: string };

export type Cena = {
  ini: number; // segundos (começo da frase)
  fim: number; // segundos (começo da próxima)
  tipo: TipoCena;
  lugar?: Lugar;
  hora?: "manha" | "dia" | "tarde" | "anoitecer" | "noite";
  estacao?: "primavera" | "verao" | "outono" | "inverno";
  quem?: string[]; // personagens em cena
  fala?: string; // quem está falando (boca mexe)
  acao?: Acao;
  objeto?: Objeto;
  texto?: string; // título curto ou palavra de impacto (até ~4 palavras)
  numero?: string; // "1943", "74", "3 mil"
  itens?: string[]; // lista (até 3)
  a?: Lado;
  b?: Lado;
  anos?: string[]; // linha do tempo (até 4)
};

export type Palavra = { w: string; s: number; e: number };

export type Plano = {
  estilo: Estilo;
  largura: number;
  altura: number;
  fps: number;
  duracao: number;
  audio?: string | null; // arquivo em public/ (narração)
  palavras: Palavra[];
  personagens: Personagem[];
  cenas: Cena[];
  paleta?: string[]; // opcional: cores do canal
};
