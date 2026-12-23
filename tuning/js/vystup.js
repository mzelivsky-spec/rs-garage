/* Úsporný výstup pro jízdu: scéna se kreslí do lehkého formátu, záře se skládá z malých kroků a tónování s ní proběhne najednou.
   Oproti běžnému řetězu odpadá druhé skládání vyhlazeného obrazu, které telefony nejvíc zdržuje. */
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 1., 1.); }';

export function vystup(r) {
  const lehky = !!r.getContext().getExtension('EXT_color_buffer_float'), H = THREE.HalfFloatType;
  /* R11G11B10F: polovina dat na bod proti RGBA16F */
  const cil = (o = {}) => { const t = new THREE.WebGLRenderTarget(4, 4, { type: H, depthBuffer: false, ...o }); if (lehky) { t.texture.format = THREE.RGBFormat; t.texture.internalFormat = 'R11F_G11F_B10F'; } return t; };
  let sc = null, vz = 4; const N = 5, dolu = Array.from({ length: N }, () => cil()), nahoru = Array.from({ length: N - 1 }, () => cil());
  const mat = (fs, u) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: u, vertexShader: 'in vec3 position; in vec2 uv; ' + VS.replace('varying', 'out').replace('gl_Position', 'gl_Position'), fragmentShader: 'precision highp float; in vec2 vUv; out vec4 o; ' + fs });
  /* první zmenšení zároveň vybere jen jasná místa a potlačí blikání drobných světel */
  const mP = mat('uniform sampler2D t; uniform vec2 p; uniform float prah; vec3 b(vec2 q){ vec3 c = min(texture(t, vUv + q * p).rgb, vec3(40.)); if (!(c.r + c.g + c.b < 200.)) c = vec3(0.); float l = dot(c, vec3(.2126, .7152, .0722)); return c * smoothstep(prah, prah + .01, l) / (1. + l * .12); } void main(){ o = vec4((b(vec2(-1., -1.)) + b(vec2(1., -1.)) + b(vec2(-1., 1.)) + b(vec2(1., 1.))) * .25, 1.); }', { t: { value: null }, p: { value: new THREE.Vector2() }, prah: { value: 1.2 } });
  const mD = mat('uniform sampler2D t; uniform vec2 p; void main(){ o = vec4((texture(t, vUv).rgb * 4. + texture(t, vUv + vec2(-p.x, -p.y)).rgb + texture(t, vUv + vec2(p.x, -p.y)).rgb + texture(t, vUv + vec2(-p.x, p.y)).rgb + texture(t, vUv + p).rgb) / 8., 1.); }', { t: { value: null }, p: { value: new THREE.Vector2() } });
  const mU = mat('uniform sampler2D t, z; uniform vec2 p; uniform float vaha, vz; void main(){ vec3 c = texture(t, vUv + vec2(-2. * p.x, 0.)).rgb + texture(t, vUv + vec2(2. * p.x, 0.)).rgb + texture(t, vUv + vec2(0., 2. * p.y)).rgb + texture(t, vUv + vec2(0., -2. * p.y)).rgb + 2. * (texture(t, vUv + vec2(-p.x, p.y)).rgb + texture(t, vUv + p).rgb + texture(t, vUv - p).rgb + texture(t, vUv + vec2(p.x, -p.y)).rgb); o = vec4(c / 12. * vaha + texture(z, vUv).rgb * vz, 1.); }', { t: { value: null }, z: { value: null }, p: { value: new THREE.Vector2() }, vaha: { value: 1 }, vz: { value: 1 } });
  const mO = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, defines: { }, uniforms: { t: { value: null }, z: { value: null }, sila: { value: 1 }, toneMappingExposure: { value: 1 }, cary: { value: 0 }, cas: { value: 0 }, pom: { value: 1 }, roz: { value: 0 }, stredR: { value: new THREE.Vector2(.5, .56) }, vin: { value: 0 } }, vertexShader: 'in vec3 position; in vec2 uv; ' + VS.replace('varying', 'out'), fragmentShader: `precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D t, z; uniform float sila, cary, cas, pom, roz, vin; uniform vec2 stredR;
#include <tonemapping_pars_fragment>
#include <colorspace_pars_fragment>
void main(){ vec3 c = texture(t, vUv).rgb;
 /* rozmazání rychlostí: od úběžníku ven, auto a střed obrazu zůstávají ostré */
 if (roz > .002) { vec2 v = vUv - stredR, e = v * vec2(pom, 1.); float d = length(e), k = roz * smoothstep(.20, .75, d), n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); if (k > .001) { vec3 a = min(c, vec3(6.)); for (int i = 1; i < 6; i++) a += min(texture(t, stredR + v * (1. - k * (float(i) - .5 + n) / 5.)).rgb, vec3(6.)); c = a / 6.; } }
 c += texture(z, vUv).rgb * sila; c *= 1. - vin * smoothstep(.35, .95, length((vUv - .5) * vec2(1.1, 1.)));
 if (cary > .01) { vec2 q = vUv - vec2(.5, .52); q.x *= pom; float a = atan(q.y, q.x) * 23., d = length(vUv - vec2(.5, .52)) * 1.42, s = fract(sin(floor(a) * 91.7 + floor(cas * 14.) * 7.3) * 4375.5), f = abs(fract(a) - .5); c += vec3(.5, .62, .85) * cary * (smoothstep(.62, 1.05, d) * .16 + smoothstep(.72, 1., d) * step(.72, s) * smoothstep(.12, .0, f) * .5); }
 o = sRGBTransferOETF(vec4(TON(c), 1.)); }` });
  const q = new FullScreenQuad(mP), L = []; let w = 4, h = 4, bl = [.42, .55, 1.2];
  const na = (m, c) => { q.material = m; r.setRenderTarget(c); q.render(r); };
  const api = { mO, get cil() { return sc; }, nastav(b) { bl = b; mP.uniforms.prah.value = b[2]; const T = { [THREE.ACESFilmicToneMapping]: 'ACESFilmicToneMapping', [THREE.AgXToneMapping]: 'AgXToneMapping', [THREE.NeutralToneMapping]: 'NeutralToneMapping', [THREE.ReinhardToneMapping]: 'ReinhardToneMapping', [THREE.CineonToneMapping]: 'CineonToneMapping' }[r.toneMapping] || 'LinearToneMapping'; if (mO.defines.TON !== T) { mO.defines.TON = T; mO.needsUpdate = true; } },
    /* vz = vzorky vyhlazení hran, male = o kolik je záře menší */
    velikost(W, V, vzorky, male = 2) { W = Math.max(2, Math.round(W)); V = Math.max(2, Math.round(V)); if (!sc || vz !== vzorky) { sc?.dispose(); vz = vzorky; sc = cil({ depthBuffer: true, samples: vzorky }); } w = W; h = V; sc.setSize(W, V); let a = W / male, b = V / male; for (let i = 0; i < N; i++) { const x = Math.max(2, Math.round(a)), y = Math.max(2, Math.round(b)); dolu[i].setSize(x, y); if (i < N - 1) nahoru[i].setSize(x, y); a /= 2; b /= 2; } mO.uniforms.pom.value = W / V; },
    kresli(s, k) { const ac = r.autoClear; r.setRenderTarget(sc); r.autoClear = true; r.render(s, k); r.autoClear = false;
      mP.uniforms.t.value = sc.texture; mP.uniforms.p.value.set(1 / w, 1 / h); na(mP, dolu[0]); for (let i = 1; i < N; i++) { mD.uniforms.t.value = dolu[i - 1].texture; mD.uniforms.p.value.set(1 / dolu[i - 1].width, 1 / dolu[i - 1].height); na(mD, dolu[i]); }
      let z = dolu[N - 1]; for (let i = N - 2; i >= 0; i--) { const u = mU.uniforms; u.t.value = z.texture; u.z.value = dolu[i].texture; u.p.value.set(.5 / z.width, .5 / z.height).multiplyScalar(1.6); u.vaha.value = .9; u.vz.value = 1; na(mU, nahoru[i]); z = nahoru[i]; }
      const u = mO.uniforms; u.t.value = sc.texture; u.z.value = z.texture; u.sila.value = bl[0] * bl[1] * 1.35; u.toneMappingExposure.value = r.toneMappingExposure; na(mO, null); r.autoClear = ac; },
    funguje() { const g = r.getContext(); r.setRenderTarget(sc); const ok = g.checkFramebufferStatus(g.FRAMEBUFFER) === g.FRAMEBUFFER_COMPLETE; r.setRenderTarget(null); return ok; } };
  return api;
}
