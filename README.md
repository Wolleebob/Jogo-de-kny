# Lâmina do Crepúsculo

Fan game de ação 2D inspirado em *Kimetsu no Yaiba*, feito em **HTML5 Canvas 2D** puro —
sem bibliotecas, sem imagens externas e sem servidor. Toda a arte é desenhada por código e todo o
áudio é sintetizado com a Web Audio API.

**Autor:** Guilherme Poisler Schultze Galvão · **Turma:** 3DSB

![Menu](prints/01-menu.png)

## Como jogar

1. Abra `index.html` no navegador (duplo clique).
2. Clique em **JOGAR**.
3. Use os controles abaixo.

| Ação | Controles |
| --- | --- |
| Mover | `W A S D` ou setas |
| Atacar | `J`, `Espaço` ou clique esquerdo |
| Esquivar | `K`, `Shift` ou **botão direito do mouse** |
| Respiração da Água | `E` ou `L` |
| Pausar | `Esc` ou `P` |
| Silenciar | `M` |
| Menus | Setas/WASD + `Enter` |

Atalhos de demonstração: `F2` a `F6` pulam para as fases 1 a 5.
Também é possível usar `?fase=3`, `?tela=vitoria` ou `?unlock=1` na URL.

## As 5 fases

1. **Seleção Final** — Monte Fujikasane, glicínias e os primeiros demônios.
2. **Floresta da Névoa** — bambus, névoa e inimigos rápidos.
3. **Cidade dos Tambores** — ondas de choque, barracas e lanternas.
4. **Trem Infinito** — teto do vagão, vento e destroços.
5. **Distrito do Entretenimento** — a Lua Superior, com três fases de combate.

## Recursos

- Combo de 3 golpes, esquiva com invulnerabilidade e especial à distância.
- 4 tipos de demônios e 1 chefe com 3 fases.
- Perigos ambientais, itens de cura e recarga.
- Pontuação, combo e progresso salvos no `localStorage`.
- 5 cenários procedurais com parallax, chuva, névoa, pétalas e brasas.
- Áudio procedural: espada, impactos, esquiva, itens e música.

## Estrutura

```
index.html
css/style.css
js/
  utils.js        helpers matemáticos, cores, RNG e textos
  audio.js        síntese de efeitos e música
  input.js        teclado, mouse (botão direito incluso) e toque
  levels.js       dados das 5 fases
  entities.js     jogador, demônios, chefe, projéteis, partículas, itens
  backgrounds.js  cenários procedurais
  game.js         loop, estados, câmera, colisões, pontuação, save
  ui.js           HUD, painéis, botões e efeitos de tela
  screens.js      menus, pausa, game over e vitória
  main.js         boot
prints/           3 prints do jogo
docs/             planejamento e roteiro da apresentação
apresentacao/     5 slides em HTML
```

## Documentação

- [`docs/PLANEJAMENTO.md`](docs/PLANEJAMENTO.md) — conceito, escopo, fases, arquitetura e tecnologia.
- [`docs/ROTEIRO-APRESENTACAO.md`](docs/ROTEIRO-APRESENTACAO.md) — fala de cada slide.
- [`apresentacao/index.html`](apresentacao/index.html) — apresentação navegável.

## Prints

| Menu | Gameplay | Vitória |
| --- | --- | --- |
| ![](prints/01-menu.png) | ![](prints/02-gameplay.png) | ![](prints/03-vitoria.png) |

## Aviso

Projeto acadêmico sem fins comerciais. *Kimetsu no Yaiba* pertence a Koyoharu Gotouge, Shueisha e
Ufotable. Nenhum asset oficial foi utilizado.
