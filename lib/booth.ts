"use client";
/* Turns raw camera frames into finished pictures. Everything happens on the device. */
import { propOf, uri } from "./props";
export type Mode = "strip" | "polaroid" | "vintage" | "chaos" | "collage" | "plain";
/** Anything you can drag about on a picture. x and y are its middle and s its width, all as a share of the picture. */
export type Item = { id: number; k: "prop" | "text" | "photo"; v: string; x: number; y: number; s: number; r: number; flip?: boolean; font?: string; col?: string; edge?: boolean };
export type Crop = { z: number; x: number; y: number; t: number; f?: boolean };
export type Look = { filter: string; bright: number; contrast: number; colour: number; expo: number; blur: number; grain: number; crops: Crop[]; bg: string; paper: string; frame: string; layout: string; text: string; text2: string; date: boolean; items: Item[]; seed: number };
type Filter = { name: string; css: string; m?: number[]; grain?: number; glow?: number; ct?: number; sat?: number; lo?: boolean; fade?: number; steps?: number; warm?: number };
/** `css` is the quick version shown over the live camera. The rest is what the finished picture gets. */
export const FILTERS: Record<string, Filter> = {
  none: { name: "Natural", css: "none" },
  vintage: { name: "Vintage", css: "sepia(.5) contrast(.95) brightness(1.05)", m: [0.72, 0.36, 0.08, 14, 0.22, 0.74, 0.08, 8, 0.16, 0.3, 0.46, 12], grain: 11, fade: 16 },
  dreamy: { name: "Dreamy", css: "brightness(1.12) saturate(1.1) contrast(.88)", m: [1.02, 0, 0.04, 8, 0, 0.98, 0.03, 6, 0.03, 0, 1.05, 12], glow: 0.62 },
  pink: { name: "Soft pink", css: "sepia(.25) hue-rotate(-38deg) saturate(1.25) brightness(1.07)", m: [1.02, 0.05, 0.05, 20, 0.03, 0.9, 0.04, 7, 0.06, 0.03, 0.93, 16], glow: 0.22 },
  warm: { name: "Warm", css: "sepia(.28) saturate(1.3)", m: [1.1, 0.05, 0, 8, 0.02, 1, 0, 4, 0, 0, 0.82, 0] },
  cool: { name: "Cool", css: "hue-rotate(12deg) saturate(.92) brightness(1.04)", m: [0.88, 0.02, 0.02, 0, 0, 0.99, 0.03, 5, 0, 0.04, 1.12, 13] },
  film: { name: "Film", css: "contrast(1.08) saturate(1.1) sepia(.14)", m: [1.05, 0.02, -0.02, 10, 0, 0.98, 0.02, 8, -0.04, 0.06, 0.9, 18], grain: 18, ct: 1.05 },
  disposable: { name: "Disposable camera", css: "contrast(1.25) saturate(1.35) brightness(1.06)", m: [1.2, -0.03, -0.05, 4, -0.02, 1.12, -0.04, 6, 0, 0.02, 0.95, 14], grain: 24, ct: 1.12, warm: 0.3 },
  mono: { name: "Black and white", css: "grayscale(1) contrast(1.1)", m: [0.3, 0.59, 0.11, 0, 0.3, 0.59, 0.11, 0, 0.3, 0.59, 0.11, 0], ct: 1.1 },
  digital: { name: "Retro digital", css: "saturate(1.5) contrast(1.2) hue-rotate(-6deg)", m: [1.04, 0, 0.02, 2, 0, 1.02, 0.02, 4, 0.02, 0.02, 1.1, 10], lo: true, ct: 1.14, sat: 1.25, steps: 9 },
  punch: { name: "High contrast", css: "contrast(1.55) saturate(1.2)", ct: 1.5, sat: 1.15 },
  grain: { name: "Grainy", css: "contrast(1.05) saturate(.9)", grain: 46, sat: 0.9 },
  faded: { name: "Faded", css: "contrast(.78) saturate(.72) brightness(1.1)", fade: 44, sat: 0.72 },
  cartoon: { name: "Cartoon", css: "saturate(1.7) contrast(1.35)", steps: 42, sat: 1.35 },
};
export const BGS = ["#FFFCF7", "#F7B8D0", "#B9D8FF", "#C8E8C5", "#FFE09A", "#D9D1F2", "#8173B9", "#F2608F", "#302B3D"];
export const PAPERS: [string, string][] = [["plain", "Plain"], ["dots", "Dots"], ["stripes", "Stripes"], ["check", "Checks"], ["grid", "Notebook"], ["hearts", "Hearts"], ["stars", "Stars"], ["blobs", "Blobs"]];
export const FRAMES: Record<Mode, [string, string][]> = {
  strip: [["classic", "Classic"], ["film", "Film strip"], ["round", "Soft corners"], ["wavy", "Wavy edge"]],
  polaroid: [["#FFFEFB", "White"], ["#F7B8D0", "Pink"], ["#B9D8FF", "Blue"], ["#C8E8C5", "Mint"], ["#FFE09A", "Yellow"], ["#8173B9", "Lavender"], ["#302B3D", "Black"]],
  vintage: [["camera", "Camera screen"], ["negative", "Film negative"], ["slide", "Slide"], ["bare", "No frame"]],
  chaos: [["wonky", "Wonky"], ["meme", "Meme"], ["news", "Breaking news"], ["wanted", "Wanted poster"]],
  collage: [["white", "White edge"], ["polaroid", "Polaroids"], ["round", "Rounded"], ["none", "No edge"]],
  plain: [["none", "None"], ["white", "White edge"], ["polaroid", "Polaroid"], ["scallop", "Scalloped"]],
};
/** x, y, width, height and tilt, as shares of a square. */
export const LAYOUTS: Record<number, [string, string, number[][]][]> = {
  2: [["side", "Side by side", [[0, 0, 0.5, 1, 0], [0.5, 0, 0.5, 1, 0]]], ["stack", "Stacked", [[0, 0, 1, 0.5, 0], [0, 0.5, 1, 0.5, 0]]]],
  3: [["big", "One big, two small", [[0, 0, 0.64, 1, 0], [0.64, 0, 0.36, 0.5, 0], [0.64, 0.5, 0.36, 0.5, 0]]], ["rows", "Three rows", [[0, 0, 1, 0.333, 0], [0, 0.333, 1, 0.333, 0], [0, 0.666, 1, 0.334, 0]]]],
  4: [["grid", "Grid", [[0, 0, 0.5, 0.5, 0], [0.5, 0, 0.5, 0.5, 0], [0, 0.5, 0.5, 0.5, 0], [0.5, 0.5, 0.5, 0.5, 0]]], ["hero", "One wide, three small", [[0, 0, 1, 0.62, 0], [0, 0.62, 0.333, 0.38, 0], [0.333, 0.62, 0.333, 0.38, 0], [0.666, 0.62, 0.334, 0.38, 0]]]],
  6: [["six", "Two by three", [0, 1, 2, 3, 4, 5].map((i) => [(i % 2) * 0.5, Math.floor(i / 2) / 3, 0.5, 1 / 3, 0])], ["wide", "Three by two", [0, 1, 2, 3, 4, 5].map((i) => [(i % 3) / 3, Math.floor(i / 3) * 0.5, 1 / 3, 0.5, 0])]],
};
const SCRAP: Record<number, number[][]> = { 1: [[0.14, 0.12, 0.72, 0.72, -3]], 2: [[0.03, 0.05, 0.56, 0.52, -6], [0.4, 0.44, 0.56, 0.52, 5]], 3: [[0.03, 0.04, 0.52, 0.48, -6], [0.47, 0.17, 0.5, 0.46, 6], [0.15, 0.51, 0.54, 0.46, -2]], 4: [[0.03, 0.03, 0.47, 0.44, -6], [0.5, 0.06, 0.46, 0.43, 5], [0.05, 0.5, 0.46, 0.44, 4], [0.48, 0.52, 0.48, 0.44, -5]], 5: [[0.02, 0.03, 0.45, 0.4, -6], [0.52, 0.02, 0.45, 0.4, 5], [0.27, 0.3, 0.46, 0.4, -2], [0.02, 0.57, 0.45, 0.4, 5], [0.53, 0.57, 0.45, 0.4, -6]], 6: [[0.01, 0.03, 0.4, 0.36, -6], [0.32, 0.01, 0.38, 0.34, 4], [0.6, 0.05, 0.39, 0.36, 7], [0.02, 0.5, 0.39, 0.36, 6], [0.31, 0.6, 0.39, 0.36, -4], [0.6, 0.52, 0.39, 0.36, -7]] };
/** The most photos that a set layout can hold. More than this and they go loose on the table. */
export const SET = 6;
/** Layouts that work for any number of pictures. */
export const ANY: [string, string][] = [["scrap", "Scrapbook"], ["pile", "Polaroid pile"], ["free", "Freeform"]];
const CROP: Crop = { z: 1, x: 0, y: 0, t: 0 };
export const cropOf = (l: Look, i: number) => l.crops[i] ?? CROP;
export const baseLook = (mode: Mode, n = 1): Look => ({ filter: mode === "vintage" ? "disposable" : "none", bright: 0, contrast: 0, colour: 0, expo: 0, blur: 0, grain: 0, crops: [], bg: { strip: "#FFFCF7", polaroid: "#F7B8D0", vintage: "#FFFCF7", chaos: "#FFE09A", collage: "#B9D8FF", plain: "#FFFCF7" }[mode], paper: { strip: "plain", polaroid: "check", vintage: "plain", chaos: "blobs", collage: "dots", plain: "plain" }[mode], frame: mode === "plain" ? "none" : FRAMES[mode][0][0], layout: mode === "collage" ? LAYOUTS[n]?.[0][0] ?? "scrap" : "", text: "", text2: "", date: mode === "strip" || mode === "polaroid" || mode === "vintage", items: [], seed: 1 });
const make = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
export function rng(s: number) { return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

/** One frame, cropped to w by h, with the colour work applied. */
export function develop(src: HTMLCanvasElement, w: number, h: number, l: Look, i = 0) {
  w = Math.round(w); h = Math.round(h); const f = FILTERS[l.filter] ?? FILTERS.none, q = cropOf(l, i), side = q.t % 2 === 1, sw = side ? src.height : src.width, sh = side ? src.width : src.height, k = Math.max(w / sw, h / sh) * q.z, slackX = (sw * k - w) / 2, slackY = (sh * k - h) / 2;
  const c = make(w, h), x = c.getContext("2d", { willReadFrequently: true })!; x.translate(w / 2 + q.x * slackX, h / 2 + q.y * slackY); x.rotate((q.t * Math.PI) / 2); x.scale(q.f ? -k : k, k); x.drawImage(src, -src.width / 2, -src.height / 2); x.setTransform(1, 0, 0, 1, 0, 0);
  if (l.blur) { const d = 1 + l.blur / 9, t = make(w / d, h / d), y = t.getContext("2d")!; y.drawImage(c, 0, 0, t.width, t.height); x.imageSmoothingQuality = "high"; x.drawImage(t, 0, 0, w, h); }
  if (f.lo) { const t = make(w / 3, h / 3); t.getContext("2d")!.drawImage(c, 0, 0, t.width, t.height); x.imageSmoothingEnabled = false; x.drawImage(t, 0, 0, w, h); x.imageSmoothingEnabled = true; }
  if (f.glow) { const t = make(w / 14, h / 14); t.getContext("2d")!.drawImage(c, 0, 0, t.width, t.height); x.globalCompositeOperation = "screen"; x.globalAlpha = f.glow; x.drawImage(t, 0, 0, w, h); x.globalAlpha = 1; x.globalCompositeOperation = "source-over"; }
  const plain = l.filter === "none" && !l.bright && !l.contrast && !l.colour && !l.expo && !l.grain; if (plain) return c;
  const m = f.m ?? [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0], im = x.getImageData(0, 0, w, h), d = im.data, ct = (1 + l.contrast / 100) * (f.ct ?? 1), br = l.bright * 1.1, sat = (1 + l.colour / 100) * (f.sat ?? 1), R = rng(7), g = (f.grain ?? 0) + l.grain * 0.7, ev = 2 ** (l.expo / 40), st = f.steps ?? 0, fd = f.fade ?? 0, up = 1 - fd / 255;
  for (let i = 0; i < d.length; i += 4) {
    let r = d[i] * ev, a = d[i + 1] * ev, b = d[i + 2] * ev; if (st) { r = Math.round(r / st) * st; a = Math.round(a / st) * st; b = Math.round(b / st) * st; }
    let nr = r * m[0] + a * m[1] + b * m[2] + m[3], na = r * m[4] + a * m[5] + b * m[6] + m[7], nb = r * m[8] + a * m[9] + b * m[10] + m[11];
    const y = nr * 0.3 + na * 0.59 + nb * 0.11, n = g ? (R() - 0.5) * g * 2 : 0; nr = y + (nr - y) * sat; na = y + (na - y) * sat; nb = y + (nb - y) * sat;
    d[i] = ((nr - 128) * ct + 128 + br) * up + fd + n; d[i + 1] = ((na - 128) * ct + 128 + br) * up + fd + n; d[i + 2] = ((nb - 128) * ct + 128 + br) * up + fd + n;
  }
  x.putImageData(im, 0, 0); if (f.warm) { const o = x.createRadialGradient(w / 2, h * 0.42, 0, w / 2, h * 0.42, Math.max(w, h) * 0.62); o.addColorStop(0, `rgba(255,250,235,${f.warm})`); o.addColorStop(1, "rgba(20,16,40,.34)"); x.fillStyle = o; x.fillRect(0, 0, w, h); }
  return c;
}
const isDark = (c: string) => c === "#302B3D" || c === "#8173B9" || c === "#F2608F", ink = (c: string) => (isDark(c) ? "#FFFCF7" : "#302B3D");
const today = () => new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
function fit(x: CanvasRenderingContext2D, t: string, size: number, font: string, max: number) { do x.font = `${size}px ${font}`; while (x.measureText(t).width > max && (size -= 3) > 14); return size; }
const HAND = "Caveat, cursive", BIG = '"Bagel Fat One", sans-serif', BODY = '"Hanken Grotesk Variable", sans-serif', DIGI = "ui-monospace, Menlo, Consolas, monospace";
export const FONTS: Record<string, { name: string; css: string; w: number }> = { hand: { name: "Handwriting", css: HAND, w: 600 }, big: { name: "Chunky", css: BIG, w: 400 }, body: { name: "Neat", css: BODY, w: 800 }, digi: { name: "Digital", css: DIGI, w: 700 } };
const heart = (x: CanvasRenderingContext2D, X: number, Y: number, s: number) => { x.beginPath(); x.moveTo(X, Y + s * 0.42); x.bezierCurveTo(X - s * 1.05, Y - s * 0.25, X - s * 0.5, Y - s * 0.92, X, Y - s * 0.38); x.bezierCurveTo(X + s * 0.5, Y - s * 0.92, X + s * 1.05, Y - s * 0.25, X, Y + s * 0.42); x.fill(); };
const starAt = (x: CanvasRenderingContext2D, X: number, Y: number, s: number, n = 5, dip = 0.45) => { x.beginPath(); for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + (i * Math.PI) / n, q = i % 2 ? s * dip : s; x.lineTo(X + Math.cos(a) * q, Y + Math.sin(a) * q); } x.closePath(); x.fill(); };
/** Patterned paper behind the pictures. */
function paper(x: CanvasRenderingContext2D, w: number, h: number, bg: string, kind: string, seed: number) {
  x.fillStyle = bg; x.fillRect(0, 0, w, h); const mark = isDark(bg) ? "rgba(255,252,247,.2)" : bg === "#FFFCF7" ? "rgba(247,184,208,.55)" : "rgba(255,252,247,.55)"; x.save(); x.fillStyle = x.strokeStyle = mark;
  if (kind === "dots") for (let j = 0, r = 0; j < h + 40; j += 44, r++) for (let i = (r % 2) * 32; i < w + 40; i += 64) { x.beginPath(); x.arc(i, j, 9, 0, 7); x.fill(); }
  if (kind === "stripes") for (let i = 0; i < w; i += 90) x.fillRect(i, 0, 45, h);
  if (kind === "check") for (let i = 0; i < w; i += 100) x.fillRect(i, 0, 50, h); if (kind === "check") for (let j = 0; j < h; j += 100) x.fillRect(0, j, w, 50);
  if (kind === "grid") { x.lineWidth = 2; x.strokeStyle = isDark(bg) ? mark : "rgba(129,115,185,.3)"; for (let i = 20; i < Math.max(w, h); i += 40) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.moveTo(0, i); x.lineTo(w, i); x.stroke(); } }
  if (kind === "hearts" || kind === "stars") for (let j = 30, r = 0; j < h + 60; j += 86, r++) for (let i = (r % 2) * 58 + 20; i < w + 60; i += 116) kind === "hearts" ? heart(x, i, j, 26) : starAt(x, i, j, 24);
  if (kind === "blobs") { const R = rng(seed * 131 + 17), cols = ["#A9DDB0", "#A9CCFB", "#C9BFEA", "#F9CADB", "#FFF0C4"]; for (let i = 0; i < 16; i++) { x.fillStyle = cols[Math.floor(R() * 5)]; x.beginPath(); x.ellipse(R() * w, R() * h, w * (0.04 + R() * 0.11), h * (0.03 + R() * 0.08), R() * 3, 0, 7); x.fill(); } }
  x.restore();
}
const lift = (x: CanvasRenderingContext2D, on: boolean, k = 1) => { x.shadowColor = on ? "rgba(48,43,61,.3)" : "transparent"; x.shadowBlur = on ? 26 * k : 0; x.shadowOffsetY = on ? 10 * k : 0; };
export type Area = { x: number; y: number; w: number; h: number };
export type Made = { c: HTMLCanvasElement; areas: Area[] };

