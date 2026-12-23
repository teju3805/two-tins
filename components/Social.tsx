"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { friends, isOn, sb, useMe, type Friend, type Presence, type Prof } from "@/lib/sb";
import { gameOf } from "@/lib/games";
import { PropArt } from "./Prop";
import { Tin } from "./Tin";
import { twang } from "./Thread";

export type Notice = { id: string; kind: "ask" | "invite" | "album" | "capsule"; text: string; who?: Friend | null; href?: string; at: number };
type S = { session: ReturnType<typeof useMe>["session"]; me: Prof | null; reload: () => void; friends: Friend[] | null; near: Record<string, Presence>; notices: Notice[]; unread: number; read: () => void; refresh: () => Promise<void> };
const Ctx = createContext<S>({ session: undefined, me: null, reload: () => {}, friends: null, near: {}, notices: [], unread: 0, read: () => {}, refresh: async () => {} });
export const useSocial = () => useContext(Ctx);
const seenList = (): string[] => { try { return JSON.parse(localStorage.getItem("tt:read") || "[]"); } catch { return []; } };
const PLACE: [string, string][] = [["/photobooth", "In the photobooth"], ["/arcade", "Browsing the arcade"], ["/memories", "Looking at old photos"], ["/challenges", "Checking the missions"], ["/play", "At the door"]];

/** Friends, who is about, and notifications, shared by every page. Does nothing for guests. */
export function SocialProvider({ children }: { children: ReactNode }) {
  const { session, prof, reload } = useMe(), at = usePathname(), [list, setList] = useState<Friend[] | null>(null), [near, setNear] = useState<Record<string, Presence>>({}), [notices, setNotices] = useState<Notice[]>([]), [seen, setSeen] = useState<string[]>([]), had = useRef<string[] | null>(null);
  useEffect(() => setSeen(seenList()), []);
  const refresh = useCallback(async () => {
    if (!prof) { setList(null); setNear({}); setNotices([]); return; }
    try {
      const l = await friends(prof.id), [p, inv, alb, cap] = await Promise.all([sb.from("presence").select("id,at,doing,code").neq("id", prof.id), sb.from("room_invites").select("id,code,room,sender,created_at").eq("recipient", prof.id), sb.from("album_members").select("album,created_at,albums(name,owner)").eq("member", prof.id), sb.from("time_capsules").select("id,sender,unlock_at").eq("recipient", prof.id).lte("unlock_at", new Date().toISOString())]);
      const by = (id: string) => l.find((f) => f.id === id) ?? null; setList(l); setNear(Object.fromEntries((p.data ?? []).map((x) => [x.id, x])));
      const n: Notice[] = [...l.filter((f) => f.state === "asking").map((f): Notice => ({ id: "f:" + f.id, kind: "ask", who: f, text: `${f.name} (@${f.username}) wants to be friends.`, at: Date.now() })),
        ...(inv.data ?? []).map((i): Notice => ({ id: "i:" + i.id, kind: "invite", who: by(i.sender), text: `${by(i.sender)?.name ?? "A friend"} is in ${i.room}. Come over.`, href: "/play#" + i.code, at: +new Date(i.created_at) })),
        ...(alb.data ?? []).map((a: any): Notice => ({ id: "a:" + a.album, kind: "album", who: by(a.albums?.owner), text: `${by(a.albums?.owner)?.name ?? "A friend"} added you to the album ${a.albums?.name ?? ""}.`, href: "/memories", at: +new Date(a.created_at) })),
        ...(cap.data ?? []).map((c): Notice => ({ id: "c:" + c.id, kind: "capsule", who: by(c.sender), text: c.sender === prof.id ? "A note you wrote to yourself has opened." : `A time capsule from ${by(c.sender)?.name ?? "a friend"} has opened.`, href: "/profile", at: +new Date(c.unlock_at) }))].sort((a, b) => b.at - a.at);
      const ids = n.map((x) => x.id); if (had.current && ids.some((i) => !had.current!.includes(i))) { twang(523); setTimeout(() => twang(659), 120); } had.current = ids; setNotices(n);
    } catch { setList((x) => x ?? []); }
  }, [prof]);
  useEffect(() => { void refresh(); if (!prof) return; const t = setInterval(() => { if (!document.hidden) void refresh(); }, 40_000), f = () => { if (!document.hidden) void refresh(); }; document.addEventListener("visibilitychange", f); return () => { clearInterval(t); document.removeEventListener("visibilitychange", f); }; }, [refresh, prof]);
  // Tell friends you're about, unless you've switched that off.
  useEffect(() => {
    if (!prof) return; const beat = () => { if (document.hidden) return; if (localStorage.getItem("tt:hide")) { void sb.from("presence").delete().eq("id", prof.id).then(() => {}); return; } const d = document.body.dataset, inRoom = !!d.room, doing = inRoom ? (d.game ? `Playing ${gameOf(d.game)?.name ?? "something"}` : "In a room") : PLACE.find(([h]) => at.startsWith(h))?.[1] ?? "Wandering about"; void sb.from("presence").upsert({ id: prof.id, doing: doing.slice(0, 40), code: inRoom && localStorage.getItem("tt:joinable") ? sessionStorage.getItem("tt:in") : null }).then(() => {}); };
    const a = setTimeout(beat, 1500), t = setInterval(beat, 45_000); addEventListener("tt:beat", beat); return () => { clearTimeout(a); clearInterval(t); removeEventListener("tt:beat", beat); };
  }, [prof, at]);
  const read = useCallback(() => { const l = [...new Set([...notices.map((n) => n.id), ...seenList()])].slice(0, 300); localStorage.setItem("tt:read", JSON.stringify(l)); setSeen(l); }, [notices]);
  const v = useMemo(() => ({ session, me: prof, reload: () => void reload(), friends: list, near, notices, unread: notices.filter((n) => !seen.includes(n.id)).length, read, refresh }), [session, prof, reload, list, near, notices, seen, read, refresh]);
  return <Ctx.Provider value={v}>{children}</Ctx.Provider>;
}
export const accept = (f: string, me: string) => sb.from("friends").update({ accepted: true }).eq("requester", f).eq("addressee", me);
export const part = (a: string, b: string) => sb.from("friends").delete().or(`and(requester.eq.${a},addressee.eq.${b}),and(requester.eq.${b},addressee.eq.${a})`);

