/* Motor ve zvukovém vlákně: plynulé otáčky bez smyček. */
import { Motor } from './motor.js';
registerProcessor('motor', class extends AudioWorkletProcessor {
  static get parameterDescriptors() { return [['ot', 850], ['plyn', 0], ['vrc', 0], ['uv', 0], ['zije', 1]].map(([name, defaultValue]) => ({ name, defaultValue, automationRate: 'k-rate' })); }
  constructor(o) { super(); this.m = new Motor(sampleRate, o?.processorOptions?.typ || 0); }
  process(_, out, p) { const o = out[0]; if (p.zije[0] < .5) return false; this.m.blok(o[0], p.ot[0], p.plyn[0], p.vrc[0], p.uv[0] > .5 ? 1 : 0); for (let i = 1; i < o.length; i++) o[i].set(o[0]); return true; }
});
