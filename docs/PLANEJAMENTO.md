# Lâmina do Crepúsculo — Documento de Planejamento

**Projeto final — Jogo digital em HTML5 Canvas 2D**
**Tema:** fan game de ação 2D inspirado em *Kimetsu no Yaiba* (Demon Slayer)

| Item | Informação |
| --- | --- |
| Projeto | Lâmina do Crepúsculo |
| Integrante | Guilherme Poisler Schultze Galvão |
| Turma | 3DSB |
| Modalidade | Projeto individual |
| Gênero | Ação / arena / beat'em up 2D top-down |
| Plataforma | Navegador desktop (HTML5) |
| Engine | Nenhuma — Canvas 2D puro |
| Duração de uma run | 8 a 12 minutos |
| Classificação indicativa | 12 anos (violência fantasiosa, sangue estilizado) |

---

## 1. Conceito

**Lâmina do Crepúsculo** é um jogo de ação 2D em que o jogador é um aspirante a Caçador de Demônios
durante a Seleção Final. Ao longo de cinco noites, ele atravessa o Monte Fujikasane, uma floresta
de névoa, uma cidade tomada por tambores, o teto de um trem em movimento e, por fim, o Distrito do
Entretenimento, onde enfrenta uma Lua Superior.

O jogo é um **fan game não oficial**, feito como homenagem à obra. Não usa imagens, músicas ou
personagens oficiais: toda a arte é desenhada por código e todo o áudio é sintetizado em tempo real
com a Web Audio API.

### Frase de efeito

> “A noite termina. O amanhecer pertence aos vivos.”

### Pilares de design

1. **Leitura clara do combate** — telegrafias vermelhas antes de cada ataque.
2. **Ritmo crescente** — cada fase adiciona um tipo de inimigo ou um perigo ambiental.
3. **Recompensa por habilidade** — combo, esquiva com invulnerabilidade e respiração carregada.
4. **Atmosfera** — cenários procedurais com parallax, partículas, chuva, névoa e lanternas.

---

## 2. Objetivo do jogador

Sobreviver às cinco fases, cumprindo o objetivo de cada uma, sem deixar a vida chegar a zero.
Ao final, derrotar a Lua Superior e ver o amanhecer.

- **Vitória na fase:** cumprir a cota de demônios derrotados (fases 1 a 4) ou derrotar o chefe (fase 5).
- **Derrota:** a vida do jogador chega a 0. É possível tentar a fase novamente.
- **Vitória do jogo:** concluir a fase 5. A tela de vitória mostra pontuação, demônios, tempo,
  combo máximo e fases concluídas.

---

## 3. Escopo

### Dentro do escopo

- 5 fases completas, com temas visuais e objetivos distintos.
- Combate corpo a corpo com combo de 3 golpes.
- Esquiva com invulnerabilidade breve.
- Especial “Respiração da Água” com três cortes à distância.
- 4 tipos de demônios com comportamentos diferentes.
- 1 chefe com 3 fases de combate.
- Perigos ambientais: ondas de choque, destroços, vento e pilares de fogo.
- Itens de cura e recarga.
- Pontuação, combo, melhor pontuação e progresso salvos no navegador.
- Menu, seleção de fase, como jogar, créditos, pausa, game over e vitória.
- Arte 100% procedural e áudio 100% sintetizado.
- Funciona offline, abrindo o `index.html` direto.

### Fora do escopo

- Multijogador.
- Controles touch completos (há suporte básico a toque, mas o foco é teclado + mouse).
- Save em nuvem.
- Localização para outros idiomas.
- Músicas ou sprites oficiais da obra.
- Editor de fases.

---

## 4. Estrutura das fases

