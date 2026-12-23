"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, MotionConfig, animate, motion, useInView, useReducedMotion, useScroll, useTransform } from "motion/react";
import confetti from "canvas-confetti";
import { PropArt } from "./Prop";
import { twang } from "./Thread";

const CANDY = ["#F7B8D0", "#B9D8FF", "#C8E8C5", "#FFE09A", "#8173B9", "#F2608F"];
let hearts: confetti.Shape | null = null;
const shapes = (): confetti.Shape[] => { hearts ??= confetti.shapeFromPath({ path: "M10 18C-6 8 2-2 10 5 18-2 26 8 10 18z" }); return ["star", "circle", hearts]; };
/** A small spray of stars and hearts from a point on the screen. */
export function burst(x = innerWidth / 2, y = innerHeight / 2, n = 60, speed = 28) { void confetti({ particleCount: n, spread: 360, startVelocity: speed, ticks: n < 20 ? 34 : 130, gravity: n < 20 ? 0.7 : 0.9, scalar: n < 20 ? 0.62 : 0.95, origin: { x: x / innerWidth, y: y / innerHeight }, colors: CANDY, shapes: shapes(), disableForReducedMotion: true, zIndex: 90 }); }
export function party() { burst(innerWidth * 0.2, innerHeight * 0.55, 55, 40); setTimeout(() => burst(innerWidth * 0.8, innerHeight * 0.55, 55, 40), 180); }

/** A drawn sticker that wobbles, spins or hops when you poke it. With a mouse you can also throw it about. */
export function Sticker({ id, className = "", children }: { id?: string; className?: string; children?: ReactNode }) {
  const el = useRef<HTMLSpanElement>(null), [mouse, setMouse] = useState(false); useEffect(() => setMouse(matchMedia("(hover: hover) and (pointer: fine)").matches), []);
  const poke = (e: MouseEvent | TouchEvent | PointerEvent) => { const n = el.current; if (!n) return; const k = Math.floor(Math.random() * 3), i = n.firstElementChild as HTMLElement; twang(260 + Math.random() * 260); if ("clientX" in e) burst(e.clientX, e.clientY, 9, 11); void animate(i, k === 0 ? { rotate: [0, 380, 360], scale: [1, 1.25, 1] } : k === 1 ? { y: [0, -46, 0, -14, 0], scaleY: [1, 1.12, 0.86, 1.04, 1] } : { rotate: [0, -22, 18, -12, 6, 0], scale: [1, 1.2, 1.15, 1.08, 1] }, { duration: 0.75 }).then(() => { i.style.transform = ""; }); };
  return <motion.span ref={el} className={"sticker " + className} drag={mouse} dragMomentum dragTransition={{ power: 0.18, timeConstant: 180 }} dragElastic={0.6} whileHover={{ scale: 1.08, rotate: 5 }} whileDrag={{ scale: 1.14, rotate: -7, zIndex: 9 }} onTap={(e) => poke(e)} aria-hidden="true"><span>{id ? <PropArt id={id} /> : children}</span></motion.span>;
}
export type Bit = { id?: string; x: string; y: string; w: number; r?: number; d?: number; phone?: boolean; node?: ReactNode; c?: string };
function Floaty({ b, i, y }: { b: Bit; i: number; y: ReturnType<typeof useScroll>["scrollYProgress"] }) {
  const d = b.d ?? 0.5, py = useTransform(y, [0, 1], [d * 90, d * -90]);
  return <motion.span className={`floaty ${b.phone ? "" : "nophone"} ${b.c ?? ""}`} style={{ left: b.x, top: b.y, width: b.w, y: py }}><span className="lean" style={{ "--d": d } as React.CSSProperties}><span className="bob" style={{ "--r": `${b.r ?? 0}deg`, animationDelay: `${-i * 1.7}s`, animationDuration: `${6 + (i % 4) * 1.3}s` } as React.CSSProperties}><Sticker id={b.id}>{b.node}</Sticker></span></span></motion.span>;
}
/** Things floating in a section. They drift with the scroll and lean away from the mouse. */
export function Floaties({ bits }: { bits: Bit[] }) {
  const el = useRef<HTMLDivElement>(null), { scrollYProgress } = useScroll({ target: el, offset: ["start end", "end start"] }), calm = useReducedMotion();
  useEffect(() => { if (calm) return; let raf = 0; const f = (e: PointerEvent) => { if (e.pointerType !== "mouse" || raf) return; raf = requestAnimationFrame(() => { raf = 0; el.current?.style.setProperty("--mx", (e.clientX / innerWidth - 0.5).toFixed(3)); el.current?.style.setProperty("--my", (e.clientY / innerHeight - 0.5).toFixed(3)); }); }; addEventListener("pointermove", f, { passive: true }); return () => { removeEventListener("pointermove", f); cancelAnimationFrame(raf); }; }, [calm]);
  return <div className="floaties" ref={el} aria-hidden="true">{bits.map((b, i) => <Floaty key={i} b={b} i={i} y={scrollYProgress} />)}</div>;
}

