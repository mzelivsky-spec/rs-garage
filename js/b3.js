/* RS GARAGE – 3D (ES modul). Načítá se až ve chvíli, kdy je potřeba:
   partViewer = rozložený pohled na díl vyříznutý z modelu vozu, carViewer = celý vůz.
   three.js se bere přes importmap v index.html. */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);
const ACCENT = 0xff5500;

/* studiové prostředí: softboxy a pásová světla, aby se černý lak a chrom měly v čem odrážet */
function envScene(room) {
  const sc = new THREE.Scene();
  sc.background = new THREE.Color(0x0b0b0c);
  sc.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.MeshBasicMaterial({ color: room, side: THREE.BackSide })));
  const L = (w, h, c, p) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); sc.add(m); };
  L(10, 6, new THREE.Color(6, 6, 6.2), [0, 9, 1]);
  L(1.4, 9, new THREE.Color(5, 5, 5.3), [-8, 2, 3]);
  L(1.4, 9, new THREE.Color(4.2, 4.4, 5), [8, 2, -2]);
  L(12, 1, new THREE.Color(2.3, 2.3, 2.5), [0, 1, -9]);
  L(6, 3, new THREE.Color(1.2, 1.25, 1.4), [0, 3, 9]);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshBasicMaterial({ color: 0x242322 }));
  fl.rotation.x = -Math.PI / 2; fl.position.y = -3; sc.add(fl);
  return sc;
}
function makeRenderer(keep, room = 0x161617) {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: !!keep });
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.1;
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  r.setClearColor(0x000000, 0);
  const pm = new THREE.PMREMGenerator(r); const env = pm.fromScene(envScene(room), .02, .1, 50).texture; pm.dispose();
  return { r, env };
}
function studio(sc, env, shadowSpan) {
  sc.environment = env; sc.environmentIntensity = 1.2;
  const k = new THREE.DirectionalLight(0xffffff, 1.5); k.position.set(3, 6, 5); k.castShadow = true;
  k.shadow.mapSize.set(1024, 1024); const s = shadowSpan || 6;
  Object.assign(k.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: .5, far: 30 }); k.shadow.radius = 4; sc.add(k);
  const w = new THREE.DirectionalLight(0xffc28a, 1.3); w.position.set(-6, 3, -5); sc.add(w);
  const c = new THREE.DirectionalLight(0xa9c8ff, 1.1); c.position.set(6, 2, -6); sc.add(c);
  sc.add(new THREE.HemisphereLight(0xe6e9ff, 0x141312, .3));
  return k;
}
function frame(cam, obj, dir, pad) {
  const b = new THREE.Box3().setFromObject(obj), c = b.getCenter(V3()), s = b.getBoundingSphere(new THREE.Sphere()).radius;
  const d = s / Math.sin(cam.fov * Math.PI / 360) * pad;
  cam.position.copy(c).add(dir.clone().normalize().multiplyScalar(d)); cam.lookAt(c);
  cam.near = d / 50; cam.far = d * 10; cam.updateProjectionMatrix(); return c;
}
function disposeTree(o) {
  o.traverse(x => { if (x.geometry) x.geometry.dispose(); if (x.material) (Array.isArray(x.material) ? x.material : [x.material]).forEach(m => { for (const k in m) if (m[k] && m[k].isTexture) m[k].dispose(); m.dispose(); }); });
}

