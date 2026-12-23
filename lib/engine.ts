import { DARES, EMOJI, IMPOSTER, KNOW, LIKELY, MATCH, SCRAMBLE, TRIVIA, TRUTHS, WHEEL, WORDS, WRONG, WYR, type Pack } from "./content";
import { gameOf, type GameId } from "./games";

export type Player = { id: string; name: string; tin: string; tz: number };
export type Chat = { id: string; f: string; t: string };
export type State = {
  v: number; name: string; theme: string; decor: string[]; pack: Pack; p: Player[]; acks: Record<string, { sid: string; n: number }>;
  pts: Record<string, number>; chat: Chat[]; game: GameId | null; g: any; used: string[];
};
export type Action = { k: string; [x: string]: any };
export type Ctx = { by: string; now: number; on: string[] };

export const newState = (me: Player, name: string, theme: string): State =>
  ({ v: 1, name, theme, decor: ["plant", "lamp"], pack: "friends", p: [me], acks: {}, pts: {}, chat: [], game: null, g: null, used: [] });

export const shuffle = <T,>(a: readonly T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const one = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];
const uid = () => Math.random().toString(36).slice(2, 8);
export const norm = (s: string) => { const t = s.toLowerCase().normalize("NFC").replace(/[^\p{L}\p{M}\p{N}]/gu, ""); return t.length > 3 && t.endsWith("s") && !t.endsWith("ss") ? t.slice(0, -1) : t; };
export function near(a: string, b: string) {
  if (Math.min(a.length, b.length) < 4) return false;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length] <= 2;
}
const S = 1000;
const add = (pts: Record<string, number>, gain: Record<string, number>) => { const n = { ...pts }; for (const k in gain) n[k] = (n[k] || 0) + gain[k]; return n; };
const packed = <T extends { p?: Pack }>(l: T[], p: Pack) => l.filter((x) => !x.p || x.p === p);
const top = (sc: Record<string, number>) => { const m = Math.max(0, ...Object.values(sc)); return m ? Object.keys(sc).filter((k) => sc[k] === m) : []; };

