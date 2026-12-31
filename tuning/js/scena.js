/* Garáž, světla, mokrá podlaha, kamera a závěrečné efekty. Zdi i podlahu osvětlují neonové trubice počítané přímo ve shaderu. */
import { skrinka, VER } from './skrinka.js';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { vystup } from './vystup.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), C = (h, k = 1) => new THREE.Color(h).multiplyScalar(k);
export const MOTIVY = {
  oranz: { n: 'Garáž', a: '#ff7a14', b: '#ffb45e', s: '#fff1e0', zed: '#96918b', amb: .05, strop: 1.35 },
  neon: { n: 'Neon', a: '#ff1f8f', b: '#13c8ff', s: '#cfd8ff', zed: '#77758c', amb: .03, strop: .55 },
  podzemi: { n: 'Podzemí', a: '#1fd6a0', b: '#b8ff3c', s: '#d6ffe9', zed: '#6d7a74', amb: .03, strop: .6 },
  noc: { n: 'Noc', a: '#3a6bff', b: '#8a4dff', s: '#bcd0ff', zed: '#6a7086', amb: .025, strop: .5 },
  laser: { n: 'Laser', a: '#b01cff', b: '#1fffb0', s: '#d9c8ff', zed: '#6f6a80', amb: .025, strop: .45 },
  zapad: { n: 'Západ', a: '#ff4a6a', b: '#ffb43e', s: '#ffd9c0', zed: '#8d7c78', amb: .04, strop: .8 },
  led: { n: 'Led', a: '#7fd8ff', b: '#ffffff', s: '#e6f6ff', zed: '#8a96a2', amb: .06, strop: .95 },
  studio: { n: 'Studio', a: '#cfd6e2', b: '#cfd6e2', s: '#ffffff', zed: '#a9acb2', amb: .16, strop: 1.15 },
};
const RX = 7.2, RZ = 5.6, RY = 4.1, NS = 8;
const SVIT = `
uniform vec3 uLA[${NS}], uLB[${NS}], uLC[${NS}]; uniform float uAmb;
float sq(float x) { return x * x; }
vec3 svit(vec3 p, vec3 n) { vec3 s = vec3(0.); for (int i = 0; i < ${NS}; i++) { vec3 ab = uLB[i] - uLA[i]; float t = clamp(dot(p - uLA[i], ab) / dot(ab, ab), 0., 1.); vec3 d = uLA[i] + ab * t - p; float r = dot(d, d); s += uLC[i] * (max(dot(n, d) / sqrt(r + .001), 0.) * .85 + .15) / (r + .22); } return s; }`;

export function beton() { // R jemné zrno, G velké skvrny, B louže
  const n = 512, f = (o, s) => { const g = o, v = Float32Array.from({ length: g * g }, () => s()); return (x, y) => { x = x / n * g; y = y / n * g; const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), w = b * b * (3 - 2 * b), q = (p, r) => v[((r % g) + g) % g * g + ((p % g) + g) % g]; return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - w) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * w; }; };
  let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647, o1 = f(128, r), o2 = f(48, r), o3 = f(16, r), o4 = f(6, r), o5 = f(9, r), o6 = f(22, r), d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const k = (y * n + x) * 4; d[k] = 255 * (.35 * r() + .4 * o1(x, y) + .25 * o2(x, y)); d[k + 1] = 255 * (.5 * o4(x, y) + .32 * o3(x, y) + .18 * o2(x, y)); d[k + 2] = 255 * (.6 * o5(x, y) + .28 * o6(x, y) + .12 * o2(x, y)); d[k + 3] = 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

