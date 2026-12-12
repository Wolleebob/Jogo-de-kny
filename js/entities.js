/* =========================================================================
   LÂMINA DO CREPÚSCULO — entities.js
   Jogador, demônios, chefe, projéteis, partículas, coletáveis e perigos.
   Toda a arte é desenhada proceduralmente no Canvas 2D (sem imagens).
   ========================================================================= */
(function () {
  'use strict';

  const KNY = window.KNY;
  const U = KNY.U;
  const TAU = U.TAU;

  const ENEMY_TYPES = {
    grunt: {
      r: 16,
      hp: 5,
      speed: 118,
      dmg: 9,
      score: 100,
      body: '#33253f',
      dark: '#1e1528',
      accent: '#5b3a6e',
      eye: '#ff4d5e',
      name: 'Demônio',
    },
    runner: {
      r: 13,
      hp: 3,
      speed: 205,
      dmg: 7,
      score: 130,
      body: '#3f2430',
      dark: '#24131c',
      accent: '#6e2f3a',
      eye: '#ff9b3d',
      name: 'Demônio Veloz',
    },
    caster: {
      r: 15,
      hp: 5,
      speed: 95,
      dmg: 8,
      score: 160,
      body: '#252348',
      dark: '#141229',
      accent: '#4a3f8c',
      eye: '#c86bff',
      name: 'Demônio Bruxo',
    },
    brute: {
      r: 26,
      hp: 16,
      speed: 72,
      dmg: 16,
      score: 250,
      body: '#3a2b2b',
      dark: '#211616',
      accent: '#6b4a3a',
      eye: '#ff3b3b',
      name: 'Demônio Brutamontes',
    },
    boss: {
      r: 44,
      hp: 150,
      speed: 110,
      dmg: 22,
      score: 2500,
      body: '#22131f',
      dark: '#120812',
      accent: '#5a1230',
      eye: '#ff2b4d',
      name: 'Lua Superior',
    },
  };

  KNY.ENEMY_TYPES = ENEMY_TYPES;

  /* =======================================================================
     JOGADOR
     ======================================================================= */
  class Player {
    constructor(game, x, y) {
      this.g = game;
      this.r = 17;
      this.maxHp = 100;
      this.reset(x, y, this.maxHp);
    }

    reset(x, y, hp) {
      this.x = x;
      this.y = y;
      this.vx = 0;
      this.vy = 0;
      this.kx = 0;
      this.ky = 0;
      this.speed = 305;
      this.maxHp = 100;
      this.hp = hp === undefined ? this.maxHp : U.clamp(hp, 1, this.maxHp);
      this.facing = -Math.PI / 2;
      this.aim = this.facing;
      this.walk = 0;
      this.moving = false;
      this.attackTime = -1;
      this.attackDur = 0.22;
      this.attackCd = 0;
      this.attackDir = 0;
      this.attackRange = 92;
      this.attackArc = 2.0;
      this.attackDamage = 2.5;
      this.attackDone = true;
      this.combo = 0;
      this.comboTimer = 0;
      this.dashTime = 0;
      this.dashCd = 0;
      this.dashDir = { x: 1, y: 0 };
      this.invuln = 0;
      this.hurtFlash = 0;
      this.breath = 3;
      this.maxBreath = 3;
      this.breathTimer = 0;
      this.dead = false;
      this.afterimages = [];
      this.ghostTimer = 0;
      this.stepTimer = 0;
      this.attackTrail = [];
    }

    update(dt) {
      const g = this.g;
      const inp = g.input;
      if (this.dead) return;

      this.invuln = Math.max(0, this.invuln - dt);
      this.hurtFlash = Math.max(0, this.hurtFlash - dt);
      this.attackCd = Math.max(0, this.attackCd - dt);
      this.dashCd = Math.max(0, this.dashCd - dt);
      this.comboTimer = Math.max(0, this.comboTimer - dt);
      if (this.comboTimer <= 0) this.combo = 0;

      // Recarga de respiração
      if (this.breath < this.maxBreath) {
        this.breathTimer += dt;
        if (this.breathTimer >= 7) {
          this.breathTimer = 0;
          this.breath++;
          g.audio.tone(880, 0.18, 'sine', 0.04, 1320);
          g.spawnRing(this.x, this.y, '#7fd4ff', 26);
        }
      } else {
        this.breathTimer = 0;
      }

      // Entrada de movimento
      let ix = 0;
      let iy = 0;
      if (inp.down('KeyA') || inp.down('ArrowLeft')) ix -= 1;
      if (inp.down('KeyD') || inp.down('ArrowRight')) ix += 1;
      if (inp.down('KeyW') || inp.down('ArrowUp')) iy -= 1;
      if (inp.down('KeyS') || inp.down('ArrowDown')) iy += 1;
      const len = Math.hypot(ix, iy);
      if (len > 0) {
        ix /= len;
        iy /= len;
        this.facing = Math.atan2(iy, ix);
      }
      this.moving = len > 0;

      // Mira: mouse quando ativo, senão direção do movimento
      if (inp.mouseActive() && inp.mouse.inside) {
        const mw = g.screenToWorld(inp.mouse.x, inp.mouse.y);
        this.aim = Math.atan2(mw.y - this.y, mw.x - this.x);
      } else {
        this.aim = this.facing;
      }

      // Esquiva (dash) — K, Shift ou botão direito do mouse
      if (
        (inp.pressed('ShiftLeft') ||
          inp.pressed('ShiftRight') ||
          inp.pressed('KeyK') ||
          inp.mouse.rightClicked) &&
        this.dashCd <= 0
      ) {
        this.dashTime = 0.16;
        this.dashCd = 0.66;
        this.invuln = Math.max(this.invuln, 0.26);
        this.dashDir = len > 0 ? { x: ix, y: iy } : { x: Math.cos(this.aim), y: Math.sin(this.aim) };
        g.audio.dash();
        g.spawnBurst(this.x, this.y - 22, 8, {
          color: '#9fe6ff',
          speed: 120,
          size: 3,
          life: 0.35,
          type: 'spark',
        });
      }

      // Ataque
      if (inp.pressed('KeyJ') || inp.pressed('Space') || inp.mouse.clicked) {
        if (this.attackCd <= 0) {
          const dir = inp.mouse.clicked && inp.mouse.inside ? this.aim : this.facing;
          this.startAttack(dir);
        }
      }

      // Respiração da Água
      if ((inp.pressed('KeyE') || inp.pressed('KeyL')) && this.breath >= 1 && this.attackCd <= 0) {
        this.special();
      }

      // Movimento
      if (this.dashTime > 0) {
        this.dashTime -= dt;
        this.x += this.dashDir.x * 1050 * dt;
        this.y += this.dashDir.y * 1050 * dt;
        this.ghostTimer -= dt;
        if (this.ghostTimer <= 0) {
          this.ghostTimer = 0.022;
          this.afterimages.push({ x: this.x, y: this.y, life: 0.28, maxLife: 0.28, flip: Math.cos(this.facing) < 0 ? -1 : 1 });
        }
      } else {
        const atkPenalty = this.attackTime >= 0 && this.attackTime < this.attackDur ? 0.5 : 1;
        const tvx = ix * this.speed * atkPenalty;
        const tvy = iy * this.speed * atkPenalty;
        this.vx = U.damp(this.vx, tvx, 16, dt);
        this.vy = U.damp(this.vy, tvy, 16, dt);
        this.x += (this.vx + this.kx) * dt;
        this.y += (this.vy + this.ky) * dt;
      }

      // Knockback
      this.kx = U.damp(this.kx, 0, 7, dt);
      this.ky = U.damp(this.ky, 0, 7, dt);

      // Passos
      if (this.moving) {
        this.walk += dt;
        this.stepTimer -= dt;
        if (this.stepTimer <= 0) {
          this.stepTimer = 0.26;
          g.spawnBurst(this.x + U.rand(-8, 8), this.y + 2, 1, {
            color: '#7d7398',
            speed: 20,
            size: 3,
            life: 0.4,
            type: 'smoke',
          });
        }
      } else {
        this.walk += dt * 0.4;
      }

      // Limites do mundo (a fase do trem tem uma área jogável própria)
      const top = g.bounds ? g.bounds.top : 0;
      const bottom = g.bounds ? g.bounds.bottom : g.world.h;
      this.x = U.clamp(this.x, this.r + 10, g.world.w - this.r - 10);
      this.y = U.clamp(this.y, top + this.r, bottom - this.r);

      // Progresso do ataque
      if (this.attackTime >= 0) {
        this.attackTime += dt;
        if (!this.attackDone && this.attackTime >= 0.055) {
          this.attackDone = true;
          this.applyHit();
        }
        if (this.attackTime >= this.attackDur) {
          this.attackTime = -1;
        }
      }

      // Rastro fantasma
      for (let i = this.afterimages.length - 1; i >= 0; i--) {
        const a = this.afterimages[i];
        a.life -= dt;
        if (a.life <= 0) this.afterimages.splice(i, 1);
      }
    }

    startAttack(dir) {
      const g = this.g;
      // Assistência de mira: encaixa no inimigo mais próximo dentro de um cone
      let best = null;
      let bestD = 1e9;
      for (const e of g.enemies) {
        if (!e.alive || e.spawnT > 0) continue;
        const d = U.dist(this.x, this.y, e.x, e.y);
        if (d > 185 + e.r) continue;
        const ang = Math.atan2(e.y - this.y, e.x - this.x);
        if (Math.abs(U.angleDiff(ang, dir)) > 1.05) continue;
        if (d < bestD) {
          bestD = d;
          best = e;
        }
      }
      if (best) dir = Math.atan2(best.y - this.y, best.x - this.x);

      this.combo = this.comboTimer > 0 ? (this.combo + 1) % 3 : 0;
      this.comboTimer = 0.95;
      this.attackTime = 0;
      this.attackDir = dir;
      this.attackDone = false;
      this.attackCd = 0.29;
      this.attackDur = this.combo === 2 ? 0.28 : 0.22;
      this.attackRange = this.combo === 2 ? 116 : 94;
      this.attackArc = this.combo === 2 ? 2.5 : 2.05;
      this.attackDamage = this.combo === 2 ? 5.5 : 2.5;
      this.facing = dir;
      g.audio.sword(this.combo);
      g.stats.swings++;
    }

    applyHit() {
      const g = this.g;
      const heavy = this.combo === 2;
      let hitAny = false;
      for (const e of g.enemies) {
        if (!e.alive || e.spawnT > 0) continue;
        const d = U.dist(this.x, this.y, e.x, e.y);
        if (d > this.attackRange + e.r) continue;
        const ang = Math.atan2(e.y - this.y, e.x - this.x);
        if (Math.abs(U.angleDiff(ang, this.attackDir)) > this.attackArc / 2) continue;
        e.takeDamage(this.attackDamage, this.x, this.y, heavy ? 560 : 340);
        hitAny = true;
        g.onPlayerHit(e, heavy);
      }
      if (heavy) {
        g.spawnRing(
          this.x + Math.cos(this.attackDir) * 55,
          this.y + Math.sin(this.attackDir) * 55,
          '#ffd27a',
          30
        );
      }
      if (!hitAny && heavy) {
        // Pequeno corte no ar
        g.spawnBurst(this.x + Math.cos(this.attackDir) * 60, this.y + Math.sin(this.attackDir) * 60, 4, {
          color: '#bfeaff',
          speed: 90,
          size: 2,
          life: 0.25,
          type: 'spark',
        });
      }
    }

    special() {
      const g = this.g;
      this.breath--;
      this.breathTimer = 0;
      this.attackCd = 0.4;
      this.attackTime = -1;
      g.audio.water();
      g.stats.specials++;
      for (let i = -1; i <= 1; i++) {
        const a = this.aim + i * 0.17;
        g.projectiles.push(
          new Projectile(g, {
            x: this.x + Math.cos(a) * 26,
            y: this.y - 20 + Math.sin(a) * 26,
            vx: Math.cos(a) * 780,
            vy: Math.sin(a) * 780,
            r: 20,
            damage: 4,
            owner: 'player',
            life: 0.8,
            pierce: 99,
            kind: 'water',
            angle: a,
            color: '#7fd4ff',
          })
        );
      }
      g.spawnBurst(this.x, this.y - 22, 18, {
        color: '#9fe6ff',
        speed: 220,
        size: 3,
        life: 0.5,
        type: 'spark',
      });
      g.spawnRing(this.x, this.y - 20, '#7fd4ff', 34);
      g.cam.shake = Math.max(g.cam.shake, 4);
    }

    takeDamage(amount, sx, sy) {
      if (this.invuln > 0 || this.dead) return false;
      this.hp = Math.max(0, this.hp - amount);
      this.invuln = 0.95;
      this.hurtFlash = 0.3;
      const a = Math.atan2(this.y - sy, this.x - sx);
      this.kx += Math.cos(a) * 300;
      this.ky += Math.sin(a) * 300;
      this.g.onPlayerHurt(amount);
      if (this.hp <= 0) {
        this.dead = true;
        this.g.onPlayerDeath();
      }
      return true;
    }

    /* ------------------------------ Desenho ------------------------------ */

    draw(ctx) {
      const g = this.g;

      // Rastros do dash
      for (const a of this.afterimages) {
        const alpha = (a.life / a.maxLife) * 0.4;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(a.x, a.y);
        ctx.fillStyle = '#9fe6ff';
        ctx.beginPath();
        ctx.ellipse(0, -26, 14, 26, 0, 0, TAU);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(0, -50, 9, 0, TAU);
        ctx.fill();
        ctx.restore();
      }

      const bob = this.moving ? Math.sin(this.walk * 13) * 2.2 : Math.sin(g.time * 2.2) * 1.2;
      const flip = Math.cos(this.facing) < 0 ? -1 : 1;
      const flash = this.hurtFlash > 0;

      // Sombra
      ctx.save();
      ctx.globalAlpha = 0.4;
      ctx.fillStyle = '#000';
      ctx.beginPath();
      ctx.ellipse(this.x, this.y + 3, 19, 7.5, 0, 0, TAU);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.translate(this.x, this.y + bob);

      // Piscar de invulnerabilidade (suave, sem sumir)
      if (this.invuln > 0) {
        ctx.globalAlpha = 0.72 + Math.sin(g.time * 34) * 0.18;
      }

      ctx.save();
      ctx.scale(flip, 1);
      this.drawBody(ctx, g, flash);
      ctx.restore();

      this.drawSword(ctx, g);

      ctx.restore();

      // Arco de ataque
      if (this.attackTime >= 0 && this.attackTime < this.attackDur) {
        this.drawSlash(ctx);
      }
    }

    drawBody(ctx, g, flash) {
      const swing = this.moving ? Math.sin(this.walk * 13) : 0;
      const skin = flash ? '#ffffff' : '#f0c49a';
      const uniform = flash ? '#ffffff' : '#1e2b2c';
      const uniformDark = flash ? '#ffffff' : '#141d1e';
      const haori = flash ? '#ffffff' : '#6d2326';
      const haoriDark = flash ? '#ffffff' : '#45161a';
      const hair = flash ? '#ffffff' : '#241a1c';

      // Pernas
      ctx.fillStyle = uniformDark;
      U.roundRect(ctx, -8 + swing * 1.6, -18, 6.5, 18, 3);
      ctx.fill();
      U.roundRect(ctx, 2 - swing * 1.6, -18, 6.5, 18, 3);
      ctx.fill();

      // Sandálias
      ctx.fillStyle = flash ? '#fff' : '#3a2a20';
      ctx.beginPath();
      ctx.ellipse(-4.5 + swing * 1.6, -1, 5.5, 2.6, 0, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(5.5 - swing * 1.6, -1, 5.5, 2.6, 0, 0, TAU);
      ctx.fill();

      // Haori (capas laterais)
      ctx.fillStyle = haori;
      ctx.beginPath();
      ctx.moveTo(-11, -44);
      ctx.quadraticCurveTo(-20, -32, -18 - Math.sin(g.time * 2.6) * 2, -10);
      ctx.lineTo(-6, -16);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(11, -44);
      ctx.quadraticCurveTo(19, -32, 17 + Math.sin(g.time * 2.6) * 2, -11);
      ctx.lineTo(6, -17);
      ctx.closePath();
      ctx.fill();

      // Tronco
      ctx.fillStyle = uniform;
      ctx.beginPath();
      ctx.ellipse(0, -31, 11, 16, 0, 0, TAU);
      ctx.fill();

      // Faixa branca
      ctx.fillStyle = flash ? '#fff' : '#d9cfae';
      U.roundRect(ctx, -9.5, -26, 19, 4.5, 1.5);
      ctx.fill();

      // Detalhes da haori (xadrez)
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(-12, -45);
      ctx.quadraticCurveTo(-20, -32, -18, -10);
      ctx.lineTo(18, -10);
      ctx.quadraticCurveTo(20, -32, 12, -45);
      ctx.closePath();
      ctx.clip();
      ctx.globalAlpha = 0.35;
      ctx.strokeStyle = '#1a0c0e';
      ctx.lineWidth = 1.4;
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 6, -48);
        ctx.lineTo(i * 6, -8);
        ctx.stroke();
      }
      for (let j = 0; j < 4; j++) {
        ctx.beginPath();
        ctx.moveTo(-22, -40 + j * 9);
        ctx.lineTo(22, -40 + j * 9);
        ctx.stroke();
      }
      ctx.restore();

      // Braços
      ctx.fillStyle = skin;
      ctx.beginPath();
      ctx.ellipse(-11, -30, 4, 8, 0.25, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(11, -29, 4, 8, -0.25, 0, TAU);
      ctx.fill();

      // Cabeça
      ctx.fillStyle = skin;
      ctx.beginPath();
      ctx.arc(0, -50, 10, 0, TAU);
      ctx.fill();

      // Cabelo
      ctx.fillStyle = hair;
      ctx.beginPath();
      ctx.arc(0, -52, 10.4, Math.PI * 0.98, Math.PI * 2.02);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-10, -54);
      ctx.lineTo(-13, -46);
      ctx.lineTo(-7, -49);
      ctx.lineTo(-9, -41);
      ctx.lineTo(-3, -47);
      ctx.lineTo(0, -42);
      ctx.lineTo(2, -48);
      ctx.lineTo(8, -42);
      ctx.lineTo(7, -49);
      ctx.lineTo(13, -47);
      ctx.lineTo(10, -55);
      ctx.closePath();
      ctx.fill();

      // Olhos
      ctx.fillStyle = flash ? '#333' : '#2a1616';
      ctx.beginPath();
      ctx.ellipse(-3.8, -49.5, 1.5, 2, 0, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(3.8, -49.5, 1.5, 2, 0, 0, TAU);
      ctx.fill();

      // Cicatriz (homenagem)
      ctx.strokeStyle = flash ? '#ccc' : '#a8553f';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(3, -58);
      ctx.lineTo(6, -54);
      ctx.lineTo(4, -52);
      ctx.stroke();

      // Brincos hanafuda
      ctx.fillStyle = flash ? '#fff' : '#e8b04b';
      U.roundRect(ctx, -12.5, -46, 3.2, 7, 1);
      ctx.fill();
      U.roundRect(ctx, 9.3, -46, 3.2, 7, 1);
      ctx.fill();
      ctx.strokeStyle = '#b8872e';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(-10.9, -45);
      ctx.lineTo(-10.9, -39);
      ctx.stroke();
    }

    drawSword(ctx, g) {
      const a = this.aim;
      const hx = Math.cos(a) * 12;
      const hy = Math.sin(a) * 12 - 26;
      const bx = Math.cos(a) * 46;
      const by = Math.sin(a) * 46 - 26;

      // Cabo
      ctx.strokeStyle = '#1b1414';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(hx - Math.cos(a) * 8, hy - Math.sin(a) * 8);
      ctx.lineTo(hx, hy);
      ctx.stroke();

      // Guarda
      ctx.strokeStyle = '#c9a24a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(hx + Math.cos(a + 1.57) * 5, hy + Math.sin(a + 1.57) * 5);
      ctx.lineTo(hx - Math.cos(a + 1.57) * 5, hy - Math.sin(a + 1.57) * 5);
      ctx.stroke();

      // Lâmina
      const grad = ctx.createLinearGradient(hx, hy, bx, by);
      grad.addColorStop(0, '#8b98a8');
      grad.addColorStop(0.5, '#e8f4ff');
      grad.addColorStop(1, '#ffffff');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(hx, hy);
      ctx.lineTo(bx, by);
      ctx.stroke();

      // Brilho da lâmina
      ctx.strokeStyle = 'rgba(190,235,255,0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(hx, hy - 1);
      ctx.lineTo(bx, by - 1);
      ctx.stroke();
    }

    drawSlash(ctx) {
      const p = U.clamp(this.attackTime / this.attackDur, 0, 1);
      const sweep = this.attackArc * U.easeOutCubic(Math.min(1, p * 1.75));
      const a0 = this.attackDir - this.attackArc / 2;
      const a1 = a0 + sweep;
      const R = this.attackRange;
      const inner = R - 24;
      const alpha = (1 - p) * 0.95;
      const heavy = this.combo === 2;
      const c1 = heavy ? '#ffd27a' : '#d8f6ff';
      const c2 = heavy ? '#ff8a5c' : '#7fd4ff';

      ctx.save();
      ctx.translate(this.x, this.y - 22);
      ctx.globalCompositeOperation = 'lighter';

      // Corpo do arco
      const grad = ctx.createRadialGradient(0, 0, inner, 0, 0, R);
      grad.addColorStop(0, U.rgba(c2, 0));
      grad.addColorStop(0.55, U.rgba(c2, alpha * 0.45));
      grad.addColorStop(0.82, U.rgba(c1, alpha * 0.9));
      grad.addColorStop(1, U.rgba(c1, 0));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, R, a0, a1);
      ctx.arc(0, 0, inner, a1, a0, true);
      ctx.closePath();
      ctx.fill();

      // Borda dianteira brilhante
      ctx.strokeStyle = U.rgba('#ffffff', alpha);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, R - 4, Math.max(a0, a1 - 0.5), a1);
      ctx.stroke();

      // Linhas de água
      ctx.strokeStyle = U.rgba(c2, alpha * 0.7);
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 3; i++) {
        const rr = inner + 6 + i * 6;
        ctx.beginPath();
        ctx.arc(0, 0, rr, a0 + 0.08, Math.max(a0 + 0.1, a1 - 0.05));
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  /* =======================================================================
     DEMÔNIO
     ======================================================================= */
  class Enemy {
    constructor(game, type, x, y, level) {
      const cfg = ENEMY_TYPES[type];
      this.g = game;
      this.type = type;
      this.cfg = cfg;
      this.x = x;
      this.y = y;
      this.r = cfg.r;
      this.maxHp = cfg.hp * (level.hpMul || 1);
      this.hp = this.maxHp;
      this.speed = cfg.speed * (level.spdMul || 1);
      this.dmg = cfg.dmg;
      this.score = cfg.score;
      this.vx = 0;
      this.vy = 0;
      this.kx = 0;
      this.ky = 0;
      this.state = 'chase';
      this.stateT = 0;
      this.atkCd = U.rand(0.4, 1.4);
      this.touchCd = 0;
      this.hitFlash = 0;
      this.stun = 0;
      this.dead = false;
      this.anim = U.rand(0, 10);
      this.facing = 1;
      this.spawnT = 0.55;
      this.level = level;
      this.lvx = 0;
      this.lvy = 0;
      this.shootCd = U.rand(1.2, 2.2);
      this.chargeDir = { x: 0, y: 0 };
      this.deathScale = 1;
    }

    get alive() {
      return !this.dead;
    }

    update(dt) {
      if (this.dead) return;
      const g = this.g;
      const p = g.player;

      this.anim += dt;
      this.hitFlash = Math.max(0, this.hitFlash - dt);
      this.touchCd = Math.max(0, this.touchCd - dt);
      this.stun = Math.max(0, this.stun - dt);
      this.atkCd = Math.max(0, this.atkCd - dt);
      this.kx = U.damp(this.kx, 0, 6, dt);
      this.ky = U.damp(this.ky, 0, 6, dt);

      if (this.spawnT > 0) {
        this.spawnT -= dt;
        return;
      }
      if (this.stun > 0) {
        this.x += this.kx * dt;
        this.y += this.ky * dt;
        this.clampToWorld();
        return;
      }

      const dx = p.x - this.x;
      const dy = p.y - this.y;
      const d = Math.hypot(dx, dy) || 1;
      this.facing = dx < 0 ? -1 : 1;

      if (this.type === 'grunt') this.updateGrunt(dt, dx, dy, d);
      else if (this.type === 'runner') this.updateRunner(dt, dx, dy, d);
      else if (this.type === 'caster') this.updateCaster(dt, dx, dy, d);
      else if (this.type === 'brute') this.updateBrute(dt, dx, dy, d);

      // Empurrão entre demônios (evita empilhamento)
      for (const o of g.enemies) {
        if (o === this || o.dead || o.spawnT > 0) continue;
        const ddx = this.x - o.x;
        const ddy = this.y - o.y;
        const dd = Math.hypot(ddx, ddy);
        const min = this.r + o.r;
        if (dd > 0 && dd < min) {
          const push = ((min - dd) / min) * 46 * dt;
          this.x += (ddx / dd) * push * 30;
          this.y += (ddy / dd) * push * 30;
        }
      }

      this.x += this.kx * dt;
      this.y += this.ky * dt;
      this.clampToWorld();
    }

    clampToWorld() {
      const g = this.g;
      const top = g.bounds ? g.bounds.top : 0;
      const bottom = g.bounds ? g.bounds.bottom : g.world.h;
      this.x = U.clamp(this.x, this.r, g.world.w - this.r);
      this.y = U.clamp(this.y, top + this.r, bottom - this.r);
    }

    updateGrunt(dt, dx, dy, d) {
      const g = this.g;
      if (this.state === 'windup') {
        this.stateT -= dt;
        if (this.stateT <= 0) {
          this.state = 'lunge';
          this.stateT = 0.2;
          this.lvx = (dx / d) * 560;
          this.lvy = (dy / d) * 560;
        }
      } else if (this.state === 'lunge') {
        this.stateT -= dt;
        this.x += this.lvx * dt;
        this.y += this.lvy * dt;
        if (this.stateT <= 0) {
          this.state = 'recover';
          this.stateT = 0.55;
        }
      } else if (this.state === 'recover') {
        this.stateT -= dt;
        if (this.stateT <= 0) this.state = 'chase';
      } else {
        if (d > 46) {
          this.x += (dx / d) * this.speed * dt;
          this.y += (dy / d) * this.speed * dt;
        } else if (this.atkCd <= 0) {
          this.state = 'windup';
          this.stateT = 0.42;
          this.atkCd = 1.7;
          g.audio.tone(140, 0.18, 'sawtooth', 0.04, 80);
        }
      }
    }

    updateRunner(dt, dx, dy, d) {
      const g = this.g;
      if (this.state === 'lunge') {
        this.stateT -= dt;
        this.x += this.lvx * dt;
        this.y += this.lvy * dt;
        if (this.stateT <= 0) {
          this.state = 'chase';
          this.atkCd = 1.5;
        }
        return;
      }
      // Corrida em zigue-zague
      const base = Math.atan2(dy, dx);
      const zig = Math.sin(this.anim * 7) * 0.55;
      const a = base + zig;
      this.x += Math.cos(a) * this.speed * dt;
      this.y += Math.sin(a) * this.speed * dt;
      if (d < 90 && this.atkCd <= 0) {
        this.state = 'lunge';
        this.stateT = 0.16;
        this.lvx = Math.cos(base) * 680;
        this.lvy = Math.sin(base) * 680;
        this.atkCd = 1.6;
      }
    }

    updateCaster(dt, dx, dy, d) {
      const g = this.g;
      const toPlayer = Math.atan2(dy, dx);

      if (this.state === 'cast') {
        this.stateT -= dt;
        if (this.stateT <= 0) {
          this.castOrbs();
          this.state = 'chase';
          this.shootCd = U.rand(2.2, 3.1);
        }
        return;
      }

      if (this.shootCd <= 0 && d < 520) {
        this.state = 'cast';
        this.stateT = 0.55;
        return;
      }

      let moveAngle = toPlayer;
      let speed = this.speed;
      if (d < 235) {
        moveAngle = toPlayer + Math.PI;
        speed *= 1.2;
      } else if (d < 320) {
        moveAngle = toPlayer + Math.PI / 2;
        speed *= 0.85;
      } else if (d > 400) {
        moveAngle = toPlayer;
      } else {
        moveAngle = toPlayer + Math.PI / 2;
        speed *= 0.6;
      }
      this.x += Math.cos(moveAngle) * speed * dt;
      this.y += Math.sin(moveAngle) * speed * dt;
    }

    castOrbs() {
      const g = this.g;
      const p = g.player;
      const base = Math.atan2(p.y - this.y, p.x - this.x);
      g.audio.tone(320, 0.3, 'triangle', 0.06, 620);
      for (let i = -1; i <= 1; i++) {
        const a = base + i * 0.2;
        g.projectiles.push(
          new Projectile(g, {
            x: this.x + Math.cos(a) * 18,
            y: this.y - 22 + Math.sin(a) * 18,
            vx: Math.cos(a) * 260,
            vy: Math.sin(a) * 260,
            r: 9,
            damage: 9,
            owner: 'enemy',
            life: 3,
            color: '#c86bff',
            kind: 'orb',
          })
        );
      }
      g.spawnRing(this.x, this.y - 22, '#c86bff', 26);
    }

    updateBrute(dt, dx, dy, d) {
      const g = this.g;
      if (this.state === 'windup') {
        this.stateT -= dt;
        this.chargeDir = { x: dx / d, y: dy / d };
        if (this.stateT <= 0) {
          this.state = 'charge';
          this.stateT = 0.45;
          g.audio.tone(90, 0.5, 'sawtooth', 0.07, 50);
        }
      } else if (this.state === 'charge') {
        this.stateT -= dt;
        this.x += this.chargeDir.x * 640 * dt;
        this.y += this.chargeDir.y * 640 * dt;
        if (this.stateT <= 0) {
          this.state = 'recover';
          this.stateT = 0.9;
          g.cam.shake = Math.max(g.cam.shake, 6);
        }
      } else if (this.state === 'recover') {
        this.stateT -= dt;
        if (this.stateT <= 0) this.state = 'chase';
      } else {
        if (d > 60) {
          this.x += (dx / d) * this.speed * dt;
          this.y += (dy / d) * this.speed * dt;
        }
        if (d < 250 && this.atkCd <= 0) {
          this.state = 'windup';
          this.stateT = 0.8;
          this.atkCd = 3.4;
        }
      }
    }

    takeDamage(amount, fromX, fromY, knock) {
      if (this.dead || this.spawnT > 0) return;
      const g = this.g;
      this.hp -= amount;
      this.hitFlash = 0.1;
      const a = Math.atan2(this.y - fromY, this.x - fromX);
      this.kx += Math.cos(a) * knock;
      this.ky += Math.sin(a) * knock;
      g.spawnDamageNumber(this.x + U.rand(-8, 8), this.y - this.r * 1.8, Math.round(amount * 10) / 10);
      if (this.hp <= 0) this.die();
    }

    die() {
      if (this.dead) return;
      this.dead = true;
      this.g.onEnemyKilled(this);
    }

    /* ------------------------------ Desenho ------------------------------ */

    draw(ctx) {
      if (this.dead) return;
      const g = this.g;
      const alpha = this.spawnT > 0 ? 1 - this.spawnT / 0.55 : 1;
      const rise = this.spawnT > 0 ? this.spawnT * 30 : 0;

      ctx.save();
      ctx.globalAlpha = alpha;

      // Sombra
      ctx.globalAlpha = alpha * 0.35;
      ctx.fillStyle = '#000';
      ctx.beginPath();
      ctx.ellipse(this.x, this.y + 2, this.r * 1.15, this.r * 0.42, 0, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = alpha;

      ctx.translate(this.x, this.y + rise);

      // Aura de telegrafia
      if (this.state === 'windup' || this.state === 'cast') {
        const pulse = 0.45 + Math.sin(g.time * 22) * 0.25;
        U.glowCircle(ctx, 0, -this.r, this.r * 2.4, '#ff3b4d', pulse * 0.5);
      }

      ctx.save();
      ctx.scale(this.facing, 1);
      if (this.type === 'grunt') this.drawGrunt(ctx, g);
      else if (this.type === 'runner') this.drawRunner(ctx, g);
      else if (this.type === 'caster') this.drawCaster(ctx, g);
      else if (this.type === 'brute') this.drawBrute(ctx, g);
      ctx.restore();

      ctx.restore();
    }

    bodyColors() {
      if (this.hitFlash > 0) {
        // Clarão de impacto: clareia a paleta do demônio em vez de apagar
        // a silhueta com branco puro (mantém a leitura da criatura).
        const k = Math.min(1, this.hitFlash / 0.1);
        return {
          body: U.shade(this.cfg.body, 0.28 * k + 0.06),
          dark: U.shade(this.cfg.dark, 0.24 * k + 0.05),
          accent: U.shade(this.cfg.accent, 0.34 * k + 0.08),
        };
      }
      return { body: this.cfg.body, dark: this.cfg.dark, accent: this.cfg.accent };
    }

    eyes(ctx, y, spread, size, color) {
      const c = this.hitFlash > 0 ? U.shade(this.cfg.eye, 0.35) : color || this.cfg.eye;
      ctx.save();
      ctx.shadowColor = c;
      ctx.shadowBlur = 10;
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.ellipse(-spread, y, size, size * 0.72, -0.2, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(spread, y, size, size * 0.72, 0.2, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    drawGrunt(ctx, g) {
      const c = this.bodyColors();
      const bob = Math.sin(this.anim * 5) * 2;
      const lunge = this.state === 'lunge' ? 0.15 : 0;

      // Pernas
      ctx.fillStyle = c.dark;
      U.roundRect(ctx, -11, -18, 7, 18, 3);
      ctx.fill();
      U.roundRect(ctx, 4, -18, 7, 18, 3);
      ctx.fill();

      // Braços com garras
      ctx.strokeStyle = c.body;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-10, -38 + bob);
      ctx.quadraticCurveTo(-24, -30, -21, -16);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(10, -38 + bob);
      ctx.quadraticCurveTo(24, -30, 21, -16);
      ctx.stroke();
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(-21 + i * 2, -16);
        ctx.lineTo(-25 + i * 3, -10);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(21 - i * 2, -16);
        ctx.lineTo(25 - i * 3, -10);
        ctx.stroke();
      }

      // Corpo corcunda
      ctx.fillStyle = c.body;
      ctx.beginPath();
      ctx.ellipse(0, -30 + bob, 16, 19 + lunge * 20, 0.05, 0, TAU);
      ctx.fill();

      // Manchas
      ctx.fillStyle = c.accent;
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.ellipse(-6, -34 + bob, 5, 7, 0.4, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(7, -26 + bob, 4, 5, -0.3, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 1;

      // Cabeça
      ctx.fillStyle = c.body;
      ctx.beginPath();
      ctx.arc(0, -52 + bob, 11, 0, TAU);
      ctx.fill();

      // Chifres
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-7, -60 + bob);
      ctx.lineTo(-11, -70 + bob);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(7, -60 + bob);
      ctx.lineTo(11, -70 + bob);
      ctx.stroke();

      // Olhos e boca
      this.eyes(ctx, -53 + bob, 4.5, 2.4);
      ctx.strokeStyle = this.hitFlash > 0 ? '#fff' : '#120a14';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -46 + bob, 5, 0.15, Math.PI - 0.15);
      ctx.stroke();
      ctx.fillStyle = this.hitFlash > 0 ? '#fff' : '#e8d9c0';
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 3 - 1, -45 + bob);
        ctx.lineTo(i * 3 + 1, -41 + bob);
        ctx.lineTo(i * 3 + 2, -45 + bob);
        ctx.closePath();
        ctx.fill();
      }
    }

    drawRunner(ctx, g) {
      const c = this.bodyColors();
      const bob = Math.sin(this.anim * 12) * 1.5;

      // Cauda
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-8, -16);
      ctx.quadraticCurveTo(-26, -14 + Math.sin(this.anim * 8) * 6, -30, -30);
      ctx.stroke();

      // Pernas finas
      ctx.strokeStyle = c.dark;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      const swing = Math.sin(this.anim * 14) * 6;
      ctx.beginPath();
      ctx.moveTo(-5, -16);
      ctx.lineTo(-7 + swing, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(5, -16);
      ctx.lineTo(7 - swing, 0);
      ctx.stroke();

      // Corpo baixo e alongado
      ctx.fillStyle = c.body;
      ctx.beginPath();
      ctx.ellipse(0, -26 + bob, 14, 15, -0.15, 0, TAU);
      ctx.fill();

      // Espinhos nas costas
      ctx.fillStyle = c.accent;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(-10 + i * 4, -38 + bob);
        ctx.lineTo(-14 + i * 5, -46 + bob);
        ctx.lineTo(-6 + i * 4, -40 + bob);
        ctx.closePath();
        ctx.fill();
      }

      // Braços compridos
      ctx.strokeStyle = c.body;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-9, -32 + bob);
      ctx.lineTo(-22, -18);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(9, -32 + bob);
      ctx.lineTo(22, -18);
      ctx.stroke();

      // Cabeça
      ctx.fillStyle = c.body;
      ctx.beginPath();
      ctx.arc(2, -46 + bob, 9, 0, TAU);
      ctx.fill();

      // Orelhas pontiagudas
      ctx.beginPath();
      ctx.moveTo(-5, -50 + bob);
      ctx.lineTo(-10, -60 + bob);
      ctx.lineTo(0, -53 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(7, -50 + bob);
      ctx.lineTo(12, -60 + bob);
      ctx.lineTo(4, -53 + bob);
      ctx.closePath();
      ctx.fill();

      // Um olho grande
      ctx.save();
      ctx.shadowColor = this.hitFlash > 0 ? '#fff' : c.eye;
      ctx.shadowBlur = 12;
      ctx.fillStyle = this.hitFlash > 0 ? '#fff' : c.eye;
      ctx.beginPath();
      ctx.ellipse(4, -47 + bob, 3.4, 2.2, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    drawCaster(ctx, g) {
      const c = this.bodyColors();
      const float = Math.sin(this.anim * 3) * 4;

      // Base espectral
      ctx.fillStyle = U.rgba(c.dark, 0.75);
      ctx.beginPath();
      ctx.moveTo(-14, -20 + float);
      ctx.quadraticCurveTo(-8, -2 + float, 0, 4 + float);
      ctx.quadraticCurveTo(8, -2 + float, 14, -20 + float);
      ctx.closePath();
      ctx.fill();

      // Manto
      ctx.fillStyle = c.body;
      ctx.beginPath();
      ctx.moveTo(-15, -44 + float);
      ctx.quadraticCurveTo(-20, -20 + float, -12, -10 + float);
      ctx.quadraticCurveTo(0, -4 + float, 12, -10 + float);
      ctx.quadraticCurveTo(20, -20 + float, 15, -44 + float);
      ctx.closePath();
      ctx.fill();

      // Capuz
      ctx.fillStyle = c.dark;
      ctx.beginPath();
      ctx.arc(0, -50 + float, 13, Math.PI * 0.85, Math.PI * 2.15);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-13, -50 + float);
      ctx.quadraticCurveTo(0, -34 + float, 13, -50 + float);
      ctx.closePath();
      ctx.fill();

      // Rosto vazio com olhos
      ctx.fillStyle = '#08060e';
      ctx.beginPath();
      ctx.ellipse(0, -50 + float, 8, 9, 0, 0, TAU);
      ctx.fill();
      this.eyes(ctx, -51 + float, 3.5, 2.1);

      // Orbes orbitando
      const oa = this.anim * 2.2;
      for (let i = 0; i < 2; i++) {
        const a = oa + i * Math.PI;
        const ox = Math.cos(a) * 24;
        const oy = -30 + float + Math.sin(a) * 10;
        U.glowCircle(ctx, ox, oy, 14, c.eye, 0.5);
        ctx.fillStyle = this.hitFlash > 0 ? '#fff' : c.eye;
        ctx.beginPath();
        ctx.arc(ox, oy, 3.2, 0, TAU);
        ctx.fill();
      }

      // Símbolo no peito
      ctx.strokeStyle = c.eye;
      ctx.globalAlpha = 0.6;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, -26 + float, 5, 0, TAU);
      ctx.moveTo(0, -31 + float);
      ctx.lineTo(0, -21 + float);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    drawBrute(ctx, g) {
      const c = this.bodyColors();
      const bob = Math.sin(this.anim * 3) * 2;

      // Pernas grossas
      ctx.fillStyle = c.dark;
      U.roundRect(ctx, -18, -26, 13, 26, 5);
      ctx.fill();
      U.roundRect(ctx, 5, -26, 13, 26, 5);
      ctx.fill();

      // Braços enormes
      ctx.fillStyle = c.body;
      ctx.beginPath();
      ctx.ellipse(-24, -38 + bob, 9, 18, 0.3, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(24, -38 + bob, 9, 18, -0.3, 0, TAU);
      ctx.fill();

      // Garras
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 2.4;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(-28 + i * 3, -22);
        ctx.lineTo(-32 + i * 4, -13);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(28 - i * 3, -22);
        ctx.lineTo(32 - i * 4, -13);
        ctx.stroke();
      }

      // Torso blindado
      ctx.fillStyle = c.body;
      ctx.beginPath();
      ctx.ellipse(0, -42 + bob, 23, 26, 0, 0, TAU);
      ctx.fill();

      // Placas
      ctx.fillStyle = c.accent;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.ellipse(-10, -46 + bob, 7, 10, 0.3, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(10, -40 + bob, 6, 9, -0.3, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 1;

      // Rachaduras brilhantes
      ctx.strokeStyle = this.hitFlash > 0 ? '#fff' : '#ff6b4a';
      ctx.lineWidth = 1.4;
      ctx.globalAlpha = 0.7;
      ctx.beginPath();
      ctx.moveTo(-4, -58 + bob);
      ctx.lineTo(2, -48 + bob);
      ctx.lineTo(-3, -40 + bob);
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Cabeça
      ctx.fillStyle = c.body;
      ctx.beginPath();
      ctx.arc(0, -70 + bob, 13, 0, TAU);
      ctx.fill();

      // Chifres grandes
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-9, -78 + bob);
      ctx.quadraticCurveTo(-20, -86 + bob, -18, -96 + bob);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(9, -78 + bob);
      ctx.quadraticCurveTo(20, -86 + bob, 18, -96 + bob);
      ctx.stroke();

      this.eyes(ctx, -72 + bob, 5.5, 2.8);

      // Boca
      ctx.strokeStyle = this.hitFlash > 0 ? '#fff' : '#0d0708';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-6, -64 + bob);
      ctx.lineTo(6, -64 + bob);
      ctx.stroke();
    }
  }

  /* =======================================================================
     CHEFE — LUA SUPERIOR
     ======================================================================= */
  class Boss extends Enemy {
    constructor(game, x, y, level) {
      super(game, 'boss', x, y, level);
      this.maxHp = level.bossHp || 150;
      this.hp = this.maxHp;
      this.r = 46;
      this.phase = 1;
      this.action = 'idle';
      this.actionT = 1.6;
      this.introT = 1.4;
      this.phaseFlash = 0;
      this.actionDir = 0;
      this.summonedPhase2 = false;
      this.spawnT = 0;
      this.name = level.bossName || 'Lua Superior';
      this.boss = true;
      this.deathTimer = 0;
    }

    update(dt) {
      if (this.dead) {
        this.deathTimer += dt;
        return;
      }
      const g = this.g;
      const p = g.player;
      this.anim += dt;
      this.hitFlash = Math.max(0, this.hitFlash - dt);
      this.phaseFlash = Math.max(0, this.phaseFlash - dt);
      this.touchCd = Math.max(0, this.touchCd - dt);
      this.kx = U.damp(this.kx, 0, 5, dt);
      this.ky = U.damp(this.ky, 0, 5, dt);
      this.x += this.kx * dt;
      this.y += this.ky * dt;
      const topB = g.bounds ? g.bounds.top : 0;
      const bottomB = g.bounds ? g.bounds.bottom : g.world.h;
      this.x = U.clamp(this.x, this.r + 20, g.world.w - this.r - 20);
      this.y = U.clamp(this.y, topB + this.r + 20, bottomB - this.r - 20);

      if (this.introT > 0) {
        this.introT -= dt;
        return;
      }

      // Transições de fase
      if (this.phase === 1 && this.hp <= this.maxHp * 0.66) {
        this.phase = 2;
        this.phaseFlash = 1.2;
        this.action = 'recover';
        this.actionT = 0.9;
        g.onBossPhase(this, 2);
      } else if (this.phase === 2 && this.hp <= this.maxHp * 0.33) {
        this.phase = 3;
        this.phaseFlash = 1.2;
        this.action = 'recover';
        this.actionT = 0.9;
        g.onBossPhase(this, 3);
      }

      const dx = p.x - this.x;
      const dy = p.y - this.y;
      const d = Math.hypot(dx, dy) || 1;
      const toPlayer = Math.atan2(dy, dx);
      this.facing = dx < 0 ? -1 : 1;
      this.actionT -= dt;

      switch (this.action) {
        case 'idle': {
          if (d > 120) {
            const spd = this.phase === 3 ? 125 : 88;
            this.x += (dx / d) * spd * dt;
            this.y += (dy / d) * spd * dt;
          }
          if (this.actionT <= 0) this.chooseAction(toPlayer, d);
          break;
        }
        case 'dashWindup': {
          this.actionDir = toPlayer;
          if (this.actionT <= 0) {
            this.action = 'dash';
            this.actionT = 0.3;
            this.lvx = Math.cos(this.actionDir) * (this.phase === 3 ? 900 : 760);
            this.lvy = Math.sin(this.actionDir) * (this.phase === 3 ? 900 : 760);
            g.audio.tone(160, 0.2, 'sawtooth', 0.08, 60);
          }
          break;
        }
        case 'dash': {
          this.x += this.lvx * dt;
          this.y += this.lvy * dt;
          if (this.actionT <= 0) {
            this.action = 'recover';
            this.actionT = this.phase === 3 ? 0.3 : 0.5;
            g.cam.shake = Math.max(g.cam.shake, 5);
            g.spawnBurst(this.x, this.y - 30, 10, {
              color: '#ff4d6d',
              speed: 180,
              size: 4,
              life: 0.4,
              type: 'spark',
            });
          }
          break;
        }
        case 'fanWindup': {
          this.actionDir = toPlayer;
          if (this.actionT <= 0) {
            this.fireFan(this.actionDir);
            this.action = 'recover';
            this.actionT = 0.55;
          }
          break;
        }
        case 'ringWindup': {
          if (this.actionT <= 0) {
            this.fireRing();
            this.action = 'recover';
            this.actionT = 0.7;
          }
          break;
        }
        case 'summonWindup': {
          if (this.actionT <= 0) {
            this.summonAdds();
            this.action = 'recover';
            this.actionT = 0.6;
          }
          break;
        }
        case 'pillarWindup': {
          if (this.actionT <= 0) {
            this.firePillars();
            this.action = 'recover';
            this.actionT = 0.7;
          }
          break;
        }
        case 'recover': {
          if (this.actionT <= 0) {
            this.action = 'idle';
            this.actionT = this.phase === 3 ? 0.35 : this.phase === 2 ? 0.6 : 0.8;
          }
          break;
        }
        default:
          this.action = 'idle';
          this.actionT = 0.5;
      }
    }

    chooseAction(toPlayer, d) {
      const r = Math.random();
      if (this.phase === 1) {
        if (r < 0.55) this.beginDash();
        else this.beginFan();
      } else if (this.phase === 2) {
        if (r < 0.35) this.beginDash();
        else if (r < 0.6) this.beginFan();
        else if (r < 0.8) this.beginRing();
        else this.beginSummon();
      } else {
        if (r < 0.32) this.beginDash();
        else if (r < 0.5) this.beginFan();
        else if (r < 0.68) this.beginRing();
        else if (r < 0.86) this.beginPillars();
        else this.beginSummon();
      }
    }

    beginDash() {
      this.action = 'dashWindup';
      this.actionT = this.phase === 3 ? 0.35 : 0.55;
      this.g.audio.tone(240, 0.3, 'sawtooth', 0.05, 110);
    }
    beginFan() {
      this.action = 'fanWindup';
      this.actionT = this.phase === 3 ? 0.38 : 0.55;
      this.g.audio.tone(420, 0.3, 'triangle', 0.05, 700);
    }
    beginRing() {
      this.action = 'ringWindup';
      this.actionT = 0.6;
      this.g.audio.tone(300, 0.4, 'triangle', 0.06, 520);
    }
    beginSummon() {
      this.action = 'summonWindup';
      this.actionT = 0.7;
      this.g.audio.tone(180, 0.6, 'sawtooth', 0.06, 300);
    }
    beginPillars() {
      this.action = 'pillarWindup';
      this.actionT = 0.55;
    }

    fireFan(base) {
      const g = this.g;
      g.audio.tone(520, 0.3, 'sawtooth', 0.07, 180);
      const count = this.phase === 3 ? 9 : 7;
      for (let i = 0; i < count; i++) {
        const a = base + (i - (count - 1) / 2) * 0.16;
        g.projectiles.push(
          new Projectile(g, {
            x: this.x + Math.cos(a) * 40,
            y: this.y - 34 + Math.sin(a) * 40,
            vx: Math.cos(a) * 330,
            vy: Math.sin(a) * 330,
            r: 10,
            damage: 11,
            owner: 'enemy',
            life: 3.4,
            color: '#ff4d6d',
            kind: 'blood',
          })
        );
      }
      g.spawnRing(this.x, this.y - 34, '#ff4d6d', 40);
    }

    fireRing() {
      const g = this.g;
      g.audio.tone(180, 0.5, 'sawtooth', 0.09, 420);
      const count = this.phase === 3 ? 20 : 14;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * TAU + this.anim;
        g.projectiles.push(
          new Projectile(g, {
            x: this.x + Math.cos(a) * 40,
            y: this.y - 30 + Math.sin(a) * 40,
            vx: Math.cos(a) * 260,
            vy: Math.sin(a) * 260,
            r: 9,
            damage: 9,
            owner: 'enemy',
            life: 3.2,
            color: '#ff7a9a',
            kind: 'blood',
          })
        );
      }
      g.spawnRing(this.x, this.y - 30, '#ff7a9a', 50);
    }

    summonAdds() {
      const g = this.g;
      g.audio.bossRoar();
      const types = ['grunt', 'runner'];
      for (let i = 0; i < 2; i++) {
        const a = U.rand(0, TAU);
        const sx = U.clamp(this.x + Math.cos(a) * 140, 60, g.world.w - 60);
        const sy = U.clamp(this.y + Math.sin(a) * 140, 60, g.world.h - 60);
        const e = new Enemy(g, types[i % types.length], sx, sy, g.level);
        g.enemies.push(e);
        g.spawnRing(sx, sy, '#c86bff', 30);
        g.spawnBurst(sx, sy, 12, { color: '#c86bff', speed: 120, size: 3, life: 0.5, type: 'spark' });
      }
    }

    firePillars() {
      const g = this.g;
      const p = g.player;
      g.audio.tone(120, 0.7, 'sawtooth', 0.1, 60);
      for (let i = 0; i < 3; i++) {
        const ox = i === 0 ? 0 : U.rand(-120, 120);
        const oy = i === 0 ? 0 : U.rand(-120, 120);
        g.hazards.push(
          new FirePillar(g, U.clamp(p.x + ox, 40, g.world.w - 40), U.clamp(p.y + oy, 40, g.world.h - 40))
        );
      }
    }

    takeDamage(amount, fromX, fromY, knock) {
      if (this.dead) return;
      if (this.introT > 0 || this.phaseFlash > 0.5) return;
      this.hp -= amount;
      this.hitFlash = 0.09;
      const a = Math.atan2(this.y - fromY, this.x - fromX);
      this.kx += Math.cos(a) * knock * 0.12;
      this.ky += Math.sin(a) * knock * 0.12;
      this.g.spawnDamageNumber(this.x + U.rand(-12, 12), this.y - 150, Math.round(amount * 10) / 10);
      if (this.hp <= 0) {
        this.hp = 0;
        this.die();
      }
    }

    die() {
      if (this.dead) return;
      this.dead = true;
      this.deathTimer = 0;
      this.g.onBossKilled(this);
    }

    draw(ctx) {
      const g = this.g;
      const t = g.time;
      const breathe = Math.sin(t * 2.4) * 3;
      const enraged = this.phase === 3;

      ctx.save();
      ctx.globalAlpha = this.dead ? Math.max(0, 1 - this.deathTimer * 0.6) : 1;
      ctx.translate(this.x, this.y);

      // Aura
      const auraC = enraged ? '#ff2b4d' : this.phase === 2 ? '#b03cff' : '#6a2a8a';
      const auraA = 0.35 + Math.sin(t * 3) * 0.12 + (this.action.indexOf('Windup') >= 0 ? 0.25 : 0);
      U.glowCircle(ctx, 0, -70, 150, auraC, auraA * 0.45);

      // Sombra
      ctx.globalAlpha *= 1;
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.ellipse(0, 8, 66, 24, 0, 0, TAU);
      ctx.fill();

      // Partículas de aura
      for (let i = 0; i < 6; i++) {
        const a = t * 1.4 + i * 1.05;
        const rr = 60 + Math.sin(t * 2 + i) * 18;
        const px = Math.cos(a) * rr;
        const py = -70 + Math.sin(a) * rr * 0.7;
        ctx.fillStyle = U.rgba(auraC, 0.5);
        ctx.beginPath();
        ctx.arc(px, py, 2 + (i % 3), 0, TAU);
        ctx.fill();
      }

      // Pernas / base da túnica
      ctx.fillStyle = '#150a18';
      ctx.beginPath();
      ctx.moveTo(-34, -10);
      ctx.quadraticCurveTo(-46, -60, -30, -100);
      ctx.lineTo(30, -100);
      ctx.quadraticCurveTo(46, -60, 34, -10);
      ctx.quadraticCurveTo(0, 2, -34, -10);
      ctx.closePath();
      ctx.fill();

      // Corpo
      const bodyGrad = ctx.createLinearGradient(0, -140, 0, -20);
      bodyGrad.addColorStop(0, this.hitFlash > 0 ? '#c983a3' : '#3a1a2a');
      bodyGrad.addColorStop(1, this.hitFlash > 0 ? '#7d4a63' : '#1a0c18');
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.ellipse(0, -82 + breathe, 38, 54, 0, 0, TAU);
      ctx.fill();

      // Tatuagens / rachaduras
      ctx.strokeStyle = enraged ? '#ff2b4d' : '#a8324f';
      ctx.lineWidth = 2.2;
      ctx.globalAlpha = 0.8;
      ctx.beginPath();
      ctx.moveTo(-14, -120);
      ctx.quadraticCurveTo(-4, -100, -12, -78);
      ctx.quadraticCurveTo(-2, -60, -8, -42);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(16, -112);
      ctx.quadraticCurveTo(8, -92, 16, -72);
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Braços com garras
      const armSwing = Math.sin(t * 1.6) * 4;
      ctx.fillStyle = this.hitFlash > 0 ? '#9a5f78' : '#2a1220';
      ctx.beginPath();
      ctx.ellipse(-44, -78 + armSwing, 11, 34, 0.35, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(44, -78 - armSwing, 11, 34, -0.35, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = enraged ? '#ff2b4d' : '#d9c9b0';
      ctx.lineWidth = 3;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(-52 + i * 5, -52 + armSwing);
        ctx.lineTo(-58 + i * 6, -36 + armSwing);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(52 - i * 5, -52 - armSwing);
        ctx.lineTo(58 - i * 6, -36 - armSwing);
        ctx.stroke();
      }

      // Cabeça
      ctx.fillStyle = this.hitFlash > 0 ? '#b57694' : '#3a1a2a';
      ctx.beginPath();
      ctx.ellipse(0, -138 + breathe, 26, 30, 0, 0, TAU);
      ctx.fill();

      // Juba branca
      ctx.fillStyle = this.hitFlash > 0 ? '#ffffff' : '#e8e2ea';
      for (let i = 0; i < 9; i++) {
        const a = -Math.PI * 0.95 + (i / 8) * Math.PI * 0.9;
        const px = Math.cos(a) * 30;
        const py = -146 + Math.sin(a) * 32;
        ctx.beginPath();
        ctx.ellipse(px, py, 10, 18, a + Math.PI / 2, 0, TAU);
        ctx.fill();
      }

      // Chifres
      ctx.strokeStyle = this.hitFlash > 0 ? '#fff' : '#d9c9b0';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-16, -158 + breathe);
      ctx.quadraticCurveTo(-34, -180, -26, -198 + breathe);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(16, -158 + breathe);
      ctx.quadraticCurveTo(34, -180, 26, -198 + breathe);
      ctx.stroke();

      // Seis olhos
      ctx.save();
      ctx.shadowColor = '#ff2b4d';
      ctx.shadowBlur = enraged ? 22 : 14;
      ctx.fillStyle = this.hitFlash > 0 ? '#fff' : enraged ? '#ff2b4d' : '#ff4d6d';
      const eyePos = [
        [-13, -146],
        [-6, -152],
        [1, -147],
        [8, -152],
        [15, -145],
        [-2, -139],
      ];
      for (const [ex, ey] of eyePos) {
        ctx.beginPath();
        ctx.ellipse(ex, ey + breathe, 3.4, 2.2, 0, 0, TAU);
        ctx.fill();
      }
      ctx.restore();

      // Boca
      ctx.strokeStyle = this.hitFlash > 0 ? '#fff' : '#0d0408';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-8, -128 + breathe);
      ctx.quadraticCurveTo(0, -122 + breathe, 8, -128 + breathe);
      ctx.stroke();
      ctx.fillStyle = '#e8d9c0';
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 3, -127 + breathe);
        ctx.lineTo(i * 3 + 1, -122 + breathe);
        ctx.lineTo(i * 3 + 2, -127 + breathe);
        ctx.closePath();
        ctx.fill();
      }

      // Telegrafia de ataque
      if (this.action.indexOf('Windup') >= 0) {
        const pulse = 0.5 + Math.sin(t * 26) * 0.3;
        U.glowCircle(ctx, 0, -80, 130, '#ff2b4d', pulse * 0.3);
      }
      if (this.phaseFlash > 0) {
        U.glowCircle(ctx, 0, -90, 220, '#ffffff', this.phaseFlash * 0.35);
      }

      ctx.restore();
    }
  }

  /* =======================================================================
     PROJÉTEIS
     ======================================================================= */
  class Projectile {
    constructor(game, opts) {
      this.g = game;
      this.x = opts.x;
      this.y = opts.y;
      this.vx = opts.vx || 0;
      this.vy = opts.vy || 0;
      this.r = opts.r || 9;
      this.damage = opts.damage || 5;
      this.owner = opts.owner || 'enemy';
      this.life = opts.life || 2;
      this.maxLife = this.life;
      this.pierce = opts.pierce === undefined ? 1 : opts.pierce;
      this.kind = opts.kind || 'orb';
      this.color = opts.color || '#ff4d6d';
      this.angle = opts.angle || 0;
      this.dead = false;
      this.hit = new Set();
      this.t = 0;
      this.trail = [];
      this.spin = 0;
    }

    update(dt) {
      if (this.dead) return;
      const g = this.g;
      this.t += dt;
      this.spin += dt * 14;
      this.life -= dt;
      this.trail.push({ x: this.x, y: this.y });
      if (this.trail.length > 9) this.trail.shift();

      this.x += this.vx * dt;
      this.y += this.vy * dt;

      if (this.kind === 'water') {
        this.angle = Math.atan2(this.vy, this.vx);
        if (Math.random() < 0.6) {
          g.spawnBurst(this.x, this.y, 1, {
            color: '#9fe6ff',
            speed: 40,
            size: 2,
            life: 0.3,
            type: 'dot',
          });
        }
      }

      if (this.owner === 'player') {
        for (const e of g.enemies) {
          if (!e.alive || e.spawnT > 0 || this.hit.has(e)) continue;
          if (U.dist(this.x, this.y, e.x, e.y - 20) < this.r + e.r) {
            this.hit.add(e);
            e.takeDamage(this.damage, this.x, this.y, 220);
            g.onPlayerHit(e, false);
            this.pierce--;
            if (this.pierce <= 0) {
              this.dead = true;
              break;
            }
          }
        }
      } else {
        const p = g.player;
        if (!p.dead && U.dist(this.x, this.y, p.x, p.y - 24) < this.r + p.r) {
          if (p.takeDamage(this.damage, this.x, this.y)) {
            this.dead = true;
            g.spawnBurst(this.x, this.y, 8, {
              color: this.color,
              speed: 120,
              size: 3,
              life: 0.35,
              type: 'spark',
            });
          }
        }
      }

      if (this.life <= 0 || this.x < -80 || this.x > g.world.w + 80 || this.y < -80 || this.y > g.world.h + 80) {
        this.dead = true;
      }
    }

    draw(ctx) {
      const g = this.g;
      if (this.kind === 'water') {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        // Rastro
        for (let i = 0; i < this.trail.length; i++) {
          const tr = this.trail[i];
          const a = (i / this.trail.length) * 0.28;
          ctx.fillStyle = U.rgba('#7fd4ff', a);
          ctx.beginPath();
          ctx.arc(tr.x, tr.y, this.r * (0.4 + i / this.trail.length * 0.7), 0, TAU);
          ctx.fill();
        }
        // Crescente de água
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle);
        const grad = ctx.createLinearGradient(-this.r, 0, this.r, 0);
        grad.addColorStop(0, 'rgba(120,220,255,0)');
        grad.addColorStop(0.6, 'rgba(180,240,255,0.85)');
        grad.addColorStop(1, 'rgba(255,255,255,0.95)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(0, 0, this.r * 1.5, this.r * 0.55, 0, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = 'rgba(220,250,255,0.9)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, this.r * 1.1, -0.9, 0.9);
        ctx.stroke();
        ctx.restore();
        return;
      }

      // Orbe / sangue
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < this.trail.length; i++) {
        const tr = this.trail[i];
        const a = (i / this.trail.length) * 0.22;
        ctx.fillStyle = U.rgba(this.color, a);
        ctx.beginPath();
        ctx.arc(tr.x, tr.y, this.r * (0.3 + (i / this.trail.length) * 0.6), 0, TAU);
        ctx.fill();
      }
      const pulse = 1 + Math.sin(g.time * 18 + this.t * 4) * 0.1;
      U.glowCircle(ctx, this.x, this.y, this.r * 2.6, this.color, 0.55);
      ctx.fillStyle = this.color;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.r * pulse, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.arc(this.x - this.r * 0.2, this.y - this.r * 0.2, this.r * 0.35, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  }

  /* =======================================================================
     PARTÍCULAS
     ======================================================================= */
  class Particle {
    constructor(opts) {
      this.x = 0;
      this.y = 0;
      this.vx = 0;
      this.vy = 0;
      this.life = 0.5;
      this.maxLife = 0.5;
      this.size = 3;
      this.color = '#ffffff';
      this.type = 'dot';
      this.gravity = 0;
      this.drag = 0.92;
      this.rot = 0;
      this.vr = 0;
      this.text = '';
      this.dead = false;
      Object.assign(this, opts);
      this.maxLife = this.life;
    }

    update(dt) {
      this.life -= dt;
      if (this.life <= 0) {
        this.dead = true;
        return;
      }
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this.vy += this.gravity * dt;
      const d = Math.pow(this.drag, dt * 60);
      this.vx *= d;
      this.vy *= d;
      this.rot += this.vr * dt;
    }

    draw(ctx) {
      const a = U.clamp(this.life / this.maxLife, 0, 1);
      ctx.save();
      if (this.type === 'spark') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = U.rgba(this.color, a);
        ctx.lineWidth = Math.max(0.6, this.size * a);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(this.x, this.y);
        ctx.lineTo(this.x - this.vx * 0.02, this.y - this.vy * 0.02);
        ctx.stroke();
      } else if (this.type === 'dot') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = U.rgba(this.color, a * 0.9);
        ctx.beginPath();
        ctx.arc(this.x, this.y, Math.max(0.5, this.size * a), 0, TAU);
        ctx.fill();
      } else if (this.type === 'smoke') {
        ctx.fillStyle = U.rgba(this.color, a * 0.18);
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size * (1 + (1 - a) * 2.5), 0, TAU);
        ctx.fill();
      } else if (this.type === 'ring') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = U.rgba(this.color, a * 0.8);
        ctx.lineWidth = Math.max(1, this.size * a * 0.25);
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size * (1 + (1 - a) * 3.4), 0, TAU);
        ctx.stroke();
      } else if (this.type === 'petal') {
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rot);
        ctx.fillStyle = U.rgba(this.color, a * 0.85);
        ctx.beginPath();
        ctx.ellipse(0, 0, this.size, this.size * 0.45, 0, 0, TAU);
        ctx.fill();
      } else if (this.type === 'text') {
        ctx.globalAlpha = a;
        ctx.font = '700 ' + this.size + 'px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(0,0,0,0.65)';
        ctx.strokeText(this.text, this.x, this.y);
        ctx.fillStyle = this.color;
        ctx.fillText(this.text, this.x, this.y);
      }
      ctx.restore();
    }
  }

  /* =======================================================================
     COLETÁVEIS
     ======================================================================= */
  class Pickup {
    constructor(game, x, y, kind) {
      this.g = game;
      this.x = x;
      this.y = y;
      this.kind = kind;
      this.r = 16;
      this.t = U.rand(0, 5);
      this.dead = false;
    }

    update(dt) {
      this.t += dt;
      const p = this.g.player;
      if (p.dead) return;
      if (U.dist(this.x, this.y, p.x, p.y) < this.r + p.r + 10) {
        this.collect(p);
      }
      // Atrair quando perto
      const d = U.dist(this.x, this.y, p.x, p.y);
      if (d < 110) {
        this.x = U.damp(this.x, p.x, 6, dt);
        this.y = U.damp(this.y, p.y, 6, dt);
      }
    }

    collect(p) {
      if (this.dead) return;
      this.dead = true;
      const g = this.g;
      if (this.kind === 'health') {
        p.hp = Math.min(p.maxHp, p.hp + 25);
        g.spawnText(this.x, this.y - 20, '+25 VIDA', '#7dffb0', 18);
      } else {
        p.breath = Math.min(p.maxBreath, p.breath + 1);
        g.spawnText(this.x, this.y - 20, '+1 RESPIRAÇÃO', '#7fd4ff', 18);
      }
      g.audio.pickup();
      g.spawnRing(this.x, this.y, this.kind === 'health' ? '#7dffb0' : '#7fd4ff', 24);
      g.spawnBurst(this.x, this.y, 10, {
        color: this.kind === 'health' ? '#7dffb0' : '#7fd4ff',
        speed: 130,
        size: 3,
        life: 0.5,
        type: 'spark',
      });
    }

    draw(ctx) {
      const g = this.g;
      const bob = Math.sin(this.t * 3) * 5;
      const y = this.y + bob;
      const color = this.kind === 'health' ? '#7dffb0' : '#7fd4ff';

      U.glowCircle(ctx, this.x, y, 34, color, 0.4);

      ctx.save();
      ctx.translate(this.x, y);
      if (this.kind === 'health') {
        // Onigiri
        ctx.fillStyle = '#f4efe3';
        ctx.beginPath();
        ctx.moveTo(0, -13);
        ctx.quadraticCurveTo(13, 2, 10, 10);
        ctx.quadraticCurveTo(0, 14, -10, 10);
        ctx.quadraticCurveTo(-13, 2, 0, -13);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#1d2a2a';
        U.roundRect(ctx, -6, 0, 12, 11, 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.5)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(-3, -4, 2, 0, TAU);
        ctx.stroke();
      } else {
        // Gota de água / glicínia
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(0, -14);
        ctx.bezierCurveTo(10, -2, 10, 8, 0, 12);
        ctx.bezierCurveTo(-10, 8, -10, -2, 0, -14);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.beginPath();
        ctx.ellipse(-3, 0, 2.5, 4, -0.3, 0, TAU);
        ctx.fill();
      }
      ctx.restore();

      // Anel no chão
      ctx.save();
      ctx.globalAlpha = 0.3 + Math.sin(this.t * 3) * 0.1;
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(this.x, this.y + 14, 14, 5, 0, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }
  }

  /* =======================================================================
     PERIGOS AMBIENTAIS
     ======================================================================= */
  class Shockwave {
    constructor(game, x, y) {
      this.g = game;
      this.x = x;
      this.y = y;
      this.delay = 0.85;
      this.r = 26;
      this.maxR = 300;
      this.speed = 360;
      this.damage = 12;
      this.hitPlayer = false;
      this.dead = false;
      this.t = 0;
    }

    update(dt) {
      this.t += dt;
      if (this.delay > 0) {
        this.delay -= dt;
        return;
      }
      this.r += this.speed * dt;
      if (this.r > this.maxR) {
        this.dead = true;
        return;
      }
      const p = this.g.player;
      const d = U.dist(this.x, this.y, p.x, p.y);
      if (!this.hitPlayer && Math.abs(d - this.r) < 20) {
        if (p.takeDamage(this.damage, this.x, this.y)) {
          this.hitPlayer = true;
        }
      }
      if (Math.random() < 0.5) {
        const a = U.rand(0, TAU);
        this.g.spawnBurst(this.x + Math.cos(a) * this.r, this.y + Math.sin(a) * this.r, 1, {
          color: '#ffb35c',
          speed: 30,
          size: 2,
          life: 0.3,
          type: 'dot',
        });
      }
    }

    draw(ctx) {
      const g = this.g;
      if (this.delay > 0) {
        const p = 1 - this.delay / 0.85;
        ctx.save();
        ctx.globalAlpha = 0.35 + Math.sin(g.time * 20) * 0.15;
        ctx.strokeStyle = '#ff6b4a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.maxR * (0.25 + p * 0.75), 0, TAU);
        ctx.stroke();
        ctx.globalAlpha = 0.18;
        ctx.fillStyle = '#ff6b4a';
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.maxR * (0.25 + p * 0.75), 0, TAU);
        ctx.fill();
        ctx.restore();
        return;
      }
      const a = 1 - this.r / this.maxR;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = U.rgba('#ffb35c', a * 0.9);
      ctx.lineWidth = 18 * a + 3;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.r, 0, TAU);
      ctx.stroke();
      ctx.strokeStyle = U.rgba('#fff3d0', a * 0.8);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.r, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }
  }

  class Debris {
    constructor(game, y) {
      this.g = game;
      this.y = y;
      this.x = game.world.w + 60;
      this.delay = 1.0;
      this.speed = 860;
      this.r = 26;
      this.damage = 14;
      this.rot = 0;
      this.dead = false;
      this.hitPlayer = false;
    }

    update(dt) {
      if (this.delay > 0) {
        this.delay -= dt;
        return;
      }
      this.x -= this.speed * dt;
      this.rot += dt * 7;
      if (this.x < -100) this.dead = true;

      const p = this.g.player;
      if (!this.hitPlayer && U.dist(this.x, this.y, p.x, p.y - 20) < this.r + p.r) {
        if (p.takeDamage(this.damage, this.x, this.y)) this.hitPlayer = true;
      }
      if (Math.random() < 0.6) {
        this.g.spawnBurst(this.x + 20, this.y, 1, {
          color: '#ffb35c',
          speed: 60,
          size: 2,
          life: 0.3,
          type: 'spark',
        });
      }
    }

    draw(ctx) {
      const g = this.g;
      if (this.delay > 0) {
        ctx.save();
        const p = 1 - this.delay / 1.0;
        ctx.globalAlpha = 0.4 + Math.sin(g.time * 22) * 0.2;
        ctx.fillStyle = '#ff6b4a';
        ctx.beginPath();
        ctx.moveTo(g.world.w - 12, this.y - 18);
        ctx.lineTo(g.world.w - 44, this.y);
        ctx.lineTo(g.world.w - 12, this.y + 18);
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 0.3;
        ctx.strokeStyle = '#ff6b4a';
        ctx.lineWidth = 2;
        ctx.setLineDash([10, 10]);
        ctx.beginPath();
        ctx.moveTo(g.world.w, this.y);
        ctx.lineTo(0, this.y);
        ctx.stroke();
        ctx.restore();
        return;
      }
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(this.rot);
      ctx.fillStyle = '#4a3a3a';
      ctx.strokeStyle = '#8a6a4a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-24, -12);
      ctx.lineTo(6, -26);
      ctx.lineTo(26, -4);
      ctx.lineTo(12, 22);
      ctx.lineTo(-18, 18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#2a1e1e';
      ctx.beginPath();
      ctx.moveTo(-6, -8);
      ctx.lineTo(10, 0);
      ctx.lineTo(-2, 10);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  class FirePillar {
    constructor(game, x, y) {
      this.g = game;
      this.x = x;
      this.y = y;
      this.delay = 0.9;
      this.active = 0.4;
      this.r = 72;
      this.damage = 16;
      this.hitPlayer = false;
      this.dead = false;
      this.t = 0;
    }

    update(dt) {
      this.t += dt;
      if (this.delay > 0) {
        this.delay -= dt;
        return;
      }
      this.active -= dt;
      if (this.active <= 0) {
        this.dead = true;
        return;
      }
      const p = this.g.player;
      if (!this.hitPlayer && U.dist(this.x, this.y, p.x, p.y) < this.r) {
        if (p.takeDamage(this.damage, this.x, this.y)) this.hitPlayer = true;
      }
      if (Math.random() < 0.8) {
        this.g.spawnBurst(this.x + U.rand(-this.r, this.r) * 0.6, this.y + U.rand(-10, 10), 1, {
          color: U.pick(['#ff8a5c', '#ffb35c', '#ff4d6d']),
          speed: 120,
          size: 3,
          life: 0.5,
          type: 'spark',
          gravity: -60,
        });
      }
    }

    draw(ctx) {
      const g = this.g;
      if (this.delay > 0) {
        const p = 1 - this.delay / 0.9;
        ctx.save();
        ctx.globalAlpha = 0.25 + p * 0.35;
        ctx.strokeStyle = '#ff4d6d';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(this.x, this.y, this.r * (0.4 + p * 0.6), this.r * 0.38 * (0.4 + p * 0.6), 0, 0, TAU);
        ctx.stroke();
        ctx.globalAlpha = 0.12 + p * 0.12;
        ctx.fillStyle = '#ff4d6d';
        ctx.beginPath();
        ctx.ellipse(this.x, this.y, this.r * (0.4 + p * 0.6), this.r * 0.38 * (0.4 + p * 0.6), 0, 0, TAU);
        ctx.fill();
        ctx.restore();
        return;
      }
      const a = U.clamp(this.active / 0.4, 0, 1);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const grad = ctx.createLinearGradient(this.x, this.y - 200, this.x, this.y + 20);
      grad.addColorStop(0, U.rgba('#ff2b4d', 0));
      grad.addColorStop(0.45, U.rgba('#ff4d6d', 0.55 * a));
      grad.addColorStop(1, U.rgba('#ffd27a', 0.9 * a));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(this.x - 44 * a, this.y + 10);
      ctx.quadraticCurveTo(this.x - 18, this.y - 100, this.x - 6, this.y - 190 * a);
      ctx.quadraticCurveTo(this.x + 8, this.y - 110, this.x + 20, this.y - 150 * a);
      ctx.quadraticCurveTo(this.x + 34, this.y - 70, this.x + 44 * a, this.y + 10);
      ctx.closePath();
      ctx.fill();
      U.glowCircle(ctx, this.x, this.y, this.r, '#ffb35c', 0.5 * a);
      ctx.restore();
    }
  }

  KNY.Player = Player;
  KNY.Enemy = Enemy;
  KNY.Boss = Boss;
  KNY.Projectile = Projectile;
  KNY.Particle = Particle;
  KNY.Pickup = Pickup;
  KNY.Shockwave = Shockwave;
  KNY.Debris = Debris;
  KNY.FirePillar = FirePillar;
})();
