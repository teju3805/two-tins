import { borrowCamera, cameraLent, lendCamera } from "./booth";
import type { Msg } from "./net";

/* Voice and video between the people in a room. Sound and picture go straight from device to device and are never recorded.
   The room's own encrypted messages are only used to introduce the devices to each other.
   For each pair, the one with the larger id makes the offers, so the two never talk over each other. */
export const MAX_CAMS = 4, MAX_CALL = 8;
const ICE: RTCIceServer[] = [{ urls: ["stun:stun.l.google.com:19302", "stun:stun.cloudflare.com:3478"] }];
const BEAT = 4000, FORGET = 14000, STALL = 9000;
const FRONT = { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 24, max: 30 } };
const nonce = () => Math.random().toString(36).slice(2, 9);

export type Face = { id: string; mic: boolean; cam: boolean; state: "joining" | "live" | "weak" | "lost"; audio?: MediaStream; video?: MediaStream };
export type CallView = { on: boolean; busy: boolean; mic: boolean; cam: boolean; back: boolean; mine?: MediaStream; faces: Face[]; others: { id: string; cam: boolean }[]; talking: string[]; err: string };
type Peer = Face & { n: string; pc: RTCPeerConnection; lead: boolean; o: number; ice: { o: number; c: RTCIceCandidateInit }[]; out: RTCIceCandidateInit[]; q: Promise<void>; at: number; tries: number; weakAt: number; loud: number };
export const EMPTY: CallView = { on: false, busy: false, mic: false, cam: false, back: false, faces: [], others: [], talking: [], err: "" };

export class Call {
  private peers = new Map<string, Peer>();
  private seen = new Map<string, { n: string; mic: boolean; cam: boolean; at: number }>();
  private n = ""; private on = false; private busy = false; private mic = false; private cam = false; private back = false; private err = "";
  private voice: MediaStreamTrack | null = null; private eye: MediaStreamTrack | null = null; private mine?: MediaStream;
  private ac: AudioContext | null = null; private ear: AnalyserNode | null = null; private loud = 0; private talking: string[] = [];
  private timers: ReturnType<typeof setInterval>[] = []; private beatAt = 0; private wake: WakeLockSentinel | null = null; private dead = false;
  constructor(private me: () => string, private inRoom: (id: string) => boolean, private send: (m: { t: string; [k: string]: any }) => void, private show: (v: CallView) => void) {
    this.timers.push(setInterval(() => this.tick(), 1000), setInterval(() => this.listen(), 180));
    document.addEventListener("visibilitychange", this.seenAgain);
  }
  private seenAgain = () => { if (document.hidden || !this.on) return; this.beat(); void this.stayAwake(); if (this.cam && this.eye?.readyState !== "live") void this.setCam(false); };
  private paint() {
    if (this.dead) return;
    this.show({ on: this.on, busy: this.busy, mic: this.mic, cam: this.cam, back: this.back, mine: this.mine, err: this.err, talking: this.talking,
      faces: [...this.peers.values()].map(({ id, mic, cam, state, audio, video }) => ({ id, mic, cam, state, audio, video })).sort((a, b) => (a.id < b.id ? -1 : 1)),
      others: [...this.seen].map(([id, s]) => ({ id, cam: s.cam })) });
  }
  private beat() { this.beatAt = Date.now(); this.send({ t: "vc", k: "in", n: this.n, mic: this.mic, cam: this.cam }); }
  private async stayAwake() { try { this.wake = await navigator.wakeLock?.request("screen") ?? null; if (!this.on) { void this.wake?.release(); this.wake = null; } } catch { /* the screen may dim, the call still works */ } }

