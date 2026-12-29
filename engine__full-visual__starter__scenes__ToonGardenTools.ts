// What stands about in a garden that is used: watering can, wheelbarrow, bird bath, football, low solar lights, and the washing line
// with block-printed cloth. 1 unit = 10 cm.
// @ts-ignore three ships no types here
import * as THREE from "three";
import { canvasTex, mesh, newId, rng, shade, toon } from "./ToonCore";
import { K, part, group, bake, prism, board, lathe, rod, disc, bolt, slab, turned } from "./ToonYardKit";
import { dress } from "./ToonPlaceMat";
import { mound } from "./ToonGardenBeds";

const H = Math.PI / 2;

/** Galvanised can in sky blue, spout to +x. */
export const wateringCan = () => {
  const C = "#3f9fd0", D = shade(C, 0.78), p: THREE.Object3D[] = [part(lathe([[0, 0.05], [1.2, 0.05], [1.26, 0.12], [1.2, 0.2], [1.12, 2.1], [1.2, 2.16], [1.18, 2.26], [1.02, 2.3], [0.95, 2.1]], 40, 0.7), C, K.gloss), part(disc(0.96, 0.02, 28), "#24566e", 0, [0, 2.12, 0]), part(prism([[-1, 0], [1, 0], [0.9, 0.45], [0.66, 0.76], [0.28, 0.97], [-0.28, 0.97], [-0.66, 0.76], [-0.9, 0.45]], 0.08, 0.02), C, K.gloss, [0.08, 2.27, 0], [-H, 0, -H])];
  for (const y of [0.75, 1.55]) p.push(part(lathe([[1.19 - y * 0.035, y - 0.06], [1.24 - y * 0.035, y], [1.19 - y * 0.035, y + 0.06]], 40), D, K.gloss));
  p.push(part(new THREE.CylinderGeometry(0.15, 0.3, 3.0, 18), C, K.gloss, [2.05, 1.75, 0], [0, 0, -0.85]), part(lathe([[0.15, 0], [0.5, 0.5], [0.52, 0.56], [0, 0.66]], 26), "#e8b53c", K.gloss, [3.15, 2.72, 0], [0, 0, -0.85]), part(rod([[1.02, 1.95, 0], [1.6, 2.1, 0], [2.3, 2.2, 0]], 0.05, 8, 6), D, K.gloss), part(rod([[0.6, 2.2, 0], [0.4, 3.3, 0], [-0.7, 3.4, 0], [-1.7, 2.6, 0], [-1.65, 1.2, 0], [-1.1, 0.7, 0]], 0.12, 40, 8), D, K.gloss));
  // holes in the rose, a rivet each side of the handle's foot
  const n = new THREE.Vector3(Math.sin(0.85), Math.cos(0.85), 0), v = new THREE.Vector3(-n.y, n.x, 0); for (let i = 0; i < 9; i++) { const a = i * 2.4, R = 0.13 * Math.sqrt(i), q = new THREE.Vector3(3.15, 2.72, 0).addScaledVector(n, 0.64).addScaledVector(v, Math.cos(a) * R); p.push(part(disc(0.035, 0.03, 8), "#6e4f12", 0, [q.x, q.y, Math.sin(a) * R], [0, 0, -0.85], { soft: true })); }
  for (const z of [-0.14, 0.14]) p.push(part(new THREE.SphereGeometry(0.055, 8, 6), "#dfe8ec", K.gloss, [-1.17, 0.72, z])); return dress(bake(group(p), "watering-can"));
};

