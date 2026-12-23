"use client";
import { useState } from "react";
import { motion } from "motion/react";
import { HATS, petNow, type Pet } from "@/lib/engine";
import type { Room } from "@/lib/useRoom";
import { twang } from "./Thread";

const KINDS: [string, string][] = [["cat", "Cat"], ["duck", "Duck"], ["frog", "Frog"]];
export function PetArt({ kind, hat = "", sad, hop }: { kind: string; hat?: string; sad?: boolean; hop?: number }) {
  const eye = (x: number, y: number) => <><circle cx={x} cy={y} r="4" fill="#231F2E" /><circle cx={x + 1.2} cy={y - 1.4} r="1.300" fill="#fff" /></>, top = kind === "frog" ? 20 : 14;
  return <motion.svg viewBox="0 0 100 100" className="petart" aria-hidden="true" key={hop} initial={hop ? { y: 0 } : false} animate={hop ? { y: [0, -22, 0, -9, 0] } : {}} transition={{ duration: 0.8 }}>
    {kind === "cat" && <g><path className="tail" d="M74 78c24 0 20-26 8-26" stroke="#8E9FA6" strokeWidth="8" fill="none" strokeLinecap="round" /><ellipse cx="50" cy="74" rx="28" ry="20" fill="#A7B6BC" /><path d="M24 40 28 14l14 12h16l14-12 4 26c0 16-11 24-26 24S24 56 24 40z" fill="#B9C6CB" /><path d="M46 46h8l-4 5z" fill="#E0628F" /></g>}
    {kind === "duck" && <g><ellipse cx="50" cy="72" rx="32" ry="21" fill="#FFD36E" /><path d="M30 70c8 12 24 12 30 2" fill="none" stroke="#D6B25C" strokeWidth="4" strokeLinecap="round" /><circle cx="50" cy="38" r="24" fill="#F0D68F" /><path d="M39 45q11-7 22 0-3 9-11 9t-11-9z" fill="#FFB46B" /></g>}
    {kind === "frog" && <g><ellipse cx="50" cy="74" rx="32" ry="18" fill="#7FB293" /><circle cx="33" cy="28" r="12" fill="#9BD3A0" /><circle cx="67" cy="28" r="12" fill="#9BD3A0" /><ellipse cx="50" cy="46" rx="33" ry="22" fill="#9BD3A0" /></g>}
    {kind === "frog" ? <>{eye(33, 27)}{eye(67, 27)}</> : <>{eye(40, 38)}{eye(60, 38)}</>}
    {kind !== "duck" && <path d={sad ? "M42 59q8-6 16 0" : "M42 55q8 7 16 0"} fill="none" stroke="#231F2E" strokeWidth="2.600" strokeLinecap="round" />}
    {hat === "bow" && <path d={`M50 ${top}l-15-9v18zM50 ${top}l15-9v18z`} fill="#F49BBE" />}{hat === "party" && <g><path d={`M38 ${top + 6} 50 ${top - 20} 62 ${top + 6}z`} fill="#9CC4FA" /><circle cx="50" cy={top - 19} r="4" fill="#FFD36E" /></g>}{hat === "crown" && <path d={`M34 ${top + 6}V${top - 12}l9 8 7-12 7 12 9-8v18z`} fill="#FFD36E" />}
  </motion.svg>;
}
export function PetBox({ room }: { room: Room }) {
  const s = room.state!, p = s.pet, [kind, setKind] = useState("cat"), [name, setName] = useState(""), [hop, setHop] = useState(0);
  if (!p) return <form className="petbox" onSubmit={(e) => { e.preventDefault(); room.act({ k: "pet", v: "new", kind, name }); twang(330); }}><h3>Get a pet for the room</h3><p>Everyone here looks after it together.</p><div className="petpick">{KINDS.map(([k, t]) => <button type="button" key={k} aria-pressed={kind === k} onClick={() => setKind(k)}><PetArt kind={k} />{t}</button>)}</div><div className="say"><input value={name} maxLength={14} aria-label="Its name" placeholder="Its name" onChange={(e) => setName(e.target.value)} /><button className="btn">Bring it home</button></div></form>;
  const m = petNow(p, room.now()), next = HATS.find((h) => h[2] > p.xp), bar = (t: string, v: number) => <label className="meter">{t}<i><b style={{ width: `${v}%` }} /></i></label>;
  return <div className="petbox"><div className="petrow"><PetArt kind={p.kind} hat={p.hat} sad={m.food < 25 || m.fun < 25} hop={hop} /><div><h3>{p.name}</h3><p>{m.food < 25 ? "Very hungry. Dramatic about it." : m.fun < 25 ? "Bored of all of you." : "Doing just fine."}</p>{bar("Full", m.food)}{bar("Happy", m.fun)}</div></div>
    <div className="foot"><button className="btn small" disabled={s.coins < 1 || m.food >= 96} onClick={() => { room.act({ k: "pet", v: "feed" }); setHop(hop + 1); twang(300); }}>Feed (1 coin)</button><button className="btn small quiet" disabled={m.fun >= 90} onClick={() => { room.act({ k: "pet", v: "play" }); setHop(hop + 1); twang(390); }}>Play</button></div>
    <p>{s.coins} coin{s.coins === 1 ? "" : "s"}. Finish games to earn more.{next && ` ${next[1]} unlocks after ${next[2] - p.xp} more treats or playtimes.`}</p>
    <div className="chips">{HATS.map(([k, t, n]) => <button key={k} disabled={p.xp < n} aria-pressed={p.hat === k} onClick={() => room.act({ k: "pet", v: "hat", hat: k })}>{t}</button>)}</div></div>;
}
