/* =========================================================================
   LÂMINA DO CREPÚSCULO — ui.js
   Desenho do mundo, efeitos de tela e HUD. Métodos anexados a Game.prototype.
   ========================================================================= */
(function () {
  'use strict';

  const KNY = window.KNY;
  const U = KNY.U;
  const TAU = U.TAU;
  const G = KNY.Game.prototype;

  /* --------------------------- Helpers de desenho --------------------------- */

  G.drawText = function (str, x, y, opts) {
    opts = opts || {};
    const ctx = this.ctx;
    ctx.save();
    const font = opts.font || '"Segoe UI", system-ui, sans-serif';
    ctx.font = (opts.weight || 400) + ' ' + (opts.size || 16) + 'px ' + font;
    ctx.textAlign = opts.align || 'left';
    ctx.textBaseline = opts.baseline || 'alphabetic';
    ctx.fillStyle = opts.color || '#ffffff';
    if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
    if (opts.shadow) {
      ctx.shadowColor = opts.shadow;
      ctx.shadowBlur = opts.blur === undefined ? 12 : opts.blur;
    }
    if (opts.letterSpacing) ctx.letterSpacing = opts.letterSpacing;
    ctx.fillText(str, x, y);
    ctx.restore();
  };

  G.wrapText = function (text, maxWidth) {
    const ctx = this.ctx;
    const words = text.split(' ');
    const lines = [];
    let line = '';
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = w;
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
    return lines;
  };

  G.panel = function (x, y, w, h, r, opts) {
    opts = opts || {};
    const ctx = this.ctx;
    ctx.save();
    if (opts.glow) {
      ctx.shadowColor = opts.glow;
      ctx.shadowBlur = opts.blur || 24;
    }
    U.roundRect(ctx, x, y, w, h, r === undefined ? 10 : r);
    ctx.fillStyle = opts.fill || 'rgba(8,6,14,0.74)';
    ctx.fill();
    if (opts.border) {
      ctx.shadowBlur = 0;
      ctx.strokeStyle = opts.border;
      ctx.lineWidth = opts.borderWidth || 1.2;
      ctx.stroke();
    }
    ctx.restore();
  };

  G.keycap = function (x, y, label) {
    const ctx = this.ctx;
    ctx.save();
    ctx.font = '600 12px "Segoe UI", sans-serif';
    const tw = ctx.measureText(label).width;
    const w = Math.max(34, tw + 16);
    const h = 27;
    U.roundRect(ctx, x, y, w, h, 5);
    ctx.fillStyle = 'rgba(232,176,75,0.12)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(232,176,75,0.45)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#f0dfbe';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + w / 2, y + h / 2 + 0.5);
    ctx.restore();
    return w;
  };

  G.drawButton = function (b, selected, accent) {
    const ctx = this.ctx;
    accent = accent || '#e8b04b';
    ctx.save();
    if (selected) {
      ctx.shadowColor = U.rgba(accent, 0.65);
      ctx.shadowBlur = 26;
    }
    U.roundRect(ctx, b.x, b.y, b.w, b.h, 8);
    if (selected) {
      const gr = ctx.createLinearGradient(b.x, b.y, b.x + b.w, b.y + b.h);
      gr.addColorStop(0, 'rgba(120,32,44,0.92)');
      gr.addColorStop(0.55, 'rgba(74,22,32,0.92)');
      gr.addColorStop(1, 'rgba(38,12,20,0.94)');
      ctx.fillStyle = gr;
    } else {
      ctx.fillStyle = 'rgba(10,8,16,0.62)';
    }
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = selected ? accent : 'rgba(200,170,120,0.22)';
    ctx.lineWidth = selected ? 1.6 : 1;
    ctx.stroke();

    if (selected) {
      // Marcador de lâmina
      ctx.fillStyle = accent;
      U.diamond(ctx, b.x + 20, b.y + b.h / 2, 4.5);
      ctx.fill();
      ctx.strokeStyle = U.rgba(accent, 0.45);
      ctx.beginPath();
      ctx.moveTo(b.x + 36, b.y + b.h - 10);
      ctx.lineTo(b.x + 36, b.y + 10);
      ctx.stroke();
    }

    ctx.font = '600 17px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.letterSpacing = '2px';
    ctx.fillStyle = selected ? '#fff2d8' : '#b9ad9a';
    ctx.fillText(b.label, b.x + b.w / 2 + 6, b.y + b.h / 2 + 1);
    ctx.restore();
  };

  /* --------------------------- Mundo --------------------------- */

  G.drawWorld = function () {
    const ctx = this.ctx;
    KNY.Backgrounds.drawBack(ctx, this, this.bg, this.time);

    const sh = this.cam.shake;
    const sx = (Math.random() - 0.5) * sh;
    const sy = (Math.random() - 0.5) * sh;

    ctx.save();
    ctx.translate(-this.cam.x + sx, -this.cam.y + sy);

    // Perigos no chão (abaixo das entidades)
    for (const h of this.hazards) h.draw(ctx);

    const list = [];
    for (const e of this.enemies) {
      if (!e.dead || e.boss) list.push(e);
    }
    if (!this.player.dead) list.push(this.player);
    for (const pk of this.pickups) list.push(pk);
    list.sort((a, b) => a.y - b.y);

    const cullL = this.cam.x - 140;
    const cullR = this.cam.x + this.w + 140;
    const cullT = this.cam.y - 180;
    const cullB = this.cam.y + this.h + 140;

    for (const it of list) {
      if (it.x < cullL || it.x > cullR || it.y < cullT || it.y > cullB) continue;
      it.draw(ctx);
    }

    for (const pr of this.projectiles) pr.draw(ctx);
    for (const p of this.particles) p.draw(ctx);

    ctx.restore();

    KNY.Backgrounds.drawFront(ctx, this, this.bg, this.time);
  };

  G.drawScreenEffects = function () {
    const ctx = this.ctx;
    const p = this.player;
    const w = this.w;
    const h = this.h;

    if (this.damageFlash > 0) {
      ctx.fillStyle = 'rgba(255,40,60,' + (this.damageFlash * 0.34).toFixed(3) + ')';
      ctx.fillRect(0, 0, w, h);
    }

    const hpR = p.hp / p.maxHp;
    if (hpR < 0.35 && !p.dead) {
      const pulse = 0.14 + Math.sin(this.time * 5) * 0.06;
      const g = ctx.createRadialGradient(w / 2, h / 2, h * 0.35, w / 2, h / 2, h * 0.8);
      g.addColorStop(0, 'rgba(255,0,30,0)');
      g.addColorStop(1, 'rgba(255,0,30,' + Math.max(0.05, pulse).toFixed(3) + ')');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }

    if (this.clearing) {
      const a = U.clamp(this.clearT / 1.7, 0, 1);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, h * 0.85);
      g.addColorStop(0, 'rgba(255,210,122,' + (a * 0.08).toFixed(3) + ')');
      g.addColorStop(1, 'rgba(255,210,122,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    // Nome do chefe ao despertar
    if (this.boss && this.boss.introT > 0 && !this.boss.dead) {
      const a = U.clamp(this.boss.introT / 1.4, 0, 1);
      this.drawText(this.boss.name, w / 2, h / 2 - 40, {
        size: 34,
        weight: 700,
        align: 'center',
        color: '#ff8a9a',
        font: 'Georgia, serif',
        letterSpacing: '5px',
        shadow: 'rgba(255,43,77,0.8)',
        blur: 30,
        alpha: a,
      });
      this.drawText('PREPARE-SE', w / 2, h / 2 + 2, {
        size: 12,
        align: 'center',
        color: '#c9a96a',
        letterSpacing: '6px',
        alpha: a * 0.9,
      });
    }
  };

  /* --------------------------- HUD --------------------------- */

  G.drawHUD = function () {
    const ctx = this.ctx;
    const p = this.player;
    const L = this.level;
    const w = this.w;
    const h = this.h;

    /* Painel do jogador */
    this.panel(20, 16, 330, 94, 10, {
      fill: 'rgba(8,6,14,0.72)',
      border: 'rgba(232,176,75,0.25)',
    });

    this.drawText('FASE ' + L.id + ' · ' + L.name.toUpperCase(), 38, 38, {
      size: 10,
      weight: 700,
      color: '#c9a96a',
      letterSpacing: '1.4px',
    });

    const bx = 38;
    const by = 50;
    const bw = 205;
    const bh = 15;

    U.roundRect(ctx, bx, by, bw, bh, 4);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1;
    ctx.stroke();

    const hpR = U.clamp(p.hp / p.maxHp, 0, 1);
    if (hpR > 0) {
      const gr = ctx.createLinearGradient(bx, by, bx + bw, by);
      gr.addColorStop(0, '#ff2b4d');
      gr.addColorStop(0.6, '#ff6b4a');
      gr.addColorStop(1, '#ffb35c');
      ctx.save();
      ctx.shadowColor = 'rgba(255,60,80,0.55)';
      ctx.shadowBlur = 10;
      U.roundRect(ctx, bx, by, Math.max(4, bw * hpR), bh, 4);
      ctx.fillStyle = gr;
      ctx.fill();
      ctx.restore();
    }

    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 5; i++) {
      const x = bx + (bw * i) / 5;
      ctx.beginPath();
      ctx.moveTo(x, by + 1);
      ctx.lineTo(x, by + bh - 1);
      ctx.stroke();
    }

    this.drawText(Math.ceil(p.hp) + ' / 100', 254, by + 12, {
      size: 12,
      weight: 600,
      color: hpR < 0.35 ? '#ff8a9a' : '#f0e6d6',
    });

    // Cargas de respiração
    for (let i = 0; i < p.maxBreath; i++) {
      const x = 46 + i * 24;
      const y = 89;
      U.diamond(ctx, x, y, 7.5);
      if (i < p.breath) {
        ctx.save();
        ctx.shadowColor = '#7fd4ff';
        ctx.shadowBlur = 10;
        ctx.fillStyle = '#9fe6ff';
        ctx.fill();
        ctx.restore();
        U.diamond(ctx, x, y, 3.5);
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.fill();
      } else {
        ctx.strokeStyle = 'rgba(127,212,255,0.28)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    }
    this.drawText('RESPIRAÇÃO', 130, 93, {
      size: 9,
      weight: 600,
      color: '#8fa8b8',
      letterSpacing: '1.2px',
    });
    if (p.breath < p.maxBreath) {
      const ratio = p.breathTimer / 7;
      ctx.fillStyle = 'rgba(127,212,255,0.25)';
      ctx.fillRect(204, 90, 120 * ratio, 3);
    }

    /* Objetivo */
    const ow = 390;
    const ox = w / 2 - ow / 2;
    this.panel(ox, 16, ow, 68, 10, {
      fill: 'rgba(8,6,14,0.66)',
      border: 'rgba(232,176,75,0.18)',
    });

    let objText = L.objective.toUpperCase();
    let prog = 0;
    let progText = '';
    if (L.boss) {
      objText = 'DERROTE A LUA SUPERIOR';
      if (this.boss) {
        prog = 1 - this.boss.hp / this.boss.maxHp;
        progText = Math.ceil(this.boss.hp) + ' / ' + this.boss.maxHp;
      } else {
        prog = 0;
        progText = 'AGUARDE...';
      }
    } else {
      prog = U.clamp(this.kills / L.quota, 0, 1);
      progText = this.kills + ' / ' + L.quota;
    }

    this.drawText(objText, w / 2, 38, {
      size: 11,
      weight: 700,
      align: 'center',
      color: '#d9c8a8',
      letterSpacing: '2px',
    });

    const pbx = ox + 35;
    const pbw = ow - 70;
    U.roundRect(ctx, pbx, 47, pbw, 8, 4);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fill();
    if (prog > 0) {
      ctx.save();
      ctx.shadowColor = U.rgba(L.accent, 0.6);
      ctx.shadowBlur = 8;
      U.roundRect(ctx, pbx, 47, Math.max(2, pbw * prog), 8, 4);
      ctx.fillStyle = L.accent;
      ctx.fill();
      ctx.restore();
    }
    this.drawText(progText, w / 2, 73, {
      size: 10,
      weight: 600,
      align: 'center',
      color: '#b9ad9a',
      letterSpacing: '1px',
    });

    /* Pontuação */
    this.panel(w - 250, 16, 230, 68, 10, {
      fill: 'rgba(8,6,14,0.66)',
      border: 'rgba(232,176,75,0.18)',
    });
    this.drawText('PONTOS', w - 232, 38, {
      size: 9,
      weight: 600,
      color: '#8f8298',
      letterSpacing: '1.4px',
    });
    this.drawText(U.formatScore(this.score), w - 34, 62, {
      size: 25,
      weight: 700,
      align: 'right',
      color: '#f0dfbe',
      font: 'Georgia, serif',
    });
    this.drawText('MELHOR ' + U.formatScore(Math.max(this.best, this.score)), w - 34, 76, {
      size: 8,
      align: 'right',
      color: '#7d7388',
      letterSpacing: '0.6px',
    });

    /* Combo */
    if (this.comboCount >= 2) {
      const mult = this.comboMultiplier();
      const pop = 1 + this.comboPop * 0.16;
      ctx.save();
      ctx.translate(w - 52, 232);
      ctx.scale(pop, pop);
      this.drawText('x' + mult, 0, 0, {
        size: 44,
        weight: 700,
        align: 'right',
        color: '#ffd27a',
        font: 'Georgia, serif',
        shadow: 'rgba(255,138,92,0.8)',
        blur: 18,
      });
      this.drawText(this.comboCount + ' GOLPES', 0, 20, {
        size: 10,
        weight: 600,
        align: 'right',
        color: '#c9a96a',
        letterSpacing: '1.6px',
      });
      ctx.restore();
      const ratio = U.clamp(this.comboTimer / 2.2, 0, 1);
      ctx.fillStyle = 'rgba(255,210,122,0.45)';
      ctx.fillRect(w - 132, 244, 80 * ratio, 2);
    }

    /* Barra do chefe */
    if (this.boss && !this.boss.dead) {
      const bw2 = 560;
      const bx2 = w / 2 - bw2 / 2;
      const by2 = 104;
      this.panel(bx2 - 14, by2 - 22, bw2 + 28, 48, 8, {
        fill: 'rgba(20,4,10,0.62)',
        border: 'rgba(255,77,109,0.25)',
      });
      this.drawText(this.boss.name, w / 2, by2 - 7, {
        size: 10,
        weight: 700,
        align: 'center',
        color: '#ff8a9a',
        letterSpacing: '2.4px',
      });
      U.roundRect(ctx, bx2, by2, bw2, 12, 5);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fill();
      const r = U.clamp(this.boss.hp / this.boss.maxHp, 0, 1);
      if (r > 0) {
        const gr = ctx.createLinearGradient(bx2, by2, bx2 + bw2, by2);
        gr.addColorStop(0, '#ff2b4d');
        gr.addColorStop(0.5, '#ff4d6d');
        gr.addColorStop(1, '#ff8a5c');
        ctx.save();
        ctx.shadowColor = 'rgba(255,43,77,0.7)';
        ctx.shadowBlur = 12;
        U.roundRect(ctx, bx2, by2, Math.max(3, bw2 * r), 12, 5);
        ctx.fillStyle = gr;
        ctx.fill();
        ctx.restore();
      }
      for (let i = 0; i < 3; i++) {
        U.diamond(ctx, bx2 + bw2 - 12 - i * 16, by2 + 25, 4);
        ctx.fillStyle = i < this.boss.phase ? '#ff8a9a' : 'rgba(255,255,255,0.15)';
        ctx.fill();
      }
    }

    /* Dica de controles */
    const hintA = this.levelTime < 16 ? 0.75 : 0.3;
    this.drawText(
      'WASD MOVER   ·   J / CLIQUE ATACAR   ·   K / BOTÃO DIREITO ESQUIVAR   ·   E RESPIRAÇÃO   ·   ESC PAUSA',
      w / 2,
      h - 18,
      {
        size: 10,
        align: 'center',
        color: '#b9ad9a',
        alpha: hintA,
        letterSpacing: '1px',
      }
    );
  };

  G.drawToast = function () {
    const ctx = this.ctx;
    const a = U.clamp(this.toastTime / 0.4, 0, 1);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = '600 12px "Segoe UI", sans-serif';
    const tw = ctx.measureText(this.toast).width;
    const w = tw + 34;
    const x = this.w - w - 20;
    const y = this.h - 56;
    this.panel(x, y, w, 32, 7, {
      fill: 'rgba(10,8,16,0.85)',
      border: 'rgba(232,176,75,0.35)',
    });
    this.drawText(this.toast, x + w / 2, y + 21, {
      size: 12,
      weight: 600,
      align: 'center',
      color: '#f0dfbe',
      letterSpacing: '1px',
    });
    ctx.restore();
  };
})();
