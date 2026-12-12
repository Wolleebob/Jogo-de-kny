/* =========================================================================
   LÂMINA DO CREPÚSCULO — game.js
   Núcleo do jogo: loop, estados, progressão das 5 fases, spawn, colisões,
   câmera, pontuação e persistência. A camada visual de menus/HUD está em ui.js.
   ========================================================================= */
(function () {
  'use strict';

  const KNY = window.KNY;
  const U = KNY.U;
  const TAU = U.TAU;

  class Game {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.w = 1280;
      this.h = 720;
      this.dpr = 1;
      this.resize();

      this.input = new KNY.InputManager(canvas, this);
      this.audio = new KNY.AudioManager();

      this.state = 'menu';
      this.stateTime = 0;
      this.time = 0;
      this.fade = 1;
      this.last = 0;
      this.raf = 0;
      this.loop = this.loop.bind(this);

      this.cam = { x: 0, y: 0, shake: 0 };
      this.world = { w: 1800, h: 1000 };
      this.bounds = { top: 20, bottom: 980 };
      this.level = KNY.LEVELS[0];
      this.levelIndex = 0;

      this.menuBg = KNY.Backgrounds.build('wisteria', { w: 1800, h: 1000 }, 99);
      this.bg = this.menuBg;

      this.player = new KNY.Player(this, 900, 500);
      this.enemies = [];
      this.projectiles = [];
      this.hazards = [];
      this.pickups = [];
      this.particles = [];

      this.menuIndex = 0;
      this.levelSelectIndex = 0;
      this.pauseIndex = 0;

      this.score = 0;
      this.best = 0;
      this.unlocked = 1;
      this.stats = {};
      this.statsAtLevelStart = {};
      this.runTime = 0;
      this.runTimeAtLevelStart = 0;
      this.maxCombo = 0;

      this.kills = 0;
      this.levelKills = 0;
      this.spawned = 0;
      this.spawnTimer = 1.5;
      this.levelTime = 0;
      this.levelStartScore = 0;
      this.comboCount = 0;
      this.comboTimer = 0;
      this.comboPop = 0;

      this.clearing = false;
      this.clearT = 0;
      this.boss = null;
      this.bossSpawned = false;
      this.bossDefeated = false;
      this.bossTimer = 2.2;
      this.addTimer = 8;
      this.hazTimer = 3.2;

      this.deathT = 0;
      this.damageFlash = 0;
      this.timeScale = 1;
      this.hitStop = 0;
      this.introT = 0;

      this.pendingHp = 100;
      this.levelResult = null;
      this.toast = '';
      this.toastTime = 0;

      this.resetRun();
      this.loadProgress();
      this.applyQueryParams();

      window.addEventListener('resize', () => this.resize());
    }

    /* --------------------------- Infraestrutura --------------------------- */

    resize() {
      const scale = Math.min(window.innerWidth / this.w, window.innerHeight / this.h);
      const cw = Math.max(320, Math.floor(this.w * scale));
      const ch = Math.max(180, Math.floor(this.h * scale));
      this.canvas.style.width = cw + 'px';
      this.canvas.style.height = ch + 'px';
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      this.canvas.width = Math.floor(this.w * dpr);
      this.canvas.height = Math.floor(this.h * dpr);
      this.dpr = dpr;
      const ctx = this.ctx;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = true;
    }

    start() {
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.loop);
    }

    loop(ts) {
      let dt = (ts - this.last) / 1000;
      this.last = ts;
      if (!isFinite(dt) || dt < 0) dt = 0;
      dt = Math.min(dt, 0.05);
      this.update(dt);
      this.render();
      this.input.endFrame();
      this.raf = requestAnimationFrame(this.loop);
    }

    update(dt) {
      this.time += dt;
      this.stateTime += dt;
      this.fade = Math.max(0, this.fade - dt * 2.2);
      this.toastTime = Math.max(0, this.toastTime - dt);

      if (this.input.pressed('KeyM')) this.toggleMute();

      if (this.hitStop > 0) {
        this.hitStop -= dt;
        dt *= 0.12;
      }
      if (this.timeScale < 1) {
        this.timeScale = U.damp(this.timeScale, 1, 2.4, dt);
      }
      const sdt = dt * this.timeScale;

      switch (this.state) {
        case 'menu':
          this.updateMenu(dt);
          break;
        case 'levelselect':
          this.updateLevelSelect(dt);
          break;
        case 'howto':
        case 'credits':
          this.updateInfoScreen(dt);
          break;
        case 'intro':
          this.updateIntro(dt);
          break;
        case 'playing':
          this.updatePlaying(sdt);
          break;
        case 'paused':
          this.updatePaused(dt);
          break;
        case 'levelclear':
          this.updateLevelClear(dt);
          break;
        case 'gameover':
          this.updateGameOver(dt);
          break;
        case 'victory':
          this.updateVictory(dt);
          break;
        default:
          break;
      }

      this.audio.update();
    }

    setState(s, opts) {
      opts = opts || {};
      this.state = s;
      this.stateTime = 0;
      if (opts.fade !== false) this.fade = 1;
      if (s === 'menu' || s === 'levelselect' || s === 'howto' || s === 'credits') {
        this.audio.setMode('menu');
      }
    }

    toggleMute() {
      const muted = this.audio.toggleMute();
      this.toast = muted ? 'SOM DESLIGADO' : 'SOM LIGADO';
      this.toastTime = 2.0;
    }

    /* --------------------------- Progresso --------------------------- */

    loadProgress() {
      try {
        const u = parseInt(localStorage.getItem('kny_unlocked'), 10);
        if (!isNaN(u)) this.unlocked = U.clamp(u, 1, 5);
        const b = parseInt(localStorage.getItem('kny_best'), 10);
        if (!isNaN(b)) this.best = b;
      } catch (e) {
        this.unlocked = 1;
        this.best = 0;
      }
    }

    saveProgress() {
      try {
        localStorage.setItem('kny_unlocked', String(this.unlocked));
        localStorage.setItem('kny_best', String(Math.floor(this.best)));
      } catch (e) {}
    }

    applyQueryParams() {
      let q;
      try {
        q = new URLSearchParams(window.location.search);
      } catch (e) {
        return;
      }
      if (q.get('unlock') === '1') {
        this.unlocked = 5;
        this.saveProgress();
      }
      if (q.get('tela') === 'vitoria') {
        this.demoVictory();
        return;
      }
      const fase = parseInt(q.get('fase'), 10);
      if (fase >= 1 && fase <= KNY.LEVELS.length) {
        this.unlocked = Math.max(this.unlocked, fase);
        this.resetRun();
        this.startLevel(fase - 1, { fullHp: true });
      }
    }

    demoVictory() {
      this.score = 18450;
      this.best = Math.max(this.best, this.score);
      this.stats = { kills: 57, swings: 312, specials: 19, damageTaken: 84, maxCombo: 34, time: 512 };
      this.maxCombo = 34;
      this.runTime = 512;
      this.unlocked = 5;
      this.bg = this.menuBg;
      this.setState('victory');
      this.audio.setMode('none');
      this.saveProgress();
    }

    resetRun() {
      this.score = 0;
      this.stats = { kills: 0, swings: 0, specials: 0, damageTaken: 0, maxCombo: 0, time: 0 };
      this.statsAtLevelStart = Object.assign({}, this.stats);
      this.runTime = 0;
      this.runTimeAtLevelStart = 0;
      this.maxCombo = 0;
    }

    /* --------------------------- Menus --------------------------- */

    menuLayout() {
      const items = [
        { label: 'JOGAR', action: 'play' },
        { label: 'SELECIONAR FASE', action: 'levels' },
        { label: 'COMO JOGAR', action: 'howto' },
        { label: 'CRÉDITOS', action: 'credits' },
      ];
      const bw = 350;
      const bh = 52;
      const gap = 13;
      const x = (this.w - bw) / 2;
      const y0 = 366;
      return items.map((it, i) => ({
        label: it.label,
        action: it.action,
        x,
        y: y0 + i * (bh + gap),
        w: bw,
        h: bh,
      }));
    }

    updateMenu(dt) {
      const items = this.menuLayout();
      const inp = this.input;
      if (inp.anyPressed(['ArrowDown', 'KeyS'])) {
        this.menuIndex = (this.menuIndex + 1) % items.length;
        this.audio.uiMove();
      }
      if (inp.anyPressed(['ArrowUp', 'KeyW'])) {
        this.menuIndex = (this.menuIndex - 1 + items.length) % items.length;
        this.audio.uiMove();
      }

      if (inp.mouse.inside && performance.now() - inp.mouse.lastMove < 160) {
        for (let i = 0; i < items.length; i++) {
          const b = items[i];
          if (U.pointInRect(inp.mouse.x, inp.mouse.y, b.x, b.y, b.w, b.h)) {
            if (this.menuIndex !== i) {
              this.menuIndex = i;
              this.audio.uiMove();
            }
          }
        }
      }

      if (inp.anyPressed(['Enter', 'NumpadEnter', 'Space', 'KeyJ'])) {
        this.activateMenu(items[this.menuIndex].action);
      }

      if (inp.mouse.clicked) {
        for (let i = 0; i < items.length; i++) {
          const b = items[i];
          if (U.pointInRect(inp.mouse.x, inp.mouse.y, b.x, b.y, b.w, b.h)) {
            this.menuIndex = i;
            this.activateMenu(b.action);
            break;
          }
        }
      }

      // Atalhos de demonstração (F2..F6) — úteis para apresentar as 5 fases
      for (let i = 0; i < KNY.LEVELS.length; i++) {
        if (inp.pressed('F' + (i + 2))) {
          this.unlocked = Math.max(this.unlocked, i + 1);
          this.resetRun();
          this.startLevel(i, { fullHp: true });
          return;
        }
      }
    }

    activateMenu(action) {
      this.audio.uiSelect();
      if (action === 'play') {
        this.resetRun();
        this.startLevel(0, { fullHp: true });
      } else if (action === 'levels') {
        this.levelSelectIndex = Math.max(0, this.unlocked - 1);
        this.setState('levelselect');
      } else if (action === 'howto') {
        this.setState('howto');
      } else if (action === 'credits') {
        this.setState('credits');
      }
    }

    levelCardLayout() {
      const n = KNY.LEVELS.length;
      const cw = 206;
      const gap = 18;
      const total = n * cw + (n - 1) * gap;
      const x0 = (this.w - total) / 2;
      const y = 252;
      const h = 296;
      return KNY.LEVELS.map((L, i) => ({
        x: x0 + i * (cw + gap),
        y,
        w: cw,
        h,
        level: L,
        index: i,
      }));
    }

    updateLevelSelect(dt) {
      const inp = this.input;
      const n = KNY.LEVELS.length;
      if (inp.anyPressed(['ArrowRight', 'KeyD'])) {
        this.levelSelectIndex = (this.levelSelectIndex + 1) % n;
        this.audio.uiMove();
      }
      if (inp.anyPressed(['ArrowLeft', 'KeyA'])) {
        this.levelSelectIndex = (this.levelSelectIndex - 1 + n) % n;
        this.audio.uiMove();
      }
      if (inp.anyPressed(['ArrowDown', 'KeyS'])) {
        this.levelSelectIndex = (this.levelSelectIndex + 1) % n;
        this.audio.uiMove();
      }
      if (inp.anyPressed(['ArrowUp', 'KeyW'])) {
        this.levelSelectIndex = (this.levelSelectIndex - 1 + n) % n;
        this.audio.uiMove();
      }

      const cards = this.levelCardLayout();
      if (inp.mouse.inside && performance.now() - inp.mouse.lastMove < 160) {
        for (const c of cards) {
          if (U.pointInRect(inp.mouse.x, inp.mouse.y, c.x, c.y, c.w, c.h)) {
            if (this.levelSelectIndex !== c.index) {
              this.levelSelectIndex = c.index;
              this.audio.uiMove();
            }
          }
        }
      }

      const tryStart = () => {
        const i = this.levelSelectIndex;
        if (i + 1 <= this.unlocked) {
          this.resetRun();
          this.startLevel(i, { fullHp: true });
        } else {
          this.audio.uiBack();
          this.toast = 'FASE BLOQUEADA — CONCLUA A ANTERIOR';
          this.toastTime = 1.8;
        }
      };

      if (inp.anyPressed(['Enter', 'NumpadEnter', 'Space', 'KeyJ'])) tryStart();

      if (inp.mouse.clicked) {
        for (const c of cards) {
          if (U.pointInRect(inp.mouse.x, inp.mouse.y, c.x, c.y, c.w, c.h)) {
            this.levelSelectIndex = c.index;
            tryStart();
            break;
          }
        }
      }

      for (let i = 0; i < 5; i++) {
        if (inp.pressed('Digit' + (i + 1)) || inp.pressed('Numpad' + (i + 1))) {
          if (i + 1 <= this.unlocked) {
            this.resetRun();
            this.startLevel(i, { fullHp: true });
          } else {
            this.audio.uiBack();
          }
          return;
        }
      }

      if (inp.anyPressed(['Escape', 'Backspace'])) {
        this.audio.uiBack();
        this.setState('menu');
      }
    }

    updateInfoScreen(dt) {
      const inp = this.input;
      if (inp.anyPressed(['Escape', 'Backspace', 'Enter', 'NumpadEnter', 'Space'])) {
        this.audio.uiBack();
        this.setState('menu');
      }
      if (inp.mouse.clicked) {
        this.audio.uiBack();
        this.setState('menu');
      }
    }

    /* --------------------------- Fases --------------------------- */

    startRun() {
      this.resetRun();
      this.startLevel(0, { fullHp: true });
    }

    startLevel(index, opts) {
      opts = opts || {};
      const L = KNY.LEVELS[index];
      this.levelIndex = index;
      this.level = L;
      this.world = { w: L.world.w, h: L.world.h };
      this.bounds =
        L.theme === 'train' ? { top: 268, bottom: 700 } : { top: 24, bottom: L.world.h - 24 };
      this.bg = KNY.Backgrounds.build(L.theme, this.world, index);

      this.enemies = [];
      this.projectiles = [];
      this.hazards = [];
      this.pickups = [];
      this.particles = [];

      this.kills = 0;
      this.levelKills = 0;
      this.spawned = 0;
      this.spawnTimer = 1.5;
      this.levelTime = 0;
      this.levelStartScore = this.score;
      this.statsAtLevelStart = Object.assign({}, this.stats);
      this.runTimeAtLevelStart = this.runTime;

      this.comboCount = 0;
      this.comboTimer = 0;
      this.comboPop = 0;
      this.clearing = false;
      this.clearT = 0;
      this.boss = null;
      this.bossSpawned = false;
      this.bossDefeated = false;
      this.bossTimer = 2.2;
      this.addTimer = 8;
      this.hazTimer = 3.2;

      this.deathT = 0;
      this.damageFlash = 0;
      this.timeScale = 1;
      this.hitStop = 0;
      this.introT = 0;

      const hp = opts.hp !== undefined ? opts.hp : this.player.maxHp;
      this.pendingHp = hp;
      let py = Math.min(this.world.h / 2, this.bounds.bottom - 90);
      if (L.theme === 'train') py = 470;
      this.player.reset(this.world.w / 2, py, hp);

      this.cam.x = U.clamp(this.player.x - this.w / 2, 0, Math.max(0, this.world.w - this.w));
      this.cam.y = U.clamp(this.player.y - this.h / 2, 0, Math.max(0, this.world.h - this.h));
      this.cam.shake = 0;

      this.setState('intro');
      this.audio.setMode(L.boss ? 'boss' : 'level');
      this.fade = 1;
    }

    updateIntro(dt) {
      this.introT += dt;
      const inp = this.input;
      if (inp.anyPressed(['Escape', 'Backspace'])) {
        this.audio.uiBack();
        this.goMenu();
        return;
      }
      if (this.introT > 0.3) {
        if (inp.anyPressed(['Enter', 'NumpadEnter', 'Space', 'KeyJ']) || inp.mouse.clicked) {
          this.beginPlay();
        }
      }
    }

    beginPlay() {
      this.audio.uiSelect();
      this.setState('playing', { fade: false });
      this.fade = 0.6;
      this.audio.setMode(this.level.boss ? 'boss' : 'level');
    }

    goMenu() {
      this.bg = this.menuBg;
      this.cam.shake = 0;
      this.setState('menu');
      this.audio.setMode('menu');
      this.fade = 0.8;
    }

    updatePaused(dt) {
      const inp = this.input;
      const n = 3;
      if (inp.anyPressed(['ArrowDown', 'KeyS'])) {
        this.pauseIndex = (this.pauseIndex + 1) % n;
        this.audio.uiMove();
      }
      if (inp.anyPressed(['ArrowUp', 'KeyW'])) {
        this.pauseIndex = (this.pauseIndex - 1 + n) % n;
        this.audio.uiMove();
      }

      const opts = this.pauseLayout();
      if (inp.mouse.inside && performance.now() - inp.mouse.lastMove < 160) {
        for (let i = 0; i < opts.length; i++) {
          const b = opts[i];
          if (U.pointInRect(inp.mouse.x, inp.mouse.y, b.x, b.y, b.w, b.h) && this.pauseIndex !== i) {
            this.pauseIndex = i;
            this.audio.uiMove();
          }
        }
      }

      const activate = (i) => {
        this.audio.uiSelect();
        if (i === 0) {
          this.setState('playing', { fade: false });
          this.audio.setMode(this.level.boss ? 'boss' : 'level');
        } else if (i === 1) {
          this.score = this.levelStartScore;
          this.stats = Object.assign({}, this.statsAtLevelStart);
          this.runTime = this.runTimeAtLevelStart;
          this.startLevel(this.levelIndex, { fullHp: true });
        } else {
          this.goMenu();
        }
      };

      if (inp.anyPressed(['Enter', 'NumpadEnter', 'Space', 'KeyJ'])) activate(this.pauseIndex);
      if (inp.anyPressed(['Escape', 'KeyP'])) {
        this.setState('playing', { fade: false });
        this.audio.uiBack();
        this.audio.setMode(this.level.boss ? 'boss' : 'level');
      }
      if (inp.mouse.clicked) {
        for (let i = 0; i < opts.length; i++) {
          const b = opts[i];
          if (U.pointInRect(inp.mouse.x, inp.mouse.y, b.x, b.y, b.w, b.h)) {
            activate(i);
            break;
          }
        }
      }
    }

    pauseLayout() {
      const labels = ['CONTINUAR', 'REINICIAR FASE', 'SAIR PARA O MENU'];
      const bw = 340;
      const bh = 48;
      const gap = 12;
      const x = (this.w - bw) / 2;
      const y0 = 348;
      return labels.map((label, i) => ({
        label,
        x,
        y: y0 + i * (bh + gap),
        w: bw,
        h: bh,
      }));
    }

    /* --------------------------- Gameplay --------------------------- */

    updatePlaying(dt) {
      const L = this.level;
      const inp = this.input;

      this.levelTime += dt;
      this.runTime += dt;
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.comboCount = 0;
      this.comboPop = Math.max(0, this.comboPop - dt * 3);
      this.damageFlash = Math.max(0, this.damageFlash - dt * 1.6);

      if (inp.anyPressed(['Escape', 'KeyP'])) {
        this.pauseIndex = 0;
        this.setState('paused', { fade: false });
        this.audio.uiSelect();
        return;
      }

      if (this.player.dead) {
        this.deathT -= dt;
        this.updateParticles(dt);
        this.updateCamera(dt);
        this.cam.shake = Math.max(this.cam.shake, 2);
        if (this.deathT <= 0) this.gameOver();
        return;
      }

      if (this.clearing) {
        this.clearT -= dt;
        if (this.boss && this.boss.dead) this.boss.deathTimer += dt;
        this.updateParticles(dt);
        this.updateCamera(dt);
        if (Math.random() < 0.35) {
          this.spawnBurst(
            this.player.x + U.rand(-120, 120),
            this.player.y + U.rand(-90, 40),
            1,
            { color: '#ffd27a', speed: 40, size: 2, life: 0.8, type: 'dot', gravity: -20 }
          );
        }
        if (this.clearT <= 0) this.finishLevel();
        return;
      }

      this.player.update(dt);

      // Vento do trem empurra o jogador para trás
      if (L.hazards === 'train') {
        this.player.x = U.clamp(
          this.player.x - 24 * dt,
          this.player.r + 10,
          this.world.w - this.player.r - 10
        );
      }

      this.updateLevelHazards(dt);
      for (const e of this.enemies) e.update(dt);
      for (const pr of this.projectiles) pr.update(dt);
      for (const h of this.hazards) h.update(dt);
      for (const pk of this.pickups) pk.update(dt);
      this.updateParticles(dt);

      this.handleCollisions();
      this.spawnLogic(dt);
      this.cleanup();
      this.updateCamera(dt);

      if (!L.boss && this.kills >= L.quota) this.beginLevelClear();
    }

    spawnLogic(dt) {
      const L = this.level;
      const alive = this.enemies.reduce((n, e) => n + (e.dead ? 0 : 1), 0);

      if (!L.boss) {
        this.spawnTimer -= dt;
        if (this.spawned < L.quota && alive < L.maxAlive && this.spawnTimer <= 0) {
          this.spawnEnemy();
          this.spawnTimer = L.spawnEvery * U.rand(0.8, 1.25);
        }
        return;
      }

      if (!this.bossSpawned) {
        this.bossTimer -= dt;
        if (this.bossTimer <= 0) this.spawnBoss();
      } else if (!this.clearing) {
        this.addTimer -= dt;
        if (this.addTimer <= 0 && alive < 3) {
          this.addTimer = 9.5;
          const types = ['grunt', 'runner'];
          const type = U.pick(types);
          const x = U.rand(120, this.world.w - 120);
          const y = U.rand(this.bounds.top + 120, this.bounds.bottom - 60);
          const e = new KNY.Enemy(this, type, x, y, L);
          this.enemies.push(e);
          this.spawnRing(x, y, '#c86bff', 30);
          this.spawnBurst(x, y, 10, {
            color: '#c86bff',
            speed: 120,
            size: 3,
            life: 0.5,
            type: 'spark',
          });
        }
      }
    }

    spawnEnemy() {
      const L = this.level;
      const top = this.bounds.top + 40;
      const bottom = this.bounds.bottom - 50;
      let x = 0;
      let y = 0;
      let ok = false;
      for (let tries = 0; tries < 30 && !ok; tries++) {
        const edge = U.randInt(0, 3);
        if (edge === 0) {
          x = U.rand(50, this.world.w - 50);
          y = top + U.rand(0, 70);
        } else if (edge === 1) {
          x = U.rand(50, this.world.w - 50);
          y = bottom - U.rand(0, 70);
        } else if (edge === 2) {
          x = 50 + U.rand(0, 90);
          y = U.rand(top, bottom);
        } else {
          x = this.world.w - 50 - U.rand(0, 90);
          y = U.rand(top, bottom);
        }
        if (U.dist(x, y, this.player.x, this.player.y) > 380) ok = true;
      }
      if (!ok) {
        x = U.clamp(this.player.x + U.rand(-1, 1) * 460, 60, this.world.w - 60);
        y = U.clamp(this.player.y + U.rand(-1, 1) * 340, top, bottom);
      }

      const type = KNY.pickEnemyType(L);
      const e = new KNY.Enemy(this, type, x, y, L);
      this.enemies.push(e);
      this.spawned++;
      this.spawnRing(x, y, '#a77bff', 30);
      this.spawnBurst(x, y, 10, {
        color: '#a77bff',
        speed: 90,
        size: 3,
        life: 0.55,
        type: 'spark',
      });
    }

    spawnBoss() {
      const L = this.level;
      const x = this.world.w / 2;
      const y = this.bounds.top + 180;
      const b = new KNY.Boss(this, x, y, L);
      this.boss = b;
      this.bossSpawned = true;
      this.enemies.push(b);
      this.audio.bossRoar();
      this.cam.shake = 18;
      this.timeScale = 0.55;
      this.spawnRing(x, y - 60, '#ff2b4d', 100);
      this.spawnBurst(x, y - 60, 40, {
        color: '#ff2b4d',
        speed: 300,
        size: 5,
        life: 1.1,
        type: 'spark',
      });
      this.spawnText(x, y - 150, 'A LUA SUPERIOR DESPERTA', '#ff4d6d', 26);
    }

    updateLevelHazards(dt) {
      const L = this.level;
      if (L.hazards === 'drums') {
        this.hazTimer -= dt;
        if (this.hazTimer <= 0) {
          this.hazTimer = 3.5;
          const x = U.clamp(this.player.x + U.rand(-130, 130), 60, this.world.w - 60);
          const y = U.clamp(this.player.y + U.rand(-100, 100), 60, this.world.h - 60);
          this.hazards.push(new KNY.Shockwave(this, x, y));
          this.audio.tone(90, 0.35, 'sine', 0.07, 45);
        }
      } else if (L.hazards === 'train') {
        this.hazTimer -= dt;
        if (this.hazTimer <= 0) {
          this.hazTimer = 2.9;
          this.hazards.push(new KNY.Debris(this, U.rand(300, 670)));
        }
      }
    }

    handleCollisions() {
      const p = this.player;
      if (p.dead) return;
      for (const e of this.enemies) {
        if (!e.alive || e.spawnT > 0) continue;
        const d = U.dist(p.x, p.y, e.x, e.y);
        if (d < p.r + e.r) {
          if (p.takeDamage(e.dmg, e.x, e.y)) {
            e.touchCd = 1.0;
            const a = Math.atan2(e.y - p.y, e.x - p.x);
            e.kx += Math.cos(a) * 210;
            e.ky += Math.sin(a) * 210;
          }
        }
      }
    }

    cleanup() {
      this.enemies = this.enemies.filter((e) => !e.dead || (e.boss && e.deathTimer < 3));
      this.projectiles = this.projectiles.filter((p) => !p.dead);
      this.hazards = this.hazards.filter((h) => !h.dead);
      this.pickups = this.pickups.filter((p) => !p.dead);
      this.particles = this.particles.filter((p) => !p.dead);
    }

    updateCamera(dt) {
      const p = this.player;
      let tx;
      let ty;
      if (this.world.w <= this.w) tx = (this.world.w - this.w) / 2;
      else tx = U.clamp(p.x - this.w / 2, 0, this.world.w - this.w);
      if (this.world.h <= this.h) ty = (this.world.h - this.h) / 2;
      else ty = U.clamp(p.y - this.h / 2, 0, this.world.h - this.h);
      this.cam.x = U.damp(this.cam.x, tx, 5, dt);
      this.cam.y = U.damp(this.cam.y, ty, 5, dt);
      this.cam.shake = U.damp(this.cam.shake, 0, 7, dt);
    }

    beginLevelClear() {
      if (this.clearing) return;
      this.clearing = true;
      this.clearT = 1.7;
      const p = this.player;
      this.spawnRing(p.x, p.y - 20, '#ffd27a', 70);
      this.spawnBurst(p.x, p.y - 30, 34, {
        color: '#ffd27a',
        speed: 260,
        size: 4,
        life: 0.9,
        type: 'spark',
      });
      this.spawnText(p.x, p.y - 110, 'ÁREA PURIFICADA', '#ffd27a', 28);
      this.cam.shake = 8;
    }

    finishLevel() {
      const L = this.level;
      this.pendingHp = Math.min(this.player.maxHp, Math.ceil(this.player.hp) + 35);
      const earned = this.score - this.levelStartScore;
      this.levelResult = {
        kills: this.levelKills,
        time: this.levelTime,
        score: earned,
        maxCombo: this.maxCombo,
        rank: this.computeRank(),
        hp: Math.ceil(this.player.hp),
      };
      this.unlocked = Math.max(this.unlocked, Math.min(5, this.levelIndex + 2));
      this.best = Math.max(this.best, this.score);
      this.saveProgress();

      if (this.levelIndex >= KNY.LEVELS.length - 1) {
        this.audio.victory();
        this.audio.setMode('none');
        this.setState('victory');
        this.spawnBurst(this.w / 2, this.h / 2, 50, {
          color: '#ffd27a',
          speed: 400,
          size: 5,
          life: 1.4,
          type: 'spark',
        });
      } else {
        this.audio.levelClear();
        this.audio.setMode('none');
        this.setState('levelclear');
      }
    }

    computeRank() {
      const L = this.level;
      const hpR = this.player.hp / this.player.maxHp;
      const par = (L.quota || 10) * 5.5 + 16;
      if (hpR >= 0.65 && this.levelTime <= par) return 'S';
      if (hpR >= 0.4) return 'A';
      return 'B';
    }

    updateLevelClear(dt) {
      this.updateParticles(dt);
      const inp = this.input;
      if (inp.anyPressed(['Enter', 'NumpadEnter', 'Space', 'KeyJ']) || inp.mouse.clicked) {
        this.audio.uiSelect();
        if (this.levelIndex < KNY.LEVELS.length - 1) {
          this.startLevel(this.levelIndex + 1, { hp: this.pendingHp });
        } else {
          this.goMenu();
        }
      }
      if (inp.anyPressed(['Escape', 'Backspace'])) {
        this.audio.uiBack();
        this.goMenu();
      }
    }

    gameOver() {
      this.audio.setMode('none');
      this.best = Math.max(this.best, this.score);
      this.saveProgress();
      this.setState('gameover');
    }

    updateGameOver(dt) {
      this.updateParticles(dt);
      const inp = this.input;
      if (inp.anyPressed(['Enter', 'NumpadEnter', 'KeyR', 'Space'])) {
        this.retryLevel();
      }
      if (inp.anyPressed(['Escape', 'Backspace'])) {
        this.audio.uiBack();
        this.goMenu();
      }
      if (inp.mouse.clicked) this.retryLevel();
    }

    retryLevel() {
      this.score = this.levelStartScore;
      this.stats = Object.assign({}, this.statsAtLevelStart);
      this.runTime = this.runTimeAtLevelStart;
      this.startLevel(this.levelIndex, { fullHp: true });
    }

    updateVictory(dt) {
      this.updateParticles(dt);
      const inp = this.input;
      if (inp.anyPressed(['Enter', 'NumpadEnter', 'Escape', 'Space']) || inp.mouse.clicked) {
        this.goMenu();
      }
    }

    /* --------------------------- Eventos --------------------------- */

    onPlayerHit(enemy, heavy) {
      this.comboCount++;
      this.comboTimer = 2.2;
      this.maxCombo = Math.max(this.maxCombo, this.comboCount);
      this.stats.maxCombo = Math.max(this.stats.maxCombo || 0, this.comboCount);
      this.comboPop = 1;
      this.hitStop = Math.max(this.hitStop, heavy ? 0.07 : 0.03);
      this.cam.shake = Math.max(this.cam.shake, heavy ? 8 : 4);
      this.audio.hit(heavy);
      this.spawnBurst(enemy.x, enemy.y - 26, heavy ? 14 : 7, {
        color: heavy ? '#ffd27a' : '#ff9aa8',
        speed: 240,
        size: 3,
        life: 0.42,
        type: 'spark',
      });
      if (heavy) {
        this.spawnRing(enemy.x, enemy.y - 24, '#ffd27a', 30);
      }
      if (this.comboCount % 5 === 0) {
        this.audio.combo(Math.min(5, Math.floor(this.comboCount / 5)));
      }
    }

    onEnemyKilled(enemy) {
      this.kills++;
      this.levelKills++;
      this.stats.kills++;
      const mult = this.comboMultiplier();
      const pts = Math.round(enemy.score * mult);
      this.score += pts;
      this.spawnText(enemy.x, enemy.y - 40, '+' + pts, '#ffd27a', 17);
      this.spawnBurst(enemy.x, enemy.y - 26, 20, {
        color: '#c86bff',
        speed: 280,
        size: 4,
        life: 0.75,
        type: 'spark',
      });
      this.spawnBurst(enemy.x, enemy.y - 20, 8, {
        color: '#6a3a8a',
        speed: 70,
        size: 6,
        life: 0.9,
        type: 'smoke',
      });
      this.audio.enemyDie();
      this.cam.shake = Math.max(this.cam.shake, 5);

      const p = this.player;
      let drop = null;
      if (p.hp < 55 && U.chance(0.22)) drop = 'health';
      else if (U.chance(0.1)) drop = 'health';
      else if (p.breath < p.maxBreath && U.chance(0.16)) drop = 'breath';
      if (drop) this.pickups.push(new KNY.Pickup(this, enemy.x, enemy.y, drop));
    }

    onBossKilled(boss) {
      this.bossDefeated = true;
      this.kills++;
      this.levelKills++;
      this.stats.kills++;
      this.stats.bossKills = (this.stats.bossKills || 0) + 1;
      const mult = this.comboMultiplier();
      const pts = Math.round(boss.score * mult);
      this.score += pts;
      this.spawnText(boss.x, boss.y - 130, '+' + pts, '#ffd27a', 30);
      this.spawnText(boss.x, boss.y - 190, 'LUA SUPERIOR DERROTADA', '#ff4d6d', 24);
      this.timeScale = 0.25;
      this.cam.shake = 24;
      this.hitStop = 0.12;
      this.audio.bossRoar();
      this.spawnBurst(boss.x, boss.y - 80, 70, {
        color: '#ff4d6d',
        speed: 430,
        size: 5,
        life: 1.5,
        type: 'spark',
      });
      this.spawnBurst(boss.x, boss.y - 60, 24, {
        color: '#2a1220',
        speed: 90,
        size: 10,
        life: 1.4,
        type: 'smoke',
      });
      this.spawnRing(boss.x, boss.y - 60, '#ff4d6d', 90);
      this.spawnRing(boss.x, boss.y - 60, '#ffd27a', 60);
      this.clearing = true;
      this.clearT = 2.6;
    }

    onBossPhase(boss, phase) {
      this.audio.bossRoar();
      this.cam.shake = 16;
      this.timeScale = 0.5;
      this.spawnText(boss.x, boss.y - 210, 'FASE ' + phase, '#ff4d6d', 32);
      this.spawnRing(boss.x, boss.y - 60, '#ff4d6d', 90);
      this.spawnBurst(boss.x, boss.y - 70, 30, {
        color: phase === 3 ? '#ff2b4d' : '#b03cff',
        speed: 320,
        size: 5,
        life: 0.9,
        type: 'spark',
      });
    }

    onPlayerHurt(amount) {
      this.damageFlash = 0.55;
      this.cam.shake = Math.max(this.cam.shake, 12);
      this.audio.hurt();
      this.comboCount = 0;
      this.comboTimer = 0;
      this.stats.damageTaken = (this.stats.damageTaken || 0) + amount;
      this.spawnText(this.player.x, this.player.y - 72, '-' + amount, '#ff6b6b', 20);
      this.spawnBurst(this.player.x, this.player.y - 30, 12, {
        color: '#ff4d5e',
        speed: 190,
        size: 3,
        life: 0.5,
        type: 'spark',
      });
    }

    onPlayerDeath() {
      this.deathT = 1.6;
      this.timeScale = 0.3;
      this.audio.death();
      this.audio.setMode('none');
      this.spawnBurst(this.player.x, this.player.y - 30, 44, {
        color: '#ff4d5e',
        speed: 330,
        size: 5,
        life: 1.2,
        type: 'spark',
      });
      this.spawnRing(this.player.x, this.player.y - 20, '#ff4d5e', 50);
      this.spawnText(this.player.x, this.player.y - 100, 'VOCÊ CAIU', '#ff6b6b', 26);
    }

    comboMultiplier() {
      return Math.min(5, 1 + Math.floor(this.comboCount / 5));
    }

    /* --------------------------- Partículas --------------------------- */

    spawnBurst(x, y, count, opts) {
      opts = opts || {};
      const color = opts.color || '#ffffff';
      const speed = opts.speed || 120;
      const size = opts.size || 3;
      const life = opts.life || 0.5;
      const type = opts.type || 'dot';
      for (let i = 0; i < count; i++) {
        const a = U.rand(0, TAU);
        const sp = U.rand(0.25, 1) * speed;
        this.particles.push(
          new KNY.Particle({
            x,
            y,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp,
            life: life * U.rand(0.65, 1.25),
            size: size * U.rand(0.6, 1.3),
            color,
            type,
            gravity: opts.gravity || 0,
            drag: opts.drag || 0.93,
            rot: U.rand(0, TAU),
            vr: U.rand(-6, 6),
          })
        );
      }
      this.trimParticles();
    }

    spawnRing(x, y, color, size) {
      this.particles.push(
        new KNY.Particle({ x, y, life: 0.5, size, color, type: 'ring' })
      );
      this.trimParticles();
    }

    spawnText(x, y, text, color, size) {
      this.particles.push(
        new KNY.Particle({
          x,
          y,
          vy: -42,
          life: 0.95,
          text,
          color,
          size: size || 18,
          type: 'text',
          gravity: 18,
          drag: 0.98,
        })
      );
      this.trimParticles();
    }

    spawnDamageNumber(x, y, value) {
      const heavy = value >= 5;
      this.particles.push(
        new KNY.Particle({
          x,
          y,
          vx: U.rand(-16, 16),
          vy: -72,
          life: 0.7,
          text: String(value),
          color: heavy ? '#ffd27a' : '#ffffff',
          size: 16 + Math.min(8, value),
          type: 'text',
          gravity: 90,
          drag: 0.97,
        })
      );
      this.trimParticles();
    }

    updateParticles(dt) {
      for (const p of this.particles) p.update(dt);
      this.particles = this.particles.filter((p) => !p.dead);
    }

    trimParticles() {
      if (this.particles.length > 520) {
        this.particles.splice(0, this.particles.length - 520);
      }
    }

    /* --------------------------- Utilidades --------------------------- */

    screenToWorld(x, y) {
      return { x: x + this.cam.x, y: y + this.cam.y };
    }

    render() {
      const ctx = this.ctx;
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.clearRect(0, 0, this.w, this.h);

      switch (this.state) {
        case 'menu':
          this.drawMenu();
          break;
        case 'levelselect':
          this.drawLevelSelect();
          break;
        case 'howto':
          this.drawHowTo();
          break;
        case 'credits':
          this.drawCredits();
          break;
        case 'intro':
          this.drawIntro();
          break;
        case 'playing':
          this.drawWorld();
          this.drawScreenEffects();
          this.drawHUD();
          break;
        case 'paused':
          this.drawWorld();
          this.drawScreenEffects();
          this.drawHUD();
          this.drawPause();
          break;
        case 'levelclear':
          this.drawWorld();
          this.drawScreenEffects();
          this.drawLevelClear();
          break;
        case 'gameover':
          this.drawWorld();
          this.drawGameOver();
          break;
        case 'victory':
          this.drawVictory();
          break;
        default:
          break;
      }

      if (this.toastTime > 0) this.drawToast();
      if (this.fade > 0) {
        ctx.fillStyle = 'rgba(3,2,7,' + this.fade.toFixed(3) + ')';
        ctx.fillRect(0, 0, this.w, this.h);
      }
      this.canvas.style.cursor = this.state === 'playing' ? 'crosshair' : 'default';
    }
  }

  KNY.Game = Game;
})();