/** Steel barrow, wheel to +x, handles to -x: a pressed tray with a rolled rim, bolted to bent tube; soil and seedlings in it, a spade stuck in. */
export const wheelbarrow = () => {
  const p: THREE.Object3D[] = [], C = "#2f9a5f", tube = "#e9edf0", dark = "#2e3238";
  // tray: a tapered tub, four walls and a floor from one ring to the next
  const ring = (x0: number, x1: number, z: number, y: number, r: number): number[][] => { const o: number[][] = []; for (const [cx, cz, a0] of [[x1 - r, z - r, 0], [x0 + r, z - r, 1], [x0 + r, -z + r, 2], [x1 - r, -z + r, 3]] as const) for (let i = 0; i <= 5; i++) { const a = (a0 + i / 5) * H; o.push([cx + Math.cos(a) * r, y, cz + Math.sin(a) * r]); } return o; };
  const lo = ring(-2.6, 2.2, 1.7, 3.3, 0.6), hi = ring(-4.0, 4.4, 2.9, 6.2, 0.9), inn = ring(-3.88, 4.28, 2.78, 6.2, 0.85), dn = ring(-2.5, 2.1, 1.6, 3.5, 0.55), P: number[] = [], X: number[] = [], n = lo.length;
  for (const q of [lo, hi, inn, dn]) for (const v of q) P.push(v[0]!, v[1]!, v[2]!); for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = k * n; X.push(a + i, a + n + i, a + j, a + j, a + n + i, a + n + j); }
  const c = P.length / 3; P.push(-0.2, 3.3, 0); for (let i = 0; i < n; i++) X.push(c, i, (i + 1) % n);
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setIndex(X); g.computeVertexNormals(); p.push(part(g, C, K.gloss));
  p.push(part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hi.map((v) => new THREE.Vector3(v[0]! * 1.0, v[1]!, v[2]!)), true), 90, 0.13, 8, true), shade(C, 1.1), K.gloss));
  for (const s of [-1, 1]) for (const x of [-1.6, 0.2, 2]) p.push(part(rod([[x, 3.6, s * 1.87], [x * 1.25, 5.7, s * 2.72]], 0.07, 3, 6), shade(C, 0.86), K.gloss));
  // frame, legs, wheel in its fork
  for (const s of [-1, 1]) {
    p.push(part(rod([[-9.2, 6.1, s * 2.1], [-6.2, 4.7, s * 2.0], [-2.6, 3.1, s * 1.55], [2.2, 2.7, s * 0.95], [5.2, 1.75, s * 0.62]], 0.17, 40, 9), tube, K.gloss), part(rod([[-9.35, 6.17, s * 2.1], [-7.6, 5.35, s * 2.06]], 0.26, 4, 10), dark, K.plain));
    p.push(part(rod([[-3.6, 3.45, s * 1.68], [-3.9, 0.35, s * 1.95], [-3.2, 0.12, s * 1.95], [-1.2, 2.95, s * 1.4]], 0.15, 30, 8), tube, K.gloss), part(rod([[3.0, 4.3, s * 1.9], [3.6, 2.5, s * 0.85], [4.4, 2.0, s * 0.72]], 0.12, 14, 8), tube, K.gloss));
    p.push(bolt([-1.9, 3.0, s * 1.68], [0, s > 0 ? 0 : Math.PI, 0]), bolt([5.2, 1.75, s * 0.78], [0, s > 0 ? 0 : Math.PI, 0], true)); for (let i = 0; i < 4; i++) p.push(part(new THREE.TorusGeometry(0.27, 0.035, 5, 14), "#474d55", K.plain, [-9 + i * 0.36, 6.01 - i * 0.17, s * (2.1 - i * 0.01)], [0, H, 0.45]));
  }
  p.push(part(rod([[-3.5, 1.7, -1.8], [-3.5, 1.7, 1.8]], 0.12, 2, 8), tube, K.gloss));
  p.push(group([part(new THREE.TorusGeometry(1.36, 0.4, 14, 40), dark, K.plain), part(lathe([[0.3, -0.24], [1.05, -0.3], [1.12, -0.2], [1.12, 0.2], [1.05, 0.3], [0.3, 0.24]], 34), "#f2c53d", K.gloss, [0, 0, 0], [H, 0, 0]), part(disc(0.32, 0.8, 18), tube, K.gloss, [0, 0, 0], [H, 0, 0]), ...Array.from({ length: 26 }, (_, i) => { const a = (i / 26) * 6.283; return part(board(0.12, 0.62, 0.12, 0.02), "#43484f", K.plain, [Math.cos(a) * 1.74, Math.sin(a) * 1.74, 0], [H, 0, 0]); })], [5.2, 1.76, 0]));
  // the load
  p.push(part(new THREE.SphereGeometry(1, 26, 10, 0, 6.2832, 0, H), "#80522f", K.soil, [0.15, 5.7, 0], [0, 0, 0], { s: [3.7, 1.15, 2.4] })); const r = rng(8); for (let i = 0; i < 22; i++) { const a = r() * 6.28, q = r(); p.push(part(new THREE.SphereGeometry(0.2, 7, 5), i % 3 ? "#6a4226" : "#a3714a", K.soil, [0.15 + Math.cos(a) * q * 3, 5.75 + 1.1 * Math.sqrt(1 - q * q), Math.sin(a) * q * 1.9], [r(), r(), 0], { s: 0.6 + r() * 0.7 })); }
  for (const [x, z, s] of [[1.6, 0.6, 0.85], [2.3, -0.8, 0.7], [0.6, -0.9, 0.75]] as const) { const m = mound(31 + x * 10, s, s, s, { size: 0.36, y: s * 0.2, lo: 0 }); m.position.set(x, 6.5, z); p.push(m); }
  p.push(group([part(prism([[-0.75, 0], [-0.62, -1.5], [0, -2.1], [0.62, -1.5], [0.75, 0]].reverse(), 0.1, 0.03), "#cfd8dd", K.gloss, [0, 0, 0], [0, 0, 0]), part(rod([[0, -0.6, 0.05], [0, 0.6, 0.08], [0, 4.4, 0]], 0.15, 8, 9), "#d49a5c", K.wood, [0, 0, 0], [0, 0, 0], { ax: "y" }), part(rod([[-0.55, 5.2, 0], [-0.45, 4.7, 0], [0, 4.35, 0], [0.45, 4.7, 0], [0.55, 5.2, 0]], 0.11, 20, 7), "#d49a5c", K.wood), part(rod([[-0.68, 5.2, 0], [0.68, 5.2, 0]], 0.16, 2, 9), "#e5432f", K.gloss)], [-1.7, 6.9, 0.2], [0.12, 0.7, 0.42]));
  return dress(bake(group(p), "wheelbarrow"));
};

