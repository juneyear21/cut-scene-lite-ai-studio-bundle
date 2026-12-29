// What blooms in the garden: marigolds, zinnias, daisies, blue salvia, the brick-edged beds, the raised vegetable bed, clay pots.
// Everything grows from one leaf patch (puff). Small groups of one kind each, quiet lawn between them. 1 unit = 10 cm.
// @ts-ignore three ships no types here
import * as THREE from "three";
import { rng, shade, newId } from "./ToonCore";
import { K, part, group, bake, prism, board, lathe, rod, disc, screwHead } from "./ToonYardKit";
import { dress } from "./ToonPlaceMat";

type P3 = [number, number, number];
const H = Math.PI / 2, UP = new THREE.Vector3(0, 1, 0);
export const LEAF = ["#4fa046", "#63b64c", "#3f8f45", "#78c455"];

/** A domed patch with a scalloped rim, facing +y, one normal all over so light stays in big shapes. notch: how deep the rim is cut (petals). both: seen from below too. */
const puff = (lobes: number, seed: number, dome = 0.3, notch = 0.74, both = false, step = 3) => {
  const r = rng(seed), seg = lobes * step, P = [0, dome, 0], T = [1.08], X: number[] = [], amp = Array.from({ length: lobes }, () => 0.86 + r() * 0.26);
  for (const k of [0.55, 1]) for (let i = 0; i < seg; i++) { const t = i / seg, l = Math.floor(t * lobes), u = t * lobes - l, b = notch + (1.08 - notch) * Math.pow(Math.sin(Math.PI * u), 0.6) * amp[l]!, a = t * Math.PI * 2, R = k < 1 ? Math.min(k * 0.95, 0.35 + b * 0.3) : b; P.push(Math.cos(a) * R, k < 1 ? dome * 0.72 : 0, Math.sin(a) * R); T.push(k < 1 ? 1.03 : 0.84); }
  for (let i = 0; i < seg; i++) { const j = (i + 1) % seg; X.push(0, 1 + j, 1 + i, 1 + i, 1 + j, 1 + seg + i, 1 + j, 1 + seg + j, 1 + seg + i); }
  if (both) for (let i = 0, n = X.length; i < n; i += 3) X.push(X[i]!, X[i + 2]!, X[i + 1]!);
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("tint", new THREE.Float32BufferAttribute(T, 1)); g.setAttribute("normal", new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(X); return g;
};
const PUFFS = [puff(7, 5), puff(8, 11), puff(6, 23), puff(9, 37)];
const DAISY = puff(13, 71, 0.1, 0.34, true, 4), ZIN = [puff(10, 31, 0.16, 0.66, true, 4), puff(8, 47, 0.24, 0.6, true, 4), puff(6, 53, 0.3, 0.6, true, 4)], RUFF = puff(12, 88, 0.28, 0.78, true), TOM = puff(7, 19, 0.22, 0.5, true), BUD = new THREE.SphereGeometry(1, 8, 6);

/** Leaf clusters laid over each other like scales from the ground up, darker below. */
export const mound = (seed: number, rx: number, ry: number, rz: number, o: { size?: number; green?: string[]; y?: number; lo?: number } = {}) => {
  const r = rng(seed), g = new THREE.Group(), size = o.size ?? 0.6, green = o.green ?? LEAF, lo = o.lo ?? -0.3, cy = o.y ?? ry * 0.7, n = Math.round((4 * Math.PI * ((rx * ry + ry * rz + rx * rz) / 3) * (1 - lo) * 0.5) / (size * size * 1.15));
  g.add(part(new THREE.SphereGeometry(0.93, 16, 10), shade(green[2]!, 0.72), K.leaf, [0, cy, 0], [0, 0, 0], { s: [rx, ry, rz] }));
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, y = lo + (0.995 - lo) * t, a = i * 2.39996 + r() * 0.5, c = Math.sqrt(Math.max(0, 1 - y * y)), u = new THREE.Vector3(Math.cos(a) * c, y, Math.sin(a) * c), nn = new THREE.Vector3(u.x / rx, u.y / ry, u.z / rz).normalize(), bump = 1 + (r() - 0.4) * 0.12;
    const m = part(PUFFS[Math.floor(r() * 4)]!, shade(green[Math.floor(r() * green.length)]!, 0.86 + 0.28 * Math.max(0, (y - lo) / (1 - lo)) + (r() - 0.5) * 0.1), K.leaf, [u.x * rx * bump, cy + u.y * ry * bump, u.z * rz * bump], [0, 0, 0], { s: size * (0.82 + r() * 0.42) });
    nn.y -= 0.42 * (1 - Math.abs(nn.y) * 0.8); nn.x += (r() - 0.5) * 0.4; nn.z += (r() - 0.5) * 0.4; nn.normalize();
    m.quaternion.setFromUnitVectors(UP, nn).multiply(new THREE.Quaternion().setFromAxisAngle(UP, r() * 6.28)); g.add(m);
  }
  return g;
};

