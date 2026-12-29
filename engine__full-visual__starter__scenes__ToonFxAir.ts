// The brush for wind: round tapered strokes, a lighter core that runs along them, clean pointed ends. 1 unit = 10 cm.
// @ts-ignore three ships no types here
import * as THREE from "three";

export const UNSEEN = "#e9f6fb", UNSEEN_EDGE = "#7fa9bd", UNSEEN_LIGHT = "#ffffff", UNSEEN_DEEP = "#b9dbe8";
export type P3 = [number, number, number];
export type Prop<S> = { group: THREE.Group; set: (s: S) => void };
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const v3 = (p: P3) => new THREE.Vector3(p[0], p[1], p[2]);
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const frac = (x: number) => x - Math.floor(x);
export const mixN = (a: number, b: number, k: number) => a + (b - a) * k;

export const flat = (color: string, o: object = {}) => new THREE.MeshBasicMaterial({ color, ...o });
/** The lit body of a stroke. Attribute a = (place along it 0..1, its own number). t moves the light along it, rep = how many lights lie on it. */
export const airMat = (o: { rep?: number; body?: string; light?: string } = {}) => new THREE.ShaderMaterial({
  side: THREE.DoubleSide, uniforms: { t: { value: 0 }, rep: { value: o.rep ?? 1 }, b: { value: new THREE.Color(o.body ?? UNSEEN) }, h: { value: new THREE.Color(o.light ?? UNSEEN_LIGHT) }, l: { value: new THREE.Color(UNSEEN_DEEP) } },
  vertexShader: "attribute vec2 a;attribute vec3 tg;varying vec2 q;varying vec3 n,e,g;void main(){q=a;g=normalMatrix*tg;n=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);e=-p.xyz;gl_Position=projectionMatrix*p;}",
  fragmentShader: `varying vec2 q;varying vec3 n,e,g;uniform float t,rep;uniform vec3 b,h,l;void main(){vec3 N=normalize(n),E=normalize(e);if(dot(N,E)<0.)N=-N;
vec3 T=length(g)>.5?normalize(g):vec3(0.),A=E-T*dot(E,T),L=E+vec3(-.2,.27,0.);L-=T*dot(L,T); // both measured across the stroke, so it is lit the same from any side
float f=dot(N,A/max(.15,length(A))),c=dot(N,L/max(.15,length(L)));float run=.5+.5*sin(6.2832*(q.x*rep-t+q.y*.37));
float w=fwidth(c)+.004,at=mix(.972,.895,run*smoothstep(.02,.5,q.x));vec3 k=mix(l,b,smoothstep(.34-fwidth(f),.34+fwidth(f),f));
k=mix(k,h,smoothstep(at-w,at+w,c)*smoothstep(.0,.25,q.x)*.92);gl_FragColor=vec4(k,1.);}` });
/** Lets half of the sun through, so what cannot be seen throws a paler shadow than real things do. */
const FAINT = (() => { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); m.onBeforeCompile = (s: { fragmentShader: string }) => { s.fragmentShader = s.fragmentShader.replace("void main() {", "void main() {\nif(mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y),2.)<.5)discard;"); }; return m; })();
/** A mesh of air: covers, never takes an ink line of its own (its edge is its own shell). */
export const air = (g: THREE.BufferGeometry, m: THREE.Material, shadow = false) => { const k = new THREE.Mesh(g, m); k.userData = { soft: true, id: 0 }; k.castShadow = shadow; k.customDepthMaterial = FAINT; k.receiveShadow = false; k.frustumCulled = false; return k; };
export const swap = (m: THREE.Mesh, g: THREE.BufferGeometry) => { m.geometry.dispose(); m.geometry = g; };
/** Gives any solid the brush's attribute: at(x, y, z) = its place along the stroke. */
export const along = (g: THREE.BufferGeometry, at: (x: number, y: number, z: number) => number, seed = 0) => { const P = g.attributes.position, a = new Float32Array(P.count * 2); for (let i = 0; i < P.count; i++) { a[i * 2] = at(P.getX(i), P.getY(i), P.getZ(i)); a[i * 2 + 1] = seed; } g.setAttribute("a", new THREE.BufferAttribute(a, 2)); return g; };

