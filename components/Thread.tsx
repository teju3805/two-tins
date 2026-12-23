"use client";
import { useEffect, useRef } from "react";

const N = 26;
let ac: AudioContext | null = null;
/** A short plucked-string note. */
export function twang(hz = 220) {
  try {
    if (localStorage.getItem("tt:mute")) return;
    ac ??= new AudioContext();
    if (ac.state !== "running") { void ac.resume(); }
    const t = ac.currentTime, g = ac.createGain(), o = ac.createOscillator(), o2 = ac.createOscillator();
    o.type = "triangle"; o2.type = "sine"; o.frequency.setValueAtTime(hz * 1.03, t); o.frequency.exponentialRampToValueAtTime(hz, t + 0.08); o2.frequency.value = hz * 2.01;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
    o.connect(g); o2.connect(g); g.connect(ac.destination); o.start(t); o2.start(t); o.stop(t + 0.75); o2.stop(t + 0.75);
  } catch {}
}
/** Send something along the string. dir 1 travels left to right. */
export const ride = (e: string, dir: 1 | -1) => dispatchEvent(new CustomEvent("tt:ride", { detail: { e, dir } }));

/** A rope between the two [data-knot] marks inside the parent. It can be plucked, and things can ride along it. */
export function Thread({ sag = 1.05, slack = false, drop = 999 }: { sag?: number; slack?: boolean; drop?: number }) {
  const svg = useRef<SVGSVGElement>(null);
  const cfg = useRef({ sag, slack, drop }); cfg.current = { sag, slack, drop };
  useEffect(() => {
    const el = svg.current!, box = el.parentElement!, path = el.querySelector("path")!, g = el.querySelector("g")!;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const x = new Float64Array(N), y = new Float64Array(N), px = new Float64Array(N), py = new Float64Array(N);
    let ready = false, raf = 0, on = true, m = { x: -999, y: -999, vx: 0, vy: 0 }, lastTwang = 0, sagNow = cfg.current.sag;
    const riders: { n: SVGTextElement; dir: number; t: number }[] = [];
    const step = () => {
      raf = requestAnimationFrame(step);
      if (!on) return;
      const a = box.querySelector("[data-knot=r]"), b = box.querySelector("[data-knot=l]");
      if (!a || !b) return;
      const o = el.getBoundingClientRect(), ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
      const ax = ra.left + ra.width / 2 - o.left, ay = ra.top + ra.height / 2 - o.top, bx = rb.left + rb.width / 2 - o.left, by = rb.top + rb.height / 2 - o.top;
      if (!ready) { for (let i = 0; i < N; i++) { x[i] = px[i] = ax + ((bx - ax) * i) / (N - 1); y[i] = py[i] = ay + ((by - ay) * i) / (N - 1); } ready = true; }
      const span = Math.hypot(bx - ax, by - ay) || 1;
      // drop caps how far the middle hangs, in pixels, so a wide screen does not get a huge loop.
      sagNow += (Math.min(cfg.current.slack ? 1.35 : cfg.current.sag, 1 + (8 / 3) * (cfg.current.drop / span) ** 2) - sagNow) * 0.05;
      const seg = (span * sagNow) / (N - 1);
      let hit = 0;
      for (let i = 1; i < N - 1; i++) {
        const d = Math.hypot(x[i] - m.x, y[i] - m.y);
        if (d < 34 && Math.abs(m.vx) + Math.abs(m.vy) > 1) { y[i] += Math.max(-16, Math.min(16, m.vy)) * (1 - d / 34); x[i] += Math.max(-9, Math.min(9, m.vx)) * 0.4 * (1 - d / 34); hit = Math.abs(m.vy); }
        const vx = (x[i] - px[i]) * 0.975, vy = (y[i] - py[i]) * 0.975;
        px[i] = x[i]; py[i] = y[i]; x[i] += vx; y[i] += vy + 0.42;
      }
      if (hit > 5 && performance.now() - lastTwang > 260 && ac) { lastTwang = performance.now(); twang(150 + Math.random() * 120); }
      m.vx *= 0.7; m.vy *= 0.7;
      for (let k = 0; k < 26; k++) {
        x[0] = ax; y[0] = ay; x[N - 1] = bx; y[N - 1] = by;
        for (let i = 0; i < N - 1; i++) {
          const dx = x[i + 1] - x[i], dy = y[i + 1] - y[i], d = Math.hypot(dx, dy) || 1e-6, f = ((d - seg) / d) * 0.5;
          if (i > 0) { x[i] += dx * f; y[i] += dy * f; }
          if (i < N - 2) { x[i + 1] -= dx * f; y[i + 1] -= dy * f; }
        }
      }
      x[0] = ax; y[0] = ay; x[N - 1] = bx; y[N - 1] = by;
      let s = `M${ax.toFixed(1)} ${ay.toFixed(1)}`;
      for (let i = 1; i < N - 1; i++) s += `Q${x[i].toFixed(1)} ${y[i].toFixed(1)} ${((x[i] + x[i + 1]) / 2).toFixed(1)} ${((y[i] + y[i + 1]) / 2).toFixed(1)}`;
      path.setAttribute("d", s + `L${bx.toFixed(1)} ${by.toFixed(1)}`);
      for (let r = riders.length - 1; r >= 0; r--) {
        const q = riders[r]; q.t += 0.014;
        if (q.t >= 1) { q.n.remove(); riders.splice(r, 1); dispatchEvent(new CustomEvent("tt:land", { detail: q.dir })); continue; }
        if (q.t < 0) continue;
        const u = (q.dir > 0 ? q.t : 1 - q.t) * (N - 1), i = Math.min(N - 2, Math.floor(u)), f = u - i;
        if (i > 0) y[i] += 1.5;
        q.n.setAttribute("x", String(x[i] + (x[i + 1] - x[i]) * f)); q.n.setAttribute("y", String(y[i] + (y[i + 1] - y[i]) * f - 6)); q.n.style.opacity = "1";
      }
    };
    const move = (e: PointerEvent) => {
      const o = el.getBoundingClientRect(), nx = e.clientX - o.left, ny = e.clientY - o.top;
      if (m.x > -900) { m.vx = nx - m.x; m.vy = ny - m.y; }
      m.x = nx; m.y = ny;
    };
    const up = (e: PointerEvent) => { if (e.pointerType !== "mouse") m = { x: -999, y: -999, vx: 0, vy: 0 }; };
    const onRide = (e: Event) => {
      const { e: emo, dir } = (e as CustomEvent).detail;
      const n = document.createElementNS("http://www.w3.org/2000/svg", "text");
      n.textContent = emo; n.setAttribute("text-anchor", "middle"); n.style.opacity = "0"; g.append(n);
      riders.push({ n, dir, t: -0.12 * riders.length });
    };
    const io = new IntersectionObserver(([e]) => { on = e.isIntersecting; if (calm && on) { cancelAnimationFrame(raf); step(); } });
    io.observe(el);
    if (calm) for (let i = 0; i < 60; i++) { cancelAnimationFrame(raf); step(); } else { addEventListener("pointermove", move, { passive: true }); addEventListener("pointerup", up); }
    raf = requestAnimationFrame(step);
    addEventListener("tt:ride", onRide);
    return () => { cancelAnimationFrame(raf); io.disconnect(); removeEventListener("pointermove", move); removeEventListener("pointerup", up); removeEventListener("tt:ride", onRide); };
  }, []);
  return <svg ref={svg} className="thread" aria-hidden="true"><path fill="none" stroke="#CF7F68" strokeWidth="4" strokeLinecap="round" /><g /></svg>;
}
