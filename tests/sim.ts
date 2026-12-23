import { WILD, SUDDEN, twistOf, newState, reduce, line4, nightScore, petNow, type State } from "../lib/engine";
import { readLink } from "../lib/tv";
import { GAMES } from "../lib/games";
const P = (n: number) => Array.from({ length: n }, (_, i) => ({ id: "p" + i, name: "N" + i, tin: "sea", tz: 0 }));
let bad = 0; const ok = (c: any, m: string) => { if (!c) { bad++; console.log("FAIL", m); } };
for (const G of GAMES) for (const n of [G.min, Math.min(G.max, 4), G.max]) for (let rep = 0; rep < 15; rep++) {
  let s: State = { ...newState(P(1)[0], "r", "morning"), p: P(n), pack: rep % 2 ? "couples" : "friends" }, now = 1e6; const on = s.p.map((p) => p.id); const go = (a: any, by: string) => { s = reduce(s, a, { by, now, on }); };
  go({ k: "game", g: G.id }, "p0"); ok(s.game === G.id, G.id + " starts"); let i = 0;
  while (s.g && !s.g.over && i++ < 9000) { const g = s.g; now += rep % 5 === 0 ? 3000 : 200; const w = on[i % n];
    if (rep % 3 === 0 && i % 7 === 0) go({ k: "tick" }, "p0");
    if (["ttt", "c4"].includes(G.id)) { if (g.win) { if (G.id === "c4" && g.win < 3) ok(line4(g.b), "c4 line"); if (g.r > 5) break; go({ k: "again" }, w); } else go({ k: "cell", i: Math.floor(Math.random() * (G.id === "ttt" ? 9 : 7)) }, w); }
    else if (G.id === "rps") g.show ? go({ k: "next" }, w) : go({ k: "cell", i: Math.floor(Math.random() * 3) }, w);
    else if (g.ans) g.show ? go({ k: "next", r: g.r }, w) : go({ k: "cell", i: Math.floor(Math.random() * g.o.length), r: g.r }, w);
    else if (g.tries) g.show ? go({ k: "next", r: g.r }, w) : go({ k: "say", t: Math.random() < 0.3 ? g.a[0] : "zzz", r: g.r }, w);
    else if (G.id === "pairs") { now += 1600; go({ k: "cell", i: Math.floor(Math.random() * 16) }, g.ids[(g.open.length === 2 ? g.turn + 1 : g.turn) % n]); }
    else if (G.id === "lane") { const o = g.ids[g.r % n]; if (g.ph === "pick") go(i % 5 ? { k: "share", img: "data:image/jpeg;base64,AA", ask: "", story: "x" } : { k: "pass" }, o); else if (g.ph === "guess") go({ k: "say", t: "y", r: g.r }, w); else if (g.ph === "judge") { go({ k: "yes", id: on[i % n] }, o); go({ k: "judged" }, o); } else go({ k: "next", r: g.r }, w); }
    else if (["wrong", "meme"].includes(G.id)) g.ph === "write" ? go({ k: "say", t: "x" + i, r: g.r }, w) : g.ph === "vote" ? go({ k: "vote", id: on[Math.floor(Math.random() * n)] }, w) : go({ k: "next", r: g.r }, w);
    else if (G.id === "imposter") { if (g.ph === "clue") go({ k: "say", t: "hint" }, g.order[g.turn]); else if (g.ph === "vote") go({ k: "vote", id: on[Math.floor(Math.random() * n)] }, w); else go({ k: "next", r: g.r }, w); }
    else if (G.id === "draw") { if (g.ph === "pick") go({ k: "word", w: g.opts[0] }, g.artist); else if (g.ph === "draw") go({ k: "say", t: Math.random() < 0.4 ? g.word : "nope", r: g.r }, w); else go({ k: "next", r: g.r }, w); }
    else if (G.id === "brain") go({ k: "say", t: i > 8 ? "same" : "w" + Math.random(), r: g.hist.length }, w);
    else if (G.id === "tod") { if (i > 60) break; g.kind ? go({ k: i % 3 ? "done" : "swap" }, w) : go({ k: "kind", v: i % 2 ? "truth" : "dare" }, w); ok(!s.g.kind || s.g.q, "tod q"); }
    else if (G.id === "wheel") { if (i > 5) break; go({ k: "spin" }, w); }
    else if (G.id === "story") i > 40 ? go({ k: "end" }, w) : go({ k: "say", t: "word" }, w);
  }
  ok(i < 9000, `${G.id} n=${n} finishes`); ok(JSON.stringify(s).length < 60000, G.id + " size"); if (n === G.max && rep === 0) console.log(G.id, "steps", i, "over", !!s.g?.over);
}
// someone leaves mid-round: nobody gets stuck
{ let s: State = { ...newState(P(1)[0], "r", "morning"), p: P(3) }, now = 1e6; const all = ["p0", "p1", "p2"]; s = reduce(s, { k: "game", g: "wyr" }, { by: "p0", now, on: all }); s = reduce(s, { k: "cell", i: 0, r: 0 }, { by: "p0", now, on: all }); s = reduce(s, { k: "cell", i: 1, r: 0 }, { by: "p1", now, on: all }); ok(!s.g.show, "waits"); s = reduce(s, { k: "tick" }, { by: "p0", now, on: ["p0", "p1"] }); ok(s.g.show, "leaver does not block"); }
{ const on = ["p0", "p1", "p2", "p3"]; let s: State = { ...newState(P(1)[0], "r", "morning"), p: P(4), pts: { p0: 50 } }, now = 1e6; const go = (a: any, by = "p0") => { s = reduce(s, a, { by, now, on }); };
  go({ k: "night", games: ["trivia", "scramble", "rps"], teams: true }); ok(s.night && s.game === "trivia" && Object.keys(s.night.teams!).length === 4, "night starts with teams"); go({ k: "nightgo" }); ok(s.game === "trivia", "cannot skip mid game");
  let c = 0; while (!s.night!.done && c++ < 4000) { const g = s.g, w = on[c % 4]; if (g.over) go({ k: "nightgo" }, w); else if (g.ans) g.show ? go({ k: "next", r: g.r }, w) : go({ k: "cell", i: c % 4, r: g.r }, w); else if (g.tries) g.show ? go({ k: "next", r: g.r }, w) : go({ k: "say", t: g.a[0], r: g.r }, w); else g.show ? go({ k: "next" }, w) : go({ k: "cell", i: Math.floor(Math.random() * 3) }, w); }
  ok(s.night!.done && s.night!.i === 3, "night ends"); const sc = nightScore(s); ok(sc.p0 < 40, "earlier points do not count"); go({ k: "nighttie" }); ok(!s.night!.done && s.game, "tie-break"); go({ k: "nightend" }); ok(!s.night, "called off");
  go({ k: "pet", v: "new", kind: "frog", name: "Bun" }); const coins = s.coins; go({ k: "pet", v: "feed" }); ok(s.coins === coins - 1 && s.pet!.food > 80, "feeding"); now += 100 * 36e5; ok(petNow(s.pet!, now).food === 0, "gets hungry"); go({ k: "pet", v: "hat", hat: "crown" }); ok(s.pet!.hat === "", "hat locked"); go({ k: "own", a: "A", b: "B" }); go({ k: "game", g: "wyr" }); ok(s.g.qs.some((q: any) => q[0] === "A"), "own question used"); }
