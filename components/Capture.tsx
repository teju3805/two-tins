"use client";
import { useRef, useState, type RefObject } from "react";
import { AnimatePresence, motion } from "motion/react";
import { flushSync } from "react-dom";
import { toBlob } from "html-to-image";
import { gameOf } from "@/lib/games";
import type { Room } from "@/lib/useRoom";
import { GameArt } from "./GameArt";
import { Icon } from "./Nav";
import { tally } from "./Night";
import { PropArt } from "./Prop";
import { Tin } from "./Tin";
import { twang } from "./Thread";

export type Call = { cam: Record<string, string>; shot: number; at: number; n?: number };
type Kind = "score" | "result";
/** The little camera in the corner. Taking a picture never moves you out of the game. */
export function CaptureMenu({ room, shot, done, group, busy }: { room: Room; shot: RefObject<HTMLDivElement | null>; done: (b: Blob) => void; group: () => void; busy: boolean }) {
  const s = room.state!, g = s.g, [open, setOpen] = useState(false), [err, setErr] = useState(""), [card, setCard] = useState<Kind | null>(null), [snap, setSnap] = useState(0), cardR = useRef<HTMLDivElement>(null);
  const live = s.game && g?.sc && Object.keys(g.sc).length ? (g.sc as Record<string, number>) : null, night = !!s.night, sc = live ?? (Object.keys(s.pts).length ? s.pts : null), over = !!(s.game && (g?.over || (g?.duo && g.win))) || !!s.night?.done;
  const take = async (f: () => HTMLElement | null) => { setErr(""); setOpen(false); try { const n = f(); if (!n) throw 0; const b = await toBlob(n, { pixelRatio: 2, backgroundColor: "#FDF6EE", filter: (x) => !(x as HTMLElement).dataset?.skip }); if (!b) throw 0; setSnap((x) => x + 1); twang(440); done(b); } catch { setErr("That didn't come out. Try once more."); setTimeout(() => setErr(""), 3500); } finally { setCard(null); } };
  const print = (k: Kind) => { flushSync(() => setCard(k)); void take(() => cardR.current); };
  return <><div className={"snapper" + (open ? " open" : "")}><AnimatePresence>{open && <motion.div className="snapmenu" role="menu" initial={{ scale: 0.6, opacity: 0, y: 20 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.7, opacity: 0 }} transition={{ type: "spring", bounce: 0.4, duration: 0.4 }}>
      <button role="menuitem" onClick={() => take(() => shot.current)}>{s.game ? "Screenshot the game" : "Screenshot the room"}</button>
      <button role="menuitem" disabled={!sc && !night} onClick={() => print("score")}>Scoreboard{!sc && !night && <small>No scores yet</small>}</button>
      <button role="menuitem" disabled={!over} onClick={() => print("result")}>Final result{!over && <small>When a game ends</small>}</button>
      <button role="menuitem" disabled={busy} onClick={() => { setOpen(false); group(); }}>Group webcam photo</button></motion.div>}</AnimatePresence>
      <button className="snapbtn" aria-label="Capture this moment" aria-expanded={open} onClick={() => setOpen(!open)}><Icon n="photo" /></button></div>
    {snap > 0 && <motion.i key={snap} className="roomflash" initial={{ opacity: 0.85 }} animate={{ opacity: 0 }} transition={{ duration: 0.5 }} />}{err && <p className="err toast" role="alert">{err}</p>}
    {card && <div className="offstage" aria-hidden="true"><div ref={cardR} className={"scorecard k-" + card}><Print room={room} kind={card} sc={sc ?? {}} /></div></div>}</>;
}
function Print({ room, kind, sc }: { room: Room; kind: Kind; sc: Record<string, number> }) {
  const s = room.state!, g = s.g, G = s.game && gameOf(s.game), T = s.night && !g?.sc ? tally(room) : null;
  const rows = T ? T.rows.map((r) => ({ id: r.id, name: r.name, n: r.n, tin: "", wear: "" })) : Object.entries(sc).sort((a, b) => b[1] - a[1]).map(([id, n]) => { const p = s.p.find((x) => x.id === id); return { id, n, name: room.nameOf(id), tin: p?.tin ?? "mustard", wear: p?.wear ?? "" }; });
  const top = rows[0]?.n ?? 0, duo: string | undefined = g?.duo && g.win ? g.duo[g.win - 1] : undefined, best: string[] = g?.over && g.best ? g.best : duo ? [duo] : rows.filter((r) => r.n === top && top > 0).map((r) => r.id), names = best.map((i) => rows.find((r) => r.id === i)?.name ?? room.nameOf(i));
  return <><PropArt id="sparkle" className="sc1" /><PropArt id={kind === "result" ? "bestface" : "ribbon"} className="sc2" /><h2>{kind === "result" ? (names.length === 0 ? "That's the lot." : names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)} tie` : `${names[0]} wins`) : "Scoreboard"}</h2><p>{G ? G.name : s.night ? "Game Night" : "Tonight"} in {s.name}</p>{G && s.game !== "photo" && <div className="scart"><GameArt id={G.id} /></div>}
    <ol>{rows.slice(0, 10).map((r, i) => <li key={r.id} className={best.includes(r.id) ? "best" : ""}><i>{i + 1}</i>{r.tin && <span className="mini"><Tin tin={r.tin} wear={r.wear} mood={best.includes(r.id) ? "grin" : "smile"} /></span>}<b>{r.name}</b><strong>{r.n}</strong></li>)}</ol><small>two tins, {new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</small></>;
}
