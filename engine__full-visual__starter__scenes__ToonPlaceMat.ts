// The garden's one material: the kit's paint (ToonYardKit) plus lawn, flagstones, fence boards and roof tiles, painted from their own
// coordinates so they stay sharp close up, plus haze in two flat steps far away. Every baked part of the place uses it.
// @ts-ignore three ships no types here
import * as THREE from "three";
import { ramp } from "./ToonCore";
import { paintMat } from "./ToonYardKit";

/** A hex colour as linear GLSL, so shader constants match vertex colours. */
export const lin = (hex: string) => { const c = new THREE.Color(hex); return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; };
/** The place's own paint kinds (the kit's are below 20). */
export const PK = { ground: 20, concrete: 21, fence: 22, sand: 23, fur: 24, tiles: 26, stripes: 28 } as const;
/** The far air of a clear day: a pale azure, a step paler than the sky at the horizon. */
export const HAZE = "#9ccfe6";

/** The way a gust runs over the ground (x, z): from the fence towards the camera. */
export const GUST_DIR = { x: "-.70", y: ".714" };
/** Shared by every material of the place: the gust (x, z, half width, strength). Set by Place each frame. */
export const wave = { uGust: { value: new THREE.Vector4(0, 0, 12, 0) } };

const PLACE = `
varying vec3 vW;
/** a gust crossing the garden: 0..1 at a place on the ground, a wavy band square to the way it runs */
uniform vec4 uGust;
float gustAt(vec2 p){float d=dot(p-uGust.xy,vec2(${GUST_DIR.x},${GUST_DIR.y}))+(n2(p*.07)-.5)*9.;return uGust.w*exp(-d*d/(uGust.z*uGust.z));}
/** mown grass: wide light and dark bands, loose brush patches, short strokes that fade out before they could shimmer */
vec3 pTurf(vec3 c,vec2 p){
  float w=fwidth(p.x)+fwidth(p.y);vec2 q=mat2(.94,-.34,.34,.94)*p;
  float u=q.x/8.4+(n2(q*vec2(.5,.16))-.5)*.14+(n2(q*vec2(2.6,.8))-.5)*.05*(1.-smoothstep(.1,.4,w)),t=abs(fract(u*.5)-.5)*2.,fw=fwidth(u)*1.2+.05;
  vec3 hi=${lin("#96d350")},lo=${lin("#69b340")};c=mix(lo,hi,smoothstep(.5-fw,.5+fw,t));
  float b=fb(vec2(q.x*.07+q.y*.02,q.y*.13)+4.);c=mix(c,c*vec3(.72,.86,.8),smoothstep(.55,.62,b)*.7);c=mix(c,c*vec3(1.22,1.1,.9),smoothstep(.41,.34,b)*.65);
  float m=fb(p*vec2(.3,.7)+20.);c*=1.-.11*smoothstep(.56,.61,m)+.08*smoothstep(.4,.35,m);
  for(int k=0;k<2;k++){vec2 g=(p+float(k)*vec2(3.7,1.9))*vec2(3.1,1.25)*(k==0?1.:.55);vec2 gi=floor(g),gf=fract(g)-.5;float gh=h2(gi+float(k)*9.),aa=w*(k==0?3.:1.7);
    float bl=(1.-smoothstep(.04,.09+aa,abs(gf.x+(gh-.5)*.5+gf.y*(gh-.5)*.8+gf.y*gf.y*.5)))*smoothstep(.45,.12,abs(gf.y))*step(.46,gh)*(1.-smoothstep(.12,.42,aa));c*=1.-bl*(gh>.76?-.2:.24);}
  // the gust: a silver-green sheen with a darker back
  float s=gustAt(p),r=n2(vec2(dot(p,vec2(.7,.72))*.5,dot(p,vec2(-.7,.72))*.12));return mix(c,mix(${lin("#4f9c3c")},${lin("#d3f08a")},smoothstep(.3,.6,r)),s*.62);}
/** flagstones, each its own warm tone, rounded by a thousand feet, grass in the joints; the path's edge is the stones' own outline */
vec3 pStones(vec3 turf,vec2 p){
  vec2 S=vec2(5.1,4.3),q=p/S,i0=floor(q),ci=i0,cr=vec2(0.);float d1=9.;
  for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){vec2 n=i0+vec2(float(i),float(j)),r=n+.5+(vec2(h2(n+3.),h2(n+17.))-.5)*.66-q;float d=dot(r,r);if(d<d1){d1=d;ci=n;cr=r;}}
  float sum=0.;for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){if(i==0&&j==0)continue;vec2 n=ci+vec2(float(i),float(j)),r=n+.5+(vec2(h2(n+3.),h2(n+17.))-.5)*.66-q;vec2 a=(r-cr)*S;sum+=exp(-4.2*dot(.5*(cr+r)*S,a/length(a)));}
  float h=h2(ci*1.3+5.),h3=h2(ci+41.),aa=fwidth(p.x)+fwidth(p.y),far=smoothstep(.2,.9,aa),cz=p.y+cr.y*S.y;
  float e=-log(sum)/4.2+(n2(p*1.7)-.5)*.14+(n2(p*6.)-.5)*.03*(1.-far);
  float side=max(-8.6-cz,cz-10.4)+(h3-.5)*1.6;if(side>0.)return turf;
  vec3 a1=${lin("#e9c48e")},a2=${lin("#d98a5c")},a3=${lin("#f2d9a8")},a4=${lin("#c8744c")},a5=${lin("#e3a877")};
  vec3 c=h<.3?a1:h<.5?a2:h<.68?a3:h<.8?a4:a5;c*=.95+.1*h3;
  float bl=fb(p*vec2(.34,.5)+h*31.);c*=1.+.07*smoothstep(.52,.56,bl)-.07*smoothstep(.44,.4,bl);
  // a few long soft strokes along each stone's own grain, a chip or two
  float an=h3*3.14;vec2 g=mat2(cos(an),sin(an),-sin(an),cos(an))*p;float st=n2(g*vec2(.5,4.2)+h*50.),fine=1.-smoothstep(.05,.2,aa);c*=1.+(.07*smoothstep(.66,.74,st)-.08*smoothstep(.3,.23,st))*fine;
  c*=1.-.16*smoothstep(.84,.88,n2(p*4.3+9.))*fine;
  // the lit edge towards the sun, the shaded one away from it
  vec2 o=normalize(-cr*S+.001);float lit=dot(o,vec2(-.8,.6)),ed=1.-smoothstep(.34,.42+aa*.5,e);c*=1.+ed*(1.-far)*(lit>.15?.13:lit<-.25?-.2:-.03);
  float j=1.-smoothstep(.17-aa*.4,.2+aa*.4,e),ln=(1.-smoothstep(.05,.075+aa*.35,abs(e-.2)))*(1.-far*.75);
  vec3 green=mix(${lin("#4d8f35")},${lin("#7fbf45")},smoothstep(.35,.6,n2(p*2.3)));green=mix(green,green*.72,smoothstep(.05,.17,e)*.8);
  c=mix(c,green,j*(1.-far*.45));return mix(c,${lin("#5b3a22")},ln*.72);}
vec3 pGround(vec3 c,vec2 p){
  c=pTurf(c,p);
  // shade in the grass where the mower cannot go: at the fence's foot
  c*=1.-.3*smoothstep(-40.6,-43.4,p.y+(n2(p*vec2(.5,1.))-.5)*1.6);
  if(p.y>-15.&&p.y<17.)c=pStones(c,p);
  return c;}
/** the fence: upright boards painted on one flat face (a painted gap cannot flicker), each its own brown; nails on the rails' lines */
vec3 pFence(vec3 c,vec3 w){
  float x=w.x/1.62,i=floor(x),f=fract(x),aa=fwidth(x),far=smoothstep(.12,.6,aa),h=h1(i+3.),k=h1(i*1.7+11.);
  c*=mix(1.,.9+.2*h,1.-far);c=mix(c,c*vec3(1.08,.93,.86),step(.7,k)*(1.-far));
  float gy=fwidth(w.y),v=(f-.5)*1.62+(n2(vec2(w.y*.16+i*7.,i*3.))-.5)*.7,gr=n2(vec2(v*7.+i*13.,w.y*.22)),fi=1.-smoothstep(.04,.16,aa);
  c*=1.+(.09*smoothstep(.6,.7,gr)-.13*smoothstep(.36,.27,gr))*fi;
  vec2 kc=vec2(.5+(h-.5)*.4,3.+k*9.);float kd=length(vec2((f-kc.x)*1.62,(w.y-kc.y)*.55));c=mix(c,c*.6,(1.-smoothstep(.1,.15+aa,kd))*step(.62,h)*(1.-far));c=mix(c,c*.8,(1.-smoothstep(.03,.05+aa,abs(kd-.24)))*step(.62,h)*(1.-far));
  float e=min(f,1.-f);c*=1.+.1*(1.-smoothstep(.05,.09+aa,f))*(1.-far);c=mix(c,${lin("#2a1710")},(1.-smoothstep(.028,.034+aa,e))*mix(.92,.25,far));
  c=mix(c,c*vec3(.72,.78,.62),smoothstep(3.4,.2,w.y+(n2(vec2(w.x*.6,2.))-.5)*2.)*.75);return c;}
/** round clay tiles in rows, for roofs: x along the eave, y up the slope */
vec3 pTiles(vec3 c,vec3 p){float x=p.x/1.7,y=p.y/2.3,ax=fwidth(x),ay=fwidth(y),r=floor(y),f=fract(x+mod(r,2.)*.5)-.5,far=smoothstep(.2,.7,max(ax,ay)),h=h2(vec2(floor(x+mod(r,2.)*.5),r));
  c*=mix(1.,.88+.24*h,1.-far);c*=1.+(.16*cos(f*6.28)-.02)*(1.-far);float g=fract(y);return c*(1.-.42*(1.-smoothstep(.06,.14+ay,g))*(1.-far*.8));}
vec3 pConcrete(vec3 c,vec3 w,float nz){
  vec2 q=vec2(w.x+w.z*.63,w.y+w.z*.41);float aa=fwidth(q.x)+fwidth(q.y);
  float b=fb(q*vec2(.22,.5));c*=1.+.1*smoothstep(.5,.6,b)-.1*smoothstep(.44,.36,b);
  c*=1.-.22*smoothstep(.8,.87,n2(q*6.))*(1.-smoothstep(.08,.25,aa));c*=1.+.16*smoothstep(.82,.9,n2(q*4.3+5.))*(1.-smoothstep(.1,.3,aa));
  float st=smoothstep(.56,.72,n2(vec2(q.x*1.3,q.y*.09)))*smoothstep(.3,.7,n2(vec2(q.x*.3,3.)));c*=1.-.18*st*step(abs(nz),.99)*smoothstep(.2,2.5,w.y);
  return c;}
vec3 pSand(vec3 c,vec2 p){
  float aa=fwidth(p.x)+fwidth(p.y),fade=1.-smoothstep(.08,.3,aa);c*=1.+.2*(fb(p*.3)-.5);
  c*=1.+.09*sin(p.x*1.7+p.y*2.9+n2(p*.5)*5.)*smoothstep(.45,.7,n2(p*.2+6.));
  c*=1.-.18*smoothstep(.76,.84,n2(p*7.))*fade;c*=1.+.12*smoothstep(.78,.86,n2(p*5.3+4.))*fade;
  vec2 g=p*vec2(.55,.8),gi=floor(g),gf=fract(g)-.5;float a=h2(gi+2.)*6.28;vec2 r=mat2(cos(a),sin(a),-sin(a),cos(a))*gf;
  float fp=1.-smoothstep(.8,1.,length(r/vec2(.3,.17)));float rim=1.-smoothstep(.0,.35,abs(length(r/vec2(.3,.17))-1.1));
  float on=step(.6,h2(gi+9.));c*=1.-.15*fp*on;c*=1.+.16*rim*on*step(r.y,0.);return c;}
vec3 pFur(vec3 c,vec3 p){
  float aa=fwidth(p.x)+fwidth(p.y),fade=1.-smoothstep(.04,.14,aa);
  vec2 q=vec2(p.x+p.z*.7,p.y+p.z*.3);
  float a=(n2(q*.9)-.5)*1.5+.25;vec2 r=mat2(cos(a),sin(a),-sin(a),cos(a))*q;float s=n2(r*vec2(17.,6.5)),s2=n2(r*vec2(30.,11.)+9.);
  c*=1.+(.09*smoothstep(.66,.74,s)-.1*smoothstep(.31,.24,s)-.09*smoothstep(.74,.8,s2))*fade;c*=1.+.08*(fb(q*1.3)-.5);return c;}
/** bed-ticking stripes along x, for awnings and cloth */
vec3 pStripes(vec3 c,vec3 p){float x=p.x/2.4,w=fwidth(x),f=abs(fract(x)-.5);return mix(c,${lin("#fff3da")},smoothstep(.25-w,.25+w,f))*(1.+.1*(fb(p.xz*.6)-.5));}
vec3 placePaint(vec3 c,vec3 nr){
  int k=int(vK+.5);
  if(k==20)return pGround(c,vG.xz);
  if(k==21)return pConcrete(c,vW,inverseTransformDirection(nr,viewMatrix).y);
  if(k==22)return pFence(c,vG);
  if(k==23)return pSand(c,vW.xz);
  if(k==24)return pFur(c,vG);
  if(k==26)return pTiles(c,vG);
  if(k==28)return pStripes(c,vG);
  return paint(c,nr);}
`;

