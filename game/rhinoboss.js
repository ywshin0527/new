// 바위 코뿔소의 머리: 갑옷이 화살을 튕긴다. 기둥에 부딪히게 하거나, 달려올 때 가시뿌리로 발을 묶으면 갑옷이 벌어진다.
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const RHP = 720;
export function makeRhinoBoss(D, world) {
  const b = { hp: RHP, max: RHP, state: 'sleep', t: 0, mad: false, long: 5, n: 0, name: '바위 코뿔소' }, C = D.C;
  let last = '', count = 0, side = 1, lock = 0, far = 0, gone = 0, done = false, told = -9, clock = 0;
  const P = () => world.player.pos, dist = () => Math.hypot(P().x - D.pos.x, P().z - D.pos.z), yaw = () => D.S.yaw ?? Math.PI, face = (k = 0) => Math.atan2(P().x + world.player.vel.x * k - D.pos.x, P().z + world.player.vel.z * k - D.pos.z);
  const go = (s, o = {}) => { b.state = s; b.t = 0; done = false; world.line(0); Object.assign(b, o); };
  const steer = (a, rate, want, dash = 0) => D.set({ want, dash, turn: clamp(wrap(a - yaw()) * 5, -rate, rate) }), hold = () => D.set({ want: 0, dash: 0, turn: 0 });
  const open = () => b.state === 'stun' || b.state === 'bound', catchable = () => b.state === 'charge' || b.state === 'run';
  Object.defineProperty(b, 'bar', { get: () => open() ? 1 - b.t / b.long : 1 }); Object.defineProperty(b, 'open', { get: open });
  const next = () => { const L = ['charge', 'charge', 'quake', 'rocks'], w = L.map(s => s === last ? 0.25 : s === 'charge' && dist() < 6 ? 0.35 : 1); if (++count % 3 === 0) { last = 'charge'; go('charge', { n: 1 }); return; } let r = Math.random() * w.reduce((a, v) => a + v), i = 0; while ((r -= w[i]) > 0) i++; last = L[i]; go(last, { n: 1 }); };
  b.start = () => { Object.assign(b, { hp: RHP, mad: false }); last = ''; count = 0; told = -9; clock = 0; D.stop(); D.pos.set(0, 0, 11); D.set({ yaw: Math.PI, dash: 0, turn: 0 }); D.place(); Object.assign(C, { low: 0, nod: 0, stun: 0, glow: 0 }); go('intro'); };
  b.bind = () => { if (['dead', 'sleep', 'intro'].includes(b.state) || open()) return; if (!catchable()) { world.say('힘으로 버텨요! 달려올 때 묶어요', 'warn'); return; } go('bound', { long: 7.5 }); D.calm(); hold(); world.fx('bound'); world.say('발이 묶였어요! 갑옷 틈을 쏴요!', 'good'); };
  b.freeze = () => { if (['dead', 'sleep', 'intro'].includes(b.state) || open()) return; go('bound', { long: 5 }); D.calm(); hold(); world.fx('ice'); world.say('꽁꽁 얼었어요! 갑옷 틈을 쏴요!', 'good'); };
  b.damage = (d, head, ram) => {
    if (['sleep', 'dead', 'intro'].includes(b.state)) return 0; const o = open(); d = Math.max(1, Math.round(d * (ram ? 1 : o ? 1.6 : 0.2)));
    if (!o && !ram && clock - told > 7) { told = clock; world.say(b.mad ? '갑옷이 튕겨내요! 달려올 때 가시뿌리로 묶어요' : '갑옷이 튕겨내요! 기둥에 부딪히게 해요', 'warn', 3); }
    b.hp = Math.max(0, b.hp - d); if (b.hp === 0) { go('dead'); D.calm(); hold(); world.fx('dead'); return d; }
    if (!b.mad && b.hp < RHP * 0.55) { b.mad = true; b.fresh = true; }
    return d; };
  b.step = dt => {
    b.t += dt; clock += dt; const t = b.t, at = x => t >= x && t - dt < x, fade = (k, v, s = 5) => { C[k] += (v - C[k]) * Math.min(1, dt * s); };
    fade('stun', open() || (b.state === 'dead' && t < 1.6) ? 1 : 0); fade('low', b.state === 'charge' ? 0.25 : b.state === 'dead' && t > 1.6 ? 0.5 : 0); fade('nod', b.state === 'charge' || b.state === 'run' ? 0.7 : b.state === 'skid' ? 0.4 : b.state === 'dead' && t > 1.6 ? 1 : 0, 6); fade('glow', b.state === 'charge' ? 0.9 : open() ? 1 : b.mad ? 0.35 : 0, 6);
    switch (b.state) {
      case 'intro': steer(face(), 1.5, 0); if (at(0.5)) D.stomp(1.2, () => world.fx('stomp')); if (t > 3.6) go('prowl'); break;
      case 'prowl': { if (b.fresh) { b.fresh = false; world.fx('stomp'); world.say('화났어요! 이제 기둥에도 안 멈춰요. 가시뿌리로 묶어요!', 'warn', 4.5); } const a = Math.atan2(D.pos.x - P().x, D.pos.z - P().z) + side * 0.5, R = 12; let x = P().x + Math.sin(a) * R, z = P().z + Math.cos(a) * R; const l = Math.hypot(x, z), m = world.R - 4.5; if (l > m) { x *= m / l; z *= m / l; } for (const p of world.pillars) { const dx = x - p.x, dz = z - p.z, q = Math.hypot(dx, dz) || 1; if (q < 3.4) { x = p.x + dx / q * 3.4; z = p.z + dz / q * 3.4; } } steer(Math.atan2(x - D.pos.x, z - D.pos.z) + world.avoid(D), 2.6, 2); if (t > (b.mad ? 2.4 : 2.8)) { side = Math.random() < 0.6 ? side : -side; next(); } break; }
      case 'charge': { const T = b.mad ? 2.5 : 2.4; if (at(0.02)) world.say(b.mad ? '또 달려와요! 지금 뿌리로 묶어요' : '돌진해요! 기둥 뒤로 가요', 'warn'); if (t < T - 0.8) { lock = face(0.3 + dist() / 17 * 0.6); far = clamp(dist() + 12, 16, 32); } steer(lock, 4, Math.abs(wrap(lock - yaw())) > 0.25 ? 1 : 0); world.line(ss(0, 0.3, t), D.pos.x, D.pos.z, lock, far, t > T - 0.8, 3.6); if (t > T) { const n = b.n; go('run', { n }); gone = 0; D.set({ yaw: lock }); world.fx('charge'); } break; }
      case 'run': {
        D.set({ want: 2, dash: 1, turn: gone < far * 0.5 && Math.abs(wrap(face() - yaw())) < 0.7 ? clamp(wrap(face() - yaw()) * 3, -0.2, 0.2) : 0 }); gone += (D.S.speed ?? 0) * dt; const fx = D.pos.x + Math.sin(yaw()) * 1.7, fz = D.pos.z + Math.cos(yaw()) * 1.7;
        if (!done && Math.hypot(P().x - fx, P().z - fz) < 1.9) { done = true; world.hurt(10); }
        const p = world.pillars.find(p => Math.hypot(p.x - fx, p.z - fz) < p.r + 1.05); if (p) { world.smash(p); if (!b.mad) { go('stun', { long: 7.5 }); hold(); world.fx('crash'); world.say('기둥에 쾅! 갑옷이 벌어졌어요. 지금 쏴요!', 'good'); break; } }
        if (gone > far || t > 3.4 || Math.hypot(fx, fz) > world.R - 1.8) { const n = b.n; if (n > 1) go('charge', { n: n - 1 }); else go('skid'); } break; }
      case 'skid': hold(); if (t > 1.1) go('prowl'); break;
      case 'quake': { if (t < 0.5) steer(face(), 3, 0); else hold(); const n = b.mad ? 2 : 1; if (at(0.02)) world.say(n > 1 ? '땅이 두 번 울려요! 물결이 올 때 빨리 달려요' : '땅을 쿵! 물결이 올 때 빨리 달려요', 'warn'); for (let i = 0; i < n; i++) if (at(0.1 + i * 1.5)) D.stomp(1.5, () => { world.fx('stomp'); world.quake(D.pos.x, D.pos.z, 7); }); if (t > 2.4 + (n - 1) * 1.5) go('prowl'); break; }
      case 'rocks': { steer(face(), 2, 0); const n = 3; if (at(0.02)) { world.say('바위가 떨어져요! 계속 달려요', 'warn'); D.stomp(1.6, () => world.fx('stomp')); } for (let i = 0; i < n; i++) if (at(0.9 + i * 0.9)) world.spike(P().x + world.player.vel.x * 0.35, P().z + world.player.vel.z * 0.35, 1.6, true); if (t > 1.9 + n * 0.9) go('prowl'); break; }
      case 'stun': case 'bound': hold(); if (t > b.long) { world.say('갑옷이 다시 닫혔어요', '', 1.6); go('prowl'); } break;
      case 'dead': if (t < 1.6) hold(); else steer(face(), 1.4, 0); break;
    }
  };
  return b;
}
