/* =========================================================================
   LÂMINA DO CREPÚSCULO — input.js
   Gerencia teclado e mouse. Guarda teclas pressionadas no frame para
   permitir ações do tipo "just pressed" (ataque, dash, menus).
   ========================================================================= */
(function () {
  'use strict';

  const KNY = window.KNY;

  class InputManager {
    constructor(canvas, game) {
      this.canvas = canvas;
      this.game = game;
      this.keys = new Set();
      this.pressedKeys = new Set();
      this.mouse = {
        x: 640,
        y: 360,
        down: false,
        clicked: false,
        rightClicked: false,
        lastMove: -99999,
        inside: false,
      };
      this.bind();
    }

    bind() {
      const blocked = new Set([
        'ArrowUp',
        'ArrowDown',
        'ArrowLeft',
        'ArrowRight',
        'Space',
        'Tab',
        'F1',
        'F2',
        'F3',
        'F4',
        'F5',
        'F6',
      ]);

      window.addEventListener('keydown', (e) => {
        if (blocked.has(e.code)) e.preventDefault();
        if (!e.repeat) this.pressedKeys.add(e.code);
        this.keys.add(e.code);
        if (this.game && this.game.audio) this.game.audio.unlock();
      });

      window.addEventListener('keyup', (e) => {
        this.keys.delete(e.code);
      });

      window.addEventListener('blur', () => {
        this.keys.clear();
        this.mouse.down = false;
      });

      const updateMouse = (e) => {
        const r = this.canvas.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) return;
        this.mouse.x = ((e.clientX - r.left) / r.width) * this.game.w;
        this.mouse.y = ((e.clientY - r.top) / r.height) * this.game.h;
        this.mouse.lastMove = performance.now();
        this.mouse.inside =
          this.mouse.x >= 0 && this.mouse.x <= this.game.w && this.mouse.y >= 0 && this.mouse.y <= this.game.h;
      };

      this.canvas.addEventListener('mousemove', updateMouse);
      this.canvas.addEventListener('mouseenter', (e) => {
        this.mouse.inside = true;
        updateMouse(e);
      });
      this.canvas.addEventListener('mouseleave', () => {
        this.mouse.inside = false;
      });

      this.canvas.addEventListener('mousedown', (e) => {
        updateMouse(e);
        if (e.button === 0) {
          this.mouse.down = true;
          this.mouse.clicked = true;
        }
        if (e.button === 2) this.mouse.rightClicked = true;
        if (this.game && this.game.audio) this.game.audio.unlock();
      });

      window.addEventListener('mouseup', (e) => {
        if (e.button === 0) this.mouse.down = false;
      });

      this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

      // Suporte básico a toque (mobile/tablet)
      this.canvas.addEventListener(
        'touchstart',
        (e) => {
          if (e.touches.length > 0) {
            const t = e.touches[0];
            updateMouse(t);
            this.mouse.down = true;
            this.mouse.clicked = true;
          }
          e.preventDefault();
        },
        { passive: false }
      );
      this.canvas.addEventListener(
        'touchmove',
        (e) => {
          if (e.touches.length > 0) updateMouse(e.touches[0]);
          e.preventDefault();
        },
        { passive: false }
      );
      this.canvas.addEventListener('touchend', () => {
        this.mouse.down = false;
      });
    }

    down(code) {
      return this.keys.has(code);
    }

    pressed(code) {
      return this.pressedKeys.has(code);
    }

    anyPressed(codes) {
      for (const c of codes) if (this.pressedKeys.has(c)) return true;
      return false;
    }

    anyDown(codes) {
      for (const c of codes) if (this.keys.has(c)) return true;
      return false;
    }

    mouseActive() {
      return performance.now() - this.mouse.lastMove < 2500;
    }

    endFrame() {
      this.pressedKeys.clear();
      this.mouse.clicked = false;
      this.mouse.rightClicked = false;
    }
  }

  KNY.InputManager = InputManager;
})();
