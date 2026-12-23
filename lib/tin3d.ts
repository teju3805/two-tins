import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export const NAVY = "#33474F", RED = "#CF7F68";
const BIG = '"Bagel Fat One"', TXT = '"Hanken Grotesk Variable"';

export function makeRenderer(canvas: HTMLCanvasElement) {
  const r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  r.toneMapping = THREE.NeutralToneMapping;
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), pm = new THREE.PMREMGenerator(r);
  // A small photo studio for the metal to reflect: tall softboxes either side of the camera.
  const studio = new RoomEnvironment(), strip = (x: number, z: number, w: number, v: number) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 9, 0.1), new THREE.MeshBasicMaterial({ color: new THREE.Color(v, v, v) })); m.position.set(x, 1, z); m.lookAt(0, 1, 0); studio.add(m); };
  strip(-5, 7, 2.6, 9); strip(3, 9, 1, 7); strip(8, 3, 1.6, 6);
  scene.environment = pm.fromScene(studio, 0.02).texture; scene.environmentIntensity = 0.62;
  const key = new THREE.DirectionalLight("#fff4e0", 2.6);
  key.position.set(-5, 7, 9); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 7; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03;
  Object.assign(key.shadow.camera, { left: -9, right: 9, top: 7, bottom: -7, near: 1, far: 30 });
  scene.add(key);
  // An invisible wall just behind everything, so the objects throw real shadows on the page itself.
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), new THREE.ShadowMaterial({ color: "#2b4148", opacity: 0.22 }));
  wall.position.z = -1.7; wall.receiveShadow = true; scene.add(wall);
  const cam = new THREE.PerspectiveCamera(28, 1, 0.1, 60); cam.position.z = 14;
  return { r, scene, cam, key };
}
export const loadFonts = () => Promise.all([document.fonts.load(`40px ${BIG}`), document.fonts.load(`700 40px ${TXT}`)]).catch(() => {});

