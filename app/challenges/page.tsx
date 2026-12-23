"use client";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import Link from "next/link";
import { Badges } from "@/components/Badges";
import { Floaties, Letters, Swap, burst, party } from "@/components/Fun";
import { PropArt } from "@/components/Prop";
import { Purse } from "@/components/Wardrobe";
import { collect, daily, gotten, payKey, stats, today, weekly, type Ev, type Got } from "@/lib/store";
import { twang } from "@/components/Thread";
import "./board.css";

const ART: Partial<Record<Ev, string>> = { played: "star", won: "crown", photo: "camera", answered: "huh", dare: "anger", chat: "sayless", room: "tin" };
const GO: Partial<Record<Ev, [string, string]>> = { played: ["/arcade", "Find a game"], won: ["/arcade", "Go and win"], photo: ["/photobooth", "Open the booth"], answered: ["/arcade", "Answer some"], dare: ["/arcade", "Be brave"], chat: ["/play", "Go and chat"], room: ["/play", "Make a room"], group: ["/photobooth", "Get in the booth"] };
export default function Challenges() {
  const [s, set] = useState<ReturnType<typeof stats> | null>(null), [got, setGot] = useState<Got[]>([]);
  const Pay = ({ c, week }: { c: { t: string; e: Ev; n: number }; week?: boolean }) => got.some((g) => g.k === payKey(c.t, week)) ? <span className="paid">Collected</span> : <button className="btn small butter" onClick={(e) => { if (collect(c, week)) { burst(e.clientX, e.clientY, 40, 24); [392, 523, 659].forEach((h, i) => setTimeout(() => twang(h), i * 80)); } setGot(gotten()); }}>Collect {week ? 15 : 5}</button>;
  useEffect(() => { const n = stats(); set(n); setGot(gotten()); const d = daily().filter((c) => (n.today[c.e] ?? 0) >= c.n).length, k = "tt:cheer", seen = localStorage.getItem(k); if (d && seen !== today() + ":" + d) { localStorage.setItem(k, today() + ":" + d); setTimeout(() => { party(); [262, 330, 392, 523].forEach((h, i) => setTimeout(() => twang(h), i * 110)); }, 1100); } }, []);
  if (!s) return <main className="page board" />;
  const list = daily(), done = list.filter((c) => (s.today[c.e] ?? 0) >= c.n).length;
  return <main className="page board"><Floaties bits={[{ id: "arrow", x: "56%", y: "13%", w: 92, r: 14, d: 0.8 }, { id: "ribbon", x: "90%", y: "9%", w: 78, r: 9, d: 1.2 }, { id: "sparkle", x: "1%", y: "48%", w: 60, d: 0.7 }]} />
    <header className="head"><Letters as="h1" text="Today's three" /><p>{done === 3 ? "All done. Go to bed." : s.streak ? `You're on a ${s.streak}-day streak. New ones arrive at midnight.` : "Finish any one of these to start a streak. New ones arrive at midnight."}</p><p className="wnote"><Purse /> Spend them on outfits in your <Link href="/profile">wardrobe</Link>.</p></header>
    <div className="cork"><span className="streak"><b>{s.streak}</b>day streak</span><ul className="quests">{list.map((c, i) => { const n = Math.min(c.n, s.today[c.e] ?? 0), ok = n >= c.n; return <motion.li key={c.t} className={`q${i} ${ok ? "done" : ""}`} initial={{ y: -80, rotate: i % 2 ? 24 : -24 }} animate={{ y: 0, rotate: [-3, 2.500, -1.500][i] }} whileHover={{ rotate: 0, scale: 1.04 }} transition={{ type: "spring", bounce: 0.6, duration: 0.9, delay: 0.1 * i }}><i className="pin3" /><PropArt id={ART[c.e] ?? "star"} /><b>{c.t}</b><span>{ok ? "Done" : `${n} of ${c.n}`}</span><i className="track"><motion.i initial={{ width: 0 }} animate={{ width: `${(n / c.n) * 100}%` }} transition={{ duration: 1, delay: 0.5 }} /></i>{ok && <Pay c={c} />}{ok ? <motion.em className="stamped" initial={{ scale: 3, opacity: 0, rotate: 20 }} animate={{ scale: 1, opacity: 1, rotate: -14 }} transition={{ delay: 1, type: "spring", bounce: 0.4, duration: 0.5 }}>nailed it</motion.em> : <Link className="btn small" href={GO[c.e]![0]}><Swap a={GO[c.e]![1]} b="Fine, okay" /></Link>}</motion.li>; })}</ul></div>
    <section><Letters text="This week" /><p>Bigger ones. They change every Monday.</p><ul className="weeks">{weekly().map((c, i) => { const n = Math.min(c.n, s.week?.[c.e] ?? 0), ok = n >= c.n; return <li key={c.t} className={ok ? "done" : ""}><PropArt id={ART[c.e] ?? (c.e === "group" ? "film" : "star")} /><div><b>{c.t}</b><span className="track"><motion.i initial={{ width: 0 }} whileInView={{ width: `${(n / c.n) * 100}%` }} transition={{ duration: 0.9, delay: i * 0.1 }} /></span></div>{ok ? <Pay c={c} week /> : <strong>{`${n}/${c.n}`}</strong>}</li>; })}</ul></section>
    {got.length > 0 && <section><details className="hist"><summary>What you've collected</summary><ul className="rows">{got.slice(0, 12).map((g) => <li key={g.k}><span>{g.t}</span><b>+{g.n}</b><small>{new Date(g.at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</small></li>)}</ul></details></section>}
    <section><Letters text="Patches to earn" /><Badges /></section></main>;
}
