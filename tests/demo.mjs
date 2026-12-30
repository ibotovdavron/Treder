// Haqiqiy demo bilan sinov: node tests/demo.mjs <demo.dem> [siqilgan nusxalar]
import fs from "node:fs"; import vm from "node:vm"; import { pack, open, moments, at, score } from "../js/analyze.js";
const root = new URL("..", import.meta.url).pathname, W = new vm.Script("(() => {" + fs.readFileSync(root + "vendor/demo_wasm.js", "utf8") + ";return wasm_bindgen})()"); 
export function parse(path, step = 8) { const w = W.runInThisContext(); w.initSync({ module: fs.readFileSync(root + "vendor/demo_wasm_bg.wasm") }); const d = new w.Demo(), b = fs.readFileSync(path); for (let i = 0; i < b.length; i += 65536 * 3) d.push(b.subarray(i, i + 65536 * 3)); d.parse(step); return { meta: d.meta(), ticks: d.ticks(), who: d.who(), pos: d.pos(), mem: w }; }
if (process.argv[1].endsWith("demo.mjs")) {
  const t = Date.now(), raw = parse(process.argv[2]); console.log("o'qish", Date.now() - t, "ms, qatorlar", raw.ticks.length);
  const g = open(pack(raw, { id: "x" })); console.log(g.map, "raundlar", g.rounds.length, g.rounds.map((r) => (r.winner === 3 ? "CT" : "T") + r.kills.length).join(" "));
  console.table(g.stats.map(({ name, k, d, a, hsp, adr, side }, i) => ({ name, k, d, a, hs: hsp.toFixed(0), adr: adr.toFixed(1), side, score: score(g, i).join(":"), best: moments(g, i)[0]?.title, top: moments(g, i)[0]?.score })));
  const p = g.stats.slice().sort((a, b) => b.k - a.k)[0].p; for (const m of moments(g, p).slice(0, 5)) console.log(m.round, m.title, m.score, m.tags.join(", "), m.weapons.join("/"), m.kills.map((k) => ((k.t - g.rounds[m.round - 1].start) / 64).toFixed(1)).join(" "));
  // kill paytida otgan odamning o'rni yozuvdagi o'rniga mos
  let worst = 0; for (const r of g.rounds) for (const k of r.kills) if (k.a >= 0) { const q = at(g, k.a, k.t); worst = Math.max(worst, Math.hypot(q.x - k.ap[0], q.y - k.ap[1])); } console.log("o'rin farqi eng ko'pi", worst.toFixed(1), "birlik");
  for (const f of process.argv.slice(3)) { try { const x = parse(f); console.log(f.split("/").pop(), x.meta === raw.meta && x.ticks.length === raw.ticks.length ? "bir xil" : "FARQ"); } catch (e) { console.log(f.split("/").pop(), "rad etildi:", e); } }
}