export type Kind = "daisy" | "zinnia" | "marigold" | "salvia";
/** One flower head, facing +y, about 1 across the radius; its ink id is shared inside a layer so it stays a clean small shape far away. */
const head = (kind: Kind, c: string, seed: number): THREE.Object3D[] => {
  const top = (y: number, s: number, f: string) => part(BUD, f, K.plain, [0, y, 0], [0, 0, 0], { s: [s, s * 0.6, s] });
  if (kind === "daisy") return [part(DAISY, c, K.plain, [0, 0, 0], [0, seed, 0]), top(0.14, 0.36, "#ffc72e")];
  if (kind === "zinnia") return [...ZIN.map((g, i) => part(g, shade(c, 0.92 + i * 0.1), K.plain, [0, i * 0.17, 0], [0, seed + i * 0.5, 0], { s: 1 - i * 0.27 })), top(0.62, 0.17, "#ffd24a")];
  return [0, 1, 2, 3].map((i) => part(RUFF, shade(c, 0.9 + i * 0.07), K.plain, [0, i * 0.2, 0], [0, seed + i * 0.8, 0], { s: [1, 0.86, 0.62, 0.34][i]! }));
};
const STEM = "#5a9a3f", LEAFLET = prism([[-0.02, 0], [0.09, 0.16], [0.07, 0.42], [0, 0.62], [-0.07, 0.42], [-0.09, 0.16]], 0.03, 0.008);
/** A flower on its stem, leaning out, from the soil up. */
const bloom = (kind: Kind, c: string, x: number, z: number, h: number, s: number, seed: number, out: [number, number]) => {
  const r = rng(seed), lx = out[0] * h * 0.16 + (r() - 0.5) * 0.3, lz = out[1] * h * 0.16 + (r() - 0.5) * 0.3, p: THREE.Object3D[] = [part(rod([[x, 0, z], [x + lx * 0.35, h * 0.5, z + lz * 0.35], [x + lx, h, z + lz]], 0.055, 6, 5), STEM)];
  for (const k of [0.35, 0.6]) p.push(part(LEAFLET, LEAF[1]!, K.leaf, [x + lx * k * k, h * k, z + lz * k * k], [0.9, r() * 6.28, 0], { s: 1.2 }));
  if (kind === "salvia") { const id = newId(), id2 = newId(); for (let i = 0; i < 20; i++) { const u = i / 20, a = i * 2.4, R = 0.24 * (1 - u * 0.75); p.push(part(BUD, shade(c, 0.88 + (i % 3) * 0.12), K.plain, [x + lx + Math.cos(a) * R, h - 0.3 + u * 1.75, z + lz + Math.sin(a) * R], [0, 0, 0], { s: [0.15 * (1.1 - u * 0.5), 0.13, 0.15 * (1.1 - u * 0.5)], id: i % 2 ? id : id2 })); } return p; }
  const g = group(head(kind, c, seed), [x + lx, h, z + lz], [0, 0, 0], s); g.quaternion.setFromUnitVectors(UP, new THREE.Vector3(out[0] * 0.5 + (r() - 0.5) * 0.5, 1, out[1] * 0.5 + 0.35 + (r() - 0.5) * 0.4).normalize()); p.push(g); return p;
};
/** A clump of one kind: a low leafy cushion with its flowers standing over it. */
export const clump = (kind: Kind, colors: string[], R: number, h: number, n: number, seed: number, at: P3 = [0, 0, 0], s = 0.5) => {
  const r = rng(seed), g = group([], at); g.add(mound(seed, R * 1.04, h * 0.66, R * 0.9, { size: 0.42, y: h * 0.12, lo: 0 }));
  for (let i = 0; i < n; i++) { const a = i * 2.39996 + r() * 0.5, q = Math.sqrt((i + 0.4) / n), u: [number, number] = [Math.cos(a) * q, Math.sin(a) * q]; g.add(...bloom(kind, colors[i % colors.length]!, u[0] * R * 0.85, u[1] * R * 0.7, h * (1.08 - 0.34 * q * q + r() * 0.16), s * (0.88 + r() * 0.3), seed + i * 7, u)); }
  return g;
};

