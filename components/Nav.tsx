"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { Bell, useSocial } from "./Social";
import { Tin } from "./Tin";

const I: Record<string, string> = {
  home: "M4 11.5 12 5l8 6.5V20h-5.5v-5h-5v5H4z", arcade: "M7 8h10a4 4 0 0 1 4 4.4l-.4 3.4a2.3 2.3 0 0 1-4.1 1.1L15 15H9l-1.5 1.9a2.3 2.3 0 0 1-4.1-1.1L3 12.4A4 4 0 0 1 7 8zM8 10.500v3M6.500 12h3M16 11.200v.1M17.500 13v.1",
  hang: "M4 12v6M20 12v6M4 15h16M6 12V9a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v3", photo: "M4 8h3.500L9 6h6l1.500 2H20v11H4zM12 16.500a3.300 3.300 0 1 0 0-6.600 3.300 3.300 0 0 0 0 6.600z", challenge: "M6 20V5M6 6h11l-2.500 3.500L17 13H6", memories: "M5 5h14v14H5zM5 16l4-4 3 3 3-4 4 4M9 9v.1", you: "M12 12a3.600 3.600 0 1 0 0-7.200 3.600 3.600 0 0 0 0 7.200zM5 20c.700-3.600 3.500-5.500 7-5.500s6.300 1.900 7 5.500",
};
const LINKS: [string, string, string, string][] = [["/", "Home", "home", "#FFE09A"], ["/arcade", "Arcade", "arcade", "#D9D1F2"], ["/play", "Hangout", "hang", "#B9D8FF"], ["/photobooth", "Photobooth", "photo", "#F7B8D0"], ["/challenges", "Challenges", "challenge", "#C8E8C5"], ["/memories", "Memories", "memories", "#FFE09A"], ["/profile", "Profile", "you", "#B9D8FF"]];
export function Icon({ n }: { n: string }) { return <svg className="ico" viewBox="0 0 24 24" aria-hidden="true"><path d={I[n]} /></svg>; }
export function Nav() {
  const at = usePathname(), { me } = useSocial();
  return (
    <nav className="nav" aria-label="Main"><Link className="brand" href="/" aria-label="Two Tins, home"><svg className="logo" viewBox="0 0 64 34" aria-hidden="true"><path d="M20 22Q32 34 44 22" fill="none" stroke="#E0628F" strokeWidth="3" strokeLinecap="round" /><g stroke="#302B3D" strokeWidth="2.400" strokeLinejoin="round"><g className="lt"><path d="M3 7v20c0 3 4 5 9 5s9-2 9-5V7z" fill="#FFD36E" /><ellipse cx="12" cy="7" rx="9" ry="3.600" fill="#FFFCF7" /></g><g className="rt"><path d="M43 7v20c0 3 4 5 9 5s9-2 9-5V7z" fill="#F49BBE" /><ellipse cx="52" cy="7" rx="9" ry="3.600" fill="#FFFCF7" /></g></g><g fill="#302B3D"><circle cx="9" cy="19" r="1.700" /><circle cx="15" cy="19" r="1.700" /><circle cx="49" cy="19" r="1.700" /><circle cx="55" cy="19" r="1.700" /></g></svg>Two Tins</Link>
      <ul>{LINKS.map(([h, t, i, c]) => { const here = h === "/" ? at === "/" : at.startsWith(h); return <li key={h} className={i} style={{ "--c": c } as React.CSSProperties}><Link href={h} aria-current={here ? "page" : undefined}>{here && <motion.span layoutId="here" className="here" transition={{ type: "spring", bounce: 0.35, duration: 0.6 }} />}{i === "you" && me ? <span className="navtin"><Tin tin={me.tin} wear={me.wear} /></span> : <Icon n={i} />}<span>{t}</span></Link></li>; })}</ul><Bell />
    </nav>
  );
}
