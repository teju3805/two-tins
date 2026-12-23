import Link from "next/link";
import { Tin } from "@/components/Tin";
import "./paper.css";
export default function Lost() { return <main className="lost"><div className="cut"><Tin tin="mustard" mood="oops" /><svg viewBox="0 0 180 90" aria-hidden="true"><path d="M0 20Q30 80 66 62M180 20Q150 84 112 58" fill="none" stroke="#F7B8D0" strokeWidth="6" strokeLinecap="round" /><path d="M84 30l4 14M96 28l-2 14" stroke="#FFE09A" strokeWidth="5" strokeLinecap="round" /></svg><Tin tin="guava" mood="think" /></div><h1>Someone cut the string.</h1><p>There's no page here. It may have moved, or the link lost a letter on the way.</p><Link className="btn butter" href="/">Back to the start</Link></main>; }
