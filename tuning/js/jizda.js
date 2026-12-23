/* Fyzika jízdy: bez vykreslování, aby šla zkoušet i mimo prohlížeč.
   Směr h se měří od osy X k ose Z, kladné zatáčení = doprava. Rychlosti v m/s.
   Vůz má přední a zadní nápravu se skutečnou křivkou pneumatik, přenášením váhy a hmotou, která se musí roztočit. */
const { sin, cos, abs, min, max, hypot, atan, atan2, sign, PI, exp, sqrt, tan } = Math;
const mez = (v, a, b) => v < a ? a : v > b ? b : v, uhel = a => a - 2 * PI * Math.round(a / (2 * PI));

/* ---- svět: na co se dá narazit ---- */
const MEKKE = new Set([3, 4, 6, 9, 10]);
export function svet(m) {
  const B = 40, mr = new Map(), kl = (i, j) => i * 4096 + j, vloz = o => { const R = o.r ?? hypot(o.w, o.d) / 2, k = []; for (let i = Math.floor((o.x - R - 2) / B); i <= Math.floor((o.x + R + 2) / B); i++) for (let j = Math.floor((o.z - R - 2) / B); j <= Math.floor((o.z + R + 2) / B); j++) { const q = kl(i, j); let a = mr.get(q); if (!a) mr.set(q, a = []); a.push(o); k.push(a); } o._k = k; o.c = cos(o.a || 0); o.s = sin(o.a || 0); return o; };
  const n = { x: 0, z: 0, p: 0, o: null }, W = m.W, okr = 36;
  const api = { m, vloz, vyjmi(o) { for (const a of o._k || []) { const i = a.indexOf(o); if (i >= 0) a.splice(i, 1); } o._k = null; },
    /* nejhlubší průnik kruhu s překážkou: normála ven a hloubka */
    kruh(x, z, r) { n.p = 0; n.o = null; const a = mr.get(kl(Math.floor(x / B), Math.floor(z / B))); if (a) for (const o of a) { const dx = x - o.x, dz = z - o.z; if (o.r) { const l = hypot(dx, dz), p = r + o.r - l; if (p > n.p) { n.p = p; n.x = dx / (l || 1); n.z = dz / (l || 1); n.o = o; } continue; }
        const u = dx * o.c - dz * o.s, v = dx * o.s + dz * o.c, hw = o.w / 2, hd = o.d / 2, cu = mez(u, -hw, hw), cv = mez(v, -hd, hd); let nu = u - cu, nv = v - cv, p; const l = hypot(nu, nv); if (l > 1e-6) { p = r - l; nu /= l; nv /= l; } else { const pu = hw - abs(u), pv = hd - abs(v); if (pu < pv) { p = r + pu; nu = sign(u) || 1; nv = 0; } else { p = r + pv; nv = sign(v) || 1; nu = 0; } } if (p > n.p) { n.p = p; n.x = nu * o.c + nv * o.s; n.z = -nu * o.s + nv * o.c; n.o = o; } }
      /* stěny domů: úsečky, ven je vpravo od směru a→b */
      let nj = 1e9, nd = 0, nx = 0, nz = 0; m.steny(x, z, (K, q) => { const ax = K[q], az = K[q + 1], ex = K[q + 2] - ax, ez = K[q + 3] - az, l2 = ex * ex + ez * ez || 1, t = mez(((x - ax) * ex + (z - az) * ez) / l2, 0, 1), dx = x - ax - ex * t, dz = z - az - ez * t, d = hypot(dx, dz); if (d > r + 1.4) return; const l = sqrt(l2), ox = ez / l, oz = -ex / l, s = dx * ox + dz * oz; if (d < nj - 1e-4 || d < nj + 1e-4 && abs(s) > abs(nd)) { nj = d; nd = s; if (s >= 0 && d > 1e-5) { nx = dx / d; nz = dz / d; } else { nx = ox; nz = oz; } } });
      if (nj < 1e8) { const p = nd >= -1e-6 ? r - nj : nj < 1.3 ? r + nj : 0; if (p > n.p) { n.p = p; n.x = nx; n.z = nz; n.o = 'dum'; } }
      for (const [d, a, b] of [[x - (W[2] - okr), -1, 0], [W[0] + okr - x, 1, 0], [z - (W[3] - okr), 0, -1], [W[1] + okr - z, 0, 1]]) if (d + r > n.p) { n.p = d + r; n.x = a; n.z = b; n.o = 'kraj'; } return n; },
    skok: () => false,
    /* výška nad zemí: skokánky */
    vyska(x, z) { for (const q of m.rampy) { if (q.vyp) continue; const dx = x - q.x, dz = z - q.z; if (abs(dx) + abs(dz) > 16) continue; const c = cos(q.a), s = sin(q.a), u = dx * c + dz * s, v = -dx * s + dz * c; if (abs(v) < q.w / 2 && u > -q.l / 2 && u < q.l / 2) { const t = u / q.l + .5; api.rampa = q; return q.h * t * t * (1.6 - .6 * t); } } return 0; },
    mekko: (x, z) => MEKKE.has(m.povrch(x, z)), sklon: (x, z, h) => { m.sklon(x, z, g2); return g2[0] * cos(h) + g2[1] * sin(h); }, plocha: () => false };
  const g2 = [0, 0]; return api;
}

