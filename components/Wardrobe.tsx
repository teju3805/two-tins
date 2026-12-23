"use client";
import { useEffect, useState } from "react";
import { propOf } from "@/lib/props";
import { buy, owned, purse } from "@/lib/store";
import { PropArt } from "./Prop";
import { burst } from "./Fun";
import { twang } from "./Thread";
const HATS = ["crown", "party", "bunny", "kitty", "daisy", "halo", "horns", "chef", "phones", "cowboy", "witch"], FACE = ["shades", "hearts", "stars", "nerd", "pixel", "tache", "nose", "tache2", "snout", "brows", "tongue"];
/** The ones you save up for. Everything else is free. */
const PRICE: Record<string, number> = { tache2: 10, brows: 10, snout: 15, tongue: 15, chef: 20, phones: 25, cowboy: 35, witch: 40 };
export const Purse = () => { const [n, set] = useState(0); useEffect(() => { const f = () => set(purse()); f(); addEventListener("tt:purse", f); return () => removeEventListener("tt:purse", f); }, []); return <span className="purse"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#F2608F" stroke="#302B3D" strokeWidth="2" /><g fill="#302B3D"><circle cx="9" cy="9" r="1.500" /><circle cx="15" cy="9" r="1.500" /><circle cx="9" cy="15" r="1.500" /><circle cx="15" cy="15" r="1.500" /></g></svg>{n} button{n === 1 ? "" : "s"}</span>; };
/** Dress your tin: one thing on its head, one on its face. Shown in rooms. */
export function Wardrobe({ wear = "", set }: { wear?: string; set: (w: string) => void }) {
  const [own, setOwn] = useState<string[]>([]), [msg, setMsg] = useState(""); useEffect(() => setOwn(owned()), []);
  const on = wear.split(",").filter(Boolean), flip = (id: string, group: string[], e: React.MouseEvent) => {
    const p = PRICE[id]; if (p && !own.includes(id)) { if (!buy(id, p)) { twang(150); setMsg(`${propOf(id)!.name} costs ${p} buttons. You have ${purse()}. Missions pay them out.`); return; } setOwn(owned()); burst(e.clientX, e.clientY, 34, 20); setMsg(`${propOf(id)!.name} is yours.`); } else setMsg("");
    twang(300 + Math.random() * 160); set(on.includes(id) ? on.filter((x) => x !== id).join(",") : [...on.filter((x) => !group.includes(x)), id].join(",")); };
  return <><div className="wardrobe" role="group" aria-label="Dress up your tin">{[HATS, FACE].flatMap((g) => g.map((id) => { const lock = PRICE[id] && !own.includes(id); return <button type="button" key={id} className={lock ? "lockd" : ""} aria-pressed={on.includes(id)} aria-label={propOf(id)!.name + (lock ? `, ${PRICE[id]} buttons` : "")} title={propOf(id)!.name} onClick={(e) => flip(id, g, e)}><PropArt id={id} />{lock ? <small>{PRICE[id]}</small> : null}</button>; }))}</div><p className="wnote" role="status"><Purse /> {msg}</p></>;
}
