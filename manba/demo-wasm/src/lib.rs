//! CS2 demosini brauzerda o'qish. LaihoE/demoparser (MIT) ustiga yozilgan.
//! Fayl bo'laklab beriladi (push), .bz2 / .gz / .zst o'zi ochiladi, keyin bir o'tishda tahlil qilinadi.
use parser::first_pass::parser_settings::{rm_user_friendly_names, ParserInputs};
use parser::first_pass::prop_controller::{STEAMID_ID, TICK_ID};
use parser::parse_demo::{Parser, ParsingMode};
use parser::second_pass::parser_settings::create_huffman_lookup_table;
use parser::second_pass::variants::{PropColumn, VarVec, Variant};
use serde_json::{json, Map, Value};
use std::collections::HashMap;
use std::io::{Read, Write};
use std::sync::Arc;
use wasm_bindgen::prelude::*;

const MAX_DEMO: usize = 1_500_000_000;

/// Xotira ikki baravar emas, 16 MB dan o'sadi: telefonda tejamli.
#[derive(Default)]
struct Out(Vec<u8>);
impl Write for Out {
    fn write(&mut self, b: &[u8]) -> std::io::Result<usize> {
        if self.0.len() + b.len() > MAX_DEMO {
            return Err(std::io::Error::other("too_big"));
        }
        if self.0.capacity() - self.0.len() < b.len() {
            self.0.reserve_exact(b.len().max(16 << 20));
        }
        self.0.extend_from_slice(b);
        Ok(b.len())
    }
    fn flush(&mut self) -> std::io::Result<()> {
        Ok(())
    }
}

enum Kind {
    Unknown(Vec<u8>),
    Raw(Out),
    Bz(bzip2::write::BzDecoder<Out>),
    Gz(flate2::write::GzDecoder<Out>),
    Zst(Vec<u8>),
}

#[wasm_bindgen]
pub struct Demo {
    kind: Option<Kind>,
    meta: String,
    ticks: Vec<i32>,
    who: Vec<u8>,
    pos: Vec<f32>,
}

fn err(e: impl std::fmt::Display) -> String {
    e.to_string()
}

#[wasm_bindgen]
impl Demo {
    #[wasm_bindgen(constructor)]
    pub fn new() -> Demo {
        Demo { kind: Some(Kind::Unknown(vec![])), meta: String::new(), ticks: vec![], who: vec![], pos: vec![] }
    }

    pub fn push(&mut self, chunk: &[u8]) -> Result<(), String> {
        let kind = self.kind.take().ok_or("closed")?;
        self.kind = Some(match kind {
            Kind::Unknown(mut head) => {
                head.extend_from_slice(chunk);
                if head.len() < 8 {
                    Kind::Unknown(head)
                } else {
                    let mut k = match &head[..] {
                        [b'B', b'Z', b'h', ..] => Kind::Bz(bzip2::write::BzDecoder::new(Out::default())),
                        [0x1f, 0x8b, ..] => Kind::Gz(flate2::write::GzDecoder::new(Out::default())),
                        [0x28, 0xb5, 0x2f, 0xfd, ..] => Kind::Zst(vec![]),
                        h if h.starts_with(b"PBDEMS2\0") => Kind::Raw(Out::default()),
                        h if h.starts_with(b"HL2DEMO") => return Err("csgo".into()),
                        _ => return Err("not_demo".into()),
                    };
                    feed(&mut k, &head)?;
                    k
                }
            }
            mut k => {
                feed(&mut k, chunk)?;
                k
            }
        });
        Ok(())
    }

    /// step: nechta tikda bir marta o'yinchilar o'rni olinadi (64 tik = 1 soniya).
    pub fn parse(&mut self, step: i32) -> Result<(), String> {
        let bytes = match self.kind.take().ok_or("closed")? {
            Kind::Unknown(_) => return Err("not_demo".into()),
            Kind::Raw(o) => o.0,
            Kind::Bz(mut d) => d.finish().map_err(|_| "broken")?.0,
            Kind::Gz(d) => d.finish().map_err(|_| "broken")?.0,
            Kind::Zst(v) => {
                let mut out = Out::default();
                let mut r = ruzstd::decoding::StreamingDecoder::new(&v[..]).map_err(|_| "broken")?;
                let mut buf = vec![0; 1 << 20];
                loop {
                    let n = r.read(&mut buf).map_err(|_| "broken")?;
                    if n == 0 { break; }
                    out.write_all(&buf[..n]).map_err(err)?;
                }
                out.0
            }
        };
        if !bytes.starts_with(b"PBDEMS2\0") {
            return Err(if bytes.starts_with(b"HL2DEMO") { "csgo" } else { "not_demo" }.into());
        }
        self.run(&bytes, step)
    }

    pub fn meta(&self) -> String {
        self.meta.clone()
    }
    pub fn ticks(&mut self) -> Vec<i32> {
        std::mem::take(&mut self.ticks)
    }
    pub fn who(&mut self) -> Vec<u8> {
        std::mem::take(&mut self.who)
    }
    /// Har qatorga 5 ta son: x, y, z, yaw, health
    pub fn pos(&mut self) -> Vec<f32> {
        std::mem::take(&mut self.pos)
    }
}

fn feed(k: &mut Kind, b: &[u8]) -> Result<(), String> {
    let r = match k {
        Kind::Raw(o) => o.write_all(b),
        Kind::Bz(d) => d.write_all(b),
        Kind::Gz(d) => d.write_all(b),
        Kind::Zst(v) => {
            v.extend_from_slice(b);
            Ok(())
        }
        Kind::Unknown(_) => Ok(()),
    };
    r.map_err(|e| if e.to_string() == "too_big" { "too_big".into() } else { "broken".to_string() })
}

