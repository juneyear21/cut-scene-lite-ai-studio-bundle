// The yard's tools: one toon material that paints wood, stone, lawn, glass and bark from each part's own coordinates
// (so nothing goes soft in a close-up), eased boards, and bake(), which merges parts but keeps an ink id for each.
// @ts-ignore three ships no types here
import * as THREE from "three";
// @ts-ignore three ships no types here
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { ramp, newId, inkId } from "./ToonCore";

/** What the paint shader draws on a part. */
export const K = { plain: 0, wood: 1, painted: 2, patio: 3, lawn: 4, glass: 5, bark: 6, concrete: 7, leaf: 8, gloss: 9, shingle: 10, soil: 11, flat: 12, clay: 13 } as const;
/** Half size of the patio; the shader lays the stones, so it and the geometry share these. */
export const PATIO = { x: 17, z: 12.4 };

const PAINT = `
varying vec3 vG;flat varying float vS;flat varying float vK;
float h1(float n){return fract(sin(n*12.9898)*43758.5453);}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return n2(p)*.6+n2(p*2.1+7.3)*.28+n2(p*4.3+3.1)*.12;}
vec3 pWood(vec3 c,vec3 p,float s,float k){
  float o=s*97.;vec3 gn=normalize(cross(dFdx(p),dFdy(p)));float end=smoothstep(.75,.85,abs(gn.x));
  float w1=(n2(vec2(p.x*.11+o,o*3.1))-.5)*1.5,w2=(n2(vec2(p.x*.3+o,(p.z+p.y)*.7+o*2.))-.5)*.3;
  float r=length(vec2(p.y+.45+1.2*h1(o+1.)+w2*.6,p.z+(h1(o+2.)<.5?-1.:1.)*(.35+1.3*h1(o+5.))+w1*.55+w2));
  float cell=floor((p.x+o)/4.6),kh=h1(cell+o),knot=0.,kd=9.;
  if(kh>.94){vec2 kc=vec2((cell+.25+.5*h1(cell*3.+o))*4.6-o,(h1(cell*7.+o)-.5)*.8);vec2 d=vec2((p.x-kc.x)*.36,p.z-kc.y);kd=length(d)+(n2(p.xz*11.)-.5)*.02;knot=exp(-dot(d,d)*55.);}
  // growth rings cut along the plank: long lines that thicken and thin out, then finer fibre between them
  float v=r*10.5+knot*1.7,fw=fwidth(v),f=fract(v),ix=floor(v);
  float wd=.14+.26*n2(vec2(p.x*.3+ix*5.1,ix*2.3+o)),ln=smoothstep(.55-wd,.55,f)*(1.-smoothstep(.55,.55+max(wd*.45,fw),f));
  float st=smoothstep(.18,.8,n2(vec2(p.x*.24+ix*3.7,ix*1.9+o))),fade=1.-smoothstep(.3,.85,fw);
  float g=r*42.,fg=fwidth(g);float fib=smoothstep(.5,.85,n2(vec2(p.x*.55+o,g)))*(1.-smoothstep(.45,1.1,fg));
  float band=n2(vec2(p.x*.06+o,r*2.6+o))+.5*n2(vec2(p.x*.13+o,r*6.5+o))-.75;
  c*=1.+band*.3*k;
  vec3 dk=c*vec3(.55,.46,.42);
  c=mix(c,dk,(ln*(.08+.66*st)*fade+.12*(1.-fade))*k);c=mix(c,dk,fib*.42*k);
  c=mix(c,dk*.8,(1.-smoothstep(.02,.06,kd))*.6*k);c=mix(c,dk,exp(-kd*kd*110.)*.25*k);
  vec2 q=p.xz*vec2(.62,1.4)+o;vec2 ci=floor(q),cf=fract(q)-.5;float nh=h2(ci);
  if(nh>.8){float a=(nh-.9)*9.;vec2 d=cf-vec2(h1(nh*91.)-.5,h1(nh*37.)-.5)*.5;d=vec2(d.x+d.y*a*.3,d.y-d.x*a*.2);float nk=(1.-smoothstep(.008,.02+fwidth(q.y),abs(d.y)))*(1.-smoothstep(.04,.13,abs(d.x)));c=mix(c,nh>.91?c*1.3:dk,nk*.45*k*(1.-end));}
  c*=1.+.08*k*smoothstep(.5,.8,n2(p.xz*vec2(.16,1.1)+o*1.3))*(1.-end);
  return mix(c,c*vec3(.8,.75,.72),end*k);}
vec4 brick(vec2 p,vec2 sz){float row=floor(p.y/sz.y);float x=p.x/sz.x+mod(row,2.)*.5+h1(row)*.06;vec2 id=vec2(floor(x),row);vec2 f=vec2(fract(x),fract(p.y/sz.y));vec2 e=min(f,1.-f)*sz;return vec4(id,e);}
vec3 pPatio(vec3 c,vec2 p){
  vec2 H=vec2(${PATIO.x.toFixed(2)},${PATIO.z.toFixed(2)});vec2 d=H-abs(p);float edge=min(d.x,d.y);vec4 b;float bw=1.72;
  if(edge<bw){float t=d.x<d.y?p.y:p.x;float cl=floor(t/1.06);float ft=fract(t/1.06);b=vec4(cl+(d.x<d.y?40.:90.)*sign(d.x<d.y?p.x:p.y),-77.,min(ft,1.-ft)*1.06,min(edge,bw-edge));b.w=min(b.w,abs(d.x-d.y)*.7+.0);}
  else b=brick(p+vec2(.4,H.y-bw),vec2(3.9,(H.y-bw)*2./11.)),b.zw=vec2(b.z,min(b.w,edge-bw));
  float h=h2(b.xy+5.),e=min(b.z,b.w)+(n2(p*5.)-.5)*.045+(n2(p*17.)-.5)*.02;
  float corner=length(max(vec2(.34)-b.zw,0.));e-=step(.72,h2(b.xy*1.7+floor(p*.7)))*smoothstep(.2,.5,corner)*(.5+n2(p*7.))*.34;
  float aa=fwidth(p.x)+fwidth(p.y);float j=1.-smoothstep(.055-aa*.5,.075+aa*.5,e);float bev=1.-smoothstep(.1,.15+aa,e);
  vec3 t=h<.25?vec3(1.12,1.07,.99):h<.5?vec3(.9,.91,.92):h<.78?vec3(1.,.985,.95):vec3(.82,.82,.82);if(edge<bw)t*=vec3(.84,.8,.78);
  c*=t*(.95+.12*h1(h*71.));
  float bl=fb(p*vec2(.55,.9)+h*31.);c*=1.+.16*smoothstep(.5,.56,bl)-.13*smoothstep(.44,.38,bl);
  float sp=n2(p*13.+h*9.);c*=1.-.13*smoothstep(.8,.86,sp)*(1.-smoothstep(.02,.07,aa))+.08*smoothstep(.2,.14,sp)*(1.-smoothstep(.02,.07,aa));
  c*=1.-.13*bev;return mix(c,vec3(.135,.103,.072)*(.85+.4*n2(p*3.)),j*.92);}
vec3 pLawn(vec3 c,vec2 p){
  float a=.46;vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*p;float far=length(p);
  float u=q.x/6.6+(n2(q*vec2(.6,.25))-.5)*.12+(n2(q*vec2(3.,1.))-.5)*.05,t=abs(fract(u*.5)-.5)*2.;float s=smoothstep(.46,.54,t);
  c*=mix(.89,1.1,s);
  float b=fb(vec2(q.x*.09+q.y*.02,q.y*.2)+4.);c=mix(c,c*vec3(.7,.79,.72),smoothstep(.52,.64,b)*.75);c=mix(c,c*vec3(1.2,1.13,.95),smoothstep(.42,.3,b)*.6);
  float m=fb(p*vec2(.35,.9)+20.);c*=1.-.15*smoothstep(.55,.63,m)+.1*smoothstep(.4,.32,m);
  float w=fwidth(p.x)+fwidth(p.y);vec2 g=p*vec2(3.6,1.5);vec2 gi=floor(g),gf=fract(g)-.5;float gh=h2(gi);
  float bl=(1.-smoothstep(.03,.1+w,abs(gf.x+(gh-.5)*.5+gf.y*(gh-.5)*.7)))*smoothstep(.45,.1,abs(gf.y))*step(.5,gh)*(1.-smoothstep(.05,.22,w));c*=1.-bl*(gh>.78?-.16:.2);
  return c;}
vec3 pGlass(vec3 c,vec3 p,float s){float t=p.x+p.y*.55+s*40.;float f=fract(t*.19);c*=mix(.72,1.18,smoothstep(-6.,6.,p.y));
  c=mix(c,vec3(.52,.66,.72),(smoothstep(.2,.215,f)*(1.-smoothstep(.36,.375,f))*.4+smoothstep(.42,.43,f)*(1.-smoothstep(.47,.48,f))*.3)*(.6+.6*n2(p.xy*vec2(.8,.3)+s*9.)));return c;}
vec3 pBark(vec3 c,vec3 p){float a=atan(p.z,p.x)*7.;float r=abs(fract(a+n2(vec2(a*.8,p.y*.28))*2.2+n2(vec2(a*2.,p.y))*.35)-.5);float w=fwidth(p.y)*2.+.02;
  float st=n2(vec2(a*1.3,p.y*.4));c*=1.+.3*(fb(vec2(a*.5,p.y*.12))-.5);return mix(c,c*vec3(.5,.45,.44),(1.-smoothstep(.04,.1+w,r))*smoothstep(.3,.6,st)*.75);}
// How the surface stands up and down, in units: it catches the light, so clay, stone, bark and wood are not flat colours.
float bump(vec3 p){int k=int(vK+.5);vec2 q=vec2(p.x+p.z*.63,p.y+p.z*.41);float w=fwidth(q.x)+fwidth(q.y),f=1.-smoothstep(.02,.11,w);if(f<=0.)return 0.;
  if(k==13)return f*(fb(q*vec2(5.,8.))*.02+n2(vec2(p.y*19.,atan(p.z,p.x)*2.))*.009+n2(q*46.)*.003);
  if(k==7)return f*(fb(q*6.)*.03+n2(q*38.)*.005);
  if(k==6)return f*n2(vec2(atan(p.z,p.x)*9.,p.y*.7))*.09;
  if(k==1)return f*n2(vec2(p.x*.6,p.z*22.+p.y*22.))*.01;
  if(k==11)return f*fb(q*5.)*.07;
  return 0.;}
vec3 rough(vec3 n,vec3 v){float h=bump(vG);vec3 x=dFdx(v),y=dFdy(v),a=cross(y,n),b=cross(n,x);float t=dot(x,a);if(abs(t)<1e-12)return n;return normalize(abs(t)*n-sign(t)*(dFdx(h)*a+dFdy(h)*b));}
vec3 paint(vec3 c,vec3 nr){
  vec3 p=vG;int k=int(vK+.5);float s=fract(vS);
  if(k==1)return pWood(c,p,s,1.);
  if(k==2){c=pWood(c,p,s,.2);return c*(1.+.1*smoothstep(.55,.7,n2(p.xz*vec2(.3,1.)+s*50.)));}
  if(k==3)return pPatio(c,p.xz);
  if(k==12)return c;
  if(k==4)return pLawn(c,p.xz);
  if(k==5)return pGlass(c,p,s);
  if(k==6)return pBark(c,p);
  vec2 q=abs(p.x)>1e5?p.yz:vec2(p.x+p.z*.63,p.y+p.z*.41)+s*60.;
  if(k==13){float a=atan(p.z,p.x),w=1.-smoothstep(.03,.14,fwidth(q.x));c*=1.+.16*(fb(q*vec2(.8,1.1))-.5);c*=1.+.13*(n2(vec2(p.y*19.+s*7.,a*2.))-.5)*w;
    c=mix(c,c*vec3(.70,.62,.62),smoothstep(.56,.76,fb(q*vec2(.55,.7)+3.))*.55);float g=n2(q*31.);c*=1.-.2*smoothstep(.8,.9,g)*w;return mix(c,c*vec3(1.25,1.3,1.35),smoothstep(.17,.1,g)*w*.7);}
  if(k==7){float b=fb(q*vec2(.5,.8));c*=1.+.14*smoothstep(.5,.58,b)-.1*smoothstep(.42,.36,b);float sp=n2(q*9.);return c*(1.-.14*smoothstep(.82,.88,sp)*(1.-smoothstep(.04,.12,fwidth(q.x))));}
  if(k==8){float d=n2(q*vec2(2.6,3.4)),w=fwidth(q.x);c*=1.+(.13*smoothstep(.6,.66,d)-.15*smoothstep(.36,.3,d))*(1.-smoothstep(.1,.35,w));return c;}
  if(k==9){float h=dot(nr,normalize(vec3(-.42,.62,.66)));c*=1.+.12*(fb(q*vec2(.9,1.6))-.5);c*=1.-.16*smoothstep(.34,.3,nr.z);c=mix(c,vec3(.93,.96,1.),smoothstep(.975,.999,h)*.7+smoothstep(.7,1.,h)*.07);return mix(c,vec3(.50,.66,.80),pow(1.-clamp(nr.z,0.,1.),3.)*.35);}
  if(k==10){float x=p.x/1.5+s*9.;float f=fract(x),h=h1(floor(x)+s*31.),w=fwidth(x);c*=.82+.34*h;c*=1.+.2*(fb(p.xz*2.)-.5);return c*(1.-.5*(1.-smoothstep(.02,.04+w,min(f,1.-f))));}
  if(k==11){float b=n2(q*3.);return c*(1.+.25*smoothstep(.6,.7,b)-.25*smoothstep(.4,.3,b));}
  return c*(1.+.14*(fb(q*vec2(.28,.75))-.5)+.05*smoothstep(.56,.66,n2(q*vec2(.5,2.6))));}
`;
export const paintMat = (() => {
  const m = new THREE.MeshToonMaterial({ gradientMap: ramp, vertexColors: true });
  m.onBeforeCompile = (s: { vertexShader: string; fragmentShader: string }) => {
    s.vertexShader = "attribute vec3 gp;attribute float pid;attribute float kind;varying vec3 vG;flat varying float vS;flat varying float vK;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvG=gp;vS=pid;vK=kind;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\n" + PAINT).replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb=paint(diffuseColor.rgb,normalize(vNormal));").replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nnormal=rough(normal,-vViewPosition);");
  };
  return m;
})();

