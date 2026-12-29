// Trees and bushes of real leaf shapes. Place.ts sets them out.
// @ts-ignore three ships no types here
import * as THREE from "three";
import { rng, shade, newId } from "./ToonCore";
import { K, part, group, bake, rod, board } from "./ToonYardKit";
import { dress, many, M4 } from "./ToonPlaceMat";

// ---- leaf clusters laid like scales over soft lobes, flowers in heaps on top of them ---------------------------------
const puff = (lobes: number, seed: number, dome = 0.3) => {
  const r = rng(seed), seg = lobes * 4, P = [0, dome, 0], T = [1.08], X: number[] = [], amp = Array.from({ length: lobes }, () => 0.82 + r() * 0.34);
  for (const k of [0.55, 1]) for (let i = 0; i < seg; i++) { const t = i / seg, l = Math.floor(t * lobes), u = t * lobes - l, b = 0.72 + 0.36 * Math.pow(Math.sin(Math.PI * u), 0.6) * amp[l]!, a = t * Math.PI * 2, R = k < 1 ? k * 0.95 : b; P.push(Math.cos(a) * R, k < 1 ? dome * 0.72 : 0, Math.sin(a) * R); T.push(k < 1 ? 1.04 : 0.8); }
  for (let i = 0; i < seg; i++) { const j = (i + 1) % seg; X.push(0, 1 + j, 1 + i, 1 + i, 1 + j, 1 + seg + i, 1 + j, 1 + seg + j, 1 + seg + i); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("tint", new THREE.Float32BufferAttribute(T, 1)); g.setAttribute("normal", new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(X); return g;
};
const PUFFS = [puff(7, 5), puff(8, 11), puff(6, 23)], BRACT = [puff(3, 71, 0.34), puff(3, 88, 0.44), puff(4, 90, 0.38)], UP = new THREE.Vector3(0, 1, 0);
export type Lobe = [x: number, y: number, z: number, rx: number, ry: number, rz: number];
/** Overlapping lobes covered with leaves; `flower` 0..1 of the sunny side under bracts, in patches. back: skip what faces away from +z. */
export const foliage = (seed: number, lobes: Lobe[], o: { size?: number; green?: string[]; colors?: string[]; flower?: number } = {}) => {
  const r = rng(seed), p: THREE.Object3D[] = [], size = o.size ?? 0.55, green = o.green ?? ["#4f9f47", "#63b64f", "#3f8b45", "#56a94a"], colors = o.colors ?? ["#ee4a35", "#f4623f", "#e23c30"], core = new THREE.SphereGeometry(0.9, 16, 10);
  const inside = (x: number, y: number, z: number, me: number) => lobes.some(([a, b, c, rx, ry, rz], i) => i !== me && ((x - a) / rx) ** 2 + ((y - b) / ry) ** 2 + ((z - c) / rz) ** 2 < 0.8);
  lobes.forEach(([X, Y, Z, rx, ry, rz], li) => {
    p.push(part(core, "#2f7038", K.leaf, [X, Y, Z], [0, 0, 0], { s: [rx, ry, rz] }));
    const n = Math.round((4 * Math.PI * ((rx * ry + ry * rz + rx * rz) / 3)) / (size * size * 1.25));
    for (let i = 0; i < n; i++) {
      const y = 1 - (2 * (i + 0.5)) / n, a = i * 2.39996 + r() * 0.5, c = Math.sqrt(Math.max(0, 1 - y * y)), u = new THREE.Vector3(Math.cos(a) * c, y, Math.sin(a) * c); if (u.z < -0.35) continue;
      const bump = 1 + (r() - 0.35) * 0.12, x = X + u.x * rx * bump, yy = Y + u.y * ry * bump, z = Z + u.z * rz * bump; if (inside(x, yy, z, li)) continue;
      const nn = new THREE.Vector3(u.x / rx, u.y / ry, u.z / rz).normalize(), lay = nn.clone(); lay.y -= 0.4 * (1 - Math.abs(nn.y) * 0.8); lay.x += (r() - 0.5) * 0.5; lay.normalize();
      const patch = Math.sin(x * 1.1 + li) * Math.sin(yy * 1.3 + seed) + 0.35 * y, bloom = (o.flower ?? 0) > 0 && patch > 0.55 - (o.flower ?? 0) * 1.1 + (r() - 0.5) * 0.4;
      const m = part((bloom ? BRACT : PUFFS)[Math.floor(r() * 3)]!, bloom ? shade(colors[Math.floor(r() * colors.length)]!, 0.94 + r() * 0.12) : shade(green[Math.floor(r() * green.length)]!, 0.86 + 0.2 * (y * 0.5 + 0.5)), K.leaf, [x, yy, z], [0, 0, 0], { s: size * (bloom ? 0.95 : 0.85 + r() * 0.4) });
      if (bloom) m.position.addScaledVector(nn, 0.14);
      m.quaternion.setFromUnitVectors(UP, lay).multiply(new THREE.Quaternion().setFromAxisAngle(UP, r() * 6.28)); p.push(m);
    }
  });
  return p;
};

// ---- fruit trees -----------------------------------------------------------------------------------------------------
/** A crown, about 14 wide each way. */
export const crown = (seed: number, fruit: boolean) => {
  const r = rng(seed), L: Lobe[] = [[0, 2.4, 0, 8.4, 6.4, 7.6], [-7.6, -0.6, 1.2, 5.8, 4.6, 5.6], [7.4, 0, 0.8, 6.2, 4.8, 5.8], [0.8, -1.4, 5.4, 6.6, 4.4, 4.6], [-1.2, -0.6, -5.6, 6.4, 4.6, 4.8], [3, 6.4, 0.4, 4.8, 3.6, 4.6]];
  const p = foliage(seed, L, { size: 1.55, green: ["#58ad42", "#70c24c", "#469a3f", "#63b746"] });
  if (fruit) for (let i = 0; i < 22; i++) { const q = L[i % 5]!, a = r() * 6.28, y = -0.75 + r() * 0.9, c = Math.sqrt(1 - y * y); p.push(part(new THREE.SphereGeometry(0.72, 14, 10), i % 4 ? "#e23b2c" : "#ee5a4a", K.gloss, [q[0] + Math.cos(a) * c * q[3] * 1.05, q[1] + y * q[4] * 1.05, q[2] + Math.sin(a) * c * q[5] * 1.05])); }
  return bake(group(p), "crown");
};
/** A trunk that flares into the grass and opens into four limbs; 30 to the crown's middle. */
export const trunk = () => {
  const id = newId(), N = 26, P: number[] = [], X: number[] = [], lv = [0, 0.03, 0.07, 0.14, 0.28, 0.5, 0.75];
  lv.forEach((t) => { const fl = Math.exp(-t * 16); for (let i = 0; i < N; i++) { const a = (i / N) * 6.2832, R = 1.55 * (1 - 0.35 * t) * (1 + 0.05 * Math.sin(a * 5 + t * 6)) + fl * (0.4 + 1.5 * Math.max(0, Math.cos(a * 5 + 1)) ** 2); P.push(Math.cos(a) * R + Math.sin(t * 3) * 0.7, t * 30, Math.sin(a) * R); } });
  for (let l = 0; l < lv.length - 1; l++) for (let i = 0; i < N; i++) { const j = (i + 1) % N, a = l * N; X.push(a + i, a + N + i, a + j, a + j, a + N + i, a + N + j); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setIndex(X); g.computeVertexNormals();
  return dress(bake(group([part(g, "#a87b58", K.bark, [0, 0, 0], [0, 0, 0], { id }), ...[0.4, 2.0, 3.5, 5.1].map((a, i) => part(rod([[0.4, 0, 0], [0.4 + Math.cos(a) * 2, 4, Math.sin(a) * 2], [Math.cos(a) * 6.4, 10 + i, Math.sin(a) * 5.4]], 0.62, 12, 9), "#9d7151", K.bark, [0.1, 17 + i * 0.9, 0], [0, 0, 0], { id }))]), "trunk"));
};
/** Loose leaf clusters only, so the light falls through them. */
export const lace = () => {
  const r = rng(61), P: number[] = [], one = new THREE.CircleGeometry(1, 7).toNonIndexed().attributes.position, v = new THREE.Vector3(), e = new THREE.Euler();
  for (let i = 0; i < 230; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 13, s = 1.1 + r() * 1.3, x = Math.cos(a) * d, z = Math.sin(a) * d * 0.8, y = (r() - 0.5) * 6; e.set(-1.57 + (r() - 0.5), 0, (r() - 0.5) * 1.2); for (let k = 0; k < one.count; k++) { v.fromBufferAttribute(one, k).multiplyScalar(s).applyEuler(e); P.push(v.x + x, v.y + y, v.z + z); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g;
};

/** A round bush. */
export const head = (seed: number, green: string[]) => { const r = rng(seed); return bake(group(foliage(seed, [[0, 0, 0, 9.5, 7.6, 7], [-7.5, -3, 1, 6.4, 5.4, 5.6], [7.2, -2.4, 1.4, 6.8, 5.8, 5.6], [2.4 - r() * 5, 4, 0, 5.2, 4.6, 4.6]], { size: 2, green })), "head", false); };