/* díl z modelu → skupiny podle materiálu, každá s názvem, směrem rozložení a kotvou popisku */
async function loadPart(url) {
  const root = (await loader.loadAsync(url)).scene.children[0];
  const g = new THREE.Group(), parts = [];
  root.updateWorldMatrix(true, true);
  const all = new THREE.Box3().setFromObject(root), size = all.getSize(V3()).length(), mid = all.getCenter(V3());
  root.children.slice().forEach(ch => {
    const grp = new THREE.Group();
    ch.traverse(o => {
      if (!o.isMesh) return;
      const geo = o.geometry; if (!geo.attributes.normal) geo.computeVertexNormals();
      const m = o.material.clone(); m.flatShading = false;
      if (m.transmission > 0) { m.transmission = 0; m.transparent = true; m.opacity = Math.min(m.opacity, .45); m.depthWrite = false; }
      m.side = THREE.DoubleSide;
      if (/Kotouc/i.test(m.name)) { m.color.setHex(0xb4b7bd); m.metalness = .85; m.roughness = .38; }
      const mesh = new THREE.Mesh(geo, m); mesh.castShadow = mesh.receiveShadow = !m.transparent;
      o.updateWorldMatrix(true, false); mesh.applyMatrix4(o.matrixWorld); grp.add(mesh);
    });
    const c = new THREE.Box3().setFromObject(grp).getCenter(V3());
    let d = c.clone().sub(mid); if (d.length() < size * .04) d.set(0, 1, 0);
    d.normalize().multiplyScalar(size * .26);
    parts.push({ n: (ch.userData && ch.userData.label) || ch.name, g: grp, ex: d, pin: c, mats: grp.children.map(x => x.material).filter(x => x.emissive) });
    g.add(grp);
  });
  return { g, parts, size };
}
/* díl bez modelu z vozu: poskládá se z tvarů v b3dily.js */
async function loadProc(id) {
  const B = await import('./b3dily.js'), g = new THREE.Group(), parts = [];
  B.stavba(id).forEach(p => {
    g.add(p.g); const mats = []; p.g.traverse(o => { if (o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (m.emissive) mats.push(m); }); });
    parts.push({ n: p.n || '', c: p.c, g: p.g, base: p.g.position.clone(), ex: V3(...p.ex), pin: V3(...p.pin), lokalni: true, mats });
  });
  return { g, parts, size: new THREE.Box3().setFromObject(g).getSize(V3()).length() };
}
const nacti = src => src.url ? loadPart(src.url) : loadProc(src.dil);
const explode = (m, t) => m.parts.forEach(p => { p.g.position.copy(p.ex).multiplyScalar(t); if (p.base) p.g.position.add(p.base); });
const kotva = (p, v) => { v.copy(p.pin).add(p.g.position); if (p.base) v.sub(p.base); return v; };

let PV = null; // sdílený renderer pro detail dílu

/* Rozložený pohled na díl. host = prázdný element s rozměrem; vrací ovladač. */
/* Schéma: stejný model jako technický výkres – bílé plochy, černé hrany, vybraná část oranžově */
let SV = null;
const SCH_CARA = 0x1b1c1f, SCH_VYBER = 0xe8590c;
function naSchema(m) {
  m.parts.forEach(p => {
    const fill = new THREE.MeshBasicMaterial({ color: 0xffffff, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    const line = new THREE.LineBasicMaterial({ color: SCH_CARA });
    const meshe = []; p.g.traverse(o => { if (o.isMesh) meshe.push(o); });
    meshe.forEach(o => { o.material = fill; o.castShadow = o.receiveShadow = false; const e = new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry, 26), line); o.add(e); });
    p.sch = { fill, line }; p.mats = [];
  });
}
/* Přiřazení čísel do pozic: nejmenší součet délek vodicích čar (Hungarian). Takové přiřazení se nikdy nekříží –
   kdyby se dvě čáry křížily, prohozením by byly kratší. cena[i][j], n ≤ m → pro každý řádek index sloupce */