export function Bell() {
  const { me, session, notices, unread, read, refresh } = useSocial(), [open, setOpen] = useState(false), [fresh, setFresh] = useState<string[]>([]), box = useRef<HTMLDivElement>(null);
  useEffect(() => { if (!open) return; const f = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); }, k = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); }; addEventListener("pointerdown", f); addEventListener("keydown", k); return () => { removeEventListener("pointerdown", f); removeEventListener("keydown", k); }; }, [open]);
  const art = { ask: "tin", invite: "balloons", album: "camera", capsule: "stamp" } as const;
  return <div className="bell" ref={box}><button aria-label={unread ? `Notifications, ${unread} new` : "Notifications"} aria-expanded={open} onClick={() => { if (!open) { setFresh(notices.filter((n) => !seenList().includes(n.id)).map((n) => n.id)); read(); void refresh(); } setOpen(!open); }}><svg className="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 20.500a2.200 2.200 0 0 0 4 0" /></svg>{unread > 0 && <b className="badge">{unread}</b>}</button>
    <AnimatePresence>{open && <motion.div className="notices" role="dialog" aria-label="Notifications" initial={{ y: -14, scale: 0.92, opacity: 0 }} animate={{ y: 0, scale: 1, opacity: 1 }} exit={{ y: -10, opacity: 0 }} transition={{ type: "spring", bounce: 0.35, duration: 0.4 }}><h2>What's new</h2>
      {!me ? <div className="quiet"><PropArt id="cloud" /><p>{session === undefined ? "One moment." : <>Friend requests and room invites land here once you <Link href="/profile" onClick={() => setOpen(false)}>make an account</Link>.</>}</p></div> : notices.length ? <ul>{notices.map((n) => <li key={n.id} className={fresh.includes(n.id) ? "new" : ""}><i>{n.who ? <Tin tin={n.who.tin} wear={n.who.wear} /> : <PropArt id={art[n.kind]} />}</i><div><p>{n.text}</p>{n.kind === "ask" ? <span><button className="btn small" onClick={async () => { await accept(n.who!.id, me.id); void refresh(); }}>Accept</button><button className="link" onClick={async () => { await part(n.who!.id, me.id); void refresh(); }}>No thanks</button></span> : <span><a className="btn small quiet" href={n.href} onClick={() => { if (n.kind === "invite") void sb.from("room_invites").delete().eq("id", n.id.slice(2)).then(() => {}); setOpen(false); }}>{n.kind === "invite" ? "Join" : n.kind === "album" ? "Open the album" : "Read it"}</a></span>}</div></li>)}</ul> : <div className="quiet"><PropArt id="cloud" /><p>All quiet in the universe.</p></div>}</motion.div>}</AnimatePresence></div>;
}
/** A friend's tin with a dot for whether they're about. */
export const Dot = ({ f, p }: { f: Friend; p?: Presence }) => <span className={"dotted" + (isOn(p) ? " lit" : "")}><Tin tin={f.tin} wear={f.wear} mood={isOn(p) ? "grin" : "sleep"} /><i aria-hidden="true" /></span>;
