// 그리핀의 머리: 하늘에서는 바람이 화살을 밀어낸다. 얼려서 떨어뜨리거나, 내려왔을 때 쏜다.
import { GUST } from './griffin/rig.js';
const DOWN = ['stun', 'tired', 'gust', 'touch', 'dead'];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const HP = 820, STAG = 130, FLY = 4.6;

export function makeGriffinBoss(D, world) {
  const C = D.C, b = { max: HP, name: '폭풍 그리핀', long: 4, get open() { return DOWN.includes(b.state); }, get bar() { return b.state === 'stun' ? 1 - b.t / b.long : b.stag / STAG; }, hp: HP, stag: 0, state: 'sleep', t: 0, weak: 1, dir: 1, last: '', n: 0, count: 0 };
  let told = -9, clock = 0, spd = 0, tick = 0, lock = 0, tx = 0, tz = 0, far = 0, gone = 0, hitDone = false, cryT = 0;
  const P = () => world.player.pos, dist = () => Math.hypot(P().x - C.x, P().z - C.z), face = () => Math.atan2(P().x - C.x, P().z - C.z), rage = () => b.hp < HP * 0.5;
  const go = (s, o = {}) => { b.state = s; b.t = 0; b.weak = 1; hitDone = false; Object.assign(b, o); world.line(0); world.cone(0); };
  const cry = l => { cryT = l; }, how = () => world.has('unicorn') ? `${world.ride('unicorn')} 타고 얼려요` : '내려왔을 때 쏴요';
  const turnTo = (a, r, dt) => { const d = wrap(a - C.yaw), m = clamp(d, -r * dt, r * dt); C.yaw = wrap(C.yaw + m); C.roll += (clamp(-m / dt * 0.3 * C.air, -0.55, 0.55) - C.roll) * Math.min(1, dt * 5); return Math.abs(d); };
  const move = (v, dt) => { spd += (v - spd) * Math.min(1, dt * 3); C.x += Math.sin(C.yaw) * spd * dt; C.z += Math.cos(C.yaw) * spd * dt; };
  const height = (h, dt, k = 1.8) => { C.h += (h - C.h) * (1 - Math.exp(-dt * k)); };
  function next() {
    const L = ['blade', 'dive', 'land'], w = L.map(s => (s === b.last ? 0.25 : 1) * (s === 'land' && b.count < 1 ? 0 : 1)); let r = Math.random() * w.reduce((a, v) => a + v), s = 0; while ((r -= w[s]) > 0) s++; b.last = L[s]; b.count++;
    if (L[s] === 'blade') go('blade', { n: 0 }); else if (L[s] === 'dive') go('aim', { n: 1 });
    else { let best = null, m = -9; for (let i = 0; i < 24; i++) { const a = Math.random() * 6.28, r = 7.5 + Math.random() * 2.5, x = P().x + Math.sin(a) * r, z = P().z + Math.cos(a) * r; if (Math.hypot(x, z) > world.R - 5 || world.pillars.some(p => Math.hypot(p.x - x, p.z - z) < 4.6)) continue; const q = -Math.hypot(x - C.x, z - C.z); if (!best || q > m) { m = q; best = [x, z]; } } [tx, tz] = best ?? [0, 0]; go('land'); }
  }
  b.start = () => { D.set({ size: 1.35 }); told = -9; clock = 0; b.hp = HP; b.stag = 0; b.mad = false; b.last = ''; b.count = 0; spd = 0; Object.assign(C, { x: 0, z: 9, yaw: Math.PI, h: 0, air: 0, g: -1, stun: 0, bow: 0, strike: 0, roll: 0, pitch: 0, glide: 0 }); go('intro'); };
  b.freeze = () => { if (['sleep', 'dead', 'intro', 'stun'].includes(b.state)) return; b.stag = 0; go('stun', { weak: 1.5, long: 7 }); C.g = -1; world.fx('ice'); world.say('날개가 얼어서 떨어져요! 지금 쏴요!', 'good'); };
  b.bind = () => { if (['dead', 'sleep', 'intro', 'stun'].includes(b.state)) return; if (C.h > 1.5) { world.say('하늘에 있어서 안 닿아요', 'warn'); return; } go('stun', { weak: 1.5, long: 4.5 }); C.g = -1; world.fx('root'); world.say('뿌리로 묶었어요!', 'good'); };
  b.damage = (d, head, ram) => { // 맞은 만큼 비틀거림이 쌓이고, 가득 차면 떨어진다
    if (['sleep', 'dead', 'intro'].includes(b.state)) return 0; if (!b.open && !ram) { d *= 0.3; if (clock - told > 7) { told = clock; world.say(`바람이 화살을 밀어내요! ${how()}`, 'warn', 3); } } d = Math.max(1, Math.round(d * b.weak)); b.hp = Math.max(0, b.hp - d); if (!b.mad && b.hp < HP * 0.5) { b.mad = true; world.say('그리핀이 화났어요! 더 빨라져요', 'warn'); } if (b.hp === 0) { go('dead'); C.g = -1; world.fx('dead'); return d; }
    if (b.state !== 'stun') { b.stag += d * (head ? 2.4 : 2); if (b.stag > STAG && b.state !== 'gust') { b.stag = 0; fall(); } } return d; };
  const fall = (long = 5) => { go('stun', { weak: 1.5, long }); C.g = -1; world.fx('crash'); world.say('그리핀이 떨어졌어요! 지금 쏴요!', 'good'); };
  b.step = dt => {
    b.t += dt; clock += dt; const t = b.t, r = rage(); cryT = Math.max(0, cryT - dt); C.cry += ((cryT > 0 ? 1 : 0) - C.cry) * Math.min(1, dt * 12); C.look = P();  C.flap = 1; const fade = (k, v, s = 4) => { C[k] += (v - C[k]) * Math.min(1, dt * s); };
    if (b.state !== 'stun' && b.state !== 'dead') fade('stun', 0, 4); if (b.state !== 'swoop') { fade('strike', 0); fade('pitch', 0); }
    const up = () => { C.air = Math.min(1, C.air + dt / 1.2); height(C.air > 0.12 ? FLY : 0, dt, 1.6); };
    switch (b.state) {
      case 'intro': if (t > 0.5 && t - dt <= 0.5) cry(1.1); if (t > 1.8) up(); if (t > 3) go('circle'); break;
      case 'circle': { up(); fade('glide', Math.sin(t * 1.6) > 0.3 ? 1 : 0, 3); const a = Math.atan2(C.x, C.z), R = 12.5, q = a + b.dir * 0.75, cx = Math.sin(q) * R, cz = Math.cos(q) * R; turnTo(Math.atan2(cx - C.x, cz - C.z), 2.1, dt); move(r ? 8 : 7, dt); if (t > (r ? 2.8 : 3.6) && C.air === 1) { b.dir = Math.random() < 0.5 ? -b.dir : b.dir; next(); } break; }
      case 'blade': { up(); C.glide = 0; C.flap = 1.5; turnTo(face(), 3.4, dt); move(dist() < 7 ? -2 : 0.6, dt); const N = r ? 4 : 3, gap = r ? 0.8 : 0.95; if (t > 0.15 && t - dt <= 0.15) { cry(0.7); world.say('바람 칼날! 옆으로 달려요', 'warn'); } if (b.n < N && t > 1.0 + b.n * gap) { b.n++; const lead = 0.2 + Math.random() * 0.5, d = dist() / 14; world.blade(C.x, C.h + 1.2, C.z, Math.atan2(P().x + world.player.vel.x * d * lead - C.x, P().z + world.player.vel.z * d * lead - C.z)); } if (t > 1.3 + N * gap) go('circle'); break; }
      case 'aim': { up(); C.glide = 0; C.flap = 1.7; const T = r ? 1.9 : 2.3; if (t > 0.05 && t - dt <= 0.05) { cry(0.8); world.say('내리꽂아요! 옆으로 피해요', 'warn'); } if (t < T - 0.8) { const d = 0.4 + dist() / 20 * 0.9, x = P().x + world.player.vel.x * d, z = P().z + world.player.vel.z * d, l = Math.max(1, Math.hypot(x, z) / (world.R - 1)); lock = Math.atan2(x / l - C.x, z / l - C.z); far = clamp(dist() + 9, 12, 26); } turnTo(lock, 5, dt); move(-0.8, dt); world.line(ss(0, 0.3, t), C.x, C.z, lock, far, t > T - 0.8, 3.4); if (t > T) { C.yaw = lock; gone = 0; spd = 12; const n = b.n; go('swoop', { n }); world.fx('dive'); } break; }
      case 'swoop': { move(19, dt); gone += spd * dt; const q = clamp(gone / far, 0, 1), low = Math.sin(Math.PI * Math.min(1, q * 1.15)) ** 0.7; C.h = FLY + (0.75 - FLY) * (q < 0.87 ? low : ss(1, 0.87, q) * low); C.strike += ((q > 0.12 && q < 0.8 ? 1 : 0) - C.strike) * Math.min(1, dt * 9); C.pitch = 0.42 * Math.cos(q * Math.PI) * (q < 0.9 ? 1 : 0.4); C.glide = 1; C.roll *= 0.9;
        if (!hitDone && C.h < 2.4 && dist() < 1.9) { hitDone = true; world.hurt(9); }
        const p = world.pillars.find(p => Math.hypot(p.x - C.x, p.z - C.z) < p.r + 1.1); if (p && C.h < 4) { const d = Math.hypot(C.x - p.x, C.z - p.z) || 1; C.x = p.x + (C.x - p.x) / d * (p.r + 2); C.z = p.z + (C.z - p.z) / d * (p.r + 2); C.pitch = 0; fall(4.5); world.say('기둥에 부딪혔어요! 지금 쏴요!', 'good'); break; }
        if (q >= 1 || Math.hypot(C.x, C.z) > world.R - 1.5) { b.n > 1 ? go('turn', { n: b.n - 1 }) : go('circle'); } break; }
      case 'turn': { const n = b.n; up(); turnTo(face(), 3.6, dt); move(6, dt); if (t > 0.9) go('aim', { n }); break; }
      case 'land': { const dx = tx - C.x, dz = tz - C.z, d = Math.hypot(dx, dz); C.glide = d > 4 ? 0.6 : 0; if (d > 1.2 && t < 5) { turnTo(Math.atan2(dx, dz), 4, dt); move(Math.min(8, d * 1.8), dt); height(1.2 + Math.min(3.2, d * 0.5), dt, 2.4); } else { b.state = 'touch'; b.t = 0; } break; }
      case 'touch': spd *= 0.86; move(0, dt); turnTo(face(), 4, dt); C.air = Math.max(0, C.air - dt / 0.8); height(0, dt, 6); if (C.air === 0) { C.h = 0; world.fx('land'); go('gust'); C.g = 0; cry(1.2); world.say('돌풍! 뒤로 돌거나 기둥 뒤로 숨어요', 'warn'); lock = C.yaw; tick = 0; } break;
      case 'gust': { spd = 0; C.g += dt; C.roll *= 0.9; if (C.g < 0.7) turnTo(face(), 2, dt); else if (C.g < 2.6) turnTo(face(), r ? 0.6 : 0.4, dt); C.roll = 0; world.cone(C.g < 2.8 ? ss(0, 0.4, C.g) : 0, C.x, C.z, C.yaw, C.g > 0.8); if (C.g > 0.75 && C.g - dt <= 0.75) world.fx('gust');
        if (C.g > 0.9 && C.g < 2.75) { const a = Math.abs(wrap(face() - C.yaw)), d = dist(); if (a < 0.5 && d < 14 && !world.covered(C.x, C.z)) { world.push(Math.sin(C.yaw) * 4.5 * dt, Math.cos(C.yaw) * 4.5 * dt); tick -= dt; if (tick <= 0) { tick = 1; world.hurt(5); } } } if (C.g > GUST) { C.g = -1; go('tired', { weak: 1.4 }); world.say('지쳤어요! 지금 쏴요!', 'good'); } break; }
      case 'tired': C.air = 0; C.h = 0; C.look = t < 1.6 ? null : P(); fade('stun', t < 2 ? 0.35 : 0, 3); if (t > (r ? 4 : 5)) { cry(0.4); go('circle'); } break;
      case 'stun': spd = 0; C.air = Math.max(0, C.air - dt / 0.35); C.h = Math.max(0, C.h - dt * (3 + t * 16)); fade('stun', 1, 6); C.glide = 0; C.roll *= 0.92; if (t > b.long) { cry(0.5); go('circle'); } break;
      case 'dead': spd = 0; world.line(0); world.cone(0); C.glide = 0; C.roll *= 0.92; C.strike = 0; C.air = Math.max(0, C.air - dt / 0.6); C.h = Math.max(0, C.h - dt * (2 + t * 9)); if (t < 1.8) fade('stun', 1, 5); else { fade('stun', 0, 2.2); turnTo(face(), 1.8, dt); C.roll = 0; fade('bow', t > 3 ? 1 : 0, 2.5); } break;
    }
    const d = Math.hypot(C.x, C.z), M = world.R - 1.2; if (d > M) { C.x *= M / d; C.z *= M / d; }
    if (C.h < 1.5 && !['swoop'].includes(b.state)) for (const p of world.pillars) { const x = C.x - p.x, z = C.z - p.z, l = Math.hypot(x, z) || 1, m = p.r + 2.1; if (l < m) { C.x = p.x + x / l * m; C.z = p.z + z / l * m; } }
  };
  return b;
}
