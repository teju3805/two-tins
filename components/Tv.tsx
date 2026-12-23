"use client";
import { useEffect, useRef, useState } from "react";
import type { TvState } from "@/lib/engine";
import type { Room } from "@/lib/useRoom";
import { fixedVolume, loadTube, readLink, titleOf, tvVolume } from "@/lib/tv";
import { twang } from "./Thread";

export const TvIcon = () => <svg className="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2zM8 3l4 5 4-5M10.500 11.500v5l4-2.500z" /></svg>;
const where = (t: TvState, now: number) => (t.play ? Math.max(0, (now - t.at) / 1000) : t.pos);
const label = (x: { t: string; by: string }, room: Room) => x.t || `A song from ${x.by === room.id ? "you" : room.nameOf(x.by)}`;

/** The set itself. Everyone's own player plays the video, and this keeps them together using the room's clock. */
export function Tv({ room, watch, setWatch, quiet, mute, open }: { room: Room; watch: boolean; setWatch: (b: boolean) => void; quiet: boolean; mute: boolean; open: () => void }) {
  const tv = room.state!.tv, now = tv?.now, hole = useRef<HTMLDivElement>(null), player = useRef<any>(null), ready = useRef(false), shown = useRef(""), R = useRef(room), moved = useRef(0), sought = useRef(0), held = useRef(false), idle = useRef(0), ended = useRef("");
  const [note, setNote] = useState<"" | "held" | "tap" | "bad" | "gone" | "load">(""), [vol, setVol] = useState(0.6), [stuck, setStuck] = useState(false); R.current = room;
  useEffect(() => { setVol(tvVolume()); setStuck(fixedVolume()); }, []);
  const say = (n: typeof note) => setNote((o) => (o === n ? o : n));
  const cue = (p: any, t: TvState) => { shown.current = t.now!.id; held.current = false; idle.current = 0; moved.current = Date.now(); sought.current = 0; say(""); const o = { videoId: t.now!.v, startSeconds: Math.floor(where(t, R.current.now())) }; if (t.play) p.loadVideoById(o); else p.cueVideoById(o); };
  const on = watch && !!now;
  useEffect(() => {
    if (!on || !hole.current) return; let dead = false; const spot = document.createElement("div"); hole.current.append(spot); say("load"); const slow = setTimeout(() => { if (!ready.current) say("gone"); }, 15000);
    loadTube().then((YT) => { if (dead) return; const t = R.current.state!.tv!; if (!t?.now) return; shown.current = t.now.id; moved.current = Date.now();
      player.current = new YT.Player(spot, { host: "https://www.youtube-nocookie.com", width: "100%", height: "100%", videoId: t.now.v, playerVars: { autoplay: t.play ? 1 : 0, playsinline: 1, rel: 0, start: Math.floor(where(t, R.current.now())), origin: location.origin },
        events: { onReady: () => { if (dead) return; ready.current = true; say(""); level(); const x = R.current.state!.tv; if (x?.now && x.now.id !== shown.current) cue(player.current, x); else if (x?.play) player.current.playVideo(); },
          onAutoplayBlocked: () => { if (!dead) say("tap"); }, onError: (e: any) => { if (!dead) say([100, 101, 150].includes(e.data) ? "bad" : "gone"); },
          onStateChange: (e: any) => { if (dead) return; const t = R.current.state!.tv; if (e.data === 1) { held.current = false; idle.current = 0; setNote((n) => (n === "bad" ? n : "")); const x = player.current?.getVideoData?.(); if (t?.now && !t.now.t && x?.title && t.now.id === shown.current) R.current.act({ k: "tvname", id: t.now.id, t: x.title }); }
            // Pausing the picture itself only pauses it for you. The room's own buttons are for everyone.
            if (e.data === 2 && t?.play && !document.hidden && Date.now() - moved.current > 1500) { const p = player.current, d = p.getDuration?.() ?? 0; if (!d || p.getCurrentTime() < d - 2) { held.current = true; say("held"); } } } } }); }).catch(() => { if (!dead) say("gone"); });
    const t = setInterval(() => {
      const p = player.current, x = R.current.state?.tv; if (!ready.current || !p?.getPlayerState || !x?.now || x.now.id !== shown.current) return;
      const st = p.getPlayerState(), len = p.getDuration() || 0, at = p.getCurrentTime() || 0, want = where(x, R.current.now()), live = p.getVideoData?.()?.isLive;
      if (!x.play) { if (st === 1 || st === 3) { moved.current = Date.now(); p.pauseVideo(); } if (st === 2 && Math.abs(at - want) > 1.5 && Date.now() - sought.current > 3000) { sought.current = Date.now(); p.seekTo(want, true); } return; }
      if (held.current) return;
      if (!live && len > 5 && want >= len - 0.5) { if (ended.current !== x.now.id) { ended.current = x.now.id; R.current.act({ k: "tvskip", id: x.now.id }); } return; }
      if (st === 1) { if (!live && len > 5 && Math.abs(at - want) > 2.5 && Date.now() - sought.current > 6000) { sought.current = moved.current = Date.now(); p.seekTo(want, true); } }
      else if (st !== 3 && !document.hidden) { if (++idle.current === 1 || idle.current === 3) { moved.current = Date.now(); p.playVideo(); } else if (idle.current > 5) setNote((n) => n || "tap"); }
    }, 1000);
    return () => { dead = true; clearInterval(t); clearTimeout(slow); ready.current = false; try { player.current?.destroy(); } catch { /* it never finished loading */ } player.current = null; shown.current = ""; if (hole.current) hole.current.textContent = ""; };
  }, [on]); // eslint-disable-line
  useEffect(() => { if (ready.current && tv?.now && tv.now.id !== shown.current) cue(player.current, tv); }, [tv?.now?.id]); // eslint-disable-line
  // Someone pressed play or pause for the whole room: that beats a pause of your own.
  useEffect(() => { const p = player.current; if (!ready.current || !p || !tv?.now || tv.now.id !== shown.current) return; moved.current = Date.now(); held.current = false; idle.current = 0; sought.current = 0; setNote((n) => (n === "held" || n === "tap" ? "" : n)); if (tv.play) p.playVideo(); else p.pauseVideo(); }, [tv?.play]); // eslint-disable-line
  const level = () => { const p = player.current; if (!ready.current || !p?.setVolume) return; p.setVolume(Math.round(tvVolume() * (quietR.current ? 30 : 100))); if (muteR.current) p.mute(); else p.unMute(); }, quietR = useRef(quiet), muteR = useRef(mute); quietR.current = quiet; muteR.current = mute;
  useEffect(() => { if (quiet) { level(); return; } const t = setTimeout(level, 900); return () => clearTimeout(t); }, [quiet, mute]); // eslint-disable-line
  if (!tv?.now || !now) return null; const act = room.act, next = tv.q[0];
  if (!watch) return <div className="callask" data-skip="1"><button className="callpill tvp live" onClick={() => setWatch(true)}><TvIcon /><span><b>{label(now, room)}</b><small>{tv.play ? "is on the TV. Watch along" : "is paused on the TV. Join in"}</small></span></button><small className="tvsmall">This opens a YouTube player.</small></div>;
  const back = () => { const p = player.current; if (!p?.seekTo) return; held.current = false; moved.current = Date.now(); say(""); p.seekTo(where(tv, room.now()), true); p.playVideo(); };
  return <section className={"tvset" + (room.state!.game ? " low" : "")} data-skip="1" aria-label="The TV"><div className="tvcase"><div className="tvhole" ref={hole} /><div className="tvside">
      <p><b>{label(now, room)}</b><small>{next ? `Next: ${label(next, room)}` : `From ${now.by === room.id ? "you" : room.nameOf(now.by)}`}</small></p>
      <div className="tvbtns"><button aria-label={tv.play ? "Pause for everyone" : "Play for everyone"} onClick={() => act({ k: tv.play ? "tvpause" : "tvplay" })}><svg className="ico" viewBox="0 0 24 24" aria-hidden="true"><path d={tv.play ? "M8 5v14M16 5v14" : "M7 4l13 8-13 8z"} /></svg></button><button aria-label={next ? "Next song" : "Take it off the TV"} onClick={() => act({ k: "tvskip", id: now.id })}><svg className="ico" viewBox="0 0 24 24" aria-hidden="true"><path d={next ? "M5 5l10 7-10 7zM19 5v14" : "M6 6h12v12H6z"} /></svg></button><button onClick={open}>{tv.q.length ? `Queue ${tv.q.length}` : "Add"}</button></div>
      {!stuck && <label className="tvvol"><span className="sr">Your TV volume</span><input type="range" min={0} max={1} step={0.05} value={vol} onChange={(e) => { setVol(+e.target.value); localStorage.setItem("tt:tvvol", e.target.value); level(); }} /></label>}
      <button className="link" onClick={() => setWatch(false)}>Hide it for me</button></div></div>
    {note && <p className="tvnote" role="status">{note === "held" ? <>Paused just for you. <button className="btn small" onClick={back}>Catch up</button></> : note === "tap" ? "Tap play on the video to start. Your browser needs one tap from you." : note === "load" ? "Warming up the TV." : note === "bad" ? <>This one can't play outside YouTube. <button className="btn small" onClick={() => act({ k: "tvskip", id: now.id })}>Skip it</button> <a href={"https://www.youtube.com/watch?v=" + now.v} target="_blank" rel="noreferrer">Open on YouTube</a></> : <>The video didn't load. Check your internet, or try <button className="link" onClick={() => { setWatch(false); setTimeout(() => setWatch(true), 80); }}>turning the TV off and on</button>.</>}</p>}
  </section>;
}
/** Paste a link, see what's coming, keep a song that's yours. */
export function TvPanel({ room, watch }: { room: Room; watch: () => void }) {
  const s = room.state!, tv = s.tv, song = s.song, [txt, setTxt] = useState(""), [msg, setMsg] = useState(""), [bad, setBad] = useState(false), [busy, setBusy] = useState(false);
  const put = async (raw: string) => { const r = readLink(raw); if ("err" in r) { setBad(true); setMsg(r.err); return; } if ((tv?.q.length ?? 0) >= 30) { setBad(true); setMsg("Thirty songs are waiting already. Let a few play first."); return; } setBusy(true); const t = await titleOf(r.v), now = !room.state!.tv?.now; room.act({ k: "tvadd", v: r.v, t }); watch(); twang(392); setTxt(""); setBad(false); setMsg(now ? "It's on." : "Added to the queue."); setBusy(false); };
  const thumb = (v: string) => <img src={`https://i.ytimg.com/vi/${v}/default.jpg`} alt="" loading="lazy" />, pinned = !!tv?.now && song?.v === tv.now.v;
  return <><h2>TV</h2><p>Paste a YouTube link and it plays for everyone at the same time.</p>
    <form className="say tvform" onSubmit={(e) => { e.preventDefault(); void put(txt); }}><input value={txt} onChange={(e) => setTxt(e.target.value)} placeholder="YouTube link" aria-label="YouTube link" inputMode="url" autoComplete="off" /><button className="btn" disabled={busy}>{tv?.now ? "Add" : "Play"}</button></form>
    <p className="tvlinks"><button className="link" onClick={async () => { try { const t = await navigator.clipboard.readText(); setTxt(t); await put(t); } catch { setBad(true); setMsg("Your browser wouldn't let me read that. Hold down on the box and choose Paste."); } }}>Paste what I copied</button><a href="https://www.youtube.com/" target="_blank" rel="noreferrer">Find a song on YouTube</a></p>
    {msg && <p className={bad ? "err" : ""} role="status">{msg}</p>}
    {song && !pinned && <div className="oursong">{thumb(song.v)}<div><small>Our song</small><b>{song.t || "The one you pinned"}</b></div><button className="btn small" onClick={() => { room.act({ k: "tvadd", v: song.v, t: song.t }); watch(); setBad(false); setMsg(tv?.now ? "Added to the queue." : "It's on."); }}>{tv?.now ? "Add" : "Play"}</button><button className="link" onClick={() => room.act({ k: "song" })}>Unpin</button></div>}
    {tv?.now && <><h3>On now</h3><ul className="tvq"><li>{thumb(tv.now.v)}<div><b>{label(tv.now, room)}</b><small>From {tv.now.by === room.id ? "you" : room.nameOf(tv.now.by)}</small></div><button className="btn small quiet" onClick={() => room.act(pinned ? { k: "song" } : { k: "song", v: tv.now!.v, t: tv.now!.t })}>{pinned ? "Unpin" : "Make it our song"}</button></li></ul>
      {tv.q.length > 0 && <><h3>Up next</h3><ol className="tvq">{tv.q.map((x) => <li key={x.id}>{thumb(x.v)}<div><b>{label(x, room)}</b><small>From {x.by === room.id ? "you" : room.nameOf(x.by)}</small></div><button className="x2" aria-label={`Remove ${label(x, room)}`} onClick={() => room.act({ k: "tvrm", id: x.id })}>×</button></li>)}</ol></>}
      <button className="btn quiet" onClick={() => room.act({ k: "tvoff" })}>Turn the TV off for everyone</button></>}
    <p className="tvsmall">Videos come from YouTube, under <a href="https://www.youtube.com/t/terms" target="_blank" rel="noreferrer">its terms</a>. It may show ads, and the room catches back up after one.</p></>;
}