const AIR = `#include <dithering_fragment>
{float hd=length(vW-cameraPosition);gl_FragColor.rgb=mix(gl_FragColor.rgb,${lin(HAZE)},.2*smoothstep(190.,240.,hd)+.3*smoothstep(480.,600.,hd));}`;
export const placeMat = (() => {
  const m = new THREE.MeshToonMaterial({ gradientMap: ramp, vertexColors: true });
  m.onBeforeCompile = (s: { vertexShader: string; fragmentShader: string }, r: unknown) => {
    paintMat.onBeforeCompile(s as never, r as never); Object.assign((s as never as { uniforms: object }).uniforms, wave);
    s.vertexShader = "varying vec3 vW;\n" + s.vertexShader.replace("#include <project_vertex>", `#include <project_vertex>
{vec4 wp=vec4(transformed,1.);
#ifdef USE_INSTANCING
wp=instanceMatrix*wp;
#endif
vW=(modelMatrix*wp).xyz;}`);
    s.fragmentShader = s.fragmentShader
      .replace("diffuseColor.rgb=paint(diffuseColor.rgb,normalize(vNormal));", "diffuseColor.rgb=placePaint(diffuseColor.rgb,normalize(vNormal));")
      .replace("void main() {", PLACE + "\nvoid main() {")
      .replace("#include <dithering_fragment>", AIR);
  };
  return m;
})();

