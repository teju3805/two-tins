"use client";
import { createClient, type Session } from "@supabase/supabase-js";
import { useCallback, useEffect, useState } from "react";
import { stats, whoami } from "./store";

// The publishable key is meant to be public. Row level security in the database decides who sees what.
export const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL || "https://hjwrrkhcephdxizwzhes.supabase.co", process.env.NEXT_PUBLIC_SUPABASE_KEY || "sb_publishable_scslNnVOFOW_h3ZzoxGpAA_lxZk_OR5", { realtime: { params: { eventsPerSecond: 40 } } });
export type Prof = { id: string; username: string; name: string; tin: string; bio: string; wear: string; look: string; hidden: boolean; share_stats: boolean };
const PROF = "id,username,name,tin,bio,wear,look,hidden,share_stats";
export type Friend = Prof & { state: "friend" | "asked" | "asking" };

/** Who is signed in. `undefined` means still finding out, `null` means playing as a guest. */
export function useMe() {
  const [session, setSession] = useState<Session | null | undefined>(undefined), [prof, setProf] = useState<Prof | null>(null);
  const load = useCallback(async (s: Session | null) => { if (!s) { setProf(null); return; } const { data } = await sb.from("profiles").select(PROF).eq("id", s.user.id).maybeSingle(); setProf(data); if (data) localStorage.setItem("tt:me", JSON.stringify({ name: data.name, tin: data.tin, wear: data.wear || whoami().wear || "" })); }, []);
  useEffect(() => {
    const cap = setTimeout(() => setSession((s) => (s === undefined ? null : s)), 5000);
    const { data } = sb.auth.onAuthStateChange((_e, s) => { setTimeout(() => { load(s).finally(() => setSession(s)); }, 0); });
    return () => { clearTimeout(cap); data.subscription.unsubscribe(); };
  }, [load]);
  return { session, prof, reload: () => load(session ?? null) };
}
export async function friends(me: string): Promise<Friend[]> {
  const { data, error } = await sb.from("friends").select("requester,addressee,accepted"); if (error) throw error;
  const other = (f: any) => (f.requester === me ? f.addressee : f.requester); if (!data.length) return [];
  const { data: p, error: e2 } = await sb.from("profiles").select(PROF).in("id", data.map(other)); if (e2) throw e2;
  return data.flatMap((f) => { const q = p.find((x) => x.id === other(f)); return q ? [{ ...q, state: f.accepted ? "friend" : f.requester === me ? "asked" : "asking" } as Friend] : []; }).sort((a, b) => a.name.localeCompare(b.name));
}
export async function saveStats(id: string) { await sb.from("user_stats").upsert({ id, data: stats(), updated_at: new Date().toISOString() }); }
export const oops = (e: any): string => { const m = String(e?.message ?? e); return /fetch|network/i.test(m) ? "Can't reach the server. Check your internet and try again." : /Invalid login/i.test(m) ? "That email and password don't match." : /already registered/i.test(m) ? "There's already an account with that email. Sign in instead." : /not confirmed/i.test(m) ? "Open the link in the email we sent you first, then sign in." : /rate limit/i.test(m) ? "Too many tries just now. Wait a few minutes." : /duplicate|unique/i.test(m) ? "That's already taken or already done." : m; };

export type Shared = { id: string; name: string; owner: string };
export const myAlbums = async (): Promise<Shared[]> => (await sb.from("albums").select("id,name,owner").order("created_at", { ascending: false })).data ?? [];
/** Puts a picture in an online album. Only people in that album can open it. */
export async function addToAlbum(me: string, album: string, blob: Blob, caption = "") {
  let b = blob; if (b.size > 1.5e6) { const { fromFile, toBlob } = await import("./booth"); b = await toBlob(await fromFile(b), "image/jpeg"); }
  const path = `${album}/${me}/${crypto.randomUUID()}.${b.type === "image/png" ? "png" : "jpg"}`, u = await sb.storage.from("photos").upload(path, b, { contentType: b.type }); if (u.error) throw u.error;
  const r = await sb.from("photos").insert({ album, path, caption }); if (r.error) throw r.error;
}

export type Presence = { id: string; at: string; doing: string; code: string | null };
export const isOn = (p?: Presence) => !!p && Date.now() - new Date(p.at).getTime() < 110_000;
export const block = async (id: string) => { const { error } = await sb.from("blocks").insert({ blocked: id }); if (error && !/duplicate/.test(error.message)) throw error; };
/** Removes your uploaded files first, then the account and everything attached to it. */
export async function deleteAccount(me: string) {
  const own = await sb.from("albums").select("id").eq("owner", me), ids = (own.data ?? []).map((a) => a.id), q = ids.length ? sb.from("photos").select("path").or(`owner.eq.${me},album.in.(${ids.join(",")})`) : sb.from("photos").select("path").eq("owner", me), { data } = await q;
  if (data?.length) { const r = await sb.storage.from("photos").remove(data.map((d) => d.path)); if (r.error) throw r.error; }
  const caps = await sb.from("time_capsules").select("photo").eq("sender", me).not("photo", "is", null); if (caps.data?.length) await sb.storage.from("capsules").remove(caps.data.map((c) => c.photo as string));
  const { error } = await sb.rpc("delete_my_account"); if (error) throw error; await sb.auth.signOut({ scope: "local" });
}
