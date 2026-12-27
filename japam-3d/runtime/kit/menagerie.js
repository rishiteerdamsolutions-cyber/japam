// Brings the animals and birds to life: they walk, graze, look round, swim, strut, take off, land and soar.
// One draw call per kind. The joints are turned on the GPU (see `rig`), the behaviour is decided here.
import * as THREE from './three.js';
import { creature, ANIMALS, BIRDS } from './creatures.js';
import { canvasTex } from './materials.js';
import { Space } from './space.js';
import { pathX, pathY } from './path.js';
import { relight, lightKey } from './light.js';

const PI = Math.PI, TAU = PI * 2, V = THREE.Vector3, clamp = THREE.MathUtils.clamp, damp = THREE.MathUtils.damp;
const turn = (a, b, k) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return a + clamp(d, -k, k); };
const off = (a, b) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; }; // signed
const gap = (a, b) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return Math.abs(d); };

// act: stride phase, stride size, neck pitch, neck yaw | mood: seed, head pitch, fan or wing lift, unused | pose: body tilt, hip height, 0, spine curve | gait: sideways bend of the body, lift with each step, walk 0 to gallop 1, share of a step a foot is on the ground
const DUTY = 0.64; // share of a walking step that a foot spends on the ground
const RIG = `
attribute vec4 rigA; attribute vec4 rigB; attribute vec4 rigC; attribute vec4 act; attribute vec4 mood; attribute vec4 pose; attribute vec4 gait; uniform float uTime; uniform sampler2D feet;
vec2 rt(vec2 v, float a){ float c = cos(a), s = sin(a); return vec2(v.x*c - v.y*s, v.x*s + v.y*c); }
void rig(inout vec3 p, inout vec3 n){
  int k = int(rigA.x + .5); float sd = mood.x, sx = p.x < 0. ? -1. : 1., age = floor((mood.w + 5.)/10.), fan = mood.w - age*10.; // age: 0 a grown male, 1 a female, 2 young. fan: the trunk's side; for the others 2 + how high the tail is held
  if (k == 13 && age >= rigA.y - .5) p = vec3(p.x*.05, rigA.zw);
  if (age > 1.5 && rigC.w > 0. && !(k == 5 && rigA.y > 0.)) { vec3 o = vec3(0., rigB.xy); p = mix(p, o + (p - o)*vec3(1.3, 1.3, 1.12), rigC.w); } // the young have large heads and short faces
  if (k == 1) {
    // on the ground a foot goes back exactly as fast as the body goes forward, flat on its sole; then it is picked up and swung ahead
    float ph = rigB.z, du = gait.w; if (gait.z > 0.) { float left = rigB.w > .9 ? 1. - step(3., ph) : step(1., ph), st4 = pose.y < .2 ? .5 : 1.2566, rp = (rigB.w > .9 ? 3.1416 + st4 : 0.) - left*st4; ph = mix(ph, rp, gait.z); } // gallop: one hind foot, then the other, then one front foot, then the other. Only a squirrel pushes off with both hind feet
    float cy = fract((act.x + ph) / 6.283185), st = cy / du, sw = clamp((cy - du) / (1. - du), 0., 1.), f = cy < du ? 1. - 2.*st : -cos(3.14159*sw), lift = cy < du ? 0. : sin(3.14159*pow(sw, .8));
    float kneeOf = smoothstep(rigB.x + .05*rigA.z, rigB.x - .05*rigA.z, p.y), g = tan(act.y) * f * pose.y / rigA.z, side = 0., up = 0., fold = act.y * lift;
    if (pose.w > .5) { vec4 F = texelFetch(feet, ivec2(int(rigB.z/1.5708 + .5), int(pose.w + .5)), 0); g = mix(F.y/(rigA.z*.92), g, gait.z); side = F.x/(rigA.z*.92)*(1. - gait.z); fold = mix(F.z, fold, gait.z); up = F.w*(1. - gait.z); } // walking feet are planted in the world: see tread below
    float bend = fold * 2. * rigB.w * kneeOf, k1 = smoothstep(rigA.z, rigA.z*.72, p.y);
    if (pose.w > .5) { vec4 T = texelFetch(feet, ivec2(4 + int(rigB.z/1.5708 + .5), int(pose.w + .5)), 0); float tw = T.x*(1. - gait.z)*smoothstep(rigA.z*.8, 0., p.y); p.xz = rt(p.xz - T.yz, -tw) + T.yz; n.xz = rt(n.xz, -tw); } // the sole keeps pointing where it was put down
    p.yz = rt(p.yz - rigB.xy, bend) + rigB.xy; n.yz = rt(n.yz, bend);
    float arm = (rigA.z*.92 - p.y) * k1; p.z += arm * g; p.x += arm * side; p.y += up * kneeOf; n.yz = rt(n.yz, -atan(g)*k1);
  } else if (k == 3) {
    float w = rigA.y, a = (sin(uTime*1.7 + sd)*.32 + sin(uTime*4.1 + sd*2.)*.12*smoothstep(.2, .9, sin(uTime*.37 + sd))) * w, b = (.15 + sin(uTime*1.1 + sd*1.7)*.05 + abs(act.y)*.55*(1. - gait.z))*w + abs(a)*.4 + (fan > 1. ? fan - 2. : 0.)*w; // it only ever swings away from the thighs
    vec2 o = rigA.zw;
    p.xz = rt(vec2(p.x, p.z - o.y), a) + vec2(0., o.y); n.xz = rt(n.xz, a); p.yz = rt(p.yz - o, b) + o;
  } else if (k == 4) {
    float f = act.y * sin(act.x) + mood.z, g = act.y * .75 * sin(act.x - .95) + mood.z*.3, X = abs(p.x); vec2 q = vec2(X, p.y);
    float o = smoothstep(rigB.x - .06, rigB.x + .06, X); vec2 e = vec2(rigB.x, rigA.w); q = mix(q, rt(q - e, g) + e, o); vec2 m = vec2(abs(n.x) * sign(n.x*sx), n.y); m = rt(m, g*o);
    float i = smoothstep(0., rigA.z, X); vec2 r0 = vec2(rigA.z, rigA.w); q = mix(q, rt(q - r0, f) + r0, i); m = rt(m, f*i); p.xy = vec2(q.x*sx, q.y); n.xy = vec2(m.x*sx, m.y); p.z -= abs(act.y) * .06 * cos(act.x) * i * X;
  } else if (k == 5) { // the trunk: a chain of short pieces, each turned a little further than the one above. The resting line is TRUNK in creatures.js
    float w = rigA.y; if (w > 0.) { float calm = .35 + .65*smoothstep(-.3, .7, sin(uTime*.23 + sd)), s1 = sin(uTime*.8 + sd)*.2*calm, s2 = sin(uTime*1.13 + sd*2.)*.3*calm; vec2 c0 = rigA.zw, c1 = c0; float a0 = 0., a1 = 0., F = 1.; vec3 K = vec3(1.); if (age > 1.5) { K = vec3(1.3, 1.3, 1.12); c1 = rigB.xy + (c0 - rigB.xy)*K.yz; F = .92; } // the trunk of a calf is as long as its legs let it be
      for (int i = 0; i < 10; i++) { float u = (float(i) + .5)/10., f = clamp(w*10. - float(i), 0., 1.)*.16; if (f <= 0.) break; a0 = .62*(1. - u)*(1. - u) - .1 + 1.5*smoothstep(.74, 1.04, u); a1 = a0 + s1*u + s2*u*u*.6 + mood.z*(.45*u + 1.1*u*u - .65*smoothstep(.65, 1., u)) - mood.y*.8*u; c0 += vec2(-cos(a0), sin(a0))*f; c1 += vec2(-cos(a1), sin(a1))*f*F; }
      float T = .62*(1. - w)*(1. - w) - .1 + 1.5*smoothstep(.74, 1.04, w), T1 = T + s1*w + s2*w*w*.6 + mood.z*(.45*w + 1.1*w*w - .65*smoothstep(.65, 1., w)) - mood.y*.8*w; K = mix(K, vec3(K.x > 1. ? 1.1 : 1.), w); p.x *= K.x; p.yz = c1 + rt((p.yz - c0)*K.yz, T - T1); n.yz = rt(n.yz, T - T1); p.x += (sin(uTime*.57 + sd*2.)*.16*calm + fan)*w*w; }
  } else if (k == 6) {
    float X = max(0., abs(p.x) - rigA.z), f = rigA.y > 1.2 ? .12 + sin(uTime*1.6 + sd)*(.08 + .42*smoothstep(.0, .8, sin(uTime*.29 + sd*1.7))) : sin(uTime*13. + sx)*.35*smoothstep(.93, 1., sin(uTime*.9 + sd*1.3 + sx)); float rx = rigA.z*(age > 1.5 ? 1.3 : 1.), d = rigA.y > 1.2 ? min(.95, max(0., sx*(gait.x*1.4 - act.w*1.4)) + max(0., act.z)*.5) : 0.; f *= 1. - d; f = max(f, d*.3); p.z += X*f; p.x -= sx*X*f*f*.3; n.xz = rt(n.xz, f*sx*.8);
    if (d > 0.) { vec2 e = rt(vec2(abs(p.x) - rx, p.z - rigA.w), d); p.x = sx*(rx + e.x); p.z = rigA.w + e.y; n.xz = rt(n.xz, sx*d); } // an elephant that turns its head spreads the ear on that side, so it lies outside the neck and the shoulder
  } else if (k == 7) {
    float o = mood.w, a = rigB.x, r = rigB.y, s = smoothstep(0., 1., o), A = a + sin(uTime*34. + a*9.)*.012*s; vec3 c = normalize(vec3(sin(a)*.1, -.17 - rigB.w*.01, -1.)), d = normalize(vec3(sin(A), cos(A) + .06, -.3)), dir = normalize(mix(c, d, s) + vec3(0., .55, 0.)*s*(1. - s));
    float dome = (.05 + .075*smoothstep(0., .7, r) - .011*rigB.w) * (1. - s); vec3 across = normalize(mix(vec3(cos(a), -sin(a)*.8, 0.), vec3(cos(A), -sin(A), 0.), s));
    p = vec3(0., rigA.z, rigA.w) + dir*r + across*rigB.z + vec3(sin(a)*1.25, cos(a)*.75 - .35, 0.)*dome; p.z += .012*rigB.w*s; p.y = max(p.y, .02 + .012*cos(a) + .003*rigB.w);
    n = normalize(mix(vec3(sin(a)*.8, 1., .1), vec3(-.25*sin(a), .35, .9), s));
  } else if (k == 8) {
    float a = -.42*smoothstep(-.2, .5, sin(uTime*1.3 + sd))*(.8 + .2*sin(uTime*9.)); p.x += sx*.04*(-a/.42)*smoothstep(.02, .1, length(p.yz - rigA.zw))*smoothstep(.22, .13, p.z); p.yz = rt(p.yz - rigA.zw, a) + rigA.zw; n.yz = rt(n.yz, a); // the elbow goes out, round the ribs
  } else if (k == 14) { // hands that part the fur, first one, then the other
    float s = rigA.y, u = uTime*2.6 + sd + (s > 0. ? 0. : 2.2), a = .1*sin(u) + .07*sin(u*2.3 + 1.), busy = .35 + .65*smoothstep(-.3, .2, sin(uTime*.7 + sd)); p.yz = rt(p.yz - rigA.zw, a*busy) + rigA.zw; n.yz = rt(n.yz, a*busy); p.x += s*.02*sin(u*1.7)*busy*smoothstep(.1, .28, p.z);
  } else if (k == 9) {
    float X = max(0., abs(p.x) - .28), ph = act.x + rigB.z; p.z -= X * .9 * act.y * sin(ph) * 2.; p.y += X * .5 * act.y * max(0., cos(ph)) * 2. - .025*smoothstep(0., .12, X);
  } else if (k == 11) { // the body of a snake: coiled, or drawn out behind the head in waves that stay where they are on the ground
    float t = rigA.y, s = mood.z, a = 2.2 - t*16.33628, R = .52 - .3*t, ca = cos(a), sa = sin(a), z1 = .1 - 2.5*(1. - t), w = .17*smoothstep(0., .22, 1. - t); vec3 d = p - vec3(ca*R, .09 + .32*t, sa*R); d *= 1. - .5*s*smoothstep(.62, 1., t);
    p = mix(p, vec3(w*sin(z1*5. + act.x) + d.x*ca + d.z*sa, .1*min(1., .3 + t*3.) + d.y, z1), s); n = normalize(mix(n, vec3(n.x*ca + n.z*sa, n.y, .001), s));
  } else if (k == 10) {
    float z = p.z, t = min(0., z + .1); p.y -= pose.w*z*z*.5; n.z += pose.w*z*n.y; p.y += sin(uTime*7. + sd)*.12*t*t;
  }
  if (rigC.x > 0.) {
    if (rigC.w > 0.) { float w = rigC.w; p.yz = rt(p.yz - rigB.xy, mood.y*w) + rigB.xy; n.yz = rt(n.yz, mood.y*w); vec2 q = rt(vec2(p.x, p.z - rigB.y), act.w*.55*w); p.x = q.x; p.z = q.y + rigB.y; n.xz = rt(n.xz, act.w*.55*w); }
    float w = rigC.x, a = act.z*w, b = act.w*.6*w; vec2 q = rt(vec2(p.x, p.z - rigC.z), b); p.x = q.x; p.z = q.y + rigC.z; n.xz = rt(n.xz, b); p.yz = rt(p.yz - rigC.yz, a) + rigC.yz; n.yz = rt(n.yz, a); p.y -= pose.z*w;
  }
  if (k == 12) { float s = mood.z, a = 1.5*s, c = -.22 + .14*smoothstep(.41, .5, p.y) + .08*smoothstep(.75, 1.1, p.y); p.z = mix(p.z, mix(clamp(p.z - c, -.08, .08) * .56, p.z - c, smoothstep(.95, 1.1, p.y)), s); p.x *= 1. - .5*s; p.yz = rt(p.yz - vec2(.42, 0.), a) + vec2(.42, 0.); n.yz = rt(n.yz, a); p.y -= .32*s; p.z += .08*s; }
  if (k == 0 && rigC.x == 0.) { float br = sin(uTime*(1.3 + .5*fract(sd*.37)) + sd)*.5 + .5; br *= br; p.x *= 1. + .022*br*smoothstep(pose.y*.55, pose.y, p.y); } // the ribs rise and fall
  if (k != 1) p.y += max(0., gait.y) * (1. - cos(2.*act.x)) * .5;
  if (gait.y < 0. && k == 0 && rigC.x < .6) { float e = smoothstep(pose.y*.86, pose.y*1.12, p.y)*exp(-pow((p.z - .5)/.17, 2.))*smoothstep(.02, .1, abs(p.x)); p.y -= gait.y*e*cos(act.x + (sx > 0. ? 4.7124 : 1.5708) - 2.1); } // the blade of a cat's shoulder rises over the leg that carries it
  if (gait.x != 0.) { float q = gait.x * p.z; p.x += q*p.z*.5; p.z -= sin(q)*p.x; n.xz = vec2(n.x*cos(q) + n.z*sin(q), n.z*cos(q) - n.x*sin(q)); } // the spine follows the curve that is walked
  if (k != 1 && pose.x != 0.) { vec2 h = vec2(pose.y, 0.); p.yz = rt(p.yz - h, pose.x) + h; n.yz = rt(n.yz, pose.x); }
}`;

export function createMenagerie(ctx) {
  const space = new Space(), low = ctx.q.name === 'low', detail = low ? 0.6 : ctx.q.name === 'medium' ? 0.84 : 1, group = new THREE.Group(), kinds = new Map(), herds = new Set(), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler(0, 0, 0, 'YXZ'), p4 = new V(), s4 = new V(), col = new THREE.Color(); group.name = 'menagerie';
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  mat.onBeforeCompile = (s) => { s.uniforms.uTime = ctx.uniforms.uTime; s.uniforms.feet = { value: feetTex }; s.vertexShader = RIG + '\n' + s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 rigP = position, objectNormal = normal; rig(rigP, objectNormal);').replace('#include <begin_vertex>', 'vec3 transformed = rigP;'); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, diffuseColor.rgb * (ambientLightColor + vec3(.25)), .2);\n#include <opaque_fragment>'); };
  const bones = mat.onBeforeCompile; mat.customProgramCacheKey = () => 'jp-menagerie' + lightKey(ctx.uniforms);
  // elephants have a skin of their own: a net of fine creases, rings along the trunk, drawn from the resting shape so that it stays on the body
  const hide = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); hide.onBeforeCompile = (s) => {
    bones(s); s.vertexShader = 'varying vec3 vRest; varying float vHide;\n' + s.vertexShader.replace('vec3 rigP = position', 'vRest = position; vHide = (rigA.x < .5 && rigA.y > .5) ? (rigA.y > 1.5 ? -1. : 0.) : rigA.x > 2.5 && rigA.x < 3.5 ? .3 : rigA.x > 4.5 && rigA.x < 5.5 ? 1. + step(.001, rigA.y) : 1.; vec3 rigP = position');
    s.fragmentShader = `varying vec3 vRest; varying float vHide;
float h3(vec3 p){ p = fract(p*.3183099 + .1); p *= 17.; return fract(p.x*p.y*p.z*(p.x + p.y + p.z)); }
float vn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3. - 2.*f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
float crease(vec3 p){ vec3 q = p + .06*vec3(vn(p*6.), vn(p*6. + 7.), vn(p*6. + 13.)); q = vec3(.8*q.x + .6*q.z, .36*q.x + .8*q.y - .48*q.z, -.48*q.x + .6*q.y + .64*q.z); float a = 1. - abs(2.*vn(q*vec3(17., 21., 17.)) - 1.), b = 1. - abs(2.*vn(q.zxy*vec3(37., 41., 37.) + 3.) - 1.); return a*a*a*a*.34 + b*b*b*.5; }
` + s.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  float wide = length(fwidth(vRest)), seen = clamp(vHide, 0., 1.)*(1. - smoothstep(.01, .035, wide)); if (seen > .01) { float cr = crease(vRest); vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition), r1 = cross(dy, normal), r2 = cross(normal, dx); float det = dot(dx, r1); vec3 grad = sign(det)*(dFdx(-cr)*r1 + dFdy(-cr)*r2)*.0045*seen; normal = normalize(abs(det)*normal - grad); diffuseColor.rgb *= 1. - .2*cr*seen; }
  if (vHide > .5) diffuseColor.rgb *= .9 + .2*vn(vRest*3.1 + 5.);
  if (vHide < -.5) { float an = atan(vRest.y - 1.67, abs(vRest.x)); vec2 g = vec2((vRest.z + .1)*9., an*7.4), e = abs(vec2((vRest.z + .1)/.42, 0.)); g.x += .5*mod(floor(g.y), 2.); vec2 f = fract(g) - .5; float d = length(f), ang = atan(f.y, f.x), fw = fwidth(d) + .02, m = 1. - smoothstep(.3 - fw, .3 + fw, d*(1. + .28*cos(ang*6.))); m *= 1. - smoothstep(.07 - fw, .07 + fw, .1 - d) *.0; m *= step(e.x, 1.)*step(-.14, an); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .5, .08)*(d < .1 ? .55 : 1.), m*(1. - smoothstep(.3, .8, fw))); }`); };
  hide.customProgramCacheKey = () => 'jp-menagerie-hide' + lightKey(ctx.uniforms);
  // everybody with a coat: strands that lie back along the body and down the legs, tufts, muscles that show as the light passes over them, and light caught in the tips of the hair
  const pelt = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); pelt.onBeforeCompile = (s) => {
    bones(s); s.uniforms.uFine = ctx.uniforms.uFine || { value: 1 }; s.vertexShader = 'varying vec3 vRest; varying vec2 vFur;\n' + s.vertexShader.replace('vec3 rigP = position', 'vRest = position; vFur = vec2(color.a, rigA.x > .5 && rigA.x < 1.5 ? 1. - smoothstep(pose.y*.75, pose.y*1.05, position.y) : rigA.x > 2.5 && rigA.x < 3.5 ? 1. : 0.); vec3 rigP = position');
    s.fragmentShader = `varying vec3 vRest; varying vec2 vFur; uniform float uFine;
