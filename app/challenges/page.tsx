"use client";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { BADGES, daily, stats } from "@/lib/store";

export default function Challenges() {
  const [s, set] = useState<ReturnType<typeof stats> | null>(null); useEffect(() => { set(stats()); }, []);
  if (!s) return <main className="page" />;
  const list = daily(), done = list.filter((c) => (s.today[c.e] ?? 0) >= c.n).length;
  return <main className="page"><header className="head"><h1>Today's three</h1><p>{done === 3 ? "All done. Go to bed." : s.streak ? `You're on a ${s.streak}-day streak. New ones arrive at midnight.` : "Finish any one of these to start a streak. New ones arrive at midnight."}</p></header>
    <ul className="quests">{list.map((c, i) => { const n = Math.min(c.n, s.today[c.e] ?? 0); return <li key={c.t} className={`c-${i} ${n >= c.n ? "done" : ""}`}><b>{c.t}</b><span>{n >= c.n ? "Done" : `${n} of ${c.n}`}</span><i><motion.i initial={{ width: 0 }} animate={{ width: `${(n / c.n) * 100}%` }} transition={{ duration: 0.7 }} /></i></li>; })}</ul>
    <h2>Badges</h2><Badges /></main>;
}
function Badges() { const [s, set] = useState<ReturnType<typeof stats> | null>(null); useEffect(() => set(stats()), []); return <ul className="badges">{BADGES.map((b) => { const n = Math.min(b.n, s?.all[b.e] ?? 0); return <li key={b.t} className={n >= b.n ? "won" : ""}><b>{b.t}</b><span>{b.d}</span><small>{n >= b.n ? "Earned" : `${n} of ${b.n}`}</small></li>; })}</ul>; }
