"use client";
import { useEffect, useRef, useState } from "react";
import { Tin, TINS } from "@/components/Tin";
import { RoomView } from "@/components/Room";
import { Den, THEMES } from "@/components/Den";
import { Wardrobe } from "@/components/Wardrobe";
import { Floaties, Letters, Typed } from "@/components/Fun";
import "./door.css";
import { sb, useMe } from "@/lib/sb";
import type { Profile } from "@/lib/useRoom";

const ABC = "abcdefghjkmnpqrstuvwxyz23456789";
const makeCode = () => [...crypto.getRandomValues(new Uint8Array(10))].map((b) => ABC[b % ABC.length]).join("");
const clean = (s: string) => (s.split("#").pop() || "").toLowerCase().replace(/[^a-z0-9]/g, "");

/** A real 3D tin you can spin. Falls back to the drawn one where 3D is not available. */
function Can({ tin }: { tin: string }) {
  const cv = useRef<HTMLCanvasElement>(null), can = useRef<{ paint(c: string): void; stop(): void } | null>(null), shown = useRef(tin), [flat, setFlat] = useState(false);
  useEffect(() => {
    let dead = false;
    import("@/lib/stage").then((m) => m.mountSolo(cv.current!, TINS[shown.current].hex)).then((c) => { if (dead) c.stop(); else can.current = c; }).catch(() => setFlat(true));
    return () => { dead = true; can.current?.stop(); can.current = null; };
  }, []);
  useEffect(() => { if (shown.current !== tin) { shown.current = tin; can.current?.paint(TINS[tin].hex); } }, [tin]);
  return flat ? <div className="flatcan"><Tin tin={tin} /></div> : <canvas ref={cv} className="can3d" aria-hidden="true" />;
}

const ROOMS = ["The Usual Idiots", "Couples Corner", "Chaos Headquarters", "The Midnight Club", "Besties HQ"];
type Inv = { id: string; code: string; room: string; sender: { name: string } | null };

