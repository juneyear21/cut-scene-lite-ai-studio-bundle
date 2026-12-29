// Where people sit in the garden: red slatted chairs, a small side table, the picnic table with its jug and
// mangoes, a teak bench with a cushion. Joints, screws and bolts where a carpenter puts them. 1 unit = 10 cm.
// @ts-ignore three ships no types here
import * as THREE from "three";
import { shade } from "./ToonCore";
import { K, part, group, bake, prism, board, lathe, rod, disc, screwHead, bolt, slab } from "./ToonYardKit";
import { dress } from "./ToonPlaceMat";

type P3 = [number, number, number];
const H = Math.PI / 2, CH = ["#dc3f36", "#d0372f", "#e54b40", "#d63a32", "#e0443a"];
/** A slat with a rounded top, foot at the origin, standing up y. */
const slat = (w: number, l: number, w2 = w) => { const p = [[-w / 2, 0], [w / 2, 0]], r = w2 / 2; for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI; p.push([Math.cos(a) * r, l - r * 0.6 + Math.sin(a) * r * 0.6]); } return prism(p, 0.22, 0.035); };
/** The Adirondack chair, seat towards +z. */
export const chair = () => {
  const p: THREE.Object3D[] = [], add = (g: THREE.BufferGeometry, i: number, at: P3, rot: P3 = [0, 0, 0], ax: "x" | "y" = "x") => p.push(part(g, CH[i % 5]!, K.painted, at, rot, { ax }));
  for (const s of [-1, 1]) { add(prism([[-4.6, 0], [-3.7, 0], [2.3, 2.75], [3.0, 2.75], [3.0, 3.75], [2.1, 3.85], [-0.4, 3.0]], 0.36), 1, [s * 2.35, 0, 0], [0, -H, 0]); add(board(5.7, 0.95, 0.36), 2, [s * 2.72, 2.85, 2.45], [0, H, H]); add(board(4.2, 0.85, 0.3), 3, [s * 2.72, 3.55, -2.1], [0, H, H * 0.94]); }
  const seat = [[2.95, 3.3, H - 0.1], [2.62, 3.92, 0.06], [1.86, 3.86, 0.16], [1.12, 3.68, 0.27], [0.4, 3.45, 0.33], [-0.32, 3.18, 0.35], [-1.04, 2.92, 0.35]] as P3[];
  seat.forEach(([z, y, a], i) => { add(board(5.1, 0.68, 0.22), i, [0, y, z], [-H - a, 0, 0]); if (i) for (const s of [-1, 1]) p.push(screwHead(0.075, [s * 2.35, y + 0.11, z], [-a, 0, 0], i)); });
  const b: THREE.Object3D[] = []; for (let i = -3; i <= 3; i++) { b.push(part(slat(0.62, 8.3 - i * i * 0.27, 0.84), CH[(i + 5) % 5]!, K.painted, [i * 0.68, 0, 0], [0, 0, -i * 0.052], { ax: "y" })); for (const y of [1.0, 4.6]) b.push(screwHead(0.07, [i * (0.68 + y * 0.052), y, 0.115], [H, 0, 0], i + y)); }
  b.push(part(board(4.9, 0.75, 0.3), CH[1]!, K.painted, [0, 1.0, -0.28], [0, 0, 0], { ax: "x" }), part(board(6.3, 0.7, 0.3), CH[3]!, K.painted, [0, 4.6, -0.28], [0, 0, 0], { ax: "x" })); p.push(group(b, [0, 2.65, -1.25], [-0.42, 0, 0]));
  for (const s of [-1, 1]) {
    const f = [[-3.5, -0.42], [1.6, -0.74], [2.6, -0.78], [2.95, -0.7], [3.2, -0.48], [3.33, -0.17], [3.33, 0.17], [3.2, 0.48], [2.95, 0.7], [2.6, 0.78], [1.6, 0.74], [-3.5, 0.42]];
    p.push(part(prism(f, 0.26, 0.05), CH[s > 0 ? 0 : 2]!, K.painted, [s * 2.98, 5.83, 0.35], [-H, 0, -H], { ax: "x" }), part(prism([[0, 0], [0.95, 1.5], [0, 1.5]], 0.28, 0.04), CH[4]!, K.painted, [s * 2.9, 4.2, 2.45], [0, s > 0 ? 0 : Math.PI, 0], { ax: "y" }));
    for (const z of [2.6, -1.5]) p.push(screwHead(0.085, [s * 2.85, 5.96, z], [0, 0, 0], z)); for (const y of [2.9, 3.3]) p.push(screwHead(0.09, [s * 2.91, y, 2.45 + (y - 3.1)], [0, 0, -s * H], y));
  }
  return dress(bake(group(p), "chair"));
};