  /** Joins the call. `cam` also turns the camera on, `quiet` joins without a microphone, just to listen. */
  async join(cam: boolean, quiet = false) {
    if (this.on || this.busy) return; this.busy = true; this.err = ""; this.paint();
    // Made inside the tap, or phones refuse to start it.
    try { this.ac ??= new AudioContext(); void this.ac.resume(); } catch { this.ac = null; }
    let voice: MediaStreamTrack | null = null, eye: MediaStreamTrack | null = null; const sound = { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, room4me = this.camsOn() < MAX_CAMS;
    if (!quiet) try {
      if (!navigator.mediaDevices?.getUserMedia) throw { name: "Missing" };
      // Both in one go, so there's a single permission question. If the camera is the problem, carry on with the voice.
      if (cam && room4me && !cameraLent()) try { const s = await navigator.mediaDevices.getUserMedia({ audio: sound, video: FRONT }); voice = s.getAudioTracks()[0]; eye = s.getVideoTracks()[0]; } catch { /* below */ }
      voice ??= (await navigator.mediaDevices.getUserMedia({ audio: sound })).getAudioTracks()[0];
    } catch (e: any) { this.busy = false; this.err = e?.name === "NotAllowedError" ? "Your microphone is blocked. Allow it in your browser's site settings, then try again." : e?.name === "NotFoundError" ? "No microphone found. You can still join and listen." : e?.name === "Missing" ? "This browser can't make calls here. Open the site in Chrome or Safari." : "The microphone is busy in another app. Close that app and try again."; this.paint(); return; }
    if (this.dead) { voice?.stop(); eye?.stop(); return; }
    this.voice = voice; this.mic = !!voice; this.n = nonce(); this.on = true; this.busy = false;
    if (voice) { voice.onended = () => { if (this.voice === voice) { this.mic = false; this.err = "Your microphone stopped. Leave the call and join again to fix it."; this.beat(); this.paint(); } };
      if (this.ac) try { this.ear = this.ac.createAnalyser(); this.ear.fftSize = 512; this.ac.createMediaStreamSource(new MediaStream([voice])).connect(this.ear); } catch { this.ear = null; } }
    this.beat(); this.paint(); void this.stayAwake();
    for (const [id, s] of this.seen) this.meet(id, s.n);
    if (cam) await this.setCam(true, false, eye);
  }
  leave() {
    if (!this.on) return; this.send({ t: "vc", k: "out" }); this.on = false; for (const id of [...this.peers.keys()]) this.drop(id);
    this.voice?.stop(); this.voice = null; this.stopEye(); this.mic = false; this.cam = false; this.ear = null; this.talking = []; this.err = ""; void this.wake?.release().catch(() => {}); this.wake = null; this.paint();
  }
  stop() { this.leave(); this.dead = true; this.timers.forEach(clearInterval); document.removeEventListener("visibilitychange", this.seenAgain); void this.ac?.close().catch(() => {}); }
  setMic(on: boolean) { if (!this.voice || this.voice.readyState !== "live") return; this.voice.enabled = on; this.mic = on; this.beat(); this.paint(); }
  private stopEye() { if (this.eye) { this.eye.onended = null; this.eye.stop(); lendCamera(null); } this.eye = null; this.mine = undefined; }
  private camsOn() { return [...this.seen.values()].filter((s) => s.cam).length; }
  async setCam(on: boolean, back = this.back, ready: MediaStreamTrack | null = null) {
    if (!this.on || this.busy) return; this.err = "";
    if (on && !this.cam && this.camsOn() >= MAX_CAMS) { ready?.stop(); this.err = `${MAX_CAMS} cameras are on already. Someone has to turn theirs off first.`; this.paint(); return; }
    this.busy = true; this.paint(); this.stopEye(); this.cam = false;
    if (on) try {
      const t = ready ?? (back ? null : borrowCamera()) ?? (await navigator.mediaDevices.getUserMedia({ video: { ...FRONT, facingMode: back ? "environment" : "user" } })).getVideoTracks()[0];
      if (!this.on || this.dead) { t.stop(); this.busy = false; this.paint(); return; }
      this.eye = t; this.cam = true; this.back = back; this.mine = new MediaStream([t]); if (!back) lendCamera(t);
      t.onended = () => { if (this.eye === t) void this.setCam(false); };
    } catch (e: any) { this.err = e?.name === "NotAllowedError" ? "Your camera is blocked. Allow it in your browser's site settings. They can still hear you." : e?.name === "NotFoundError" ? "No camera found. They can still hear you." : "The camera is busy in another app. They can still hear you."; }
    this.busy = false; for (const p of this.peers.values()) void this.plug(p); this.beat(); this.paint();
  }

  clear() { if (this.err) { this.err = ""; this.paint(); } }

  /** Everything the room hears about calls comes through here. */
  hear(m: Msg) {
    if (!this.inRoom(m.f)) return;
    if (m.t === "vc") {
      if (m.k === "out") { this.seen.delete(m.f); this.drop(m.f); this.paint(); return; }
      if (m.k !== "in" || typeof m.n !== "string") return;
      const old = this.seen.get(m.f), s = { n: m.n, mic: !!m.mic, cam: !!m.cam, at: Date.now() }; this.seen.set(m.f, s);
      if (this.on) { if (old?.n !== m.n) this.beat(); this.meet(m.f, m.n); }
      const p = this.peers.get(m.f); if (p) { p.mic = s.mic; p.cam = s.cam; }
      if (!old || old.n !== s.n || old.mic !== s.mic || old.cam !== s.cam) { if (p) void this.plug(p); this.paint(); }
      return;
    }
    if (m.t !== "vs" || m.to !== this.me() || !this.on || m.tn !== this.n) return;
    const p = this.meet(m.f, m.n); if (!p) return;
    p.q = p.q.then(() => this.signal(p, m)).catch(() => { /* a late or repeated message, the next try sorts it out */ });
  }
  private async signal(p: Peer, m: Msg) {
    if (this.peers.get(p.id) !== p) return;
    if (m.d?.type === "offer" && !p.lead && m.o > p.o) {
      p.o = m.o; await p.pc.setRemoteDescription(m.d); await this.plug(p); await p.pc.setLocalDescription(await p.pc.createAnswer());
      this.send({ t: "vs", to: p.id, n: this.n, tn: p.n, o: p.o, d: { type: "answer", sdp: p.pc.localDescription!.sdp } }); await this.pour(p);
    } else if (m.d?.type === "answer" && p.lead && m.o === p.o && p.pc.signalingState === "have-local-offer") { await p.pc.setRemoteDescription(m.d); await this.plug(p); await this.pour(p); }
    if (Array.isArray(m.c) && m.o >= p.o) { p.ice.push(...m.c.slice(0, 40).map((c: RTCIceCandidateInit) => ({ o: m.o as number, c }))); await this.pour(p); }
    if (m.again && p.lead && Date.now() - p.at > 3000) await this.offer(p);
  }
  private async pour(p: Peer) { if (!p.pc.remoteDescription || p.pc.signalingState !== "stable") return; const now = p.ice.filter((x) => x.o === p.o); p.ice = p.ice.filter((x) => x.o > p.o); for (const x of now) await p.pc.addIceCandidate(x.c).catch(() => {}); }

  private meet(id: string, n: string): Peer | null {
    const old = this.peers.get(id); if (old?.n === n) return old; if (old) this.drop(id); if (!this.on || this.peers.size >= MAX_CALL) return null;
    const pc = new RTCPeerConnection({ iceServers: ICE, bundlePolicy: "max-bundle" }), s = this.seen.get(id);
    const p: Peer = { id, n, pc, lead: this.me() > id, o: 0, ice: [], out: [], q: Promise.resolve(), at: Date.now(), tries: 0, weakAt: 0, loud: 0, mic: s?.mic ?? true, cam: s?.cam ?? false, state: "joining" };
    this.peers.set(id, p); let flush: ReturnType<typeof setTimeout> | null = null;
    pc.onicecandidate = (e) => { if (!e.candidate) return; p.out.push(e.candidate.toJSON()); flush ??= setTimeout(() => { flush = null; if (this.peers.get(id) !== p) return; this.send({ t: "vs", to: id, n: this.n, tn: p.n, o: p.o, c: p.out.splice(0) }); }, 200); };
    pc.ontrack = (e) => { if (e.track.kind === "audio") p.audio = new MediaStream([e.track]); else p.video = new MediaStream([e.track]); this.paint(); };
    pc.onconnectionstatechange = () => { if (this.peers.get(id) !== p) return; const c = pc.connectionState;
      if (c === "connected") { p.state = "live"; p.tries = 0; p.weakAt = 0; for (const x of this.peers.values()) this.tune(x); } else if (c === "disconnected") { p.state = "weak"; p.weakAt = Date.now(); } else if (c === "failed") { p.state = "weak"; this.retry(p); } this.paint(); };
    if (p.lead) { pc.addTransceiver("audio", { direction: "sendrecv" }); pc.addTransceiver("video", { direction: "sendrecv" }); p.q = p.q.then(() => this.offer(p)).catch(() => {}); }
    this.paint(); return p;
  }
  private async offer(p: Peer) { if (this.peers.get(p.id) !== p) return; p.at = Date.now(); await this.plug(p); const d = await p.pc.createOffer({ iceRestart: p.o > 0 }); p.o++; await p.pc.setLocalDescription(d); this.send({ t: "vs", to: p.id, n: this.n, tn: p.n, o: p.o, d: { type: "offer", sdp: d.sdp } }); }
  private retry(p: Peer) { p.at = Date.now(); p.weakAt = 0; if (++p.tries >= 3) p.state = "lost"; if (p.lead) p.q = p.q.then(() => this.offer(p)).catch(() => {}); else this.send({ t: "vs", to: p.id, n: this.n, tn: p.n, o: p.o, again: 1 }); }
  /** Puts the current microphone and camera on the line. Swapping them needs no new introductions. */
  private async plug(p: Peer) { for (const t of p.pc.getTransceivers()) { if (t.direction === "stopped") continue; if (t.direction !== "sendrecv") t.direction = "sendrecv"; const want = t.receiver.track.kind === "audio" ? this.voice : this.eye; if (t.sender.track !== want) await t.sender.replaceTrack(want).catch(() => {}); } this.tune(p); }
  /** The more people on video, the smaller each picture, so phones cope. */
  private tune(p: Peer) { const n = this.peers.size, s = p.pc.getSenders().find((x) => x.track?.kind === "video"); if (!s) return; const q = s.getParameters(); if (!q.encodings?.length) return; q.encodings[0].maxBitrate = n < 2 ? 700_000 : n < 3 ? 400_000 : 220_000; const w = s.track!.getSettings().width ?? 640; q.encodings[0].scaleResolutionDownBy = Math.max(1, w / (n < 2 ? 640 : n < 3 ? 480 : 320)); void s.setParameters(q).catch(() => {}); }
  private drop(id: string) { const p = this.peers.get(id); if (!p) return; this.peers.delete(id); p.pc.onconnectionstatechange = p.pc.ontrack = p.pc.onicecandidate = null; p.pc.close(); }

  private tick() {
    const now = Date.now(); let dirty = false; if (this.on && now - this.beatAt > BEAT) this.beat();
    for (const [id, s] of this.seen) { const p = this.peers.get(id); if (now - s.at > FORGET && p?.pc.connectionState !== "connected") { this.seen.delete(id); this.drop(id); dirty = true; } else if (!this.inRoom(id)) { this.seen.delete(id); this.drop(id); dirty = true; } }
    for (const p of this.peers.values()) { const c = p.pc.connectionState; if (c === "connected") continue; if (p.weakAt ? now - p.weakAt > 4000 : now - p.at > (p.tries > 3 ? 15000 : STALL)) { this.retry(p); dirty = true; } }
    if (dirty) this.paint();
  }
  private listen() {
    if (!this.on) return; const now = Date.now();
    if (this.ear && this.mic) { const b = new Uint8Array(this.ear.fftSize); this.ear.getByteTimeDomainData(b); let x = 0; for (const v of b) x += ((v - 128) / 128) ** 2; if (Math.sqrt(x / b.length) > 0.025) this.loud = now; }
    for (const p of this.peers.values()) { const r = p.pc.getReceivers().find((x) => x.track.kind === "audio"), l = r?.getSynchronizationSources?.()[0]; if (p.mic && l && (l.audioLevel ?? 0) > 0.02) p.loud = now; }
    const t = [...(now - this.loud < 450 && this.mic ? [this.me()] : []), ...[...this.peers.values()].filter((p) => now - p.loud < 450).map((p) => p.id)];
    if (t.join() !== this.talking.join()) { this.talking = t; this.paint(); }
  }
}
