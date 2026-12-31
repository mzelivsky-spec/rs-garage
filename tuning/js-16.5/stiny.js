/* Stíny od slunce: pohled ze slunce do několika hloubkových map kolem auta. Dálka se překreslí jen občas, blízko podle výkonu i každý snímek. */
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), { floor, abs, max } = Math;
const DAL = 1000;
export const STIN = { kod: '' };

/* Světlo a odrazy podle místa. okolP = světlo z oblohy a od okolních stěn (mapa otevřenosti po 4 m), odrazP = co je vidět ve směru R: nad střechami obloha, pod nimi osvětlené fasády,
   odrazZ = na počítači navíc živá krychle města kolem auta (posunutá podle místa), telefon má jen odrazP. Před tím musí být okol(n) a barvy světla. */
export const OKOLI = `uniform sampler2D tOt, tVr; uniform vec3 uZp;
bool okM(vec3 P, out vec4 o, out float t) { vec2 u = (P.xz + vec2(3072., 4864.)) / vec2(6400., 8704.); if (abs(u.x - .5) > .499 || abs(u.y - .5) > .499) return false; o = texture2D(tOt, u); t = clamp((texture2D(tVr, u).r * 204. - P.y) / max(o.a * 64., 2.), 0., 1.); return true; }
vec3 okolP(vec3 n, vec3 P) { vec4 o; float t; vec3 b = okol(n); if (!okM(P, o, t)) return b; float v = clamp(mix(1., o.r, t * (.4 + .6 * t)) + dot(n.xz, (o.gb - .502) * .8) * 1.4 * t, 0., 1.); vec3 od = (uSl * (.10 + .30 * max(uSlD.y, 0.)) * .46 * (.45 + .55 * o.r) + uAmb * .19) * vec3(1.07, 1., .91); return b * mix(.38, 1.06, v) + od * (1. - v); }
vec3 odrazP(vec3 R, vec3 P, float l, float mek) { vec3 nb = textureLod(uNebT, vec3(R.x, max(R.y, .04), R.z), l).rgb; vec4 o; float t; if (!okM(P, o, t)) return nb * mix(.30, 1., smoothstep(0., .22, R.y)); vec2 h = R.xz / max(length(R.xz), .001); float v = clamp(mix(1., o.r, t) + dot(h, (o.gb - .502) * .8) * 1.4 * t, 0., 1.), sH = sqrt(1. - v) * .92 + .03; vec3 nf = vec3(-h.x, 0., -h.y), f = .40 * (okol(nf) * .75 + uSl * max(dot(nf, uSlD), 0.) * .55); return mix(f, nb, smoothstep(sH - mek, sH + mek, R.y)); }
#ifdef ZRC
uniform samplerCube tZr; uniform float uZk; vec3 odrazK(vec3 R, vec3 P, float l) { vec3 q = P - uZp; float r = max(15., length(q) * 1.6), b = dot(q, R), c = dot(q, q) - r * r; return min(textureLod(tZr, q + R * (sqrt(max(b * b - c, 0.)) - b), l).rgb, vec3(40.)); }
#endif
vec3 odrazZ(vec3 R, vec3 P, float l) {
#ifdef ZRC
 float k = uZk * smoothstep(70., 35., length(P - uZp)); if (k > .99) return odrazK(R, P, l); if (k > .01) return mix(odrazP(R, P, l, .08), odrazK(R, P, l), k);
#endif
 return odrazP(R, P, l, .08); }`;

