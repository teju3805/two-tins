"use client";
/* Turns raw camera frames into finished pictures. Everything happens on the device. */
export type Mode = "strip" | "polaroid" | "vintage" | "chaos";
export type Sticker = { e: string; x: number; y: number; s: number; r: number };
export type Look = { filter: string; bright: number; contrast: number; colour: number; zoom: number; turn: number; bg: string; text: string; text2: string; date: boolean; stickers: Sticker[]; seed: number };
export const FILTERS: Record<string, { name: string; m?: number[]; grain?: number; soft?: number }> = {
  none: { name: "Natural" }, mono: { name: "Black and white", m: [0.3, 0.59, 0.11, 0, 0.3, 0.59, 0.11, 0, 0.3, 0.59, 0.11, 0] }, warm: { name: "Warm", m: [1.08, 0.05, 0, 8, 0.02, 1, 0, 4, 0, 0, 0.84, 0] },
  sepia: { name: "Old album", m: [0.45, 0.62, 0.15, 6, 0.36, 0.56, 0.13, 4, 0.26, 0.42, 0.12, 6], grain: 14 }, film: { name: "Film", m: [1.05, 0.02, -0.02, 10, 0, 0.98, 0.02, 8, -0.04, 0.06, 0.9, 18], grain: 20 },
  disposable: { name: "Disposable", m: [1.2, -0.03, -0.05, 4, -0.02, 1.12, -0.04, 6, 0, 0.02, 0.95, 14], grain: 26 }, dusk: { name: "Dusk", m: [0.92, 0.04, 0.06, 10, 0, 0.92, 0.06, 6, 0.04, 0.04, 1.08, 16] }, cartoon: { name: "Cartoon", soft: 6 },
};
export const BGS = ["#FFFFFF", "#DDE9E4", "#C9DCE6", "#D8D3E8", "#F3E6BF", "#EFD3CF", "#33474F"];
export const baseLook = (mode: Mode): Look => ({ filter: mode === "vintage" ? "film" : "none", bright: 0, contrast: 0, colour: 0, zoom: 1, turn: 0, bg: mode === "strip" ? "#DDE9E4" : mode === "chaos" ? "#F3E6BF" : "#FFFFFF", text: "", text2: "", date: mode !== "chaos", stickers: [], seed: 1 });
const make = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
export function rng(s: number) { return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

/** One frame, cropped to w by h, with the colour work applied. */
function develop(src: HTMLCanvasElement, w: number, h: number, l: Look) {
  const c = make(w, h), x = c.getContext("2d", { willReadFrequently: true })!, side = l.turn % 2 === 1, sw = side ? src.height : src.width, sh = side ? src.width : src.height, k = Math.max(w / sw, h / sh) * l.zoom;
  x.translate(w / 2, h / 2); x.rotate((l.turn * Math.PI) / 2); x.scale(k, k); x.drawImage(src, -src.width / 2, -src.height / 2); x.setTransform(1, 0, 0, 1, 0, 0);
  const f = FILTERS[l.filter] ?? FILTERS.none, m = f.m ?? [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0], im = x.getImageData(0, 0, w, h), d = im.data, ct = 1 + l.contrast / 100, br = l.bright * 1.1, sat = 1 + l.colour / 100, R = rng(7), g = f.grain ?? 0;
  for (let i = 0; i < d.length; i += 4) {
    let r = d[i], a = d[i + 1], b = d[i + 2];
    if (f.soft) { r = Math.round(r / 42) * 42; a = Math.round(a / 42) * 42; b = Math.round(b / 42) * 42; }
    let nr = r * m[0] + a * m[1] + b * m[2] + m[3], na = r * m[4] + a * m[5] + b * m[6] + m[7], nb = r * m[8] + a * m[9] + b * m[10] + m[11];
    const y = nr * 0.3 + na * 0.59 + nb * 0.11, n = g ? (R() - 0.5) * g * 2 : 0;
    nr = y + (nr - y) * sat; na = y + (na - y) * sat; nb = y + (nb - y) * sat;
    d[i] = (nr - 128) * ct + 128 + br + n; d[i + 1] = (na - 128) * ct + 128 + br + n; d[i + 2] = (nb - 128) * ct + 128 + br + n;
  }
  x.putImageData(im, 0, 0); return c;
}
const ink = (bg: string) => (bg === "#33474F" ? "#F5F8F6" : "#33474F");
const today = () => new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
function fit(x: CanvasRenderingContext2D, t: string, size: number, font: string, max: number) { do x.font = `${size}px ${font}`; while (x.measureText(t).width > max && (size -= 3) > 14); }
const HAND = 'Caveat, cursive', BIG = '"Bagel Fat One", sans-serif';

export async function compose(mode: Mode, shots: HTMLCanvasElement[], l: Look): Promise<HTMLCanvasElement> {
  await Promise.all([document.fonts.load("40px Caveat"), document.fonts.load('40px "Bagel Fat One"')]).catch(() => {});
  let c: HTMLCanvasElement, x: CanvasRenderingContext2D;
  if (mode === "strip") {
    const w = 560, h = 420, m = 36, foot = 130; c = make(w + m * 2, m + shots.length * (h + 22) + foot); x = c.getContext("2d")!; x.fillStyle = l.bg; x.fillRect(0, 0, c.width, c.height);
    shots.forEach((s, i) => x.drawImage(develop(s, w, h, l), m, m + i * (h + 22)));
    x.fillStyle = ink(l.bg); x.textAlign = "center"; const y = c.height - foot; if (l.text) { fit(x, l.text, 56, HAND, w); x.fillText(l.text, c.width / 2, y + 56); } if (l.date) { x.font = `600 22px "Hanken Grotesk Variable", sans-serif`; x.fillText(today(), c.width / 2, y + (l.text ? 94 : 66)); }
  } else if (mode === "polaroid") {
    c = make(980, 1180); x = c.getContext("2d")!; x.fillStyle = l.bg === "#FFFFFF" ? "#E9EFEC" : l.bg; x.fillRect(0, 0, 980, 1180); x.save(); x.translate(490, 590); x.rotate(-0.025); x.shadowColor = "rgba(51,71,79,.28)"; x.shadowBlur = 40; x.shadowOffsetY = 16; x.fillStyle = "#FDFDFB"; x.fillRect(-410, -505, 820, 1010); x.shadowColor = "transparent";
    x.drawImage(develop(shots[0], 730, 730, l), -365, -460); x.fillStyle = "#33474F"; x.textAlign = "center"; if (l.text) { fit(x, l.text, 84, HAND, 730); x.fillText(l.text, 0, 370); } if (l.text2 || l.date) { x.font = `46px ${HAND}`; x.fillText([l.text2, l.date && today()].filter(Boolean).join(", "), 0, 440); } x.restore();
  } else if (mode === "vintage") {
    c = make(1120, 860); x = c.getContext("2d")!; x.fillStyle = "#1E2629"; x.fillRect(0, 0, 1120, 860); x.save(); x.beginPath(); x.roundRect(50, 50, 1020, 760, 26); x.clip(); x.drawImage(develop(shots[0], 1020, 760, l), 50, 50);
    let g = x.createRadialGradient(560, 430, 280, 560, 430, 700); g.addColorStop(0, "rgba(20,24,24,0)"); g.addColorStop(1, "rgba(20,24,24,.55)"); x.fillStyle = g; x.fillRect(0, 0, 1120, 860); const R = rng(l.seed * 99 + 3), lx = R() > 0.5 ? 1070 : 50; g = x.createRadialGradient(lx, 200 + R() * 400, 0, lx, 400, 420); g.addColorStop(0, "rgba(240,170,110,.5)"); g.addColorStop(1, "rgba(240,170,110,0)"); x.globalCompositeOperation = "screen"; x.fillStyle = g; x.fillRect(0, 0, 1120, 860); x.restore();
    if (l.date) { const n = new Date(); x.font = "700 40px ui-monospace, Menlo, monospace"; x.textAlign = "right"; x.fillStyle = "#F2A65A"; x.shadowColor = "#C8562B"; x.shadowBlur = 8; x.fillText(`'${String(n.getFullYear()).slice(2)} ${n.getMonth() + 1} ${n.getDate()}`, 1030, 770); x.shadowBlur = 0; } if (l.text) { x.textAlign = "left"; x.fillStyle = "#F5F1E4"; fit(x, l.text, 60, HAND, 700); x.fillText(l.text, 84, 770); }
  } else {
    c = make(1080, 1080); x = c.getContext("2d")!; x.fillStyle = l.bg; x.fillRect(0, 0, 1080, 1080); const R = rng(l.seed * 131 + 17), cols = ["#A9C9B8", "#B9D3E0", "#CBC6E0", "#EBC9C6", "#F2E3B3"];
    for (let i = 0; i < 16; i++) { x.fillStyle = cols[Math.floor(R() * 5)]; x.beginPath(); x.ellipse(R() * 1080, R() * 1080, 40 + R() * 120, 30 + R() * 90, R() * 3, 0, 7); x.fill(); }
    const n = shots.length, s = n === 1 ? 760 : 440; shots.forEach((q, i) => { x.save(); x.translate(n === 1 ? 540 : 295 + (i % 2) * 490, n === 1 ? 540 : 315 + (i >> 1) * 450); x.rotate((R() - 0.5) * 0.3); x.shadowColor = "rgba(51,71,79,.3)"; x.shadowBlur = 24; x.shadowOffsetY = 10; x.fillStyle = "#fff"; x.fillRect(-s / 2 - 16, -s / 2 - 16, s + 32, s + 32); x.shadowColor = "transparent"; x.drawImage(develop(q, s, s, l), -s / 2, -s / 2); x.restore(); });
    x.textAlign = "center"; x.lineJoin = "round"; for (const [t, y] of [[l.text, 128], [l.text2, 1010]] as const) if (t) { fit(x, t.toUpperCase(), 120, BIG, 980); x.lineWidth = 22; x.strokeStyle = "#33474F"; x.strokeText(t.toUpperCase(), 540, y); x.fillStyle = "#fff"; x.fillText(t.toUpperCase(), 540, y); }
    if (l.date) { x.font = `44px ${HAND}`; x.fillStyle = "#33474F"; x.fillText(today(), 930, 1050); }
  }
  for (const s of l.stickers) { x.save(); x.translate(s.x * c.width, s.y * c.height); x.rotate(s.r); x.font = `${s.s * c.width}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = "#33474F"; x.fillText(s.e, 0, 0); x.restore(); }
  return c;
}
/** Everyone's frames from a group photo, side by side. */
export async function together(pics: { name: string; img?: HTMLImageElement; tin: string }[], title: string) {
  await document.fonts.load("40px Caveat").catch(() => {});
  const n = pics.length, cols = n <= 1 ? 1 : n <= 4 ? 2 : n <= 9 ? 3 : 4, rows = Math.ceil(n / cols), s = 420, m = 40, c = make(m + cols * (s + 20) + m - 20, m + rows * (s + 20) + 130), x = c.getContext("2d")!;
  x.fillStyle = "#DDE9E4"; x.fillRect(0, 0, c.width, c.height);
  pics.forEach((p, i) => {
    const row = Math.floor(i / cols), inRow = row === rows - 1 ? n - row * cols : cols, X = m + (i % cols) * (s + 20) + ((cols - inRow) * (s + 20)) / 2, Y = m + row * (s + 20);
    x.save(); x.beginPath(); x.roundRect(X, Y, s, s, 28); x.clip(); x.fillStyle = p.tin; x.fillRect(X, Y, s, s);
    if (p.img) { const k = Math.max(s / p.img.width, s / p.img.height); x.drawImage(p.img, X + (s - p.img.width * k) / 2, Y + (s - p.img.height * k) / 2, p.img.width * k, p.img.height * k); }
    else { x.fillStyle = "#33474F"; for (const d of [-60, 60]) { x.beginPath(); x.arc(X + s / 2 + d, Y + s / 2 - 20, 20, 0, 7); x.fill(); } x.lineWidth = 12; x.lineCap = "round"; x.strokeStyle = "#33474F"; x.beginPath(); x.arc(X + s / 2, Y + s / 2 + 10, 50, 0.4, 2.74); x.stroke(); }
    x.restore(); x.font = "44px Caveat"; x.textAlign = "left"; const w = x.measureText(p.name).width; x.fillStyle = "#FDFDFB"; x.beginPath(); x.roundRect(X + 16, Y + s - 66, w + 32, 50, 16); x.fill(); x.fillStyle = "#33474F"; x.fillText(p.name, X + 32, Y + s - 28);
  });
  x.textAlign = "center"; x.fillStyle = "#33474F"; x.font = "60px Caveat"; x.fillText(`${title}, ${today()}`, c.width / 2, c.height - 50); return c;
}
export const toBlob = (c: HTMLCanvasElement, type = "image/png") => new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("empty"))), type, 0.9));
export const small = (c: HTMLCanvasElement | HTMLImageElement, max = 420, q = 0.72) => { const k = Math.min(1, max / Math.max(c.width, c.height)), o = make(Math.round(c.width * k), Math.round(c.height * k)); o.getContext("2d")!.drawImage(c, 0, 0, o.width, o.height); return o.toDataURL("image/jpeg", q); };
export function grab(v: HTMLVideoElement) { const c = make(v.videoWidth, v.videoHeight), x = c.getContext("2d")!; x.translate(c.width, 0); x.scale(-1, 1); x.drawImage(v, 0, 0); return c; }
export async function fromFile(f: Blob) { const u = URL.createObjectURL(f); try { const i = new Image(); i.src = u; await i.decode(); const k = Math.min(1, 1600 / Math.max(i.width, i.height)), c = make(Math.round(i.width * k), Math.round(i.height * k)); c.getContext("2d")!.drawImage(i, 0, 0, c.width, c.height); return c; } finally { URL.revokeObjectURL(u); } }
/** Asks for the camera. Only ever called from a button press. */
export async function camera() {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error("This browser can't use the camera here. Open the site in Chrome or Safari, or upload a picture instead.");
  try { return await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false }); }
  catch (e: any) { throw new Error(e?.name === "NotAllowedError" ? "The camera is blocked. Allow it in your browser's site settings, then try again, or upload a picture." : e?.name === "NotFoundError" ? "No camera found. You can upload a picture instead." : "The camera is busy in another app. Close that app and try again."); }
}
