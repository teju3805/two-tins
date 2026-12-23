/* The YouTube side of the room's TV. The player's code is only fetched once someone chooses to watch. */
let api: Promise<any> | null = null;
export const loadTube = () => (api ??= new Promise<any>((ok, no) => {
  const w = window as any; if (w.YT?.Player) { ok(w.YT); return; }
  const was = w.onYouTubeIframeAPIReady; w.onYouTubeIframeAPIReady = () => { was?.(); ok(w.YT); };
  const s = document.createElement("script"); s.src = "https://www.youtube.com/iframe_api"; s.async = true; s.onerror = () => { api = null; s.remove(); no(new Error("blocked")); }; document.head.append(s);
}));

/** Finds the video in whatever got pasted. Returns the id, or what to tell the person instead. */
export function readLink(raw: string): { v: string } | { err: string } {
  const m = raw.match(/(?:https?:\/\/)?[\w.-]*(?:youtube(?:-nocookie)?\.com|youtu\.be|spotify\.com|spotify\.link|music\.apple\.com|jiosaavn\.com|gaana\.com)[^\s]*/i); if (!m) return { err: raw.trim() ? "That doesn't look like a YouTube link. Copy it from the Share button on the video." : "Paste a YouTube link first." };
  let u: URL; try { u = new URL(/^https?:/i.test(m[0]) ? m[0] : "https://" + m[0]); } catch { return { err: "That link looks broken. Copy it again from YouTube." }; }
  if (!/(^|\.)(youtube(-nocookie)?\.com|youtu\.be)$/i.test(u.hostname)) return { err: "Only YouTube links play here. Look the same song up on YouTube and copy that link." };
  const p = u.pathname.split("/").filter(Boolean), v = /youtu\.be$/i.test(u.hostname) ? p[0] : u.searchParams.get("v") ?? (["shorts", "embed", "live", "v"].includes(p[0]) ? p[1] : "");
  if (v && /^[\w-]{11}$/.test(v)) return { v }; return { err: u.searchParams.has("list") || p[0] === "playlist" ? "That's a whole playlist. Open one song from it and copy that link." : "There's no video in that link. Open the song first, then copy its link." };
}
/** The video's name, if YouTube will tell us. */
export async function titleOf(v: string) { try { const c = new AbortController(), t = setTimeout(() => c.abort(), 4000), r = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent("https://www.youtube.com/watch?v=" + v)}`, { signal: c.signal, referrerPolicy: "strict-origin-when-cross-origin" }); clearTimeout(t); return r.ok ? String((await r.json()).title ?? "").slice(0, 90) : ""; } catch { return ""; } }
export const tvVolume = () => { const v = Number(localStorage.getItem("tt:tvvol") ?? 0.6); return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0.6; };
/** Phones made by Apple only change volume with the side buttons. */
export const fixedVolume = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
