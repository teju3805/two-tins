"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { WHEEL } from "@/lib/content";
import { TWISTS, norm, twistOf } from "@/lib/engine";
import { gameOf } from "@/lib/games";
import { type Room } from "@/lib/useRoom";
import { logGame, track } from "@/lib/store";
import { twang } from "./Thread";
import { party } from "./Fun";
import { Pad, PENS } from "./Pad";
import { GroupPhoto } from "./GroupPhoto";
import { LaneGame, PairsGame, Scene } from "./MoreGames";
import { NightBar, Standings } from "./Night";

const useOnce = (on: boolean, f: () => void) => { const was = useRef(on); useEffect(() => { if (on && !was.current) f(); was.current = on; }); };
function useLeft(room: Room, end: number, live: boolean) { const [l, set] = useState(99); useEffect(() => { if (!live) return; const f = () => set(Math.max(0, Math.ceil((end - room.now()) / 1000))); f(); const t = setInterval(f, 250); return () => clearInterval(t); }, [end, live]); return l; } // eslint-disable-line
const Clock = ({ l }: { l: number }) => <span className={l < 6 ? "clock hot" : "clock"} role="timer">{l}s</span>;
const Next = ({ room, last }: { room: Room; last: boolean }) => <button className="btn" onClick={() => room.act({ k: "next", r: room.state!.g.r })}>{last ? "See the result" : "Next"}</button>;
const Dots = ({ n, at }: { n: number; at: number }) => <div className="steps" role="img" aria-label={`Round ${at + 1} of ${n}`}>{Array.from({ length: n }, (_, i) => <i key={i} className={i === at ? "at" : i < at ? "ok" : ""} />)}</div>;
const names = (l: string[]) => (l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " and " + l.at(-1));
const Said = ({ room, ids, done, verb }: { room: Room; ids: string[]; done: string[]; verb: string }) => { const w = ids.filter((i) => room.on.includes(i) && !done.includes(i)).map((i) => (i === room.id ? "you" : room.nameOf(i))); return <p className="wait" aria-live="polite">{w.length ? `Waiting for ${names(w)} ${verb}.` : ""}</p>; };
export function Score({ room, sc, best = [] }: { room: Room; sc: Record<string, number>; best?: string[] }) {
  const rows = Object.entries(sc).sort((a, b) => b[1] - a[1]); if (!rows.length) return null;
  return <ol className="score">{rows.map(([i, n]) => <motion.li layout key={i} className={best.includes(i) ? "best" : ""}><span>{room.nameOf(i)}{i === room.id && " (you)"}</span><b>{n}</b></motion.li>)}</ol>;
}
function Say({ onSay, label, max = 40, btn = "Send" }: { onSay: (t: string) => string | void; label: string; max?: number; btn?: string }) {
  const [t, setT] = useState(""), [err, setErr] = useState("");
  return <><form className="say" onSubmit={(e) => { e.preventDefault(); if (!t.trim()) return; const x = onSay(t.trim()); if (x) setErr(x); else { setT(""); setErr(""); } }}><input value={t} maxLength={max} onChange={(e) => { setT(e.target.value); setErr(""); }} aria-label={label} placeholder={label} autoComplete="off" enterKeyHint="send" /><button className="btn">{btn}</button></form>{err && <p className="err" role="alert">{err}</p>}</>;
}

