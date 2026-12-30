// Demodan chiqqan xom ma'lumotni o'yin, raund, statistika va momentlarga aylantiradi. DOM ga bog'liq emas.
export const TICK = 64;
const NAMES = { ak47: "AK-47", m4a1: "M4A4", m4a1_silencer: "M4A1-S", awp: "AWP", deagle: "Desert Eagle", usp_silencer: "USP-S", hkp2000: "P2000", glock: "Glock-18", p250: "P250", fiveseven: "Five-SeveN", tec9: "Tec-9", cz75a: "CZ75", elite: "Dual Berettas", revolver: "R8", ssg08: "SSG 08", scar20: "SCAR-20", g3sg1: "G3SG1", famas: "FAMAS", galilar: "Galil AR", aug: "AUG", sg556: "SG 553", mac10: "MAC-10", mp9: "MP9", mp7: "MP7", mp5sd: "MP5-SD", ump45: "UMP-45", p90: "P90", bizon: "PP-Bizon", nova: "Nova", xm1014: "XM1014", mag7: "MAG-7", sawedoff: "Sawed-Off", m249: "M249", negev: "Negev", hegrenade: "Granata", inferno: "Olov", taser: "Zeus", flashbang: "Flash", smokegrenade: "Smoke", decoy: "Decoy" };
export const weaponName = (w) => { w = String(w || "").replace(/^weapon_/, ""); return NAMES[w] || (/knife|bayonet/.test(w) ? "Pichoq" : w); };
const isKnife = (w) => /knife|bayonet/.test(w || "");
const SNIPER = ["awp", "ssg08", "scar20", "g3sg1"], PISTOL = ["deagle", "usp_silencer", "hkp2000", "glock", "p250", "fiveseven", "tec9", "cz75a", "elite", "revolver"];

/** Xom chiqishni ixcham, saqlasa bo'ladigan o'yinga aylantiradi. */
export function pack({ meta, ticks, who, pos }, info = {}) {
  const m = JSON.parse(meta), n = ticks.length, xy = new Int16Array(n * 4), hp = new Uint8Array(n);
  for (let i = 0; i < n; i++) { xy[i * 4] = pos[i * 5]; xy[i * 4 + 1] = pos[i * 5 + 1]; xy[i * 4 + 2] = pos[i * 5 + 2]; xy[i * 4 + 3] = Math.round(pos[i * 5 + 3] * 10); hp[i] = Math.max(0, Math.min(255, pos[i * 5 + 4])); }
  const name = Object.fromEntries(m.players.map((p) => [p.id, p.name])), idx = Object.fromEntries(m.index.map((id, i) => [id, i])), at = (id) => idx[id] ?? -1, ev = [];
  for (const e of m.events) if (e.e === "player_death" || e.e === "player_hurt") { for (const k of ["user", "attacker"]) if (e[k + "_steamid"] && e[k + "_name"]) name[e[k + "_steamid"]] ||= e[k + "_name"]; }
  let start = 0; for (const e of m.events) if (["begin_new_match", "round_announce_match_start"].includes(e.e)) start = Math.max(start, e.e === "begin_new_match" || !start ? e.t : start);
  const P3 = (e, k) => [Math.round(e[k + "_X"] ?? 0), Math.round(e[k + "_Y"] ?? 0)];
  for (const e of m.events) {
    if (e.t < start || e.is_warmup_period) continue;
    const u = at(e.user_steamid), a = at(e.attacker_steamid);
    switch (e.e) {
      case "player_death": ev.push({ k: "kill", t: e.t, a, u, s: at(e.assister_steamid), w: e.weapon, hs: !!e.headshot, wb: e.penetrated > 0, ns: !!e.noscope && SNIPER.includes(e.weapon), sm: !!e.thrusmoke, bl: !!e.attackerblind, af: !!e.assistedflash, at: e.attacker_team_num, ut: e.user_team_num, d: e.distance ? Math.round(e.distance) : 0, ap: P3(e, "attacker"), up: P3(e, "user") }); break;
      case "player_hurt": ev.push({ k: "hurt", t: e.t, a, u, dmg: Math.min(100, e.dmg_health || 0), hp: e.health, at: e.attacker_team_num, ut: e.user_team_num, w: e.weapon }); break;
      case "weapon_fire": if (!/grenade|flashbang|molotov|decoy|c4|knife|bayonet/.test(e.weapon)) ev.push({ k: "fire", t: e.t, u, p: P3(e, "user"), yaw: Math.round((e.user_yaw ?? 0) * 10) }); break;
      case "smokegrenade_detonate": case "inferno_startburn": case "flashbang_detonate": case "hegrenade_detonate": ev.push({ k: { smokegrenade_detonate: "smoke", inferno_startburn: "fire2", flashbang_detonate: "flash", hegrenade_detonate: "he" }[e.e], t: e.t, u, p: [Math.round(e.x), Math.round(e.y)], id: e.entityid }); break;
      case "smokegrenade_expired": case "inferno_expire": ev.push({ k: "off", t: e.t, id: e.entityid }); break;
      case "round_start": ev.push({ k: "rs", t: e.t }); break;
      case "round_freeze_end": ev.push({ k: "go", t: e.t }); break;
      case "round_end": ev.push({ k: "end", t: e.t, w: e.winner, r: e.reason }); break;
      case "bomb_planted": ev.push({ k: "plant", t: e.t, u, p: P3(e, "user") }); break;
      case "bomb_defused": ev.push({ k: "defuse", t: e.t, u }); break;
      case "bomb_exploded": ev.push({ k: "boom", t: e.t }); break;
    }
  }
  ev.sort((a, b) => a.t - b.t);
  if (!ev.some((e) => e.k === "end")) throw "no_rounds";
  return { v: 1, id: info.id, date: info.date || 0, file: info.file || "", map: m.header.map_name || "?", players: m.index.map((id) => ({ id, name: name[id] || "O'yinchi" })), t: ticks, who, xy, hp, ev };
}

