import type { MqttClient } from "mqtt";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { sb } from "./sb";

/* Messages travel through Supabase Realtime, with public MQTT relays as a backup. The room code never leaves the two devices:
   it is stretched into a channel name plus an AES key, so the relays only see scrambled bytes.
   We connect to every relay at once and drop duplicates, so one going down doesn't matter. */
const URLS = (process.env.NEXT_PUBLIC_MQTT_URLS || "wss://broker.emqx.io:8084/mqtt,wss://broker.hivemq.com:8884/mqtt").split(",");
const USER = process.env.NEXT_PUBLIC_MQTT_USER, PASS = process.env.NEXT_PUBLIC_MQTT_PASS;

export type Msg = { t: string; f: string; i: string; [k: string]: any };
const rnd = () => crypto.getRandomValues(new Uint32Array(2)).join("").slice(0, 16);

export class Net {
  private clients: MqttClient[] = [];
  private live: RealtimeChannel | null = null;
  private liveUp = false;
  private key!: CryptoKey;
  private topic = "";
  private seen: string[] = [];
  private dead = false;
  constructor(private code: string, private me: string, private onMsg: (m: Msg) => void, private onUp: (up: boolean) => void) {}

  async start() {
    const te = new TextEncoder();
    const base = await crypto.subtle.importKey("raw", te.encode(this.code), "PBKDF2", false, ["deriveBits"]);
    const bits = new Uint8Array(await crypto.subtle.deriveBits(
      { name: "PBKDF2", hash: "SHA-256", salt: te.encode("two-tins-v1"), iterations: 150_000 }, base, 384));
    this.topic = "two-tins/" + [...bits.slice(32)].map((b) => b.toString(16).padStart(2, "0")).join("");
    this.key = await crypto.subtle.importKey("raw", bits.slice(0, 32), "AES-GCM", false, ["encrypt", "decrypt"]);
    if (this.dead) return;
    const up = () => { if (!this.dead) this.onUp(this.liveUp || this.clients.some((c) => c.connected)); };
    this.live = sb.channel(this.topic.replace("/", ":"), { config: { broadcast: { self: false } } })
      .on("broadcast", { event: "m" }, ({ payload }) => { void this.read(Uint8Array.from(atob(payload.d), (c) => c.charCodeAt(0))); })
      .subscribe((st) => { this.liveUp = st === "SUBSCRIBED"; up(); });
    const mqtt = (await import("mqtt")).default;
    if (this.dead) return;
    for (const url of URLS) {
      const c = mqtt.connect(url.trim(), { clientId: "tt" + rnd(), username: USER, password: PASS, reconnectPeriod: 2500, connectTimeout: 9000, keepalive: 30, queueQoSZero: false });
      c.on("connect", () => c.subscribe(this.topic, () => up()));
      c.on("close", up);
      c.on("error", () => {});
      c.on("message", (_t, data) => { void this.read(new Uint8Array(data)); });
      this.clients.push(c);
    }
  }
  private async read(b: Uint8Array<ArrayBuffer>) {
    try {
      const raw = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b.slice(0, 12) }, this.key, b.slice(12));
      const m: Msg = JSON.parse(new TextDecoder().decode(raw));
      if (this.dead || m.f === this.me || this.seen.includes(m.i)) return;
      this.seen.push(m.i); if (this.seen.length > 400) this.seen.splice(0, 200);
      this.onMsg(m);
    } catch { /* not ours */ }
  }
  async send(m: { t: string; [k: string]: any }) {
    if (!this.key) return;
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, this.key,
      new TextEncoder().encode(JSON.stringify({ ...m, f: this.me, i: rnd() }))));
    const out = new Uint8Array(12 + ct.length); out.set(iv); out.set(ct, 12);
    if (this.liveUp) { let d = ""; for (let i = 0; i < out.length; i += 8192) d += String.fromCharCode(...out.subarray(i, i + 8192)); void this.live!.send({ type: "broadcast", event: "m", payload: { d: btoa(d) } }); }
    for (const c of this.clients) if (c.connected) c.publish(this.topic, out as any);
  }
  stop() { this.dead = true; if (this.live) void sb.removeChannel(this.live); this.clients.forEach((c) => c.end(true)); }
}