let seen = new Set<string>(), ext = 0, neg = 0;
for (const id of WILD) for (let rep = 0; rep < 60; rep++) { const n = 4, on = P(n).map((p) => p.id); let s: State = { ...newState(P(1)[0], "r", "morning"), p: P(n) }, now = 1e6; const go = (a: any, by: string) => { s = reduce(s, a, { by, now, on }); };
  go({ k: "line", g: id }, "p0"); ok(s.lineup && !s.game, id + " lines up"); go({ k: "twist", w: "wild" }, "p1"); go({ k: "twist", w: "sudden" }, "p2"); for (const p of ["p1", "p2"]) go({ k: "ready" }, p); ok(!s.game, id + " waits for all"); go({ k: "ready" }, "p3"); ok(s.game === id && !s.lineup && s.g.wild, id + " starts when all ready"); let i = 0;
  while (s.g && !s.g.over && i++ < 9000) { const g = s.g, w = on[Math.floor(Math.random() * n)]; now += 200; if (twistOf(g)) seen.add(twistOf(g)); if (g.tied) { ext++; ok(SUDDEN.includes(id), "sudden only where allowed"); } if (Object.values(g.sc).some((x: any) => x < 0)) neg++;
    if (g.ans) g.show ? go({ k: "next", r: g.r }, w) : go({ k: "cell", i: Math.floor(Math.random() * g.o.length), r: g.r }, w); else if (g.tries) g.show ? go({ k: "next", r: g.r }, w) : go({ k: "say", t: Math.random() < 0.5 ? g.a[0] : "zzz", r: g.r }, w);
    else if (["wrong", "meme"].includes(id)) g.ph === "write" ? go({ k: "say", t: "x" + i, r: g.r }, w) : g.ph === "vote" ? go({ k: "vote", id: on[Math.floor(Math.random() * n)] }, w) : go({ k: "next", r: g.r }, w);
    else if (id === "imposter") g.ph === "clue" ? go({ k: "say", t: "hint" }, g.order[g.turn]) : g.ph === "vote" ? go({ k: "vote", id: on[Math.floor(Math.random() * n)] }, w) : go({ k: "next", r: g.r }, w);
    else if (id === "draw") g.ph === "pick" ? go({ k: "word", w: g.opts[0] }, g.artist) : g.ph === "draw" ? go({ k: "say", t: Math.random() < 0.4 ? g.word : "nope", r: g.r }, w) : go({ k: "next", r: g.r }, w); }
  ok(i < 9000, id + " finishes with twists"); }