export function GameView({ room, share, invite }: { room: Room; share?: (b: Blob, c: string) => Promise<void>; invite?: ReactNode }) {
  const s = room.state!, g = s.g, G = gameOf(s.game!);
  useOnce(!!g.over, () => { track("played"); logGame(s.game!, g.best.includes(room.id)); if (new Date().getHours() < 4) track("night"); if (g.best.includes(room.id)) { track("won"); if (s.game === "trivia") track("trivia"); if (s.game === "brain") track("duo"); } if (g.best.includes(room.id)) party(); [262, 330, 392].forEach((h, i) => setTimeout(() => twang(h), i * 130)); });
  const again = () => room.act({ k: "game", g: s.game, wild: !!g.wild, sudden: !!g.sudden });
  if (g.over) {
    const mine = g.best.includes(room.id), who = g.best.map((i: string) => (i === room.id ? "you" : room.nameOf(i)));
    const head = s.game === "brain" ? `${g.hist.at(-1)[0]}!` : s.game === "story" ? "The end." : g.best.length === 0 ? "That's the lot." : g.best.length > 1 ? `A tie between ${names(who)}.` : mine ? "You win." : `${who[0]} wins.`;
    return <section className="panel over"><motion.h2 initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", bounce: 0.5 }}>{head}</motion.h2>
      {s.game === "brain" && <p>{g.hist.length === 1 ? "First try. Are you two even separate people?" : `Same word, ${g.hist.length} rounds in.`}</p>}
      {s.game === "story" && <><p className="tale">{g.words.join(" ")}.</p><Copy text={g.words.join(" ") + "."} /></>}
      {s.game === "draw" && <ul className="tags">{g.log.map((l: any, i: number) => <li key={i} className={l.ok ? "ok" : ""}>{l.word}</li>)}</ul>}
      <Score room={room} sc={g.sc} best={g.best} />
      {s.night ? <><h3>The night so far</h3><Standings room={room} /><div className="foot"><button className="btn" onClick={() => room.act({ k: "nightgo" })}>{s.night.i + 1 >= s.night.games.length ? "Crown the winner" : `Next: ${gameOf(s.night.games[s.night.i + 1])?.name}`}</button></div></> : <div className="foot"><button className="btn" onClick={again}>Play again</button><button className="btn quiet" onClick={() => room.act({ k: "home" })}>Pick another game</button></div>}</section>;
  }
  const body: Record<string, () => ReactNode> = { ttt: () => <Board room={room} />, c4: () => <Board room={room} />, rps: () => <Rps room={room} />, wyr: () => <Poll room={room} />, know: () => <Poll room={room} />, likely: () => <Poll room={room} />, match: () => <Poll room={room} />, trivia: () => <Poll room={room} />, emoji: () => <Race room={room} />, scramble: () => <Race room={room} />, maths: () => <Race room={room} />, wrong: () => <Wrong room={room} />, meme: () => <Wrong room={room} />, film: () => <Race room={room} />, pairs: () => <><PairsGame room={room} /><Score room={room} sc={g.sc} /></>, lane: () => <Lane room={room} />, imposter: () => <Imposter room={room} />, draw: () => <Draw room={room} />, brain: () => <Brain room={room} />, tod: () => <Tod room={room} />, wheel: () => <Wheel room={room} />, story: () => <Story room={room} />, photo: () => <GroupPhoto room={room} g={g} act={room.act} share={share} invite={invite} /> };
  return <div className={"game g-" + s.game}>{s.night && <NightBar room={room} />}<header className="ghead"><h1>{G?.name ?? "Group photo"}</h1><button className="link" onClick={() => room.act({ k: "home" })}>{s.game === "photo" ? "Done" : "End game"}</button></header>{twistOf(g) && <motion.p key={g.r} className={"twist tw-" + twistOf(g)} role="status" initial={{ scale: 0.4, rotate: -12 }} animate={{ scale: 1, rotate: -1.5 }} transition={{ type: "spring", bounce: 0.6 }}><b>{TWISTS[twistOf(g)][0]}</b> {TWISTS[twistOf(g)][1]}</motion.p>}{g.tied && <p className="twist tw-sudden" role="status"><b>Sudden death</b> {g.tied.includes(room.id) ? "First right answer wins it." : `Only ${names(g.tied.map(room.nameOf))} can answer.`}</p>}{body[s.game!]?.()}</div>;
}
export function Copy({ text }: { text: string }) { const [ok, set] = useState(false); return <button className="btn quiet" onClick={async () => { try { await navigator.clipboard.writeText(text); set(true); setTimeout(() => set(false), 1800); } catch { prompt("Copy this", text); } }}>{ok ? "Copied" : "Copy it"}</button>; }