function tex(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h; draw(cv.getContext("2d")!);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function wrap(c: CanvasRenderingContext2D, s: string, x: number, y: number, max: number, lh: number) {
  let line = "";
  for (const w of s.split(" ")) { if (line && c.measureText(line + " " + w).width > max) { c.fillText(line, x, y); y += lh; line = w; } else line = line ? line + " " + w : w; }
  c.fillText(line, x, y);
}

function labelArt(hex: string) {
  return tex(2048, 556, (c) => {
    c.fillStyle = hex; c.fillRect(0, 0, 2048, 556);
    c.fillStyle = "#FFFDF6"; c.fillRect(0, 0, 2048, 122); c.fillRect(0, 516, 2048, 40);
    c.strokeStyle = RED; c.lineWidth = 12; c.beginPath();
    for (let x = 0; x <= 2048; x += 8) c.lineTo(x, 132 + Math.sin((x / 2048) * Math.PI * 24) * 7);
    c.stroke();
    c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = NAVY;
    c.font = `92px ${BIG}`; c.fillText("Two Tins", 1024, 66); c.fillText("Two Tins", 0, 66); c.fillText("Two Tins", 2048, 66);
    c.fillStyle = "rgba(207,127,104,.35)"; for (const x of [1024 - 178, 1024 + 178]) { c.beginPath(); c.ellipse(x, 372, 40, 27, 0, 0, 7); c.fill(); }
    // The back of the tin, for people who spin it round.
    c.fillStyle = NAVY; c.textAlign = "left";
    c.font = `64px ${BIG}`; c.fillText("Contents", 1500, 215); c.font = `700 40px ${TXT}`; c.fillText("One friend, or more", 1500, 280); c.fillText("than a friend.", 1500, 330); c.fillText("Best before bedtime.", 1500, 412);
    c.font = `64px ${BIG}`; c.fillText("Serves two", 190, 215); c.font = `700 40px ${TXT}`; c.fillText("Any distance.", 190, 280);
    let x = 190; for (let i = 0; i < 40; i++) { const w = [4, 7, 3, 10][(i * 7 + (i >> 2)) % 4]; if (i % 2 === 0) c.fillRect(x, 330, w, 130); x += w; }
  });
}

const metal = () => new THREE.MeshPhysicalMaterial({ color: "#dde4e8", metalness: 1, roughness: 0.22, side: THREE.DoubleSide });
const onCan = (r: number, a: number, y: number) => new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r);
const shade = (o: THREE.Object3D) => { o.traverse((m) => { if ((m as THREE.Mesh).isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; };

export class Tin3D {
  g = new THREE.Group(); body = new THREE.Group(); lid = new THREE.Group();
  private eyes: THREE.Group[] = []; private label: THREE.MeshPhysicalMaterial; private blinkAt = 2 + Math.random() * 3;
  constructor(hex: string) {
    const m = metal(), pts: [number, number][] = [[0, -1.2], [0.9, -1.2], [0.94, -1.27], [1.03, -1.28], [1.06, -1.23], [1.04, -1.17], [0.985, -1.13]];
    for (let i = 0; i < 4; i++) pts.push([0.985, -1.1 + i * 0.065], [0.95, -1.07 + i * 0.065]);
    pts.push([0.985, -0.84], [0.985, 0.84]);
    for (let i = 0; i < 4; i++) pts.push([0.95, 0.87 + i * 0.065], [0.985, 0.9 + i * 0.065]);
    pts.push([0.985, 1.13], [1.04, 1.17], [1.06, 1.23], [1.03, 1.28], [0.96, 1.27], [0.945, 1.2], [0.945, -1.1], [0, -1.1]);
    this.body.add(new THREE.Mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 72), m));
    this.label = new THREE.MeshPhysicalMaterial({ map: labelArt(hex), roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.25 });
    const lab = new THREE.Mesh(new THREE.CylinderGeometry(0.997, 0.997, 1.7, 72, 1, true), this.label); lab.rotation.y = Math.PI; this.body.add(lab);
    const ink = new THREE.MeshPhysicalMaterial({ color: "#26363d", roughness: 0.12, clearcoat: 1 });
    for (const s of [-1, 1]) {
      const e = new THREE.Group(), b = new THREE.Mesh(new THREE.SphereGeometry(0.115, 28, 20), ink), h = new THREE.Mesh(new THREE.SphereGeometry(0.034, 12, 10), new THREE.MeshBasicMaterial({ color: "#fff" }));
      b.scale.z = 0.55; h.position.set(0.035, 0.045, 0.05); e.add(b, h); e.userData.a = s * 0.33; this.eyes.push(e); this.body.add(e);
    }
    const smile = new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => { const k = i / 6 - 1; return onCan(1.0, k * 0.2, -0.36 + k * k * 0.12); }));
    this.body.add(new THREE.Mesh(new THREE.TubeGeometry(smile, 32, 0.027, 10), ink));
    for (const k of [-1, 1]) { const c = new THREE.Mesh(new THREE.SphereGeometry(0.027, 10, 8), ink); c.position.copy(onCan(1.0, k * 0.2, -0.24)); this.body.add(c); }
    const top = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.3, 0], [0.33, 0.022], [0.38, 0.022], [0.41, 0], [0.68, 0], [0.71, 0.026], [0.77, 0.026], [0.8, 0], [0.91, 0], [0.94, 0.05]].map(([x, y]) => new THREE.Vector2(x, y)), 64), m);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.04, 12, 36), m); ring.rotation.x = Math.PI / 2; ring.scale.y = 1.2; ring.position.set(0, 0.07, 0.3);
    const tab = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.05, 0.24, 3, 0.02), m); tab.position.set(0, 0.07, 0.62);
    const lidIn = new THREE.Group(); lidIn.add(top, ring, tab); lidIn.position.z = 0.93;
    this.lid.add(lidIn); this.lid.position.set(0, 1.2, -0.93); this.body.add(this.lid);
    this.g.add(this.body); shade(this.g); lab.receiveShadow = false; this.look(0, 0, 0);
  }
  paint(hex: string) { this.label.map?.dispose(); this.label.map = labelArt(hex); }
  look(x: number, y: number, t: number) {
    if (t > this.blinkAt + 0.16) this.blinkAt = t + 2 + Math.random() * 4;
    const shut = t > this.blinkAt ? 0.1 : 1;
    for (const e of this.eyes) { const a = e.userData.a + x * 0.09; e.position.copy(onCan(1.0, a, 0.08 + y * 0.07)); e.rotation.y = a; e.scale.y = shut; }
  }
}

