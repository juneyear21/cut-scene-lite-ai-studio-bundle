// What is underfoot in the garden: one flat ground whose paint is lawn and flagstones (ToonPlaceMat), the grass that stands up out
// of it, daisies and clover, fallen petals and a few loose leaves. Every blade leans with the breeze and lies over in a gust.
// @ts-ignore three ships no types here
import * as THREE from "three";
import { rng, shade, newId } from "./ToonCore";
import { K, part, group, bake, prism, board } from "./ToonYardKit";
import { PK, GUST_DIR, dress, many, bladeMat, M4 } from "./ToonPlaceMat";
import type { Gust } from "./Place";

const H = Math.PI / 2;
/** The ground's own coordinates are the garden's, so the paint turns with it. */
export const ground = () => {
  const g = new THREE.PlaneGeometry(1500, 900); g.rotateX(-H); g.translate(100, 0, -200);
  return dress(bake(group([part(g, "#7cc04a", PK.ground)]), "ground", false));
};

/** How hard the gust blows at a place, 0..1: the shader's band without its ragged edge. */
const DX = +GUST_DIR.x, DZ = +GUST_DIR.y;
export const gustOn = (x: number, z: number, g: Gust | null) => { if (!g) return 0; const d = ((x - g.x) * DX + (z - g.z) * DZ) / g.r; return g.k * Math.exp(-d * d); };

// ---- blades and small flowers: thin shapes with their own colours, all lit from above --------------------------------
type Tri = [number[], number[], number[], THREE.Color, THREE.Color, THREE.Color];
const thin = (tris: Tri[]) => {
  const P: number[] = [], C: number[] = [];
  for (const [a, b, c, i, j, k] of tris) { P.push(...a, ...b, ...c); for (const q of [i, j, k]) C.push(q.r, q.g, q.b); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); return g;
};
const tuft = (seed: number, n: number, h: number, tips: string[], wide = 1) => {
  const r = rng(seed), out: Tri[] = [], foot = new THREE.Color("#6fae3c");
  for (let i = 0; i < n; i++) {
    const a = r() * 6.28, d = r() * 0.3, x = Math.cos(a) * d * 1.5, z = Math.sin(a) * d, l = h * (0.45 + r() * 0.75), lean = 0.15 + r() * 0.5, la = a + (r() - 0.5) * 1.6, w = (0.05 + r() * 0.045) * wide, f = (r() - 0.5) * 1.6, wx = Math.cos(f) * w, wz = Math.sin(f) * w;
    const mx = x + Math.cos(la) * lean * l * 0.32, mz = z + Math.sin(la) * lean * l * 0.32, T = [x + Math.cos(la) * lean * l, l, z + Math.sin(la) * lean * l], tip = new THREE.Color(tips[i % tips.length]!), mid = foot.clone().lerp(tip, 0.7);
    const A = [x - wx * 0.6, 0, z - wz * 0.6], B = [x + wx * 0.6, 0, z + wz * 0.6], D = [mx - wx * 0.85, l * 0.55, mz - wz * 0.85], E = [mx + wx * 0.85, l * 0.55, mz + wz * 0.85];
    out.push([A, B, E, foot, foot, mid], [A, E, D, foot, mid, mid], [D, E, T, mid, mid, tip]);
  }
  return thin(out);
};
/** a flat flower facing up and a little towards us: petals, a button, a stalk */
const bloom = (petals: number, R: number, h: number, c: string, button: string) => {
  const out: Tri[] = [], a = new THREE.Color(c), b = new THREE.Color(shade(c, 0.86)), y = new THREE.Color(button), s = new THREE.Color("#4f9437"), at = (r: number, t: number, up = 0) => [Math.cos(t) * r, h + up - Math.sin(t) * r * 0.42, Math.sin(t) * r * 0.9];
  for (let i = 0; i < petals; i++) { const t = (i / petals) * 6.283, w = 2.5 / petals; out.push([at(0, 0), at(R * 0.8, t - w), at(R, t), b, a, a], [at(0, 0), at(R, t), at(R * 0.8, t + w), b, a, a]); }
  for (let i = 0; i < 6; i++) out.push([at(0, 0, 0.05), at(R * 0.36, i * 1.047, 0.04), at(R * 0.36, (i + 1) * 1.047, 0.04), y, y, y]);
  out.push([[-0.03, 0, 0], [0.03, 0, 0], [0, h, 0], s, s, s]); return thin(out);
};
const clover = () => {
  const out: Tri[] = [], r = rng(4);
  for (let k = 0; k < 6; k++) { const x = (r() - 0.5) * 1.5, z = (r() - 0.5) * 1.1, y = 0.12 + r() * 0.16, q = r() * 6, c = new THREE.Color(k % 2 ? "#3f8f3c" : "#4da044"), p = new THREE.Color("#8fcf6a"); for (let i = 0; i < 3; i++) { const t = q + i * 2.094, e = (d: number, u: number) => [x + Math.cos(t + u) * d, y, z + Math.sin(t + u) * d]; out.push([e(0, 0), e(0.27, -0.55), e(0.3, 0), p, c, c], [e(0, 0), e(0.3, 0), e(0.27, 0.55), p, c, c]); } }
  return thin(out);
};

