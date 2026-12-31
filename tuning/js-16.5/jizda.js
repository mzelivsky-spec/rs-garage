/* Fyzika jízdy: bez vykreslování, aby šla zkoušet i mimo prohlížeč.
   Směr h se měří od osy X k ose Z, kladné zatáčení = doprava. Rychlosti v m/s.
   Zatáčení (od 13.1) je arkádové, inspirované chováním NFS Underground 2: volant říká, jak moc má auto uhnout, gumy určují, kolik nejvýš unesou,
   a natočení karoserie proti směru jízdy je zvlášť řízená veličina. Auto se proto samo neutrhne ani neroztočí; bokem jde jen ruční brzdou nebo plynem se zadním pohonem. */
import { bahno } from './trat-teren.js';
const { sin, cos, abs, min, max, hypot, atan, atan2, sign, PI, exp, sqrt, tan } = Math;
const mez = (v, a, b) => v < a ? a : v > b ? b : v, uhel = a => a - 2 * PI * Math.round(a / (2 * PI));

/* ---- svět: na co se dá narazit ---- */
const MEKKE = new Set([3, 4, 6, 9, 10, 20]);
export function svet(m) {
  const B = 40, mr = new Map(), kl = (i, j) => i * 4096 + j, vloz = o => { const R = o.r ?? hypot(o.w, o.d) / 2, k = []; for (let i = Math.floor((o.x - R - 2) / B); i <= Math.floor((o.x + R + 2) / B); i++) for (let j = Math.floor((o.z - R - 2) / B); j <= Math.floor((o.z + R + 2) / B); j++) { const q = kl(i, j); let a = mr.get(q); if (!a) mr.set(q, a = []); a.push(o); k.push(a); } o._k = k; o.c = cos(o.a || 0); o.s = sin(o.a || 0); return o; };
  const n = { x: 0, z: 0, p: 0, o: null }, W = m.W, okr = 36;
  const api = { m, vloz, vyjmi(o) { for (const a of o._k || []) { const i = a.indexOf(o); if (i >= 0) a.splice(i, 1); } o._k = null; },
    /* nejhlubší průnik kruhu s překážkou: normála ven a hloubka */
    kruh(x, z, r, yr) { n.p = 0; n.o = null; const a = mr.get(kl(Math.floor(x / B), Math.floor(z / B))); if (a) for (const o of a) { const dx = x - o.x, dz = z - o.z; if (o.r) { const l = hypot(dx, dz), p = r + o.r - l; if (p > n.p) { n.p = p; n.x = dx / (l || 1); n.z = dz / (l || 1); n.o = o; } continue; }
        const u = dx * o.c - dz * o.s, v = dx * o.s + dz * o.c, hw = o.w / 2, hd = o.d / 2, cu = mez(u, -hw, hw), cv = mez(v, -hd, hd); let nu = u - cu, nv = v - cv, p; const l = hypot(nu, nv); if (l > 1e-6) { p = r - l; nu /= l; nv /= l; } else { const pu = hw - abs(u), pv = hd - abs(v); if (pu < pv) { p = r + pu; nu = sign(u) || 1; nv = 0; } else { p = r + pv; nv = sign(v) || 1; nu = 0; } } if (p > n.p) { n.p = p; n.x = nu * o.c + nv * o.s; n.z = -nu * o.s + nv * o.c; n.o = o; } }
      /* stěny domů: úsečky, ven je vpravo od směru a→b */
      let nj = 1e9, nd = 0, nx = 0, nz = 0; m.steny(x, z, (K, q) => { const ax = K[q], az = K[q + 1], ex = K[q + 2] - ax, ez = K[q + 3] - az, l2 = ex * ex + ez * ez || 1, t = mez(((x - ax) * ex + (z - az) * ez) / l2, 0, 1), dx = x - ax - ex * t, dz = z - az - ez * t, d = hypot(dx, dz); if (d > r + 1.4) return; const l = sqrt(l2), ox = ez / l, oz = -ex / l, s = dx * ox + dz * oz; if (d < nj - 1e-4 || d < nj + 1e-4 && abs(s) > abs(nd)) { nj = d; nd = s; if (s >= 0 && d > 1e-5) { nx = dx / d; nz = dz / d; } else { nx = ox; nz = oz; } } }, yr);
      if (nj < 1e8) { const p = nd >= -1e-6 ? r - nj : nj < 1.3 ? r + nj : 0; if (p > n.p) { n.p = p; n.x = nx; n.z = nz; n.o = 'dum'; } }
      for (const [d, a, b] of [[x - (W[2] - okr), -1, 0], [W[0] + okr - x, 1, 0], [z - (W[3] - okr), 0, -1], [W[1] + okr - z, 0, 1]]) if (d + r > n.p) { n.p = d + r; n.x = a; n.z = b; n.o = 'kraj'; } return n; },
    skok: () => false,
    /* výška nad zemí: skokánky */
    vyska(x, z) { for (const q of m.rampy) { if (q.vyp) continue; const dx = x - q.x, dz = z - q.z; if (abs(dx) + abs(dz) > 16) continue; const c = cos(q.a), s = sin(q.a), u = dx * c + dz * s, v = -dx * s + dz * c; if (abs(v) < q.w / 2 && u > -q.l / 2 && u < q.l / 2) { const t = u / q.l + .5; api.rampa = q; return q.h * t * t * (1.6 - .6 * t); } } return 0; },
    /* louže na terénní trati brzdí víc než hlína */ mekko: (x, z, yr) => { const p = m.povrch(x, z, yr); return p === 20 ? (bahno(x, z) === 2 ? 1.7 : .8) : MEKKE.has(p) ? 1 : 0; }, sklon: (x, z, h, yr) => { m.sklon(x, z, g2, yr); return g2[0] * cos(h) + g2[1] * sin(h); }, plocha: () => false };
  const g2 = [0, 0]; return api;
}