const H = Math.PI / 2;
type V = [number, number, number];
/** ax: where the grain runs. "x" / "y" = along that axis of a board whose thickness is z; "r" = raw coordinates. id: share an id to lose the line between two parts. soft: covers, but is never inked. gr: the grain's slant in the board's plane. */
export type PartOpt = { ax?: "x" | "y" | "r"; id?: number; soft?: boolean; gr?: number; s?: number | V; cast?: boolean };
const dummy = new THREE.MeshBasicMaterial();
export const part = (g: THREE.BufferGeometry, color: string, kind = 0, at: V = [0, 0, 0], rot: V = [0, 0, 0], o: PartOpt = {}) => {
  const m = new THREE.Mesh(g, dummy); m.position.set(...at); m.rotation.set(...rot); if (o.s) typeof o.s === "number" ? m.scale.setScalar(o.s) : m.scale.set(...o.s);
  m.userData = { c: color, k: kind, ax: o.ax ?? "r", id: o.id, soft: o.soft, gr: o.gr ?? 0 }; return m;
};
export const group = (parts: THREE.Object3D[], at: V = [0, 0, 0], rot: V = [0, 0, 0], s = 1) => { const g = new THREE.Group(); if (parts.length) g.add(...parts); g.position.set(...at); g.rotation.set(...rot); g.scale.setScalar(s); return g; };

