"use client";
import { useEffect, useRef } from "react";
import { newId, type Room, type Stroke } from "@/lib/useRoom";

export const PENS: [string, string][] = [["#33474F", "Charcoal"], ["#CF7F68", "Clay"], ["#E3B64E", "Yellow"], ["#6FA585", "Green"], ["#6E9FC0", "Blue"], ["#FFFFFF", "Eraser"]];
export function Pad({ room, gkey, live, color, width, strokes }: { room: Room; gkey: string; live: boolean; color: string; width: number; strokes: () => Stroke[] }) {
  const cv = useRef<HTMLCanvasElement>(null), cur = useRef<Stroke | null>(null), sent = useRef(0), t = useRef(0);
  const paint = () => {
    const c = cv.current; if (!c) return;
    const s = c.clientWidth, d = Math.min(3, devicePixelRatio || 1);
    if (c.width !== Math.round(s * d)) c.width = c.height = Math.round(s * d);
    const x = c.getContext("2d")!; x.setTransform(c.width, 0, 0, c.width, 0, 0); x.fillStyle = "#fff"; x.fillRect(0, 0, 1, 1); x.lineCap = x.lineJoin = "round";
    for (const k of strokes()) {
      const p = k.p; if (p.length < 2 || p.includes(undefined as any)) continue;
      x.strokeStyle = x.fillStyle = k.c; x.lineWidth = k.w; x.beginPath();
      if (p.length < 4) { x.arc(p[0], p[1], k.w / 2, 0, 7); x.fill(); continue; }
      x.moveTo(p[0], p[1]);
      for (let i = 2; i < p.length - 2; i += 2) x.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2);
      x.lineTo(p[p.length - 2], p[p.length - 1]); x.stroke();
    }
  };
  useEffect(paint);
  useEffect(() => { const r = new ResizeObserver(paint); r.observe(cv.current!); return () => r.disconnect(); }, [gkey]); // eslint-disable-line
  const at = (e: { clientX: number; clientY: number }) => { const r = cv.current!.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height].map((v) => Math.round(Math.max(0, Math.min(1, v)) * 1000) / 1000); };
  const flush = (all = false) => { const k = cur.current; if (!k) return; const from = all ? 0 : sent.current; if (k.p.length > from) room.sendInk({ o: "seg", key: gkey, id: k.id, c: k.c, w: k.w, at: from, p: k.p.slice(from) }); sent.current = k.p.length; };
  useEffect(() => { if (!live) cur.current = null; }, [live]);
  return (
    <canvas ref={cv} className={live ? "pad live" : "pad"} role="img" aria-label="Drawing"
      onPointerDown={(e) => { if (!live || !e.isPrimary) return; e.currentTarget.setPointerCapture(e.pointerId); cur.current = { id: newId(), c: color, w: width, p: at(e) }; sent.current = 0; flush(); }}
      onPointerMove={(e) => { const k = cur.current; if (!live || !k || !e.isPrimary) return; for (const c of e.nativeEvent.getCoalescedEvents?.() ?? [e.nativeEvent]) { const [a, b] = at(c), n = k.p.length; if (Math.hypot(a - k.p[n - 2], b - k.p[n - 1]) > 0.004) k.p.push(a, b); } if (Date.now() - t.current > 60) { t.current = Date.now(); flush(); } }}
      onPointerUp={() => { flush(true); cur.current = null; }} onPointerCancel={() => { flush(true); cur.current = null; }} />
  );
}