function Board({ room }: { room: Room }) {
  const s = room.state!, g = s.g, me = g.duo.indexOf(room.id), my = me === g.turn && !g.win, c4 = s.game === "c4", gone = !g.win && !room.on.includes(g.duo[g.turn]);
  useOnce(!!g.win, () => { twang(g.win === me + 1 ? 392 : 165); if (me >= 0) { track("played"); logGame(s.game!, g.best.includes(room.id)); if (g.win === me + 1) track("won"); } });
  const put = (i: number) => { twang(240 + i * 6); room.act({ k: "cell", i }); }, who = (k: number) => (g.duo[k] === room.id ? "You" : room.nameOf(g.duo[k]));
  return <section>
    <div className="vs">{[0, 1].map((k) => <div key={k} className={"p" + (k + 1) + (g.turn === k && !g.win ? " on" : "")}><i>{c4 ? "" : k ? "O" : "X"}</i><span>{who(k)}</span><b>{g.tally[g.duo[k]] ?? 0}</b></div>)}</div>
    <p className="turn" aria-live="polite">{g.win === 3 ? "Nobody wins. Annoying." : g.win ? `${who(g.win - 1)} ${g.duo[g.win - 1] === room.id ? "win" : "wins"} that one.` : gone ? `${who(g.turn)} stepped away.` : my ? "Your turn." : `${who(g.turn)} to play.`}</p>
    {c4 ? <div className="c4" role="group" aria-label="Connect Four board">{Array.from({ length: 7 }, (_, c) => <button key={c} disabled={!my || !!g.b[c]} aria-label={`Drop in column ${c + 1}`} onClick={() => put(c)}>{Array.from({ length: 6 }, (_, r) => { const i = r * 7 + c, v = g.b[i]; return <span key={r} className={g.line.includes(i) ? "hit" : ""}>{!!v && <motion.i className={"d" + v} initial={g.last === i ? { y: `-${(r + 1) * 115}%` } : false} animate={{ y: 0 }} transition={{ type: "spring", bounce: 0.35, duration: 0.6 }} />}</span>; })}</button>)}</div>
      : <div className="ttt" role="group" aria-label="Tic Tac Toe board">{g.b.map((v: number, i: number) => <button key={i} disabled={!my || !!v} className={g.line.includes(i) ? "hit" : ""} aria-label={`Square ${i + 1}${v ? (v === 1 ? ", X" : ", O") : ""}`} onClick={() => put(i)}>{!!v && <svg viewBox="0 0 60 60"><motion.path d={v === 1 ? "M14 14 46 46M46 14 14 46" : "M30 12a18 18 0 1 0 .1 0"} className={"m" + v} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.35 }} /></svg>}</button>)}</div>}
    {(!!g.win || gone) && <div className="foot"><button className="btn" onClick={() => room.act({ k: "again" })}>{s.p.filter((p) => room.on.includes(p.id)).length > 2 ? "Next up" : "Rematch"}</button></div>}
  </section>;
}
const RPS = [["✊", "Rock"], ["✋", "Paper"], ["✌️", "Scissors"]];
function Rps({ room }: { room: Room }) {
  const g = room.state!.g, me = g.duo.indexOf(room.id), mine = g.pick[room.id];
  return <section><div className="vs">{[0, 1].map((k) => <div key={k} className={"p" + (k + 1) + (g.show && g.w === k ? " on" : "")}><span>{g.duo[k] === room.id ? "You" : room.nameOf(g.duo[k])}</span><b>{g.score[k]}</b></div>)}</div>
    <div className="hands">{[0, 1].map((k) => <motion.span key={k + "-" + g.show} initial={{ rotate: k ? 20 : -20, y: -14 }} animate={{ rotate: 0, y: 0 }} transition={{ type: "spring", bounce: 0.6 }}>{g.show ? RPS[g.pick[g.duo[k]]][0] : g.pick[g.duo[k]] !== undefined ? "👍" : "…"}</motion.span>)}</div>
    {g.show ? <div className="after"><p>{g.w < 0 ? "Same thing. Go again." : `${g.duo[g.w] === room.id ? "You take" : room.nameOf(g.duo[g.w]) + " takes"} it.`}</p><button className="btn" onClick={() => room.act({ k: "next" })}>Next</button></div>
      : me < 0 ? <p className="turn">You're watching this one.</p> : <div className="picks">{RPS.map(([e, n], i) => <button key={n} disabled={mine !== undefined} className={mine === i ? "sel" : ""} onClick={() => { twang(260); room.act({ k: "cell", i }); }}><span aria-hidden="true">{e}</span>{n}</button>)}</div>}</section>;
}
function Poll({ room }: { room: Room }) {
  const g = room.state!.g, mine = g.ans[room.id], l = useLeft(room, g.end, !g.show), all = Object.values(g.ans) as number[], meAbout = g.about === room.id, by = (i: number) => Object.keys(g.ans).filter((k) => g.ans[k] === i);
  const max = Math.max(0, ...g.o.map((_: any, i: number) => by(i).length));
  const line = !g.show ? "" : g.m === "trivia" ? (g.gain[room.id] ? "You got it." : `It's ${g.o[g.c]}.`) : g.m === "know" ? (g.ans[g.about] === undefined ? `${room.nameOf(g.about)} ran out of time.` : Object.keys(g.gain).length ? `${names(Object.keys(g.gain).map((i) => (i === room.id ? "You" : room.nameOf(i))))} got it.` : "Nobody got it. Discuss.") : g.m === "match" ? (g.gain[room.id] ? `You matched with ${g.gain[room.id]}.` : "No match for you this time.") : g.m === "likely" ? (max ? "The people have spoken." : "Nobody dared.") : all.length > 1 && max === all.length ? "Everyone agrees. Suspicious." : "Now defend your answer.";
  return <section className="poll"><div className="row"><Dots n={g.n} at={g.r} />{!g.show && <Clock l={l} />}</div>
    {g.m === "know" && <p className="role">{meAbout ? "This one's about you. Answer honestly." : `Guess what ${room.nameOf(g.about)} says.`}</p>}<h2>{g.q}</h2>
    <div className={g.m === "wyr" ? "opts two" : "opts"}>{g.o.map((o: string, i: number) => { const n = by(i), right = g.m === "trivia" ? i === g.c : g.m === "know" ? i === g.ans[g.about] : n.length === max && max > 0; return (
      <motion.button key={o + i} whileTap={{ scale: 0.97 }} disabled={mine !== undefined || g.show} className={g.show ? (right ? "yes" : "dim") : mine === i ? "sel" : ""} onClick={() => { twang(220 + i * 30); track("answered"); room.act({ k: "cell", i, r: g.r }); }}>
        {g.show && all.length > 0 && <motion.i className="fill" initial={{ scaleX: 0 }} animate={{ scaleX: n.length / all.length }} />}<span>{o}</span>{g.show && <small>{g.m === "wyr" ? `${Math.round((n.length / Math.max(1, all.length)) * 100)}% ` : ""}{g.m === "likely" ? n.length || "" : n.map((k) => (k === g.about ? "" : k === room.id ? "You" : room.nameOf(k))).filter(Boolean).join(", ")}</small>}</motion.button>); })}</div>
    {g.show ? <div className="after"><p>{line}</p><Next room={room} last={g.r + 1 >= g.n} /></div> : <Said room={room} ids={g.ids} done={Object.keys(g.ans)} verb="to answer" />}
    {g.show && Object.keys(g.sc).length > 0 && <Score room={room} sc={g.sc} />}</section>;
}
function Race({ room }: { room: Room }) {
  const g = room.state!.g, l = useLeft(room, g.end, !g.show);
  useOnce(g.show, () => twang(g.win === room.id ? 392 : 165));
  return <section className="race"><div className="row"><Dots n={g.n} at={g.r} />{!g.show && <Clock l={l} />}</div><motion.h2 key={g.q} className={"clue " + g.m} initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>{g.q}</motion.h2>{g.hint && <p>{g.m === "emoji" ? `Looking for ${g.hint}.` : g.hint}</p>}
    {g.show ? <div className="after"><p>{g.win ? `${g.win === room.id ? "You" : room.nameOf(g.win)} got it: ` : "Time's up. It was "}<b>{g.a[0]}</b></p><Next room={room} last={g.r + 1 >= g.n} /></div> : <Say key={g.r} label="Your answer" btn="Try" onSay={(t) => { track("answered"); room.act({ k: "say", t, r: g.r }); }} />}
    <ul className="tags" aria-live="polite">{[...g.tries].reverse().slice(0, 6).map((t: any, i: number) => <li key={g.tries.length - i} className={t.ok ? "ok" : ""}>{room.nameOf(t.f)}: {t.t}</li>)}</ul><Score room={room} sc={g.sc} /></section>;
}
function Lane({ room }: { room: Room }) { const g = room.state!.g, l = useLeft(room, g.end, g.ph === "guess"); return <LaneGame room={room} Say={Say} Clock={Clock} left={l} />; }
function Wrong({ room }: { room: Room }) {
  const g = room.state!.g, l = useLeft(room, g.end, g.ph !== "show"), voted = g.votes[room.id];
  return <section className="wrong"><div className="row"><Dots n={g.n} at={g.r} />{g.ph !== "show" && <Clock l={l} />}</div>{room.state!.game === "meme" ? <Scene n={g.qs[g.r]} /> : <h2>{g.qs[g.r]}</h2>}
    {g.ph === "write" && (g.txt[room.id] ? <p className="held">You said: <b>{g.txt[room.id]}</b></p> : <Say key={g.r} max={90} label={room.state!.game === "meme" ? "Your caption" : "Your worst answer"} onSay={(t) => { track("answered"); room.act({ k: "say", t, r: g.r }); }} />)}
    {g.ph !== "write" && (g.ord.length ? <div className="opts">{g.ord.map((id: string) => { const n = Object.values(g.votes).filter((v) => v === id).length; return <button key={id} disabled={g.ph === "show" || id === room.id || !!voted} className={g.ph === "show" ? (n && n === Math.max(...g.ord.map((o: string) => Object.values(g.votes).filter((v) => v === o).length)) ? "yes" : "") : voted === id ? "sel" : ""} onClick={() => room.act({ k: "vote", id })}><span>{g.txt[id]}</span><small>{g.ph === "show" ? `${room.nameOf(id)}, ${n} vote${n === 1 ? "" : "s"}` : id === room.id ? "yours" : ""}</small></button>; })}</div> : <p>Nobody wrote anything. Shameful.</p>)}
    {g.ph === "show" ? <div className="after"><Next room={room} last={g.r + 1 >= g.n} /><Score room={room} sc={g.sc} /></div> : <Said room={room} ids={g.ids} done={Object.keys(g.ph === "write" ? g.txt : g.votes)} verb={g.ph === "write" ? "to write" : "to vote"} />}</section>;
}
function Imposter({ room }: { room: Room }) {
  const g = room.state!.g, l = useLeft(room, g.end, g.ph !== "show"), spy = g.imp === room.id, inn = g.ids.includes(room.id), turn = g.order[g.turn], voted = g.votes[room.id];
  return <section className="imposter"><div className="row"><Dots n={g.n} at={g.r} />{g.ph !== "show" && <Clock l={l} />}</div>
    {!inn ? <p className="held">You'll be dealt in next round.</p> : <motion.div key={g.r} className={spy ? "secret spy" : "secret"} initial={{ rotateY: 90 }} animate={{ rotateY: 0 }} transition={{ duration: 0.5 }}><small>{g.cat}</small><b>{spy && g.ph !== "show" ? "You're the imposter" : g.word}</b><span>{g.ph === "show" ? `The imposter was ${spy ? "you" : room.nameOf(g.imp)}.` : spy ? "You only know the category. Blend in." : "Hint at it without giving it away."}</span></motion.div>}
    <ul className="clues">{g.clues.map((c: any, i: number) => <motion.li key={i} initial={{ x: -16, opacity: 0 }} animate={{ x: 0, opacity: 1 }}><b>{room.nameOf(c.f)}</b>{c.t}</motion.li>)}</ul>
    {g.ph === "clue" && (turn === room.id ? <Say key={g.turn} label="One word clue" max={30} onSay={(t) => { if (!spy && norm(t) === norm(g.word)) return "That's the word itself. Give a hint instead."; room.act({ k: "say", t }); }} /> : <p className="turn">{room.nameOf(turn)} is giving a clue.</p>)}
    {g.ph === "vote" && inn && <><h2>Who is it?</h2><div className="opts">{g.ids.filter((i: string) => i !== room.id).map((i: string) => <button key={i} disabled={!!voted} className={voted === i ? "sel" : ""} onClick={() => room.act({ k: "vote", id: i })}><span>{room.nameOf(i)}</span></button>)}</div><Said room={room} ids={g.ids} done={Object.keys(g.votes)} verb="to vote" /></>}
    {g.ph === "show" && <div className="after"><p>{g.caught ? "Caught. A point each for everyone else." : `${spy ? "You" : room.nameOf(g.imp)} got away with it. Three points.`}</p><Next room={room} last={g.r + 1 >= g.n} /><Score room={room} sc={g.sc} /></div>}</section>;
}
function Draw({ room }: { room: Room }) {
  const g = room.state!.g, artist = g.artist === room.id, l = useLeft(room, g.end, g.ph === "draw"), got = g.got.includes(room.id), [pen, setPen] = useState(0), [fat, setFat] = useState(false);
  const strokes = () => (room.ink.current.key === g.key ? room.ink.current.s : []);
  if (g.ph === "pick") return <section className="panel"><Dots n={g.n} at={g.r} />{artist ? <><h2>Pick one to draw.</h2><div className="opts">{g.opts.map((w: string) => <button key={w} onClick={() => { setPen(0); room.act({ k: "word", w }); }}><span>{w}</span></button>)}</div></> : <><h2>{room.nameOf(g.artist)} is picking a word.</h2><p>You'll see every line as it's drawn.</p></>}</section>;
  const blanks = [...g.word].map((c: string, i: number) => (c === " " ? "\u2003" : l < 40 && i === 0 ? c : "_")).join("\u2009");
  return <section className="draw"><div className="row"><b className={artist || got || g.ph === "end" ? "word" : "word blanks"}>{artist || got || g.ph === "end" ? g.word : blanks}</b>{g.ph === "draw" && <Clock l={l} />}</div>
    <Pad room={room} gkey={g.key} live={artist && g.ph === "draw"} color={PENS[pen][0]} width={pen === 5 ? 0.07 : fat ? 0.03 : 0.012} strokes={strokes} />
    {g.ph === "end" ? <div className="after"><p>{g.got.length ? `${names(g.got.map((i: string) => (i === room.id ? "You" : room.nameOf(i))))} got it.` : `Time's up. It was ${g.word}.`}</p><Next room={room} last={g.r + 1 >= g.n} /></div>
      : artist ? <div className="tools"><div role="radiogroup" aria-label="Pen">{PENS.map(([c, n], i) => <button key={n} role="radio" aria-checked={pen === i} aria-label={n} className={i === 5 ? "rub" : ""} style={{ background: c }} onClick={() => setPen(i)} />)}</div><button aria-pressed={fat} onClick={() => setFat(!fat)}>Thick</button><button onClick={() => { const s = strokes().at(-1); if (s) room.sendInk({ o: "undo", key: g.key, id: s.id }); }}>Undo</button><button onClick={() => room.sendInk({ o: "clear", key: g.key })}>Clear</button></div>
        : got ? <p className="held">You got it. Say nothing.</p> : <Say label="What is it?" btn="Guess" onSay={(t) => room.act({ k: "say", t, r: g.r })} />}
    <ul className="tags" aria-live="polite">{g.guesses.slice(-6).reverse().map((x: any, i: number) => <li key={g.guesses.length - i} className={x.hit === 2 ? "ok" : x.hit ? "near" : ""}>{room.nameOf(x.f)}: {x.hit === 2 ? "got it" : x.t}{x.hit === 1 && x.f === room.id && " (so close)"}</li>)}</ul><Score room={room} sc={g.sc} /></section>;
}
function Brain({ room }: { room: Room }) {
  const g = room.state!.g, inn = g.duo.includes(room.id), other = g.duo.find((d: string) => d !== room.id), k = Math.max(0, g.duo.indexOf(room.id)), last = g.hist.at(-1), said = g.w[room.id], r = g.hist.length;
  return <section className="brain">{last ? <><div className="duo"><AnimatePresence mode="popLayout">{[last[k], last[1 - k]].map((w, i) => <motion.b key={r + "-" + i} initial={{ x: i ? 60 : -60, opacity: 0 }} animate={{ x: 0, opacity: 1 }}>{w}</motion.b>)}</AnimatePresence></div><p>Now find the word that sits between them.</p></> : <><h2>Say any word at all.</h2><p>{room.nameOf(other)} is doing the same. You'll see both together.</p></>}
    {!inn ? <p className="held">You're watching this one.</p> : said ? <p className="held">You said <b>{said}</b>. Waiting for {room.nameOf(other)}.</p> : <Say key={r} label="Your word" max={24} btn="Say it" onSay={(t) => { if (g.hist.some((h: string[]) => h.some((w) => norm(w) === norm(t)))) return "That one's been said. Try another."; room.act({ k: "say", t, r }); }} />}
    {inn && !said && g.w[other] && <p className="wait">{room.nameOf(other)} has a word ready.</p>}<ol className="trail">{g.hist.slice(0, -1).reverse().map((h: string[], i: number) => <li key={r - i}><span>{h[k]}</span><span>{h[1 - k]}</span></li>)}</ol></section>;
}
function Tod({ room }: { room: Room }) {
  const g = room.state!.g, who = g.ids[g.turn % g.ids.length], my = who === room.id;
  return <section className="panel tod"><h2>{my ? "Your turn." : `${room.nameOf(who)}'s turn.`}</h2>{g.kind ? <motion.p key={g.q} className={"card " + g.kind} initial={{ rotate: -6, y: 30, opacity: 0 }} animate={{ rotate: -1, y: 0, opacity: 1 }} transition={{ type: "spring", bounce: 0.4 }}>{g.q}</motion.p> : !my && <p>Choosing between truth and dare.</p>}
    {my && (g.kind ? <div className="foot"><button className="btn" onClick={() => { track("dare"); room.act({ k: "done" }); }}>Done it</button><button className="btn quiet" onClick={() => room.act({ k: "swap" })}>Give me another</button><button className="link" onClick={() => room.act({ k: "skip" })}>Skip my turn</button></div> : <div className="picks">{["truth", "dare"].map((v) => <button key={v} onClick={() => { twang(280); room.act({ k: "kind", v }); }}>{v === "truth" ? "Truth" : "Dare"}</button>)}</div>)}<Score room={room} sc={g.sc} /></section>;
}
const WC = ["#C8E8C5", "#B9D8FF", "#D9D1F2", "#FFE09A", "#F7B8D0", "#A9DDB0", "#A9CCFB", "#FFD36E"];
function Wheel({ room }: { room: Room }) {
  const g = room.state!.g, n = WHEEL.length, a = 360 / n, [still, setStill] = useState(true), rot = g.spins * 1440 - g.i * a - a / 2, first = useRef(g.spins);
  useEffect(() => { if (g.spins !== first.current) { first.current = g.spins; setStill(false); } }, [g.spins]);
  const pt = (d: number, r: number) => `${100 + r * Math.sin((d * Math.PI) / 180)} ${100 - r * Math.cos((d * Math.PI) / 180)}`;
  return <section className="panel wheel"><div className="disc"><i className="pin-top" /><motion.svg viewBox="0 0 200 200" initial={false} animate={{ rotate: g.i < 0 ? 0 : rot }} transition={{ duration: still ? 0 : 3.6, ease: [0.12, 0.7, 0.1, 1] }} onAnimationComplete={() => setStill(true)}>{WHEEL.map((w, i) => <g key={w}><path d={`M100 100L${pt(i * a, 96)}A96 96 0 0 1 ${pt((i + 1) * a, 96)}Z`} fill={WC[i]} /><text transform={`rotate(${i * a + a / 2} 100 100) translate(100 14) rotate(90)`} dominantBaseline="middle" fontSize="6.3">{w}</text></g>)}<circle cx="100" cy="100" r="11" fill="#302B3D" /></motion.svg></div>
    <h2 aria-live="polite">{g.i >= 0 && still ? WHEEL[g.i] + "." : g.i < 0 ? "Let it decide." : "Round it goes."}</h2><button className="btn" disabled={!still} onClick={() => { twang(300); room.act({ k: "spin" }); }}>{g.i < 0 ? "Spin" : "Spin again"}</button></section>;
}
function Story({ room }: { room: Room }) {
  const g = room.state!.g, who = g.ids[g.turn % g.ids.length], my = who === room.id;
  return <section className="panel story-game"><p className="tale" aria-live="polite">{g.words.length ? g.words.map((w: string, i: number) => <motion.span key={i} initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>{w} </motion.span>) : "Once upon a time..."}</p>{my ? <Say key={g.turn} label="One word" max={24} btn="Add" onSay={(t) => { if (/\s/.test(t)) return "Just the one word."; room.act({ k: "say", t }); }} /> : <p className="turn">{room.nameOf(who)} is adding a word.</p>}{g.words.length > 3 && <button className="btn quiet" onClick={() => room.act({ k: "end" })}>The end</button>}</section>;
}
