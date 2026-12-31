/* Řidič ve voze pro pohled zvenku: přilba, kombinéza a ruce na volantu. Osy vozu: předek −X, řidič vlevo (+Z). */
import * as THREE from 'three';
import { Sada } from './vybaveni.js';
export const BARVY_R = { oblek: '#15171b', pruh: '#ff8a1f', prilba: '#b9bdc4', hledi: '#050609', kuze: '#0c0d0f', pas: '#a8121a' };
let hot = null;
export function ridic() { if (hot) return hot; const s = new Sada(), z = .372, { PI } = Math, r = [0, 0, -.30];
  /* trup, ramena a pásy */ { const g = new THREE.CapsuleGeometry(.150, .30, 5, 14); g.scale(.78, 1, 1.24); s.d('oblek', g, [.130, .800, z], r); } s.d('oblek', new THREE.CapsuleGeometry(.074, .26, 4, 10), [.085, .985, z], [PI / 2, 0, 0]); for (const q of [-.075, .075]) s.box('pas', .012, .34, .045, [-.002, .860, z + q], r, .004); s.box('pruh', .008, .035, .30, [-.012, .930, z], r, .003);
  /* krk, přilba, hledí, límec */ s.val('kuze', .052, .060, .09, [.060, 1.050, z], r, 12); { const g = new THREE.SphereGeometry(.134, 26, 20); g.scale(1.10, 1.02, .94); s.d('prilba', g, [.040, 1.170, z], [0, 0, .06]); const h = new THREE.SphereGeometry(.1375, 22, 8, -1.25, 2.5, PI * .37, PI * .20); h.scale(1.10, 1.02, .95); s.d('hledi', h, [.040, 1.170, z], [0, 0, .06]); s.tor('pruh', .1345, .006, [.046, 1.176, z], [0, 0, 0], 28); s.box('prilba', .075, .055, .14, [-.085, 1.095, z], [0, 0, .25], .022); }
  /* ruce na volantu */ for (const q of [1, -1]) { s.tr('oblek', [[.085, .980, z + q * .185], [-.030, .860, z + q * .245], [-.150, .800, z + q * .225]], .050, 7); s.tr('oblek', [[-.140, .802, z + q * .228], [-.250, .830, z + q * .200], [-.345, .872, z + q * .165]], .038, 7); const g = new THREE.SphereGeometry(.046, 10, 8); s.d('kuze', g, [-.375, .885, z + q * .160]); }
  const g = s.geo(); return hot = Object.keys(g).map(k => [g[k], BARVY_R[k]]); }
