// The 2.5D look: toon materials, small shape tools, and the ink finish, with lines found from shape, not drawn per object.
// 1 unit = 10 cm. Everything is a pure function of its inputs, so any frame renders alone.
// @ts-ignore three ships no types here
import * as THREE from "three";

export const INK = "#1d1712";
export const PAL = {
  table: "#b0785a", tableDark: "#93604a", ply: "#e9b878", plyEdge: "#cf9350", grass: "#86a857", grassDark: "#6c9147",
  brick: "#bd7457", plaster: "#86aca0", plasterB: "#6f978c", terra: "#c8693f", leaf: "#4f8446", leafLight: "#6da455", marigold: "#f5a11f",
  pink: "#e8608f", chair: "#3f86b5", steel: "#aeb6bd", gun: "#59636e", gunDark: "#3b434c", brass: "#e8b53c",
  orange: "#f4742c", cream: "#f7f0de", battery: "#2f8f83", pcb: "#2f7d52", copper: "#d9814a", magN: "#d9483b", magS: "#3d6fc4", sky: "#a9d4e6",
};
export const rng = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
export const ramp = (() => {
  const t = new THREE.DataTexture(new Uint8Array([96, 104, 132, 172, 212, 238, 252, 255].flatMap((v) => [v, v, v, 255])), 8, 1);
  t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
})();
export const canvasTex = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, rx = 1, ry = 1) => {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h; draw(cv.getContext("2d")!);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 16; return t;
};
export const shade = (hex: string, k: number) => { const c = new THREE.Color(hex); const h = { h: 0, s: 0, l: 0 }; c.getHSL(h); c.setHSL(h.h, h.s, Math.min(1, Math.max(0, h.l * k))); return "#" + c.getHexString(); };

/** Painted wood: broad soft tone bands, then loose grain lines that bend round a knot. */
export const woodTex = (base: string, seed: number, lines = 34, w = 1024, h = 160, wav = 7) => canvasTex(w, h, (c) => {
  const r = rng(seed); c.fillStyle = base; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) { c.globalAlpha = 0.12; c.fillStyle = shade(base, r() > 0.5 ? 1.14 : 0.84); c.beginPath(); c.ellipse(r() * w, r() * h, 120 + r() * 260, 5 + r() * 16, (r() - 0.5) * 0.06, 0, 7); c.fill(); }
  const kx = r() * w, ky = h * (0.25 + r() * 0.5);
  for (let i = 0; i < lines; i++) {
    const y0 = (i + r()) * h / lines, p = r() * 6, a = r(); c.globalAlpha = 0.2 + r() * 0.42; c.strokeStyle = shade(base, 0.5); c.lineWidth = 0.9 + r() * 1.9; c.beginPath();
    const s = r() * w * 0.4, e = w * (0.6 + r() * 0.4);
    for (let x = s; x < e; x += 8) { const d = Math.exp(-(((x - kx) / 60) ** 2)) * Math.sign(y0 - ky) * 15 * Math.exp(-Math.abs(y0 - ky) / 26); const y = y0 + Math.sin(x / 90 + p) * wav * 0.5 + Math.sin(x / 31 + a * 9) * wav * 0.14 + d; x === s ? c.moveTo(x, y) : c.lineTo(x, y); }
    c.stroke();
  }
  c.globalAlpha = 1;
});
export const toon = (color: string, o: THREE.MeshToonMaterialParameters = {}) => new THREE.MeshToonMaterial({ color, gradientMap: ramp, ...o });
let ID = 1;
export const newId = () => ID++;
export const mesh = (g: THREE.BufferGeometry, m: THREE.Material, o: { ink?: boolean; cast?: boolean; id?: number } = {}) => {
  const k = new THREE.Mesh(g, m); k.castShadow = o.cast ?? true; k.receiveShadow = true; k.userData.id = o.id ?? ID++; k.userData.ink = o.ink ?? true; return k;
};
export const box = (w: number, h: number, d: number, m: THREE.Material | string, x = 0, y = 0, z = 0) => { const k = mesh(new THREE.BoxGeometry(w, h, d), typeof m === "string" ? toon(m) : m); k.position.set(x, y, z); return k; };
export const cyl = (r1: number, r2: number, h: number, m: THREE.Material | string, x = 0, y = 0, z = 0, seg = 48) => { const k = mesh(new THREE.CylinderGeometry(r1, r2, h, seg), typeof m === "string" ? toon(m) : m); k.position.set(x, y, z); return k; };
export const grp = (...c: THREE.Object3D[]) => { const g = new THREE.Group(); g.add(...c); return g; };
export const tube = (p: number[][], r: number, m: string) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(q[0], q[1], q[2]))), 40, r, 8), toon(m));
export const round = (w: number, h: number, r: number) => { const s = new THREE.Shape(); const x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; };
export const rbox = (w: number, h: number, d: number, r: number, m: string, x = 0, y = 0, z = 0) => { const g = new THREE.ExtrudeGeometry(round(w, d, r), { depth: h, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 10 }); g.rotateX(-Math.PI / 2); const k = mesh(g, toon(m)); k.position.set(x, y, z); return k; };


