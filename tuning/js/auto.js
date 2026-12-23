/* Vůz: načte model, sloučí ho podle materiálů a promítne do něj nastavení (stav S z app.js). */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lakMaterial, skloMaterial, std, leskly, TYPY, POVRCH } from './laky.js';
import { maska, samolepky, maSamolepky, klicSamolepek } from './polepy.js';
import { rafek, guma, napisGumy, brzda } from './kola.js';
import { prislusenstvi, jePrislusenstvi } from './prislus.js';
import { doplnky, vybaveni } from './vybaveni.js';
import { nactiKabinu, materialy, postavKabinu, osvetli, barviVnitrek } from './kabina.js';

const SPINA = new THREE.Color(.17, .155, .135); const D = Math.PI / 180, PX = -1.47, ZX = 1.23, HY = .32, ROZ = .752;   // osy kol, výška náboje, základní rozchod/2
export const FOLIE = { kour: ['#050607', 0, '#ffffff'], modra: ['#02122e', .55, '#4aa3ff'], fialova: ['#16042b', .6, '#b05cff'], zlata: ['#1d1303', .85, '#ffb23e'], zrcadlo: ['#0b0d10', 1, '#e6eefc'], tyrkys: ['#02201f', .6, '#2fe6d0'] };

/* geometrie z glTF (kvantovaná, s maticí uzlu) → obyčejná v souřadnicích vozu */
function rozbal(o, zona) { const g = o.geometry, n = g.attributes.position.count, P = new Float32Array(n * 3), N = new Float32Array(n * 3), v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(o.matrixWorld);
  for (let i = 0; i < n; i++) { v.fromBufferAttribute(g.attributes.position, i).applyMatrix4(o.matrixWorld).toArray(P, i * 3); v.fromBufferAttribute(g.attributes.normal, i).applyMatrix3(nm).normalize().toArray(N, i * 3); }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.BufferAttribute(N, 3)); q.setIndex(new THREE.BufferAttribute(Uint32Array.from(g.index.array), 1));
  if (g.attributes.uv) { const U = new Float32Array(n * 2); for (let i = 0; i < n; i++) { U[i * 2] = g.attributes.uv.getX(i); U[i * 2 + 1] = g.attributes.uv.getY(i); } q.setAttribute('uv', new THREE.BufferAttribute(U, 2)); }
  if (zona != null) q.setAttribute('zona', new THREE.BufferAttribute(new Float32Array(n).fill(zona), 1)); return q; }

/* pohyblivé díly: [střed otáčení, osa, úhel otevření] */
export const CASTI = { lp: [[-1, .7, .86], 'y', -70], pp: [[-1, .7, -.86], 'y', 70], lz: [[.07, .7, .85], 'y', -70], pz: [[.07, .7, -.85], 'y', 70], kap: [[-1.09, .965, 0], 'z', -46], pat: [[1.57, 1.405, 0], 'z', 75] };
const zonaDilu = n => n === 'lak' ? 0 : n === 'lak_kapota' ? 1 : n === 'lak_strecha' ? 2 : /^kit_.*_dil$/.test(n) ? 4 : /^kit_.*_kapota$/.test(n) ? 1 : null;
export async function nactiModel(url, postup) {
  const odp = await fetch(url); if (!odp.ok) throw new Error('model ' + odp.status); const celkem = +odp.headers.get('content-length') || 1981000, cti = odp.body.getReader(), kusy = []; let mam = 0; for (;;) { const { done, value } = await cti.read(); if (done) break; kusy.push(value); mam += value.length; postup && postup(Math.min(1, mam / celkem)); }
  const data = new Uint8Array(mam); { let k = 0; for (const c of kusy) { data.set(c, k); k += c.length; } }
  const gl = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(data.buffer, ''); gl.scene.updateMatrixWorld(true);
  const G = {}; let pneuM; gl.scene.traverse(o => { if (!o.isMesh) return; const n = o.name.replace(/^(.*)_?(@|40)(lp|pp|lz|pz|kap|pat)$/, '$1@$3'); if (n === 'pneu') pneuM = o.material; G[n] = rozbal(o, zonaDilu(n.split('@')[0])); });
  const vic = doplnky(), plny = Object.keys(G).some(k => k.includes('@')); for (const n in vic) G[plny && n.startsWith('kit_kridlo') ? n + '@pat' : n] = vic[n].clone();
  G.plny = plny; Object.defineProperty(G, 'plny', { enumerable: false });
  return { G, pneuM }; }

