// "Why does a clay pot keep water cold?" Four scenes in one world. Each pair of neighbours shares a pose (S1, S2, S3), so there is no cut.
import React from "react";
import { useScene } from "../../../src/engine/context";
import { camAt, drift, ramp01, type Cam } from "./Cam";
import { breeze } from "./Extras";
import { inkStage } from "./InkStage";
import { buildPlace, gustPath } from "./Place";
import { buildPot, type PotState } from "./Pot";

type Shot = PotState & { wind: number; gust: number };
const Film = inkStage<Shot & { cam: Cam }>((scene, cam) => {
  const place = buildPlace(scene, cam), pot = buildPot(), wind = breeze(9, 30, 11); wind.group.position.y = 2; place.shadeAt(0, 0); scene.add(pot.group, wind.group);
  return (s) => { place.set(s.t, 1 + 1.2 * s.wind, s.gust > 0 && s.gust < 1 ? gustPath(s.gust) : null); wind.set(s.t, s.wind); pot.set(s); };
});
const REST: Shot = { t: 0, lid: 0, cut: 0, pores: 0, seep: 0, vapour: 0, heat: 0, cool: 0, paint: 0, outside: 0.95, hand: 0, brush: 0, wind: 0, gust: 0 };
const OPEN = { cut: 1, pores: 1, seep: 1 };

const WIDE: Cam = { pos: [9, 8.6, 33], at: [-0.6, 8.2, 0], fov: 38 };
const TOP: Cam = { pos: [3.2, 13.2, 7.4], at: [0.2, 4.7, 0], fov: 34 };
const S1: Cam = { pos: [0.6, 5.6, 13.4], at: [0, 4.7, 0], fov: 34 };
const FACE: Cam = { pos: [0.2, 3.45, 3.6], at: [1.42, 3.28, 1.02], fov: 34 };
const S2: Cam = { pos: [2.0, 3.7, 4.5], at: [1.62, 3.5, 1.05], fov: 34 };
const S3: Cam = { pos: [2.4, 5.2, 10.4], at: [0.75, 4.5, 0], fov: 34 };

export const Hook: React.FC & { keep?: boolean } = () => {
  const { f, fps, scene, cue } = useScene(), z = scene.to - 6, cold = cue("thanda"), look = cue("bijli");
  const cam = camAt([{ f: 0, ...WIDE }, { f: cue("Aur"), ...drift(WIDE, -4), ease: "pass" }, { f: cold, ...TOP, ease: "settle" }, { f: look - 8, ...drift(TOP, 5), ease: "settle" }, { f: cue("kaun") - 6, ...drift(S1, 40), ease: "pass" }, { f: z, ...S1, ease: "settle" }], f);
  return <Film {...REST} t={f / fps} cam={cam} outside={0.45 + 0.5 * ramp01(f, cue("45") - 10, 26)} lid={ramp01(f, cold - 22, 26) - ramp01(f, look - 4, 26)} hand={ramp01(f, cold - 58, 34) - ramp01(f, look + 26, 30)} />;
};
export const Wall: React.FC & { keep?: boolean } = () => {
  const { f, fps, scene, cue } = useScene(), a = scene.from - 6, z = scene.to - 6, cut = cue("deewar"), hole = cue("chhed"), out = cue("rista");
  const cam = camAt([{ f: a, ...S1 }, { f: cut + 24, ...drift(S1, -3), ease: "settle" }, { f: hole, ...FACE, ease: "settle" }, { f: out - 20, ...drift(FACE, 5), ease: "settle" }, { f: z, ...S2, ease: "settle" }], f);
  return <Film {...REST} t={f / fps} cam={cam} cut={ramp01(f, cut - 6, 40)} pores={ramp01(f, hole - 26, 40)} seep={ramp01(f, cue("paani"), z - cue("paani"))} />;
};
export const Vapour: React.FC & { keep?: boolean } = () => {
  const { f, fps, scene, cue } = useScene(), a = scene.from - 6, z = scene.to - 6, go = cue("bhaap"), hot = cue("garmi");
  const cam = camAt([{ f: a, ...S2 }, { f: go + 40, ...drift(S2, 5), ease: "settle" }, { f: hot + 6, ...S3, ease: "settle" }, { f: z, ...drift(S3, -6), ease: "settle" }], f);
  return <Film {...REST} {...OPEN} t={f / fps} cam={cam} vapour={ramp01(f, go - 10, 60)} heat={ramp01(f, hot - 10, 60)} cool={ramp01(f, cue("paani", 2), z - cue("paani", 2) - 20)} />;
};
export const Shade: React.FC & { keep?: boolean } = () => {
  const { f, fps, scene, cue } = useScene(), a = scene.from - 6, shut = cue("matka"), brush = cue("paint"), stop = cue("band"), wide = cue("hawa");
  const near: Cam = { ...S1, pos: [2.6, 6, 12.6] };
  const cam = camAt([{ f: a, ...drift(S3, -6) }, { f: wide + 6, ...WIDE, ease: "settle" }, { f: cue("us") - 4, ...drift(WIDE, 4), ease: "settle" }, { f: brush + 10, ...near, ease: "settle" }, { f: scene.to, ...drift(near, -8), ease: "settle" }], f);
  const cut = 1 - ramp01(f, shut - 14, 40), air = 1 - ramp01(f, stop - 4, 24), coat = ramp01(f, brush - 10, stop - brush + 14);
  return <Film {...REST} t={f / fps} cam={cam} cut={cut} pores={1} seep={air} vapour={air} heat={air * cut} cool={1} paint={coat < 0.8 ? coat * 0.62 : 0.496 + (coat - 0.8) * 2.52} brush={ramp01(f, brush - 34, 26) - ramp01(f, stop - 2, 24)}
    wind={ramp01(f, wide - 16, 30) - ramp01(f, brush - 30, 24)} gust={ramp01(f, wide - 10, 90)} />;
};
Hook.keep = Wall.keep = Vapour.keep = true;
