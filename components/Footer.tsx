"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { sb } from "@/lib/sb";
import { PropArt } from "./Prop";
import { party } from "./Fun";
export function Footer() {
  const at = usePathname(), [t, setT] = useState(""), [msg, setMsg] = useState("");
  return <footer className={"foot2 on" + (at.split("/")[1] || "home")}><div className="f-say"><svg className="f-line" viewBox="0 0 600 60" aria-hidden="true"><path d="M20 14Q300 96 580 14" fill="none" stroke="#E0628F" strokeWidth="5" strokeLinecap="round" /></svg><PropArt id="tin" className="ft1" /><p>Different places.<br />Same chaos.</p><PropArt id="tin" className="ft2" /></div>
    <nav aria-label="Footer"><Link href="/about">About</Link><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link><Link href="/arcade">Arcade</Link><Link href="/photobooth">Photobooth</Link></nav>
    <form onSubmit={async (e) => { e.preventDefault(); if (!t.trim()) return; const { error } = await sb.from("feedback").insert({ body: t.trim() }); if (error) setMsg("That didn't send. Check your internet and try again."); else { setT(""); setMsg("Got it. Thank you, honestly."); party(); } }}><label htmlFor="fb">Found something odd, or have an idea?</label><div><input id="fb" value={t} maxLength={1000} placeholder="Tell us" onChange={(e) => { setT(e.target.value); setMsg(""); }} /><button className="btn small butter">Send</button></div><p role="status">{msg || "No name attached unless you add one."}</p></form><small>© {new Date().getFullYear()} Two Tins</small></footer>;
}
