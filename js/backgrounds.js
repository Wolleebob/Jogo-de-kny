/* =========================================================================
   LÂMINA DO CREPÚSCULO — backgrounds.js
   Cenários procedurais para as 5 fases. Tudo desenhado com formas, gradientes
   e partículas de Canvas 2D, com camadas de parallax.
   ========================================================================= */
(function () {
  'use strict';

  const KNY = window.KNY;
  const U = KNY.U;
  const TAU = U.TAU;
  const B = (KNY.Backgrounds = {});

  /* --------------------------- Helpers --------------------------- */

  function skyGradient(ctx, w, h, stops) {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    for (const [p, c] of stops) g.addColorStop(p, c);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  function ridge(ctx, w, h, baseY, amp, offset, color, seed) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-60, h);
    for (let x = -60; x <= w + 60; x += 14) {
      const wx = x + offset;
      const y =
        baseY -
        (Math.sin(wx * 0.0035 + seed) * 0.55 +
          Math.sin(wx * 0.0091 + seed * 1.7) * 0.3 +
          Math.sin(wx * 0.021 + seed * 2.3) * 0.12 +
          1) *
          amp;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w + 60, h);
    ctx.closePath();
    ctx.fill();
  }

  function drawMoon(ctx, x, y, r, color, t) {
    // Halo em camadas
    U.glowCircle(ctx, x, y, r * 5.2, color, 0.06);
    U.glowCircle(ctx, x, y, r * 2.7, color, 0.1);
    U.glowCircle(ctx, x, y, r * 1.45, color, 0.16);

    // Corpo com sombreamento de limbo
    const g = ctx.createRadialGradient(x - r * 0.32, y - r * 0.34, r * 0.05, x, y, r);
    g.addColorStop(0, '#fffdf6');
    g.addColorStop(0.45, U.shade(color, 0.16));
    g.addColorStop(0.82, color);
    g.addColorStop(1, U.shade(color, -0.22));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();

    // Crateras e faixas de nuvem (recortadas no disco)
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.clip();

    ctx.globalAlpha = 0.14;
    ctx.fillStyle = '#7a6f8a';
    const craters = [
      [-0.3, -0.15, 0.18],
      [0.25, 0.1, 0.12],
      [-0.05, 0.32, 0.09],
      [0.4, -0.3, 0.07],
      [0.08, -0.42, 0.05],
    ];
    for (const [cx, cy, cr] of craters) {
      ctx.beginPath();
      ctx.arc(x + cx * r, y + cy * r, cr * r, 0, TAU);
      ctx.fill();
    }

    // Nuvens finas passando na frente do disco
    ctx.globalAlpha = 1;
    for (let i = 0; i < 3; i++) {
      const cy = y - r * 0.45 + i * r * 0.52 + Math.sin(t * 0.25 + i * 1.7) * 1.5;
      const cg = ctx.createLinearGradient(x - r, cy, x + r, cy);
      cg.addColorStop(0, 'rgba(120,110,145,0)');
      cg.addColorStop(0.5, 'rgba(120,110,145,0.1)');
      cg.addColorStop(1, 'rgba(120,110,145,0)');
      ctx.fillStyle = cg;
      ctx.fillRect(x - r, cy, r * 2, r * 0.1);
    }
    ctx.restore();

    // Brilho de borda
    ctx.strokeStyle = 'rgba(255,253,240,0.32)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(x, y, r - 0.8, -2.5, -0.55);
    ctx.stroke();
  }

  function grassTuft(ctx, x, y, s, color, t, phase) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.2;
    const sway = Math.sin(t * 1.3 + phase) * 2;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * 3 * s, y);
      ctx.quadraticCurveTo(x + i * 4 * s + sway, y - 6 * s, x + i * 5 * s + sway * 1.6, y - 12 * s);
      ctx.stroke();
    }
  }

  function drawWisteriaTree(ctx, tr, t) {
    const s = tr.scale;
    const sway = Math.sin(t * 0.8 + tr.phase) * 3.5;
    ctx.save();
    ctx.translate(tr.x, tr.y);

    // Sombra
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 52 * s, 15 * s, 0, 0, TAU);
    ctx.fill();

    // Tronco
    ctx.strokeStyle = '#241a2c';
    ctx.lineWidth = 10 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-10 * s, -55 * s, sway, -105 * s);
    ctx.stroke();

    ctx.strokeStyle = '#33253d';
    ctx.lineWidth = 5 * s;
    ctx.beginPath();
    ctx.moveTo(-2 * s, -55 * s);
    ctx.quadraticCurveTo(-36 * s, -80 * s, -52 * s + sway, -104 * s);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(2 * s, -68 * s);
    ctx.quadraticCurveTo(38 * s, -86 * s, 48 * s + sway, -112 * s);
    ctx.stroke();

    // Copa
    for (const blob of tr.blobs) {
      ctx.fillStyle = blob.dark ? '#101d1b' : '#172a25';
      ctx.beginPath();
      ctx.ellipse(blob.dx * s + sway * 0.6, -106 * s + blob.dy * s, blob.r * s, blob.r * 0.72 * s, 0, 0, TAU);
      ctx.fill();
    }

    // Cachos de glicínia
    for (const c of tr.clusters) {
      const cx = c.dx * s + sway;
      const cy = -104 * s + c.dy * s;
      const len = c.len;
      for (let j = 0; j < len; j++) {
        const a = 1 - j / len;
        const rr = (3.6 - j * 0.13) * s;
        const ox = Math.sin(t * 1.1 + c.phase + j * 0.5) * 2.2;
        ctx.fillStyle = U.rgba(j < len * 0.5 ? '#a77bff' : '#7d54d6', 0.55 + a * 0.35);
        ctx.beginPath();
        ctx.arc(cx + ox, cy + j * 4.6 * s, Math.max(1, rr), 0, TAU);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  function drawBamboo(ctx, b, t) {
    const sway = Math.sin(t * 0.9 + b.phase) * 5;
    ctx.save();
    ctx.translate(b.x, b.y);
    const h = b.h;
    ctx.strokeStyle = b.color;
    ctx.lineWidth = b.width;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(sway * 0.4, -h * 0.5, sway, -h);
    ctx.stroke();

    // Nós
    ctx.strokeStyle = U.rgba('#7dffb0', 0.18);
    ctx.lineWidth = 1.2;
    for (let i = 1; i < 6; i++) {
      const yy = -h * (i / 6);
      const xx = sway * (i / 6);
      ctx.beginPath();
      ctx.moveTo(xx - b.width * 0.8, yy);
      ctx.lineTo(xx + b.width * 0.8, yy);
      ctx.stroke();
    }

    // Folhas
    ctx.fillStyle = U.rgba('#3f8f6a', 0.5);
    for (let i = 0; i < 4; i++) {
      const yy = -h * (0.45 + i * 0.13);
      const side = i % 2 === 0 ? 1 : -1;
      ctx.beginPath();
      ctx.ellipse(sway * (yy / -h) + side * 12, yy, 14, 4, side * 0.5, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawLantern(ctx, x, y, color, size, sway, glow) {
    ctx.save();
    ctx.translate(x + sway, y);
    if (glow !== false) U.glowCircle(ctx, 0, 0, size * 4, color, 0.22);
    ctx.fillStyle = color;
    U.roundRect(ctx, -size * 0.7, -size * 0.95, size * 1.4, size * 1.9, size * 0.5);
    ctx.fill();
    ctx.strokeStyle = 'rgba(40,10,10,0.55)';
    ctx.lineWidth = 1.2;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(-size * 0.7, i * size * 0.45);
      ctx.lineTo(size * 0.7, i * size * 0.45);
      ctx.stroke();
    }
    ctx.fillStyle = '#2a1414';
    ctx.fillRect(-size * 0.55, -size * 1.08, size * 1.1, size * 0.18);
    ctx.fillRect(-size * 0.55, size * 0.9, size * 1.1, size * 0.18);
    ctx.restore();
  }

  function drawHouse(ctx, hs, t, style) {
    const { x, y, w, h } = hs;
    ctx.save();

    // Sombra
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h + 8, w * 0.55, 14, 0, 0, TAU);
    ctx.fill();

    // Corpo
    ctx.fillStyle = style.wall;
    U.roundRect(ctx, x, y, w, h, 4);
    ctx.fill();
    ctx.strokeStyle = style.edge;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Telhado (perspectiva simples)
    ctx.fillStyle = style.roof;
    ctx.beginPath();
    ctx.moveTo(x - 8, y + 10);
    ctx.lineTo(x + w * 0.5, y - h * 0.35);
    ctx.lineTo(x + w + 8, y + 10);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = style.roofEdge;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Ripas do telhado
    ctx.strokeStyle = U.rgba(style.roofEdge, 0.45);
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      const px = x + (w * i) / 4;
      ctx.beginPath();
      ctx.moveTo(px, y + 8);
      ctx.lineTo(x + w * 0.5 + (px - (x + w * 0.5)) * 0.4, y - h * 0.22);
      ctx.stroke();
    }

    // Janelas iluminadas
    const cols = Math.max(1, Math.floor(w / 34));
    for (let i = 0; i < cols; i++) {
      const wx = x + 12 + i * ((w - 24) / cols);
      const lit = hs.windows[i % hs.windows.length];
      ctx.fillStyle = lit ? style.window : 'rgba(10,8,16,0.85)';
      if (lit) {
        ctx.save();
        ctx.shadowColor = style.window;
        ctx.shadowBlur = 10;
        ctx.fillRect(wx, y + h * 0.35, 14, 12);
        ctx.restore();
      } else {
        ctx.fillRect(wx, y + h * 0.35, 14, 12);
      }
    }

    // Porta
    ctx.fillStyle = 'rgba(8,5,10,0.8)';
    U.roundRect(ctx, x + w / 2 - 10, y + h - 26, 20, 26, 2);
    ctx.fill();

    // Lanterna na entrada
    drawLantern(ctx, x + w / 2, y + h - 34, style.lantern, 7, Math.sin(t * 1.4 + hs.phase) * 2);

    ctx.restore();
  }

  /* --------------------------- Build --------------------------- */

  B.build = function (theme, world, levelId) {
    const rng = U.mulberry32(1337 + levelId * 977);
    const d = {
      theme,
      world,
      t: 0,
      stars: [],
      trees: [],
      bamboo: [],
      rocks: [],
      grass: [],
      fireflies: [],
      houses: [],
      lanterns: [],
      stalls: [],
      barrels: [],
      puddles: [],
      strings: [],
      lightPools: [],
      petals: [],
      drops: [],
      embers: [],
      fog: [],
      vents: [],
      clouds: [],
      speedLines: [],
    };

    const W = world.w;
    const H = world.h;

    // Estrelas (todas as fases noturnas)
    for (let i = 0; i < 130; i++) {
      d.stars.push({ x: rng(), y: rng() * 0.6, r: 0.4 + rng() * 1.3, ph: rng() * TAU });
    }

    if (theme === 'wisteria') {
      for (let i = 0; i < 22; i++) {
        const x = rng() * W;
        const y = rng() * H;
        if (U.dist(x, y, W / 2, H / 2) < 280) continue;
        const scale = 0.7 + rng() * 0.75;
        const clusters = [];
        for (let c = 0; c < 9; c++) {
          clusters.push({
            dx: (rng() - 0.5) * 100,
            dy: (rng() - 0.5) * 30,
            len: 5 + Math.floor(rng() * 9),
            phase: rng() * TAU,
          });
        }
        const blobs = [];
        for (let b = 0; b < 7; b++) {
          blobs.push({
            dx: (rng() - 0.5) * 110,
            dy: (rng() - 0.5) * 46,
            r: 26 + rng() * 24,
            dark: rng() < 0.4,
          });
        }
        d.trees.push({ x, y, scale, clusters, blobs, phase: rng() * TAU });
      }
      for (let i = 0; i < 34; i++) {
        d.rocks.push({ x: rng() * W, y: rng() * H, s: 0.5 + rng() * 1.3, ph: rng() * TAU });
      }
      for (let i = 0; i < 170; i++) {
        d.grass.push({ x: rng() * W, y: rng() * H, s: 0.6 + rng() * 0.8, ph: rng() * TAU });
      }
      for (let i = 0; i < 60; i++) {
        d.fireflies.push({ x: rng() * W, y: rng() * H, ph: rng() * TAU, sp: 0.3 + rng() * 0.6 });
      }
      for (let i = 0; i < 44; i++) {
        d.petals.push({
          x: rng() * 1280,
          y: rng() * 720,
          s: 2 + rng() * 3,
          sp: 14 + rng() * 28,
          sw: 14 + rng() * 26,
          ph: rng() * TAU,
          color: rng() < 0.5 ? '#b58cff' : '#8a5fd6',
        });
      }
    } else if (theme === 'forest') {
      for (let i = 0; i < 46; i++) {
        const edge = rng();
        let x;
        let y;
        if (edge < 0.5) {
          x = rng() * W;
          y = rng() < 0.5 ? rng() * H * 0.22 : H - rng() * H * 0.2;
        } else {
          x = rng() < 0.5 ? rng() * W * 0.16 : W - rng() * W * 0.16;
          y = rng() * H;
        }
        d.bamboo.push({
          x,
          y,
          h: 180 + rng() * 260,
          width: 3 + rng() * 5,
          phase: rng() * TAU,
          color: rng() < 0.5 ? '#1f4a3a' : '#2a5c46',
        });
      }
      for (let i = 0; i < 18; i++) {
        const x = rng() * W;
        const y = rng() * H;
        if (U.dist(x, y, W / 2, H / 2) < 260) continue;
        d.trees.push({
          x,
          y,
          scale: 0.8 + rng() * 0.8,
          phase: rng() * TAU,
          clusters: [],
          blobs: [],
          dark: true,
        });
      }
      for (let i = 0; i < 90; i++) {
        d.grass.push({ x: rng() * W, y: rng() * H, s: 0.5 + rng() * 1.1, ph: rng() * TAU });
      }
      for (let i = 0; i < 24; i++) {
        d.rocks.push({ x: rng() * W, y: rng() * H, s: 0.4 + rng() * 1.1, ph: rng() * TAU });
      }
      for (let i = 0; i < 9; i++) {
        d.lanterns.push({
          x: rng() * W,
          y: rng() * H,
          ph: rng() * TAU,
          color: rng() < 0.5 ? '#7dffb0' : '#ffd27a',
        });
      }
      for (let i = 0; i < 7; i++) {
        d.fog.push({ x: rng() * 1280, y: 200 + rng() * 420, w: 260 + rng() * 320, h: 80 + rng() * 80, sp: 6 + rng() * 14, ph: rng() * TAU });
      }
      for (let i = 0; i < 50; i++) {
        d.fireflies.push({ x: rng() * W, y: rng() * H, ph: rng() * TAU, sp: 0.2 + rng() * 0.5 });
      }
    } else if (theme === 'city') {
      // Casas nas bordas
      for (let i = 0; i < 22; i++) {
        const w = 100 + rng() * 90;
        const h = 70 + rng() * 40;
        let x;
        let y;
        const side = Math.floor(rng() * 4);
        if (side === 0) {
          x = rng() * (W - w);
          y = rng() * 120;
        } else if (side === 1) {
          x = rng() * (W - w);
          y = H - h - rng() * 120;
        } else if (side === 2) {
          x = rng() * 130;
          y = rng() * (H - h);
        } else {
          x = W - w - rng() * 130;
          y = rng() * (H - h);
        }
        d.houses.push({
          x,
          y,
          w,
          h,
          phase: rng() * TAU,
          windows: Array.from({ length: 8 }, () => rng() < 0.55),
        });
      }
      for (let i = 0; i < 90; i++) {
        d.grass.push({ x: rng() * W, y: rng() * H, s: 0.4 + rng() * 0.6, ph: rng() * TAU });
      }
      // Barracas, barris, poças e cordões de lanternas espalhados pela rua
      for (let i = 0; i < 8; i++) {
        const x = 240 + rng() * (W - 480);
        const y = 230 + rng() * (H - 460);
        if (U.dist(x, y, W / 2, H / 2) < 180) continue;
        d.stalls.push({ x, y, w: 76 + rng() * 44, h: 48 + rng() * 22, ph: rng() * TAU });
      }
      for (let i = 0; i < 24; i++) {
        d.barrels.push({ x: 70 + rng() * (W - 140), y: 70 + rng() * (H - 140), s: 0.75 + rng() * 0.6, ph: rng() * TAU });
      }
      for (let i = 0; i < 14; i++) {
        d.puddles.push({ x: 90 + rng() * (W - 180), y: 90 + rng() * (H - 180), rx: 34 + rng() * 62, ry: 10 + rng() * 16, ph: rng() * TAU });
      }
      for (let i = 0; i < 7; i++) {
        d.strings.push({
          x: rng() * W * 0.35,
          y: 150 + rng() * (H - 300),
          len: 430 + rng() * 440,
          sag: 32 + rng() * 32,
          n: 6 + Math.floor(rng() * 5),
          ph: rng() * TAU,
          color: rng() < 0.72 ? '#ffb35c' : '#ff6b4a',
        });
      }
      for (let i = 0; i < 10; i++) {
        d.lightPools.push({
          x: rng() * W,
          y: rng() * H,
          r: 150 + rng() * 130,
          color: rng() < 0.7 ? '#ffb35c' : '#ff7a4a',
        });
      }
      for (let i = 0; i < 26; i++) {
        d.lanterns.push({ x: rng() * W, y: rng() * H, ph: rng() * TAU, color: rng() < 0.6 ? '#ffb35c' : '#ff6b4a' });
      }
      for (let i = 0; i < 170; i++) {
        d.drops.push({ x: rng() * 1280, y: rng() * 720, len: 8 + rng() * 16, sp: 500 + rng() * 500 });
      }
    } else if (theme === 'district') {
      for (let i = 0; i < 26; i++) {
        const w = 110 + rng() * 100;
        const h = 80 + rng() * 50;
        let x;
        let y;
        const side = Math.floor(rng() * 4);
        if (side === 0) {
          x = rng() * (W - w);
          y = rng() * 150;
        } else if (side === 1) {
          x = rng() * (W - w);
          y = H - h - rng() * 150;
        } else if (side === 2) {
          x = rng() * 170;
          y = rng() * (H - h);
        } else {
          x = W - w - rng() * 170;
          y = rng() * (H - h);
        }
        d.houses.push({
          x,
          y,
          w,
          h,
          phase: rng() * TAU,
          windows: Array.from({ length: 10 }, () => rng() < 0.75),
          neon: rng() < 0.55,
        });
      }
      for (let i = 0; i < 60; i++) {
        d.grass.push({ x: rng() * W, y: rng() * H, s: 0.4 + rng() * 0.6, ph: rng() * TAU });
      }
      // Corredor do distrito: barracas, barris, poças e fios de lanternas
      for (let i = 0; i < 9; i++) {
        const x = 230 + rng() * (W - 460);
        const y = 220 + rng() * (H - 440);
        if (U.dist(x, y, W / 2, H / 2) < 170) continue;
        d.stalls.push({ x, y, w: 74 + rng() * 42, h: 46 + rng() * 22, ph: rng() * TAU, neon: rng() < 0.5 });
      }
      for (let i = 0; i < 20; i++) {
        d.barrels.push({ x: 70 + rng() * (W - 140), y: 70 + rng() * (H - 140), s: 0.7 + rng() * 0.6, ph: rng() * TAU });
      }
      for (let i = 0; i < 12; i++) {
        d.puddles.push({ x: 90 + rng() * (W - 180), y: 90 + rng() * (H - 180), rx: 32 + rng() * 58, ry: 9 + rng() * 15, ph: rng() * TAU });
      }
      for (let i = 0; i < 9; i++) {
        d.strings.push({
          x: rng() * W * 0.3,
          y: 140 + rng() * (H - 280),
          len: 380 + rng() * 420,
          sag: 30 + rng() * 30,
          n: 5 + Math.floor(rng() * 5),
          ph: rng() * TAU,
          color: rng() < 0.75 ? '#ff4d6d' : '#ffb35c',
        });
      }
      for (let i = 0; i < 12; i++) {
        d.lightPools.push({
          x: rng() * W,
          y: rng() * H,
          r: 140 + rng() * 140,
          color: rng() < 0.72 ? '#ff4d6d' : '#ffb35c',
        });
      }
      for (let i = 0; i < 40; i++) {
        d.lanterns.push({ x: rng() * W, y: rng() * H, ph: rng() * TAU, color: rng() < 0.7 ? '#ff4d6d' : '#ffb35c' });
      }
      for (let i = 0; i < 40; i++) {
        d.petals.push({
          x: rng() * 1280,
          y: rng() * 720,
          s: 2 + rng() * 3,
          sp: 10 + rng() * 22,
          sw: 10 + rng() * 20,
          ph: rng() * TAU,
          color: rng() < 0.5 ? '#ff6b8a' : '#ffb35c',
        });
      }
      for (let i = 0; i < 40; i++) {
        d.embers.push({ x: rng() * 1280, y: 200 + rng() * 520, sp: 10 + rng() * 30, ph: rng() * TAU, s: 1 + rng() * 2 });
      }
    } else if (theme === 'train') {
      for (let i = 0; i < 22; i++) {
        d.vents.push({ x: rng() * 1280, y: 300 + rng() * 360, w: 26 + rng() * 30, h: 14 + rng() * 10, ph: rng() * TAU });
      }
      for (let i = 0; i < 40; i++) {
        d.speedLines.push({ x: rng() * 1280, y: rng() * 700, len: 30 + rng() * 90, sp: 400 + rng() * 700, a: 0.05 + rng() * 0.14 });
      }
      for (let i = 0; i < 8; i++) {
        d.clouds.push({ x: rng() * 1280, y: 40 + rng() * 120, w: 180 + rng() * 260, h: 18 + rng() * 20, sp: 0.3 + rng() * 0.5 });
      }
    }

    return d;
  };

  /* --------------------------- Props de rua --------------------------- */

  function drawPuddle(ctx, p, color) {
    ctx.save();
    ctx.fillStyle = 'rgba(12,8,18,0.55)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = U.rgba(color, 0.16);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.rx * 0.78, p.ry * 0.62, 0, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = U.rgba(color, 0.09);
    ctx.beginPath();
    ctx.ellipse(p.x - p.rx * 0.22, p.y - p.ry * 0.25, p.rx * 0.34, p.ry * 0.3, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawBarrel(ctx, b, style) {
    const s = b.s;
    const w = 15 * s;
    const h = 21 * s;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath();
    ctx.ellipse(b.x, b.y + 2, w * 0.8, h * 0.18, 0, 0, TAU);
    ctx.fill();

    ctx.fillStyle = style.wood;
    U.roundRect(ctx, b.x - w / 2, b.y - h, w, h, 4);
    ctx.fill();
    ctx.strokeStyle = style.edge;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.strokeStyle = style.hoop;
    ctx.lineWidth = 1.4;
    for (let i = 1; i <= 2; i++) {
      const yy = b.y - (h * i) / 3;
      ctx.beginPath();
      ctx.moveTo(b.x - w / 2 + 1, yy);
      ctx.lineTo(b.x + w / 2 - 1, yy);
      ctx.stroke();
    }
    ctx.fillStyle = U.shade(style.wood, 0.07);
    ctx.beginPath();
    ctx.ellipse(b.x, b.y - h + 1, w / 2, 3.4 * s, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawStall(ctx, s, style, t) {
    const w = s.w;
    const h = s.h;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.36)';
    ctx.beginPath();
    ctx.ellipse(s.x, s.y + 4, w * 0.56, 12, 0, 0, TAU);
    ctx.fill();

    // Halo quente da barraca
    ctx.fillStyle = U.rgba(style.lantern, 0.06);
    ctx.beginPath();
    ctx.ellipse(s.x, s.y - h * 0.3, w * 0.78, h * 0.95, 0, 0, TAU);
    ctx.fill();

    // Postes
    ctx.strokeStyle = '#100910';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(s.x - w / 2 + 6, s.y);
    ctx.lineTo(s.x - w / 2 + 6, s.y - h - 24);
    ctx.moveTo(s.x + w / 2 - 6, s.y);
    ctx.lineTo(s.x + w / 2 - 6, s.y - h - 24);
    ctx.stroke();

    // Balcão
    ctx.fillStyle = style.wall;
    U.roundRect(ctx, s.x - w / 2, s.y - h * 0.58, w, h * 0.58, 3);
    ctx.fill();
    ctx.strokeStyle = style.edge;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Mercadorias iluminadas
    ctx.fillStyle = U.rgba(style.window, 0.7);
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(s.x - w * 0.32 + i * (w * 0.21), s.y - h * 0.52, 6, 4);
    }

    // Toldo listrado
    const ay = s.y - h - 26;
    const sw = (w + 16) / 6;
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 === 0 ? style.roof : U.shade(style.roof, 0.13);
      ctx.beginPath();
      ctx.moveTo(s.x - w / 2 - 8 + i * sw, ay);
      ctx.lineTo(s.x - w / 2 - 8 + (i + 1) * sw, ay);
      ctx.lineTo(s.x - w / 2 - 4 + (i + 1) * sw, ay + 17);
      ctx.lineTo(s.x - w / 2 - 4 + i * sw, ay + 17);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = style.roofEdge;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(s.x - w / 2 - 8, ay);
    ctx.lineTo(s.x + w / 2 + 8, ay);
    ctx.stroke();

    drawLantern(ctx, s.x, s.y - h - 38, style.lantern, 6, Math.sin(t * 1.5 + s.ph) * 2);
    ctx.restore();
  }

  function drawLanternString(ctx, s, t) {
    const x2 = s.x + s.len;
    const cx = (s.x + x2) / 2;
    const cy = s.y + s.sag * 2;
    ctx.save();
    ctx.strokeStyle = 'rgba(16,10,16,0.8)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.quadraticCurveTo(cx, cy, x2, s.y);
    ctx.stroke();

    for (let i = 1; i <= s.n; i++) {
      const p = i / (s.n + 1);
      const mx = (1 - p) * (1 - p) * s.x + 2 * p * (1 - p) * cx + p * p * x2;
      const my = s.y + 4 * s.sag * p * (1 - p);
      const sway = Math.sin(t * 1.4 + s.ph + i * 0.9) * 2.5;
      drawLantern(ctx, mx, my + 9, s.color, 5.4, sway, false);
    }
    ctx.restore();
  }

  /* --------------------------- Draw: back --------------------------- */

  B.drawBack = function (ctx, g, d, t) {
    const w = g.w;
    const h = g.h;
    const cam = g.cam;
    const theme = d.theme;

    if (theme === 'train') {
      drawTrainBack(ctx, g, d, t);
      return;
    }

    const W = d.world.w;
    const H = d.world.h;

    // Céu / base
    if (theme === 'wisteria') {
      skyGradient(ctx, w, h, [
        [0, '#080716'],
        [0.45, '#12102b'],
        [0.75, '#1a1330'],
        [1, '#0b0817'],
      ]);
      drawMoon(ctx, w - 250 - cam.x * 0.02, 190 - cam.y * 0.05, 74, '#f3e9c8', t);

      // Estrelas
      for (const s of d.stars) {
        const a = 0.25 + Math.sin(t * 1.5 + s.ph) * 0.2;
        ctx.fillStyle = 'rgba(230,220,255,' + a + ')';
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, TAU);
        ctx.fill();
      }

      // Montanhas
      ridge(ctx, w, h, 300 - cam.y * 0.1, 120, cam.x * 0.06, '#0c0a20', 1.2);
      ridge(ctx, w, h, 380 - cam.y * 0.16, 90, cam.x * 0.12, '#100c26', 3.4);
      ridge(ctx, w, h, 460 - cam.y * 0.22, 60, cam.x * 0.2, '#15102e', 5.7);
    } else if (theme === 'forest') {
      skyGradient(ctx, w, h, [
        [0, '#040d0b'],
        [0.4, '#081813'],
        [0.8, '#0a1f19'],
        [1, '#040a08'],
      ]);
      drawMoon(ctx, 210 - cam.x * 0.02, 175, 46, '#d8f0e2', t);

      for (const s of d.stars) {
        const a = 0.12 + Math.sin(t * 1.2 + s.ph) * 0.1;
        ctx.fillStyle = 'rgba(200,255,230,' + a + ')';
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h * 0.7, s.r * 0.8, 0, TAU);
        ctx.fill();
      }

      ridge(ctx, w, h, 330 - cam.y * 0.1, 90, cam.x * 0.05, '#06120f', 2.1);
      ridge(ctx, w, h, 410 - cam.y * 0.16, 60, cam.x * 0.1, '#081a15', 4.2);
    } else if (theme === 'city') {
      skyGradient(ctx, w, h, [
        [0, '#0a0712'],
        [0.45, '#150d20'],
        [0.8, '#1d1024'],
        [1, '#0a0610'],
      ]);
      drawMoon(ctx, w - 190 - cam.x * 0.02, 180, 52, '#f0e2c8', t);

      for (const s of d.stars) {
        const a = 0.18 + Math.sin(t * 1.4 + s.ph) * 0.14;
        ctx.fillStyle = 'rgba(255,235,220,' + a + ')';
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h * 0.7, s.r * 0.9, 0, TAU);
        ctx.fill();
      }
      ridge(ctx, w, h, 340 - cam.y * 0.1, 70, cam.x * 0.05, '#0d0814', 2.8);
      ridge(ctx, w, h, 420 - cam.y * 0.16, 46, cam.x * 0.1, '#120b1a', 5.1);
    } else if (theme === 'district') {
      skyGradient(ctx, w, h, [
        [0, '#160610'],
        [0.45, '#280a16'],
        [0.78, '#34101c'],
        [1, '#10040a'],
      ]);
      drawMoon(ctx, w - 230 - cam.x * 0.02, 190, 62, '#ffd9b0', t);

      for (const s of d.stars) {
        const a = 0.14 + Math.sin(t * 1.3 + s.ph) * 0.1;
        ctx.fillStyle = 'rgba(255,200,190,' + a + ')';
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h * 0.6, s.r * 0.8, 0, TAU);
        ctx.fill();
      }
      ridge(ctx, w, h, 340 - cam.y * 0.1, 80, cam.x * 0.05, '#1a0710', 3.3);
      ridge(ctx, w, h, 430 - cam.y * 0.16, 52, cam.x * 0.1, '#220a14', 6.2);
    }

    // Chão
    drawGround(ctx, g, d, t);

    // Objetos de mundo (desenhados atrás das entidades)
    ctx.save();
    ctx.translate(-cam.x, -cam.y);

    if (theme === 'wisteria') {
      for (const r of d.rocks) {
        ctx.fillStyle = 'rgba(40,32,52,0.85)';
        ctx.beginPath();
        ctx.ellipse(r.x, r.y, 10 * r.s, 6 * r.s, 0, 0, TAU);
        ctx.fill();
      }
      for (const tr of d.trees) drawWisteriaTree(ctx, tr, t);
    } else if (theme === 'forest') {
      for (const b of d.bamboo) drawBamboo(ctx, b, t);
      for (const tr of d.trees) {
        // Árvores escuras
        ctx.save();
        ctx.translate(tr.x, tr.y);
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.beginPath();
        ctx.ellipse(0, 0, 40 * tr.scale, 12 * tr.scale, 0, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = '#0c1b16';
        ctx.lineWidth = 12 * tr.scale;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(-8 * tr.scale, -80 * tr.scale, Math.sin(t + tr.phase) * 4, -150 * tr.scale);
        ctx.stroke();
        ctx.fillStyle = '#08140f';
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * TAU;
          ctx.beginPath();
          ctx.ellipse(
            Math.cos(a) * 38 * tr.scale,
            -150 * tr.scale + Math.sin(a) * 24 * tr.scale,
            40 * tr.scale,
            26 * tr.scale,
            0,
            0,
            TAU
          );
          ctx.fill();
        }
        ctx.restore();
      }
      for (const r of d.rocks) {
        ctx.fillStyle = '#1a2e26';
        ctx.beginPath();
        ctx.ellipse(r.x, r.y, 12 * r.s, 7 * r.s, 0, 0, TAU);
        ctx.fill();
      }
      for (const l of d.lanterns) {
        drawLantern(ctx, l.x, l.y, l.color, 9, Math.sin(t * 1.5 + l.ph) * 3);
      }
    } else if (theme === 'city' || theme === 'district') {
      const style =
        theme === 'city'
          ? {
              wall: '#241a2a',
              edge: '#3a2a3f',
              roof: '#2c1c33',
              roofEdge: '#5a3a55',
              window: '#ffcf8a',
              lantern: '#ffb35c',
              wood: '#2e2026',
              hoop: 'rgba(120,90,70,0.55)',
              glow: '#ffb35c',
            }
          : {
              wall: '#33121c',
              edge: '#55202e',
              roof: '#3d1622',
              roofEdge: '#7a2b3c',
              window: '#ff9a6a',
              lantern: '#ff4d6d',
              wood: '#2c1119',
              hoop: 'rgba(150,70,80,0.5)',
              glow: '#ff4d6d',
            };

      const vis = (x, y, pad) =>
        x > cam.x - pad && x < cam.x + g.w + pad && y > cam.y - pad && y < cam.y + g.h + pad;

      // Poças e barris (chão)
      for (const p of d.puddles) {
        if (!vis(p.x, p.y, 120)) continue;
        drawPuddle(ctx, p, style.glow);
      }
      for (const b of d.barrels) {
        if (!vis(b.x, b.y, 40)) continue;
        drawBarrel(ctx, b, style);
      }

      // Barracas de rua
      for (const s of d.stalls) {
        if (!vis(s.x, s.y, 100)) continue;
        drawStall(ctx, s, style, t);
      }

      const sorted = d.houses.slice().sort((a, b) => a.y + a.h - (b.y + b.h));
      for (const hs of sorted) drawHouse(ctx, hs, t, style);

      for (const l of d.lanterns) {
        if (!vis(l.x, l.y, 40)) continue;
        drawLantern(ctx, l.x, l.y, l.color, 8, Math.sin(t * 1.6 + l.ph) * 3);
      }

      // Cordões de lanternas cruzando a rua
      for (const s of d.strings) {
        if (s.x + s.len < cam.x - 60 || s.x > cam.x + g.w + 60) continue;
        if (s.y < cam.y - 80 || s.y > cam.y + g.h + 80) continue;
        drawLanternString(ctx, s, t);
      }
    }

    ctx.restore();

    // Névoa / chuva (espaço de tela)
    if (theme === 'forest') {
      ctx.save();
      for (const f of d.fog) {
        const x = ((f.x + t * f.sp) % (w + 400)) - 200;
        const y = f.y - cam.y * 0.05;
        const grad = ctx.createRadialGradient(x, y, 0, x, y, f.w * 0.6);
        grad.addColorStop(0, 'rgba(150,220,200,0.07)');
        grad.addColorStop(1, 'rgba(150,220,200,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(x, y, f.w * 0.6, f.h * 0.6, 0, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    } else if (theme === 'city') {
      ctx.save();
      ctx.strokeStyle = 'rgba(180,200,255,0.16)';
      ctx.lineWidth = 1;
      for (const dr of d.drops) {
        const y = (dr.y + t * dr.sp) % (h + 40);
        const x = dr.x - 40;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 4, y + dr.len);
        ctx.stroke();
      }
      ctx.restore();
    }
  };

  function drawGround(ctx, g, d, t) {
    const w = g.w;
    const h = g.h;
    const cam = g.cam;
    const theme = d.theme;
    const W = d.world.w;
    const H = d.world.h;

    if (theme === 'wisteria') {
      const gr = ctx.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, 'rgba(20,16,42,0.2)');
      gr.addColorStop(0.5, 'rgba(13,11,28,0.55)');
      gr.addColorStop(1, 'rgba(6,5,14,0.9)');
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, w, h);
    } else if (theme === 'forest') {
      const gr = ctx.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, 'rgba(8,24,20,0.45)');
      gr.addColorStop(0.6, 'rgba(5,16,13,0.75)');
      gr.addColorStop(1, 'rgba(3,8,7,0.95)');
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, w, h);
    } else if (theme === 'city') {
      const gr = ctx.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, 'rgba(24,14,30,0.4)');
      gr.addColorStop(0.55, 'rgba(16,10,22,0.8)');
      gr.addColorStop(1, 'rgba(7,5,12,0.96)');
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, w, h);
    } else if (theme === 'district') {
      const gr = ctx.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, 'rgba(42,12,22,0.35)');
      gr.addColorStop(0.55, 'rgba(26,8,16,0.8)');
      gr.addColorStop(1, 'rgba(10,3,7,0.97)');
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, w, h);
    }

    // Textura de chão
    ctx.save();
    ctx.translate(-cam.x, -cam.y);

    if (theme === 'wisteria') {
      for (const gr of d.grass) {
        if (gr.x < cam.x - 30 || gr.x > cam.x + w + 30 || gr.y < cam.y - 30 || gr.y > cam.y + h + 30) continue;
        grassTuft(ctx, gr.x, gr.y, gr.s, 'rgba(78,64,110,0.4)', t, gr.ph);
      }
      // Caminho de terra
      ctx.strokeStyle = 'rgba(60,48,72,0.22)';
      ctx.lineWidth = 80;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(W * 0.15, H * 0.85);
      ctx.bezierCurveTo(W * 0.4, H * 0.55, W * 0.6, H * 0.5, W * 0.85, H * 0.2);
      ctx.stroke();
    } else if (theme === 'forest') {
      for (const gr of d.grass) {
        if (gr.x < cam.x - 30 || gr.x > cam.x + w + 30 || gr.y < cam.y - 30 || gr.y > cam.y + h + 30) continue;
        grassTuft(ctx, gr.x, gr.y, gr.s, 'rgba(70,140,110,0.35)', t, gr.ph);
      }
    } else if (theme === 'city') {
      // Rua de madeira
      ctx.strokeStyle = 'rgba(90,60,50,0.2)';
      ctx.lineWidth = 1.5;
      const startY = Math.floor(cam.y / 46) * 46;
      for (let y = startY; y < cam.y + h + 46; y += 46) {
        ctx.beginPath();
        ctx.moveTo(cam.x, y);
        ctx.lineTo(cam.x + w, y);
        ctx.stroke();
      }
      for (const gr of d.grass) {
        if (gr.x < cam.x - 30 || gr.x > cam.x + w + 30 || gr.y < cam.y - 30 || gr.y > cam.y + h + 30) continue;
        grassTuft(ctx, gr.x, gr.y, gr.s, 'rgba(80,60,80,0.3)', t, gr.ph);
      }
    } else if (theme === 'district') {
      // Pedras da rua
      ctx.strokeStyle = 'rgba(110,50,60,0.16)';
      ctx.lineWidth = 1.2;
      const startY = Math.floor(cam.y / 54) * 54;
      for (let y = startY; y < cam.y + h + 54; y += 54) {
        ctx.beginPath();
        ctx.moveTo(cam.x, y);
        ctx.lineTo(cam.x + w, y);
        ctx.stroke();
      }
      for (let i = 0; i < 10; i++) {
        const px = (i * 173 + 60) % W;
        const py = (i * 291 + 90) % H;
        ctx.fillStyle = 'rgba(255,90,110,0.03)';
        ctx.beginPath();
        ctx.ellipse(px, py, 120, 60, 0, 0, TAU);
        ctx.fill();
      }
      for (const gr of d.grass) {
        if (gr.x < cam.x - 30 || gr.x > cam.x + w + 30 || gr.y < cam.y - 30 || gr.y > cam.y + h + 30) continue;
        grassTuft(ctx, gr.x, gr.y, gr.s, 'rgba(120,50,60,0.28)', t, gr.ph);
      }
    }

    // Poças de luz quente das lanternas (cidade/distrito)
    if (d.lightPools) {
      for (const lp of d.lightPools) {
        if (lp.x < cam.x - lp.r || lp.x > cam.x + w + lp.r || lp.y < cam.y - lp.r || lp.y > cam.y + h + lp.r) continue;
        const lg = ctx.createRadialGradient(lp.x, lp.y, 0, lp.x, lp.y, lp.r);
        lg.addColorStop(0, U.rgba(lp.color, 0.1));
        lg.addColorStop(0.55, U.rgba(lp.color, 0.04));
        lg.addColorStop(1, U.rgba(lp.color, 0));
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(lp.x, lp.y, lp.r, 0, TAU);
        ctx.fill();
      }
    }

    // Vaga-lumes / brilhos de mundo
    for (const f of d.fireflies) {
      const x = f.x + Math.sin(t * f.sp + f.ph) * 22;
      const y = f.y + Math.cos(t * f.sp * 1.3 + f.ph) * 16;
      if (x < cam.x - 20 || x > cam.x + w + 20 || y < cam.y - 20 || y > cam.y + h + 20) continue;
      const a = 0.25 + Math.sin(t * 2 + f.ph) * 0.25;
      ctx.fillStyle = U.rgba(theme === 'forest' ? '#7dffb0' : '#d8c8ff', a * 0.35);
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, TAU);
      ctx.fill();
      ctx.fillStyle = U.rgba(theme === 'forest' ? '#b8ffd8' : '#efe4ff', a);
      ctx.beginPath();
      ctx.arc(x, y, 1.6, 0, TAU);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawTrainBack(ctx, g, d, t) {
    const w = g.w;
    const h = g.h;

    // Céu noturno
    skyGradient(ctx, w, h, [
      [0, '#050718'],
      [0.35, '#0b1030'],
      [0.55, '#1a1738'],
      [0.62, '#2a2038'],
      [1, '#120c18'],
    ]);

    // Estrelas
    for (const s of d.stars) {
      const a = 0.2 + Math.sin(t * 2 + s.ph) * 0.15;
      ctx.fillStyle = 'rgba(210,220,255,' + a + ')';
      ctx.beginPath();
      ctx.arc(s.x * w, s.y * h * 0.55, s.r * 0.9, 0, TAU);
      ctx.fill();
    }

    // Lua
    drawMoon(ctx, 900, 118, 58, '#e8e4ff', t);

    // Nuvens velozes
    for (const c of d.clouds) {
      const x = ((c.x - t * c.sp * 220) % (w + 400) + w + 400) % (w + 400) - 200;
      ctx.fillStyle = 'rgba(120,130,190,0.09)';
      ctx.beginPath();
      ctx.ellipse(x, c.y, c.w * 0.5, c.h * 0.5, 0, 0, TAU);
      ctx.fill();
    }

    // Montanhas passando rápido (parallax)
    ridge(ctx, w, h, 200, 95, t * 90, '#0a0b20', 2.2);
    ridge(ctx, w, h, 236, 68, t * 190, '#0e0c24', 5.4);
    ridge(ctx, w, h, 264, 46, t * 320, '#120e26', 7.9);

    // Postes e fios passando
    ctx.save();
    ctx.strokeStyle = 'rgba(20,16,30,0.8)';
    ctx.lineWidth = 4;
    for (let i = 0; i < 4; i++) {
      const x = ((i * 460 - t * 520) % (w + 500) + w + 500) % (w + 500) - 100;
      ctx.beginPath();
      ctx.moveTo(x, 214);
      ctx.lineTo(x, 112);
      ctx.moveTo(x - 30, 136);
      ctx.lineTo(x + 30, 136);
      ctx.stroke();
    }
    ctx.restore();

    // Teto do trem
    const roofY = 200;
    const rg = ctx.createLinearGradient(0, roofY - 40, 0, h);
    rg.addColorStop(0, '#3a2f3a');
    rg.addColorStop(0.18, '#2a2028');
    rg.addColorStop(1, '#140d14');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(0, roofY + 26);
    ctx.quadraticCurveTo(w * 0.5, roofY - 34, w, roofY + 26);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Painéis correndo
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, roofY + 26);
    ctx.quadraticCurveTo(w * 0.5, roofY - 34, w, roofY + 26);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.clip();

    const scroll = (t * 260) % 120;
    ctx.strokeStyle = 'rgba(120,100,130,0.18)';
    ctx.lineWidth = 2;
    for (let x = -120 - scroll; x < w + 120; x += 120) {
      ctx.beginPath();
      ctx.moveTo(x, roofY - 20);
      ctx.lineTo(x - 60, h);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(10,6,12,0.4)';
    ctx.lineWidth = 1;
    for (let x = -60 - scroll; x < w + 120; x += 120) {
      ctx.beginPath();
      ctx.moveTo(x, roofY - 10);
      ctx.lineTo(x - 30, h);
      ctx.stroke();
    }

    // Rebites
    for (let i = 0; i < 26; i++) {
      const x = ((i * 97 - scroll * 2) % (w + 200) + w + 200) % (w + 200) - 100;
      const y = roofY + 50 + (i % 5) * 32;
      ctx.fillStyle = 'rgba(160,140,160,0.18)';
      ctx.beginPath();
      ctx.arc(x, y, 2.4, 0, TAU);
      ctx.fill();
    }

    // Passarela central
    ctx.fillStyle = 'rgba(10,6,12,0.3)';
    ctx.fillRect(w / 2 - 88, roofY + 6, 176, h - roofY);
    ctx.strokeStyle = 'rgba(160,130,150,0.14)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w / 2 - 88, roofY + 6);
    ctx.lineTo(w / 2 - 88, h);
    ctx.moveTo(w / 2 + 88, roofY + 6);
    ctx.lineTo(w / 2 + 88, h);
    ctx.stroke();

    // Tábuas transversais do teto
    ctx.strokeStyle = 'rgba(130,100,125,0.12)';
    ctx.lineWidth = 1.4;
    for (let y = roofY + 24; y < h; y += 48) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Clarão quente vindo das janelas do vagão
    const warm = ctx.createLinearGradient(0, h - 130, 0, h);
    warm.addColorStop(0, 'rgba(255,170,90,0)');
    warm.addColorStop(1, 'rgba(255,150,80,0.09)');
    ctx.fillStyle = warm;
    ctx.fillRect(0, h - 130, w, 130);

    // Clarões de janelas / luzes passando
    for (let i = 0; i < 3; i++) {
      const x = ((i * 520 - t * 380) % (w + 600) + w + 600) % (w + 600) - 300;
      const grad = ctx.createLinearGradient(x, 0, x + 200, 0);
      grad.addColorStop(0, 'rgba(255,200,120,0)');
      grad.addColorStop(0.5, 'rgba(255,200,120,0.05)');
      grad.addColorStop(1, 'rgba(255,200,120,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(x, roofY - 20, 200, h - roofY + 20);
    }

    // Ventilações
    for (const v of d.vents) {
      ctx.fillStyle = 'rgba(20,14,20,0.85)';
      U.roundRect(ctx, v.x, v.y, v.w, v.h, 4);
      ctx.fill();
      ctx.strokeStyle = 'rgba(140,120,140,0.2)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(v.x + 5, v.y + 4 + i * 3);
        ctx.lineTo(v.x + v.w - 5, v.y + 4 + i * 3);
        ctx.stroke();
      }
    }
    ctx.restore();

    // Borda frontal do teto
    ctx.strokeStyle = 'rgba(180,150,170,0.25)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, roofY + 26);
    ctx.quadraticCurveTo(w * 0.5, roofY - 34, w, roofY + 26);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(0, h - 6);
    ctx.lineTo(w, h - 6);
    ctx.stroke();

    // Linhas de velocidade
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const l of d.speedLines) {
      const x = ((l.x - t * l.sp) % (w + 200) + w + 200) % (w + 200) - 100;
      ctx.strokeStyle = 'rgba(180,210,255,' + l.a + ')';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x, l.y);
      ctx.lineTo(x + l.len, l.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  /* --------------------------- Draw: front --------------------------- */

  B.drawFront = function (ctx, g, d, t) {
    const w = g.w;
    const h = g.h;
    const theme = d.theme;
    const cam = g.cam;

    // Pétalas / brasas / névoa em espaço de tela
    if (theme === 'wisteria' || theme === 'district') {
      for (const p of d.petals) {
        const y = ((p.y + t * p.sp) % (h + 60)) - 30;
        const x = ((p.x + Math.sin(t * 0.7 + p.ph) * p.sw) % (w + 40)) - 20;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(t * 0.8 + p.ph);
        ctx.fillStyle = U.rgba(p.color, 0.5);
        ctx.beginPath();
        ctx.ellipse(0, 0, p.s, p.s * 0.45, 0, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
    }

    if (theme === 'district') {
      for (const e of d.embers) {
        const y = h - ((e.y + t * e.sp) % (h + 100)) + 40;
        const x = e.x + Math.sin(t * 0.8 + e.ph) * 24;
        ctx.fillStyle = U.rgba('#ffb35c', 0.4 + Math.sin(t * 3 + e.ph) * 0.25);
        ctx.beginPath();
        ctx.arc(x, y, e.s, 0, TAU);
        ctx.fill();
      }
    }

    if (theme === 'forest') {
      // Névoa baixa
      const grad = ctx.createLinearGradient(0, h * 0.55, 0, h);
      grad.addColorStop(0, 'rgba(120,200,180,0)');
      grad.addColorStop(1, 'rgba(120,200,180,0.05)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, h * 0.55, w, h * 0.45);
    }

    if (theme === 'train') {
      // Faíscas de freio
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 12; i++) {
        const x = ((i * 137 - t * 620) % (w + 100) + w + 100) % (w + 100) - 50;
        const y = 640 + Math.sin(i * 2.4 + t) * 20;
        ctx.fillStyle = 'rgba(255,190,120,' + (0.2 + Math.sin(t * 4 + i) * 0.15) + ')';
        ctx.beginPath();
        ctx.arc(x, y, 1.6, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }

    // Vinheta
    B.drawVignette(ctx, w, h, theme === 'district' ? 0.62 : 0.5);

    // Brilho de luar no topo
    if (theme !== 'train') {
      const grad = ctx.createRadialGradient(w * 0.75, 0, 0, w * 0.75, 0, 520);
      grad.addColorStop(0, theme === 'district' ? 'rgba(255,90,110,0.07)' : 'rgba(150,140,255,0.06)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }
  };

  B.drawVignette = function (ctx, w, h, strength) {
    const s = strength === undefined ? 0.55 : strength;
    const g = ctx.createRadialGradient(w / 2, h / 2, h * 0.32, w / 2, h / 2, h * 0.92);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.65, 'rgba(0,0,0,' + s * 0.28 + ')');
    g.addColorStop(1, 'rgba(0,0,0,' + s + ')');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  };
})();