export type Shape = (q: number) => number;
/** Thin tail, full front, a soft nose. */
export const TEAR: Shape = (q) => (q < 0.8 ? Math.sin((q / 0.8) * (Math.PI / 2)) ** 1.35 : Math.sqrt(Math.max(0, 1 - ((q - 0.8) / 0.2) ** 2)));
/** Thin at both ends. */
export const REED: Shape = (q) => Math.sin(Math.PI * clamp(q)) ** 0.7;
/** One thickness, its ends drawn to a point over `end` of its length. */
export const LINE = (end = 0.05): Shape => (q) => Math.sin((Math.PI / 2) * clamp(Math.min(q, 1 - q) / end)) ** 0.8;
export const EVEN: Shape = () => 1;

/** n strokes with S stations each. put() lays stroke i on path(d) from d0 to d1, radius r, edge e; call done(t) once after the last. */
export const strokes = (n: number, S = 26, o: { K?: number; rep?: number; body?: string; light?: string; shadow?: boolean } = {}) => {
  const K = o.K ?? 10, R = S + 1, mk = () => new Float32Array(n * R * K * 3), core = mk(), nor = mk(), hull = mk(), tan = mk(), a = new Float32Array(n * R * K * 2), idx: number[] = [];
  for (let i = 0; i < n; i++) for (let s = 0; s < R; s++) for (let k = 0; k < K; k++) { const v = (i * R + s) * K + k; a[v * 2] = s / S; a[v * 2 + 1] = i; if (s < S) { const w = (i * R + s) * K + ((k + 1) % K); idx.push(v, w, v + K, w, w + K, v + K); } }
  // stations stand closer at both ends, where the shape turns
  const qs = Array.from({ length: R }, (_, s) => { const x = s / S; return mixN(x, (1 - Math.cos(Math.PI * x)) / 2, 0.8); });
  const cos = Array.from({ length: K }, (_, k) => Math.cos((k / K) * 2 * Math.PI)), sin = Array.from({ length: K }, (_, k) => Math.sin((k / K) * 2 * Math.PI));
  const geo = (p: Float32Array) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); g.setAttribute("a", new THREE.BufferAttribute(a, 2)); g.setAttribute("tg", new THREE.BufferAttribute(tan, 3)); g.setIndex(idx); return g; };
  const mat = airMat(o), A = air(geo(core), mat, o.shadow ?? true), B = air(geo(hull), flat(UNSEEN_EDGE, { side: THREE.BackSide })), p = V(), p2 = V(), t = V(), u = V(), w = V(), size = R * K * 3;
  return {
    group: new THREE.Group().add(B, A), mat,
    hide: (i: number) => { core.fill(0, i * size, (i + 1) * size); hull.fill(0, i * size, (i + 1) * size); },
    put: (i: number, path: (d: number, o: THREE.Vector3) => THREE.Vector3, d0: number, d1: number, r: number, e = r * 0.5, side = V(0, 1, 0), shape: Shape = TEAR) => {
      const h = (d1 - d0) * 0.004; u.copy(side);
      for (let s = 0; s < R; s++) {
        const d = mixN(d0, d1, qs[s]!), end = s === 0 ? -1 : s === S ? 1 : 0; path(d - h, p2); path(d + h, t); t.sub(p2).normalize(); path(d, p);
        u.addScaledVector(t, -u.dot(t)); if (u.lengthSq() < 1e-6) u.set(1, 0, 0).addScaledVector(t, -t.x); u.normalize(); w.crossVectors(t, u); // the ring is carried along, so it never twists
        const f = r * shape(qs[s]!), he = end ? 0 : f + e;
        for (let k = 0; k < K; k++) {
          const c = cos[k]!, z = sin[k]!, v = (i * R + s) * K * 3 + k * 3;
          for (let j = 0; j < 3; j++) { const m = u.getComponent(j) * c + w.getComponent(j) * z, P = p.getComponent(j); nor[v + j] = m; tan[v + j] = t.getComponent(j); core[v + j] = P + m * f; hull[v + j] = P + m * he + t.getComponent(j) * end * e * 1.6; }
        }
      }
    },
    done: (time = 0) => { mat.uniforms.t.value = time; for (const g of [A.geometry, B.geometry]) g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = g.attributes.tg.needsUpdate = true; },
  };
};
export type Strokes = ReturnType<typeof strokes>;