/** Merge everything under `root` into one mesh: one draw call per pass, one ink id per part. */
export const bake = (root: THREE.Object3D, name: string, cast = true) => {
  root.updateMatrixWorld(true); const ms: THREE.Mesh[] = []; let nv = 0, ni = 0;
  root.traverse((x: THREE.Object3D) => { const m = x as THREE.Mesh; if (!m.isMesh) return; ms.push(m); nv += m.geometry.attributes.position.count; ni += m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count; });
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), G = new Float32Array(nv * 3), I = new Float32Array(nv), Q = new Float32Array(nv), X = new Uint32Array(ni);
  const v = new THREE.Vector3(), nm = new THREE.Matrix3(), col = new THREE.Color(); let a = 0, b = 0;
  for (const m of ms) {
    const g = m.geometry, p = g.attributes.position, n = g.attributes.normal, t = g.attributes.tint, w = g.attributes.rgb, u = m.userData, sc = m.scale, id = inkId(u.id ?? newId()) + (u.soft ? 2 : 0); nm.getNormalMatrix(m.matrixWorld); col.set(u.c); const cg = Math.cos(u.gr), sg = Math.sin(u.gr);
    for (let i = 0; i < p.count; i++) {
      const j = (a + i) * 3, x0 = p.getX(i) * sc.x, y0 = p.getY(i) * sc.y, x = x0 * cg + y0 * sg, y = y0 * cg - x0 * sg, z = p.getZ(i) * sc.z, k = t ? t.getX(i) : 1;
      v.set(p.getX(i), p.getY(i), p.getZ(i)).applyMatrix4(m.matrixWorld); P[j] = v.x; P[j + 1] = v.y; P[j + 2] = v.z;
      v.set(n.getX(i), n.getY(i), n.getZ(i)).applyMatrix3(nm).normalize(); N[j] = v.x; N[j + 1] = v.y; N[j + 2] = v.z;
      if (w) col.setRGB(w.getX(i), w.getY(i), w.getZ(i)); C[j] = col.r * k; C[j + 1] = col.g * k; C[j + 2] = col.b * k; G[j] = u.ax === "y" ? y : x; G[j + 1] = u.ax === "r" ? y : z; G[j + 2] = u.ax === "x" ? y : u.ax === "y" ? x : z; I[a + i] = id; Q[a + i] = u.k;
    }
    const c = g.index ? g.index.count : p.count, flip = m.matrixWorld.determinant() < 0;
    for (let i = 0; i < c; i++) { const q = flip ? i - (i % 3) + [0, 2, 1][i % 3] : i; X[b + i] = a + (g.index ? g.index.getX(q) : q); }
    a += p.count; b += c;
  }
  const g = new THREE.BufferGeometry(); const at = (k: string, d: Float32Array, n: number) => g.setAttribute(k, new THREE.BufferAttribute(d, n));
  at("position", P, 3); at("normal", N, 3); at("color", C, 3); at("gp", G, 3); at("pid", I, 1); at("kind", Q, 1); g.setIndex(new THREE.BufferAttribute(X, 1));
  const k = new THREE.Mesh(g, paintMat); k.name = name; k.castShadow = cast; k.receiveShadow = true; k.userData = { ink: true, merged: true }; return k;
};