/** Raundlar, statistika va tezkor qidiruv jadvallari. */
export function open(m) {
  const rounds = [], n = m.players.length, rows = Array.from({ length: n }, () => []);
  for (let i = 0; i < m.t.length; i++) rows[m.who[i] & 63].push(i);
  const g = { ...m, rows: rows.map((r) => Int32Array.from(r)) };
  let go = null, forfeit = 0; for (const e of m.ev) {
    if (e.k === "go") go = e.t;
    if (e.k === "end" && e.w >= 2 && go !== null) { rounds.push({ n: rounds.length + 1, start: go, end: e.t, winner: e.w, reason: e.r }); go = null; }
    else if (e.k === "end" && e.w >= 2 && rounds.length) forfeit = e.w; // taslim bo'lish: raund o'ynalmaydi, hisobga qo'shiladi
  }
  rounds.forEach((r, i) => { r.stop = i + 1 < rounds.length ? Math.min(rounds[i + 1].start - 1, r.end + TICK * 7) : r.end + TICK * 5; r.side = g.players.map((_, p) => sideAt(g, p, r.start + 32)); r.kills = m.ev.filter((e) => e.k === "kill" && e.t >= r.start && e.t <= r.stop); });
  g.rounds = rounds; g.forfeit = forfeit;
  g.stats = g.players.map((p, i) => {
    const s = { p: i, name: p.name, k: 0, d: 0, a: 0, hs: 0, dmg: 0, side: rounds[rounds.length - 1]?.side[i] };
    for (const r of rounds) { const left = {}; for (const e of m.ev) { if (e.t < r.start || e.t > r.stop) continue;
      if (e.k === "kill") { if (e.a === i && real(e)) { s.k++; if (e.hs) s.hs++; } if (e.u === i) s.d++; if (e.s === i && e.s !== e.a) s.a++; }
      if (e.k === "hurt" && e.a === i && e.at !== e.ut) { const had = left[e.u] ?? 100, x = Math.min(had, e.dmg); left[e.u] = had - x; s.dmg += x; } } }
    s.adr = rounds.length ? s.dmg / rounds.length : 0; s.hsp = s.k ? s.hs / s.k * 100 : 0; s.kd = s.d ? s.k / s.d : s.k; return s;
  });
  return g;
}
const real = (e) => e.a >= 0 && e.a !== e.u && e.at !== e.ut;
function sideAt(g, p, t) { const i = find(g, p, t); return i < 0 ? 0 : g.who[i] & 128 ? 3 : 2; }
/** p o'yinchining t tikdan oldingi (yoki birinchi) qatori */
export function find(g, p, t) { const r = g.rows[p]; if (!r.length) return -1; let a = 0, b = r.length - 1; while (a < b) { const c = (a + b + 1) >> 1; if (g.t[r[c]] <= t) a = c; else b = c - 1; } return r[a]; }
/** O'yinchining o'rni, ikki nuqta orasida silliq. */
export function at(g, p, t) {
  const r = g.rows[p]; if (!r.length) return null; let a = 0, b = r.length - 1; while (a < b) { const c = (a + b + 1) >> 1; if (g.t[r[c]] <= t) a = c; else b = c - 1; }
  const i = r[a], j = r[Math.min(a + 1, r.length - 1)], X = g.xy, dt = g.t[j] - g.t[i]; if (t - g.t[i] > TICK * 2 && dt > TICK * 2) return null;
  let k = dt > 0 ? Math.max(0, Math.min(1, (t - g.t[i]) / dt)) : 0; if (Math.hypot(X[j * 4] - X[i * 4], X[j * 4 + 1] - X[i * 4 + 1]) > 220 || !g.hp[j]) k = 0; // teleport yoki o'lim
  let dy = X[j * 4 + 3] - X[i * 4 + 3]; if (dy > 1800) dy -= 3600; if (dy < -1800) dy += 3600;
  return { x: X[i * 4] + (X[j * 4] - X[i * 4]) * k, y: X[i * 4 + 1] + (X[j * 4 + 1] - X[i * 4 + 1]) * k, yaw: (X[i * 4 + 3] + dy * k) / 10, hp: g.hp[i], ct: !!(g.who[i] & 128) };
}
export function score(g, p) { let a = 0, b = 0; for (const r of g.rounds) if (r.side[p]) (r.winner === r.side[p] ? a++ : b++); const l = g.rounds[g.rounds.length - 1]; if (g.forfeit && l?.side[p]) (g.forfeit === l.side[p] ? a++ : b++); return [a, b]; }

