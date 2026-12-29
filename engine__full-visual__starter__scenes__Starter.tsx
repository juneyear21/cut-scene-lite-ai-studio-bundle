// The smallest whole scene in this style: a spinning top on a plank table. It proves the kit runs and shows the pattern. Replace its world.
// Low and level while the top stands (you read "upright"), one fast move on the word, then straight above (you read "turning"), then a slow drift.
import React from "react";
// @ts-ignore three ships no types here
import * as THREE from "three";
import { useScene } from "../../../src/engine/context";
import { camAt, drift, type Cam } from "./Cam";
import { inkStage, sunlight } from "./InkStage";
import { bake, board, group, K, part, screwHead, turned } from "./ToonYardKit";

const TOP = 7.4, WOOD = ["#ad7f67", "#a6775f", "#b2866f", "#a97b63"];
const buildTable = () => {
  const p: THREE.Object3D[] = [];
  for (let i = 0; i < 8; i++) {
    p.push(part(board(18, 1.25, 0.42, 0.05), WOOD[i % 4]!, K.wood, [0, TOP - 0.21, (i - 3.5) * 1.36], [-Math.PI / 2, 0, 0], { ax: "x" }));
    for (const x of [-6, 0, 6]) for (const s of [-1, 1]) p.push(screwHead(0.092, [x, TOP, (i - 3.5) * 1.36 + s * 0.35], [0, 0, 0], i + s + x));
  }
  return bake(group(p), "table");
};
const buildTop = () => {
  const g = new THREE.Group(), body = turned([[0, 0], [0.1, 0.12], [0.5, 0.6], [1.3, 1.15], [1.42, 1.4], [1.2, 1.62], [0.4, 1.78], [0.17, 1.95], [0.15, 2.6], [0.2, 2.75], [0, 2.85]]);
  const rib = (a: number) => part(board(0.75, 0.16, 0.04, 0.01), "#f7f0de", K.plain, [Math.cos(a) * 0.82, 1.73, -Math.sin(a) * 0.82], [-Math.PI / 2, 0, a]);
  g.add(bake(group([part(body, "#d8552e", K.gloss), ...[0, 1, 2, 3].map((i) => rib((i * Math.PI) / 2))]), "top")); g.position.y = TOP; return g;
};
const Film = inkStage<{ cam: Cam; angle: number }>((scene) => {
  sunlight(scene, 30);
  const lawn = new THREE.PlaneGeometry(160, 160); lawn.rotateX(-Math.PI / 2);
  const top = buildTop(); scene.add(bake(group([part(lawn, "#86a857", K.lawn)]), "lawn"), buildTable(), top);
  return ({ angle }) => { top.rotation.y = angle; };
});

const LOW: Cam = { pos: [10, 10.4, 5], at: [0, 8.5, 0], fov: 34 }, ABOVE: Cam = { pos: [2.4, 21, 1.2], at: [0, 8.5, 0], fov: 34 };
export const Starter: React.FC & { keep?: boolean } = () => {
  const { f, fps, scene } = useScene(), a = scene.from - 6, z = scene.to - 6, go = Math.round((a + z) / 2); // in a real scene `go` is cue("word")
  const cam = camAt([{ f: a, ...LOW }, { f: go - 36, ...drift(LOW, 6), ease: "settle" }, { f: go, ...ABOVE, ease: "settle" }, { f: z, ...drift(ABOVE, 8), ease: "settle" }], f);
  return <Film cam={cam} angle={(f / fps) * 5} />;
};
Starter.keep = true;