/** A convex outline (anticlockwise, in x and y) given thickness in z, every edge eased by b; the flats keep flat normals. low: how light the sides stay at the back (-z). */
export const prism = (pts: number[][], th: number, b = 0.04, low = 0.8) => {
  const n = pts.length, P: number[] = [], N: number[] = [], T: number[] = [], X: number[] = [], h = th / 2; b = Math.min(b, h * 0.6);
  const E = pts.map((p, i) => { const q = pts[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return { d: [(q[0] - p[0]) / l, (q[1] - p[1]) / l], l }; });
  const add = (x: number, y: number, z: number, nx: number, ny: number, nz: number) => (P.push(x, y, z), N.push(nx, ny, nz), T.push(nz ? 1 : z > 0 ? 0.8 : low), P.length / 3 - 1);
  const ins = pts.map((p, i) => { const a = E[(i + n - 1) % n].d, c = E[i].d, na = [a[1], -a[0]], nc = [c[1], -c[0]], k = 1 + na[0] * nc[0] + na[1] * nc[1]; return [p[0] - (b * (na[0] + nc[0])) / k, p[1] - (b * (na[1] + nc[1])) / k]; });
  const F = ins.map((p) => add(p[0], p[1], h, 0, 0, 1)), B = ins.map((p) => add(p[0], p[1], -h, 0, 0, -1));
  for (let i = 1; i < n - 1; i++) X.push(F[0], F[i], F[i + 1], B[0], B[i + 1], B[i]);
  const S = pts.map((p, i) => { const { d, l } = E[i], q = pts[(i + 1) % n], k = Math.min(b, l * 0.3), z = h - b, x0 = p[0] + d[0] * k, y0 = p[1] + d[1] * k, x1 = q[0] - d[0] * k, y1 = q[1] - d[1] * k, f = (x: number, y: number, w: number) => add(x, y, w, d[1], -d[0], 0); return [f(x0, y0, z), f(x1, y1, z), f(x0, y0, -z), f(x1, y1, -z)]; });
  const quad = (a: number, c: number, d: number, e: number) => X.push(a, c, d, a, d, e);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, s = S[i], t = S[j]; quad(s[2], s[3], s[1], s[0]); quad(s[0], s[1], F[j], F[i]); quad(s[3], s[2], B[i], B[j]); quad(s[3], t[2], t[0], s[1]); X.push(s[1], t[0], F[j], t[2], s[3], B[j]); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("tint", new THREE.Float32BufferAttribute(T, 1)); g.setIndex(X); return g;
};
/** A board: length x, width y, thickness z. ta / tb slant the two ends (slope, in x per y). */
export const board = (l: number, w: number, t: number, b = 0.04, ta = 0, tb = 0, low = 0.8) => prism([[-l / 2 - (w / 2) * ta, -w / 2], [l / 2 - (w / 2) * tb, -w / 2], [l / 2 + (w / 2) * tb, w / 2], [-l / 2 + (w / 2) * ta, w / 2]], t, b, low);
export const creased = (g: THREE.BufferGeometry, a = 0.6): THREE.BufferGeometry => toCreasedNormals(g, a);
/** Turned shape from [radius, height] points in either order; its outside is found from the volume. dish = a single surface seen from above. */
export const lathe = (p: number[][], seg = 40, a = 0.6, dish = false) => { let v = 0; for (let i = 1; i < p.length; i++) v += (p[i][0] ** 2 + p[i - 1][0] ** 2) * (p[i][1] - p[i - 1][1]); const q = dish ? p[0][0] < p[p.length - 1][0] : v < 0; return creased(new THREE.LatheGeometry((q ? [...p].reverse() : p).map((e) => new THREE.Vector2(e[0], e[1])), seg), a); };
/** A turned shape whose outline is a smooth curve through the points. */
export const turned = (p: number[][], seg = 48, n = 60) => new THREE.LatheGeometry(new THREE.SplineCurve(p.map((q) => new THREE.Vector2(q[0], q[1]))).getPoints(n).map((q: THREE.Vector2) => new THREE.Vector2(Math.max(0, q.x), q.y)), seg);
export const rod = (p: number[][], r: number, seg = 24, side = 8) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(q[0], q[1], q[2]))), seg, r, side);
export const disc = (r: number, h: number, seg = 24) => new THREE.CylinderGeometry(r, r, h, seg);
/** Any outline, pushed up in y with a rounded edge. */
export const slab = (pts: number[][], h: number, b = 0.04, steps = 60, seg = 3) => {
  const s = new THREE.Shape(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], 0)), true).getPoints(steps).slice(0, -1).map((p: THREE.Vector3) => new THREE.Vector2(p.x, p.y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, h - 2 * b), bevelEnabled: true, bevelSize: b, bevelOffset: -b, bevelThickness: b, bevelSegments: seg }); g.rotateX(-Math.PI / 2); g.translate(0, b, 0); return creased(g, 0.7);
};
export const rect = (w: number, h: number, t: number, b = 0.03) => board(w, h, t, b);
/** Cross-head screw, countersunk, facing +y: worn steel, dark cross, a thin shade in the wood round it. */
const CROSS = (() => { const g = new THREE.PlaneGeometry(1, 0.21); g.rotateX(-H); return g; })(), HEAD = latheHead();
function latheHead() { return lathe([[0, 0.16], [0.6, 0.15], [0.92, 0.11], [1, 0.05], [1, 0]], 24, 1.2); }
export const screwHead = (r: number, at: V, rot: V = [0, 0, 0], turn = 0, color = "#969b99") => { const id = newId(), o = { id, s: [r, r, r] as V }; return group([group([part(HEAD, color, K.plain, [0, 0, 0], [0, 0, 0], o), ...[0, H].map((a, i) => part(CROSS, "#353433", K.plain, [0, r * (0.17 + i * 0.01), 0], [0, a, 0], { id, s: [r * 1.15, r, r * 1.15] }))], [0, 0, 0], [0, turn, 0])], at, rot); };
/** Round-head bolt on a washer, facing +z. */
export const bolt = (at: V, rot: V = [0, 0, 0], nut = false) => group([part(lathe([[0, 0.05], [0.24, 0.05], [0.26, 0.03], [0.26, 0]], 24), "#858b8b", K.gloss, [0, 0, 0], [Math.PI / 2, 0, 0]), part(nut ? new THREE.CylinderGeometry(0.16, 0.16, 0.12, 6) : lathe([[0, 0.14], [0.08, 0.13], [0.14, 0.09], [0.165, 0.03], [0.165, 0]], 20), "#969c9c", K.gloss, [0, 0, nut ? 0.1 : 0.045], [Math.PI / 2, 0, 0]), ...(nut ? [part(disc(0.075, 0.14, 12), "#8c9294", K.gloss, [0, 0, 0.2], [Math.PI / 2, 0, 0])] : [])], at, rot);