const RED = ["#f04a30", "#ff6a35", "#e83c2c"], WHITE = ["#fffdf4", "#fff6e2"], BLUE = ["#4b7be0", "#5f92ee"], YEL = ["#ffc42e", "#ffb01f"];
/** A long bed with a brick edge, x -L/2..L/2, front towards +z. */
export const flowerBed = (variant: 0 | 1, L = 15, W = 5.4) => {
  const r = rng(300 + variant), p: THREE.Object3D[] = [], brick = (x: number, z: number, ry: number, i: number) => p.push(part(board(1.72, 0.82, 0.95, 0.09), shade(["#cf6a45", "#c25c3c", "#d97a50", "#c96544"][i % 4]!, 0.95 + r() * 0.12), K.concrete, [x, 0.38 + r() * 0.1, z], [(r() - 0.5) * 0.07 - H, 0, ry + (r() - 0.5) * 0.07], { ax: "x" }));
  const nx = Math.round(L / 1.86), nz = Math.round(W / 1.86);
  for (let i = 0; i < nx; i++) for (const s of [-1, 1]) brick(((i + 0.5) / nx - 0.5) * L, (s * W) / 2, 0, i + (s > 0 ? 2 : 0));
  for (let i = 0; i < nz; i++) for (const s of [-1, 1]) brick((s * L) / 2, ((i + 0.5) / nz - 0.5) * (W - 0.6), H, i + 1);
  p.push(part(new THREE.SphereGeometry(1, 28, 8, 0, 6.2832, 0, H), "#8a5a3a", K.soil, [0, 0.1, 0], [0, 0, 0], { s: [L / 2, 0.75, W / 2] }));
  for (let i = 0; i < 26; i++) p.push(part(BUD, i % 3 ? "#7a4d31" : "#a8754e", K.soil, [(r() - 0.5) * L * 0.86, 0.5 + r() * 0.12, (r() - 0.5) * W * 0.7], [0, r() * 3, 0], { s: 0.12 + r() * 0.12 }));
  // drifts: [x, z, kind, colours, radius, height, how many, flower size]
  const D: [number, number, Kind, string[], number, number, number, number][] = variant
    ? [[-5.4, -0.7, "salvia", BLUE, 1.35, 3.0, 9, 1], [-2.6, 0.5, "daisy", WHITE, 1.5, 2.2, 11, 0.56], [0.7, -0.6, "zinnia", RED, 1.5, 3.1, 9, 0.62], [3.3, 0.7, "marigold", YEL, 1.25, 1.7, 9, 0.44], [5.7, -0.5, "daisy", WHITE, 1.3, 2.6, 9, 0.56]]
    : [[-5.6, 0.2, "zinnia", RED, 1.45, 2.7, 9, 0.62], [-2.7, -0.8, "salvia", BLUE, 1.3, 3.3, 9, 1], [-0.6, 0.9, "marigold", YEL, 1.2, 1.6, 9, 0.44], [2.2, -0.4, "daisy", WHITE, 1.55, 2.5, 12, 0.56], [5.4, 0.1, "zinnia", RED, 1.5, 2.9, 10, 0.62]];
  D.forEach(([x, z, kind, c, R, h, n, s], i) => p.push(clump(kind, c, R, h, n, 40 + i * 13 + variant * 91, [x * (L / 15), 0.5, z], s)));
  return dress(bake(group(p), "flower-bed"));
};
/** Loose clumps that seeded themselves in the lawn: one kind, no edge. */
export const wildClump = (kind: "daisy" | "zinnia") => dress(bake(group([clump(kind, kind === "daisy" ? WHITE : RED, 1.3, 1.9, 9, kind === "daisy" ? 11 : 17, [0, -0.1, 0], 0.5), clump(kind, kind === "daisy" ? WHITE : RED, 0.8, 1.3, 5, 23, [2, -0.1, 0.9], 0.46)]), "wild-clump"));