/* ---- vlastnosti vozu z vylepšení (každé 0–4) ---- */
export const VYL = ['motor', 'turbo', 'prevody', 'vaha', 'brzdy', 'gumy', 'podvozek', 'nitro'];
/* ladění (−5…5): rizeni klidné–ostré, zad jistý–hravý, prevody zrychlení–maximálka, tuhost měkký–tvrdý, pritlak rychlost–přilnavost; pohon 0 přední, 1 4×4, 2 zadní */
export const LAD = { rizeni: 0, zad: 0, prevody: 0, tuhost: 0, pritlak: 0, pohon: 1 };
/* co guma umí: přilnavost na suchu, na mokru a jak moc ji brzdí měkká zem (1 = sériová); pořadí podle GUMY v gumy.js */
export const JIZDA_GUM = [[1, 1, 1], [1.05, .98, 1.05], [1.12, .80, 1.25], [.97, 1.12, .95], [.95, 1, .45], [.89, .95, .22], [.94, 1.06, .55], [.93, .95, 1],
  /* nové vzorky jezdí stejně jako jejich nejbližší příbuzný: semislick = sportovní, šípový = do mokra, žebrovaná = silniční, kostky a tenký proužek = klasika, bahno, traktor a lopaty = bahenní */ [1.05, .98, 1.05], [.97, 1.12, .95], [1, 1, 1], [.93, .95, 1], [.93, .95, 1], [.89, .95, .22], [.89, .95, .22], [.89, .95, .22]];
/* přestavba a gumy z garáže se projeví i v jízdě */
export function podleVozu(st, S) { const k = S.kola, p = JIZDA_GUM[k.tg || 0], z = JIZDA_GUM[k.tz >= 0 ? k.tz : k.tg || 0], q = i => (p[i] + z[i]) / 2; st.bok *= q(0); st.trakce *= q(0); st.mok = q(1); st.brod = q(2); if (S.kit.podv === 1 || S.kit.podv === 5) { /* monster truck jezdí jako offroad */ st.brod *= .7; st.klopeni *= 1.45; st.vmax *= .92; st.mekky = 1; } if (S.kit.podv === 4) { /* pásy: všude projedou, ale nespěchají */ st.brod = .08; st.klopeni *= 1.35; st.vmax *= .58; st.trakce *= 1.08; st.bok *= .92; st.mok = 1.1; st.mekky = 1; } if (S.kit.podv === 3) { st.trakce *= 1.24; st.bok *= .84; st.vmax *= 1.04; st.klopeni *= 1.15; } if (S.kit.podv === 2) { st.pohon = 2; st.uhel *= 1.10; st.zad *= .985; } return st; }
export function vlastnosti(u = {}, l = LAD) { const st = zaklad(u), q = k => mez(+l[k] || 0, -5, 5); st.vmax *= (1 + q('prevody') * .020) * (1 - q('pritlak') * .010); st.P *= 1 - q('prevody') * .020; st.trakce *= 1 - q('tuhost') * .008 - q('prevody') * .008; st.bok *= 1 + q('tuhost') * .009; st.riz = 1 + q('rizeni') * .085; st.zad = 1 - q('zad') * .017; st.uhel = 1 + q('zad') * .05; st.prit = 1 + q('pritlak') * .17; st.klopeni = 1 - q('tuhost') * .11; st.teren = 1 + q('tuhost') * .06; st.pohon = l.pohon ?? 1; return st; }
function zaklad(u = {}) { const g = k => u[k] || 0, kw = 157 * (1 + g('motor') * .16 + g('turbo') * .17), m = 1560 * (1 - g('vaha') * .055), vmax = (222 + g('motor') * 8 + g('turbo') * 8 + g('prevody') * 6) / 3.6;
  return { kw, nm: Math.round(450 * (1 + g('motor') * .11 + g('turbo') * .19)), m, vmax, P: kw * 1000 * 1.12 / m, trakce: 6.6 + g('gumy') * .7 + g('podvozek') * .25, bok: 11.3 + g('gumy') * .85 + g('podvozek') * .55, brzdy: 11.6 + g('brzdy') * 1.5 + g('gumy') * .4, razeni: .20 - g('prevody') * .035, nitro: g('nitro') ? 2.2 + g('nitro') * .9 : 1.6, nsila: 4.6 + g('nitro') * .8, cerv: 5000 + g('motor') * 150, trida: Math.round((kw * 1.05 + (1560 - m) * .28 + (g('gumy') + g('podvozek') + g('brzdy')) * 9 + g('prevody') * 6 + g('nitro') * 8) - 60) }; }