export function scena(platno) {
  const r = new THREE.WebGLRenderer({ canvas: platno, antialias: false, powerPreference: 'high-performance' });
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.12;
  /* chyba překladu shaderu na konkrétní grafice se zapíše k měření plynulosti */ const chyby = []; let vadne = 0; r.debug.onShaderError = (gl, p, v, f) => { const t = [gl.getProgramInfoLog(p), gl.getShaderInfoLog(v), gl.getShaderInfoLog(f)].filter(Boolean).join(' | ').slice(0, 260); chyby.push(t); console.error('shader', t); /* kdyby nový obraz na nějaké grafice nešel přeložit, jede se bez zastínění a paprsků */ if (!vadne) { vadne = 1; setTimeout(() => api.velikost(), 0); } };
  const sc = new THREE.Scene(); sc.background = new THREE.Color(0x030304);
  const cam = new THREE.PerspectiveCamera(40, 1, .15, 60); cam.layers.enable(1); cam.position.set(-5, 1.5, 5);
  const U = { uLA: { value: [] }, uLB: { value: [] }, uLC: { value: [] }, uAmb: { value: .03 }, uBet: { value: beton() }, uZed: { value: new THREE.Color() }, uNe: { value: new THREE.Color(0) }, uSv: { value: 0 }, uSc: { value: new THREE.Color(1, 1, 1) }, uZs: { value: 0 }, uVys: { value: 0 }, uAk: { value: new THREE.Color() } };
  for (let i = 0; i < NS; i++) { U.uLA.value.push(V(0, 99, 0)); U.uLB.value.push(V(1, 99, 0)); U.uLC.value.push(new THREE.Color(0)); }

  /* ---- zdi, strop, sloupy ---- */
  const zedM = typ => new THREE.ShaderMaterial({ uniforms: U, defines: { TYP: typ }, vertexShader: 'varying vec3 vP, vN; void main(){ vec4 p = modelMatrix * vec4(position,1.); vP = p.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `varying vec3 vP, vN; uniform sampler2D uBet; uniform vec3 uZed, uAk; ${SVIT}
void main(){ vec3 n = normalize(vN), a = abs(n); vec2 q = a.y > .5 ? vP.xz : a.x > .5 ? vP.zy : vP.xy; vec3 b = texture2D(uBet, q * .23).rgb, b2 = texture2D(uBet, q * .061 + .3).rgb; float k = .42 + .4 * b.g + .32 * b.r; k *= .62 + .7 * b2.g;
#if TYP == 0
  vec2 pn = vec2(fract(q.x / 1.8 + .5) - .5, fract(q.y / 1.37) ); float sp = smoothstep(.0045, .001, abs(pn.x)) + smoothstep(.006, .0015, abs(pn.y - .5) ); k *= 1. - .55 * clamp(sp, 0., 1.); vec2 d = vec2(abs(abs(pn.x) - .36) * 1.8, (abs(pn.y - .75) ) ); k *= 1. - .5 * smoothstep(.024, .016, length(vec2(d.x, min(abs(pn.y - .2), abs(pn.y - .8)) * 1.37)));
  k *= .5 + .5 * smoothstep(0., .5, vP.y);
#elif TYP == 1
  k = .3 + .1 * b.r; float v = fract(vP.y * 7.5); k *= .45 + .75 * smoothstep(0., .5, v) * smoothstep(1., .8, v);
#elif TYP == 2
  k = .15 + .1 * b.r; k *= .75 + .5 * b2.g;
#elif TYP == 3
  k = .16 + .05 * b.r; float h = abs(fract(vP.y / .19) - .5); k *= 1. - .8 * smoothstep(.44, .47, h); k += .22 * smoothstep(.36, .38, h) * smoothstep(.42, .4, h);
#endif
  vec3 c = uZed * k; gl_FragColor = vec4(c * (svit(vP, n) + uAmb), 1.); }` });
  const mz = [0, 1, 2, 3].map(zedM), pokoj = new THREE.Group(); sc.add(pokoj);
  const steny = [], stena = (w, h, p, ry, rx, m) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.position.set(...p); o.rotation.set(rx, ry, 0); return o; };
  const mk = (n, d) => { const g = new THREE.Group(); g.userData = { n, d }; steny.push(g); pokoj.add(g); return g; };   // skupina zmizí, když je kamera za její zdí
  const box = (g, m, w, h, d, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mz[m]); o.position.set(x, y, z); g.add(o); return o; };
  const zad = mk(V(-1, 0, 0), RX), pred = mk(V(1, 0, 0), RX), lev = mk(V(0, 0, -1), RZ), prav = mk(V(0, 0, 1), RZ), str = mk(V(0, -1, 0), RY);
  zad.add(stena(RZ * 2, RY, [RX, RY / 2, 0], -Math.PI / 2, 0, mz[0])); pred.add(stena(RZ * 2, RY, [-RX, RY / 2, 0], Math.PI / 2, 0, mz[0])); lev.add(stena(RX * 2, RY, [0, RY / 2, RZ], Math.PI, 0, mz[0])); prav.add(stena(RX * 2, RY, [0, RY / 2, -RZ], 0, 0, mz[0])); str.add(stena(RX * 2, RZ * 2, [0, RY, 0], 0, Math.PI / 2, mz[2]));
  { const v = stena(4.6, 3.05, [RX - .03, 1.525, 0], -Math.PI / 2, 0, mz[1]); zad.add(v); box(zad, 2, .12, .16, 4.9, RX - .06, 3.12, 0); for (const s of [1, -1]) box(zad, 2, .12, 3.1, .16, RX - .06, 1.55, s * 2.38); }
  for (const [g, s] of [[lev, 1], [prav, -1]]) { for (const x of [-4.8, -1.6, 1.6, 4.8]) { box(g, 2, .26, RY, .03, x, RY / 2, s * (RZ - .05)); box(g, 2, .03, RY, .24, x, RY / 2, s * (RZ - .16)); box(g, 2, .26, RY, .03, x, RY / 2, s * (RZ - .28)); }
    const d = new THREE.Mesh(new THREE.CylinderGeometry(.19, .19, RX * 2 - .3, 20, 1), mz[2]); d.rotation.z = Math.PI / 2; d.position.set(0, 3.5, s * (RZ - .55)); g.add(d);
    for (const x of [-3.2, 3.2]) { box(g, 3, 2.3, .82, .6, x, .47, s * (RZ - .42)); box(g, 2, 2.4, .05, .68, x, .905, s * (RZ - .42)); } box(g, 3, .72, 1.02, .5, 0, .6, s * (RZ - .42)); }
  for (const x of [-4.8, -1.6, 1.6, 4.8]) { box(str, 2, .2, .03, RZ * 2, x, RY - .36, 0); box(str, 2, .03, .34, RZ * 2, x, RY - .18, 0); }

  /* ---- neonové trubice ---- */
  const trub = [], trubice = (g, a, b, kdo, sila, rr = .022) => { const A = V(...a), B = V(...b), m = new THREE.MeshBasicMaterial(), o = new THREE.Mesh(new THREE.CapsuleGeometry(rr, A.distanceTo(B), 4, 10), m); o.position.copy(A).add(B).multiplyScalar(.5); o.quaternion.setFromUnitVectors(V(0, 1, 0), B.clone().sub(A).normalize()); g.add(o); trub.push({ m, A, B, kdo, sila }); };
  for (const z of [-1.35, 1.35]) trubice(str, [-4.4, 3.52, z], [4.4, 3.52, z], 's', 1, .035);
  trubice(prav, [-6.6, 2.55, -RZ + .06], [6.6, 2.55, -RZ + .06], 'a', 1); trubice(lev, [-6.6, 2.55, RZ - .06], [6.6, 2.55, RZ - .06], 'a', 1);
  for (const s of [1, -1]) { trubice(zad, [RX - .1, .15, s * 2.75], [RX - .1, 3.3, s * 2.75], 'b', .9); trubice(pred, [-RX + .06, .2, s * 2.4], [-RX + .06, 3.4, s * 2.4], 'b', .9); }
  /* znak na zadní vratové stěně */
  const znakM = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: 0 }); { const o = new THREE.Mesh(new THREE.PlaneGeometry(2.1, .94), znakM); o.position.set(RX - .07, 1.95, 0); o.rotation.y = -Math.PI / 2; zad.add(o); const o2 = new THREE.Mesh(new THREE.PlaneGeometry(2.1, .94), znakM); o2.position.set(-RX + .04, 2.1, 0); o2.rotation.y = Math.PI / 2; pred.add(o2); }
  new THREE.TextureLoader().load('znak.webp', t => { t.colorSpace = THREE.SRGBColorSpace; znakM.map = t; znakM.opacity = 1; znakM.needsUpdate = true; api.zmena(); });

  /* ---- podlaha: odraz s rozmazáním přes mipmapy ---- */
  const zrc = new Reflector(new THREE.PlaneGeometry(34, 34), { textureWidth: 512, textureHeight: 512, multisample: 0, clipBias: .001, shader: { name: 'podlaha', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, ...Object.fromEntries(Object.keys(U).map(k => [k, { value: null }])) },
    vertexShader: 'uniform mat4 textureMatrix; varying vec4 vU; varying vec3 vP; void main(){ vec4 p = modelMatrix * vec4(position,1.); vP = p.xyz; vU = textureMatrix * vec4(position,1.); gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `uniform sampler2D tDiffuse, uBet; varying vec4 vU; varying vec3 vP; uniform vec3 uNe, uSc, uZed; uniform float uSv, uZs, uVys; ${SVIT}
float ram(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
void main(){ vec3 b = texture2D(uBet, vP.xz * .31).rgb, b2 = texture2D(uBet, vP.zx * .083 + .17).rgb; float mok = smoothstep(.42, .62, b2.b * .8 + b.b * .22);
  float k = (.5 + .5 * b.g) * (.7 + .4 * b.r) * (.65 + .6 * b2.g) * mix(1., .55, mok); vec2 sp = abs(fract(vP.xz / 3.2 + .5) - .5); k *= 1. - .5 * smoothstep(.0035, .0012, min(sp.x, sp.y));
  float d = ram(vP.xz, vec2(2.2, .84), .3), st = mix(.035, 1., smoothstep(-.35, .42, d)); vec3 sv = svit(vP, vec3(0.,1.,0.)) * st + uAmb * st;
  float zar = exp(-max(d, 0.) * 2.6) * smoothstep(-.75, .02, d); sv += uNe * (zar * 2.4 + exp(-max(d, 0.) * .95) * .35);
  float px = -vP.x - 2.35; if (px > 0.) { float w = .5 + px * .32; float l = exp(-sq((abs(vP.z) - .62) / w)) * smoothstep(0., .9, px) / (1. + px * px * .1); sv += uSc * uSv * l * 1.7; }
  float pz = vP.x - 2.3; sv += vec3(1., .03, .015) * uZs * exp(-sq(vP.z / 1.05)) * exp(-sq((pz - .28) / .6)) * .55;
  vec3 c = vec3(.27) * mix(vec3(1.), uZed * 1.5, .5) * k * sv;
  vec2 uv = vU.xy / vU.w; float lod = mix(4.1, 1.15, mok) + b.r * .55, da = length(cameraPosition - vP); vec2 pos = (b.rg - .5) * mix(.03, .006, mok); float e = exp2(lod) / 900.; vec3 o = vec3(0.);
  o += textureLod(tDiffuse, uv + pos, lod).rgb * .28; o += (textureLod(tDiffuse, uv + pos + vec2(e, e * .4), lod).rgb + textureLod(tDiffuse, uv + pos + vec2(-e, -e * .4), lod).rgb + textureLod(tDiffuse, uv + pos + vec2(-e * .4, e * 1.4), lod).rgb + textureLod(tDiffuse, uv + pos + vec2(e * .4, -e * 1.4), lod).rgb) * .18;
  float ct = clamp(normalize(cameraPosition - vP).y, 0., 1.), fr = .055 + .945 * pow(1. - ct, 4.2); c += min(o, vec3(6.)) * fr * mix(.5, 1.05, mok);
  gl_FragColor = vec4(c, 1.); }` } });
  zrc.rotation.x = -Math.PI / 2; for (const k in U) zrc.material.uniforms[k] = U[k]; const rt = zrc.getRenderTarget(); rt.texture.generateMipmaps = true; rt.texture.minFilter = THREE.LinearMipmapLinearFilter; sc.add(zrc);

  /* ---- prostředí pro odrazy v laku: garáž + světelné panely, které v záběru nejsou vidět ---- */
  const panely = new THREE.Group(), pm = []; const panel = (w, h, p, cil, kdo, s) => { const m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.position.set(...p); o.lookAt(...cil); panely.add(o); pm.push({ m, kdo, s }); };
  panel(8.6, .5, [0, 3.45, -1.35], [0, 0, -1.35], 's', 6.5); panel(8.6, .5, [0, 3.45, 1.35], [0, 0, 1.35], 's', 6.5); panel(11, .3, [0, 2.3, -5.4], [0, 1.2, 0], 'a', 6.5); panel(11, .3, [0, 2.3, 5.4], [0, 1.2, 0], 'a', 6.5);
  panel(.35, 3.2, [7, 1.7, 2.7], [0, 1, 0], 'b', 5); panel(.35, 3.2, [7, 1.7, -2.7], [0, 1, 0], 'b', 5); panel(.35, 3.2, [-7, 1.7, 2.4], [0, 1, 0], 'b', 5); panel(.35, 3.2, [-7, 1.7, -2.4], [0, 1, 0], 'b', 5);
  panel(10, 1.5, [0, 1.5, 5.5], [0, 1.2, 0], 's', .62); panel(10, 1.5, [0, 1.5, -5.5], [0, 1.2, 0], 's', .62); panel(3.2, .9, [-6.9, 2.6, 0], [0, .8, 0], 's', 2.2); panel(3.2, .9, [6.9, 2.6, 0], [0, .8, 0], 's', 2.2);
  const pmrem = new THREE.PMREMGenerator(r), kostka = new THREE.WebGLCubeRenderTarget(512, { type: THREE.HalfFloatType, generateMipmaps: false }); let envRT = null;
  const hem = new THREE.HemisphereLight(0x000000, 0x000000, 1), klic = new THREE.DirectionalLight(0xffffff, .5); klic.position.set(-3, 6, 3.5); sc.add(hem, klic);

  let zakladL = [], zakladT = [];
  const api = { r, sc, cam, U, hem, motiv: null, /* světelná show: násobek jasu trubic, null = zpět */ blikej(f) { trub.forEach((t, i) => { const k = f ? f(i) : 1; U.uLC.value[i].copy(zakladL[i]).multiplyScalar(k); t.m.color.copy(zakladT[i]).multiplyScalar(k); }); }, prekresli: 2, zmena(n = 2) { api.prekresli = Math.max(api.prekresli, n); },
    nastavMotiv(id) { const m = MOTIVY[id] || MOTIVY.oranz; api.motiv = id; const bar = { a: m.a, b: m.b, s: m.s };
      trub.forEach((t, i) => { const k = t.kdo === 's' ? m.strop : 1; t.m.color.copy(C(bar[t.kdo], (t.kdo === 's' ? 3.4 : 3.1) * t.sila * k)); U.uLA.value[i].copy(t.A); U.uLB.value[i].copy(t.B); U.uLC.value[i].copy(C(bar[t.kdo], (t.kdo === 's' ? 1.15 : .75) * t.sila * k)); });
      zakladL = U.uLC.value.map(q => q.clone()); zakladT = trub.map(t => t.m.color.clone()); U.uAmb.value = m.amb; U.uZed.value.set(m.zed); U.uAk.value.set(m.a); znakM.color.copy(C(m.a, 2.2)); pm.forEach(q => q.m.color.copy(C(bar[q.kdo], q.s * (q.kdo === 's' ? m.strop : 1))));
      hem.color.copy(C(m.s, .35 * m.strop)); klic.color.set(m.s); klic.intensity = .45 * m.strop;
      /* odrazové prostředí */
      const es = new THREE.Scene(); es.background = new THREE.Color(0x020203); es.add(pokoj, panely); steny.forEach(g => g.visible = true); const f = new THREE.Mesh(new THREE.PlaneGeometry(RX * 2, RZ * 2), new THREE.MeshBasicMaterial({ color: C(m.zed, .02 + m.amb * .5) })); f.rotation.x = -Math.PI / 2; es.add(f);
      const cc = new THREE.CubeCamera(.1, 40, kostka); cc.position.set(0, .85, 0); const tm = r.toneMapping; r.toneMapping = THREE.NoToneMapping; cc.update(r, es); if (envRT) envRT.dispose(); envRT = pmrem.fromCubemap(kostka.texture); r.toneMapping = tm; sc.add(pokoj); f.geometry.dispose(); f.material.dispose();
      sc.environment = envRT.texture; sc.environmentIntensity = 1; api.zmena(3); },
    neon(c, s) { U.uNe.value.copy(C(c, s)); hem.groundColor.copy(C(c, s * 2.6)); } };

  /* ---- kamera ---- */
  const ctl = new OrbitControls(cam, platno); Object.assign(ctl, { enableDamping: true, dampingFactor: .08, enablePan: false, minPolarAngle: .5, maxPolarAngle: Math.PI * .497, minDistance: 1.3, maxDistance: 13, rotateSpeed: .75, autoRotateSpeed: -.55 }); ctl.target.set(0, .62, 0); api.ctl = ctl;
  let let_ = null; ctl.addEventListener('change', () => api.zmena()); ctl.addEventListener('start', () => { let_ = null; api.dotek && api.dotek(); });
  let vloz = { h: 0, d: 0, l: 0, p: 0 };   // okraje, které zakrývá ovládání
  /* az = úhel od předku (0 = zepředu, 90 = levý bok, 180 = zezadu), el = výška, s = kolik metrů se má vejít na šířku / v = na výšku */
  /* pohled z kabiny: o = oči (v osách vozu), h = kam se dívám (0 vpřed, + doleva), v = výška pohledu, z = přiblížení */
  let uv = null; const prsty = new Map(); let rozt = 0; const zmenHled = (dx, dy) => { const k = cam.fov / (platno.clientHeight || 1) * Math.PI / 180 * 1.15; uv.ch = Math.max(-2.7, Math.min(2.7, uv.ch + dx * k)); uv.cv = Math.max(-1.15, Math.min(.75, uv.cv + dy * k)); api.zmena(2); };
  const dovnitr = (p, hned) => { if (p.vysku && platno.clientWidth < platno.clientHeight * .8) p = { ...p, ...p.vysku }; const byl = !!uv, h = p.h * Math.PI / 180, v = p.v * Math.PI / 180; let_ = null; if (!byl) { ctl.enabled = false; ctl.autoRotate = false; cam.near = .035; prolni(); } uv = { o: byl && !hned ? uv.o : V(...p.o), co: V(...p.o), h: byl && !hned ? uv.h : h, v: byl && !hned ? uv.v : v, ch: h, cv: v, z: byl && !hned ? uv.z : p.z || 1, cz: p.z || 1 }; api.zmena(4); };
  const ven = () => { if (!uv) return; uv = null; cam.near = .15; ctl.enabled = true; api.velikost(); prolni(); };
  const prolni = () => { try { platno.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' }); } catch { /* bez prolnutí */ } };
  const krokUv = dt => { const k = 1 - Math.exp(-dt * 9), q = uv; if (Math.abs(q.ch - q.h) + Math.abs(q.cv - q.v) + Math.abs(q.cz - q.z) + q.o.distanceTo(q.co) > .0006) api.zmena(2); q.h += (q.ch - q.h) * k; q.v += (q.cv - q.v) * k; q.z += (q.cz - q.z) * k; q.o.lerp(q.co, k * .7); const a = cam.aspect, sir = (a < .8 ? 58 : a < 1.25 ? 70 : 82) / q.z; cam.fov = Math.min(a < .8 ? 88 : 80, 2 * Math.atan(Math.tan(sir * Math.PI / 360) / a) * 180 / Math.PI); cam.position.copy(q.o); if (api.kast) { api.kast.updateMatrixWorld(); cam.position.applyMatrix4(api.kast.matrixWorld); } cam.up.set(0, 1, 0); cam.lookAt(cam.position.x - Math.cos(q.h) * Math.cos(q.v), cam.position.y + Math.sin(q.v), cam.position.z + Math.sin(q.h) * Math.cos(q.v)); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); };
  platno.addEventListener('pointerdown', e => { if (!uv || hra) return; prsty.set(e.pointerId, [e.clientX, e.clientY]); rozt = 0; try { platno.setPointerCapture(e.pointerId); } catch { /* bez zachycení */ } });
  platno.addEventListener('pointermove', e => { const q = prsty.get(e.pointerId); if (!uv || !q) return; if (prsty.size === 1) zmenHled(e.clientX - q[0], e.clientY - q[1]); q[0] = e.clientX; q[1] = e.clientY; if (prsty.size === 2) { const [a, b] = [...prsty.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (rozt) { uv.cz = Math.max(.8, Math.min(3, uv.cz * d / rozt)); api.zmena(2); } rozt = d; } });
  for (const u of ['pointerup', 'pointercancel']) platno.addEventListener(u, e => { prsty.delete(e.pointerId); rozt = 0; }); platno.addEventListener('wheel', e => { if (uv && !hra) { e.preventDefault(); uv.cz = Math.max(.8, Math.min(3, uv.cz * Math.exp(-e.deltaY * .0012))); api.zmena(2); } }, { passive: false });
  Object.defineProperty(api, 'uvnitr', { get: () => !!uv });
  api.pohled = (p, hned) => { if (p.o) { dovnitr(p, hned); if (hned) krokUv(1); return; } if (uv) { ven(); hned = true; } ctl.minDistance = p.min || 1.3; const w = platno.clientWidth || 1, h = platno.clientHeight || 1; if (w < h * .8 && p.vysku) p = { ...p, ...p.vysku }; const vw = w - vloz.l - vloz.p, vh = h - vloz.h - vloz.d, a = p.az * Math.PI / 180, e = p.el * Math.PI / 180; const t = Math.tan(cam.fov * Math.PI / 360), sir = p.s ?? (4.75 * Math.abs(Math.sin(a)) + 1.95 * Math.abs(Math.cos(a))) * (p.k ?? 1), vys = p.v ?? 1.75;
    const d = Math.min(12.5, Math.max(sir / 2 / (t * vw / h), vys / 2 / (t * vh / h)) + (p.hl ?? (p.s ? 0 : .9 + .7 * Math.abs(Math.cos(a))))); const c = V(...(p.c || [0, .66, 0])), k = c.clone().add(V(-Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)).multiplyScalar(d));
    if (hned) { let_ = null; cam.up.set(0, 1, 0); cam.position.copy(k); ctl.target.copy(c); ctl.update(); api.zmena(); return; }
    const s0 = new THREE.Spherical().setFromVector3(cam.position.clone().sub(ctl.target)), s1 = new THREE.Spherical().setFromVector3(k.clone().sub(c)); let dt = s1.theta - s0.theta; dt = ((dt + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; let_ = { t: 0, s0, s1, dt, c0: ctl.target.clone(), c1: c }; api.zmena(); };
  api.vlozky = v => { vloz = { ...vloz, ...v }; posun(); api.zmena(3); };
  const posun = () => { const w = platno.clientWidth, h = platno.clientHeight; if (!w) return; cam.setViewOffset(w, h, (vloz.p - vloz.l) / 2, (vloz.d - vloz.h) / 2, w, h); };

  /* ---- výstup ---- */
  const vy = vystup(r); api.vystup = vy; vy.nastav([.38, .5, 1.35]); vy.barvy({ kon: .10, syt: 1.05 });
  const DPR = Math.min(devicePixelRatio || 1, 2), MOBIL = matchMedia('(pointer:coarse)').matches; let dpr = MOBIL ? Math.min(DPR, 1.75) : DPR, hra = null;
  let tpT = 0, tpN = 0, tpM = 0, tpC = 0;
  /* stupně kvality za jízdy: [rozlišení, zmenšení záře, velikost odrazu, odraz každý kolikátý snímek]; telefon si najde ten, který utáhne */
  /* počítač: nejvyšší stupeň kreslí víc bodů, než má displej, a zmenší je (hladké hrany) */ const JEMNE = Math.min(2, DPR < 1.6 ? DPR * 1.4 : DPR), STUPNE = MOBIL ? [[1.6, 2, .46, 1], [1.4, 2, .42, 1], [1.2, 2, .38, 2], [1.05, 3, .34, 2], [.92, 3, .3, 2], [.8, 3, .26, 3]] : [[JEMNE, 2, .46, 1], [DPR, 2, .46, 1], [Math.min(DPR, 1.2), 2, .40, 1], [Math.min(DPR, 1), 2, .36, 2], [.9, 3, .3, 2], [.75, 3, .26, 3]], KLIC = MOBIL ? 'rst.stupen' : 'rst.stupenPC', pamet = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  let st = pamet(KLIC) ?? (MOBIL ? 2 : 1), meze = [0, 5], spatny = -1; const stupen = () => STUPNE[st]; api.dpr = () => hra ? (MOBIL ? Math.min(DPR, stupen()[0]) : stupen()[0]) : dpr;
  /* 'auto' podle telefonu, 'uspora' hlavně plynule, 'krasa' hlavně krásně */
  api.rezimKvality = k => { meze = k === 'uspora' ? [3, 5] : k === 'krasa' ? [0, MOBIL ? 1 : 3] : [0, 5]; st = Math.max(meze[0], Math.min(meze[1], st)); spatny = -1; if (hra) velCeka = 1; };
  /* přepnutí na jinou scénu (jízda) a zpátky; h = { sc, cam, krok(dt), velikost(w, h, dpr), bloom: [síla, poloměr, práh], expozice } */
  api.prepni = h => { hra = h || null; if (!h) { vy.svet = null; vy.barvy({ kon: .10, syt: 1.05 }); } r.toneMappingExposure = h?.expozice || 1.12; ctl.enabled = !h; vy.nastav(h?.bloom || [.38, .5, 1.35]); vy.mO.uniforms.vin.value = h ? .30 : 0; vy.mO.uniforms.roz.value = 0; if (!h) vy.mO.uniforms.kap.value = 0; /* kapky z města nepatří do garáže */ nulujMereni(); tpC = 0; api.velikost(); api.zmena(3); };
  /* ---- příprava jízdy: shadery se zadají všechny najednou a přeloží se na pozadí, stránka mezitím žije; nic se nesmí kreslit dřív, jinak by se čekalo na každý zvlášť ---- */
  const snimek = () => new Promise(q => { let h = 0; const f = () => { if (!h) { h = 1; q(); } }; requestAnimationFrame(f); setTimeout(f, 90); }), hotovych = () => { let n = 0; for (const p of r.info.programs) if (p.isReady()) n++; return n; };
  api.drz = 0; api.zadej = (o, k, s = null) => { const a = r.getRenderTarget(); r.setRenderTarget(vy.cil); try { r.compile(o, k, s); } finally { r.setRenderTarget(a); } }; api.zadejVystup = () => vy.predem(!MOBIL && !vadne && (api.uroven ?? 2) > 1);
  api.prelozeno = async (postup, lim = 120000) => { const t0 = performance.now(), n0 = hotovych(); for (;;) { const n = r.info.programs.length, h = hotovych(); postup?.(n > n0 ? (h - n0) / (n - n0) : 1); if (h >= n || performance.now() - t0 > lim) return; await snimek(); } };
  /* objekt, který přibyde až za jízdy, se ukáže, teprve když má shadery přeložené */ api.ukaz = async (o, k, s) => { o.visible = false; api.zadej(o, k, s); const L = r.info.programs.filter(p => !p.isReady()), t0 = performance.now(); while (L.some(p => !p.isReady()) && performance.now() - t0 < 60000) await new Promise(q => setTimeout(q, 60)); o.visible = true; };
  /* textury a tvary (i toho, co zatím není vidět) se nahrají teď a po kouscích, ne za jízdy: každý kousek se nakreslí do malého obrázku */
  api.nahraj = async (s, k, postup) => { const L = [], maly = new THREE.WebGLRenderTarget(64, 64, { type: vy.cil.texture.type, samples: vy.cil.samples, depthBuffer: true }), k2 = k.clone(), gl = r.getContext(), bod = new Uint8Array(4), cekej2 = new THREE.WebGLRenderTarget(1, 1); k2.layers.set(31); /* telefon nahrává jen to, co je vidět (paměť), a příprava má časový strop */ const videt = o => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; }; s.traverse(o => { if (o.isMesh || o.isPoints || o.isLine || o.isSprite) { if (!MOBIL || videt(o)) L.push(o); } else if (o.isLight) o.layers.enable(31); }); let t = performance.now(); const t0 = t;
    for (let i = 0; i < L.length && performance.now() - t0 < 25000;) { const V = []; s.traverse(o => { if (!o.visible || o.frustumCulled) { V.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; } }); try { do { const D = L.slice(i, i += 6); D.forEach(o => o.layers.enable(31)); r.setRenderTarget(maly); r.render(s, k2); D.forEach(o => o.layers.disable(31)); /* počkat, až to karta opravdu má */ r.setRenderTarget(cekej2); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, bod); } while (i < L.length && performance.now() - t < 40); } finally { V.forEach(([o, a, b]) => { o.visible = a; o.frustumCulled = b; }); r.setRenderTarget(null); } postup?.(Math.min(1, i / L.length)); await snimek(); t = performance.now(); }
    s.traverse(o => { if (o.isLight) o.layers.disable(31); }); maly.dispose(); cekej2.dispose(); };
  /* prohlížeč hře sebral grafiku: říct to a načíst stránku znovu, ne nechat stát poslední obrázek */ platno.addEventListener('webglcontextlost', e => { e.preventDefault(); skrinka.chyba('ztráta grafiky', 'webglcontextlost'); try { localStorage.setItem('rst.opatrne', VER); } catch { /* nic */ } api.ztrata?.(); setTimeout(() => location.reload(), 2600); }); platno.addEventListener('webglcontextrestored', () => location.reload());
  api.velikost = () => { const w = platno.clientWidth, h = platno.clientHeight; if (!w || !h) return; const q0 = api.dpr(), pc = !MOBIL && !vadne && (api.uroven ?? 2) > 1; vy.efekty = hra ? { ao: pc && st < 5, paprsky: pc && st < 4, odraz: pc && st < 3 } : { ao: pc, paprsky: false }; vy.polomer = hra ? 1.15 : .30; r.setPixelRatio(q0); r.setSize(w, h, false); vy.velikost(w * q0, h * q0, 4, hra ? stupen()[1] : 2); if (hra) { hra.velikost(w, h, q0, stupen()[2], stupen()[3], st); return; } cam.aspect = w / h; cam.fov = w / h < .8 ? 58 : w / h < 1.25 ? 44 : 34; posun(); cam.updateProjectionMatrix(); const q = Math.min(1024, Math.round(Math.max(w, h) * dpr * .5)); rt.setSize(Math.round(q * Math.min(1, w / h)), Math.round(q * Math.min(1, h / w))); api.zmena(3); };
  /* změna velikosti obraz smaže, proto se udělá až těsně před dalším kreslením; jinak problikne prázdný snímek */ let velCeka = 0; new ResizeObserver(() => { velCeka = 1; }).observe(platno); api.velikost();
  api.kresli = () => { if (hra) { vy.ostrost = hra.ostrost?.() || null; return vy.kresli(hra.sc, hra.cam); } { const d = cam.position.distanceTo(api.ctl.target); vy.ostrost = cam.position.length() < 1.4 ? null : { d, mrt: Math.max(.36, Math.min(.66, 2.25 / d)), am: 2.6, R: .010 }; } for (const g of steny) { const n = g.userData.n, d = g.userData.d; g.visible = cam.position.dot(n) > -d + .05; } vy.kresli(sc, cam); };
  /* fotka ve vyšším rozlišení */
  api.fotka = (w, h, mime = 'image/jpeg') => { const d0 = dpr, v0 = vloz; r.setPixelRatio(1); r.setSize(w, h, false); vy.velikost(w, h, 4, 2); cam.clearViewOffset(); cam.aspect = w / h; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); api.kresli(); const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(platno, 0, 0); dpr = d0; vloz = v0; api.velikost(); return c; };
  /* snímek z jízdy */
  api.fotkaHry = (w, h) => { r.setPixelRatio(1); r.setSize(w, h, false); vy.velikost(w, h, 4, 2); hra.velikost(w, h, 1, .46, 1); api.kresli(); const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(platno, 0, 0); api.velikost(); return c; };
  /* ---- rytmus snímků: nejvýš 60 za vteřinu, vždy celý násobek obnovení displeje; když telefon nestíhá, ubere se kvalita, ne plynulost ---- */
  let vs = 1 / 60, posl = 0, rafP = 0, nas = 1, okno = 0, vyn = 0, klid = 0, cekej = 20; const iv = [], ZN = [1 / 240, 1 / 165, 1 / 144, 1 / 120, 1 / 90, 1 / 75, 1 / 60], mr = { n: 0, vyn: 0, t: 0, dl: 0, max: 0, zmen: 0, zas: [] };
  const nulujMereni = () => { okno = vyn = klid = 0; cekej = 40; nas = 1; Object.assign(mr, { n: 0, vyn: 0, t: 0, dl: 0, max: 0, zmen: 0, zas: [] }); };
  api.mereni = () => ({ fps: mr.t ? +(mr.n / mr.t).toFixed(1) : 0, vynechano: mr.n ? +(mr.vyn / mr.n * 100).toFixed(1) : 0, dlouhych: mr.dl, nejdelsi: Math.round(mr.max * 1000), sekund: Math.round(mr.t), stupen: st, uroven: api.uroven ?? null, ...(gpu !== null ? { gpu: +gpu.toFixed(1), cpu: +cpu.toFixed(1) } : {}), ...(chyby.length ? { chyby: chyby.slice(0, 4) } : {}), displej: Math.round(1 / vs), nasobek: nas, zmen: mr.zmen, ...(mr.zas.length ? { zaseky: mr.zas.map(q => q.join('/')).join(' ') } : {}), body: [Math.round(platno.width), Math.round(platno.height)], cip: (() => { const g = r.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); return String(e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER)).slice(0, 80); })() });
  /* skutečná práce na snímku v ms (jen počítač): grafika podle časovače, procesor podle hodin; pozná, jestli zdržuje hra, nebo jen okno prohlížeče */
  const cg = r.getContext(), cas = MOBIL ? null : cg.getExtension('EXT_disjoint_timer_query_webgl2'), fronta = [], vz = []; let gpu = null, cpu = 0, cpuT = 0, cpuP = 0, cp = 0;
  const kresliMer = () => { let q = null; if (cas && ++cp % 6 === 0 && fronta.length < 4) { q = cg.createQuery(); cg.beginQuery(cas.TIME_ELAPSED_EXT, q); } try { api.kresli(); } finally { if (q) { cg.endQuery(cas.TIME_ELAPSED_EXT); fronta.push(q); } }
    while (fronta.length && cg.getQueryParameter(fronta[0], cg.QUERY_RESULT_AVAILABLE)) { const f = fronta.shift(), ms = cg.getQueryParameter(f, cg.QUERY_RESULT) / 1e6; cg.deleteQuery(f); if (!cg.getParameter(cas.GPU_DISJOINT_EXT) && ms > 0 && ms < 200) { vz.push(ms); if (vz.length > 15) vz.shift(); if (vz.length > 4) gpu = [...vz].sort((a, b) => a - b)[vz.length >> 1]; } } };
  let nasOd = 0, nasPo = 20;
  const zmenStupen = n => { st = Math.max(meze[0], Math.min(meze[1], n)); mr.zmen++; try { localStorage.setItem(KLIC, st); } catch { /* nejde uložit */ } velCeka = 1; cekej = 30; };
  /* zásek (třeba když se počítač věnoval něčemu jinému) není důvod ubrat kvalitu; zapíše se, kdy přišel a jestli kvůli němu přibyly shadery */ let shP = 0, shPP = 0, dlR = 0; /* víc dlouhých snímků za sebou už zásek není, to počítač opravdu nestíhá */
  /* jednou za chvíli zápis do černé skříňky */ const tep = od => { tpN++; tpT += od; tpM = Math.max(tpM, od); if (tpT < (tpC < 25 ? 1 : 6)) return; tpC++; const i = r.info; skrinka.tep({ ...(hra?.stavTep?.() || {}), fps: Math.round(tpN / tpT), ms: Math.round(tpM * 1000), st, nas, pr: i.programs.length, tx: i.memory.textures, geo: i.memory.geometries, ...(gpu !== null ? { gpu: +gpu.toFixed(1) } : {}), cpu: +cpu.toFixed(1), ...(performance.memory ? { mb: Math.round(performance.memory.usedJSHeapSize / 1e6) } : {}), ...(cg.isContextLost() ? { ztrata: 1 } : {}) }); tpT = tpN = tpM = 0; };
  const hlidej = (dt, cil) => { mr.n++; mr.t += dt; mr.max = Math.max(mr.max, dt); if (dt > .05) mr.dl++; { /* dlouhý byl snímek před tímhle, proto i shadery a práce z minula */ const n = r.info.programs.length, nove = shP - shPP; shPP = shP; shP = n; if (dt > .12) { if (mr.zas.length < 12) mr.zas.push([Math.round(mr.t), Math.round(dt * 1000), nove, Math.round(cpuP)]); if (++dlR < 4) { okno = vyn = 0; cekej = Math.max(cekej, 20); return; } } else dlR = 0; } const v = dt > cil + vs * .5; if (v) mr.vyn++; if (cekej > 0) { cekej--; return; } okno++; if (v) vyn++; if (okno < 45) return; const p = vyn / okno; okno = vyn = 0;
    if (gpu !== null) { const z = Math.max(gpu, cpu * 1.3) / (cil * 1000); if (z < .8) { /* hra stíhá (karta v klidu navíc zpomalí takt, proto taková rezerva): kvalita se neubírá, naopak se vrací */
      if (st > meze[0] && z < (st === 1 ? .36 : .6) && st - 1 > spatny) { zmenStupen(st - 1); return; }
      if (p > .3 && nas === 1) { nas = 1.5; cekej = 30; nasOd = 0; } else if (nas > 1 && p < .025 && ++nasOd > nasPo) { nas = 1; cekej = 30; nasPo *= 3; } return; } }
    if (p > .14) { klid = 0; if (st < meze[1]) { spatny = Math.max(spatny, st); zmenStupen(st + (p > .55 ? 2 : 1)); } else if (p > .3 && nas === 1) { nas = 1.5; cekej = 30; } } else if (p < .025) { if (++klid > 14 && st > meze[0] && st - 1 > spatny && nas === 1) { klid = 0; zmenStupen(st - 1); } } else klid = 0; };
  api.krok = dt => { if (uv) return krokUv(dt); if (let_) { const q = let_; q.t = Math.min(1, q.t + dt / .95); const k = q.t < .5 ? 4 * q.t ** 3 : 1 - Math.pow(-2 * q.t + 2, 3) / 2, s = new THREE.Spherical(THREE.MathUtils.lerp(q.s0.radius, q.s1.radius, k), THREE.MathUtils.lerp(q.s0.phi, q.s1.phi, k), q.s0.theta + q.dt * k); ctl.target.lerpVectors(q.c0, q.c1, k); cam.position.setFromSpherical(s).add(ctl.target); cam.lookAt(ctl.target); if (q.t >= 1) let_ = null; api.zmena(); } else ctl.update(dt); };
  api.leti = () => !!let_;
  let poc = 0, pom = 0, drzel = 0;
  api.start = tik => { const smy = ts => { requestAnimationFrame(smy); ts = ts > 0 ? ts / 1000 : performance.now() / 1000; const d = ts - rafP; rafP = ts; if (document.hidden) { posl = ts; return; }
      if (d > .004 && d < .03) { iv.push(d); if (iv.length >= 40) { iv.sort((a, b) => a - b); const q = iv[8]; vs = ZN.reduce((a, b) => Math.abs(b - q) < Math.abs(a - q) ? b : a); iv.length = 0; } }
      const n = Math.max(1, Math.round((MOBIL ? 1 / 60 : 1 / 75) * nas / vs)), cil = n * vs, od = ts - posl; if (od < cil - vs * .5) return; posl = ts; if (api.drz) { drzel = 1; return; } if (velCeka) { velCeka = 0; api.velikost(); }
      const dt = Math.min(.05, Math.max(1, Math.round(od / vs)) * vs);
      if (hra) { const c0 = performance.now(); cpuP = cpuT; /* chyba v jedné části nesmí zastavit celou hru: zapíše se a jede se dál */ try { hra.krok(dt); } catch (e) { skrinka.chyba('krok', e); } try { kresliMer(); } catch (e) { skrinka.chyba('kreslení', e); try { r.setRenderTarget(null); } catch { /* nic */ } } tep(od); const c = cpuT = performance.now() - c0; cpu += (Math.min(c, cpu * 3 + 2) - cpu) * .1; /* první snímek po načítání se neměří */ if (drzel) drzel = 0; else if (hra) hlidej(od, cil); return; }
      api.krok(dt); if (tik) tik(dt); if (api.prekresli <= 0) { pom = 0; poc = 0; return; } api.prekresli--; api.kresli();
      /* garáž: při pomalém otáčení ubere rozlišení */
      if (++poc > 8) { if (od > cil + vs * .5) { if (++pom > 14 && dpr > 1) { dpr = Math.max(1, dpr - .25); pom = 0; poc = 0; velCeka = 1; } } else pom = Math.max(0, pom - .25); } }; smy(0); };
  return api;
}