export function plate(text: string, w: number, h: number, bg: string, size: number, center = false) {
  const g = new THREE.Group(), W = 640, H = Math.round((W * h) / w);
  const box = new THREE.Mesh(new RoundedBoxGeometry(w, h, center ? 0.36 : 0.05, 5, center ? 0.14 : 0.024), new THREE.MeshPhysicalMaterial({ color: bg, roughness: 0.4, clearcoat: 0.6, clearcoatRoughness: 0.3 }));
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.6, map: tex(W, H, (c) => {
    c.fillStyle = NAVY; c.textBaseline = "middle";
    if (center) { c.textAlign = "center"; c.font = `${size}px ${BIG}`; c.fillText(text, W / 2, H / 2); } else { c.font = `${size}px ${BIG}`; wrap(c, text, 48, 84, W - 90, size * 1.05); }
  }) }));
  face.position.z = center ? 0.183 : 0.027; g.add(shade(box), face); return g;
}

export function pencil() {
  const g = new THREE.Group(), add = (geo: THREE.BufferGeometry, color: string, y: number, o = {}) => { const m = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color, roughness: 0.35, clearcoat: 0.7, flatShading: true, ...o })); m.position.y = y; g.add(m); };
  add(new THREE.ConeGeometry(0.045, 0.13, 18).rotateX(Math.PI), NAVY, 0.065); add(new THREE.CylinderGeometry(0.15, 0.045, 0.32, 18), "#EBC593", 0.29, { flatShading: false, clearcoat: 0 });
  add(new THREE.CylinderGeometry(0.15, 0.15, 1.75, 6), RED, 1.325); add(new THREE.CylinderGeometry(0.155, 0.155, 0.2, 24), "#dde4e8", 2.3, { metalness: 1, flatShading: false }); add(new THREE.CylinderGeometry(0.14, 0.15, 0.2, 24), "#E0A9A6", 2.5, { flatShading: false, clearcoat: 0 });
  return shade(g) as THREE.Group;
}

/** Turns flat SVG paths into tubes that can be drawn on from start to end. */
export function sketch(paths: string[]) {
  const g = new THREE.Group(), mat = new THREE.MeshPhysicalMaterial({ color: NAVY, roughness: 0.3, clearcoat: 0.6 }), parts: { m: THREE.Mesh; c: THREE.CatmullRomCurve3; n: number; from: number; len: number }[] = [];
  let total = 0;
  for (const d of paths) {
    const p = document.createElementNS("http://www.w3.org/2000/svg", "path"); p.setAttribute("d", d);
    const len = p.getTotalLength(), k = Math.max(6, Math.round(len / 9)), v: THREE.Vector3[] = [];
    for (let i = 0; i <= k; i++) { const q = p.getPointAtLength((len * i) / k); v.push(new THREE.Vector3((q.x - 200) / 80 + Math.sin(i * 0.9) * 0.009, (165 - q.y) / 80 + Math.cos(i * 0.7) * 0.009, Math.sin(i * 0.5) * 0.03)); }
    const c = new THREE.CatmullRomCurve3(v, false, "centripetal"), seg = k * 3, m = new THREE.Mesh(new THREE.TubeGeometry(c, seg, 0.05, 8), mat);
    m.castShadow = true; g.add(m); parts.push({ m, c, n: seg * 48, from: total, len }); total += len;
  }
  const tip = new THREE.Vector3();
  const set = (t: number) => {
    const at = t * total;
    for (const s of parts) { const k = THREE.MathUtils.clamp((at - s.from) / s.len, 0, 1); s.m.visible = k > 0; s.m.geometry.setDrawRange(0, Math.floor((s.n * k) / 48) * 48); if (at >= s.from && k > 0) s.c.getPoint(k, tip); if (t === 0) s === parts[0] && s.c.getPoint(0, tip); }
    return tip;
  };
  return { g, set };
}

