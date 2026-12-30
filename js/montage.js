// Montaj: momentlarni musiqa ritmiga joylash va shablon bo'yicha chizish.
import { TICK, weaponName, score } from "./analyze.js";
import { BOARD, drawScene, follow, canvas } from "./scene.js";

const F = { osw: "'Oswald'", play: "'Playfair Display'", vt: "'VT323'", rub: "'Rubik Mono One'" };
// slow: killdan keyingi sekinlashish tezligi; punch: yaqinlashish; shake/flash/rgb: 0..1
export const TEMPLATES = [
  { id: "doska", name: "Doska", desc: "Bo'r chiziqlari, tinch va aniq", track: "tun", th: BOARD, font: F.osw, slow: .55, punch: .1, shake: .25, flash: .1, trans: "wipe", accent: "#f1f4ea" },
  { id: "zarba", name: "Zarba", desc: "Har killda kuchli silkinish", track: "zarb", th: { ...BOARD, bg: "#17191f", floor: "#2b2f3a", edge: "#8d95a8", me: "#fff", hit: "#ff3d3d" }, font: F.osw, slow: .3, punch: .3, shake: 1, flash: .55, vig: .5, trans: "zoom", accent: "#ff3d3d" },
  { id: "neon", name: "Neon", desc: "Yorqin chiziqlar, tungi shahar", track: "tezlik", th: { ...BOARD, bg: "#0a0620", floor: "#170d3b", edge: "#ff4fd8", grid: "#5b3cff30", t: "#ffd23f", ct: "#35e0ff", hit: "#ff4fd8", smoke: "#8a7dd6" }, font: F.rub, slow: .45, punch: .2, shake: .5, flash: .25, rgb: .5, glow: 1, trans: "flash", accent: "#35e0ff" },
  { id: "kino", name: "Kino", desc: "Qora chetlar, uzun sekinlashish", track: "sokin", th: { ...BOARD, bg: "#0f1a1f", floor: "#1f3138", edge: "#d9b98a", grid: "", t: "#e8a35c", ct: "#8fc3cc", hit: "#e8a35c" }, font: F.play, slow: .22, punch: .14, shake: .12, flash: .12, bars: .11, vig: .65, grain: .5, grade: ["#d98a3d", "soft-light", .28], trans: "fade", accent: "#e8c79a" },
  { id: "glitch", name: "Glitch", desc: "Buzilgan signal, keskin kesimlar", track: "zarb", th: { ...BOARD, bg: "#101312", floor: "#232a28", edge: "#c9ffe5", hit: "#ff2e63", ct: "#5ad1ff", t: "#ffe45c" }, font: F.rub, slow: .4, punch: .18, shake: .7, flash: .3, rgb: 1, scan: .35, tear: 1, trans: "glitch", accent: "#c9ffe5" },
  { id: "vhs", name: "VHS", desc: "Eski kasseta, 90-yillar", track: "tun", th: { ...BOARD, bg: "#1b1a2a", floor: "#2f2d47", edge: "#e6d8c3", t: "#ffb35c", ct: "#8ab6ff", hit: "#ff5c7a" }, font: F.vt, slow: .5, punch: .08, shake: .2, flash: .1, rgb: .45, scan: .8, grain: .8, grade: ["#c04d8a", "soft-light", .3], stamp: 1, trans: "tear", accent: "#fff3d6" },
  { id: "komiks", name: "Komiks", desc: "Qalin harflar, sariq portlashlar", track: "tezlik", th: { ...BOARD, bg: "#ffd43b", floor: "#fff7dc", edge: "#16120a", grid: "#16120a14", t: "#e8590c", ct: "#1c7ed6", me: "#16120a", hit: "#e03131", text: "#16120a", dim: "#7a6a3a", smoke: "#c9c2ae" }, font: F.rub, slow: .4, punch: .24, shake: .6, flash: 0, burst: 1, dots: 1, trans: "wipe", accent: "#e03131" },
  { id: "oltin", name: "Oltin", desc: "Qora va tilla, tantanali", track: "sokin", th: { ...BOARD, bg: "#14110a", floor: "#2b2416", edge: "#d6ae4e", grid: "", t: "#ffd97a", ct: "#c9d3e0", me: "#fff6db", hit: "#ffd97a", smoke: "#a89c80" }, font: F.play, slow: .3, punch: .16, shake: .2, flash: .3, vig: .5, trans: "flash", accent: "#ffd97a" },
  { id: "muz", name: "Muz", desc: "Och ko'k, sovuq va toza", track: "tun", th: { ...BOARD, bg: "#dcebf3", floor: "#ffffff", edge: "#2b5876", grid: "#2b587614", t: "#e07a1f", ct: "#1f78b4", me: "#12303f", hit: "#d62839", text: "#12303f", dim: "#5b7b8c", smoke: "#a9bcc7" }, font: F.osw, slow: .32, punch: .16, shake: .35, flash: 0, trans: "wipe", accent: "#12303f", light: "#ffffff" },
  { id: "qora", name: "Qora-oq", desc: "Rangsiz, faqat zarba qizil", track: "zarb", th: { ...BOARD, bg: "#0c0c0c", floor: "#242424", edge: "#f2f2f2", grid: "", t: "#ffffff", ct: "#8f8f8f", hit: "#ff1f1f", smoke: "#c4c4c4", fire: "#dddddd" }, font: F.rub, slow: .28, punch: .28, shake: .9, flash: .7, grain: .5, vig: .4, trans: "zoom", accent: "#ffffff" },
  { id: "arkada", name: "Arkada", desc: "O'yin avtomati, piksel harflar", track: "tezlik", th: { ...BOARD, bg: "#0b1026", floor: "#1b2554", edge: "#3df58b", grid: "#3df58b1c", t: "#ffe14d", ct: "#4dc9ff", hit: "#ff4d6d", smoke: "#93a0d8" }, font: F.vt, slow: .45, punch: .2, shake: .6, flash: .3, scan: .5, burst: 1, trans: "glitch", accent: "#3df58b" },
  { id: "quyosh", name: "Quyosh", desc: "Botayotgan quyosh, iliq ranglar", track: "sokin", th: { ...BOARD, bg: "#3a1436", floor: "#5c2447", edge: "#ffb36b", grid: "", t: "#ffd66b", ct: "#8fd3ff", hit: "#ff6b6b", smoke: "#d9b3c2" }, font: F.osw, slow: .26, punch: .14, shake: .2, flash: .25, vig: .4, grade: ["#ff8a3d", "soft-light", .35], trans: "fade", accent: "#ffd66b" },
];
export const template = (id) => TEMPLATES.find((t) => t.id === id) || TEMPLATES[0];
export const FORMATS = { v: ["9:16", 1080, 1920], h: ["16:9", 1920, 1080], s: ["1:1", 1080, 1080] };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ease = (x) => 1 - (1 - clamp(x, 0, 1)) ** 3, rnd = (n) => { const s = Math.sin(n * 91.7) * 43758.5453; return s - Math.floor(s); };

