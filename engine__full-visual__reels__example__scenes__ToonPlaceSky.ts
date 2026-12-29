// The air over the garden: azure in soft painted steps, big sculpted clouds, soft hills on the horizon. All of it
// follows the camera, so it stands at fixed angles. HEIGHTS MATTER: the caption stands 3 to 8 degrees over the horizon in the
// side views and 7 to 12 in the footage, so big white starts above that or beside it, and only small tinted clouds lie lower.
// @ts-ignore three ships no types here
import * as THREE from "three";
import { rng, canvasTex } from "./ToonCore";
import { lin } from "./ToonPlaceMat";

const DEG = Math.PI / 180;
/** Keep a mesh round the camera, so it never comes nearer. */
export const follow = (m: THREE.Mesh, y?: number) => {
  m.frustumCulled = false;
  m.onBeforeRender = (_r: unknown, _s: unknown, cam: THREE.Camera) => { m.position.set(cam.position.x, y ?? cam.position.y, cam.position.z); m.updateMatrixWorld(); };
};
/** A heap cloud painted once: round heads piled on a flat foot, lit from the upper left, blue-lilac below, a loose blue line round it. far: small and tinted. */
const cloudTex = (seed: number, far: boolean) => canvasTex(1400, 700, (c) => {
  const r = rng(seed), W = 1400, base = 590, puffs: [number, number, number][] = [], n = far ? 11 : 17;
  const peak = 0.38 + r() * 0.24;
  for (let row = 0; row < 3; row++) for (let i = 0; i < n - row * 4; i++) {
    const u = (i + 0.5 + (r() - 0.5) * 0.5) / (n - row * 4), x = W * (0.1 + 0.8 * u), hump = Math.exp(-(((u - peak) / 0.27) ** 2)) + 0.45 * Math.exp(-(((u - peak - 0.34) / 0.12) ** 2));
    const R = (46 + 78 * hump) * (0.8 + r() * 0.4) * (1 - row * 0.1), top = (far ? 200 : 400) * hump;
    puffs.push([x, base - R * 0.72 - top * (row === 0 ? 0.62 : row === 1 ? 0.32 : 0) - r() * 16, R]);
  }
  const all = (grow: number, color: string) => { c.fillStyle = color; c.beginPath(); for (const [x, y, R] of puffs) { c.moveTo(x + R + grow, y); c.arc(x, y, R + grow, 0, 7); } c.fill(); };
  const lit = far ? "#dcf0f8" : "#ffffff", mid = far ? "#cde8f4" : "#e6f1fa", low = far ? "#b9dcee" : "#b9cdea", ink = far ? "rgba(120,178,206,.55)" : "#5d8fb8";
  // the foot is flat but soft: shallow bellies of uneven width
  const foot: [number, number, number][] = []; for (let x = -40; x < W + 40;) { const w = 60 + r() * 130; foot.push([x, x + w, 10 + w * 0.13 + r() * 8]); x += w; }
  const clip = (d: number) => { c.beginPath(); c.moveTo(-60, 0); c.lineTo(-60, base - 34); for (const [a, b, h] of foot) c.quadraticCurveTo((a + b) / 2, base - 34 + h * 1.1 + d * 2, b, base - 34 + d); c.lineTo(W + 60, 0); c.closePath(); c.clip(); };
  c.save(); clip(far ? 1.5 : 3); all(far ? 2.5 : 4.5, ink); c.restore();
  c.save(); clip(0); all(0, low);
  for (const [x, y, R] of puffs) {
    c.save(); c.beginPath(); c.arc(x, y, R, 0, 7); c.clip();
    c.fillStyle = low; c.fillRect(x - R, y - R, 2 * R, 2 * R);
    c.fillStyle = mid; c.beginPath(); c.arc(x - R * 0.12, y - R * 0.2, R * 0.98, 0, 7); c.fill();
    c.fillStyle = lit; c.beginPath(); c.arc(x - R * 0.22, y - R * 0.36, R * 0.9, 0, 7); c.fill(); c.restore();
    // a broken contour where one head stands before the next
    if (!far) { const a = Math.PI * (1.08 + r() * 0.3), l = 0.5 + r() * 0.9; c.strokeStyle = "rgba(93,143,184,.75)"; c.lineCap = "round"; c.lineWidth = 3.4; c.beginPath(); c.arc(x, y, R - 1, a, a + l); c.stroke(); }
  }
  // the foot: long flat strokes of shade
  const g = c.createLinearGradient(0, base - 150, 0, base); g.addColorStop(0, "rgba(168,190,228,0)"); g.addColorStop(1, far ? "rgba(170,212,234,.8)" : "rgba(158,182,224,.9)");
  c.globalCompositeOperation = "source-atop"; c.fillStyle = g; c.fillRect(0, base - 150, W, 150);
  if (!far) for (let i = 0; i < 16; i++) { c.fillStyle = r() > 0.5 ? "rgba(140,166,214,.35)" : "rgba(214,228,246,.5)"; c.beginPath(); c.ellipse(W * (0.12 + r() * 0.76), base - 8 - r() * 90, 60 + r() * 120, 5 + r() * 9, 0, 0, 7); c.fill(); }
  c.restore();
});

