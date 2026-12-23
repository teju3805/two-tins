"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Net, type Msg } from "./net";
import { newState, reduce, type Action, type Player, type State } from "./engine";

export type Stroke = { id: string; c: string; w: number; p: number[] };
export type Profile = { name: string; tin: string; wear?: string };
export type Role = "host" | "guest";
export const newId = () => Math.random().toString(36).slice(2, 10);
const AWAY = 9500, LOST = 10500, FORGET = 60000, MAX = 10;

/** Which of two people who both think they run the room should keep it: more company first, then the newer claim, then a fixed tie-break. */
const beats = (a: { n: number; term: number; id: string }, b: { n: number; term: number; id: string }) => (a.n !== b.n ? a.n > b.n : a.term !== b.term ? a.term > b.term : a.id < b.id);
/** Reopening an old room: whatever was on the TV waits at the start. */
const asleep = (s: State): State => (s.tv ? { ...s, tv: { ...s.tv, play: false, pos: 0 } } : s);
const keep = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* storage is full, the room still works */ } };

/** Live connection to a room. One person's device runs the rules; everyone else sends moves and receives the result.
    Everyone holds a full copy, so if that person leaves, the next one along takes over. */
export function useRoom(code: string, me: Profile, onExtra: (m: Msg) => void) {
  const [state, setState] = useState<State | null>(null);
  const [role, setRole] = useState<Role | null>(null);
  const [up, setUp] = useState(false);
  const [on, setOn] = useState<string[]>([]);
  const [full, setFull] = useState<"" | "full" | "lock">("");
  const [, bump] = useState(0);
  const st = useRef<State | null>(null), net = useRef<Net | null>(null), roleR = useRef<Role>("guest"), id = useRef(""), onR = useRef<string[]>([]);
  const sid = useRef(newId()), seq = useRef(0), queue = useRef<{ n: number; a: Action }[]>([]), offset = useRef(0);
  const ink = useRef<{ key: string; s: Stroke[] }>({ key: "", s: [] }), gone = useRef(new Set<string>());
  const extra = useRef(onExtra); extra.current = onExtra;
  // The room keeps one clock, even when it changes hands, so countdowns don't jump.
  const clock = () => Date.now() + offset.current;

  const commit = useCallback((s: State) => {
    const n = { ...s, v: s.v + 1 }; st.current = n; setState(n);
    keep("tt:host:" + code, JSON.stringify(n));
    net.current?.send({ t: "st", s: n, on: onR.current, now: clock() });
  }, [code]);
  const act = useCallback((a: Action) => {
    if (roleR.current === "host") { const s = st.current; if (!s) return; const n = reduce(s, a, { by: id.current, now: clock(), on: onR.current }); if (n !== s) commit(n); }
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
    let dead = false, release = () => {}, wake = () => {}, hostSeen = 0, upAt = 0, lead = false, savedAt = 0, began = Date.now(), spare: State | null = null; const seen: Record<string, number> = {}, knocks: Record<string, number> = {}, timers: any[] = [];
    const isHost = () => roleR.current === "host";
    const player = (): Player => ({ id: id.current, ...me, tz: -new Date().getTimezoneOffset() });
    const isArtist = () => st.current?.game === "draw" && st.current.g.artist === id.current;
    const setNow = (l: string[]) => { if (l.join() !== onR.current.join()) { onR.current = l; setOn(l); return true; } return false; };
    const count = () => setNow((st.current?.p ?? []).map((p) => p.id).filter((i) => i === id.current || Date.now() - (seen[i] ?? 0) < AWAY));
    const hi = () => net.current?.send({ t: "hi", p: player(), h: isHost(), on: onR.current, v: st.current?.v ?? 0, tm: st.current?.term ?? 0, ik: ink.current.key, ic: ink.current.s.length });
    const lock = () => new Promise<boolean>((ok) => { if (!navigator.locks) { ok(true); return; } if (lead) { ok(true); return; } navigator.locks.request("tt:" + code, { ifAvailable: true }, (l) => { if (!l) { ok(false); return; } lead = true; ok(true); return new Promise<void>((r) => { release = r; }); }); });
    const takeOver = (s: State) => {
      roleR.current = "host"; setRole("host"); hostSeen = 0; const mine = queue.current.map((q) => q.a); queue.current = []; void lock();
      const p = s.p.some((x) => x.id === id.current) ? s.p.map((x) => (x.id === id.current ? player() : x)) : [...s.p, player()].slice(-MAX);
      st.current = { ...s, p }; count(); commit(mine.reduce((x, a) => reduce(x, a, { by: id.current, now: clock(), on: onR.current }), { ...st.current, host: id.current, term: (s.term ?? 1) + 1 } as State)); hi();
    };
    const stepDown = () => { roleR.current = "guest"; setRole("guest"); hostSeen = Date.now(); sid.current = newId(); seq.current = 0; queue.current = []; };
    const onMsg = (m: Msg) => {
      const s = st.current; if (m.t === "bye") seen[m.f] = 0; else seen[m.f] = Date.now();
      if (isHost()) {
        if (!s) return;
        if (m.t === "st" || (m.t === "hi" && m.h)) {
          // Two people think they're running it. They both reach the same answer about who carries on.
          const theirs = { n: m.on.length, term: m.t === "st" ? m.s.term ?? 1 : m.tm ?? 1, id: m.f }, mine = { n: onR.current.length, term: s.term ?? 1, id: id.current };
          if (beats(theirs, mine)) { stepDown(); st.current = { ...s, v: 0, term: 0 }; hi(); } else { if (theirs.term >= mine.term) commit({ ...s, term: theirs.term + 1 }); else hi(); return; }
        } else {
          let seat = s.p.find((p) => p.id === m.f);
          if (m.t === "hi") {
            const p = m.p as Player, fresh = !seat || !onR.current.includes(m.f);
            if (!seat && s.locked && !s.allow.includes(m.f)) { net.current?.send({ t: "no", to: m.f, why: "lock" }); if (Date.now() - (knocks[m.f] ?? 0) > 20000) { knocks[m.f] = Date.now(); const k = { t: "knock", who: m.f, name: String(p.name).slice(0, 16) }; net.current?.send(k); extra.current({ ...k, f: id.current, i: "" }); } return; }
            if (!seat && s.p.length >= MAX) { net.current?.send({ t: "no", to: m.f }); return; }
            if (!seat) { st.current = { ...s, p: [...s.p, p] }; count(); commit(st.current); }
            else if (seat.name !== p.name || seat.tin !== p.tin || seat.wear !== p.wear || seat.tz !== p.tz) commit({ ...s, p: s.p.map((x) => (x.id === p.id ? p : x)) });
            else { count(); if (m.v !== s.v) net.current?.send({ t: "st", s, on: onR.current, now: clock() }); }
            if (fresh) hi(); seat = p;
          }
          if (!seat) return; count();
          if (m.t === "act") {
            const old = s.acks[m.f], start = old?.sid === m.sid ? old.n : 0; let n = s, ack = start;
            for (const x of m.q) if (x.n === ack + 1) { n = reduce(n, x.a, { by: m.f, now: clock(), on: onR.current }); ack++; }
            if (ack !== start || old?.sid !== m.sid) commit({ ...n, acks: { ...n.acks, [m.f]: { sid: m.sid, n: ack } } }); else net.current?.send({ t: "st", s, on: onR.current, now: clock() });
          }
          if (m.t === "bye") { count(); hi(); }
        }
      }
      if (!isHost()) {
        const s = st.current;
        if (m.t === "no" && m.to === id.current) { setFull(m.why === "lock" ? "lock" : "full"); return; }
        if (m.t === "st") {
          const n = m.s as State, term = n.term ?? 1, had = s?.term ?? 0; if (s && term < had) return;
          if (!n.p.some((p) => p.id === id.current)) { if (!s || term > had) hi(); return; }
          setFull(""); hostSeen = Date.now(); offset.current = m.now - Date.now(); setNow(m.on);
          const k = n.acks[id.current]; if (k?.sid === sid.current) queue.current = queue.current.filter((x) => x.n > k.n);
          if (!s || term > had || n.v > s.v) { st.current = n; setState(n); if (Date.now() - savedAt > 4000) { savedAt = Date.now(); keep("tt:host:" + code, JSON.stringify(n)); } } return;
        }
        if (m.t === "hi" && m.h && (m.tm ?? 1) >= (s?.term ?? 0)) { hostSeen = Date.now(); if (!s || m.v > s.v || m.tm > (s.term ?? 0) || !m.on.includes(id.current)) hi(); if (s) setNow(m.on); }
        if (m.t === "bye" && s && m.f === s.host) hostSeen = Date.now() - LOST + 1800;
        if (!s) return;
      }
      if (m.t === "ink" && !isArtist()) applyInk(m);
      if (["pop", "pic", "img", "peek", "gcall", "gjoin", "gcam", "gshoot", "wb", "knock", "vc", "vs"].includes(m.t)) extra.current(m);
      if (m.t === "hi" && isArtist() && ink.current.key === st.current!.g.key && ink.current.s.length && (m.ik !== ink.current.key || m.ic !== ink.current.s.length)) net.current?.send({ t: "ink", o: "all", key: ink.current.key, s: ink.current.s });
    };
    (async () => {
      // One tab per browser looks after a room. Opening it again in the same browser joins as another player.
      const mine = localStorage.getItem("tt:host:" + code); let got = !mine;
      if (mine) for (let i = 0; i < 3 && !got && !dead; i++) { got = await lock(); if (!got) await new Promise((r) => setTimeout(r, 250)); }
      if (dead) { release(); return; }
      const old = mine && got ? JSON.parse(mine) : null, saved: State | null = old?.v ? { ...newState({ id: "", name: "", tin: "mustard", tz: 0 }, old.name, old.theme), ...old, host: old.host || old.p[0].id, term: old.term ?? 1 } : null;
      id.current = sessionStorage.getItem("tt:guest:" + code) || (got && localStorage.getItem("tt:seat:" + code)) || (old && !old.host && old.p?.[0]?.id) || newId();
      try { sessionStorage.setItem("tt:guest:" + code, id.current); if (got) localStorage.setItem("tt:seat:" + code, id.current); ink.current = JSON.parse(sessionStorage.getItem("tt:ink") || ""); } catch {}
      if (old && !saved) { roleR.current = "host"; const s = newState(player(), old.name, old.theme); st.current = s; setState(s); keep("tt:host:" + code, JSON.stringify(s)); setNow([id.current]); }
      else { roleR.current = "guest"; spare = saved; }
      setRole(roleR.current);
      net.current = new Net(code, id.current, onMsg, (u) => { setUp(u); if (u && !upAt) upAt = Date.now(); if (!u) upAt = 0; if (u) hi(); });
      await net.current.start();
      timers.push(setInterval(hi, 3000), setInterval(() => {
        if (queue.current.length) net.current?.send({ t: "act", sid: sid.current, q: queue.current });
        if (!isHost()) {
          const s = st.current; if (!upAt) { if (!s && spare && Date.now() - began > 8000) takeOver(asleep(spare)); return; }
          // Coming back to a room nobody else is in: carry on from the copy we kept.
          if (!s) { if (spare && Date.now() - upAt > 2600 && !hostSeen) takeOver(asleep(spare)); return; }
          const idle = Date.now() - Math.max(hostSeen, upAt); if (idle < LOST) return;
          const next = s.p.map((p) => p.id).filter((i) => i !== s.host && (i === id.current || Date.now() - (seen[i] ?? 0) < AWAY)); setNow(next);
          const turn = next.indexOf(id.current); if (turn >= 0 && idle > LOST + turn * 2600) takeOver(s); return;
        }
        const changed = count(); let s = st.current!;
        if (s.game) s = reduce(s, { k: "tick" }, { by: id.current, now: clock(), on: onR.current });
        const lost = s.p.filter((p) => p.id !== id.current && Date.now() - (seen[p.id] ?? (seen[p.id] = Date.now() - AWAY)) > FORGET); if (lost.length && (!s.game || s.g.over)) s = { ...s, p: s.p.filter((p) => !lost.includes(p)) };
        if (s !== st.current) commit(s); else if (changed) hi();
      }, 1000));
      wake = () => { if (!document.hidden) hi(); }; document.addEventListener("visibilitychange", wake);
    })();
    const bye = () => { if (st.current) keep("tt:host:" + code, JSON.stringify(st.current)); net.current?.send({ t: "bye" }); }; addEventListener("pagehide", bye);
    return () => { dead = true; timers.forEach(clearInterval); bye(); release(); removeEventListener("pagehide", bye); document.removeEventListener("visibilitychange", wake); const n = net.current; setTimeout(() => n?.stop(), 150); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);
  return { state, role, id: id.current, up, on, full, act, send, ink, sendInk, now: () => Date.now() + offset.current, nameOf: (i: string) => state?.p.find((p) => p.id === i)?.name ?? "Someone" };
}
export type Room = ReturnType<typeof useRoom>;