/* ---------- starting a game ---------- */
function duo(ids: string[], by: string) { const o = ids.filter((x) => x !== by); return ids.includes(by) ? [by, o[0]] : [ids[0], ids[1]]; }
function pollRound(g: any, s: State, now: number) {
  const x = g.qs[g.r]; let q = "", o: string[] = [], c = -1, about = "";
  if (g.m === "wyr") { q = "Would you rather"; o = x; }
  if (g.m === "likely") { q = `Who is most likely to ${x}?`; o = g.ids.map((i: string) => s.p.find((p) => p.id === i)?.name ?? "Someone"); }
  if (g.m === "match" || g.m === "trivia") { q = x.q; o = x.o; c = x.c ?? -1; }
  if (g.m === "know") { about = g.ids[g.r % g.ids.length]; q = x.q.replaceAll("{n}", s.p.find((p) => p.id === about)?.name ?? "they"); o = x.o; }
  return { ...g, q, o, c, about, ans: {}, show: false, gain: {}, end: now + (g.m === "trivia" ? 18 : 40) * S };
}
function raceRound(g: any, now: number) {
  let q = "", a: string[] = [], hint = "";
  if (g.m === "emoji") { const x = g.qs[g.r]; q = x[0]; a = x[1].split("|"); hint = x[2]; }
  if (g.m === "scramble") { const w = g.qs[g.r]; do q = shuffle([...w]).join(""); while (q === w); a = [w]; hint = `${w.length} letters`; }
  if (g.m === "maths") { const d = 2 + g.r, x = 3 + Math.floor(Math.random() * (6 + d * 2)), y = 2 + Math.floor(Math.random() * (4 + d)); const t = one(["+", "−", "×"]); const hi = Math.max(x * 3, y), lo = Math.min(x * 3, y); q = t === "×" ? `${x} × ${y}` : t === "+" ? `${x * 7} + ${y * 6}` : `${hi * 2} − ${lo}`; a = [String(t === "×" ? x * y : t === "+" ? x * 7 + y * 6 : hi * 2 - lo)]; }
  return { ...g, q, a, hint, tries: [], win: "", show: false, end: now + 40 * S };
}
function drawRound(g: any, s: State): any {
  const opts = shuffle(WORDS.filter((w) => !s.used.includes(w) && !g.seen.includes(w))).slice(0, 3);
  return { ...g, key: uid(), ph: "pick", artist: g.ids[g.r % g.ids.length], opts, seen: [...g.seen, ...opts], word: "", end: 0, got: [], guesses: [] };
}
function spy(g: any, s: State, now: number) {
  const [cat, words] = one(IMPOSTER.filter((c) => c[0] !== g.cat)), ids = shuffle(g.ids as string[]);
  return { ...g, cat, word: one(words), imp: one(ids), order: ids.length < 5 ? [...ids, ...ids] : ids, turn: 0, clues: [], votes: {}, ph: "clue", end: now + 45 * S };
}
function start(id: GameId, s: State, c: Ctx): any {
  const ids = s.p.map((p) => p.id).filter((x) => c.on.includes(x)), base = { ids, sc: {} as Record<string, number>, r: 0, over: false, best: [] as string[] };
  switch (id) {
    case "ttt": return { ...base, duo: duo(ids, c.by), b: Array(9).fill(0), turn: 0, first: 0, win: 0, line: [], tally: {} };
    case "c4": return { ...base, duo: duo(ids, c.by), b: Array(42).fill(0), turn: 0, first: 0, win: 0, line: [], tally: {}, last: -1 };
    case "rps": return { ...base, duo: duo(ids, c.by), pick: {}, show: false, score: [0, 0], log: [] };
    case "wyr": return pollRound({ ...base, m: "wyr", n: 8, qs: shuffle(WYR).slice(0, 8) }, s, c.now);
    case "likely": return pollRound({ ...base, m: "likely", n: 8, qs: shuffle(LIKELY).slice(0, 8) }, s, c.now);
    case "match": return pollRound({ ...base, m: "match", n: 8, qs: shuffle(MATCH).slice(0, 8) }, s, c.now);
    case "trivia": return pollRound({ ...base, m: "trivia", n: 10, qs: shuffle(TRIVIA).slice(0, 10) }, s, c.now);
    case "know": { const n = ids.length < 5 ? ids.length * Math.ceil(6 / ids.length) : ids.length, own = shuffle(KNOW.filter((q) => q.p === s.pack)), any = shuffle(KNOW.filter((q) => !q.p)); return pollRound({ ...base, m: "know", n, qs: shuffle([...own.slice(0, Math.floor(n / 2)), ...any]).slice(0, n) }, s, c.now); }
    case "emoji": return raceRound({ ...base, m: "emoji", n: 8, qs: shuffle(EMOJI).slice(0, 8) }, c.now);
    case "scramble": return raceRound({ ...base, m: "scramble", n: 8, qs: shuffle(SCRAMBLE).slice(0, 8) }, c.now);
    case "maths": return raceRound({ ...base, m: "maths", n: 8, qs: [] }, c.now);
    case "wrong": return { ...base, n: 4, qs: shuffle(WRONG).slice(0, 4), ph: "write", txt: {}, ord: [], votes: {}, end: c.now + 75 * S };
    case "imposter": return spy({ ...base, n: 3 }, s, c.now);
    case "draw": return drawRound({ ...base, n: ids.length < 4 ? ids.length * 2 : ids.length, seen: [], log: [] }, s);
    case "brain": return { ...base, duo: duo(ids, c.by), hist: [], w: {}, won: false };
    case "tod": return { ...base, turn: 0, kind: "", q: "", seen: [] };
    case "wheel": return { ...base, i: -1, spins: 0 };
    case "story": return { ...base, turn: 0, words: [] };
    case "photo": return { ...base, cam: {}, at: 0, shot: 0 };
  }
}

/* ---------- boards ---------- */
const T3 = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
export function line4(b: number[]) {
  for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) { const v = b[r * 7 + c]; if (v) for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) { const l = [0, 1, 2, 3].map((k) => [r + dr * k, c + dc * k]); if (l.every(([y, x]) => y < 6 && x >= 0 && x < 7 && b[y * 7 + x] === v)) return l.map(([y, x]) => y * 7 + x); } }
  return null;
}
const need = (g: any, on: string[], ids = g.ids) => ids.filter((i: string) => on.includes(i));
const finish = (s: State, g: any, best = top(g.sc)): State => ({ ...s, g: { ...g, over: true, best }, pts: add(s.pts, Object.fromEntries(best.map((b) => [b, 2]))) });
const gain = (s: State, g: any, m: Record<string, number>): State => ({ ...s, g: { ...g, sc: add(g.sc, m), gain: m }, pts: add(s.pts, m) });

