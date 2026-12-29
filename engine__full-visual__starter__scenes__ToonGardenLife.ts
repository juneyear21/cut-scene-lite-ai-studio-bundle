// What is alive in the garden: mynahs that hop, look and peck, and butterflies over the beds. Every pose is a pure function of t.
// @ts-ignore three ships no types here
import * as THREE from "three";
import { newId, shade } from "./ToonCore";
import { egg, join, limb, skin } from "./Soft";
import { K, part, group, bake, board, prism, rod, slab } from "./ToonYardKit";
import { dress, many, placeMat } from "./ToonPlaceMat";


const H = Math.PI / 2, BROWN = "#8f5a3a", WINGC = "#74452c", HOOD = "#2b2a38", YEL = "#ffc62e", WHITE = "#fff8ea", LEG = "#f0a92a";
const S = new THREE.SphereGeometry(1, 16, 12);
/** Hood, yellow bill, the bare yellow patch behind the eye: what tells a mynah. Origin where the neck leaves the body, facing +x. */
const headParts = (): THREE.Object3D[] => {
  const id = newId(), p: THREE.Object3D[] = [part(skin(join(0.3, egg([0.12, 0.36, 0], [0.42, 0.38, 0.36]), limb([-0.18, -0.16, 0], [0.08, 0.3, 0], 0.4, 0.33)), [[-0.7, -0.7, -0.5], [0.7, 0.9, 0.5]], 0.045), HOOD, K.plain, [0, 0, 0], [0, 0, 0], { id })];
  p.push(part(new THREE.ConeGeometry(0.13, 0.52, 10), YEL, K.gloss, [0.7, 0.32, 0], [0, 0, -H - 0.12], { s: [1, 1, 0.8] }), part(rod([[0.5, 0.31, 0.09], [0.72, 0.29, 0.06], [0.9, 0.27, 0]], 0.012, 5, 4), "#a8741a", K.plain, [0, 0, 0], [0, 0, 0], { soft: true }));
  for (const s of [-1, 1]) p.push(part(S, YEL, K.plain, [0.1, 0.4, s * 0.36], [0, s * 0.05, 0.25], { s: [0.21, 0.11, 0.06] }), part(S, "#ffffff", K.plain, [0.25, 0.45, s * 0.345], [0, 0, 0], { s: 0.075 }), part(S, "#1a120e", K.plain, [0.262, 0.45, s * 0.375], [0, 0, 0], { s: 0.052, soft: true }), part(S, "#ffffff", K.plain, [0.278, 0.475, s * 0.415], [0, 0, 0], { s: 0.018, soft: true }));
  return p;
};
const feather = (l: number, w: number, c: string, at: [number, number, number], rot: [number, number, number], id?: number) => part(slab([[0, -w * 0.4], [l * 0.7, -w * 0.5], [l, 0], [l * 0.7, w * 0.5], [0, w * 0.4]], 0.05, 0.015, 16, 1), c, K.plain, at, rot, { id });
/** The bird on the ground: 2.5 long, head apart so it can turn and peck. */
const standing = () => {
  const p: THREE.Object3D[] = [part(skin(join(0.3, egg([0, 1.3, 0], [0.9, 0.56, 0.52], [0, 0, 0.32]), egg([0.4, 1.42, 0], [0.5, 0.5, 0.45])), [[-1.3, 0.5, -0.8], [1.3, 2.3, 0.8]], 0.055), BROWN, K.plain), part(S, WHITE, K.plain, [-0.62, 0.93, 0], [0, 0, 0.35], { s: [0.5, 0.22, 0.3] })];
  for (const i of [-1, 0, 1]) p.push(feather(1.15, 0.3, i ? "#33303a" : "#403b46", [-0.75, 1.08 - Math.abs(i) * 0.02, i * 0.1], [0, Math.PI + i * 0.1, -0.2]), part(S, WHITE, K.plain, [-1.82, 0.84, i * 0.21], [0, 0, 0], { s: [0.09, 0.04, 0.1] }));
  for (const s of [-1, 1]) {
    p.push(part(S, WINGC, K.plain, [-0.12, 1.4, s * 0.43], [s * 0.12, s * 0.06, 0.32], { s: [0.84, 0.4, 0.16] }), part(S, WHITE, K.plain, [-0.4, 1.14, s * 0.535], [s * 0.1, s * 0.05, 0.4], { s: [0.3, 0.09, 0.05] }));
    for (let i = 0; i < 3; i++) p.push(part(rod([[0.2 - i * 0.2, 1.48 - i * 0.08, s * 0.585], [-0.3 - i * 0.15, 1.3 - i * 0.07, s * 0.59], [-0.75 - i * 0.05, 1.1 - i * 0.03, s * 0.5]], 0.016, 8, 4), "#3a2318", K.plain, [0, 0, 0], [0, 0, 0], { soft: true }));
    p.push(part(rod([[0.05, 0.9, s * 0.22], [-0.05, 0.5, s * 0.22], [0.06, 0.05, s * 0.22]], 0.055, 6, 6), LEG)); for (const a of [-0.45, 0, 0.45, Math.PI]) p.push(part(rod([[0.06, 0.05, s * 0.22], [0.06 + Math.cos(a) * 0.34, 0.035, s * 0.22 + Math.sin(a) * 0.34]], 0.035, 2, 5), LEG));
  }
  return bake(group(p), "mynah");
};
const frac = (x: number) => x - Math.floor(x), ease = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
/** at: [x, y, z, reach]. reach 0 = sits still and looks about; else it hops round a small loop that wide. */
export const mynahs = (at: [number, number, number, number][]) => {
  const g = new THREE.Group(), bodyG = standing().geometry, headG = bake(group(headParts()), "mynah-head").geometry;
  const birds = at.map(([x, y, z, reach], i) => { const one = new THREE.Group(), ms = [bodyG, headG].map((q) => { const m = dress(new THREE.Mesh(q, placeMat)); m.castShadow = m.receiveShadow = true; m.userData = { ink: true, merged: true }; one.add(m); return m; }); g.add(one); return { one, head: ms[1]!, x, y, z, reach, p: i * 1.93 + 0.4 }; });
  const set = (t: number) => birds.forEach(({ one, head, x, y, z, reach, p }) => {
    // three quick hops, then a rest to look and peck
    const u = t * 0.42 + p, n = Math.floor(u), f = frac(u) * 8, hop = reach ? Math.min(3, f) : 3, k = Math.floor(hop), h = frac(hop), done = n * 3 + (hop >= 3 ? 3 : k + ease(h * 1.25)), step = reach ? 0.95 / reach : 0, a = done * step + p * 2.4, air = reach && hop < 3 ? Math.sin(Math.PI * Math.min(1, h * 1.25)) : 0;
    const rest = Math.max(0, f - 3.3), peck = reach && n % 3 !== 1 ? ease(rest * 3) * (1 - ease((rest - 2.6) * 3)) * (0.75 + 0.25 * Math.cos(rest * 9)) : 0, look = Math.floor(t * 1.1 + p * 3), from = Math.sin(look * 2.7) * 0.7, to = Math.sin((look + 1) * 2.7) * 0.7, turn = from + (to - from) * ease((frac(t * 1.1 + p * 3) - 0.8) * 5);
    one.position.set(x + Math.cos(a) * reach * 1.4, y + air * 0.55, z + Math.sin(a) * reach); one.rotation.set(0, reach ? Math.atan2(-Math.cos(a), -Math.sin(a) * 1.4) : p * 2.1, air * 0.16 - peck * 0.42);
    head.position.set(0.62 + peck * 0.12, 1.68 - peck * 0.1, 0); head.rotation.set(0, turn * (1 - peck), -peck * 1.15);
  });
  set(0); return { group: g, set };
};

