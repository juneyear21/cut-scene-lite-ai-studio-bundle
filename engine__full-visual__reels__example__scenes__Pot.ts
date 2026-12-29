// The matka and everything it does: lid, a front piece that slides away, water, pores, drops, vapour, heat, a coat of paint.
// Made once; set() only moves things. 1 unit = 10 cm, so the pot is about 40 cm high.
// @ts-ignore three ships no types here
import * as THREE from "three";
import { canvasTex, mesh, rng, shade, toon } from "./ToonCore";
import { curl, dropMat, paintBrush, water as clearWater, wisp } from "./Extras";
import { foliage, type Lobe } from "./ToonPlaceGreen";
import { buildHelper } from "./ToonPropHands";
import { bake, board, creased, disc, group, K, lathe, part, rod, turned } from "./ToonYardKit";

type P = [number, number, number];
export type PotState = { t: number; lid: number; cut: number; pores: number; seep: number; vapour: number; heat: number; cool: number; paint: number; outside: number; hand: number; brush: number };

const CLAY = "#c96f43", RAW = "#e39a68", WATER = "#5fb7dc", BASE = 1.95, FROM = -0.75, TO = 0.95, FULL = Math.PI * 2;
const curve = (p: number[][], n: number) => new THREE.SplineCurve(p.map((q) => new THREE.Vector2(q[0], q[1]))).getPoints(n) as { x: number; y: number }[];
const OUT = curve([[0, 0], [0.75, 0.05], [1.45, 0.5], [1.95, 1.35], [1.98, 2.0], [1.68, 2.7], [1.12, 3.2], [0.88, 3.45], [0.9, 3.7], [1.12, 3.92]], 54);
const IN = curve([[0, 0.3], [0.68, 0.34], [1.25, 0.72], [1.66, 1.4], [1.69, 1.98], [1.42, 2.55], [0.92, 3.02], [0.66, 3.4], [0.7, 3.72], [1.0, 3.96]], 54);
const at = (c: { x: number; y: number }[], y: number) => { const i = Math.max(1, c.findIndex((p) => p.y >= y)), a = c[i - 1]!, b = c[i]!; return a.x + ((b.x - a.x) * (y - a.y)) / (b.y - a.y || 1); };
const LEVEL = 2.75;
/** where the coat of paint begins: just round the left side */
const EDGE = -1.5;
const WET = [...IN.filter((p) => p.y < LEVEL), { x: at(IN, LEVEL), y: LEVEL }, { x: 0, y: LEVEL }];

/** A turned shape from angle a, len wide. Angle 0 faces us, plus is to the right. */
const turn = (loop: { x: number; y: number }[], a: number, len: number, seg = 96) => creased(new THREE.LatheGeometry(loop.map((p) => new THREE.Vector2(Math.max(0, p.x), p.y)), Math.ceil((seg * len) / FULL), a, len), 0.7);
/** The flat cut through it at angle a. side 1 faces smaller angles, -1 faces larger ones. */
const slice = (loop: { x: number; y: number }[], a: number, side: 1 | -1) => {
  const g = new THREE.ShapeGeometry(new THREE.Shape(loop.map((p) => new THREE.Vector2(Math.max(0, p.x), p.y)))); g.rotateY(a - Math.PI / 2);
  if (side < 0) { const x = g.index.array; for (let i = 0; i < x.length; i += 3) [x[i + 1], x[i + 2]] = [x[i + 2], x[i + 1]]; const n = g.attributes.normal.array; for (let i = 0; i < n.length; i++) n[i] = -n[i]; }
  return g;
};
const WALL = [...OUT, ...[...IN].reverse()];
const clamp = (v: number) => Math.min(1, Math.max(0, v)), soft = (v: number) => { const x = clamp(v); return x * x * (3 - 2 * x); };
/** A place on the cut face: r from the middle, height y, a hair in front of it. */
const face = (r: number, y: number, lift = 0.006): P => [Math.sin(TO) * r - Math.cos(TO) * lift, y, Math.cos(TO) * r + Math.sin(TO) * lift];

