// Ready-made parts that many subjects need: vapour, a flame, water, wind, a brush, an arrow and a sign with words or a number.
//
//   const steam = vapour(14, 2.2); steam.group.position.set(0, 4, 0);   // 14 curls that rise 2.2
//   steam.set(t, amount);                                               // t in seconds, amount 0..1
//   const fire = flame(0.8); fire.set(t, amount);                       // 0.8 tall, stands on its own y 0
//   const sea = water("#3f9fd8", 0.3, 2.7); new Mesh(shape, sea.mat);        // bottom and surface height; sea.set(t) lets the light play
//   const wet = mesh(new SphereGeometry(1, 16, 12), dropMat());               // a clear drop: what is behind it shows through
//   const wind = breeze(9, 26, 9); wind.group; wind.set(t, 1);                 // strokes, how wide and how high; the second number is its strength
//   const push = arrow(1.2, "#e0483a"); push.rotation.z = Math.PI;      // points up; turned it points down
//   const temp = sign(2, 1); temp.set("100°C");                         // 2 wide, 1 high, faces +z
// @ts-ignore three ships no types here
import * as THREE from "three";
import { canvasTex, mesh, rng, toon } from "./ToonCore";
import { REED, smooth, strokes } from "./ToonFxAir";
import { bake, board, group, K, part, slab, turned } from "./ToonYardKit";

/** A curl of vapour: a thin ribbon of air, 1 high, thick in the middle, gone at both ends. */
export const curl = (seed: number) => {
  const w = rng(seed * 7919)() * 6, path = Array.from({ length: 9 }, (_, i) => { const u = i / 8; return new THREE.Vector3(Math.sin(u * 6.5 + w) * 0.11 * (0.4 + u), u * 1.0, Math.cos(u * 5 + w) * 0.05); });
  const c = new THREE.CatmullRomCurve3(path), g = new THREE.TubeGeometry(c, 40, 1, 8), P = g.attributes.position;
  for (let i = 0; i <= 40; i++) { const m = c.getPointAt(i / 40), k = 0.05 * Math.sin((i / 40) * Math.PI) ** 0.8; for (let j = 0; j <= 8; j++) { const q = i * 9 + j; P.setXYZ(q, m.x + (P.getX(q) - m.x) * k, m.y + (P.getY(q) - m.y) * k, m.z + (P.getZ(q) - m.z) * k); } }
  return g;
};
/** One see-through curl. soft: it hides the ink lines behind it and has none of its own. */
export const wisp = (g: THREE.BufferGeometry) => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, depthWrite: false })); m.userData = { soft: true, id: 90020 }; m.visible = false; return m; };

/** n curls that rise `height` from a spot `spread` wide. */
export const vapour = (n = 14, height = 2, spread = 0.6, seed = 5) => {
  const r = rng(seed * 7919), shapes = [1, 2, 3, 4, 5].map(curl), all = new THREE.Group();
  const bits = Array.from({ length: n }, (_, i) => { const m = wisp(shapes[i % 5]!), a = r() * 6.28, d = Math.sqrt(r()) * spread; all.add(m); return { m, x: Math.cos(a) * d, z: Math.sin(a) * d, k: (i + r() * 0.6) / n, turn: r() * 6.28 }; });
  return { group: all, set: (t: number, amount = 1) => bits.forEach(({ m, x, z, k, turn }) => {
    const p = (((t / 2.6 + k) % 1) + 1) % 1, a = Math.sin(p * Math.PI) ** 0.7 * amount, s = height * (0.35 + p * 0.4);
    m.visible = a > 0.02; m.material.opacity = 0.55 * a; m.position.set(x * (1 + p), p * height * 0.6, z * (1 + p)); m.rotation.y = turn + p * 1.5; m.scale.set(s * 1.5, s, s * 1.5);
  }) };
};