| # | Fase | Cenário | Objetivo | Inimigos | Perigo ambiental | Dificuldade |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Seleção Final | Monte Fujikasane coberto de glicínias | Derrotar 8 demônios | 1 tipo (grunt) | Nenhum | Tutorial |
| 2 | Floresta da Névoa | Floresta de bambus e névoa | Derrotar 10 demônios | 2 tipos (grunt, runner) | Nenhum | Fácil |
| 3 | Cidade dos Tambores | Casas de madeira, barracas e lanternas | Derrotar 12 demônios | 3 tipos (grunt, runner, caster) | Ondas de choque | Médio |
| 4 | Trem Infinito | Teto de um vagão em movimento | Derrotar 14 demônios | 4 tipos (grunt, runner, caster, brute) | Destroços + vento | Difícil |
| 5 | Distrito do Entretenimento | Ruas vermelhas, lanternas e casas | Derrotar a Lua Superior | 2 tipos + chefe | Pilares de fogo | Chefe |

### Condições de vitória e derrota por fase

| Fase | Vitória | Derrota |
| --- | --- | --- |
| 1 | 8 demônios derrotados | Vida = 0 |
| 2 | 10 demônios derrotados | Vida = 0 |
| 3 | 12 demônios derrotados | Vida = 0 |
| 4 | 14 demônios derrotados | Vida = 0 |
| 5 | Vida da Lua Superior = 0 | Vida = 0 |

Ao vencer uma fase, a próxima é desbloqueada e o progresso é salvo em `localStorage`
(`kny_unlocked`, `kny_best`, `kny_muted`).

---

## 5. Mecânicas e sistemas

### 5.1 Movimento e mira

- Movimento em 8 direções com WASD ou setas.
- A mira acompanha o mouse quando ele se move; caso contrário, usa a direção do movimento.
- A câmera segue o jogador com suavização e limites de mundo.

### 5.2 Combate

- **Ataque:** J, Espaço ou clique esquerdo.
- **Combo:** 3 golpes encadeados em até 0,95 s. O terceiro golpe é mais forte, mais amplo e gera
  uma onda dourada.
- **Assistência de mira:** o golpe encaixa automaticamente no inimigo mais próximo dentro de um cone.
- **Hit stop:** pequenas pausas nos acertos dão peso ao impacto.

### 5.3 Esquiva

- **K, Shift ou botão direito do mouse.**
- Dura 0,16 s, concede 0,26 s de invulnerabilidade e recarrega em 0,66 s.
- Deixa rastro fantasma e partículas azuis.
- Sem direção pressionada, esquiva na direção da mira.

### 5.4 Respiração da Água

- **E ou L**, com a barra de respiração cheia.
- Dispara três cortes em leque, que atravessam inimigos e causam dano à distância.
- A barra é recarregada por gotas azuis deixadas pelos demônios.

### 5.5 Inimigos

| Tipo | Comportamento | Leitura |
| --- | --- | --- |
| **Grunt** | Persegue e dá uma investida curta | Brilho vermelho antes do bote |
| **Runner** | Rápido, circula e ataca em sequência | Corpo menor e mais ágil |
| **Caster** | Mantém distância e lança projéteis | Anel roxo ao carregar |
| **Brute** | Lento, muito vida e golpe pesado | Grande, com chifres |

### 5.6 Chefe — Lua Superior, Seis Olhos

- 150 de vida (multiplicada pela dificuldade da fase).
- **Fase 1 (100%–66%):** investidas e garras.
- **Fase 2 (66%–33%):** invoca pilares de fogo e fica mais agressivo.
- **Fase 3 (33%–0%):** fúria, olhos brilhantes e ataques mais rápidos.
- Cada mudança de fase tem um clarão e uma breve janela de invulnerabilidade.

### 5.7 Perigos ambientais

- **Ondas de choque (fase 3):** anéis que se expandem pelo chão; é preciso esquivar.
- **Destroços e vento (fase 4):** o vento empurra o jogador e destroços caem no teto do trem.
- **Pilares de fogo (fase 5):** colunas telegrafadas no chão antes de subir.

### 5.8 Itens

- **Onigiri:** recupera vida.
- **Gota azul:** recarrega a respiração.
- Itens surgem ao derrotar demônios e desaparecem depois de alguns segundos.

### 5.9 Pontuação