export default function Play() {
  const [hash, setHash] = useState<string | null>(null), [me, setMe] = useState<Profile>({ name: "", tin: "mustard" }), [ready, setReady] = useState(false), [code, setCode] = useState(""), [err, setErr] = useState("");
  const [room, setRoom] = useState(""), [theme, setTheme] = useState("morning"), [past, setPast] = useState<{ code: string; name: string }[]>([]), [inv, setInv] = useState<Inv[]>([]), { prof } = useMe();
  useEffect(() => {
    const read = () => { const h = clean(location.hash); setHash(h.length === 10 ? h : ""); }; read(); addEventListener("hashchange", read); setRoom(ROOMS[Math.floor(Math.random() * ROOMS.length)]);
    try { const p = JSON.parse(localStorage.getItem("tt:me") || "null"); if (p?.name) setMe(p); setPast(JSON.parse(localStorage.getItem("tt:rooms") || "[]")); if (p?.name && sessionStorage.getItem("tt:in") === clean(location.hash)) setReady(true); } catch {}
    return () => removeEventListener("hashchange", read);
  }, []);
  useEffect(() => { if (!prof) return; setMe((m) => ({ ...m, name: prof.name, tin: prof.tin })); sb.from("room_invites").select("id,code,room,sender:profiles!room_invites_sender_fkey(name)").eq("recipient", prof.id).order("created_at", { ascending: false }).limit(5).then(({ data }) => setInv((data as any) ?? [])); }, [prof]);
  const booth = typeof window !== "undefined" && sessionStorage.getItem("tt:want") === "photo" && !hash;
  if (hash === null) return <main className="door" />;
  if (ready && hash) return <RoomView key={hash} code={hash} me={me} leave={() => { sessionStorage.removeItem("tt:in"); location.href = "/play"; }} />;
  const enter = (to: string | null) => {
    const name = me.name.trim().slice(0, 16); if (!name) { setErr("Type a name so they know it's you."); scrollTo({ top: 0, behavior: "smooth" }); return; }
    const c = to ?? makeCode(); if (c.length !== 10) { setErr("Room codes have 10 letters and numbers. Check it and try again."); return; }
    if (!to) localStorage.setItem("tt:host:" + c, JSON.stringify({ name: room.trim().slice(0, 28) || ROOMS[0], theme }));
    const p = { name, tin: me.tin, wear: me.wear ?? "" }; localStorage.setItem("tt:me", JSON.stringify(p)); sessionStorage.setItem("tt:in", c); history.replaceState(null, "", "#" + c); setHash(c); setMe(p); setReady(true); scrollTo(0, 0);
  };
  return <main className={"door page" + (hash ? " joining" : "")}>
    <Floaties bits={[{ id: "cloud", x: "4%", y: "11%", w: 130, d: 1.2, phone: true, c: "dc1" }, { id: "cloud", x: "82%", y: "6%", w: 90, d: 0.7 }, { id: "fly", x: "93%", y: "34%", w: 56, d: 1.4 }, { id: "flower", x: "1%", y: "88%", w: 74, d: 0.5 }]} />
    <header className="doorhead">{hash ? <Letters as="h1" text="Someone's on the other end." /> : <><Letters as="h1" text={booth ? "Together Booth" : "Hangout"} />{booth && <p>Say your name and make a room. The booth opens straight away, then you send your person the link.</p>}<p className="typing"><Typed lines={["A little world for just your people.", "Paint the walls. Get a cat.", "The disco ball works, by the way.", "Kettle's on."]} /></p></>}</header>
    {!hash && <section className="frontroom"><div className="roof" aria-hidden="true"><svg viewBox="0 0 800 150" preserveAspectRatio="none"><path d="M0 150 130 14h540l130 136z" fill="#8173B9" stroke="#302B3D" strokeWidth="6" vectorEffect="non-scaling-stroke" /></svg><span>{room || "Your room"}</span></div><div className="scene peek" style={{ "--wall": THEMES[theme].wall, "--floor": THEMES[theme].floor } as React.CSSProperties}><Den theme={theme} decor={["plant", "lamp", "lights", "cat", "rug", "photos", "arcade", "table", "beanbag", "disco"]} /><ul className="shelf"><li><div><Tin tin={me.tin} wear={me.wear} mood="grin" /></div><p><b>{me.name || "You"}</b><small>waiting for everyone</small></p></li></ul></div><i className="lawn" aria-hidden="true" /></section>}
    <section className="who"><div className="canwrap"><Can tin={me.tin} /></div>
      <fieldset><legend className="sr">Tin colour</legend>{Object.entries(TINS).map(([k, t]) => <label key={k} style={{ "--c": t.hex } as React.CSSProperties}><input type="radio" name="tin" checked={me.tin === k} onChange={() => setMe({ ...me, tin: k })} /><span className="sr">{t.label}</span></label>)}</fieldset>
      <Wardrobe wear={me.wear} set={(w) => setMe({ ...me, wear: w })} />
      <label className="field">Your name<input value={me.name} maxLength={16} autoComplete="given-name" onChange={(e) => { setMe({ ...me, name: e.target.value }); setErr(""); }} /></label>{err && <p className="err" role="alert">{err}</p>}
      {hash && <button className="btn wide" onClick={() => enter(hash)}>Join the room</button>}</section>
    {!hash && <section className="make">
      {inv.length > 0 && <div className="card"><h2>Waiting for you</h2><ul className="rows">{inv.map((i) => <li key={i.id}><span><b>{i.room}</b> from {i.sender?.name ?? "a friend"}</span><button className="btn small" onClick={() => { sb.from("room_invites").delete().eq("id", i.id).then(() => {}); enter(i.code); }}>Join</button></li>)}</ul></div>}
      <form className="card" onSubmit={(e) => { e.preventDefault(); enter(null); }}><h2>Make a room</h2><label className="field">Room name<input value={room} maxLength={28} onChange={(e) => setRoom(e.target.value)} /></label><div className="swatches">{Object.entries(THEMES).map(([k, t]) => <button type="button" key={k} aria-pressed={theme === k} style={{ background: `linear-gradient(${t.wall} 65%, ${t.floor} 65%)` }} onClick={() => setTheme(k)}><span>{t.name}</span></button>)}</div><button className="btn wide">Make a room</button></form>
      <form className="card" onSubmit={(e) => { e.preventDefault(); enter(clean(code)); }}><h2>Join a room</h2><label className="field">Room code or link<input value={code} autoCapitalize="none" autoCorrect="off" spellCheck={false} onChange={(e) => { setCode(e.target.value); setErr(""); }} /></label><button className="btn wide quiet">Join the room</button></form>
      {past.length > 0 && <div className="card"><h2>Go back to</h2><ul className="rows">{past.map((r) => <li key={r.code}><span>{r.name}</span><button className="btn small quiet" onClick={() => enter(r.code)}>Open</button></li>)}</ul></div>}</section>}
  </main>;
}