/** A flame with a light heart. blue: a gas flame. */
export const flame = (height = 1, blue = false) => {
  const drop = (w: number) => turned([[0, 0], [0.2 * w, 0.06], [0.27 * w, 0.24], [0.17 * w, 0.55], [0.05 * w, 0.85], [0, 1]], 24), all = new THREE.Group();
  const layers = (blue ? ["#2f6fe0", "#69b4ff", "#e4f4ff"] : ["#f0641e", "#ffab2b", "#ffe98a"]).map((color, i) => { const m = new THREE.Mesh(drop(1 - i * 0.26), new THREE.MeshBasicMaterial({ color })); m.position.z = i ? (0.26 + i * 0.02) * height : 0; m.userData = { ink: i === 0, id: 90000 + i }; all.add(m); return m; });
  return { group: all, set: (t: number, amount = 1) => { all.visible = amount > 0.02; layers.forEach((m, i) => { const w = 1 + 0.1 * Math.sin(t * 13 + i * 2) + 0.06 * Math.sin(t * 23 + i); m.scale.set(height * amount / Math.sqrt(w), height * amount * w * (1 - i * 0.27), height * amount * (i ? 0.08 : 1)); m.rotation.z = Math.sin(t * 7 + i) * 0.06; }); } };
};

/** An arrow, `length` long, pointing up from its own y 0. */
export const arrow = (length = 1, color = "#e0483a") => bake(group([part(board(length * 0.24, length * 0.62, length * 0.14, 0.02), color, K.gloss, [0, length * 0.31, 0], [0, 0, 0], { id: 90010 }), part(new THREE.ConeGeometry(length * 0.27, length * 0.4, 32), color, K.gloss, [0, length * 0.8, 0], [0, 0, 0], { id: 90010 })]), "arrow", false);

/** A sign with words or a number on it. set() changes them; the letters shrink to fit. */
export const sign = (width = 2, height = 1, ink = "#ffe9b0", back = "#23282d") => {
  const w = 1024, h = Math.round((w * height) / width); let ctx!: CanvasRenderingContext2D, now = "";
  const tex = canvasTex(w, h, (c) => { ctx = c; }), all = new THREE.Group();
  const face = mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: tex }), { cast: false, ink: false }); face.position.z = 0.09;
  all.add(bake(group([part(board(width + 0.16, height + 0.16, 0.16, 0.03), back, K.gloss)]), "sign"), face);
  const set = (text: string) => {
    if (text === now) return; now = text;
    ctx.fillStyle = back; ctx.fillRect(0, 0, w, h); ctx.fillStyle = ink; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    let px = h * 0.7; ctx.font = `700 ${px}px Poppins, sans-serif`; px *= Math.min(1, (w * 0.86) / ctx.measureText(text).width); ctx.font = `700 ${px}px Poppins, sans-serif`;
    ctx.fillText(text, w / 2, h * 0.53); tex.needsUpdate = true;
  };
  set(" "); return { group: all, set };
};

