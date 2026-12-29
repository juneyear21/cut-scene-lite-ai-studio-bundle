// The garden fence. 1 unit = 10 cm.
// @ts-ignore three ships no types here
import * as THREE from "three";
import { rng, shade, newId } from "./ToonCore";
import { K, part, group, bake, board, lathe, prism } from "./ToonYardKit";
import { PK, dress, many, M4 } from "./ToonPlaceMat";
import { foliage } from "./ToonPlaceGreen";

const H = Math.PI / 2;
/** The fence's face, its back and the top of its rail. */
export const WALL = { face: -44, back: -45.6, top: 15.6 };
const BAY = 1.62 * 11;
export const fence = (WOOD = "#8c5f42") => {
  const boards = part(new THREE.PlaneGeometry(BAY, 14.6), WOOD, PK.fence, [0, 7.3, -44]);
  // the painted boards count from the ground up
  (boards as THREE.Mesh).geometry.translate(0, 7.3, 0); boards.position.y = 0;
  const post = group([part(board(16.6, 1.7, 1.7, 0.1), shade(WOOD, 0.86), K.wood, [0, 8.3, 0], [0, 0, H], { ax: "x" }), part(board(2.3, 2.3, 0.4, 0.08), shade(WOOD, 1.12), K.wood, [0, 16.8, 0], [H, 0, 0], { ax: "x" }), part(new THREE.ConeGeometry(1.35, 0.9, 4), shade(WOOD, 1.04), K.wood, [0, 17.4, 0], [0, H / 2, 0])], [-BAY / 2, 0, -44.1]);
  const bay = dress(bake(group([boards, post, part(board(BAY, 0.9, 0.35, 0.05), shade(WOOD, 0.95), K.wood, [0, 3.2, -43.75], [0, 0, 0], { ax: "x" })]), "fence"));
  const N = 32, x0 = -262, L = N * BAY, line = newId(), g = new THREE.Group();
  g.add(many(bay, Array.from({ length: N }, (_, i) => M4(x0 + (i + 0.5) * BAY, 0, 0)), "fence"));
  // one rail from end to end, no joints: nothing may break or bend this line
  g.add(dress(bake(group([part(board(L, 1.5, 0.5, 0.06), shade(WOOD, 1.24), K.plain, [x0 + L / 2, 14.4, -42.95], [0, 0, 0], { ax: "x", id: line }), part(board(L, 2.6, 0.45, 0.08), shade(WOOD, 1.5), K.plain, [x0 + L / 2, 15.38, -43.6], [H, 0, 0], { ax: "x", id: line })]), "rail")));
  return g;
};