function prirad(cena, n, m) {
  const u = new Float64Array(n + 1), q = new Float64Array(m + 1), p = new Int32Array(m + 1), way = new Int32Array(m + 1);
  for (let i = 1; i <= n; i++) {
    p[0] = i; let j0 = 0; const minv = new Float64Array(m + 1).fill(Infinity), used = new Uint8Array(m + 1);
    do {
      used[j0] = 1; const i0 = p[j0]; let d = Infinity, j1 = 0;
      for (let j = 1; j <= m; j++) if (!used[j]) { const cu = cena[i0 - 1][j - 1] - u[i0] - q[j]; if (cu < minv[j]) { minv[j] = cu; way[j] = j0; } if (minv[j] < d) { d = minv[j]; j1 = j; } }
      for (let j = 0; j <= m; j++) if (used[j]) { u[p[j]] += d; q[j] -= d; } else minv[j] -= d;
      j0 = j1;
    } while (p[j0] !== 0);
    do { const j1 = way[j0]; p[j0] = p[j1]; j0 = j1; } while (j0);
  }
  const res = new Int32Array(n).fill(-1); for (let j = 1; j <= m; j++) if (p[j]) res[p[j] - 1] = j - 1; return res;
}
export async function partViewer(host, src, opts = {}) {
  const S = !!opts.schema;
  if (S) { if (!SV) { const r = new THREE.WebGLRenderer({ antialias: true, alpha: true }); r.setClearColor(0xffffff, 0); SV = { r }; } }
  else if (!PV) PV = makeRenderer(false, 0x6a6a70);
  const { r, env } = S ? SV : PV;
  const m = await nacti(typeof src === 'string' ? { url: src } : src);
  const cislovane = m.parts.filter(p => p.n);
  const sc = new THREE.Scene();
  if (S) naSchema(m); else studio(sc, env, m.size);
  sc.add(m.g); explode(m, 1);
  if (!S) {
    const bb = new THREE.Box3().setFromObject(m.g);
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: .45 }));
    sh.rotation.x = -Math.PI / 2; sh.position.y = bb.min.y - m.size * .02; sh.receiveShadow = true; sc.add(sh);
  }
  const cam = new THREE.PerspectiveCamera(S ? 20 : 30, 1, .1, 200);
  const ctr = frame(cam, m.g, S ? V3(1.5, 1, 1.7) : V3(1.3, .75, 1.9), opts.okraj || .93);
  if (!S) explode(m, 0);
  host.textContent = ''; const cv = r.domElement; cv.className = 'x3c'; host.appendChild(cv);
  const lead = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); lead.setAttribute('class', 'x3lead'); lead.setAttribute('aria-hidden', 'true'); host.appendChild(lead);
  const pins = document.createElement('div'); pins.className = 'x3pins'; host.appendChild(pins);
  const ctl = new OrbitControls(cam, cv);
  Object.assign(ctl, { enableDamping: true, dampingFactor: .1, enablePan: false, rotateSpeed: .8 });
  ctl.target.copy(ctr); const dist = cam.position.distanceTo(ctr); ctl.minDistance = dist * .4; ctl.maxDistance = dist * 1.8;
  let sel = -1, target = 1, cur = S ? 1 : 0, dirty = 3, raf = 0, dead = false;
  /* čísla: ve schématu vždy po obvodu (jako ETKA), ve 3D jen tečky – číslo ukáže vybraný díl, „Čísla“ zapne všechna po obvodu */
  let vse = S || !!opts.cisla;
  cislovane.forEach((p, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'x3pin'; b.textContent = p.c || i + 1;
    b.setAttribute('aria-label', (p.c || i + 1) + '. ' + p.n); b.addEventListener('click', () => api.highlight(sel === i ? -1 : i, true)); pins.appendChild(b); p.el = b;
  });
  const polomer = w => w < 420 && host.closest('.mnoho') ? 13 : 15;
  /* záběr: bez čísel jako dřív (posun kvůli vložce v rohu); s čísly po obvodu se model zmenší a vycentruje mezi sloupce čísel */
  /* pozice pro čísla: sloupec vlevo (xl) a vpravo (xr), mimo tlačítka. Když se nevejdou, nejdřív se zhustí,
     až pak přibude ke každé straně druhý sloupec (vnitřní, blíž k modelu). */
  const pozice = (w, h, R, ob, xl, xr, n) => {
    const sl = (x0, smer, krok) => { const x = Math.max(R + 3, Math.min(w - R - 3, x0)), s = [];
      for (let y = R + 3; y <= h - R - 3; y += krok) if (!ob.some(q => x + R > q.l - 3 && x - R < q.r + 3 && y + R > q.t - 3 && y - R < q.b + 3)) s.push({ x, y, smer });
      return { x, s }; };
    for (const krok of [R * 2 + 4, R * 2 + 2, R * 2 + 1]) { const L = sl(xl, -1, krok), P = sl(xr, 1, krok); if (L.s.length + P.s.length >= n) return { s: [...L.s, ...P.s], dvoji: false }; }
    const krok = R * 2 + 4, L = sl(xl, -1, krok), P = sl(xr, 1, krok);
    return { s: [...L.s, ...P.s, ...sl(L.x + krok, -1, krok).s, ...sl(P.x - krok, 1, krok).s], dvoji: true };
  };
  let ramec = null, prepocet = true, zb = null, zc = null;   // záběr: cíl a aktuální stav {z: zoom, x, y: posun obrazu v px}
  const v = V3(), naZaber = () => { const w = host.clientWidth, h = host.clientHeight; cam.zoom = zc.z; cam.setViewOffset(w, h, zc.x, zc.y, w, h); cam.updateProjectionMatrix(); };
  const zaber = () => {
    const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
    ramec = null; zb = { z: 1, x: opts.posun ? w * opts.posun[0] : 0, y: opts.posun ? h * opts.posun[1] : 0 };
    if (vse) {
      cam.zoom = 1; cam.clearViewOffset(); cam.updateProjectionMatrix();
      m.g.updateMatrixWorld(true); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      m.g.traverse(o => { if (!o.isMesh || !o.geometry.attributes.position) return; let k = o; while (k) { if (!k.visible) return; k = k.parent; }
        const pa = o.geometry.attributes.position, st = Math.max(1, Math.ceil(pa.count / 1500));
        for (let i = 0; i < pa.count; i += st) { v.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld).project(cam); if (v.z > 1) continue;
          const px = (v.x * .5 + .5) * w, py = (-v.y * .5 + .5) * h; if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py; } });
      if (x1 > x0 && y1 > y0) {
        const R = polomer(w), ob = opts.prekazky ? opts.prekazky() : [], bok = R * 2 + 30 + (pozice(w, h, R, ob, R + 3, w - R - 3, cislovane.length).dvoji ? R * 2 + 4 : 0);
        const top = Math.max(R, ...ob.filter(o => o.b < h * .35).map(o => o.b + 8)), dol = Math.min(h - R, ...ob.filter(o => o.t > h * .65).map(o => o.t - 8));
        const s = Math.min((w - 2 * bok) / (x1 - x0), (dol - top) / (y1 - y0), 1.3);
        const tx = w / 2, ty = (top + dol) / 2, cx = w / 2 + ((x0 + x1) / 2 - w / 2) * s, cy = h / 2 + ((y0 + y1) / 2 - h / 2) * s;
        zb = { z: s, x: cx - tx, y: cy - ty }; ramec = { l: tx - (x1 - x0) * s / 2, r: tx + (x1 - x0) * s / 2 };
      }
    }
    if (!zc) zc = { ...zb }; naZaber();
  };
  const size = () => { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.setSize(w, h, false); cam.aspect = w / h;
    cam.updateProjectionMatrix(); prepocet = true; dirty = 2; };
  const ro = new ResizeObserver(size); ro.observe(host); size();
  ctl.addEventListener('change', () => { dirty = 2; }); ctl.addEventListener('start', () => opts.onTouch && opts.onTouch());
  const loop = () => {
    if (dead) return; raf = requestAnimationFrame(loop);
    if (Math.abs(target - cur) > .001) { cur += (target - cur) * .12; explode(m, cur); dirty = 2; }
    if (ctl.update()) dirty = 1; if (dirty <= 0) return; dirty--;
    { const klid = Math.abs(target - cur) <= .001; if (prepocet && (!vse || !zc || klid)) { if (!vse || klid) prepocet = false; zaber(); } }
    if (zb && zc && (zb.z !== zc.z || zb.x !== zc.x || zb.y !== zc.y)) {   // plynulý přechod záběru (zapnutí čísel, otočení telefonu)
      const k = .2; let hotovo = true;
      for (const q of ['z', 'x', 'y']) { zc[q] += (zb[q] - zc[q]) * k; if (Math.abs(zb[q] - zc[q]) < (q === 'z' ? .002 : .5)) zc[q] = zb[q]; else hotovo = false; }
      naZaber(); if (!hotovo) dirty = 2;
    }
    r.render(sc, cam);
    const w = host.clientWidth, h = host.clientHeight, ob = opts.prekazky ? opts.prekazky() : [], R = polomer(w);
    const pts = cislovane.map(p => { kotva(p, v).project(cam); return { p, ax: (v.x * .5 + .5) * w, ay: (-v.y * .5 + .5) * h, vis: v.z <= 1, on: p.el.classList.contains('on') }; });
    const vid = pts.filter(o => o.vis);
    if (vse) {
      /* po obvodu (jako ETKA): sloupec vlevo a vpravo od modelu, mimo tlačítka; když se nevejdou, přibude druhý blíž k modelu.
         Čísla se do pozic rozdělí tak, aby byl součet čar co nejkratší – pak se žádné dvě nekříží. */
      const gap = R + 26;
      let minX = Math.min(...vid.map(o => o.ax)), maxX = Math.max(...vid.map(o => o.ax));
      if (ramec) { minX = Math.min(minX, ramec.l); maxX = Math.max(maxX, ramec.r); }
      let poz = pozice(w, h, R, ob, minX - gap, maxX + gap, vid.length);
      if (poz.dvoji) poz = pozice(w, h, R, ob, minX - gap - R * 2 - 4, maxX + gap + R * 2 + 4, vid.length);
      const sloty = poz.s;
      const n = Math.min(vid.length, sloty.length), kdo = vid.slice(0, n);
      const cena = kdo.map(o => sloty.map(s => Math.hypot(o.ax - (s.x - s.smer * (R + 10)), o.ay - s.y)));
      const res = n ? prirad(cena, n, sloty.length) : [];
      kdo.forEach((o, k) => { const s = sloty[res[k]]; if (s) { o.x = s.x; o.y = s.y; o.smer = s.smer; } });
      vid.slice(n).forEach(o => { o.x = o.ax; o.y = Math.max(R + 3, o.ay - 34); o.smer = 0; });
    } else {
      /* tečky: číslo jen u vybraného dílu, nad ním */
      const placed = [];
      vid.filter(o => o.on).sort((a, b) => a.ay - b.ay).forEach(o => {
        let x = o.ax, y = o.ay - 34;
        for (let k = 0; k < 8; k++) { const hit = placed.find(q => Math.abs(q.x - x) < R * 2 + 4 && Math.abs(q.y - y) < R * 2 + 4); if (!hit) break; x = hit.x + (o.ax >= hit.x ? 1 : -1) * (R * 2 + 6); }
        o.x = Math.max(R + 3, Math.min(w - R - 3, x)); o.y = Math.max(R + 3, Math.min(h - R - 3, y)); placed.push(o);
      });
    }
    let svg = '';
    pts.forEach(o => {
      const el = o.p.el, tec = !vse && !o.on; el.hidden = !o.vis; el.classList.toggle('tecka', tec);
      if (!o.vis) return;
      if (tec) { el.style.transform = `translate(${(o.ax - 15).toFixed(1)}px,${(o.ay - 15).toFixed(1)}px)`; return; }
      el.style.transform = `translate(${(o.x - 15).toFixed(1)}px,${(o.y - 15).toFixed(1)}px)`;
      const ex = o.x - o.smer * (R + 10), za = o.smer && (o.ax - ex) * o.smer > 0, dl = Math.hypot(o.ax - o.x, o.ay - o.y) || 1;
      const body = o.smer && !za ? `${o.ax.toFixed(1)},${o.ay.toFixed(1)} ${ex.toFixed(1)},${o.y.toFixed(1)} ${(o.x - o.smer * R).toFixed(1)},${o.y.toFixed(1)}`
        : `${o.ax.toFixed(1)},${o.ay.toFixed(1)} ${(o.x + (o.ax - o.x) / dl * R).toFixed(1)},${(o.y + (o.ay - o.y) / dl * R).toFixed(1)}`;;
      svg += `<polyline points="${body}"${o.on ? ' class="on"' : ''}/><circle cx="${o.ax.toFixed(1)}" cy="${o.ay.toFixed(1)}" r="2.5"${o.on ? ' class="on"' : ''}/>`;
    });
    lead.setAttribute('viewBox', `0 0 ${w} ${h}`); lead.innerHTML = svg;
  };
  const api = {
    names: cislovane.map(p => p.n),
    cisla: cislovane.map((p, i) => String(p.c || i + 1)),
    highlight(i, fromPin) {   /* i = index části, -1 = nic, pole = víc částí naráz (celá sada) */
      sel = i; const mn = new Set(Array.isArray(i) ? i : i >= 0 ? [i] : []);
      if (S) m.parts.forEach(p => { const on = [...mn].some(k => cislovane[k] === p); p.sch.line.color.setHex(on ? SCH_VYBER : SCH_CARA); p.sch.fill.color.setHex(on ? 0xffe8d6 : 0xffffff); });
      cislovane.forEach((p, k) => { const on = mn.has(k); p.el.classList.toggle('on', on);
        p.mats.forEach(mm => { if (mm.userData.e0 === undefined) { mm.userData.e0 = mm.emissive.getHex(); mm.userData.ei = mm.emissiveIntensity; } mm.emissive.setHex(on ? ACCENT : mm.userData.e0); mm.emissiveIntensity = on ? .5 : mm.userData.ei; }); });
      dirty = 2; if (fromPin && opts.onSelect && !Array.isArray(sel)) opts.onSelect(sel);
    },
    setExplode(on) { target = on ? 1 : 0; prepocet = true; },
    setCisla(on) { vse = S || !!on; prepocet = true; dirty = 2; },
    dispose() { dead = true; cancelAnimationFrame(raf); ro.disconnect(); ctl.dispose(); disposeTree(m.g); if (cv.parentNode === host) host.removeChild(cv); lead.remove(); pins.remove(); }
  };
  loop();
  return api;
}

