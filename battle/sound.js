// 모든 소리는 그 자리에서 만들어 냅니다.
const Sound = (() => {
  let ctx, out, noise, on = true, beat = 0, timer = 0, heat = 0, next = 0;
  try { on = localStorage.getItem('rb-sound') !== '0'; } catch {}
  function wake() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    ctx = new A(); const press = ctx.createDynamicsCompressor(); out = ctx.createGain(); out.gain.value = on ? .5 : 0; out.connect(press).connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    next = ctx.currentTime + .1; timer = setInterval(music, 60);
  }
  function tone(type, f1, f2, len, vol, at = ctx.currentTime) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f1, at); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), at + len); g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.001, at + len); o.connect(g).connect(out); o.start(at); o.stop(at + len); }
  function hiss(freq, q, len, vol, at = ctx.currentTime, type = 'bandpass') { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.001, at + len); s.connect(f).connect(g).connect(out); s.start(at, Math.random() * .5); s.stop(at + len); }
  // 손북과 방울, 낮은 현 소리로 된 여덟 박 가락. 싸움이 거세지면 악기가 늘어납니다.
  const BASS = [110, 0, 110, 130.8, 0, 146.8, 130.8, 98], LEAD = [440, 0, 523, 587, 0, 659, 587, 0, 523, 0, 440, 392, 0, 440, 0, 0];
  function music() { if (!on || ctx.state !== 'running') { next = ctx.currentTime + .1; return; } while (next < ctx.currentTime + .15) { const b = beat % 16, v = .3 + heat * .5; if (heat > 0) { if (b % 4 === 0 || (heat > .5 && b % 8 === 6)) tone('sine', 150, 48, .22, .5 * v, next); if (b % 2) hiss(6500, 1.2, .06, .13 * v, next); if (b % 8 === 4) hiss(1700, .8, .14, .22 * v, next); } const f = BASS[b >> 1]; if (f && !(b & 1)) tone('triangle', f, f * .99, .26, .17, next); if (heat > .35 || beat % 64 < 16) { const l = LEAD[b]; if (l) tone('square', l / (beat % 32 < 16 ? 1 : 1.3348), l / (beat % 32 < 16 ? 1 : 1.3348), .1, .022 + heat * .02, next); } beat++; next += .142; } }
  const play = {
    shoot() { tone('square', 760, 210, .08, .07); }, hit() { tone('triangle', 340, 170, .06, .14); }, block() { tone('square', 1700, 1500, .05, .07); hiss(4200, 6, .08, .12); },
    kill() { hiss(900, .7, .25, .4); tone('sawtooth', 240, 45, .25, .16); }, hurt() { tone('sawtooth', 210, 60, .3, .3); hiss(500, .8, .2, .3); },
    dash() { hiss(1400, .8, .28, .4); tone('sawtooth', 130, 420, .2, .1); }, bite() { hiss(2600, 2, .08, .4); tone('square', 180, 70, .1, .2); },
    rattle() { for (let i = 0; i < 16; i++) hiss(5200 + (i % 3) * 700, 2.5, .045, .42, ctx.currentTime + i * .034); tone('sine', 90, 35, .7, .5); },
    coil() { tone('sawtooth', 70, 300, .16, .3); tone('sine', 120, 30, .7, .8, ctx.currentTime + .1); hiss(700, .5, .5, .6, ctx.currentTime + .1); }, pick() { tone('sine', 700, 1050, .09, .16); tone('sine', 1050, 1400, .1, .13, ctx.currentTime + .07); },
    foe() { tone('sawtooth', 300, 520, .12, .06); }, burst() { tone('sawtooth', 500, 90, .4, .2); hiss(1000, .6, .3, .3); }, wave() { [330, 440, 660].forEach((f, i) => tone('triangle', f, f, .22, .2, ctx.currentTime + i * .11)); },
    boss() { [110, 104, 98, 73].forEach((f, i) => tone('sawtooth', f, f * .97, .5, .25, ctx.currentTime + i * .24)); }, clear() { [440, 523, 659, 880].forEach((f, i) => tone('triangle', f, f, .25, .2, ctx.currentTime + i * .1)); },
    over() { [330, 294, 247, 165].forEach((f, i) => tone('triangle', f, f * .97, .4, .25, ctx.currentTime + i * .2)); }, won() { [440, 554, 659, 880, 1108].forEach((f, i) => tone('triangle', f, f, .5, .2, ctx.currentTime + i * .13)); }, click() { tone('triangle', 520, 700, .06, .12); },
  };
  const last = {};
  return { wake, heat(v) { heat = v; }, get on() { return on; }, flip() { on = !on; if (out) out.gain.value = on ? .5 : 0; try { localStorage.setItem('rb-sound', on ? '1' : '0'); } catch {} return on; },
    play(name) { if (!ctx || !on || ctx.state !== 'running') return; const t = ctx.currentTime; if (last[name] && t - last[name] < .035) return; last[name] = t; play[name](); } };
})();