/** Clear water between two heights: light and lively at the surface, deep below, with sunlight playing in it. Change mat.color for its colour. */
export const water = (color: string, low: number, top: number) => {
  const mat = toon(color), time = { value: 0 };
  mat.onBeforeCompile = (s: { uniforms: Record<string, unknown>; vertexShader: string; fragmentShader: string }) => {
    s.uniforms.wt = time;
    s.vertexShader = "varying vec3 wp;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nwp=position;");
    s.fragmentShader = "uniform float wt;varying vec3 wp;\nfloat web(vec2 p){float v=0.;for(int i=0;i<3;i++){p+=vec2(sin(p.y*1.7+wt*.6+float(i)),cos(p.x*1.5-wt*.5+float(i)*2.))*.55;v+=abs(sin(p.x*1.3+p.y));}return pow(1.-v/3.,4.);}\n" + s.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
      float h=clamp((wp.y-${low.toFixed(3)})/${(top - low).toFixed(3)},0.,1.);vec2 q=vec2(wp.x+wp.z*.4,wp.y+wp.z*.5)*3.2;
      diffuseColor.rgb*=mix(vec3(.34,.46,.62),vec3(1.12,1.1,1.05),pow(h,.8));
      float ray=smoothstep(.45,.95,sin((wp.x-wp.y*.45)*3.1+sin(wt*.4)*.5)*.5+.5)*h;
      diffuseColor.rgb+=vec3(.75,.95,1.)*(web(q)*.55*(.25+.75*h)+ray*.07);
      diffuseColor.rgb+=vec3(.6,.75,.8)*smoothstep(.975,1.,h)*.25;`);
  };
  return { mat, set: (t: number) => { time.value = t; } };
};

/** A clear water drop, for a ball or half a ball: glassy in the middle, dark at its lit edge, bright where the light gathers below. */
export const dropMat = () => new THREE.ShaderMaterial({
  transparent: true,
  vertexShader: "varying vec3 n;void main(){n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
  fragmentShader: "varying vec3 n;void main(){vec3 m=normalize(n);float rim=pow(1.-clamp(m.z,0.,1.),2.),low=smoothstep(.25,.95,dot(m,normalize(vec3(.45,-.65,.5))));vec3 c=mix(vec3(.16,.38,.50),vec3(.05,.16,.24),rim);gl_FragColor=vec4(mix(c,vec3(.80,.95,1.),low*.8),clamp(.26+rim*.5+low*.5,0.,.92));}",
});

/** Wind you can see: pale strokes that run past the object from left to right, some in front of it and some behind. set(seconds, strength 0..1) */
export const breeze = (n = 9, wide = 20, high = 6, thick = 0.05) => {
  const s = strokes(n, 54, { K: 8, rep: 1.3 }), r = rng(29), q = Array.from({ length: n }, (_, i) => ({ y: high * ((i + 0.3 + r() * 0.4) / n), z: (i % 2 ? 1 : -1) * (2.6 + r() * 2), l: wide * (0.28 + r() * 0.2), late: (i * 0.618) % 1, p: r() * 6, r: thick * (0.6 + r() * 0.5) }));
  return { group: s.group, set: (t: number, strength = 1) => {
    s.group.visible = strength > 0.02;
    q.forEach((w, i) => {
      const head = ((t * 0.5 + w.late) % 1) * (wide + w.l), from = Math.max(0, head - w.l), to = Math.min(wide, head), e = smooth(0, wide * 0.12, to - from) * strength;
      if (e < 0.05) s.hide(i); else s.put(i, (d, o) => o.set(d - wide / 2, w.y + Math.sin(d * 0.42 + w.p) * 0.4, w.z), from, to, w.r * e, 0.012 * e, undefined, REED);
    });
    s.done(t * 1.4);
  } };
};

/** A flat paint brush. The tip of its hair is at 0, the handle runs up along y; a hand holds it about 2 up. */
export const paintBrush = (paint: string) => bake(group([
  part(board(0.84, 0.8, 0.2, 0.05), "#3a2a20", K.wood, [0, 0.4, 0]), part(board(0.88, 0.4, 0.25, 0.08), paint, K.gloss, [0, 0.18, 0]),
  part(board(0.86, 0.42, 0.25, 0.04), "#c9ced2", K.gloss, [0, 0.93, 0]), ...[-0.25, 0.25].map((x) => part(new THREE.SphereGeometry(0.04, 10, 8), "#8d949a", K.gloss, [x, 0.93, 0.13])),
  part(slab([[-0.38, 1.1], [0.38, 1.1], [0.32, 1.4], [0.13, 1.75], [0.12, 2.5], [0.17, 2.95], [0, 3.1], [-0.17, 2.95], [-0.12, 2.5], [-0.13, 1.75], [-0.32, 1.4]], 0.2, 0.06), "#d9a25c", K.wood, [0, 0, -0.1], [Math.PI / 2, 0, 0]),
]), "brush");