/** [az, el of its foot, width in degrees, which painting, turned round] */
const BIG: [number, number, number, number, boolean][] = [
  [-27, 8.6, 25, 0, false], [22, 8.8, 27, 1, false], [-3, 14.5, 22, 2, true], [-62, 9.5, 30, 1, true], [55, 11, 30, 0, true],
  [79, 15.5, 26, 2, false], [105, 15.5, 24, 1, false], [135, 10, 36, 0, false], [180, 10, 36, 1, true], [225, 10, 36, 2, false], [268, 11, 34, 0, true],
];
/** Low and pale, between the hills and the big ones. */
const SMALL: [number, number, number, number, boolean][] = [
  [-46, 0.55, 10, 0, false], [-33, 0.5, 7, 1, false], [-17.5, 0.5, 8, 0, true], [-6.5, 0.45, 5.5, 1, true], [7, 0.5, 8.5, 0, false], [17, 0.45, 6, 1, false], [29, 0.55, 9, 0, true], [43, 0.6, 9, 1, false], [60, 0.6, 9, 0, false],
];
const clouds = () => {
  const g = new THREE.Group(), big = [0, 1, 2].map((i) => cloudTex([417, 9281, 55117][i]!, false)), far = [0, 1].map((i) => cloudTex([733, 6029][i]!, true)), all: { m: THREE.Mesh; az: number; v: number }[] = [];
  const add = ([az, el, w, k, flip]: (typeof BIG)[number], tex: THREE.Texture[], v: number) => {
    const D = 1525, q = new THREE.PlaneGeometry(2 * D * Math.tan((w / 2) * DEG), D * Math.tan((w / 2) * DEG)), h = D * Math.tan((w / 2) * DEG);
    // its foot is painted 110 of 700 above the bottom edge
    q.translate(0, D * Math.sin(el * DEG) + h / 2 - (h * 110) / 700, -D * Math.cos(el * DEG)); if (flip) q.scale(-1, 1, 1);
    const m = new THREE.Mesh(q, new THREE.MeshBasicMaterial({ map: tex[k], transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    m.userData = { ink: false }; m.renderOrder = -0.5; follow(m); g.add(m); all.push({ m, az, v });
  };
  SMALL.forEach((c) => add(c, far, 0.012)); BIG.forEach((c) => add(c, big, 0.045));
  /** they slide slowly along the walk; at film time 60 they stand where the table says */
  const set = (t: number) => all.forEach(({ m, az, v }) => { m.rotation.y = -(az + (t - 60) * v) * DEG; });
  return { group: g, set };
};

/** Two soft rows of hills round the horizon, paler the farther; never inked, their tops 1 to 2.6 degrees up. */
const hills = () => ([[1480, 1.7, 0.75, "#a5d6c4", 3], [1440, 0.95, 0.6, "#8ccb9c", 8]] as [number, number, number, string, number][]).map(([R, base, amp, c, seed]) => {
  const P: number[] = [], X: number[] = [], n = 480;
  for (let i = 0; i <= n; i++) { const a = (i / n) * 6.28318, el = base + amp * (0.6 * Math.sin(a * 9 + seed) + 0.4 * Math.sin(a * 17 + seed * 2)); for (const e of [-3, el]) P.push(Math.cos(a) * R, Math.tan(e * DEG) * R, Math.sin(a) * R); if (i < n) X.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setIndex(X);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide, depthWrite: false })); m.name = "hills"; m.userData = { ink: false }; m.renderOrder = -0.4; follow(m); return m;
});

export const sky = () => {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1550, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, vertexShader: "varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}", fragmentShader: `varying vec3 w;
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
void main(){
  vec3 d=normalize(w);float az=atan(d.x,-d.z)*57.3,el=asin(d.y)*57.3;
  // painted steps: broad washes laid over each other, their edges a little wavy and soft
  float e=el+(n2(vec2(az*.09,el*.5))-.5)*1.1+(n2(vec2(az*.35,el*1.7))-.5)*.35;
  vec3 c=${lin("#8fd0ea")};
  c=mix(c,${lin("#74c1e4")},smoothstep(1.5,2.1,e));c=mix(c,${lin("#5cb1dd")},smoothstep(3.4,4.3,e));c=mix(c,${lin("#4ba5da")},smoothstep(7.2,8.6,e));
  c=mix(c,${lin("#3f98d6")},smoothstep(13.,15.,e));c=mix(c,${lin("#3388cc")},smoothstep(24.,28.,e));c=mix(c,${lin("#2a76bd")},smoothstep(42.,50.,e));
  gl_FragColor=vec4(c,1.);}` }));
  m.name = "sky"; m.userData = { ink: false }; m.renderOrder = -1; follow(m);
  const g = new THREE.Group(), cl = clouds(); g.add(m, cl.group, ...hills());
  return { group: g, set: cl.set };
};