/* ---- vlastnosti vozu z vylepšení (každé 0–4) ---- */
export const VYL = ['motor', 'turbo', 'prevody', 'vaha', 'brzdy', 'gumy', 'podvozek', 'nitro'];
/* ladění (−5…5): rizeni klidné–ostré, zad jistý–hravý, prevody zrychlení–maximálka, tuhost měkký–tvrdý, pritlak rychlost–přilnavost */
export const LAD = { rizeni: 0, zad: 0, prevody: 0, tuhost: 0, pritlak: 0 };
export function vlastnosti(u = {}, l = LAD) { const st = zaklad(u), q = k => mez(+l[k] || 0, -5, 5); st.vmax *= (1 + q('prevody') * .020) * (1 - q('pritlak') * .010); st.P *= 1 - q('prevody') * .020; st.trakce *= 1 - q('tuhost') * .008 - q('prevody') * .008; st.bok *= 1 + q('tuhost') * .009; st.riz = 1 + q('rizeni') * .085; st.zad = 1 - q('zad') * .017; st.prit = 1 + q('pritlak') * .17; st.klopeni = 1 - q('tuhost') * .11; st.teren = 1 + q('tuhost') * .06; return st; }
function zaklad(u = {}) { const g = k => u[k] || 0, kw = 157 * (1 + g('motor') * .16 + g('turbo') * .17), m = 1560 * (1 - g('vaha') * .055), vmax = (222 + g('motor') * 8 + g('turbo') * 8 + g('prevody') * 6) / 3.6;
  return { kw, nm: Math.round(450 * (1 + g('motor') * .11 + g('turbo') * .19)), m, vmax, P: kw * 1000 * 1.28 / m, trakce: 6.6 + g('gumy') * .7 + g('podvozek') * .25, bok: 13.6 + g('gumy') * 1.05 + g('podvozek') * .85, brzdy: 14 + g('brzdy') * 2 + g('gumy') * .4, razeni: .24 - g('prevody') * .04, nitro: g('nitro') ? 2.2 + g('nitro') * .9 : 1.6, nsila: 5.2 + g('nitro') * .9, cerv: 5000 + g('motor') * 150, trida: Math.round((kw * 1.05 + (1560 - m) * .28 + (g('gumy') + g('podvozek') + g('brzdy')) * 9 + g('prevody') * 6 + g('nitro') * 8) - 60) }; }

