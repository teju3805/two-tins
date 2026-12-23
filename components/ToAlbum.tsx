"use client";
import { useEffect, useState } from "react";
import { addToAlbum, myAlbums, oops, useMe, type Shared } from "@/lib/sb";
/** Buttons for sending a picture to any of your shared albums. Shows nothing if you have none. */
export function ToAlbum({ get, caption = "" }: { get: () => Promise<Blob>; caption?: string }) {
  const { prof } = useMe(), [l, setL] = useState<Shared[]>([]), [did, setDid] = useState<string[]>([]), [msg, setMsg] = useState("");
  useEffect(() => { if (prof) myAlbums().then(setL).catch(() => {}); }, [prof]);
  if (!prof || !l.length) return null;
  return <div className="toalbum"><span>Add to a shared album</span><div className="chips">{l.map((a) => <button key={a.id} disabled={did.includes(a.id)} onClick={async () => { setMsg("Sending."); try { await addToAlbum(prof.id, a.id, await get(), caption); setDid((d) => [...d, a.id]); setMsg(`Added to ${a.name}.`); } catch (e) { setMsg(oops(e)); } }}>{a.name}</button>)}</div>{msg && <p role="status">{msg}</p>}</div>;
}
