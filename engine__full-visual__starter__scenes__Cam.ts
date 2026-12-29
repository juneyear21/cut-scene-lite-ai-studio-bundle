// The one travelling camera. Scenes join on shared poses (SEAMS in the reel): both neighbours copy them exactly, so there is never a cut.
export type V3 = [number, number, number];
export type Cam = { pos: V3; at: V3; fov: number };

// ---- the camera between two poses ----------------------------------------------------------------------------------
/** settle: comes to rest on this key. pass: goes through it without stopping. swoop: fast away, long soft landing on it. */
export type Arrive = "settle" | "pass" | "swoop";
type Key<T> = T & { f: number; ease?: Arrive };
const DEG = Math.PI / 180;

/** One smooth curve through all keys. No overshoot: a value that turns round does so exactly on its key. */
const curve = (keys: { f: number; ease?: Arrive; v: number[] }[], f: number): number[] => {
  const last = keys.length - 1;
  if (f <= keys[0]!.f) return keys[0]!.v;
  if (f >= keys[last]!.f) return keys[last]!.v;
  const i = keys.findIndex((k) => k.f > f) - 1, a = keys[i]!, b = keys[i + 1]!, h = b.f - a.f, t = (f - a.f) / h;
  const swoop = b.ease === "swoop", u = swoop ? 1 - (1 - t) ** 2 : t;
  const slope = (k: number, j: number) => {
    const key = keys[k]!, p = keys[k - 1], n = keys[k + 1];
    if (key.ease !== "pass" || !p || !n) return 0;
    const l = (key.v[j]! - p.v[j]!) / (key.f - p.f), r = (n.v[j]! - key.v[j]!) / (n.f - key.f);
    return l * r <= 0 ? 0 : (2 * l * r) / (l + r);
  };
  return a.v.map((p, j) => {
    const q = b.v[j]!, m0 = slope(i, j) * h * (swoop ? 0.5 : 1), m1 = slope(i + 1, j) * h, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * p + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * q + (u3 - u2) * m1;
  });
};

/** The camera at frame f. Between keys it goes ROUND what it looks at (angle, height, distance), the short way. */
export const camAt = (keys: Key<Cam>[], f: number): Cam => {
  let was = 0;
  const v = curve(keys.map((k, i) => {
    const d = k.pos.map((x, j) => x - k.at[j]!), r = Math.hypot(d[0]!, d[1]!, d[2]!);
    let az = Math.atan2(d[0]!, d[2]!) / DEG;
    if (i) az += 360 * Math.round((was - az) / 360);
    was = az;
    return { f: k.f, ease: k.ease, v: [...k.at, k.fov, az, Math.asin(d[1]! / r) / DEG, Math.log(r)] };
  }), f);
  const [x, y, z, fov, az, el, lr] = v as [number, number, number, number, number, number, number], r = Math.exp(lr), c = r * Math.cos(el * DEG);
  return { pos: [x + c * Math.sin(az * DEG), y + r * Math.sin(el * DEG), z + c * Math.cos(az * DEG)], at: [x, y, z], fov };
};

/** 0 before frame a, 1 after a + dur, straight between. */
export const ramp01 = (f: number, a: number, dur: number) => Math.min(1, Math.max(0, (f - a) / dur));
/** The slow drift while the viewer reads: the same pose walked `deg` degrees round what it looks at. Use it for the key that ends a calm stretch. */
export const drift = (c: Cam, deg: number): Cam => {
  const a = deg * DEG, x = c.pos[0] - c.at[0], z = c.pos[2] - c.at[2];
  return { ...c, pos: [c.at[0] + x * Math.cos(a) + z * Math.sin(a), c.pos[1], c.at[2] - x * Math.sin(a) + z * Math.cos(a)] };
};
