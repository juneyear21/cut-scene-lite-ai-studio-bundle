// A helping hand with its forearm and sleeve. One skin: fingers, thumb and forearm melt into the palm, so any pose turns into any other.
// Place it by the point it touches. 1 unit = 10 cm.
//   const hand = buildHelper({ gap: 0.5 }); scene.add(hand.group);      // gap: how thick the thing between thumb and fingers is
//   hand.set({ at: [x, y, z], dir: [-1, -0.5, 0], palm: [0, -1, 0], pose: "hold", from: "open", mix, relax: t });
// @ts-ignore three ships no types here
import * as THREE from "three";
import { egg, join, limb, skin, type Solid } from "./Soft";
import { bake, group, K } from "./ToonYardKit";
import { shade } from "./ToonCore";
import { clamp, type P3, type Prop, smooth, V, v3 } from "./ToonFxAir";
import { add3, bump, cross3, CREAMY, dot3, field, hump, len3, Living, melt, meltTube, mix3, type Neighbour, nid, numbered, onto, part, PRINT, SEAM, SHIRT, SHIRT_BACK, shirtMat, sub3, Tube, tubeField, unit3 } from "./ToonHandKit";

export { SHIRT } from "./ToonHandKit";
export const SKIN = "#cb8860", STEEL = "#e3e9ec";
const FOLD = "#7f4128", UP = V(0, 1, 0), HALF = Math.PI / 2, D2R = Math.PI / 180;
const tone = new THREE.Color(SKIN), pale = new THREE.Color("#e3a880"), blush = new THREE.Color("#c75c3e"), nailC = new THREE.Color("#e3a48c"), nailM = new THREE.Color("#efbeaa"), nailE = new THREE.Color("#f8e3d2");
/** back = how much the skin faces the back of the hand (1) or the palm (-1); warm 0..1 */
const skinAt = (back: number, warm: number) => tone.clone().lerp(pale, 0.75 * smooth(0.05, 0.75, -back)).lerp(blush, Math.min(0.5, warm * 0.5));