/* ---- vůz ---- */
export function vuz(st, x = 0, z = 0, h = 0) { return { st, x, z, h, vx: 0, vz: 0, v: 0, y: 0, vy: 0, otoc: 0, kvalt: 1, ot: 900, razi: 0, drift: 0, dt_: 0, uhelS: 0, nitro: 1, nit: 0, rejd: 0, pisk: 0, naraz: 0, nx: 0, nz: 0, vzduch: 0, klop: 0, hou: 0, klopV: 0, houV: 0, trava: 0, rucni: false, plny: 0, prevrat: 0, voda: 0, prokl: 0, zdroj: null, kola: 0, ax: 0, ay: 0, sm: 0, tur: 0, prok: 0, smP: 0, smZ: 0, dr: 0, padV: 0, aL: 0, bv: 0, drT: 0 }; }
const POM = [0, .2, .34, .5, .67, .84, 1.03], ROZ = 2.68, PR = 1.24, ZA = 1.44, G = 9.81;
export function krokVozu(c, i, dt, W, o = {}) {
  c.naraz = 0; c.dopad = 0; c.prerad = 0; const n = max(1, Math.ceil(dt / .0072)); if (W.m.uroven && (c.hx === undefined || abs(c.x - c.hx) + abs(c.z - c.hz) > 30)) { W.m.uroven(c); c.vs = c.vy = c.aL = c.bv = c.utr = c.prt = c.smer = c.uc = c.preh = c.dr = 0; c.konD = 9; } for (let k = 0; k < n; k++) { dilek(c, i, dt / n, W, o); svisle(c, dt / n, W); } return c; }

/* ---- výška: auto má vlastní svislou rychlost. Za hranou kopce, skokánku nebo mostu letí, po zemi ho drží pružiny ---- */
const G_LET = 14;
function svisle(c, dt, W) {
  const m = W.m, Y0 = (c.hh || 0) + c.y, h = m.H ? m.H(c.x, c.z, Y0) : 0, naZ = W.vyska(c.x, c.z), s = h + naZ, sp = abs(c.v); let vs = c.sp0 === undefined ? 0 : (s - c.sp0) / dt; c.sp0 = s;
  vs = mez(vs, -.75 * sp - 1, .75 * sp + 1); c.vs = (c.vs || 0) + (vs - (c.vs || 0)) * min(1, dt * 26);
  /* pružiny auto k zemi i přitáhnou: dřív po hrbolu zůstalo viset pár centimetrů nad silnicí a gumy držely jen napůl */
  let V = c.vy; if (c.vzduch <= 0) V = max(c.vs - max(0, Y0 - s) * 18, V - 26 * dt); else V -= G_LET * dt; let Y = Y0 + V * dt;
  if (Y <= s + .002) { if (c.vzduch > .06) { const r = c.vs - V; c.dopad = max(c.dopad, c.vzduch); c.houV -= mez(r * .16, 0, 1.6); c.rana = max(c.rana || 0, r); if (r > 9) { const k = 1 - min(.35, (r - 9) * .03); c.vx *= k; c.vz *= k; } } c.vzduch = 0; Y = s; V = max(c.vs, min(V, c.vs)); }
  else if (Y - s > .13) { if (c.vzduch <= 0) { c.vzduch = 1e-3; V = min(V, 13); } c.vzduch += dt; }
  else if (c.vzduch > 0) c.vzduch += dt;
  c.vy = V; c.hh = h; c.y = Y - h; if (abs(c.y) < 1e-4) c.y = 0; c.ya = Y; c.hx = c.x; c.hz = c.z; }

