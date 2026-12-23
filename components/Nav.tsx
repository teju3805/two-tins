"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";

const I: Record<string, string> = {
  home: "M4 11.5 12 5l8 6.5V20h-5.5v-5h-5v5H4z", arcade: "M7 8h10a4 4 0 0 1 4 4.4l-.4 3.4a2.3 2.3 0 0 1-4.1 1.1L15 15H9l-1.5 1.9a2.3 2.3 0 0 1-4.1-1.1L3 12.4A4 4 0 0 1 7 8zM8 10.500v3M6.500 12h3M16 11.200v.1M17.500 13v.1",
  hang: "M4 12v6M20 12v6M4 15h16M6 12V9a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v3", photo: "M4 8h3.500L9 6h6l1.500 2H20v11H4zM12 16.500a3.300 3.300 0 1 0 0-6.600 3.300 3.300 0 0 0 0 6.600z", challenge: "M6 20V5M6 6h11l-2.500 3.500L17 13H6", memories: "M5 5h14v14H5zM5 16l4-4 3 3 3-4 4 4M9 9v.1", you: "M12 12a3.600 3.600 0 1 0 0-7.200 3.600 3.600 0 0 0 0 7.200zM5 20c.700-3.600 3.500-5.500 7-5.500s6.300 1.900 7 5.500",
};
const LINKS = [["/", "Home", "home"], ["/arcade", "Arcade", "arcade"], ["/play", "Hangout", "hang"], ["/photobooth", "Photobooth", "photo"], ["/challenges", "Challenges", "challenge"], ["/memories", "Memories", "memories"], ["/profile", "Profile", "you"]];
export function Icon({ n }: { n: string }) { return <svg className="ico" viewBox="0 0 24 24" aria-hidden="true"><path d={I[n]} /></svg>; }
export function Nav() {
  const at = usePathname();
  return (
    <nav className="nav" aria-label="Main"><Link className="brand" href="/">Two Tins</Link>
      <ul>{LINKS.map(([h, t, i]) => { const here = h === "/" ? at === "/" : at.startsWith(h); return <li key={h} className={i}><Link href={h} aria-current={here ? "page" : undefined}>{here && <motion.span layoutId="here" className="here" transition={{ type: "spring", bounce: 0.25, duration: 0.5 }} />}<Icon n={i} /><span>{t}</span></Link></li>; })}</ul>
    </nav>
  );
}
