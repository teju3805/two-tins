"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { toBlob as nodeToBlob } from "html-to-image";
import { Tin, type Mood } from "./Tin";
import { Thread, twang } from "./Thread";
import { Icon } from "./Nav";
import { GameView, Score } from "./Game";
import { CATS, GAMES, type Cat } from "@/lib/games";
import type { Pack } from "@/lib/content";
import type { State } from "@/lib/engine";
import { useRoom, type Profile, type Room } from "@/lib/useRoom";
import { download, savePhoto, track } from "@/lib/store";
import { fromFile, small } from "@/lib/booth";
import { petNow } from "@/lib/engine";
import { PetArt, PetBox } from "./Pet";
import { NightEnd, NightSetup } from "./Night";
import { OwnQuestions } from "./MoreGames";
import { friends, sb, useMe, type Friend } from "@/lib/sb";

export const THEMES: Record<string, { name: string; wall: string; floor: string }> = { morning: { name: "Morning", wall: "#DDE9E4", floor: "#C7D8CF" }, seaside: { name: "Seaside", wall: "#C9DCE6", floor: "#EADFC2" }, library: { name: "Library", wall: "#D8D3E8", floor: "#BDB4D2" }, bakery: { name: "Bakery", wall: "#F3E6BF", floor: "#E2CFA0" }, blush: { name: "Sunset", wall: "#EFD3CF", floor: "#DDB8B2" }, night: { name: "Late night", wall: "#4A6670", floor: "#38505A" } };
const DECOR: Record<string, string> = { plant: "Plant", lamp: "Lamp", lights: "Fairy lights", cat: "Cat", rug: "Rug" };
const POPS = ["❤️", "😂", "😮", "👏", "😴"];
const localTime = (tz: number, t: number) => new Date(t + tz * 60000).toLocaleTimeString("en", { hour: "numeric", minute: "2-digit", timeZone: "UTC" }).toLowerCase();
const skyOf = (tz: number, t: number) => { const h = new Date(t + tz * 60000).getUTCHours(); return h < 5 || h >= 20 ? "#3C5560" : h < 7 ? "#EBC4B4" : h < 17 ? "#BBD8E6" : "#E8B79A"; };
type Pop = { k: number; f: string; e: string }; type Pic = { k: number; f: string; d: string; c: string };