/* kód do shaderů: stin(P, n) = 0 stín … 1 slunce; vše rozepsané bez smyček, ať to rychle přeloží i Windows. stinR = levnější verze pro trávu a vzdálené stromy. */
export const stinKod = (n, vzorku) => { const V = Array.from({ length: vzorku }, (_, i) => { const f = Math.sqrt((i + .5) / vzorku), g = i * 2.39996; return `vec2(${(Math.cos(g) * f).toFixed(4)}, ${(Math.sin(g) * f).toFixed(4)})`; }), R = n > 2 ? [.038, .15, .55] : [.055, .35], /* polostín podle vzdálenosti toho, co stíní (PCSS): u paty ostrý, od střechy domu měkký; čtyři vyhlazená porovnání stačí na odhad */ pcss = (i, rr) => { const g = (o, d) => `textureLod(uSm${i}, vec3(w.xy + r * vec2(${o[0]}, ${o[1]}) * (${i ? '.42' : '.20'} * uSmP[${i}].w), w.z - ${(d / DAL).toFixed(5)}), 0.)`; return `float R = ${rr}; if (uSmK > .5) { float b1 = ${g([.7, .5], 2.2)} + ${g([-.7, -.5], 2.2)}, b2 = ${g([-.5, .7], 9)} + ${g([.5, -.7], 9)}; R += (2. - b1) * ${i ? '.040' : '.045'} + (2. - b2) * ${i ? '.09' : '.090'}; } k = r * (R * uSmP[${i}].w); w.z -= R * sk / ${DAL}.; /* šikmá plocha sama sebe nestíní */`; }, kraj = (i, m) => i === n - 1 ? `smoothstep(${m}, ${(m - .075).toFixed(3)}, m)` : '1.';
  return `
uniform highp sampler2DShadow uSm0, uSm1${n > 2 ? ', uSm2' : ''}; uniform vec3 uMrak;
/* stíny mraků: průsvitnost oblohy ve směru od místa ke slunci, pomalu plynou */ float mrak(vec3 P) { if (uMrak.z < .01) return 1.; vec2 q = P.xz + uMrak.xy + uSlD.xz * (1250. / max(uSlD.y, .1)); q = abs(mod(q + 3000., 12000.) - 6000.) - 3000.; return 1. - uMrak.z * (1. - smoothstep(.12, .80, textureLod(uNebT, vec3(q.x, 1250., q.y), 2.5).a)); } uniform mat3 uSmR; uniform vec4 uSmP[3]; uniform vec3 uSmT; uniform float uSmA, uSmK;
float stin0(vec3 P, vec3 n) { if (uSmA < .01) return 1.; vec3 N = n * (1. - .6 * abs(dot(n, uSlD))), q; float a = 6.2832 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), v, m; mat2 r = mat2(cos(a), sin(a), -sin(a), cos(a)), k; float nd = max(dot(n, uSlD), .08), sk = min(sqrt(max(1. - nd * nd, 0.)) / nd, 4.) * .8; vec2 u; vec3 w;
${R.map((rr, i) => `  q = uSmR * (P + N * uSmT[${i}] * 2.2); u = (q.xy - uSmP[${i}].xy) * uSmP[${i}].w; m = max(abs(u.x), abs(u.y)); if (m <= .48) { w = vec3(u + .5, (uSmP[${i}].z - q.z) / ${DAL}. - .0004 - uSmT[${i}] * .0010); ${vzorku > 6 && i < 2 ? pcss(i, rr) : `k = r * (${rr} * uSmP[${i}].w);`} v = (${V.map(o => `textureLod(uSm${i}, vec3(w.xy + k * ${o}, w.z), 0.)`).join(' + ')}) / ${vzorku}.; return mix(1., v, uSmA * ${kraj(i, .48)}); }`).join('\n')}
  return 1.; }
float stin(vec3 P, vec3 n) { return stin0(P, n) * mrak(P); }
float stinR0(vec3 P) { if (uSmA < .01) return 1.; vec3 q = uSmR * P; vec2 u; float m;
${R.map((_, i) => `  u = (q.xy - uSmP[${i}].xy) * uSmP[${i}].w; m = max(abs(u.x), abs(u.y)); if (m <= .485) return mix(1., textureLod(uSm${i}, vec3(u + .5, (uSmP[${i}].z - q.z) / ${DAL}. - .0006), 0.), uSmA * ${kraj(i, .485)});`).join('\n')}
  return 1.; }
float stinR(vec3 P) { return stinR0(P) * mrak(P); }`; };

