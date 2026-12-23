"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Marquee } from "@/components/vendor/Marquee";
import { CATS, GAMES } from "@/lib/games";

export default function Arcade() {
  const [open, setOpen] = useState("");
  return <main className="page arcade"><header className="head"><h1>Arcade</h1><p>Games open inside a room, so everyone plays on their own phone. Make one, then pick.</p><a className="btn" href="/play">Make a room</a></header>
    <Marquee pauseOnHover repeat={3} className="names">{GAMES.map((g) => <span key={g.id}>{g.name}</span>)}</Marquee>
    {CATS.map((c, i) => <section key={c}><h2>{c}</h2><div className="cards">{GAMES.filter((g) => g.cat === c).map((g) => <motion.article layout key={g.id} className={`c-${i}${open === g.id ? " open" : ""}`} whileHover={{ y: -4 }}><button aria-expanded={open === g.id} onClick={() => setOpen(open === g.id ? "" : g.id)}><b>{g.name}</b><span>{g.line}</span><small>{g.min === g.max ? `${g.min} people` : `${g.min} to ${g.max} people`}</small></button><AnimatePresence>{open === g.id && <motion.ol initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>{g.how.map((h) => <li key={h}>{h}</li>)}</motion.ol>}</AnimatePresence></motion.article>)}</div></section>)}</main>;
}
