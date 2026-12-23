/* Four little tunes, made up here and played by the browser itself, so there is nothing to license or download. */
type Tune = { name: string; line: string; bpm: number; chords: number[][]; lead: OscillatorType; swing: number; drum: boolean };
export const TUNES: Record<string, Tune> = {
  slow: { name: "Sunday socks", line: "Slow and fuzzy", bpm: 74, chords: [[0, 4, 7, 11], [9, 12, 16, 19], [2, 5, 9, 12], [7, 11, 14, 17]], lead: "triangle", swing: 0.16, drum: true },
  arcade: { name: "One more coin", line: "Bleeps and bloops", bpm: 126, chords: [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]], lead: "square", swing: 0, drum: true },
  waltz: { name: "Kitchen waltz", line: "For dancing in socks", bpm: 104, chords: [[0, 4, 7], [5, 9, 12], [7, 11, 14], [0, 4, 7]], lead: "sine", swing: 0, drum: false },
  beach: { name: "Salt and chips", line: "Bright and breezy", bpm: 98, chords: [[0, 4, 7, 14], [5, 9, 12, 16], [9, 12, 16, 19], [7, 11, 14, 17]], lead: "triangle", swing: 0.1, drum: true },
};
let ac: AudioContext | null = null, out: GainNode | null = null;
export const volume = () => { const v = Number(localStorage.getItem("tt:vol") ?? 0.5); return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0.5; };
let low = false;
const level = (v: number, ease = 0.05) => { if (out && ac) out.gain.setTargetAtTime(localStorage.getItem("tt:mute") ? 0 : v * (low ? 0.16 : 0.5), ac.currentTime, ease); };
export const setVolume = (v: number) => { localStorage.setItem("tt:vol", String(v)); level(v); };
/** Turns the music down while someone is talking. */
export const duck = (on: boolean) => { if (low === on) return; low = on; level(volume(), 0.18); };
const hz = (n: number) => 220 * 2 ** ((n + 3) / 12), pick = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
/** Starts a tune in step with everyone else. `now` is the room's shared clock. */
export function playTune(k: string, at: number, now: () => number) {
  const t = TUNES[k]; if (!t) return () => {}; ac ??= new AudioContext(); const A = ac; void A.resume().catch(() => {}); const bus = A.createGain(), soft = A.createBiquadFilter(); soft.type = "lowpass"; soft.frequency.value = k === "arcade" ? 3200 : 2100; bus.connect(soft); soft.connect(A.destination); out = bus; bus.gain.value = 0; setVolume(volume());
  const wake = () => void A.resume().catch(() => {}); addEventListener("pointerdown", wake); const step = 30 / t.bpm, bar = k === "waltz" ? 6 : 8; let done = Math.floor((now() - at) / 1000 / step);
  const note = (f: number, when: number, len: number, vol: number, type: OscillatorType) => { const o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0.0001, when); g.gain.exponentialRampToValueAtTime(vol, when + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, when + len); o.connect(g); g.connect(bus); o.start(when); o.stop(when + len + 0.05); };
  const tick = (when: number, vol: number) => { const n = A.createBufferSource(), b = A.createBuffer(1, 1200, A.sampleRate), d = b.getChannelData(0), g = A.createGain(), h = A.createBiquadFilter(); for (let i = 0; i < 1200; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / 1200) ** 3; h.type = "highpass"; h.frequency.value = 5000; g.gain.value = vol; n.buffer = b; n.connect(h); h.connect(g); g.connect(bus); n.start(when); };
  const run = () => { if (A.state !== "running") { done = Math.floor((now() - at) / 1000 / step); return; } const pos = (now() - at) / 1000, end = Math.floor((pos + 0.35) / step); if (end - done > 12) done = end - 1;
    while (done < end) { const i = ++done, when = A.currentTime + Math.max(0.005, i * step - pos + (i % 2 ? t.swing * step : 0)), c = t.chords[Math.floor(i / bar) % t.chords.length], b = i % bar;
      if (b === 0) c.forEach((n) => note(hz(n - 12), when, step * bar * 0.95, 0.05, "sine")); if (b === 0 || b === bar / 2) note(hz(c[0] - 24), when, step * 2.4, 0.16, "triangle"); if (k === "waltz" && b % 2 === 0 && b) c.slice(1).forEach((n) => note(hz(n - 12), when, step * 1.2, 0.045, "triangle"));
      const phrase = i % (bar * 8); if (pick(phrase, 1) > (k === "arcade" ? 0.35 : 0.55)) note(hz(c[Math.floor(pick(phrase, 2) * c.length)] + (pick(phrase, 3) > 0.7 ? 12 : 0)), when, step * (1 + pick(phrase, 4) * 1.6), k === "arcade" ? 0.045 : 0.09, t.lead);
      if (t.drum) { tick(when, b % 2 ? 0.05 : 0.1); if (b === 0 || (b === 5 && k !== "slow")) { const o = A.createOscillator(), g = A.createGain(); o.frequency.setValueAtTime(120, when); o.frequency.exponentialRampToValueAtTime(42, when + 0.14); g.gain.setValueAtTime(0.28, when); g.gain.exponentialRampToValueAtTime(0.0001, when + 0.2); o.connect(g); g.connect(bus); o.start(when); o.stop(when + 0.22); } }
    } };
  const id = setInterval(run, 90); return () => { clearInterval(id); removeEventListener("pointerdown", wake); bus.gain.setTargetAtTime(0, A.currentTime, 0.08); setTimeout(() => bus.disconnect(), 700); if (out === bus) out = null; };
}
