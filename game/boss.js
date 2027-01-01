// 나무뿔 사슴의 머리: 맴돌다가, 신호를 보여 주고, 공격하고, 지친다.
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const HP = 880, STAG = 200;

export function makeBoss(D, world) {
  const b = { hp: HP, stag: 0, state: 'sleep', t: 0, weak: 1, mad: false, long: 3, n: 0, max: HP, name: '나무뿔 사슴' }, C = D.C;
  let last = '', count = 0, side = 1, lock = 0, far = 0, gone = 0, done = false;
  const P = () => world.player.pos, dist = () => Math.hypot(P().x - D.pos.x, P().z - D.pos.z), yaw = () => D.S.yaw ?? Math.PI, face = (k = 0) => Math.atan2(P().x + world.player.vel.x * k - D.pos.x, P().z + world.player.vel.z * k - D.pos.z);
  const go = (s, o = {}) => { b.state = s; b.t = 0; b.weak = 1; done = false; world.line(0); Object.assign(b, o); };
  const steer = (a, rate, want, dash = 0) => { const d = wrap(a - yaw()); D.set({ want, dash, turn: clamp(d * 5, -rate, rate) }); return Math.abs(d); };
  const hold = () => D.set({ want: 0, dash: 0, turn: 0 });
  const next = () => { if (count >= (b.mad ? 3 : 2)) { count = 0; go('tired', { weak: 1.4 }); world.say('사슴이 지쳤어요! 지금 쏴요!', 'good'); return; } const L = b.mad ? ['charge', 'roots', 'seeds', 'leaves'] : ['charge', 'roots', 'seeds'], w = L.map(s => (s === last ? 0.2 : 1) * (s === 'charge' && dist() < 6 ? 0.3 : 1)); let r = Math.random() * w.reduce((a, v) => a + v), i = 0; while ((r -= w[i]) > 0) i++; last = L[i]; count++; go(last, { n: last === 'charge' && b.mad ? 2 : 1 }); };
  b.start = () => { Object.assign(b, { hp: HP, stag: 0, mad: false }); last = ''; count = 0; D.stop(); D.pos.set(0, 0, 11); D.set({ yaw: Math.PI, dash: 0, turn: 0 }); D.place(); Object.assign(C, { low: 0, nod: 0, stun: 0, glow: 0 }); go('intro'); };
  const fall = (long, txt) => { go('stun', { weak: 1.6, long }); D.calm(); hold(); world.fx('crash'); world.say(txt, 'good'); };
  b.damage = (d, head) => { if (['sleep', 'dead', 'intro'].includes(b.state)) return 0; d = Math.round(d * b.weak); b.hp = Math.max(0, b.hp - d); if (b.hp === 0) { go('dead'); D.calm(); hold(); world.fx('dead'); return d; } if (!b.mad && b.hp < HP * 0.4) { b.mad = true; world.fx('cry'); world.say('사슴이 화났어요! 나뭇잎 칼날을 조심해요', 'warn'); } if (b.state !== 'stun') { b.stag += d * (head ? 1.5 : 1); if (b.stag > STAG) { b.stag = 0; fall(3.6, '사슴이 비틀거려요! 지금 쏴요!'); } } return d; };
  Object.defineProperty(b, 'bar', { get: () => b.state === 'stun' ? 1 - b.t / b.long : b.stag / STAG });
  b.step = dt => {
    b.t += dt; const t = b.t, at = x => t >= x && t - dt < x, fade = (k, v, s = 5) => { C[k] += (v - C[k]) * Math.min(1, dt * s); };
    fade('stun', b.state === 'stun' || (b.state === 'dead' && t < 1.6) ? 1 : 0); fade('low', b.state === 'charge' && t < 1 ? 0.35 : b.state === 'tired' ? 0.25 : b.state === 'dead' && t > 1.6 ? 0.55 : 0); fade('nod', b.state === 'charge' || b.state === 'run' ? 0.9 : b.state === 'tired' ? 0.55 : b.state === 'dead' && t > 1.6 ? 1.15 : 0, 6); fade('glow', b.state === 'charge' ? 0.8 : b.state === 'seeds' || b.state === 'leaves' ? 0.9 : 0, 6);
    switch (b.state) {
      case 'intro': steer(face(), 1.5, 0); if (at(0.5)) { world.fx('cry'); D.stomp(1.25, () => world.fx('stomp')); } if (t > 3.4) go('prowl'); break;
      case 'prowl': { const a = Math.atan2(D.pos.x - P().x, D.pos.z - P().z) + side * 0.62, R = 10.5; let x = P().x + Math.sin(a) * R, z = P().z + Math.cos(a) * R; const l = Math.hypot(x, z), m = world.R - 4; if (l > m) { x *= m / l; z *= m / l; } for (const p of world.pillars) { const dx = x - p.x, dz = z - p.z, q = Math.hypot(dx, dz) || 1; if (q < 3) { x = p.x + dx / q * 3; z = p.z + dz / q * 3; } } steer(Math.atan2(x - D.pos.x, z - D.pos.z) + world.avoid(D), 3, 2); if (t > (b.mad ? 1.8 : 2.4)) { side = Math.random() < 0.6 ? side : -side; next(); } break; }
      case 'charge': { const T = b.mad ? 1.35 : 1.75; if (at(0.02)) { world.fx('snort'); world.say('뿔로 들이받아요! 옆으로 피해요', 'warn'); } if (t < T - 0.4) { const k = 0.35 + dist() / 19 * 0.8; lock = face(k); far = clamp(dist() + 9, 13, 28); } steer(lock, 5, Math.abs(wrap(lock - yaw())) > 0.25 ? 1 : 0); world.line(ss(0, 0.3, t), D.pos.x, D.pos.z, lock, far, t > T - 0.4, 3); if (t > T) { const n = b.n; go('run', { n }); gone = 0; D.set({ yaw: lock }); world.fx('charge'); } break; }
      case 'run': { D.set({ want: 2, dash: 1, turn: gone < far * 0.55 && Math.abs(wrap(face() - yaw())) < 0.8 ? clamp(wrap(face() - yaw()) * 3, -0.55, 0.55) : 0 }); gone += (D.S.speed ?? 0) * dt; const fx = D.pos.x + Math.sin(yaw()) * 1.4, fz = D.pos.z + Math.cos(yaw()) * 1.4; if (!done && Math.hypot(P().x - fx, P().z - fz) < 1.9) { done = true; world.hurt(14); } if (world.pillars.some(p => Math.hypot(p.x - fx, p.z - fz) < p.r + 0.85)) { fall(3, '기둥에 부딪혔어요! 지금 쏴요!'); break; } if (gone > far || t > 3 || Math.hypot(fx, fz) > world.R - 1.6) { const n = b.n; if (n > 1) go('charge', { n: n - 1 }); else go('prowl'); } break; }
      case 'roots': { if (t < 0.55) lock = face(0.45); steer(lock, 4, 0); if (at(0.02)) world.say('가시뿌리! 빨간 길에서 벗어나요', 'warn'); if (at(0.1)) D.stomp(b.mad ? 1.15 : 0.95, () => { world.line(0); world.roots(D.pos.x, D.pos.z, yaw(), 19, 10); if (b.mad) for (const s of [0.5, -0.5]) world.roots(D.pos.x, D.pos.z, yaw() + s, 16, 10); }); if (D.busy() && t < 1.75) world.line(ss(0.05, 0.3, t), D.pos.x, D.pos.z, lock, 19, t > 0.55, 3.2); if (t > 2.8) go('prowl'); break; }
      case 'seeds': { steer(face(), 2, 0); const n = b.mad ? 4 : 3, gap = 0.7; if (at(0.02)) { world.say('발밑에서 솟아요! 계속 달려요', 'warn'); world.fx('cry'); } for (let i = 0; i < n; i++) if (at(0.5 + i * gap)) world.spike(P().x + world.player.vel.x * 0.55, P().z + world.player.vel.z * 0.55, 1.25); if (t > 1.2 + n * gap) go('prowl'); break; }
      case 'leaves': { hold(); if (at(0.02)) { world.say('나뭇잎 칼날! 틈으로 빠져나가요', 'warn'); world.fx('cry'); } for (let i = 0; i < 2; i++) if (at(0.9 + i * 0.8)) world.ring(D.pos.x, D.pos.z, i * 0.31); if (t > 2.6) go('prowl'); break; }
      case 'tired': hold(); if (t > (b.mad ? 3.4 : 4.4)) go('prowl'); break;
      case 'stun': hold(); if (t > b.long) go('prowl'); break;
      case 'dead': if (t < 1.6) hold(); else steer(face(), 1.6, 0); break;
    }
  };
  return b;
}
