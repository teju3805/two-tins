import { propOf } from "@/lib/props";

/** One drawn prop as an inline picture. */
export function PropArt({ id, className }: { id: string; className?: string }) { const p = propOf(id); return p ? <svg className={"prop " + (className ?? "")} viewBox={`0 0 ${p.w} ${p.h}`} aria-hidden="true" dangerouslySetInnerHTML={{ __html: p.svg }} /> : null; }
/** A prop inside another drawing. x and y are its middle. */
export function P({ id, x, y, w, r = 0, c }: { id: string; x: number; y: number; w: number; r?: number; c?: string }) { const p = propOf(id); if (!p) return null; const s = w / p.w; return <g transform={`translate(${x} ${y}) rotate(${r})`}><g className={c}><g transform={`scale(${s}) translate(${-p.w / 2} ${-p.h / 2})`} dangerouslySetInnerHTML={{ __html: p.svg }} /></g></g>; }
const WIDE: Record<string, number> = { eyes: 92, mouth: 62, nose: 24, head: 84 };
/** Puts a hat, glasses or moustache in the right place on a tin drawn in a 120 by 150 box. */
export function Worn({ id }: { id: string }) { const p = propOf(id); if (!p?.at) return null; const w = { party: 52, tache2: 38, tongue: 36, snout: 36, bunny: 78, daisy: 100, kitty: 100, chef: 84, cowboy: 124, phones: 112, witch: 108, brows: 78 }[id] ?? WIDE[p.at], h = (w * p.h) / p.w, y = id === "phones" ? 58 : p.at === "head" ? (id === "halo" ? -12 : 30 - h / 2 - (id === "daisy" ? 0 : 6)) : id === "brows" ? 70 : p.at === "eyes" ? 86 : p.at === "nose" ? 95 : id === "tongue" ? 113 : 100; return <P id={id} x={60} y={y} w={w} />; }
