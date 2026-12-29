// Soft bodies: people, animals, cushions, car panels, rocks. Shapes are blended like clay, then skinned into one smooth mesh that
// takes the kit's toon light and ink like any other part.
//
//   const body = skin(join(0.2, egg([0, 2, 0], [1, 1.3, 0.8]), limb([0, 3, 0], [0, 4, 0.2], 0.5, 0.35)), [[-2, 0, -2], [2, 5, 2]], 0.04);
//   part(body, "#d8925a", K.plain)
//
// Each thing that should have its own ink line (shirt, arm, ear) is its own skin(). What flows together is one join().
// @ts-ignore three ships no types here
import * as THREE from "three";

type P = [number, number, number];
/** Distance to a surface: negative inside. */
export type Solid = (x: number, y: number, z: number) => number;

export const ball = (c: P, r: number): Solid => (x, y, z) => Math.hypot(x - c[0], y - c[1], z - c[2]) - r;
/** An ellipsoid with radii r, turned by rot (radians, XYZ). */
export const egg = (c: P, r: P, rot: P = [0, 0, 0]): Solid => {
  const e = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot)).transpose().elements;
  return (x, y, z) => {
    const a = x - c[0], b = y - c[1], d = z - c[2], u = e[0] * a + e[4] * b + e[8] * d, v = e[1] * a + e[5] * b + e[9] * d, w = e[2] * a + e[6] * b + e[10] * d;
    const k0 = Math.hypot(u / r[0], v / r[1], w / r[2]), k1 = Math.hypot(u / r[0] ** 2, v / r[1] ** 2, w / r[2] ** 2);
    return k1 < 1e-9 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1;
  };
};
/** A limb from a to b, radius ra at a and rb at b. */
export const limb = (a: P, b: P, ra: number, rb = ra): Solid => {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = d[0]! ** 2 + d[1]! ** 2 + d[2]! ** 2 || 1e-9;
  return (x, y, z) => { const p = x - a[0], q = y - a[1], s = z - a[2], t = Math.min(1, Math.max(0, (p * d[0]! + q * d[1]! + s * d[2]!) / l)); return Math.hypot(p - d[0]! * t, q - d[1]! * t, s - d[2]! * t) - ra - (rb - ra) * t; };
};
/** A box with rounded edges: half sizes h, edge radius r, turned by rot. */
export const brick = (c: P, h: P, r: number, rot: P = [0, 0, 0]): Solid => {
  const e = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot)).transpose().elements;
  return (x, y, z) => {
    const a = x - c[0], b = y - c[1], d = z - c[2], u = Math.abs(e[0] * a + e[4] * b + e[8] * d) - h[0] + r, v = Math.abs(e[1] * a + e[5] * b + e[9] * d) - h[1] + r, w = Math.abs(e[2] * a + e[6] * b + e[10] * d) - h[2] + r;
    return Math.hypot(Math.max(u, 0), Math.max(v, 0), Math.max(w, 0)) + Math.min(Math.max(u, v, w), 0) - r;
  };
};
/** A half space: everything on the side n points away from. Use with both() or cut() for a flat cut. */
export const below = (at: P, n: P): Solid => { const l = Math.hypot(...n); return (x, y, z) => ((x - at[0]) * n[0] + (y - at[1]) * n[1] + (z - at[2]) * n[2]) / l; };
const smin = (a: number, b: number, k: number) => { if (k <= 0) return Math.min(a, b); const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
/** Blend shapes into one; k is how wide the soft joint is (0 = a hard crease). */
export const join = (k: number, ...s: Solid[]): Solid => (x, y, z) => { let d = s[0]!(x, y, z); for (let i = 1; i < s.length; i++) d = smin(d, s[i]!(x, y, z), k); return d; };
/** a without b. */
export const cut = (k: number, a: Solid, b: Solid): Solid => (x, y, z) => -smin(-a(x, y, z), b(x, y, z), k);
/** Only where a and b overlap. */
export const both = (k: number, a: Solid, b: Solid): Solid => (x, y, z) => -smin(-a(x, y, z), -b(x, y, z), k);
/** Grow (or shrink) by r: the shirt over the chest is grow(chest, 0.06). */
export const grow = (a: Solid, r: number): Solid => (x, y, z) => a(x, y, z) - r;
/** Push the surface by f(x, y, z): folds, fur tufts, rock. Keep f small and smooth. */
export const push = (a: Solid, f: Solid): Solid => (x, y, z) => a(x, y, z) - f(x, y, z);
/** The same shape on the other side of x = 0 too. */
export const mirror = (a: Solid): Solid => (x, y, z) => a(Math.abs(x), y, z);

/**
 * Skin a solid inside the box [min, max] with cells of `step`. paint(x, y, z) may give a colour per point (stripes, a pale belly, a sock
 * line); its edges are as sharp as step. Aim for 60 to 200 cells along the longest side.
 */
export const skin = (f: Solid, [lo, hi]: [P, P], step: number, paint?: (x: number, y: number, z: number) => string): THREE.BufferGeometry => {
  const n = lo.map((v, i) => Math.ceil((hi[i]! - v) / step) + 1) as P, [nx, ny, nz] = n, at = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  const v = new Float32Array(nx * ny * nz).fill(1e3), B = 6, reach = step * B * 1.3;
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    const far = f(lo[0] + (i + B / 2) * step, lo[1] + (j + B / 2) * step, lo[2] + (k + B / 2) * step), skip = Math.abs(far) > reach;
    for (let c = k; c < Math.min(nz, k + B); c++) for (let b = j; b < Math.min(ny, j + B); b++) for (let a = i; a < Math.min(nx, i + B); a++) v[at(a, b, c)] = skip ? far : f(lo[0] + a * step, lo[1] + b * step, lo[2] + c * step);
  }
  const id = new Int32Array(nx * ny * nz).fill(-1), P3: number[] = [], X: number[] = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let sx = 0, sy = 0, sz = 0, c = 0;
    const edge = (a: P, b: P) => { const p = v[at(i + a[0], j + a[1], k + a[2])]!, q = v[at(i + b[0], j + b[1], k + b[2])]!; if (p < 0 === q < 0) return; const t = p / (p - q); sx += a[0] + (b[0] - a[0]) * t; sy += a[1] + (b[1] - a[1]) * t; sz += a[2] + (b[2] - a[2]) * t; c++; };
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { edge([0, a, b], [1, a, b]); edge([a, 0, b], [a, 1, b]); edge([a, b, 0], [a, b, 1]); }
    if (c) { id[at(i, j, k)] = P3.length / 3; P3.push(lo[0] + (i + sx / c) * step, lo[1] + (j + sy / c) * step, lo[2] + (k + sz / c) * step); }
  }
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; flip ? X.push(a, c, b, a, d, c) : X.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const o = v[at(i, j, k)]! < 0;
    if (o !== v[at(i + 1, j, k)]! < 0) quad(id[at(i, j - 1, k - 1)]!, id[at(i, j, k - 1)]!, id[at(i, j, k)]!, id[at(i, j - 1, k)]!, !o);
    if (o !== v[at(i, j + 1, k)]! < 0) quad(id[at(i - 1, j, k - 1)]!, id[at(i - 1, j, k)]!, id[at(i, j, k)]!, id[at(i, j, k - 1)]!, !o);
    if (o !== v[at(i, j, k + 1)]! < 0) quad(id[at(i - 1, j - 1, k)]!, id[at(i, j - 1, k)]!, id[at(i, j, k)]!, id[at(i - 1, j, k)]!, !o);
  }
  if (!X.length) throw new Error("skin: nothing inside the box");
  const m = P3.length / 3, N = new Float32Array(m * 3), C = paint && new Float32Array(m * 3), e = step * 0.6, col = new THREE.Color();
  for (let i = 0; i < m; i++) {
    let x = P3[i * 3]!, y = P3[i * 3 + 1]!, z = P3[i * 3 + 2]!, gx = 0, gy = 0, gz = 0, l = 1;
    for (let r = 0; r < 2; r++) { gx = f(x + e, y, z) - f(x - e, y, z); gy = f(x, y + e, z) - f(x, y - e, z); gz = f(x, y, z + e) - f(x, y, z - e); l = Math.hypot(gx, gy, gz) || 1; const d = Math.max(-step, Math.min(step, (f(x, y, z) * 2 * e) / l)); if (!r) { x -= (gx / l) * d; y -= (gy / l) * d; z -= (gz / l) * d; } }
    P3[i * 3] = x; P3[i * 3 + 1] = y; P3[i * 3 + 2] = z; N[i * 3] = gx / l; N[i * 3 + 1] = gy / l; N[i * 3 + 2] = gz / l;
    if (C) { col.set(paint!(x, y, z)); C[i * 3] = col.r; C[i * 3 + 1] = col.g; C[i * 3 + 2] = col.b; }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P3, 3)); g.setAttribute("normal", new THREE.BufferAttribute(N, 3)); if (C) g.setAttribute("rgb", new THREE.BufferAttribute(C, 3)); g.setIndex(X); return g;
};