/** Thin leaves and grass blades: both faces drawn, all lit from above (their normals are upright), so a lawn never sparkles. */
export const bladeMat = (() => {
  const m = new THREE.MeshToonMaterial({ gradientMap: ramp, vertexColors: true, side: THREE.DoubleSide });
  m.onBeforeCompile = (s: { vertexShader: string; fragmentShader: string }) => {
    s.vertexShader = "varying vec3 vW;\n" + s.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\n{vec4 wp=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwp=instanceMatrix*wp;\n#endif\nvW=(modelMatrix*wp).xyz;}");
    s.fragmentShader = "varying vec3 vW;\n" + s.fragmentShader.replace("#include <normal_fragment_begin>", "vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;").replace("#include <dithering_fragment>", AIR);
  };
  return m;
})();

/** bake() gives a mesh the kit's material; the place's meshes take this one instead. */
export const dress = <T extends THREE.Object3D>(m: T): T => { (m as unknown as { material: unknown }).material = placeMat; return m; };
/** Many copies of one baked mesh. */
export const many = (base: THREE.Mesh, mats: THREE.Matrix4[], name: string, cast = true) => {
  const im = new THREE.InstancedMesh(base.geometry, placeMat, mats.length);
  mats.forEach((m, i) => im.setMatrixAt(i, m));
  im.name = name; im.castShadow = cast; im.receiveShadow = true; im.userData = { ink: true, merged: true }; im.computeBoundingSphere();
  return im;
};
export const M4 = (x: number, y: number, z: number, ry = 0, s = 1, rx = 0, rz = 0) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, "YXZ")), new THREE.Vector3(s, s, s));
