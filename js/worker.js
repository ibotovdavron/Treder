// Demo faylni telefonning o'zida o'qiydi. Fayl hech qayerga yuborilmaydi.
/* global wasm_bindgen */
importScripts("../vendor/demo_wasm.js");
self.onmessage = async ({ data: { file, step } }) => {
  try {
    await wasm_bindgen({ module_or_path: new URL("../vendor/demo_wasm_bg.wasm", self.location) });
    const d = new wasm_bindgen.Demo(), r = file.stream().getReader(); let done = 0, last = 0;
    for (;;) { const { value, done: end } = await r.read(); if (end) break; d.push(value); done += value.length; if (done - last > 2e6) { last = done; postMessage({ progress: done / file.size }); } }
    postMessage({ progress: 1 });
    d.parse(step);
    const out = { meta: d.meta(), ticks: d.ticks(), who: d.who(), pos: d.pos() };
    postMessage({ out }, [out.ticks.buffer, out.who.buffer, out.pos.buffer]);
  } catch (e) { postMessage({ error: typeof e === "string" ? e : e instanceof RangeError || /memory/i.test(String(e)) ? "memory" : "broken", detail: String(e) }); }
};
