/* Engine audio: real recordings (rev one-shot, high-rpm loop, idle loop) layered with a small
   Web Audio synth for continuous pitch while the Rev button is held. Nothing plays until the
   user presses Rev (a user gesture). Hatch Dev demo. */
export class EngineAudio {
  constructor() { this.ctx = null; this.buffers = {}; this.muted = false; this.rpm = 0; this.cur = null; this.listeners = new Set(); }
  ensure() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = this.ctx = new AC();
    this.master = c.createGain(); this.master.gain.value = this.muted ? 0 : 0.9;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.18;
    this.master.connect(comp).connect(c.destination);
    const n = c.sampleRate * 1.2, nb = c.createBuffer(1, n, c.sampleRate), d = nb.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; this.noise = nb;
    this.shaper = (k) => { const s = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; s[i] = Math.tanh(x * k); } return s; };
  }
  setMuted(m) { this.muted = m; if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.9, this.ctx.currentTime, 0.05); }
  async load(id) {
    if (this.buffers[id]) return this.buffers[id];
    const p = (async () => {
      const get = async (k) => { const r = await fetch(`audio/${id}-${k}.mp3`); const a = await r.arrayBuffer(); return await this.ctx.decodeAudioData(a); };
      const [rev, high, idle] = await Promise.all([get('rev'), get('high'), get('idle')]);
      return { rev, high, idle };
    })();
    this.buffers[id] = p; return p;
  }
  /* car: {sound:{id}, engine:{cyl,idle,red}} */
  async press(car) {
    this.ensure(); if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime;
    if (this.cur && this.cur.car !== car) this.stopAll();
    const b = await this.load(car.sound.id).catch(() => null);
    const S = this.cur && this.cur.car === car ? this.cur : (this.cur = { car, b });
    S.b = b; S.held = true; S.pressT = c.currentTime; S.red = car.engine.red; S.idleRpm = car.engine.idle;
    // one-shot real rev blip
    if (b) {
      const src = c.createBufferSource(); src.buffer = b.rev; const g = c.createGain(); g.gain.value = 1.0;
      src.connect(g).connect(this.master); src.start(); S.oneShot = { src, g };
      this.startIdle(S);
    }
    // synth layer
    if (!S.syn) {
      const o1 = c.createOscillator(), o2 = c.createOscillator(), ws = c.createWaveShaper(), lp = c.createBiquadFilter(), g = c.createGain();
      o1.type = 'sawtooth'; o2.type = 'square'; ws.curve = this.shaper(3); lp.type = 'lowpass'; lp.Q.value = 2.5; g.gain.value = 0;
      const n = c.createBufferSource(); n.buffer = this.noise; n.loop = true; const nf = c.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 1400; nf.Q.value = 0.8; const ng = c.createGain(); ng.gain.value = 0;
      o1.connect(ws); o2.connect(ws); ws.connect(lp).connect(g).connect(this.master); n.connect(nf).connect(ng).connect(this.master);
      o1.start(); o2.start(); n.start(); S.syn = { o1, o2, lp, g, ng };
    }
    this.hold(S);
  }
  startIdle(S) {
    const c = this.ctx;
    if (!S.idle && S.b) { const s = c.createBufferSource(); s.buffer = S.b.idle; s.loop = true; const g = c.createGain(); g.gain.value = 0; s.connect(g).connect(this.master); s.start(); S.idle = { s, g }; }
    if (S.idle) S.idle.g.gain.setTargetAtTime(0.32, c.currentTime, 0.4);
    clearTimeout(S.idleTimer); S.idleTimer = setTimeout(() => this.fadeIdle(S), 9000);
  }
  fadeIdle(S) { if (!S.idle || !this.ctx) return; const t = this.ctx.currentTime; S.idle.g.gain.setTargetAtTime(0, t, 0.6); const i = S.idle; S.idle = null; setTimeout(() => { try { i.s.stop(); } catch (e) {} }, 3000); }
  hold(S) {
    const c = this.ctx;
    // after the blip (~0.55 s), crossfade to a looped high-rpm segment that pitches up while held
    clearTimeout(S.loopTimer);
    S.loopTimer = setTimeout(() => {
      if (!S.held || !S.b) return;
      const s = c.createBufferSource(); s.buffer = S.b.high; s.loop = true; s.loopStart = 0.05; s.loopEnd = S.b.high.duration - 0.05;
      const g = c.createGain(); g.gain.value = 0; s.playbackRate.value = 0.92; s.connect(g).connect(this.master); s.start();
      g.gain.setTargetAtTime(0.85, c.currentTime, 0.12); S.loop = { s, g };
      if (S.oneShot) S.oneShot.g.gain.setTargetAtTime(0, c.currentTime, 0.15);
    }, 520);
  }
  release(car) {
    const S = this.cur; if (!S || S.car !== car || !S.held) return; S.held = false;
    const c = this.ctx, t = c.currentTime;
    clearTimeout(S.loopTimer);
    if (S.loop) { const L = S.loop; L.g.gain.setTargetAtTime(0, t, 0.12); L.s.playbackRate.setTargetAtTime(0.7, t, 0.25); setTimeout(() => { try { L.s.stop(); } catch (e) {} }, 1200); S.loop = null;
      // tail: the falling part of the real rev clip
      if (S.b) { const src = c.createBufferSource(); src.buffer = S.b.rev; const g = c.createGain(); g.gain.value = 0.9; src.connect(g).connect(this.master); const off = Math.min(S.b.rev.duration - 1.2, 1.0); src.start(t, off); }
      this.pops(5);
    }
    this.startIdle(S);
  }
  pops(n) {
    const c = this.ctx; if (!c) return; let t = c.currentTime + 0.15;
    for (let i = 0; i < n; i++) {
      t += 0.05 + Math.random() * 0.13;
      const s = c.createBufferSource(); s.buffer = this.noise; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 500 + Math.random() * 700; f.Q.value = 1.2;
      const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5 + Math.random() * 0.4, t + 0.004); g.gain.exponentialRampToValueAtTime(0.001, t + 0.07 + Math.random() * 0.05);
      s.connect(f).connect(g).connect(this.master); s.start(t, Math.random() * 0.8, 0.15);
      this.emit('pop', t - c.currentTime);
    }
  }
  stopAll() {
    const S = this.cur; if (!S) return; const c = this.ctx, t = c.currentTime;
    [S.loop, S.oneShot].forEach(x => { if (x) { x.g.gain.setTargetAtTime(0, t, 0.08); setTimeout(() => { try { x.src ? x.src.stop() : x.s.stop(); } catch (e) {} }, 600); } });
    if (S.syn) { S.syn.g.gain.setTargetAtTime(0, t, 0.05); const y = S.syn; setTimeout(() => { try { y.o1.stop(); y.o2.stop(); } catch (e) {} }, 400); }
    this.fadeIdle(S); clearTimeout(S.idleTimer); this.cur = null;
  }
  on(f) { this.listeners.add(f); }
  emit(type, v) { this.listeners.forEach(f => f(type, v)); }
  /* called every frame: integrates rpm and drives synth + loop pitch. returns rpm norm 0..1 */
  tick(dt) {
    const S = this.cur; if (!S) { this.rpm += (0 - this.rpm) * Math.min(1, dt * 3); return this.rpm; }
    const held = S.held, since = this.ctx ? this.ctx.currentTime - S.pressT : 9;
    let target;
    if (held) target = since < 0.35 ? 0.75 : Math.min(1, 0.62 + (since - 0.35) * 0.22);
    else target = 0.08;
    const k = held ? 6 : 2.6; this.rpm += (target - this.rpm) * Math.min(1, dt * k);
    const r = this.rpm; const rpmAbs = S.idleRpm + (S.red - S.idleRpm) * r;
    if (S.syn && this.ctx) {
      const t = this.ctx.currentTime, cyl = S.car.engine.cyl;
      const fire = rpmAbs / 60 * cyl / 2;
      S.syn.o1.frequency.setTargetAtTime(fire * 0.5, t, 0.03); S.syn.o2.frequency.setTargetAtTime(fire * 0.25, t, 0.03);
      S.syn.lp.frequency.setTargetAtTime(300 + r * 2600, t, 0.05);
      S.syn.g.gain.setTargetAtTime(held ? 0.05 + r * 0.07 : 0.0, t, 0.08);
      S.syn.ng.gain.setTargetAtTime(held ? r * 0.035 : 0, t, 0.1);
    }
    if (S.loop && this.ctx) S.loop.s.playbackRate.setTargetAtTime(0.92 + Math.max(0, r - 0.6) * 0.75, this.ctx.currentTime, 0.08);
    return r;
  }
}
