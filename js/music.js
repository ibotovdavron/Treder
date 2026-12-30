// Musiqa: to'rtta o'zimizning ritm (kod bilan yaratiladi, birovning qo'shig'i emas) yoki foydalanuvchi fayli.
export const TRACKS = { zarb: ["Zarb", 142], tezlik: ["Tezlik", 172], tun: ["Tun", 104], sokin: ["Sokin", 84] };
const SR = 48000, hz = (n) => 440 * 2 ** ((n - 69) / 12);
let noiseBuf = null;
function noise(c) { if (noiseBuf) return noiseBuf; const b = new AudioBuffer({ length: SR, numberOfChannels: 1, sampleRate: SR }), d = b.getChannelData(0); for (let i = 0; i < SR; i++) d[i] = Math.random() * 2 - 1; return noiseBuf = b; }
function kit(c, out) {
  const env = (t, a, d, v) => { const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); g.connect(out); return g; };
  const nz = (t, d, v, type, f, q = .7) => { const s = c.createBufferSource(); s.buffer = noise(c); s.loop = true; const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; s.connect(b).connect(env(t, .001, d, v)); s.start(t, (t * 7.3) % .9); s.stop(t + d + .05); };
  return {
    kick(t, v = 1, f = 48) { const o = c.createOscillator(); o.frequency.setValueAtTime(f * 3.4, t); o.frequency.exponentialRampToValueAtTime(f, t + .09); o.connect(env(t, .002, .34, v)); o.start(t); o.stop(t + .45); },
    snare(t, v = .6) { nz(t, .17, v, "bandpass", 1900, .6); const o = c.createOscillator(); o.type = "triangle"; o.frequency.setValueAtTime(230, t); o.frequency.exponentialRampToValueAtTime(150, t + .1); o.connect(env(t, .001, .12, v * .7)); o.start(t); o.stop(t + .2); },
    hat(t, v = .2, d = .045) { nz(t, d, v, "highpass", 8200); },
    bass(t, n, d, v = .5, drive = 0) { const o = c.createOscillator(), f = c.createBiquadFilter(); o.type = drive ? "sawtooth" : "sine"; o.frequency.value = hz(n); f.type = "lowpass"; f.frequency.setValueAtTime(drive ? 700 : 900, t); f.frequency.exponentialRampToValueAtTime(130, t + d); o.connect(f).connect(env(t, .006, d, v)); o.start(t); o.stop(t + d + .1); },
    pad(t, ns, d, v = .08, type = "sawtooth", cut = 1400) { for (const n of ns) for (const de of [-6, 6]) { const o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(); o.type = type; o.frequency.value = hz(n); o.detune.value = de; f.type = "lowpass"; f.frequency.value = cut; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + Math.min(.25, d / 3)); g.gain.setValueAtTime(v, t + d * .75); g.gain.linearRampToValueAtTime(0.0001, t + d); o.connect(f).connect(g).connect(out); o.start(t); o.stop(t + d + .02); } },
    pluck(t, n, v = .16, type = "square") { const o = c.createOscillator(), f = c.createBiquadFilter(); o.type = type; o.frequency.value = hz(n); f.type = "lowpass"; f.frequency.setValueAtTime(3200, t); f.frequency.exponentialRampToValueAtTime(400, t + .2); o.connect(f).connect(env(t, .003, .22, v)); o.start(t); o.stop(t + .3); },
    rise(t0, t1, v = .22) { const s = c.createBufferSource(); s.buffer = noise(c); s.loop = true; const f = c.createBiquadFilter(), g = c.createGain(); f.type = "bandpass"; f.Q.value = 1.4; f.frequency.setValueAtTime(300, t0); f.frequency.exponentialRampToValueAtTime(6500, t1); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(v, t1); g.gain.linearRampToValueAtTime(0, t1 + .02); s.connect(f).connect(g).connect(out); s.start(t0); s.stop(t1 + .05); },
    impact(t, v = .8, big = false) { const o = c.createOscillator(); o.frequency.setValueAtTime(big ? 150 : 190, t); o.frequency.exponentialRampToValueAtTime(big ? 30 : 48, t + (big ? .6 : .25)); o.connect(env(t, .001, big ? .9 : .32, v)); o.start(t); o.stop(t + 1.1); nz(t, big ? .5 : .13, v * .55, "lowpass", big ? 1800 : 4200); nz(t, .05, v * .5, "highpass", 5000); },
  };
}
/** Bir trekni yozish: drop gacha tinch, keyin to'liq kuch. */
function compose(id, k, beat, dur, drop) {
  const n = Math.ceil(dur / beat), root = { zarb: 33, tezlik: 36, tun: 33, sokin: 38 }[id], chords = { zarb: [[0, 3, 7], [0, 3, 7], [-4, 0, 3], [-2, 2, 5]], tezlik: [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]], tun: [[0, 3, 7, 10], [-4, 0, 3, 7], [3, 7, 10, 14], [-2, 2, 5, 9]], sokin: [[0, 3, 7, 10], [5, 8, 12, 15], [-4, 0, 3, 7], [-2, 2, 5, 8]] }[id];
  if (drop > beat * 3) k.rise(Math.max(0, drop - beat * 4), drop);
  for (let b = 0; b < n; b++) { const t = b * beat, on = t >= drop - .01, bar = Math.floor((b - Math.round(drop / beat)) / 4), ch = chords[((bar % 4) + 4) % 4], q = ((b - Math.round(drop / beat)) % 4 + 4) % 4, end = t > dur - beat * 4;
    if (q === 0) k.pad(t, ch.map((x) => root + 24 + x), beat * 4, on ? .035 : .05, id === "sokin" ? "triangle" : "sawtooth", on ? 1900 : 700);
    if (end) { if (q === 0) k.kick(t, .8); continue; }
    if (id === "zarb") { if (on) { if (q === 0) { k.kick(t); k.bass(t, root + ch[0], beat * 1.6, .7); } if (q === 1) k.kick(t + beat / 2, .8); if (q === 2) { k.snare(t, .75); k.bass(t + beat / 2, root + ch[0], beat * .8, .55); } for (let h = 0; h < (q === 3 ? 4 : 2); h++) k.hat(t + h * beat / (q === 3 ? 4 : 2), .16); } k.pluck(t, root + 36 + ch[b % ch.length], .1); if (q === 3) k.pluck(t + beat / 2, root + 48 + ch[0], .08); }
    if (id === "tezlik") { if (on) { if (q === 0) k.kick(t); if (q === 1 || q === 3) k.snare(t, .7); if (q === 2) k.kick(t + beat / 2, .9); k.hat(t, .14); k.hat(t + beat / 2, .2); k.bass(t, root + ch[0], beat * .9, .32, 1); if (q % 2) k.bass(t + beat / 2, root + ch[0] + 12, beat * .4, .22, 1); } k.pluck(t, root + 36 + ch[b % 3], .1, "sawtooth"); k.pluck(t + beat / 2, root + 48 + ch[(b + 1) % 3], .06, "sawtooth"); }
    if (id === "tun") { if (on) { k.kick(t, .9); if (q % 2) k.snare(t, .5); k.hat(t + beat / 2, .2, .09); } for (let h = 0; h < 2; h++) k.bass(t + h * beat / 2, root + ch[0] + (h ? 12 : 0), beat * .45, on ? .3 : .16, 1); if (q === 0 || q === 3) k.pluck(t, root + 48 + ch[(b * 3) % ch.length], .11); }
    if (id === "sokin") { if (on) { if (q === 0) { k.kick(t, .85); } if (q === 1) k.kick(t + beat * .66, .5); if (q % 2) k.snare(t, .38); k.hat(t, .09); k.hat(t + beat * .66, .06); } if (q === 0) k.bass(t, root + ch[0], beat * 2.6, .45); k.pluck(t, root + 48 + ch[(b * 2 + q) % ch.length], .09, "triangle"); if (q === 2) k.pluck(t + beat * .66, root + 48 + ch[1], .07, "triangle"); }
  }
}
/** Foydalanuvchi musiqasidan ritm: tovush sakrashlarining takrorlanishi bo'yicha. */
export function beats(buf) {
  const d = buf.getChannelData(0), sr = buf.sampleRate, hop = Math.round(sr / 100), N = Math.min(Math.floor(d.length / hop), 100 * 240), e = new Float32Array(N); let lp = 0;
  for (let i = 0; i < N; i++) { let s = 0; for (let j = 0; j < hop; j += 2) { const x = d[i * hop + j]; lp += .06 * (x - lp); s += lp * lp * 6 + x * x; } e[i] = Math.log1p(s * 8); }
  const f = new Float32Array(N); for (let i = 1; i < N; i++) f[i] = Math.max(0, e[i] - e[i - 1]); let best = 0, lag = 50; for (let L = 33; L <= 86; L += .25) { let s = 0; for (let m = 1; m <= 4; m++) { for (let i = Math.ceil(L * m); i < N; i++) s += f[i] * f[Math.floor(i - L * m)] / m; } s *= Math.exp(-.5 * (Math.log2(L / 50) / .7) ** 2); if (s > best) { best = s; lag = L; } }
  // aniqlashtirish: butun qo'shiq bo'ylab eng kuchli panjara
  let bs = -1, bl = lag, bp = 0; for (let L = lag * .985; L <= lag * 1.015; L += lag * .0005) for (let p = 0; p < L; p += 1) { let s = 0; for (let x = p; x < N - 1; x += L) { const i = Math.round(x); s += f[i] + .5 * (f[i - 1] || 0) + .5 * f[i + 1]; } if (s > bs) { bs = s; bl = L; bp = p; } }
  const beat = bl / 100, first = bp / 100, E = []; for (let t = first; t + beat < N / 100; t += beat) { let s = 0; for (let i = Math.round(t * 100); i < (t + beat) * 100; i++) s += e[i]; E.push(s); } return { beat, first, energy: E };
}
/** Qo'shiqning eng kuchli "drop" joyini birinchi killga moslab, boshlanish nuqtasi. */
export function songStart(b, dropBeats, needBeats) { let best = -1e9, at = 0; const E = b.energy, m = (a, z) => { let s = 0, n = 0; for (let i = Math.max(0, a); i < Math.min(E.length, z); i++) { s += E[i]; n++; } return n ? s / n : 0; }; for (let i = dropBeats; i < E.length - Math.min(needBeats, E.length * .5); i++) { const s = m(i, i + 8) * 1.2 - m(i - 8, i) + (i === dropBeats ? .001 : 0); if (s > best) { best = s; at = i - dropBeats; } } return b.first + at * b.beat; }