/** A heading whose letters drop in one by one, then bounce when the mouse runs over them. */
export function Letters({ text, as = "h2", className = "", mark }: { text: string; as?: "h1" | "h2"; className?: string; mark?: string }) {
  const H = motion[as], ref = useRef<HTMLHeadingElement>(null), seen = useInView(ref, { once: true, margin: "0px 0px -12% 0px" }); let n = 0;
  return <H ref={ref} className={"letters " + className} aria-label={text} initial={false} animate={seen ? "in" : "out"}>{text.split(" ").map((w, k) => <span key={k} aria-hidden="true" className={mark && w.replace(/[^\w]/g, "") === mark ? "lw marked" : "lw"}>{[...w].map((c, j) => { const i = n++; return <motion.i key={j} variants={{ out: { y: "0.7em", rotate: (i % 2 ? 1 : -1) * 16, opacity: 0 }, in: { y: 0, rotate: 0, opacity: 1, transition: { type: "spring", bounce: 0.55, duration: 0.7, delay: i * 0.022 } } }} whileHover={{ y: "-0.16em", rotate: i % 2 ? 7 : -7, transition: { type: "spring", bounce: 0.7, duration: 0.3 } }}>{c}</motion.i>; })}</span>)}</H>;
}
/** Button words that roll over to something sillier on hover. */
export const Swap = ({ a, b }: { a: string; b: string }) => <span className="swap" aria-label={a}><span aria-hidden="true">{a}</span><span aria-hidden="true">{b}</span></span>;
export function Typed({ lines }: { lines: string[] }) {
  const [i, setI] = useState(0), [n, setN] = useState(0), calm = useReducedMotion(), t = lines[i];
  useEffect(() => { if (calm) { setN(t.length); return; } const id = setTimeout(() => { if (n < t.length) setN(n + 1); else { setN(0); setI((i + 1) % lines.length); } }, n < t.length ? 46 : 2600); return () => clearTimeout(id); }, [n, i, calm, t, lines.length]);
  return <span className="typed"><span className="sr">{lines[0]}</span><span aria-hidden="true">{t.slice(0, n)}<i /></span></span>;
}
/** Leans towards the mouse like a card in your hand. */
export function Tilt({ children, className = "", max = 9 }: { children: ReactNode; className?: string; max?: number }) {
  const el = useRef<HTMLDivElement>(null), calm = useReducedMotion();
  return <div ref={el} className={"tilt " + className} onPointerMove={(e) => { if (calm || e.pointerType !== "mouse") return; const r = el.current!.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height, s = el.current!.style; s.setProperty("--ry", `${(x - 0.5) * 2 * max}deg`); s.setProperty("--rx", `${(0.5 - y) * 2 * max}deg`); s.setProperty("--gx", `${x * 100}%`); s.setProperty("--gy", `${y * 100}%`); }} onPointerLeave={() => { el.current!.style.setProperty("--ry", "0deg"); el.current!.style.setProperty("--rx", "0deg"); }}><div>{children}</div></div>;
}
export const Rise = ({ children, className = "", d = 0, r = 0 }: { children: ReactNode; className?: string; d?: number; r?: number }) => <motion.div className={className} initial={{ y: 60, rotate: r + 6, scale: 0.92 }} whileInView={{ y: 0, rotate: r, scale: 1 }} viewport={{ once: true, margin: "0px 0px -10% 0px" }} transition={{ type: "spring", bounce: 0.4, duration: 0.9, delay: d }}>{children}</motion.div>;

