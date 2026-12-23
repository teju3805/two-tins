"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Tin, type Mood } from "./Tin";
import { Thread, twang } from "./Thread";
import { Icon } from "./Nav";
import { GameView, Score } from "./Game";
import { CATS, GAMES, MINS, type Cat } from "@/lib/games";
import type { Pack } from "@/lib/content";
import type { State } from "@/lib/engine";
import { useRoom, type Profile, type Room } from "@/lib/useRoom";
import { download, savePhoto, track } from "@/lib/store";
import { fromFile, small } from "@/lib/booth";
import { SUDDEN, WILD, petNow } from "@/lib/engine";
import { useSocial } from "./Social";
import { setVolume, volume } from "@/lib/juke";
import { PetArt, PetBox } from "./Pet";
import { NightEnd, NightSetup } from "./Night";
import { OwnQuestions } from "./MoreGames";
import { DECOR, Den, THEMES } from "./Den";
import { CaptureMenu, type Call } from "./Capture";
import { GroupPhoto } from "./GroupPhoto";
import { Tv, TvPanel } from "./Tv";
import { CallRing, CallTray, useCall } from "./Call";
import { GameArt } from "./GameArt";
import { Studio } from "./Studio";
import { ToAlbum } from "./ToAlbum";
import { Board, Jukebox, Speaker, scribble, type Ink } from "./RoomThings";
import { friends, sb, useMe, type Friend } from "@/lib/sb";

const POPS = ["❤️", "😂", "😮", "👏", "😴"];
const localTime = (tz: number, t: number) => new Date(t + tz * 60000).toLocaleTimeString("en", { hour: "numeric", minute: "2-digit", timeZone: "UTC" }).toLowerCase();
const skyOf = (tz: number, t: number) => { const h = new Date(t + tz * 60000).getUTCHours(); return h < 5 || h >= 20 ? "#3B3560" : h < 7 ? "#FBD0C0" : h < 17 ? "#B9D8FF" : "#FFC59A"; };
type Pop = { k: number; f: string; e: string }; type Pic = { k: number; f: string; d: string; c: string };