/** Is the ground here free lawn (not flagstones, not the children's sand, not under the far house)? */
const lawnAt = (x: number, z: number) => (z < -9.4 || z > 11.4) && z > -43.6 && !(x > 0.4 && x < 27.6 && z < -26.4);
export const grass = () => {
  const r = rng(4242), g = new THREE.Group(), all: { m: THREE.InstancedMesh; at: number[][]; soft: number }[] = [];
  const sow = (geo: THREE.BufferGeometry, at: number[][], name: string, soft: number) => {
    const m = new THREE.InstancedMesh(geo, bladeMat, at.length); at.forEach((q, i) => m.setMatrixAt(i, M4(q[0]!, 0, q[1]!, q[3]!, q[2]!)));
    m.name = name; m.castShadow = false; m.receiveShadow = true; m.frustumCulled = false; m.userData = { ink: true, soft: true, id: newId() }; g.add(m); all.push({ m, at, soft });
  };
  const free: number[][] = [], edge: number[][] = [], put = (l: number[][], x: number, z: number, s: number) => l.push([x, z, s, (r() - 0.5) * 1.6]);
  // loose groups on the lawn, thick where the cameras stand still, thin far down the walk
  for (let i = 0; i < 2300; i++) { const x = -120 + r() * 250, z = -43 + r() * 78, n = r() < 0.4 ? 3 : 1; for (let k = 0; k < n; k++) { const X = x + (r() - 0.5) * 2.4 * (n - 1), Z = z + (r() - 0.5) * 1.6 * (n - 1); if (lawnAt(X, Z)) put(free, X, Z, 0.6 + r() * 0.65); } }
  for (let i = 0; i < 700; i++) { const x = 130 + r() * 150, z = -42 + r() * 90; if (lawnAt(x, z)) put(free, x, z, 0.9 + r() * 0.8); }
  // where the mower cannot go: along the fence, along the stones, and small ones in the joints
  for (let x = -140; x < 300; x += 0.42) if (r() < 0.82 && !(x > 0 && x < 28)) put(edge, x, -43.1 + (r() - 0.5) * 0.9, 1 + r() * 1.25);
  for (let x = -110; x < 290; x += 0.5) for (const z of [-9.4, 11.3]) if (Math.sin(x * 0.7 + z) + Math.sin(x * 0.23) + r() > 0) put(edge, x, z + (r() - 0.5) * 1.7, 0.42 + r() * 0.55);
  for (let i = 0; i < 420; i++) put(edge, -90 + r() * 240, -8.5 + r() * 19, 0.2 + r() * 0.16);
  const tips = [["#5aa53a", "#4a9636"], ["#66b03c", "#83c84a"], ["#4d9a3a", "#6db741"], ["#8ccf4e", "#58a63c"]], kinds = [tuft(3, 9, 1.05, tips[0]!), tuft(8, 13, 0.85, tips[1]!), tuft(13, 6, 1.3, tips[2]!, 1.2), tuft(22, 15, 0.75, tips[3]!)];
  const list = [...free, ...edge]; kinds.forEach((k, i) => sow(k, list.filter((_, j) => j % 4 === i), "tufts-" + i, 1));
  // daisies in drifts, a few buttercups, clover
  const drift = (n: number, x0: number, x1: number, z0: number, z1: number, spread: number, per: number) => { const l: number[][] = []; for (let i = 0; i < n; i++) { const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0); for (let k = 0; k < per; k++) { const X = x + (r() + r() - 1) * spread, Z = z + (r() + r() - 1) * spread * 0.6; if (lawnAt(X, Z)) l.push([X, Z, 0.75 + r() * 0.5, (r() - 0.5) * 1.4]); } } return l; };
  sow(bloom(9, 0.36, 0.55, "#ffffff", "#ffc928"), [...drift(46, -110, 130, -42, -10, 5, 13), ...drift(16, -30, 130, 13, 34, 5, 12), ...drift(14, 130, 270, -40, 40, 7, 12)], "daisies", 0.6);
  sow(bloom(5, 0.27, 0.42, "#ffd63d", "#f0a81c"), drift(22, -110, 200, -41, 34, 4, 7), "buttercups", 0.6);
  sow(clover(), drift(60, -110, 130, -42, 30, 3, 7), "clover", 0.2);
  /** each blade leans from its foot: the second column of its matrix is where "up" goes */
  const set = (t: number, wind: number, gust: Gust | null) => all.forEach(({ m, at, soft }) => {
    const e = m.instanceMatrix.array as Float32Array;
    for (let i = 0; i < at.length; i++) {
      const [x, z, s] = at[i] as [number, number, number], u = t * 1.7 - x * 0.21 + z * 0.17, k = gustOn(x, z, gust), b = soft * s;
      const a = (0.07 + 0.1 * Math.sin(u) + 0.04 * Math.sin(u * 2.7 + x)) * wind + k * (0.85 + 0.2 * Math.sin(t * 13 + x * 0.9));
      e[i * 16 + 4] = b * a * (k ? DX * k + (1 - k) * 0.9 : 0.9); e[i * 16 + 5] = s * (1 - 0.3 * k * soft); e[i * 16 + 6] = b * a * (k ? DZ * k + (1 - k) * 0.3 : 0.3);
    }
    m.instanceMatrix.needsUpdate = true;
  });
  set(0, 1, null);
  return { group: g, set };
};