/** Turned sandstone, water to the brim: rim at y 7.9, radius 3. */
export const birdBath = () => {
  const c = "#efd9ae", p: THREE.Object3D[] = [part(board(3.9, 3.9, 0.55, 0.1), c, K.concrete, [0, 0.27, 0], [-H, 0, 0]), part(turned([[0, 0.5], [1.5, 0.52], [1.62, 0.8], [1.35, 1.12], [0.8, 1.45], [0.66, 2.1], [0.95, 2.9], [1.0, 3.5], [0.72, 4.5], [0.6, 5.3], [0.8, 5.75], [1.1, 6.0], [0, 6.05]], 40, 90), c, K.concrete)];
  for (const [y, R] of [[1.4, 0.86], [5.5, 0.72]] as const) p.push(part(new THREE.TorusGeometry(R, 0.13, 8, 34), shade(c, 1.05), K.concrete, [0, y, 0], [H, 0, 0]));
  p.push(part(lathe([[0, 5.9], [1.2, 6.0], [2.3, 6.6], [2.95, 7.35], [3.05, 7.7], [2.98, 7.9], [2.76, 7.9], [2.66, 7.6], [2.2, 7.1], [0, 6.8]], 54, 0.6), shade(c, 1.03), K.concrete), part(disc(2.68, 0.05, 48), "#58bcd8", K.plain, [0, 7.52, 0]), part(new THREE.TorusGeometry(2.42, 0.035, 5, 48), "#d9f4f8", K.plain, [0, 7.55, 0], [H, 0, 0], { soft: true }));
  for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283; p.push(part(new THREE.SphereGeometry(0.17, 14, 10), shade(c, 0.93), K.concrete, [Math.cos(a) * 2.86, 7.22, Math.sin(a) * 2.86], [0, 0, 0], { s: [1, 1.3, 1] })); }
  for (const [R, a, l] of [[0.62, 0, 6.28], [1.12, 0.6, 2.3], [1.12, 3.6, 1.7], [1.65, 1.9, 1.1]] as const) p.push(part(new THREE.TorusGeometry(R, 0.03, 4, 40, l), "#c9eef5", K.plain, [0.5, 7.555, 0.5], [H, 0, a], { soft: true }));
  return dress(bake(group(p), "bird-bath"));
};