const glass = (fill: string, h = 1.25, r = 0.38) => group([part(lathe([[0, 0], [r * 0.82, 0], [r, h], [r * 0.93, h], [r * 0.78, 0.1], [0, 0.1]], 24, 0.7), "#d8f0f2", K.gloss), part(lathe([[r * 0.86, 0.12], [r * 0.985, h * 0.72], [r * 1.0, h * 0.73]], 24, 0.7), fill, K.gloss, [0, 0, 0], [0, 0, 0], { s: [1.02, 1, 1.02] }), part(disc(r * 0.9, 0.03, 22), shade(fill, 1.12), K.plain, [0, h * 0.74, 0]), part(rod([[0.05, 0.2, 0], [0.2, h * 1.35, 0.1], [0.42, h * 1.5, 0.15]], 0.045, 8, 6), "#f04a35")]);
/** Round slatted side table: two glasses of lime water, an open book. */
export const sideTable = () => {
  const p: THREE.Object3D[] = [], c = "#fff3da"; for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 0.78, l = 2 * Math.sqrt(2.45 ** 2 - x * x); p.push(part(board(l, 0.72, 0.24, 0.05), shade(c, 0.95 + (i % 3) * 0.03), K.painted, [x, 5, 0], [-H, 0, H], { ax: "x" })); for (const s of [-1, 1]) if (Math.abs(i - 2.5) < 2) p.push(screwHead(0.07, [x, 5.12, s * 1.1], [0, 0, 0], i)); }
  for (const z of [-1.1, 1.1]) p.push(part(board(4.1, 0.5, 0.26, 0.04), shade(c, 0.86), K.painted, [0, 4.62, z], [0, 0, 0], { ax: "x" }));
  for (const [x, z] of [[-1.5, -1.1], [1.5, -1.1], [1.5, 1.1], [-1.5, 1.1]] as const) p.push(part(rod([[x, 4.6, z * 0.95], [x * 1.18, 0, z * 1.25]], 0.19, 3, 8), shade(c, 0.93), K.painted, [0, 0, 0], [0, 0, 0], { ax: "y" }));
  p.push(part(board(3.4, 0.3, 0.2, 0.04), shade(c, 0.86), K.painted, [0, 1.6, 0], [0, 0, 0], { ax: "x" }));
  const g1 = glass("#d8e85a"), g2 = glass("#d8e85a"); g1.position.set(-0.9, 5.12, -0.7); g2.position.set(0.35, 5.12, -1.15); g2.rotation.y = 2; p.push(g1, g2);
  p.push(group([-1, 1].map((s) => group([part(board(0.98, 1.35, 0.1, 0.03), "#2f7fc4", K.plain, [s * 0.5, 0.05, 0], [-H, 0, 0]), part(board(0.9, 1.25, 0.13, 0.03), "#fffaf0", K.plain, [s * 0.46, 0.14, 0], [-H, s * 0.09, 0]), ...[-0.35, -0.15, 0.05, 0.25].map((z) => part(board(0.62, 0.04, 0.01, 0.003), "#b9b1a0", K.plain, [s * 0.47, 0.215, z], [-H, s * 0.09, 0], { soft: true }))])), [0.45, 5.12, 0.85], [0, 0.4, 0]));
  return dress(bake(group(p), "side-table"));
};