/** Manba vaqtini musiqaga moslash: har kill aniq zarbga tushadi. Vaqtlar soniyada. */
export function warp(hits, lo, hi, beat, slow = .4) {
  const P = []; let o = 0; const put = (s0, s1, beats) => { const D = beats * beat; P.push({ o0: o, o1: o + D, s0, s1 }); o += D; };
  const after = (s0, s1, beats) => { const D = beats * beat, d = Math.min(D * .5, .6), c = d * slow; if (slow < .95 && s1 - s0 > c * 1.6 && (s1 - s0 - c) / (D - d) < 3) { P.push({ o0: o, o1: o + d, s0, s1: s0 + c }, { o0: o + d, o1: o + D, s0: s0 + c, s1 }); o += D; } else put(s0, s1, beats); };
  const Q = (x, min = 1) => Math.max(min, Math.round(x / beat));
  if (!hits.length) { const L = Math.min(hi - lo, 8), n = Math.max(2, Math.floor(L / beat)); put(lo, lo + n * beat <= hi ? lo + n * beat : hi, n); return { P, hits: [], dur: o }; }
  const s0 = Math.max(lo, hits[0] - 1.7), H = []; if (hits[0] - s0 > .05) put(s0, hits[0], Q(hits[0] - s0));
  hits.forEach((h, i) => { H.push(o); const nx = hits[i + 1];
    if (nx === undefined) { const e = Math.min(hi, h + 1.3); if (e - h > .05) after(h, e, Q(e - h + .5, 2)); return; }
    const gap = nx - h; if (gap > 3.2) { after(h, h + .8, Q(1.1)); put(nx - 1.3, nx, Q(1.2)); }
    else if (gap < beat * .75) put(h, nx, Math.max(.5, Math.round(gap / beat * 2) / 2)); else after(h, nx, Q(gap * 1.15)); });
  return { P, hits: H, dur: o };
}
const srcAt = (P, o) => { for (const p of P) if (o < p.o1) return p.s0 + (p.s1 - p.s0) * clamp((o - p.o0) / (p.o1 - p.o0), 0, 1); const l = P[P.length - 1]; return l.s1; };

