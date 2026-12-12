/* =========================================================================
   LÂMINA DO CREPÚSCULO — levels.js
   Definição declarativa das 5 fases. Cada fase tem tema visual, objetivo,
   dificuldade, mix de inimigos e perigos ambientais próprios.
   ========================================================================= */
(function () {
  'use strict';

  const KNY = window.KNY;

  KNY.LEVELS = [
    {
      id: 1,
      name: 'Seleção Final',
      subtitle: 'Monte Fujikasane',
      theme: 'wisteria',
      accent: '#a77bff',
      world: { w: 1800, h: 1000 },
      objective: 'Derrote 8 demônios',
      quota: 8,
      maxAlive: 4,
      spawnEvery: 2.5,
      hpMul: 1.0,
      spdMul: 1.0,
      enemies: [['grunt', 1]],
      boss: false,
      hazards: null,
      story:
        'Sete dias no monte coberto de glicínias. Sobreviva aos demônios e prove que merece empunhar a lâmina.',
      tip: 'Use J ou clique para golpear. K, Shift ou o botão direito do mouse esquivam com invulnerabilidade.',
    },
    {
      id: 2,
      name: 'Floresta da Névoa',
      subtitle: 'Vila dos Caçadores',
      theme: 'forest',
      accent: '#5fd3a8',
      world: { w: 1900, h: 1050 },
      objective: 'Derrote 10 demônios',
      quota: 10,
      maxAlive: 5,
      spawnEvery: 2.15,
      hpMul: 1.12,
      spdMul: 1.1,
      enemies: [
        ['grunt', 3],
        ['runner', 2],
      ],
      boss: false,
      hazards: null,
      story:
        'A névoa engole o som dos passos. Demônios rápidos atacam em dupla — mantenha distância e respire fundo.',
      tip: 'O 3º golpe do combo causa dano extra. Observe o brilho vermelho antes do bote.',
    },
    {
      id: 3,
      name: 'Cidade dos Tambores',
      subtitle: 'Casas do Tambor',
      theme: 'city',
      accent: '#ffb35c',
      world: { w: 2000, h: 1100 },
      objective: 'Derrote 12 demônios',
      quota: 12,
      maxAlive: 6,
      spawnEvery: 1.95,
      hpMul: 1.25,
      spdMul: 1.16,
      enemies: [
        ['grunt', 3],
        ['runner', 2],
        ['caster', 1],
      ],
      boss: false,
      hazards: 'drums',
      story:
        'Telhados vermelhos e tambores que ecoam na noite. Cada batida abre uma onda de choque pelo chão.',
      tip: 'Ondas de choque são telegrafadas no chão. Esquive para atravessá-las sem dano.',
    },
    {
      id: 4,
      name: 'Trem Infinito',
      subtitle: 'Vagão Noturno',
      theme: 'train',
      accent: '#ff8a5c',
      world: { w: 1280, h: 720 },
      objective: 'Derrote 14 demônios',
      quota: 14,
      maxAlive: 6,
      spawnEvery: 1.75,
      hpMul: 1.4,
      spdMul: 1.22,
      enemies: [
        ['grunt', 2],
        ['runner', 3],
        ['caster', 2],
        ['brute', 1],
      ],
      boss: false,
      hazards: 'train',
      story:
        'O trem corta a madrugada. Sobre o teto do vagão, o vento empurra e os destroços não perdoam.',
      tip: 'O vento empurra você para trás. Use o dash para se reposicionar contra a correnteza.',
    },
    {
      id: 5,
      name: 'Distrito do Entretenimento',
      subtitle: 'A Lua Superior',
      theme: 'district',
      accent: '#ff4d6d',
      world: { w: 1600, h: 900 },
      objective: 'Derrote a Lua Superior',
      quota: 0,
      maxAlive: 4,
      spawnEvery: 6.5,
      hpMul: 1.5,
      spdMul: 1.25,
      enemies: [
        ['grunt', 1],
        ['runner', 1],
      ],
      boss: true,
      bossName: 'LUA SUPERIOR — SEIS OLHOS',
      bossHp: 150,
      hazards: 'lanterns',
      story:
        'Lanternas vermelhas, música distante e um demônio de seis olhos. Esta noite, apenas um verá o amanhecer.',
      tip: 'A Lua Superior muda de padrão a cada terço de vida. Use a Respiração da Água (E) nos momentos de abertura.',
    },
  ];

  // Mix de inimigos por fase, respeitando pesos
  KNY.pickEnemyType = function (level) {
    const pool = [];
    for (const [type, weight] of level.enemies) {
      for (let i = 0; i < weight; i++) pool.push(type);
    }
    return pool[Math.floor(Math.random() * pool.length)];
  };
})();