const EVENTS: [&str; 20] = [
    "player_death", "round_start", "round_freeze_end", "round_end", "round_officially_ended", "player_hurt", "weapon_fire",
    "smokegrenade_detonate", "smokegrenade_expired", "flashbang_detonate", "hegrenade_detonate", "inferno_startburn",
    "inferno_expire", "bomb_planted", "bomb_defused", "bomb_exploded", "begin_new_match", "round_announce_match_start",
    "cs_win_panel_match", "player_blind",
];

fn value(v: &Option<Variant>) -> Value {
    match v {
        Some(Variant::Bool(x)) => json!(x),
        Some(Variant::U32(x)) => json!(x),
        Some(Variant::I32(x)) => json!(x),
        Some(Variant::F32(x)) => json!(x),
        Some(Variant::U64(x)) => json!(x.to_string()), // JS da steamid sig'maydi
        Some(Variant::String(x)) => json!(x),
        _ => Value::Null,
    }
}

fn f32s(c: Option<&PropColumn>, n: usize) -> Vec<Option<f32>> {
    match c.and_then(|c| c.data.as_ref()) {
        Some(VarVec::F32(v)) => v.clone(),
        Some(VarVec::I32(v)) => v.iter().map(|x| x.map(|x| x as f32)).collect(),
        Some(VarVec::U32(v)) => v.iter().map(|x| x.map(|x| x as f32)).collect(),
        _ => vec![None; n],
    }
}

impl Demo {
    fn run(&mut self, bytes: &[u8], step: i32) -> Result<(), String> {
        let wanted: Vec<String> = ["X", "Y", "Z", "yaw", "health", "team_num"].iter().map(|s| s.to_string()).collect();
        let other: Vec<String> = ["total_rounds_played", "is_warmup_period"].iter().map(|s| s.to_string()).collect();
        let real = rm_user_friendly_names(&wanted).map_err(err)?;
        let real_other = rm_user_friendly_names(&other).map_err(err)?;
        let mut names = HashMap::default();
        for (r, u) in real.iter().zip(&wanted).chain(real_other.iter().zip(&other)) {
            names.insert(r.clone(), u.clone());
        }
        let huf = Arc::new(create_huffman_lookup_table());
        let out = Parser::new(
            ParserInputs {
                wanted_players: vec![],
                wanted_player_props: real,
                wanted_other_props: real_other,
                real_name_to_og_name: names.into(),
                wanted_events: EVENTS.iter().map(|s| s.to_string()).collect(),
                parse_ents: true,
                wanted_ticks: (0..64 * 60 * 180 / step).map(|i| i * step).collect(),
                parse_projectiles: false,
                only_header: false,
                list_props: false,
                only_convars: false,
                huffman_lookup_table: &huf,
                order_by_steamid: false,
                wanted_prop_states: HashMap::default().into(),
                fallback_bytes: None,
                parse_grenades: false,
                parse_weapons: false,
                vector_props_as_lists: false,
            },
            ParsingMode::ForceSingleThreaded,
        )
        .parse_demo(bytes)
        .map_err(err)?;

        let col = |name: &str| {
            let id = out.prop_controller.prop_infos.iter().find(|p| p.prop_friendly_name == name).map(|p| p.id);
            id.and_then(|i| out.df.get(&i))
        };
        let ticks = match out.df.get(&TICK_ID).and_then(|c| c.data.as_ref()) {
            Some(VarVec::I32(v)) => v.clone(),
            _ => vec![],
        };
        let ids = match out.df.get(&STEAMID_ID).and_then(|c| c.data.as_ref()) {
            Some(VarVec::U64(v)) => v.clone(),
            _ => vec![None; ticks.len()],
        };
        let n = ticks.len();
        let (x, y, z, yaw, hp, team) = (f32s(col("X"), n), f32s(col("Y"), n), f32s(col("Z"), n), f32s(col("yaw"), n), f32s(col("health"), n), f32s(col("team_num"), n));
        let mut index: Vec<u64> = vec![];
        for i in 0..n {
            let (Some(t), Some(id), Some(px), Some(py), Some(tm)) = (ticks[i], ids[i], x[i], y[i], team[i]) else { continue };
            if id == 0 || (tm != 2.0 && tm != 3.0) {
                continue;
            }
            let w = index.iter().position(|&s| s == id).unwrap_or_else(|| {
                index.push(id);
                index.len() - 1
            });
            if w > 63 {
                continue;
            }
            self.ticks.push(t);
            self.who.push(w as u8 | if tm == 3.0 { 128 } else { 0 }); // 128 = CT
            self.pos.extend_from_slice(&[px, py, z[i].unwrap_or(0.0), yaw[i].unwrap_or(0.0), hp[i].unwrap_or(0.0)]);
        }
        let events: Vec<Value> = out.game_events.iter().map(|e| {
            let mut m = Map::new();
            m.insert("e".into(), json!(e.name));
            m.insert("t".into(), json!(e.tick));
            for f in &e.fields {
                if f.name != "tick" && f.data.is_some() {
                    m.insert(f.name.clone(), value(&f.data));
                }
            }
            Value::Object(m)
        }).collect();
        let people = if out.player_md.is_empty() { &out.roster } else { &out.player_md };
        self.meta = json!({
            "header": out.header.unwrap_or_default().into_iter().collect::<HashMap<_, _>>(),
            "players": people.iter().map(|p| json!({"id": p.steamid.map(|s| s.to_string()), "name": p.name, "team": p.team_number})).collect::<Vec<_>>(),
            "index": index.iter().map(|s| s.to_string()).collect::<Vec<_>>(),
            "events": events,
        }).to_string();
        Ok(())
    }
}