/** items: [{type:"demo", g, m} | {type:"video", clip, in, out, hits, title}] */
export function timeline(items, tpl, beat, o = {}) {
  const parts = []; let t = 0; if (o.intro !== false) { const n = Math.max(3, Math.round(2.2 / beat)); parts.push({ kind: "intro", t0: 0, t1: n * beat }); t = n * beat; }
  for (const it of items) {
    let w; if (it.type === "demo") { const r = it.g.rounds[it.m.round - 1]; w = warp(it.m.kills.map((k) => k.t / TICK), r.start / TICK, r.stop / TICK, beat, tpl.slow); } else w = warp(it.hits.filter((h) => h > it.in && h < it.out), it.in, it.out, beat, tpl.slow);
    parts.push({ kind: "seg", item: it, P: w.P, hits: w.hits, t0: t, t1: t + w.dur, n: parts.length }); t += w.dur;
  }
  if (o.outro !== false) { const n = Math.max(3, Math.round(2.4 / beat)); parts.push({ kind: "outro", t0: t, t1: t + n * beat }); t += n * beat; }
  const hits = parts.flatMap((p) => p.kind === "seg" ? p.hits.map((h, i) => ({ t: p.t0 + h, last: i === p.hits.length - 1, n: i + 1 })) : []);
  return { parts, dur: t, hits, beat, drop: hits[0]?.t ?? parts.find((p) => p.kind === "seg")?.t0 ?? 0 };
}
/** Video kliplar uchun: t paytda qaysi klipning qaysi soniyasi kerak. */
export function need(tl, t) { const p = partAt(tl, t); return p?.kind === "seg" && p.item.type === "video" ? { clip: p.item.clip, s: srcAt(p.P, t - p.t0), part: p } : null; }
const partAt = (tl, t) => tl.parts.find((p) => t < p.t1) || tl.parts[tl.parts.length - 1];

let grainTile = null;
function grain() { if (grainTile) return grainTile; const c = canvas(256, 256), x = c.getContext("2d"), d = x.createImageData(256, 256); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 40; } x.putImageData(d, 0, 0); return grainTile = c; }
function fit(ctx, s, px, max, font, weight = 700) { ctx.font = `${weight} ${px}px ${font}, system-ui, sans-serif`; const w = ctx.measureText(s).width; if (w > max) { px *= max / w; ctx.font = `${weight} ${px}px ${font}, system-ui, sans-serif`; } return px; }