/* Náhled dílu (jen pro nástroj tools/nahledy – v appce se náhledy berou z hotových obrázků). */
let TV = null;
export async function thumb(url, w, h) {
  if (!TV) TV = makeRenderer(true, 0x6a6a70);
  const { r, env } = TV; r.setPixelRatio(1); r.setSize(w, h, false);
  const m = await loadPart(url); const sc = new THREE.Scene(); studio(sc, env, m.size); sc.add(m.g); explode(m, .1);
  const bb = new THREE.Box3().setFromObject(m.g);
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: .5 })); sh.rotation.x = -Math.PI / 2; sh.position.y = bb.min.y - m.size * .015; sh.receiveShadow = true; sc.add(sh);
  const cam = new THREE.PerspectiveCamera(26, w / h, .1, 100); frame(cam, m.g, V3(1.1, .7, 1.6), .86);
  r.render(sc, cam); const url2 = r.domElement.toDataURL('image/png'); disposeTree(m.g); return url2;
}

/* Produktová fotka dílu na bílém pozadí pro karty v Garáži (vykresluje se jen offline nástrojem tools/karty.py).
   o.ex = míra rozložení, o.skryt(p) = část vynechat, o.dir = směr pohledu, o.plni = jak moc má díl vyplnit záběr */
let PR = null;
export async function produkt(src, w, h, o = {}) {
  if (!PR) {
    const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = .92; r.outputColorSpace = THREE.SRGBColorSpace;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.VSMShadowMap;
    const { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js');
    const pm = new THREE.PMREMGenerator(r); const env = pm.fromScene(new RoomEnvironment(), .03).texture; pm.dispose();
    PR = { r, env };
  }
  const { r, env } = PR; r.setPixelRatio(1); r.setSize(w, h, false);
  const m = await nacti(typeof src === 'string' ? { url: src } : src);
  m.parts.forEach(p => { if (o.skryt && o.skryt(p)) p.g.visible = false; });
  /* sklo na bílém pozadí: tónované, aby nesplývalo */
  m.g.traverse(q => { if (q.isMesh) (Array.isArray(q.material) ? q.material : [q.material]).forEach(t => { if (t.transparent && t.opacity < .9 && t.color && t.color.getHSL({}).s < .25) { t.color.set(0x55606c); t.opacity = .62; t.roughness = .05; t.metalness = .2; } }); });
  explode(m, o.ex || 0);
  const sc = new THREE.Scene(); sc.environment = env; sc.environmentIntensity = o.env || .85;
  const [c, x] = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 512; return [c, c.getContext('2d')]; })();
  const gr = x.createRadialGradient(256, 210, 30, 256, 256, 380); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.6, '#f3f4f6'); gr.addColorStop(1, '#dfe2e6');
  x.fillStyle = gr; x.fillRect(0, 0, 512, 512); const bg = new THREE.CanvasTexture(c); bg.colorSpace = THREE.SRGBColorSpace; sc.background = bg;
  sc.add(m.g);
  const bb = new THREE.Box3(); m.parts.forEach(p => { if (p.g.visible) bb.expandByObject(p.g); });
  const ctr = bb.getCenter(V3()), sz = bb.getSize(V3()).length();
  const k = new THREE.DirectionalLight(0xffffff, 2.6); k.position.copy(ctr).add(V3(sz * .35, sz * 1.2, sz * .5)); k.target.position.copy(ctr); sc.add(k, k.target);
  k.castShadow = true; k.shadow.mapSize.set(2048, 2048); k.shadow.radius = 12; k.shadow.blurSamples = 20; k.shadow.bias = -.0005;
  Object.assign(k.shadow.camera, { left: -sz, right: sz, top: sz, bottom: -sz, near: .01, far: sz * 4 });
  const f = new THREE.DirectionalLight(0xffffff, .7); f.position.copy(ctr).add(V3(-sz, sz * .4, sz * .8)); sc.add(f);
  const rim = new THREE.DirectionalLight(0xffffff, 1.1); rim.position.copy(ctr).add(V3(sz * .2, sz * .6, -sz * 1.2)); sc.add(rim);
  m.g.traverse(q => { if (q.isMesh) { q.castShadow = true; q.receiveShadow = true; } });
  const zem = new THREE.Mesh(new THREE.PlaneGeometry(sz * 12, sz * 12), new THREE.ShadowMaterial({ opacity: o.stin ?? .3 }));
  zem.rotation.x = -Math.PI / 2; zem.position.y = bb.min.y - sz * .002; zem.receiveShadow = true; sc.add(zem);
  /* kamera: vzdálenost a střed se doladí tak, aby díl vyplnil záběr (podle průmětu rohů obálky) */
  const cam = new THREE.PerspectiveCamera(o.fov || 22, w / h, sz * .01, sz * 50), dir = (o.dir ? V3(...o.dir) : V3(1.25, .62, 1.7)).normalize();
  const rohy = []; m.g.updateMatrixWorld(true);
  m.g.traverse(q => { if (!q.isMesh || !q.geometry.attributes.position) return; let v = q; while (v) { if (!v.visible) return; v = v.parent; }
    const pa = q.geometry.attributes.position, krok = Math.max(1, Math.floor(pa.count / 300));
    for (let i = 0; i < pa.count; i += krok) rohy.push(V3(pa.getX(i), pa.getY(i), pa.getZ(i)).applyMatrix4(q.matrixWorld)); });
  let d = sz * 2.2, cil = ctr.clone(); const plni = o.plni || .86;
  for (let it = 0; it < 8; it++) {
    cam.position.copy(cil).addScaledVector(dir, d); cam.lookAt(cil); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; rohy.forEach(p => { const q = p.clone().project(cam); x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); });
    const s = Math.max((x1 - x0) / 2 / plni, (y1 - y0) / 2 / (plni * .92)); d *= s;
    const sx = (x0 + x1) / 2, sy = (y0 + y1) / 2 + (o.posun || .04);
    const right = V3().setFromMatrixColumn(cam.matrixWorld, 0), up = V3().setFromMatrixColumn(cam.matrixWorld, 1);
    const half = Math.tan(cam.fov * Math.PI / 360) * d; cil.addScaledVector(right, sx * half * cam.aspect).addScaledVector(up, sy * half);
  }
  cam.position.copy(cil).addScaledVector(dir, d); cam.lookAt(cil);
  r.render(sc, cam); const url = r.domElement.toDataURL('image/png'); disposeTree(m.g); bg.dispose(); return url;
}

