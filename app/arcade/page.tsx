"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Marquee } from "@/components/vendor/Marquee";
import { Floaties, Letters, Pixel, Sticker, Swap, burst, type Bit } from "@/components/Fun";
import { GameArt } from "@/components/GameArt";
import { PropArt } from "@/components/Prop";
import { CATS, GAMES, type Game } from "@/lib/games";
import { favs, toggleFav } from "@/lib/store";
import { twang } from "@/components/Thread";
import "./arcade.css";

const SHAPE = ["cab", "qcard", "blob", "love", "piece"], SAY = ["Two minutes, no thinking, instant grudges.", "How well do you really know each other? Risky.", "Nothing here is fair and nobody is sorry.", "For the two of you, or the few of you who count.", "Loser has to admit the other one is smarter."];
const BITS: Bit[][] = [[{ id: "pixelheart", x: "88%", y: "8%", w: 58, d: 1.2 }, { id: "wow", x: "3%", y: "70%", w: 86, r: -10, d: 0.7 }], [{ id: "huh", x: "84%", y: "7%", w: 108, r: 8, d: 1 }, { id: "nerd", x: "60%", y: "9%", w: 92, r: -8, d: 1.5 }], [{ id: "pow", x: "78%", y: "4%", w: 140, r: 8, d: 1.3 }, { id: "anger", x: "2%", y: "84%", w: 62, d: 0.8 }, { id: "help", x: "93%", y: "72%", w: 80, r: 9, d: 1 }], [{ id: "hearts3", x: "80%", y: "8%", w: 96, r: 8, d: 1.1 }, { id: "bow", x: "2%", y: "60%", w: 80, r: -12, d: 0.8 }], [{ id: "sparkle", x: "86%", y: "10%", w: 74, d: 1 }, { id: "arrow", x: "62%", y: "14%", w: 78, r: 10, d: 0.6 }]];
const people = (g: Game) => (g.min === g.max ? `${g.min} people` : `${g.min} to ${g.max}`);
const Heads = ({ g }: { g: Game }) => <span className="heads"><span aria-hidden="true">{Array.from({ length: Math.min(g.min, 3) }, (_, i) => <Pixel key={i} c={["#FFD36E", "#F49BBE", "#9CC4FA"][i]} />)}</span>{people(g)}</span>;