/** Renderer: o'lcham va shablon uchun bir marta yaratiladi. frame(t) tuvalga bitta kadr chizadi. */
export function renderer(W, H, tpl, tl, info) {
  const out = canvas(W, H), A = out.getContext("2d", { alpha: false }), base = canvas(W, H), B = base.getContext("2d", { alpha: false }), U = Math.min(W, H) / 1080, th = tpl.th, tall = H > W, light = tpl.light || (tpl.id === "komiks" ? "#fff7dc" : "");
  const text = (c, s, x, y, px, col, o = {}) => { c.textAlign = o.align || "left"; c.textBaseline = "alphabetic"; px = fit(c, s, px, o.max || W * .86, tpl.font, o.weight || 700); if (tpl.glow && o.glow !== 0) { c.shadowColor = col; c.shadowBlur = px * .35; } else if (!light) { c.shadowColor = "#000a"; c.shadowBlur = px * .18; } if (light) { c.lineJoin = "round"; c.strokeStyle = light; c.lineWidth = px * .22; c.strokeText(s, x, y); } c.fillStyle = col; c.fillText(s, x, y); c.shadowBlur = 0; return px; };

  function scene(p, t, img) {
    const lt = t - p.t0, hs = p.hits, it = p.item; let k = -1; for (let i = 0; i < hs.length; i++) if (lt >= hs[i]) k = i; const dt = k >= 0 ? lt - hs[k] : 9, hit = Math.exp(-dt * 7);
    if (it.type === "demo") { const s = srcAt(p.P, lt) * TICK, cam = follow(it.g, it.m.p, s, it.m.kills, tall ? 1250 : 1150); cam.view *= 1 - tpl.punch * hit; drawScene(B, W, H, it.g, s, cam, th, { me: it.m.p, round: it.g.rounds[it.m.round - 1], size: 1.25 }); }
    else { B.fillStyle = th.bg; B.fillRect(0, 0, W, H); if (img) { const iw = img.width, ih = img.height, z = 1 + tpl.punch * .8 * hit, cover = Math.max(W / iw, H / ih), con = Math.min(W / iw, H / ih); const put = (s, a) => { B.globalAlpha = a; B.drawImage(img, (W - iw * s) / 2, (H - ih * s) / 2, iw * s, ih * s); }; if (info.fit === "contain") { put(cover * 1.1, .28); put(con * z, 1); } else put(cover * z, 1); B.globalAlpha = 1; } }
    return { k, dt, hit, n: hs.length };
  }
  function post(s, t, seed) {
    // silkinish, rang ajralishi, chiziqlar
    const a = s.hit * tpl.shake * 34 * U, dx = a * Math.sin(t * 71), dy = a * Math.cos(t * 83); A.globalCompositeOperation = "source-over"; A.fillStyle = th.bg; A.fillRect(0, 0, W, H); const g = 1 + (a ? .02 * tpl.shake * s.hit : 0); A.drawImage(base, dx - W * (g - 1) / 2, dy - H * (g - 1) / 2, W * g, H * g);
    if (tpl.rgb) { const q = (tpl.rgb * (4 + 26 * s.hit)) * U; A.globalCompositeOperation = "lighten"; A.globalAlpha = .5; A.drawImage(base, dx + q, dy, W, H); A.globalAlpha = .35; A.drawImage(base, dx - q, dy, W, H); A.globalAlpha = 1; A.globalCompositeOperation = "source-over"; }
    if (tpl.tear && s.hit > .12) for (let i = 0; i < 7; i++) { const y = rnd(i + seed) * H, h = (12 + 60 * rnd(i * 3 + seed)) * U; A.drawImage(base, 0, y, W, h, (rnd(i * 5 + seed) - .5) * 160 * U * s.hit, y, W, h); }
    if (tpl.grade) { A.globalCompositeOperation = tpl.grade[1]; A.globalAlpha = tpl.grade[2]; A.fillStyle = tpl.grade[0]; A.fillRect(0, 0, W, H); A.globalAlpha = 1; A.globalCompositeOperation = "source-over"; }
    if (tpl.vig) { const v = A.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .35, W / 2, H / 2, Math.max(W, H) * .72); v.addColorStop(0, "#0000"); v.addColorStop(1, `rgba(0,0,0,${tpl.vig})`); A.fillStyle = v; A.fillRect(0, 0, W, H); }
    if (tpl.flash && s.k >= 0 && s.dt < .22) { A.globalAlpha = tpl.flash * (1 - s.dt / .22); A.fillStyle = "#fff"; A.fillRect(0, 0, W, H); A.globalAlpha = 1; }
    if (tpl.dots) { A.fillStyle = "#16120a12"; const st = 22 * U; A.beginPath(); for (let y = 0; y < H; y += st) for (let x = (y / st % 2) * st / 2; x < W; x += st) { A.moveTo(x + 4 * U, y); A.arc(x, y, 4 * U, 0, 7); } A.fill(); }
  }
  function finish(t, seed) {
    if (tpl.scan) { A.fillStyle = `rgba(0,0,0,${.22 * tpl.scan})`; const st = 6 * U; A.beginPath(); for (let y = 0; y < H; y += st) A.rect(0, y, W, st * .45); A.fill(); if (tpl.stamp) { const y = (t * 160 * U) % (H * 1.3) - H * .15; A.fillStyle = "#ffffff0d"; A.fillRect(0, y, W, H * .09); } }
    if (tpl.grain) { A.globalAlpha = tpl.grain; const g = grain(), ox = rnd(seed) * 256, oy = rnd(seed + 9) * 256, z = 2 * U; for (let y = -oy; y < H; y += 256 * z) for (let x = -ox; x < W; x += 256 * z) A.drawImage(g, x, y, 256 * z, 256 * z); A.globalAlpha = 1; }
    if (tpl.bars) { const h = Math.round(H * tpl.bars * (tall ? .8 : 1)); A.fillStyle = "#000"; A.fillRect(0, 0, W, h); A.fillRect(0, H - h, W, h); }
  }
  const M = 64 * U, foot = () => H - (tpl.bars ? H * tpl.bars * (tall ? .8 : 1) : 0) - (tall ? 190 : 80) * U, head = () => (tpl.bars ? H * tpl.bars * (tall ? .8 : 1) : 0) + (tall ? 150 : 70) * U;
  function hud(p, s, t) {
    const lt = t - p.t0, it = p.item, D = p.t1 - p.t0, a = ease(lt / .35) * clamp((D - lt) / .2, 0, 1);
    { const h = (tall ? 520 : 300) * U, y = foot() + 90 * U - h, q = A.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, th.bg + "00"); q.addColorStop(.6, th.bg + "d9"); q.addColorStop(1, th.bg + (it.type === "demo" ? "f2" : "b0")); if (it.type === "demo" || it.title) { A.globalAlpha = a; A.fillStyle = q; A.fillRect(0, y, W, H - y); } }
    A.globalAlpha = a; const x = M - (1 - ease(lt / .35)) * 80 * U, y = foot(), title = it.type === "demo" ? it.m.title : it.title || ""; let px = 0; if (title) px = text(A, title, x, y, 92 * U, tpl.accent, { max: W * .8 });
    const sub = it.type === "demo" ? [it.g.map.replace(/^(de|cs)_/, "").replace(/^./, (c) => c.toUpperCase()), `${it.m.round}-raund`, ...it.m.tags.slice(0, 2)].join(", ") : ""; if (sub) text(A, sub, x, y + 56 * U, 40 * U, th.text, { weight: 500, max: W * .84, glow: 0 }); A.globalAlpha = 1;
    // killar ro'yxati
    if (it.type === "demo") { let yy = head(); it.m.kills.forEach((e, i) => { if (i > s.k) return; const d = lt - p.hits[i], b = ease(d / .25); if (d > 4.5) return; A.globalAlpha = b * clamp((4.5 - d) / .4, 0, 1); const w = weaponName(e.w) + (e.hs ? ", bosh" : ""), v = it.g.players[e.u].name, fs = 30 * U; A.font = `600 ${fs}px 'Oswald', system-ui, sans-serif`; const ww = A.measureText(w).width, vw = Math.min(A.measureText(v).width, 360 * U), bw = ww + vw + 68 * U, bx = W - M - bw + (1 - b) * 120 * U; A.fillStyle = light ? "#16120a" : "#000b"; A.fillRect(bx, yy, bw, 52 * U); A.fillStyle = th.hit; A.fillRect(bx, yy, 6 * U, 52 * U); A.textBaseline = "alphabetic"; A.textAlign = "left"; A.fillStyle = "#fffc"; A.fillText(w, bx + 24 * U, yy + 37 * U); A.fillStyle = e.ut === 3 ? "#8ec5f7" : "#ffc85e"; A.fillText(v, bx + 44 * U + ww, yy + 37 * U, 360 * U); yy += 62 * U; }); A.globalAlpha = 1; }
    // sanoq
    if (s.k >= 0 && s.dt < .95) { const n = s.k + 1, last = n === s.n, word = last && n >= 5 ? "ACE" : n === 1 && s.n === 1 ? (it.type === "demo" && it.m.kills[0].hs ? "HEADSHOT" : "KILL") : String(n), z = 1 + .9 * Math.exp(-s.dt * 14), cy = H * (tall ? .23 : .3); A.save(); A.translate(W / 2, cy); if (tpl.burst) { A.rotate(-.08); A.fillStyle = "#e03131"; A.beginPath(); for (let i = 0; i < 28; i++) { const q = i / 28 * Math.PI * 2, R = (i % 2 ? 250 : 170) * U * z * (word.length > 2 ? 1.5 : 1); A.lineTo(Math.cos(q) * R, Math.sin(q) * R * .75); } A.closePath(); A.fill(); } A.scale(z, z); A.globalAlpha = clamp((.95 - s.dt) / .3, 0, 1); text(A, word, 0, 80 * U, (word.length > 2 ? 190 : 260) * U, tpl.burst ? "#ffd43b" : tpl.accent, { align: "center", max: W * .7 }); A.restore(); A.globalAlpha = 1; }
    if (tpl.stamp) { text(A, "PLAY ►", M, head() + 20 * U, 52 * U, "#fff", { weight: 400 }); const q = Math.floor(t); text(A, `00:${String(Math.floor(q / 60)).padStart(2, "0")}:${String(q % 60).padStart(2, "0")}`, M, head() + 74 * U, 52 * U, "#fff", { weight: 400 }); }
  }
  function trans(p, t, seed) {
    if (p.kind !== "seg" && p.kind !== "outro") return; const d = t - p.t0, D = .32; if (d > D || p.t0 === 0) return; const k = d / D;
    if (tpl.trans === "flash" || tpl.trans === "zoom") { A.globalAlpha = (1 - k) * .85; A.fillStyle = tpl.trans === "zoom" ? tpl.accent : "#fff"; A.fillRect(0, 0, W, H); }
    if (tpl.trans === "fade") { A.globalAlpha = 1 - k; A.fillStyle = "#000"; A.fillRect(0, 0, W, H); }
    if (tpl.trans === "wipe") { A.fillStyle = tpl.accent; const e = ease(k), s = W * .35; A.beginPath(); A.moveTo(W * 1.4 * e - s, 0); A.lineTo(W * 1.5, 0); A.lineTo(W * 1.5, H); A.lineTo(W * 1.4 * e - s * 1.6, H); A.fill(); }
    if (tpl.trans === "glitch" || tpl.trans === "tear") for (let i = 0; i < 12; i++) { const y = rnd(i + seed) * H, h = 70 * U * rnd(i * 7 + seed); A.globalAlpha = 1 - k; A.drawImage(base, 0, y, W, h, (rnd(i * 3 + seed) - .5) * W * .5 * (1 - k), y, W, h); if (tpl.trans === "glitch" && i < 5) { A.fillStyle = i % 2 ? th.ct : th.hit; A.fillRect(rnd(i + seed) * W, y, W * .3, h * .3); } }
    A.globalAlpha = 1;
  }
  function card(p, t) {
    const lt = t - p.t0, D = p.t1 - p.t0, first = tl.parts.find((q) => q.kind === "seg"), demo = tl.parts.find((q) => q.item?.type === "demo"), z = p.kind === "intro";
    B.fillStyle = th.bg; B.fillRect(0, 0, W, H); if (demo) { const g = demo.item.g, r = g.rounds[demo.item.m.round - 1], s = (z ? r.start : r.end) + lt * 30; drawScene(B, W, H, g, s, { ...follow(g, demo.item.m.p, s, [], 2600 - lt * 160), view: 2600 - lt * 160 }, th, { me: demo.item.m.p, round: r, names: false }); B.fillStyle = th.bg + "b8"; B.fillRect(0, 0, W, H); }
    post({ k: -1, dt: 9, hit: Math.exp(-lt * 6) }, t, Math.floor(t * 30));
    const a = ease(lt / .5) * clamp((D - lt) / .2, 0, 1), cy = H * .5; A.globalAlpha = a; const L = z ? [info.title, info.sub] : [info.end, info.endSub]; const px = text(A, L[0], M, cy + (1 - ease(lt / .5)) * 60 * U, (tall ? 170 : 190) * U, tpl.accent, { max: W - M * 2 }); if (L[1]) { A.globalAlpha = ease((lt - .25) / .5) * clamp((D - lt) / .2, 0, 1); text(A, L[1], M, cy + 78 * U, 50 * U, th.text, { weight: 500, max: W - M * 2, glow: 0 }); } A.globalAlpha = 1;
  }
  return { canvas: out, frame(t, img) { const p = partAt(tl, t), seed = Math.floor(t * 24); if (p.kind === "seg") { const s = scene(p, t, img); post(s, t, seed); finish(t, seed); hud(p, s, t); } else { card(p, t); finish(t, seed); } trans(p, t, seed); return out; } };
}
/** Sarlavhalar: foydalanuvchi yozmagan bo'lsa, o'yindan olinadi. */
export function captions(items, own = {}) {
  const demo = items.filter((i) => i.type === "demo"), games = [...new Set(demo.map((d) => d.m.game))], kills = items.reduce((n, i) => n + (i.type === "demo" ? i.m.n : i.hits.filter((h) => h > i.in && h < i.out).length), 0); let title = own.title || "", sub = own.sub || "", endSub = "";
  if (demo.length) { const { g, m } = demo[0]; title ||= g.players[m.p].name; if (games.length === 1) { const [a, b] = score(g, m.p), s = g.stats[m.p]; sub ||= `${g.map.replace(/^(de|cs)_/, "").replace(/^./, (c) => c.toUpperCase())}, ${a}:${b}`; endSub = `${s.k}/${s.d}/${s.a}, headshot ${Math.round(s.hsp)}%, ADR ${Math.round(s.adr)}`; } else { sub ||= `${games.length} ta o'yin`; endSub = `${games.length} ta o'yindan ${demo.length} ta moment`; } }
  return { title: title || "Mening o'yinim", sub, end: `${kills} ta kill`, endSub };
}
