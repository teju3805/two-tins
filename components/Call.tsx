"use client";
import { memo, useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Call, EMPTY, MAX_CALL, type CallView } from "@/lib/call";
import { duck } from "@/lib/juke";
import type { Msg } from "@/lib/net";
import type { Room } from "@/lib/useRoom";
import { TvIcon } from "./Tv";
import { Tin, TINS } from "./Tin";
import { twang } from "./Thread";

/** The room's call. `hear` takes the room's messages, everything else is for the buttons. */
export function useCall(room: React.RefObject<Room | null>) {
  const [v, setV] = useState<CallView>(EMPTY), call = useRef<Call | null>(null);
  useEffect(() => { const c = new Call(() => room.current?.id ?? "", (id) => !!room.current?.state?.p.some((p) => p.id === id) && id !== room.current?.id, (m) => room.current?.send(m), setV); call.current = c; const bye = () => c.leave(); addEventListener("pagehide", bye); return () => { removeEventListener("pagehide", bye); c.stop(); duck(false); }; }, []); // eslint-disable-line
  const others = v.faces.length; useEffect(() => { if (v.on) twang(others ? 440 : 330); }, [v.on, others]);
  const loud = v.talking.some((i) => i !== room.current?.id); useEffect(() => { if (loud) { duck(true); return; } const t = setTimeout(() => duck(false), 900); return () => clearTimeout(t); }, [loud]);
  return { v, call, hear: useCallback((m: Msg) => call.current?.hear(m), []) };
}
export type CallKit = ReturnType<typeof useCall>;

const Eye = memo(function Eye({ s, flip, label }: { s: MediaStream; flip?: boolean; label: string }) { const r = useRef<HTMLVideoElement>(null); useEffect(() => { if (r.current) { r.current.srcObject = s; void r.current.play().catch(() => {}); } }, [s]); return <video ref={r} autoPlay playsInline muted aria-label={label} className={flip ? "flip" : ""} />; });
const Ear = memo(function Ear({ s, blocked }: { s: MediaStream; blocked: () => void }) { const r = useRef<HTMLAudioElement>(null); useEffect(() => { if (r.current) { r.current.srcObject = s; r.current.play().catch((e) => { if (e?.name === "NotAllowedError") blocked(); }); } }, [s, blocked]); return <audio ref={r} data-call autoPlay />; });
const ICON = {
  mic: "M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM6 11a6 6 0 0 0 12 0M12 17v4", cam: "M4 7h10a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1zM15 11l6-3v8l-6-3", end: "M3 14c5-5 13-5 18 0l-2.500 3-4-1.500V13c-2-.6-3-.6-5 0v2.500l-4 1.500z", flip: "M5 9a7 7 0 0 1 13-1M19 4v4h-4M19 15a7 7 0 0 1-13 1M5 20v-4h4",
};
const I = ({ k, off }: { k: keyof typeof ICON; off?: boolean }) => <svg className="ico" viewBox="0 0 24 24" aria-hidden="true"><path d={ICON[k] + (off ? "M4 4l16 16" : "")} /></svg>;

