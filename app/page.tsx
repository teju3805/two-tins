"use client";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import "./story.css";

const Go = ({ code, dark }: { code?: boolean; dark?: boolean }) => <div className="acts"><a className={dark ? "btn quiet" : "btn"} href="/play#new">Make a room</a>{code && <a className="btn quiet" href="/arcade">See the games</a>}</div>;
const STORY: { bg: string; ink?: string; h: string; p: string; go?: "both" | "one" }[] = [
  { bg: "#C9DCE6", h: "Different places. Same chaos.", p: "Your people are just one room away. Play games, take pictures, make memories and hang out together.", go: "both" },
  { bg: "#4A6670", ink: "#F5F8F6", h: "They're over there.", p: "Another city, another time zone. In your room, everyone's own local time sits right under their name." },
  { bg: "#D8D3E8", h: "One string.", p: "Make a room and send the link. Up to ten people tap it and they're in, with no download and no account." },
  { bg: "#EFD3CF", h: "Know your people.", p: "Twenty-two games, from quizzes about each other to Imposter and Connect Four. String a few together for a Game Night." },
  { bg: "#F7F8F4", h: "Draw badly.", p: "Every wobbly line shows up on their screen as you draw it. Then take a picture together in the photobooth." },
  { bg: "#BFD8C9", h: "Same brain.", p: "Each say a word, then find the one in between. Keep the best moments in Memories." },
  { bg: "#4A6670", ink: "#F5F8F6", h: "Pull the string.", p: "It takes one link.", go: "one" },
];

export default function Home() {
  const root = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let stop = () => {}, dead = false;
    const el = root.current!, secs = [...el.querySelectorAll<HTMLElement>("section")];
    import("@/lib/stage").then((m) => m.mountStory(cv.current!, secs)).then((s) => { if (dead) s(); else stop = s; }).catch((e) => console.warn("3D is off on this device", e));
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const lenis = new Lenis({ lerp: 0.09 }), tick = (t: number) => lenis.raf(t * 1000);
      lenis.on("scroll", ScrollTrigger.update); gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0);
      secs.forEach((s, i) => gsap.from(s.querySelectorAll("h2 i, h1 i"), { yPercent: 120, rotation: 9, duration: 0.8, ease: "back.out(1.7)", stagger: 0.028, delay: i ? 0 : 0.15, scrollTrigger: { trigger: s, start: "top 45%", toggleActions: "play none none reverse" } }));
      return () => { gsap.ticker.remove(tick); lenis.destroy(); };
    });
    return () => { dead = true; stop(); mm.revert(); };
  }, []);
  return (
    <div ref={root} className="story">
      <canvas ref={cv} aria-hidden="true" />
      {STORY.map((s, i) => {
        const H = i ? "h2" : "h1";
        return (
          <section key={s.h} style={{ background: s.bg, color: s.ink }}>
            {i > 0 && <svg className="edge" viewBox="0 0 1200 90" preserveAspectRatio="none" aria-hidden="true" style={{ transform: i % 2 ? undefined : "scaleX(-1)" }}><path d="M0 50C180 -12 320 92 560 52S960 0 1200 48V91H0Z" fill={s.bg} /></svg>}
            <div className="pin"><div className="say-it">
              <H aria-label={s.h}>{s.h.split(" ").map((w, k) => <span key={k} aria-hidden="true">{[...w].map((c, j) => <i key={j}>{c}</i>)}</span>)}</H>
              <p>{s.p}</p>{s.go && <Go code={s.go === "both"} dark={!!s.ink} />}
            </div></div>
          </section>
        );
      })}
    </div>
  );
}