/* ---- vůz ---- */
export function vuz(st, x = 0, z = 0, h = 0) { return { st, x, z, h, vx: 0, vz: 0, v: 0, y: 0, vy: 0, otoc: 0, kvalt: 1, ot: 900, razi: 0, drift: 0, dt_: 0, uhelS: 0, nitro: 1, nit: 0, rejd: 0, pisk: 0, naraz: 0, nx: 0, nz: 0, vzduch: 0, klop: 0, hou: 0, klopV: 0, houV: 0, trava: 0, rucni: false, plny: 0, prevrat: 0, voda: 0, prokl: 0, zdroj: null, kola: 0, ax: 0, ay: 0 }; }
const POM = [0, .2, .34, .5, .67, .84, 1.03], ROZ = 2.68, PR = 1.28, ZA = 1.40, SET = 1.75;
/* boční síla pneumatiky podle úhlu skluzu: strmý náběh, vrchol, mírný pokles */
const guma = (x, po) => { const s = sin(1.52 * atan(1.72 * x)); return abs(x) > 1 ? sign(x) * max(po, abs(s)) : s; };
export function krokVozu(c, i, dt, W, o = {}) {
  c.naraz = 0; c.dopad = 0; c.prerad = 0; const n = max(1, Math.ceil(dt / .0072)); const N = c.naraz; for (let k = 0; k < n; k++) dilek(c, i, dt / n, W, o); return c; }
