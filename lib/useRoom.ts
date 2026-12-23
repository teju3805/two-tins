"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Net, type Msg } from "./net";
import { newState, reduce, type Action, type Player, type State } from "./engine";

export type Stroke = { id: string; c: string; w: number; p: number[] };
export type Profile = { name: string; tin: string; wear?: string };
export type Role = "host" | "guest";
export const newId = () => Math.random().toString(36).slice(2, 10);
const AWAY = 9500, FORGET = 60000, MAX = 10;

/** Live connection to a room. Whoever made the room runs the rules; everyone else sends moves and receives the result. */
export function useRoom(code: string, me: Profile, onExtra: (m: Msg) => void) {
  const [state, setState] = useState<State | null>(null);
  const [role, setRole] = useState<Role | null>(null);
  const [up, setUp] = useState(false);
  const [on, setOn] = useState<string[]>([]);
  const [full, setFull] = useState(false);
  const [, bump] = useState(0);
  const st = useRef<State | null>(null), net = useRef<Net | null>(null), roleR = useRef<Role>("guest"), id = useRef(""), onR = useRef<string[]>([]);
  const sid = useRef(newId()), seq = useRef(0), queue = useRef<{ n: number; a: Action }[]>([]), offset = useRef(0);
  const ink = useRef<{ key: string; s: Stroke[] }>({ key: "", s: [] }), gone = useRef(new Set<string>());
  const extra = useRef(onExtra); extra.current = onExtra;

  const commit = useCallback((s: State) => {
    const n = { ...s, v: s.v + 1 }; st.current = n; setState(n);
    localStorage.setItem("tt:host:" + code, JSON.stringify(n));
    net.current?.send({ t: "st", s: n, on: onR.current, now: Date.now() });
  }, [code]);
  const act = useCallback((a: Action) => {
    if (roleR.current === "host") { const s = st.current; if (!s) return; const n = reduce(s, a, { by: id.current, now: Date.now(), on: onR.current }); if (n !== s) commit(n); }
    else { queue.current.push({ n: ++seq.current, a }); net.current?.send({ t: "act", sid: sid.current, q: queue.current }); }
  }, [commit]);

  const applyInk = (m: any) => {
    if (m.key !== ink.current.key) { ink.current = { key: m.key, s: [] }; gone.current.clear(); }
    const s = ink.current.s;
    if (m.o === "seg" && !gone.current.has(m.id)) { let k = s.find((x) => x.id === m.id); if (!k) s.push((k = { id: m.id, c: m.c, w: m.w, p: [] })); m.p.forEach((v: number, i: number) => { k!.p[m.at + i] = v; }); }
    if (m.o === "undo") { gone.current.add(m.id); ink.current.s = s.filter((x) => x.id !== m.id); }
    if (m.o === "clear") { s.forEach((x) => gone.current.add(x.id)); ink.current.s = []; }
    if (m.o === "all") ink.current.s = m.s;
    bump((v) => v + 1);
  };
  /** The artist calls this for every change to the drawing. */
  const sendInk = useCallback((m: any) => { applyInk(m); try { sessionStorage.setItem("tt:ink", JSON.stringify(ink.current)); } catch {} net.current?.send({ t: "ink", ...m }); }, []);
  const send = useCallback((m: { t: string; [k: string]: any }) => net.current?.send(m), []);

  useEffect(() => {
    let dead = false, release = () => {}, wake = () => {}, hostSeen = 0; const seen: Record<string, number> = {}, timers: any[] = [];
    const isHost = () => roleR.current === "host";
    const player = (): Player => ({ id: id.current, ...me, tz: -new Date().getTimezoneOffset() });
    const isArtist = () => st.current?.game === "draw" && st.current.g.artist === id.current;
    const setNow = (l: string[]) => { if (l.join() !== onR.current.join()) { onR.current = l; setOn(l); return true; } return false; };
    const count = () => setNow((st.current?.p ?? []).map((p) => p.id).filter((i) => i === id.current || Date.now() - (seen[i] ?? 0) < AWAY));
    const hi = () => net.current?.send({ t: "hi", p: player(), h: isHost(), on: onR.current, v: st.current?.v ?? 0, ik: ink.current.key, ic: ink.current.s.length });
    const onMsg = (m: Msg) => {
      const s = st.current;
      if (isHost()) {
        if (!s) return; let seat = s.p.find((p) => p.id === m.f);
        if (m.t === "hi") {
          if (m.h) return; const p = m.p as Player, fresh = !seat || !onR.current.includes(m.f);
          if (!seat && s.p.length >= MAX) { net.current?.send({ t: "no", to: m.f }); return; }
          seen[m.f] = Date.now();
          if (!seat) { st.current = { ...s, p: [...s.p, p] }; count(); commit(st.current); }
          else if (seat.name !== p.name || seat.tin !== p.tin || seat.wear !== p.wear || seat.tz !== p.tz) commit({ ...s, p: s.p.map((x) => (x.id === p.id ? p : x)) });
          else { count(); if (m.v !== s.v) net.current?.send({ t: "st", s, on: onR.current, now: Date.now() }); }
          if (fresh) hi(); seat = p;
        }
        if (!seat) return; seen[m.f] = Date.now(); count();
        if (m.t === "act") {
          const old = s.acks[m.f], start = old?.sid === m.sid ? old.n : 0; let n = s, ack = start;
          for (const x of m.q) if (x.n === ack + 1) { n = reduce(n, x.a, { by: m.f, now: Date.now(), on: onR.current }); ack++; }
          if (ack !== start || old?.sid !== m.sid) commit({ ...n, acks: { ...n.acks, [m.f]: { sid: m.sid, n: ack } } }); else net.current?.send({ t: "st", s, on: onR.current, now: Date.now() });
        }
        if (m.t === "bye") { seen[m.f] = 0; count(); hi(); }
      } else {
        if (m.t === "no" && m.to === id.current) { setFull(true); return; }
        if (m.t === "st") {
          const n = m.s as State; if (!n.p.some((p) => p.id === id.current)) { if (!s) hi(); return; }
          setFull(false); hostSeen = Date.now(); offset.current = m.now - Date.now(); setNow(m.on);
          const k = n.acks[id.current]; if (k?.sid === sid.current) queue.current = queue.current.filter((x) => x.n > k.n);
          if (!s || n.v > s.v) { st.current = n; setState(n); } return;
        }
        if (m.t === "hi" && m.h) { hostSeen = Date.now(); if (!s || m.v > s.v || !m.on.includes(id.current)) hi(); if (s) setNow(m.on); }
        if (m.t === "bye" && s && m.f === s.p[0].id) { hostSeen = 0; setNow([id.current]); }
        if (!s) return;
      }
      if (m.t === "ink" && !isArtist()) applyInk(m);
      if (["pop", "pic", "img", "peek", "gcall", "gjoin", "gcam", "gshoot"].includes(m.t)) extra.current(m);
      if (m.t === "hi" && isArtist() && ink.current.key === st.current!.g.key && ink.current.s.length && (m.ik !== ink.current.key || m.ic !== ink.current.s.length)) net.current?.send({ t: "ink", o: "all", key: ink.current.key, s: ink.current.s });
    };
    (async () => {
      // One tab per browser runs the room. Opening it again in the same browser joins as another player.
      const mine = localStorage.getItem("tt:host:" + code); let host = false;
      if (mine) for (let i = 0; i < 3 && !host && !dead; i++) {
        if (!navigator.locks) { host = true; break; }
        host = await new Promise<boolean>((ok) => { navigator.locks.request("tt:" + code, { ifAvailable: true }, (l) => { if (!l) { ok(false); return; } ok(true); return new Promise<void>((r) => { release = r; }); }); });
        if (!host) await new Promise((r) => setTimeout(r, 250));
      }
      if (dead) { release(); return; }
      roleR.current = host ? "host" : "guest"; setRole(roleR.current);
      try { ink.current = JSON.parse(sessionStorage.getItem("tt:ink") || ""); } catch {}
      if (host) {
        const old = JSON.parse(mine!), saved = old.v ? (old as State) : null; id.current = saved?.p[0].id ?? newId();
        const s = saved ? { ...newState(player(), saved.name, saved.theme), ...saved, v: saved.v + 1, p: [player(), ...saved.p.slice(1)] } : newState(player(), old.name, old.theme);
        st.current = s; setState(s); localStorage.setItem("tt:host:" + code, JSON.stringify(s)); setNow([id.current]);
      } else { id.current = sessionStorage.getItem("tt:guest:" + code) || newId(); sessionStorage.setItem("tt:guest:" + code, id.current); }
      net.current = new Net(code, id.current, onMsg, (u) => { setUp(u); if (u) hi(); });
      await net.current.start();
      timers.push(setInterval(hi, 3000), setInterval(() => {
        if (queue.current.length) net.current?.send({ t: "act", sid: sid.current, q: queue.current });
        if (!isHost()) { if (Date.now() - hostSeen > AWAY && onR.current.length > 1) setNow([id.current]); return; }
        const changed = count(); let s = st.current!;
        if (s.game) s = reduce(s, { k: "tick" }, { by: id.current, now: Date.now(), on: onR.current });
        const lost = s.p.filter((p) => p.id !== id.current && Date.now() - (seen[p.id] ?? (seen[p.id] = Date.now() - AWAY)) > FORGET); if (lost.length && (!s.game || s.g.over)) s = { ...s, p: s.p.filter((p) => !lost.includes(p)) };
        if (s !== st.current) commit(s); else if (changed) hi();
      }, 1000));
      wake = () => { if (!document.hidden) hi(); }; document.addEventListener("visibilitychange", wake);
    })();
    const bye = () => net.current?.send({ t: "bye" }); addEventListener("pagehide", bye);
    return () => { dead = true; timers.forEach(clearInterval); bye(); release(); removeEventListener("pagehide", bye); document.removeEventListener("visibilitychange", wake); const n = net.current; setTimeout(() => n?.stop(), 150); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);
  return { state, role, id: id.current, up, on, full, act, send, ink, sendInk, now: () => Date.now() + offset.current, nameOf: (i: string) => state?.p.find((p) => p.id === i)?.name ?? "Someone" };
}
export type Room = ReturnType<typeof useRoom>;