/** Draws the picture without its stickers. `areas` says where each photo ended up. */
export async function compose(mode: Mode, shots: HTMLCanvasElement[], l: Look): Promise<Made> {
  await Promise.all([document.fonts.load("40px Caveat"), document.fonts.load('40px "Bagel Fat One"'), document.fonts.load(`800 40px ${BODY}`)]).catch(() => {});
  let c: HTMLCanvasElement, x: CanvasRenderingContext2D; const areas: Area[] = [], spot = (X: number, Y: number, w: number, h: number) => areas.push({ x: X / c.width, y: Y / c.height, w: w / c.width, h: h / c.height });
  if (mode === "strip") {
    const w = 560, h = 420, film = l.frame === "film", m = film ? 78 : 36, gap = 22, foot = 140; c = make(w + m * 2, m + shots.length * (h + gap) + foot); x = c.getContext("2d")!;
    if (l.frame === "round") { x.beginPath(); x.roundRect(0, 0, c.width, c.height, 60); x.clip(); } if (l.frame === "wavy") { x.beginPath(); const s = 13, W = c.width, H = c.height; x.moveTo(s, 0); x.lineTo(W - s, 0); for (let y = 0; y < H; y += s * 2) x.arc(W - s, y + s, s, -Math.PI / 2, Math.PI / 2); x.lineTo(s, H); for (let y = H; y > 0; y -= s * 2) x.arc(s, y - s, s, Math.PI / 2, -Math.PI / 2); x.clip(); }
    const bg = film ? "#302B3D" : l.bg; paper(x, c.width, c.height, bg, film ? "plain" : l.paper, l.seed); if (film) { x.fillStyle = "#FFFCF7"; for (let y = 16; y < c.height; y += 46) for (const X of [20, c.width - 50]) { x.beginPath(); x.roundRect(X, y, 30, 24, 6); x.fill(); } }
    shots.forEach((s, i) => { const y = m + i * (h + gap), im = develop(s, w, h, l, i); x.save(); x.beginPath(); x.roundRect(m, y, w, h, l.frame === "round" ? 34 : 4); x.clip(); x.drawImage(im, m, y); x.restore(); spot(m, y, w, h); });
    x.fillStyle = ink(bg); x.textAlign = "center"; const y = c.height - foot; if (l.text) { fit(x, l.text, 64, HAND, w); x.fillText(l.text, c.width / 2, y + 58); } if (l.date) { x.font = `700 22px ${BODY}`; x.fillText(today(), c.width / 2, y + (l.text ? 100 : 70)); }
  } else if (mode === "polaroid") {
    c = make(980, 1180); x = c.getContext("2d")!; paper(x, 980, 1180, l.bg, l.paper, l.seed); x.save(); x.translate(490, 590); x.rotate(-0.025); lift(x, true, 1.5); x.fillStyle = l.frame; x.beginPath(); x.roundRect(-410, -505, 820, 1010, 8); x.fill(); lift(x, false);
    x.drawImage(develop(shots[0], 730, 730, l), -365, -460); spot(125, 130, 730, 730); x.fillStyle = ink(l.frame); x.textAlign = "center"; if (l.text) { fit(x, l.text, 88, HAND, 730); x.fillText(l.text, 0, 370); } if (l.text2 || l.date) { x.font = `46px ${HAND}`; x.fillText([l.text2, l.date && today()].filter(Boolean).join(", "), 0, 440); } x.restore();
  } else if (mode === "vintage") {
    const fr = l.frame, W = 1120, H = fr === "slide" ? 1040 : 860, b = fr === "bare" ? 0 : fr === "slide" ? 130 : 56, py = fr === "negative" ? 104 : b, pw = W - b * 2, ph = H - py * 2; c = make(W, H); x = c.getContext("2d")!; x.fillStyle = fr === "slide" ? "#FFFCF7" : fr === "negative" ? "#3A2430" : "#262231"; x.fillRect(0, 0, W, H);
    x.save(); x.beginPath(); x.roundRect(b, py, pw, ph, fr === "bare" ? 0 : fr === "camera" ? 30 : 18); x.clip(); x.drawImage(develop(shots[0], pw, ph, l), b, py); spot(b, py, pw, ph);
    let g = x.createRadialGradient(W / 2, H / 2, 300, W / 2, H / 2, 730); g.addColorStop(0, "rgba(24,18,34,0)"); g.addColorStop(1, "rgba(24,18,34,.55)"); x.fillStyle = g; x.fillRect(0, 0, W, H);
    const R = rng(l.seed * 99 + 3); x.globalCompositeOperation = "screen"; for (let i = 0; i < 3; i++) { const lx = R() > 0.5 ? W - b : b, ly = py + R() * ph, rad = 220 + R() * 300; g = x.createRadialGradient(lx, ly, 0, lx, ly, rad); const col = ["255,150,70", "255,90,110", "255,205,120"][i]; g.addColorStop(0, `rgba(${col},${0.5 - i * 0.1})`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.fillRect(0, 0, W, H); } x.globalCompositeOperation = "source-over"; x.restore();
    if (fr === "negative") { x.fillStyle = "#FBE3C9"; for (let i = 24; i < W; i += 64) for (const y of [28, H - 66]) { x.beginPath(); x.roundRect(i, y, 34, 40, 8); x.fill(); } x.fillStyle = "#FFB46B"; x.font = `700 20px ${DIGI}`; x.fillText("TWO TINS 400", 30, 94); x.fillText("> 14A", W - 110, 94); }
    if (fr === "camera") { x.strokeStyle = "rgba(255,252,247,.85)"; x.lineWidth = 5; for (const [X, Y, a, d] of [[b + 38, py + 38, 1, 1], [W - b - 38, py + 38, -1, 1], [b + 38, H - py - 38, 1, -1], [W - b - 38, H - py - 38, -1, -1]]) { x.beginPath(); x.moveTo(X + 46 * a, Y); x.lineTo(X, Y); x.lineTo(X, Y + 46 * d); x.stroke(); } x.strokeRect(W - b - 142, py + 58, 62, 28); x.fillStyle = "rgba(255,252,247,.85)"; x.fillRect(W - b - 136, py + 64, 34, 16); x.fillRect(W - b - 78, py + 66, 6, 12); }
    if (l.date) { const n = new Date(); x.font = `700 42px ${DIGI}`; x.textAlign = "right"; x.fillStyle = "#FFB057"; x.shadowColor = "#E2562B"; x.shadowBlur = 10; x.fillText(`'${String(n.getFullYear()).slice(2)} ${n.getMonth() + 1} ${n.getDate()}`, W - b - 54, H - py - 56); x.shadowBlur = 0; } if (l.text) { x.textAlign = "left"; const under = fr === "slide"; x.fillStyle = under ? "#302B3D" : "#FFF6E2"; fit(x, l.text, 66, HAND, 640); x.fillText(l.text, b + 54, under ? H - 48 : H - py - 54); }
  } else if (mode === "chaos") {
    const n = shots.length, fr = l.frame; c = make(1080, 1080); x = c.getContext("2d")!; const R = rng(l.seed * 131 + 17), top = l.text.toUpperCase(), low = l.text2.toUpperCase();
    const shout = (t: string, y: number, max = 980, size = 120) => { if (!t) return; x.textAlign = "center"; x.lineJoin = "round"; fit(x, t, size, BIG, max); x.lineWidth = 24; x.strokeStyle = "#302B3D"; x.strokeText(t, 540, y); x.fillStyle = "#fff"; x.fillText(t, 540, y); };
    const tiles = (X: number, Y: number, W: number, H: number) => { const k = n > 1 ? 2 : 1, rows = Math.ceil(n / k); shots.forEach((s, i) => { const w = W / k, h = H / rows; x.drawImage(develop(s, w, h, l, i), X + (i % k) * w, Y + Math.floor(i / k) * h); spot(X + (i % k) * w, Y + Math.floor(i / k) * h, w, h); }); };
    if (fr === "meme") { x.fillStyle = "#fff"; x.fillRect(0, 0, 1080, 1080); tiles(0, 170, 1080, 910); x.fillStyle = "#302B3D"; x.textAlign = "left"; x.font = `800 ${Math.min(74, 1500 / Math.max(12, (l.text || "nobody:").length))}px ${BODY}`; x.fillText(l.text || "nobody:", 40, 112); shout(low, 1030); }
    else if (fr === "news") { tiles(0, 0, 1080, 1080); x.fillStyle = "#F0503C"; x.fillRect(0, 760, 470, 82); x.fillStyle = "#fff"; x.textAlign = "left"; x.font = `800 52px ${BODY}`; x.fillText("BREAKING NEWS", 24, 819, 424); x.fillStyle = "#FFFCF7"; x.fillRect(0, 842, 1080, 140); x.fillStyle = "#302B3D"; const t = l.text || "Local tin still not over it"; fit(x, t, 78, BIG, 1010); x.fillText(t, 30, 938); x.fillStyle = "#302B3D"; x.fillRect(0, 982, 1080, 98); x.fillStyle = "#FFE09A"; x.font = `700 40px ${BODY}`; x.fillText(l.text2 || "Experts say: get some sleep. More at eleven.", 30, 1045, 1020); }
    else if (fr === "wanted") { x.fillStyle = "#EBCF9C"; x.fillRect(0, 0, 1080, 1080); for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(130,84,40,${R() * 0.1})`; x.beginPath(); x.arc(R() * 1080, R() * 1080, R() * 26, 0, 7); x.fill(); } x.strokeStyle = "#5A3A24"; x.lineWidth = 9; x.strokeRect(34, 34, 1012, 1012); x.fillStyle = "#5A3A24"; x.textAlign = "center"; x.font = `150px ${BIG}`; x.fillText("WANTED", 540, 196); tiles(190, 236, 700, 580); x.strokeRect(190, 236, 700, 580); fit(x, l.text || "for being too cute", 74, BIG, 940); x.fillText(l.text || "for being too cute", 540, 906); fit(x, l.text2 || "Reward: one samosa", 62, HAND, 900); x.fillText(l.text2 || "Reward: one samosa", 540, 990); }
    else { paper(x, 1080, 1080, l.bg, l.paper, l.seed); const s = n === 1 ? 760 : 440; shots.forEach((q, i) => { const X = n === 1 ? 540 : 295 + (i % 2) * 490, Y = n === 1 ? 540 : 315 + (i >> 1) * 450; x.save(); x.translate(X, Y); x.rotate((R() - 0.5) * 0.3); lift(x, true); x.fillStyle = "#fff"; x.fillRect(-s / 2 - 16, -s / 2 - 16, s + 32, s + 32); lift(x, false); x.drawImage(develop(q, s, s, l, i), -s / 2, -s / 2); x.restore(); spot(X - s / 2, Y - s / 2, s, s); }); shout(top, 128); shout(low, 1010); }
    if (l.date) { x.textAlign = "right"; x.font = `44px ${HAND}`; x.lineWidth = 8; x.strokeStyle = "#fff"; x.strokeText(today(), 1050, 60); x.fillStyle = "#302B3D"; x.fillText(today(), 1050, 60); }
  } else if (mode === "collage") {
    const n = shots.length, W = 1200, foot = l.text || l.date ? 120 : 0; c = make(W, W + foot); x = c.getContext("2d")!; paper(x, W, W + foot, l.bg, l.paper, l.seed);
    const tidy = LAYOUTS[n]?.find((t) => t[0] === l.layout), free = l.layout === "free", pad = tidy ? 44 : 0, cells = free ? [] : tidy ? tidy[2] : SCRAP[Math.min(SET, n)], inner = W - pad * 2, gap = tidy ? 12 : 0;
    cells.forEach((q, i) => { if (!shots[i]) return; const pol = l.frame === "polaroid" || l.layout === "pile", w = q[2] * inner - gap * 2, h = q[3] * inner - gap * 2, cx = pad + (q[0] + q[2] / 2) * inner, cy = pad + (q[1] + q[3] / 2) * inner, e = pol ? 22 : l.frame === "white" ? 14 : 0, chin = pol ? 62 : e, rad = l.frame === "round" ? 40 : 0, iw = w - e * 2, ih = h - e - chin; x.save(); x.translate(cx, cy); x.rotate((q[4] * Math.PI) / 180); if (!tidy || e) { lift(x, true); x.fillStyle = "#FFFEFB"; x.beginPath(); x.roundRect(-w / 2, -h / 2, w, h, e ? 6 : rad); x.fill(); lift(x, false); } x.beginPath(); x.roundRect(-w / 2 + e, -h / 2 + e, iw, ih, rad); x.clip(); x.drawImage(develop(shots[i], iw, ih, l, i), -w / 2 + e, -h / 2 + e); x.restore(); spot(cx - w / 2 + e, cy - h / 2 + e, iw, ih); });
    if (!areas.length) areas.push({ x: 0.2, y: 0.2, w: 0.6, h: 0.6 }); x.fillStyle = ink(l.bg); x.textAlign = "center"; if (l.text) { fit(x, l.text, 82, HAND, W - 260); x.fillText(l.text, W / 2, W + 66); } if (l.date) { x.font = `700 24px ${BODY}`; x.textAlign = "right"; x.fillText(today(), W - 44, W + 74); }
  } else {
    const s = shots[0], side = cropOf(l, 0).t % 2 === 1, sw = side ? s.height : s.width, sh = side ? s.width : s.height, k = Math.min(1, 1400 / Math.max(sw, sh)), w = sw * k, h = sh * k, u = Math.min(w, h), e = l.frame === "none" ? 0 : l.frame === "polaroid" ? u * 0.06 : l.frame === "scallop" ? u * 0.075 : u * 0.045, chin = l.frame === "polaroid" ? u * 0.2 : e; c = make(w + e * 2, h + e + chin); x = c.getContext("2d")!;
    if (l.frame === "scallop") { const q = e * 0.36; x.fillStyle = l.bg; x.fillRect(q, q, c.width - q * 2, c.height - q * 2); const dots = (L: number) => Math.round(L / (q * 2)); for (let i = 0, a = dots(c.width - q * 2), d = (c.width - q * 2) / a; i < a; i++) for (const y of [q, c.height - q]) { x.beginPath(); x.arc(q + d * (i + 0.5), y, d / 2, 0, 7); x.fill(); } for (let i = 0, a = dots(c.height - q * 2), d = (c.height - q * 2) / a; i < a; i++) for (const X of [q, c.width - q]) { x.beginPath(); x.arc(X, q + d * (i + 0.5), d / 2, 0, 7); x.fill(); } } else if (e) paper(x, c.width, c.height, l.bg, l.paper, l.seed);
    x.drawImage(develop(s, w, h, l), e, e); spot(e, e, w, h); if (l.text) { x.textAlign = "center"; if (l.frame === "polaroid") { x.fillStyle = ink(l.bg); fit(x, l.text, chin * 0.6, HAND, w); x.fillText(l.text, c.width / 2, h + e + chin * 0.62); } else { const z = fit(x, l.text, u * 0.1, BIG, w * 0.92); x.lineJoin = "round"; x.lineWidth = z * 0.2; x.strokeStyle = "#302B3D"; x.strokeText(l.text, c.width / 2, h + e - u * 0.05); x.fillStyle = "#fff"; x.fillText(l.text, c.width / 2, h + e - u * 0.05); } }
    if (l.date) { x.textAlign = "right"; x.font = `700 ${u * 0.04}px ${DIGI}`; x.fillStyle = "#FFB057"; x.shadowColor = "#302B3D"; x.shadowBlur = 6; x.fillText(today(), w + e - u * 0.03, e + u * 0.07); x.shadowBlur = 0; }
  }
  return { c, areas };
}
const pics = new Map<string, Promise<HTMLImageElement>>();
const propImg = (id: string) => { let p = pics.get(id); if (!p) { p = new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = uri(id); }); pics.set(id, p); } return p; };
export const ratio = (i: Item) => { const p = propOf(i.v); return p ? p.h / p.w : 1; };
/** The finished picture, stickers and all. */
export async function finish(mode: Mode, shots: HTMLCanvasElement[], l: Look) {
  const { c } = await compose(mode, shots, l), x = c.getContext("2d")!;
  for (const i of l.items) {
    x.save(); x.translate(i.x * c.width, i.y * c.height); x.rotate(i.r); if (i.flip) x.scale(-1, 1); const w = i.s * c.width;
    if (i.k === "prop") { const im = await propImg(i.v), h = w * ratio(i); x.drawImage(im, -w / 2, -h / 2, w, h); }
    else if (i.k === "photo") { const s = shots[+i.v]; if (s) { const f = photoCard(s, w, l, +i.v); lift(x, true); x.drawImage(f, -f.width / 2, -f.height / 2, w, (w * f.height) / f.width); } }
    else { const f = FONTS[i.font ?? "hand"], z = w; x.font = `${f.w} ${z}px ${f.css}`; x.textAlign = "center"; x.textBaseline = "middle"; if (i.edge) { x.lineJoin = "round"; x.lineWidth = z * 0.2; x.strokeStyle = isDark(i.col ?? "") ? "#FFFCF7" : "#302B3D"; x.strokeText(i.v, 0, 0); } x.fillStyle = i.col ?? "#302B3D"; x.fillText(i.v, 0, 0); }
    x.restore();
  }
  return c;
}
/** A photo as a loose print, for freeform collages. */
export function photoCard(s: HTMLCanvasElement, w: number, l: Look, i: number) { const e = l.frame === "none" ? 0 : w * 0.045, chin = l.frame === "polaroid" ? w * 0.17 : e, iw = w - e * 2, ih = iw * Math.min(1.25, Math.max(0.75, s.height / s.width)), c = make(w, ih + e + chin), x = c.getContext("2d")!; x.fillStyle = "#FFFEFB"; if (e) x.fillRect(0, 0, c.width, c.height); if (l.frame === "round") { x.beginPath(); x.roundRect(e, e, iw, ih, iw * 0.1); x.clip(); } x.drawImage(develop(s, iw, ih, l, i), e, e, iw, ih); return c; }

/** Everyone's frames from a group photo, side by side. */
export async function together(pics: { name: string; img?: HTMLImageElement; tin: string }[], title: string) {
  await document.fonts.load("40px Caveat").catch(() => {});
  const n = pics.length, cols = n <= 1 ? 1 : n <= 4 ? 2 : n <= 9 ? 3 : 4, rows = Math.ceil(n / cols), s = 420, m = 40, c = make(m + cols * (s + 20) + m - 20, m + rows * (s + 20) + 130), x = c.getContext("2d")!;
  paper(x, c.width, c.height, "#F7B8D0", "check", 1);
  pics.forEach((p, i) => {
    const row = Math.floor(i / cols), inRow = row === rows - 1 ? n - row * cols : cols, X = m + (i % cols) * (s + 20) + ((cols - inRow) * (s + 20)) / 2, Y = m + row * (s + 20);
    x.save(); x.beginPath(); x.roundRect(X, Y, s, s, 28); x.clip(); x.fillStyle = p.tin; x.fillRect(X, Y, s, s);
    if (p.img) { const k = Math.max(s / p.img.width, s / p.img.height); x.drawImage(p.img, X + (s - p.img.width * k) / 2, Y + (s - p.img.height * k) / 2, p.img.width * k, p.img.height * k); }
    else { x.fillStyle = "#302B3D"; for (const d of [-60, 60]) { x.beginPath(); x.arc(X + s / 2 + d, Y + s / 2 - 20, 20, 0, 7); x.fill(); } x.lineWidth = 12; x.lineCap = "round"; x.strokeStyle = "#302B3D"; x.beginPath(); x.arc(X + s / 2, Y + s / 2 + 10, 50, 0.4, 2.74); x.stroke(); }
    x.restore(); x.lineWidth = 8; x.strokeStyle = "#FFFEFB"; x.beginPath(); x.roundRect(X, Y, s, s, 28); x.stroke(); x.font = "44px Caveat"; x.textAlign = "left"; const w = x.measureText(p.name).width; x.fillStyle = "#FFFEFB"; x.beginPath(); x.roundRect(X + 16, Y + s - 66, w + 32, 50, 16); x.fill(); x.fillStyle = "#302B3D"; x.fillText(p.name, X + 32, Y + s - 28);
  });
  x.textAlign = "center"; x.fillStyle = "#302B3D"; x.font = "64px Caveat"; x.fillText(`${title}, ${today()}`, c.width / 2, c.height - 50); return c;
}
export const toBlob = (c: HTMLCanvasElement, type = "image/png") => new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("empty"))), type, 0.9));
export const small = (c: HTMLCanvasElement | HTMLImageElement, max = 420, q = 0.72) => { const k = Math.min(1, max / Math.max(c.width, c.height)), o = make(c.width * k, c.height * k); o.getContext("2d")!.drawImage(c, 0, 0, o.width, o.height); return o.toDataURL("image/jpeg", q); };
export function grab(v: HTMLVideoElement, back = false) { const c = make(v.videoWidth, v.videoHeight), x = c.getContext("2d")!; if (!back) { x.translate(c.width, 0); x.scale(-1, 1); } x.drawImage(v, 0, 0); return c; }
export async function fromFile(f: Blob) { const u = URL.createObjectURL(f); try { const i = new Image(); i.src = u; await i.decode(); const k = Math.min(1, 1600 / Math.max(i.width, i.height)), c = make(i.width * k, i.height * k); c.getContext("2d")!.drawImage(i, 0, 0, c.width, c.height); return c; } finally { URL.revokeObjectURL(u); } }
/** While a call has the camera on, the photobooth takes a copy of the same picture. Phones can't open one camera twice. */
let lent: MediaStreamTrack | null = null;
export const lendCamera = (t: MediaStreamTrack | null) => { lent = t; };
export const cameraLent = () => lent?.readyState === "live";
export const borrowCamera = () => (lent?.readyState === "live" ? lent.clone() : null);
/** Asks for the camera. Only ever called from a button press. */
export async function camera(back = false) {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error("This browser can't use the camera here. Open the site in Chrome or Safari, or upload a picture instead.");
  const same = back ? null : borrowCamera(); if (same) return new MediaStream([same]);
  try { return await navigator.mediaDevices.getUserMedia({ video: { facingMode: back ? "environment" : "user", width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false }); }
  catch (e: any) { throw new Error(e?.name === "NotAllowedError" ? "The camera is blocked. Allow it in your browser's site settings, then try again, or upload a picture." : e?.name === "NotFoundError" ? "No camera found. You can upload a picture instead." : "The camera is busy in another app. Close that app and try again."); }
}

/** Everyone's faces from one pose, sharing a single frame. */
export function shared(pics: { img?: HTMLImageElement; tin: string }[]) {
  const n = pics.length, cols = n <= 1 ? 1 : n <= 2 ? 2 : n === 3 ? 3 : Math.ceil(Math.sqrt(n)), rows = Math.ceil(n / cols), c = make(1120, 840), x = c.getContext("2d")!; x.fillStyle = "#FFFCF7"; x.fillRect(0, 0, 1120, 840);
  pics.forEach((p, i) => { const row = Math.floor(i / cols), inRow = row === rows - 1 ? n - row * cols : cols, w = 1120 / inRow, h = 840 / rows, X = (i % cols) * w, Y = row * h, g = n > 1 ? 4 : 0; x.save(); x.beginPath(); x.rect(X + (i % cols ? g : 0), Y + (row ? g : 0), w - (i % cols ? g : 0), h - (row ? g : 0)); x.clip(); x.fillStyle = p.tin; x.fillRect(X, Y, w, h);
    if (p.img) { const k = Math.max(w / p.img.width, h / p.img.height); x.drawImage(p.img, X + (w - p.img.width * k) / 2, Y + (h - p.img.height * k) / 2, p.img.width * k, p.img.height * k); }
    else { const u = Math.min(w, h), cx = X + w / 2, cy = Y + h / 2; x.fillStyle = "#302B3D"; for (const d of [-1, 1]) { x.beginPath(); x.arc(cx + d * u * 0.14, cy - u * 0.05, u * 0.045, 0, 7); x.fill(); } x.lineWidth = u * 0.03; x.lineCap = "round"; x.strokeStyle = "#302B3D"; x.beginPath(); x.arc(cx, cy + u * 0.02, u * 0.12, 0.4, 2.74); x.stroke(); } x.restore(); });
  return c;
}
/** Ready-made looks. Picking one keeps your stickers and words. */
export const PRESETS: Partial<Record<Mode, [string, Partial<Look>][]>> = {
  strip: [["Classic black and white", { filter: "mono", bg: "#FFFCF7", paper: "plain", frame: "classic" }], ["Pink retro", { filter: "pink", bg: "#F7B8D0", paper: "stripes", frame: "wavy" }], ["Purple arcade", { filter: "digital", bg: "#8173B9", paper: "stars", frame: "round" }], ["Vintage cream", { filter: "vintage", bg: "#FFE09A", paper: "plain", frame: "classic" }], ["Film roll", { filter: "film", frame: "film" }]],
  polaroid: [["Picnic", { filter: "warm", bg: "#F7B8D0", paper: "check", frame: "#FFFEFB" }], ["Diary", { filter: "faded", bg: "#FFFCF7", paper: "grid", frame: "#FFE09A" }], ["Night in", { filter: "none", bg: "#302B3D", paper: "stars", frame: "#302B3D" }]],
  vintage: [["Party flash", { filter: "disposable", frame: "camera" }], ["Cool film", { filter: "cool", grain: 22, frame: "negative" }], ["Soft focus", { filter: "dreamy", blur: 9, frame: "slide" }], ["Old album", { filter: "vintage", frame: "slide" }], ["2003 phone", { filter: "digital", frame: "camera" }]],
  collage: [["Scrapbook", { layout: "scrap", bg: "#C8E8C5", paper: "grid", frame: "white", filter: "none" }], ["Polaroid wall", { layout: "pile", bg: "#D9D1F2", paper: "stripes", frame: "polaroid", filter: "warm" }], ["Magazine", { bg: "#F2608F", paper: "plain", frame: "none", filter: "punch", text: "THE CHAOS ISSUE", date: true }], ["Contact sheet", { bg: "#302B3D", paper: "plain", frame: "none", filter: "mono" }], ["All pink", { bg: "#F7B8D0", paper: "hearts", frame: "round", filter: "pink" }], ["Minimal", { bg: "#FFFCF7", paper: "plain", frame: "none", filter: "none", text: "", date: false }], ["Vintage journal", { layout: "scrap", bg: "#FFE09A", paper: "grid", frame: "white", filter: "vintage", date: true }], ["Digital diary", { bg: "#B9D8FF", paper: "check", frame: "round", filter: "digital", date: true }]],
};
export type Template = { id: string; name: string; mode: Mode; look: Partial<Look> };
export const templates = (): Template[] => { try { return JSON.parse(localStorage.getItem("tt:looks") || "[]"); } catch { return []; } };
export const setTemplates = (l: Template[]) => localStorage.setItem("tt:looks", JSON.stringify(l.slice(0, 20)));
