// One renderer, one world a page. Every scene of the film draws through the component this returns, so scenes that meet on a seam match.
//
//   export const Film = inkStage<Shot>((scene) => {          // runs once: build the whole world here
//     sunlight(scene); const top = buildTop(); scene.add(buildYard(), top.group);
//     return (s) => { top.set(s.top); };                     // runs every frame: only move things, from the shot alone
//   });
//   <Film cam={camAt([...], f)} top={{ angle }} />
//
// Render with: FV_NO_CACHE=1 node render.mjs <slug> --gl angle
import React, { useLayoutEffect, useRef, useState } from "react";
import { cancelRender, continueRender, delayRender } from "remotion";
// @ts-ignore three ships no types here
import * as THREE from "three";
import type { Cam } from "./Cam";
import { makeInk, PAL, type InkFx } from "./ToonCore";

const W = 1080, H = 1920;

/** One sun from the back left, one soft shadow. size: how far from the middle things still throw a shadow. */
export const sunlight = (scene: THREE.Scene, size = 64) => {
  const l = new THREE.DirectionalLight("#fff4e2", 2), c = l.shadow.camera;
  l.position.set(-44, 80, 36); l.castShadow = true; l.shadow.mapSize.set(6144, 6144);
  Object.assign(c, { left: -size, right: size, top: size, bottom: -size, near: 1, far: 210 }); c.updateProjectionMatrix();
  l.shadow.bias = -0.0005; l.shadow.normalBias = 0.045; l.shadow.radius = 2.5; l.shadow.intensity = 0.62;
  scene.add(new THREE.HemisphereLight("#fbf6ea", "#a8a58c", 1.5), l, l.target);
  return l;
};

/** build runs once and returns the frame's setter. The setter may return InkFx: other haze, or focus: 0 to keep everything sharp. */
export const inkStage = <S extends { cam: Cam }>(build: (scene: THREE.Scene, cam: THREE.PerspectiveCamera) => (shot: S) => InkFx | void): React.FC<S> => {
  const make = () => {
    const r = new THREE.WebGLRenderer({ preserveDrawingBuffer: true, antialias: false, powerPreference: "high-performance" });
    r.setPixelRatio(1); r.setSize(W, H, false);
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(34, W / H, 0.1, 420); scene.background = new THREE.Color(PAL.sky); scene.add(cam);
    return { r, scene, cam, ink: makeInk(W, H), set: build(scene, cam) };
  };
  let stage: ReturnType<typeof make> | undefined;
  const px = new Uint8Array(4);
  const draw = (shot: S, out: CanvasRenderingContext2D) => {
    if (!stage || stage.r.getContext().isContextLost()) stage = make();
    const { r, scene, cam, ink, set } = stage, c = shot.cam, d = Math.hypot(...c.pos.map((x, i) => x - c.at[i]!));
    cam.position.set(...c.pos); cam.fov = c.fov; cam.near = Math.min(0.1, Math.max(0.02, d * 0.03)); cam.lookAt(...c.at); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    ink(r, scene, cam, { haze: 0.55, from: 45, to: 190, focus: d, ...set(shot) });
    out.drawImage(r.domElement, 0, 0);
    // Reading one pixel back waits for the GPU. Without it a full render piles up draws and goes black halfway; stills never show that.
    const gl = r.getContext(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); r.resetState();
    if (gl.isContextLost()) throw new Error("InkStage: the GPU dropped the picture. Render with fewer tabs.");
  };
  return (shot) => {
    const ref = useRef<HTMLCanvasElement>(null), [hold] = useState(() => delayRender("InkStage first picture", { timeoutInMilliseconds: 120000 })), held = useRef(true);
    useLayoutEffect(() => { try { draw(shot, ref.current!.getContext("2d")!); } catch (e) { cancelRender(e); } if (held.current) { held.current = false; continueRender(hold); } });
    useLayoutEffect(() => () => { if (held.current) continueRender(hold); }, [hold]);
    return <canvas ref={ref} width={W} height={H} style={{ position: "absolute", left: 0, top: 0, width: W, height: H }} />;
  };
};