const WOOD = ["#c98355", "#bf7a4d", "#d18d5f", "#c47e51", "#bb7549", "#cd8859"], UNDER = ["#b56f45", "#a9663e"], TOP = 7.4;
const strut = (u0: number, y0: number, u1: number, y1: number, w: number, t: number, c: string, x: number) => { const a = Math.atan2(y1 - y0, u1 - u0), h = w / 2 / Math.sin(a); return part(prism([[u0 - h, y0], [u0 + h, y0], [u1 + h, y1], [u1 - h, y1]], t, 0.045), c, K.wood, [x, 0, 0], [0, -H, 0], { ax: "x", gr: a }); };
const mango = (at: P3, ry: number, c = "#ffb52e") => group([part(new THREE.SphereGeometry(0.42, 26, 18), c, K.gloss, [0, 0.36, 0], [0, 0, 0.2], { s: [1.35, 0.9, 0.95] }), part(new THREE.SphereGeometry(0.3, 40, 30), "#ff8f38", K.gloss, [0.2, 0.44, 0.1], [0, 0, 0.2], { s: [1.2, 0.95, 1], id: 7001 }), part(rod([[-0.5, 0.42, 0], [-0.66, 0.52, 0]], 0.035, 2, 5), "#7a5a34")], at, [0, ry, 0]);
/** The picnic table: 17 long along x, benches either side; a jug, glasses and a bowl of mangoes on a block-printed runner. */
export const picnicTable = () => {
  const p: THREE.Object3D[] = [], L = 17, T = 0.42, ux = 5.9;
  const plank = (z: number, y: number, i: number) => { p.push(part(board(L, 1.235, T, 0.05, 0, 0, 0.3), WOOD[i % 6]!, K.wood, [((i * 7) % 5 - 2) * 0.012, y - T / 2, z], [-H, 0, 0], { ax: "x" })); for (const x of [-ux, 0, ux]) for (const s of [-1, 1]) p.push(screwHead(0.092, [x, y, z + s * 0.35], [0, 0, 0], i * 1.7 + s + x)); };
  for (let i = 0; i < 6; i++) plank((i - 2.5) * 1.36, TOP, i); for (const s of [-1, 1]) for (const k of [0, 1]) plank(s * (5.55 + k * 1.36), 4.6, 7 + k + (s > 0 ? 4 : 0));
  const batten = (hl: number, h: number, x: number, y: number, z: number, c: string) => part(prism([[-hl + 0.45, -h / 2], [hl - 0.45, -h / 2], [hl, -h * 0.02], [hl, h / 2], [-hl, h / 2], [-hl, -h * 0.02]], T, 0.045), c, K.wood, [x, y, z], [0, -H, 0], { ax: "x" });
  for (const x of [-ux, 0, ux]) { p.push(batten(3.85, 0.98, x, TOP - T - 0.49, 0, UNDER[0]!)); if (!x) for (const s of [-1, 1]) p.push(batten(1.25, 0.6, 0, 4.6 - T - 0.3, s * 6.23, UNDER[1]!)); }
  for (const s of [-1, 1]) {
    p.push(batten(7.45, 1.0, s * ux, 4.6 - T - 0.5, 0, UNDER[1]!)); for (const z of [-1, 1]) { p.push(strut(z * 5.7, 0, z * 1.95, TOP - T - 0.01, 1.36, T, WOOD[z > 0 ? 2 : 4]!, s * (ux + T))); for (const [bz, by] of [[2.02, 6.72], [2.5, 6.3], [3.62, 3.9], [4.0, 3.42]] as const) p.push(bolt([s * (ux + T * 1.5), by, z * bz], [0, s * H, 0]), bolt([s * (ux - T / 2), by, z * bz], [0, -s * H, 0], true)); }
    const a = [0.5, 6.5], b = [ux - T / 2, 3.65], m = (b[1]! - a[1]!) / (b[0]! - a[0]!), v = 0.5 * Math.hypot(1, m), top = TOP - T, yu = (x: number) => a[1]! + v + m * (x - a[0]!), yl = (x: number) => a[1]! - v + m * (x - a[0]!), q = [[T / 2, yl(T / 2)], [b[0]!, yl(b[0]!)], [b[0]!, yu(b[0]!)], [a[0]! + (top - a[1]! - v) / m, top], [T / 2, top]].filter((e, i) => i < 3 || e[0]! > T / 2 - 0.01);
    p.push(part(prism(s > 0 ? q : q.map((e) => [-e[0]!, e[1]!]).reverse(), T, 0.045), UNDER[0]!, K.wood, [0, 0, 0], [0, 0, 0], { ax: "x", gr: s * Math.atan(m) }));
  }
  const bare = p.length;
  // the runner hangs over both long sides; printed bands and a row of diamonds
  const cl = "#2f5fae", cr = "#fff2d4"; p.push(part(board(4.4, 8.35, 0.06, 0.02), cl, K.plain, [0.6, TOP + 0.05, 0], [-H, 0, 0])); for (const s of [-1, 1]) { p.push(part(board(4.4, 1.5, 0.06, 0.02), cl, K.plain, [0.6, TOP - 0.68, s * 4.2], [s * 0.05, 0, 0]), part(board(4.4, 0.22, 0.07, 0.01), cr, K.plain, [0.6, TOP - 1.18, s * 4.235], [s * 0.05, 0, 0])); for (const x of [-1.95, 1.95]) p.push(part(board(0.2, 8.3, 0.07, 0.01), cr, K.plain, [0.6 + x, TOP + 0.055, 0], [-H, 0, 0])); }
  for (let i = 0; i < 9; i++) for (const x of [-1, 0, 1]) p.push(part(prism([[0, -0.3], [0.2, 0], [0, 0.3], [-0.2, 0]], 0.07, 0.008), x ? cr : "#f4623f", K.plain, [0.6 + x * 1.15 + (i % 2 ? 0.0 : 0), TOP + 0.056, -3.6 + i * 0.9], [-H, 0, 0], { soft: true }));
  // jug, glasses, bowl
  p.push(group([part(lathe([[0, 0], [0.62, 0], [0.82, 0.5], [0.8, 1.3], [0.55, 1.95], [0.6, 2.3], [0.66, 2.34], [0.52, 2.2], [0.47, 1.95], [0, 1.9]], 46, 0.7), "#d8f0f2", K.gloss), part(lathe([[0.6, 0.06], [0.84, 0.5], [0.82, 1.28], [0.72, 1.55]], 46), "#e3ec6a", K.gloss), part(rod([[0.55, 2.1, 0], [1.25, 2.05, 0], [1.3, 1.2, 0], [0.78, 0.75, 0]], 0.1, 20, 8), "#c4e4e8", K.gloss), ...[0, 1, 2].map((i) => part(disc(0.24, 0.06, 16), i % 2 ? "#b9d94a" : "#ffe45a", K.plain, [Math.cos(i * 2 + 1) * 0.55, 1.05 + i * 0.12, Math.sin(i * 2 + 1) * 0.6], [H, 0, -i * 2 + 0.5]))], [-0.3, TOP + 0.08, -0.9], [0, -0.6, 0]));
  for (const [x, z] of [[1.6, -0.3], [-1.6, 1.3], [2.0, -1.8]] as const) { const g = glass("#e3ec6a"); g.position.set(x, TOP + 0.08, z); g.rotation.y = x * 2; p.push(g); }
  p.push(group([part(lathe([[0, 0], [0.7, 0], [0.75, 0.12], [1.35, 0.75], [1.45, 0.95], [1.36, 0.97], [1.2, 0.75], [0.6, 0.2], [0, 0.18]], 34, 0.7), "#fff6e6", K.gloss), part(lathe([[1.24, 0.62], [1.31, 0.68], [1.37, 0.78], [1.33, 0.8]], 34), "#2f7fc4", K.plain), mango([-0.4, 0.45, 0.2], 0.5), mango([0.45, 0.45, 0.25], 2.2, "#ffc93a"), mango([0, 0.48, -0.5], 3.6), mango([0.05, 0.95, 0], 1.2, "#ffc23a")], [1.1, TOP + 0.08, 1.7]));
  p.push(group(p.splice(bare), [5, 0, 0]));
  return dress(bake(group(p), "picnic-table"));
};

