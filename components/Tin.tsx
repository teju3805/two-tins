"use client";
import { useEffect, useRef } from "react";

export const TINS: Record<string, { label: string; hex: string }> = {
  mustard: { label: "Mustard", hex: "#EBCB7B" }, guava: { label: "Guava", hex: "#E0A9A6" }, pea: { label: "Pea", hex: "#93BFA3" },
  tomato: { label: "Tomato", hex: "#D69478" }, sea: { label: "Sea", hex: "#8FB5CF" },
};
export type Mood = "smile" | "grin" | "sleep" | "think" | "oops";
const MOUTH: Record<Mood, string> = {
  smile: "M46 102q14 11 28 0", grin: "M43 99q17 24 34 0z", sleep: "M54 105q6 4 12 0", think: "M50 105h18", oops: "M47 108q13 -11 26 0",
};

export function Tin({ tin, mood = "smile", knot }: { tin: string; mood?: Mood; knot?: "l" | "r" }) {
  const ref = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const el = ref.current!, eyesNow = () => el.querySelector<SVGGElement>(".eyes");
    const f = (e: PointerEvent) => {
      const eyes = eyesNow(); if (!eyes) return;
      const r = el.getBoundingClientRect(), dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height * 0.57, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 160) * 5;
      eyes.style.transform = `translate(${(dx / d) * k}px,${(dy / d) * k * 0.8}px)`;
    };
    addEventListener("pointermove", f, { passive: true });
    return () => removeEventListener("pointermove", f);
  }, []);
  const c = TINS[tin]?.hex ?? TINS.mustard.hex, asleep = mood === "sleep";
  return (
    <svg ref={ref} className="tin" viewBox="0 0 120 150" aria-hidden="true">
      <path d="M12 22v104c0 10 21 18 48 18s48-8 48-18V22z" fill="#C9D6DC" />
      <path d="M12 118c0 10 21 18 48 18s48-8 48-18" fill="none" stroke="#9FB1BC" strokeWidth="2.5" />
      <path d="M12 40v70c0 10 21 18 48 18s48-8 48-18V40c0 10-21 18-48 18S12 50 12 40z" fill={c} />
      <path d="M96 52v69c8-3 12-7 12-11V40c0 5-5 9-12 12z" fill="#33474F" opacity=".13" />
      <path d="M20 53v65l6 3V56z" fill="#fff" opacity=".45" />
      <ellipse cx="60" cy="22" rx="48" ry="17" fill="#EDF3F5" /><ellipse cx="60" cy="22" rx="39" ry="12" fill="#8FA3B0" />
      <path d="M21 22c0-7 17-12 39-12s39 5 39 12c-6-5-21-8-39-8s-33 3-39 8z" fill="#6C818F" />
      {asleep
        ? <path d="M34 88q8 6 16 0M70 88q8 6 16 0" fill="none" stroke="#33474F" strokeWidth="4" strokeLinecap="round" />
        : <g className="eyes"><g className="blink"><circle cx="42" cy="86" r="6.5" fill="#33474F" /><circle cx="78" cy="86" r="6.5" fill="#33474F" /><circle cx="44" cy="83.5" r="2" fill="#fff" /><circle cx="80" cy="83.5" r="2" fill="#fff" /></g></g>}
      <path d={MOUTH[mood]} fill={mood === "grin" ? "#33474F" : "none"} stroke="#33474F" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      {knot && <circle data-knot={knot} cx={knot === "r" ? 108 : 12} cy="80" r="5.5" fill="#CF7F68" />}
    </svg>
  );
}