/** how softly palm, fingers, thumb and forearm run into each other */
const MELT = 0.042, CORD = shade(SKIN, 0.74);
// ---------- one hand with its forearm ----------
type Bones = { fingers: P3[][]; thumb: P3[]; arm: P3[]; curl: number[] };
type Frame = { fingerSide: (i: number) => P3; thumbBack: P3; armSide: P3; back: P3 };
const FINGER = (r: number) => ({
  bones: [4, 14, 6, 5], corner: 10, round: 30, cap: 6,
  profile: ([[0, 0.6, 0.6], [0.6, 0.98, 1], [1, 1.1, 1.14], [1.35, 1, 1], [1.65, 0.96, 0.96], [2, 1.06, 1.03], [2.4, 0.95, 0.94], [3, 0.98, 0.93], [3.55, 0.95, 0.9], [4, 0.85, 0.84]] as [number, number, number][]).map(([q, a, b]) => [q, a * r, b * r] as [number, number, number]),
  extra: (q: number, th: number) => r * (hump(th, HALF, 0.8) * (0.07 * bump(q, 1, 0.16) + 0.07 * bump(q, 2, 0.14) + 0.03 * bump(q, 3, 0.12)) + hump(th, -HALF, 0.95) * (0.05 * bump(q, 1.55, 0.25) + 0.07 * bump(q, 2.5, 0.24) + 0.09 * bump(q, 3.6, 0.3))),
});
const THUMB = {
  bones: [5, 7, 6], corner: 7, round: 22, cap: 6, profile: [[0, 0.05, 0.05], [0.4, 0.155, 0.145], [1, 0.142, 0.138], [1.5, 0.118, 0.114], [2, 0.126, 0.116], [2.55, 0.12, 0.102], [3, 0.1, 0.088]] as [number, number, number][],
  extra: (q: number, th: number) => hump(th, HALF, 0.8) * (0.01 * bump(q, 1, 0.16) + 0.008 * bump(q, 2, 0.14)) + 0.014 * hump(th, -HALF, 1) * bump(q, 2.6, 0.35),
};
/** wrist to elbow: narrow at the wrist, the muscle fullest in the upper half */
const FOREARM = {
  bones: [4, 22], corner: 9, round: 34, profile: [[0, 0.16, 0.12], [0.55, 0.27, 0.19], [1, 0.288, 0.208], [1.12, 0.282, 0.212], [1.32, 0.315, 0.262], [1.55, 0.39, 0.335], [1.78, 0.432, 0.39], [2, 0.42, 0.4]] as [number, number, number][],
  extra: (q: number, th: number) => 0.022 * bump(q, 1.13, 0.045) * hump(th, HALF + 0.75, 0.45) + 0.03 * bump(q, 1.66, 0.16) * hump(th, 0.5, 0.7) + 0.02 * bump(q, 1.6, 0.2) * hump(th, -2.2, 0.8),
};
const handOf = (o: { palm: Solid; box: [P3, P3]; knuckles: P3[]; radii: number[]; frame: Frame; start: Bones; lines: { at: P3[]; r: number; c: string; palm?: boolean }[]; name: string }) => {
  const id = nid(), nid1 = nid(), L = new Living(), F = o.frame, geo = skin(o.palm, o.box, 0.024), pp = geo.attributes.position.array as Float32Array, pn = geo.attributes.normal.array as Float32Array, live = new Float32Array(pp.length), liveN = new Float32Array(pp.length);
  const fingers = o.radii.map((r) => new Tube(FINGER(r))), thumb = new Tube(THUMB), arm = new Tube(FOREARM), palmF = field(o.palm); let curl = o.start.curl;
  // the softness fades out with the way from the palm: the same for palm and fingers, so the web between two knuckles is one clean fold
  const soft = (x: number, y: number, z: number) => MELT * (1 - 0.85 * smooth(0.02, 0.15, o.palm(x, y, z)));
  const lines = o.lines.map((l) => ({ ...l, p: new Float32Array(27), n: new Float32Array(27) })), palmN: Neighbour = { f: palmF }, whole = [palmN, ...fingers.map((t) => tubeField(t, 2)), tubeField(thumb, 1.9), tubeField(arm)], thumbN = tubeField(thumb, 1.9), armN = tubeField(arm);
  // the forearm only shapes the wrist side of the palm, so when only the elbow moves the rest stays as it is
  const wrist = o.start.arm[1]!, cuffSide: number[] = []; for (let i = 0; i < pp.length / 3; i++) if (len3(sub3([pp[i * 3]!, pp[i * 3 + 1]!, pp[i * 3 + 2]!], wrist)) < 0.75) cuffSide.push(i);
  let held = "";
  const lay = (b: Bones) => {
    curl = b.curl; const now = [...b.fingers.flat(2), ...b.thumb.flat(), ...F.thumbBack].join(), still = now === held; held = now;
    if (!still) b.fingers.forEach((J, i) => { const s = F.fingerSide(i); fingers[i]!.lay(J, J.map(() => s), [0, 0.13, 0.1, 0.085]); });
    const tb = F.thumbBack, ts = b.thumb.map((_, i) => { const d = unit3(sub3(b.thumb[Math.min(3, i + 1)]!, b.thumb[Math.min(2, i)]!)); return unit3(cross3(d, tb)); });
    thumb.lay(b.thumb, ts, [0, 0.14, 0.12]); arm.lay(b.arm, b.arm.map(() => F.armSide), [0, 0.3]);
    if (!still) fingers.forEach((t, i) => meltTube(t, [palmN, ...whole.slice(1, 5).filter((_, j) => Math.abs(i - j) === 1)], soft, 2, false)); meltTube(thumb, [palmN, armN], soft, 1.9); meltTube(arm, [palmN, thumbN], soft, 1.6);
    if (!still) melt(live, liveN, pp, pn, pp.length / 3, whole.slice(1, -1), soft); melt(live, liveN, pp, pn, 0, whole.slice(1), soft, cuffSide);
    const g: P3 = [0, 0, 0]; for (const l of lines) for (let i = 0; i < 9; i++) { const u = i / 8, [A, B, C] = l.at as [P3, P3, P3], m = add3(B, add3(mix3(A, C, 0.5), B, -1), -1); l.p.set(onto(mix3(mix3(A, m, u), mix3(m, C, u), u), l.palm ? [palmN] : whole, soft, l.palm ? 0.008 : 0.006, g), i * 3); l.n.set(g, i * 3); }
  };
  lay(o.start);
  // one colour rule for palm and roots, so no joint shows
  const rootAt = (p: P3, n: P3) => { let w = 0; for (const k of o.knuckles) w = Math.max(w, Math.exp(-((len3(sub3(p, k)) / 0.15) ** 2))); return skinAt(dot3(n, F.back), w); };
  L.piece(pp.length / 3, Array.from(geo.index.array as ArrayLike<number>), { id }, (i) => { const p: P3 = [pp[i * 3]!, pp[i * 3 + 1]!, pp[i * 3 + 2]!], n: P3 = [pn[i * 3]!, pn[i * 3 + 1]!, pn[i * 3 + 2]!]; return { c: rootAt(p, n), g: p }; }, (p, n) => { p.set(live); n.set(liveN); });
  const finPaint = (q: number, th: number, p: P3, n: P3) => rootAt(p, n).lerp(skinAt(Math.sin(th), Math.max(0, Math.sin(th) + 0.3) * (0.7 * bump(q, 2, 0.14) + 0.4 * bump(q, 3, 0.1)) + 0.7 * smooth(3.5, 4.4, q)), smooth(1.2, 1.7, q));
  const nail = (t: Tube, q0: number, q1: number, half: number) => {
    const A = 14, B = 18, idx: number[] = []; for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) { const c = i * (B + 1) + j; idx.push(c, c + B + 1, c + B + 2, c, c + B + 2, c + 1); }
    const at = (i: number) => { const a = (Math.floor(i / (B + 1)) / A) * 2 - 1, b = Math.sin((((i % (B + 1)) / B) * 2 - 1) * HALF); return [a, b] as const; };
    L.piece((A + 1) * (B + 1), idx, { id: nid1 }, (i) => { const [a, b] = at(i); return { c: b > 0.7 - 0.1 * a * a ? nailE : b < -0.62 + 0.5 * a * a ? nailC : b < -0.6 ? nailM : nailC }; }, (P, N) => {
      for (let i = 0; i < (A + 1) * (B + 1); i++) { const [a, b] = at(i), e = Math.abs(b), w = (1 - e ** 3.4) ** 0.42, m = Math.max(Math.abs(a), e); t.at((q0 + q1) / 2 + ((q1 - q0) / 2) * b, HALF - a * half * w, 0.011 * (1 - m ** 6) + 0.001, P, i * 3, N); }
    });
  };
  fingers.forEach((t, i) => {
    L.tube(t, id, finPaint); nail(t, 3.4, 4.55, 0.84);
    const arc = (q: number, c: number, w: number, dip: number) => [-1, -0.4, 0.4, 1].map((u) => [q + dip * u * u, c + u * w] as [number, number]), open = (b: number, k = 0.8) => () => 1 - k * smooth(20, 70, curl[i * 3 + b]!);
    for (const [q, w] of [[1.92, 0.5], [2, 0.75], [2.08, 0.5]] as const) L.stroke(t, arc(q, HALF, w, q < 2 ? 0.03 : -0.03), 0.0054, FOLD, open(1));
    for (const [q, w] of [[2.97, 0.6], [3.04, 0.42]] as const) L.stroke(t, arc(q, HALF, w, 0.015), 0.005, FOLD, open(2));
    L.stroke(t, arc(1.03, HALF, 0.42, 0.04), 0.0045, FOLD, () => 1 - smooth(30, 55, curl[i * 3]!));
    for (const [q, w] of [[1.42, 0.8], [2, 0.85], [2.95, 0.8]] as const) L.stroke(t, arc(q, -HALF, w, 0), 0.006, FOLD);
  });
  L.tube(thumb, id, (q, th, p, n) => rootAt(p, n).lerp(skinAt(Math.sin(th), Math.max(0, Math.sin(th) + 0.3) * 0.6 * bump(q, 2, 0.15) + 0.7 * smooth(2.5, 3.4, q)), smooth(0.8, 1.7, q))); nail(thumb, 2.36, 3.52, 0.86);
  for (const [q, w] of [[1.92, 0.5], [2, 0.75], [2.08, 0.5]] as const) L.stroke(thumb, [-1, -0.4, 0.4, 1].map((u) => [q + (q < 2 ? 0.025 : -0.025) * u * u, HALF + u * w] as [number, number]), 0.0056, FOLD);
  L.stroke(thumb, [-1, 0, 1].map((u) => [2, -HALF + u * 0.8] as [number, number]), 0.006, FOLD);
  L.tube(arm, id, (_, __, p, n) => rootAt(p, n));
  // the inside of the wrist, a tendon either side of its middle, one long line where the muscle ends
  L.stroke(arm, [[1.0, -2.3], [1.015, -HALF], [1.0, -0.85]], 0.0065, FOLD); L.stroke(arm, [[1.045, -2.1], [1.055, -HALF], [1.045, -1.05]], 0.005, FOLD);
  L.stroke(arm, [[1.1, -1.38], [1.2, -1.36], [1.33, -1.3]], 0.005, FOLD); L.stroke(arm, [[1.1, -1.78], [1.18, -1.8], [1.27, -1.84]], 0.0045, FOLD);
  L.stroke(arm, [[1.36, 0.62], [1.5, 0.78], [1.64, 0.84]], 0.0062, FOLD); L.stroke(arm, [[1.42, 2.5], [1.53, 2.42], [1.63, 2.4]], 0.005, FOLD);
  for (const l of lines) L.ribbon(8, new THREE.Color(l.c), 1, l.r, (P, N) => { P.set(l.p); N.set(l.n); });
  const mesh = L.make(o.name);
  return { mesh, arm, fingers, thumb, lay: (b: Bones) => { lay(b); L.refresh(); } };
};
/** One clean silver kara; put it on a wrist with wear(). */
const buildKara = () => {
  const m = bake(group([part(new THREE.TorusGeometry(1, 0.1, 12, 64).rotateX(HALF), STEEL, K.gloss, [0, 0, 0], [0, 0, 0], { s: [0.318, 0.36, 0.252] })]), "kara"), B = new THREE.Matrix4();
  return { m, wear: (arm: Tube, q = 1.13) => { const f = arm.frame(q); m.position.set(...add3(f.c, f.b, -0.012)); m.quaternion.setFromRotationMatrix(B.makeBasis(v3(f.a), v3(f.t), v3(cross3(f.a, f.t)))).multiply(TILT); } };
};
const TILT = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.13, 0, 0.1));

