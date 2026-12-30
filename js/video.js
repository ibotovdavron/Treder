// Video o'qish, killarni videodan topish va MP4 yig'ish. Hammasi brauzerda.
import { renderer, timeline, captions, need, FORMATS } from "./montage.js";
import { mix, songStart, TRACKS } from "./music.js";
let mb = null; export const lib = async () => mb ||= await import("../vendor/mediabunny.min.mjs");

/** Foydalanuvchi videosi. */
export async function openClip(file) {
  const M = await lib(), input = new M.Input({ source: new M.BlobSource(file), formats: M.ALL_FORMATS });
  let v; try { v = await input.getPrimaryVideoTrack(); } catch (e) { throw "clip_format"; } if (!v) throw "clip_format"; if (!(await v.canDecode())) throw "clip_codec";
  const a = await input.getPrimaryAudioTrack().catch(() => null), dur = await input.computeDuration();
  return { file, name: file.name, input, v, a: a && (await a.canDecode()) ? a : null, dur, w: v.displayWidth, h: v.displayHeight };
}
const sink = async (clip, max) => { const M = await lib(), k = Math.min(1, max / Math.min(clip.w, clip.h)); return new M.CanvasSink(clip.v, { width: Math.round(clip.w * k / 2) * 2, height: Math.round(clip.h * k / 2) * 2, fit: "fill", poolSize: 3 }); };
/** Montaj uchun kadrlarni ketma-ket beradi. */
export function pump(tl, fps, max) {
  let part = null, gen = null, last = null;
  return { async frame(t) { const n = need(tl, t); if (!n) { part = null; return null; } if (n.part !== part) { await gen?.return?.(); part = n.part; const ts = []; for (let i = 0; t + i / fps < part.t1 - 1e-6; i++) ts.push(Math.min(need(tl, t + i / fps).s, n.clip.dur - .05)); gen = (await sink(n.clip, max)).canvasesAtTimestamps(ts); last = null; } const r = await gen.next(); if (r.value) last = r.value.canvas; return last; }, async close() { await gen?.return?.(); } };
}
async function audioOf(clip, a, b) {
  const M = await lib(), s = new M.AudioBufferSink(clip.a), L = []; let sr = 48000, ch = 1; for await (const { buffer, timestamp } of s.buffers(a, b)) { L.push([buffer, timestamp]); sr = buffer.sampleRate; ch = Math.min(2, buffer.numberOfChannels); } if (!L.length) return null;
  const out = new AudioBuffer({ length: Math.max(1, Math.ceil((b - a) * sr)), numberOfChannels: ch, sampleRate: sr }); for (const [x, t] of L) for (let c = 0; c < ch; c++) { let d = x.getChannelData(c), off = Math.round((t - a) * sr); if (off < 0) { d = d.subarray(-off); off = 0; } if (off < out.length) out.copyToChannel(d.subarray(0, out.length - off), c, off); } return out;
}

/** Montaj loyihasi: vaqt chizig'i va ovoz tayyorlanadi. */
export async function prepare(p) {
  const song = p.song, beatRaw = song ? song.info.beat : p.track ? 60 / TRACKS[p.track][1] : 60 / 110, beat = beatRaw, tl = timeline(p.items, p.tpl, beat, p), cap = captions(p.items, p), clips = [];
  if (p.clipVolume > 0) for (const s of tl.parts) if (s.kind === "seg" && s.item.type === "video" && s.item.clip.a) for (const q of s.P) { const rate = (q.s1 - q.s0) / (q.o1 - q.o0); if (rate < .12) continue; const buf = await audioOf(s.item.clip, q.s0, q.s1).catch(() => null); if (buf) clips.push({ t: s.t0 + q.o0, dur: q.o1 - q.o0, buf, off: 0, rate, vol: p.clipVolume }); }
  const audio = await mix({ dur: tl.dur, beat, drop: tl.drop, hits: tl.hits, track: song ? null : p.track, song: song && { buf: song.buf, start: songStart(song.info, Math.round(tl.drop / beat), Math.ceil((tl.dur - tl.drop) / beat)) }, clips, sfx: p.sfx });
  return { ...p, tl, audio, info: { ...cap, fit: p.fit } };
}
export async function exportVideo(p, { size = 1080, fps = 30, onProgress = () => {}, signal } = {}) {
  const M = await lib(), [, w0, h0] = FORMATS[p.format], W = Math.round(w0 * size / 1080 / 2) * 2, H = Math.round(h0 * size / 1080 / 2) * 2, R = renderer(W, H, p.tpl, p.tl, p.info), bitrate = Math.round(W * H * fps * .15);
  const vc = await M.getFirstEncodableVideoCodec(["avc", "hevc", "vp9", "av1"], { width: W, height: H, bitrate }); if (!vc) throw "no_encoder";
  if (!(await M.canEncodeAudio("aac", { numberOfChannels: 2, sampleRate: 48000, bitrate: 160000 }))) { const x = await import("../vendor/aac-encoder.min.mjs"); x.registerAacEncoder(); }
  const out = new M.Output({ format: new M.Mp4OutputFormat({ fastStart: "in-memory" }), target: new M.BufferTarget() }), vs = new M.CanvasSource(R.canvas, { codec: vc, bitrate, keyFrameInterval: 2 }), as = new M.AudioBufferSource({ codec: "aac", bitrate: 160000 });
  out.addVideoTrack(vs, { frameRate: fps }); out.addAudioTrack(as); await out.start(); const F = pump(p.tl, fps, Math.min(size, 1080)), N = Math.round(p.tl.dur * fps), aud = as.add(p.audio);
  let lock = null; try { lock = await navigator.wakeLock?.request("screen"); } catch (e) { /* ixtiyoriy */ }
  try { for (let i = 0; i < N; i++) { if (signal?.aborted) { await out.cancel(); throw "canceled"; } const t = (i + .001) / fps; R.frame(t, await F.frame(t)); await vs.add(i / fps, 1 / fps); if (i % 5 === 0) { onProgress(i / N); await new Promise((r) => setTimeout(r)); } } await aud; await out.finalize(); }
  finally { await F.close(); lock?.release?.(); }
  onProgress(1); return { blob: new Blob([out.target.buffer], { type: "video/mp4" }), codec: vc, W, H, frames: N };
}

