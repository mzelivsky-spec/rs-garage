/* Potisky a displeje pro motor a interiér: rozložení atlasů (1024 × 1024) sdílí stavba modelu i aplikace. [x, y, šířka, výška, displej?] */
export const REG = {
  /* displeje */ otac: [0, 0, 320, 320, 1], rych: [320, 0, 320, 320, 1], maxi: [640, 0, 200, 320, 1], navi: [0, 330, 800, 452, 1], klima: [0, 790, 400, 100, 1], cas: [850, 0, 170, 60, 1],
  /* potisk palubky */ rs: [0, 0, 320, 160], rsm: [330, 0, 160, 80], rad: [500, 0, 128, 128], tl1: [0, 170, 512, 64], tl2: [0, 240, 512, 64], volL: [0, 310, 200, 128], volP: [210, 310, 200, 128], okna: [420, 310, 160, 96], svet: [590, 310, 128, 128], octavia: [0, 450, 400, 64], start: [420, 420, 96, 96], repro: [640, 0, 256, 256], ped: [900, 0, 120, 160], pat: [730, 270, 128, 64], vyst: [870, 270, 120, 80],
  /* motor */ tdi: [0, 530, 512, 160], dvajka: [520, 530, 200, 80], olej: [730, 530, 96, 96], chlad: [840, 530, 96, 96], voda: [840, 630, 96, 96], bat: [520, 620, 200, 100], ac: [0, 700, 260, 120], vyk: [270, 700, 200, 120], brz: [730, 630, 96, 96], poj: [480, 730, 200, 110], vin: [0, 830, 300, 90], nafta: [690, 730, 140, 70], mrka: [840, 730, 170, 60], var: [320, 850, 400, 104], troj: [740, 850, 96, 84], filtr: [0, 930, 330, 66], minmax: [860, 850, 128, 64],
};
/* vzpěra kapoty: p = čep na předku, k = úchyt v kapotě (souřadnice zavřené kapoty), z = závěs kapoty, u = otevření ve stupních */
export const TYC = { p: [-1.957, .815, .468], k: [-1.62, .9, .575], z: [-1.09, .965], u: -46 };
export const uchyt = t => { const a = TYC.u * Math.PI / 180 * t, x = TYC.k[0] - TYC.z[0], y = TYC.k[1] - TYC.z[1], c = Math.cos(a), s = Math.sin(a); return [TYC.z[0] + x * c - y * s, TYC.z[1] + x * s + y * c, TYC.k[2]]; };