// ---------- the sleeve ----------
/** The rolled cuff: the cloth turned over twice, so its paler wrong side shows, with its stitching. Axis +y towards the hand, open end at y 0.25. */
const cuffMesh = () => {
  const id = nid(), id2 = nid(), wob = (g: THREE.BufferGeometry, a: number) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), th = Math.atan2(z, x), k = 1 + a * (0.6 * Math.sin(th * 3 + 0.7) + 0.4 * Math.sin(th * 5 + 2)); p.setXYZ(i, x * k, y + a * 1.1 * Math.sin(th * 2 + 1), z * k); } g.computeVertexNormals(); return g; };
  const roll = (rs: number[][], c: string, i: number) => part(wob(new THREE.LatheGeometry(new THREE.SplineCurve(rs.map((p) => new THREE.Vector2(p[0], p[1]))).getPoints(40), 72), 0.02), c, K.plain, [0, 0, 0], [0, 0, 0], { id: i });
  const P = [roll([[0.43, -0.2], [0.555, -0.21], [0.598, -0.15], [0.602, 0], [0.592, 0.07], [0.545, 0.1], [0.45, 0.09]], SHIRT_BACK, id), roll([[0.4, 0.02], [0.535, 0.03], [0.572, 0.08], [0.575, 0.17], [0.555, 0.235], [0.5, 0.262], [0.452, 0.24], [0.43, 0.16], [0.42, 0.02]], shade(SHIRT_BACK, 1.05), id2)];
  for (const [y, r, n] of [[-0.135, 0.607, 40], [0.195, 0.576, 38]] as const) for (let i = 0; i < n; i++) { const a = (i / n) * 2 * Math.PI, k = 1 + 0.02 * (0.6 * Math.sin(a * 3 + 0.7) + 0.4 * Math.sin(a * 5 + 2)); P.push(part(new THREE.BoxGeometry(0.008, 0.013, 0.045), CREAMY, K.flat, [Math.cos(a) * r * k, y + 0.022 * Math.sin(a * 2 + 1), Math.sin(a) * r * k], [0, -a, 0], { soft: true })); }
  return bake(group(P), "cuff");
};
/** every fold: [place, angle, height, width along, width round, slant]; the inner bend of the elbow is at PI / 2 */
const FOLDS = [[0.72, HALF, 0.05, 0.05, 1.2, 0], [1.0, HALF + 0.15, 0.06, 0.05, 1.3, 0.03], [1.1, HALF - 0.2, 0.055, 0.022, 1.25, -0.02], [1.18, HALF + 0.3, 0.05, 0.024, 1.1, 0.035], [1.28, HALF - 0.5, 0.036, 0.03, 0.9, -0.05], [1.4, HALF + 0.7, 0.028, 0.035, 0.8, 0.08], [1.14, -1.9, 0.026, 0.026, 0.7, 0.05], [1.56, 0.3, 0.024, 0.035, 0.75, -0.09], [1.72, 2.6, 0.026, 0.04, 0.8, 0.09], [2.12, 0.9, 0.03, 0.04, 0.9, 0.05], [2.3, 3.5, 0.03, 0.05, 0.9, -0.06]] as const;
/** The shirt's ink id: trunk and sleeves share it, so the shoulder is one soft form. */
export const SHIRT_ID = nid();
/** Lets the print settle over the shoulder like real cloth: every edge of the skin gets its true length, so no block is dragged into a streak. What lies under the shirt hardly counts. */
const easeCloth = (t: Tube, along: Float32Array, shirt: Neighbour["f"]) => {
  const M = t.M, m = M + 1, uv = new Float32Array(t.verts * 2), n: P3 = [0, 0, 0], E: [number, number, number, number, number][] = [], free = (i: number) => t.q[Math.floor(i / m)]! > 1.45;
  for (let i = 0; i < t.verts; i++) { uv[i * 2] = ((i % m) / M) * 6; uv[i * 2 + 1] = along[i]! / PRINT; }
  const P = (i: number): P3 => [t.pos[i * 3]!, t.pos[i * 3 + 1]!, t.pos[i * 3 + 2]!], w = Array.from({ length: t.verts }, (_, i) => (shirt(...P(i), n) < -0.03 ? 0.03 : 1));
  for (let r = 0; r < t.N; r++) for (let j = 0; j < M; j++) for (const [dr, dj] of [[0, 1], [1, 0], [1, 1], [1, -1]] as const) {
    if (r + dr >= t.N) continue; const k = j + dj, a = r * m + j, b = (r + dr) * m + ((k + M) % M); if (!free(a) && !free(b)) continue; // column M is column 0 again, six blocks on
    E.push([a, b, len3(sub3(P(a), P(b))) / PRINT, k === M ? 6 : k < 0 ? -6 : 0, 0.4 * Math.min(w[a]!, w[b]!)]);
  }
  for (let pass = 0; pass < 400; pass++) for (const [a, b, far, turn, k] of E) { const x = uv[b * 2]! + turn - uv[a * 2]!, y = uv[b * 2 + 1]! - uv[a * 2 + 1]!, l = Math.hypot(x, y) || 1e-6, fa = free(a) ? 1 : 0, fb = free(b) ? 1 : 0, s = (k * (l - far)) / l / (fa + fb); uv[a * 2]! += x * s * fa; uv[a * 2 + 1]! += y * s * fa; uv[b * 2]! -= x * s * fb; uv[b * 2 + 1]! -= y * s * fb; }
  for (let r = 0; r < t.N; r++) { uv[(r * m + M) * 2] = uv[r * m * 2]! + 6; uv[(r * m + M) * 2 + 1] = uv[r * m * 2 + 1]!; }
  return uv;
};
/** One soft sleeve through cuff, elbow, shoulder and on. body = the shirt it melts into. */
export const buildSleeve = () => {
  const t = new Tube({ bones: [4, 30, 10], corner: 12, round: 40, profile: [[0, 0.5, 0.5], [0.6, 0.53, 0.53], [1, 0.545, 0.56], [1.25, 0.53, 0.54], [1.6, 0.57, 0.575], [1.9, 0.62, 0.62], [2.08, 0.61, 0.62], [2.4, 0.58, 0.6], [3, 0.62, 0.62]], extra: (q, th) => { let x = 0; for (const [a, at, h, w, r, sl] of FOLDS) { let d = (th - at) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; x += h * Math.exp(-(((q - a - sl * d) / w) ** 2) - (d / r) ** 2); } return x; } });
  const L = new Living(), pen = new Living(); let last = "", worn: boolean | undefined; const around: ((i: number) => [number, number])[] = [];
  const put = (C: P3, E: P3, S: P3, on: P3, body?: Neighbour[]) => { const u = unit3(sub3(E, C)), v = unit3(sub3(S, E)); let s = cross3(u, v); if (len3(s) < 0.03) s = cross3(u, Math.abs(u[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]); s = unit3(s); t.lay([C, E, S, on], [s, s, s, s], [0, 0.45, 0.8]); if (body) meltTube(t, body, 0.16, 4); };
  put([1, 0, 0], [0.5, 0, 0], [0, 3, 0], [0, 6, 0]);
  L.tube(t, SHIRT_ID, () => new THREE.Color("#fff"), { uv: (s, th) => [(th / (2 * Math.PI)) * 6, s / PRINT] });
  for (const [a, at, , w, r, sl] of FOLDS) { const g = (u: number) => [a + w * 0.95 + sl * u * r, at + u * r * 0.8] as [number, number]; pen.stroke(t, [g(-1), g(-0.3), g(0.4), g(1)], 0.0115, SEAM); }
  // the seam under the arm
  pen.stroke(t, [[1.12, -0.35], [1.4, -0.3], [1.7, -0.28], [1.96, -0.3]], 0.006, SEAM);
  const g = new THREE.Group().add(L.make("sleeve", shirtMat()), pen.make("sleeve-pen")); (pen.mesh as THREE.Mesh).castShadow = false;
  return { group: g, set: (C: P3, E: P3, S: P3, on: P3, body?: Neighbour[]) => { const k = [C, E, S, on].join() + !!body; if (k === last) return; last = k; put(C, E, S, on, body);
    // with a body the print is laid along the real cloth, so it does not stretch over the shoulder. Measured once, in the pose the
    // builder sets first; both layings are kept, so the frame before never shows.
    const m = t.M + 1, i0 = Number(!!body); if (!around[i0]) { const v = new Float32Array(t.verts); for (let i = m; i < t.verts; i++) { const a = i * 3, b = a - m * 3, r = Math.floor(i / m); v[i] = v[i - m]! + (!body || t.q[r]! < 1.6 ? t.s[r]! - t.s[r - 1]! : Math.hypot(t.pos[a]! - t.pos[b]!, t.pos[a + 1]! - t.pos[b + 1]!, t.pos[a + 2]! - t.pos[b + 2]!)); } const uv = body ? easeCloth(t, v, body[0]!.f) : undefined; around[i0] = (i) => uv ? [uv[i * 2]!, uv[i * 2 + 1]!] : [((i % m) / t.M) * 6, v[i]! / PRINT]; }
    if (worn !== !!body) { worn = !!body; L.reuv(0, around[i0]!); }
    L.refresh(); pen.refresh(); } };
};
/** side: any direction that stays put while the arm moves, so the cuff never spins on it */
const placeCuff = (m: THREE.Object3D, E: P3, d: P3, side: P3) => { const z = unit3(add3(side, d, -dot3(side, d))); m.position.set(...add3(E, d, 0.42)); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(v3(cross3(d, z)), v3(d), v3(z))); };

