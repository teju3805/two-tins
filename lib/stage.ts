import * as THREE from "three";
import gsap from "gsap";
import { Rope, Tin3D, dispose, heart, loadFonts, makeRenderer, pencil, plate, sketch } from "./tin3d";
import { twang } from "@/components/Thread";

const RICK = [
  "M70 230V120Q72 70 130 66H250Q300 70 318 130L340 190Q344 230 330 232H300", "M70 160H200V232M200 160V96H280Q296 120 304 160H200", "M70 232H96M160 232H240",
  "M128 232m-30 0a30 30 0 1 0 60 0a30 30 0 1 0 -60 0", "M270 232m-30 0a30 30 0 1 0 60 0a30 30 0 1 0 -60 0", "M20 264H380",
];
/** x and y are -1 to 1 across the screen, s is size. */
const pose = (x: number, y: number, s: number, rx = 0, ry = 0, rz = 0) => ({ x, y, s, rx, ry, rz });
type Pose = ReturnType<typeof pose>;

/** The landing page story. `tops` are the page sections; scrolling through section n plays n to n+1. */
export async function mountStory(canvas: HTMLCanvasElement, sections: HTMLElement[]) {
  await loadFonts();
  const { r, scene, cam, key } = makeRenderer(canvas), calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const A = new Tin3D("#FFD36E"), B = new Tin3D("#F49BBE"), rope = new Rope(), love = heart(), pen = pencil(), draw = sketch(RICK), drawG = new THREE.Group();
  const cards = [["What does Meera order at 1am?", "#FFFDF6"], ["Which superpower would Kabir pick?", "#B9D8FF"], ["How does Meera say sorry?", "#FFE09A"], ["What annoys Kabir the most?", "#FFFDF6"]].map(([t, c]) => plate(t, 1.75, 1.15, c, 78));
  const tiles = [plate("moon", 1.7, 0.8, "#FFD36E", 150, true), plate("bonfire", 1.9, 0.8, "#F49BBE", 150, true), plate("campfire!", 2.6, 1, "#FFFDF6", 112, true)];
  const table = new THREE.Mesh(new THREE.CylinderGeometry(1, 0.96, 0.12, 80), new THREE.MeshPhysicalMaterial({ color: "#B9D8FF", roughness: 0.25, clearcoat: 1 })); table.receiveShadow = table.castShadow = true;
  drawG.add(draw.g, pen); scene.add(A.g, B.g, rope.mesh, love, drawG, table, ...cards, ...tiles);

  const f = { rope: 0, sag: 0.9, love: -1, lid: 0, cards: 0, draw: 0, dg: 0, tiles: 0, meet: 0, table: 0 };
  let a: Pose, b: Pose, tl: gsap.core.Timeline, wide = true, hw = 1, hh = 1, tops: number[] = [], u = 0, alive = true, raf = 0;
  const intro = { y: 1, spin: 1 };
  let lastT = 0, slow = 0, sharp = 1;

  function build() {
    wide = innerWidth / innerHeight > 0.95; const w = wide;
    const P = (d: Pose, m: Pose) => (w ? d : m);
    a = { ...P(pose(0.46, -0.06, 1.42, 0.3, -0.35, -0.14), pose(0.05, -0.44, 0.92, 0.32, -0.3, -0.13)) };
    b = { ...P(pose(1.5, 1.7, 0.8, -2.5, 2, 4), pose(1.8, 1.4, 0.52, -2.5, 2, 4)) };
    Object.assign(f, { rope: 0, sag: 0.9, love: -1, lid: 0, cards: 0, draw: 0, dg: 0, tiles: 0, meet: 0, table: 0 });
    tl?.kill(); tl = gsap.timeline({ paused: true, defaults: { ease: "sine.inOut" } });
    tl.to(a, { ...P(pose(0.1, -0.46, 0.78, 0.2, 0.45, 0.12), pose(-0.5, -0.66, 0.52, 0.2, 0.45, 0.12)), duration: 0.7 }, 0.3)
      .to(b, { ...P(pose(0.72, 0.34, 0.78, 0.16, -0.5, -0.12), pose(0.5, -0.24, 0.52, 0.16, -0.5, -0.12)), duration: 0.85, ease: "back.out(1.1)" }, 0.45)
      .to(f, { rope: 1, duration: 0.3, ease: "power2.in" }, 1.72).to(f, { sag: 0.1, duration: 0.22, ease: "back.out(3)" }, 2.0)
      .to(a, { ...P(pose(0.1, -0.24, 0.84, 0.16, 0.5, -0.06), pose(-0.54, -0.52, 0.54, 0.16, 0.5, -0.06)), duration: 0.5 }, 1.6)
      .to(b, { ...P(pose(0.76, 0.14, 0.84, 0.16, -0.5, 0.06), pose(0.54, -0.36, 0.54, 0.16, -0.5, 0.06)), duration: 0.5 }, 1.6)
      .to(f, { love: 1, duration: 0.36, ease: "none" }, 2.12).to(f, { love: 2, duration: 0.01 }, 2.5)
      .to(f, { rope: 0, sag: 0.7, duration: 0.25 }, 2.5)
      .to(b, { x: w ? 1.6 : 2, y: 0.5, rz: -2, duration: 0.4, ease: "sine.in" }, 2.55)
      .to(a, { ...P(pose(0.46, -0.5, 1.12, 0.42, Math.PI * 2 - 0.12, 0), pose(0, -0.68, 0.74, 0.42, Math.PI * 2, 0)), duration: 0.45 }, 2.5)
      .to(f, { lid: 1, duration: 0.16, ease: "back.out(2)" }, 2.88).to(f, { cards: 1, duration: 0.36, ease: "none" }, 2.94)
      .to(f, { cards: 0, duration: 0.2, ease: "none" }, 3.4)
      .to(a, { ...P(pose(0.78, -0.62, 0.7, 0.3, Math.PI * 2 - 0.5, 0.05), pose(0.62, -0.78, 0.42, 0.3, Math.PI * 2 - 0.5, 0.05)), duration: 0.4 }, 3.5)
      .to(f, { dg: 1, duration: 0.2, ease: "back.out(1.4)" }, 3.6).to(f, { draw: 1, duration: 0.6, ease: "none" }, 3.74)
      .to(f, { dg: 0, duration: 0.2, ease: "back.in(1.4)" }, 4.42).to(f, { lid: 0, duration: 0.15 }, 4.5)
      .to(a, { ...P(pose(0.16, -0.44, 0.86, 0.22, Math.PI * 2 + 0.35, 0.1), pose(-0.48, -0.66, 0.54, 0.22, Math.PI * 2 + 0.35, 0.1)), duration: 0.45 }, 4.45)
      .set(b, { x: w ? 1.6 : 2, y: -0.4, rz: -3 }, 4.4)
      .to(b, { ...P(pose(0.76, -0.44, 0.86, 0.22, -0.35, -0.1), pose(0.48, -0.66, 0.54, 0.22, -0.35, -0.1)), duration: 0.45 }, 4.45)
      .to(f, { tiles: 1, duration: 0.18, ease: "back.out(1.6)" }, 4.76).to(f, { meet: 1, duration: 0.2, ease: "power2.in" }, 4.99)
      .to(f, { tiles: 0, duration: 0.16, ease: "back.in(1.6)" }, 5.45)
      .to(f, { table: 1, duration: 0.35, ease: "back.out(1.2)" }, 5.5)
      .to([a, b], { y: "+=0.55", duration: 0.2, ease: "sine.out" }, 5.45)
      .to(a, { ...P(pose(0.22, -0.3, 0.94, 0.14, Math.PI * 2 + 0.3, 0), pose(-0.5, -0.56, 0.5, 0.14, Math.PI * 2 + 0.3, 0)), duration: 0.32, ease: "bounce.out" }, 5.66)
      .to(b, { ...P(pose(0.75, -0.3, 0.94, 0.14, -0.3, 0), pose(0.5, -0.56, 0.5, 0.14, -0.3, 0)), duration: 0.32, ease: "bounce.out" }, 5.68)
      .set(f, { sag: 0.4 }, 5.6).to(f, { rope: 1, duration: 0.14 }, 5.84);
  }
  const measure = () => { const y0 = scrollY; tops = sections.map((s) => s.getBoundingClientRect().top + y0); };
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight, was = wide;
    r.setPixelRatio(Math.min(devicePixelRatio, w < 700 ? 1.8 : 1.6) * sharp); r.setSize(w, h, false);
    cam.aspect = w / h; cam.updateProjectionMatrix(); hh = 14 * Math.tan((14 * Math.PI) / 180); hw = hh * cam.aspect;
    const sw = Math.min(9, hw + 2.2); Object.assign(key.shadow.camera, { left: -sw, right: sw, top: 6, bottom: -6 }); key.shadow.camera.updateProjectionMatrix();
    measure(); if (!tl! || was !== innerWidth / innerHeight > 0.95) build();
  }
  const where = () => {
    const y = scrollY; let i = 0; while (i < tops.length - 1 && y >= tops[i + 1]) i++;
    return i >= tops.length - 1 ? i + Math.max(0, Math.min(0.47, ((y - tops[i]) / innerHeight) * 0.6)) : i + Math.max(0, (y - tops[i]) / (tops[i + 1] - tops[i]));
  };

  // Touching the tins and the string
  const hold = (e: TouchEvent) => { if (held === 2 && e.cancelable) { e.preventDefault(); e.stopPropagation(); } };
  const pa = new THREE.Vector3(), pb = new THREE.Vector3(), tmp = new THREE.Vector3(), q = new THREE.Vector3();
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(), look = new THREE.Vector2(), hand = [{ spin: 0, v: 0, hop: 0, squash: 0 }, { spin: 0, v: 0, hop: 0, squash: 0 }];
  let held = -1, moved = 0, lastX = 0, sx = 0, sy = 0;
  const onRope = (e: PointerEvent) => {
    if (f.rope < 0.99) return false;
    for (let k = 0.04; k < 1; k += 0.04) { rope.at(pa, pb, f.sag, 0, k, tmp).project(cam); if (Math.hypot(((tmp.x + 1) / 2) * innerWidth - e.clientX, ((1 - tmp.y) / 2) * canvas.clientHeight - e.clientY) < 30) return true; }
    return false;
  };
  const hit = (e: PointerEvent) => {
    if ((e.target as Element).closest?.("a,button,.sticker,.rest,.nav")) return -1;
    ray.setFromCamera(new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / canvas.clientHeight) * 2), cam);
    const h = ray.intersectObjects([A.body, B.body], true)[0]; if (!h) return onRope(e) ? 2 : -1;
    let o: THREE.Object3D | null = h.object; while (o) { if (o === A.body) return 0; if (o === B.body) return 1; o = o.parent; } return -1;
  };
  const move = (e: PointerEvent) => {
    mouse.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
    if (held === 2) { const k = (2 * hh) / canvas.clientHeight; gsap.killTweensOf(rope.pull); rope.pull.set((e.clientX - sx) * k * 0.6, THREE.MathUtils.clamp((e.clientY - sy) * -k, -2.2, 2.2)); }
    else if (held >= 0) { const d = e.clientX - lastX; lastX = e.clientX; moved += Math.abs(d); hand[held].v = d * 0.012; hand[held].spin += d * 0.012; }
    else if (e.pointerType === "mouse") document.documentElement.style.cursor = hit(e) >= 0 ? "grab" : "";
  };
  const down = (e: PointerEvent) => { held = hit(e); moved = 0; lastX = sx = e.clientX; sy = e.clientY; if (held >= 0) document.documentElement.classList.add("holding"); };
  const up = () => {
    if (held === 2) { const far = rope.pull.length(); rope.amp = 0.1 + far * 0.16; twang(170 + far * 90); gsap.to(rope.pull, { x: 0, y: 0, duration: 1.1, ease: "elastic.out(1.3,.18)" }); hand.forEach((h) => gsap.fromTo(h, { hop: far * 0.16 }, { hop: 0, duration: 0.8, ease: "bounce.out" })); }
    else if (held >= 0 && moved < 6) {
      const h = hand[held]; twang(held ? 330 : 247); rope.amp = 0.16;
      gsap.timeline().to(h, { squash: 0.16, duration: 0.09 }).to(h, { hop: 0.75, squash: -0.1, duration: 0.3, ease: "power2.out" }).to(h, { hop: 0, duration: 0.32, ease: "power2.in" }).to(h, { squash: 0.14, duration: 0.07 }).to(h, { squash: 0, duration: 0.7, ease: "elastic.out(1.2,.35)" });
      gsap.to(h, { spin: `+=${Math.PI * 2}`, duration: 0.75, ease: "power2.inOut" });
    }
    held = -1; document.documentElement.classList.remove("holding");
  };

  let wasTaut = false, t0 = performance.now();
  function put(T: Tin3D, p: Pose, h: (typeof hand)[0], t: number, i: number, first: boolean) {
    const fl = calm || (f.table > 0.5) ? 0 : Math.sin(t * 1.3 + i * 2) * 0.05;
    T.g.position.set(p.x * hw, p.y * hh + fl + h.hop * p.s + (first ? intro.y * hh * 2.2 : 0), 0);
    T.g.scale.set(p.s * (1 + h.squash * 0.5), p.s * (1 - h.squash), p.s * (1 + h.squash * 0.5));
    T.g.rotation.set(p.rx - look.y * 0.16, p.ry + look.x * 0.28, p.rz + (calm ? 0 : Math.sin(t * 0.9 + i) * 0.025));
    if (held !== i) { h.spin += h.v; h.v *= 0.95; if (Math.abs(h.v) < 0.004) { const turn = Math.round(h.spin / (Math.PI * 2)) * Math.PI * 2; if (!gsap.isTweening(h)) h.spin += (turn - h.spin) * 0.05; } }
    T.body.rotation.y = h.spin + (first ? intro.spin * -9 : 0);
    T.g.visible = Math.abs(p.x) < 1.55 || !wide; T.look(look.x, look.y, t);
  }
  function frame() {
    if (!alive) return; raf = requestAnimationFrame(frame);
    if (sections[sections.length - 1].getBoundingClientRect().bottom < 0) return;
    const t = (performance.now() - t0) / 1000, want = where(), dt = Math.min(0.25, t - lastT); lastT = t;
    // Struggling phones get a softer picture rather than a laggy one.
    slow = dt > 0.034 ? slow + 1 : Math.max(0, slow - 1); if (slow > 45 && sharp > 0.55) { sharp *= 0.75; slow = 0; resize(); }
    u += calm ? Math.round(want) + 0.3 - u : (want - u) * (1 - Math.exp(-7 * dt)); tl.time(Math.min(u, 6));
    look.x += (mouse.x - look.x) * 0.07; look.y += (mouse.y - look.y) * 0.07;
    put(A, a, hand[0], t, 0, true); put(B, b, hand[1], t, 1, false);
    A.lid.rotation.x = -f.lid * 2; A.g.updateWorldMatrix(true, false); B.g.updateWorldMatrix(true, false);
    A.g.localToWorld(pa.set(1.02 * Math.cos(a.ry), 0.02, Math.sin(a.ry) * 1.02)); B.g.localToWorld(pb.set(-1.02 * Math.cos(b.ry), 0.02, -Math.sin(b.ry) * 1.02));
    const taut = f.rope > 0.99 && u < 2.6 && u > 1.95; if (taut && !wasTaut) rope.amp = 0.22; wasTaut = taut;
    rope.update(pa, pb, f.sag, f.rope, t, wide ? 1 : 0.8);
    love.visible = f.love >= 0 && f.love <= 1; if (love.visible) { rope.at(pa, pb, f.sag, t, f.love, love.position); love.position.y += 0.3; love.position.z += 0.25; love.rotation.y = t * 2.4; love.scale.setScalar((wide ? 1 : 0.7) * Math.min(1, f.love * 8, (1 - f.love) * 8)); }
    const cs = wide ? 1.12 : 0.6;
    cards.forEach((c, i) => {
      const k = THREE.MathUtils.clamp(f.cards * 1.6 - i * 0.2, 0, 1), e = 1 - (1 - k) ** 3, tx = (wide ? [-1.35, 0.75, -0.35, 1.7] : [-1.2, 1.25, -1.15, 1.2])[i] * cs, ty = (wide ? [1.4, 2.25, 2.75, 0.8] : [2.15, 2.5, 3.75, 4.05])[i] * cs;
      c.visible = k > 0.01; q.set(a.x * hw, a.y * hh + 0.7 * a.s, -0.1);
      c.position.set(q.x + tx * e, q.y + ty * e + Math.sin(e * Math.PI) * 0.7 + Math.sin(t * 1.1 + i * 1.8) * 0.05 * e, 0.15 + i * 0.14 * e + Math.sin(e * Math.PI) * 0.9);
      c.rotation.set((1 - e) * 3 - look.y * 0.2, (1 - e) * 2 + look.x * 0.35, [0.14, -0.12, 0.05, 0.2][i] * e + (1 - e) * 1.5); c.scale.setScalar(cs * (0.15 + 0.85 * e));
    });
    drawG.visible = f.dg > 0.01;
    if (drawG.visible) {
      const ds = (wide ? 0.88 : 0.55) * f.dg; drawG.scale.setScalar(Math.max(0.001, ds)); drawG.position.set((wide ? 0.42 : 0) * hw, (wide ? 0.14 : -0.24) * hh, 0.3); drawG.rotation.set(-look.y * 0.18, look.x * 0.4 - 0.1, 0);
      tmp.copy(draw.set(f.draw)); const off = Math.max(0, (f.draw - 0.97) / 0.03); pen.position.set(tmp.x + off * 0.4, tmp.y + 0.03 + off * 0.5, tmp.z + 0.06); pen.rotation.set(0.45, 0.4, -0.55 + Math.sin(f.draw * 90) * 0.09); pen.scale.setScalar(0.9);
    }
    const ts = wide ? 0.95 : 0.56, met = f.meet > 0.98, y = (wide ? 0.22 : -0.24) * hh, mid = ((a.x + b.x) / 2) * hw;
    [-1, 1].forEach((d, i) => { const c = tiles[i], gap = (wide ? 1.9 : 1.05) * (1 - f.meet); c.visible = f.tiles > 0.01 && !met && u > 4.7; c.position.set(mid + d * gap, y + Math.sin(t * 1.6 + i * 2) * 0.05, 0.5 + (i ? -0.1 : 0.1)); c.rotation.set(-look.y * 0.2, look.x * 0.3, d * -0.1 * (1 - f.meet) + f.meet * d * 0.3); c.scale.setScalar(ts * Math.max(0.001, f.tiles)); });
    const big = tiles[2]; big.visible = met && f.tiles > 0.01; if (big.visible) { if (!big.userData.on) { big.userData.on = 1; big.userData.s = 0.4; gsap.to(big.userData, { s: 1, duration: 0.9, ease: "elastic.out(1.2,.4)" }); } big.position.set(mid, y, 0.6); big.rotation.set(-look.y * 0.2, look.x * 0.35, Math.sin(t * 2) * 0.04); big.scale.setScalar(ts * 1.15 * f.tiles * big.userData.s); } else big.userData.on = 0;
    table.visible = f.table > 0.01; if (table.visible) { const s = wide ? 0.94 : 0.5, w = wide ? 0.27 * hw + 1.35 : 0.96 * hw; table.position.set((wide ? 0.485 : 0) * hw, (wide ? -0.3 : -0.56) * hh - 1.34 * s - (1 - f.table) * 3, 0); table.scale.set(w, s * 1.6, w * 0.6); table.rotation.x = 0.14; }
    r.render(scene, cam);
  }
  resize(); u = where();
  if (!calm && u < 0.6) { gsap.to(intro, { y: 0, duration: 1.15, ease: "bounce.out", delay: 0.1 }); gsap.to(intro, { spin: 0, duration: 1.7, ease: "power3.out", delay: 0.1 }); gsap.delayedCall(0.52, () => gsap.fromTo(hand[0], { squash: 0.2 }, { squash: 0, duration: 1, ease: "elastic.out(1.2,.35)" })); } else intro.y = intro.spin = 0;
  const ro = new ResizeObserver(resize); ro.observe(canvas); ro.observe(document.body);
  addEventListener("pointermove", move, { passive: true }); addEventListener("pointerdown", down, { passive: true }); addEventListener("pointerup", up); addEventListener("pointercancel", up); addEventListener("touchmove", hold, { passive: false });
  frame();
  return () => {
    alive = false; cancelAnimationFrame(raf); ro.disconnect(); tl.kill(); document.documentElement.style.cursor = "";
    removeEventListener("pointermove", move); removeEventListener("pointerdown", down); removeEventListener("pointerup", up); removeEventListener("pointercancel", up); removeEventListener("touchmove", hold); dispose(scene, r);
  };
}

