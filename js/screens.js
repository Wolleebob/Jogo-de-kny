/* =========================================================================
   LÂMINA DO CREPÚSCULO — screens.js
   Telas de menu, seleção de fase, instruções, intro, pausa, vitória e derrota.
   ========================================================================= */
(function () {
  'use strict';

  const KNY = window.KNY;
  const U = KNY.U;
  const TAU = U.TAU;
  const G = KNY.Game.prototype;

  /* --------------------------- Helpers --------------------------- */

  G.drawParagraph = function (text, x, y, maxW, lineH, opts) {
    opts = opts || {};
    const ctx = this.ctx;
    ctx.save();
    ctx.font = (opts.weight || 400) + ' ' + (opts.size || 15) + 'px ' + (opts.font || '"Segoe UI", sans-serif');
    const lines = this.wrapText(text, maxW);
    ctx.restore();
    for (let i = 0; i < lines.length; i++) {
      this.drawText(lines[i], x, y + i * lineH, opts);
    }
    return lines.length * lineH;
  };

  G.drawMenuBackdrop = function (alpha) {
    const ctx = this.ctx;
    this.cam.x = 300 + Math.sin(this.time * 0.05) * 150;
    this.cam.y = 150 + Math.cos(this.time * 0.04) * 60;
    KNY.Backgrounds.drawBack(ctx, this, this.menuBg, this.time);
    KNY.Backgrounds.drawFront(ctx, this, this.menuBg, this.time);

    const gr = ctx.createLinearGradient(0, 0, 0, this.h);
    gr.addColorStop(0, 'rgba(5,4,10,' + (alpha === undefined ? 0.72 : alpha) + ')');
    gr.addColorStop(0.45, 'rgba(5,4,10,0.22)');
    gr.addColorStop(1, 'rgba(5,4,10,0.88)');
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, this.w, this.h);
  };

  G.drawSlayerSilhouette = function (ctx, x, y, s, t) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);

    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 40, 12, 0, 0, TAU);
    ctx.fill();

    // Pernas
    ctx.fillStyle = '#06040c';
    U.roundRect(ctx, -17, -54, 13, 54, 5);
    ctx.fill();
    U.roundRect(ctx, 4, -54, 13, 54, 5);
    ctx.fill();

    // Haori esvoaçante
    ctx.beginPath();
    ctx.moveTo(-16, -104);
    ctx.quadraticCurveTo(-46, -70, -36, -20);
    ctx.lineTo(-8, -34);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(16, -104);
    ctx.quadraticCurveTo(42, -74, 34, -28);
    ctx.lineTo(10, -38);
    ctx.closePath();
    ctx.fill();

    // Tronco
    ctx.beginPath();
    ctx.ellipse(0, -80, 20, 30, 0, 0, TAU);
    ctx.fill();

    // Cabeça e cabelo
    ctx.beginPath();
    ctx.arc(0, -118, 15, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-15, -122);
    ctx.lineTo(-20, -108);
    ctx.lineTo(-9, -114);
    ctx.lineTo(-8, -100);
    ctx.lineTo(2, -112);
    ctx.lineTo(10, -102);
    ctx.lineTo(12, -116);
    ctx.lineTo(19, -110);
    ctx.lineTo(14, -128);
    ctx.closePath();
    ctx.fill();

    // Lâmina erguida
    ctx.strokeStyle = '#1a1626';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(16, -92);
    ctx.lineTo(62, -162);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(200,220,255,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(20, -98);
    ctx.lineTo(64, -164);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(232,176,75,0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(12, -88);
    ctx.lineTo(22, -96);
    ctx.stroke();

    // Luz de contorno
    ctx.strokeStyle = 'rgba(167,123,255,0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-14, -128);
    ctx.quadraticCurveTo(-24, -100, -20, -70);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-15, -54);
    ctx.lineTo(-15, -6);
    ctx.stroke();

    ctx.restore();
  };

  G.drawMenuTitle = function () {
    const ctx = this.ctx;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.font = '700 76px Georgia, "Times New Roman", serif';
    try {
      ctx.letterSpacing = '3px';
    } catch (e) {}
    const gr = ctx.createLinearGradient(0, 110, 0, 270);
    gr.addColorStop(0, '#fff7e4');
    gr.addColorStop(0.45, '#f0cf8a');
    gr.addColorStop(0.72, '#e8b04b');
    gr.addColorStop(1, '#a86a26');
    ctx.fillStyle = gr;
    ctx.shadowColor = 'rgba(232,176,75,0.42)';
    ctx.shadowBlur = 36;
    ctx.fillText('LÂMINA DO', 640, 178);
    ctx.fillText('CREPÚSCULO', 640, 258);
    ctx.restore();
  };

  /* --------------------------- Menu principal --------------------------- */

  G.drawMenu = function () {
    const ctx = this.ctx;
    const w = this.w;
    const h = this.h;
    this.drawMenuBackdrop();

    // Traço de espada decorativo
    ctx.save();
    ctx.globalAlpha = 0.13;
    ctx.strokeStyle = '#ff4d6d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(150, 306);
    ctx.quadraticCurveTo(640, 236, 1130, 306);
    ctx.stroke();
    ctx.restore();

    this.drawSlayerSilhouette(ctx, 1086, 642, 2.0, this.time);

    // Texto vertical japonês
    const chars = ['鬼', '滅', 'の', '刃'];
    for (let i = 0; i < chars.length; i++) {
      this.drawText(chars[i], 68, 318 + i * 38, {
        size: 27,
        align: 'center',
        color: '#e8d9c0',
        alpha: 0.22,
        font: '"Yu Mincho", "MS Mincho", serif',
      });
    }

    this.drawText('UM FAN GAME INSPIRADO EM KIMETSU NO YAIBA', w / 2, 98, {
      size: 11,
      weight: 600,
      align: 'center',
      color: '#c9a96a',
      letterSpacing: '5px',
      alpha: 0.85,
    });

    this.drawMenuTitle();

    // Ornamento
    ctx.save();
    ctx.strokeStyle = 'rgba(232,176,75,0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(402, 286);
    ctx.lineTo(620, 286);
    ctx.moveTo(660, 286);
    ctx.lineTo(878, 286);
    ctx.stroke();
    ctx.fillStyle = '#e8b04b';
    U.diamond(ctx, 640, 286, 6);
    ctx.fill();
    ctx.restore();

    const items = this.menuLayout();
    for (let i = 0; i < items.length; i++) {
      this.drawButton(items[i], i === this.menuIndex, '#e8b04b');
    }

    this.drawText('WASD / SETAS NAVEGAR   ·   ENTER SELECIONAR   ·   M SILENCIAR', w / 2, h - 24, {
      size: 10,
      align: 'center',
      color: '#b9ad9a',
      alpha: 0.75,
      letterSpacing: '1.2px',
    });

    this.drawText('MELHOR PONTUAÇÃO  ' + U.formatScore(this.best), 30, h - 58, {
      size: 10,
      weight: 600,
      color: '#c9a96a',
      letterSpacing: '1.2px',
      alpha: 0.8,
    });

    this.drawText('FASES DESBLOQUEADAS  ' + this.unlocked + ' / 5', w - 30, h - 58, {
      size: 10,
      weight: 600,
      align: 'right',
      color: '#c9a96a',
      letterSpacing: '1.2px',
      alpha: 0.8,
    });

    this.drawText('PROJETO FINAL · HTML5 CANVAS 2D', w / 2, 60, {
      size: 9,
      align: 'center',
      color: '#7d7388',
      letterSpacing: '2px',
      alpha: 0.8,
    });
  };

  /* --------------------------- Seleção de fase --------------------------- */

  G.drawLevelSelect = function () {
    const ctx = this.ctx;
    const w = this.w;
    const h = this.h;
    this.drawMenuBackdrop(0.55);

    this.drawText('SELECIONE A FASE', w / 2, 118, {
      size: 36,
      weight: 700,
      align: 'center',
      color: '#f0dfbe',
      font: 'Georgia, serif',
      letterSpacing: '4px',
      shadow: 'rgba(232,176,75,0.3)',
      blur: 24,
    });
    this.drawText('A NOITE TEM CINCO CAPÍTULOS', w / 2, 146, {
      size: 10,
      align: 'center',
      color: '#c9a96a',
      letterSpacing: '4px',
    });

    const cards = this.levelCardLayout();
    for (const c of cards) {
      const L = c.level;
      const locked = c.index + 1 > this.unlocked;
      const sel = c.index === this.levelSelectIndex;
      const accent = L.accent;

      ctx.save();
      if (sel) ctx.translate(0, -8);

      if (sel) {
        ctx.shadowColor = U.rgba(accent, 0.55);
        ctx.shadowBlur = 30;
      }
      U.roundRect(ctx, c.x, c.y, c.w, c.h, 10);
      ctx.fillStyle = locked ? 'rgba(8,6,12,0.78)' : 'rgba(14,10,22,0.86)';
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = sel ? accent : 'rgba(200,170,120,0.2)';
      ctx.lineWidth = sel ? 1.8 : 1;
      ctx.stroke();

      // Brilho superior
      const gr = ctx.createLinearGradient(c.x, c.y, c.x, c.y + 120);
      gr.addColorStop(0, U.rgba(accent, locked ? 0.03 : 0.14));
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gr;
      ctx.fillRect(c.x + 1, c.y + 1, c.w - 2, 118);

      this.drawText('FASE 0' + (c.index + 1), c.x + 18, c.y + 28, {
        size: 9,
        weight: 700,
        color: sel ? accent : '#8f8298',
        letterSpacing: '2px',
      });

      this.drawText(String(c.index + 1), c.x + 18, c.y + 86, {
        size: 48,
        weight: 700,
        font: 'Georgia, serif',
        color: sel ? accent : locked ? 'rgba(200,190,210,0.28)' : 'rgba(240,223,190,0.78)',
      });

      ctx.strokeStyle = U.rgba(accent, sel ? 0.6 : 0.2);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(c.x + 18, c.y + 100);
      ctx.lineTo(c.x + c.w - 18, c.y + 100);
      ctx.stroke();

      // Nome (com quebra de linha)
      ctx.save();
      ctx.font = '600 16px Georgia, serif';
      const nameLines = this.wrapText(L.name, c.w - 36);
      ctx.restore();
      for (let i = 0; i < Math.min(2, nameLines.length); i++) {
        this.drawText(nameLines[i], c.x + 18, c.y + 132 + i * 20, {
          size: 16,
          weight: 600,
          font: 'Georgia, serif',
          color: locked ? 'rgba(200,190,210,0.35)' : '#f0dfbe',
        });
      }

      this.drawText(L.subtitle.toUpperCase(), c.x + 18, c.y + 186, {
        size: 9,
        weight: 600,
        color: locked ? 'rgba(200,190,210,0.25)' : U.rgba(accent, 0.9),
        letterSpacing: '1.2px',
      });

      ctx.save();
      ctx.font = '400 11px "Segoe UI", sans-serif';
      const objLines = this.wrapText(L.objective, c.w - 36);
      ctx.restore();
      for (let i = 0; i < Math.min(2, objLines.length); i++) {
        this.drawText(objLines[i], c.x + 18, c.y + 218 + i * 16, {
          size: 11,
          color: locked ? 'rgba(200,190,210,0.25)' : '#a99fb4',
        });
      }

      if (locked) {
        // Cadeado
        const lx = c.x + c.w / 2;
        const ly = c.y + 268;
        ctx.strokeStyle = 'rgba(200,190,210,0.4)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(lx, ly - 6, 6, Math.PI, TAU);
        ctx.stroke();
        ctx.fillStyle = 'rgba(200,190,210,0.4)';
        U.roundRect(ctx, lx - 9, ly - 4, 18, 14, 3);
        ctx.fill();
        this.drawText('BLOQUEADA', lx + 18, ly + 8, {
          size: 9,
          weight: 600,
          color: 'rgba(200,190,210,0.45)',
          letterSpacing: '1.5px',
        });
      } else {
        ctx.fillStyle = sel ? accent : U.rgba(accent, 0.6);
        U.diamond(ctx, c.x + 24, c.y + 272, 4);
        ctx.fill();
        this.drawText(sel ? 'PRESSIONE ENTER' : 'DISPONÍVEL', c.x + 36, c.y + 276, {
          size: 9,
          weight: 600,
          color: sel ? '#f0dfbe' : 'rgba(200,190,210,0.5)',
          letterSpacing: '1.2px',
        });
      }

      ctx.restore();
    }

    this.drawText('CONCLUA UMA FASE PARA DESBLOQUEAR A PRÓXIMA', w / 2, 590, {
      size: 10,
      align: 'center',
      color: '#8f8298',
      letterSpacing: '1.5px',
    });

    this.drawText('SETAS / 1-5 ESCOLHER   ·   ENTER JOGAR   ·   ESC VOLTAR', w / 2, h - 24, {
      size: 10,
      align: 'center',
      color: '#b9ad9a',
      alpha: 0.75,
      letterSpacing: '1.2px',
    });
  };

  /* --------------------------- Como jogar --------------------------- */

  G.drawHowTo = function () {
    const ctx = this.ctx;
    const w = this.w;
    const h = this.h;
    this.drawMenuBackdrop(0.6);

    this.panel(140, 74, 1000, 574, 12, {
      fill: 'rgba(8,6,14,0.86)',
      border: 'rgba(232,176,75,0.28)',
      glow: 'rgba(232,176,75,0.12)',
    });

    this.drawText('COMO JOGAR', w / 2, 136, {
      size: 32,
      weight: 700,
      align: 'center',
      font: 'Georgia, serif',
      color: '#f0dfbe',
      letterSpacing: '3px',
    });
    this.drawText('LÂMINA DO CREPÚSCULO', w / 2, 160, {
      size: 9,
      align: 'center',
      color: '#c9a96a',
      letterSpacing: '4px',
    });

    this.drawText('CONTROLES', 190, 214, {
      size: 10,
      weight: 700,
      color: '#c9a96a',
      letterSpacing: '2.5px',
    });

    const rows = [
      ['MOVER', ['W A S D', 'SETAS']],
      ['ATACAR', ['J', 'ESPAÇO', 'CLIQUE']],
      ['ESQUIVAR', ['K', 'SHIFT', 'BOTÃO DIR.']],
      ['RESPIRAÇÃO', ['E', 'L']],
      ['PAUSA', ['ESC', 'P']],
      ['SOM', ['M']],
    ];

    for (let i = 0; i < rows.length; i++) {
      const y = 250 + i * 46;
      this.drawText(rows[i][0], 190, y + 18, {
        size: 12,
        weight: 600,
        color: '#d9c8a8',
        letterSpacing: '1.2px',
      });
      let x = 340;
      for (const key of rows[i][1]) {
        x += this.keycap(x, y, key) + 8;
      }
    }

    this.drawText('OBJETIVO', 700, 214, {
      size: 10,
      weight: 700,
      color: '#c9a96a',
      letterSpacing: '2.5px',
    });

    const tips = [
      'Derrote a cota de demônios para purificar a área e avançar de fase.',
      'O terceiro golpe do combo causa dano extra e abre uma onda dourada.',
      'A esquiva (K, Shift ou botão direito) concede invulnerabilidade breve — atravesse ataques.',
      'A Respiração da Água (E) dispara três cortes à distância.',
      'Colete onigiri para recuperar vida e gotas azuis para recarregar a respiração.',
      'Fases desbloqueadas ficam salvas no navegador.',
    ];

    let ty = 252;
    for (const tip of tips) {
      ctx.save();
      ctx.fillStyle = '#e8b04b';
      U.diamond(ctx, 704, ty - 5, 3.5);
      ctx.fill();
      ctx.restore();
      const used = this.drawParagraph(tip, 718, ty, 380, 19, {
        size: 12.5,
        color: '#b9ad9a',
      });
      ty += Math.max(34, used + 12);
    }

    this.panel(700, 502, 396, 96, 8, {
      fill: 'rgba(232,176,75,0.05)',
      border: 'rgba(232,176,75,0.18)',
    });
    this.drawText('DICA DO CAÇADOR', 718, 526, {
      size: 9,
      weight: 700,
      color: '#c9a96a',
      letterSpacing: '2px',
    });
    this.drawParagraph(
      'Observe o brilho vermelho antes dos botes. A calma também é uma técnica de respiração.',
      718,
      548,
      360,
      17,
      { size: 12, color: '#8f8298' }
    );

    this.drawText('ENTER / ESC — VOLTAR', w / 2, h - 24, {
      size: 10,
      align: 'center',
      color: '#b9ad9a',
      alpha: 0.8,
      letterSpacing: '1.5px',
    });
  };

  /* --------------------------- Créditos --------------------------- */

  G.drawCredits = function () {
    const w = this.w;
    const h = this.h;
    this.drawMenuBackdrop(0.62);

    this.panel(340, 104, 600, 512, 12, {
      fill: 'rgba(8,6,14,0.88)',
      border: 'rgba(232,176,75,0.28)',
      glow: 'rgba(232,176,75,0.1)',
    });

    this.drawText('CRÉDITOS', w / 2, 172, {
      size: 34,
      weight: 700,
      align: 'center',
      font: 'Georgia, serif',
      color: '#f0dfbe',
      letterSpacing: '4px',
    });

    this.drawText('PROJETO FINAL · JOGO DE 5 FASES', w / 2, 200, {
      size: 9,
      align: 'center',
      color: '#c9a96a',
      letterSpacing: '3px',
    });

    const lines = [
      ['INTEGRANTE', 'Guilherme Poisler Schultze Galvão'],
      ['TURMA', '3DSB'],
      ['LINGUAGEM', 'JavaScript (ES6+)'],
      ['RENDERIZAÇÃO', 'HTML5 Canvas 2D'],
      ['ÁUDIO', 'WebAudio API (100% procedural)'],
      ['INSPIRAÇÃO', 'Kimetsu no Yaiba — fan game sem fins comerciais'],
    ];

    let y = 252;
    for (const [label, value] of lines) {
      this.drawText(label, 392, y, {
        size: 9,
        weight: 700,
        color: '#8f8298',
        letterSpacing: '2px',
      });
      this.drawText(value, 560, y, {
        size: 13,
        color: '#d9c8a8',
      });
      y += 38;
    }

    this.drawText('Arte, animações e trilha criadas por código.', w / 2, 512, {
      size: 11,
      align: 'center',
      color: '#8f8298',
    });

    this.drawText('Obrigado por jogar.', w / 2, 552, {
      size: 15,
      align: 'center',
      font: 'Georgia, serif',
      color: '#e8b04b',
      letterSpacing: '1px',
    });

    this.drawText('ENTER / ESC — VOLTAR', w / 2, h - 24, {
      size: 10,
      align: 'center',
      color: '#b9ad9a',
      alpha: 0.8,
      letterSpacing: '1.5px',
    });
  };

  /* --------------------------- Intro da fase --------------------------- */

  G.drawIntro = function () {
    const ctx = this.ctx;
    const w = this.w;
    const h = this.h;
    const L = this.level;
    const a = U.clamp(this.introT / 0.55, 0, 1);
    const slide = (1 - U.easeOutCubic(a)) * 26;

    this.drawWorld();

    const gr = ctx.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, 'rgba(4,3,8,0.55)');
    gr.addColorStop(0.5, 'rgba(4,3,8,0.72)');
    gr.addColorStop(1, 'rgba(4,3,8,0.9)');
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, w, h);

    this.drawText('FASE 0' + L.id, w / 2, 190 + slide, {
      size: 11,
      weight: 700,
      align: 'center',
      color: L.accent,
      letterSpacing: '7px',
      alpha: a,
    });

    this.drawText(L.name.toUpperCase(), w / 2, 254 + slide, {
      size: 46,
      weight: 700,
      align: 'center',
      font: 'Georgia, serif',
      color: '#f7ecd8',
      letterSpacing: '3px',
      shadow: U.rgba(L.accent, 0.5),
      blur: 28,
      alpha: a,
    });

    this.drawText(L.subtitle.toUpperCase(), w / 2, 292 + slide, {
      size: 11,
      align: 'center',
      color: L.accent,
      letterSpacing: '5px',
      alpha: a * 0.9,
    });

    ctx.save();
    ctx.globalAlpha = a * 0.5;
    ctx.strokeStyle = L.accent;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(w / 2 - 200, 316 + slide);
    ctx.lineTo(w / 2 + 200, 316 + slide);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.font = '400 15px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    const lines = this.wrapText(L.story, 760);
    ctx.restore();
    for (let i = 0; i < lines.length; i++) {
      this.drawText(lines[i], w / 2, 356 + slide + i * 24, {
        size: 15,
        align: 'center',
        color: '#c9c0b0',
        alpha: a * 0.92,
      });
    }

    const oy = 452 + slide;
    this.panel(w / 2 - 240, oy, 480, 62, 8, {
      fill: 'rgba(8,6,14,0.72)',
      border: U.rgba(L.accent, 0.35),
      glow: U.rgba(L.accent, 0.12),
    });
    this.drawText('OBJETIVO', w / 2, oy + 22, {
      size: 9,
      weight: 700,
      align: 'center',
      color: '#8f8298',
      letterSpacing: '3px',
      alpha: a,
    });
    this.drawText(L.objective.toUpperCase(), w / 2, oy + 45, {
      size: 15,
      weight: 600,
      align: 'center',
      color: L.accent,
      letterSpacing: '1px',
      alpha: a,
    });

    this.drawText('DICA: ' + L.tip, w / 2, 552 + slide, {
      size: 11,
      align: 'center',
      color: '#8f8298',
      alpha: a * 0.9,
    });

    const pulse = 0.55 + Math.sin(this.time * 4) * 0.35;
    this.drawText('PRESSIONE ENTER PARA COMEÇAR', w / 2, 624, {
      size: 12,
      weight: 700,
      align: 'center',
      color: '#f0dfbe',
      letterSpacing: '3px',
      alpha: pulse,
    });

    this.drawText('ESC — VOLTAR AO MENU', 36, h - 24, {
      size: 9,
      color: '#8f8298',
      letterSpacing: '1.5px',
      alpha: 0.8,
    });

    this.drawText('FASE ' + L.id + ' / 5', w - 36, h - 24, {
      size: 9,
      align: 'right',
      color: '#8f8298',
      letterSpacing: '1.5px',
      alpha: 0.8,
    });
  };

  /* --------------------------- Pausa --------------------------- */

  G.drawPause = function () {
    const ctx = this.ctx;
    const w = this.w;
    const h = this.h;
    ctx.fillStyle = 'rgba(4,3,8,0.74)';
    ctx.fillRect(0, 0, w, h);

    this.panel(w / 2 - 250, 176, 500, 444, 12, {
      fill: 'rgba(8,6,14,0.92)',
      border: 'rgba(232,176,75,0.3)',
      glow: 'rgba(232,176,75,0.14)',
    });

    this.drawText('PAUSA', w / 2, 240, {
      size: 36,
      weight: 700,
      align: 'center',
      font: 'Georgia, serif',
      color: '#f0dfbe',
      letterSpacing: '5px',
    });
    this.drawText('A LÂMINA ESPERA.', w / 2, 266, {
      size: 9,
      align: 'center',
      color: '#c9a96a',
      letterSpacing: '3px',
    });

    const opts = this.pauseLayout();
    for (let i = 0; i < opts.length; i++) {
      this.drawButton(opts[i], i === this.pauseIndex, '#e8b04b');
    }

    this.drawText('ESC — CONTINUAR', w / 2, 592, {
      size: 9,
      align: 'center',
      color: '#8f8298',
      letterSpacing: '2px',
    });
  };

  /* --------------------------- Fase concluída --------------------------- */

  G.drawLevelClear = function () {
    const ctx = this.ctx;
    const w = this.w;
    const h = this.h;
    const L = this.level;
    const res = this.levelResult || { kills: this.kills, time: this.levelTime, score: 0, maxCombo: 0, rank: 'A', hp: 100 };

    ctx.fillStyle = 'rgba(4,3,8,0.78)';
    ctx.fillRect(0, 0, w, h);

    this.panel(250, 128, 780, 466, 12, {
      fill: 'rgba(8,6,14,0.92)',
      border: U.rgba(L.accent, 0.4),
      glow: U.rgba(L.accent, 0.16),
    });

    this.drawText('FASE CONCLUÍDA', w / 2, 194, {
      size: 34,
      weight: 700,
      align: 'center',
      font: 'Georgia, serif',
      color: '#f0dfbe',
      letterSpacing: '4px',
      shadow: U.rgba(L.accent, 0.6),
      blur: 26,
    });

    this.drawText('FASE 0' + L.id + ' · ' + L.name.toUpperCase(), w / 2, 222, {
      size: 10,
      align: 'center',
      color: L.accent,
      letterSpacing: '3px',
    });

    ctx.save();
    ctx.strokeStyle = 'rgba(232,176,75,0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(310, 244);
    ctx.lineTo(970, 244);
    ctx.stroke();
    ctx.restore();

    const rows = [
      ['DEMÔNIOS DERROTADOS', String(res.kills)],
      ['TEMPO', U.formatTime(res.time)],
      ['COMBO MÁXIMO', String(res.maxCombo)],
      ['PONTOS NA FASE', U.formatScore(res.score)],
      ['VIDA RESTANTE', res.hp + ' / 100'],
    ];

    for (let i = 0; i < rows.length; i++) {
      const y = 294 + i * 44;
      this.drawText(rows[i][0], 330, y, {
        size: 10,
        weight: 600,
        color: '#8f8298',
        letterSpacing: '1.8px',
      });
      this.drawText(rows[i][1], 700, y + 2, {
        size: 20,
        weight: 600,
        align: 'right',
        font: 'Georgia, serif',
        color: '#f0dfbe',
      });
      ctx.strokeStyle = 'rgba(255,255,255,0.05)';
      ctx.beginPath();
      ctx.moveTo(330, y + 14);
      ctx.lineTo(700, y + 14);
      ctx.stroke();
    }

    // Rank
    const rx = 860;
    const ry = 352;
    this.drawText('RANK', rx, 276, {
      size: 9,
      weight: 700,
      align: 'center',
      color: '#8f8298',
      letterSpacing: '3px',
    });
    ctx.save();
    ctx.shadowColor = U.rgba(L.accent, 0.7);
    ctx.shadowBlur = 26;
    ctx.strokeStyle = U.rgba(L.accent, 0.7);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(rx, ry, 62, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = U.rgba(L.accent, 0.08);
    ctx.fill();
    ctx.restore();
    this.drawText(res.rank, rx, ry + 24, {
      size: 72,
      weight: 700,
      align: 'center',
      font: 'Georgia, serif',
      color: L.accent,
      shadow: U.rgba(L.accent, 0.8),
      blur: 24,
    });
    this.drawText('PURIFICADO', rx, ry + 92, {
      size: 8,
      align: 'center',
      color: '#8f8298',
      letterSpacing: '2px',
    });

    const pulse = 0.55 + Math.sin(this.time * 4) * 0.35;
    this.drawText('ENTER — PRÓXIMA FASE', w / 2, 558, {
      size: 12,
      weight: 700,
      align: 'center',
      color: '#f0dfbe',
      letterSpacing: '3px',
      alpha: pulse,
    });

    this.drawText('ESC — MENU', w / 2, 582, {
      size: 9,
      align: 'center',
      color: '#8f8298',
      letterSpacing: '1.5px',
    });
  };

  /* --------------------------- Derrota --------------------------- */

  G.drawGameOver = function () {
    const ctx = this.ctx;
    const w = this.w;
    const h = this.h;

    const gr = ctx.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, 'rgba(30,3,8,0.72)');
    gr.addColorStop(0.5, 'rgba(10,2,6,0.86)');
    gr.addColorStop(1, 'rgba(3,1,4,0.94)');
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, w, h);

    this.panel(w / 2 - 330, 160, 660, 420, 12, {
      fill: 'rgba(10,4,8,0.9)',
      border: 'rgba(255,77,109,0.35)',
      glow: 'rgba(255,43,77,0.16)',
    });

    this.drawText('VOCÊ CAIU', w / 2, 250, {
      size: 52,
      weight: 700,
      align: 'center',
      font: 'Georgia, serif',
      color: '#ff4d6d',
      letterSpacing: '5px',
      shadow: 'rgba(255,43,77,0.8)',
      blur: 30,
    });

    this.drawText('A lâmina falhou... mas o amanhecer ainda pode ser conquistado.', w / 2, 292, {
      size: 13,
      align: 'center',
      font: 'Georgia, serif',
      color: '#c9c0b0',
    });

    ctx.save();
    ctx.strokeStyle = 'rgba(255,77,109,0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(w / 2 - 200, 316);
    ctx.lineTo(w / 2 + 200, 316);
    ctx.stroke();
    ctx.restore();

    this.drawText('PONTUAÇÃO', w / 2 - 180, 356, {
      size: 9,
      weight: 600,
      color: '#8f8298',
      letterSpacing: '2px',
    });
    this.drawText(U.formatScore(this.score), w / 2 + 180, 362, {
      size: 26,
      weight: 700,
      align: 'right',
      font: 'Georgia, serif',
      color: '#f0dfbe',
    });

    this.drawText('DEMÔNIOS', w / 2 - 180, 394, {
      size: 9,
      weight: 600,
      color: '#8f8298',
      letterSpacing: '2px',
    });
    this.drawText(String(this.stats.kills || 0), w / 2 + 180, 400, {
      size: 22,
      weight: 600,
      align: 'right',
      font: 'Georgia, serif',
      color: '#f0dfbe',
    });

    this.drawText('FASE ' + this.level.id + ' · ' + this.level.name.toUpperCase(), w / 2, 444, {
      size: 9,
      align: 'center',
      color: '#8f8298',
      letterSpacing: '2px',
    });

    const pulse = 0.6 + Math.sin(this.time * 4) * 0.3;
    this.drawText('ENTER / R — TENTAR NOVAMENTE', w / 2, 504, {
      size: 13,
      weight: 700,
      align: 'center',
      color: '#f0dfbe',
      letterSpacing: '2px',
      alpha: pulse,
    });
    this.drawText('ESC — VOLTAR AO MENU', w / 2, 534, {
      size: 10,
      align: 'center',
      color: '#8f8298',
      letterSpacing: '1.5px',
    });
  };

  /* --------------------------- Vitória --------------------------- */

  G.drawVictory = function () {
    const ctx = this.ctx;
    const w = this.w;
    const h = this.h;

    this.cam.x = 300 + Math.sin(this.time * 0.04) * 120;
    this.cam.y = 150 + Math.cos(this.time * 0.03) * 50;
    KNY.Backgrounds.drawBack(ctx, this, this.menuBg, this.time);
    KNY.Backgrounds.drawFront(ctx, this, this.menuBg, this.time);

    // Amanhecer
    const dawn = ctx.createLinearGradient(0, 0, 0, h);
    dawn.addColorStop(0, 'rgba(255,150,90,0.22)');
    dawn.addColorStop(0.35, 'rgba(120,40,60,0.24)');
    dawn.addColorStop(1, 'rgba(5,3,10,0.9)');
    ctx.fillStyle = dawn;
    ctx.fillRect(0, 0, w, h);

    // Escurece o topo para o título respirar sobre a copa das árvores
    const topShade = ctx.createLinearGradient(0, 0, 0, 250);
    topShade.addColorStop(0, 'rgba(5,3,10,0.72)');
    topShade.addColorStop(0.55, 'rgba(5,3,10,0.34)');
    topShade.addColorStop(1, 'rgba(5,3,10,0)');
    ctx.fillStyle = topShade;
    ctx.fillRect(0, 0, w, 250);

    // Sol nascendo
    U.glowCircle(ctx, w / 2, 90, 420, '#ffb35c', 0.18);

    this.drawText('A NOITE TERMINOU', w / 2, 148, {
      size: 54,
      weight: 700,
      align: 'center',
      font: 'Georgia, serif',
      color: '#ffe9c2',
      letterSpacing: '4px',
      shadow: 'rgba(255,179,92,0.75)',
      blur: 40,
    });

    this.drawText('O AMANHECER PERTENCE AOS VIVOS', w / 2, 184, {
      size: 11,
      align: 'center',
      color: '#ffcf8a',
      letterSpacing: '6px',
    });

    ctx.save();
    ctx.strokeStyle = 'rgba(255,210,122,0.4)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(w / 2 - 260, 208);
    ctx.lineTo(w / 2 + 260, 208);
    ctx.stroke();
    ctx.fillStyle = '#ffd27a';
    U.diamond(ctx, w / 2, 208, 5);
    ctx.fill();
    ctx.restore();

    this.panel(w / 2 - 320, 240, 640, 306, 12, {
      fill: 'rgba(8,6,14,0.82)',
      border: 'rgba(255,210,122,0.32)',
      glow: 'rgba(255,179,92,0.14)',
    });

    this.drawText('PONTUAÇÃO FINAL', w / 2, 284, {
      size: 9,
      weight: 700,
      align: 'center',
      color: '#8f8298',
      letterSpacing: '3px',
    });

    this.drawText(U.formatScore(this.score), w / 2, 344, {
      size: 56,
      weight: 700,
      align: 'center',
      font: 'Georgia, serif',
      color: '#ffd27a',
      shadow: 'rgba(255,179,92,0.7)',
      blur: 30,
    });

    this.drawText('MELHOR  ' + U.formatScore(Math.max(this.best, this.score)), w / 2, 368, {
      size: 9,
      align: 'center',
      color: '#8f8298',
      letterSpacing: '2px',
    });

    const stats = [
      ['DEMÔNIOS', String(this.stats.kills || 0)],
      ['TEMPO', U.formatTime(this.runTime)],
      ['COMBO MÁX.', String(this.stats.maxCombo || this.maxCombo || 0)],
      ['FASES', '5 / 5'],
    ];
    const colW = 148;
    const x0 = w / 2 - (colW * stats.length) / 2;
    for (let i = 0; i < stats.length; i++) {
      const cx = x0 + colW * i + colW / 2;
      this.drawText(stats[i][0], cx, 414, {
        size: 8,
        align: 'center',
        color: '#8f8298',
        letterSpacing: '1.5px',
      });
      this.drawText(stats[i][1], cx, 444, {
        size: 22,
        weight: 600,
        align: 'center',
        font: 'Georgia, serif',
        color: '#f0dfbe',
      });
      if (i > 0) {
        ctx.strokeStyle = 'rgba(255,255,255,0.06)';
        ctx.beginPath();
        ctx.moveTo(x0 + colW * i, 402);
        ctx.lineTo(x0 + colW * i, 452);
        ctx.stroke();
      }
    }

    this.drawText('OBRIGADO POR JOGAR', w / 2, 500, {
      size: 9,
      align: 'center',
      color: '#c9a96a',
      letterSpacing: '4px',
    });

    const pulse = 0.55 + Math.sin(this.time * 4) * 0.35;
    this.drawText('ENTER — VOLTAR AO MENU', w / 2, 620, {
      size: 12,
      weight: 700,
      align: 'center',
      color: '#ffe9c2',
      letterSpacing: '3px',
      alpha: pulse,
    });

    this.drawText('LÂMINA DO CREPÚSCULO · PROJETO FINAL', w / 2, h - 24, {
      size: 9,
      align: 'center',
      color: '#8f8298',
      letterSpacing: '2px',
      alpha: 0.8,
    });
  };
})();
