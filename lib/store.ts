"use client";
/* Pictures and progress kept in this browser. */
export type Album = "Photobooth" | "Game nights" | "Uploads";
export type Photo = { id: string; at: number; album: Album; caption: string; blob: Blob; fav?: boolean };
const open = () => new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open("two-tins", 1); r.onupgradeneeded = () => r.result.createObjectStore("photos", { keyPath: "id" }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const run = async <T,>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>) => { const db = await open(); return new Promise<T>((ok, no) => { const t = db.transaction("photos", mode), r = f(t.objectStore("photos")); t.oncomplete = () => { db.close(); ok(r.result); }; t.onerror = () => no(t.error); }); };
export const allPhotos = async () => (await run<Photo[]>("readonly", (s) => s.getAll())).sort((a, b) => b.at - a.at);
export const putPhoto = (p: Photo) => run("readwrite", (s) => s.put(p));
export const delPhoto = (id: string) => run("readwrite", (s) => s.delete(id));
export async function savePhoto(blob: Blob, album: Album, caption = "") { await putPhoto({ id: crypto.randomUUID(), at: Date.now(), album, caption, blob }); track("photo"); }
export function download(blob: Blob, name = "two-tins") { const a = document.createElement("a"), u = URL.createObjectURL(blob); a.href = u; a.download = `${name}-${new Date().toISOString().slice(0, 10)}.${blob.type === "image/jpeg" ? "jpg" : "png"}`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 2000); }

export type Ev = "played" | "won" | "photo" | "answered" | "dare" | "chat" | "room" | "trivia" | "night" | "duo" | "group";
/** Finished Game Nights, kept on this device. */
export type PastNight = { id: string; at: number; room: string; games: string[]; rows: { name: string; n: number }[]; win: string };
export const nights = (): PastNight[] => { try { return JSON.parse(localStorage.getItem("tt:nights") || "[]"); } catch { return []; } };
export const saveNight = (n: PastNight) => localStorage.setItem("tt:nights", JSON.stringify([n, ...nights().filter((x) => x.id !== n.id)].slice(0, 20)));
type Stats = { all: Partial<Record<Ev, number>>; day: string; today: Partial<Record<Ev, number>>; streak: number; last: string; wk?: string; week?: Partial<Record<Ev, number>> };
const dayOf = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
/** The Monday this week began on. */
export const weekOf = () => { const d = new Date(); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return dayOf(d); };
const blank = (): Stats => ({ all: {}, day: dayOf(), today: {}, streak: 0, last: "", wk: weekOf(), week: {} });
export function stats(): Stats { try { const s = JSON.parse(localStorage.getItem("tt:stats") || "null") as Stats; if (!s) return blank(); if (s.day !== dayOf()) { s.day = dayOf(); s.today = {}; } if (s.wk !== weekOf()) { s.wk = weekOf(); s.week = {}; } s.week ??= {}; const y = new Date(); y.setDate(y.getDate() - 1); if (s.last !== dayOf() && s.last !== dayOf(y)) s.streak = 0; return s; } catch { return blank(); } }
export function track(e: Ev, n = 1) {
  const s = stats(), before = daily().filter((c) => (s.today[c.e] ?? 0) >= c.n).length; s.all[e] = (s.all[e] ?? 0) + n; s.today[e] = (s.today[e] ?? 0) + n; s.week![e] = (s.week![e] ?? 0) + n;
  const after = daily().filter((c) => (s.today[c.e] ?? 0) >= c.n).length; if (after > before && s.last !== dayOf()) { s.streak++; s.last = dayOf(); }
  localStorage.setItem("tt:stats", JSON.stringify(s)); dispatchEvent(new Event("tt:stats"));
}
const POOL: { t: string; e: Ev; n: number }[] = [{ t: "Finish two games", e: "played", n: 2 }, { t: "Win a game", e: "won", n: 1 }, { t: "Take a picture worth keeping", e: "photo", n: 1 }, { t: "Answer ten questions", e: "answered", n: 10 }, { t: "Do a truth or a dare", e: "dare", n: 1 }, { t: "Send ten messages in a room", e: "chat", n: 10 }, { t: "Finish four games", e: "played", n: 4 }, { t: "Save three pictures", e: "photo", n: 3 }, { t: "Hang out in a room", e: "room", n: 1 }];
/** Three challenges a day, the same ones for everybody. */
export function daily() { const d = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5), out: typeof POOL = []; for (let i = 0; out.length < 3; i++) { const c = POOL[(d * 7 + i * 4 + (i >> 2)) % POOL.length]; if (!out.some((x) => x.e === c.e)) out.push(c); } return out; }
export const BADGES: { t: string; d: string; e: Ev; n: number }[] = [{ t: "First game together", d: "Finish a game", e: "played", n: 1 }, { t: "Chaos champion", d: "Win 10 games", e: "won", n: 10 }, { t: "Trivia master", d: "Win 3 trivia battles", e: "trivia", n: 3 }, { t: "Photo addict", d: "Save 25 pictures", e: "photo", n: 25 }, { t: "Night owl", d: "Finish a game after midnight", e: "night", n: 1 }, { t: "Unbeatable duo", d: "Match in Same Brain 5 times", e: "duo", n: 5 }, { t: "Say cheese", d: "Take a group photo", e: "group", n: 1 }, { t: "100 games played", d: "Finish 100 games", e: "played", n: 100 }];

