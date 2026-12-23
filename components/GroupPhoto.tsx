"use client";
import { useEffect, useRef, useState } from "react";
import { camera, fromFile, grab, small, toBlob, together } from "@/lib/booth";
import { download, savePhoto, track } from "@/lib/store";
import type { Room } from "@/lib/useRoom";
import { Tin, TINS } from "./Tin";
import { Studio } from "./Studio";
import { ToAlbum } from "./ToAlbum";

/** Everyone counts down together, each device takes its own picture, and the pictures are joined up. */
export function GroupPhoto({ room, g, act, share }: { room: Room; g: { cam: Record<string, string>; shot: number; at: number }; act: (a: any) => void; share?: (b: Blob, c: string) => Promise<void> }) {
  const s = room.state!, [peeks, setPeeks] = useState<Record<string, string>>({}), [art, setArt] = useState<HTMLCanvasElement | null>(null), vid = useRef<HTMLVideoElement>(null), stream = useRef<MediaStream | null>(null), pics = useRef<Record<string, string>>({}), shotR = useRef(g.shot);
  const [cam, setCam] = useState(false), [err, setErr] = useState(""), [left, setLeft] = useState(0), [out, setOut] = useState<{ url: string; blob: Blob } | null>(null), [saved, setSaved] = useState(false), [busy, setBusy] = useState(false);
  const off = () => { stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null; setCam(false); };
  useEffect(() => off, []);
  const turnOn = async () => { setErr(""); try { stream.current = await camera(); setCam(true); requestAnimationFrame(() => { if (vid.current) { vid.current.srcObject = stream.current; void vid.current.play(); } }); act({ k: "cam", v: "on" }); } catch (e: any) { setErr(e.message); } };
  useEffect(() => { const f = (e: Event) => { const m = (e as CustomEvent).detail; if (m.n === shotR.current) pics.current[m.f] = m.d; }; addEventListener("tt:pic", f); return () => removeEventListener("tt:pic", f); }, []);
  useEffect(() => {
    if (!g.shot || g.shot === shotR.current) return; shotR.current = g.shot; pics.current = {}; setOut(null); setSaved(false); let done = false;
    const t = setInterval(() => {
      const ms = g.at - room.now(); setLeft(Math.max(0, Math.ceil(ms / 1000))); if (ms > 0 || done) return; done = true; clearInterval(t);
      if (stream.current && vid.current?.videoWidth) { const d = small(grab(vid.current)); pics.current[room.id] = d; room.send({ t: "pic", n: g.shot, d }); }
      setBusy(true);
      setTimeout(async () => { const list = await Promise.all(s.p.filter((p) => room.on.includes(p.id)).map(async (p) => { let img: HTMLImageElement | undefined; if (pics.current[p.id]) { img = new Image(); img.src = pics.current[p.id]; await img.decode().catch(() => { img = undefined; }); } return { name: p.name, img, tin: TINS[p.tin]?.hex ?? "#FFD36E" }; })); const b = await toBlob(await together(list, s.name), "image/jpeg"); setOut({ blob: b, url: URL.createObjectURL(b) }); setBusy(false); track("group"); }, 2600);
    }, 100);
    return () => clearInterval(t);
  }, [g.shot]); // eslint-disable-line
  // Tiny previews, sent only while your own camera is on.
  useEffect(() => { const f = (e: Event) => { const m = (e as CustomEvent).detail; if (/^data:image\/jpeg;base64,/.test(m.d)) setPeeks((p) => ({ ...p, [m.f]: m.d })); }; addEventListener("tt:peek", f); return () => removeEventListener("tt:peek", f); }, []);
  useEffect(() => { if (!cam || out) return; const t = setInterval(() => { if (vid.current?.videoWidth && !document.hidden) room.send({ t: "peek", d: small(grab(vid.current), 150, 0.5) }); }, 1500); return () => clearInterval(t); }, [cam, out]); // eslint-disable-line
  if (art) return <div className="studio-over"><Studio mode="plain" shots={[art]} name="Decorate it" fresh={false} close={() => setArt(null)} closeText="Back" share={share} /></div>;
  const here = s.p.filter((p) => room.on.includes(p.id));
  return <section className="panel groupshot">
    {out ? <><img className="result" src={out.url} alt={`Group photo with ${here.map((p) => p.name).join(", ")}`} /><div className="foot"><button className="btn" disabled={saved} onClick={async () => { await savePhoto(out.blob, "Photobooth", s.name); setSaved(true); }}>{saved ? "Saved to Memories" : "Save to Memories"}</button><button className="btn quiet" onClick={() => download(out.blob)}>Download</button><button className="btn pink" onClick={async () => setArt(await fromFile(out.blob))}>Decorate it</button><button className="btn quiet" onClick={() => act({ k: "shoot" })}>Retake</button></div><ToAlbum get={async () => out.blob} caption={s.name} /></>
      : <><div className="view"><video ref={vid} playsInline muted hidden={!cam} />{!cam && <p>Your camera is off. Nobody sees you unless you turn it on. When it is on, this room sees a small preview.</p>}{left > 0 && <b className="count" key={left}>{left}</b>}</div>{busy && <p role="status">Putting everyone together.</p>}</>}
    {err && <p className="err" role="alert">{err}</p>}
    {!out && <div className="foot">{cam ? <button className="btn quiet" onClick={() => { off(); act({ k: "cam", v: "tin" }); }}>Turn my camera off</button> : <><button className="btn" onClick={turnOn}>Turn on my camera</button><button className="btn quiet" disabled={g.cam[room.id] === "tin"} onClick={() => act({ k: "cam", v: "tin" })}>Be a tin instead</button></>}</div>}
    <ul className="peeks">{here.map((p) => <li key={p.id} className={g.cam[p.id] ? "ok" : ""}><div>{g.cam[p.id] === "on" && peeks[p.id] && p.id !== room.id ? <img src={peeks[p.id]} alt="" /> : <Tin tin={p.tin} wear={p.wear} mood={g.cam[p.id] ? "grin" : "think"} />}</div><b>{p.name}</b> <small>{g.cam[p.id] === "on" ? "camera ready" : g.cam[p.id] === "tin" ? "as a tin" : "deciding"}</small></li>)}</ul>
    {!out && <button className="btn" disabled={left > 0 || busy || !Object.values(g.cam).includes("on")} onClick={() => act({ k: "shoot" })}>Take the photo</button>}
  </section>;
}
