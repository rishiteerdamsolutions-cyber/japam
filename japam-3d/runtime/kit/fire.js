// A real wood fire: tongues that rise, bend, tear off and die away, drawn on one upright sheet that always faces the traveller.
import * as THREE from './three.js';

const VERT = `
uniform vec2 uSize; uniform float uLift; varying vec2 vP;
void main(){
  vP = vec2(position.x * 2., position.y);
  vec4 c = modelMatrix * vec4(0., 0., 0., 1.); vec3 to = cameraPosition - c.xyz; vec2 s = normalize(vec2(to.z, -to.x));
  c.xyz += vec3(s.x, 0., s.y) * position.x * uSize.x + vec3(0., position.y * uSize.y, 0.) + normalize(vec3(to.x, 0., to.z)) * uLift;
  gl_Position = projectionMatrix * viewMatrix * c;
}`;
const FRAG = `
uniform float uTime, uFeed; varying vec2 vP;
float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f); return mix(mix(h(i), h(i + vec2(1.,0.)), f.x), mix(h(i + vec2(0.,1.)), h(i + vec2(1.,1.)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, v = 0.; for (int i = 0; i < 4; i++) { v += a * n(p); p = p * 2.03 + vec2(17.3, 9.1); a *= .5; } return v; }
// one sheet of flame: middle, width and height of its tongue, and how fast it climbs
float sheet(vec2 p, float cx, float w, float tall, float sp, float seed){
  float y = p.y / tall, up = uTime * sp; if (y > 1.25) return 0.;
  float sway = (fbm(vec2(seed, p.y * 1.5 - up * .55)) - .47) * 1.15 * y + (n(vec2(p.x * 3. + seed, p.y * 5. - up * 1.6)) - .5) * .2 * y;
  float x = abs(p.x - cx - sway) / w, rough = fbm(vec2((p.x - cx) * 3.4 + seed * 3., p.y * 2.6 - up * 1.25));
  float body = (1. - y) * 1.15 - x * x * (.55 + 1.9 * y) + .12, lick = (rough - .5) * (.35 + 1.9 * y);
  return clamp(body + lick, 0., 1.2) * smoothstep(0., .07, p.y + .02);
}
void main(){
  float f = 1. + uFeed * .3, a = sheet(vP, 0., .5, .84 * f, 1.35, 3.1), b = sheet(vP, -.33, .3, .58 * f, 1.6, 11.7), c = sheet(vP, .34, .29, .62 * f, 1.5, 27.4), d = sheet(vP, .1, .2, .98 * f, 1.8, 41.9) * .8;
  float heat = max(max(a, d), max(b, c)) * .72 + (a + b + c) * .17;
  float al = smoothstep(.06, .34, heat); if (al < .004) discard;
  float core = heat * (1.18 - vP.y * .55) + uFeed * .08;
  vec3 col = mix(vec3(.42, .015, .0), vec3(.95, .1, .005), smoothstep(.08, .36, core)); col = mix(col, vec3(1., .27, .015), smoothstep(.34, .6, core)); col = mix(col, vec3(1., .5, .07), smoothstep(.6, .88, core)); col = mix(col, vec3(1., .76, .3), smoothstep(.9, 1.2, core));
  col = mix(col, vec3(.8, .12, .01), smoothstep(.1, .0, vP.y) * .5);
  al *= mix(.95, .6, smoothstep(.55, 1., vP.y)); float edge = smoothstep(1., .86, abs(vP.x)) * smoothstep(1., .9, vP.y); al *= edge;
  gl_FragColor = vec4(col, 1.);
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * al * 1.05, al * .8);
}`;

/** createFire(ctx, { w, h }): put `group` where the wood lies. feed(k) makes the flames leap, as they do when ghee falls in. */
export function createFire(ctx, { w = 2, h = 2.4 } = {}) {
  const geo = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), u = { uTime: ctx.uniforms.uTime, uFeed: { value: 0 }, uSize: { value: new THREE.Vector2(w, h) }, uLift: { value: 0 } };
  const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  const group = new THREE.Mesh(geo, mat); group.frustumCulled = false; group.renderOrder = 18; group.name = 'fire'; let want = 0;
  return { group, get heat() { return u.uFeed.value; }, feed(k = 1) { want = Math.max(want, k); }, update(dt) { want *= Math.exp(-dt * 1.1); u.uFeed.value += (want - u.uFeed.value) * (1 - Math.exp(-dt * 5)); }, dispose() { geo.dispose(); mat.dispose(); } };
}
