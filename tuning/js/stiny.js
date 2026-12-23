/* Stíny od slunce: pohled ze slunce do několika hloubkových map kolem auta. Dálka se překreslí jen občas, blízko podle výkonu i každý snímek. */
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), { floor, abs, max } = Math;
const DAL = 1000;
export const STIN = { kod: '' };

/* kód do shaderů: stin(P, n) = 0 stín … 1 slunce; vše rozepsané bez smyček, ať to rychle přeloží i Windows. stinR = levnější verze pro trávu a vzdálené stromy. */
export const stinKod = (n, vzorku) => { const V = Array.from({ length: vzorku }, (_, i) => { const f = Math.sqrt((i + .5) / vzorku), g = i * 2.39996; return `vec2(${(Math.cos(g) * f).toFixed(4)}, ${(Math.sin(g) * f).toFixed(4)})`; }), R = n > 2 ? [.055, .16, .55] : [.055, .35], kraj = (i, m) => i === n - 1 ? `smoothstep(${m}, ${(m - .075).toFixed(3)}, m)` : '1.';
  return `
uniform highp sampler2DShadow uSm0, uSm1${n > 2 ? ', uSm2' : ''}; uniform mat3 uSmR; uniform vec4 uSmP[3]; uniform vec3 uSmT; uniform float uSmA;
float stin(vec3 P, vec3 n) { if (uSmA < .01) return 1.; vec3 N = n * (1. - .6 * abs(dot(n, uSlD))), q; float a = 6.2832 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), v, m; mat2 r = mat2(cos(a), sin(a), -sin(a), cos(a)), k; vec2 u; vec3 w;
${R.map((rr, i) => `  q = uSmR * (P + N * uSmT[${i}] * 2.2); u = (q.xy - uSmP[${i}].xy) * uSmP[${i}].w; m = max(abs(u.x), abs(u.y)); if (m <= .48) { w = vec3(u + .5, (uSmP[${i}].z - q.z) / ${DAL}. - .0004 - uSmT[${i}] * .0010); k = r * (${rr} * uSmP[${i}].w); v = (${V.map(o => `textureLod(uSm${i}, vec3(w.xy + k * ${o}, w.z), 0.)`).join(' + ')}) / ${vzorku}.; return mix(1., v, uSmA * ${kraj(i, .48)}); }`).join('\n')}
  return 1.; }
float stinR(vec3 P) { if (uSmA < .01) return 1.; vec3 q = uSmR * P; vec2 u; float m;
${R.map((_, i) => `  u = (q.xy - uSmP[${i}].xy) * uSmP[${i}].w; m = max(abs(u.x), abs(u.y)); if (m <= .485) return mix(1., textureLod(uSm${i}, vec3(u + .5, (uSmP[${i}].z - q.z) / ${DAL}. - .0006), 0.), uSmA * ${kraj(i, .485)});`).join('\n')}
  return 1.; }`; };

export function stiny(r, U, o) {
  const n = o.vrstev, sc = new THREE.Scene(); sc.matrixWorldAutoUpdate = true; const K = [];
  U.uSmR = { value: new THREE.Matrix3() }; U.uSmP = { value: [0, 1, 2].map(() => new THREE.Vector4(0, 0, 0, 1)) }; U.uSmT = { value: V() }; U.uSmA = { value: 0 };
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