function dilek(c, i, dt, W, o) {
  const st = c.st, ch = cos(c.h), sh = sin(c.h); let u = c.vx * ch + c.vz * sh, w = -c.vx * sh + c.vz * ch; const sp = hypot(u, w), naZ = W.vyska(c.x, c.z);
  /* ---- volant: přidávání zpomaluje s rychlostí, povolení je vždycky svižné ---- */
  { const d = i.rejd - c.rejd, zpet = abs(i.rejd) < abs(c.rejd) || i.rejd * c.rejd < 0, r = (zpet ? 6.4 : (5.4 - min(2.2, sp * .040)) * (st.riz || 1)) * (i.analog ? 2.6 : 1); c.rejd += mez(d, -dt * r, dt * r); }
  c.tik = (c.tik || 0) + 1; if (c.tik % 5 === 0) { const mk = W.mekko ? W.mekko(c.x, c.z) : W.m.pole(c.x, c.z) > 4; c._mk = mk ? 1 : 0; c._sk = W.sklon ? W.sklon(c.x, c.z, c.h) : 0; } c.trava += mez((c._mk || 0) - c.trava, -dt * 5, dt * 5);
  /* ---- vzduch ---- */
  if (c.y > naZ + .03) { c.vy -= 15 * dt; c.y += c.vy * dt; c.vzduch += dt; c.x += c.vx * dt; c.z += c.vz * dt; c.h = uhel(c.h + c.otoc * dt * .5); c.hou += (-c.vy * .012 - c.hou) * dt * 2; const z1 = W.vyska(c.x, c.z); if (c.y <= z1) { c.y = z1; c.dopad = max(c.dopad, c.vzduch); c.vzduch = 0; const k = c.vy; c.vy = 0; c.houV = -k * .09; } stena(c, W); return; }
  /* dosednutí do tří centimetrů nad zemí se dřív ztratilo a skok se nezapočítal */ if (c.vzduch > 0) { c.dopad = max(c.dopad, c.vzduch); c.vzduch = 0; c.houV = -min(0, c.vy) * .09; c.vy = 0; }
  /* ---- motor a převodovka ---- */
  const auto = !o.rucne, vm = st.vmax, vp = u; c.razi = max(0, c.razi - dt); const g = c.kvalt, otC = st.cerv; let ot = max(850, abs(vp) / (vm * POM[g]) * otC); if (c.prokl > 0) ot = max(ot, 1500 + i.plyn * 2800 * c.prokl); if (g === 1 && i.plyn > .3) ot = max(ot, min(2300, 1100 + i.plyn * 1500));
  if (auto && c.razi <= 0 && !c.drift) { if (ot > otC * .965 && g < 6 && vp > 0) { c.kvalt++; c.razi = st.razeni; c.prerad = 1; } else if (g > 1 && ot < otC * .5 && abs(vp) < vm * POM[g - 1] * .86) { c.kvalt--; c.prerad = -1; } } else if (auto && c.drift && g > 2 && ot < otC * .42) c.kvalt--;
  const otM = i.zamek ? 950 + i.plyn * (otC - 1000) : ot; c.ot += (min(otM, otC * 1.03) - c.ot) * min(1, dt * (c.razi > 0 ? 9 : 14));
  const krout = ot / otC < .28 ? .62 + ot / otC * 1.3 : ot / otC < .8 ? 1 : 1 - (ot / otC - .8) * 1.4; let a = 0; const vpr = max(4, vp);
  c.nit = 0; if (i.nitro && c.nitro > 0 && i.plyn > .1 && vp > 3) { c.nit = 1; c.nitro = max(0, c.nitro - dt / st.nitro); }
  if (vp > -.5 || i.plyn > .05) { a = i.plyn * min(st.trakce * (o.prokluz || 1), st.P / vpr) * (c.razi > 0 ? .25 : 1) * mez(krout, .35, 1.05); if (o.rucne && ot > otC) a = -2; } const hnac = a;
  const vmN = vm * (1 + c.nit * .17 + (i.tah || 0) * .06); a += c.nit * st.nsila * (o.prokluz || 1); a += (i.tah || 0) * 2.2; a -= st.P / vm * (abs(vp) / vmN) ** 3 * (c.nit ? 1.5 : 1) * sign(vp) * min(1, abs(vp)) + (.35 + (i.plyn < .05 ? .9 : 0)) * mez(vp, -1, 1) + c.trava * mez(vp, -1, 1) * (2.2 + max(0, vp - 14) * .30); if (vp > vmN) a -= (vp - vmN) * .8; a -= 9.81 * .55 * (c._sk || 0) * min(1, abs(vp) / 2 + i.plyn);
  if (i.zamek) { c.vx = c.vz = 0; c.v = 0; c.otoc = 0; c.pisk = i.plyn > .9 ? .15 : 0; pruziny(c, dt, i.plyn * 1.2, 0); return; }
  /* ---- zpátečka a rozjezd: na krok stačí geometrie ---- */
  const brz = i.brzda; if (vp < 1.2 && brz > .1 && i.plyn < .1 || vp < -.05) { c.drift = 0; const v = brz > .1 && i.plyn < .1 ? max(-13, vp - 6.5 * brz * dt) : min(0, vp + (9 * i.plyn + 1.2) * dt), om = v * tan(c.rejd * .56) / ROZ; c.otoc = om; c.h = uhel(c.h + om * dt); c.vx = cos(c.h) * v; c.vz = sin(c.h) * v; c.v = v; c.uhelS = 0; c.couva = v < -.05 ? 1 : 0; pruziny(c, dt, (v - vp) / dt * .5, om * v); c.pisk = 0; posun(c, dt, W, naZ); return; } c.couva = 0;
  /* ---- síly na nápravách ---- */
  const mu = st.bok * (1 - c.trava * .42 * (st.teren || 1)) * (o.mokro || 1) * (1 + min(.16 * (st.prit || 1), sp / 460 * (st.prit || 1))), beta = atan2(w, max(.5, u)), al0 = .105, vv = max(3, abs(u));
  /* plný rejd dá právě tolik, kolik gumy unesou, a poloviční opravdu polovinu: volant je tak přesný v každé rychlosti */
  const kr = abs(c.rejd), sm0 = tan(Math.asin(min(1, kr)) / 1.52) / 1.72, dMax = min(.60 * kr, atan(ROZ * mu * .98 * kr / (vv * vv)) + al0 * sm0 * (.94 + .36 * min(1, 14 / vv))), pro = mez(abs(beta) * 2.2 - .10, 0, 1); let d = sign(c.rejd) * dMax + c.rejd * pro * .20; /* kola se ve smyku sama stáčejí po směru jízdy */ d = mez(d + beta * (.10 + .62 * pro) - c.otoc * .018 * pro, -.72, .72); c.kola = d;
  const zr = mez(c.ax, -14, 9), Nf = mez(.52 - zr * .0115, .30, .74), Nr = 1 - Nf, brzd = brz * st.brzdy * (1 - .25 * c.trava), fx = max(0, hnac + c.nit * st.nsila * .5) / mu, bx = brzd / (mu * 1.12);
  const af = atan2(w + PR * c.otoc, vv) - d, ar = atan2(w - ZA * c.otoc, vv), rk = i.rucni ? .30 : 1, elF = sqrt(max(.22, 1 - min(.9, bx * .78) ** 2 - min(.45, fx * .42) ** 2)), elR = sqrt(max(.18, 1 - min(.80, bx * .36) ** 2 - min(.80, fx * (.55 + .5 * pro)) ** 2)) * rk;
  let Ff = -guma(af / al0, .90) * mu * Nf * 1.02 * elF, Fr = -guma(ar / (al0 * .92), .80) * mu * Nr * (st.zad || 1) * (1.07 + min(.16, sp * .0032)) * elR;
  /* za nízké rychlosti plynule přejít na čistou geometrii */
  const kn = mez((abs(u) - 2.2) / 4.5, 0, 1), omK = u * tan(d) / ROZ; let r1 = c.otoc + (PR * Ff * cos(d) - ZA * Fr) / SET * dt; r1 *= 1 - dt * (.9 + 2.2 * pro * (1 - abs(c.rejd))); /* příliš velký úhel vozu se brzdí, ať se neotočí */ if (abs(beta) > .72 && c.otoc * -beta > 0) r1 *= 1 - dt * 6 * (abs(beta) - .72) * 3; c.otoc = r1 * kn + omK * (1 - kn);
  /* držení smyku: volant určuje úhel, plyn ho udrží, protirejd ho srovná */ if (pro > .05 && i.plyn > .2 && c.v > 7) { const s = -sign(beta), r = c.rejd * s, bt = s * mez(.20 + .46 * r + (i.rucni ? .12 : 0), -.10, .80), ot = (Ff * cos(d) + Fr) / max(7, u) + (bt + beta) * 3.4; c.otoc += (ot - c.otoc) * min(1, dt * 5.5) * min(1, pro * 1.6) * i.plyn; }
  let ay = Ff * cos(d) + Fr, axx = a - Ff * sin(d) * (1 - .55 * pro) - (i.rucni ? 4.6 : 0) * min(1, abs(u) / 3); const brs = min(brzd, abs(u) / dt); axx -= brs * sign(u);
  /* pohyb v osách vozu */ let u1 = u + (axx + w * c.otoc) * dt, w1 = w + (ay - u * c.otoc) * dt; if (kn < 1) w1 = w1 * kn + (omK * ZA) * (1 - kn) * .6; if (u > 0 && u1 < 0 && brz > .1) u1 = 0;
  /* smyk pod plynem si drží rychlost, jinak by každý drift skončil zastavením */ if (pro > .05 && i.plyn > .3) { const s0 = hypot(u, w), s1 = hypot(u1, w1); if (s1 < s0) { const k = min(s0, s1 + (s0 - s1) * .58 * pro); u1 *= k / (s1 || 1); w1 *= k / (s1 || 1); } }
  const h1 = uhel(c.h + c.otoc * dt), cc = cos(h1), ss = sin(h1); c.h = h1; c.vx = u1 * cc - w1 * ss; c.vz = u1 * ss + w1 * cc; c.v = hypot(u1, w1) * (u1 < -.2 ? -1 : 1); c.ax += (axx - c.ax) * min(1, dt * 9); c.ay += (u * c.otoc - c.ay) * min(1, dt * 9); c.zrychl = axx;
  /* ---- co z toho uvidí a uslyší ostatní ---- */
  const b = -atan2(w1, max(.5, u1)); c.uhelS = b; if (!c.drift && abs(b) > .19 && c.v > 8) { c.drift = sign(b); c.dt_ = 0; } else if (c.drift) { c.dt_ += dt; if (abs(b) > .19 && sign(b) !== c.drift) { c.drift = sign(b); c.dt_ = 0; } else if (abs(b) < .11 || c.v < 6) c.drift = 0; }
  const sk = max(abs(af) / al0 - 1.05, abs(ar) / al0 - 1.0, 0); c.pisk = min(1, max(sk * .85, brz > .85 && sp > 12 ? .42 : 0, i.rucni && sp > 5 ? .6 : 0, fx > .5 && sp < 7 && i.plyn > .8 ? .35 : 0)) * min(1, sp / 9) * (c.trava > .5 ? .2 : 1);
  pruziny(c, dt, axx, u * c.otoc); posun(c, dt, W, naZ);
}
/* karoserie na pružinách: náklon a houpání dobíhá, nezastaví se naráz */
function pruziny(c, dt, ax, ay) { const tk = c.st.klopeni || 1, kc = mez(-ay * .0056 * tk, -.11, .11), hc = mez(ax * .0036 * tk, -.055, .045); c.klopV += ((kc - c.klop) * 120 - c.klopV * 13) * dt; c.klop += c.klopV * dt; c.houV += ((hc - c.hou) * 105 - c.houV * 11) * dt; c.hou = mez(c.hou + c.houV * dt, -.09, .09); }
function posun(c, dt, W, zem = 0) { c.x += c.vx * dt; c.z += c.vz * dt; const z1 = W.vyska(c.x, c.z); if (z1 > c.y || z1 >= c.y - .06) { if (z1 > c.y + .9 && c.y < .3 && z1 > .05 && W.rampa) { /* zboku do skokánku */ const q = W.rampa, a = cos(q.a), b = sin(q.a), u = (c.x - q.x) * a + (c.z - q.z) * b; c.x -= c.vx * dt; c.z -= c.vz * dt; if (u > q.l * .2) odraz(c, a, b, .12, 1, 'rampa'); else { const s = sign(-(c.x - q.x) * b + (c.z - q.z) * a) || 1; odraz(c, -b * s, a * s, .12, 1, 'rampa'); } } else { c.vy = min(13, (z1 - c.y) / dt); c.y = z1; } } else if (c.y - z1 > .06) { c.vy = max(c.vy, 0); c.y += .001; if (c.y - z1 < .5 && c.vy < 1) { c.y = z1; } } stena(c, W);
  /* voda */ if (c.y < .3 && c.tik % 6 === 0 && W.m.voda(c.x, c.z) < -1.2) c.voda = 1; }