/** Yakuniy ovoz. clips: [{t, dur, buf, off, rate, vol}] */
export async function mix({ dur, beat, drop, hits, track, song, clips = [], sfx = true, volume = .8 }) {
  const c = new OfflineAudioContext(2, Math.ceil(dur * SR), SR), master = c.createDynamicsCompressor(); master.threshold.value = -9; master.ratio.value = 8; master.attack.value = .002; master.release.value = .12; const end = c.createGain(); end.gain.setValueAtTime(.86, Math.max(0, dur - 1)); end.gain.linearRampToValueAtTime(0, dur); master.connect(end).connect(c.destination);
  const m = c.createGain(); m.gain.value = volume; m.connect(master); if (song) { const s = c.createBufferSource(); s.buffer = song.buf; s.connect(m); s.start(0, song.start); } else if (track && TRACKS[track]) compose(track, kit(c, m), beat, dur, drop);
  if (song || track) for (const h of hits) { m.gain.setValueAtTime(volume * .55, h.t); m.gain.linearRampToValueAtTime(volume, h.t + .22); }
  if (sfx) { const k = kit(c, master); for (const h of hits) k.impact(h.t, h.last ? .85 : .6, h.last && h.n > 1); }
  for (const x of clips) { const s = c.createBufferSource(), g = c.createGain(); s.buffer = x.buf; s.playbackRate.value = x.rate; g.gain.value = x.vol; s.connect(g).connect(master); s.start(x.t, Math.max(0, x.off), x.dur * x.rate); }
  return c.startRendering();
}
