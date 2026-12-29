// A lived-in garden on a clear day with a breeze: painted sky, clouds and far hills, a living lawn, a stone path, one big shade tree, a fence
// with flower beds, pots, seats and tools, hopping mynahs and butterflies. 1 unit = 10 cm, ground at y 0. The path runs along x, z -9 to 11.
//
//   export const Film = inkStage<Shot>((scene, cam) => {
//     const place = buildPlace(scene, cam);        // the world and its own light: use no sunlight()
//     place.shadeAt(0, 0);                         // moving leaf shade on this spot; leave it out for full sun
//     scene.add(myThing);                          // stands at [0, 0, 0]; the big tree stands behind it, at TREE
//     return (s) => { place.set(s.t); };           // t = seconds: grass, leaves, clouds and shade move with it
//   });
//   buildPlace(scene, cam, { fence: "#8c5f42", things: false }): the fence's colour (false = no fence), and an empty lawn.
//   place.set(t, wind, gust): wind 1 = a light breeze. gust = gustPath(p), p 0..1, one gust running over the lawn towards us.
// @ts-ignore three ships no types here
import * as THREE from "three";
import { rng } from "./ToonCore";
import { flowerBed, potGroup, vegBed, wildClump } from "./ToonGardenBeds";
import { butterflies, mynahs } from "./ToonGardenLife";
import { bench, chair, picnicTable, sideTable } from "./ToonGardenSeats";
import { birdBath, football, washingLine, wateringCan, wheelbarrow } from "./ToonGardenTools";
import { crown, head, lace, trunk } from "./ToonPlaceGreen";
import { grass, ground, leaves } from "./ToonPlaceGround";
import { dress, many, M4, wave } from "./ToonPlaceMat";
import { sky } from "./ToonPlaceSky";
import { fence } from "./ToonPlaceTown";

/** The foot of the big tree. Its crown starts 22 up, so it shows only in wide views. */
export const TREE = [-8, 0, -21] as const;
export type Gust = { x: number; z: number; r: number; k: number };
export const gustPath = (p: number, k = 1): Gust => ({ x: 46 - 98 * p, z: -54 + 100 * p, r: 11, k });

/** A warm afternoon sun from the front left, long soft shadows, blue light from the open sky. */
const daylight = (scene: THREE.Scene, size = 60) => {
  const l = new THREE.DirectionalLight("#fff0d2", 2.15), c = l.shadow.camera;
  l.position.set(-66, 70, 56); l.castShadow = true; l.shadow.mapSize.set(6144, 6144);
  Object.assign(c, { left: -size, right: size, top: size, bottom: -size, near: 1, far: 300 }); c.updateProjectionMatrix();
  l.shadow.bias = -0.0005; l.shadow.normalBias = 0.045; l.shadow.radius = 3; l.shadow.intensity = 0.6;
  scene.add(new THREE.HemisphereLight("#eef4fb", "#d2b48e", 1.5), l, l.target);
};

/** What stands about. Quiet and low straight behind the object at [0, 0, 0], colour to the left and right of it. [x, z, turn] */
const garden = () => {
  const g = new THREE.Group(), line = washingLine(), birds = mynahs([[-15, 0, -25, 2], [12, 0, -19, 2.2], [31, 0, -22, 2], [-37, 0, -20, 2], [22, 0, 19, 2]]);
  const wings = butterflies([[-18, 6, -34, 4], [8, 5.6, -33, 3.5], [27, 6.4, -30, 4], [-42, 6, -30, 4], [13, 7, -13, 3], [-14, 7.4, 16, 3.5]]);
  const stand = (m: THREE.Mesh, at: number[][]) => at.forEach(([x, z, turn = 0]) => { const c = m.clone(); c.position.set(x, 0, z); c.rotation.y = turn; g.add(c); });
  stand(flowerBed(0), [[-19, -39.8], [44, -39.8], [-26, 26, Math.PI]]); stand(flowerBed(1), [[9, -39.8], [-54, -39.8], [24, 27, Math.PI]]); stand(vegBed(), [[60, -22, 0.1]]);
  stand(potGroup(), [[-5, -39.6], [25.5, -39.4, 0.2], [-39, -39.4, 0.5], [3, 27, 2]]); stand(wildClump("daisy"), [[16, -27], [-25, -24, 1], [36, 16, 2], [-15, 19, 2]]); stand(wildClump("zinnia"), [[-33, -28], [48, -17, 1], [14, 20, 2]]);
  stand(chair(), [[28, -31.5, -0.35], [-47, -31, 0.42], [37, -30, 0.3], [8, 34, 3]]); stand(sideTable(), [[32.6, -29.6, 0.3]]); stand(bench(), [[-66, -34, 0.2]]); stand(picnicTable(), [[-62, -14, 1.2]]);
  stand(birdBath(), [[19.5, -29]]); stand(wateringCan(), [[-11.5, -34, 2.6], [22, 22, 0.4]]); stand(wheelbarrow(), [[-31, -33.5, 2.75]]); stand(football(), [[10.5, -24, 0.7]]);
  line.group.position.set(66, 0, -31); line.group.rotation.y = -0.3; g.add(line.group, birds.group, wings.group);
  return { g, set: (t: number, wind: number) => { line.set(t, wind); birds.set(t); wings.set(t); } };
};