- Cada demônio concede pontos conforme o tipo.
- O multiplicador de combo chega a ×5 (a cada 5 golpes).
- Bônus por concluir a fase com vida alta e tempo baixo.
- Melhor pontuação salva em `localStorage`.

---

## 6. Controles

| Ação | Teclas / mouse |
| --- | --- |
| Mover | W A S D ou setas |
| Atacar | J, Espaço ou clique esquerdo |
| Esquivar | K, Shift ou **botão direito do mouse** |
| Respiração da Água | E ou L |
| Pausar | Esc ou P |
| Silenciar | M |
| Navegar em menus | Setas / WASD + Enter |
| Atalhos de demonstração | F2 a F6 (pulam para as fases 1 a 5) |

Parâmetros de demonstração: `?fase=1..5`, `?tela=vitoria`, `?unlock=1`.

---

## 7. Arquitetura

O jogo usa **scripts clássicos** (sem módulos ES, sem bundler, sem servidor). Cada arquivo é uma
IIFE que registra suas classes e funções no namespace global `KNY`. A ordem dos `<script>` no
`index.html` define as dependências.

```
index.html
css/style.css
js/
  utils.js        → matemática, colisão, cores, RNG determinístico, textos
  audio.js        → síntese de efeitos e música com Web Audio API
  input.js        → teclado, mouse (incluindo botão direito) e toque
  levels.js       → dados das 5 fases e sorteio de inimigos
  entities.js     → Player, Enemy, Boss, projéteis, partículas, itens, perigos
  backgrounds.js  → 5 cenários procedurais com parallax e partículas
  game.js         → loop, estados, câmera, spawn, colisões, pontuação, save
  ui.js           → HUD, textos, painéis, botões, efeitos de tela
  screens.js      → menu, seleção de fase, como jogar, créditos, pausa, vitória
  main.js         → boot e instanciação
```

### Fluxo de estados

```
menu ──► intro ──► playing ──► levelclear ──► intro (próxima fase)
  ▲         │          │                           │
  │         │          ├──► paused ────────────────┘
  │         │          └──► gameover ──► playing (retry)
  │         └──► menu
  └── victory ◄── playing (fase 5 concluída)
```

### Loop principal

1. `requestAnimationFrame` calcula o delta time (limitado a 1/30 s).
2. O estado atual decide qual `update` rodar.
3. Colisões usam distância circular (círculos), simples e suficientes para arena 2D.
4. `render` desenha cenário, entidades, partículas, HUD e efeitos de tela.
5. Entradas de “pressionado neste frame” são limpas em `input.endFrame()`.

### Persistência

`localStorage` com três chaves:

- `kny_unlocked` — maior fase desbloqueada.
- `kny_best` — melhor pontuação.
- `kny_muted` — preferência de som.

---

## 8. Tecnologias

| Camada | Escolha | Motivo |
| --- | --- | --- |
| Linguagem | JavaScript ES2015+ | Roda direto no navegador, sem build |
| Marcação | HTML5 | Canvas e áudio nativos |
| Estilo | CSS3 | Letterbox, fundo e responsividade |
| Renderização | Canvas 2D | Controle total do desenho, arte procedural |
| Áudio | Web Audio API | Efeitos e música sintetizados, zero arquivos |
| Persistência | localStorage | Progresso simples e offline |
| Versionamento | Git (opcional) | Histórico do projeto |

**Sem dependências externas.** Nenhuma biblioteca, fonte ou imagem é baixada. O jogo funciona
offline e pode ser aberto com duplo clique no `index.html`.

### Plataforma

- Navegadores desktop modernos: Chrome, Edge, Firefox e Opera.
- Resolução lógica fixa de **1280 × 720**, com escala para caber na janela.
- Teclado e mouse. Toque funciona de forma básica (mover/atacar), mas não é o foco.
- Não requer instalação, servidor ou conexão com a internet.

---

## 9. Direção de arte e som

### Arte