function stena(c, W) { for (const q of [1.35, -1.3]) { const n = W.kruh(c.x + cos(c.h) * q, c.z + sin(c.h) * q, .9); if (n.p > 0 && c.y < 6) odraz(c, n.x, n.z, n.p, q, n.o); } }
/* náraz do pevné překážky: odsunout, srovnat podél zdi, ztratit rychlost podle úhlu */
export function odraz(c, nx, nz, p, q, kdo, pruz = .22) { c.x += nx * p; c.z += nz * p; const vn = c.vx * nx + c.vz * nz; if (vn < 0) { c.vx -= nx * vn * (1 + pruz); c.vz -= nz * vn * (1 + pruz); const tr = 1 - min(.1, -vn * .008); c.vx *= tr; c.vz *= tr; if (-vn > c.naraz) { c.naraz = -vn; c.nx = nx; c.nz = nz; c.zdroj = kdo; } /* čelo se stočí podél zdi */ const t = cos(c.h) * -nz + sin(c.h) * nx, r = mez(-vn * .012, .004, .07) * (q > 0 ? 1 : -.4); c.h += t * r * -1 * (q > 0 ? -1 : 1) * -1; c.otoc *= .6; if (-vn > 9) { c.drift = 0; } } }

/* srážka dvou vozů (každý jako dva kruhy); hmotnosti mA, mB; vrací sílu nárazu */
export function srazka(a, b, mA = 1, mB = 1) { if (abs(a.x - b.x) + abs(a.z - b.z) > 7.5 || abs((a.y || 0) - (b.y || 0)) > 1.3) return 0; let s = 0; for (const p of [1.3, -1.3]) for (const q of [1.3, -1.3]) { const ax = a.x + cos(a.h) * p, az = a.z + sin(a.h) * p, bx = b.x + cos(b.h) * q, bz = b.z + sin(b.h) * q, dx = ax - bx, dz = az - bz, l = hypot(dx, dz), h = 1.82 - l; if (h <= 0) continue; const nx = dx / (l || 1), nz = dz / (l || 1), k = mB / (mA + mB); a.x += nx * h * k; a.z += nz * h * k; b.x -= nx * h * (1 - k); b.z -= nz * h * (1 - k); const vn = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz; if (vn < 0) { const j = -vn * 1.25; a.vx += nx * j * k; a.vz += nz * j * k; b.vx -= nx * j * (1 - k); b.vz -= nz * j * (1 - k); if (-vn > s) { s = -vn; a.nx = nx; a.nz = nz; } } } return s; }
export { uhel, mez };