const stand = () => {
  const p: THREE.Object3D[] = [], r = rng(9), bricks = ["#b9603f", "#a95538", "#c46c49", "#b2593b"];
  // each course of bricks starts half a brick further on; the ends are cut to fit
  const course = (half: number, row: number, put: (mid: number, len: number) => void) => { for (let a = -half - (row % 2 ? 0.81 : 0); a < half - 0.1; a += 1.62) { const u = Math.max(a, -half), v = Math.min(a + 1.54, half); if (v - u > 0.15) put((u + v) / 2, v - u); } };
  for (let row = 0; row < 3; row++) for (const s of [-1, 1]) {
    course(5.2, row, (x, l) => p.push(part(board(l, 0.46, 0.6, 0.05), bricks[Math.floor(r() * 4)]!, K.concrete, [x, 0.27 + row * 0.54, s * 3.3])));
    course(3.0, row + 1, (z, l) => p.push(part(board(l, 0.46, 0.6, 0.05), bricks[Math.floor(r() * 4)]!, K.concrete, [s * 4.9, 0.27 + row * 0.54, z], [0, Math.PI / 2, 0])));
  }
  p.push(part(board(10.3, 7.1, 1.5, 0.02), "#a89a86", K.concrete, [0, 0.78, 0], [-Math.PI / 2, 0, 0]));
  p.push(part(board(10.9, 7.7, 0.26, 0.07), "#cbbfa8", K.concrete, [0, 1.7, 0], [-Math.PI / 2, 0, 0]));
  p.push(part(lathe([[0.75, 0], [1.3, 0], [1.42, 0.16], [1.3, 0.4], [1.05, 0.46], [0.75, 0.3]], 48), "#a9583a", K.clay, [0, 1.8, 0]));
  // a brass lota, and marigolds in a clay pot
  p.push(part(turned([[0, 0], [0.42, 0.02], [0.5, 0.1], [0.44, 0.16], [0.72, 0.42], [0.8, 0.72], [0.66, 1.05], [0.4, 1.24], [0.42, 1.32], [0.62, 1.42]], 48), "#e0a93a", K.gloss, [3.0, 1.83, 1.9]), part(disc(0.41, 0.02, 32), "#6b4714", K.plain, [3.0, 3.16, 1.9]));
  p.push(part(lathe([[0, 0], [0.62, 0], [0.86, 1.15], [1.0, 1.15], [1.02, 1.45], [0.84, 1.45], [0.8, 1.3], [0, 1.3]], 44), "#c2643c", K.clay, [4.0, 1.83, -1.9]));
  const bushy: Lobe[] = [[0, 0.5, 0, 1.15, 0.8, 0.9], [-0.7, 0.15, 0.2, 0.7, 0.55, 0.6], [0.75, 0.2, 0.2, 0.75, 0.6, 0.6], [0.1, 1.05, 0, 0.75, 0.5, 0.6]];
  p.push(group(foliage(52, bushy, { size: 0.3, colors: ["#f9a31c", "#ffbe2e", "#f08318"], flower: 0.62 }), [4.0, 3.45, -1.9]));
  return bake(group(p), "stand");
};

/** The thermometer on a post: its red line stands at `v`, 0..1. */
const gauge = (h: number, w: number) => {
  const g = new THREE.Group(), p: THREE.Object3D[] = [part(board(w, h, 0.18, 0.06), "#fbf4e2", K.plain, [0, h / 2, 0])];
  for (let i = 0; i < 11; i++) p.push(part(board(i % 5 ? w * 0.16 : w * 0.28, 0.035 * h ** 0.5, 0.02, 0.004), "#3b332c", K.plain, [w * 0.27, h * (0.2 + i * 0.07), 0.1]));
  p.push(part(board(w * 0.2, h * 0.78, 0.05, 0.02), "#dfe9ea", K.plain, [-w * 0.12, h * 0.53, 0.1]), part(new THREE.SphereGeometry(w * 0.17, 24, 16), "#e0382c", K.gloss, [-w * 0.12, h * 0.13, 0.12]));
  const line = mesh(new THREE.BoxGeometry(w * 0.11, h * 0.72, 0.06), toon("#e0382c"), { cast: false }); line.geometry.translate(0, h * 0.36, 0); line.position.set(-w * 0.12, h * 0.15, 0.13);
  g.add(bake(group(p), "gauge"), line);
  return { g, set: (v: number) => line.scale.set(1, Math.max(0.02, v), 1) };
};