export function RoomView({ code, me, leave }: { code: string; me: Profile; leave: () => void }) {
  const [pops, setPops] = useState<Pop[]>([]), [pics, setPics] = useState<Pic[]>([]), [now, setNow] = useState(Date.now()), [panel, setPanel] = useState<"" | "chat" | "room" | "invite" | "music" | "tv" | "wall">(""), [watch, setWatch] = useState(false), [board, setBoard] = useState(false), ink = useRef<Ink>({ s: [], gone: new Set() }), [, redraw] = useState(0), [mute, setMute] = useState(false), [read, setRead] = useState(0), [snap, setSnap] = useState<{ blob: Blob; url: string } | null>(null), [call, setCall] = useState<Call | null>(null), [ring, setRing] = useState(""), [knock, setKnock] = useState<{ who: string; name: string }[]>([]), callR = useRef<Call | null>(null); callR.current = call;
  const pop = useCallback((f: string, e: string) => { const k = Math.random(); setPops((l) => [...l.slice(-14), { k, f, e }]); setTimeout(() => setPops((l) => l.filter((x) => x.k !== k)), 1900); twang(196 + Math.random() * 120); }, []);
  const roomR = useRef<Room | null>(null), kit = useCall(roomR), room = useRoom(code, me, useCallback((m) => { if (m.t === "vc" || m.t === "vs") { kit.hear(m); return; } if (m.t === "pop" && POPS.includes(m.e)) pop(m.f, m.e); if (m.t === "knock") { setKnock((l) => [...l.filter((x) => x.who !== m.who), { who: String(m.who), name: String(m.name).slice(0, 16) }].slice(-3)); twang(392); setTimeout(() => twang(392), 160); }
    const c = callR.current;
    if (m.t === "gcall" && !c) setRing(m.f); if (m.t === "gjoin" && c?.cam[roomR.current!.id]) roomR.current!.send({ t: "gcam", v: c.cam[roomR.current!.id] }); if (m.t === "gcam" && ["on", "tin"].includes(m.v)) setCall((q) => q && { ...q, cam: { ...q.cam, [m.f]: m.v } }); if (m.t === "gshoot") setCall((q) => q && { ...q, shot: +m.n, at: +m.at, n: [3, 4].includes(m.p) ? m.p : 1 }); if (m.t === "gcam" && m.p) setCall((q) => q && { ...q, n: m.p });
    if (m.t === "wb") { if (m.o === "ask") { if (ink.current.s.length > (m.n ?? 0)) roomR.current!.send({ t: "wb", o: "all", s: ink.current.s }); } else { scribble(ink.current, m); redraw((x) => x + 1); } }
    if (m.t === "peek") dispatchEvent(new CustomEvent("tt:peek", { detail: m })); if (m.t === "pic") dispatchEvent(new CustomEvent("tt:pic", { detail: m })); if (m.t === "img" && /^data:image\/jpeg;base64,/.test(m.d)) setPics((l) => [...l.slice(-19), { k: Date.now() + Math.random(), f: m.f, d: m.d, c: String(m.c ?? "").slice(0, 140) }]); }, [pop]));
  roomR.current = room; const s = room.state, shot = useRef<HTMLDivElement>(null), wasUp = useRef(false); if (room.up) wasUp.current = true;
  useEffect(() => { document.body.dataset.room = "1"; track("room"); setMute(!!localStorage.getItem("tt:mute")); const t = setInterval(() => setNow(Date.now()), 10000); return () => { delete document.body.dataset.room; delete document.body.dataset.game; clearInterval(t); }; }, []);
  useEffect(() => { if (!s) return; try { const l = JSON.parse(localStorage.getItem("tt:rooms") || "[]").filter((r: any) => r.code !== code); localStorage.setItem("tt:rooms", JSON.stringify([{ code, name: s.name, at: Date.now() }, ...l].slice(0, 6))); } catch {} }, [code, s?.name]); // eslint-disable-line
  const talk = (s?.chat.length ? s.chat.at(-1)!.id : "") + pics.length, total = (s?.chat.length ?? 0) + pics.length;
  useEffect(() => { if (panel === "chat") setRead(total); }, [panel, talk]); // eslint-disable-line
  useEffect(() => { document.body.dataset.game = s?.game && s.game !== "photo" ? s.game : ""; dispatchEvent(new Event("tt:beat")); }, [s?.game]);
  const wb = (m: any) => { scribble(ink.current, m); redraw((x) => x + 1); room.send({ t: "wb", ...m }); };
  // Arrived from the Together Booth button: go straight there.
  useEffect(() => { if (s && !s.game && sessionStorage.getItem("tt:want") === "photo") { sessionStorage.removeItem("tt:want"); room.act({ k: "game", g: "photo" }); } }, [!!s]); // eslint-disable-line
  const openCall = (mine: boolean) => { setRing(""); setCall({ cam: {}, shot: 0, at: 0 }); room.send({ t: mine ? "gcall" : "gjoin" }); };
  const callAct = (a: { k: string; v?: string }) => { const c = callR.current; if (!c) return; if (a.k === "cam") { setCall({ ...c, cam: { ...c.cam, [room.id]: a.v! } }); room.send({ t: "gcam", v: a.v }); } if (a.k === "shoot") { const n = c.shot + 1, at = room.now() + 4000; setCall({ ...c, shot: n, at }); room.send({ t: "gshoot", n, at, p: c.n ?? 1 }); } if (a.k === "poses") { setCall({ ...c, n: (a as any).n }); room.send({ t: "gcam", v: "", p: (a as any).n }); } };
  const share = async (b: Blob, c: string) => { const d = small(await fromFile(b), 900, 0.6); room.send({ t: "img", d, c }); setPics((l) => [...l, { k: Date.now(), f: room.id, d, c }]); };

  if (room.full === "lock") return <Shell leave={leave}><section className="panel knockd"><svg viewBox="0 0 200 250" aria-hidden="true"><rect x="20" y="10" width="160" height="230" rx="14" fill="#8173B9" stroke="#302B3D" strokeWidth="6" /><rect x="40" y="32" width="120" height="78" rx="8" fill="#9C8FD0" stroke="#302B3D" strokeWidth="5" /><rect x="40" y="128" width="120" height="92" rx="8" fill="#9C8FD0" stroke="#302B3D" strokeWidth="5" /><circle cx="152" cy="119" r="9" fill="#FFC93C" stroke="#302B3D" strokeWidth="5" /><path d="M4 242h192" stroke="#302B3D" strokeWidth="7" strokeLinecap="round" /></svg><h2>The door's locked.</h2><p role="status">You've knocked. If they let you in, this opens by itself.</p></section></Shell>;
  if (room.full) return <Shell leave={leave}><section className="panel"><h2>This room is full.</h2><p>Rooms hold ten people. Someone has to leave first, or you can make another.</p><a className="btn" href="/play">Go to Hangout</a></section></Shell>;
  if (!s) return <Shell leave={leave}><section className="panel"><h2>Following the string.</h2><p role="status">{room.up ? "Nobody else is in here right now. Give them a nudge and it opens as soon as one of them is back." : "Getting you connected. If this takes a while, check your internet."}</p></section></Shell>;
  const alone = room.on.length < 2, link = `${location.origin}/play#${code}`, unread = Math.max(0, total - read), away = room.role === "guest" && !room.on.includes(s.host);
  return (
    <div className={"room" + (s.game ? " playing" : "")}>
      <div ref={shot} className="cap">
        <header className={"scene t-" + s.theme} style={{ "--wall": THEMES[s.theme]?.wall, "--floor": THEMES[s.theme]?.floor } as React.CSSProperties}>
          <Den theme={s.theme} decor={s.decor} sky={skyOf(-new Date().getTimezoneOffset(), now)} pics={pics.slice(-4).reverse().map((p) => p.d)} playing={!!s.tune} open={(w) => { if (w === "board") setBoard(true); else if (w === "games") document.querySelector(".lobby .cats, .stage")?.scrollIntoView({ behavior: "smooth" }); else setPanel(w); }} /><Speaker room={room} />
          <div className="bar"><button data-skip onClick={leave}>Leave</button><b>{s.name}</b><button data-skip aria-pressed={!mute} onClick={() => { const m = !mute; setMute(m); if (m) localStorage.setItem("tt:mute", "1"); else { localStorage.removeItem("tt:mute"); twang(330); } setVolume(volume()); }}>Sound {mute ? "off" : "on"}</button></div>
          <ul className="shelf">{s.p.map((p, i) => { const here = room.on.includes(p.id); return <motion.li layout key={p.id} className={!here ? "gone" : kit.v.talking.includes(p.id) ? "talking" : ""}><div><Tin tin={p.tin} wear={typeof p.wear === "string" ? p.wear.slice(0, 40) : ""} mood={!here ? "sleep" : kit.v.talking.includes(p.id) ? "grin" : moodOf(s, p.id)} knot={i === 0 && s.p.length > 1 ? "r" : i > 0 && i === s.p.length - 1 ? "l" : undefined} /><AnimatePresence>{pops.filter((x) => x.f === p.id).map((x) => <motion.span key={x.k} className="pop" initial={{ y: 0, scale: 0.4, opacity: 1 }} animate={{ y: -80, scale: 1.2, x: ((x.k * 60) % 60) - 30 }} exit={{ opacity: 0 }} transition={{ duration: 1.4, ease: "easeOut" }}>{x.e}</motion.span>)}</AnimatePresence></div><p><b>{p.name}</b><small>{localTime(p.tz, now)}</small></p></motion.li>; })}</ul>
          {s.pet && <button className="petspot" data-pet aria-label={`Look after ${s.pet.name}`} onClick={() => setPanel("room")}><PetArt kind={s.pet.kind} hat={s.pet.hat} sad={petNow(s.pet, now).food < 25} hop={s.pet.xp} /></button>}
          {s.p.length > 1 && <Thread sag={1.06} drop={34} slack={alone} />}
        </header>
        <CallTray room={room} kit={kit} tv={s.tv?.now ? undefined : () => setPanel("tv")} />
        <Tv room={room} watch={watch} setWatch={setWatch} mute={mute} quiet={kit.v.talking.some((i) => i !== room.id)} open={() => setPanel(panel === "tv" ? "" : "tv")} />
        <main className="stage">
          {!room.up && <p className="note" role="status">{wasUp.current ? "Lost the connection. Trying again." : "Connecting."}</p>}
          {room.up && away && <p className="note" role="status">{room.nameOf(s.host)} has stepped out. Hold on, someone else is taking over.</p>}
          {s.game ? <GameView key={s.game + (s.g.over ? "x" : "")} room={room} share={share} invite={<div className="callin"><h3>Get them in the booth</h3><Share link={link} name={me.name} /></div>} /> : s.night?.done ? <NightEnd room={room} /> : alone && s.p.length < 2 ? <Invite link={link} code={code} name={me.name} room={s.name} /> : <Lobby room={room} link={link} />}
        </main>
      </div>
      <div className="dock" role="toolbar" aria-label="Room">{POPS.map((e) => <motion.button key={e} whileTap={{ scale: 1.5, y: -8 }} aria-label={`Send ${e}`} onClick={() => { pop(room.id, e); room.send({ t: "pop", e }); }}>{e}</motion.button>)}<i /><button className="d" aria-expanded={panel === "chat"} onClick={() => setPanel(panel === "chat" ? "" : "chat")}>Chat{unread > 0 && panel !== "chat" && <b className="badge">{unread}</b>}</button><button className="d" aria-expanded={panel === "room"} onClick={() => setPanel(panel === "room" ? "" : "room")}>Room</button></div>
      <CaptureMenu room={room} shot={shot} done={(b) => setSnap({ blob: b, url: URL.createObjectURL(b) })} group={() => openCall(true)} busy={!!call || s.game === "photo"} />
      {!ring && <CallRing room={room} kit={kit} />}
      {ring && !call && s.game !== "photo" && <motion.div className="ring" role="alert" initial={{ y: -80 }} animate={{ y: 0 }}><p><b>{room.nameOf(ring)}</b> wants a group photo. Your camera stays off unless you turn it on.</p><button className="btn small" onClick={() => openCall(false)}>Join in</button><button className="link" onClick={() => setRing("")}>Not now</button></motion.div>}
      {s.locked && knock.filter((k) => !s.allow.includes(k.who) && !s.p.some((p) => p.id === k.who)).slice(0, 1).map((k) => <motion.div key={k.who} className="ring" role="alert" initial={{ y: -80 }} animate={{ y: 0 }}><p><b>{k.name}</b> is knocking.</p><button className="btn small" onClick={() => room.act({ k: "let", id: k.who })}>Let them in</button><button className="link" onClick={() => setKnock((l) => l.filter((x) => x.who !== k.who))}>Not now</button></motion.div>)}
      {board && <div className="over-sheet" role="dialog" aria-label="Whiteboard"><div><button className="x" aria-label="Close the whiteboard" onClick={() => setBoard(false)}>×</button><h2>Whiteboard</h2><Board room={room} ink={ink.current} draw={wb} /></div></div>}
      {call && <div className="over-sheet" role="dialog" aria-label="Group photo"><div><button className="x" aria-label="Back to the game" onClick={() => setCall(null)}>×</button><h2>Group photo</h2><GroupPhoto room={room} g={call} act={callAct} share={share} /></div></div>}
      <AnimatePresence>{panel && <motion.aside className="side" key={panel} initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }} transition={{ type: "spring", bounce: 0.15, duration: 0.4 }}><button className="x" aria-label="Close" onClick={() => setPanel("")}>×</button>{panel === "chat" ? <ChatBox room={room} pics={pics} /> : panel === "music" ? <Jukebox room={room} tv={() => setPanel("tv")} /> : panel === "tv" ? <TvPanel room={room} watch={() => setWatch(true)} /> : panel === "wall" ? <><h2>Photo wall</h2>{pics.length ? <ul className="wallpics">{pics.slice().reverse().map((p) => <li key={p.k}><img src={p.d} alt={p.c || "Shared picture"} /><small>{p.c || `From ${p.f === room.id ? "you" : room.nameOf(p.f)}`}</small></li>)}</ul> : <p>Bare walls. Take something with the yellow camera button and choose Share with the room, and it hangs here.</p>}</> : <Settings room={room} link={link} code={code} me={me.name} tv={() => setPanel("tv")} />}</motion.aside>}</AnimatePresence>
      {snap && <Snap snap={snap} close={() => { URL.revokeObjectURL(snap.url); setSnap(null); }} share={share} />}
    </div>
  );
}
const Shell = ({ leave, children }: { leave: () => void; children: React.ReactNode }) => <div className="room"><main className="stage"><button className="link" onClick={leave}>Leave</button>{children}</main></div>;
function moodOf(s: State, id: string): Mood {
  const g = s.g; if (!s.game || !g) return "smile"; if (g.over) return g.best.includes(id) ? "grin" : "smile";
  if (g.show && g.gain) return g.gain[id] ? "grin" : g.m === "wyr" || g.m === "likely" ? "smile" : "oops"; if (g.win && g.duo) return g.duo[g.win - 1] === id ? "grin" : g.duo.includes(id) ? "oops" : "smile";
  if (g.ans) return g.ans[id] === undefined ? "think" : "smile"; if (g.duo && g.turn !== undefined) return g.duo[g.turn] === id ? "think" : "smile"; return "smile";
}
export function Share({ link, name }: { link: string; name: string }) {
  const [ok, setOk] = useState(false);
  return <div className="foot"><a className="btn" href={"https://wa.me/?text=" + encodeURIComponent(`${name} is holding the other end. Come hang out: ${link}`)} target="_blank" rel="noreferrer">Send on WhatsApp</a><button className="btn quiet" onClick={async () => { try { await navigator.clipboard.writeText(link); setOk(true); setTimeout(() => setOk(false), 2000); } catch { prompt("Copy this link", link); } }}>{ok ? "Link copied" : "Copy link"}</button></div>;
}
function FriendInvites({ code, room }: { code: string; room: string }) {
  const { prof } = useMe(), [list, setList] = useState<Friend[]>([]), [sent, setSent] = useState<string[]>([]);
  useEffect(() => { if (prof) friends(prof.id).then((l) => setList(l.filter((f) => f.state === "friend"))).catch(() => {}); }, [prof]);
  if (!list.length) return null;
  return <><h3>Or nudge a friend</h3><ul className="rows">{list.map((f) => <li key={f.id}><span>{f.name}</span><button className="btn small" disabled={sent.includes(f.id)} onClick={async () => { const { error } = await sb.from("room_invites").insert({ recipient: f.id, code, room }); if (!error || /duplicate/.test(error.message)) setSent((l) => [...l, f.id]); }}>{sent.includes(f.id) ? "Invited" : "Invite"}</button></li>)}</ul></>;
}
const Invite = ({ link, code, name, room }: { link: string; code: string; name: string; room: string }) => <section className="panel"><h2>Now get the others.</h2><p>Send this link to your people. Keep this page open so they can get in.</p><Share link={link} name={name} /><p className="code">Or they can type the code <b>{code}</b></p><FriendInvites code={code} room={room} /></section>;