/** The red string. Rebuilt every frame from its two ends. */
export class Rope {
  mesh: THREE.Mesh; amp = 0; pull = new THREE.Vector2(); private seg = 56; private rad = 8; private p = new THREE.Vector3(); private q = new THREE.Vector3();
  constructor() {
    const geo = new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(), new THREE.Vector3(1, 0, 0)), this.seg, 0.05, this.rad);
    const map = tex(64, 64, (c) => { c.fillStyle = "#D98B74"; c.fillRect(0, 0, 64, 64); c.strokeStyle = "#B9674F"; c.lineWidth = 13; for (const o of [-64, 0, 64]) { c.beginPath(); c.moveTo(o, 64); c.lineTo(o + 64, 0); c.stroke(); } });
    map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(26, 1);
    this.mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, roughness: 0.75 })); this.mesh.castShadow = true; this.mesh.frustumCulled = false;
  }
  at(a: THREE.Vector3, b: THREE.Vector3, sag: number, t: number, k: number, out: THREE.Vector3) {
    out.lerpVectors(a, b, k); out.y += -sag * 4 * k * (1 - k) + this.amp * Math.sin(k * Math.PI * 3) * Math.sin(t * 34) + this.pull.y * Math.sin(k * Math.PI); out.x += this.pull.x * Math.sin(k * Math.PI); out.z += Math.abs(this.pull.y) * 0.8 * Math.sin(k * Math.PI); return out;
  }
  update(a: THREE.Vector3, b: THREE.Vector3, sag: number, grow: number, t: number, thick: number) {
    this.mesh.visible = grow > 0.005; if (!this.mesh.visible) return;
    this.amp *= 0.955;
    const pos = this.mesh.geometry.attributes.position as THREE.BufferAttribute, nor = this.mesh.geometry.attributes.normal as THREE.BufferAttribute;
    let n = 0;
    for (let i = 0; i <= this.seg; i++) {
      const k = (i / this.seg) * grow; this.at(a, b, sag, t, k, this.p); this.at(a, b, sag, t, k + 0.01, this.q).sub(this.p);
      const l = Math.hypot(this.q.x, this.q.y) || 1, nx = -this.q.y / l, ny = this.q.x / l;
      for (let j = 0; j <= this.rad; j++) { const w = (j / this.rad) * Math.PI * 2, s = Math.sin(w), c = Math.cos(w); nor.setXYZ(n, nx * c, ny * c, s); pos.setXYZ(n, this.p.x + nx * c * 0.055 * thick, this.p.y + ny * c * 0.055 * thick, this.p.z + s * 0.055 * thick); n++; }
    }
    pos.needsUpdate = nor.needsUpdate = true;
  }
}
export function heart() {
  const s = new THREE.Shape(); s.moveTo(0, -0.3); s.bezierCurveTo(-0.55, 0.05, -0.36, 0.45, 0, 0.18); s.bezierCurveTo(0.36, 0.45, 0.55, 0.05, 0, -0.3);
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelSize: 0.06, bevelThickness: 0.07, bevelSegments: 6, curveSegments: 20 }).center(), new THREE.MeshPhysicalMaterial({ color: "#D9868A", roughness: 0.15, clearcoat: 1 }));
  m.castShadow = true; return m;
}
export function dispose(scene: THREE.Scene, r: THREE.WebGLRenderer) {
  scene.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); const k = m.material as THREE.MeshStandardMaterial | undefined; k?.map?.dispose(); k?.dispose?.(); });
  r.dispose();
}