/** Faces and call buttons. It stays at the top of the screen while you play. */
export function CallTray({ room, kit, tv }: { room: Room; kit: CallKit; tv?: () => void }) {
  const { v, call } = kit, s = room.state!, [big, setBig] = useState(""), [ask, setAsk] = useState(false), [touch, setTouch] = useState(false), [blocked, setBlocked] = useState(false), block = useCallback(() => setBlocked(true), []);
  useEffect(() => setTouch(matchMedia("(pointer: coarse)").matches), []); useEffect(() => { if (v.on) setAsk(false); else { setBig(""); setBlocked(false); } }, [v.on]);
  const them = v.others.filter((o) => room.on.includes(o.id)), full = them.length >= MAX_CALL, names = them.map((o) => room.nameOf(o.id)).join(" and ");
  if (!v.on) {
    const extra = tv && <button className="callpill tvp" onClick={tv}><TvIcon />Play a song</button>; if (room.on.length < 2) return extra ? <div className="callask" data-skip="1">{extra}</div> : null;
    return <div className="callask" data-skip="1">{ask || v.busy || v.err ? <motion.div className="callcard" initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}><p>{v.busy ? "Your browser may ask for permission. Say yes to be heard." : "Talk while you play. The call goes straight between your devices, and nothing is recorded."}</p>{v.err && <p className="err" role="alert">{v.err}</p>}
      <div className="foot"><button className="btn" disabled={v.busy || full} onClick={() => call.current?.join(true)}><I k="cam" />Video</button><button className="btn butter" disabled={v.busy || full} onClick={() => call.current?.join(false)}><I k="mic" />Voice only</button>{v.err ? <button className="btn quiet" disabled={v.busy || full} onClick={() => call.current?.join(false, true)}>Just listen</button> : null}<button className="link" disabled={v.busy} onClick={() => { setAsk(false); call.current?.clear(); }}>Not now</button></div></motion.div>
      : <button className={"callpill" + (them.length ? " live" : "")} disabled={full} onClick={() => setAsk(true)}><I k="cam" />{full ? "The call is full" : them.length ? `Join ${names.length > 24 ? `the ${them.length} on the call` : names}` : "Start a call"}</button>}{!(ask || v.busy || v.err) && extra}</div>;
  }
  const tile = (id: string, o: { cam: boolean; mic: boolean; video?: MediaStream; state: string; flip?: boolean }) => { const p = s.p.find((x) => x.id === id), me = id === room.id, name = me ? "You" : p?.name ?? "Someone", talk = v.talking.includes(id), pic = o.cam && o.video && o.state !== "lost";
    return <motion.button layout key={id} className={"face1" + (talk ? " talk" : "") + (big === id ? " big" : "")} style={{ "--c": TINS[p?.tin ?? ""]?.hex ?? "#FFD36E" } as React.CSSProperties} aria-label={`${name}${talk ? ", talking" : ""}${o.mic ? "" : ", muted"}. ${big === id ? "Make smaller" : "Make bigger"}`} onClick={() => setBig(big === id ? "" : id)}>
      {pic ? <Eye s={o.video!} flip={o.flip} label={`Video of ${name}`} /> : <Tin tin={p?.tin ?? "mustard"} wear={p?.wear} mood={o.state === "lost" ? "oops" : talk ? "grin" : "smile"} />}
      <b>{name}</b>{!o.mic && <i className="hush"><I k="mic" off /></i>}{o.state !== "live" && <em>{o.state === "joining" ? "Connecting" : o.state === "weak" ? "Reconnecting" : "Can't connect"}</em>}</motion.button>; };
  const lost = v.faces.filter((f) => f.state === "lost").map((f) => room.nameOf(f.id));
  return <section className="calltray" data-skip="1" aria-label="Call"><div className="faces">{tile(room.id, { cam: v.cam, mic: v.mic, video: v.mine, state: "live", flip: !v.back })}{v.faces.map((f) => tile(f.id, f))}</div>
    {v.faces.map((f) => f.audio && <Ear key={f.id} s={f.audio} blocked={block} />)}
    <div className="callbtns" role="toolbar" aria-label="Call buttons"><button aria-pressed={v.mic} aria-label={v.mic ? "Mute yourself" : "Unmute yourself"} className={v.mic ? "" : "offed"} onClick={() => call.current?.setMic(!v.mic)}><I k="mic" off={!v.mic} /></button><button aria-pressed={v.cam} aria-label={v.cam ? "Turn your camera off" : "Turn your camera on"} className={v.cam ? "" : "offed"} disabled={v.busy} onClick={() => call.current?.setCam(!v.cam)}><I k="cam" off={!v.cam} /></button>{touch && v.cam && <button aria-label="Switch camera" disabled={v.busy} onClick={() => call.current?.setCam(true, !v.back)}><I k="flip" /></button>}{tv && <button aria-label="Play a song on the TV" onClick={tv}><TvIcon /></button>}<button className="hang" aria-label="Leave the call" onClick={() => { call.current?.leave(); twang(196); }}><I k="end" /></button></div>
    <AnimatePresence>{blocked && <motion.button key="b" className="btn small butter" exit={{ opacity: 0 }} onClick={() => { document.querySelectorAll<HTMLAudioElement>("audio[data-call]").forEach((a) => void a.play().catch(() => {})); setBlocked(false); }}>Tap to hear everyone</motion.button>}</AnimatePresence>
    {(v.err || lost.length > 0 || !v.faces.length) && <p className="calln" role="status">{v.err || (lost.length ? `Can't reach ${lost.join(" and ")} directly. If one of you is on mobile data, try Wi-Fi. Still trying.` : them.length ? "Connecting you." : "You're on the call. Waiting for someone to join.")}</p>}
  </section>;
}
/** "Ravi is on a call" along the top, once per call. */
export function CallRing({ room, kit }: { room: Room; kit: CallKit }) {
  const { v, call } = kit, [shut, setShut] = useState(false), them = v.others.filter((o) => room.on.includes(o.id)), any = them.length > 0, was = useRef(false);
  useEffect(() => { if (!any) setShut(false); if (any && !was.current && !v.on) { twang(523); setTimeout(() => twang(659), 170); } was.current = any; }, [any]); // eslint-disable-line
  useEffect(() => { if (v.on) setShut(true); }, [v.on]);
  if (!any || shut || v.on || v.busy || v.err) return null;
  return <motion.div className="ring rung" role="alert" initial={{ y: -80 }} animate={{ y: 0 }}><p><b>{room.nameOf(them[0].id)}</b> is calling the room.</p><button className="btn small" onClick={() => call.current?.join(true)}>Video</button><button className="btn small butter" onClick={() => call.current?.join(false)}>Voice only</button><button className="link" onClick={() => setShut(true)}>Not now</button></motion.div>;
}
