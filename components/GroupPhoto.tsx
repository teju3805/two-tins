"use client";
import { useEffect, useRef, useState } from "react";
import { baseLook, camera, cameraLent, lendCamera, finish, grab, shared, small, toBlob, together, type Mode } from "@/lib/booth";
import { download, savePhoto, track } from "@/lib/store";
import type { Room } from "@/lib/useRoom";
import { Tin, TINS } from "./Tin";
import { Studio } from "./Studio";
import { ToAlbum } from "./ToAlbum";
import { twang } from "./Thread";

const GAP = 4200, ORDER = ["Smile.", "Now a silly one.", "Look at each other. Roughly.", "Last one, go wild."];
type G = { cam: Record<string, string>; shot: number; at: number; n?: number };
/** Everyone counts down together, each device takes its own picture, and the pictures are joined up into one photo or a strip. */
export function GroupPhoto({ room, g, act, share, invite }: { room: Room; g: G; act: (a: any) => void; share?: (b: Blob, c: string) => Promise<void>; invite?: React.ReactNode }) {
  const s = room.state!, n = g.n ?? 1, vid = useRef<HTMLVideoElement>(null), stream = useRef<MediaStream | null>(null), pics = useRef<Record<string, string>>({}), shotR = useRef(g.shot), roomR = useRef(room); roomR.current = room;
  const [peeks, setPeeks] = useState<Record<string, string>>({}), [art, setArt] = useState(false), [cam, setCam] = useState(false), [err, setErr] = useState(""), [left, setLeft] = useState(0), [pose, setPose] = useState(-1), [flash, setFlash] = useState(0), [out, setOut] = useState<{ url: string; blob: Blob; mode: Mode; shots: HTMLCanvasElement[] } | null>(null), [saved, setSaved] = useState(false), [busy, setBusy] = useState(false);
  const off = () => { stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null; setCam(false); };
  useEffect(() => off, []);
  const turnOn = async () => { setErr(""); try { stream.current = await camera(); if (!cameraLent()) lendCamera(stream.current.getVideoTracks()[0]); setCam(true); act({ k: "cam", v: "on" }); } catch (e: any) { setErr(e.message); } };
  // The video box disappears while a result is showing, so the picture is plugged back in whenever it returns.
  useEffect(() => { if (cam && !out && vid.current && stream.current) { vid.current.srcObject = stream.current; void vid.current.play().catch(() => {}); } }, [cam, out, art]);
  useEffect(() => { const f = (e: Event) => { const m = (e as CustomEvent).detail; if (m.n === shotR.current && /^data:image\/jpeg;base64,/.test(m.d)) pics.current[`${m.i2 ?? 0}:${m.f}`] = m.d; }; addEventListener("tt:pic", f); return () => removeEventListener("tt:pic", f); }, []);
  useEffect(() => {
    if (!g.shot || g.shot === shotR.current) return; shotR.current = g.shot; pics.current = {}; setOut(null); setArt(false); setSaved(false); let next = 0, dead = false, last = -1; const at = g.at, many = n;
    const t = setInterval(() => {
      const ms = at + next * GAP - roomR.current.now(), sec = Math.max(0, Math.ceil(ms / 1000)); if (sec !== last) { last = sec; setLeft(sec); if (sec && sec < 4) twang(220); } setPose(next); if (ms > 0) return;
      const i = next++; last = -1; twang(440); setFlash((f) => f + 1);
      if (stream.current && vid.current?.videoWidth) { const d = small(grab(vid.current), 560, 0.74); pics.current[`${i}:${roomR.current.id}`] = d; roomR.current.send({ t: "pic", n: g.shot, i2: i, d }); }
      if (next < many) return; clearInterval(t); setLeft(0); setPose(-1); setBusy(true);
      setTimeout(async () => {
        if (dead) return; const R = roomR.current, S = R.state!, who = S.p.filter((p) => R.on.includes(p.id) && (g.cam[p.id] || Object.keys(pics.current).some((k) => k.endsWith(":" + p.id))));
        const faces = (i: number) => Promise.all((who.length ? who : S.p.filter((p) => R.on.includes(p.id))).map(async (p) => { let img: HTMLImageElement | undefined; const d = pics.current[`${i}:${p.id}`]; if (d) { img = new Image(); img.src = d; await img.decode().catch(() => { img = undefined; }); } return { name: p.name, img, tin: TINS[p.tin]?.hex ?? "#FFD36E" }; }));
        const strip = many > 1, shots = strip ? await Promise.all(Array.from({ length: many }, async (_, i) => shared(await faces(i)))) : [await together(await faces(0), S.name)], c = strip ? await finish("strip", shots, { ...baseLook("strip"), text: S.name }) : shots[0], b = await toBlob(c, "image/jpeg");
        if (dead) return; setOut({ blob: b, url: URL.createObjectURL(b), mode: strip ? "strip" : "plain", shots }); setBusy(false); track("group");
      }, 2600);
    }, 100);
    return () => { dead = true; clearInterval(t); };
  }, [g.shot]); // eslint-disable-line
  // Tiny previews, sent only while your own camera is on.
  useEffect(() => { const f = (e: Event) => { const m = (e as CustomEvent).detail; if (/^data:image\/jpeg;base64,/.test(m.d)) setPeeks((p) => ({ ...p, [m.f]: m.d })); }; addEventListener("tt:peek", f); return () => removeEventListener("tt:peek", f); }, []);
  useEffect(() => { if (!cam || out) return; const t = setInterval(() => { if (vid.current?.videoWidth && !document.hidden) room.send({ t: "peek", d: small(grab(vid.current), 200, 0.5) }); }, 1200); return () => clearInterval(t); }, [cam, out]); // eslint-disable-line
  const here = s.p.filter((p) => room.on.includes(p.id)), others = here.filter((p) => p.id !== room.id), counting = left > 0 || pose >= 0;
  if (art && out) return <div className="studio-over"><Studio mode={out.mode} shots={out.shots} start={out.mode === "strip" ? { text: s.name } : undefined} name={out.mode === "strip" ? "Your strip" : "Decorate it"} fresh={out.mode === "strip"} close={() => setArt(false)} closeText="Back" share={share} /></div>;
  return <section className="panel groupshot">
    {out ? <><div className={"dry" + (out.mode === "strip" ? " long" : "")}><img className="result" src={out.url} alt={`${out.mode === "strip" ? "Photo strip" : "Group photo"} with ${here.map((p) => p.name).join(", ")}`} /></div><div className="foot"><button className="btn" disabled={saved} onClick={async () => { await savePhoto(out.blob, "Photobooth", s.name); setSaved(true); }}>{saved ? "Saved to Memories" : "Save to Memories"}</button><button className="btn pink" onClick={() => setArt(true)}>Decorate it</button><button className="btn quiet" onClick={() => download(out.blob)}>Download</button><button className="btn quiet" onClick={() => act({ k: "shoot" })}>Retake</button></div><ToAlbum get={async () => out.blob} caption={s.name} /></>
      : <><div className={"mirror of" + Math.min(4, here.length)}><div className="me"><video ref={vid} playsInline muted hidden={!cam} />{!cam && <div className="camoff"><Tin tin={s.p.find((p) => p.id === room.id)?.tin ?? "mustard"} wear={s.p.find((p) => p.id === room.id)?.wear} mood={g.cam[room.id] ? "grin" : "think"} /></div>}<b>You</b></div>
          {others.map((p) => <div key={p.id} className={g.cam[p.id] ? "ok" : ""}>{g.cam[p.id] === "on" && peeks[p.id] ? <img src={peeks[p.id]} alt={`Live preview of ${p.name}`} /> : <div className="camoff"><Tin tin={p.tin} wear={p.wear} mood={g.cam[p.id] ? "grin" : "think"} /></div>}<b>{p.name}</b><small>{g.cam[p.id] === "on" ? "ready" : g.cam[p.id] === "tin" ? "as a tin" : "deciding"}</small></div>)}
          {left > 0 && <strong className="count" key={left + "-" + pose}>{left}</strong>}{flash > 0 && <i className="pflashy" key={flash} />}</div>
        <p className="wait" role="status">{busy ? "Putting everyone together." : counting ? (n > 1 ? `${pose + 1} of ${n}. ${ORDER[pose] ?? ""}` : "Hold that face.") : cam ? "Your camera is on. This room can see you." : "Your camera is off. Nobody sees you unless you turn it on. When it is on, this room sees a small preview."}</p></>}
    {err && <p className="err" role="alert">{err}</p>}
    {!out && <><div className="seg" role="radiogroup" aria-label="What to take">{([[1, "One photo"], [3, "Strip of 3"], [4, "Strip of 4"]] as const).map(([k, t]) => <button key={k} role="radio" aria-checked={n === k} disabled={counting || busy} onClick={() => act({ k: "poses", n: k })}>{t}</button>)}</div>
      <div className="foot">{cam ? <button className="btn quiet" disabled={counting} onClick={() => { off(); act({ k: "cam", v: "tin" }); }}>Turn my camera off</button> : <><button className="btn" onClick={turnOn}>Turn on my camera</button><button className="btn quiet" disabled={g.cam[room.id] === "tin"} onClick={() => act({ k: "cam", v: "tin" })}>Be a tin instead</button></>}
        <button className="btn butter" disabled={counting || busy || !Object.values(g.cam).includes("on")} onClick={() => act({ k: "shoot" })}>{n > 1 ? "Start the strip" : "Take the photo"}</button></div>{!others.length && invite}</>}
  </section>;
}
