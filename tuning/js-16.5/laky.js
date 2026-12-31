/* Laky, skla a světelné materiály. Lak je jeden materiál pro celou karoserii: zóna (karoserie, kapota, střecha, zrcátka, díly)
   se pozná podle atributu a polohy, takže jde každou obarvit zvlášť bez dalšího vykreslování. */
import * as THREE from 'three';

export const ZONY = { karoserie: 0, kapota: 1, strecha: 2, zrcatka: 3, dily: 4 };
/* kov, drsnost, vločky, čirý lak, drsnost čirého laku, perleť */
export const TYPY = { lesk: [0, .42, 0, 1, .045, 0], metal: [.72, .4, .5, 1, .045, 0], perlet: [.62, .36, .4, 1, .045, 1], saten: [.35, .46, .08, .35, .38, 0], mat: [0, .82, 0, 0, .5, 0], chrom: [1, .07, 0, 0, .1, 0], vlocky: [.8, .34, 1.7, 1, .04, 0], brus: [1, .30, 0, .25, .25, 0], karb: [0, .4, 0, 1, .02, 0], patina: [.25, .62, .1, .25, .4, 0] };
/* zvláštní povrchy: číslo jde do shaderu */ export const POVRCH = { brus: 2, patina: 3 };

let sumT = null, prazT = null; function sumTex() { // vločky metalízy: náhodné sklony, společné pro všechny vozy
  if (sumT) return sumT;
  const n = 256, d = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { const a = Math.random() * 6.283, r = Math.pow(Math.random(), 1.6); d[i * 4] = 128 + 127 * r * Math.cos(a); d[i * 4 + 1] = 128 + 127 * r * Math.sin(a); d[i * 4 + 2] = Math.random() * 255; d[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return sumT = t;
}
const prazdna = () => { if (prazT) return prazT; const t = prazT = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); t.needsUpdate = true; return t; };

const KAPKY = `/* kapky vody: v buňce jedna, vrací sklon hladiny a masku */
vec3 kapky(vec2 q, float h0) { vec2 c = floor(q), f = fract(q) - .5; float h = fract(sin(dot(c, vec2(127.1, 311.7))) * 43758.5453), a = fract(h * 57.31), b = fract(h * 91.73); vec2 d = (f - (vec2(a, b) - .5) * .5) / (.13 + .22 * b); float l = dot(d, d), m = step(h, h0) * (1. - smoothstep(.70, 1., l)); return vec3(d * m, m); }
`;
export function lakMaterial() {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 1, roughness: 1, clearcoat: 1, clearcoatRoughness: .02 });
  const U = m.userData.u = { uB: { value: Array.from({ length: 5 }, () => new THREE.Color(0)) }, uP: { value: Array.from({ length: 5 }, () => new THREE.Color(0)) }, uV: { value: Array.from({ length: 5 }, () => new THREE.Vector4()) }, uQ: { value: Array.from({ length: 5 }, () => new THREE.Vector4()) },
    uSum: { value: sumTex() }, uPol: { value: prazdna() }, uPA: { value: new THREE.Color() }, uPB: { value: new THREE.Color() }, uPz: { value: 0 }, uSklo: { value: 0 }, uEf: { value: 0 }, uTik: { value: 0 }, uDv: { value: 0 }, uDc: { value: new THREE.Color() }, uSpi: { value: 0 }, uSam: { value: prazdna() }, uSz: { value: 0 }, uMok: { value: 0 }, uSne: { value: 0 } };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float zona; varying float vZ; varying vec3 vC; varying vec3 vN2; varying mat3 vNM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvZ = zona; vC = position; vN2 = normal; vNM = normalMatrix;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying float vZ; varying vec3 vC; varying vec3 vN2; varying mat3 vNM; uniform float uMok, uSne;
