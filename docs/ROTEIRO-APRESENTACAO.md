# Roteiro da Apresentação — Lâmina do Crepúsculo

**Formato:** 5 slides · cerca de 8 a 10 minutos
**Arquivo:** `apresentacao/index.html` (abrir no navegador, navegar com ← → ou espaço)

| Slide | Tema | Tempo sugerido |
| --- | --- | --- |
| 1 | Capa | 30 s |
| 2 | Ideia e escopo | 2 min |
| 3 | Escolhas técnicas | 2 min |
| 4 | Desafios e soluções | 2 min |
| 5 | Demonstração ao vivo | 3 min |

---

## Slide 1 — Capa

**Título:** Lâmina do Crepúsculo
**Subtítulo:** Um fan game de ação 2D em HTML5 Canvas

**Fala:**

> Boa noite. Meu nome é Guilherme Poisler Schultze Galvão, da turma 3DSB, e este é o meu projeto final:
> **Lâmina do Crepúsculo**, um jogo de ação 2D inspirado em *Kimetsu no Yaiba*.
> O jogo tem cinco fases, combate com combo, esquiva, um chefe com três fases e foi feito
> inteiramente com HTML5 Canvas — sem engine, sem imagens e sem bibliotecas.
> A ideia é simples: cinco noites, uma lâmina e o amanhecer como recompensa.

**Dica de palco:** deixe o menu do jogo aberto em outra janela para alternar depois.

---

## Slide 2 — Ideia e escopo

**Título:** Cinco noites, uma lâmina

**Fala:**

> O jogador é um aspirante a Caçador de Demônios durante a Seleção Final. Cada fase é uma noite
> de uma jornada: o monte das glicínias, a floresta da névoa, a cidade dos tambores, o teto do
> Trem Infinito e o Distrito do Entretenimento.
>
> O objetivo de cada fase é claro: derrotar uma cota de demônios ou vencer o chefe. Se a vida
> chegar a zero, é game over e a fase recomeça. Vencer desbloqueia a próxima fase e salva o
> progresso no navegador.
>
> O escopo foi pensado para caber no prazo: cinco fases curtas, uma mecânica nova por fase e
> nenhum sistema que não apareça na tela. O que ficou de fora: multiplayer, editor de fases e
> assets oficiais.

**Pontos para citar:**

- 5 fases com temas, inimigos e perigos próprios.
- 4 tipos de demônios + chefe com 3 fases.
- Vitória por cota ou por chefe; derrota por vida zerada.
- Progresso, melhor pontuação e mute salvos em `localStorage`.

---

## Slide 3 — Escolhas técnicas

**Título:** Como o jogo foi construído

**Fala:**

> Tecnicamente, o projeto usa apenas o que o navegador oferece. JavaScript ES2015+ para a lógica,
> Canvas 2D para o desenho, Web Audio API para o som e `localStorage` para o save.
>
> A arquitetura é dividida em arquivos com responsabilidades claras: `entities.js` cuida do
> jogador, inimigos e chefe; `backgrounds.js` desenha os cinco cenários; `game.js` controla o loop,
> os estados e as colisões; `ui.js` e `screens.js` cuidam da interface.
>
> Tudo é procedural. Nenhuma imagem é carregada: os personagens são formas e gradientes, e os
> cenários usam parallax, partículas e aleatoriedade com semente fixa. O áudio também é sintetizado
> em tempo real. Isso deixa o projeto leve, offline e fácil de rodar: basta abrir o `index.html`.

**Diagrama mental para desenhar no quadro, se precisar:**

```
index.html
  └─ utils → audio → input → levels → entities → backgrounds → game → ui → screens → main
```

**Pontos para citar:**

- Sem engine, sem bundler, sem dependências.
- Resolução lógica 1280×720 com escala para a janela.
- Roda em Chrome, Edge, Firefox e Opera, offline.
- Código organizado em IIFEs no namespace `KNY`.

---

## Slide 4 — Desafios e soluções

**Título:** O que doeu e como resolvi

**Fala:**

> O primeiro desafio foi o tempo de arte. Em vez de depender de sprites externos, desenhei tudo
> por código, com uma paleta por fase. Isso acelerou a produção e deixou o visual consistente.
>
> O segundo foi o combate. Para o golpe não parecer “atravessar” o inimigo, coloquei assistência
> de mira, hit stop e um clarão de impacto que clareia a paleta do demônio sem apagar a silhueta.
>
> O terceiro foi o chefe. Ele precisava de três fases legíveis, então cada terço de vida muda o
> padrão de ataque, com telegrafia e uma breve invulnerabilidade na transição.
>
> Por fim, o balanceamento. As fases 3 e 4 adicionam perigos ambientais — ondas de choque, vento e
> destroços — e o jogador ganha a esquiva com invulnerabilidade e a respiração à distância para
> responder. A curva sobe em quantidade, variedade, resistência e ambiente ao mesmo tempo.

**Pontos para citar:**

- Arte procedural → prazo e consistência.
- Feedback de impacto → hit stop, partículas, clarão tintado.
- Chefe em 3 fases com leitura clara.
- Dificuldade crescente em 4 eixos.
- Testes: dano, combo, especial, conclusão de fase, chefe, save e botão direito.

---

## Slide 5 — Demonstração ao vivo

**Título:** Vamos jogar

**Fala:**

> Para fechar, vou mostrar o jogo rodando. Começo no menu, entro na fase 3 — a Cidade dos
> Tambores — para mostrar o combate, a esquiva no botão direito e as ondas de choque. Depois pulo
> para a fase 5 com o atalho F6 e mostro a Lua Superior mudando de fase. Por fim, a tela de vitória.
>
> Se quiserem testar: abra o `index.html`, clique em JOGAR e use WASD, J para atacar e o botão
> direito para esquivar. Obrigado!

**Roteiro de demonstração (3 min):**

1. Menu — destacar título, melhor pontuação e fases desbloqueadas. (20 s)
2. Fase 3 — andar, atacar com combo de 3, esquivar com botão direito, mostrar HUD e ondas. (70 s)
3. Fase 5 — `F6`, mostrar a barra do chefe e a mudança de fase. (50 s)
4. Vitória — `?tela=vitoria` ou derrotar o chefe; mostrar pontuação e estatísticas. (20 s)
5. Fechamento — reforçar que é offline e sem dependências. (10 s)

**Plano B:** se o áudio ou o mouse falharem, use os atalhos `F2`–`F6`, `K` para esquivar e os
prints em `prints/` como apoio.

---

## Perguntas prováveis

**“Por que não usou uma engine?”**
> O objetivo era demonstrar domínio de Canvas 2D e da lógica de jogo. Sem engine, cada sistema —
> loop, colisão, câmera, estados, save — foi implementado e explicado no código.

**“Como funciona a arte sem imagens?”**
> Tudo é desenhado com formas, gradientes e curvas. Os cenários usam camadas de parallax e um RNG
> com semente fixa, então o mapa é sempre coerente.

**“Como o progresso é salvo?”**
> Em `localStorage`, com três chaves: fase desbloqueada, melhor pontuação e preferência de som.

**“Dá para jogar no celular?”**
> Há suporte básico a toque para mover e atacar, mas o foco é desktop com teclado e mouse.

**“Quanto tempo levou?”**
> [Ajuste conforme o seu cronograma: pesquisa, protótipo, produção das fases, chefe, polimento e
> documentação.]