// ---- pots ------------------------------------------------------------------------------------------------------------
const pot = (R: number, h: number, c: string, plant: THREE.Object3D) => { plant.position.y = h * 0.9; return group([
  part(lathe([[0, 0], [R * 0.95, 0], [R * 1.12, h * 0.1], [R * 1.05, h * 0.12], [R * 0.9, h * 0.05]], 34), shade(c, 0.9), K.concrete), part(lathe([[0, 0.06], [R * 0.7, 0.06], [R * 0.93, h * 0.8], [R * 0.95, h * 0.82]], 36, 0.5), c, K.concrete),
  part(lathe([[R * 0.93, h * 0.76], [R * 1.05, h * 0.78], [R * 1.1, h * 0.97], [R * 1.05, h], [R * 0.95, h], [R * 0.92, h * 0.9]], 36, 0.7), shade(c, 1.07), K.concrete), part(lathe([[R * 0.8, h * 0.34], [R * 0.845, h * 0.35], [R * 0.875, h * 0.47], [R * 0.845, h * 0.48]], 34), "#fff0cf", K.plain), part(disc(R * 0.94, 0.06, 28), "#7d5638", K.soil, [0, h * 0.9, 0]), plant]); };
/** Upright pointed leaves in a ring, a pale rib in each. */
const spikes = (seed: number, s: number) => { const r = rng(seed), g = new THREE.Group(); for (let i = 0; i < 17; i++) { const t = i / 17, l = s * (2.7 - t * 0.9) * (0.85 + r() * 0.3), w = s * 0.18, q = group([part(prism([[-w * 0.6, 0], [w * 0.6, 0], [w, l * 0.35], [w * 0.6, l * 0.75], [0, l], [-w * 0.6, l * 0.75], [-w, l * 0.35]], 0.05, 0.015), i % 3 ? "#5fb75a" : "#469a52", K.leaf), part(prism([[-w * 0.13, 0], [w * 0.13, 0], [0, l * 0.82]], 0.058, 0.004), "#d3ea94", K.plain)]); q.rotation.set(0, 1.57 - i * 2.4, 0); q.rotateX(0.9 - t * 0.8); g.add(q); } return g; };
/** Three pots standing together: tall leaves, red flowers, white flowers. */
export const potGroup = () => dress(bake(group([
  group([pot(1.35, 2.5, "#d06a42", spikes(21, 1.15))], [0, 0, 0]), group([pot(1.1, 1.9, "#d9774c", clump("zinnia", RED, 1.1, 1.35, 9, 61, [0, 0, 0], 0.5))], [2.7, 0, 0.7], [0, 0.4, 0]), group([pot(0.85, 1.4, "#3a8fae", clump("daisy", WHITE, 0.85, 1.05, 8, 67, [0, 0, 0], 0.42))], [1.35, 0, 2.2])]), "pots"));