/* Celý vůz. Uzly s extras open_axis/open_angle (kapota, dveře, 5. dveře) jdou otevírat. */
export async function carViewer(host, url, opts = {}) {
  const { r, env } = makeRenderer(false);
  host.textContent = ''; host.appendChild(r.domElement);
  const sc = new THREE.Scene(); sc.environment = env; sc.environmentIntensity = 1.15;
  const key = new THREE.DirectionalLight(0xffffff, 1.5); key.position.set(4, 7, 5); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 }); key.shadow.radius = 4; sc.add(key);
  const rim = new THREE.DirectionalLight(0xffd2ad, .55); rim.position.set(-6, 2.5, -5); sc.add(rim);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(4.4, 64), new THREE.ShadowMaterial({ opacity: .5 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; sc.add(floor);
  const ring = new THREE.Mesh(new THREE.RingGeometry(3.06, 3.1, 128), new THREE.MeshBasicMaterial({ color: ACCENT, transparent: true, opacity: .55 })); ring.rotation.x = -Math.PI / 2; ring.position.y = .002; sc.add(ring);
  const cam = new THREE.PerspectiveCamera(32, 1, .05, 100);
  const ctl = new OrbitControls(cam, r.domElement);
  Object.assign(ctl, { enableDamping: true, autoRotate: true, autoRotateSpeed: .7, maxPolarAngle: Math.PI * .49, minDistance: 2.2, maxDistance: 20, enablePan: false });
  const gl = await loader.loadAsync(url, ev => { if (ev.total && opts.onProgress) opts.onProgress(Math.round(ev.loaded / ev.total * 100)); });
  const car = gl.scene; car.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  const bb = new THREE.Box3().setFromObject(car); car.position.y -= bb.min.y; car.position.x -= (bb.min.x + bb.max.x) / 2; car.position.z -= (bb.min.z + bb.max.z) / 2; sc.add(car);
  /* otevírací díly: osa je zapsaná v souřadnicích Blenderu (Z nahoru) → three (Y nahoru) */
  const AX = { X: V3(1, 0, 0), Y: V3(0, 0, -1), Z: V3(0, 1, 0) }, open = {}, movers = [];
  car.updateWorldMatrix(true, true);
  car.traverse(o => { const u = o.userData; if (u && u.open_axis && AX[u.open_axis]) movers.push(o); });
  movers.forEach(o => { const u = o.userData;
    const k = /Kapota/i.test(o.name) ? 'kapota' : /PataDvere/i.test(o.name) ? 'kufr' : /Dvere/i.test(o.name) ? 'dvere' : null; if (!k) return;
    const piv = new THREE.Group(); if (u.pivot) piv.position.set(...u.pivot); else piv.position.copy(car.worldToLocal(o.getWorldPosition(V3())));
    car.add(piv); piv.updateWorldMatrix(true, false); piv.attach(o);
    (open[k] = open[k] || { t: 0, to: 0, nodes: [] }).nodes.push({ o: piv, q0: piv.quaternion.clone(), ax: AX[u.open_axis], ang: THREE.MathUtils.degToRad(u.open_angle) }); });
  const size = () => { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; r.setPixelRatio(Math.min(2, devicePixelRatio || 1)); r.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 48 : 32; cam.updateProjectionMatrix(); };
  const ro = new ResizeObserver(size); ro.observe(host); size();
  /* výchozí pohled: zepředu zleva, tak daleko, aby se vůz vešel i na výšku mobilu */
  const home = () => { const d = Math.max(6.6, 2.55 / (Math.tan(cam.fov * Math.PI / 360) * cam.aspect)); cam.position.copy(V3(-4.6, 1.9, -4.4).normalize().multiplyScalar(d)); ctl.target.set(0, .65, 0); ctl.update(); };
  home();
  let run = false, raf = 0; const q = new THREE.Quaternion();
  const tick = () => {
    for (const k in open) { const g = open[k]; if (Math.abs(g.to - g.t) < .001) continue; g.t += (g.to - g.t) * .09;
      g.nodes.forEach(n => n.o.quaternion.copy(n.q0).multiply(q.setFromAxisAngle(n.ax, n.ang * g.t))); }
    ctl.update(); r.render(sc, cam); };
  const loop = () => { if (!run) return; raf = requestAnimationFrame(loop); tick(); };
  return {
    parts: Object.keys(open),
    start() { if (run) return; run = true; size(); loop(); }, stop() { run = false; cancelAnimationFrame(raf); },
    home, auto(on) { ctl.autoRotate = on; },
    toggle(k) { const g = open[k]; if (!g) return false; g.to = g.to ? 0 : 1; return !!g.to; },
    frameOnce: tick, cam, ctl,
    dispose() { run = false; cancelAnimationFrame(raf); ro.disconnect(); ctl.dispose(); disposeTree(car); r.dispose(); r.domElement.remove(); }
  };
}