/* soupeřům stačí maska v polovičním rozlišení, drží se v paměti */
const masky = new Map(), malaMaska = v => { if (!masky.has(v)) { const c = document.createElement('canvas'); c.width = 1024; c.height = 512; c.getContext('2d').drawImage(maska(v), 0, 0, 1024, 512); masky.set(v, c); } return masky.get(v); };
/* stav → barvy laku (stejné pro garáž i jízdu) */
export function lakStav(M, S, pam) { const u = M.userData.u, zona = (i, typ, c, p, karb, pol) => { const t = TYPY[typ] || TYPY.lesk; if (typ === 'karb') karb = 1; u.uB.value[i].set(c); u.uP.value[i].set(p); u.uV.value[i].set(t[0], t[1], t[2], karb ? 1 : 0); u.uQ.value[i].set(t[3], t[4], t[5], pol ? POVRCH[typ] || 1 : 0); };
  zona(0, S.lak.typ, S.lak.c, S.lak.p, 0, 1); const cast = (i, q) => { if (q.m === 'cerna') zona(i, 'lesk', '#050506', '#000000', 0, 0); else if (q.m === 'karbon') zona(i, 'lesk', '#111111', '#000000', 1, 0); else if (q.m === 'barva') zona(i, S.lak.typ === 'mat' || S.lak.typ === 'saten' ? S.lak.typ : 'lesk', q.c, q.c, 0, 0); else zona(i, S.lak.typ, S.lak.c, S.lak.p, 0, 1); };
  cast(1, S.kapota); cast(2, S.strecha.m === 'sklo' ? { m: 'lak' } : S.strecha); cast(3, S.zrcatka); cast(4, { m: S.kit.m, c: S.kit.c }); u.uSklo.value = S.strecha.m === 'sklo' ? 1 : 0; u.uEf.value = { zive: 1, duha: 2, led: 3 }[S.lak.ef] || 0;
  if (pam.v !== S.polep.v) { pam.v = S.polep.v; u.uPol.value.dispose(); if (pam.v) { const t = new THREE.CanvasTexture(pam.male ? malaMaska(pam.v) : maska(pam.v)); t.anisotropy = pam.male ? 2 : 8; u.uPol.value = t; } u.uPz.value = pam.v ? 1 : 0; } u.uPA.value.set(S.polep.a); u.uPB.value.set(S.polep.b); u.uDv.value = S.lak.dv || 0; u.uDc.value.set(S.lak.dc); u.uSpi.value = (S.lak.sp || 0) / 100;
  const ks = maSamolepky(S.polep) ? klicSamolepek(S.polep) : ''; if ((pam.s || '') !== ks) { pam.s = ks; if (pam.sT) pam.sT.dispose(); pam.sT = null; if (ks) { const t = pam.sT = new THREE.CanvasTexture(samolepky(S.polep, pam.male ? 1024 : 2048)); t.colorSpace = THREE.SRGBColorSpace; t.premultiplyAlpha = true; t.anisotropy = pam.male ? 2 : 8; u.uSam.value = t; } u.uSz.value = ks ? 1 : 0; } }
/* poloha a natočení kol podle podvozku */
export function podvozek(S, o) { const st = S.st, k = S.kola, vp = st.vp / 1000, vz = st.vz / 1000, lem = { 0: 0, 1: .024, 2: .058 }[S.kit.blatniky] || 0, sirT = Math.max(k.g / 2000 + .004, (st.s * .0254 + .012) / 2), v = o.predni ? vp : vz, od = -(o.predni ? st.op : st.oz) * D, roz = (o.predni ? st.rp : st.rz) / 1000, lemO = o.predni ? .872 : .877, w = lem * (o.predni ? 1 : S.kit.blatniky === 2 ? 1.12 : 1);
  /* když guma zajede do blatníku, nesmí horní hranou vyčnívat přes plech */
  let z = ROZ - (sirT - .1165) + roz; const sah = .345 + v; if (sah < .322) z = Math.min(z, lemO + w - .006 - (sirT - .008) * Math.cos(od) + Math.sin(od) * sah); return { z, od, v }; }
export const STRED = S => { const vp = S.st.vp / 1000, vz = S.st.vz / 1000; return [Math.atan2(vz - vp, ZX - PX), vp + (vz - vp) * (-PX) / (ZX - PX)]; };
export const OSY = [[PX, 1], [PX, -1], [ZX, 1], [ZX, -1]], NABOJ = HY;
export function zdrojKol(G) { const pz = G.pneu; if (!pz.userData.rb) { const p = pz.attributes.position; let rb = 9, ro = 0, zo = 0; for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getY(i)); rb = Math.min(rb, r); ro = Math.max(ro, r); zo = Math.max(zo, Math.abs(p.getZ(i))); } let wr = 0; for (let i = 0; i < p.count; i++) if (Math.hypot(p.getX(i), p.getY(i)) < rb + .012) wr = Math.max(wr, Math.abs(p.getZ(i))); pz.userData = { rb, ro, wt: zo, wr }; }
  const zdrojR = { raf: G.raf_orig, stred: mergeGeometries([G.raf_matice, G.raf_krytka]) }, p = G.raf_orig.attributes.position; let m = -9; for (let i = 0; i < p.count; i++) m = Math.max(m, p.getZ(i)); zdrojR.max = m; return { pz, zdrojR }; }