/** A real football: twelve dark pentagons, twenty white hexagons, each panel swelling between its seams. Radius 1.1. */
export const football = () => {
  const ico = new THREE.IcosahedronGeometry(1, 0).attributes.position, vs: THREE.Vector3[] = [], faces: number[][] = [];
  for (let i = 0; i < ico.count; i += 3) faces.push([0, 1, 2].map((k) => { const v = new THREE.Vector3().fromBufferAttribute(ico, i + k); let j = vs.findIndex((q) => q.distanceTo(v) < 1e-3); if (j < 0) j = vs.push(v) - 1; return j; }));
  const third = (a: number, b: number) => vs[a]!.clone().lerp(vs[b]!, 1 / 3), panel = (poly: THREE.Vector3[], c: string) => {
    const mid = poly.reduce((s, v) => s.add(v), new THREE.Vector3()).divideScalar(poly.length); poly = poly.map((v) => ({ v, a: 0 })).map(({ v }) => { const n = mid.clone().normalize(), e = poly[0]!.clone().sub(mid).normalize(), f = n.clone().cross(e), d = v.clone().sub(mid); return { v, a: Math.atan2(d.dot(f), d.dot(e)) }; }).sort((a, b) => a.a - b.a).map((q) => q.v);
    const P: number[] = [], N: number[] = [], X: number[] = [], R = 5, S = 4, m = poly.length * S, put = (v: THREE.Vector3, k: number) => { const n = v.clone().normalize(), q = n.clone().multiplyScalar(1.1 * (1 + 0.012 - 0.03 * k ** 8)); P.push(q.x, q.y, q.z); N.push(n.x, n.y, n.z); };
    put(mid, 0); for (let r = 1; r <= R; r++) for (let i = 0; i < m; i++) { const a = poly[Math.floor(i / S)]!, b = poly[(Math.floor(i / S) + 1) % poly.length]!; put(mid.clone().lerp(a.clone().lerp(b, (i % S) / S), r / R), r / R); }
    for (let i = 0; i < m; i++) { const j = (i + 1) % m; X.push(0, 1 + i, 1 + j); for (let r = 0; r < R - 1; r++) { const a = 1 + r * m; X.push(a + i, a + m + i, a + j, a + j, a + m + i, a + m + j); } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setIndex(X); return part(g, c, K.gloss);
  };
  const p: THREE.Object3D[] = vs.map((_, i) => panel(faces.filter((f) => f.includes(i)).flatMap((f) => f.filter((j) => j !== i)).filter((j, k, l) => l.indexOf(j) === k).map((j) => third(i, j)), "#2d3a55"));
  for (const [a, b, c] of faces as [number, number, number][]) p.push(panel([third(a, b), third(b, a), third(b, c), third(c, b), third(c, a), third(a, c)], "#fffdf6"));
  return dress(bake(group(p, [0, 1.1, 0], [0.5, 0.3, 0.6]), "football"));
};

/** A low solar light: spike, brushed post, ribbed lamp glass, a cap with its little panel. 4.2 high. */
export const solarLight = () => {
  const m = "#3b4450", p: THREE.Object3D[] = [part(lathe([[0, 0], [0.5, 0], [0.5, 0.1], [0.24, 0.3], [0.2, 0.5], [0, 0.5]], 20), m, K.gloss), part(disc(0.17, 2.2, 16), "#b9c4cb", K.gloss, [0, 1.5, 0]), part(lathe([[0, 2.5], [0.36, 2.52], [0.5, 2.7], [0.46, 2.8], [0, 2.8]], 24), m, K.gloss), part(lathe([[0.42, 2.78], [0.5, 2.95], [0.5, 3.55], [0.42, 3.7]], 24), "#fff1b8", K.gloss)];
  for (let i = 0; i < 6; i++) p.push(part(rod([[Math.cos(i * 1.047) * 0.52, 2.78, Math.sin(i * 1.047) * 0.52], [Math.cos(i * 1.047) * 0.52, 3.72, Math.sin(i * 1.047) * 0.52]], 0.04, 2, 5), m));
  p.push(part(lathe([[0, 3.68], [0.82, 3.68], [0.86, 3.78], [0.7, 3.95], [0.52, 4.05], [0, 4.06]], 28, 0.5), m, K.gloss), part(board(0.62, 0.62, 0.05, 0.01), "#2a5da0", K.gloss, [0, 4.08, 0], [-H, 0, 0]), ...[-0.1, 0.1].flatMap((d) => [part(board(0.6, 0.02, 0.01, 0.002), "#a9c8e8", 0, [0, 4.112, d], [-H, 0, 0], { soft: true }), part(board(0.6, 0.02, 0.01, 0.002), "#a9c8e8", 0, [d, 4.112, 0], [-H, 0, H], { soft: true })]));
  return dress(bake(group(p), "solar-light"));
};

// ---- the washing line ------------------------------------------------------------------------------------------------
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
type Draw = (c: CanvasRenderingContext2D, w: number, h: number) => void;
const petals = (c: CanvasRenderingContext2D, x: number, y: number, r: number, n: number, a: string, d: string) => { c.fillStyle = a; for (let i = 0; i < n; i++) { c.save(); c.translate(x, y); c.rotate((i / n) * 6.2832); c.beginPath(); c.moveTo(0, -r * 0.24); c.quadraticCurveTo(r * 0.34, -r * 0.6, 0, -r); c.quadraticCurveTo(-r * 0.34, -r * 0.6, 0, -r * 0.24); c.fill(); c.restore(); } c.fillStyle = d; c.beginPath(); c.arc(x, y, r * 0.2, 0, 7); c.fill(); };
/** a paisley: a round body with a curled tip, a line inside, dots round it */
const paisley = (c: CanvasRenderingContext2D, x: number, y: number, s: number, turn: number, a: string, d: string) => { c.save(); c.translate(x, y); c.rotate(turn); c.scale(s, s); c.fillStyle = a; c.beginPath(); c.moveTo(0, 36); c.bezierCurveTo(-34, 34, -34, -8, -8, -26); c.bezierCurveTo(4, -36, 20, -40, 26, -28); c.bezierCurveTo(14, -30, 10, -20, 18, -8); c.bezierCurveTo(34, 16, 26, 36, 0, 36); c.fill(); c.strokeStyle = d; c.lineWidth = 4; c.beginPath(); c.moveTo(-2, 26); c.bezierCurveTo(-20, 22, -20, -2, -4, -14); c.stroke(); c.fillStyle = d; c.beginPath(); c.arc(3, 12, 6, 0, 7); c.fill(); c.restore(); };
const INDIGO: Draw = (c, w, h) => {
  const cr = "#fff3d6", red = "#f0603c", b = 116; c.fillStyle = "#2b5aa8"; c.fillRect(0, 0, w, h);
  for (let j = 0, y = b + 92; y < h - b - 30; j++, y += 122) for (let i = 0; i < 6; i++) { const x = b + ((w - 2 * b) * (i + (j % 2 ? 1 : 0.5))) / 6; if (x > w - b - 30) continue; (i + j) % 2 ? paisley(c, x, y, 0.98, j % 2 ? 0.4 : -0.4, cr, "#2b5aa8") : petals(c, x, y, 46, 8, cr, red); }
  c.fillStyle = red; c.fillRect(0, 0, w, b - 26); c.fillRect(0, h - b + 26, w, b); c.fillRect(0, 0, b - 26, h); c.fillRect(w - b + 26, 0, b, h); c.strokeStyle = cr; for (const [q, l] of [[b - 24, 9], [b - 6, 4]] as const) { c.lineWidth = l; c.strokeRect(q, q, w - 2 * q, h - 2 * q); }
  const m = (b - 26) / 2; for (let i = 0; i <= 11; i++) for (const y of [m, h - m]) petals(c, m + ((w - 2 * m) * i) / 11, y, 32, 6, cr, "#2b5aa8"); const n = Math.round(((h - 2 * m) / (w - 2 * m)) * 11); for (let i = 1; i < n; i++) for (const x of [m, w - m]) petals(c, x, m + ((h - 2 * m) * i) / n, 32, 6, cr, "#2b5aa8");
};
const WHITE: Draw = (c, w, h) => { c.fillStyle = "#fffaf0"; c.fillRect(0, 0, w, h); for (let j = 0, y = 70; y < h - 210; j++, y += 118) for (let i = 0; i < 5; i++) petals(c, ((i + (j % 2 ? 1 : 0.5)) * w) / 5, y, 36, 5, j % 2 ? "#2f8fa8" : "#f0603c", "#ffc93a"); c.fillStyle = "#2f8fa8"; c.fillRect(0, h - 170, w, 110); c.fillRect(0, h - 40, w, 14); for (let i = 0; i < 8; i++) paisley(c, ((i + 0.5) * w) / 8, h - 114, 0.95, 0.2, "#fffaf0", "#2f8fa8"); };
const TOWEL: Draw = (c, w, h) => { c.fillStyle = "#f4693f"; c.fillRect(0, 0, w, h); c.fillStyle = "#fff3d6"; for (const y of [0.1, 0.16, 0.72, 0.78, 0.84]) c.fillRect(0, y * h, w, h * 0.03); c.strokeStyle = "rgba(255,255,255,.16)"; c.lineWidth = 4; for (let y = 0; y < h; y += 16) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } };
/** Two posts 17 apart along x, the line between their T-bars at y 11.7. Four cloths: they hang in folds, swell and fall with the breeze towards +z. */
export const washingLine = () => {
  const x0 = -8.5, x1 = 8.5, Y = 11.7, g = new THREE.Group(), P: THREE.Object3D[] = [], M = "#f3f6f5", wd = "#d49a5c", sag = (x: number) => Y - 0.75 * (1 - ((2 * (x - x0)) / (x1 - x0) - 1) ** 2);
  for (const x of [x0, x1]) { P.push(part(disc(0.27, 12.2, 20), M, K.gloss, [x, 6.1, 0]), part(lathe([[0.275, 0.9], [0.3, 0.95], [0.3, 2.2], [0.275, 2.25]], 20), "#2f8fa8", K.gloss, [x, 0, 0]), part(lathe([[0, 0.24], [0.22, 0.2], [0.33, 0.06], [0.33, 0]], 22), "#2f8fa8", K.gloss, [x, 12.2, 0]), part(lathe([[0, 0.5], [0.6, 0.45], [0.95, 0.1], [1, 0]], 26), "#dcd2bb", K.concrete, [x, 0, 0]), part(rod([[x, Y, -1.9], [x, Y, 1.9]], 0.18, 4, 12), M, K.gloss), ...[-1.7, 0, 1.7].map((d) => part(new THREE.TorusGeometry(0.16, 0.05, 8, 18), "#e8b53c", K.gloss, [x, Y + 0.26, d], [0, H, 0]))); for (const s of [-1, 1]) P.push(part(rod([[x, Y - 2, 0], [x, Y, s * 1.5]], 0.1, 4, 8), M, K.gloss)); }
  for (const z of [-1.7, 0, 1.7]) P.push(part(rod(Array.from({ length: 13 }, (_, i) => { const x = x0 + ((x1 - x0) * i) / 12; return [x, z ? Y - 0.3 * (1 - (x / x1) ** 2) : sag(x), z]; }), 0.05, 60, 6), "#f7ecd2"));
  const cloths = ([[-2.5, 6.6, 7.4, INDIGO], [3.4, 4.2, 5.4, WHITE], [6.9, 1.7, 3.6, TOWEL], [-7.2, 1.6, 2.3, TOWEL]] as const).map(([cx, w, h, draw], k) => {
    const geo = new THREE.PlaneGeometry(w, h, 30, 22), m = mesh(geo, toon("#ffffff", { map: canvasTex(1024, Math.round((1024 * h) / w), (c) => draw(c, 1024, c.canvas.height)), side: THREE.DoubleSide }), { id: newId() }); m.frustumCulled = false; g.add(m);
    for (const q of w > 3 ? [0.03, 0.36, 0.68, 0.97] : [0.08, 0.92]) { const x = cx - w / 2 + q * w; P.push(...[-0.07, 0.07].map((z) => part(slab([[-0.09, -0.05], [0.09, -0.05], [0.08, 0.05], [-0.08, 0.05]], 0.66, 0.02, 14, 2), wd, K.wood, [x, sag(x) - 0.42, z], [z * 1.2, 0, 0])), part(new THREE.TorusGeometry(0.1, 0.03, 5, 12), "#8d979f", K.plain, [x, sag(x) - 0.05, 0], [0, H, 0])); }
    return (t: number, wind: number) => { const p = geo.attributes.position, dy = h / 22, blow = wind * (0.3 + 0.16 * Math.sin(t * 1.1 + k * 0.7) + 0.09 * Math.sin(t * 2.3 + k * 2));
      for (let i = 0; i <= 30; i++) { const u = i / 30, x = cx + (u - 0.5) * w; let y = sag(x) + 0.04, d = 0; for (let j = 0; j <= 22; j++) { const v = j / 22, fold = Math.sin(u * w * 2.1 + k + v * 1.2) * 0.17 * Math.sqrt(v) * (1.1 - 0.5 * clamp(wind)); p.setXYZ(j * 31 + i, x - (u - 0.5) * 0.06 * v * w, y, d + fold); const th = blow * (0.5 + 0.9 * v) + wind * 0.2 * v * Math.sin(v * 5 - t * 4.2 + u * 2.4 + k * 2); y -= Math.cos(th) * dy; d += Math.sin(th) * dy; } }
      p.needsUpdate = true; geo.computeVertexNormals(); };
  });
  const posts = dress(bake(group(P), "washing-line")); posts.frustumCulled = false; g.add(posts); g.name = "washing-line";
  const set = (t: number, wind: number) => cloths.forEach((c) => c(t, wind)); set(0, 1); return { group: g, set };
};