function Lobby({ room, link }: { room: Room; link: string }) {
  const s = room.state!, n = room.on.length, [cat, setCat] = useState<Cat>("Quick play"), [mix, setMix] = useState(""), [night, setNight] = useState(false), [want, setWant] = useState(""); useEffect(() => { setWant(sessionStorage.getItem("tt:want") ?? ""); }, []); const W = GAMES.find((g) => g.id === want), drop = () => { sessionStorage.removeItem("tt:want"); setWant(""); };
  const play = (g: string) => { twang(294); room.act({ k: "line", g }); }, can = GAMES.filter((g) => n >= g.min && n <= g.max && !["wheel", "lane"].includes(g.id));
  const surprise = () => { if (mix) return; let i = 0; const t = setInterval(() => { const g = can[Math.floor(Math.random() * can.length)]; setMix(g.name); twang(200 + i * 14); if (++i > 14) { clearInterval(t); setTimeout(() => { setMix(""); play(g.id); }, 600); } }, 90); };
  if (s.lineup) return <Lineup room={room} />;
  if (night) return <NightSetup room={room} close={() => setNight(false)} />;
  return <section className="lobby">{s.night && !s.night.done && <p className="note">Game Night is paused. <button className="btn small" onClick={() => room.act({ k: "nightgo" })}>Carry on</button> <button className="link" onClick={() => room.act({ k: "nightend" })}>Call it off</button></p>}
    {W && <div className="wanted"><GameArt id={W.id} /><p><b>{W.name}</b> {n < W.min ? `needs ${W.min} people. It's ready when they arrive.` : n > W.max ? `is only for ${W.max}.` : "is loaded and ready."}</p><button className="btn small butter" disabled={n < W.min || n > W.max} onClick={() => { drop(); play(W.id); }}>Play it</button><button className="link" onClick={drop}>Never mind</button></div>}
    {s.about && <p className="roomnote">{s.about}</p>}<div className="row wrap"><h1>What are we doing?</h1><div className="seg" role="radiogroup" aria-label="Questions for">{(["friends", "couples"] as Pack[]).map((p) => <button key={p} role="radio" aria-checked={s.pack === p} onClick={() => room.act({ k: "room", pack: p })}>{p === "friends" ? "Friends" : "Couple"}</button>)}</div></div>
    <div className="big2"><button className="surprise" disabled={n < 2} onClick={surprise}><b>{mix || "Surprise me"}</b><span>{mix ? "Shuffling" : "Let the room choose"}</span></button><button className="shoot" onClick={() => room.act({ k: "game", g: "photo" })}><Icon n="photo" /><b>Group photo</b><span>One picture, every city</span></button><button className="nightgo" disabled={n < 2} onClick={() => setNight(true)}><b>Game Night</b><span>Three to five games, one winner</span></button></div>
    <div className="cats" role="tablist">{CATS.map((c) => <button key={c} role="tab" aria-selected={cat === c} onClick={() => setCat(c)}>{c}</button>)}</div>
    <motion.div className="cards" key={cat} initial="h" animate="s" variants={{ s: { transition: { staggerChildren: 0.05 } } }}>{GAMES.filter((g) => g.cat === cat).map((g) => { const ok = n >= g.min && n <= g.max; return <motion.button key={g.id} variants={{ h: { y: 14, opacity: 0 }, s: { y: 0, opacity: 1 } }} whileHover={ok ? { y: -4, rotate: -0.6 } : undefined} whileTap={{ scale: 0.97 }} disabled={!ok} className={"c-" + CATS.indexOf(g.cat)} onClick={() => play(g.id)}><GameArt id={g.id} /><b>{g.name}</b><span>{g.line}</span><small>{ok ? "Play" : n < g.min ? `Needs ${g.min} people` : `Only for ${g.max}`}</small></motion.button>; })}</motion.div>
    {Object.keys(s.pts).length > 0 && <div className="tonight"><h2>Tonight so far</h2><Score room={room} sc={s.pts} /><button className="link" onClick={() => room.act({ k: "zero" })}>Start the scores again</button></div>}
    <details><summary>Invite more people</summary><Share link={link} name={s.p.find((p) => p.id === room.id)?.name ?? "Someone"} /></details></section>;
}
function ChatBox({ room, pics }: { room: Room; pics: Pic[] }) {
  const s = room.state!, [t, setT] = useState(""), end = useRef<HTMLLIElement>(null); useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [s.chat.length, pics.length]);
  return <><h2>Chat</h2><ul className="chat" aria-live="polite">{!s.chat.length && !pics.length && <li className="empty">Nobody's said anything. Be the brave one.</li>}{s.chat.map((c) => <li key={c.id} className={c.f === room.id ? "mine" : ""}><small>{c.f === room.id ? "You" : room.nameOf(c.f)}</small>{c.t}{c.at && <time>{new Date(c.at).toLocaleTimeString("en", { hour: "numeric", minute: "2-digit" }).toLowerCase()}</time>}</li>)}{pics.map((p) => <li key={p.k} className={p.f === room.id ? "mine" : ""}><small>{p.f === room.id ? "You" : room.nameOf(p.f)}</small><img src={p.d} alt={p.c || "Shared picture"} />{p.c}<button className="link" onClick={async (e) => { const b = e.currentTarget; await savePhoto(await (await fetch(p.d)).blob(), "Game nights", p.c); b.textContent = "Saved"; }}>Save</button></li>)}<li ref={end} /></ul>
    <form className="say" onSubmit={(e) => { e.preventDefault(); if (!t.trim()) return; room.act({ k: "chat", t: t.trim() }); track("chat"); setT(""); }}><input value={t} maxLength={300} onChange={(e) => setT(e.target.value)} placeholder="Say something" aria-label="Message" autoComplete="off" enterKeyHint="send" /><button className="btn">Send</button></form></>;
}
function Settings({ room, link, code, me, tv }: { room: Room; link: string; code: string; me: string; tv: () => void }) {
  const s = room.state!, { me: social } = useSocial(), [note, setNote] = useState(s.about), [hop, setHop] = useState(false), [name, setName] = useState(s.name); useEffect(() => setHop(!!localStorage.getItem("tt:joinable")), []); const tog = (d: string) => room.act({ k: "room", decor: s.decor.includes(d) ? s.decor.filter((x) => x !== d) : [...s.decor, d] });
  return <><h2>Your room</h2><form className="say" onSubmit={(e) => { e.preventDefault(); if (name.trim()) room.act({ k: "room", name: name.trim() }); }}><input value={name} maxLength={28} onChange={(e) => setName(e.target.value)} aria-label="Room name" /><button className="btn">Rename</button></form><form className="say" onSubmit={(e) => { e.preventDefault(); room.act({ k: "about", t: note }); }}><input value={note} maxLength={120} placeholder="A note on the door" aria-label="A note on the door" onChange={(e) => setNote(e.target.value)} /><button className="btn quiet">Pin it</button></form>
    <label className="tick"><input type="checkbox" checked={!!s.locked} onChange={() => room.act({ k: "lock" })} /><span><b>Lock the door</b><small>New people have to knock, even with the link.</small></span></label>{social && <label className="tick"><input type="checkbox" checked={hop} onChange={(e) => { setHop(e.target.checked); if (e.target.checked) localStorage.setItem("tt:joinable", "1"); else localStorage.removeItem("tt:joinable"); dispatchEvent(new Event("tt:beat")); }} /><span><b>Let my friends hop in</b><small>They see a Join button while you're here.</small></span></label>}
    <PetBox room={room} /><details><summary>Jukebox</summary><Jukebox room={room} tv={tv} /></details><OwnQuestions room={room} />
    <h3>Walls</h3><div className="swatches">{Object.entries(THEMES).map(([k, t]) => <button key={k} aria-pressed={s.theme === k} style={{ background: `linear-gradient(${t.wall} 65%, ${t.floor} 65%)` }} onClick={() => room.act({ k: "room", theme: k })}><span>{t.name}</span></button>)}</div>
    <h3>Things in it</h3><div className="chips">{Object.entries(DECOR).map(([k, t]) => <button key={k} aria-pressed={s.decor.includes(k)} onClick={() => tog(k)}>{t}</button>)}</div>
    <h3>Invite</h3><Share link={link} name={me} /><p className="code">Room code <b>{code}</b></p><FriendInvites code={code} room={s.name} />
    {room.role === "host" && s.p.some((p) => p.id !== room.id && !room.on.includes(p.id)) && <><h3>Stepped away</h3><ul className="rows">{s.p.filter((p) => p.id !== room.id && !room.on.includes(p.id)).map((p) => <li key={p.id}><span>{p.name}</span><button className="btn small quiet" onClick={() => room.act({ k: "drop", id: p.id })}>Remove</button></li>)}</ul></>}</>;
}
/** Getting ready: the rules, who's in, and any twists. Starts by itself once everyone is ready. */
function Lineup({ room }: { room: Room }) {
  const s = room.state!, l = s.lineup!, G = GAMES.find((g) => g.id === l.g)!, here = s.p.filter((p) => room.on.includes(p.id)), mine = l.ready.includes(room.id), left = here.filter((p) => !l.ready.includes(p.id)).length;
  return <section className="lineup awake"><div className="lu-card"><div className="lu-art"><GameArt id={l.g} /></div><div><h1>{G.name}</h1><p>{G.line} About {MINS[l.g]} minute{MINS[l.g] > 1 ? "s" : ""}.</p><ol>{G.how.map((h) => <li key={h}>{h}</li>)}</ol></div></div>
    <ul className="lu-who">{here.map((p) => { const ok = l.ready.includes(p.id); return <motion.li layout key={p.id} className={ok ? "ok" : ""}><Tin tin={p.tin} wear={p.wear} mood={ok ? "grin" : "think"} /><b>{p.id === room.id ? "You" : p.name}</b><small>{ok ? "Ready" : "Not yet"}</small></motion.li>; })}</ul>
    {(WILD.includes(l.g) || SUDDEN.includes(l.g)) && <div className="lu-tw">{WILD.includes(l.g) && <label className="tick"><input type="checkbox" checked={l.wild} onChange={() => room.act({ k: "twist", w: "wild" })} /><span><b>Random twists</b><small>Some rounds are worth double, help whoever is last, or let you steal points.</small></span></label>}{SUDDEN.includes(l.g) && <label className="tick"><input type="checkbox" checked={l.sudden} onChange={() => room.act({ k: "twist", w: "sudden" })} /><span><b>Sudden death</b><small>If it ends in a tie, the leaders keep going until one breaks.</small></span></label>}</div>}
    <div className="foot"><button className={"btn" + (mine ? " quiet" : " butter")} onClick={() => { twang(mine ? 220 : 392); room.act({ k: "ready" }); }}>{mine ? "Wait, not ready" : "I'm ready"}</button><button className="btn" onClick={() => room.act({ k: "go" })}>{left ? "Start now" : "Start"}</button><button className="link" onClick={() => room.act({ k: "unline" })}>Pick something else</button></div></section>;
}
function Snap({ snap, close, share }: { snap: { blob: Blob; url: string }; close: () => void; share: (b: Blob, c: string) => Promise<void> }) {
  const [c, setC] = useState(""), [did, setDid] = useState<string[]>([]), dlg = useRef<HTMLDialogElement>(null), [art, setArt] = useState<HTMLCanvasElement | null>(null); useEffect(() => { dlg.current?.showModal(); }, []);
  if (art) return <div className="studio-over"><Studio mode="plain" shots={[art]} name="Decorate it" album="Game nights" fresh={false} close={close} closeText="Back to the room" share={share} /></div>;
  return <dialog ref={dlg} className="snap" onClose={close}><h2>Got it.</h2><img src={snap.url} alt="Your capture" /><label className="field">Caption<input value={c} maxLength={140} onChange={(e) => setC(e.target.value)} /></label><div className="foot"><button className="btn" disabled={did.includes("s")} onClick={async () => { await savePhoto(snap.blob, "Game nights", c); setDid((d) => [...d, "s"]); }}>{did.includes("s") ? "Saved to Memories" : "Save to Memories"}</button><button className="btn quiet" disabled={did.includes("r")} onClick={async () => { await share(snap.blob, c); setDid((d) => [...d, "r"]); }}>{did.includes("r") ? "Shared" : "Share with the room"}</button><button className="btn quiet" onClick={() => download(snap.blob)}>Download</button><button className="btn pink" onClick={async () => setArt(await fromFile(snap.blob))}>Decorate it</button></div><ToAlbum get={async () => snap.blob} caption={c} /><button className="link" onClick={() => dlg.current?.close()}>Close</button></dialog>;
}