/* kolik zbude na zatáčení, když část přilnavosti spotřebuje tah nebo brzda */
const zbytek = (r, dno) => sqrt(max(dno, 1 - min(1, r * r))), blizko = (k, dt) => 1 - exp(-dt * k);
/* GRIP: o kolik víc gumy unesou proti základu z vylepšení; soupeři jezdí podle základu */
const GRIP = 1.24, REJD = .46;
function dilek(c, i, dt, W, o) {
  const st = c.st, ch = cos(c.h), sh = sin(c.h), As = o.asist ?? .6; const u = c.vx * ch + c.vz * sh, w = -c.vx * sh + c.vz * ch, sp = hypot(u, w);
  /* ---- volant: ťuknutí jen poopraví směr, držení postupně přidá. Čím rychleji, tím pomaleji přidává; povolení je vždycky svižné ---- */
  { const d = i.rejd - c.rejd, zpet = abs(i.rejd) < abs(c.rejd) || i.rejd * c.rejd < 0, r = (zpet ? 8.5 : (2.2 + 2.6 * mez(sp / 14, .3, 1) / (1 + (sp / 24) ** 2) + c.dr * 1.4) * (st.riz || 1)) * (i.analog ? 2.4 : 1); c.rejd += mez(d, -dt * r, dt * r); }
  c.tik = (c.tik || 0) + 1; if (c.tik % 5 === 0) { const mk = W.mekko ? W.mekko(c.x, c.z, c.ya) : W.m.pole(c.x, c.z) > 4; c._mk = +mk || 0; c._sk = W.sklon ? W.sklon(c.x, c.z, c.h, c.ya) : 0; } c.trava += mez((c._mk || 0) - c.trava, -dt * 5, dt * 5);
  /* ---- vzduch: kola nedrží, auto jen letí a zvolna sklápí předek ---- */
  if (c.vzduch > .05) { c.x += c.vx * dt; c.z += c.vz * dt; c.h = uhel(c.h + c.otoc * dt * .55); c.otoc *= 1 - dt * .3; c.aL *= 1 - dt * 3; c.bv = 0; c.hou += (mez(-c.vy * .014, -.10, .16) - c.hou) * dt * 2; c.klop *= 1 - dt * .6; c.pisk = 0; c.ot += ((i.plyn > .2 ? st.cerv * .98 : 1500) - c.ot) * dt * 3; c.dr *= 1 - dt * .4; stena(c, W); voda(c, W); return; }
  const drzi = 1 - .5 * mez((c.y - W.vyska(c.x, c.z) - .05) / .14, 0, 1);
  /* ---- motor a převodovka ---- */
  const auto = !o.rucne, vm = st.vmax, vp = u; c.razi = max(0, c.razi - dt); const g = c.kvalt, otC = st.cerv; let ot = max(850, abs(vp) / (vm * POM[g]) * otC); if (c.prokl > 0) ot = max(ot, 1500 + i.plyn * 2800 * c.prokl); if (g === 1 && i.plyn > .3) ot = max(ot, min(2300, 1100 + i.plyn * 1500)); ot = min(otC * 1.02, ot * (1 + .30 * c.prok));
  if (auto && c.razi <= 0) { const drz = c.dr > .4; /* v driftu kvalt nepřehazuje */ if (ot > otC * (drz ? .995 : .965) && g < 6 && vp > 0 && (!drz || abs(vp) > vm * POM[g] * .97)) { c.kvalt++; c.razi = st.razeni; c.prerad = 1; } else if (g > 1 && ot < otC * (drz ? .46 : .5) && abs(vp) < vm * POM[g - 1] * .86) { c.kvalt--; c.prerad = -1; } }
  const otM = i.zamek ? 950 + i.plyn * (otC - 1000) : ot; c.ot += (min(otM, otC * 1.03) - c.ot) * min(1, dt * (c.razi > 0 ? 9 : 14));
  /* turbo se musí roztočit */ c.tur += ((i.plyn > .25 && c.razi <= 0 ? min(1, .25 + ot / 2600) : .1) - c.tur) * min(1, dt * (i.plyn > .25 ? 4.2 : 3));
  const krout = ot / otC < .28 ? .66 + ot / otC * 1.2 : ot / otC < .8 ? 1 : 1 - (ot / otC - .8) * 1.4, vpr = max(4, abs(vp));
  c.nit = 0; if (i.nitro && c.nitro > 0 && i.plyn > .1 && vp > 3) { c.nit = 1; c.nitro = max(0, c.nitro - dt / st.nitro); }
  let tah = 0; if (vp > -.5 || i.plyn > .05) { tah = i.plyn * min(11.5, st.P / vpr) * (c.razi > 0 ? .2 : 1) * mez(krout, .35, 1.05) * (.72 + .28 * c.tur); if (o.rucne && ot > otC) tah = -2; }
  const vmN = vm * (1 + c.nit * .17 + (i.tah || 0) * .06); /* odpory: vzduch, valení, motorová brzda, měkká zem, kopec */ let odp = -st.P / vm * (abs(vp) / vmN) ** 3 * (c.nit ? 1.5 : 1) * sign(vp) * min(1, abs(vp)) - (.35 + (i.plyn < .05 ? 1.1 : 0)) * mez(vp, -1, 1) - c.trava * (st.brod ?? 1) * mez(vp, -1, 1) * (1.8 + max(0, vp - 14) * .26); if (vp > vmN) odp -= (vp - vmN) * .8; odp -= G * .55 * (c._sk || 0) * min(1, abs(vp) / 2 + i.plyn); odp += (i.tah || 0) * 2.2 + c.nit * st.nsila * .5;
  if (i.zamek) { c.vx = c.vz = 0; c.v = 0; c.otoc = 0; c.aL = c.bv = 0; c.pisk = i.plyn > .9 ? .15 : 0; pruziny(c, dt, i.plyn * 1.2, 0); return; }
  /* ---- zpátečka a rozjezd: na krok stačí geometrie ---- */
  const brz = i.brzda; if (vp < 1.2 && brz > .1 && i.plyn < .1 || vp < -.05 && sp < 6 || vp < -.05 && c.couva) { c.drift = 0; c.dr = 0; c.aL = c.bv = 0; const v = brz > .1 && i.plyn < .1 ? max(-13, vp - 6.5 * brz * dt) : min(0, vp + (9 * i.plyn + 1.2) * dt), om = v * tan(c.rejd * REJD) / ROZ; c.otoc = om; c.h = uhel(c.h + om * dt); c.vx = cos(c.h) * v; c.vz = sin(c.h) * v; c.v = v; c.uhelS = 0; c.couva = v < -.05 ? 1 : 0; pruziny(c, dt, (v - vp) / dt * .5, om * v); c.pisk = 0; c.prok = 0; posun(c, dt, W); return; } c.couva = 0;
  /* ---- přilnavost: povrch, déšť, přítlak s rychlostí ---- */
  const ruc = i.rucni ? 1 : 0, prit = min(.24, sp * sp * .000052 * (st.prit || 1)), mu = st.bok * (1 - c.trava * .40 * (st.teren || 1) * (st.brod ?? 1)) * (o.mokro && o.mokro < 1 ? min(1, o.mokro * (st.mok || 1)) : o.mokro || 1) * (1 + prit) * drzi, muB = mu * GRIP, beta = atan2(w, u), ub = abs(beta);
  /* ---- tah a brzdy: prokluz jen z místa a při utržení, brzda nikdy nezablokuje ---- */
  const [sF, sR] = POHON[st.pohon ?? 1], zr = mez(c.ax, -14, 10), Nf = mez(.535 - zr * .0165, .30, .80), kP = Nf * mu, kZ = (1 - Nf) * mu; let xF = tah * sF, xR = tah * sR; c.prok += (mez(max(xF / kP * (sF > .5 ? 1 : 0), xR / kZ) - .92, 0, 1) - c.prok) * min(1, dt * 10); xF = min(xF, kP * .98); xR = min(xR, kZ * .96);
  const bC = min(brz * st.brzdy * 1.14 * (1 - .25 * c.trava), muB * .98), axx = xF + xR - bC - ruc * min(3.8 - 1.6 * c.dr, sp * 3) + odp;
  /* ---- kolik chce volant a kolik gumy unesou. Přední pohon pod plynem trochu tlačí ven, brzda ubere, ale řídit jde vždycky ---- */
  const kr = abs(c.rejd), cit = c.rejd * (.60 + .40 * kr), kan = muB * zbytek(bC / muB * .78, .52) * (1 - i.plyn * [.07, .02, 0][st.pohon ?? 1]), geo = u * u * tan(REJD * abs(cit)) / ROZ; let aD = sign(cit) * min(geo, abs(cit) * kan);
  /* ---- drift: ruční brzda v zatáčce; se zadním pohonem i plný plyn podržený při plném rejdu (4×4 jen s malou pomocí). Pak volant řídí úhel i stopu a plyn drift drží ---- */
  const rez = tah * sR / kZ + (1 - (st.zad || 1)) * 2.2, plynem = As < .9 && i.plyn > .8 && kr > .8 && sp > 6 && sp < 34 && st.pohon !== 0 && rez > (st.pohon === 2 ? .60 + .25 * As : .55 + .60 * As); c.utr = plynem ? (c.utr || 0) + dt : c.razi > 0 && kr > .8 ? c.utr : max(0, (c.utr || 0) - dt * 4);
  /* uc = úhel, který si řidič říká, se znaménkem: + doprava, − doleva. Přechází přes nulu plynule, takže přehození je jeden kyv z jedné strany na druhou */
  c.drT = ruc ? 0 : (c.drT || 0) + dt; c.bezP = i.plyn > .12 || ruc ? 0 : (c.bezP || 0) + dt; c.preh = max(0, (c.preh || 0) - dt); if (c.dr <= .02) c.uc = mez(-beta, -.5, .5) || 0;
  const sm = abs(c.uc) > .02 && c.dr > .02 ? sign(c.uc) : c.dr > .25 && c.smer ? c.smer : sign(c.rejd) || 1, ri = c.rejd * sm, proti = c.dr > .2 && i.rejd * sm < -.5; if (c.dr > .25 && c.smer && sm !== c.smer) c.preh = .55; if (c.dr > .6) c.konD = 0; else c.konD = (c.konD ?? 9) + dt;
  /* krátce po driftu stačí plyn a rejd na druhou stranu a auto naváže */ const navaz = c.konD < .6 && As < .9 && kr > .7 && i.plyn > .5 && sp > 8 && st.pohon !== 0 && c.dr < .6 && c.rejd * (c.smer || 0) < 0;
  const vstup = sp > 6.5 && (ruc && kr > .25 || c.utr > .2 + .9 * As || navaz), zustat = c.dr > .25 && sp > 5 && c.bezP < .4 && (st.pohon !== 0 || c.drT < 1.6) && (ub > .10 || kr > .45 || c.preh > 0 || c.prt > .05); c.dr += mez((vstup || zustat ? 1 : 0) - c.dr, -dt * 3.2, dt * 7); c.smer = sm;
  if (c.dr > .02) { /* ťuknutí proti jen narovná stopu, podržení auto přehodí; puštěný volant ho pomalu srovná */ c.prt = proti ? (c.prt || 0) + dt : max(0, (c.prt || 0) - dt * 3); const kyv = max(mez((c.prt - .09) / .20, 0, 1), proti ? ruc : 0), plny = .34 + .44 * kr, navic = ruc * (.12 + .45 * mez((15 - sp) / 9, 0, 1)) + (As < .1 && ri > .9 && i.plyn > .9 ? .5 : 0);
    const cil = proti || ri < -.08 ? -sm * plny : ri > .08 ? sm * (plny + navic) : ruc ? sm * .5 : c.preh > 0 ? 0 : sm * .10, rych = proti || ri < -.08 ? .6 + 3.4 * kyv : ri > .08 ? 1.5 + ruc * 1.1 + 2.5 * min(1, c.preh * 2.4) : c.preh > 0 || c.prt > .05 ? 1.6 : .38; c.uc += mez(cil - c.uc, -dt * rych, dt * rych); }
  c.plD = (c.plD ?? 1) + (min(1, i.plyn * 1.3 + ruc) - (c.plD ?? 1)) * min(1, dt * 5);
  const uhl = (st.uhel || 1) * mez(1.22 - sp * .0125, .55, 1.08) * (.55 + .45 * c.plD); if (c.dr > 0) { const aS = min(muB * .95, sp * 1.5) * mez(.52 * mez(c.uc / .22, -1, 1) + .56 * c.rejd, -1.04, 1.04); aD += (aS - aD) * c.dr; }
  /* auto otočené napříč nebo pozpátku (po nárazu) jen klouže */ if (ub > 1.0) aD *= max(0, 1 - (ub - 1.0) * 2.5);
  c.aL += (mez(aD, -muB, muB) - c.aL) * blizko(14 - min(5, sp * .09) - 2 * c.dr, dt);
  /* ---- natočení karoserie proti směru jízdy: v gripu jen pár stupňů čumákem dovnitř, v driftu úhel podle řidiče. Pružina s tlumením, žádné škubnutí ---- */
  const bG = ZA * c.aL / max(16, u * u) - (.022 + .030 * min(1, sp / 32) + .030 * brz * min(1, sp / 20)) * c.aL / muB, bC1 = bG + (-c.uc * uhl - bG) * c.dr, om = 11.5 - 4.5 * c.dr, tl = (.95 - .15 * (1 - As) * c.dr) * 2 * om;
  c.bv = (c.bv || 0) + (uhel(bC1 - beta) * om * om - c.bv * tl) * dt; { const nej = c.dr > .3 ? 3.4 : 2.5; c.bv = mez(c.bv, -nej, nej); }
  /* ---- pohyb: rychlost podél dráhy, dráha se stáčí podle boční síly, karoserie podle dráhy a úhlu ---- */
  const scr = muB * sin(min(1.57, ub)) * (.62 - (st.pohon === 2 ? .25 : .13) * c.dr * min(1, i.plyn * 1.2) + c.dr * max(0, sp - 20) * .02); let v1 = max(0, sp + (axx * cos(beta) - scr * min(1, sp / 3)) * dt); if (u > 0 && brz > .1 && v1 < .15) v1 = 0;
  const kn = mez((u - 1.5) / 3.5, 0, 1), rG = max(0, u) * tan(REJD * cit) / ROZ, r1 = (c.aL / max(2.5, sp) - c.bv) * kn + rG * (1 - kn), b1 = kn >= 1 ? beta + c.bv * dt : (beta + c.bv * dt) * kn + atan(ZA * rG / max(.5, u)) * (1 - kn);
  /* směr dráhy se počítá přímo, aby se chyby nesčítaly */ const h1 = kn >= 1 ? uhel(c.h + beta + c.aL / sp * dt - b1) : uhel(c.h + r1 * dt); c.otoc = kn >= 1 ? uhel(h1 - c.h) / dt : r1;
  const u1 = v1 * cos(b1), w1 = v1 * sin(b1), cc = cos(h1), ss = sin(h1); c.h = h1; c.vx = u1 * cc - w1 * ss; c.vz = u1 * ss + w1 * cc; c.v = v1 * (u1 < -.2 ? -1 : 1); c.ax += (axx - c.ax) * min(1, dt * 8); c.ay += (c.aL * kn + u * rG * (1 - kn) - c.ay) * min(1, dt * 9); c.zrychl = axx;
  /* přední kola: do zatáčky, v driftu po směru jízdy */ c.kola = mez(atan(ROZ * c.otoc / max(4, u)) * (1 - c.dr) + .06 * c.rejd + (atan2(w1 + PR * c.otoc, max(3, u1)) + .14 * c.rejd) * c.dr, -.70, .70);
  /* ---- co z toho uvidí a uslyší ostatní ---- */
  const b = -atan2(w1, max(.5, u1)); c.uhelS = b; if (!c.drift && abs(b) > .19 && c.v > 7 && c.dr > .3) { c.drift = sign(b); c.dt_ = 0; } else if (c.drift) { c.dt_ += dt; if (abs(b) > .19 && sign(b) !== c.drift) { c.drift = sign(b); c.dt_ = 0; } else if (abs(b) < .11 && !(c.dr > .5 && (c.preh > 0 || c.prt > .1)) || c.v < 5) c.drift = 0; }
  const hr = abs(c.aL) / muB; c.smP += (min(1.4, max(0, hr - .90) * 3.2 + (brz > .92 ? .30 : 0) + max(0, xF / kP - .97) * 2.4 + c.dr * .25) - c.smP) * min(1, dt * 14); c.smZ += (min(1.6, max(0, hr - .93) * 3 + c.dr * min(1, .2 + ub * 2) + ruc * .8 + c.prok * 1.1) - c.smZ) * min(1, dt * 14);
  c.pisk = min(1, max(min(1, c.smP) * .75, min(1, c.smZ))) * min(1, sp / 7 + c.prok) * (c.trava > .5 ? .2 : 1);
  pruziny(c, dt, axx, c.ay); posun(c, dt, W);
}
const POHON = [[1, 0], [.36, .64], [0, 1]];
/* karoserie na pružinách: náklon a houpání dobíhá, nezastaví se naráz */
function pruziny(c, dt, ax, ay) { const tk = c.st.klopeni || 1, kc = mez(-ay * .0072 * tk, -.13, .13), hc = mez(ax * .0046 * tk, -.070, .055); c.klopV += ((kc - c.klop) * 88 - c.klopV * 9.5) * dt; c.klop += c.klopV * dt; c.houV += ((hc - c.hou) * 82 - c.houV * 8.5) * dt; c.hou = mez(c.hou + c.houV * dt, -.11, .10); }
/* zboku nebo zezadu do skokánku se nevyjede */
function posun(c, dt, W) { c.x += c.vx * dt; c.z += c.vz * dt; const z1 = W.vyska(c.x, c.z); if (z1 > c.y + .9 && c.y < .3 && W.rampa) { const q = W.rampa, a = cos(q.a), b = sin(q.a), u = (c.x - q.x) * a + (c.z - q.z) * b; c.x -= c.vx * dt; c.z -= c.vz * dt; if (u > q.l * .2) odraz(c, a, b, .12, 1, 'rampa'); else { const s = sign(-(c.x - q.x) * b + (c.z - q.z) * a) || 1; odraz(c, -b * s, a * s, .12, 1, 'rampa'); } } stena(c, W); voda(c, W); }
function voda(c, W) { if (c.vzduch <= 0 && c.tik % 6 === 0 && W.m.voda(c.x, c.z, c.ya) < -1.2) c.voda = 1; }
function stena(c, W) { for (const q of [1.35, -1.3]) { const n = W.kruh(c.x + cos(c.h) * q, c.z + sin(c.h) * q, .9, c.ya); if (n.p > 0 && c.y < 6) odraz(c, n.x, n.z, n.p, q, n.o); } }
/* náraz do pevné překážky: odsunout, srovnat podél zdi, ztratit rychlost podle úhlu */
export function odraz(c, nx, nz, p, q, kdo, pruz = .22) { c.x += nx * p; c.z += nz * p; const vn = c.vx * nx + c.vz * nz; if (vn < 0) { c.vx -= nx * vn * (1 + pruz); c.vz -= nz * vn * (1 + pruz); const tr = 1 - min(.1, -vn * .008); c.vx *= tr; c.vz *= tr; if (-vn > c.naraz) { c.naraz = -vn; c.nx = nx; c.nz = nz; c.zdroj = kdo; } /* čelo se stočí podél zdi */ const t = cos(c.h) * -nz + sin(c.h) * nx, r = mez(-vn * .012, .004, .07) * (q > 0 ? 1 : -.4); c.h += t * r * -1 * (q > 0 ? -1 : 1) * -1; c.otoc *= .6; c.aL *= .4; c.bv *= .5; if (-vn > 9) { c.drift = 0; c.dr = 0; } } }

