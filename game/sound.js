// 소리: 파일 없이 바로 만들어 낸다
let ac, out, buf, on = true;
export function wake() { try { if (!ac) { ac = new AudioContext(); out = ac.createGain(); out.gain.value = on ? 0.5 : 0; const c = ac.createDynamicsCompressor(); out.connect(c).connect(ac.destination); buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } if (ac.state === 'suspended') ac.resume(); } catch { ac = null; } }
export function mute() { on = !on; if (out) out.gain.value = on ? 0.5 : 0; return on; }
const env = (v, a, d, t) => { const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); g.connect(out); return g; };
function noise(v, d, f0, f1, q = 1, a = 0.005, type = 'bandpass', at = 0) { if (!ac) return; const t = ac.currentTime + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(); s.buffer = buf; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + a + d); s.connect(f).connect(env(v, a, d, t)); s.start(t, Math.random()); s.stop(t + a + d + 0.05); }
function tone(v, d, f0, f1, type = 'sine', a = 0.004, at = 0) { if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + a + d); o.connect(env(v, a, d, t)); o.start(t); o.stop(t + a + d + 0.05); return o; }
export const S = {
  root: () => { noise(0.4, 0.28, 320, 80, 0.8, 0.01, 'lowpass'); tone(0.2, 0.2, 90, 45); }, step: () => noise(0.06, 0.07, 500, 200, 0.8, 0.004, 'lowpass'),
  bloom: () => [659, 784, 988, 1319].forEach((f, i) => tone(0.13, 0.4, f, f, 'triangle', 0.01, i * 0.07)),
  hoof: k => { noise(0.1 + 0.12 * k, 0.07, 240, 90, 1.2, 0.002, 'lowpass'); tone(0.12 * (0.5 + k), 0.06, 130, 60); },
  shoot: p => { tone(0.3, 0.16, 210 + 80 * p, 90, 'triangle'); noise(0.25, 0.22, 2600, 700, 0.8); },
  hit: h => { noise(0.4, 0.09, 900, 200, 1, 0.002, 'lowpass'); tone(0.35, 0.12, 190, 70); if (h) { tone(0.22, 0.25, 1320, 1310, 'triangle'); tone(0.18, 0.35, 1980, 1970, 'triangle', 0.004, 0.06); } },
  wood: () => { noise(0.16, 0.06, 700, 200, 1, 0.002, 'lowpass'); },
  
  flap: () => noise(0.14, 0.24, 260, 90, 0.7, 0.07, 'lowpass'), gust: () => noise(0.5, 1.9, 300, 1100, 0.6, 0.35), blade: () => noise(0.28, 0.4, 900, 2600, 1.6, 0.04), dive: () => noise(0.5, 0.75, 500, 2200, 0.9, 0.2),
  hurt: () => { tone(0.4, 0.22, 150, 55); noise(0.35, 0.18, 500, 120, 1, 0.002, 'lowpass'); }, crash: () => { noise(0.8, 0.6, 500, 60, 0.7, 0.003, 'lowpass'); tone(0.6, 0.4, 90, 35); }, dash: () => noise(0.25, 0.3, 700, 250, 0.8, 0.04),
  heal: () => [523, 659, 784].forEach((f, i) => tone(0.16, 0.25, f, f, 'triangle', 0.01, i * 0.08)), win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(0.2, 0.45, f, f, 'triangle', 0.01, i * 0.16)), lose: () => [392, 330, 262].forEach((f, i) => tone(0.2, 0.5, f, f * 0.98, 'triangle', 0.02, i * 0.28)),
};
Object.assign(S, { note: i => { const f = [392, 494, 587, 784][i]; tone(0.24, 0.7, f, f, 'triangle', 0.005); tone(0.08, 0.9, f * 2, f * 2, 'sine', 0.005); }, pop: () => { tone(0.3, 0.16, 300, 900, 'triangle'); noise(0.25, 0.14, 1200, 400, 0.8); } });
