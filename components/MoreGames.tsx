"use client";
import { useState } from "react";
import { motion } from "motion/react";
import { Tin } from "./Tin";
import { twang } from "./Thread";
import { fromFile, small } from "@/lib/booth";
import type { Room } from "@/lib/useRoom";

const T = ({ x, y, w, t, m, r = 0 }: { x: number; y: number; w: number; t: string; m?: any; r?: number }) => <div style={{ position: "absolute", left: `${x}%`, top: `${y}%`, width: `${w}%`, transform: `rotate(${r}deg)` }}><Tin tin={t} mood={m} /></div>;
/** Six original scenes to caption. */
export function Scene({ n }: { n: number }) {
  const bg = ["#D8D3E8", "#C9DCE6", "#8CA3AC", "#F3E6BF", "#4A6670", "#EFD3CF"][n];
  const art = [
    <><T x={39} y={34} w={22} t="tomato" m="oops" /><T x={3} y={6} w={20} t="sea" m="think" /><T x={77} y={6} w={20} t="pea" m="think" /><T x={2} y={52} w={20} t="mustard" m="think" /><T x={78} y={52} w={20} t="guava" m="think" /></>,
    <><T x={30} y={22} w={34} t="mustard" m="smile" r={98} /><T x={74} y={40} w={18} t="sea" m="oops" /></>,
    <><svg viewBox="0 0 100 60" className="fillsvg">{Array.from({ length: 26 }, (_, i) => <path key={i} d={`M${(i * 37) % 100} ${(i * 23) % 60}l-2 6`} stroke="#DCE8EC" strokeWidth=".8" />)}<path d="M52 12a24 14 0 0 1 48 0z" fill="#EBCB7B" /><path d="M76 12v26" stroke="#33474F" strokeWidth="1" /></svg><T x={12} y={38} w={25} t="guava" m="oops" /><T x={64} y={40} w={25} t="pea" m="grin" /></>,
    <><T x={34} y={2} w={58} t="tomato" m="grin" /><T x={9} y={64} w={13} t="sea" m="oops" /></>,
    <><svg viewBox="0 0 100 60" className="fillsvg"><rect x="0" y="44" width="100" height="16" fill="#38505A" /><rect x="50" y="22" width="30" height="20" rx="2" fill="#26363D" /><rect x="52" y="24" width="26" height="16" rx="1" fill="#C9DCE6" /><text x="65" y="35" textAnchor="middle" fontSize="8" fontWeight="700" fill="#33474F">3:07</text></svg><T x={16} y={30} w={27} t="pea" m="think" /></>,
    <><svg viewBox="0 0 100 60" className="fillsvg"><g transform="rotate(-14 30 30)"><rect x="2" y="25" width="42" height="7" rx="3" fill="#CF7F68" /><circle cx="50" cy="28" r="9" fill="#A7B6BC" /><circle cx="50" cy="28" r="3" fill="#33474F" /><path d="M56 20l7-4M58 26l8-1M57 33l7 4" stroke="#33474F" strokeWidth="1.500" /></g><path d="M88 40h9M86 47h11M88 54h9" stroke="#33474F" strokeWidth="1" opacity=".5" /></svg><T x={66} y={34} w={23} t="mustard" m="oops" r={12} /></>,
  ][n];
  const alt = ["Four tins stare at one worried tin", "A cheerful tin lying on its side while another looks alarmed", "A sad tin in the rain beside a happy tin under an umbrella", "An enormous grinning tin next to a tiny nervous one", "A tin wide awake at a computer at 3:07", "A tin running away from a can opener"][n];
  return <div className="memepic" role="img" aria-label={alt} style={{ background: bg }}>{art}</div>;
}
export function PairsGame({ room }: { room: Room }) {
  const g = room.state!.g, who = g.ids[g.turn % g.ids.length], my = who === room.id && g.open.length < 2;
  return <section><p className="turn" aria-live="polite">{who === room.id ? "Your go." : `${room.nameOf(who)}'s go.`}</p><div className="pairs">{g.deck.map((e: string, i: number) => { const up = g.open.includes(i) || !!g.won[i]; return <button key={i} disabled={!my || up} aria-label={up ? e : `Card ${i + 1}`} className={g.won[i] ? "won" : ""} onClick={() => { twang(230 + i * 9); room.act({ k: "cell", i }); }}><motion.span animate={{ rotateY: up ? 0 : 180 }} initial={false} transition={{ duration: 0.3 }}>{up ? e : ""}</motion.span></button>; })}</div></section>;
}
export function LaneGame({ room, Say, Clock, left }: { room: Room; Say: any; Clock: any; left: number }) {
  const g = room.state!.g, owner = g.ids[g.r % g.ids.length], mine = owner === room.id, [img, setImg] = useState(""), [ask, setAsk] = useState("Where was this?"), [story, setStory] = useState(""), [err, setErr] = useState(""), guesses = Object.entries(g.guess) as [string, string][];
  if (g.ph === "pick") return mine ? <section className="panel"><h2>Share a memory.</h2><p>Only the people in this room will see it.</p>{img && <img className="lanepic" src={img} alt="The picture you picked" />}<label className="btn quiet">{img ? "Pick another" : "Pick a photo"}<input type="file" accept="image/*" className="sr" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; try { const c = await fromFile(f); let d = small(c, 480, 0.6); if (d.length > 88000) d = small(c, 340, 0.45); setImg(d); setErr(""); } catch { setErr("That file isn't a picture this browser can open."); } }} /></label>
    {img && <form className="card wide" onSubmit={(e) => { e.preventDefault(); room.act({ k: "share", img, ask, story }); setImg(""); setStory(""); }}><label className="field">Your question<input value={ask} maxLength={80} onChange={(e) => setAsk(e.target.value)} /></label><label className="field">The real answer<input value={story} maxLength={200} required onChange={(e) => setStory(e.target.value)} /></label><button className="btn">Show everyone</button></form>}{err && <p className="err" role="alert">{err}</p>}<button className="link" onClick={() => room.act({ k: "pass" })}>Pass my turn</button></section>
    : <section className="panel"><h2>{room.nameOf(owner)} is finding a photo.</h2><p>Get ready to remember things wrong.</p></section>;
  return <section className="panel"><img className="lanepic" src={g.img} alt="A shared memory" /><div className="row"><h2>{g.ask}</h2>{g.ph === "guess" && <Clock l={left} />}</div>
    {g.ph === "guess" && (mine ? <p>Say nothing. They're guessing.</p> : g.guess[room.id] ? <p className="held">You said: <b>{g.guess[room.id]}</b></p> : <Say key={g.r} label="Your guess" max={120} onSay={(t: string) => room.act({ k: "say", t, r: g.r })} />)}
    {g.ph !== "guess" && <><div className="opts">{guesses.map(([i, t]) => <button key={i} disabled={!mine || g.ph === "show"} className={g.yes.includes(i) ? "yes" : ""} onClick={() => room.act({ k: "yes", id: i })}><span>{t}</span><small>{room.nameOf(i)}</small></button>)}{!guesses.length && <p>No guesses. They've forgotten everything.</p>}</div>{g.ph === "judge" && (mine ? <><p>Tap everyone who got it right.</p><button className="btn" onClick={() => room.act({ k: "judged" })}>Tell the story</button></> : <p>{room.nameOf(owner)} is deciding who's right.</p>)}</>}
    {g.ph === "show" && <><p className="tale">{g.story}</p><button className="btn" onClick={() => room.act({ k: "next", r: g.r })}>{g.r + 1 >= g.n ? "See the result" : "Next memory"}</button></>}</section>;
}
export function OwnQuestions({ room }: { room: Room }) {
  const o = room.state!.own, [a, setA] = useState(""), [b, setB] = useState(""), [q, setQ] = useState("");
  return <details><summary>Write your own questions</summary><form className="ownq" onSubmit={(e) => { e.preventDefault(); if (a.trim() && b.trim()) { room.act({ k: "own", a, b }); setA(""); setB(""); } }}><b>Would you rather</b><input value={a} maxLength={80} aria-label="First option" placeholder="This" onChange={(e) => setA(e.target.value)} /><input value={b} maxLength={80} aria-label="Second option" placeholder="Or this" onChange={(e) => setB(e.target.value)} /><button className="btn small">Add</button></form>
    <form className="ownq" onSubmit={(e) => { e.preventDefault(); if (q.trim()) { room.act({ k: "own", q }); setQ(""); } }}><b>Truth</b><input value={q} maxLength={80} aria-label="Truth question" placeholder="A question for Truth or Dare" onChange={(e) => setQ(e.target.value)} /><button className="btn small">Add</button></form>
    <ul className="rows">{o.wyr.map((w, i) => <li key={"w" + i}><span>{w[0]}, or {w[1]}</span><button className="link" onClick={() => room.act({ k: "disown", w: "wyr", i })}>Remove</button></li>)}{o.truth.map((w, i) => <li key={"t" + i}><span>{w}</span><button className="link" onClick={() => room.act({ k: "disown", w: "truth", i })}>Remove</button></li>)}</ul></details>;
}