export default function Arcade() {
  const [open, setOpen] = useState<Game | null>(null), [pick, setPick] = useState<number | null>(null), [love, setLove] = useState<string[]>([]), floor = useRef<HTMLElement>(null);
  useEffect(() => { setLove(favs()); setPick(Math.floor(Date.now() / 864e5) % GAMES.length); }, []);
  const G = GAMES[pick ?? 13], next = () => { let n = pick ?? 0; while (n === pick) n = Math.floor(Math.random() * GAMES.length); setPick(n); [262, 349, 440].forEach((h, i) => setTimeout(() => twang(h), i * 60)); };
  return <main className="arc"><section className="arc-hero" ref={floor} onPointerMove={(e) => { const r = floor.current!.getBoundingClientRect(); floor.current!.style.setProperty("--x", `${e.clientX - r.left}px`); floor.current!.style.setProperty("--y", `${e.clientY - r.top}px`); }}>
      <div className="arc-copy"><Letters as="h1" text="Arcade" className="neon" /><p>Twenty-two games. Everyone plays on their own phone, in the same room. Pick one and it'll be waiting when you get there.</p><div className="foot start"><button className="btn butter" onClick={() => setOpen(G)}><Swap a={`Play ${G.name}`} b="Insert coin" /></button><button className="btn quiet" onClick={next}><Swap a="Something else" b="Shuffle!" /></button></div></div>
      <div className="bigcab awake"><div className="marq"><span key={G.id}>{G.name}</span></div><div className="screen"><AnimatePresence mode="popLayout" initial={false}><motion.div key={G.id} initial={{ y: "-100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}><GameArt id={G.id} /></motion.div></AnimatePresence><i /></div><div className="deck"><button className="stick" aria-label="Shuffle the featured game" onClick={next}><i /></button><p>{G.line}</p><span><button className="bt b1" aria-label="Play the featured game" onClick={() => setOpen(G)} /><button className="bt b2" aria-label="Celebrate" onClick={(e) => burst(e.clientX, e.clientY, 40, 24)} /></span></div><div className="leg" aria-hidden="true"><b>25¢</b><b>25¢</b></div></div>
      <div className="walkers" aria-hidden="true"><Pixel c="#FFD36E" /><Pixel c="#9BD3A0" /><Pixel c="#F49BBE" /></div></section>
    <Marquee pauseOnHover repeat={3} className="names">{GAMES.map((g) => <span key={g.id}>{g.name}</span>)}</Marquee>
    {CATS.map((c, i) => <section key={c} className={"zone z-" + SHAPE[i]}><Floaties bits={BITS[i]} /><header><Letters text={c === "Brain" ? "Brain games" : c} /><p>{SAY[i]}</p></header>
      <div className="lot">{GAMES.filter((g) => g.cat === c).map((g, k) => <motion.article key={g.id} className={`${SHAPE[i]} n${k}`} initial={{ y: 70, rotate: k % 2 ? 8 : -8 }} whileInView={{ y: 0, rotate: 0 }} viewport={{ once: true, margin: "0px 0px -6% 0px" }} transition={{ type: "spring", bounce: 0.45, duration: 0.8, delay: (k % 4) * 0.06 }}><button onClick={() => { setOpen(g); twang(294 + k * 30); }}><span className="pic"><GameArt id={g.id} /></span><span className="tx"><b>{g.name}</b><span>{g.line}</span><Heads g={g} /></span>{love.includes(g.id) && <PropArt id="heart" className="lovemark" />}</button></motion.article>)}</div></section>)}
    <AnimatePresence>{open && <Sheet g={open} loved={love.includes(open.id)} love={() => setLove(toggleFav(open.id))} close={() => setOpen(null)} />}</AnimatePresence></main>;
}
function Sheet({ g, loved, love, close }: { g: Game; loved: boolean; love: () => void; close: () => void }) {
  const go = useRouter(), box = useRef<HTMLDivElement>(null);
  useEffect(() => { const was = document.activeElement as HTMLElement | null; box.current?.focus(); const f = (e: KeyboardEvent) => { if (e.key === "Escape") close(); }; addEventListener("keydown", f); return () => { removeEventListener("keydown", f); was?.focus?.(); }; }, []); // eslint-disable-line
  return <motion.div className="veil" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={(e) => e.target === e.currentTarget && close()}><motion.div ref={box} tabIndex={-1} className={"sheet awake y-" + SHAPE[CATS.indexOf(g.cat)]} role="dialog" aria-modal="true" aria-label={g.name} initial={{ y: 200, rotate: -9, scale: 0.8 }} animate={{ y: 0, rotate: 0, scale: 1 }} exit={{ y: 240, rotate: 7 }} transition={{ type: "spring", bounce: 0.35, duration: 0.6 }}>
    <button className="x" aria-label="Close" onClick={close}>×</button><div className="spic"><GameArt id={g.id} /></div><h2>{g.name}</h2><p>{g.line}</p><ol>{g.how.map((h) => <li key={h}>{h}</li>)}</ol><Heads g={g} />
    <div className="foot"><button className="btn" onClick={() => { sessionStorage.setItem("tt:want", g.id); go.push("/play"); }}><Swap a="Play this" b="Get a room" /></button><button className="btn quiet" aria-pressed={loved} onClick={(e) => { if (!loved) burst(e.clientX, e.clientY, 26, 16); love(); }}>{loved ? "A favourite" : "Add to favourites"}</button></div></motion.div></motion.div>;
}
