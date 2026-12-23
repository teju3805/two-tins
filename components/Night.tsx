"use client";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { nightScore } from "@/lib/engine";
import { GAMES, NIGHT, gameOf, type GameId } from "@/lib/games";
import { saveNight, track } from "@/lib/store";
import type { Room } from "@/lib/useRoom";
import { twang } from "./Thread";

const TEAM = ["Team Pea", "Team Guava"];
export function NightSetup({ room, close }: { room: Room; close: () => void }) {
  const n = room.on.length, can = GAMES.filter((g) => NIGHT.includes(g.id) && n >= g.min && n <= g.max), [pick, setPick] = useState<GameId[]>([]), [teams, setTeams] = useState(false);
  const mix = () => { setPick([...can].sort(() => Math.random() - 0.5).slice(0, 4).map((g) => g.id)); twang(330); };
  return <section className="night"><div className="row"><h1>Game Night</h1><button className="link" onClick={close}>Back</button></div><p>Pick three to five games. Scores add up across all of them, and somebody gets crowned at the end.</p>
    <div className="chips">{can.map((g) => { const at = pick.indexOf(g.id); return <button key={g.id} aria-pressed={at >= 0} disabled={at < 0 && pick.length >= 5} onClick={() => setPick(at >= 0 ? pick.filter((x) => x !== g.id) : [...pick, g.id])}>{at >= 0 && `${at + 1}. `}{g.name}</button>; })}</div>
    {n > 3 && <label className="check"><input type="checkbox" checked={teams} onChange={(e) => setTeams(e.target.checked)} />Split us into two teams</label>}
    <div className="foot start"><button className="btn" disabled={pick.length < 3} onClick={() => { room.act({ k: "night", games: pick, teams }); twang(392); }}>{pick.length < 3 ? `Pick ${3 - pick.length} more` : "Start the night"}</button><button className="btn quiet" onClick={mix}>Pick for us</button></div></section>;
}
/** Adds up the night, by team if there are teams. */
export function tally(room: Room) {
  const s = room.state!, sc = nightScore(s), N = s.night!, t = N.teams;
  const rows = (t ? [0, 1].map((k) => { const ids = s.p.filter((p) => t[p.id] === k); return { id: String(k), name: TEAM[k], n: Math.round((ids.reduce((x, p) => x + sc[p.id], 0) / Math.max(1, ids.length)) * 10) / 10, who: ids.map((p) => p.name).join(", "), me: ids.some((p) => p.id === room.id) }; }) : s.p.map((p) => ({ id: p.id, name: p.name, n: sc[p.id], who: "", me: p.id === room.id }))).sort((a, b) => b.n - a.n);
  return { rows, best: rows.filter((r) => r.n === rows[0].n && r.n > 0) };
}
export function NightBar({ room }: { room: Room }) { const N = room.state!.night!; return <ol className="nightbar" aria-label={`Game ${N.i + 1} of ${N.games.length}`}>{N.games.map((g, i) => <li key={i} className={i < N.i ? "ok" : i === N.i ? "at" : ""}>{gameOf(g)?.name}</li>)}</ol>; }
export function Standings({ room }: { room: Room }) { const { rows, best } = tally(room); return <ol className="score">{rows.map((r) => <motion.li layout key={r.id} className={best.includes(r) ? "best" : ""}><span>{r.name}{r.me && !r.who && " (you)"}{r.who && <small> {r.who}</small>}</span><b>{r.n}</b></motion.li>)}</ol>; }
export function NightEnd({ room }: { room: Room }) {
  const s = room.state!, N = s.night!, { rows, best } = tally(room), tie = best.length > 1, champ = best[0];
  useEffect(() => { saveNight({ id: N.id, at: Date.now(), room: s.name, games: N.games.map((g) => gameOf(g)?.name ?? g), rows: rows.map((r) => ({ name: r.name, n: r.n })), win: best.map((b) => b.name).join(" and ") }); if (best.some((b) => b.me) && sessionStorage.getItem("tt:nw") !== N.id) { sessionStorage.setItem("tt:nw", N.id); track("won"); } [262, 330, 392, 523].forEach((h, i) => setTimeout(() => twang(h), i * 150)); }, [N.id, N.games.length]); // eslint-disable-line
  return <section className="panel nightend"><motion.h1 initial={{ scale: 0.6, rotate: -6 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", bounce: 0.55 }}>{!champ ? "Nobody scored. Incredible." : tie ? "It's a tie." : `${champ.name} takes the night.`}</motion.h1><Standings room={room} />
    <div className="foot">{tie && <button className="btn" onClick={() => room.act({ k: "nighttie" })}>Play a tie-breaker</button>}<button className={tie ? "btn quiet" : "btn"} onClick={() => room.act({ k: "night", games: N.games.slice(0, 5), teams: !!N.teams })}>Rematch</button><button className="btn quiet" onClick={() => room.act({ k: "nightend" })}>Back to the room</button></div></section>;
}
