// Living skin and cloth: tubes swept along bent bones (fingers, forearms, sleeves, trouser legs) that melt into a soft body (palm, shirt, hips).
// Everything of one body shares an ink id, so a joint never draws a ring; the ink still finds one finger lying against another.
// A tube is laid again from its joints when they move, so any pose is one unbroken surface. Pure function of the joints. 1 unit = 10 cm.
// @ts-ignore three ships no types here
import * as THREE from "three";
import { canvasTex, inkId, ramp, shade } from "./ToonCore";
import type { Solid } from "./Soft";
import { K, paintMat, part as kitPart, type PartOpt } from "./ToonYardKit";
import type { P3 } from "./ToonFxAir";

const PI = Math.PI;
let ID = 7000, inside = false;
export const nid = () => ++ID;
/** Ink ids of a prop built inside start at `from`, whatever was built before it: every page of a render draws the same ids.
 * The draw order is fixed too: where two surfaces touch, the first one drawn wins a pixel, and three.js would go by age. Just under 0: after the sky and clouds, before air. */
export const numbered = <T extends { group: THREE.Object3D }>(from: number, build: () => T): T => { if (inside) return build(); const was = ID; ID = from; inside = true; try { const made = build(); let i = 0; made.group.traverse((o: THREE.Object3D) => { o.renderOrder = (from - 40000 + i++) / 1e5; }); return made; } finally { ID = was; inside = false; } };
/** the kit's part(), with an id of ours when none is given (the kit's own count depends on what was built before) */
export const part = (g: THREE.BufferGeometry, color: string, kind = 0, at: P3 = [0, 0, 0], rot: P3 = [0, 0, 0], o: PartOpt = {}) => kitPart(g, color, kind, at, rot, { ...o, id: o.id ?? nid() });
export const add3 = (a: P3, b: P3, k = 1): P3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const sub3 = (a: P3, b: P3): P3 => add3(a, b, -1);
export const mix3 = (a: P3, b: P3, t: number): P3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const dot3 = (a: P3, b: P3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross3 = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len3 = (a: P3) => Math.hypot(a[0], a[1], a[2]);
export const unit3 = (a: P3): P3 => { const l = len3(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** distance between two angles */
const turn = (a: number, b: number) => { const d = (a - b) % (2 * PI); return d > PI ? d - 2 * PI : d < -PI ? d + 2 * PI : d; };
export const bump = (x: number, at: number, w: number) => Math.exp(-(((x - at) / w) ** 2));
export const hump = (th: number, at: number, w: number) => Math.exp(-((turn(th, at) / w) ** 2));

/** Half width and half thickness at a place on the tube: q counts joints (0 = the first, 1.5 = half way from the second to the third). */
export type Profile = [q: number, wide: number, thick: number][];
export type TubeSpec = {
  /** rings on each straight bone and round each corner, points round, rings on the round end (0 = open) */
  bones: number[]; corner?: number; round?: number; cap?: number;
  profile: Profile;
  /** swelling at (q, angle): angle 0 = the side axis, PI/2 = the back */
  extra?: (q: number, th: number) => number;
};
/** A tube through joints. side = its width axis at each joint; its back is side x direction. trim = how far before a joint the bend begins. */
/** beyond joint upTo a tube no longer melts; it lets go softly, so no ring shows where */
const loosen = (q: number, upTo: number) => 0.5 * Math.max(0, Math.min(1, (q - upTo + 0.45) / 0.45)) ** 2;
export class Tube {
  readonly N: number; readonly M: number; readonly pos: Float32Array; readonly nor: Float32Array; readonly q: Float32Array; readonly s: Float32Array; readonly index: number[] = [];
  private c: Float32Array; private t: Float32Array; private a: Float32Array; private b: Float32Array; private w: Float32Array; private rim: Float32Array; ru: Float32Array; rv: Float32Array; private body: number;
  constructor(private o: TubeSpec) {
    const corner = o.corner ?? 7, cap = o.cap ?? 0; this.M = o.round ?? 22; this.body = o.bones.reduce((x, n) => x + n + 1, 0) + (o.bones.length - 1) * (corner - 1); const N = (this.N = this.body + cap), F = (n: number) => new Float32Array(n);
    this.pos = F(N * (this.M + 1) * 3); this.nor = F(N * (this.M + 1) * 3); this.q = F(N); this.s = F(N); this.c = F(N * 3); this.t = F(N * 3); this.a = F(N * 3); this.b = F(N * 3); this.w = F(N * 3); this.rim = F(N).fill(9); this.ru = F(N); this.rv = F(N);
    const m = this.M + 1; for (let i = 0; i < N - 1; i++) for (let j = 0; j < this.M; j++) { const p = i * m + j; this.index.push(p, p + m, p + m + 1, p, p + m + 1, p + 1); }
  }
  get verts() { return this.N * (this.M + 1); }
  private size(q: number): [number, number] { const P = this.o.profile; if (q <= P[0]![0]) return [P[0]![1], P[0]![2]]; for (let i = 1; i < P.length; i++) if (q <= P[i]![0]) { const a = P[i - 1]!, b = P[i]!, t = (q - a[0]) / (b[0] - a[0]), e = t * t * (3 - 2 * t); return [lerp(a[1], b[1], e), lerp(a[2], b[2], e)]; } const z = P[P.length - 1]!; return [z[1], z[2]]; }
  lay(J: P3[], side: P3[], trim: number[]) {
    const { o, M, N, body } = this, corner = o.corner ?? 7, n = J.length - 1, D = J.slice(1).map((p, i) => unit3(sub3(p, J[i]!))), L = J.slice(1).map((p, i) => len3(sub3(p, J[i]!))); let k = 0, run = 0;
    const put = (p: P3, d: P3, q: number, w?: P3, R = 9) => {
      const f = Math.min(n - 1, Math.max(0, Math.floor(q))), e = Math.min(1, Math.max(0, q - f)), s = mix3(side[f]!, side[f + 1]!, e), a = unit3(add3(s, d, -dot3(s, d))), b = cross3(a, d); if (k) run += Math.hypot(p[0] - this.c[k * 3 - 3]!, p[1] - this.c[k * 3 - 2]!, p[2] - this.c[k * 3 - 1]!);
      this.c.set(p, k * 3); this.t.set(d, k * 3); this.a.set(a, k * 3); this.b.set(b, k * 3); this.w.set(w ?? [0, 0, 0], k * 3); this.rim[k] = R; this.q[k] = q; this.s[k] = run; const [u, v] = this.size(q); this.ru[k] = u; this.rv[k] = v; k++;
    };
    const T = J.map((_, i) => (i === 0 || i === n ? 0 : Math.min(trim[i] ?? 0.1, L[i - 1]! * (i === 1 ? 0.9 : 0.46), L[i]! * 0.46)));
    for (let i = 0; i < n; i++) {
      const A = T[i]! / L[i]!, B = 1 - T[i + 1]! / L[i]!, d = D[i]!;
      for (let r = 0; r <= o.bones[i]!; r++) { const e = lerp(A, B, r / o.bones[i]!); put(add3(J[i]!, d, e * L[i]!), d, i + e); }
      if (i < n - 1) {
        const v = D[i + 1]!, ph = Math.acos(Math.min(1, Math.max(-1, dot3(d, v)))), w = ph > 1e-3 ? unit3(add3(v, d, -dot3(v, d))) : ([0, 0, 0] as P3), tr = T[i + 1]!, R = ph > 1e-3 ? tr / Math.tan(ph / 2) : 9, p0 = add3(J[i + 1]!, d, -tr), qa = i + B, qb = i + 1 + tr / L[i + 1]!;
        for (let r = 1; r < corner; r++) { const e = r / corner, al = ph * e; if (ph > 1e-3) put(add3(add3(p0, d, R * Math.sin(al)), w, R * (1 - Math.cos(al))), add3([d[0] * Math.cos(al), d[1] * Math.cos(al), d[2] * Math.cos(al)], w, Math.sin(al)), lerp(qa, qb, e), w, R); else put(add3(p0, d, 2 * tr * e), d, lerp(qa, qb, e)); }
      }
    }
    const [ru, rv] = this.size(n), cap = o.cap ?? 0, end = J[n]!, d = D[n - 1]!;
    for (let r = 1; r <= cap; r++) { const e = Math.sin(((r / cap) * PI) / 2), f = Math.max(0.004, Math.sqrt(Math.max(0, 1 - e * e))); put(add3(end, d, e * rv), d, n + e); this.ru[k - 1] = ru * f; this.rv[k - 1] = rv * f; }
    const { pos, nor } = this, m = M + 1;
    for (let i = 0; i < N; i++) for (let j = 0; j < m; j++) {
      const th = ((j % M) / M) * 2 * PI, x = o.extra && i < body ? o.extra(this.q[i]!, th) : 0, cu = Math.cos(th), sv = Math.sin(th), u = cu * (this.ru[i]! + x), v = sv * (this.rv[i]! + x), z = (i * m + j) * 3, h = i * 3;
      let px = this.a[h]! * u + this.b[h]! * v, py = this.a[h + 1]! * u + this.b[h + 1]! * v, pz = this.a[h + 2]! * u + this.b[h + 2]! * v;
      const lim = this.rim[i]! * 0.9; if (lim < 8) { const c = px * this.w[h]! + py * this.w[h + 1]! + pz * this.w[h + 2]!; if (c > lim) { px -= this.w[h]! * (c - lim); py -= this.w[h + 1]! * (c - lim); pz -= this.w[h + 2]! * (c - lim); } } // the inside of a bend folds, it never turns inside out
      pos[z] = this.c[h]! + px; pos[z + 1] = this.c[h + 1]! + py; pos[z + 2] = this.c[h + 2]! + pz;
    }
    for (let i = 0; i < N; i++) for (let j = 0; j < m; j++) {
      const z = (i * m + j) * 3, h = i * 3, up = (Math.min(N - 1, i + 1) * m + j) * 3, dn = (Math.max(0, i - 1) * m + j) * 3, r = (i * m + ((j + 1) % M)) * 3, l = (i * m + ((j + M - 1) % M)) * 3;
      const e: P3 = [pos[up]! - pos[dn]!, pos[up + 1]! - pos[dn + 1]!, pos[up + 2]! - pos[dn + 2]!], f: P3 = [pos[r]! - pos[l]!, pos[r + 1]! - pos[l + 1]!, pos[r + 2]! - pos[l + 2]!], out = unit3([pos[z]! - this.c[h]!, pos[z + 1]! - this.c[h + 1]!, pos[z + 2]! - this.c[h + 2]!]);
      let g = unit3(cross3(e, f)); if (o.cap && i === N - 1) g = [this.t[h]!, this.t[h + 1]!, this.t[h + 2]!]; else if (!(dot3(g, out) > 0.15)) g = out; nor[z] = g[0]; nor[z + 1] = g[1]; nor[z + 2] = g[2];
    }
  }
  /** How far p is from the skin, and which way out (written to n). upTo: the tube lets go softly before this joint. */
  dist(x: number, y: number, z: number, n: P3, upTo = 99): number {
    let k = 0, best = 1e9; const { c, body, t, a: A, b: B } = this; for (let i = 0; i < body; i++) { const a = x - c[i * 3]!, b = y - c[i * 3 + 1]!, d = z - c[i * 3 + 2]!, l = a * a + b * b + d * d; if (l < best) { best = l; k = i; } }
    const h = k * 3; let a = x - c[h]!, b = y - c[h + 1]!, d = z - c[h + 2]!; const along = a * t[h]! + b * t[h + 1]! + d * t[h + 2]!, end = (k === 0 && along < 0) || (k === body - 1 && along > 0);
    const j = along > 0 ? Math.min(body - 1, k + 1) : Math.max(0, k - 1), gap = Math.abs(this.s[j]! - this.s[k]!), e = end || gap < 1e-6 ? 0 : Math.min(1, Math.abs(along) / gap), q = lerp(this.q[k]!, this.q[j]!, e), ru = lerp(this.ru[k]!, this.ru[j]!, e), rv = lerp(this.rv[k]!, this.rv[j]!, e), free = loosen(q, upTo);
    if (!end) { a -= along * t[h]!; b -= along * t[h + 1]!; d -= along * t[h + 2]!; }
    const l = Math.hypot(a, b, d) || 1e-6; if (end) { n[0] = a / l; n[1] = b / l; n[2] = d / l; return l - Math.min(ru, rv) + free; }
    const u = a * A[h]! + b * A[h + 1]! + d * A[h + 2]!, v = a * B[h]! + b * B[h + 1]! + d * B[h + 2]!, m = Math.hypot(u, v), r = m > 1e-6 ? m / Math.hypot(u / ru, v / rv) : ru, gu = u / (ru * ru), gv = v / (rv * rv), g = Math.hypot(gu, gv) || 1;
    n[0] = (A[h]! * gu + B[h]! * gv) / g; n[1] = (A[h + 1]! * gu + B[h + 1]! * gv) / g; n[2] = (A[h + 2]! * gu + B[h + 2]! * gv) / g; return l - r + free;
  }
  /** quick test: is p anywhere near (one ball round every five rings) */
  near(x: number, y: number, z: number, pad: number, upTo = 99) { const { c, body } = this; for (let i = 0; i < body && this.q[i]! < upTo; i += 5) { const m = Math.min(body - 1, i + 2) * 3, e = Math.min(body - 1, i + 5) * 3, r = Math.max(this.ru[m / 3]!, this.rv[m / 3]!, this.ru[e / 3]!) + pad + 0.06 + Math.hypot(c[e]! - c[i * 3]!, c[e + 1]! - c[i * 3 + 1]!, c[e + 2]! - c[i * 3 + 2]!) * 0.65, a = x - c[m]!, b = y - c[m + 1]!, d = z - c[m + 2]!; if (a * a + b * b + d * d < r * r) return true; } return false; }
  /** a point on the laid skin, lifted off it */
  at(q: number, th: number, lift: number, out: Float32Array, o: number, no?: Float32Array) {
    let i = 0; while (i < this.N - 2 && this.q[i + 1]! < q) i++; const e = Math.min(1, Math.max(0, (q - this.q[i]!) / (this.q[i + 1]! - this.q[i]! || 1))), m = this.M + 1, w = ((th / (2 * PI)) % 1 + 1) % 1 * this.M, j = Math.min(this.M - 1, Math.floor(w)), f = w - j;
    for (let k = 0; k < 3; k++) { const g = (A: Float32Array) => lerp(lerp(A[(i * m + j) * 3 + k]!, A[(i * m + j + 1) * 3 + k]!, f), lerp(A[((i + 1) * m + j) * 3 + k]!, A[((i + 1) * m + j + 1) * 3 + k]!, f), e), nn = g(this.nor); out[o + k] = g(this.pos) + nn * lift; if (no) no[o + k] = nn; }
  }
  /** centre and axes at q, for a ring or a cuff put on it */
  frame(q: number) { let i = 0; while (i < this.body - 1 && this.q[i]! < q) i++; const g = (A: Float32Array) => [A[i * 3]!, A[i * 3 + 1]!, A[i * 3 + 2]!] as P3; return { c: g(this.c), t: g(this.t), a: g(this.a), b: g(this.b), ru: this.ru[i]!, rv: this.rv[i]! }; }
}

// ---------- melting tubes and a body into each other ----------
type Field = (x: number, y: number, z: number, n: P3) => number;
/** a Solid with its outward direction */
export const field = (s: Solid, e = 0.006): Field => (x, y, z, n) => { const d = s(x, y, z); if (d < 0.5) { n[0] = s(x + e, y, z) - d; n[1] = s(x, y + e, z) - d; n[2] = s(x, y, z + e) - d; const l = Math.hypot(n[0], n[1], n[2]) || 1; n[0] /= l; n[1] /= l; n[2] /= l; } return d; };
const nb: P3 = [0, 0, 0];
export type Neighbour = { f: Field; near?: (x: number, y: number, z: number, pad: number) => boolean };
/** The soft union of a skin (a0 away, facing n0) with its neighbours; the same from every side, so skins meet without a step. */
const union = (x: number, y: number, z: number, a0: number, n0: P3 | undefined, by: Neighbour[], K: number, g: P3, off = 0) => {
  let sum = 0; g[0] = g[1] = g[2] = 0; if (n0) { sum = Math.exp(-a0 / K); g[0] = n0[0] * sum; g[1] = n0[1] * sum; g[2] = n0[2] * sum; }
  for (const { f } of by) { const w = Math.exp(Math.min(40, -(f(x, y, z, nb) + off) / K)); sum += w; g[0] += nb[0] * w; g[1] += nb[1] * w; g[2] += nb[2] * w; }
  const l = Math.hypot(g[0], g[1], g[2]) || 1; g[0] /= l; g[1] /= l; g[2] /= l; return [-K * Math.log(sum || 1e-30), Math.max(0.6, l / (sum || 1))] as const;
};
/** How soft the joints are: one number, or a rule of the place, so every skin that meets there agrees. */
type Softness = number | ((x: number, y: number, z: number) => number);
const softAt = (K: Softness, x: number, y: number, z: number) => (typeof K === "number" ? K : K(x, y, z));
/** Move points of one skin onto the union. Points inside a neighbour go under its skin, so two skins never lie in one place. */
export const melt = (pos: Float32Array, nor: Float32Array, from: Float32Array, fromN: Float32Array, count: number, list: Neighbour[], soft: Softness, only?: number[], off?: (i: number) => number) => {
  const g: P3 = [0, 0, 0], n0: P3 = [0, 0, 0];
  for (let c = 0; c < (only?.length ?? count); c++) {
    const i = only ? only[c]! : c, o = i * 3; let x = from[o]!, y = from[o + 1]!, z = from[o + 2]!, a0 = 0; for (let j = 0; j < 3; j++) { n0[j as 0] = fromN[o + j]!; pos[o + j] = from[o + j]!; nor[o + j] = fromN[o + j]!; }
    let K = softAt(soft, x, y, z); const pad = 5 * K, by = list.filter((l) => !l.near || l.near(x, y, z, pad)); if (!by.length) continue;
    const far = off?.(i) ?? 0; let low = 9; for (const { f } of by) low = Math.min(low, f(x, y, z, nb) + far); if (low > pad || low < -pad) continue; const goal = Math.min(0, low) * 0.6;
    for (let r = 0; r < 3; r++) { if (r) K = softAt(soft, x, y, z); const [F, l] = union(x, y, z, a0, n0, by, K, g, far), s = Math.max(-0.4 * pad, Math.min(0.4 * pad, (goal - F) / l)); x += g[0] * s; y += g[1] * s; z += g[2] * s; a0 += s * dot3(g, n0); }
    pos[o] = x; pos[o + 1] = y; pos[o + 2] = z; nor[o] = g[0]; nor[o + 1] = g[1]; nor[o + 2] = g[2];
  }
};
/** the nearest point of the union's skin, lifted off it */
export const onto = (p: P3, by: Neighbour[], K: Softness, lift: number, g: P3): P3 => { for (let r = 0; r < 6; r++) { const [F, l] = union(p[0], p[1], p[2], 0, undefined, by, softAt(K, ...p), g); p = add3(p, g, (lift - F) / l); } return p; };
/** upTo: only the root of the tube, to this joint */
export const tubeField = (t: Tube, upTo = 99): Neighbour => ({ f: (x: number, y: number, z: number, n: P3) => t.dist(x, y, z, n, upTo), near: (x: number, y: number, z: number, pad: number) => t.near(x, y, z, pad, upTo) });
/** the body into which the tube runs; far = beyond this q nothing melts */
export const meltTube = (t: Tube, list: Neighbour[], K: Softness, far: number, letGo = true) => { let r = 0; while (r < t.N && t.q[r]! < far) r++; const m = (t.M + 1) * 3, p = t.pos.subarray(0, r * m), n = t.nor.subarray(0, r * m); melt(p, n, p.slice(), n.slice(), r * (t.M + 1), list, K, undefined, letGo ? (i) => loosen(t.q[Math.floor(i / (t.M + 1))]!, far) : undefined); };

// ---------- one mesh from many living pieces ----------
type Piece = { at: number; n: number; write: (p: Float32Array, n: Float32Array) => void };
/** Collect pieces, then make(): one mesh. refresh() asks every piece to write itself again. */
export class Living {
  private C: number[] = []; private G: number[] = []; private I: number[] = []; private Q: number[] = []; private U: number[] = []; private X: number[] = []; private pieces: Piece[] = []; private n = 0;
  mesh!: THREE.Mesh; private g = new THREE.BufferGeometry();
  piece(n: number, index: number[], o: { id: number; soft?: boolean; kind?: number }, look: (i: number) => { c: THREE.Color; g?: P3; uv?: [number, number] }, write: Piece["write"]) {
    for (const x of index) this.X.push(x + this.n); const id = inkId(o.id) + (o.soft ? 2 : 0);
    for (let i = 0; i < n; i++) { const l = look(i); this.C.push(l.c.r, l.c.g, l.c.b); this.G.push(...(l.g ?? [0, 0, 0])); this.U.push(...(l.uv ?? [0, 0])); this.I.push(id); this.Q.push(o.kind ?? K.flat); }
    this.pieces.push({ at: this.n, n, write }); this.n += n;
  }
  tube(t: Tube, id: number, paint: (q: number, th: number, p: P3, n: P3) => THREE.Color, o: { kind?: number; uv?: (s: number, th: number) => [number, number] } = {}) {
    const m = t.M + 1; this.piece(t.verts, t.index, { id, kind: o.kind }, (i) => { const r = Math.floor(i / m), th = ((i % m) / t.M) * 2 * PI; const at = (A: Float32Array) => [A[i * 3]!, A[i * 3 + 1]!, A[i * 3 + 2]!] as P3; return { c: paint(t.q[r]!, th, at(t.pos), at(t.nor)), g: [Math.cos(th) * 0.5, t.s[r]!, Math.sin(th) * 0.5], uv: o.uv?.(t.s[r]!, th) }; }, (p, n) => { p.set(t.pos); n.set(t.nor); });
  }
  /** A pen stroke lying on a tube, thin at both ends. thick(): live width 0..1. */
  stroke(t: Tube, path: [number, number][], r: number, color: string, thick?: () => number, id = 1) {
    const S = path.length > 4 ? 48 : 12, c = new THREE.Color(color), at = (u: number): [number, number] => { const x = u * (path.length - 1), i = Math.min(path.length - 2, Math.floor(x)), f = x - i, a = path[i]!, b = path[i + 1]!, p = path[i - 1] ?? a, d = path[i + 2] ?? b, cr = (k: 0 | 1) => 0.5 * (2 * a[k] + (b[k] - p[k]) * f + (2 * p[k] - 5 * a[k] + 4 * b[k] - d[k]) * f * f + (3 * a[k] - p[k] - 3 * b[k] + d[k]) * f ** 3); return [cr(0), cr(1)]; };
    const line = Array.from({ length: S + 1 }, (_, i) => at(i / S)), a = new Float32Array(3 * (S + 1)), na = new Float32Array(3 * (S + 1));
    this.ribbon(S, c, id, r, (P, N) => { line.forEach(([q, th], i) => t.at(q, th, 0.004, P, i * 3, N)); }, a, na, thick);
  }
  /** a pen stroke through points of space, laid by put() */
  ribbon(S: number, c: THREE.Color, id: number, r: number, put: (p: Float32Array, n: Float32Array) => void, a = new Float32Array(3 * (S + 1)), na = new Float32Array(3 * (S + 1)), thick?: () => number) {
    const idx: number[] = []; for (let i = 0; i < S; i++) { const p = i * 2; idx.push(p, p + 1, p + 2, p + 1, p + 3, p + 2, p, p + 2, p + 1, p + 1, p + 2, p + 3); }
    this.piece((S + 1) * 2, idx, { id, soft: true }, () => ({ c }), (P, N) => {
      put(a, na); const k = thick?.() ?? 1;
      for (let i = 0; i <= S; i++) { const u = Math.max(0, i - 1) * 3, v = Math.min(S, i + 1) * 3, d: P3 = [a[v]! - a[u]!, a[v + 1]! - a[u + 1]!, a[v + 2]! - a[u + 2]!], n: P3 = [na[i * 3]!, na[i * 3 + 1]!, na[i * 3 + 2]!], s = unit3(cross3(d, n)), w = r * k * Math.sqrt(Math.max(0.02, 1 - ((i / S) * 2 - 1) ** 2)); for (const e of [0, 1]) for (let j = 0; j < 3; j++) { P[(i * 2 + e) * 3 + j] = a[i * 3 + j]! + s[j]! * w * (e ? 1 : -1); N[(i * 2 + e) * 3 + j] = n[j]!; } }
    });
  }
  make(name: string, mat: THREE.Material = paintMat) {
    const g = this.g, at = (k: string, d: number[], n: number) => g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(d), n)); at("color", this.C, 3); at("gp", this.G, 3); at("pid", this.I, 1); at("kind", this.Q, 1); at("uv", this.U, 2);
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(this.n * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(this.n * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(this.X);
    const m = (this.mesh = new THREE.Mesh(g, mat)); m.name = name; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.userData = { ink: true, merged: true }; this.refresh(); return m;
  }
  /** the print again, once the piece at place k has its real shape */
  reuv(k: number, uv: (i: number) => [number, number]) { const { at, n } = this.pieces[k]!, a = this.g.attributes.uv; for (let i = 0; i < n; i++) a.setXY(at + i, ...uv(i)); a.needsUpdate = true; }
  refresh() { const P = this.g.attributes.position, N = this.g.attributes.normal; for (const { at, n, write } of this.pieces) write(P.array.subarray(at * 3, (at + n) * 3), N.array.subarray(at * 3, (at + n) * 3)); P.needsUpdate = N.needsUpdate = true; }
}

// ---------- cloth ----------
/** The shirt: coral cotton with a small cream block print, one tile = PRINT units. Made on first use, so the maths here also runs without a page. */
export const PRINT = 0.66;
export const SHIRT = "#e15846", SHIRT_DARK = "#97271f", SHIRT_BACK = "#ef8f78", CREAMY = "#fbeccb";
let cloth: THREE.Material | undefined;
export const shirtMat = (): THREE.Material => (cloth ??= new THREE.MeshToonMaterial({ gradientMap: ramp, vertexColors: true, map: canvasTex(512, 512, (c) => {
  c.fillStyle = SHIRT; c.fillRect(0, 0, 512, 512);
  // two blocks a tile, half a step apart: a little paisley drop with its dots, and a dot between
  for (const [x, y, flip] of [[128, 128, 1], [384, 384, -1]] as const) for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) {
    c.save(); c.translate(x + ox, y + oy); c.scale(flip, 1); c.rotate(0.35); c.fillStyle = CREAMY;
    c.beginPath(); c.moveTo(20, -58); c.bezierCurveTo(-6, -46, -40, -10, -34, 22); c.bezierCurveTo(-28, 50, 22, 52, 32, 20); c.bezierCurveTo(38, -4, 10, -18, 20, -58); c.fill();
    c.fillStyle = SHIRT; c.beginPath(); c.ellipse(0, 18, 13, 15, 0, 0, 7); c.fill(); c.fillStyle = CREAMY; c.beginPath(); c.arc(0, 19, 5.5, 0, 7); c.fill();
    for (const a of [-0.2, 0.55, 1.3, 2.0, 2.75, 3.4]) { c.beginPath(); c.arc(Math.cos(a) * 52 - 1, 16 + Math.sin(a) * 48, 5.6, 0, 7); c.fill(); } c.restore();
  }
  c.fillStyle = CREAMY; for (const [x, y] of [[384, 128], [128, 384]]) for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(x! + Math.cos(k * PI / 2) * 13, y! + Math.sin(k * PI / 2) * 13, 7.5, 0, 7); c.fill(); }
}) }));
export const SEAM = shade(SHIRT, 0.55);
