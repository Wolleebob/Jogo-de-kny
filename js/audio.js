/* =========================================================================
   LÂMINA DO CREPÚSCULO — audio.js
   Áudio 100% procedural (WebAudio API): efeitos e trilha gerados por código,
   sem arquivos externos. A trilha usa escala pentatônica japonesa (D minor).
   ========================================================================= */
(function () {
  'use strict';

  const KNY = window.KNY;
  const U = KNY.U;

  class AudioManager {
    constructor() {
      this.ctx = null;
      this.ready = false;
      this.muted = false;
      this.mode = 'menu';
      this.step = 0;
      this.nextTime = 0;
      this.noiseBuffer = null;
      this.lastGainTarget = -1;
      try {
        this.muted = localStorage.getItem('kny_muted') === '1';
      } catch (e) {
        this.muted = false;
      }
    }

    init() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') this.ctx.resume();
        return;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        this.ctx = new AC();
      } catch (e) {
        return;
      }
      const c = this.ctx;

      this.master = c.createGain();
      this.master.gain.value = this.muted ? 0 : 0.8;
      this.master.connect(c.destination);

      this.sfxBus = c.createGain();
      this.sfxBus.gain.value = 0.85;
      this.sfxBus.connect(this.master);

      this.musicBus = c.createGain();
      this.musicBus.gain.value = 0;
      this.musicBus.connect(this.master);

      // Buffer de ruído reaproveitado por todos os efeitos
      const len = Math.floor(c.sampleRate * 1.2);
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      this.noiseBuffer = buf;

      this.ready = true;
      this.nextTime = c.currentTime + 0.1;
      this.musicBus.gain.value = this.mode === 'menu' ? 0.1 : this.mode === 'boss' ? 0.16 : 0.13;
      this.applyVolume();
    }

    unlock() {
      this.init();
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    }

    toggleMute() {
      this.muted = !this.muted;
      try {
        localStorage.setItem('kny_muted', this.muted ? '1' : '0');
      } catch (e) {}
      this.applyVolume();
      return this.muted;
    }

    applyVolume() {
      if (!this.ready) return;
      const t = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(t);
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.8, t, 0.05);
    }

    setMode(mode) {
      if (this.mode === mode) return;
      this.mode = mode;
      if (mode === 'none') {
        this.step = 0;
        if (this.ready) {
          const t = this.ctx.currentTime;
          this.musicBus.gain.cancelScheduledValues(t);
          this.musicBus.gain.setTargetAtTime(0, t, 0.35);
        }
        return;
      }
      if (this.ready) {
        const t = this.ctx.currentTime;
        const target = mode === 'menu' ? 0.1 : mode === 'boss' ? 0.16 : 0.13;
        this.musicBus.gain.cancelScheduledValues(t);
        this.musicBus.gain.setTargetAtTime(target, t, 0.6);
      }
    }

    update() {
      if (!this.ready || this.muted) return;
      if (this.ctx.state !== 'running') return;
      if (this.mode === 'none') return;

      const c = this.ctx;
      const tempo = this.mode === 'boss' ? 140 : this.mode === 'menu' ? 64 : 86;
      const stepDur = 60 / tempo / 2;

      if (this.nextTime < c.currentTime - 0.5) this.nextTime = c.currentTime + 0.05;

      let guard = 0;
      while (this.nextTime < c.currentTime + 0.22 && guard++ < 16) {
        this.scheduleStep(this.step, this.nextTime);
        this.nextTime += stepDur;
        this.step++;
      }
    }

    scheduleStep(step, t) {
      const boss = this.mode === 'boss';
      const menu = this.mode === 'menu';
      const root = 146.83; // D3
      const semis = [0, 3, 5, 7, 10, 12, 15, 17];
      const f = (s) => root * Math.pow(2, s / 12);

      // Drone grave
      if (step % (menu ? 16 : 8) === 0) {
        this.musicTone(f(-12), t, menu ? 3.2 : 1.7, 'sine', boss ? 0.28 : 0.2);
        if (boss) this.musicTone(f(-12) * 1.006, t, 1.6, 'triangle', 0.08);
      }

      // Taiko
      if (!menu && step % 4 === 0) {
        this.drum(t, step % 8 === 0 ? 0.55 : 0.3, boss);
      }

      // Melodia de koto
      if (step % (menu ? 4 : 2) === 0) {
        const patt = boss ? [0, 4, 2, 5, 4, 1, 3, 2] : [0, 2, 4, 3, 1, 5, 4, 2];
        const idx = patt[Math.floor(step / (menu ? 4 : 2)) % patt.length];
        const octave = step % 16 < 8 ? 12 : 0;
        this.pluck(f(semis[idx] + octave), t, 0.55, menu ? 0.045 : boss ? 0.06 : 0.05);
      }

      // Percussão leve
      if (!menu && step % 2 === 1) this.shaker(t, boss ? 0.045 : 0.026);

      // Sino esparso
      if (menu && step % 32 === 16) {
        this.musicTone(f(24), t, 2.4, 'sine', 0.045);
      }
    }

    musicTone(freq, t, dur, type, gain) {
      const c = this.ctx;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(gain, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g);
      g.connect(this.musicBus);
      o.start(t);
      o.stop(t + dur + 0.05);
    }

    pluck(freq, t, dur, gain) {
      const c = this.ctx;
      const o = c.createOscillator();
      const g = c.createGain();
      const o2 = c.createOscillator();
      o.type = 'triangle';
      o.frequency.setValueAtTime(freq, t);
      o2.type = 'sine';
      o2.frequency.setValueAtTime(freq * 2.01, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(gain, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g);
      const g2 = c.createGain();
      g2.gain.value = 0.25;
      o2.connect(g2);
      g2.connect(g);
      g.connect(this.musicBus);
      o.start(t);
      o2.start(t);
      o.stop(t + dur + 0.05);
      o2.stop(t + dur + 0.05);
    }

    drum(t, gain, boss) {
      const c = this.ctx;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(boss ? 130 : 105, t);
      o.frequency.exponentialRampToValueAtTime(42, t + 0.28);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(gain, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);
      o.connect(g);
      g.connect(this.musicBus);
      o.start(t);
      o.stop(t + 0.4);

      const n = c.createBufferSource();
      n.buffer = this.noiseBuffer;
      const nf = c.createBiquadFilter();
      nf.type = 'lowpass';
      nf.frequency.value = 420;
      const ng = c.createGain();
      ng.gain.setValueAtTime(gain * 0.5, t);
      ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
      n.connect(nf);
      nf.connect(ng);
      ng.connect(this.musicBus);
      n.start(t);
      n.stop(t + 0.15);
    }

    shaker(t, gain) {
      const c = this.ctx;
      const n = c.createBufferSource();
      n.buffer = this.noiseBuffer;
      const f = c.createBiquadFilter();
      f.type = 'highpass';
      f.frequency.value = 5200;
      const g = c.createGain();
      g.gain.setValueAtTime(gain, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
      n.connect(f);
      f.connect(g);
      g.connect(this.musicBus);
      n.start(t);
      n.stop(t + 0.07);
    }

    /* ------------------------- Efeitos sonoros ------------------------- */

    tone(freq, dur, type, gain, slideTo, delay) {
      if (!this.ready || this.muted) return;
      const c = this.ctx;
      const t0 = c.currentTime + (delay || 0);
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t0);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(gain, t0 + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g);
      g.connect(this.sfxBus);
      o.start(t0);
      o.stop(t0 + dur + 0.05);
    }

    noise(dur, gain, type, f0, f1, q, delay) {
      if (!this.ready || this.muted) return;
      const c = this.ctx;
      const t0 = c.currentTime + (delay || 0);
      const n = c.createBufferSource();
      n.buffer = this.noiseBuffer;
      const f = c.createBiquadFilter();
      f.type = type || 'bandpass';
      f.frequency.setValueAtTime(f0, t0);
      if (f1) f.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
      f.Q.value = q || 1;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(gain, t0 + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      n.connect(f);
      f.connect(g);
      g.connect(this.sfxBus);
      n.start(t0);
      n.stop(t0 + dur + 0.05);
    }

    uiMove() {
      this.tone(520, 0.06, 'sine', 0.06, 660);
    }
    uiSelect() {
      this.tone(660, 0.1, 'triangle', 0.1, 990);
      this.tone(990, 0.16, 'sine', 0.06, 1320, 0.05);
    }
    uiBack() {
      this.tone(420, 0.1, 'sine', 0.07, 280);
    }

    sword(combo) {
      const base = 1500 + (combo || 0) * 350;
      this.noise(0.14, 0.16, 'bandpass', base, 420, 1.4);
      this.tone(220, 0.08, 'triangle', 0.05, 90);
    }

    hit(heavy) {
      this.noise(0.09, heavy ? 0.24 : 0.15, 'lowpass', 1800, 300, 0.8);
      this.tone(heavy ? 120 : 170, 0.12, 'square', heavy ? 0.13 : 0.08, 60);
    }

    hurt() {
      this.tone(240, 0.28, 'sawtooth', 0.12, 70);
      this.noise(0.22, 0.12, 'lowpass', 900, 200, 0.7);
    }

    dash() {
      this.noise(0.18, 0.13, 'highpass', 700, 3200, 0.9);
    }

    water() {
      this.tone(520, 0.35, 'sine', 0.09, 1100);
      this.tone(780, 0.4, 'triangle', 0.06, 1650, 0.02);
      this.noise(0.4, 0.1, 'bandpass', 1200, 3800, 2);
    }

    enemyDie() {
      this.tone(180, 0.35, 'sawtooth', 0.09, 55);
      this.noise(0.3, 0.1, 'lowpass', 900, 120, 0.6);
    }

    pickup() {
      this.tone(880, 0.12, 'sine', 0.09, 1170);
      this.tone(1320, 0.2, 'sine', 0.06, 1760, 0.07);
    }

    levelClear() {
      const notes = [0, 4, 7, 12, 16];
      notes.forEach((n, i) => {
        this.tone(293.66 * Math.pow(2, n / 12), 0.7, 'triangle', 0.08, null, i * 0.11);
      });
    }

    bossRoar() {
      if (!this.ready || this.muted) return;
      this.tone(90, 0.9, 'sawtooth', 0.18, 38);
      this.noise(0.8, 0.16, 'lowpass', 500, 90, 0.8);
    }

    death() {
      this.tone(220, 1.2, 'sawtooth', 0.14, 40);
      this.tone(110, 1.4, 'sine', 0.12, 30, 0.1);
    }

    victory() {
      const notes = [0, 3, 7, 10, 12, 15, 19, 24];
      notes.forEach((n, i) => {
        this.tone(293.66 * Math.pow(2, n / 12), 0.9, 'triangle', 0.07, null, i * 0.13);
      });
    }

    combo(level) {
      this.tone(600 + level * 90, 0.07, 'sine', 0.05, 900 + level * 100);
    }
  }

  KNY.AudioManager = AudioManager;
})();