- Personagens e inimigos desenhados com formas, gradientes e curvas de Bézier.
- Cenários em camadas: céu, montanhas, chão, props, entidades, partículas, HUD.
- Paleta por fase: violeta (glicínias), verde-azulado (floresta), âmbar (cidade),
  azul-aço (trem) e vermelho (distrito).
- Efeitos: chuva, névoa, pétalas, brasas, relâmpagos, poças de luz e vinheta.

### Som

- Web Audio API com osciladores, ruído e filtros.
- Espada, impacto, esquiva, respiração, dano, itens e interface têm timbres próprios.
- Música em loop gerada por arpejos e pads, com modo normal e modo chefe.
- Tecla M silencia; a preferência fica salva.

---

## 10. Dificuldade e ritmo

A curva sobe em quatro eixos ao mesmo tempo:

1. **Quantidade:** cota de 8 → 14 demônios.
2. **Variedade:** 1 → 4 tipos de inimigos.
3. **Resistência:** vida dos inimigos ×1,0 → ×1,5.
4. **Ambiente:** nenhum perigo → ondas, destroços, vento e fogo.

O jogador ganha ferramentas na mesma medida: combo, esquiva e respiração desde a fase 1, com
espaço para dominar cada uma antes de a próxima pressão aparecer.

---

## 11. Testes realizados

- Abertura por `file://` e por servidor local, sem erros no console.
- Dano, morte, pontuação e combo.
- Respiração da Água gerando 3 projéteis.
- Conclusão de fase e desbloqueio da próxima.
- Chefe mudando para as fases 2 e 3 e indo para a tela de vitória.
- Perigos surgindo nas fases 3, 4 e 5.
- Vento e limites jogáveis do trem.
- Esquiva por teclado e por **botão direito do mouse**.
- Save/load de progresso e melhor pontuação.
- Navegação completa por teclado e mouse nos menus.

---

## 12. Riscos e soluções

| Risco | Impacto | Solução |
| --- | --- | --- |
| Perder tempo com arte externa | Alto | Arte 100% procedural desde o início |
| Áudio bloqueado pelo navegador | Médio | `audio.unlock()` no primeiro clique/tecla |
| Jogo pesado em máquinas fracas | Médio | Partículas limitadas e desenho em camadas |
| Escopo grande demais | Alto | 5 fases curtas, uma mecânica nova por fase |
| Progresso perdido | Baixo | `localStorage` com valores padrão seguros |

---

## 13. Cronograma sugerido

| Etapa | Entrega |
| --- | --- |
| 1. Pesquisa e conceito | Tema, pilares e referências |
| 2. Protótipo | Movimento, ataque e um inimigo |
| 3. Vertical slice | Fase 1 completa com HUD |
| 4. Produção | Fases 2 a 4, perigos e itens |
| 5. Chefe e finalização | Fase 5, vitória, game over, save |
| 6. Polimento | Arte, áudio, balanceamento e testes |
| 7. Documentação | Planejamento, README, prints e slides |

---

## 14. Entregáveis

1. **Planejamento** — este documento.
2. **Código-fonte** — pasta do projeto, sem dependências.
3. **Apresentação** — 5 slides em `apresentacao/index.html` + roteiro em
   `docs/ROTEIRO-APRESENTACAO.md`.
4. **Prints** — exatamente 3 imagens em `prints/`:
   - `01-menu.png`
   - `02-gameplay.png`
   - `03-vitoria.png`

---

## 15. Como executar

1. Abra `index.html` no navegador (duplo clique basta).
2. Ou, se preferir um servidor local:

```powershell
# na pasta do projeto
python -m http.server 8123
# depois acesse http://127.0.0.1:8123
```

3. Clique em **JOGAR** e use WASD + J + botão direito para jogar.

---

## 16. Créditos e aviso

Projeto acadêmico sem fins comerciais. *Kimetsu no Yaiba* e seus personagens pertencem a
Koyoharu Gotouge, Shueisha e Ufotable. Este fan game não usa assets oficiais: todo o conteúdo
visual e sonoro foi criado por código para fins de estudo.