// ---------- the ink finish ----------
// Every part has an ink id: mesh.userData.id, or a `pid` attribute per vertex when userData.merged is set. userData.ink = false leaves
// a mesh out of the shape pass; userData.soft = true keeps it there as a cover (nothing behind it shows through) without a line of its own.
export const inkId = (id: number) => (id * 0.61803) % 1;
const SHAPE_F = "flat varying float vI;varying vec3 n;varying float d;void main(){vec3 q=normalize(n);if(!gl_FrontFacing)q=-q;gl_FragColor=vec4(q.xy,vI,d);}";
const shapeMat = (merged: boolean, i = 0) => new THREE.ShaderMaterial({ side: merged ? THREE.FrontSide : THREE.DoubleSide, uniforms: { i: { value: i } }, vertexShader: `uniform float i;${merged ? "attribute float pid;" : ""}flat varying float vI;varying vec3 n;varying float d;void main(){vI=${merged ? "pid" : "i"};vec4 p=vec4(position,1.);vec3 m=normal;
#ifdef USE_INSTANCING
p=instanceMatrix*p;m=mat3(instanceMatrix)*m;
#endif
n=normalMatrix*m;p=modelViewMatrix*p;d=-p.z;gl_Position=projectionMatrix*p;}`, fragmentShader: SHAPE_F });
const idMat = new Map<number, THREE.ShaderMaterial>(); const mergedMat = shapeMat(true);
const idFor = (id: number, soft: boolean) => { const v = inkId(id) + (soft ? 2 : 0); let m = idMat.get(v); if (!m) { m = shapeMat(false, v); idMat.set(v, m); } return m; };
/** haze 0..1 pales what is farther than `from`..`to` (units). focus: how far away the picture is sharp; what lies behind it goes soft. */
export type InkFx = { haze?: number; from?: number; to?: number; focus?: number };
/** Draw one frame: colour, then shape (normal, part, depth), then ink where the shape breaks, then shade where things meet, blur and haze behind. */
export const makeInk = (w: number, h: number, ss = 2) => {
  const o = { samples: 4, type: THREE.HalfFloatType }; const col = new THREE.WebGLRenderTarget(w * ss, h * ss, o), sh = new THREE.WebGLRenderTarget(w * ss, h * ss, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  // Creases are measured as a true angle, so a line never pops in or out as the camera turns. Outlines are heavy, lines inside a thing are finer, and both thin out with distance. Depth is compared as 1 / distance, which is
  // straight across any flat plane, so a lawn or a wall seen at a low angle never turns black.
  const line = new THREE.WebGLRenderTarget(w * ss, h * ss, { format: THREE.RedFormat, depthBuffer: false });
  const quad = (uniforms: Record<string, { value: unknown }>, f: string) => new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, uniforms, vertexShader: "varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}", fragmentShader: "varying vec2 u;uniform vec2 px;" + f })), px = { value: new THREE.Vector2(1 / (w * ss), 1 / (h * ss)) };
  const eq = quad({ s: { value: sh.texture }, px, lw: { value: 1.25 * ss * (w / 1080) } }, `uniform sampler2D s;uniform float lw;
vec3 nz(vec4 a){return vec3(a.xy,sqrt(max(0.,1.-dot(a.xy,a.xy))));} float inv(float d){return d>0.?1./d:0.;}
float edge(vec2 p){vec4 a=texture2D(s,p);if(a.z>1.5)return 0.;float ia=inv(a.w),far=a.w>0.?clamp(1.-(a.w-16.)/70.,0.,1.):.25;float W=lw*mix(.5,1.,far),e=0.;
for(int k=0;k<4;k++){float t=float(k)*.7854;vec2 o=vec2(cos(t),sin(t))*px;vec4 b=texture2D(s,p+o*W),c=texture2D(s,p-o*W);float ib=inv(b.w),ic=inv(c.w);if(b.z>1.5&&ib>ia)ib=ia;if(c.z>1.5&&ic>ia)ic=ia;
e=max(e,smoothstep(.035,.06,abs(ib+ic-2.*ia)/max(ia,max(ib,ic))));
b=texture2D(s,p+o*W*.62);c=texture2D(s,p-o*W*.62);
float pb=step(.0005,abs(a.z-b.z))*step(b.z,1.5),pc=step(.0005,abs(a.z-c.z))*step(c.z,1.5);
e=max(e,max(pb,pc)*mix(.8,.92,far));if(a.w>0.){e=max(e,max(smoothstep(.48,.68,length(nz(a)-nz(b)))*step(b.z,1.5)*step(.001,b.w),smoothstep(.48,.68,length(nz(a)-nz(c)))*step(c.z,1.5)*step(.001,c.w))*.9);}}return e*mix(.6,1.,far);}
void main(){gl_FragColor=vec4(edge(u),0.,0.,1.);}`);
  // The lines come down to frame size through a tent filter, so they glide between pixels when the camera drifts.
  // Shade where surfaces come close to each other: small and strong at a contact, wide and faint in a hollow. A 4 x 4 pattern, smoothed away below.
  const dark = new THREE.WebGLRenderTarget(w, h, { format: THREE.RedFormat, depthBuffer: false }), pj = { value: new THREE.Vector2() };
  const aq = quad({ s: { value: sh.texture }, pj }, `uniform sampler2D s;uniform vec2 pj;
vec3 at(vec2 p,float d){return vec3((p*2.-1.)*pj,-1.)*d;}
float near(vec3 P,vec3 n,float R,float turn){float o=0.;for(int i=0;i<14;i++){float t=(float(i)+.5)/14.,a=float(i)*2.4+turn;vec2 p=u+vec2(cos(a),sin(a))*R*t/(2.*pj*-P.z);vec4 b=texture2D(s,p);if(b.w<=0.||b.z>1.5)continue;vec3 v=at(p,b.w)-P;float l=dot(v,v);o+=max(0.,dot(v,n)+P.z*.002)/(l+.02*R*R)*R*max(0.,1.-l/(R*R));}return o/14.;}
void main(){vec4 a=texture2D(s,u);if(a.w<=0.||a.z>1.5||a.w>120.){gl_FragColor=vec4(1.);return;}
vec3 n=vec3(a.xy,sqrt(max(0.,1.-dot(a.xy,a.xy)))),P=at(u,a.w);vec2 c=mod(floor(gl_FragCoord.xy),4.);float turn=(c.x+c.y*4.)*.3927;
gl_FragColor=vec4(clamp(1.-near(P,n,.45,turn)*.8-near(P,n,2.6,turn+1.)*.85,0.,1.));}`);
  // The lines come down to frame size through a tent filter, so they glide between pixels when the camera drifts.
  const q = quad({ c: { value: col.texture }, l: { value: line.texture }, s: { value: sh.texture }, o: { value: dark.texture }, hz: { value: new THREE.Vector3(0, 14, 40) }, focus: { value: 0 }, px, res: { value: new THREE.Vector2(w, h) } }, `uniform sampler2D c,l,s,o;uniform vec2 res;uniform vec3 hz;uniform float focus;
float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
float deep(vec2 p){float d=texture2D(s,p).a;return d>0.?d:2000.;}
float soft(float d){return focus>0.?clamp(80.*(d-focus)/(d*focus)*res.x/1080.-1.6,0.,11.):0.;}
void main(){vec3 k=vec3(0.);float e=0.,d=deep(u),b=soft(d);for(int i=0;i<2;i++)for(int j=0;j<2;j++){vec2 p=u+(vec2(float(i),float(j))-.5)*px;k+=texture2D(c,p).rgb*.25;e+=texture2D(l,u+(vec2(float(i),float(j))-.5)*1.5*px).r*.25;}
if(b>.3){vec3 sum=k;float n=1.;for(int i=0;i<40;i++){float a=float(i)*2.39996,r=sqrt((float(i)+.5)/40.)*b;vec2 p=u+vec2(cos(a),sin(a))*r/res;float g=step(r*.6,soft(deep(p))+.3);vec3 t=texture2D(c,p).rgb;sum+=t*(1.-texture2D(l,p).r*.45)*g;n+=g;}k=sum/n;e*=1.-smoothstep(.3,3.,b);}
float sh=0.,n=0.;for(int i=0;i<4;i++)for(int j=0;j<4;j++){vec2 p=u+(vec2(float(i),float(j))-1.5)/res;float g=step(abs(deep(p)-d),d*.04)+.001;sh+=texture2D(o,p).r*g;n+=g;}
k*=mix(vec3(.17,.13,.16),vec3(1.),sh/n);
if(hz.x>0.&&d<1900.){float h=smoothstep(hz.y,hz.z,d)*hz.x;e*=1.-h*.7;k=mix(k,vec3(.50,.66,.76),h*.5);}
vec2 g=u*res;k*=1.+(ns(g/9.)-.5)*.02;k=mix(k,k*vec3(.13,.10,.10)+.003,e*.92);float lu=dot(k,vec3(.3,.59,.11));k=mix(vec3(lu),k,.95)*.97;vec2 v=u-.5;k*=1.-dot(v,v)*.28;
k=mix(k*12.92,1.055*pow(max(k,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,k));k=clamp(k,0.,1.);k=mix(k,k*k*(3.-2.*k),.22);gl_FragColor=vec4(k,1.);}`);
  const es = new THREE.Scene(), as = new THREE.Scene(), qs = new THREE.Scene(); es.add(eq); as.add(aq); qs.add(q); const qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  return (r: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.Camera, fx: InkFx = {}) => {
    q.material.uniforms.hz.value.set(fx.haze ?? 0, fx.from ?? 14, fx.to ?? 40); q.material.uniforms.focus.value = fx.focus ?? 0; const { fov, aspect } = cam as THREE.PerspectiveCamera, tan = Math.tan((fov * Math.PI) / 360); pj.value.set(tan * aspect, tan);
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.setRenderTarget(col); r.render(scene, cam);
    const back: [THREE.Mesh, THREE.Material | THREE.Material[], boolean][] = [], bg = scene.background; scene.background = null;
    scene.traverseVisible((x: THREE.Object3D) => { const m = x as THREE.Mesh; if (!m.isMesh) return; back.push([m, m.material, m.visible]); if (m.userData.ink !== false) m.material = m.userData.merged ? mergedMat : idFor(m.userData.id ?? 0, !!m.userData.soft); }); for (const [m] of back) if (m.userData.ink === false) m.visible = false;
    const a = r.getClearAlpha(), cc = r.getClearColor(new THREE.Color()); r.setClearColor(0x000000, 0); r.shadowMap.enabled = false; r.setRenderTarget(sh); r.clear(); r.render(scene, cam); r.setClearColor(cc, a); r.shadowMap.enabled = true;
    for (const [m, mt, v] of back) { m.material = mt; m.visible = v; } scene.background = bg; r.setRenderTarget(line); r.render(es, qc); r.setRenderTarget(dark); r.render(as, qc); r.setRenderTarget(null); r.render(qs, qc);
  };
};
export const camera = (p: number[], t: number[], fov = 34) => { const c = new THREE.PerspectiveCamera(fov, 1080 / 1920, 0.1, 420); c.position.set(p[0], p[1], p[2]); c.lookAt(t[0], t[1], t[2]); return c; };