/** White folk painting round the shoulder, from angle a, n steps of `step`: two lines, a zigzag, dots. On the skin of the pot, so it is cut with it. */
const pattern = (a: number, len: number) => {
  const n = Math.round(len / 0.21), step = len / n, on = (t: number, y: number): number[] => { const R = at(OUT, y) - 0.012; return [Math.sin(t) * R, y, Math.cos(t) * R]; }, p: THREE.Object3D[] = [], W = "#fff3dc";
  const line = (y0: number, y1: number, t0: number, t1: number, r: number, seg: number) => p.push(part(rod(Array.from({ length: seg + 1 }, (_, i) => on(t0 + ((t1 - t0) * i) / seg, y0 + ((y1 - y0) * i) / seg)), r, seg * 4, 6), W, K.plain));
  for (const [y, r] of [[2.86, 0.024], [2.2, 0.024], [2.12, 0.013]] as const) line(y, y, a, a + len, r, Math.ceil(len * 9));
  for (let i = 0; i < n; i++) {
    const t = a + i * step; line(2.3, 2.72, t, t + step / 2, 0.022, 3); line(2.72, 2.3, t + step / 2, t + step, 0.022, 3);
    for (const [u, y, r] of [[0, 2.66, 0.04], [0.5, 2.4, 0.04], [0, 1.98, 0.028], [0.5, 1.98, 0.028]] as const) { const h = t + step * (u || 0.2), q = on(h, y); p.push(part(new THREE.SphereGeometry(r, 14, 10), W, K.plain, [q[0]!, q[1]!, q[2]!], [0, h, 0], { s: [1, 1, 0.55] })); }
  }
  return p;
};
/** The grains of baked clay on the cut face. */
const grains = () => {
  const r = rng(63); return Array.from({ length: 230 }, () => { const y = 0.75 + r() * 2.35, a = at(IN, y) + 0.03, b = at(OUT, y) - 0.03, s = 0.008 + r() * 0.016; return part(new THREE.SphereGeometry(1, 7, 5), shade(RAW, 0.72 + r() * 0.42), K.plain, face(a + (b - a) * r(), y, 0), [0, TO - Math.PI / 2, 0], { s: [s * 1.5, s, 0.003], soft: true }); });
};
export const buildPot = () => {
  const all = new THREE.Group(), pot = new THREE.Group(); pot.position.y = BASE; all.add(stand(), pot);
  const wedge = pattern(FROM, TO - FROM), rest = pattern(TO, FULL - TO + FROM);
  const whole = bake(group([part(turn(WALL, 0, FULL), CLAY, K.clay), ...pattern(FROM, TO - FROM), ...pattern(TO, FULL - TO + FROM)]), "whole");
  const back = bake(group([part(turn(WALL, TO, FULL - TO + FROM), CLAY, K.clay), part(slice(WALL, TO, 1), RAW, K.clay), part(slice(WALL, FULL + FROM, -1), RAW, K.clay), ...rest, ...grains()]), "back");
  const front = bake(group([part(turn(WALL, FROM, TO - FROM), CLAY, K.clay), part(slice(WALL, FROM, 1), RAW, K.clay), part(slice(WALL, TO, -1), RAW, K.clay), ...wedge]), "front");
  // the water has its own material, because its colour changes: bake() gives every part of the film one shared material
  const sea = clearWater(WATER, 0.3, LEVEL), blue = sea.mat, cutWater = new THREE.Group(), water = mesh(turn(WET, 0, FULL), blue, { cast: false });
  cutWater.add(...[turn(WET, TO, FULL - TO + FROM), slice(WET, TO, 1), slice(WET, FULL + FROM, -1)].map((g) => mesh(g, blue, { cast: false })));
  // where water comes through, the clay goes dark: a damp skin with soft, uneven edges
  const dampTex = canvasTex(512, 512, (c) => { const q = rng(77); c.clearRect(0, 0, 512, 512); for (let i = 0; i < 70; i++) { const x = 40 + q() ** 1.4 * 380, y = 70 + q() * 370, R = 25 + q() * 60, g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, "rgba(255,255,255,0.3)"); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(0, 0, 512, 512); } });
  const damp = new THREE.Mesh(turn(OUT.filter((p) => p.y > 0.45 && p.y < 2.45).map((p) => ({ x: p.x + 0.006, y: p.y })), TO, 1.7), new THREE.MeshBasicMaterial({ color: "#3a130a", map: dampTex, transparent: true, depthWrite: false })); damp.userData = { ink: false };
  const lid = bake(group([part(turned([[0, 0.14], [0.9, 0.11], [1.28, 0.0], [1.36, 0.03], [1.35, 0.1], [0.95, 0.24], [0.4, 0.31], [0.2, 0.36], [0.16, 0.44], [0.25, 0.54], [0.24, 0.64], [0.12, 0.71], [0, 0.72]], 72, 110), "#b9623c", K.clay)]), "lid");
  const coat = bake(group([part(turn(OUT.filter((p) => p.y > 0.3).map((p) => ({ x: p.x + 0.055, y: p.y })), EDGE, FULL), "#2f86d0", K.gloss)]), "coat", false);
  // one hand for the lid, one with the brush. 0 = out of the picture, 1 = there
  const lifter = buildHelper({ gap: 0.5 }), painter = buildHelper({ gap: 0.24 }), brush = paintBrush("#2f86d0"); pot.add(lifter.group, painter.group, brush);
  const inside = gauge(2.9, 0.62); inside.g.position.set(0.02, 0.62, 0.55);
  const outside = gauge(5.4, 1.5); outside.g.position.set(-3.5, 1.83, -0.7); outside.g.rotation.y = 0.12; all.add(outside.g);
  pot.add(whole, back, front, water, cutWater, damp, lid, coat, inside.g);

  // the holes through the wall, on the cut face, and the water that comes along them
  const r = rng(21), holes = Array.from({ length: 13 }, (_, i) => {
    const y = 0.72 + i * 0.112 + (r() - 0.5) * 0.04, a = at(IN, y) - 0.005, b = at(OUT, y) + 0.005, w = r() * 6, v = 4 + r() * 5, amp = 0.016 + r() * 0.03;
    const path = (lift: number) => Array.from({ length: 9 }, (_, k) => { const u = k / 8; return face(a + (b - a) * u, y + (Math.sin(w + u * v) + 0.5 * Math.sin(w * 2 + u * v * 2.3)) * amp * Math.sin(u * Math.PI) + (u - 0.5) * -0.03, lift); });
    const R = 0.008 + r() * 0.009, hole = mesh(rod(path(0.002), R, 40, 8), toon("#6d341d"), { cast: false }), wet = mesh(rod(path(0.012), R * 0.8, 40, 8), toon("#57b9e6"), { cast: false, ink: false });
    pot.add(hole, wet); return { hole, wet, y, n: hole.geometry.index.count as number };
  });
  // where the water comes out: at the holes, and all over the skin beside them
  const curls = [1, 2, 3, 4, 5].map(curl), clear = dropMat();
  const spots = Array.from({ length: 44 }, (_, i) => {
    const y = i < 13 ? holes[i]!.y - 0.015 : 0.62 + r() * 1.32, a = i < 13 ? TO + 0.012 : TO + 0.05 + r() ** 1.3 * 1.15, R = at(OUT, y);
    const drop = mesh(new THREE.SphereGeometry(1, 24, 18), clear, { cast: false }), shine = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), new THREE.MeshBasicMaterial({ color: "#ffffff" })), puff = wisp(curls[i % 5]!);
    shine.position.set(-0.25, 0.45, 0.8); shine.userData = { ink: false }; drop.add(shine); pot.add(drop, puff); return { drop, puff, n: [Math.sin(a), Math.cos(a)] as const, R, y, s: 0.026 + r() * 0.022, k: r(), first: i < 13 };
  });
  const heats = Array.from({ length: 34 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({ color: "#ff8a1f" })), core = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 8), new THREE.MeshBasicMaterial({ color: "#ffd84a" })); core.position.z = 0.62; m.userData = core.userData = { ink: false }; m.add(core); pot.add(m); return { m, y: holes[i % 13]!.y, r0: 0.35 + r() * 0.6, k: r() }; });
  const warm = new THREE.Color("#86d0ea"), cold = new THREE.Color("#2f9be0");

  const set = (s: PotState) => {
    const open = s.cut > 0.001, away = soft(s.cut);
    whole.visible = water.visible = !open; back.visible = cutWater.visible = open; front.visible = open && s.cut < 0.995; inside.g.visible = open;
    front.position.set(-9 * away * away - 0.6 * away, 0.4 * Math.sin(away * Math.PI), 2.6 * away); front.rotation.y = -0.7 * away;
    lid.position.set(1.9 * soft(s.lid), 3.86 + 1.1 * Math.sin(soft(s.lid) * Math.PI * 0.62), -0.5 * soft(s.lid)); lid.rotation.z = -0.5 * soft(s.lid);
    const k = soft(s.hand), knob = new THREE.Vector3(0, 0.6, 0).applyEuler(lid.rotation).add(lid.position);
    lifter.set({ at: [knob.x + 9 * (1 - k), knob.y + 3.5 * (1 - k), knob.z + 2 * (1 - k)], dir: [-0.86, -0.5, -0.1], palm: [0, 0, -1], pose: "hold", from: "open", mix: clamp(s.hand * 4 - 3), relax: s.t, on: s.hand > 0.001 });
    // the brush goes up and down at the edge of the wet paint
    const b = soft(s.brush), t = Math.min(1.5, EDGE + FULL * s.paint), y = 1.95 + 1.15 * Math.cos(s.paint * 40), R = at(OUT, y) + 0.12, n = new THREE.Vector3(Math.sin(t), 0, Math.cos(t)), up = n.clone().multiplyScalar(0.8).add(new THREE.Vector3(0.75, 0.35, 0.25)).normalize();
    brush.visible = s.brush > 0.001; brush.position.set(n.x * R + 9 * (1 - b), y - 1.5 * (1 - b), n.z * R + 3 * (1 - b)); brush.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), up);
    const grip = up.clone().multiplyScalar(2.1).add(brush.position); painter.set({ at: [grip.x, grip.y, grip.z], dir: [-0.8, 0.1, -0.55], palm: [0, -1, 0], pose: "hold", relax: s.t, on: brush.visible });
    coat.visible = s.paint > 0.001; const c = coat.geometry.index ? coat.geometry.index.count : coat.geometry.attributes.position.count; coat.geometry.setDrawRange(0, Math.floor((c * clamp(s.paint)) / 6) * 6);
    outside.set(s.outside); inside.set(0.86 - 0.5 * soft(s.cool)); sea.set(s.t); damp.visible = open && s.seep > 0.3; damp.material.opacity = 0.8 * soft(s.seep * 2 - 0.9) * (1 - 0.5 * soft(s.vapour)); blue.color.copy(warm).lerp(cold, soft(s.cool));
    holes.forEach(({ hole, wet, n }, i) => {
      const show = (v: number) => Math.floor((n * clamp(v)) / 48) * 48;
      hole.visible = open && s.pores > 0.01; hole.geometry.setDrawRange(0, show(s.pores * 2 - i * 0.075)); wet.visible = open && s.seep > 0.01; wet.geometry.setDrawRange(0, show(s.seep * 2 - i * 0.075));
    });
    spots.forEach(({ drop, puff, n, R, y, s: size, k, first }, i) => {
      const born = soft(s.seep * 3 - 1.4 - (first ? i * 0.05 : 0.35 + k * 0.6)), p = (((s.t / 2.4 + k) % 1) + 1) % 1, go = clamp((p - 0.4) / 0.6), v = clamp(s.vapour * 1.6 - k * 0.6);
      const grown = born * (1 - v + v * (p < 0.4 ? soft(p / 0.4) : 1 - soft(go * 5)));
      drop.visible = grown > 0.02; drop.scale.set(size * grown, size * 1.25 * grown, size * grown); drop.position.set(n[0] * (R + size * 0.5), y, n[1] * (R + size * 0.5));
      const fly = v > 0.02 && p > 0.4, d = R + 0.05 + go * 0.4, X = n[0] * d + go * 0.2, Y = y + go * 1.5, Z = n[1] * d, a = Math.sin(go * Math.PI) ** 0.7 * v;
      puff.visible = fly && a > 0.02; puff.material.opacity = 0.5 * a; puff.position.set(X, Y, Z); puff.rotation.y = k * 6 + go * 2; puff.scale.set(1 + go * 0.8, 0.45 + go * 0.75, 1 + go * 0.8);
    });
    // the heat: out of the water, through a hole, then up with the vapour
    heats.forEach(({ m, y, r0, k }) => {
      const h = clamp(s.heat * 1.5 - k * 0.5), p = (((s.t / 2.8 + k) % 1) + 1) % 1, R = at(OUT, y), go = clamp((p - 0.55) / 0.45), q = 0.05 * h * soft(p * 6) * (1 - go * go);
      m.visible = q > 0.004; m.scale.setScalar(Math.max(q, 0.001)); const [x, , z] = face(r0 + (R + 0.04 - r0) * soft(p / 0.55), y, 0.06);
      m.position.set(x + go * 0.35, y + go * 1.35 + Math.sin(p * 9 + k * 20) * 0.03, z + go * 0.1);
    });
  };
  return { group: all, set };
};
