/* =========================================================================
   LÂMINA DO CREPÚSCULO — utils.js
   Funções utilitárias matemáticas e de desenho.
   ========================================================================= */
(function () {
  'use strict';

  const KNY = (window.KNY = window.KNY || {});
  const U = (KNY.U = {});

  U.TAU = Math.PI * 2;

  U.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  U.lerp = (a, b, t) => a + (b - a) * t;
  U.damp = (a, b, lambda, dt) => U.lerp(a, b, 1 - Math.exp(-lambda * dt));
  U.rand = (a, b) => a + Math.random() * (b - a);
  U.randInt = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
  U.pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  U.chance = (p) => Math.random() < p;

  U.dist = (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1);
  U.dist2 = (x1, y1, x2, y2) => {
    const dx = x2 - x1;
    const dy = y2 - y1;
    return dx * dx + dy * dy;
  };

  // Diferença angular normalizada em [-PI, PI]
  U.angleDiff = (a, b) => {
    let d = (a - b) % U.TAU;
    if (d > Math.PI) d -= U.TAU;
    if (d < -Math.PI) d += U.TAU;
    return d;
  };
  U.angleLerp = (a, b, t) => a + U.angleDiff(b, a) * t;

  U.easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
  U.easeOutQuad = (t) => 1 - (1 - t) * (1 - t);
  U.easeInOutQuad = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  U.easeOutBack = (t) => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  };

  // "#rrggbb" -> "rgba(r,g,b,a)"
  U.rgba = (hex, a) => {
    if (a === undefined) a = 1;
    if (!hex) return 'rgba(0,0,0,' + a + ')';
    if (hex[0] !== '#') return hex;
    let h = hex.slice(1);
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    const n = parseInt(h, 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  };

  // Clareia (amt > 0) ou escurece (amt < 0) uma cor hex
  U.shade = (hex, amt) => {
    let h = hex.slice(1);
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    const n = parseInt(h, 16);
    let r = (n >> 16) & 255;
    let g = (n >> 8) & 255;
    let b = n & 255;
    r = U.clamp(Math.round(r + 255 * amt), 0, 255);
    g = U.clamp(Math.round(g + 255 * amt), 0, 255);
    b = U.clamp(Math.round(b + 255 * amt), 0, 255);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  };

  U.roundRect = (ctx, x, y, w, h, r) => {
    if (typeof r === 'number') r = [r, r, r, r];
    const tl = r[0] || 0;
    const tr = r[1] !== undefined ? r[1] : tl;
    const br = r[2] !== undefined ? r[2] : tl;
    const bl = r[3] !== undefined ? r[3] : tr;
    ctx.beginPath();
    ctx.moveTo(x + tl, y);
    ctx.lineTo(x + w - tr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + tr);
    ctx.lineTo(x + w, y + h - br);
    ctx.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
    ctx.lineTo(x + bl, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - bl);
    ctx.lineTo(x, y + tl);
    ctx.quadraticCurveTo(x, y, x + tl, y);
    ctx.closePath();
  };

  U.pointInRect = (px, py, x, y, w, h) => px >= x && px <= x + w && py >= y && py <= y + h;

  U.formatScore = (n) => Math.floor(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  U.formatTime = (s) => {
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return m + ':' + String(sec).padStart(2, '0');
  };

  // Gerador pseudoaleatório determinístico (para cenários estáveis)
  U.mulberry32 = (seed) => {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  // Desenha texto com brilho opcional
  U.glowText = (ctx, text, x, y, color, blur, alpha) => {
    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = blur;
    ctx.globalAlpha = alpha === undefined ? 1 : alpha;
    ctx.fillText(text, x, y);
    ctx.restore();
  };

  // Losango (usado em pips, marcadores)
  U.diamond = (ctx, x, y, size) => {
    ctx.beginPath();
    ctx.moveTo(x, y - size);
    ctx.lineTo(x + size, y);
    ctx.lineTo(x, y + size);
    ctx.lineTo(x - size, y);
    ctx.closePath();
  };

  // Círculo com gradiente radial (brilho)
  U.glowCircle = (ctx, x, y, radius, color, innerAlpha) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, U.rgba(color, innerAlpha === undefined ? 0.9 : innerAlpha));
    g.addColorStop(0.45, U.rgba(color, (innerAlpha === undefined ? 0.9 : innerAlpha) * 0.35));
    g.addColorStop(1, U.rgba(color, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, U.TAU);
    ctx.fill();
  };

  U.rectGlow = (ctx, x, y, w, h, r, color, blur, alpha) => {
    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = blur;
    ctx.globalAlpha = alpha === undefined ? 1 : alpha;
    U.roundRect(ctx, x, y, w, h, r);
    ctx.fill();
    ctx.restore();
  };
})();