export const buildPlace = (scene: THREE.Scene, cam: THREE.PerspectiveCamera, o: { fence?: string | false; things?: boolean } = {}) => {
  cam.far = 1600; // the sky is 1550 out
  daylight(scene);
  const air = sky(), lawn = grass(), litter = leaves(), r = rng(907);
  const top = dress(crown(72, false)), stem = trunk(); stem.position.set(...TREE); stem.scale.setScalar(1.12); top.scale.setScalar(1.25);
  // the green edge: trees in front of bushes, both behind the lawn
  const ring = (n: number, from: number, deep: number, y: number, size: number) => Array.from({ length: n }, (_, i) => { const a = ((i + r() * 0.6) / n) * Math.PI * 2, d = from + r() * deep; return M4(Math.cos(a) * d, y, Math.sin(a) * d, Math.PI / 2 - a + Math.PI, size * (0.85 + r() * 0.35)); });
  const bush = (seed: number, green: string[], n: number, from: number, y: number) => many(head(seed, green), ring(n, from, 14, y, 1), "bushes-" + seed, false);
  const far = ring(13, 88, 26, 0, 0.8), up = new THREE.Matrix4().makeTranslation(0, 30, 0);
  scene.add(air.group, ground(), lawn.group, litter.group, stem, top,
    many(trunk(), far, "far-trunks", false), many(crown(71, false), far.map((m) => m.clone().multiply(up)), "far-crowns", false),
    bush(300, ["#4a9f48", "#5fb24d", "#3f9046", "#55a84b"], 34, 104, 5), bush(301, ["#7cc04a", "#92cf57", "#69b044", "#84c650"], 30, 122, 8));
  if (o.fence !== false) scene.add(fence(o.fence ?? "#6f958f"));
  const things = o.things === false ? undefined : garden(); if (things) scene.add(things.g);
  const shades: { m: THREE.Mesh; x: number; z: number }[] = [];
  /** Leaf shade on the spot (x, z), from a crown nobody sees: in a portrait picture the real tree cannot stand where its shade falls on you. */
  const shadeAt = (x: number, z: number) => {
    const m = new THREE.Mesh(lace(), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide }));
    m.castShadow = true; m.frustumCulled = false; m.userData = { ink: false }; scene.add(m); shades.push({ m, x, z });
  };
  const set = (t: number, wind = 1, gust: Gust | null = null) => {
    air.set(t); lawn.set(t, wind, gust); litter.set(t, wind, gust); things?.set(t, wind);
    const sway = (i: number) => (Math.sin(t * 1.35 + i * 2.1) * 0.022 + Math.sin(t * 3.1 + i) * 0.007) * wind;
    top.position.set(TREE[0] + sway(0) * 12, 31, TREE[2]); top.rotation.set(sway(0) * 0.6, 0.2, sway(0));
    shades.forEach(({ m, x, z }, i) => { const w = sway(i + 3) * 2; m.position.set(x - 45, 48, z + 38); m.rotation.set(w * 1.2, i * 1.3 + w, w); });
    if (gust) wave.uGust.value.set(gust.x, gust.z, gust.r, gust.k); else wave.uGust.value.w = 0;
  };
  set(0);
  return { set, shadeAt };
};