/* srážka dvou vozů (každý jako dva kruhy); hmotnosti mA, mB; vrací sílu nárazu */
export function srazka(a, b, mA = 1, mB = 1) { if (abs(a.x - b.x) + abs(a.z - b.z) > 7.5 || abs((a.y || 0) - (b.y || 0)) > 1.3 || abs((a.ya ?? b.ya ?? 0) - (b.ya ?? a.ya ?? 0)) > 2.6) return 0; let s = 0; for (const p of [1.3, -1.3]) for (const q of [1.3, -1.3]) { const ax = a.x + cos(a.h) * p, az = a.z + sin(a.h) * p, bx = b.x + cos(b.h) * q, bz = b.z + sin(b.h) * q, dx = ax - bx, dz = az - bz, l = hypot(dx, dz), h = 1.82 - l; if (h <= 0) continue; const nx = dx / (l || 1), nz = dz / (l || 1), k = mB / (mA + mB); a.x += nx * h * k; a.z += nz * h * k; b.x -= nx * h * (1 - k); b.z -= nz * h * (1 - k); const vn = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz; if (vn < 0) { const j = -vn * 1.25; a.vx += nx * j * k; a.vz += nz * j * k; b.vx -= nx * j * (1 - k); b.vz -= nz * j * (1 - k); if (-vn > s) { s = -vn; a.nx = nx; a.nz = nz; } } } return s; }
export { uhel, mez };