// ---- butterflies -----------------------------------------------------------------------------------------------------
type Fly = [x: number, y: number, z: number, reach: number];
/** One wing pair for side s, hinge along x at the origin, lying flat towards s * z. */
const wing = (s: number, c: string, edge: string, spot: string) => {
  const sh = (pts: number[][], th: number, col: string, y: number) => part(slab(pts.map(([x, z]) => [x!, -z! * s]), th, 0.008, 40, 1), col, K.plain, [0, y, 0]);
  const F = [[0.02, 0.02], [0.3, 0.2], [0.72, 0.72], [0.74, 0.98], [0.42, 1.0], [0.02, 0.62], [-0.06, 0.2]], B = [[0.0, 0.02], [0.02, 0.5], [-0.12, 0.8], [-0.44, 0.84], [-0.66, 0.56], [-0.48, 0.2]], small = (q: number[][], k: number, cx: number, cz: number) => q.map(([x, z]) => [cx + (x! - cx) * k, cz + (z! - cz) * k]);
  const p = [sh(B, 0.03, edge, 0), sh(small(B, 0.76, -0.24, 0.4), 0.05, shade(c, 0.94), -0.01), sh(F, 0.03, edge, 0.02), sh(small(F, 0.78, 0.26, 0.48), 0.05, c, 0.01)];
  for (const [x, z, r] of [[0.6, 0.86, 0.05], [0.45, 0.93, 0.045], [-0.38, 0.75, 0.05], [-0.55, 0.56, 0.045]] as const) p.push(part(S, spot, K.plain, [x, 0.035, z * s], [0, 0, 0], { s: [r, 0.035, r], soft: true }));
  for (const [x, z] of [[0.46, 0.7], [0.2, 0.62], [-0.3, 0.5]] as const) p.push(part(rod([[0, 0.055, 0.05 * s], [x * 0.6, 0.062, z * 0.62 * s], [x, 0.055, z * s]], 0.011, 6, 4), edge, K.plain, [0, 0, 0], [0, 0, 0], { soft: true }));
  return bake(group(p), "wing");
};
/** They wander in loops over a bed: flap in bursts, glide between. size: wingspan about 2 x size. */
export const butterflies = (list: Fly[], size = 0.78) => {
  const g = new THREE.Group(), body = bake(group([part(skin(limb([-0.42, 0, 0], [0.3, 0.03, 0], 0.045, 0.075), [[-0.55, -0.15, -0.15], [0.45, 0.15, 0.15]], 0.025), "#2e2a35", K.plain), part(S, "#2e2a35", K.plain, [0.36, 0.04, 0], [0, 0, 0], { s: 0.075 }), ...[-1, 1].map((s) => part(rod([[0.38, 0.08, 0.02 * s], [0.55, 0.24, 0.1 * s], [0.66, 0.28, 0.17 * s]], 0.012, 6, 4), "#2e2a35"))]), "butterfly");
  const LOOKS = [["#ff8a2b", "#33262a", "#fff6e2"], ["#fff3b0", "#e5a92e", "#fffdf4"], ["#58a8f2", "#24375f", "#fff6e2"]] as const;
  const kinds = LOOKS.map(([c, e, s], k) => { const mine = list.map((f, i) => ({ f, i })).filter(({ i }) => i % 3 === k), ims = [body, wing(1, c, e, s), wing(-1, c, e, s)].map((m, j) => { const im = many(m, mine.map(() => new THREE.Matrix4()), `butterflies-${k}-${j}`); im.frustumCulled = false; g.add(im); return im; }); return { mine, ims }; });
  const M = new THREE.Matrix4(), W = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const path = ([x, y, z, r]: Fly, i: number, t: number) => { const u = t * (0.62 + (i % 4) * 0.09) + i * 2.3; return new THREE.Vector3(x + r * (Math.sin(u) + 0.35 * Math.sin(u * 2.3 + i)), y + 0.75 * Math.sin(u * 1.7 + i) + 0.22 * Math.sin(t * 6.5 + i), z + r * 0.55 * (Math.cos(u * 0.9) + 0.4 * Math.sin(u * 1.9))); };
  const set = (t: number) => kinds.forEach(({ mine, ims }) => { mine.forEach(({ f, i }, n) => {
    const a = path(f, i, t), b = path(f, i, t + 0.05), d = b.clone().sub(a), burst = 0.5 + 0.5 * Math.sin(t * 1.9 + i * 1.3), flap = 0.28 + (0.3 + 0.62 * ease(burst * 2 - 0.3)) * (0.5 + 0.5 * Math.sin(t * 34 + i * 2)) * 1.25;
    M.compose(a, q.setFromEuler(e.set(0, Math.atan2(-d.z, d.x), 0.3, "YXZ")), new THREE.Vector3(size, size, size));
    ims[0]!.setMatrixAt(n, M); ims[1]!.setMatrixAt(n, M.clone().multiply(W.makeRotationX(-flap))); ims[2]!.setMatrixAt(n, M.clone().multiply(W.makeRotationX(flap)));
  }); for (const im of ims) im.instanceMatrix.needsUpdate = true; });
  set(0); return { group: g, set };
};