// ---- the raised vegetable bed ----------------------------------------------------------------------------------------
/** One cabbage: wide outer leaves lying open, the inner ones closing over a pale heart. */
const cabbage = (seed: number, s: number) => {
  const r = rng(seed), p: THREE.Object3D[] = [part(new THREE.SphereGeometry(0.78, 22, 16), "#c9e890", K.leaf, [0, 0.82, 0])], leaf = puff(9, seed, 0.2, 0.86, true, 3);
  ([[8, 1.25, 0.2, 0.36, "#4f9f5a"], [7, 0.95, 0.45, 0.85, "#74bb5f"], [5, 0.78, 0.78, 1.2, "#a5d873"]] as const).forEach(([n, R, y, up, c], k) => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + k * 0.5 + r() * 0.2, q = group([part(leaf, shade(c, 0.94 + r() * 0.14), K.leaf, [0, 0, 0], [0, r() * 6, 0], { s: [0.72, 0.8, 0.72] }), part(rod([[-0.5, 0.05, 0], [0, 0.15, 0], [0.5, 0.05, 0]], 0.035, 6, 5), "#e4f3bd")], [Math.cos(a) * R * 0.72, y, Math.sin(a) * R * 0.72]); q.rotation.set(0, -a, 0); q.rotateZ(up); p.push(q); } });
  return group(p, [0, 0, 0], [0, 0, 0], s);
};
/** Raised bed of planks on corner posts, 17 by 7: cabbages in front, carrot tops, tomatoes tied to canes behind. */
export const vegBed = () => {
  const r = rng(77), p: THREE.Object3D[] = [], W = ["#d39a5e", "#c98d52", "#dba66b"], L = 17, D = 7;
  for (const y of [0.55, 1.6]) { for (const s of [-1, 1]) { p.push(part(board(L, 1.0, 0.36, 0.06), W[(y > 1 ? 1 : 0) + (s > 0 ? 1 : 0)]!, K.wood, [0, y, (s * D) / 2], [0, 0, 0], { ax: "x" }), part(board(D - 0.36, 1.0, 0.36, 0.06), W[y > 1 ? 0 : 2]!, K.wood, [(s * L) / 2 - s * 0.18, y, 0], [0, H, 0], { ax: "x" })); for (const x of [-L / 2 + 0.55, 0, L / 2 - 0.55]) for (const d of [-0.24, 0.24]) p.push(screwHead(0.09, [x, y + d, (s * D) / 2 + s * 0.18], [s * H, 0, 0], x + d)); } }
  for (const x of [-1, 1]) for (const z of [-1, 1]) p.push(part(board(0.7, 2.5, 0.7, 0.09), "#b87c45", K.wood, [x * (L / 2 - 0.55), 1.25, z * (D / 2 - 0.5)], [0, 0, 0], { ax: "y" }));
  p.push(part(board(L - 0.5, D - 0.5, 0.1, 0.02), "#7d5134", K.soil, [0, 1.72, 0], [-H, 0, 0])); for (let i = 0; i < 40; i++) p.push(part(BUD, i % 3 ? "#6d4429" : "#a3714a", K.soil, [(r() - 0.5) * L * 0.9, 1.78, (r() - 0.5) * D * 0.86], [0, r() * 3, 0], { s: 0.12 + r() * 0.14 }));
  for (let i = 0; i < 4; i++) { const c = cabbage(9 + i * 5, 1.12 + (i % 2) * 0.12); c.position.set(-6.4 + i * 3.1, 1.72, 1.75 + (i % 2) * 0.3); c.rotation.y = i; p.push(c); }
  // carrot tops, two orange shoulders showing
  for (let i = 0; i < 5; i++) { const x = 5.2 + (i % 3) * 1.05, z = 1.2 + Math.floor(i / 3) * 1.2; p.push(part(new THREE.SphereGeometry(0.26, 12, 8), "#ff8a2e", K.plain, [x, 1.8, z])); for (let k = 0; k < 9; k++) { const a = k * 2.4, o = 0.25 + (k / 9) * 0.55, tip: P3 = [x + Math.cos(a) * o, 3.1 + r() * 0.4 - o * 0.6, z + Math.sin(a) * o]; p.push(part(rod([[x, 1.9, z], [x + Math.cos(a) * o * 0.4, 2.7, z + Math.sin(a) * o * 0.4], tip], 0.03, 6, 4), "#5fb04a"), part(PUFFS[k % 4]!, LEAF[k % 4]!, K.leaf, tip, [0.5, a, 0], { s: 0.26 })); } }
  // tomatoes: a cane each, twine, a leafy climb, red fruit and green
  for (let i = 0; i < 4; i++) { const x = -6 + i * 4, z = -1.7;
    p.push(part(rod([[x, 1.6, z], [x + 0.08, 8.2, z]], 0.11, 3, 7), "#d9b36a", K.wood), ...[3, 4.4, 5.8, 7.2].map((y) => part(new THREE.TorusGeometry(0.13, 0.04, 5, 12), "#b98a4a", K.plain, [x, y, z], [H, 0, 0])));
    // branches in a spiral up the cane, five cut leaflets on each, fruit in trusses on the sunny side
    for (let k = 0; k < 15; k++) { const a = k * 2.4 + i, y = 2.2 + k * 0.4, l = 1.45 - k * 0.055, c = Math.cos(a), s = Math.sin(a), Q = (u: number): P3 => [x + c * l * u, y + 0.55 * u - 0.75 * u * u, z + s * l * u * 0.9];
      p.push(part(rod([Q(0), Q(0.5), Q(1)], 0.05, 6, 5), "#6aa544"));
      for (const [u, side] of [[1.05, 0], [0.75, 1], [0.7, -1], [0.38, 1], [0.34, -1]] as const) { const q = Q(u); p.push(part(TOM, shade(LEAF[(k + (side > 0 ? 1 : 0)) % 4]!, 0.92 + r() * 0.16), K.leaf, [q[0] - s * side * 0.36, q[1] + 0.06, q[2] + c * side * 0.36], [0.35 + r() * 0.25, -a + side * 0.6, (r() - 0.5) * 0.4], { s: 0.46 - Math.abs(side) * 0.06 })); }
      if (k % 3 === 1) for (let f = 0; f < 3; f++) { const b = 0.7 + (k % 2) * 1.5, at: P3 = [x + Math.cos(b) * (0.75 + f * 0.24), y - 0.12 - f * 0.34, z + 0.95 + (f % 2) * 0.12]; p.push(part(new THREE.SphereGeometry(0.33 - f * 0.025, 18, 14), k > 9 ? "#a6d14f" : f === 2 ? "#ff8a34" : "#ee3b2b", K.gloss, at, [0, 0, 0], { s: [1, 0.9, 1] }), part(DAISY, "#4f9f3f", K.plain, [at[0], at[1] + 0.28, at[2]], [0, f, 0], { s: 0.18 })); }
    } }
  // a painted marker, a picture of a carrot, no words
  p.push(group([part(prism([[-0.55, 0.9], [0.55, 0.9], [0.55, 1.8], [0, 2.15], [-0.55, 1.8]], 0.12, 0.03), "#fff6e0", K.painted, [0, 0, 0], [0, 0, 0], { ax: "y" }), part(board(0.22, 1.3, 0.12, 0.03), "#fff6e0", K.painted, [0, 0.4, 0], [0, 0, 0], { ax: "y" }), part(prism([[-0.02, 1.0], [0.2, 1.52], [-0.2, 1.52]], 0.04, 0.01), "#ff8a2e", K.plain, [0, 0, 0.07]), part(BUD, "#4fa046", K.plain, [0, 1.64, 0.08], [0, 0, 0], { s: [0.16, 0.13, 0.03] })], [7.4, 1.6, 2.5], [-0.12, -0.15, 0.05]));
  return dress(bake(group(p), "veg-bed"));
};