/** The rules. Pure, and only run on the device of whoever made the room; everyone else receives the result. */
export function reduce(s: State, a: Action, c: Ctx): State {
  const { by, now, on } = c;
  if (a.k === "chat") return { ...s, chat: [...s.chat, { id: uid(), f: by, t: String(a.t).slice(0, 300) }].slice(-40) };
  if (a.k === "room") return { ...s, theme: a.theme ?? s.theme, decor: a.decor ?? s.decor, name: a.name ? String(a.name).slice(0, 28) : s.name, pack: a.pack ?? s.pack };
  if (a.k === "home") return { ...s, game: null, g: null };
  if (a.k === "zero") return { ...s, pts: {} };
  if (a.k === "drop") return { ...s, p: s.p.filter((p) => p.id !== a.id) };
  if (a.k === "game") {
    const G = gameOf(a.g), here = s.p.filter((p) => on.includes(p.id)).length;
    if (a.g !== "photo" && (!G || here < G.min || here > G.max)) return s;
    const g = start(a.g, s, c); return { ...s, game: a.g, g, used: a.g === "draw" ? [...s.used, ...g.opts].slice(-45) : s.used };
  }
  const g = s.g; if (!s.game || !g || g.over) return s;
  const setG = (x: any): State => ({ ...s, g: { ...g, ...x } });
  // Everyone here now. Used between rounds, so latecomers get dealt in.
  const all = () => [...g.ids, ...on.filter((i) => !g.ids.includes(i) && s.p.some((p) => p.id === i))].filter((i) => on.includes(i));

  if (s.game === "ttt" || s.game === "c4") {
    const me = g.duo.indexOf(by);
    if (a.k === "cell" && !g.win && me === g.turn) {
      const b = [...g.b]; let i = a.i as number;
      if (s.game === "c4") { let r = 5; while (r >= 0 && b[r * 7 + i]) r--; if (r < 0) return s; i = r * 7 + i; }
      if (b[i]) return s; b[i] = me + 1;
      const l = s.game === "ttt" ? T3.find((t) => t.every((k) => b[k] === me + 1)) : line4(b);
      if (l) return { ...setG({ b, last: i, win: me + 1, line: l, tally: add(g.tally, { [by]: 1 }) }), pts: add(s.pts, { [by]: 1 }) };
      return setG({ b, last: i, turn: 1 - me, win: b.every(Boolean) ? 3 : 0 });
    }
    if (a.k === "again" && (g.win || !on.includes(g.duo[g.turn]))) {
      const d = [...g.duo], q = all().filter((x) => !d.includes(x)), out = g.win === 1 ? 1 : g.win === 2 ? 0 : g.first;
      if (q.length) d[out] = q[g.r % q.length];
      return setG({ duo: d, b: g.b.map(() => 0), win: 0, line: [], last: -1, first: 1 - g.first, turn: 1 - g.first, r: g.r + 1, ids: all() });
    }
  }
  if (s.game === "rps") {
    const me = g.duo.indexOf(by);
    if (a.k === "cell" && me >= 0 && !g.show && g.pick[by] === undefined) {
      const pick = { ...g.pick, [by]: a.i }; if (Object.keys(pick).length < 2) return setG({ pick });
      const d = (pick[g.duo[0]] - pick[g.duo[1]] + 3) % 3, w = d === 0 ? -1 : d === 1 ? 0 : 1, score = g.score.map((x: number, i: number) => x + (i === w ? 1 : 0));
      const n = setG({ pick, show: true, w, score }); return score[w] === 3 ? finish(n, n.g, [g.duo[w]]) : n;
    }
    if (a.k === "next" && g.show) return setG({ pick: {}, show: false });
  }
  if ("m" in g && "ans" in g) {
    const reveal = (ans: Record<string, number>): State => {
      const m: Record<string, number> = {}, e = Object.entries(ans);
      if (g.m === "trivia") e.forEach(([i, x]) => x === g.c && (m[i] = 1));
      if (g.m === "know" && ans[g.about] !== undefined) e.forEach(([i, x]) => i !== g.about && x === ans[g.about] && (m[i] = 1));
      if (g.m === "match") e.forEach(([i, x]) => { const k = e.filter(([j, y]) => j !== i && y === x).length; if (k) m[i] = k; });
      return gain(s, { ...g, ans, show: true }, m);
    };
    if (a.k === "cell" && !g.show && a.r === g.r && g.ans[by] === undefined) { const ans = { ...g.ans, [by]: a.i }; return need(g, on).every((i: string) => ans[i] !== undefined) ? reveal(ans) : setG({ ans }); }
    if (a.k === "tick" && !g.show && (now >= g.end || (Object.keys(g.ans).length && need(g, on).every((i: string) => g.ans[i] !== undefined)))) return reveal(g.ans);
    if (a.k === "next" && g.show && a.r === g.r) { const n = { ...g, r: g.r + 1, ids: g.m === "know" ? g.ids : all() }; return n.r >= g.n ? finish(s, g, g.m === "wyr" || g.m === "likely" ? [] : undefined) : { ...s, g: pollRound(n, s, now) }; }
  }
  if ("m" in g && "tries" in g) {
    if (a.k === "say" && !g.show && a.r === g.r && norm(a.t)) {
      const x = norm(a.t), ok = g.a.some((y: string) => norm(y) === x), tries = [...g.tries, { f: by, t: String(a.t).slice(0, 40), ok }].slice(-12);
      return ok ? gain(s, { ...g, tries, show: true, win: by }, { [by]: 1 }) : setG({ tries });
    }
    if (a.k === "tick" && !g.show && now >= g.end) return setG({ show: true });
    if (a.k === "next" && g.show && a.r === g.r) { const n = { ...g, r: g.r + 1, ids: all() }; return n.r >= g.n ? finish(s, g) : { ...s, g: raceRound(n, now) }; }
  }
  if (s.game === "wrong") {
    const vote = (txt: any): State => Object.keys(txt).length < 2 ? setG({ txt, ph: "show", ord: Object.keys(txt), votes: {} }) : setG({ txt, ph: "vote", ord: shuffle(Object.keys(txt)), end: now + 45 * S });
    const tally = (votes: any): State => { const m: Record<string, number> = {}; Object.values(votes).forEach((v: any) => (m[v] = (m[v] || 0) + 1)); return gain(s, { ...g, votes, ph: "show" }, m); };
    if (a.k === "say" && g.ph === "write" && a.r === g.r && String(a.t).trim()) { const txt = { ...g.txt, [by]: String(a.t).trim().slice(0, 90) }; return need(g, on).every((i: string) => txt[i]) ? vote(txt) : setG({ txt }); }
    if (a.k === "vote" && g.ph === "vote" && a.id !== by && g.ord.includes(a.id) && !g.votes[by]) { const votes = { ...g.votes, [by]: a.id }; return need(g, on).every((i: string) => votes[i]) ? tally(votes) : setG({ votes }); }
    if (a.k === "tick" && now >= g.end) { if (g.ph === "write") return vote(g.txt); if (g.ph === "vote") return tally(g.votes); }
    if (a.k === "next" && g.ph === "show" && a.r === g.r) return g.r + 1 >= g.n ? finish(s, g) : setG({ r: g.r + 1, ids: all(), ph: "write", txt: {}, ord: [], votes: {}, gain: {}, end: now + 75 * S });
  }
  if (s.game === "imposter") {
    const after = (x: any): State => (g.turn + 1 >= g.order.length ? setG({ ...x, turn: g.turn + 1, ph: "vote", end: now + 90 * S }) : setG({ ...x, turn: g.turn + 1, end: now + 45 * S }));
    const count = (votes: Record<string, string>): State => {
      const m: Record<string, number> = {}; Object.values(votes).forEach((v) => (m[v] = (m[v] || 0) + 1));
      const hi = Math.max(0, ...Object.values(m)), lead = Object.keys(m).filter((k) => m[k] === hi), caught = lead.length === 1 && lead[0] === g.imp;
      return gain(s, { ...g, votes, ph: "show", caught }, caught ? Object.fromEntries(g.ids.filter((i: string) => i !== g.imp).map((i: string) => [i, 1])) : { [g.imp]: 3 });
    };
    if (a.k === "say" && g.ph === "clue" && g.order[g.turn] === by && String(a.t).trim()) return after({ clues: [...g.clues, { f: by, t: String(a.t).trim().split(/\s+/).slice(0, 3).join(" ").slice(0, 30) }] });
    if (a.k === "tick" && g.ph === "clue" && (now >= g.end || !on.includes(g.order[g.turn]))) return after({ clues: [...g.clues, { f: g.order[g.turn], t: "…" }] });
    if (a.k === "vote" && g.ph === "vote" && a.id !== by && g.ids.includes(by) && g.ids.includes(a.id) && !g.votes[by]) { const votes = { ...g.votes, [by]: a.id }; return need(g, on).every((i: string) => votes[i]) ? count(votes) : setG({ votes }); }
    if (a.k === "tick" && g.ph === "vote" && now >= g.end) return count(g.votes);
    if (a.k === "next" && g.ph === "show" && a.r === g.r) return g.r + 1 >= g.n || all().length < 3 ? finish(s, g) : { ...s, g: spy({ ...g, r: g.r + 1, ids: all() }, s, now) };
  }
  if (s.game === "draw") {
    const end = (x: any = {}): State => setG({ ...x, ph: "end", log: [...g.log, { word: g.word, ok: (x.got ?? g.got).length > 0 }] });
    if (a.k === "word" && g.ph === "pick" && by === g.artist && g.opts.includes(a.w)) return setG({ ph: "draw", word: a.w, end: now + 90 * S });
    if (a.k === "say" && g.ph === "draw" && by !== g.artist && !g.got.includes(by) && a.r === g.r) {
      const x = norm(a.t), y = norm(g.word); if (!x) return s;
      const hit = x === y ? 2 : near(x, y) ? 1 : 0, guesses = [...g.guesses, { f: by, t: String(a.t).slice(0, 40), hit }].slice(-20);
      if (hit < 2) return setG({ guesses });
      const got = [...g.got, by], n = gain(s, { ...g, guesses, got }, { [by]: Math.max(1, 4 - got.length), [g.artist]: 1 });
      return need(g, on).every((i: string) => i === g.artist || got.includes(i)) ? { ...n, g: { ...n.g, ph: "end", log: [...g.log, { word: g.word, ok: true }] } } : n;
    }
    if (a.k === "tick" && g.ph === "draw" && (now >= g.end || !on.includes(g.artist))) return end();
    if (a.k === "tick" && g.ph === "pick" && !on.includes(g.artist)) return { ...s, g: drawRound({ ...g, r: g.r + 1 }, s) };
    if (a.k === "next" && g.ph === "end" && a.r === g.r) return g.r + 1 >= g.n ? finish(s, g) : { ...s, g: drawRound({ ...g, r: g.r + 1 }, s) };
  }
  if (s.game === "brain" && a.k === "say" && a.r === g.hist.length && g.duo.includes(by) && !g.w[by] && norm(a.t)) {
    const w = { ...g.w, [by]: String(a.t).trim().slice(0, 24) }; if (Object.keys(w).length < 2) return setG({ w });
    const pair = g.duo.map((d: string) => w[d]), won = norm(pair[0]) === norm(pair[1]), n = setG({ w: {}, hist: [...g.hist, pair], won });
    return won ? finish(n, n.g, g.duo) : n;
  }
  if (s.game === "tod") {
    const who = g.ids[g.turn % g.ids.length], next = { turn: g.turn + 1, kind: "", q: "", ids: all() };
    const deal = (kind: string) => { const l = packed(kind === "truth" ? TRUTHS : DARES, s.pack).map((x) => x.q), f = l.filter((x) => !g.seen.includes(x)); const q = one(f.length ? f : l); return setG({ kind, q, seen: [...(f.length ? g.seen : []), q] }); };
    if (a.k === "kind" && by === who && !g.kind) return deal(a.v);
    if (a.k === "swap" && by === who && g.kind) return deal(g.kind);
    if (a.k === "done" && by === who && g.kind) return gain(s, { ...g, ...next }, { [by]: 1 });
    if (a.k === "skip" && by === who) return setG(next);
    if (a.k === "tick" && !on.includes(who)) return setG(next);
  }
  if (s.game === "wheel" && a.k === "spin") return setG({ i: Math.floor(Math.random() * WHEEL.length), spins: g.spins + 1 });
  if (s.game === "story") {
    if (a.k === "say" && g.ids[g.turn % g.ids.length] === by && String(a.t).trim()) return setG({ words: [...g.words, String(a.t).trim().split(/\s+/)[0].slice(0, 24)], turn: g.turn + 1 });
    if (a.k === "tick" && !on.includes(g.ids[g.turn % g.ids.length])) return setG({ turn: g.turn + 1, ids: all() });
    if (a.k === "end" && g.words.length > 3) return finish(s, g, []);
  }
  if (s.game === "photo") {
    if (a.k === "cam") return setG({ cam: { ...g.cam, [by]: a.v } });
    if (a.k === "shoot") return setG({ at: now + 5 * S, shot: g.shot + 1 });
  }
  return s;
}