/** Every game finished on this device, newest first. */
export type Played = { g: string; at: number; won: boolean };
const read = <T,>(k: string, d: T): T => { try { return JSON.parse(localStorage.getItem(k) || "null") ?? d; } catch { return d; } };
export const played = () => read<Played[]>("tt:log", []);
export const logGame = (g: string, won: boolean) => localStorage.setItem("tt:log", JSON.stringify([{ g, won, at: Date.now() }, ...played()].slice(0, 200)));
export const favs = () => read<string[]>("tt:favs", []);
export const toggleFav = (g: string) => { const l = favs(), n = l.includes(g) ? l.filter((x) => x !== g) : [g, ...l]; localStorage.setItem("tt:favs", JSON.stringify(n)); return n; };
export const today = () => dayOf();
export type Me = { name: string; tin: string; wear?: string };
export const whoami = () => read<Me>("tt:me", { name: "", tin: "mustard" });

const WEEK: { t: string; e: Ev; n: number }[] = [{ t: "Finish twelve games", e: "played", n: 12 }, { t: "Take two group photos", e: "group", n: 2 }, { t: "Win five games", e: "won", n: 5 }, { t: "Save ten pictures", e: "photo", n: 10 }, { t: "Hang out in rooms four times", e: "room", n: 4 }, { t: "Answer fifty questions", e: "answered", n: 50 }, { t: "Do five truths or dares", e: "dare", n: 5 }];
/** Three bigger missions, the same for everybody, new every Monday. */
export const weekly = () => { const w = Math.floor((new Date(weekOf().split("-").map(Number).join("/")).getTime() / 864e5 + 3) / 7); return [0, 1, 2].map((i) => WEEK[(w * 3 + i) % WEEK.length]); };

/** Buttons: what missions pay out, and what the wardrobe charges. */
export type Got = { k: string; t: string; n: number; at: number };
export const gotten = () => read<Got[]>("tt:got", []);
export const owned = () => read<string[]>("tt:owned", []);
export const purse = () => read<number>("tt:purse", 0);
export const payKey = (t: string, week = false) => `${week ? "w" + weekOf() : dayOf()}:${t}`;
/** Pays out once per mission, and only if it really is finished. */
export function collect(c: { t: string; e: Ev; n: number }, week = false) { const s = stats(), k = payKey(c.t, week), n = week ? 15 : 5; if (((week ? s.week : s.today)?.[c.e] ?? 0) < c.n || gotten().some((g) => g.k === k)) return 0; localStorage.setItem("tt:got", JSON.stringify([{ k, t: c.t, n, at: Date.now() }, ...gotten()].slice(0, 60))); localStorage.setItem("tt:purse", String(purse() + n)); dispatchEvent(new Event("tt:purse")); return n; }
export function buy(id: string, price: number) { if (owned().includes(id) || purse() < price) return false; localStorage.setItem("tt:purse", String(purse() - price)); localStorage.setItem("tt:owned", JSON.stringify([...owned(), id])); dispatchEvent(new Event("tt:purse")); return true; }
