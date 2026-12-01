# Motor rápido do ShortsStudio

Anima um Short inteiro em poucos minutos com **cenas prontas**, em vez de o agente escrever a animação do zero.
Um modelo de texto barato escreve só o **plano** (que cena vai em cada frase, quem aparece, onde e fazendo o quê);
o motor desenha tudo com componentes prontos, sempre no mesmo padrão de qualidade.

| | Agente (animação por código) | Motor rápido |
|---|---|---|
| Tempo de um Short de ~25 s | 30–100 min | ~1 min (plano + render) |
| Tokens | 0,5–3 milhões | ~5–10 mil (só o plano) |
| Resultado | varia de vídeo para vídeo | sempre o padrão dos componentes |

## Estilos

- **papel** — livro pop-up aberto sobre a mesa: páginas em aquarela, fundo pintado num cartão em pé, cenário de cartolina com fibra e borda branca de corte que levanta na dobradiça, bonecos recortados em papel e lente de miniatura de verdade (desfoque de lente).
- **hibrido** — mundo 3D com contorno de nanquim e personagens 2D desenhados que viram para a câmera.
- **3d** — bonecos 3D de desenho animado (olhos com íris e pálpebra, cabelo esculpido, chapéus de verdade) num mundo com cúpula de céu, grama, árvores em bolhas e luz de cinema: material físico, luz de estúdio refletida, oclusão de ambiente e desfoque de lente (`src/pos.tsx`, `src/mundo3d.tsx`, `src/boneco3d.tsx`).
- **recorte** — animação de recorte de cartolina, plana e "travada" a 15 quadros por segundo (gênero South Park, com personagens e cenários originais): cabeça grande, olhos colados, boca que abre com a fala, sombras curtas de papel (`src/recorte.tsx`, em SVG, sem 3D).

## Como funciona

- `src/tipos.ts` — o plano (`Plano`): estilo, personagens, uma `Cena` por frase com tempo, tipo, lugar, ação, objeto e textos.
- `src/cenas.tsx` — os 12 tipos de cena (gancho, fala, diálogo, lugar, objeto, número, lista, comparação, linha do tempo, ação, virada, final): posição dos atores, câmera e letreiros.
- `src/kit.tsx` — o mundo: chão, céu, 10 lugares (cidade, floresta, campo, praia, montanha, espaço, mar, castelo, deserto, escola) e 20 objetos, cada um com as três peles.
- `src/boneco.ts` — o boneco 2D de peças desenhado por código: cabelos, chapéus, roupas, adereços, rosto e expressões, em 4 vistas (frente, 3/4, lado, costas) e 14 ações (anda com 5 jeitos de andar, corre, pula, acena, conjura, ri, cochila…). Nada de recortar imagem gerada: por isso ele fica inteiro em qualquer ângulo.
- `src/personagem.tsx` — o boneco no mundo: cartão 2D que escolhe a vista pelo ângulo da câmera (papel e híbrido) ou boneco 3D com as mesmas peças.
- `server/motor.mjs` (no app) — pede o plano ao modelo de texto, limpa o que vier fora do catálogo, renderiza e junta a narração.

## Comandos

```
npm install          # uma vez
npm run estudio      # abre o Remotion Studio com o exemplo dos 12 tipos de cena
npx remotion render src/index.ts Motor saida.mp4 --props=plano.json
```

Créditos: ideias de [papercraft](https://github.com/xikhar/papercraft) (MIT) e da skill cartoon-3d-short (MIT); o jeito de montar personagens por peças desenhadas em código veio de um colega. Nenhum código foi copiado.
