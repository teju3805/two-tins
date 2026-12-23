"use client";
import { useEffect, useRef, useState } from "react";
import { camera, grab, small, toBlob, together } from "@/lib/booth";
import { download, savePhoto, track } from "@/lib/store";
import type { Room } from "@/lib/useRoom";
import { TINS } from "./Tin";

/** Everyone counts down together, each device takes its own picture, and the pictures are joined up. */
export function GroupPhoto({ room }: { room: Room }) {
  const s = room.state!, g = s.g, vid = useRef<HTMLVideoElement>(null), stream = useRef<MediaStream | null>(null), pics = useRef<Record<string, string>>({}), shotR = useRef(g.shot);
  const [cam, setCam] = useState(false), [err, setErr] = useState(""), [left, setLeft] = useState(0), [out, setOut] = useState<{ url: string; blob: Blob } | null>(null), [saved, setSaved] = useState(false), [busy, setBusy] = useState(false);
  const off = () => { stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null; setCam(false); };
  useEffect(() => off, []);
  const turnOn = async () => { setErr(""); try { stream.current = await camera(); setCam(true); requestAnimationFrame(() => { if (vid.current) { vid.current.srcObject = stream.current; void vid.current.play(); } }); room.act({ k: "cam", v: "on" }); } catch (e: any) { setErr(e.message); } };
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
  const here = s.p.filter((p) => room.on.includes(p.id));
  return <section className="panel groupshot">
    {out ? <><img className="result" src={out.url} alt={`Group photo with ${here.map((p) => p.name).join(", ")}`} /><div className="foot"><button className="btn" disabled={saved} onClick={async () => { await savePhoto(out.blob, "Photobooth", s.name); setSaved(true); }}>{saved ? "Saved to Memories" : "Save to Memories"}</button><button className="btn quiet" onClick={() => download(out.blob)}>Download</button><button className="btn quiet" onClick={() => room.act({ k: "shoot" })}>Retake</button></div></>
      : <><div className="view"><video ref={vid} playsInline muted hidden={!cam} />{!cam && <p>Your camera is off. Nobody sees you unless you turn it on.</p>}{left > 0 && <b className="count" key={left}>{left}</b>}</div>{busy && <p role="status">Putting everyone together.</p>}</>}
    {err && <p className="err" role="alert">{err}</p>}
    {!out && <div className="foot">{cam ? <button className="btn quiet" onClick={() => { off(); room.act({ k: "cam", v: "tin" }); }}>Turn my camera off</button> : <><button className="btn" onClick={turnOn}>Turn on my camera</button><button className="btn quiet" disabled={g.cam[room.id] === "tin"} onClick={() => room.act({ k: "cam", v: "tin" })}>Be a tin instead</button></>}</div>}
    <ul className="tags">{here.map((p) => <li key={p.id} className={g.cam[p.id] ? "ok" : ""}>{p.name}: {g.cam[p.id] === "on" ? "camera ready" : g.cam[p.id] === "tin" ? "as a tin" : "deciding"}</li>)}</ul>
    {!out && <button className="btn" disabled={left > 0 || busy || !Object.values(g.cam).includes("on")} onClick={() => room.act({ k: "shoot" })}>Take the photo</button>}
  </section>;
}
