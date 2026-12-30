// O'yin sxemasi: xarita o'yinchilar yurgan yo'llardan chiziladi, hech qanday tayyor radar rasmi ishlatilmaydi.
import { at, TICK, weaponName } from "./analyze.js";
export const BOARD = { bg: "#1f302b", floor: "#2f463f", edge: "#dfe6d8", grid: "#ffffff0a", t: "#f0b64a", ct: "#7cb8ee", me: "#ffffff", hit: "#ff6257", text: "#f1f4ea", dim: "#a9b9b0", font: "'Oswald'", smoke: "#d7ddd8", fire: "#ff8a3d" };
const cache = new WeakMap();
const TAU = Math.PI * 2, rad = (d) => d * Math.PI / 180, clamp = (x, a, b) => Math.max(a, Math.min(b, x));

/** Xarita rasmi (bir marta chiziladi). Bir nechta o'yin bir xaritada bo'lsa, yo'llar birlashadi. */
export function mapImage(g, th, size = 2048) {
  const key = th.floor + th.edge + size; let c = cache.get(g); if (!c) cache.set(g, c = {}); if (c[key]) return c[key];
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const X = g.xy; for (let i = 0; i < g.t.length; i++) { x0 = Math.min(x0, X[i * 4]); x1 = Math.max(x1, X[i * 4]); y0 = Math.min(y0, X[i * 4 + 1]); y1 = Math.max(y1, X[i * 4 + 1]); }
  const pad = 260; x0 -= pad; y0 -= pad; x1 += pad; y1 += pad; const k = size / Math.max(x1 - x0, y1 - y0), cv = canvas(Math.ceil((x1 - x0) * k), Math.ceil((y1 - y0) * k)), ctx = cv.getContext("2d");
  ctx.lineCap = ctx.lineJoin = "round"; ctx.beginPath();
  for (const r of g.rows) { let px = null, py = 0, pt = 0; for (const i of r) { const x = X[i * 4], y = X[i * 4 + 1]; if (px !== null && g.t[i] - pt < TICK && Math.hypot(x - px, y - py) < 200) { if (Math.hypot(x - px, y - py) < 24) continue; ctx.lineTo((x - x0) * k, (y1 - y) * k); } else ctx.moveTo((x - x0) * k, (y1 - y) * k); px = x; py = y; pt = g.t[i]; } }
  ctx.strokeStyle = th.edge; ctx.lineWidth = 176 * k; ctx.stroke(); ctx.strokeStyle = th.floor; ctx.lineWidth = 158 * k; ctx.stroke();
  return c[key] = { cv, x0, y1, k, w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
}
export function canvas(w, h) { if (typeof OffscreenCanvas !== "undefined") return new OffscreenCanvas(w, h); const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
const noise = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

/**
 * Bitta kadr. cam: {x, y, view} - view: ekranning kichik tomoniga sig'adigan birlik.
 * o: {me, names, cone, trail, seen: kill effektlari kuchi}
 */
export function drawScene(ctx, W, H, g, tick, cam, th = BOARD, o = {}) {
  const im = mapImage(g, th), z = Math.min(W, H) / cam.view, u = Math.min(W, H) / 1080, sx = (x) => W / 2 + (x - cam.x) * z, sy = (y) => H / 2 - (y - cam.y) * z;
  ctx.fillStyle = th.bg; ctx.fillRect(0, 0, W, H);
  if (th.grid) { ctx.strokeStyle = th.grid; ctx.lineWidth = Math.max(1, 2 * u); const st = 512 * z, ox = ((sx(0) % st) + st) % st, oy = ((sy(0) % st) + st) % st; ctx.beginPath(); for (let x = ox; x < W; x += st) { ctx.moveTo(x, 0); ctx.lineTo(x, H); } for (let y = oy; y < H; y += st) { ctx.moveTo(0, y); ctx.lineTo(W, y); } ctx.stroke(); }
  ctx.imageSmoothingQuality = "high"; ctx.drawImage(im.cv, sx(im.x0), sy(im.y1), im.cv.width / im.k * z, im.cv.height / im.k * z);
  const r = o.round, near = (e, before, after = 0) => e.t <= tick + after && e.t >= tick - before;
  let i = lower(g.ev, (r ? r.start : tick) - TICK * 30); const off = new Set(), E = []; for (; i < g.ev.length && g.ev[i].t <= tick; i++) { const e = g.ev[i]; if (e.k === "off") off.add(e.id); else E.push(e); if (e.k === "rs") { E.length = 0; off.clear(); } }
  for (const e of E) {
    if (e.k === "smoke" && !off.has(e.id) && near(e, TICK * 22)) { const a = Math.min(1, (tick - e.t) / 40); ctx.globalAlpha = .82 * a; ctx.fillStyle = th.smoke; ctx.beginPath(); for (let j = 0; j < 7; j++) { const q = j / 7 * TAU + tick / 400, R = 60 * a; ctx.moveTo(sx(e.p[0] + Math.cos(q) * R) + 90 * z, sy(e.p[1] + Math.sin(q) * R)); ctx.arc(sx(e.p[0] + Math.cos(q) * R), sy(e.p[1] + Math.sin(q) * R), 90 * z * a, 0, TAU); } ctx.fill(); }
    if (e.k === "fire2" && !off.has(e.id) && near(e, TICK * 8)) { ctx.fillStyle = th.fire; for (let j = 0; j < 14; j++) { const q = noise(j + e.t) * TAU, R = Math.sqrt(noise(j * 3 + e.t)) * 130 * Math.min(1, (tick - e.t) / 50); ctx.globalAlpha = .35 + .3 * noise(j + Math.floor(tick / 5)); ctx.beginPath(); ctx.arc(sx(e.p[0] + Math.cos(q) * R), sy(e.p[1] + Math.sin(q) * R), (24 + 18 * noise(j + Math.floor(tick / 6))) * z, 0, TAU); ctx.fill(); } }
    if ((e.k === "flash" || e.k === "he") && near(e, 24)) { const a = 1 - (tick - e.t) / 24; ctx.globalAlpha = a; ctx.fillStyle = e.k === "he" ? th.fire : "#fff"; ctx.beginPath(); ctx.arc(sx(e.p[0]), sy(e.p[1]), (60 + 200 * (1 - a)) * z, 0, TAU); ctx.fill(); }
    if (e.k === "plant") { ctx.globalAlpha = .6 + .4 * Math.sin(tick / 6); ctx.fillStyle = th.hit; const q = 13 * u; ctx.fillRect(sx(e.p[0]) - q, sy(e.p[1]) - q * .7, q * 2, q * 1.4); }
  }
  ctx.globalAlpha = 1; ctx.lineCap = "round";
  // otilgan o'qlar
  for (const e of E) if (e.k === "fire" && near(e, 9)) { const a = 1 - (tick - e.t) / 9, L = 900, x = e.p[0], y = e.p[1], q = rad(e.yaw / 10); ctx.globalAlpha = a * .55; ctx.strokeStyle = e.u === o.me ? th.me : th.dim; ctx.lineWidth = 3 * u; ctx.beginPath(); ctx.moveTo(sx(x + Math.cos(q) * 40), sy(y + Math.sin(q) * 40)); ctx.lineTo(sx(x + Math.cos(q) * L), sy(y + Math.sin(q) * L)); ctx.stroke(); }
  // killlar: chiziq, zarralar, joyida belgi
  for (const e of E) if (e.k === "kill" && (!r || e.t >= r.start)) {
    const dt = tick - e.t, mine = e.a === o.me && e.a !== e.u, vx = sx(e.up[0]), vy = sy(e.up[1]), col = e.ut === 3 ? th.ct : th.t;
    ctx.globalAlpha = clamp(1 - dt / (TICK * 20), .18, .8); ctx.strokeStyle = mine ? th.hit : col; ctx.lineWidth = (mine ? 7 : 4) * u; const q = (mine ? 15 : 10) * u; ctx.beginPath(); ctx.moveTo(vx - q, vy - q); ctx.lineTo(vx + q, vy + q); ctx.moveTo(vx + q, vy - q); ctx.lineTo(vx - q, vy + q); ctx.stroke();
    if (dt < 34 && e.a >= 0 && e.a !== e.u) { const a = 1 - dt / 34; ctx.globalAlpha = a; ctx.strokeStyle = mine ? th.hit : col; ctx.lineWidth = (mine ? 9 : 4) * u * (0.4 + a); ctx.beginPath(); ctx.moveTo(sx(e.ap[0]), sy(e.ap[1])); ctx.lineTo(vx, vy); ctx.stroke(); }
    if (mine && dt < 44) { const p = dt / 44; ctx.fillStyle = col; for (let j = 0; j < 22; j++) { const q = noise(j + e.t) * TAU, d = (40 + 150 * noise(j * 7 + e.t)) * u * (1 - (1 - p) ** 3); ctx.globalAlpha = 1 - p; ctx.beginPath(); ctx.arc(vx + Math.cos(q) * d, vy + Math.sin(q) * d, (3 + 6 * noise(j * 5)) * u, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1 - p; ctx.strokeStyle = th.text; ctx.lineWidth = 5 * u; ctx.beginPath(); ctx.arc(vx, vy, (20 + 130 * p) * u, 0, TAU); ctx.stroke(); }
  }
  // o'yinchilar
  const S = o.size || 1, dead = new Set(E.filter((e) => e.k === "kill" && (!r || e.t >= r.start)).map((e) => e.u));
  for (let p = 0; p < g.players.length; p++) { const q = at(g, p, tick); if (!q || (dead.has(p)) || !q.hp) continue; const x = sx(q.x), y = sy(q.y), me = p === o.me, R = (me ? 21 : 16) * u * S, col = q.ct ? th.ct : th.t, a = rad(-q.yaw);
    if (x < -90 || y < -90 || x > W + 90 || y > H + 90) continue;
    if (me && o.cone !== false) { ctx.globalAlpha = .13; ctx.fillStyle = th.me; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, 620 * z, a - .62, a + .62); ctx.fill(); }
    ctx.globalAlpha = 1; ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * R * 1.75, y + Math.sin(a) * R * 1.75); ctx.arc(x, y, R, a + .72, a - .72 + TAU); ctx.fill();
    ctx.fillStyle = th.bg; ctx.beginPath(); ctx.arc(x, y, R * .62, 0, TAU); ctx.fill(); ctx.fillStyle = me ? th.me : col; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, R * .62, -Math.PI / 2, -Math.PI / 2 + TAU * q.hp / 100); ctx.fill();
    if (me) { ctx.strokeStyle = th.me; ctx.lineWidth = 4 * u; ctx.beginPath(); ctx.arc(x, y, R * 1.45, 0, TAU); ctx.stroke(); }
    if (o.names !== false && (me || o.names === "all")) label(ctx, g.players[p].name, x, y - R * 1.9, (me ? 30 : 22) * u, th, me ? th.me : th.text);
  }
  ctx.globalAlpha = 1;
}
/** Issiqlik xaritasi: kill va o'lim joylari. pts: [[x, y], ...] */
export function heat(ctx, W, H, g, pts, rgb, th = BOARD) {
  const im = mapImage(g, th), z = Math.min(W / im.w, H / im.h) * .98, ox = W / 2 - im.cx * z, oy = H / 2 + im.cy * z; ctx.fillStyle = th.bg; ctx.fillRect(0, 0, W, H); ctx.imageSmoothingQuality = "high"; ctx.drawImage(im.cv, im.x0 * z + ox, oy - im.y1 * z, im.cv.width / im.k * z, im.cv.height / im.k * z);
  const R = 230 * z; for (const [x, y] of pts) { const a = x * z + ox, b = oy - y * z, q = ctx.createRadialGradient(a, b, 0, a, b, R); q.addColorStop(0, `rgba(${rgb},.5)`); q.addColorStop(1, `rgba(${rgb},0)`); ctx.fillStyle = q; ctx.fillRect(a - R, b - R, R * 2, R * 2); } ctx.fillStyle = `rgb(${rgb})`; for (const [x, y] of pts) { ctx.beginPath(); ctx.arc(x * z + ox, oy - y * z, W / 170, 0, TAU); ctx.fill(); }
}
export function label(ctx, s, x, y, px, th, col) { ctx.font = `600 ${px}px ${th.font}, system-ui, sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic"; ctx.lineJoin = "round"; ctx.strokeStyle = th.bg; ctx.lineWidth = px * .22; ctx.strokeText(s, x, y); ctx.fillStyle = col; ctx.fillText(s, x, y); }
export function lower(ev, t) { let a = 0, b = ev.length; while (a < b) { const c = (a + b) >> 1; if (ev[c].t < t) a = c + 1; else b = c; } return a; }
/** O'yinchini kuzatadigan silliq kamera: yaqin atrofdagi qurbonni ham kadrga oladi. */
export function follow(g, p, tick, kills, view) {
  let x = 0, y = 0, n = 0; for (let d = -48; d <= 48; d += 12) { const q = at(g, p, tick + d); if (q && q.hp) { x += q.x; y += q.y; n++; } } if (!n) { const q = at(g, p, tick); if (q) { x = q.x; y = q.y; n = 1; } } if (n) { x /= n; y /= n; }
  let bx = 0, by = 0, w = 0, far = 0; for (const k of kills || []) { const d = Math.abs(tick - k.t) / TICK, a = Math.max(0, 1 - d / 1.6); if (a > 0) { const s = a * a * (3 - 2 * a); bx += k.up[0] * s; by += k.up[1] * s; w += s; far = Math.max(far, s * Math.hypot(k.up[0] - x, k.up[1] - y)); } }
  const m = w ? .5 * Math.min(1, w) : 0; if (w) { x += (bx / w - x) * m; y += (by / w - y) * m; }
  return { x, y, view: clamp(far * 1.5, view, 3600) };
}
export { weaponName };