/** CS2 yozuvida o'zingizning killaringiz o'ng yuqorida qizil ramkada chiqadi. Kadrdagi shunday ramkalar soni. */
export function redBoxes(img, w, h) {
  const d = img, need = Math.round(w * .13), rows = []; for (let y = 0; y < h; y++) { let run = 0, gap = 0, best = 0; for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, r = d[i], g = d[i + 1], b = d[i + 2]; if (r > 110 && r > g * 2.3 && r > b * 2.3) { run += gap + 1; gap = 0; best = Math.max(best, run); } else if (++gap > 3) { run = 0; gap = 0; } } rows.push(best >= need); }
  const L = []; for (let y = 0; y < h; y++) if (rows[y] && !rows[y - 1]) L.push(y); let n = 0; for (let i = 0; i + 1 < L.length; i++) { const q = (L[i + 1] - L[i]) / h; if (q > .05 && q < .2) { n++; i++; } } return n;
}
export async function findKills(clip, onProgress = () => {}, signal) {
  const M = await lib(), fps = 5, s = new M.CanvasSink(clip.v, { width: Math.min(1280, clip.w), height: Math.round(Math.min(1280, clip.w) * clip.h / clip.w), fit: "fill", poolSize: 1 }), ts = []; for (let t = 0; t < clip.dur - .05; t += 1 / fps) ts.push(t);
  const W = Math.min(1280, clip.w), H = W * clip.h / clip.w, rw = Math.round(W * .36), rh = Math.round(H * .34), c = new OffscreenCanvas(rw, rh), x = c.getContext("2d", { willReadFrequently: true }), hits = []; let i = 0, recent = [];
  for await (const r of s.canvasesAtTimestamps(ts)) { if (signal?.aborted) throw "canceled"; const t = ts[i++]; if (r) { x.drawImage(r.canvas, W - rw, 0, rw, rh, 0, 0, rw, rh); const n = redBoxes(x.getImageData(0, 0, rw, rh).data, rw, rh); recent.push(n); if (recent.length > 4) recent.shift(); const steady = recent.length > 1 ? Math.min(recent[recent.length - 1], recent[recent.length - 2]) : 0, before = recent.length > 2 ? Math.max(...recent.slice(0, -2)) : 0; if (steady > before && recent.length > 2) for (let j = before; j < steady; j++) hits.push(Math.max(0, t - 1.5 / fps + (j - before) * .15)); } if (i % 10 === 0) { onProgress(i / ts.length); await new Promise((q) => setTimeout(q)); } }
  return hits;
}
/** Boshqa o'yinlar uchun: ovozning eng keskin portlashlari. Taxminiy. */
export async function loudPeaks(clip, max = 8) {
  if (!clip.a) return []; const M = await lib(), s = new M.AudioBufferSink(clip.a), E = []; for await (const { buffer, timestamp } of s.buffers()) { const d = buffer.getChannelData(0), hop = Math.round(buffer.sampleRate / 20); for (let i = 0; i < d.length; i += hop) { let q = 0, n = 0; for (let j = i; j < Math.min(d.length, i + hop); j += 4) { q += d[j] * d[j]; n++; } const k = Math.floor((timestamp + i / buffer.sampleRate) * 20); E[k] = Math.max(E[k] || 0, Math.sqrt(q / n)); } }
  const P = []; for (let i = 4; i < E.length; i++) { const b = ((E[i - 1] || 0) + (E[i - 2] || 0) + (E[i - 3] || 0) + (E[i - 4] || 0)) / 4, v = (E[i] || 0) - b; P.push([v, i / 20]); } P.sort((a, b) => b[0] - a[0]); const top = P[0]?.[0] || 0, out = []; for (const [v, t] of P) { if (v < top * .45 || v < .03 || out.length >= max) break; if (out.every((x) => Math.abs(x - t) > 1.2)) out.push(t); } return out.sort((a, b) => a - b);
}
/** Yaqin killar bitta moment, uzoqlari alohida. */
export function split(clip, hits, title) { const G = []; for (const h of hits) { const g = G[G.length - 1]; if (g && h - g[g.length - 1] < 8) g.push(h); else G.push([h]); } return G.map((g) => ({ type: "video", clip, in: Math.max(0, g[0] - 2), out: Math.min(clip.dur, g[g.length - 1] + 1.6), hits: g, title: title || (g.length > 1 ? `${g.length} ta kill` : "") })); }
