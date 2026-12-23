"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { motion } from "motion/react";
import Magnet from "@/components/vendor/Magnet";
import { Marquee } from "@/components/vendor/Marquee";
import { Floaties, Letters, Rise, Sticker, Swap, Tilt, Typed, type Bit } from "@/components/Fun";
import { GameArt } from "@/components/GameArt";
import { PropArt } from "@/components/Prop";
import { Polaroid, Shot, Strip } from "@/components/Shot";
import { DECOR, Den, THEMES } from "@/components/Den";
import { Thread } from "@/components/Thread";
import { Tin } from "@/components/Tin";
import { Today } from "@/components/Today";
import { GAMES, gameOf, type GameId } from "@/lib/games";
import "./story.css";
import "./home.css";

const MiniGame = ({ id }: { id: GameId }) => <div className="minigame"><GameArt id={id} /><b>{gameOf(id)!.name}</b></div>;
const HERO: Bit[] = [
  { x: "47%", y: "13%", w: 128, r: -11, d: 1.3, node: <Polaroid n={0} text="us, being normal" tape="tapepink" /> },
  { x: "85%", y: "15%", w: 104, r: 9, d: 0.8, phone: true, c: "p-strip", node: <Strip n={[3, 6, 2]} text="again!!" bg="#8173B9" dark /> },
  { x: "82%", y: "69%", w: 168, r: -7, d: 1.5, node: <MiniGame id="draw" /> },
  { x: "49%", y: "74%", w: 118, r: 8, d: 1.1, c: "p-tin", node: <div className="mini-tin"><Tin tin="pea" mood="grin" wear="bunny" /></div> },
  { id: "huh", x: "64%", y: "10%", w: 118, r: 6, d: 0.6, phone: true, c: "p-huh" }, { id: "smiley", x: "43%", y: "52%", w: 62, r: -10, d: 1.8, phone: true, c: "p-smile" }, { id: "bow", x: "77%", y: "9%", w: 74, r: 14, d: 1.2 },
  { id: "camera", x: "92%", y: "52%", w: 96, r: 11, d: 0.7 }, { id: "sparkle", x: "3%", y: "17%", w: 60, d: 0.5, phone: true, c: "p-spark" }, { id: "cherry", x: "33%", y: "11%", w: 50, r: -8, d: 1 }, { id: "star", x: "67%", y: "87%", w: 54, r: 10, d: 0.6 }, { id: "heart", x: "3%", y: "87%", w: 46, r: -12, d: 0.9, phone: true, c: "p-heart" }, { id: "pixelheart", x: "29%", y: "88%", w: 40, r: 6, d: 1.4 },
];
const STORY = [
  { bg: "#B9D8FF", h: "Different places. Same chaos.", p: "Your favourite people are just one click away." },
  { bg: "#8173B9", ink: "#FFFCF7", h: "They're over there.", p: "Another city, another time zone. In your room, everyone's own local time sits right under their name." },
  { bg: "#FFE09A", h: "One string.", p: "Make a room and send the link. Up to ten people tap it and they're in, with no download and no account." },
];
const OVER: Bit[] = [{ id: "cloud", x: "60%", y: "12%", w: 120, d: 1, phone: true, c: "p-cloud" }, { id: "sparkle", x: "46%", y: "70%", w: 70, d: 0.6 }, { id: "stamp", x: "90%", y: "68%", w: 84, r: 8, d: 1.4 }], STRING: Bit[] = [{ id: "hearts3", x: "52%", y: "16%", w: 90, r: -8, d: 1.2, phone: true, c: "p-hearts" }, { id: "bow", x: "88%", y: "70%", w: 84, r: 10, d: 0.8 }, { id: "doodle", x: "6%", y: "80%", w: 120, d: 0.6 }];
const PICKS: GameId[] = ["imposter", "c4", "draw", "wyr", "brain", "meme", "trivia"];

