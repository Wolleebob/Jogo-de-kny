/* =========================================================================
   LÂMINA DO CREPÚSCULO — main.js
   Ponto de entrada: instancia o jogo e inicia o loop de renderização.
   ========================================================================= */
(function () {
  'use strict';

  function boot() {
    const canvas = document.getElementById('game');
    if (!canvas) return;
    const game = new KNY.Game(canvas);
    window.game = game;
    game.start();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