/** A teak garden bench, 15 long along x, facing +z: slatted back under an arched rail, pegged joints, a striped cushion. */
export const bench = () => {
  const p: THREE.Object3D[] = [], T = ["#c78a55", "#bd7f4b", "#d0955f"], W = 6.9;
  for (const s of [-1, 1]) {
    p.push(part(board(0.62, 6.5, 0.62, 0.08), T[0]!, K.wood, [s * W, 3.25, 2.1], [0, 0, 0], { ax: "y" }), part(prism([[-0.31, 0], [0.31, 0], [0.31, 4.4], [-0.35, 9.4], [-0.97, 9.4], [-0.31, 4.4]], 0.62, 0.08), T[1]!, K.wood, [s * W, 0, -2.0], [0, -H, 0], { ax: "y" }));
    p.push(part(prism([[-2.5, -0.17], [2.5, -0.17], [2.85, -0.05], [2.9, 0.13], [2.5, 0.2], [-2.5, 0.2]], 0.95, 0.07), T[2]!, K.wood, [s * W, 6.6, 0.1], [0, -H, 0], { ax: "x" }), part(board(4.1, 0.7, 0.4, 0.05), T[1]!, K.wood, [s * W, 4.0, 0.05], [0, H, 0], { ax: "x" }), part(board(4.1, 0.45, 0.36, 0.05), T[1]!, K.wood, [s * W, 1.2, 0.05], [0, H, 0], { ax: "x" }));
    for (const y of [4.1, 3.85]) p.push(part(disc(0.09, 0.06, 10), "#8f5a30", K.plain, [s * (W + 0.32), y, 2.1], [0, 0, H]), part(disc(0.09, 0.06, 10), "#8f5a30", K.plain, [s * W, y, 2.42], [H, 0, 0]));
  }
  for (let i = 0; i < 6; i++) { p.push(part(board(2 * W + 0.7, 0.66, 0.26, 0.05), T[i % 3]!, K.wood, [0, 4.42 - (i < 1 ? 0.05 : 0), 2.2 - i * 0.76], [-H, 0, 0], { ax: "x" })); for (const x of [-W + 0.1, 0, W - 0.1]) p.push(screwHead(0.07, [x, 4.55 - (i < 1 ? 0.05 : 0), 2.2 - i * 0.76], [0, 0, 0], i + x)); }
  p.push(part(board(2 * W - 0.6, 0.7, 0.4, 0.05), T[1]!, K.wood, [0, 3.95, 2.1], [0, 0, 0], { ax: "x" }));
  const back: THREE.Object3D[] = [part(board(2 * W - 0.6, 0.6, 0.36, 0.05), T[0]!, K.wood, [0, 0.55, 0], [0, 0, 0], { ax: "x" }), part(prism([[-W + 0.3, 3.7], [W - 0.3, 3.7], [W - 0.3, 4.5], [W * 0.5, 4.85], [0, 5.0], [-W * 0.5, 4.85], [-W + 0.3, 4.5]], 0.42, 0.07), T[2]!, K.wood, [0, 0, 0], [0, 0, 0], { ax: "x" })];
  for (let i = 0; i < 15; i++) back.push(part(board(0.5, 3.2, 0.2, 0.04), T[(i * 2) % 3]!, K.wood, [(i - 7) * 0.87, 2.2, 0], [0, 0, 0], { ax: "y" })); p.push(group(back, [0, 4.5, -2.0], [-0.13, 0, 0]));
  // the cushion
  const q = slab([[-1.7, -1.4], [0, -1.6], [1.7, -1.4], [1.85, 0], [1.7, 1.4], [0, 1.6], [-1.7, 1.4], [-1.85, 0]], 0.95, 0.42, 50, 5); p.push(group([part(q, "#2f7fc4", K.plain, [0, 0, 0], [0, 0, 0]), part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-1.7, -1.4], [0, -1.6], [1.7, -1.4], [1.85, 0], [1.7, 1.4], [0, 1.6], [-1.7, 1.4], [-1.85, 0]].map(([x, z]) => new THREE.Vector3(x!, 0.47, z!)), true), 80, 0.09, 6, true), "#fff6e2", K.plain), ...[-1, 0, 1].flatMap((x) => [-0.9, 0, 0.9].map((z) => part(prism([[0, -0.36], [0.24, 0], [0, 0.36], [-0.24, 0]], 0.04, 0.01), (x + z * 10) % 2 ? "#fff6e2" : "#ffb347", K.plain, [x, 0.955, z], [-H, 0, 0], { soft: true })))], [4.2, 6.1, -0.95], [1.28, 0, 0.12]));
  return dress(bake(group(p), "bench"));
};
