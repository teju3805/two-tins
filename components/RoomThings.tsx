"use client";
import { useEffect, useRef, useState } from "react";
import { TUNES, playTune, setVolume, volume } from "@/lib/juke";
import type { Room, Stroke } from "@/lib/useRoom";
import { Pad, PENS } from "./Pad";
import { download } from "@/lib/store";

/** Plays whatever the room has picked, in time with everyone else. */
export function Speaker({ room }: { room: Room }) {
  const t = room.state?.tune, r = useRef(room); r.current = room;
  useEffect(() => { if (!t) return; try { return playTune(t.k, t.at, () => r.current.now()); } catch { return; } }, [t?.k, t?.at]); // eslint-disable-line
  return null;
}
export function Jukebox({ room, tv }: { room: Room; tv: () => void }) {
  const t = room.state!.tune, [v, setV] = useState(0.5); useEffect(() => setV(volume()), []);
  return <><h2>Jukebox</h2><p>Everyone in the room hears the same song, at the same moment.</p><button className="btn small butter" onClick={tv}>Play a real song from YouTube</button><ul className="tunes">{Object.entries(TUNES).map(([k, x]) => <li key={k}><button aria-pressed={t?.k === k} onClick={() => room.act({ k: "tune", t: t?.k === k ? "" : k })}><i className={t?.k === k ? "disc2 spinning" : "disc2"} aria-hidden="true" /><span><b>{x.name}</b><small>{t?.k === k ? "Playing. Tap to stop" : x.line}</small></span></button></li>)}</ul><label className="range"><span>Your volume<b>{Math.round(v * 100)}%</b></span><input type="range" min={0} max={1} step={0.05} value={v} onChange={(e) => { setV(+e.target.value); setVolume(+e.target.value); }} /></label></>;
}
export type Ink = { s: Stroke[]; gone: Set<string> };
/** Applies one whiteboard message to a copy of the drawing. */
export function scribble(b: Ink, m: any) {
  if (m.o === "seg" && !b.gone.has(m.id)) { let k = b.s.find((x) => x.id === m.id); if (!k) b.s.push((k = { id: m.id, c: m.c, w: m.w, p: [] })); m.p.forEach((v: number, i: number) => { k!.p[m.at + i] = v; }); if (b.s.length > 400) b.s.splice(0, 100); }
  if (m.o === "undo") { b.gone.add(m.id); b.s = b.s.filter((x) => x.id !== m.id); } if (m.o === "clear") { b.s.forEach((x) => b.gone.add(x.id)); b.s = []; }
  if (m.o === "all" && m.s.length > b.s.length) b.s = m.s.filter((x: Stroke) => !b.gone.has(x.id));
}
export function Board({ room, ink, draw }: { room: Room; ink: Ink; draw: (m: any) => void }) {
  const [pen, setPen] = useState(0), [fat, setFat] = useState(false), mine = useRef<string[]>([]), box = useRef<HTMLDivElement>(null);
  useEffect(() => { room.send({ t: "wb", o: "ask", n: ink.s.length }); }, []); // eslint-disable-line
  const fake = { ...room, sendInk: (m: any) => { if (m.o === "seg" && !mine.current.includes(m.id)) mine.current.push(m.id); draw(m); } } as Room;
  return <div className="wboard" ref={box}><Pad room={fake} gkey="wall" live color={PENS[pen][0]} width={pen === 5 ? 0.06 : fat ? 0.028 : 0.01} strokes={() => ink.s} /><div className="tools"><div role="radiogroup" aria-label="Pen">{PENS.map(([c, n], i) => <button key={n} role="radio" aria-checked={pen === i} aria-label={n} className={i === 5 ? "rub" : ""} style={{ background: c }} onClick={() => setPen(i)} />)}</div><button aria-pressed={fat} onClick={() => setFat(!fat)}>Thick</button><button onClick={() => { const id = mine.current.pop(); if (id) draw({ o: "undo", id }); }}>Undo</button><button onClick={() => draw({ o: "clear" })}>Wipe it</button><button onClick={() => box.current?.querySelector("canvas")?.toBlob((b) => b && download(b, "whiteboard"))}>Download</button></div></div>;
}
