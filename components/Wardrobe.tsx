"use client";
import { propOf } from "@/lib/props";
import { PropArt } from "./Prop";
import { twang } from "./Thread";
const HATS = ["crown", "party", "bunny", "kitty", "daisy", "halo", "horns"], FACE = ["shades", "hearts", "stars", "nerd", "pixel", "tache", "nose"];
/** Dress your tin: one thing on its head, one on its face. Kept on this device and shown in rooms. */
export function Wardrobe({ wear = "", set }: { wear?: string; set: (w: string) => void }) {
  const on = wear.split(",").filter(Boolean), flip = (id: string, group: string[]) => { twang(300 + Math.random() * 160); set(on.includes(id) ? on.filter((x) => x !== id).join(",") : [...on.filter((x) => !group.includes(x)), id].join(",")); };
  return <div className="wardrobe" role="group" aria-label="Dress up your tin">{[HATS, FACE].flatMap((g) => g.map((id) => <button type="button" key={id} aria-pressed={on.includes(id)} aria-label={propOf(id)!.name} title={propOf(id)!.name} onClick={() => flip(id, g)}><PropArt id={id} /></button>))}</div>;
}