export default function Home() {
  const root = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null), [theme, setTheme] = useState("morning"), [fan, setFan] = useState(3);
  useEffect(() => {
    let stop = () => {}, dead = false;
    const el = root.current!, secs = [...el.querySelectorAll<HTMLElement>(".tale3d")];
    import("@/lib/stage").then((m) => m.mountStory(cv.current!, secs)).then((s) => { if (dead) s(); else stop = s; }).catch((e) => console.warn("3D is off on this device", e));
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const lenis = new Lenis({ lerp: 0.09 }), tick = (t: number) => lenis.raf(t * 1000);
      lenis.on("scroll", ScrollTrigger.update); gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0);
      secs.forEach((s, i) => gsap.from(s.querySelectorAll("h2 i, h1 i"), { yPercent: 120, rotation: 9, duration: 0.8, ease: "back.out(1.7)", stagger: 0.028, delay: i ? 0 : 0.15, scrollTrigger: { trigger: s, start: "top 45%", toggleActions: "play none none reverse" } }));
      gsap.fromTo(".bigstrip", { yPercent: 14, rotation: 9 }, { yPercent: -14, rotation: 4, ease: "none", scrollTrigger: { trigger: ".h-photo", start: "top bottom", end: "bottom top", scrub: true } });
      gsap.fromTo(".pile > *", { x: (i) => (i - 1.5) * -90, rotation: 0 }, { x: 0, rotation: (i) => [-13, 7, -4, 14][i], ease: "back.out(1.5)", duration: 0.9, stagger: 0.07, scrollTrigger: { trigger: ".pile", start: "top 75%" } });
      return () => { gsap.ticker.remove(tick); lenis.destroy(); };
    });
    return () => { dead = true; stop(); mm.revert(); };
  }, []);
  const g = gameOf(PICKS[fan])!;
  return (
    <div ref={root} className="homepage"><div className="story">
      <canvas ref={cv} aria-hidden="true" />
      {STORY.map((s, i) => {
        const H = i ? "h2" : "h1";
        return (
          <section key={s.h} className="tale3d" style={{ background: s.bg, color: s.ink }}>
            {i > 0 && <svg className="edge" viewBox="0 0 1200 90" preserveAspectRatio="none" aria-hidden="true" style={{ transform: i % 2 ? undefined : "scaleX(-1)" }}><path d="M0 50C180 -12 320 92 560 52S960 0 1200 48V91H0Z" fill={s.bg} /></svg>}
            <div className={"pin pin" + i}><Floaties bits={[HERO, OVER, STRING][i]} /><div className="say-it">
              <H aria-label={s.h}>{s.h.split(" ").map((w, k) => <span key={k} aria-hidden="true">{[...w].map((c, j) => <i key={j}>{c}</i>)}</span>)}</H>
              <p>{s.p}</p>{i === 0 && <div className="acts"><Magnet padding={50} tilt={0}><Link className="btn" href="/play#new"><Swap a="Make a room" b="Go on, then" /></Link></Magnet><Link className="btn quiet" href="/arcade"><Swap a="See the games" b="Ooh, games" /></Link><a className="btn pink" href="#surprise"><Swap a="Surprise me" b="Go on" /></a></div>}
            </div></div>
          </section>
        );
      })}</div>
      <div className="rest">
        <Today />
        <section className="h-games"><div className="h-top"><Letters text="Pick a game." /><p>Twenty-two of them. Quizzes about each other, terrible drawings, one imposter. Point at a card to see what you're in for.</p></div>
          <motion.div className="fan" role="group" aria-label="Some of the games" initial="shut" whileInView="open" viewport={{ once: true, amount: 0.3 }}>{PICKS.map((id, i) => { const off = i - 3; return <motion.button key={id} className={"fancard f" + i + (fan === i ? " up" : "")} aria-pressed={fan === i} onPointerEnter={(e) => e.pointerType === "mouse" && setFan(i)} onFocus={() => setFan(i)} onClick={() => setFan(i)} variants={{ shut: { rotate: 0, x: `${off * -60}%`, y: 90 }, open: { rotate: off * 6, x: 0, y: Math.abs(off) ** 1.7 * 8, transition: { type: "spring", bounce: 0.35, duration: 1, delay: i * 0.05 } } }}><span><GameArt id={id} /><b>{gameOf(id)!.name}</b></span></motion.button>; })}</motion.div>
          <div className="fansay" aria-live="polite"><p key={g.id}><b>{g.name}.</b> {g.line}</p><Link className="btn butter" href="/arcade"><Swap a="Open the Arcade" b="Insert coin" /></Link></div>
          <Marquee pauseOnHover repeat={3} className="names">{GAMES.map((x) => <span key={x.id}>{x.name}</span>)}</Marquee></section>
        <section className="h-hang"><div className="house"><div className="roof" aria-hidden="true"><svg viewBox="0 0 800 150" preserveAspectRatio="none"><path d="M0 150 130 14h540l130 136z" fill="#8173B9" /><path d="M0 150 130 14h540l130 136z" fill="none" stroke="#302B3D" strokeWidth="6" vectorEffect="non-scaling-stroke" /></svg><span>home, sort of</span></div>
            <div className="scene peek" style={{ "--wall": THEMES[theme].wall, "--floor": THEMES[theme].floor } as React.CSSProperties}><Den theme={theme} decor={Object.keys(DECOR)} /><ul className="shelf">{([["mustard", "crown", "Asha", "9:41 pm"], ["guava", "", "Ravi", "12:11 pm"], ["sea", "nerd", "Zoya", "5:11 pm"]] as const).map(([t, w, n, c]) => <li key={n}><div><Tin tin={t} wear={w} mood={n === "Ravi" ? "grin" : "smile"} /></div><p><b>{n}</b><small>{c}</small></p></li>)}</ul></div>
            <div className="keys" role="radiogroup" aria-label="Try a room">{Object.entries(THEMES).map(([k, t]) => <button key={k} role="radio" aria-checked={theme === k} style={{ "--w": t.wall, "--f": t.floor } as React.CSSProperties} onClick={() => setTheme(k)}>{t.name}</button>)}</div></div>
          <div className="h-side"><Letters text="Enter your hangout." /><p>A little room that belongs to all of you. Pick the walls, adopt a pet, switch the lamp off, put the disco ball on. Everything in this one works, so press things.</p><Link className="btn" href="/play"><Swap a="Enter your hangout" b="Shoes off, please" /></Link></div></section>
        <section className="h-photo"><div className="bigstrip" aria-hidden="true"><Strip n={[4, 7, 5, 1]} text="one more, one more" bg="#FFFCF7" /></div>
          <div className="h-mid"><Letters text="Capture the chaos." /><p>Strips, Polaroids, collages and a drawer full of silly glasses. Together, even from different countries.</p><Magnet padding={50} tilt={0}><Link className="btn butter" href="/photobooth"><Swap a="Step into the booth" b="Fix your hair" /></Link></Magnet></div>
          <div className="pile"><Polaroid n={2} text="oh no indeed" tape="tapedots" /><Polaroid n={6} text="WHO let him in" bg="#C8E8C5" /><Polaroid n={3} text="mwah" tape="tapepink" bg="#FFE09A" /><Polaroid n={0} text="day one" /></div>
          <Floaties bits={[{ id: "film", x: "56%", y: "82%", w: 220, r: -8, d: 1.2 }, { id: "shades", x: "44%", y: "8%", w: 130, r: -9, d: 1.5 }, { id: "tache", x: "90%", y: "10%", w: 96, r: 10, d: 0.7 }, { id: "wow", x: "36%", y: "78%", w: 104, r: -6, d: 0.9 }]} /></section>
        <section className="h-book"><div className="spread"><div className="leaf l"><Rise r={-5} className="bk1"><Polaroid n={1} text="garden day" tape="tapecheck" /></Rise><Rise r={6} d={0.1} className="bk2"><div className="snapcard"><Shot n={7} /></div></Rise><p className="scrawl">the one where nobody could stop laughing</p><span className="bk-s1"><Sticker id="flower" /></span><span className="bk-s2"><Sticker id="arrow" /></span></div>
            <div className="leaf r"><Letters text="Save your memories." /><p>Every capture lands in your scrapbook. Caption it, stick things on it, share an album with the people who were there.</p><Link className="btn" href="/memories"><Swap a="Open the scrapbook" b="Get nostalgic" /></Link><span className="bk-s3"><Sticker id="ribbon" /></span><Rise r={5} d={0.15} className="bk3"><Strip n={[5, 0, 3]} text="3 am" bg="#F7B8D0" /></Rise></div><div className="spine" aria-hidden="true" /></div></section>
        <section className="h-end"><div className="callers"><Tilt><div className="big-tin"><Tin tin="mustard" mood="grin" knot="r" wear="party" /></div></Tilt><Tilt><div className="big-tin"><Tin tin="guava" mood="smile" knot="l" wear="hearts" /></div></Tilt><Thread sag={1.1} drop={120} /></div><Letters text="Pull the string." /><p className="typing"><Typed lines={["Come on, it takes one link.", "They're probably awake.", "You owe them a rematch.", "Bring snacks."]} /></p><Link className="btn butter" href="/play#new"><Swap a="Make a room" b="Finally!" /></Link><PropArt id="cloud" className="c1" /><PropArt id="cloud" className="c2" /></section>
      </div>
    </div>
  );
}