export function RoomView({ code, me, leave }: { code: string; me: Profile; leave: () => void }) {
  const [pops, setPops] = useState<Pop[]>([]), [pics, setPics] = useState<Pic[]>([]), [now, setNow] = useState(Date.now()), [panel, setPanel] = useState<"" | "chat" | "room" | "invite">(""), [mute, setMute] = useState(false), [read, setRead] = useState(0), [snap, setSnap] = useState<{ blob: Blob; url: string } | null>(null), [snapErr, setSnapErr] = useState("");
  const pop = useCallback((f: string, e: string) => { const k = Math.random(); setPops((l) => [...l.slice(-14), { k, f, e }]); setTimeout(() => setPops((l) => l.filter((x) => x.k !== k)), 1900); twang(196 + Math.random() * 120); }, []);
  const room = useRoom(code, me, useCallback((m) => { if (m.t === "pop" && POPS.includes(m.e)) pop(m.f, m.e); if (m.t === "pic") dispatchEvent(new CustomEvent("tt:pic", { detail: m })); if (m.t === "img" && /^data:image\/jpeg;base64,/.test(m.d)) setPics((l) => [...l.slice(-19), { k: Date.now() + Math.random(), f: m.f, d: m.d, c: String(m.c ?? "").slice(0, 140) }]); }, [pop]));
  const s = room.state, shot = useRef<HTMLDivElement>(null), wasUp = useRef(false); if (room.up) wasUp.current = true;
  useEffect(() => { document.body.dataset.room = "1"; track("room"); setMute(!!localStorage.getItem("tt:mute")); const t = setInterval(() => setNow(Date.now()), 10000); return () => { delete document.body.dataset.room; clearInterval(t); }; }, []);
  useEffect(() => { if (!s) return; try { const l = JSON.parse(localStorage.getItem("tt:rooms") || "[]").filter((r: any) => r.code !== code); localStorage.setItem("tt:rooms", JSON.stringify([{ code, name: s.name, at: Date.now() }, ...l].slice(0, 6))); } catch {} }, [code, s?.name]); // eslint-disable-line
  const talk = (s?.chat.length ? s.chat.at(-1)!.id : "") + pics.length, total = (s?.chat.length ?? 0) + pics.length;
  useEffect(() => { if (panel === "chat") setRead(total); }, [panel, talk]); // eslint-disable-line
  const capture = async () => { setSnapErr(""); try { const b = await nodeToBlob(shot.current!, { pixelRatio: 2, backgroundColor: "#E6EEEA", filter: (n) => !(n as HTMLElement).dataset?.skip }); if (!b) throw 0; setSnap({ blob: b, url: URL.createObjectURL(b) }); twang(440); } catch { setSnapErr("That didn't come out. Try once more."); } };

  if (room.full) return <Shell leave={leave}><section className="panel"><h2>This room is full.</h2><p>Rooms hold ten people. Someone has to leave first, or you can make another.</p><a className="btn" href="/play">Go to Hangout</a></section></Shell>;
  if (!s) return <Shell leave={leave}><section className="panel"><h2>Following the string.</h2><p role="status">{room.up ? "Waiting for the person who made this room. They need to have it open, so give them a nudge." : "Getting you connected. If this takes a while, check your internet."}</p></section></Shell>;
  const alone = room.on.length < 2, link = `${location.origin}/play#${code}`, unread = Math.max(0, total - read), away = room.role === "guest" && !room.on.includes(s.p[0].id);
  return (
    <div className={"room" + (s.game ? " playing" : "")}>
      <div ref={shot} className="cap">
        <header className={"scene t-" + s.theme} style={{ "--wall": THEMES[s.theme]?.wall, "--floor": THEMES[s.theme]?.floor } as React.CSSProperties}>
          <Decor decor={s.decor} sky={skyOf(-new Date().getTimezoneOffset(), now)} />
          <div className="bar"><button data-skip onClick={leave}>Leave</button><b>{s.name}</b><button data-skip aria-pressed={!mute} onClick={() => { const m = !mute; setMute(m); if (m) localStorage.setItem("tt:mute", "1"); else { localStorage.removeItem("tt:mute"); twang(330); } }}>Sound {mute ? "off" : "on"}</button></div>
          <ul className="shelf">{s.p.map((p, i) => { const here = room.on.includes(p.id); return <motion.li layout key={p.id} className={here ? "" : "gone"}><div><Tin tin={p.tin} mood={here ? moodOf(s, p.id) : "sleep"} knot={i === 0 && s.p.length > 1 ? "r" : i > 0 && i === s.p.length - 1 ? "l" : undefined} /><AnimatePresence>{pops.filter((x) => x.f === p.id).map((x) => <motion.span key={x.k} className="pop" initial={{ y: 0, scale: 0.4, opacity: 1 }} animate={{ y: -80, scale: 1.2, x: ((x.k * 60) % 60) - 30 }} exit={{ opacity: 0 }} transition={{ duration: 1.4, ease: "easeOut" }}>{x.e}</motion.span>)}</AnimatePresence></div><p><b>{p.name}</b><small>{localTime(p.tz, now)}</small></p></motion.li>; })}</ul>
          {s.pet && <button className="petspot" data-pet aria-label={`Look after ${s.pet.name}`} onClick={() => setPanel("room")}><PetArt kind={s.pet.kind} hat={s.pet.hat} sad={petNow(s.pet, now).food < 25} hop={s.pet.xp} /></button>}
          {s.p.length > 1 && <Thread sag={1.06} drop={34} slack={alone} />}
        </header>
        <main className="stage">
          {!room.up && <p className="note" role="status">{wasUp.current ? "Lost the connection. Trying again." : "Connecting."}</p>}
          {room.up && away && <p className="note" role="status">{s.p[0].name} made this room and has stepped away. It carries on when they're back.</p>}
          {s.game ? <GameView key={s.game + (s.g.over ? "x" : "")} room={room} /> : s.night?.done ? <NightEnd room={room} /> : alone && s.p.length < 2 ? <Invite link={link} code={code} name={me.name} room={s.name} /> : <Lobby room={room} link={link} />}
        </main>
      </div>
      <div className="dock" role="toolbar" aria-label="Room">{POPS.map((e) => <motion.button key={e} whileTap={{ scale: 1.5, y: -8 }} aria-label={`Send ${e}`} onClick={() => { pop(room.id, e); room.send({ t: "pop", e }); }}>{e}</motion.button>)}<i /><button className="d" aria-label="Capture this moment" onClick={capture}><Icon n="photo" /></button><button className="d" aria-expanded={panel === "chat"} onClick={() => setPanel(panel === "chat" ? "" : "chat")}>Chat{unread > 0 && panel !== "chat" && <b className="badge">{unread}</b>}</button><button className="d" aria-expanded={panel === "room"} onClick={() => setPanel(panel === "room" ? "" : "room")}>Room</button></div>
      {snapErr && <p className="err toast" role="alert">{snapErr}</p>}
      <AnimatePresence>{panel && <motion.aside className="side" key={panel} initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }} transition={{ type: "spring", bounce: 0.15, duration: 0.4 }}><button className="x" aria-label="Close" onClick={() => setPanel("")}>×</button>{panel === "chat" ? <ChatBox room={room} pics={pics} /> : <Settings room={room} link={link} code={code} me={me.name} />}</motion.aside>}</AnimatePresence>
      {snap && <Snap snap={snap} close={() => { URL.revokeObjectURL(snap.url); setSnap(null); }} share={async (c) => { const d = small(await fromFile(snap.blob), 900, 0.6); room.send({ t: "img", d, c }); setPics((l) => [...l, { k: Date.now(), f: room.id, d, c }]); }} />}
    </div>
  );
}
const Shell = ({ leave, children }: { leave: () => void; children: React.ReactNode }) => <div className="room"><main className="stage"><button className="link" onClick={leave}>Leave</button>{children}</main></div>;
function moodOf(s: State, id: string): Mood {
  const g = s.g; if (!s.game || !g) return "smile"; if (g.over) return g.best.includes(id) ? "grin" : "smile";
  if (g.show && g.gain) return g.gain[id] ? "grin" : g.m === "wyr" || g.m === "likely" ? "smile" : "oops"; if (g.win && g.duo) return g.duo[g.win - 1] === id ? "grin" : g.duo.includes(id) ? "oops" : "smile";
  if (g.ans) return g.ans[id] === undefined ? "think" : "smile"; if (g.duo && g.turn !== undefined) return g.duo[g.turn] === id ? "think" : "smile"; return "smile";
}
function Decor({ decor, sky }: { decor: string[]; sky: string }) {
  const has = (d: string) => decor.includes(d);
  return <svg className="decor" viewBox="0 0 1000 300" aria-hidden="true"><rect x="-1000" y="232" width="3000" height="80" fill="var(--floor)" /><g transform="translate(430 34)"><rect width="140" height="112" rx="10" fill="#FDFDFB" /><rect x="9" y="9" width="122" height="94" rx="4" fill={sky} /><circle cx="96" cy="38" r="14" fill="#F8EBC2" /><path d="M9 84c26-22 46-8 62-18s40 0 60-8v45H9z" fill="#93BFA3" opacity=".7" /><path d="M70 9v94M9 56h122" stroke="#FDFDFB" strokeWidth="6" /></g>
    {has("lights") && <g><path d="M-200 14C0 70 160 10 300 40s240 24 400-4 240 40 500-10" fill="none" stroke="#33474F" strokeWidth="2" opacity=".5" />{Array.from({ length: 22 }, (_, i) => <circle key={i} className="bulb" style={{ animationDelay: `${(i % 5) * 0.7}s` }} cx={-60 + i * 52} cy={34 + Math.sin(i * 1.1) * 9} r="6" fill={["#F3E6BF", "#EFD3CF", "#C9DCE6"][i % 3]} />)}</g>}
    {has("plant") && <g transform="translate(330 150)"><path d="M30 62C4 40 2 14 10 0c14 10 22 30 20 62zm0 0C34 26 48 8 66 4c2 20-12 44-36 58zm0 0C16 50-6 48-16 54c8 14 26 18 46 8z" fill="#6FA585" /><path d="M8 60h46l-6 36H14z" fill="#CF9A83" /></g>}
    {has("lamp") && <g transform="translate(630 96)"><path d="M10 0h50l16 44H-6z" fill="#F3E6BF" /><path d="M35 44v104M12 150h46" stroke="#33474F" strokeWidth="5" strokeLinecap="round" /><path d="M-6 44h82l60 104H-66z" fill="#F8EBC2" opacity=".25" /></g>}
    {has("rug") && <ellipse cx="500" cy="270" rx="330" ry="24" fill="#FDFDFB" opacity=".55" />}
    {has("cat") && <g transform="translate(722 196)"><path d="M10 52c-8-30 6-42 26-42s38 14 34 42z" fill="#6B7F88" /><path d="M0 22 4 2l12 10h10L38 2l4 20c0 14-10 20-21 20S0 36 0 22z" fill="#7D929B" /><path d="M12 22q4 4 8 0M24 22q4 4 8 0" stroke="#26363D" strokeWidth="2.500" fill="none" strokeLinecap="round" /><path className="tail" d="M70 50c24 0 22-24 10-26" stroke="#6B7F88" strokeWidth="9" fill="none" strokeLinecap="round" /></g>}</svg>;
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
  const s = room.state!, n = room.on.length, [cat, setCat] = useState<Cat>("Quick play"), [mix, setMix] = useState(""), [night, setNight] = useState(false);
  const play = (g: string) => { twang(294); room.act({ k: "game", g }); }, can = GAMES.filter((g) => n >= g.min && n <= g.max && !["wheel", "lane"].includes(g.id));
  const surprise = () => { if (mix) return; let i = 0; const t = setInterval(() => { const g = can[Math.floor(Math.random() * can.length)]; setMix(g.name); twang(200 + i * 14); if (++i > 14) { clearInterval(t); setTimeout(() => { setMix(""); play(g.id); }, 600); } }, 90); };
  if (night) return <NightSetup room={room} close={() => setNight(false)} />;
  return <section className="lobby">{s.night && !s.night.done && <p className="note">Game Night is paused. <button className="btn small" onClick={() => room.act({ k: "nightgo" })}>Carry on</button> <button className="link" onClick={() => room.act({ k: "nightend" })}>Call it off</button></p>}
    <div className="row wrap"><h1>What are we doing?</h1><div className="seg" role="radiogroup" aria-label="Questions for">{(["friends", "couples"] as Pack[]).map((p) => <button key={p} role="radio" aria-checked={s.pack === p} onClick={() => room.act({ k: "room", pack: p })}>{p === "friends" ? "Friends" : "Couple"}</button>)}</div></div>
    <div className="big2"><button className="surprise" disabled={n < 2} onClick={surprise}><b>{mix || "Surprise me"}</b><span>{mix ? "Shuffling" : "Let the room choose"}</span></button><button className="shoot" onClick={() => room.act({ k: "game", g: "photo" })}><Icon n="photo" /><b>Group photo</b><span>One picture, every city</span></button><button className="nightgo" disabled={n < 2} onClick={() => setNight(true)}><b>Game Night</b><span>Three to five games, one winner</span></button></div>
    <div className="cats" role="tablist">{CATS.map((c) => <button key={c} role="tab" aria-selected={cat === c} onClick={() => setCat(c)}>{c}</button>)}</div>
    <motion.div className="cards" key={cat} initial="h" animate="s" variants={{ s: { transition: { staggerChildren: 0.05 } } }}>{GAMES.filter((g) => g.cat === cat).map((g) => { const ok = n >= g.min && n <= g.max; return <motion.button key={g.id} variants={{ h: { y: 14, opacity: 0 }, s: { y: 0, opacity: 1 } }} whileHover={ok ? { y: -4, rotate: -0.6 } : undefined} whileTap={{ scale: 0.97 }} disabled={!ok} className={"c-" + CATS.indexOf(g.cat)} onClick={() => play(g.id)}><b>{g.name}</b><span>{g.line}</span><small>{ok ? "Play" : n < g.min ? `Needs ${g.min} people` : `Only for ${g.max}`}</small></motion.button>; })}</motion.div>
    {Object.keys(s.pts).length > 0 && <div className="tonight"><h2>Tonight so far</h2><Score room={room} sc={s.pts} /><button className="link" onClick={() => room.act({ k: "zero" })}>Start the scores again</button></div>}
    <details><summary>Invite more people</summary><Share link={link} name={s.p.find((p) => p.id === room.id)?.name ?? "Someone"} /></details></section>;
}
function ChatBox({ room, pics }: { room: Room; pics: Pic[] }) {
  const s = room.state!, [t, setT] = useState(""), end = useRef<HTMLLIElement>(null); useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [s.chat.length, pics.length]);
  return <><h2>Chat</h2><ul className="chat" aria-live="polite">{!s.chat.length && !pics.length && <li className="empty">Nobody's said anything. Be the brave one.</li>}{s.chat.map((c) => <li key={c.id} className={c.f === room.id ? "mine" : ""}><small>{c.f === room.id ? "You" : room.nameOf(c.f)}</small>{c.t}</li>)}{pics.map((p) => <li key={p.k} className={p.f === room.id ? "mine" : ""}><small>{p.f === room.id ? "You" : room.nameOf(p.f)}</small><img src={p.d} alt={p.c || "Shared picture"} />{p.c}<button className="link" onClick={async (e) => { const b = e.currentTarget; await savePhoto(await (await fetch(p.d)).blob(), "Game nights", p.c); b.textContent = "Saved"; }}>Save</button></li>)}<li ref={end} /></ul>
    <form className="say" onSubmit={(e) => { e.preventDefault(); if (!t.trim()) return; room.act({ k: "chat", t: t.trim() }); track("chat"); setT(""); }}><input value={t} maxLength={300} onChange={(e) => setT(e.target.value)} placeholder="Say something" aria-label="Message" autoComplete="off" enterKeyHint="send" /><button className="btn">Send</button></form></>;
}
function Settings({ room, link, code, me }: { room: Room; link: string; code: string; me: string }) {
  const s = room.state!, [name, setName] = useState(s.name), tog = (d: string) => room.act({ k: "room", decor: s.decor.includes(d) ? s.decor.filter((x) => x !== d) : [...s.decor, d] });
  return <><h2>Your room</h2><form className="say" onSubmit={(e) => { e.preventDefault(); if (name.trim()) room.act({ k: "room", name: name.trim() }); }}><input value={name} maxLength={28} onChange={(e) => setName(e.target.value)} aria-label="Room name" /><button className="btn">Rename</button></form>
    <PetBox room={room} /><OwnQuestions room={room} />
    <h3>Walls</h3><div className="swatches">{Object.entries(THEMES).map(([k, t]) => <button key={k} aria-pressed={s.theme === k} style={{ background: `linear-gradient(${t.wall} 65%, ${t.floor} 65%)` }} onClick={() => room.act({ k: "room", theme: k })}><span>{t.name}</span></button>)}</div>
    <h3>Things in it</h3><div className="chips">{Object.entries(DECOR).map(([k, t]) => <button key={k} aria-pressed={s.decor.includes(k)} onClick={() => tog(k)}>{t}</button>)}</div>
    <h3>Invite</h3><Share link={link} name={me} /><p className="code">Room code <b>{code}</b></p><FriendInvites code={code} room={s.name} />
    {room.role === "host" && s.p.some((p) => p.id !== room.id && !room.on.includes(p.id)) && <><h3>Stepped away</h3><ul className="rows">{s.p.filter((p) => p.id !== room.id && !room.on.includes(p.id)).map((p) => <li key={p.id}><span>{p.name}</span><button className="btn small quiet" onClick={() => room.act({ k: "drop", id: p.id })}>Remove</button></li>)}</ul></>}</>;
}
function Snap({ snap, close, share }: { snap: { blob: Blob; url: string }; close: () => void; share: (c: string) => Promise<void> }) {
  const [c, setC] = useState(""), [did, setDid] = useState<string[]>([]), dlg = useRef<HTMLDialogElement>(null); useEffect(() => { dlg.current?.showModal(); }, []);
  return <dialog ref={dlg} className="snap" onClose={close}><h2>Got it.</h2><img src={snap.url} alt="Your capture" /><label className="field">Caption<input value={c} maxLength={140} onChange={(e) => setC(e.target.value)} /></label><div className="foot"><button className="btn" disabled={did.includes("s")} onClick={async () => { await savePhoto(snap.blob, "Game nights", c); setDid((d) => [...d, "s"]); }}>{did.includes("s") ? "Saved to Memories" : "Save to Memories"}</button><button className="btn quiet" disabled={did.includes("r")} onClick={async () => { await share(c); setDid((d) => [...d, "r"]); }}>{did.includes("r") ? "Shared" : "Share with the room"}</button><button className="btn quiet" onClick={() => download(snap.blob)}>Download</button></div><button className="link" onClick={() => dlg.current?.close()}>Close</button></dialog>;
}