export function stiny(r, U, o) {
  const n = o.vrstev, sc = new THREE.Scene(); sc.matrixWorldAutoUpdate = true; const K = [];
  U.uSmR = { value: new THREE.Matrix3() }; U.uSmP = { value: [0, 1, 2].map(() => new THREE.Vector4(0, 0, 0, 1)) }; U.uSmT = { value: V() }; U.uSmA = { value: 0 }; /* měkké polostíny; při nedostatku výkonu se vypnou */ U.uSmK = { value: 1 };
  for (let i = 0; i < n; i++) { const N = o.body[i], d = new THREE.DepthTexture(N, N, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; const rt = new THREE.WebGLRenderTarget(N, N, { depthTexture: d, format: THREE.RedFormat, type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false }), h = o.pul[i], cam = new THREE.OrthographicCamera(-h, h, h, -h, 0, DAL); cam.layers.set(0); if (i === 0 && o.zive) cam.layers.enable(2); K.push({ N, rt, cam, h, x: 1e9, y: 1e9, z: 1e9, stari: 99, krok: o.krok[i] }); U['uSm' + i] = { value: d }; U.uSmT.value.setComponent(i, 2 * h / N); }
  /* mapy musí existovat hned, i když se v noci nikdy nenakreslí */ { const a = r.getRenderTarget(); for (const k of K) { r.setRenderTarget(k.rt); r.clear(true, true, false); } r.setRenderTarget(a); }
  const px = V(), py = V(), S = V(0, 1, 0), c = V(), m4 = new THREE.Matrix4(); let spina = 1;
  const osy = () => { py.set(0, 1, 0); if (abs(S.y) > .98) py.set(0, 0, 1); px.crossVectors(py, S).normalize(); py.crossVectors(S, px).normalize(); U.uSmR.value.set(px.x, px.y, px.z, py.x, py.y, py.z, S.x, S.y, S.z); m4.makeBasis(px, py, S); };
  return { sc, K, get smer() { return S; },
    slunce(d, sila) { S.copy(d).normalize(); osy(); U.uSmA.value = sila; this.znovu(); }, znovu() { spina = 1; K.forEach(k => k.stari = 99); }, zmena() { K.forEach((k, i) => { if (i) k.zm = 1; }); K[0].zm = 1; },
    /* x, y, z = místo, kam se hráč dívá; pred = háček před kreslením vrstvy i (vybere vrhače) */
    krok(x, y, z, sx, sz, pred) { if (U.uSmA.value < .01) return 0; let kresl = 0; for (let i = 0; i < n; i++) { const k = K[i]; k.stari++; const f = k.h * (i ? .35 : .55); c.set(x + sx * f, y, z + sz * f); const t = 2 * k.h / k.N, u = floor(c.dot(px) / t) * t, v = floor(c.dot(py) / t) * t, w = c.dot(S), po = max(abs(u - k.x), abs(v - k.y)); const chce = k.stari > 90 || i === 0 && o.zive && k.stari >= (this.ob || 1) || po > k.krok || k.zm && k.stari > 12; if (!chce || kresl && k.stari < 90 && i && !(po > k.krok * 2.2)) continue; k.x = u; k.y = v; k.z = w; k.stari = 0; k.zm = 0; kresl++;
        k.cam.position.set(0, 0, 0).addScaledVector(px, u).addScaledVector(py, v).addScaledVector(S, w + DAL * .5); k.cam.quaternion.setFromRotationMatrix(m4); k.cam.updateMatrixWorld(); U.uSmP.value[i].set(u, v, w + DAL * .5, .5 / k.h); pred?.(i, k, u, v); const a = r.getRenderTarget(), ac = r.autoClear, tm = r.toneMapping; const T = U['uSm' + i].value; U['uSm' + i].value = null; r.toneMapping = THREE.NoToneMapping; r.setRenderTarget(k.rt); r.autoClear = true; r.render(sc, k.cam); r.autoClear = ac; r.toneMapping = tm; r.setRenderTarget(a); U['uSm' + i].value = T; } spina = 0; return kresl; } };
}
