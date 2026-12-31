/* Silvestrovský ohňostroj nad městem: jedny body s pohybem ve shaderu, počítá se jen při odpálení rány.
   Shader vznikne při stavbě města (hra.js), takže se při prvním výstřelu nic nepřekládá. */
import * as THREE from 'three';
const { sin, cos, PI, sqrt, random, max, min, floor, pow, abs, hypot } = Math, R = (a, b) => a + (b - a) * random();
/* Silvestr: 31. prosince od pěti odpoledne do čtyř ráno */
export const silvestr = (d = new Date()) => d.getMonth() === 11 && d.getDate() === 31 && d.getHours() >= 17 || d.getMonth() === 0 && d.getDate() === 1 && d.getHours() < 4;
const pulnoc = d => d.getMonth() === 0 && d.getDate() === 1 && d.getHours() === 0 && d.getMinutes() < 20 || d.getMonth() === 11 && d.getDate() === 31 && d.getHours() === 23 && d.getMinutes() >= 58;
const BAR = ['#ff3b2a', '#ffb02e', '#fff0c8', '#39e06a', '#2f9bff', '#b04cff', '#ff4fb0', '#24e0d0', '#ffd84a'].map(h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }), ZLA = [1, .52, .14], BIL = [1, .92, .78];
export function ohnostroj(sc, n, o = {}) {
  const g = new THREE.BufferGeometry(), A = { position: new Float32Array(n * 3), rych: new Float32Array(n * 3), cas: new Float32Array(n * 4), barva: new Float32Array(n * 4), blik: new Float32Array(n) }; for (const [k, s] of [['position', 3], ['rych', 3], ['cas', 4], ['barva', 4], ['blik', 1]]) g.setAttribute(k, new THREE.BufferAttribute(A[k], s)); A.cas.fill(-1e5);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, uniforms: { uT: { value: 0 }, uPx: { value: 900 }, uJ: { value: 1 } },
    vertexShader: `attribute vec3 rych; attribute vec4 cas, barva; attribute float blik; uniform float uT, uPx; varying vec3 vB;
      void main(){ float t = uT - cas.x, z = cas.y; vB = vec3(0.); gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 0.; if (t < 0. || t > z) return;
        float k = cas.z, e = (1. - exp(-k * t)) / k; vec3 p = position + rych * e; p.y -= cas.w * (t - e) / k; vec4 v = viewMatrix * vec4(p, 1.); float d = max(1., -v.z), px = uPx * barva.w / d, u = t / z;
        float s = pow(1. - u, 1.5) * min(1., px / 1.6); if (blik > .5) { float h = fract(sin(float(gl_VertexID) * 12.9 + floor(t * 13.) * 78.2) * 43758.5); s *= mix(1., step(.55, h) * 2.4, smoothstep(.25, .55, u)); }
        vB = barva.rgb * s * exp(-d * .00028); gl_PointSize = clamp(px, 1.6, uPx * .16); gl_Position = projectionMatrix * v; }`,
    fragmentShader: 'varying vec3 vB; uniform float uJ; void main(){ vec2 q = gl_PointCoord * 2. - 1.; float r = dot(q, q); if (r > 1.) discard; float a = exp(-r * 4.5) * (1. - r); gl_FragColor = vec4(vB * a * uJ, 0.); }' });
  const b = new THREE.Points(g, m); b.frustumCulled = false; b.layers.set(1); b.renderOrder = 7; sc.add(b);
  let i = 0, T = 0, dalsi = 1, davka = 0, konec = -1, prvni = -1, pocet = 0; const VEN = [];
  const bod = (p, v, t0, zivot, brzda, tiha, c, jas, vel, bl = 0) => { A.position.set(p, i * 3); A.rych.set(v, i * 3); A.cas.set([t0, zivot, brzda, tiha], i * 4); A.barva.set([c[0] * jas * 2.4, c[1] * jas * 2.4, c[2] * jas * 2.4, vel * 1.9], i * 4); A.blik[i] = bl; if (prvni < 0) prvni = i; i++; pocet++; konec = max(konec, t0 + zivot); if (i >= n) { nahraj(); i = 0; } };
  const nahraj = () => { if (prvni < 0 || !pocet) return; for (const [k, s] of [['position', 3], ['rych', 3], ['cas', 4], ['barva', 4], ['blik', 1]]) { const a = g.attributes[k]; a.addUpdateRange(prvni * s, pocet * s); a.needsUpdate = true; } prvni = -1; pocet = 0; };
  /* hvězda s ocasem: tytéž body o kousek opožděné */
  const hvezda = (p, v, t0, z, k, w, c, jas, vel, oc, bl) => { for (let j = 0; j < oc; j++) bod(p, v, t0 + j * .036, z, k, w, c, jas * pow(.78, j), vel * pow(.94, j), bl); };
  const smer = () => { const y = R(-1, 1), a = R(0, 2 * PI), q = sqrt(1 - y * y); return [cos(a) * q, y, sin(a) * q]; };
  const DRUHY = { /* p = místo, t = čas, c a d = barvy, s = velikost, N = násobek hustoty */
    pivonka(p, t, c, d, s, N) { for (let q = 0; q < 95 * N; q++) { const v = smer(), r = R(62, 74) * s; hvezda(p, v.map(e => e * r), t, R(1.7, 2.3), 1.35, 9, q % 4 ? c : d, 7, 1.5, 4, 0); } },
    chryzantema(p, t, c, d, s, N) { for (let q = 0; q < 70 * N; q++) { const v = smer(), r = 78 * s; hvezda(p, v.map(e => e * r), t, R(2.2, 2.7), 1.25, 10, c, 6, 1.4, 8, 0); if (q % 3 === 0) hvezda(p, v.map(e => e * r * .5), t, 1.6, 1.4, 9, d, 6, 1.3, 3, 0); } },
    vrba(p, t, c, d, s, N) { for (let q = 0; q < 58 * N; q++) { const v = smer(), r = 58 * s; hvezda(p, [v[0] * r, v[1] * r + 9, v[2] * r], t, R(3.6, 4.6), 1.05, 13, ZLA, 5, 1.3, 11, 0); } },
    praskava(p, t, c, d, s, N) { for (let q = 0; q < 120 * N; q++) { const v = smer(), r = R(40, 74) * s; hvezda(p, v.map(e => e * r), t, R(2.3, 3.1), 1.4, 9, q % 3 ? BIL : c, 6, 1.35, 2, 1); } },
    prstenec(p, t, c, d, s, N) { const a = R(0, PI), nk = R(-.7, .7); for (let q = 0; q < 54 * N; q++) { const u = q / (54 * N) * 2 * PI, x = cos(u), y = sin(u) * cos(nk), z = sin(u) * sin(nk), r = 70 * s; hvezda(p, [(x * cos(a) - z * sin(a)) * r, y * r, (x * sin(a) + z * cos(a)) * r], t, 2.1, 1.3, 9, c, 8, 1.6, 4, 0); } for (let q = 0; q < 40 * N; q++) hvezda(p, smer().map(e => e * 30 * s), t, 1.8, 1.3, 9, d, 7, 1.5, 3, 0); },
    palma(p, t, c, d, s, N) { for (let q = 0; q < 16; q++) { const a = q / 16 * 2 * PI + R(-.1, .1), r = R(56, 66) * s; for (let w = 0; w < 3 * N; w++) hvezda(p, [cos(a) * r + R(-3, 3), R(20, 40) * s, sin(a) * r + R(-3, 3)], t, R(2.8, 3.4), 1.0, 15, w ? ZLA : c, 7, 1.7, 9, 0); } },
    srdce(p, t, c, d, s, N) { const a = R(-.5, .5) + (o.natoc?.() || 0); for (let q = 0; q < 70 * N; q++) { const u = q / (70 * N) * 2 * PI, x = 16 * sin(u) ** 3 / 16, y = (13 * cos(u) - 5 * cos(2 * u) - 2 * cos(3 * u) - cos(4 * u)) / 16, r = 66 * s; hvezda(p, [x * cos(a) * r, y * r + 6, x * sin(a) * r], t, 2.4, 1.3, 7, BAR[0], 8, 1.6, 4, 0); } } };
  const JM = ['pivonka', 'pivonka', 'chryzantema', 'chryzantema', 'vrba', 'praskava', 'prstenec', 'palma'];
  const odpal = (x, y0, z, v, N) => { const stoupa = R(1.3, 1.8), p = [x + R(-14, 14), y0 + v, z + R(-14, 14)], c = BAR[floor(random() * BAR.length)], d = BAR[floor(random() * BAR.length)], s = R(1.05, 1.95), dr = random() < .04 ? 'srdce' : JM[floor(random() * JM.length)];
    /* stoupající ocas */ for (let q = 0; q < 26; q++) { const u = q / 25, e = 1 - (1 - u) ** 2; bod([x + (p[0] - x) * e, y0 + v * e, z + (p[2] - z) * e], [R(-1.5, 1.5), R(-5, 0), R(-1.5, 1.5)], T + u * stoupa, R(.45, .8), 1.6, 5, ZLA, 3.2 * (1 - u * .4), 1.0); }
    const t = T + stoupa; /* záblesk */ bod(p, [0, 0, 0], t, .22, 1, 0, BIL, 3, 16); bod(p, [0, 0, 0], t, .8, 1, 0, c, .10, 75 * s); DRUHY[dr](p, t, c, d, s, N); VEN.push([t, ...p, dr, s]); };
  return { b, vel(h) { m.uniforms.uPx.value = h; },
    /* z = zapnuto, cam = kamera, H = výška země, hust = hustota podle zařízení */
    krok(dt, z, cam, H, hust = 1) { T += dt; m.uniforms.uT.value = T; if (z) { m.uniforms.uJ.value = 1; if ((dalsi -= dt) <= 0) { const pul = pulnoc(new Date()), e = cam.matrixWorld.elements, a0 = Math.atan2(-e[10], -e[8]); if (!davka) davka = random() < (pul ? .5 : .22) ? floor(R(3, pul ? 8 : 6)) : 1; davka--; const a = a0 + R(-.66, .66) * (random() < .2 ? 1.8 : 1), d = R(260, 640), x = cam.position.x + cos(a) * d, zz = cam.position.z + sin(a) * d; { /* výbuch nad střechy, ale ještě do záběru */ const y0 = H(x, zz), v = max(62, cam.position.y - y0 + d * Math.tan(R(9, 21) * PI / 180)); odpal(x, y0, zz, v, hust); } dalsi = davka ? R(.12, .45) : pul ? R(.4, 1.1) : R(.6, 1.8); nahraj(); } }
      for (let q = VEN.length - 1; q >= 0; q--) if (T >= VEN[q][0]) { const [, x, y, zz, dr, s] = VEN[q], p = cam.position, d = hypot(x - p.x, y - p.y, zz - p.z), e = cam.matrixWorld.elements; o.rana?.(d, ((x - p.x) * e[0] + (zz - p.z) * e[2]) / d, dr, s); VEN.splice(q, 1); }
      b.visible = z || T < konec; } }; }