/** A leaf off the garden trees, lying flat with its ends curled up. */
const leaf = (color: string, curl: number) => {
  const g = prism([[-1, 0], [-0.55, -0.32], [0, -0.46], [0.55, -0.36], [1.15, 0], [0.55, 0.36], [0, 0.46], [-0.55, 0.32]], 0.045, 0.012);
  g.rotateX(-H);
  const P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, P.getY(i) + curl * P.getX(i) ** 2 + 0.12 * Math.abs(P.getZ(i)));
  g.computeVertexNormals();
  return bake(group([part(g, color, K.leaf), part(board(2.3, 0.07, 0.05, 0.01), shade(color, 0.62), K.plain, [-0.05, 0.075 + curl * 0.3, 0], [-H, 0, 0]), ...[-0.3, 0.2, 0.62].flatMap((x) => [-1, 1].map((k) => part(board(0.5, 0.035, 0.03, 0.006), shade(color, 0.72), K.plain, [x + 0.17, 0.09 + curl * x * x, k * 0.19], [-H, 0, -k * 0.85])))]), "leaf", false);
};
/** Lying about, a few of them sliding; and a flock that only a gust picks up, always behind the rig. */
export const leaves = () => {
  const r = rng(505), N = 4, at: { x: number; z: number; a: number; s: number; blow: boolean }[][] = [[], [], [], []], AIR = 9;
  const put = (x: number, z: number, blow = false) => at[Math.floor(r() * N)]!.push({ x, z, a: r() * 6.28, s: 0.42 + r() * 0.34, blow });
  for (let i = 0; i < 60; i++) put(-130 + r() * 400, -42 + r() ** 1.6 * 10);
  for (const x of [-66, -44.5, -22.5, 35, 82, 122]) for (let i = 0; i < 9; i++) put(x + (r() + r() - 1) * 12, -24 + (r() + r() - 1) * 12);
  for (let i = 0; i < 52; i++) put(-80 + r() * 240, -30 + r() * 38, i % 5 === 0);
  const cols = ["#e8a33a", "#d9702f", "#f2c548", "#8cc044"], g = new THREE.Group();
  const meshes = at.map((l, k) => { const m = many(leaf(cols[k]!, k % 2 ? 0.16 : 0.07), [...l.map((q) => M4(q.x, 0.05, q.z, q.a, q.s)), ...Array.from({ length: AIR }, () => M4(0, -50, 0))], "leaves-" + k, false); m.frustumCulled = false; g.add(m); return m; });
  const set = (t: number, wind: number, gust: Gust | null) => at.forEach((l, k) => {
    l.forEach((q, i) => {
      const u = t * (0.9 + (i % 3) * 0.5) * wind + i * 1.7, lift = gustOn(q.x, q.z, gust); if (!q.blow && !gust) { meshes[k].setMatrixAt(i, M4(q.x, 0.05, q.z, q.a, q.s)); return; }
      const run = u + Math.sin(u * 1.3) * 0.7, z = q.blow ? -30 + ((((q.z + 30 + run * 1.6) % 38) + 38) % 38) : q.z, hop = (q.blow ? Math.max(0, Math.sin(u * 2.4)) ** 6 * 0.9 * wind : 0) + lift * (0.7 + 0.5 * Math.sin(t * 9 + i));
      meshes[k].setMatrixAt(i, M4(q.x + (q.blow ? Math.sin(u * 0.8) * 0.6 : 0) + lift * DX * 2, 0.05 + hop, z + lift * DZ * 2, q.a + (q.blow ? u * 0.6 : 0) + lift * 3, q.s, hop * 0.9, 0));
    });
    for (let i = 0; i < AIR; i++) {
      const j = k * AIR + i, h = (n: number) => ((Math.sin(j * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1, side = (h(1) - 0.5) * 62, back = (h(2) - 0.35) * 20;
      const x = gust ? gust.x - DX * back - DZ * side : 0, z = gust ? gust.z - DZ * back + DX * side : 0, on = gust && z < -7 && z > -43 ? gust.k : 0;
      meshes[k].setMatrixAt(l.length + i, on ? M4(x, 1.5 + h(3) * 15 + Math.sin(t * 5 + j) * 0.9, z, t * 4 + j, 0.62 * on, t * (5 + h(4) * 4) + j, t * 3 + j) : M4(0, -50, 0));
    }
    meshes[k].instanceMatrix.needsUpdate = true;
  });
  set(0, 1, null);
  return { group: g, set };
};