float h3(vec3 p){ p = fract(p*.3183099 + .1); p *= 17.; return fract(p.x*p.y*p.z*(p.x + p.y + p.z)); }
float vn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3. - 2.*f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
float strands = 0.;
vec2 comb(vec3 d, float len){ vec3 e = normalize(cross(d, vec3(1., 0., 0.))), q = vec3(vRest.x, dot(vRest, e), dot(vRest, d)); q.xy += .02*(vn(vRest*9.) - .5)*len; float f = 1.35 - .35*len; return vec2(vn(q*vec3(150., 150., 17.)*f), vn(q*vec3(52., 52., 8.)*f + 9.)); }
` + s.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  if (vFur.x > .3) { diffuseColor.rgb *= .92 + .16*vn(vRest*vec3(4., 5., 3.) + 3.);
    float wide = length(fwidth(vRest)), seen = uFine*(1. - smoothstep(.006, .024, wide)); if (seen > .01) {
      vec2 ab = vFur.y < .98 ? comb(normalize(vec3(0., -.7, -1.)), vFur.x) : vec2(0.); if (vFur.y > .02) ab = mix(ab, comb(vec3(0., -.993, -.12), vFur.x), vFur.y);
      float a = ab.x, b = ab.y, m = vn(vRest*vec3(5., 6., 8.) + 20.); strands = (a*.6 + b*.4 - .5)*seen; float up = (a*.0011 + b*.0028)*vFur.x + m*.010;
      vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition), r1 = cross(dy, normal), r2 = cross(normal, dx); float det = dot(dx, r1); vec3 grad = sign(det)*(dFdx(up)*r1 + dFdy(up)*r2)*seen; normal = normalize(abs(det)*normal - grad); diffuseColor.rgb *= 1. + strands*(.34 + .2*vFur.x); }
  }`).replace('#include <opaque_fragment>', `if (vFur.x > .3) { float rim = pow(1. - abs(dot(normal, normalize(vViewPosition))), 3.); outgoingLight += diffuseColor.rgb*(ambientLightColor + vec3(.4))*rim*(.22 + .16*vFur.x)*(1. + strands); }
#include <opaque_fragment>`); };
  pelt.customProgramCacheKey = () => 'jp-menagerie-pelt' + lightKey(ctx.uniforms); for (const m of [mat, hide, pelt]) { const own = m.onBeforeCompile; m.onBeforeCompile = (s) => { own(s); relight(ctx.uniforms, s, m === pelt ? '.09' : m === hide ? '.05' : '.12'); }; }
  /** Where the feet are: one row for every creature on screen, four feet in a row: [sideways, ahead, fold of the knee, lift], then for each [twist, place under the body]. Row 0 means none. */
  const ROWS = 160, feetData = new Float32Array(ROWS * 32), feetTex = new THREE.DataTexture(feetData, 8, ROWS, THREE.RGBAFormat, THREE.FloatType); feetTex.needsUpdate = true; let footRow = 1;
  // soft contact shadow, one draw call for all
  const CAP = 96, blob = canvasTex(64, 64, (g, W) => { const r = g.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.45, 'rgba(255,255,255,.62)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, W, W); });
  const shade = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: blob, color: '#120a08', transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), CAP); shade.frustumCulled = false; shade.name = 'contact'; shade.count = 0; group.add(shade);

  function kindOf(key, need = 12) {
    let k = kinds.get(key); if (k && k.cap >= need) return k; const src = creature(key, key.startsWith('sparrow') ? Math.min(detail, 0.7) : detail), g = new THREE.BufferGeometry(); for (const n in src.attributes) g.setAttribute(n, src.attributes[n]); g.setIndex(src.index); g.userData = src.userData; if (src.userData.legs?.[1] && !src.userData.foot) { const P = src.attributes.position, A = src.attributes.rigA, l = src.userData.legs[0]; let w = 0.01; for (let i = 0; i < P.count; i++) if (Math.round(A.getX(i)) === 1 && P.getY(i) < src.userData.hip * 0.1 && P.getX(i) > 0) w = Math.max(w, Math.abs(P.getX(i) - l[0])); src.userData.foot = w; } g.boundingBox = src.boundingBox;
    if (k) { group.remove(k.mesh); k.mesh.dispose(); k.mesh.geometry.dispose(); } const cap = Math.max(need + 4, 12), a = {}; for (const n of ['act', 'mood', 'pose', 'gait']) { a[n] = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a[n]); }
    const mesh = new THREE.InstancedMesh(g, src.userData.trunk ? hide : src.userData.fur ? pelt : mat, cap); mesh.setColorAt(0, col.set('#fff')); mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false; mesh.count = 0; mesh.name = 'life:' + key; mesh.receiveShadow = !!ctx.q.shadow; group.add(mesh); k = { key, mesh, cap, a, meta: src.userData, n: 0 }; kinds.set(key, k); return k;
  }
  let eye = null, shadeN = 0; const fwd = new V();
  /** Put one creature on screen for this frame. */
  function show(key, o) { const kin = key.endsWith('/fly') ? key.slice(0, -4) : key; if (BIRDS[kin]) { const i = api.heard++, b = (api.birds[i] ||= {}); b.kind = kin; b.x = o.x; b.y = o.y; b.z = o.z; }
    const dx = o.x - eye.x, dz = o.z - eye.z, d2 = dx * dx + dz * dz; if (d2 > (o.far || 82) ** 2 || dx * fwd.x + dz * fwd.z < -5) return; let k = kinds.get(key) || kindOf(key); if (k.n >= k.cap) { const n = k.n; const old = k; k = kindOf(key, k.cap * 2); k.n = n; for (const j of ['act', 'mood', 'pose', 'gait']) k.a[j].array.set(old.a[j].array); k.mesh.instanceMatrix.array.set(old.mesh.instanceMatrix.array); for (let i = 0; i < n; i++) { old.mesh.getColorAt(i, col); k.mesh.setColorAt(i, col); } }
    const i = k.n++, s = o.s || 1; let row = o.curve || 0; if (o.feet && !o.climb && o.feet.on && footRow < ROWS) { row = footRow++; for (let f = 0; f < 4; f++) { const q = o.feet[f], b = row * 32 + f * 4; if (q) { feetData[b] = q.dx; feetData[b + 1] = q.dz; feetData[b + 2] = q.fold; feetData[b + 3] = q.up; feetData[b + 16] = q.tw; feetData[b + 17] = q.lx; feetData[b + 18] = q.lz; } } } m4.compose(p4.set(o.x, o.y, o.z), o.q ? q4.copy(o.q) : q4.setFromEuler(e4.set(o.pitch || 0, o.ry, o.roll || 0)), s4.set(s, s, s)); k.mesh.setMatrixAt(i, m4); k.mesh.setColorAt(i, o.tone || WHITE);
    k.a.act.setXYZW(i, o.phase || 0, o.amp || 0, o.neck || 0, BIRDS[kin] ? o.yaw || 0 : -(o.yaw || 0)); k.a.mood.setXYZW(i, o.seed || 0, o.head || 0, o.open || 0, o.fan || 0); k.a.pose.setXYZW(i, o.tilt || 0, k.meta.hip, (k.meta.reach || 0) * clamp((o.head || 0) / (k.meta.head || 9), 0, 1) * clamp((o.neck || 0) / (k.meta.neck || 9), 0, 1), row); k.a.gait.setXYZW(i, o.bend || 0, o.lift || 0, o.run || 0, o.duty || DUTY);
    if (o.ground !== undefined && shadeN < CAP && d2 < 2600) { const h = Math.max(0, o.y - o.ground), f = 1 - h / 3.5; if (f > 0.1) { m4.compose(p4.set(o.x, o.ground + 0.045, o.z), q4.setFromEuler(e4.set(o.flat ?? (h > 0.3 ? 0 : o.pitch || 0), o.ry, 0)), s4.set(k.meta.wid * s * 1.75 * f, 1, k.meta.len * s * 1.5 * f)); shade.setMatrixAt(shadeN++, m4); } }
  }
  const WHITE = new THREE.Color(1, 1, 1);

  /* ------------------------------------------------ bodies are solid
   * Everything that stands on the ground is a row of discs along its length. Nobody steps to where their discs would touch a wall, a trunk, a border stone, or somebody else. */
  const discs = []; let discN = 0; const KERB = 2.28, KW = 0.19, KTOP = 0.27; // border stones: distance from the middle of the path, half their width, their height
  const mark = (x, z, r, who) => { const d = discs[discN] || (discs[discN] = {}); discN++; d.x = x; d.z = z; d.r = r; d.who = who; };
  const across = (x, z) => x - pathX(z), zone = (d) => (d > KERB ? 1 : d < -KERB ? -1 : 0);
  /** How deep a body would be inside other things, standing at x, z and facing ry. 0 is free. */
  let hard = 0; // the share of the last answer that comes from things which cannot move
  let beside = null; // somebody it may touch: a calf that drinks, a monkey that is groomed
  function pen(o, x, z, ry, more = 0) {
    let p = 0, soft = 0; const sn = Math.sin(ry), cs = Math.cos(ry), chest = o.chest ?? 9;
    for (const [f, r0] of o.parts) {
      const cx = x + sn * f, cz = z + cs * f, r = r0 + more;
      if (!o.afloat) { const w = r - space.room(cx, cz), d = Math.abs(across(cx, cz)), k = o.roams ? KW + r - Math.abs(d - KERB) : KERB + KW + 0.08 + r - d; if (w > 0) p += w; if (k > 0) p += k; if (!(o.roams && d < KERB) && !o.ok(cx, cz)) p += 0.5; } else if (!o.ok(cx, cz)) p += 0.5;
      if (f <= chest) p += space.inGrass(cx, cz, r); // only a grazing head may reach over a pasture
      for (let i = 0; i < discN; i++) { const q = discs[i]; if (q.who === o || (beside && q.who === beside)) continue; const ex = q.x - cx, ez = q.z - cz, m = q.r + r, s = ex * ex + ez * ez; if (s < m * m) soft += m - Math.sqrt(s); }
    }
    hard = p; return p + soft;
  }
  /** Discs along a body from its bounding box; tails and trains are thinner than the body. */
  function partsOf(key, s) { const m = kindOf(key).meta, bb = kindOf(key).mesh.geometry.boundingBox, w = m.wid * 0.5 * s + 0.03, a = Math.max(bb.min.z, -m.len * 0.62) * s + w * 0.7, b = Math.max(a, bb.max.z * s - w * 0.8), n = Math.max(1, Math.min(5, Math.ceil((b - a) / (w * 1.5)) + 1)); return Array.from({ length: n }, (_, i) => [n > 1 ? a + ((b - a) * i) / (n - 1) : (a + b) / 2, w]); }
  /** Which way to go for a place: a straight line in terms of the path, so that long runs follow its bends. */
  function chase(x, z, td, tz, L) { const d = across(x, z), ex = td - d, ez = tz - z, q = Math.hypot(ex, ez) || 1e-6, k = Math.min(1, L / q), pz = z + ez * k; probeWay.left = q; probeWay.h = Math.atan2(pathX(pz) + d + ex * k - x, pz - z); return probeWay; }
  const probeWay = { left: 0, h: 0 };
  /** Walk the way in thought first: does the whole body arrive without touching anything? */
  function plan(o, td, tz, R, long) {
    let x = o.x, z = o.z, h = o.ry, was = pen(o, x, z, h, 0.05); const ds = clamp(long * 0.2, 0.08, 0.4), L = R * 1.2 + 0.4;
    for (let i = 0; i < 110; i++) { const w = chase(x, z, td, tz, L); if (w.left < ds * 1.6) return true; h = turn(h, w.h, ds / R); x += Math.sin(h) * ds; z += Math.cos(h) * ds; const p = pen(o, x, z, h, 0.05); if (p > 0.015 && p > was) return false; if (p < was) was = p; }
    return false;
  }
  /** The person who comes closest soon: distance now, seconds until the closest point, distance then. */
  const meet = { who: null, d: 99, in: 0, then: 99 };
  function nearestPerson(x, z) { meet.who = null; meet.d = 99; meet.then = 99; for (const p of api.people) { const ex = x - p.x, ez = z - p.z, d = Math.hypot(ex, ez); if (d > 9) continue; const vv = p.vx * p.vx + p.vz * p.vz, tt = vv > 1e-4 ? clamp((ex * p.vx + ez * p.vz) / vv, 0, 5) : 0, th = Math.hypot(ex - p.vx * tt, ez - p.vz * tt); if (th + d * 0.15 < meet.then + meet.d * 0.15) { meet.who = p; meet.d = d; meet.in = tt; meet.then = th; } } return meet; }

  /* ------------------------------------------------ feet
   * A foot that carries weight stays where it is on the ground while the body passes over it or turns above it. When it is left too far behind it is lifted, carried ahead and put down again.
   * So legs move only because the body moves, and a body can only turn by stepping. */
  /** Length of a whole stride (from one print of a foot to its next) from the height of the hips and the speed: one law for every animal that walks (Alexander 1976).
   * It gives what has been measured: an elephant 2.0 m at 1.1 m/s, a cow 1.5 at 1.2, a horse 1.9 at 1.5. Birds stand on toes with the knee hidden in the body and reach a quarter further. */
  const strideOf = (h, v, two) => 2.3 * h * Math.pow(Math.max(0.014, (v * v) / (9.8 * h)), 0.3) * (two ? 1.25 : 1);
  function tread(o, meta, dt, step) {
    const L = meta.legs; if (!L) return; const s = o.s, sn = Math.sin(o.ry), cs = Math.cos(o.ry), bend = o.bend || 0, two = !L[1], tall = (meta.tall || meta.hip) * s, hipOf = (i) => meta.hips?.[i] || meta.hip, lag = TAU * (o.lag || 0.25), beat = (i) => (i === 1 ? PI - lag : i === 3 ? TAU - lag : i * PI / 2);
    const F = o.feet || (o.feet = L.map((l) => l && { x: 0, z: 0, a: 0, fx: 0, fz: 0, fa: 0, k: 0, sw: false, was: 0, dx: 0, dz: 0, tw: 0, lx: l[0], lz: l[1], fold: 0, up: 0 }));
    const home = (l, x, z, a, out) => { const lx = (l[0] + bend * l[1] * l[1] * 0.5) * s, lz = l[1] * s, S = Math.sin(a), C = Math.cos(a); out[0] = x + C * lx + S * lz; out[1] = z - S * lx + C * lz; return out; };
    if (!F.on || Math.hypot(o.x - o.px, o.z - o.pz) > 0.8 || o.run > 0.6) { L.forEach((l, i) => { if (!l) return; home(l, o.x, o.z, o.ry, H0); const f = F[i]; f.x = H0[0]; f.z = H0[1]; f.a = o.ry; f.dx = f.dz = f.tw = f.fold = f.up = 0; f.sw = false; f.k = 0; }); F.on = true; F.go = false; F.still = 0; o.px = o.x; o.pz = o.z; o.pr = o.ry; F.vx = F.vz = F.vr = 0; return; }
    if (!(dt > 0)) return; const sm1 = 1 - Math.exp(-16 * dt); F.vx += ((o.x - o.px) / dt - F.vx) * sm1; F.vz += ((o.z - o.pz) / dt - F.vz) * sm1; F.vr += (off(o.pr, o.ry) / dt - F.vr) * sm1; o.px = o.x; o.pz = o.z; o.pr = o.ry;
    const v = Math.hypot(F.vx, F.vz), w = Math.abs(F.vr), duty = two ? 0.6 : clamp(0.79 - (0.45 * v) / Math.sqrt(9.8 * tall), 0.6, 0.77); let reach = 0; for (const l of L) if (l) reach = Math.max(reach, Math.hypot(l[0], l[1]) * s);
    const u = Math.hypot(v, w * reach * 0.8), stride = strideOf(tall, u, two), D = duty * stride, full = Math.max(D, 0.66 * strideOf(tall, 0.33 * Math.sqrt(9.8 * tall), two)), span = two ? 9 : Math.min(...(meta.hips || [meta.hip])) * 0.75 * s, slow = 0.24 * Math.sqrt(9.8 * tall), rate = Math.max(!two && F.go && F.age < 0.9 && v > 0.03 ? slow / strideOf(tall, slow, two) : 0 /* the first steps follow at once, not only when the body is already far ahead */, u / stride, duty * w * 1.8, (u * duty) / (span * 1.64)) /* no leg reaches further than it is long */, go = v > 0.012 * tall + 0.002 || w > 0.03, T = 1 / clamp(rate, 0.35, 8);
    let flying = 0, far = 0; for (const f of F) if (f?.sw) flying++; F.still = go ? 0 : F.still + dt;
    if (go) { if (!F.go) { let q = -9, b = 0; L.forEach((l, i) => { if (!l) return; home(l, o.x, o.z, o.ry, H0); const lag = (H0[0] - F[i].x) * F.vx + (H0[1] - F[i].z) * F.vz + (i % 2 ? 0 : 1e-5); if (lag > q) { q = lag; b = i; } }); o.phase = TAU * (duty - 0.02) - beat(b); for (const f of F) if (f) f.was = 0; }
      // when a foot is left behind, in a turn for example, the whole rhythm goes faster, so that the legs keep their order
      if (!two) L.forEach((l, i) => { if (!F[i].sw) { home(l, o.x, o.z, o.ry, H0); far = Math.max(far, Math.hypot(H0[0] - F[i].x, H0[1] - F[i].z) / full, Math.abs(off(F[i].a, o.ry)) / 0.8); } }); F.haste = damp(F.haste || 0, clamp((far - 0.46) * 6, 0, 1.6), 12, dt); o.phase += TAU * dt / T * (1 + F.haste); } F.age = go && F.go ? F.age + dt : 0; F.go = go;
    L.forEach((l, i) => {
      if (!l) return; const f = F[i], own = two ? duty : duty + (i % 2 ? 0.012 : -0.018), air = clamp(T * (1 - own), 0.09, 0.3 + 0.2 * tall), hold = T * own, ph = /* the front legs carry more of the weight and stay down a little longer than the hind legs */ ((((o.phase + beat(i)) / TAU) % 1) + 1) % 1; home(l, o.x, o.z, o.ry, H0); const lost = Math.hypot(H0[0] - f.x, H0[1] - f.z), spun = Math.abs(off(f.a, o.ry));
      const mate = two ? null : F[i ^ 2], free = !mate || (!mate.sw && (mate.rest > 0.12 * T || lost > full * 0.8)); // the two hind legs never lift together, nor the two front legs: one stands and carries while the other steps
      f.rest = f.sw ? 0 : (f.rest ?? 9) + dt;
      if (!go || f.sw) f.owe = false; else if (ph >= own && f.was < own && (lost > full * 0.06 || spun > 0.08) && (two || f.rest > 0.25 * T)) f.owe = true; // its turn has come; if the other leg is not yet down, it waits and then goes
      const due = !free ? false : go ? f.owe || ((lost > full * (two ? 0.54 : 0.6) || spun > (two ? 0.42 : 0.5)) && flying < (two ? 1 : 2)) || (!two && lost > full * 0.7 && flying < 2) : !flying && F.still > 0.35 && (lost > full * 0.22 || spun > 0.2); // when it stops, it takes a last step or two and stands square
      if (!f.sw && due) { f.sw = true; f.k = 0; f.fx = f.x; f.fz = f.z; f.fa = f.a; flying++; } f.was = ph;
      if (f.sw) {
        if (mate && go) { home(L[i ^ 2], o.x, o.z, o.ry, H1); f.fast = damp(f.fast || 1, Math.hypot(H1[0] - mate.x, H1[1] - mate.z) > full * 0.55 ? 1.7 : 1, 20, dt); } else f.fast = 1; f.k = Math.min(1, f.k + (dt / air) * f.fast); // it hurries when the other leg is waiting
         const left = go ? (1 - f.k) * air + hold * 0.5 : 0; home(l, o.x + F.vx * left, o.z + F.vz * left, o.ry + F.vr * left, H1); let ex = H1[0] - H0[0], ez = H1[1] - H0[1]; const q = Math.hypot(ex, ez), cap = full * 0.62; if (q > cap) { ex *= cap / q; ez *= cap / q; }
        const e = f.k * f.k * (3 - 2 * f.k), tx = H0[0] + ex, tz = H0[1] + ez; f.x = f.fx + (tx - f.fx) * e; f.z = f.fz + (tz - f.fz) * e; f.a = f.fa + off(f.fa, o.ry + clamp(F.vr * left, -0.3, 0.3)) * e; if (!two) aside(o, meta, i, f, F, cs, sn, dt);
        const h = Math.sin(PI * Math.pow(f.k, 0.85)), size = clamp(Math.hypot(tx - f.fx, tz - f.fz) / full + spun * 0.5, 0.35, 1); f.fold = h * step * (0.5 + 0.6 * size) * (o.high || 1); f.up = h * hipOf(i) * 0.03 * (0.4 + size * 0.6) * (o.high || 1); if (f.k >= 1) { f.sw = false; f.fold = f.up = 0; }
      }
      const gx = f.x - H0[0], gz = f.z - H0[1], m = hipOf(i) * 0.75; f.dx = clamp((gx * cs - gz * sn) / s, -m * 0.6, m * 0.6); f.dz = clamp((gx * sn + gz * cs) / s, -m, m); f.tw = clamp(off(o.ry, f.a), -0.8, 0.8);
    });
  }
  const H0 = [0, 0], H1 = [0, 0];
  /** A foot in the air goes round the legs that stand: outside the one on the other side, and never into the one before or behind it. */
  function aside(o, meta, i, f, F, cs, sn, dt) {
    const L = meta.legs, s = o.s, l = L[i], need = (meta.foot || 0.05) * 2.3 * s, side = Math.sign(l[0]); let ml = 0, mf = 0; const fx = f.x - o.x, fz = f.z - o.z, al = fx * cs - fz * sn, af = fx * sn + fz * cs;
    L.forEach((q, j) => { if (!q || j === i) return; const g = F[j], gx = g.x - o.x, gz = g.z - o.z, bl = gx * cs - gz * sn, bf = gx * sn + gz * cs, twin = Math.sign(q[0]) !== side;
      for (let h = 0; h < 0.7; h += 0.2) { const dl = (al - bl + (twin ? ml : 0)) * (1 - h) + (l[0] - q[0]) * s * h, df = ((af - bf + (twin ? 0 : mf)) * (1 - h) + (l[1] - q[1]) * s * h) * 0.68 /* a foot is longer than wide */; if (dl * dl + df * df >= need * need && !(twin && dl * side < 0 && Math.abs(df) < need)) continue; if (twin) ml += side * Math.max(0, Math.sqrt(Math.max(0, need * need - df * df)) - dl * side) / (1 - h); else { const w = Math.sign(l[1] - q[1]); mf += w * Math.max(0, Math.sqrt(Math.max(0, need * need - dl * dl)) - df * w) / 0.68 / (1 - h); } } });
    const cap = meta.hip * s * 0.4; f.ol = damp(f.k < 0.05 ? 0 : f.ol || 0, clamp(ml, -cap, cap), 26, dt); f.of = damp(f.k < 0.05 ? 0 : f.of || 0, clamp(mf, -cap, cap), 26, dt); f.x += f.ol * cs + f.of * sn; f.z += -f.ol * sn + f.of * cs;
  }
  /** A soft spring: things that are alive speed up and slow down, they never start at full speed. */
  const ease = (o, n, to, w, dt) => { const v = 'v_' + n; let d = Math.min(dt, 0.1); while (d > 1e-5) { const h = Math.min(d, 0.025); o[v] = (o[v] || 0) + ((to - o[n]) * w * w - (o[v] || 0) * 2 * w) * h; o[n] += o[v] * h; d -= h; } };
  /** Would the head be free if the neck were turned this way? */
  const headFree = (o, meta, yaw, long) => { const s = Math.sin(o.ry), c = Math.cos(o.ry), p = (meta.piv?.[1] || 0) * o.s, l = Math.max(0.1, long - p), a = o.ry + yaw * 0.8, x = o.x + s * p + Math.sin(a) * l, z = o.z + c * p + Math.cos(a) * l; if (space.room(x, z) < 0.1 + 0.05 * o.s || Math.abs(Math.abs(across(x, z)) - KERB) < 0.05 && meta.hy * o.s < 0.5) return false; for (let i = 0; i < discN; i++) { const q = discs[i]; if (q.who !== o && Math.hypot(q.x - x, q.z - z) < q.r + 0.08) return false; } return true; };

  /** Where an animal looks and what its neck does, one small decision after another: round to the side, up to listen, down to smell the ground, back to its flank, a shake of the head. */
  function mind(o, meta, W, r, t, c) {
    const g = o.gaze || (o.gaze = { t: 0, yaw: 0, neck: 0, head: 0, shake: 9, watch: false, mode: '' }), trunk = !!meta.trunk, Y = W.look ?? 0.95, N = Math.min(0.8, meta.neck || 0), sd = r() < 0.5 ? -1 : 1, mode = c.gz ? 'eat' : c.moving ? 'go' : 'stand';
    if (g.mode !== mode) { g.mode = mode; g.t = 0; g.up = mode === 'eat'; } if (t < g.t) return g; const e = r(); g.yaw = g.neck = g.head = 0; g.watch = false; g.t = t + 1.3 + r() * 3;
    if (mode === 'eat') { if (g.up || e < 0.72) { g.up = false; g.neck = meta.neck || 0; g.head = meta.head || 0; g.yaw = sd * r() * 0.2; g.t = t + 3 + r() * 5; } else { g.up = true; g.neck = 0.05; g.yaw = sd * r() * 0.8 * Y; g.t = t + 2 + r() * 2.5; } } // now and then it lifts its head and looks round, chewing
    else if (mode === 'go') { g.yaw = e < 0.4 ? sd * (0.2 + r() * 0.3) * Y : 0; g.neck = r() * 0.08; }
    else if (c.watch && e < 0.6) { g.watch = true; g.neck = -0.12; }
    else if (e < 0.42) { g.yaw = sd * (0.4 + r() * 0.6) * Y; g.neck = (r() - 0.6) * 0.2; }
    else if (e < 0.56) { g.yaw = sd * r() * 0.35 * Y; g.neck = -0.26; g.head = 0.12; }
    else if (e < 0.72 && !o.sitting) { g.neck = trunk ? 0.07 : N * 0.62; g.head = trunk ? 0 : Math.min(0.5, meta.head || 0) * 0.5; g.yaw = sd * r() * 0.3; }
    else if (e < 0.84) { g.yaw = sd * 1.25 * Y; g.neck = trunk ? 0 : 0.16; g.t = t + 2 + r() * 2; }
    else if (e < 0.93) { g.shake = 0; g.neck = 0.06; g.t = t + 1.5; }
    if (trunk) g.neck *= 0.4; if (o.calm) { g.yaw *= 0.6; if (g.neck > 0.1) g.neck = 0.1; }
    g.t = t + (g.t - t) * clamp(0.75 + meta.hip * o.s * 0.75, 0.8, 1.8); if (Math.abs(g.yaw) > 0.25 && !headFree(o, meta, g.yaw, c.long)) g.yaw = headFree(o, meta, -g.yaw, c.long) ? -g.yaw : 0; if (g.neck > 0.12 && mode === 'stand' && (!headFree(o, meta, g.yaw, c.long) || space.inGrass(o.x + Math.sin(o.ry) * c.long * 0.8, o.z + Math.cos(o.ry) * c.long * 0.8, 0.1) > 0)) g.neck = 0;
    if (trunk) { const q = r(); g.open = mode === 'go' ? r() * 0.15 : q < 0.5 ? 0 : q < 0.75 ? 0.35 : q < 0.9 ? 0.6 : 1; g.side = (r() - 0.5) * 0.7; } return g;
  }

  /* ------------------------------------------------ on the ground
   * Every kind lives its own life. v: walking speed, a: reach of a step, run: how it goes fast and how often, graze: how often it eats, rest: seconds it stands, R: how wide it turns in body lengths,
   * Nobody grazes on bare ground: an animal that wants to eat walks to a pasture (o.pasture) and puts its mouth to the edge of the grass.
   * lag: how soon the front foot follows the hind foot of its own side, as a share of a stride. A quarter for most; a camel moves both almost together, which makes it rock.
   * shy: how close a person may come before it bounds away. */
  const LIFE = {
    deer: { v: 0.98, a: 0.36, run: { v: 4.4, a: 0.5, duty: 0.26, lift: 0.2, p: 0.06, far: [7, 13] }, graze: 0.6, rest: [2, 6], go: 0.5, R: 0.8, shy: 4.6 },
    spotteddeer: { v: 0.95, a: 0.36, run: { v: 4.6, a: 0.5, duty: 0.26, lift: 0.22, p: 0.08, far: [7, 13] }, graze: 0.55, rest: [1.5, 5], go: 0.55, R: 0.8, shy: 5 },
    muskdeer: { v: 0.78, a: 0.36, run: { v: 3.4, a: 0.52, duty: 0.26, lift: 0.18, p: 0.08, far: [5, 9] }, graze: 0.45, rest: [2, 5], go: 0.5, R: 0.75, shy: 5 },
    goat: { v: 0.9, a: 0.38, run: { v: 1.9, a: 0.5, duty: 0.27, lift: 0.2, p: 0.26, far: [1.6, 3.6] }, graze: 0.5, rest: [1.2, 4], go: 0.55, R: 0.75 },
    cow: { v: 1, a: 0.35, lag: 0.23, graze: 0.7, rest: [5, 13], go: 0.4, R: 0.85 }, ox: { v: 0.95, a: 0.34, graze: 0.6, rest: [6, 13], go: 0.38, R: 0.9 }, nandi: { v: 0.92, a: 0.33, graze: 0.4, rest: [7, 15], go: 0.34, R: 0.9 }, yak: { v: 0.85, a: 0.3, lag: 0.21, graze: 0.7, rest: [6, 14], go: 0.38, R: 0.9 },
    horse: { v: 1.45, a: 0.38, lag: 0.25, run: { v: 4.7, a: 0.47, duty: 0.34, lift: 0.1, p: 0.6, far: [9, 17] }, graze: 0.45, rest: [2, 6], go: 0.7, R: 0.85 },
    camel: { v: 1.2, a: 0.33, lag: 0.09, pace: 1, graze: 0.25, rest: [4, 10], go: 0.5, R: 0.85 }, elephant: { v: 1.1, a: 0.3, lag: 0.2, graze: 0, rest: [4, 9], go: 0.6, R: 0.62, heavy: true, look: 0.42 }, airavata: { v: 1.05, a: 0.3, graze: 0, rest: [5, 11], go: 0.55, R: 0.62, heavy: true, look: 0.42 },
    lion: { v: 1.02, a: 0.36, lag: 0.2, stalk: { v: 1.35, a: 0.42, p: 0.28, far: [3, 6] }, graze: 0, rest: [2.5, 7], go: 0.72, R: 0.75 }, tiger: { v: 1.1, a: 0.38, lag: 0.19, stalk: { v: 1.45, a: 0.42, p: 0.36, far: [3, 7] }, graze: 0, rest: [2, 6], go: 0.78, R: 0.75 },
    monkey: { v: 0.8, a: 0.4, lag: 0.68, run: { v: 2.5, a: 0.6, duty: 0.36, lift: 0.05, p: 0.42, far: [2, 5] }, graze: 0, rest: [1.2, 4], go: 0.5, R: 0.5, sit: 0.4, climb: 0.22 },
    squirrel: { v: 1.1, a: 0.6, run: { v: 1.3, a: 0.62, duty: 0.28, lift: 0.06, p: 1, far: [0.7, 3.2] }, graze: 0, rest: [0.7, 2.4], go: 0.8, R: 0.4, climb: 0.22 },
    turtle: { v: 0.07, a: 0.5, graze: 0, rest: [4, 12], go: 0.6, R: 0.5, look: 0.5 }, serpent: { v: 0.16, a: 0, graze: 0, rest: [12, 26], go: 0.3, R: 1 },
  };
  /** How each kind carries itself, on top of where its feet go.
   * carry: neck lower (+) or higher (-) than at rest while it walks; nod: the head goes down and up, `per` times a stride; sway: the head swings from side to side; hip: the body rolls over the legs that carry it; bob: the back rises and falls;
   * pitch: rump and shoulders rise in turn; rump: the hind end is carried higher; high: how high the feet are lifted; tail: how high the tail is held walking, tailRun at speed, tailRest standing; blade: a cat's shoulder blades. */
  const GAIT = {
    cow: { carry: 0.16, nod: 0.05, per: 2, sway: 0.03, hip: 0.026, bob: 0.004, high: 0.75 }, ox: { carry: 0.22, nod: 0.04, per: 2, sway: 0.05, hip: 0.03, high: 0.7 }, nandi: { carry: 0.03, nod: 0.03, per: 2, sway: 0.03, hip: 0.032, high: 0.75 }, yak: { carry: 0.34, nod: 0.025, per: 2, sway: 0.07, hip: 0.036, high: 0.6, tail: 0.25 },
    horse: { carry: 0.05, nod: 0.085, per: 2, sway: 0.012, hip: 0.012, bob: 0.014, high: 1.15, tail: 0.22, tailRun: 0.95 }, camel: { carry: 0.05, nod: 0.12, per: 2, at: 1.4, sway: 0.02, hip: 0.045, pitch: 0.02, high: 0.85 },
    deer: { carry: -0.06, nod: 0.09, per: 2, sway: 0.01, hip: 0.006, bob: 0.01, high: 1.5, tail: 0.3, tailRun: 2.1 }, spotteddeer: { carry: 0.06, nod: 0.11, per: 2, sway: 0.01, hip: 0.006, bob: 0.01, high: 1.4, tail: 0.5, tailRun: 2.3 }, muskdeer: { carry: 0.14, nod: 0.05, per: 2, hip: 0.008, bob: 0.02, rump: 0.07, high: 1.55 },
    goat: { carry: -0.1, nod: 0.05, per: 2, sway: 0.03, hip: 0.018, bob: 0.02, pitch: 0.02, high: 1.25, tail: 0.9, tailRun: 1.3, tailRest: 0.6 }, elephant: { carry: 0.02, nod: 0.03, per: 1, sway: 0.05, hip: 0.024, high: 0.55 }, airavata: { carry: -0.05, nod: 0.025, per: 1, sway: 0.03, hip: 0.018, high: 0.6 },
    lion: { carry: 0.2, nod: 0.03, per: 2, sway: 0.075, hip: 0.026, high: 0.75, tail: -0.05, blade: 0.03 }, tiger: { carry: 0.3, nod: 0.018, per: 2, sway: 0.035, hip: 0.02, high: 0.7, tail: 0.18, blade: 0.038 },
    monkey: { carry: -0.12, nod: 0.03, per: 2, sway: 0.03, hip: 0.035, bob: 0.012, rump: 0.06, high: 1.2, tail: 0.5, tailRun: 0.7 }, squirrel: { tail: 0.35, tailRun: -0.5, tailRest: 0.1 },
  };
  /** Small things each kind does while it stands, and how often. Legs are moved foot by foot, so the others keep standing where they are. */
  const HABIT = { horse: [['paw', 0.3]], ox: [['paw', 0.16]], nandi: [['paw', 0.1]], deer: [['stamp', 0.3]], spotteddeer: [['stamp', 0.34]], muskdeer: [['stamp', 0.25]], goat: [['rear', 0.16], ['shiver', 0.15], ['stamp', 0.12]], lion: [['bow', 0.2], ['shiver', 0.14]], tiger: [['bow', 0.24], ['shiver', 0.12]], monkey: [['stand', 0.3], ['shiver', 0.1]], yak: [['shiver', 0.2]], cow: [['shiver', 0.12]], camel: [['stamp', 0.08]] };
  const GRASS = new Set(['cow', 'deer', 'spotteddeer', 'goat', 'yak', 'horse', 'camel']), DROPS = [0xffffff, 0xdff0f8, 0xc8e2ee], DRINK = 0.42;
  const LAST = { paw: 2.6, stamp: 1.5, bow: 3.6, rear: 2.6, stand: 3.4, shiver: 0.9 }, sm3 = (u, a, b) => { const t = clamp((u - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  /** One creature that lives in an area. o: { key, x, z, s, ry, area {x, z, rx, rz}, H(x, z) the visible ground, ok(x, z), calm, tree } */
  function beast(o, r) {
    const k = o.key.split('/')[0], meta = kindOf(o.key).meta, W = { ...(LIFE[k] || LIFE.cow) }, G = GAIT[k] || {}, stay = o.calm || !LIFE[k], long = meta.len * o.s, R = long * W.R, hipZ = (meta.len / 1.15) * 0.33 * o.s, wide = meta.wid * 0.3 * o.s, snake = k === 'serpent', hop = k === 'squirrel', run = W.run, t0 = 0.92 + r() * 0.12, H = o.H; if (o.age === 2) W.v *= 0.86; // short legs, quick steps
    Object.assign(o, { seed: r() * 40, phase: r() * TAU, amp: 0, neck: 0, head: 0, yaw: 0, neckB: 0, headB: 0, yawB: 0, real: 0, y: H(o.x, o.z), ry: o.ry ?? r() * TAU, st: 'look', until: r() * 4, look: 0, v: 0, w: 0, bend: 0, run: 0, duty: DUTY, fail: 0, jam: 0, pen: 0, calmAt: 0, open: 0, lag: W.lag, tail: 0, act: null, hx: 0, model: o.key, tone: new THREE.Color(t0, t0 * (0.98 + r() * 0.03), t0 * (0.96 + r() * 0.04)) }); o.ground = o.y; o.parts = partsOf(o.key, o.s); if (W.graze && o.pasture?.length) o.chest = hipZ + meta.wid * 0.2 * o.s;
    const coil = o.parts, line = snake ? Array.from({ length: 9 }, (_, i) => [(0.75 - i * 0.4) * o.s, 0.2 * o.s]) : null;
    /** Four feet on the ground: the body lies along the slope between them. */
    /** A habit in progress bends what the body would do otherwise. */
    const habits = (dt, t, busy) => {
      if (stay && !o.calm) return; let a = o.act; o.up = 0; if (!a) { if (busy || !HABIT[k] || o.age === 2 && k !== 'goat' && k !== 'monkey' || t < (o.habit ??= t + 2 + r() * 9)) return; o.habit = t + 5 + r() * 12; const e = r(); let q = 0, n = null; for (const [name, p] of HABIT[k]) if (!n && e < (q += p * 2)) n = name; if (!n || o.calm && n !== 'shiver' || !o.feet?.on || o.feet.some((f) => f?.sw)) return; a = o.act = { n, u: 0, i: r() < 0.5 ? 1 : 3 }; }
      a.u += dt; const T = LAST[a.n], u = a.u / T, F = o.feet; if (u >= 1 || busy || !F?.on) { o.act = null; for (const f of F || []) if (f && !f.sw) f.fold = f.up = 0; return; }
      const h = meta.hip, hump = sm3(u, 0, 0.25) * (1 - sm3(u, 0.75, 1)), foot = (i, dz, fold, up) => { const f = F[i]; if (!f || f.sw) return; f.dz += dz * h; f.fold = fold; f.up = up * h; };
      if (a.n === 'paw') { const c = Math.sin(a.u * 7.5) * hump, d = Math.max(0, Math.cos(a.u * 7.5)) * hump; foot(a.i, c * 0.2 + hump * 0.06, d * 0.55, d * 0.06); o.neck += 0.22 * hump; o.head += 0.15 * hump; }
      else if (a.n === 'stamp') { const p = (u * 2) % 1, l = sm3(p, 0.05, 0.4) * (1 - sm3(p, 0.62, 0.72)); foot(a.i, l * 0.06, l * 0.75, l * 0.09); o.neck -= 0.14 * hump; o.act.tail = 1; }
      else if (a.n === 'bow') { foot(1, hump * 0.34, 0, 0); foot(3, hump * 0.34, 0, 0); o.tilt += 0.2 * hump; o.neck -= 0.3 * hump; o.head -= 0.2 * hump; o.up = -0.04 * h * hump; o.act.tail = 0.9 * hump; }
      else if (a.n === 'shiver') { const e = Math.sin(PI * u); o.roll += Math.sin(a.u * 34) * 0.05 * e; o.yaw += Math.sin(a.u * 34 + 1) * 0.28 * e; }
      else { const top = a.n === 'rear' ? 0.62 : 0.95, e = sm3(u, 0, 0.28) * (1 - sm3(u, 0.72, 1)); o.rear = top * e; foot(1, 0.12 * e, 0.95 * e, 0.12 * e); foot(3, 0.05 * e, 0.75 * e, 0.1 * e); foot(0, -0.8 * Math.sin(o.rear), 0.08 * e, 0); foot(2, -0.74 * Math.sin(o.rear), 0.08 * e, 0); o.neck += top * 0.55 * e; o.head += top * 0.3 * e; if (a.n === 'stand') o.yaw += Math.sin(t * 1.3 + o.seed) * 0.7 * e; }
    };
    const stand = () => { const s = Math.sin(o.ry), c = Math.cos(o.ry), f = H(o.x + s * hipZ, o.z + c * hipZ), b = H(o.x - s * hipZ, o.z - c * hipZ), l = H(o.x + c * wide, o.z - s * wide), q = H(o.x - c * wide, o.z + s * wide); o.ground = (f + b) / 2 + (k === 'turtle' ? 0.025 : 0); o.pitch = snake ? 0 : Math.atan2(b - f, 2 * hipZ); o.lean = snake ? 0 : Math.atan2(l - q, 2 * wide); o.y = o.ground; o.roll = o.lean; };
    // the herd is placed before the land is finished: whoever stands in something begins on the nearest open ground
    const settleIn = () => { o.placed = true; if (stay) return; /* free ground, and a way to walk on from there */ const leads = (x, z, h) => { const X = o.x, Z = o.z, Y = o.ry; o.x = x; o.z = z; o.ry = h; let ok = false; for (let i = 0; i < 9 && !ok; i++) { const a = h + (i - 4) * 0.35, d = long * (1.5 - (i % 3) * 0.2), tx = x + Math.sin(a) * d, tz = z + Math.cos(a) * d; ok = Math.hypot((tx - o.area.x) / o.area.rx, (tz - o.area.z) / o.area.rz) < 1.5 && plan(o, across(tx, tz), tz, R, long); } o.x = X; o.z = Z; o.ry = Y; return ok; }, cost = (x, z, h) => { const p = pen(o, x, z, h); return p > 0.01 ? 1 + p : leads(x, z, h) ? 0 : 0.5; }; let best = cost(o.x, o.z, o.ry), bx = o.x, bz = o.z, bh = o.ry; for (let q = 1; q < 330 && best > 0; q++) { const a = q * 2.4, d = 0.3 * Math.sqrt(q), x = o.x + Math.cos(a) * d, z = o.z + Math.sin(a) * d, h = o.ry + q * 0.7, p = cost(x, z, h); if (p < best) { best = p; bx = x; bz = z; bh = h; } } o.x = bx; o.z = bz; o.ry = bh; o.pen = pen(o, bx, bz, bh); stand(); o.put(); };
    /** Set out for a place, if the way there is open. */
    const set = (x, z, how, t, tight = 1) => { const td = across(x, z), rad = R * tight * (how === 'run' && !hop ? 1.5 : 1); if (!plan(o, td, z, rad, long)) return false; o.td = td; o.tz = z; o.R = rad; o.st = how; o.until = t + 45; o.jam = 0; o.feed = null; return true; };
    /** Is the mouth at the grass? Otherwise go to a pasture; false if there is no way to one. */
    const mouth = (meta.mouth || 0) * o.s, bite = (g) => Math.hypot(g.x - o.x, g.z - o.z) - (g.r - 0.1 + mouth);
    const feed = (t) => { const L = o.pasture; if (!L?.length) return false; for (const g of L) if (Math.abs(bite(g)) < 0.12 && gap(o.ry, Math.atan2(g.x - o.x, g.z - o.z)) < 0.1) { o.st = 'graze'; return true; }
      const s0 = Math.floor(r() * L.length); for (let i = 0; i < L.length * 4; i++) { const g = L[(s0 + i) % L.length], a = Math.atan2(o.x - g.x, o.z - g.z) + (i < L.length ? 0 : (r() - 0.5) * 3.6), d = g.r + mouth, x = g.x + Math.sin(a) * d, z = g.z + Math.cos(a) * d; if (pen(o, x, z, a + PI) > 0.01) continue; const e = d + 0.3; if (Math.hypot(x - o.x, z - o.z) < 0.5 || set(g.x + Math.sin(a) * e, g.z + Math.cos(a) * e, 'walk', t, i > L.length * 2 ? 0.6 : 1)) { if (o.st !== 'walk') { o.st = 'near'; o.until = t + 8; } o.feed = g; return true; } } return false; };
    const wander = (t) => { const tight = o.fail > 1 ? 0.5 : 1; for (let i = 0; i < 12; i++) { const m = o.mother && !o.mother.climb && !o.mother.leap ? o.mother : null, a = r() * TAU, q = Math.sqrt(r()) * (1.4 + o.fail * 0.3), x = m ? m.x + Math.cos(a) * (0.7 + q) : o.area.x + Math.cos(a) * q * o.area.rx, z = m ? m.z + Math.sin(a) * (0.7 + q) : o.area.z + Math.sin(a) * q * o.area.rz; if (Math.hypot(x - o.x, z - o.z) > long * 0.8 && set(x, z, 'walk', t, tight)) return true; } return false; };
    /** A longer way beside the path at speed, never far from its own land. `from`: someone to get away from. */
    const dash = (t, how, W1, from) => { const d0 = across(o.x, o.z), sd = Math.sign(d0); for (let i = 0; i < 22; i++) { const e = from ? Math.sign(o.z - from.z || 1) * (i > 7 ? -1 : 1) : r() < 0.5 ? 1 : -1, far = W1.far[0] + r() * (W1.far[1] - W1.far[0]) * (1 - i / 34), z = o.z + e * far * (run && !hop && k !== 'monkey' && k !== 'goat' ? 1 : 0.4 + 0.6 * r()); if (Math.abs(z - o.area.z) > (W1.far[1] > 8 ? 19 : 6.5)) continue; const d = sd * clamp(Math.abs(d0) + (from ? 0.8 + r() * 2 : (r() - 0.5) * (4 + i * 0.3)), 3.3 + long * 0.3, 11); if (set(pathX(z) + d, z, how, t)) return true; } return false; };
    /** A person is close: step aside, away from the path. */
    const giveWay = (p, t) => { const d0 = across(o.x, o.z), sd = Math.sign(d0); for (let i = 0; i < 10; i++) { const z = o.z + (r() - 0.35) * 2.4 * Math.sign(o.z - p.z || 1), d = d0 + sd * (0.7 + r() * 1.8); if (set(pathX(z) + d, z, 'walk', t, i > 4 ? 0.5 : 1)) return true; } return false; };

    /* up a tree and down again: a chain of poses, each with a place, the way the head points and the way the back points */
    const T = o.tree, ringAt = (y) => { let i = 0; while (i < 5 && T.rings[i + 1].y < y) i++; const A = T.rings[i], B = T.rings[i + 1], u = clamp((y - A.y) / (B.y - A.y), 0, 1); return [A.x + (B.x - A.x) * u, A.z + (B.z - A.z) * u, (A.r + (B.r - A.r) * u) * 1.12]; };
    const pose = (x, y, z, f, u, dur, more) => { const zz = f.clone().normalize(), xx = new V().crossVectors(u, zz).normalize(), yy = new V().crossVectors(zz, xx); return { p: new V(x, y, z), q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(xx, yy, zz)), dur, ...more }; };
    const foot = () => { const a = T.az + o.side * 0.95, [x, z, q] = ringAt(T.rings[0].y + 0.25), d = q + long * 0.62 + 0.3; return [x + Math.sin(a) * d, z + Math.cos(a) * d, a]; };
    const toTree = (t) => { if (T.busy) return false; for (const e of r() < 0.5 ? [1, -1] : [-1, 1]) { o.side = e; const [x, z, a] = foot(); if (pen(o, x, z, a + PI) > 0.02) continue; if (Math.hypot(x - o.x, z - o.z) < 0.35 || set(x, z, run && r() < 0.7 ? 'run' : 'walk', t, 0.7)) { o.toTree = true; T.busy = o; if (o.st !== 'walk' && o.st !== 'run') climb(); return true; } } return false; };
    function climb() {
      const [fx, fz, a] = foot(), n = new V(Math.sin(a), 0, Math.cos(a)), up = new V(0, 1, 0), dn = new V(0, -1, 0), g = H(fx, fz), on = (y, f, dur, m) => { const [x, z, q] = ringAt(y); return pose(x + n.x * q, y, z + n.z * q, f, n, dur, m); }, low1 = g + long * 0.55, L = [{ p: new V(o.x, o.y, o.z), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(o.pitch || 0, o.ry, o.roll || 0, 'YXZ')), dur: 0 }, pose(fx, g, fz, n.clone().negate(), up, 0.5)], pace = hop ? 1.3 : 0.95;
      const rise = (y0, y1, f) => { const m = Math.max(1, Math.ceil(Math.abs(y1 - y0) / 0.4)); for (let i = 1; i <= m; i++) L.push(on(y0 + ((y1 - y0) * i) / m, f, Math.abs(y1 - y0) / m / pace)); };
      L.push(on(low1, up, 0.45)); if (hop) { const y1 = g + 1.5 + r() * 0.8; rise(low1, y1, up); L.push(on(y1, up, 1.5 + r() * 3, { rest: 1 })); L.push(on(y1, new V(Math.cos(a), 0, -Math.sin(a)), 0.3)); L.push(on(y1, dn, 0.3)); rise(y1, low1, dn); L.push(pose(fx, g, fz, n, up, 0.4)); }
      else {
        const b = new V().subVectors(T.e, T.a), f = b.clone().normalize(), out = f.clone().negate(), at = (u, dir, dur, m) => pose(T.a.x + b.x * u, T.a.y + b.y * u + T.w * 0.95, T.a.z + b.z * u, dir, up, dur, m), y1 = Math.max(low1 + 0.1, T.a.y - 0.12), seat = 0.66 + r() * 0.12, turnTo = new V(f.z, 0, -f.x).multiplyScalar(r() < 0.5 ? 1 : -1);
        rise(low1, y1, up); L.push(at(0.34, f, 0.7), at(seat, f, 1.1), at(seat, f, 0.8 + r() * 1.5, { rest: 1 }), at(seat, turnTo, 0.45), at(seat, turnTo, 5 + r() * 9, { rest: 1, sit: 1 })); void out; // the way down is a jump, see `spring`
      }
      o.climb = { L, i: 1, u: 0, leap: !hop, foot: [fx, fz] }; o.st = 'climb'; o.toTree = false; o.v = 0; o.run = 0; o.q = new THREE.Quaternion();
    }
    const climbing = (dt, t) => {
      const c = o.climb, A = c.L[c.i - 1], B = c.L[c.i]; c.u += dt / Math.max(0.01, B.dur); const u = Math.min(1, c.u), e = B.rest ? 1 : u, x = o.x, y = o.y, z = o.z; o.x = A.p.x + (B.p.x - A.p.x) * e; o.y = A.p.y + (B.p.y - A.p.y) * e; o.z = A.p.z + (B.p.z - A.p.z) * e; o.q.slerpQuaternions(A.q, B.q, e); const go = Math.hypot(o.x - x, o.y - y, o.z - z);
      o.duty = DUTY; o.run = damp(o.run, 0, 8, dt); o.amp = damp(o.amp, dt && go / dt > 0.05 ? 0.42 : 0, 9, dt); o.phase += (TAU * go * DUTY) / (2 * meta.hip * 0.92 * o.s * Math.tan(Math.max(0.12, o.amp))); o.model = B.sit ? 'monkey/sit' : o.key; o.ground = H(o.x, o.z); o.neck = damp(o.neck, 0, 4, dt); o.head = damp(o.head, 0, 4, dt); o.bend = damp(o.bend, 0, 5, dt); o.yaw = damp(o.yaw, B.rest ? Math.sin(t * 0.8 + o.seed) * 0.8 : 0, 3, dt); o.tilt = 0; o.lift = 0;
      if (c.u >= 1) { c.i++; c.u = 0; if (c.i >= c.L.length && c.leap) return void spring(t); if (c.i >= c.L.length) { const last = c.L[c.L.length - 1], f = new V(0, 0, 1).applyQuaternion(last.q); o.ry = Math.atan2(f.x, f.z); o.climb = o.q = null; if (o.feet) o.feet.on = false; T.busy = null; o.st = 'look'; o.until = t + 0.4 + r(); o.model = o.key; o.w = 0; stand(); o.pen = pen(o, o.x, o.z, o.ry); } }
    };
    /** Down from the branch: it looks where to land, crouches, throws itself off, stretches in the air, takes the fall with bent legs and bounds away. */
    function spring(t) {
      const x = o.x, z = o.z, y = o.y, c = o.climb, clearWay = (a, d) => { for (let i = 3; i < 9; i++) { const u = i / 9, px = x + Math.sin(a) * d * u, pz = z + Math.cos(a) * d * u; if (space.room(px, pz) < 0.18) return false; } return true; }; let best = null; const f = new V(0, 0, 1).applyQuaternion(o.q), h0 = Math.atan2(f.x, f.z);
      for (let i = 0; i < 90 && !best; i++) { const a = h0 + (i % 2 ? 1 : -1) * (i < 26 ? i * 0.13 + r() * 0.2 : r() * PI), d = i < 26 ? 1.3 + r() * 1.5 : 0.9 + r() * 2.5, tx = x + Math.sin(a) * d, tz = z + Math.cos(a) * d; if (pen(o, tx, tz, a, 0.05) > 0.005 || !clearWay(a, d)) continue; const m = nearestPerson(tx, tz); if (m.who && (m.then < 1.4 || m.d < 1.8)) continue; best = [tx, tz, a, d]; }
      if (!best) { if (++c.wait < 9 || c.wait === undefined || Number.isNaN(c.wait)) { c.wait = c.wait || 1; c.i = c.L.length - 1; c.u = 0; c.L[c.i] = { ...c.L[c.i], dur: 1.2 }; return; } const [fx, fz] = c.foot, a = Math.atan2(fx - x, fz - z); best = [fx, fz, a, Math.hypot(fx - x, fz - z)]; } // the place where it went up is kept free for it
      const [tx, tz, a, d] = best, gy = H(tx, tz), up = 1.7, T1 = (up + Math.sqrt(up * up + 2 * 9.8 * Math.max(0.1, y - gy))) / 9.8; o.leap = { x, y, z, tx, tz, gy, a, h0, up, T1, v: d / T1, u: -0.95 }; o.climb = o.q = null; o.ry = h0; o.pitch = o.roll = o.lean = 0; o.model = o.key; T.busy = null; if (!o.feet) tread(o, meta, 0, W.a); o.feet.on = true; o.act = null; o.neck = o.head = o.yaw = 0;
    }
    const leaping = (dt, t) => {
      const j = o.leap, F = o.feet, hip = meta.hip; j.u += dt; const u = j.u, legs = (fz, hz, fold, up) => F.forEach((f, i) => { if (!f) return; f.dx = 0; f.tw = 0; f.dz = (i % 2 ? fz : hz) * hip; f.fold = fold; f.up = up * hip; f.sw = false; }); o.run = 0; o.amp = 0; o.lift = 0; o.bend = 0; o.tilt = o.tiltB = 0; o.rear = 0; let low = 0;
      if (u < 0) { const e = sm3(u, -0.95, -0.55), c = sm3(u, -0.5, -0.12); o.ry = j.h0 + off(j.h0, j.a) * e; low = 0.34 * c; legs(0, 0, 0.75 * c, 0.34 * c); o.y = j.y - low * hip * o.s; o.pitch = 0.16 * c; o.neck = 0.25 * c; o.tail = 0.4; o.ground = H(o.x, o.z); } // turns to the open side, looks down, gathers itself
      else if (u < j.T1) { const e = u / j.T1, vy = j.up - 9.8 * u; o.ry = j.a; o.x = j.x + Math.sin(j.a) * j.v * u; o.z = j.z + Math.cos(j.a) * j.v * u; o.y = j.y + j.up * u - 4.9 * u * u; o.ground = H(o.x, o.z); const off1 = 1 - sm3(e, 0, 0.3), down = sm3(e, 0.45, 0.95); o.pitch = -0.3 * off1 + 0.42 * sm3(e, 0.15, 0.6) * (1 - down) + 0.1 * down; legs(0.42 * off1 + 0.3 * down, -0.62 * off1 + 0.22 * down, 0.5 * sm3(e, 0.1, 0.4) * (1 - down), 0); o.neck = -0.2 * down - 0.1; o.tail = 0.9 - 0.4 * down; void vy; }
      else { const e = (u - j.T1) / 0.5; o.x = j.tx; o.z = j.tz; o.ground = o.y = H(o.x, o.z); low = 0.36 * sm3(e, 0, 0.25) * (1 - sm3(e, 0.4, 1)); legs(0.3 * (1 - sm3(e, 0.4, 1)), 0.22 * (1 - sm3(e, 0.4, 1)), 0.8 * low / 0.36, low); o.y -= low * hip * o.s; o.pitch = 0.1 * (1 - sm3(e, 0, 0.5)); o.neck = 0.1 * (1 - e); o.tail = 0.5;
        if (e >= 1) { o.leap = null; F.on = false; o.v = o.w = 0; o.neckB = o.headB = o.yawB = 0; stand(); o.pen = pen(o, o.x, o.z, o.ry); o.st = 'look'; o.until = t + 0.15; if (dash(t, 'run', run)) o.v = 0.6; } }
    };
    /* what they do for one another and with water: a young one drinks at its mother, a monkey cleans the fur of another, an elephant fills its trunk and showers itself.
     * job: { n, with, x, z, ry the place and direction, bx, bz where it comes from and goes back to, left: seconds } */
    const quiet = (m) => m && !m.job && !m.climb && !m.leap && !m.toTree && !m.act && m.placed && (m.st === 'look' || m.st === 'sit' || m.st === 'graze') && !(m.v > 0.02) && !(m.hold > clock);
    const begin = (n, m, x, z, ry, back, left, t) => { const bx = x - Math.sin(ry) * back, bz = z - Math.cos(ry) * back; if (pen(o, bx, bz, ry, 0.02) > 0.015) return false; if (pressed(m, x, z, ry) > 0.02) return false; if (Math.hypot(bx - o.x, bz - o.z) > 0.35 && !set(bx, bz, 'walk', t, 0.45)) return false; o.job = { n, with: m, x, z, ry, bx, bz, left, at: 'way', u: 0, x0: m?.x, z0: m?.z }; if (m) { m.hold = t + 14; } return true; };
    /** How it would touch things there: whoever it is busy with does not count, nor, for an elephant at the water, its trunk over the rim. */
    const pressed = (m, x, z, ry) => { const was = o.parts; if (meta.trunk) o.parts = was.filter(([f, q]) => f + q < 1.6 * o.s); beside = m; const p = pen(o, x, z, ry); beside = null; o.parts = was; return p; };
    const udder = meta.legs && !meta.trunk ? 1 : 0;
    /** Is there something of this kind to do now? */
    const offer = (t) => {
      if (stay || o.calm || o.job || o.hold > t || t < (o.next2 ??= t + 1 + r() * 3)) return false; o.next2 = t + 6 + r() * 5;
      if (o.age === 2 && GRASS.has(k) && o.mother && udder && quiet(o.mother) && !o.mother.calm) { // to the flank of its mother, from ahead, the head under her
        const m = o.mother, M = kindOf(m.key).meta, S = Math.sin(m.ry), C = Math.cos(m.ry), first = (C * (o.x - m.x) - S * (o.z - m.z)) > 0 ? 1 : -1;
        for (const sd of [first, -first]) { const ux = sd * 0.03 * m.s, uz = M.legs[0][1] * 0.62 * m.s, X = m.x + C * ux + S * uz, Z = m.z - S * ux + C * uz, h = m.ry + PI + sd * 0.95, d = (meta.hz + 0.1) * o.s * 1.06; if (begin('drink', m, X - Math.sin(h) * d, Z - Math.cos(h) * d, h, 0.55 * long + 0.1, 22 + r() * 14, t)) { o.job.sd = sd; return true; } }
      }
      if (k === 'monkey') { const m = (o.mates || []).find((q) => q !== o && q.key === o.key && quiet(q) && Math.hypot(q.x - o.x, q.z - o.z) < 6); if (m) { const d = 0.2 * m.s + 0.3 * o.s, X = m.x - Math.sin(m.ry) * d - Math.cos(m.ry) * 0.07, Z = m.z - Math.cos(m.ry) * d + Math.sin(m.ry) * 0.07; if (begin('groom', m, X, Z, m.ry, 0.4, 14 + r() * 12, t)) { m.st = 'sit'; m.model = 'monkey/sit'; return true; } } }
      if (meta.trunk && o.pond) { const w = o.pond; for (let i = 0; i < 26; i++) { const a = Math.atan2(o.x - w.x, o.z - w.z) + (i % 2 ? 1 : -1) * i * 0.11, d = w.r + 1.78 * o.s; if (begin('bathe', null, w.x + Math.sin(a) * d, w.z + Math.cos(a) * d, a + PI, 1.32 * o.s, 30 + r() * 12, t)) return true; } }
      return false;
    };
    const done = (t) => { const j = o.job; if (j.with) j.with.hold = 0; o.job = null; o.model = o.key; o.next2 = t + (o.age === 2 || meta.trunk ? 3 : 7) + r() * 6; o.st = 'look'; o.until = t + 0.4; o.pen = pen(o, o.x, o.z, o.ry); o.open = damp(o.open, 0, 1, 0); if (o.feet) o.feet.on = o.feet.on && k !== 'monkey'; };
    const TIP = [0, 0, 0];
    /** Where the end of the trunk is; the same chain as in the shader. */
    const trunkTip = () => { const calf = o.age === 2; let y = meta.hy - 0.36 * (calf ? 1.3 : 1), z = meta.hz + 0.42 * (calf ? 1.12 : 1); for (let i = 0; i < 10; i++) { const u = (i + 0.5) / 10, a = 0.62 * (1 - u) * (1 - u) - 0.1 + 1.5 * sm3(u, 0.74, 1.04) + o.open * (0.45 * u + 1.1 * u * u - 0.65 * sm3(u, 0.65, 1)) - o.head * 0.8 * u; const f = calf ? 0.147 : 0.16; y -= Math.cos(a) * f; z += Math.sin(a) * f; } const c = Math.cos(o.neck), s = Math.sin(o.neck), ey = y - meta.piv[0], ez = z - meta.piv[1]; y = (meta.piv[0] + ey * c - ez * s) * o.s; z = (meta.piv[1] + ey * s + ez * c) * o.s; TIP[0] = o.x + Math.sin(o.ry) * z; TIP[1] = o.y + y; TIP[2] = o.z + Math.cos(o.ry) * z; return TIP; };
    /** Goes on with it; false while it is still walking there in the usual way. */
    const working = (dt, t) => {
      const j = o.job, m = j.with; if (m) { if (m.v > 0.05 || m.climb || m.st === 'walk' || m.st === 'run' || Math.hypot(m.x - j.x0, m.z - j.z0) > 0.08) { if (j.at === 'way') { done(t); return false; } j.at = 'back'; } else if (j.at !== 'back') m.hold = t + 2; }
      if (j.at === 'way') { if (o.st === 'run') { done(t); return false; } if (o.st === 'walk') return false; if (Math.hypot(o.x - j.bx, o.z - j.bz) > 0.55 * long + 0.45) { done(t); return false; } j.at = 'to'; j.u = 0; }
      j.u += dt; const back = j.at === 'back', tx = back ? j.bx : j.x, tz = back ? j.bz : j.z, e = off(o.ry, j.ry), dx = tx - o.x, dz = tz - o.z, d = Math.hypot(dx, dz), top = W.heavy ? 0.3 : 0.34, sw = W.heavy ? 0.3 : 0.9; let still = true;
      if (j.at !== 'act') { still = false; o.tw = damp(o.tw || 0, clamp(e * 2, -sw, sw), 5, dt); o.nv = damp(o.nv || 0, Math.abs(e) < 0.5 || d > 0.6 ? Math.min(top, 0.05 + d * 1.3) : 0, 4, dt); o.ry += Math.abs(o.tw * dt) > Math.abs(e) ? e : o.tw * dt; const f = d > 1e-4 ? Math.min(1, (o.nv * dt) / d) : 1; const p = pressed(m, o.x + dx * f, o.z + dz * f, o.ry); if (p > 0.03 && p > (j.pen ?? 0) + 1e-5) { if (back || j.u > 6) { done(t); return true; } } else { o.x += dx * f; o.z += dz * f; j.pen = p; } if (d < 0.015 && Math.abs(e) < 0.04) { if (back) { done(t); return true; } j.at = 'act'; j.u = 0; } else if (j.u > 12) { done(t); return true; } }
      else if (j.u > j.left) { j.at = 'back'; j.u = 0; if (k === 'monkey') o.model = o.key; }
      const on = j.at === 'act'; let neck = 0, head = 0, open = 0, tail = 0, yaw = 0;
      if (j.n === 'drink') { const near = 1 - clamp(d / (0.4 * long), 0, 1), w = back ? near * 0.5 : near, suck = on ? Math.sin(t * 9) * 0.03 : 0, butt = on && Math.sin(t * 0.9 + o.seed) > 0.93 ? 0.12 : 0; neck = (meta.neck || 0.8) * DRINK * w + suck * 0.5 - butt; head = -0.42 * w + suck; tail = on ? 0.45 + 0.35 * Math.sin(t * 3.1) : 0; }
      else if (j.n === 'groom') { if (on) { o.model = 'monkey/groom'; neck = 0.32 + 0.05 * Math.sin(t * 1.7); head = 0.16 + 0.05 * Math.sin(t * 2.3); yaw = 0.2 * Math.sin(t * 0.6); } }
      else if (on) { // fills the trunk, lifts it over its head and blows
        const c = j.u % 7.4; o.fan = damp(o.fan || 0, 0, 3, dt); if (c < 3) { neck = 0.13; open = 0.0; if (c > 1 && c < 2.7 && (j.g = (j.g || 0) + dt) > 0.3) { j.g = 0; const q = trunkTip(); ctx.bursts?.emit(p4.set(q[0], o.ground + 0.14, q[2]), { count: 2, up: 0.5, spread: 0.35, size: 0.045, life: 0.45, grav: 5, area: 0.08, areaY: 0.01, colors: DROPS }); } }
        else if (c < 6.4) { neck = -0.14; head = -0.16; open = 2.75; if (c > 4.3 && c < 5.9 && (j.g = (j.g || 0) + dt) > 0.035) { j.g = 0; const q = trunkTip(); p4.set(q[0], q[1] + 0.05, q[2]); ctx.bursts?.emit(p4, { count: low ? 3 : 6, up: 1.9, spread: 0.6, dir: [-Math.sin(o.ry) * 2.7 * o.s, 0, -Math.cos(o.ry) * 2.7 * o.s], size: 0.055, life: 1.25, grav: 5.5, drag: 0.4, area: 0.06, colors: DROPS }); if (Math.sin(t * 40) > 0.3) ctx.bursts?.emit(p4, { count: 1, up: 1.5, spread: 0.4, dir: [-Math.sin(o.ry) * 1.9 * o.s, 0, -Math.cos(o.ry) * 1.9 * o.s], size: 0.42, life: 0.8, grav: 1.5, kind: 1, area: 0.1, colors: DROPS }); } } }
      if (k !== 'monkey' || !on) tread(o, meta, dt, W.a); stand(); if (o.model !== o.key && k === 'monkey' && o.feet) o.feet.on = false; const q = 3; o.v = o.w = 0; o.st = 'look'; o.until = t + 1; o.amp = 0; o.lift = 0; o.run = damp(o.run, 0, 6, dt); o.tilt = 0; o.bend = damp(o.bend, 0, 3, dt); o.rock = damp(o.rock || 0, still ? 0 : 0.3, 4, dt);
      ease(o, 'neckB', neck, q, dt); ease(o, 'headB', head, q, dt); ease(o, 'yawB', yaw, q, dt); o.neck = o.neckB; o.head = o.headB; o.yaw = o.yawB; o.tail = damp(o.tail, tail, 6, dt); if (meta.trunk) ease(o, 'open', open, 4, dt); return true;
    };
    o.put = () => { if (o.leap) { const j = o.leap, ls = Math.sin(j.a), lc = Math.cos(j.a); mark(j.tx, j.tz, 0.34, o); for (const [f, q] of o.parts) mark(j.tx + ls * f, j.tz + lc * f, q + 0.04, o); if (o.y > o.ground + 0.9) return; } if (o.climb) { const [x, z, h] = foot(), hs = Math.sin(h), hc = Math.cos(h); mark(x, z, 0.36, o); if (!hop) for (const [f, q] of o.parts) mark(x + hs * f, z + hc * f, q + 0.05, o); if (o.y > o.ground + 0.9) return; } const s = Math.sin(o.ry), c = Math.cos(o.ry); for (const [f, q] of o.parts) mark(o.x + s * f, o.z + c * f, q, o); };
    o.step = (dt, t) => {
      if (o.pose) { // a monkey on its seat beside the road: it cleans the fur of the one before it, holds still for that, or looks about
        const g = o.pose === 'groom', w = Math.sin(t * 0.37 + o.seed) + Math.sin(t * 0.83 + o.seed * 2); o.placed = true; o.model = g ? 'monkey/groom' : 'monkey/sit'; o.y = o.ground = H(o.x, o.z); o.st = 'sit'; o.v = o.w = o.amp = 0; if (o.feet) o.feet.on = false;
        ease(o, 'neckB', g ? 0.32 + 0.05 * Math.sin(t * 1.7) : o.pose === 'still' ? 0.12 : 0, 3, dt); ease(o, 'headB', g ? 0.16 + 0.05 * Math.sin(t * 2.3) : 0.04 * w, 3, dt); ease(o, 'yawB', g ? 0.2 * Math.sin(t * 0.6) : (o.pose === 'still' ? 0.14 : 0.42) * w, 2.2, dt); o.neck = o.neckB; o.head = o.headB; o.yaw = o.yawB; return;
      }
      if (!o.placed) { const X = o.x, Z = o.z, Y = o.ry; settleIn(); if (o.start && o.pond && pressed(null, X, Z, Y) < 0.02) { o.x = X; o.z = Z; o.ry = Y; const e = 1.32 * o.s; o.job = { n: 'bathe', with: null, x: X, z: Z, ry: Y, bx: X - Math.sin(Y) * e, bz: Z - Math.cos(Y) * e, left: 40, at: 'act', u: 2.5 }; if (o.feet) o.feet.on = false; }
        if (o.start && o.age === 2 && udder && o.mother?.placed && !o.mother.job) { // the young one is already drinking when the traveller comes, on the side that faces the road
          const m = o.mother, M = kindOf(m.key).meta; let best = null; for (const mh of [m.ry, m.ry + PI / 2, m.ry - PI / 2, m.ry + PI]) for (const sd of [-1, 1]) { const S = Math.sin(mh), C = Math.cos(mh), ux = sd * 0.03 * m.s, uz = M.legs[0][1] * 0.62 * m.s, h = mh + PI + sd * 0.95, d = (meta.hz + 0.1) * o.s * 1.06, x = m.x + C * ux + S * uz - Math.sin(h) * d, z = m.z - S * ux + C * uz - Math.cos(h) * d, was = m.ry; if (pen(m, m.x, m.z, mh) > 0.01) continue; m.ry = mh; const e = 0.55 * long + 0.1, bx = x - Math.sin(h) * e, bz = z - Math.cos(h) * e, bad = pressed(m, x, z, h) > 0.02 || pen(o, bx, bz, h, 0.02) > 0.015; m.ry = was; if (bad) continue; const v = (z - m.z) - Math.sign(o.area.x - pathX(o.area.z)) * (x - m.x) * 0.5; if (!best || v > best.v) best = { v, mh, sd, x, z, h, bx, bz }; }
          if (best) { m.ry = best.mh; if (m.feet) m.feet.on = false; m.st = 'look'; m.hold = t + 14; o.x = best.x; o.z = best.z; o.ry = best.h; if (o.feet) o.feet.on = false; o.job = { n: 'drink', with: m, x: o.x, z: o.z, ry: o.ry, bx: best.bx, bz: best.bz, left: 45, at: 'act', u: 0, x0: m.x, z0: m.z, sd: best.sd }; }
        }
      } if (o.climb) return climbing(dt, t); if (o.leap) return leaping(dt, t); if (o.job && working(dt, t)) return; if (o.hold > t) o.until = Math.max(o.until, t + 0.5); const X0 = o.x, Z0 = o.z, R0 = o.ry;
      const moving = o.st === 'walk' || o.st === 'run' || o.st === 'stalk'; let watch = null;
      if (!o.calm && api.people.length) {
        const m = nearestPerson(o.x, o.z); if (m.who && m.d < 7) {
          if (m.d < 5.5) watch = m.who;
          if (W.shy && m.d < W.shy && m.then < W.shy * 0.85 && t > o.calmAt && o.st !== 'run' && !stay) { if (dash(t, 'run', run, m.who)) { o.calmAt = t + 14 + r() * 12; for (const q of o.mates || []) if (q !== o && q.alarm) q.alarm(m.who, t + 0.15 + r() * 0.5); } else o.calmAt = t + 1.5; }
          else if (!stay && !moving && m.d < 2.2 + long * 0.5 && m.in > 0.2 && t > o.calmAt) { o.calmAt = t + 5 + r() * 4; o.model = o.key; giveWay(m.who, t); }
        }
      }
      if (o.fright && t > o.fright.t) { const f = o.fright; o.fright = null; if (o.st !== 'run' && dash(t, 'run', run, f.p)) o.calmAt = t + 14 + r() * 12; }
      if (t > o.until && !o.job && !moving && offer(t)) { if (o.st !== 'walk') { o.st = 'look'; o.until = t + 1; } else o.model = o.key; }
      if (t > o.until) {
        if (o.toTree) { o.toTree = false; if (T.busy === o) T.busy = null; }
        const d = r(); o.model = o.key; if (moving || o.st === 'turn' || o.st === 'near') { o.st = 'look'; o.feed = null; } else if (!stay && d < W.go) {
          let ok = false; if (snake) { o.parts = line; ok = pen(o, o.x, o.z, o.ry) < 0.02 && wander(t); if (!ok) o.parts = coil; }
          else if (W.climb && T && r() < W.climb) ok = toTree(t); if (!ok && !snake) ok = (run && r() < run.p && dash(t, 'run', run)) || (W.stalk && r() < W.stalk.p && dash(t, 'stalk', W.stalk)) || wander(t);
          if (ok) o.fail = 0; else if (++o.fail > 1) { o.st = 'turn'; o.until = t + 5; o.goal = o.ry + (r() < 0.5 ? 1 : -1) * (0.9 + r()); } // nowhere to go from here: step round, then look again
        }
        if (o.st !== 'walk' && o.st !== 'run' && o.st !== 'stalk' && o.st !== 'turn' && o.st !== 'climb') { const e = r(); o.st = !o.calm && W.sit && e < W.sit ? 'sit' : 'look'; if (o.st === 'look' && !stay && e < W.graze && feed(t) && o.st !== 'graze') { o.look = 0; o.model = o.key; } else { if (o.st === 'sit') o.model = 'monkey/sit'; o.until = t + W.rest[0] + r() * (W.rest[1] - W.rest[0]) + (o.st === 'sit' ? 3 : 0) + (o.st === 'graze' ? 3 : 0); } }
        o.look = (r() * 2 - 1) * (o.calm ? 0.35 : 0.75);
      }
      let go = 0, want = 0, lead = 0; const swing = W.heavy ? 0.26 : meta.hip * o.s < 0.4 ? 0.9 : 0.5; let tw = 0; const fast = o.st === 'run' ? run : o.st === 'stalk' ? W.stalk : null, top = fast ? fast.v : W.v;
      if (o.st === 'walk' || fast) {
        const c = chase(o.x, o.z, o.td, o.tz, (o.R || R) * 1.2 + 0.4), e = off(o.ry, c.h), d = c.left; lead = clamp(e, -0.8, 0.8);
        if (d < 0.1 + 0.16 * long || (d < o.R * 1.1 && Math.abs(e) > 1.3)) { if (o.toTree) { climb(); return; } if (o.feed) { o.st = 'near'; o.until = t + 9; } else o.st = 'look'; if (!o.feed) o.until = t + W.rest[0] * 0.5 + r() * W.rest[0]; }
        else if (!snake || o.open > 0.96) { go = Math.min(top * (1 - 0.45 * Math.min(1, Math.abs(e) / 1.4)), W.v * 0.45 + d * (fast ? 1.15 : 0.9)); want = clamp(e * 2.4, -1, 1); }
      }
      if (o.neck > 0.3 * (meta.neck || 9) && o.neck > 0.3) go = 0; // first the head comes up, then the feet go
      if (o.st === 'near') { const g = o.feed, a = Math.atan2(g.x - o.x, g.z - o.z), e = off(o.ry, a), b = bite(g); if (Math.abs(e) < 0.06 && Math.abs(b) < 0.05) { o.st = 'graze'; o.until = t + W.rest[0] + 3 + r() * (W.rest[1] - W.rest[0]); o.look = (r() * 2 - 1) * 0.5; } else { tw = clamp(e * 1.6, -swing, swing); if (Math.abs(tw) < 0.1 && Math.abs(e) > 0.03) tw = 0.1 * Math.sign(e); o.tw = damp(o.tw || 0, tw, 4, dt); o.nv = damp(o.nv || 0, Math.abs(e) < 0.5 ? clamp(b * 1.2, -0.16, W.v * 0.7) : 0, 4, dt); const h = o.ry + (Math.abs(o.tw * dt) > Math.abs(e) ? e : o.tw * dt), v = o.nv, x = o.x + Math.sin(h) * v * dt, z = o.z + Math.cos(h) * v * dt, p = pen(o, x, z, h); if (p > 0.012 && p > o.pen + 1e-5) o.until = Math.min(o.until, t + 0.4); else { o.ry = h; o.x = x; o.z = z; o.pen = p; } stand(); } }
      if (snake) { const s = o.st === 'walk' ? 1 : 0; o.open = damp(o.open, s, 1.5, dt); if (!s && o.open < 0.05 && o.parts !== coil) o.parts = coil; }
      // the turn comes from walking along a curve, begins and ends gently, and the spine bends with it
      o.v = damp(o.v, go, W.heavy ? 1.5 : fast || (go > o.v && !hop) ? 2 : 2.8, dt); if (!go && o.v < 0.02) o.v = 0; o.w = damp(o.w, want / (o.R || R), 3, dt); const w = Math.min(1, o.v / W.v || 0);
      if (o.st === 'turn') { const e = off(o.ry, o.goal); tw = clamp(e * 1.6, -swing, swing); o.tw = damp(o.tw || 0, tw, 4, dt); const h = o.ry + o.tw * dt; if (pen(o, o.x, o.z, h) <= Math.max(0.01, o.pen)) o.ry = h; else o.until = t; stand(); if (Math.abs(e) < 0.08) o.until = t; }
      else if (o.v > 0.004) {
        const h = o.ry + o.w * o.v * dt, x = o.x + Math.sin(h) * o.v * dt, z = o.z + Math.cos(h) * o.v * dt, p = pen(o, x, z, h), hd = hard; if (p > 0.012 && p > o.pen) { o.pen = pen(o, o.x, o.z, o.ry); o.hard = hard; } // others may have come closer since
        if (p > 0.012 && (p > o.pen + 1e-5 || (hd > 0.012 && hd > (o.hard || 0) + 1e-5))) { o.jam += dt; o.v = damp(o.v, 0, 14, dt); if (o.jam > 0.4) { o.st = 'look'; o.until = t + 0.5 + r() * 1.2; o.fail++; o.jam = 0; } } // something is in the way: stop, think, take another way
        else { o.ry = h; o.x = x; o.z = z; o.pen = p; o.hard = hd; }
        stand();
      } else if (!o.stood) { o.stood = true; stand(); }
      if (o.st !== 'near') o.nv = 0; if (o.st !== 'near' && o.st !== 'turn') o.tw = 0; const gone = Math.hypot(o.x - X0, o.z - Z0), real = dt ? gone / dt : 0; o.real = damp(o.real || 0, real, 12, dt); // what follows depends on the ground really covered, never on what was only wished
      o.run = damp(o.run, hop ? (moving || o.v > 0.05 ? 1 : 0) : o.st === 'run' && o.v > W.v * 1.25 ? 1 : 0, 6, dt); const lope = o.run;
      o.bend = damp(o.bend, clamp(o.w * o.s * Math.min(1, w * 2), -0.75 / meta.len, 0.75 / meta.len) + clamp((o.tw || 0) * 0.35, -0.2, 0.2) / meta.len + (o.st === 'look' ? o.yaw * 0.12 / meta.len : 0), 2.6, dt); if (k === 'turtle' || snake) o.bend = 0; o.roll = (o.lean || 0) - clamp(o.w * o.v * o.v * 0.05, -0.1, 0.1);
      const wr = Math.min(1, o.real / W.v || 0), a0 = (W.stalk && o.v > W.v ? W.stalk.a : W.a) * Math.min(1, wr * 2.2) * Math.max(0.6, wr), a1 = run ? run.a * clamp(o.real / run.v, 0, 1) ** 0.4 : 0; o.amp = a0 + (a1 - a0) * lope; o.duty = DUTY + ((run ? run.duty : DUTY) - DUTY) * lope;
      if (meta.legs && lope <= 0.6) tread(o, meta, dt, W.stalk && o.v > W.v * 1.1 ? W.stalk.a : W.a); else { if (gone > 1e-5) o.phase += snake ? (5 * gone) / o.s : (TAU * gone * o.duty) / (2 * meta.hip * 0.92 * o.s * Math.tan(Math.max(0.05, o.amp)) * (k === 'turtle' ? 1.6 : 1)); if (o.feet) o.feet.on = false; } o.lift = o.amp * meta.hip * 0.05 * (1 - lope);
      o.high = G.high; if (k === 'turtle' && (o.tw || 0)) { o.phase += Math.abs(o.tw) * dt * 5; o.amp = Math.max(o.amp, Math.abs(o.tw) * 0.4); } void R0; if (!snake && k !== 'turtle') { o.rock = damp(o.rock || 0, Math.min(1, wr) * (1 - lope), 5, dt); o.roll += Math.sin(o.phase + (W.pace ? 0.4 : 1.1)) * o.rock * (G.hip || 0.012) + (W.heavy && !moving ? Math.sin(t * 0.85 + o.seed) * 0.012 : 0); } // the weight goes from side to side over the feet that carry it
      // in the leap of a gallop all four feet are off the ground for a moment
      let air = 0; if (lope > 0.3 && run) { const p = ((((o.phase / TAU) % 1) + 1) % 1), a = 0.5 + o.duty; if (p > a) air = Math.sin((PI * (p - a)) / (1 - a)) * run.lift * o.s * lope * Math.min(1, o.v / run.v * 1.3); } o.y = o.ground + air; o.tilt = o.tiltB = damp(o.tiltB || 0, lope * Math.sin(o.phase + 0.9) * (hop ? 0.16 : 0.075) * Math.min(1, w), 14, dt);
      const gz = o.st === 'graze' ? 1 : 0, on = o.st === 'walk' || o.st === 'run' || o.st === 'stalk' || o.st === 'near' || o.st === 'turn', face = watch && !gz ? clamp(off(o.ry, Math.atan2(watch.x - o.x, watch.z - o.z)), -1.1, 1.1) : 0, creep = o.st === 'stalk' ? 0.35 : 0; o.sitting = o.st === 'sit';
      const g = mind(o, meta, W, r, t, { gz, moving: on, watch, long: meta.hz * o.s + 0.25 * o.s }), q = clamp(3.6 / Math.sqrt(meta.hip * o.s + 0.15), 2, 8), down = gz && !g.up, chew = gz ? Math.sin(t * (down ? 5 : 8) + o.seed) * (down ? 0.02 : 0.028) : 0; g.shake += dt; const sk = g.shake < 1 ? Math.sin(g.shake * 26) * 0.34 * Math.sin(PI * g.shake) : 0;
      const wk = snake || hop || k === 'turtle' ? 0 : o.rock || 0, nod = wk * (G.nod || 0) * Math.sin(o.phase * (G.per || 2) + (G.at ?? 0.6)); // the head nods in step, each kind in its own way
      if (W.heavy) o.fan = o.fan || 0; ease(o, 'neckB', g.neck + creep + (o.st === 'run' ? 0.2 : 0), gz ? Math.min(q, 2.6) : q, dt); ease(o, 'headB', g.head - creep * 0.8 - lope * 0.15, gz ? Math.min(q, 2.6) : q, dt); ease(o, 'yawB', fast ? lead * 0.7 : on ? clamp(lead + (tw ? Math.sign(tw) * 0.35 : 0) + (Math.abs(lead) < 0.25 && !tw ? g.yaw : 0), -0.9, 0.9) : g.watch ? face : g.yaw, q, dt); // the head turns first, the body follows
      o.neck = o.neckB + nod + wk * (G.carry || 0) * (gz ? 0 : 1) + Math.sin(t * 0.9 + o.seed) * 0.018; o.head = o.headB - nod * 0.5 + chew; o.yaw = (meta.trunk ? clamp(o.yawB, -0.42, 0.42) /* a heavy head on a short neck */ : k === 'yak' ? clamp(o.yawB, -0.5, 0.5) /* its horns are wider than its shoulders */ : o.yawB) + sk * (meta.trunk ? 0.5 : 1) + wk * (G.sway || 0) * Math.sin(o.phase + 0.5); o.tilt += wk * ((G.rump || 0) + (G.pitch || 0) * Math.sin(o.phase * 2)); if (wk) o.lift = G.blade ? -G.blade * wk : meta.hip * (G.bob || 0.004) * 2 * wk; else if (G.blade) o.lift = 0;
      habits(dt, t, moving || o.st !== 'look'); { const w = o.act?.tail ?? (lope > 0.5 ? G.tailRun ?? G.tail : wk > 0.3 ? G.tail : G.tailRest) ?? 0; o.tail = damp(o.tail, w + (hop && !lope && Math.sin(t * 9 + o.seed) > 0.2 && Math.sin(t * 0.7 + o.seed) > 0.3 ? 0.3 : 0), hop ? 16 : 3.5, dt); } if (meta.trunk) { ease(o, 'open', g.open || 0, 1.7, dt); ease(o, 'fan', g.side || 0, 1.5, dt); }
      if (snake) { o.yaw = Math.sin(t * 0.7 + o.seed) * 0.5 * (1 - o.open); o.neck = Math.sin(t * 1.1) * 0.12 * (1 - o.open); o.head = -1.4 * o.open; }
    };
    if (run && W.shy) o.alarm = (p, t) => { if (o.st !== 'run') o.fright = { p, t }; };
    /** The young, the females and the way the tail is held travel in one number; whoever stands up on the hind legs turns about the hind feet. */
    o.draw = () => {
      const fan = o.fan, y = o.y, x = o.x, z = o.z, p = o.pitch, g = o.ground; o.fan = (o.age || 0) * 10 + (meta.trunk ? fan || 0 : snake ? 0 : 2 + o.tail); if (o.act) o.y += (o.up || 0) * o.s; if (o.act && o.rear) { const a = o.rear, h = hipZ + 0.77 * Math.sin(a) * meta.hip * o.s; o.flat = p || 0; o.pitch = (o.pitch || 0) - a; o.y += h * Math.sin(a); const m = h * Math.cos(a) - hipZ; o.x += Math.sin(o.ry) * m; o.z += Math.cos(o.ry) * m; }
      show(o.model, o); o.fan = fan; o.y = y; o.x = x; o.z = z; o.pitch = p; o.ground = g; o.flat = undefined; if (!o.act) o.rear = 0;
    }; return o;
  }

  /* ------------------------------------------------ birds that come and go */
  /** How birds go on foot. bob: the head stays behind and jerks ahead, as doves, cranes and peafowl do; roll: a waddle from side to side, as geese, gulls and parrots do; v: speed; high: how high the feet are lifted; hop: it does not walk but hops with both feet together, so many metres high. */
  const STEP = { sparrow: { bob: 0, roll: 0, v: 0.5, hop: 0.032 }, sparrowhen: { bob: 0, roll: 0, v: 0.48, hop: 0.03 }, pigeon: { bob: 0.2, roll: 0.02, v: 0.38 }, peacock: { bob: 0.12, roll: 0.01, v: 0.6, high: 1.3 }, sarus: { bob: 0.09, roll: 0, v: 0.85, high: 1.5 }, egret: { bob: 0.13, roll: 0, v: 0.5, high: 1.5 }, monal: { bob: 0.15, roll: 0.03, v: 0.5 }, snowcock: { bob: 0.12, roll: 0.05, v: 0.5 }, parrot: { bob: 0.02, roll: 0.13, v: 0.2 }, seagull: { bob: 0.02, roll: 0.08, v: 0.45 }, goose: { bob: 0.03, roll: 0.1, v: 0.44 }, swan: { bob: 0.02, roll: 0.09, v: 0.42 }, hamsa: { bob: 0.02, roll: 0.09, v: 0.42 } };
  /** o: { kind, x, y, z, s, home 'ground' | 'water' | 'perch', area, H, ok, ry, first } */
  function bird(o, r) {
    const k = o.kind, B = BIRDS[k], meta = kindOf(k).meta, water = o.home === 'water', perch = o.home === 'perch', walks = !water && !perch, pea = k === 'peacock', beat = B[6], tiny = meta.hip < 0.12, ST = STEP[k] || { bob: 0.06, roll: 0.03 }, sp = ST.v || (tiny ? 0.35 : 0.42), amp = 0.42, stride = (2 * Math.max(0.05, meta.hip) * 0.92 * o.s * Math.tan(amp)) / DUTY, t0 = 0.95 + r() * 0.1, H = o.H;
    const wing = kindOf(k + '/fly').mesh.geometry.boundingBox.max.x * o.s, droop = wing * 0.7, long = meta.len * o.s;
    Object.assign(o, { seed: r() * 40, phase: r() * TAU, amp: 0, neck: 0, head: 0, yaw: 0, yawB: 0, cock: 0, sac: { t: 0, yaw: 0, head: 0 }, open: 0, tilt: 0, st: 'look', until: r() * 2.5, next: (o.first ? 5 : 11) + r() * 12, v: 0, pen: 0, jam: 0, quick: 1, tone: new THREE.Color(t0, t0, t0), fan: 0, roams: walks, afloat: water }); const F = { far: o.far || 90, s: o.s * 1, seed: o.seed, tone: o.tone }; if (walks) o.y = H(o.x, o.z); let base = o.y;
    o.parts = partsOf(k, o.s); if (pea) for (const f of [-0.75, -1.1, -1.45, -1.75]) o.parts.push([f * o.s, 0.17 * o.s]); const back = Math.max(...o.parts.map(([f, q]) => q - f)), front = Math.max(...o.parts.map(([f, q]) => f + q));
    if (pea && o.first && Math.abs(across(o.x, o.z)) > 4.4) { o.st = 'fan'; o.until = 9; o.fan = 1; o.next = 26; }
    const perchAt = { x: o.x, y: o.y, z: o.z, ry: o.ry }, roomy = (x, z, h) => !(pea && zone(across(x, z)) === 0) && pen(o, x, z, h, 0.03) < 0.01; // with its long train a peacock is never at home on the road: it crosses on the wing
    /** Height above the path that wings, body and feet need over a border stone. */
    const over = KTOP + 0.12 + droop, near = Math.max(front, back) * 0.6;
    /** An open fan is a wall of feathers 3 m wide: it needs that much free ground. */
    const fanRoom = () => { const s = Math.sin(o.ry), c = Math.cos(o.ry), was = o.parts; o.parts = [[-0.35, 0.3]]; let p = 0; for (const e of [-1.35, -0.8, 0.8, 1.35]) p += pen(o, o.x + c * e * o.s, o.z - s * e * o.s, o.ry, 0.15); o.parts = was; return p < 0.01; };
    /** Is there open, level ground (or water) under the beak? A bird never puts its head into a stone, a step or a plant. */
    const pecks = () => { if (o.stay || !(meta.neck > 0)) return false; const s = Math.sin(o.ry), c = Math.cos(o.ry), d = (meta.mouth || 0) * o.s; for (const e of [0.75, 1, 1.12]) { const x = o.x + s * d * e, z = o.z + c * d * e; if (space.room(x, z) < 0.12 || space.inGrass(x, z, 0.05)) return false; if (!water) { if (Math.abs(Math.abs(across(x, z)) - KERB) < KW + 0.1 || Math.abs(H(x, z) - (H(o.x, o.z) - Math.tan(o.pitch || 0) * d * e)) > 0.025) return false; } for (let i = 0; i < discN; i++) { const q = discs[i]; if (q.who !== o && Math.hypot(q.x - x, q.z - z) < q.r + 0.05) return false; } } return true; };
    const settleIn = () => { o.placed = true; if (!walks || o.stay) return; let free = null; const X = o.x, Z = o.z, Y = o.ry; for (let q = 0; q < 700; q++) { // open ground with a way to walk on; if there is none, the nearest open ground
      const a = q * 2.4, d = 0.22 * Math.sqrt(q), x = X + Math.cos(a) * d, z = Z + Math.sin(a) * d, h = Y + q * 0.5; if ((free && q > 420) || !roomy(x, z, h)) continue; o.x = x; o.z = z; o.ry = h; const s = Math.sin(h), c = Math.cos(h); if ([[0, 1], [0.6, 1], [-0.6, 1]].some(([e, f]) => { const tx = x + s * f + c * e, tz = z + c * f - s * e; return plan(o, across(tx, tz), tz, 0.25, Math.max(0.5, long)); })) { free = [x, z, h]; break; } free ||= [x, z, h]; } if (!free) { let w = 1e9; for (let q = 0; q < 400; q++) { const a = q * 2.4, d = 0.3 * Math.sqrt(q), x = X + Math.cos(a) * d, z = Z + Math.sin(a) * d, h = Y + q * 0.5, p = pen(o, x, z, h) + (pea && zone(across(x, z)) === 0 ? 1 : 0); if (p < w) { w = p; free = [x, z, h]; } } } [o.x, o.z, o.ry] = free; base = o.y = o.ground = H(o.x, o.z); o.put(); };
    /** Would this flight meet a person? The bird knows where they will be. */
    const crowded = (x, y, z, inS) => { for (const p of api.people) if (y < p.y + 1.95 + droop && Math.hypot(p.x + p.vx * inS - x, p.z + p.vz * inS - z) < 0.45 + wing * 0.8) return true; return false; };
    /** A way up and round and down again that touches nothing. If there is none now, the bird stays and tries later. */
    function takeOff(t) { for (let i = 0; i < 14; i++) if (route(t, 1 + i * 0.09)) return true; o.next = t + 5 + r() * 5; return false; }
    function route(t, grow) {
      const a = o.ry + (r() - 0.5) * 0.8, R = pea ? 4.5 : 5 + r() * 4, sd = r() < 0.5 ? 1 : -1; let bx = perchAt.x, bz = perchAt.z, by = perchAt.y;
      const f = [Math.sin(a), Math.cos(a)], n = [f[1] * sd, -f[0] * sd], h = (pea ? 2.3 : 3 + r() * 2.5) * grow, pt = (u, v, y) => new V(o.x + f[0] * u * R + n[0] * v * R, y, o.z + f[1] * u * R + n[1] * v * R), home = pt(-0.75, 1, 0);
      if (walks) { let ok = false; for (let i = 0; i < 12 && !ok; i++) { const q = r() * TAU, u = Math.sqrt(r()), x = o.area.x + Math.cos(q) * u * o.area.rx, z = o.area.z + Math.sin(q) * u * o.area.rz; if (roomy(x, z, Math.atan2(x - home.x, z - home.z))) { bx = x; bz = z; by = H(x, z); ok = true; } } if (!ok) return false; } if (water) { let ok = false; for (let i = 0; i < 14 && !ok; i++) { const q = r() * TAU, u = Math.sqrt(r()) * (i ? 1 : 0), x = o.area.x + Math.cos(q) * u * o.area.rx, z = o.area.z + Math.sin(q) * u * o.area.rz; if (pen(o, x, z, Math.atan2(x - home.x, z - home.z), 0.2) < 0.01) { bx = x; bz = z; ok = true; } } if (!ok) return false; }
      const path = new THREE.CatmullRomCurve3([new V(o.x, o.y, o.z), pt(0.55, 0.06, o.y + h * 0.5), pt(1.25, 0.6, o.y + h), pt(1.0, 1.5, o.y + h * 1.12), pt(0.05, 1.7, o.y + h), pt(-0.75, 1.0, Math.max(o.y, by) + h * 0.7), new V(bx + (home.x - bx) * 0.3, by + h * 0.24, bz + (home.z - bz) * 0.3), new V(bx, by, bz)], false, 'centripetal'); path.arcLengthDivisions = 60; const len = path.getLength(); if (!(len > 0)) return false;
      for (let i = 1; i < 48; i++) { const p = path.getPoint(i / 48), top = space.raw(p.x, p.z), a0 = Math.hypot(p.x - o.x, p.z - o.z), a1 = Math.hypot(p.x - bx, p.z - bz); if (top > p.y - 0.35 && !(a0 < (perch ? 1.6 : 0.9) || a1 < (perch ? 1.6 : 0.9))) return false; if (p.y < H(p.x, p.z) + 0.3 && a0 > 1 && a1 > 1) return false; if (Math.abs(Math.abs(across(p.x, p.z)) - KERB) < KW + near && p.y < pathY(p.z) + over) return false; if (crowded(p.x, p.y, p.z, ((i / 48) * len) / 4.6)) return false; }
      { const T = path.getTangentAt(0.999); o.lh = Math.atan2(T.x, T.z); if (!perch && pen(o, bx, bz, o.lh, 0.05) > 0.01) return false; } if (ST.hop && t >= o.next && !o.follow) for (const m of o.mates || []) if (m !== o && m.st !== 'fly') { m.next = Math.min(m.next, t + 0.1 + r() * 0.6); m.follow = true; } o.follow = false; /* a flock of sparrows goes up together */ o.path = path; o.len = len; o.u = 0; o.st = 'fly'; o.fv = 1.2; o.flap = 0; F.ry = o.ry; F.roll = 0; F.pitch = 0; o.put(); return true;
    }
    /** A short flight to a place close by, high enough for the border stone if there is one on the way. */
    function flit(x, z, t, hurry) {
      const y = H(x, z), d = Math.hypot(x - o.x, z - o.z), h = Math.atan2(x - o.x, z - o.z), cross = zone(across(o.x, o.z)) !== zone(across(x, z)), rise = cross ? (over + 0.05) / 0.82 : clamp(d * 0.3, 0.3, 0.7), time = Math.max(0.55, d / (tiny ? 2.3 : 2.7) + 0.2);
      if (!roomy(x, z, h)) return false; for (let i = 1; i < 12; i++) { const u = i / 12, px = o.x + (x - o.x) * u, pz = o.z + (z - o.z) * u, py = o.y + (y - o.y) * u + rise * Math.sin(PI * u) ** 0.6; if (space.raw(px, pz) > py - 0.05 && !(cross && space.room(px, pz) > 0.3) && space.room(px, pz) < 0.2 + long * 0.3 && Math.abs(Math.abs(across(px, pz)) - KERB) > KW + near) return false; if (cross && Math.abs(Math.abs(across(px, pz)) - KERB) < KW + near * 0.8 && py < pathY(pz) + over - 0.02) return false; if (i > (hurry ? 7 : 2) && crowded(px, py, pz, u * time)) return false; }
      o.fl = { x0: o.x, y0: o.y, z0: o.z, x, y, z, rise, time, u: 0, h, cross }; o.st = 'flit'; o.flap = 0; F.ry = o.ry; F.roll = 0; F.pitch = 0; F.amp = 0.5; o.v = 0; o.spin = 0; o.put(); return true;
    }
    /** Places on both sides of a border stone from which it can be cleared. */
    function hopOver(t) { const d = across(o.x, o.z), zn = zone(d), side = zn || (r() < 0.5 ? 1 : -1), s0 = KW + front + 0.12 + droop * 0.15, s1 = KW + back + 0.12, out = zn === 0, a = side * (KERB + (out ? -s0 : s0)), b = side * (KERB + (out ? s1 : -s1)); if (Math.abs(b) > 9 || (out && Math.abs(a) > 1.9 && s0 < 0.4)) return false; for (let i = 0; i < 6; i++) { const z = o.z + (r() - 0.5) * 2.4, x = pathX(z) + b; if (!roomy(x, z, Math.atan2(b - a, 0))) continue; if (plan(o, a, z, 0.25, Math.max(0.5, long))) { o.td = a; o.tz = z; o.st = 'walk'; o.until = t + 14; o.then = { x, z }; return true; } } return false; }
    /** Someone is walking this way: move out of their way, on foot if there is time, on the wing if not. */
    function yieldTo(m, t) {
      const p = m.who, vv = Math.hypot(p.vx, p.vz) || 1, nx = -p.vz / vv, nz = p.vx / vv, sd = Math.sign((o.x - p.x) * nx + (o.z - p.z) * nz) || 1, need = 0.75 + back * 0.6, clearOf = (x, z) => api.people.every((q) => { for (let i = 0; i < 6; i++) if (Math.hypot(q.x + q.vx * i * 0.7 - x, q.z + q.vz * i * 0.7 - z) < need) return false; return true; }), d = across(o.x, o.z), zn = zone(d);
      o.quick = 1.7; o.then = null; if (m.in > 1.5 && m.d > 1.3) for (let i = 0; i < 8; i++) { const q = need - m.then * 0.8 + r() * 0.8, e = i > 4 ? -1 : 1, x = o.x + nx * sd * e * q + (r() - 0.5) * 0.8, z = o.z + nz * sd * e * q + (r() - 0.5) * 0.8; if (zone(across(x, z)) === zn && clearOf(x, z) && plan(o, across(x, z), z, 0.25, Math.max(0.5, long))) { o.td = across(x, z); o.tz = z; o.st = 'walk'; o.until = t + 6; return; } }
      for (let i = 0; i < 30; i++) { const e = (i % 3 === 2 ? -1 : 1) * sd, q = 1 + r() * 1.6 + i * 0.05, s1 = KERB + KW + back + 0.15 + r() * (1.2 + i * 0.05); let x, z = o.z + (r() - 0.5) * (3 + i * 0.2) + nz * e; if (zn === 0 && i % 4) x = pathX(z) + (i % 3 === 2 ? -1 : 1) * (Math.sign(d) || 1) * s1; else { x = o.x + nx * e * q; z = o.z + nz * e * q; } if (clearOf(x, z) && flit(x, z, t)) return; }
      if (m.d < need + 0.7) for (let i = 0; i < 40; i++) { const a = r() * TAU, q = 1.4 + r() * (1.6 + i * 0.07), ex = Math.sin(a), ez = Math.cos(a), x = o.x + ex * q, z = o.z + ez * q; if (ex * (o.x - p.x) + ez * (o.z - p.z) > -0.2 && clearOf(x, z) && flit(x, z, t, true)) return; } // startled: up and away, wherever there is room
      if (m.d < 2.2) takeOff(t);
    }
    o.put = () => { if (perch) return; if (o.st === 'fly' || o.st === 'flit') { const e = o.st === 'fly' ? o.path.points[7] : o.fl; if (F.y < H(F.x, F.z) + 1.4) mark(F.x, F.z, Math.max(0.25, wing * 0.55), o); const h = o.st === 'fly' ? o.lh : e.h, s = Math.sin(h), c = Math.cos(h); for (const [f, q] of o.parts) mark(e.x + s * f, e.z + c * f, q + 0.08, o); return; } const s = Math.sin(o.ry), c = Math.cos(o.ry); for (const [f, q] of o.parts) mark(o.x + s * f, o.z + c * f, q, o); if (o.fan > 0.2) for (const e of [-1, -0.5, 0.5, 1]) mark(o.x + c * e * 1.35 * o.s - s * 0.35, o.z - s * e * 1.35 * o.s - c * 0.35, 0.2, o); };
    const landed = (t) => { if (o.st === 'fly') F.ry = o.lh; base = water || perch ? perchAt.y : H(o.x, o.z); o.y = base; o.ry = F.ry; if (o.feet) o.feet.on = false; o.st = 'look'; o.until = t + 0.8 + r() * 2; o.land = 1; o.then = null; o.amp = 0; o.pen = walks ? pen(o, o.x, o.z, o.ry) : 0; o.tip = o.tilt0 = 0; };
    o.step = (dt, t) => {
      if (!o.placed) settleIn();
      if (o.st === 'flit') {
        const f = o.fl; f.u = Math.min(1, f.u + dt / f.time); const u = f.u, e = u < 0.5 ? u * (0.8 + 0.4 * u) : 1 - (1 - u) * (0.8 + 0.4 * (1 - u)), up = Math.sin(PI * e) ** 0.6; F.x = f.x0 + (f.x - f.x0) * e; F.z = f.z0 + (f.z - f.z0) * e; F.y = f.y0 + (f.y - f.y0) * e + f.rise * up + meta.hip * o.s * 0.85; F.ry = turn(F.ry, f.h, dt * 9); F.roll = 0; F.pitch = damp(F.pitch, u < 0.35 ? -0.35 : u > 0.7 ? -0.45 : 0, 9, dt);
        o.flap += dt * TAU * beat * 1.35; F.phase = o.flap; F.amp = damp(F.amp, 0.62, 9, dt); F.open = 0.16; F.ground = H(F.x, F.z); if (u >= 1) { o.x = f.x; o.z = f.z; F.ry = f.h; landed(t); } return;
      }
      if (o.st === 'fly') {
        const wait = walks && o.u > 0.8 && o.u < 0.95 && api.people.some((p) => { const e = o.path.points[7]; for (let i = 0; i < 4; i++) if (Math.hypot(p.x + p.vx * i * 0.6 - e.x, p.z + p.vz * i * 0.6 - e.z) < 0.75 + back * 0.6) return true; return false; }); // hovers until its landing place is free
        o.fv = damp(o.fv, wait ? 0.12 : o.u > 0.86 ? 1.5 : pea ? 4.6 : 5.6, 2.2, dt); o.u = Math.min(1, o.u + (o.fv * dt) / o.len); const p = o.path.getPointAt(o.u, p4), T = o.path.getTangentAt(Math.min(0.999, o.u)); F.x = p.x; F.y = p.y + meta.hip * o.s * (walks ? 0.85 : 0) + 0.12 * o.s * (walks ? 0 : 1); F.z = p.z; const a = Math.atan2(T.x, T.z), was = F.ry; F.ry = turn(F.ry, a, dt * 4.5); const rate = dt ? clamp(((F.ry - was) / dt) * 0.32, -0.55, 0.55) : 0; F.roll = damp(F.roll || 0, -rate, 5, dt); F.pitch = clamp(-T.y * 0.7, -0.5, 0.35) - (o.u > 0.88 ? (o.u - 0.88) * 5 : 0);
        o.flap += dt * TAU * beat * (o.u < 0.2 || o.u > 0.85 ? 1.15 : 0.85); const glide = o.u > 0.35 && o.u < 0.8 && Math.sin(o.u * 26) > 0.35; F.phase = o.flap; F.amp = damp(F.amp || 0.6, glide ? 0.06 : 0.72, 6, dt); F.open = 0.16; F.ground = H(F.x, F.z);
        if (o.u >= 1) { o.x = o.path.points[7].x; o.z = o.path.points[7].z; landed(t); o.next = t + (pea ? 22 : ST.hop ? 24 : perch ? 10 : 14) + r() * 16; } return;
      }
      o.land = damp(o.land || 0, 0, 5, dt);
      if (walks && !o.stay && api.people.length) { const m = nearestPerson(o.x, o.z), need = 0.62 + back * 0.55; if (m.who && ((m.then < need && m.in < (pea ? 4.8 : 2.4) && m.d < (pea ? 6.5 : 4.5)) || m.d < need + 0.1) && !(o.st === 'walk' && o.quick > 1 && m.d > need + 0.35) && t > (o.askAt || 0)) { o.askAt = t + 0.12; yieldTo(m, t); if (o.st === 'flit' || o.st === 'fly') return; } }
      if (t > o.next && o.st !== 'fan' && !o.stay && !o.then) { if (takeOff(t)) return; }
      if (t > o.until) {
        const d = r(); o.quick = 1; o.then = null; if (perch) { o.st = d < 0.3 ? 'preen' : 'look'; o.until = t + 1 + r() * 2.5; o.look = (r() * 2 - 1) * 1.1; } else if (pea && d < 0.3 && o.first && Math.abs(across(o.x, o.z)) > 2.6 + 1.6 * o.s && fanRoom()) { o.st = 'fan'; o.until = t + 8 + r() * 6; }
        else if (walks && !pea && !o.stay && d > 0.8 && hopOver(t)) { /* over the border stone to the other side */ }
        else if (d < 0.55 && !o.stay) { let ok = false; for (let i = 0; i < 7 && !ok; i++) { const a = r() * TAU, q = Math.sqrt(r()), x = o.area.x + Math.cos(a) * q * o.area.rx, z = o.area.z + Math.sin(a) * q * o.area.rz, td = across(x, z); if ((walks && zone(td) !== zone(across(o.x, o.z))) || !plan(o, td, z, water ? 0.4 : 0.25, Math.max(0.5, long))) continue; o.td = td; o.tz = z; o.st = 'walk'; o.until = t + 14; ok = true; } if (!ok) { o.st = 'look'; o.until = t + 0.6 + r(); if (walks && ++o.jam > 5) { o.jam = 0; if (takeOff(t)) return; } if (o.jam > 1) { o.st = 'turn'; o.goal = o.ry + (r() < 0.5 ? 1 : -1) * (0.6 + r()); o.until = t + 1.6; } } }
        else { o.st = d < 0.85 && pecks() ? 'peck' : 'look'; o.until = t + 1.5 + r() * 3; o.look = (r() * 2 - 1) * 0.9; }
      }
      let go = 0; if (o.st === 'walk') { const w = chase(o.x, o.z, o.td, o.tz, 0.6), a = w.h, d = w.left; if (d < 0.1) { if (o.then) { const h = Math.atan2(o.then.x - o.x, o.then.z - o.z); if (gap(o.ry, h) < 0.35) { const g = o.then; o.then = null; if (flit(g.x, g.z, t)) return; o.st = 'look'; o.until = t + 0.5 + r(); } else o.spin = damp(o.spin || 0, clamp(off(o.ry, h) * 3, -1, 1) * (tiny ? 3 : 1.7), 5, dt); } else { o.st = 'look'; o.until = t + 0.6 + r(); o.quick = 1; } } else { o.spin = damp(o.spin || 0, clamp(off(o.ry, a) * 3, -1, 1) * (water ? 0.9 : tiny ? 3 : 1.7) * o.quick, 5, dt); go = (water ? 0.26 : sp) * o.quick * (gap(o.ry, a) < 1 ? 1 : 0.3) * Math.min(1, d * 3 + 0.2); } } else if (o.st === 'turn') o.spin = damp(o.spin || 0, clamp(off(o.ry, o.goal) * 2, -0.9, 0.9), 5, dt); else o.spin = damp(o.spin || 0, 0, 6, dt);
      o.v = damp(o.v, go, 4 * o.quick, dt); if (o.v < 0.004) o.v = 0;
      let mv = o.v, ms = o.spin, air = false; if (ST.hop) { // both feet leave the ground together, land together and rest a moment; it moves and turns only in the air
        if (o.hu > 0 || o.v > 0.03 || Math.abs(ms) > 0.25) { o.hu = (o.hu || 0) + dt / 0.23; if (o.hu >= 1) o.hu = o.v > 0.03 || Math.abs(ms) > 0.25 ? o.hu % 1 : 0; } air = o.hu > 0 && o.hu < 0.62; mv *= air ? 1.6 : 0; ms *= air ? 1.6 : 0; }
      if (perch) o.ry = turn(o.ry, perchAt.ry, dt * 1.6); else if (!o.stay) {
        let h = o.ry + ms * dt; if (o.st === 'fan') h += Math.sin(t * 0.5 + o.seed) * dt * 0.2; let x = o.x + Math.sin(h) * mv * dt, z = o.z + Math.cos(h) * mv * dt; if (h !== o.ry || mv) { let p = pen(o, x, z, h), hd = hard; const bad = () => p > 0.01 && (p > o.pen + 1e-5 || (hd > 0.01 && hd > (o.hard || 0) + 1e-5)); if (p > 0.01 && p > o.pen) { o.pen = pen(o, o.x, o.z, o.ry); o.hard = hard; } if (bad()) { h = o.ry; p = pen(o, x, z, h); hd = hard; } if (bad()) { o.v = damp(o.v, 0, 14, dt); o.stuck = (o.stuck || 0) + dt; if (o.stuck > 0.5) { o.stuck = 0; o.st = 'look'; o.until = t + 0.3 + r(); o.then = null; } } else { o.x = x; o.z = z; o.ry = h; o.pen = p; o.hard = hd; } }
        if (walks) { base = H(o.x, o.z); o.bend = damp(o.bend || 0, pea ? 0 : clamp(o.spin * 0.12 / meta.len, -0.4 / meta.len, 0.4 / meta.len), 4, dt); }
      }
      o.amp = 0; o.high = ST.high; if (air) { if (o.feet) o.feet.on = false; } else if (!water) tread(o, meta, dt, amp); o.y = water ? base + Math.sin(t * 1.1 + o.seed) * 0.012 : perch ? base : Math.max(base, damp(o.y, base, 20, dt)); if (walks) { o.ground = o.y; if (!o.stay) { const s = Math.sin(o.ry) * 0.12, c = Math.cos(o.ry) * 0.12, off0 = Math.abs(across(o.x, o.z)) > KERB; o.pitch = damp(o.pitch || 0, off0 ? Math.atan2(H(o.x - s, o.z - c) - H(o.x + s, o.z + c), 0.24) : 0, 12, dt); o.roll = damp(o.roll || 0, off0 ? Math.atan2(H(o.x + c, o.z - s) - H(o.x - c, o.z + s), 0.24) : 0, 12, dt); } }
      if (air) o.y = base + ST.hop * 4 * (o.hu / 0.62) * (1 - o.hu / 0.62); if (ST.hop) o.ground = base;
      const dip = o.st === 'peck' ? 0.5 + 0.5 * Math.sin(t * (tiny ? 5 : 3) + o.seed) : 0, dn = o.st === 'peck' ? (water ? 0.55 : 0.72 + 0.28 * dip) : 0, bob = o.feet?.go && !water ? Math.sin(o.phase * 2) * ST.bob : 0, c = o.sac; if (t > c.t) { const w = o.st === 'walk'; c.t = t + (w ? 0.8 + r() * 1.6 : 0.35 + r() * r() * 2.6); c.yaw = w && r() < 0.6 ? 0 : (r() * 2 - 1) * (w ? 0.5 : 1.15); c.head = (r() - 0.45) * 0.35; c.up = r() < 0.25 ? -0.2 : r() * 0.12; } const free = o.st === 'look' || o.st === 'walk' || o.st === 'fan'; // birds look in quick turns of the head and hold it still between them
      o.neck = damp(o.neck, dn * (meta.neck || 0) + bob + (o.st === 'preen' ? 0.5 : 0) + (free ? c.up || 0 : 0), 7, dt); ease(o, 'cock', free ? c.head : 0, 15, dt); o.headB = damp(o.headB || 0, dn * (meta.head || 0) - bob, 7, dt); o.head = o.headB + o.cock; ease(o, 'yaw', o.st === 'preen' ? 1.9 * Math.sign(o.look || 1) : free ? c.yaw * (o.st === 'fan' ? 0.6 : 1) : 0, tiny ? 17 : 11, dt); o.tilt = damp(o.tilt, o.st === 'peck' && !water && !pea ? 0.35 : 0, 5, dt); o.fan = damp(o.fan, o.st === 'fan' ? 1 : 0, 1.6, dt);
    };
    o.draw = () => { if (o.st === 'fly' || o.st === 'flit') show(k + '/fly', F); else { const q = o.roll; if (walks && o.feet?.go) o.roll = (q || 0) + Math.sin(o.phase + 0.6) * ST.roll; show(k, o); o.roll = q; } }; F.x = o.x; F.y = o.y; F.z = o.z; F.ry = o.ry; o.F = F; return o;
  }

  /* ------------------------------------------------ in the sky
   * Every bird is steered: it wants to follow its round over the land (or its place in the flock), looks ahead, and goes round or over what stands in the way.
   * It turns by banking, as fast as its speed and lean allow, flaps harder to climb and glides when it sinks. */
  const STYLE = { soar: { n: 3, R: [11, 15], h: [8, 13], v: 5.2, flap: 0.12 }, vee: { n: 7, R: [15, 24], h: [9.5, 12], v: 7.5, flap: 1 }, flock: { n: 8, R: [9, 17], h: [6, 8.5], v: 7.5, flap: 0.8 }, glide: { n: 5, R: [10, 16], h: [5.5, 9.5], v: 6, flap: 0.35 }, pair: { n: 4, R: [10, 17], h: [7, 9.5], v: 6.5, flap: 0.7 }, dart: { n: 3, R: [7, 13], h: [3.4, 5.2], v: 7, flap: 0.9 } };
  const FAN = [0, 0.3, -0.3, 0.6, -0.6, 0.95, -0.95, 1.35, -1.35, 1.9, -1.9, 2.6, -2.6], CLIMB = 0.34, G = 9.8, probe = { turn: 0, climb: 0 };
  const topAt = (x, z) => { let y = space.top(x, z); const dx = x - eye.x, dz = z - eye.z; if (dx * dx + dz * dz < 26) y = Math.max(y, eye.y + 2.2); return y; };
  /** Which way is open? Looks along thirteen headings and weighs the detour against the climb. */
  function look(p, want, reach, room) {
    let best = 1e9; for (const f of FAN) {
      const h = want + f, sx = Math.sin(h), cx = Math.cos(h); let climb = 0, hit = 0; for (let d = 1; d <= reach; d += 1.25) { const top = topAt(p.x + sx * d, p.z + cx * d) + room; if (top > p.y) { const need = (top - p.y) / Math.max(0.6, d - 0.6); if (need > climb) climb = need; if (need > CLIMB) { hit = 1 - d / (reach + 1); break; } } }
      const cost = Math.abs(f) + hit * 9 + (hit ? 2 : 0) + climb * 1.1 + Math.abs(off(p.hd, h)) * 0.25 + Math.abs(off(p.go || p.hd, h)) * 0.55; // keeps to the side it has chosen
      if (cost < best) { best = cost; probe.turn = h; probe.climb = hit ? CLIMB : climb; }
    } return probe;
  }
  function sky(kind, c, r) {
    const st = BIRDS[kind][4], S = STYLE[st]; if (!S) return null; kindOf(kind + '/fly'); const beat = BIRDS[kind][6], size = BIRDS[kind][5], lone = st === 'soar' || st === 'glide' || st === 'dart', n = low ? Math.ceil(S.n * 0.6) : S.n, all = [], dir0 = r() < 0.5 ? 1 : -1, P = new V();
    for (let i = 0; i < n; i++) { const rank = Math.ceil(i / 2), sd = i % 2 ? 1 : -1, slot = lone || !i ? null : st === 'vee' ? [sd * rank * 1.55, rank * 0.05, -rank * 1.5] : st === 'pair' ? [i % 2 ? 1.7 : (r() - 0.5) * 0.6, i * 0.2, -i * 1.25] : [((i % 3) - 1) * 1.8 + r() * 0.7, (r() - 0.5) * 1.4, -Math.ceil(i / 3) * 1.8 - r() * 0.7]; all.push({ slot, a: lone ? (i / n) * TAU + r() : 0, Rx: S.R[0] * (lone ? 0.8 + r() * 0.5 : 1), Rz: S.R[1] * (lone ? 0.75 + r() * 0.4 : 1), h: S.h[0] + (lone ? r() * (S.h[1] - S.h[0]) : 0), dz: lone ? (i - (n - 1) / 2) * 7 : 0, dir: lone ? (i % 2 ? 1 : -1) : dir0, seed: r() * 40, beat: beat * (0.92 + r() * 0.16), x: 0, y: 0, z: 0, hd: 0, v: S.v, vy: 0, lean: 0, wing: 0, amp: 0.4, go: 0, up: 0, turn: i % 4, o: { far: 130, s: size * 1.25 * (0.94 + r() * 0.12), tone: new THREE.Color().setScalar(0.94 + r() * 0.1) } }); }
    const round = (b, a, out) => out.set(c.x + Math.cos(a) * b.Rx + Math.sin(a * 2 + b.seed) * b.Rx * 0.12, c.y + b.h + Math.sin(a * 3 + b.seed) * 0.9, c.z + b.dz + Math.sin(a) * b.Rz);
    const mid = c.z, ahead = st === 'dart' ? 20 : st === 'vee' ? 42 : 31; let set = false; // they keep to the part of their land that lies ahead of the traveller
    const place = () => { for (const b of all) { const lead = b.slot ? all[0] : b; if (!b.slot) { round(b, b.a, P); const x = P.x, z = P.z, y = P.y; round(b, b.a + 0.1 * b.dir, P); b.hd = Math.atan2(P.x - x, P.z - z); b.x = x; b.z = z; b.y = y; } else { const [sx, sy, sz] = b.slot, q = lead.hd; b.hd = q; b.x = lead.x + Math.cos(q) * sx + Math.sin(q) * sz; b.z = lead.z - Math.sin(q) * sx + Math.cos(q) * sz; b.y = lead.y + sy; } b.y = Math.max(b.y, space.top(b.x, b.z) + 1.2); b.vy = b.lean = 0; b.v = S.v; } };
    function fly(b, dt, t) {
      let tx, ty, tz, v = S.v; const L = all[0];
      if (!b.slot) { for (let i = 0; i < 6; i++) { round(b, b.a, P); if (Math.hypot(P.x - b.x, P.z - b.z) > 7) break; b.a += b.dir * 0.06; } tx = P.x; ty = P.y; tz = P.z; }
      else { const [sx, sy, sz] = b.slot, sn = Math.sin(L.hd), cs = Math.cos(L.hd), px = L.x + cs * sx + sn * sz, pz = L.z - sn * sx + cs * sz, along = (px - b.x) * sn + (pz - b.z) * cs; tx = px + sn * 7; tz = pz + cs * 7; ty = L.y + sy + Math.sin(t * 0.9 + b.seed) * 0.15; v = S.v * (1 + clamp(along * 0.13, -0.28, 0.4)); for (const m of all) if (m !== b) { const ex = b.x - m.x, ez = b.z - m.z, q = ex * ex + ez * ez, y = Math.abs(b.y - m.y); if (q < 1.7 && y < 0.8) { tx += ex * 3; tz += ez * 3; } } } // room for the wings of the next one
      if ((b.turn = (b.turn + 1) % 3) === 0 || !b.seen) { const q = look(b, Math.atan2(tx - b.x, tz - b.z), b.v * 2.4 + 3, 0.8); b.go = q.turn; b.up = q.climb; b.seen = 1; }
      const e = off(b.hd, b.go), lean = Math.atan((clamp(e * 1.9, -1.9, 1.9) * b.v) / G); b.lean = damp(b.lean, clamp(lean, -1.05, 1.05), 5, dt); b.hd += ((G * Math.tan(b.lean)) / b.v) * dt; b.v = damp(b.v, b.near ? S.v * 0.62 : v - b.vy * 0.25, b.near ? 3 : 1.5, dt); // lean, speed and turn belong together
      const sn0 = Math.sin(b.hd) * b.v, cs0 = Math.cos(b.hd) * b.v, here = Math.max(topAt(b.x, b.z), topAt(b.x + sn0 * 0.3, b.z + cs0 * 0.3), topAt(b.x + sn0 * 0.6, b.z + cs0 * 0.6)) + 0.5, tightTurn = here > b.y, rise = tightTurn ? 4.2 : Math.max(b.up * b.v * 1.15, clamp((ty - b.y) * 0.7, b.up > 0.02 ? 0 : -1.6, 2)); b.vy = damp(b.vy, rise, here > b.y ? 7 : 3.2, dt);
      const nx = b.x + Math.sin(b.hd) * b.v * dt, nz = b.z + Math.cos(b.hd) * b.v * dt, k = 0.5 / b.v / dt;
      if (space.raw(nx + (nx - b.x) * k, nz + (nz - b.z) * k) > b.y - 0.25 && space.raw(b.x, b.z) <= b.y) { b.v = damp(b.v, 1.4, 9, dt); b.hd += clamp(e, -1, 1) * 3 * dt; if (space.raw(nx, nz) <= b.y - 0.25) { b.x = nx; b.z = nz; } } else { b.x = nx; b.z = nz; } b.y += b.vy * dt; b.near = tightTurn; // brakes and climbs when something is close ahead
      const work = clamp(b.vy * 0.55 + Math.abs(b.lean) * 0.35, -1, 1), cyc = Math.sin(t * 0.55 + b.seed) + work * 1.3, flap = THREE.MathUtils.smoothstep(cyc, 1 - 2 * S.flap - 0.25, 1 - 2 * S.flap + 0.25); b.amp = damp(b.amp, 0.04 + flap * (0.5 + 0.22 * Math.max(0, work)), 5, dt); b.wing += dt * TAU * b.beat * (0.88 + 0.22 * Math.max(0, work));
    }
    return { all, step(dt) { if (!eye) return; const want = clamp(eye.z - ahead, mid - 56, mid + 56); if (!set || Math.abs(want - c.z) > 60) { c.z = want; set = true; place(); } else c.z += clamp(want - c.z, -7 * dt, 7 * dt); for (const b of all) fly(b, dt, clock); }, draw() { if (!set) return; for (const b of all) { const o = b.o; o.x = b.x; o.z = b.z; o.y = b.y - Math.cos(b.wing) * b.amp * 0.07 * o.s; o.ry = b.hd; o.roll = -b.lean; o.pitch = -Math.atan2(b.vy, b.v) * 0.85; o.phase = b.wing; o.amp = b.amp; o.open = b.amp < 0.3 ? 0.17 : 0.08; show(kind + '/fly', o); } } };
  }

  /** Dolphins: long smooth leaps, one after another. */
  function leaper(o, r) { kindOf(o.key); const T = 6.5 + r() * 2.5, p0 = r(), L = 5.5 + r() * 1.5, d = { s: o.s, seed: r() * 30, far: 80 }; let t = 0; return { step(dt) { t += dt; }, draw() { const c = Math.floor(t / T + p0), u = ((t / T + p0) % 1) / 0.3, side = c % 2 ? 1 : -1, a = o.ry + side * 0.12; if (u > 1) return; const k = u * 2 - 1, y = 1 - k * k; d.x = o.x + Math.sin(a) * k * L * 0.5 * side; d.z = o.z + Math.cos(a) * k * L * 0.5 * side; d.y = o.y - 0.75 + y * 2.0; d.ry = a + (side < 0 ? PI : 0); d.pitch = k * 0.95; d.curve = 0.28; if (Math.abs(Math.abs(k) - 0.72) < 0.05) o.splash?.(d); show(o.key, d); } }; }

  /** Very small ones live only while the traveller is close enough to see or hear them. */
  const away = (x) => x.near && Math.abs(x.z - eye.z) > x.near;
  const api = {
    group, space, herds, discs, get discN() { return discN; },
    /** People on the road: { x, y, z, vx, vz }. Animals and birds give way to them. */
    people: [],
    /** The birds of this moment: { kind, x, y, z }, the first `heard` of them. */
    birds: [], heard: 0,
    /** Things that stand on the road, such as the stands of the levels: { x, z, r }. */
    props: [],
    /** A group of animals or birds. Returns a handle for `remove`. */
    add(list) { const h = { list }; for (const x of list) x.mates = list; herds.add(h); return h; },
    beast, bird, sky, leaper, show, remove(h) { herds.delete(h); },
    update(dt, t, camera) { eye = camera.position; camera.getWorldDirection(fwd); fwd.y = 0; fwd.normalize(); dt = Math.min(dt, 0.1); clock += dt; shadeN = 0; api.heard = 0; footRow = 1; for (const k of kinds.values()) k.n = 0;
      discN = 0; for (const p of api.people) { mark(p.x, p.z, 0.42, p); mark(p.x + p.vx * 0.9, p.z + p.vz * 0.9, 0.36, p); } for (const p of api.props) mark(p.x, p.z, p.r, p); for (const h of herds) for (const x of h.list) if (!away(x)) x.put?.();
      for (const h of herds) for (const x of h.list) { if (away(x)) continue; if (dt && x.step) x.step(dt, clock); x.draw(); } api.birds.length = api.heard; for (const k of kinds.values()) { k.mesh.count = k.n; k.mesh.visible = k.n > 0; if (k.n) { for (const n in k.a) { k.a[n].needsUpdate = true; } k.mesh.instanceMatrix.needsUpdate = true; k.mesh.instanceColor.needsUpdate = true; } } if (footRow > 1) feetTex.needsUpdate = true; shade.count = shadeN; shade.visible = shadeN > 0; shade.instanceMatrix.needsUpdate = true; },
    dispose() { for (const k of kinds.values()) { k.mesh.geometry.dispose(); k.mesh.dispose(); } kinds.clear(); herds.clear(); mat.dispose(); hide.dispose(); pelt.dispose(); feetTex.dispose(); blob.dispose(); shade.geometry.dispose(); shade.material.dispose(); shade.dispose(); group.removeFromParent(); },
  };
  let clock = 0; group.userData.api = api; return api;
}
export { ANIMALS, BIRDS };
