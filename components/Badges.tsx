"use client";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { BADGES, stats } from "@/lib/store";
import { burst } from "./Fun";
import { PropArt } from "./Prop";
import { twang } from "./Thread";
import "./badges.css";
const ART = ["tin", "crown", "nerd", "camera", "cloud", "hearts3", "smiley", "bestface"], BG = ["#F7B8D0", "#FFE09A", "#B9D8FF", "#C8E8C5", "#8173B9", "#FFD3E3", "#FFE09A", "#D9D1F2"];
export function Badges() {
  const [s, set] = useState<ReturnType<typeof stats> | null>(null); useEffect(() => set(stats()), []);
  return <ul className="patches">{BADGES.map((b, i) => { const n = Math.min(b.n, s?.all[b.e] ?? 0), won = n >= b.n; return <motion.li key={b.t} className={won ? "won" : ""} whileHover={{ rotate: i % 2 ? 4 : -4, scale: 1.04 }} onTap={(e) => { if (won && "clientX" in e) { burst(e.clientX, e.clientY, 26, 18); twang(440); } }}><div className="patch" style={{ "--b": BG[i], "--p": n / b.n } as React.CSSProperties}><span><PropArt id={ART[i]} /></span></div><b>{b.t}</b><span>{b.d}</span><small>{won ? "Earned" : `${n} of ${b.n}`}</small></motion.li>; })}</ul>;
}