/* bok gumy: nápis, proužek nebo obojí (plátno 2048 × 128 se ovine kolem dokola) */
export function kresliBok(x, p, vl) { x.fillStyle = '#fff'; if (p >= 4) x.fillRect(0, p === 4 ? 70 : 104, 2048, p === 4 ? 26 : 13); if (p === 4) return; x.font = `italic 700 ${p === 5 ? 84 : 96}px Rajdhani, Arial`; x.textAlign = 'center'; x.textBaseline = 'middle'; if ('letterSpacing' in x) x.letterSpacing = '10px'; const T = vl ? [vl.toUpperCase(), vl.toUpperCase()] : ['RS GARAGE', 'OCTAVIA RS']; for (const [t, q] of [[T[0], 1024], [T[1], 0], [T[1], 2048]]) x.fillText(t, q, p === 5 ? 50 : 66, 900); }
export const barvaBoku = k => k.p === 1 ? '#f1f1ec' : k.p === 2 ? '#ff8a1f' : k.pb;
/* SPZ */
export function kresliSpz(x, s) { x.fillStyle = '#e9ebe8'; x.fillRect(0, 0, 1024, 224); x.fillStyle = '#0b0c0e'; x.lineWidth = 7; x.strokeStyle = '#15171a'; x.strokeRect(9, 9, 1006, 206); const rs = s === 'RS GARAGE'; if (rs) { x.fillStyle = '#0c0d10'; x.fillRect(0, 0, 1024, 224); x.fillStyle = '#ff8a1f'; x.fillRect(0, 204, 1024, 20); x.fillStyle = '#fff'; } else { x.fillStyle = '#1746a2'; x.fillRect(12, 12, 96, 200); x.fillStyle = '#ffd52e'; for (let i = 0; i < 12; i++) { x.beginPath(); x.arc(60 + 27 * Math.cos(i * 30 * D), 70 + 27 * Math.sin(i * 30 * D), 4.2, 0, 7); x.fill(); } x.fillStyle = '#fff'; x.font = '700 52px Barlow, Arial'; x.textAlign = 'center'; x.fillText('CZ', 60, 178); x.fillStyle = '#0d0e10'; }
  x.font = '600 178px "Barlow", Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.save(); x.translate(rs ? 512 : 566, 122); const w = x.measureText(s).width; x.scale(Math.min(1.02, (rs ? 900 : 840) / w), 1.02); x.fillText(s, 0, 0); x.restore(); x.textBaseline = 'alphabetic'; }

/* postaví příslušenství jednoho místa a přidá ho mezi geometrie vozu; vrátí jména nových dílů */
export function pridejDily(G, jm) { if (!jePrislusenstvi(jm) || G['+' + jm]) return []; Object.defineProperty(G, '+' + jm, { value: 1, enumerable: false }); const sl = {}; for (const [k, kam, g] of prislusenstvi(jm)) (sl[`${jm}_${k}` + (G.plny && kam ? '@' + kam : '')] ??= []).push(g); for (const n in sl) G[n] = sl[n].length > 1 ? mergeGeometries(sl[n]) : sl[n][0].clone(); return [...new Set(Object.keys(sl).map(n => n.split('@')[0]))]; }
export async function auto(url, S3, postup) {
  const { G, pneuM } = await nactiModel(url, postup);

  const vuz = new THREE.Group(), kast = new THREE.Group(); vuz.add(kast); S3.sc.add(vuz);
  const M = { lak: lakMaterial(), chrom: std(0xf2f4f7, .09, 1), matna: std(0x08090a, .62), leskla: leskly(0x030304, .22), guma: std(0x050506, .72), interier: std(0x0b0c0e, .82), maska: leskly(0x050506, .3), hagusy: std(0x060607, .42), mrizka: std(0x050607, .5), odrM: std(0xd9dfe8, .32, .55), znaky: std(0xe9ecf0, .14, 1), kov: std(0xb9bec6, .28, 1), tma: std(0x020202, .95), koncovka: std(0xdfe3e8, .12, 1),
    celni: skloMaterial({ tin: .12 }), predni: skloMaterial(), zadni: skloMaterial(), kryt: skloMaterial({ tin: .05, env: 1.2 }), krytZ: skloMaterial({ tin: .32, barva: 0x2a0204, env: 1.3 }),
    drl: new THREE.MeshBasicMaterial(), rasy: new THREE.MeshBasicMaterial(), mlha: new THREE.MeshBasicMaterial(), cocka: new THREE.MeshPhysicalMaterial({ color: 0x9fb0c4, roughness: .06, metalness: .55, emissive: 0xffffff, emissiveIntensity: 0 }), cocka2: std(0xaeb6c0, .16, .8), led: new THREE.MeshStandardMaterial({ color: 0x3a0205, roughness: .3, emissive: 0xff0008, emissiveIntensity: 0 }), vnitrek: std(0xc3c9d2, .22, .85), cervena: new THREE.MeshPhysicalMaterial({ color: 0x4a0306, roughness: .2, clearcoat: 1, emissive: 0xff0a08, emissiveIntensity: 0 }), odr: new THREE.MeshPhysicalMaterial({ color: 0xb4060c, roughness: .24, clearcoat: 1, emissive: 0x5a0003, emissiveIntensity: .5 }), zpat: std(0xd3d8df, .18, .7), brz: new THREE.MeshStandardMaterial({ color: 0x300205, roughness: .3, emissive: 0xff0008, emissiveIntensity: 0 }), blik: std(0x9a7a50, .3, .3),
    kotouc: std(0x9a9da3, .34, 1), trmen: leskly(0x9c0c10, .3), pneu: new THREE.MeshStandardMaterial({ color: 0x3a3a3c, roughness: .86, map: pneuM.map, normalMap: pneuM.normalMap }), pismo: new THREE.MeshStandardMaterial({ roughness: .8, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, side: THREE.DoubleSide }), trubice: new THREE.MeshBasicMaterial(),
    cer: leskly(0xc0121a, .4), zlu: leskly(0xe8b31a, .4), mod: leskly(0x1553b8, .4), bila: std(0xe9e7e0, .6), ora: std(0xd86a14, .95), plechb: std(0x8d9299, .5, .6), drevo: std(0x9a6a3a, .7), kour: skloMaterial({ tin: .88, env: .4 }), tita: std(0xcdb98e, .2, 1), titb: std(0xc07a28, .2, 1), titc: std(0x7a2f9e, .2, 1), titd: std(0x2456cf, .2, 1), ram: std(0xc0121a, .35, .1), maj: new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff8a12').multiplyScalar(2.6) }), dal: new THREE.MeshPhysicalMaterial({ color: 0xc4ced8, roughness: .1, metalness: .5, emissive: 0xffffff, emissiveIntensity: 0 }), lin: new THREE.MeshBasicMaterial(), oko: new THREE.MeshBasicMaterial(), krouz: new THREE.MeshBasicMaterial(), stred: std(0x1a1b1e, .45, .7) };
  for (const k of ['celni', 'predni', 'zadni', 'mrizka', 'odrM', 'koncovka', 'tma', 'leskla', 'mlha', 'odr', 'cer', 'bila', 'guma', 'lin', 'krouz', 'ora']) M[k].side = THREE.DoubleSide;
  /* skupiny pohyblivých dílů: geometrie zůstává v souřadnicích vozu, otáčí se kolem závěsu */
  const casti = {}; for (const k in CASTI) { const [p] = CASTI[k], g = new THREE.Group(), v = new THREE.Group(); g.position.set(...p); v.position.set(-p[0], -p[1], -p[2]); g.add(v); kast.add(g); casti[k] = { g, v, t: 0, cil: 0 }; }
  const rub = new THREE.Group(); rub.visible = false; kast.add(rub); M.rub = std(0x0c0d0f, .8, 0, { side: THREE.BackSide }); for (const [k, h] of [['svc', '#ff2a18'], ['svz', '#ffc247'], ['svm', '#3a7bff'], ['svit', '#ffffff']]) M[k] = new THREE.MeshBasicMaterial({ color: new THREE.Color(h).multiplyScalar(k === 'svit' ? 4 : 3) }); M.jehl = std(0x174a28, .8);
  const pridej = (jm, m, o = {}) => { const sk = {}; for (const n of jm) { let je = 0; for (const k of ['', ...Object.keys(CASTI)]) { const q = G[k ? n + '@' + k : n]; if (!q) continue; je = 1; if (!o.uv && q.attributes.uv) q.deleteAttribute('uv'); (sk[k] ??= []).push(q); } if (!je) throw new Error('chybí ' + n); }
    const x = Object.entries(sk).map(([k, g]) => { const x = new THREE.Mesh(g.length > 1 ? mergeGeometries(g) : g[0], m); x.name = jm[0]; if (o.detail) x.layers.set(1); x.renderOrder = o.r || 0; (o.kam || (k ? casti[k].v : kast)).add(x); if (m === M.lak && !/^kit_/.test(jm[0])) { const v = new THREE.Mesh(x.geometry, M.rub); v.layers.set(1); (k ? casti[k].v : rub).add(v); } return x; }); return { x, set visible(v) { x.forEach(q => q.visible = v); }, get visible() { return x[0].visible; } }; };
  const T = {};
  T.lak = pridej(['lak', 'lak_kapota', 'lak_strecha'], M.lak); pridej(['chrom'], M.chrom, { detail: 1 }); pridej(['matna'], M.matna); pridej(['leskla'], M.leskla); pridej(['guma'], M.guma, { detail: 1 }); T.interier = pridej(['interier'], M.interier, { detail: 1 }); pridej(['maska'], M.maska, { detail: 1 });
  T.hagusy = pridej(['hagusy'], M.hagusy); T.znaky = pridej(['znaky'], M.znaky, { detail: 1 }); T.lista = pridej(['strecha_lista'], M.guma, { detail: 1 });
  pridej(['sklo_celni'], M.celni, { r: 3 }); pridej(['sklo_predni'], M.predni, { r: 3 }); pridej(['sklo_zadni', 'sklo_pate'], M.zadni, { r: 2 });
  pridej(['sv_drl'], M.drl); pridej(['sv_rasy'], M.rasy, { detail: 1 }); pridej(['sv_mlha'], M.mlha); pridej(['sv_cocka'], M.cocka, { detail: 1 }); pridej(['sv_cocka2'], M.cocka2, { detail: 1 }); pridej(['sv_blinkr'], M.blik, { detail: 1 }); pridej(['sv_kryt'], M.kryt, { r: 4 });
  pridej(['zs_led'], M.led); pridej(['zs_vnitrek'], M.vnitrek, { detail: 1 }); pridej(['zs_cervena'], M.cervena); pridej(['zs_zpatecka'], M.zpat, { detail: 1 }); pridej(['zs_brzda3'], M.brz); pridej(['zs_odrazka'], M.odr); pridej(['zs_kryt'], M.krytZ, { r: 4 }); pridej(['mrizka', 'lip'], M.mrizka, { detail: 1 }); pridej(['sv_odr'], M.odrM, { detail: 1 }); pridej(['tma'], M.tma);
  T.vyf = [[pridej(['vyfuk_0_koncovka'], M.koncovka), pridej(['vyfuk_0_tma'], M.tma)], [pridej(['kit_vyfuk_1_koncovka'], M.koncovka), pridej(['kit_vyfuk_1_tma'], M.tma)]];

  /* SPZ a nápisy */
  const plat = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }, tx = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const spzC = plat(1024, 224), spzT = tx(spzC), spzM = new THREE.MeshStandardMaterial({ map: spzT, roughness: .45 }); T.spz = [pridej(['spz_p'], spzM, { uv: 1 }), pridej(['spz_z'], spzM, { uv: 1 })];
  const nasC = plat(2048, 128), nasT = tx(nasC), nasM = new THREE.MeshStandardMaterial({ map: nasT, transparent: true, roughness: .4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }); T.napis = pridej(['napis_celni'], nasM, { uv: 1, r: 5 });
  const pisC = plat(2048, 128), pisT = tx(pisC); M.pismo.map = pisT;
  const text = (c, s, o) => { const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); o(x, s); };
  const spz = s => { text(spzC, s, x => kresliSpz(x, s)); spzT.needsUpdate = true; }; 
  const napis = s => { text(nasC, s, x => { const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, 'rgba(6,7,9,1)'); g.addColorStop(.86, 'rgba(6,7,9,1)'); g.addColorStop(1, 'rgba(6,7,9,0)'); x.fillStyle = g; x.fillRect(0, 0, 2048, 128); x.fillStyle = '#fff'; x.font = 'italic 700 104px Rajdhani, Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; if ('letterSpacing' in x) x.letterSpacing = '18px'; x.fillText(s.toUpperCase(), 1024, 62); }); nasT.needsUpdate = true; };
  const bokGumy = (p, vl) => { text(pisC, '', x => kresliBok(x, p, vl)); pisT.needsUpdate = true; };

  /* neonové trubice pod vozem */
  { const t = new THREE.Group(), tr = (a, b) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), o = new THREE.Mesh(new THREE.CapsuleGeometry(.008, A.distanceTo(B), 3, 8), M.trubice); o.position.copy(A).add(B).multiplyScalar(.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); t.add(o); }; for (const s of [1, -1]) tr([-1.0, .158, s * .74], [.8, .158, s * .74]); kast.add(t); T.trubice = t; }

  /* body kity: skupiny podle slotu a varianty */
  const kit = {}, doKitu = n => { const m = /^kit_([a-z]+)_(\d)_([a-z]+)$/.exec(n); if (!m || (m[1] === 'vyfuk' && m[2] === '1')) return; const [, slot, v, mat] = m, x = pridej([n], { dil: M.lak, kapota: M.lak, mlha: M.led }[mat] || M[mat], mat === 'kour' ? { r: 3, detail: 1 } : ['dil', 'kapota'].includes(mat) || slot === 'nosic' ? {} : { detail: 1 }); x.visible = false; ((kit[slot] ??= {})[v] ??= []).push(x); }; for (const n of new Set(Object.keys(G).map(k => k.split('@')[0]))) doKitu(n);

  const vyb = vybaveni(kast, M);
  /* kola */
  const { pz, zdrojR } = zdrojKol(G), krG = new THREE.TorusGeometry(.198, .0045, 8, 56).translate(0, 0, .012);
  { const c = plat(256, 86), x = c.getContext('2d'); x.fillStyle = '#fff'; x.font = 'italic 700 84px Rajdhani, Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('RS', 128, 47); M.napT = new THREE.MeshStandardMaterial({ map: tx(c), transparent: true, roughness: .4, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); }
  const sadaR = () => [0, 1, 2, 3].map(() => std(0x33363b, .3, 1, { side: THREE.DoubleSide })), RM = sadaR(), RZ = sadaR(); const kola = [];
  for (const [x, z] of [[PX, 1], [PX, -1], [ZX, 1], [ZX, -1]]) { const os = new THREE.Group(), nab = new THREE.Group(), tocna = new THREE.Group(), raf = RM.map(m => { const o = new THREE.Mesh(new THREE.BufferGeometry(), m); tocna.add(o); return o; }), pn = new THREE.Mesh(new THREE.BufferGeometry(), M.pneu), pi = new THREE.Mesh(new THREE.BufferGeometry(), M.pismo); pi.layers.set(1); pi.renderOrder = 1; pi.scale.x = z; /* na pravém boku by byl nápis zrcadlově */ const sp = new THREE.Mesh(new THREE.BufferGeometry(), RM[1]); sp.visible = false; tocna.add(pn, pi, sp);
    const ko = new THREE.Mesh(G.kotouc, M.kotouc), tm = new THREE.Mesh(x < 0 ? G.trmen_p : G.trmen_z, M.trmen); const brz = new THREE.Group(); brz.add(ko, tm); brz.position.z = -.012; const vb = {}; for (const [k, m] of [['kotouc', M.kotouc], ['hrana', M.kotouc], ['vetr', M.tma], ['stred', M.stred], ['diry', M.tma], ['trmen', M.trmen], ['srouby', M.kov]]) { const o = new THREE.Mesh(new THREE.BufferGeometry(), m); if (k !== 'trmen' && k !== 'kotouc') o.layers.set(1); o.visible = false; brz.add(o); vb[k] = o; } { const o = new THREE.Mesh(new THREE.PlaneGeometry(.058, .0195), M.napT); o.layers.set(1); o.visible = false; o.scale.x = z; brz.add(o); vb.nap = o; } const kr = new THREE.Mesh(krG, M.krouz); kr.layers.set(1); kr.visible = false; nab.add(tocna, brz, kr); os.add(nab); os.scale.z = z; vuz.add(os); kola.push({ os, nab, tocna, raf, pn, pi, sp, brzda: brz, ko, tm, vb, kr, x, z, predni: x < 0 }); }

  /* ================== nastavení → model ================== */
  const barva = new THREE.Color(); const pamP = { v: '' }; let klicK = '', klicB = '', klicT = {}, neon = { c: '#ff8a1f', s: 0, r: 'stale' }, cas = 0;
  const api = { vuz, kast, M, T, kola, kit, casti, G, vyb, S: null, toceni: 0, zakl: [0, 0], uder: () => 0,
    nastav(S) { api.S = S; lakStav(M.lak, S, pamP); T.lista.visible = S.strecha.m === 'sklo';
      /* ráfky */
      const k = S.kola, st = S.st, kk = [k.d, k.r, st.s, k.g, k.zd].join('/'); if (kk !== klicK) { klicK = kk; const r1 = rafek(k.d, k.r, st.s, zdrojR), r2 = k.zd && k.zd !== k.d ? rafek(k.zd, k.r, st.s, zdrojR) : r1, g = guma(pz, k.r, st.s, k.g), ng = napisGumy(g, k.r); const st0 = kola[0]; st0.pn.geometry.dispose(); st0.pi.geometry.dispose(); kola.forEach(o => { const r = o.predni ? r1 : r2; o.sp.visible = !!r[4]; if (r[4]) o.sp.geometry = r[4]; o.raf.forEach((m, i) => { m.visible = !!r[i]; if (r[i]) m.geometry = r[i]; }); o.pn.geometry = g; o.pi.geometry = ng; }); }
      const F = { lesk: [.0, .34], metal: [.85, .32], mat: [.1, .72], chrom: [1, .06] }[k.f] || [.85, .32], spi = S.lak.sp / 100 * .55, bl = (m, c, q = 1) => m.color.set(c).multiplyScalar(q).lerp(SPINA, spi);
      for (const [R, c, d] of [[RM, k.c, k.d], [RZ, k.zc || k.c, k.zd || k.d]]) { [0, 2].forEach(i => { bl(R[i], c, i === 2 ? .55 : 1); R[i].metalness = F[0] * (1 - spi); R[i].roughness = F[1] + (i === 2 ? .1 : 0) + spi * .5; }); bl(R[1], k.l || c); R[1].metalness = (k.l ? .9 : F[0]) * (1 - spi); R[1].roughness = (k.l ? .3 : F[1]) + spi * .5; const sv = d === 'svitici'; R[1].emissive.set(sv ? S.neon.c : 0x000000); R[1].emissiveIntensity = sv ? 2.6 : 0; R[3].color.set(k.m || 0x0c0d0f); R[3].metalness = k.m ? .85 : .3; R[3].roughness = k.m ? .28 : .4; }
      { const jiny = !!(k.zc || k.zd); kola.forEach(o => { const R = o.predni || !jiny ? RM : RZ; o.raf.forEach((m, i) => m.material = R[i]); o.sp.material = R[1]; }); }
      /* brzdy */ if (klicB !== String(k.b)) { klicB = String(k.b); kola.forEach(o => { const b = k.b ? brzda(k.b, !o.predni) : null; o.ko.visible = o.tm.visible = !b; for (const q in o.vb) o.vb[q].visible = !!b && (q === 'nap' || !!b[q]); if (b) { for (const q in o.vb) if (q !== 'nap' && b[q]) o.vb[q].geometry = b[q]; const [a, r, z] = b.pis; o.vb.nap.position.set(r * Math.cos(a), r * Math.sin(a), z); o.vb.nap.rotation.z = a - Math.PI / 2 * (o.predni ? 1 : 1); } }); M.kotouc.color.set(k.b === 3 ? 0x66625c : 0x9a9da3); M.kotouc.metalness = k.b === 3 ? .25 : 1; M.kotouc.roughness = k.b === 3 ? .55 : .34; }
      { const kp = [k.p, k.pt].join('|'); if (klicT.p !== kp) { klicT.p = kp; if (k.p) bokGumy(k.p, k.pt); } }
      M.trmen.color.set(k.t); kola.forEach(o => o.pi.visible = !!k.p); M.pismo.color.set(barvaBoku(k));
      /* podvozek */
      const [nakl, vys] = STRED(S); kast.rotation.z = nakl; kast.position.y = vys; kast.rotation.x = 0; api.zakl = [nakl, vys];
      kola.forEach(o => { const p = podvozek(S, o); o.os.position.set(o.x, HY, p.z * o.z); o.nab.rotation.x = -p.od; o.os.rotation.y = o.predni ? st.n * D : 0; });
      /* díly */
      const vK = { ...S.kit, pas: S.sv.mas === 1 ? 1 : 0, zadp: S.sv.zp, oci: S.sv.oci }; for (const s in vK) if (vK[s] && s !== 'm' && s !== 'c') pridejDily(G, `kit_${s}_${vK[s]}`).forEach(doKitu);
      for (const s in kit) for (const v in kit[s]) { const ma = String(vK[s]) === v; kit[s][v].forEach(m => m.visible = ma); } T.vyf.forEach((p, i) => p.forEach(m => m.visible = S.kit.vyfuk === i)); M.ram.color.set(S.int.rc);
      /* skla */
      const f = FOLIE[S.skla.f] || FOLIE.kour; for (const [m, t] of [[M.celni, S.skla.c], [M.predni, S.skla.p], [M.zadni, S.skla.z]]) { const q = m.userData.u; q.uTin.value = .06 + t / 100 * .93; q.uFol.value.set(f[0]); q.uZr.value = f[1] * Math.min(1, t / 45); q.uZc.value.set(f[2]); }
      T.napis.visible = !!S.skla.n; if (S.skla.n && klicT.n !== S.skla.n) { klicT.n = S.skla.n; napis(S.skla.n); }
      /* světla */
      const sv = S.sv, on = sv.m !== 'off', pot = sv.m === 'potk', kp = sv.kp / 100, kz = sv.kz / 100; barva.set(sv.c); M.drl.color.copy(barva).multiplyScalar(on ? 4.2 * (1 - kp * .55) : .1); M.rasy.color.copy(barva).multiplyScalar(on ? 1.5 * (1 - kp * .6) : .1); M.mlha.color.copy(barva).multiplyScalar(pot ? 3.2 : on ? .55 : .3); M.cocka.emissive.copy(barva).lerp(new THREE.Color(1, 1, 1), .5); M.cocka.emissiveIntensity = pot ? 7 : 0;
      M.led.emissiveIntensity = on ? 2 * (1 - kz * .5) : 0; M.cervena.emissiveIntensity = on ? .07 : 0; M.brz.emissiveIntensity = pot ? 1.4 : 0; M.kryt.userData.u.uTin.value = .05 + kp * .72; M.krytZ.userData.u.uTin.value = .3 + kz * .55; M.krytZ.userData.u.uFol.value.set(0x2a0204).multiplyScalar(1 - kz * .92); 
      M.lin.color.copy(barva).multiplyScalar(on ? 3.6 : .1); M.oko.color.set(sv.oc).multiplyScalar(on ? 4 : .15); M.dal.emissive.copy(barva).lerp(new THREE.Color(1, 1, 1), .4); M.dal.emissiveIntensity = pot ? 5 : on ? .25 : 0; if (sv.oci === 2 && !pot) { M.cocka.emissive.set(sv.oc); M.cocka.emissiveIntensity = on ? .9 : 0; }
      S3.U.uSv.value = pot ? 1 : on ? .16 : 0; S3.U.uSc.value.copy(barva); S3.U.uZs.value = on ? 1 - kz * .5 : 0;
      neon = S.neon; T.trubice.visible = neon.s > 0; kresliNeon();
      /* detaily */
      const de = S.det; T.znaky.visible = de.znaky !== 'bez'; M.znaky.color.set(de.znaky === 'cerne' ? 0x050506 : 0xe9ecf0); M.znaky.metalness = de.znaky === 'cerne' ? 0 : 1; M.znaky.roughness = de.znaky === 'cerne' ? .25 : .14; T.hagusy.visible = de.hagusy !== 'bez'; M.hagusy.color.set(de.hagusy === 'chrom' ? 0xc9ced6 : 0x060607); M.hagusy.metalness = de.hagusy === 'chrom' ? 1 : 0; M.hagusy.roughness = de.hagusy === 'chrom' ? .2 : .42;
      M.maska.color.set(de.maska === 'chrom' ? 0xdfe3e8 : de.maska === 'lak' ? S.lak.c : 0x050506); M.maska.metalness = de.maska === 'chrom' ? 1 : 0; M.maska.roughness = de.maska === 'chrom' ? .12 : .3; M.maska.emissive.set(sv.mas === 2 && on ? sv.c : 0x000000); M.maska.emissiveIntensity = .22;
      T.spz.forEach(m => m.visible = de.spz !== ''); if (de.spz && klicT.s !== de.spz) { klicT.s = de.spz; spz(de.spz); }
      api.vnitrek(); S3.zmena(3); },
    /* motor a interiér se dočtou až po startu a nahradí jednoduchý vnitřek z modelu */
    async pripoj(url) { const Sk = await nactiKabinu(url), Mk = materialy(), k = postavKabinu(Sk, Mk); osvetli(Mk, 0); kast.add(k.kab); for (const c in k.dvere) casti[c].v.add(k.dvere[c]); vyb.mot.add(k.mot); casti.kap.v.add(k.kap); k.kap.visible = casti.kap.t > 0; T.interier.visible = false; api.kab = k; api.Mk = Mk; api.kabS = Sk; api.vnitrek(); S3.zmena(3); return k; },
    vnitrek() { if (api.Mk && api.S) barviVnitrek(api.Mk, api.S); }, otevreno: () => Object.values(casti).some(c => c.t > 0 || c.cil), lampicka(u) { if (api.Mk) { osvetli(api.Mk, u); S3.zmena(2); } },
    /* otevírání: co = klíč části, jak = 0 zavřít, 1 otevřít, 2 nahoru */
    otevri(co, jak) { const c = casti[co]; if (!c || c.cil === jak) return false; if (jak) c.zp = jak; c.cil = jak; return true; },
    krok(dt) { let hyb = 0; for (const k in casti) { const c = casti[k], t = c.cil ? 1 : 0; if (c.t !== t) { c.t = t > c.t ? Math.min(1, c.t + dt / .75) : Math.max(0, c.t - dt / .6); const e = c.t * c.t * (3 - 2 * c.t), [, osa, u] = CASTI[k]; c.g.rotation.set(0, 0, 0); if (c.zp === 2 && osa === 'y') { c.g.rotation.z = e * 58 * D; c.g.rotation.x = e * (k === 'lp' || k === 'lz' ? -1 : 1) * -7 * D; } else c.g.rotation[osa] = u * D * e; hyb = 1; } } if (hyb) { rub.visible = Object.values(casti).some(c => c.t > 0); vyb.mot.visible = casti.kap.t > 0; if (api.kab?.kap) { const t = casti.kap.t; api.kab.kap.visible = t > 0; api.kab.vzpera?.(t, t * t * (3 - 2 * t)); } vyb.kuf.visible = casti.pat.t > 0; S3.zmena(1); } if (neon.s > 0 && neon.r !== 'stale') { cas += dt; kresliNeon(); S3.zmena(1); } if (api.S?.lak.ef) { M.lak.userData.u.uTik.value += dt; S3.zmena(1); } if (api.S?.kola.d === 'spinner' && api.toceni > .01) { api.toceni *= Math.exp(-dt * .35); kola.forEach(o => o.sp.rotation.z += api.toceni * dt); S3.zmena(1); } },
  };
  const nc = new THREE.Color(); function kresliNeon() { let s = neon.s / 100; nc.set(neon.c); if (neon.r === 'hudba') s *= .12 + 1.1 * api.uder(); else if (neon.r === 'bezici') s *= .45 + .55 * Math.max(0, Math.sin(cas * 8)); if (neon.r === 'pulz') s *= .25 + .75 * (.5 + .5 * Math.sin(cas * 2.6)); if (neon.r === 'duha') nc.setHSL(cas * .09 % 1, 1, .5); S3.neon(nc, s * .95); M.trubice.color.copy(nc).multiplyScalar(5 * s); const kr = !!neon.k && neon.s > 0; if (kola[0].kr.visible !== kr) kola.forEach(o => o.kr.visible = kr); M.krouz.color.copy(nc).multiplyScalar(4.5 * s); }
  return api;
}