ok(seen.size === 3, "all twists turn up " + [...seen]); ok(ext > 0, "sudden death happens"); ok(neg === 0, "no negative scores"); console.log("twists", [...seen].join(), "sudden steps", ext);
{ const on = ["p0", "p1"]; let s: State = { ...newState(P(1)[0], "r", "morning"), p: P(2) }, now = 1e6; const go = (a: any, by = "p0") => { s = reduce(s, a, { by, now, on }); }, V = (n: number) => "abcdefghij" + n;
  go({ k: "tvadd", v: "<script>" }); ok(!s.tv, "tv refuses junk"); go({ k: "tune", t: "slow" }); go({ k: "tvadd", v: V(1), t: "One" }); ok(s.tv?.play && !s.tune, "tv starts, jukebox stops"); go({ k: "tvadd", v: V(2) }, "p1"); go({ k: "tvadd", v: V(3) }, "p1"); ok(s.tv!.q.length === 2 && s.tv!.q[0].by === "p1", "queue");
  now += 31200; go({ k: "tvpause" }); ok(Math.abs(s.tv!.pos - 30) < 0.1, "pause keeps the place"); now += 5e4; go({ k: "tvplay" }); ok(Math.abs((now - s.tv!.at) / 1000 - 30) < 0.1, "resume from there"); const id = s.tv!.now!.id; go({ k: "tvskip", id }); go({ k: "tvskip", id }, "p1"); ok(s.tv!.now!.v === V(2) && s.tv!.q.length === 1, "two people skipping skips once"); go({ k: "tvname", id: s.tv!.now!.id, t: "Two" }); ok(s.tv!.now!.t === "Two", "name fills in"); go({ k: "tune", t: "slow" }); ok(s.tune && !s.tv!.play, "jukebox pauses the tv"); go({ k: "tvplay" }); ok(!s.tune, "tv stops the jukebox");
  go({ k: "song", v: V(2), t: "Two" }); go({ k: "tvrm", id: s.tv!.q[0].id }); go({ k: "tvskip", id: s.tv!.now!.id }); ok(!s.tv && s.song?.v === V(2), "off at the end, our song stays"); for (let i = 0; i < 40; i++) go({ k: "tvadd", v: V(i % 10) }); ok(s.tv!.q.length === 30, "queue has a limit"); go({ k: "tvoff" }); ok(!s.tv, "off"); go({ k: "tvplay" }); ok(!s.tv, "nothing to play"); }
for (const [l, w] of [["https://youtu.be/dQw4w9WgXcQ?si=x", 1], ["look https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=RD1 lol", 1], ["m.youtube.com/watch?v=dQw4w9WgXcQ", 1], ["https://music.youtube.com/watch?v=dQw4w9WgXcQ", 1], ["https://youtube.com/shorts/dQw4w9WgXcQ", 1], ["https://www.youtube.com/playlist?list=PL1", 0], ["https://open.spotify.com/track/1", 0], ["https://evil.com/youtube.com/watch?v=dQw4w9WgXcQ", 1], ["https://notyoutube.com/watch?v=dQw4w9WgXcQ", 0], ["", 0]] as const) ok("v" in readLink(l) === !!w, "link " + l);
console.log("failures", bad);
