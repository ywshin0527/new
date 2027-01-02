// 얼음 유니콘의 머리: 얼음 갑옷을 둘렀다. 코뿔소로 들이받거나 기둥에 부딪히게 하면 갑옷이 깨진다.
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const UHP = 680;
export function makeUnicornBoss(D, world) {
  const b = { hp: UHP, max: UHP, state: 'sleep', t: 0, long: 4, n: 0, mad: false, ice: true, name: '얼음 유니콘', bare: 0, get fan() { return b.state === 'frost'; }, get open() { return !b.ice; }, get bar() { return b.ice ? 1 : clamp(1 - b.bare / BARE, 0, 1); } }, C = D.C, BARE = 15;
  let last = '', count = 0, side = 1, lock = 0, far = 0, gone = 0, done = false, told = -9, clock = 0;
  const P = () => world.player.pos, dist = () => Math.hypot(P().x - D.pos.x, P().z - D.pos.z), yaw = () => D.S.yaw ?? Math.PI, face = (k = 0) => Math.atan2(P().x + world.player.vel.x * k - D.pos.x, P().z + world.player.vel.z * k - D.pos.z);
  const go = (s, o = {}) => { b.state = s; b.t = 0; done = false; world.line(0); Object.assign(b, o); }, steer = (a, rate, want, dash = 0) => D.set({ want, dash, turn: clamp(wrap(a - yaw()) * 5, -rate, rate) }), hold = () => D.set({ want: 0, dash: 0, turn: 0 });
  const how = () => world.has('rhino') ? `${world.ride('rhino')} 타고 들이받아요` : '기둥에 부딪히게 해요';
  const next = () => { if (!b.ice && b.bare > BARE) { go('cast'); return; } if (++count % 3 === 0) { go('rest'); return; } const L = ['charge', 'frost', 'icicles', 'nova'], w = L.map(s => (s === last ? 0.2 : 1) * (s === 'nova' && !b.mad ? 0 : 1) * (s === 'charge' && dist() < 6 ? 0.3 : 1)); let r = Math.random() * w.reduce((a, v) => a + v), i = 0; while ((r -= w[i]) > 0) i++; last = L[i]; go(last); };
  const crack = (long, txt) => { b.ice = false; b.bare = 0; go('stun', { long }); D.calm(); hold(); world.fx('ice'); world.say(txt, 'good'); };
  b.start = () => { Object.assign(b, { hp: UHP, mad: false, ice: true, bare: 0 }); last = ''; count = 0; told = -9; clock = 0; D.stop(); D.pos.set(0, 0, 11); D.set({ yaw: Math.PI, dash: 0, turn: 0 }); D.place(); Object.assign(C, { low: 0, nod: 0, stun: 0, glow: 0, ice: 1 }); go('intro'); };
  b.bind = () => { if (['dead', 'sleep', 'intro', 'stun'].includes(b.state)) return; go('stun', { long: 3.2 }); D.calm(); hold(); world.fx('root'); world.say('뿌리로 묶었어요!', 'good'); };
  b.damage = (d, head, ram) => {
    if (['sleep', 'dead', 'intro'].includes(b.state)) return 0; if (ram && b.ice) crack(5, '얼음 갑옷이 깨졌어요! 지금 쏴요!'); else if (b.ice && clock - told > 6) { told = clock; world.say(`얼음 갑옷이 단단해요! ${how()}`, 'warn', 3); }
    d = Math.max(1, Math.round(d * (ram ? 0.8 : b.ice ? 0.22 : b.state === 'stun' ? 1.4 : 1))); b.hp = Math.max(0, b.hp - d); if (b.hp === 0) { b.ice = false; go('dead'); D.calm(); hold(); world.fx('dead'); return d; }
    if (!b.mad && b.hp < UHP * 0.5) { b.mad = true; world.say('유니콘이 화났어요! 얼음 물결을 조심해요', 'warn', 3); } return d; };
  b.step = dt => {
    b.t += dt; clock += dt; if (!b.ice) b.bare += dt; const t = b.t, at = x => t >= x && t - dt < x, fade = (k, v, s = 5) => { C[k] += (v - C[k]) * Math.min(1, dt * s); };
    fade('ice', b.ice ? 1 : 0, b.ice ? 3 : 14); fade('stun', b.state === 'stun' || (b.state === 'dead' && t < 1.6) ? 1 : 0); fade('low', b.state === 'charge' ? 0.2 : b.state === 'rest' ? 0.2 : b.state === 'dead' && t > 1.6 ? 0.5 : 0); fade('nod', b.state === 'charge' || b.state === 'run' ? 0.95 : b.state === 'rest' ? 0.5 : b.state === 'dead' && t > 1.6 ? 1.1 : 0, 6); fade('glow', ['charge', 'cast', 'icicles', 'frost'].includes(b.state) ? 1.2 : b.ice ? 0.35 : 0, 6);
    switch (b.state) {
      case 'intro': steer(face(), 1.5, 0); if (at(0.5)) D.stomp(1.25, () => world.fx('nova')); if (t > 3.4) go('prowl'); break;
      case 'prowl': { const a = Math.atan2(D.pos.x - P().x, D.pos.z - P().z) + side * 0.6, R = 10.5; let x = P().x + Math.sin(a) * R, z = P().z + Math.cos(a) * R; const l = Math.hypot(x, z), m = world.R - 4.5; if (l > m) { x *= m / l; z *= m / l; } for (const p of world.pillars) { const dx = x - p.x, dz = z - p.z, q = Math.hypot(dx, dz) || 1; if (q < 3) { x = p.x + dx / q * 3; z = p.z + dz / q * 3; } } steer(Math.atan2(x - D.pos.x, z - D.pos.z) + world.avoid(D), 2.8, 2); if (t > 2.8) { side = Math.random() < 0.6 ? side : -side; next(); } break; }
      case 'charge': { const T = 2.3; if (at(0.02)) world.say('뿔로 찔러요! 옆으로 피해요', 'warn'); if (t < T - 0.85) { lock = face(0.3 + dist() / 20 * 0.6); far = clamp(dist() + 9, 13, 28); } steer(lock, 5, Math.abs(wrap(lock - yaw())) > 0.25 ? 1 : 0); world.line(ss(0, 0.3, t), D.pos.x, D.pos.z, lock, far, t > T - 0.85, 3); if (t > T) { go('run'); gone = 0; D.set({ yaw: lock }); world.fx('charge'); } break; }
      case 'run': { D.set({ want: 2, dash: 1, turn: 0 }); gone += (D.S.speed ?? 0) * dt; const fx = D.pos.x + Math.sin(yaw()) * 1.4, fz = D.pos.z + Math.cos(yaw()) * 1.4; if (!done && Math.hypot(P().x - fx, P().z - fz) < 1.6) { done = true; world.hurt(8, 'ice'); } if (world.pillars.some(p => Math.hypot(p.x - fx, p.z - fz) < p.r + 0.85)) { crack(4.5, '기둥에 부딪혀 갑옷이 깨졌어요!'); break; } if (gone > far || t > 3 || Math.hypot(fx, fz) > world.R - 1.6) go('rest'); break; }
      case 'frost': { if (t < 0.8) lock = face(0.35); steer(lock, 4, 0); if (at(0.02)) world.say('얼음 가시 세 줄! 틈으로 피해요', 'warn'); if (at(0.1)) D.stomp(0.78, () => { world.line(0); world.fx('stomp'); for (const s of [0, 0.5, -0.5]) world.roots(D.pos.x, D.pos.z, lock + s, s ? 16 : 19, 7, 'ice'); }); if (D.busy() && t < 2.2) world.line(ss(0.05, 0.3, t), D.pos.x, D.pos.z, lock, 19, t > 0.8, 2.8); if (t > 3.2) go('prowl'); break; }
      case 'icicles': { steer(face(), 2, 0); const n = b.mad ? 4 : 3; if (at(0.02)) world.say('고드름이 떨어져요! 계속 달려요', 'warn'); for (let i = 0; i < n; i++) if (at(0.6 + i * 0.85)) world.spike(P().x + world.player.vel.x * 0.3, P().z + world.player.vel.z * 0.3, 1.5, 'ice'); if (t > 1.5 + n * 0.85) go('prowl'); break; }
      case 'nova': if (t < 0.5) steer(face(), 3, 0); else hold(); if (at(0.02)) world.say('얼음 물결! 물결이 올 때 빨리 달려요', 'warn'); if (at(0.1)) D.stomp(1.3, () => { world.fx('nova'); world.quake(D.pos.x, D.pos.z, 7, 'ice'); }); if (t > 2.8) go('prowl'); break;
      case 'rest': hold(); if (at(0.05)) world.say(b.ice ? `숨을 골라요! ${how()}` : '숨을 골라요! 지금 쏴요', 'good', 2.6); if (t > 4.2) go('prowl'); break;
      case 'cast': steer(face(), 2, 0); if (at(0.05)) { world.say('다시 얼음 갑옷을 둘러요!', 'warn'); D.stomp(0.9, () => { b.ice = true; world.fx('nova'); }); } if (t > 2.8) go('prowl'); break;
      case 'stun': hold(); if (t > b.long) go('prowl'); break;
      case 'dead': if (t < 1.6) hold(); else steer(face(), 1.6, 0); break;
    }
  };
  return b;
}