// ---------- the helping hand ----------
// local: wrist at 0, fingers to +x, palm down (-y), thumb to +z (a left hand).
export type HandPose = "open" | "point" | "two" | "pinch" | "flick" | "hold";
const MCP: P3[] = [[0.9, 0, 0.29], [0.95, 0.01, 0.09], [0.92, 0, -0.11], [0.82, -0.02, -0.29]];
const BONES = [[0.42, 0.28, 0.22], [0.45, 0.3, 0.23], [0.42, 0.28, 0.22], [0.33, 0.22, 0.19]], FR = [0.1, 0.105, 0.098, 0.085], SPREAD = [5, 0, -4, -10];
const CURL: Record<HandPose, number[]> = {
  open: [10, 18, 12, 16, 24, 14, 22, 28, 16, 28, 30, 18], point: [0, 3, 2, 72, 94, 55, 76, 96, 55, 78, 92, 50],
  two: [2, 6, 4, 0, 4, 3, 72, 92, 55, 78, 90, 50], pinch: [34, 40, 30, 56, 72, 40, 64, 80, 45, 68, 80, 45],
  flick: [46, 84, 44, 20, 30, 20, 30, 36, 22, 38, 38, 22], hold: [28, 30, 20, 32, 32, 22, 62, 74, 42, 68, 74, 42],
};
const fk = (i: number, curl: number[]) => {
  let a = 0, p = MCP[i]!; const y = SPREAD[i]! * D2R, pts: P3[] = [p]; let d: P3 = [1, 0, 0];
  for (let b = 0; b < 3; b++) { a += curl[i * 3 + b]! * D2R; d = [Math.cos(y) * Math.cos(a), -Math.sin(a), Math.sin(y) * Math.cos(a)]; p = add3(p, d, BONES[i]![b]!); pts.push(p); }
  return { pts, d };
};
/** two thumb bones from B to the target, bent towards pole */
const reach = (B: P3, T: P3, a: number, b: number, pole: P3): P3 => {
  const d = v3(T).sub(v3(B)), l = clamp(d.length(), 0.05, a + b - 1e-3), u = d.normalize(), x = (a * a - b * b + l * l) / (2 * l), h = Math.sqrt(Math.max(0, a * a - x * x)), p = v3(pole); p.addScaledVector(u, -p.dot(u)).normalize();
  return v3(B).addScaledVector(u, x).addScaledVector(p, h).toArray() as P3;
};
const CMC: P3 = [0.2, -0.05, 0.25];
/** the thumb of a pose: its middle joint, tip and the way its nail faces */
const thumbOf = (pose: HandPose, F: P3[][], gap: number): { J: P3; T: P3; n: P3 } => {
  const it = F[0]![3]!, mt = F[1]![3]!;
  if (pose === "open") return { J: [0.62, -0.1, 0.62], T: [0.99, -0.2, 0.72], n: [-0.2, 0.55, 0.8] };
  if (pose === "point") return { J: [0.66, -0.27, 0.45], T: [1.05, -0.4, 0.22], n: [0.25, -0.15, 0.95] };
  if (pose === "two") return { J: [0.66, -0.3, 0.42], T: [1.0, -0.4, 0.12], n: [0.25, -0.2, 0.95] };
  const T = pose === "pinch" ? add3(it, [0, -1, 0.15], gap) : pose === "flick" ? add3(it, [0.05, -0.04, 0.09]) : add3(mix3(it, mt, 0.5), [-0.05, -1, 0.3], gap);
  return { J: reach(CMC, T, 0.55, 0.52, [0, -0.35, 1]), T, n: pose === "flick" ? [0.1, 0.25, 0.95] : [-0.1, -0.35, 0.9] };
};
const touchOf = (pose: HandPose, F: ReturnType<typeof fk>[], T: P3): P3 => {
  const a = F[0]!, b = F[1]!, it = a.pts[3]!;
  return pose === "point" || pose === "flick" ? add3(it, a.d, FR[0]! * 0.8) : pose === "two" ? add3(mix3(mix3(a.pts[2]!, it, 0.6), mix3(b.pts[2]!, b.pts[3]!, 0.6), 0.5), [0, -1, 0], 0.095)
    : pose === "pinch" ? mix3(it, T, 0.5) : pose === "hold" ? mix3(mix3(it, b.pts[3]!, 0.5), T, 0.5) : [0.6, -0.17, 0];
};
const swing = (B: P3, a: P3, b: P3, k: number) => add3(B, unit3(mix3(unit3(sub3(a, B)), unit3(sub3(b, B)), k)), len3(sub3(a, B)) * (1 - k) + len3(sub3(b, B)) * k);
/** Bones and contact point of a pose, or of any place between two. The first finger leads, the others follow one by one, the thumb last. */
export const handBones = (pose: HandPose, from: HandPose, mix: number, gap: number, relax?: number) => {
  const at = (late: number) => smooth(late, late + 0.72, mix), live = (i: number, b: number) => (relax === undefined ? 0 : (0.9 + 0.35 * i) * (Math.sin(relax * (1.3 + 0.17 * i) + i * 1.9 + b * 0.5) * 0.7 + Math.sin(relax * 2.9 + i * 0.8 + b) * 0.3));
  const curl = CURL[pose].map((c, j) => { const i = Math.floor(j / 3), a = CURL[from][j]!; return a + (c - a) * at(0.045 * i) + live(i, j % 3); });
  const F = [0, 1, 2, 3].map((i) => fk(i, curl)), pts = F.map((f) => f.pts), A = thumbOf(from, pts, gap), B = thumbOf(pose, pts, gap), k = at(0.28), J = swing(CMC, A.J, B.J, k), a = sub3(A.T, A.J), b = sub3(B.T, B.J), T = swing(J, add3(J, a), add3(J, b), k), n = unit3(mix3(unit3(A.n), unit3(B.n), k));
  const M = add3(mix3(J, T, 0.5), [0.02, -0.035, 0.03]);
  return { fingers: pts.map((p, i) => [mix3([0.12, -0.01, MCP[i]![2] * 0.6], p[0]!, 0.62), ...p]), thumb: [CMC, J, M, T], nail: n, curl, contact: mix3(touchOf(from, F, T), touchOf(pose, F, T), smooth(0, 1, mix)) };
};
const PALM = join(0.13, ...MCP.map((m, i) => limb([0.12, -0.01, m[2] * 0.6], add3(m, [-0.08, -0.01, 0]), 0.165, FR[i]! * 1.2)), egg([0.42, -0.08, 0.26], [0.34, 0.15, 0.17]), egg([0.36, -0.07, -0.2], [0.33, 0.13, 0.15]));
/** The bare hand and forearm. lay() bends it; elbow in the hand's own space. */
export const buildHandArm = (gap = 0.17) => {
  const start = handBones("open", "open", 1, gap), frame = { fingerSide: (i: number): P3 => [-Math.sin(SPREAD[i]! * D2R), 0, Math.cos(SPREAD[i]! * D2R)], thumbBack: start.nail, armSide: [0, 0, -1] as P3, back: [0, 1, 0] as P3 };
  const arm = (e: P3): P3[] => [[0.26, -0.01, 0], [-0.02, 0, 0], e];
  const h = handOf({ name: "hand", palm: PALM, box: [[-0.15, -0.4, -0.55], [1.15, 0.32, 0.6]], knuckles: MCP.map((m) => add3(m, [0, 0.1, 0])), radii: FR, frame, start: { ...start, arm: arm([-2.7, 0, 0]) }, lines: ([[[0.35, 0.4, 0.1], [0.5, 0.4, 0.15], [0.68, 0.4, 0.21]], [[0.33, 0.4, 0.03], [0.5, 0.4, 0.05], [0.7, 0.4, 0.07]], [[0.35, 0.4, -0.05], [0.5, 0.4, -0.065], [0.68, 0.4, -0.08]]] as P3[][]).map((at) => ({ at, r: 0.0055, c: CORD, palm: false }))
    // the lines of the palm
    .concat(([[[0.75, -0.4, 0.3], [0.5, -0.4, 0.1], [0.2, -0.4, 0.1]], [[0.78, -0.4, 0.28], [0.66, -0.4, 0.05], [0.5, -0.4, -0.22]], [[0.74, -0.4, -0.3], [0.72, -0.4, -0.1], [0.84, -0.4, 0.1]]] as P3[][]).map((at) => ({ at, r: 0.005, c: shade(SKIN, 0.62), palm: true }))) });
  const cuff = cuffMesh(), g = new THREE.Group().add(h.mesh, cuff); let last = "";
  const lay = (b: ReturnType<typeof handBones>, e: P3) => { const key = [...b.curl, ...b.thumb[3]!, ...b.nail, ...e].join(); if (key === last) return; last = key; frame.thumbBack = b.nail; h.lay({ ...b, arm: arm(e) }); placeCuff(cuff, e, unit3(add3([-0.02, 0, 0], e, -1)), [0, 0, 1]); };
  lay(start, [-2.7, 0, 0]);
  return { group: g, lay };
};
export type HelperState = {
  /** the point being touched or held */
  at?: P3;
  /** the way the fingers point */
  dir?: P3;
  /** the way the palm faces */
  palm?: P3;
  pose?: HandPose;
  /** blend: `mix` 0 = the pose `from`, 1 = `pose`. The fingers lead, the thumb follows, the contact point goes with them. */
  from?: HandPose; mix?: number;
  /** absolute seconds: the fingers breathe a degree or two, the contact point stays put */
  relax?: number;
  /** from the wrist towards the elbow; default straight back */
  arm?: P3;
  on?: boolean;
};
/** The second hand with its forearm and sleeve. gap: the thickness held in "pinch" / "hold". mirror: a right hand. */
export const buildHelper = (o: { gap?: number; mirror?: boolean } = {}): Prop<HelperState> => numbered(o.mirror ? 21000 : 20500, () => {
  const gap = o.gap ?? 0.17, hand = buildHandArm(gap), sleeve = buildSleeve(), inner = new THREE.Group().add(hand.group, sleeve.group), g = new THREE.Group().add(inner);
  if (o.mirror) inner.scale.z = -1;
  const set = ({ at = [0, 0, 0], dir = [1, 0, 0], palm = [0, -1, 0], pose = "open", from = pose, mix = 1, relax, arm: a, on = true }: HelperState) => {
    g.visible = on; if (!on) return;
    const X = v3(dir).normalize(), Y = v3(palm).negate(); Y.addScaledVector(X, -Y.dot(X)).normalize(); const Z = V().crossVectors(X, Y);
    g.position.set(...at); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
    const b = handBones(pose, from, clamp(mix), gap, relax), c = b.contact, m = o.mirror ? -1 : 1; inner.position.set(-c[0], -c[1], -c[2] * m);
    const back = a ? v3(a).normalize().applyQuaternion(g.quaternion.clone().invert()) : V(-1, 0, 0); if (o.mirror) back.z *= -1; back.normalize();
    const E = back.clone().multiplyScalar(2.7).toArray() as P3, q = new THREE.Quaternion().setFromUnitVectors(V(-1, 0, 0), back), far = (x: number, y: number) => V(x, y, 0).applyQuaternion(q).toArray() as P3;
    hand.lay(b, E); sleeve.set(mix3([0, 0, 0], E, 2.28 / 2.7), E, far(-6.2, -0.42), far(-13, -0.9));
  };
  set({});
  return { group: g, set };
});