uniform vec3 uB[5], uP[5], uPA, uPB; uniform vec4 uV[5], uQ[5]; uniform sampler2D uSum, uPol; uniform sampler2D uSam; uniform vec3 uDc; uniform float uPz, uSklo, uEf, uTik, uDv, uSpi, uSz;
float sumH(vec2 p) { return texture2D(uSum, p * .13).b * .5 + texture2D(uSum, p * .37 + .31).b * .32 + texture2D(uSum, p * 1.3 + .7).b * .18; }
float pov = 0.;
float lCC, lCR; vec3 lPer; float lPm;
vec2 rovina(vec3 p, vec3 n) { vec3 a = abs(n); return a.y > a.x && a.y > a.z ? p.xz : a.z > a.x ? p.xy : p.zy; }
${KAPKY}float karbon(vec2 p) { p *= 250.; vec2 c = floor(p), f = fract(p); float k = mod(c.x + c.y, 4.); bool h = k < 2.; float s = h ? f.y : f.x; return (h ? .62 : .3) + .38 * sin(s * 3.1416); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
  vec3 nC = normalize(vN2); int z = int(vZ + .5); bool sklo = false;
  if (vC.y > 1.29 && abs(vC.z) < .578 && nC.y > .3 && z != 4) { sklo = z == 2 && uSklo > .5; z = 2; }
  else if (vC.y > .855 && abs(vC.z) > (vC.y > .888 ? .845 : .885) && vC.x < -.55 && z == 0) z = 3;
  vec4 lV = uV[z], lQ = uQ[z]; vec3 lB = uB[z]; lPer = uP[z]; lPm = lQ.z; lCC = lQ.x; lCR = lQ.y; float flk = lV.z;
  float karb = lV.w;
  pov = floor(lQ.w + .5);
  if (uDv > .5 && karb < .5 && lQ.w > .5) { /* dvoubarevný lak s linkou na předělu */
    float d = uDv < 1.5 ? .575 + vC.x * .018 - vC.y : uDv < 2.5 ? vC.y - .955 - .03 * smoothstep(-.4, -1.2, vC.x) : uDv < 3.5 ? (vC.x * .52 - vC.y + .72) * .88 : (vC.x - .35 + (vC.y - .6) * .55) * .87, w = fwidth(d) + .0004, m = smoothstep(-w, w, d);
    lB = mix(lB, uDc, m); lPm *= 1. - m; float l = smoothstep(.0065 + w, .0065, abs(d + .018)); lB = mix(lB, mix(vec3(.62, .64, .67), uDc, .25), l * .85);
  }
  if (uPz > .5 && karb < .5 && lQ.w > .5) {
    vec3 a = abs(nC); float sh = max(smoothstep(.5, .62, a.y), smoothstep(.72, .84, a.x) * step(vC.x, 0.));
    vec2 q1 = vec2((vC.x + 2.4) / 4.8, .5 + (vC.y - .1) / 2.8), q2 = vec2((vC.x + 2.4) / 4.8, .5 - (vC.z + .95) / 3.8);
    vec2 pm = mix(texture2D(uPol, q1).rg, texture2D(uPol, q2).rg, sh); float s = max(pm.r, pm.g);
    lB = mix(lB, uPA, clamp(pm.r, 0., 1.)); lB = mix(lB, uPB, clamp(pm.g, 0., 1.)); lPm *= 1. - s;
  }
  if (uEf > .5 && karb < .5 && lQ.w > .5) { /* živé laky */
    if (uEf < 1.5) { float a = fract(vC.x * .32 - uTik * .22 + sin(vC.y * 5. + uTik) * .05); lB = mix(lB, lPer, smoothstep(.0, .5, a) * smoothstep(1., .5, a)); }
    else if (uEf < 2.5) lB = .5 + .5 * cos(6.2832 * (vec3(0., .33, .67) + vC.x * .16 + vC.y * .22 - uTik * .11)); else { float s = sin(vC.x * 9. + sin(vC.z * 7. + uTik * .6) * 1.7 + vC.y * 12.); lB = mix(lB, lPer, smoothstep(.55, .98, s) * .9); }
  }
  if (pov > 2.5 && karb < .5) { /* patina: vybledlý lak a rez od spár a zespodu */
    vec2 q = rovina(vC, nC); float n = sumH(q * 1.4), n2 = sumH(q * 3.7 + 5.), nl = sumH(q * .21 + 2.7), k = nl * .62 + n * .38 + .13 * smoothstep(.62, .18, vC.y) + .045 * smoothstep(.6, .95, nC.y), r = smoothstep(.615, .665, k), pr = smoothstep(.56, .62, k);
    lB = mix(lB * (.8 + .35 * n2) + .03, mix(vec3(.17, .052, .018), vec3(.36, .13, .035), n2), r); lB = mix(lB, lB * .45, pr * (1. - r) * .7); lV.y = mix(lV.y, .93, r); lV.x *= 1. - r; lCC *= 1. - r; flk *= 1. - r; lPm = 0.; }
  if (uSz > .5) { /* samolepky: zvlášť levý a pravý bok */
    if (abs(nC.z) > .5 && vC.y > .12) { float u = (vC.x + 2.4) / 4.8, v = (vC.y - .1) / 2.8; vec4 s = texture2D(uSam, vC.z > 0. ? vec2(u, .5 + v) : vec2(1. - u, v)); s.a *= smoothstep(.5, .62, abs(nC.z)); s.rgb /= max(s.a, .001); lB = mix(lB, min(s.rgb, 1.), s.a); lV = mix(lV, vec4(0., .4, 0., 0.), s.a); lPm *= 1. - s.a; flk *= 1. - s.a; karb *= step(s.a, .5); lCC = max(lCC, s.a * .8); } }
  if (karb > .5) { float k = karbon(rovina(vC, nC)); lB = vec3(.012, .0125, .014) + vec3(.05) * k * k; lV = vec4(.35, .42 - .14 * k, 0., 1.); lCC = 1.; lCR = .02; flk = 0.; lPm = 0.; }
  if (sklo) { lB = vec3(.004); lV = vec4(0., .05, 0., 0.); lCC = 1.; lCR = 0.; flk = 0.; lPm = 0.; }
  if (uSpi > .005 && !sklo) { /* špína: odspodu, za koly a na zádi */
    vec2 q = rovina(vC, nC); float n = sumH(q * .9), h = smoothstep(1.0, .12, vC.y) * .95 + .55 * smoothstep(1.6, 2.25, vC.x) * smoothstep(1.4, .6, vC.y) + .5 * (smoothstep(-1.2, -1.05, vC.x) * smoothstep(-.3, -.95, vC.x) + smoothstep(1.5, 1.65, vC.x)) * smoothstep(.75, .35, vC.y) + .10;
    float sp = smoothstep(.62, 1.02, uSpi * h * 1.15 + (n - .5) * 1.5 * (.35 + .65 * uSpi) + .28 * uSpi); lB = mix(lB, mix(vec3(.115, .092, .068), vec3(.30, .285, .262), sumH(q * 2.3 + 3.)), sp * .96); lV.x *= 1. - sp; lV.y = mix(lV.y, .96, sp); lCC *= 1. - sp; flk *= 1. - sp; lPm *= 1. - sp; }
  if (uSne > .005 && !sklo) { /* poprašek sněhu na vodorovných plochách */ float n = sumH(rovina(vC, nC) * .8), s = smoothstep(.55, .98, nC.y + (n - .5) * .55) * smoothstep(1. - uSne, 1.25 - uSne, n + .32); lB = mix(lB, vec3(.80, .85, .92), s); lV.x *= 1. - s; lV.y = mix(lV.y, .92, s); lCC *= 1. - s; flk *= 1. - s; lPm *= 1. - s; }
  if (uMok > .005) { lB *= 1. - .12 * uMok; lCC = max(lCC, .55 * uMok); }
  diffuseColor.rgb = lB;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = lV.y;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = lV.x;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  if (flk > .01) { vec2 q = rovina(vC, nC); float dl = clamp(1.7 - length(vViewPosition) * .16, .12, 1.); vec3 f1 = texture2D(uSum, q * 5.2).rgb; vec2 t = (f1.rg - .5) * 2.; vec3 up = abs(normal.y) < .9 ? vec3(0., 1., 0.) : vec3(1., 0., 0.), tx = normalize(cross(up, normal)), ty = cross(normal, tx); normal = normalize(normal + (tx * t.x + ty * t.y) * flk * .25 * dl); }
  if (pov > 1.5 && pov < 2.5 && karb < .5) { /* kartáčovaný kov */ vec2 q = rovina(vC, nC); float dl = clamp(1.6 - length(vViewPosition) * .15, .15, 1.), a = texture2D(uSum, q * vec2(.6, 21.)).r + texture2D(uSum, q * vec2(1.7, 47.) + .4).r - 1., c0 = abs(nC.y) > .7 ? 0. : 1.; vec3 up = c0 > .5 ? vec3(0., 1., 0.) : vec3(0., 0., 1.); normal = normalize(normal + (viewMatrix * vec4(up, 0.)).xyz * a * .16 * dl); }
  { float nv = clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0., 1.); diffuseColor.rgb = mix(diffuseColor.rgb, lPer, lPm * smoothstep(.12, .95, 1. - nv)); }`)
      .replace('#include <clearcoat_normal_fragment_maps>', `#include <clearcoat_normal_fragment_maps>
  { vec3 aN = abs(nC); vec2 q = rovina(vC, nC); float vz = length(vViewPosition), dl = smoothstep(4.2, 1.2, vz); vec2 d = vec2(0.);
    /* jemná „pomerančová kůra“ laku */ if (dl > 0. && !sklo) d += (texture2D(uSum, q * .62).rg - .5) * .010 * dl;
    if (uMok > .005) { float sv = 1. - smoothstep(.45, .8, aN.y), k1 = smoothstep(5.5, 2., vz), k2 = smoothstep(9., 3., vz), k3 = smoothstep(16., 6., vz); vec3 a = kapky(q * 118., .42 * uMok) * k1, b = kapky(q * 61. + 7., .46 * uMok) * k2, c = kapky(q * mix(vec2(27.), vec2(33., 11.), sv) + 3., .30 * uMok) * k3; d -= a.xy * .30 + b.xy * .42 + c.xy * .40; }
    vec3 o = aN.y > aN.x && aN.y > aN.z ? vec3(d.x, 0., d.y) : aN.z > aN.x ? vec3(d.x, d.y, 0.) : vec3(0., d.y, d.x); clearcoatNormal = normalize(clearcoatNormal + vNM * o * (gl_FrontFacing ? 1. : -1.)); }`)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n  material.clearcoat = lCC; material.clearcoatRoughness = min(max(lCR, .03) + geometryRoughness, 1.);');
  };
  return m;
}

/* sklo: barva zastiňuje, odraz se přičítá (jinak by průhledné sklo ztratilo lesk) */
export function skloMaterial(o = {}) {
  const m = new THREE.MeshPhysicalMaterial({ color: 0x000000, roughness: .03, metalness: 0, transparent: true, depthWrite: false, side: o.obe ? THREE.DoubleSide : THREE.FrontSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation, envMapIntensity: o.env ?? 1.5 });
  const U = m.userData.u = { uTin: { value: o.tin ?? .3 }, uFol: { value: new THREE.Color(o.barva ?? 0x050607) }, uZr: { value: 0 }, uZc: { value: new THREE.Color(1, 1, 1) }, uMok: { value: 0 } };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vC, vN2; varying mat3 vNM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvC = position; vN2 = normal; vNM = normalMatrix;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uTin, uZr, uMok; uniform vec3 uFol, uZc; varying vec3 vC, vN2; varying mat3 vNM; float kapM = 0.;\n${KAPKY}`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n  if (uMok > .005) { vec3 aN = abs(normalize(vN2)); vec2 q = vec2(aN.z > aN.x ? vC.x : vC.z, vC.y); float vz = length(vViewPosition), k1 = smoothstep(5.5, 2., vz), k2 = smoothstep(9., 3., vz), k3 = smoothstep(16., 6., vz); vec3 a = kapky(q * 112., .34 * uMok) * k1, b = kapky(q * 58. + 7., .36 * uMok) * k2, c = kapky(q * vec2(31., 12.) + 3., .26 * uMok) * k3; vec2 d = -(a.xy * .34 + b.xy * .48 + c.xy * .46); kapM = max(max(a.z, b.z), c.z); normal = normalize(normal + vNM * (aN.z > aN.x ? vec3(d.x, d.y, 0.) : vec3(0., d.y, d.x))); }`)
    .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.specularColor = mix(material.specularColor, uZc * .75, uZr);')
    .replace('#include <opaque_fragment>', 'float aS = clamp(uTin + kapM * .10, 0., 1.); aS = mix(aS, max(aS, .8), uZr); gl_FragColor = vec4(outgoingLight + uFol * aS, aS);'); };
  return m;
}
export const std = (c, r, me = 0, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: me, ...o });
export const leskly = (c, r = .3) => new THREE.MeshPhysicalMaterial({ color: c, roughness: r, metalness: 0, clearcoat: 1, clearcoatRoughness: .03 });
/* karbon / lak na díly mimo karoserii řeší lakMaterial přes zónu 4 */
