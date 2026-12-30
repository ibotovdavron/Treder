// O'yinlar shu telefonda saqlanadi (IndexedDB): Steam demoni o'chirsa ham tahlil qoladi.
let db = null; const open = () => db ||= new Promise((ok, no) => { const r = indexedDB.open("lahza", 1); r.onupgradeneeded = () => r.result.createObjectStore("games", { keyPath: "id" }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const run = async (mode, f) => { const d = await open(); return new Promise((ok, no) => { const t = d.transaction("games", mode), q = f(t.objectStore("games")); t.oncomplete = () => ok(q?.result); t.onerror = t.onabort = () => no(t.error); }); };
export const games = () => run("readonly", (s) => s.getAll()), save = (g) => run("readwrite", (s) => s.put(g)), remove = (id) => run("readwrite", (s) => s.delete(id));
export const pref = { get(k, d) { try { return JSON.parse(localStorage.getItem("lahza:" + k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem("lahza:" + k, JSON.stringify(v)); } catch (e) { /* xotira yopiq bo'lsa ham ishlayveradi */ } } };
/** Namuna fayli: JSON + massivlar, gzip. */
export async function sample() {
  const b = await new Response((await fetch("namuna.bin")).body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer(), n = new DataView(b).getUint32(0, true), m = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); let o = 4 + n + (4 - n % 4) % 4; const c = m.count, take = (T, k) => { const x = new T(b.slice(o, o + k * T.BYTES_PER_ELEMENT)); o += k * T.BYTES_PER_ELEMENT; o += (4 - o % 4) % 4; return x; };
  const t = take(Int32Array, c), xy = take(Int16Array, c * 4), who = take(Uint8Array, c), hp = take(Uint8Array, c); return { ...m, t, xy, who, hp };
}