/** Clutch: jamoadan yolg'iz qolib, raundni yutgan. Qaytaradi: nechta raqibga qarshi va qachon. */
function clutch(g, r, p) {
  const my = r.side[p]; if (!my || r.winner !== my) return null; const alive = g.players.map((_, i) => r.side[i] > 0); let found = null;
  for (const e of r.kills) { if (e.t > r.end) break; alive[e.u] = false; if (!alive[p]) return null; const mates = alive.filter((x, i) => x && i !== p && r.side[i] === my).length, foes = alive.filter((x, i) => x && r.side[i] !== my).length; if (!mates && foes && !found) found = { vs: foes, t: e.t }; }
  return found;
}
const LABEL = { 5: "ACE", 4: "4 ta kill", 3: "3 ta kill", 2: "2 ta kill" };
/** p o'yinchining hamma momentlari, eng zo'ridan boshlab. */
export function moments(g, p) {
  const out = [];
  for (const r of g.rounds) {
    const K = r.kills.filter((e) => e.a === p && real(e)); if (!K.length) continue; const c = clutch(g, r, p), tags = [];
    const cnt = (f) => K.filter(f).length, tag = (n, t) => n && tags.push(n > 1 ? `${n} ta ${t}` : t);
    tag(cnt((e) => e.hs), "headshot"); tag(cnt((e) => e.wb), "devor orqali"); tag(cnt((e) => e.sm), "tutun orqali"); tag(cnt((e) => e.ns), "noscope"); tag(cnt((e) => e.bl), "ko'r holda"); tag(cnt((e) => isKnife(e.w)), "pichoq");
    let s = [0, 10, 26, 55, 90, 140][Math.min(5, K.length)]; for (const e of K) s += (e.hs ? 3 : 0) + (e.wb ? 8 : 0) + (e.sm ? 7 : 0) + (e.ns ? 10 : 0) + (e.bl ? 8 : 0) + (isKnife(e.w) ? 18 : 0) + (e.w === "taser" ? 10 : 0) + (PISTOL.includes(e.w) && K.length > 2 ? 4 : 0) + (e.d > 35 ? 4 : 0);
    for (let i = 1; i < K.length; i++) if (K[i].t - K[i - 1].t < TICK * 2.5) s += 5; // tez ketma-ket
    const hold = c && K.some((e) => e.t >= c.t); if (hold) s += c.vs * 18;
    const title = hold ? `1 ga ${c.vs} clutch` : LABEL[Math.min(5, K.length)] || weaponName(K[0].w);
    out.push({ key: `${g.id}:${p}:${r.n}`, game: g.id, p, round: r.n, title, tags, kills: K, n: K.length, score: s, clutch: hold ? c.vs : 0, weapons: [...new Set(K.map((e) => weaponName(e.w)))] });
  }
  return out.sort((a, b) => b.score - a.score || a.round - b.round);
}
/** Demoga "egasi kim" deb taklif: avval tanlangan steamid, bo'lmasa null. */
export const mine = (g, ids) => g.players.findIndex((p) => ids.includes(p.id));