/* A tiny pixel tin that sometimes wanders across the bottom of the page. */
const PIX = ["..####..", ".#oooo#.", ".######.", "#pppppp#", "#pkppkp#", "#pppppp#", "#ppkkpp#", "#pppppp#", ".######.", "..#..#.."], INKS: Record<string, string> = { "#": "#302B3D", o: "#D9E2EC", p: "#F7B8D0", k: "#302B3D" };
export const Pixel = ({ c = "#F7B8D0" }: { c?: string }) => <svg viewBox="0 0 8 10" className="pixel" shapeRendering="crispEdges" aria-hidden="true">{PIX.flatMap((row, y) => [...row].map((k, x) => (k === "." ? null : <rect key={`${x},${y}`} x={x} y={y} width="1.02" height="1.02" fill={k === "p" ? c : INKS[k]} />)))}</svg>;
function Visitor() {
  const [on, setOn] = useState(0), [out, setOut] = useState(false), calm = useReducedMotion(), left = on % 2 === 0;
  useEffect(() => { if (calm) return; let t: any; const go = (ms: number) => { t = setTimeout(() => { if (!document.hidden) { setOut(false); setOn((n) => n + 1); } go(38000 + Math.random() * 30000); }, ms); }; go(9000); return () => clearTimeout(t); }, [calm]);
  return <AnimatePresence>{on > 0 && !out && <motion.button key={on} className="visitor" tabIndex={-1} aria-hidden="true" initial={{ x: left ? "-12vw" : "106vw" }} animate={{ x: left ? "106vw" : "-12vw" }} exit={{ y: -160, opacity: 0, rotate: 540, transition: { duration: 0.6 } }} transition={{ duration: 15, ease: "linear" }} onAnimationComplete={() => setOut(true)} onClick={(e) => { burst(e.clientX, e.clientY, 50, 26); [330, 392, 523].forEach((h, i) => setTimeout(() => twang(h), i * 90)); setOut(true); }}><span style={{ scale: left ? "1 1" : "-1 1" }}><Pixel c={CANDY[on % 4]} /></span></motion.button>}</AnimatePresence>;
}
/** A butterfly that follows the mouse, in no hurry at all. */
function Follower() {
  const el = useRef<HTMLSpanElement>(null), calm = useReducedMotion();
  useEffect(() => {
    if (calm || !matchMedia("(hover: hover) and (pointer: fine)").matches) return; let x = -80, y = 200, tx = -80, ty = 200, raf = 0, t = 0; const n = el.current!;
    const step = () => { t += 0.05; const gx = tx + 34 + Math.sin(t * 1.3) * 16, gy = ty + 30 + Math.cos(t * 1.7) * 12, dx = gx - x, dy = gy - y; x += dx * 0.045; y += dy * 0.045; n.style.transform = `translate(${x}px,${y}px) rotate(${Math.max(-28, Math.min(28, dx * 0.16))}deg)`; raf = Math.abs(dx) + Math.abs(dy) > 90 || performance.now() - last < 6000 ? requestAnimationFrame(step) : 0; };
    let last = 0; const f = (e: PointerEvent) => { last = performance.now(); tx = e.clientX; ty = e.clientY; n.style.opacity = "1"; if (!raf) raf = requestAnimationFrame(step); };
    addEventListener("pointermove", f, { passive: true }); return () => { removeEventListener("pointermove", f); cancelAnimationFrame(raf); };
  }, [calm]);
  return <span ref={el} className="follower" aria-hidden="true"><PropArt id="fly" className="a-flap" /></span>;
}
let first = true;
/** Lifts a striped curtain whenever you move to another page. */
export function Curtain() { const [show] = useState(() => !first); useEffect(() => { first = false; }, []); return show ? <motion.div className="curtain" aria-hidden="true" initial={{ y: "0%" }} animate={{ y: "-112%" }} transition={{ duration: 0.62, ease: [0.7, 0, 0.25, 1] }} /> : null; }
export function Fx({ children }: { children: ReactNode }) {
  const at = usePathname();
  useEffect(() => { const f = (e: PointerEvent) => { const t = e.target as Element; if (t.closest?.("button:not(:disabled),a,.btn") && !t.closest(".studio,.sticker,.pad,.visitor,.dock,.c4,.ttt")) burst(e.clientX, e.clientY, 6, 8); }; addEventListener("pointerdown", f, { passive: true }); return () => removeEventListener("pointerdown", f); }, []);
  return <MotionConfig reducedMotion="user">{children}<div className="extras">{at !== "/photobooth" && <Follower />}<Visitor /></div></MotionConfig>;
}