/** One tin on its own, for the "pick your tin" screen. */
export async function mountSolo(canvas: HTMLCanvasElement, hex: string) {
  await loadFonts();
  const { r, scene, cam } = makeRenderer(canvas), T = new Tin3D(hex), o = { spin: -7, y: 4, sq: 0 }, look = new THREE.Vector2(), m = new THREE.Vector2(); scene.add(T.g);
  let alive = true, drag = false, lx = 0; const t0 = performance.now();
  gsap.to(o, { y: 0, duration: 1, ease: "bounce.out" }); gsap.to(o, { spin: 0, duration: 1.4, ease: "power3.out" });
  const move = (e: PointerEvent) => { const b = canvas.getBoundingClientRect(); m.set(THREE.MathUtils.clamp((e.clientX - b.left - b.width / 2) / 300, -1, 1), THREE.MathUtils.clamp((b.top + b.height / 2 - e.clientY) / 300, -1, 1)); if (drag) { o.spin += (e.clientX - lx) * 0.014; lx = e.clientX; } };
  const down = (e: PointerEvent) => { drag = true; lx = e.clientX; gsap.killTweensOf(o, "spin"); }, up = () => { if (drag) { drag = false; gsap.to(o, { spin: Math.round(o.spin / (Math.PI * 2)) * Math.PI * 2, duration: 1, ease: "power2.out" }); } };
  canvas.addEventListener("pointerdown", down); addEventListener("pointermove", move); addEventListener("pointerup", up); addEventListener("pointercancel", up);
  const frame = () => {
    if (!alive) return; requestAnimationFrame(frame);
    const w = canvas.clientWidth, h = canvas.clientHeight, t = (performance.now() - t0) / 1000, d = Math.min(2, devicePixelRatio);
    if (canvas.width !== Math.floor(w * d) || canvas.height !== Math.floor(h * d)) { r.setPixelRatio(d); r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
    look.lerp(m, 0.08); T.g.position.y = o.y + 0.5; T.g.scale.set(1.5 * (1 + o.sq * 0.5), 1.5 * (1 - o.sq), 1.5 * (1 + o.sq * 0.5)); T.g.rotation.set(0.24 - look.y * 0.2, look.x * 0.4, Math.sin(t) * 0.03); T.body.rotation.y = o.spin; T.look(look.x, look.y, t); r.render(scene, cam);
  };
  frame();
  return {
    paint(c: string) { gsap.killTweensOf(o); o.spin = 0; o.y = 0; gsap.to(o, { spin: Math.PI * 2, duration: 0.8, ease: "back.out(1.3)", onComplete: () => { o.spin = 0; } }); gsap.fromTo(o, { sq: 0.18 }, { sq: 0, duration: 0.9, ease: "elastic.out(1.2,.35)" }); gsap.delayedCall(0.12, () => alive && T.paint(c)); },
    stop() { alive = false; canvas.removeEventListener("pointerdown", down); removeEventListener("pointermove", move); removeEventListener("pointerup", up); removeEventListener("pointercancel", up); dispose(scene, r); },
  };
}
