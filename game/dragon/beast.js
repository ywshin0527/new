// 드래곤: 마지막 상대이면서, 마지막에는 사람을 태우고 나는 펫. 몸은 rig.js의 큰 용을 함께 쓴다.
import * as THREE from 'three/webgpu';
import { uniform, vec3 } from 'three/tsl';
import { NECK, TAIL } from './body.js';
import { U } from './look.js';
import { Fire } from './fire.js';
import { makeRein } from '../reins.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), { clamp, lerp } = THREE.MathUtils, ss = (a, b, x) => THREE.MathUtils.smoothstep(x, a, b), FEET = 1.62;
export const LOWD = 0.55;

export function dragonBeast(scene, DR, HM, phone, sun, camera) {
  const { g, by, M } = DR, hurt = uniform(0), fire = new Fire(M.C, phone ? 260 : 560); M.skin.emissiveNode = M.skin.emissiveNode.add(vec3(0.9, 0.3, 0.15).mul(hurt)); scene.add(fire.mesh); fire.mesh.visible = false;
  let size = 0.85, riding = false; const pos = V(), S0 = { E: 1, run: 0.45, wk: 0, pitch: 0, ph: 0, speed: 0, yaw: 0, per: 1 };
  // 안장: 목 밑에 얹는다. 이 묶음 안은 10cm가 1
  const sit = new THREE.Group(), gear = new THREE.Group(); sit.position.set(0, 0.79, 1.12); by.chest.add(sit); sit.add(gear); { const put = (q, m, x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => { const e = new THREE.Mesh(q, m); e.position.set(x, y, z); e.rotation.set(rx, ry, rz); typeof s === 'number' ? e.scale.setScalar(s) : e.scale.set(...s); e.castShadow = e.receiveShadow = true; gear.add(e); return e; };
    const half = (r, w, t) => { const q = []; for (let i = 0; i <= 8; i++) { const u = i / 8 * 2 - 1, k = Math.sqrt(1 - u ** 4 * 0.9); q.push(new THREE.Vector2(r + t * k, u * w)); } return new THREE.LatheGeometry(q, 28, -1.75, 3.5).rotateX(Math.PI / 2).rotateZ(Math.PI); };
    put(half(2.6, 2.5, 0.3), M2(HM.roll), 0, -2.95, -0.2); put(half(2.85, 1.7, 0.4), HM.strap, 0, -2.95, -0.1); put(new THREE.SphereGeometry(1, 24, 16), HM.strap, 0, 0.1, 1.7, -0.3, 0, 0, [1.0, 0.75, 0.42]); put(new THREE.SphereGeometry(1, 24, 16), HM.strap, 0, 0.25, -1.9, 0.3, 0, 0, [1.35, 0.8, 0.42]); put(new THREE.TorusGeometry(3.15, 0.2, 8, 40), HM.strap, 0, -3.1, 0.3, 0, 0, 0, [1, 1.12, 2]);
    for (const k of [1, -1]) { const s = new THREE.Group(), a = new THREE.Mesh(new THREE.BoxGeometry(0.09, 3.4, 0.42), HM.strap), b = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.06, 8, 24, Math.PI).scale(1, 1.15, 1), HM.steel), c = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.09, 0.45), HM.steel); a.position.y = -1.7; b.position.y = c.position.y = -4.17; s.add(a, b, c); s.rotation.set(0, 0, k * 0.24, 'ZXY'); s.position.set(2.75 * k, -2.8, 0.35); s.traverse(o => { o.castShadow = true; }); gear.add(s); } }
  function M2(m) { return m; }
  const reins = [1, -1].map(() => makeRein(sit, 0x3a2213));
  // 바깥에서 정하는 값. h 발밑 높이(m), air 0 땅 1 하늘, inh 숨 들이마시기, out 불 뿜기, stun 쓰러짐, bow 고개 숙임, tgt 바라볼 곳
  const C = { get x() { return pos.x; }, set x(v) { pos.x = v; }, get z() { return pos.z; }, set z(v) { pos.z = v; }, yaw: 0, h: 0, air: 1, inh: 0, out: 0, cry: 0, stun: 0, bow: 0, roll: 0, pitch: 0, glide: 0, flap: 1, tight: 0, strike: 0, tgt: null };
  const idle = [-0.12, -0.16, -0.1, 0.03, 0.16, 0.22, 0.2], wind = [-0.16, -0.18, -0.12, 0.04, 0.17, 0.2, 0.12], lunge = [0.16, 0.18, 0.13, 0.05, -0.06, -0.12, -0.1], flatN = [0.44, 0.3, 0.14, 0.02, -0.1, -0.14, -0.08];
  let T = 0, phi = 0, want = 0, dash = 0, turn = 0, spd = 0, tg = 0, ly = 0, lp = 0, fo = 0; const mouth = V(), dir = V(0, 0, 1), v0 = V(), q0 = new THREE.Quaternion();
  function fly(dt) { const v = want > 1 ? 10.4 * (1 + 0.85 * dash) : want > 0 ? 3.8 : 0; spd += (v - spd) * Math.min(1, dt * (v > spd ? 4 : 2.8)); C.yaw += turn * dt; pos.x += Math.sin(C.yaw) * spd * dt; pos.z += Math.cos(C.yaw) * spd * dt; C.air = 1; C.h += ((api.base ?? LOWD) - C.h) * Math.min(1, dt * 3); C.stun = C.bow = C.cry = C.strike = 0; C.roll += (clamp(-turn * 0.13 * Math.min(1, spd / 6), -0.35, 0.35) - C.roll) * Math.min(1, dt * 5); C.pitch += ((spd > 5 ? 0.05 : -0.1) - C.pitch) * Math.min(1, dt * 3); C.flap = 1.15; C.glide += ((spd > 9 && Math.sin(T * 1.1) > 0 ? 0.7 : 0) - C.glide) * Math.min(1, dt * 3); }
  function pose(dt) {
    if (riding) fly(dt); T += dt; U.time.value = T; tg += (C.tight - tg) * Math.min(1, dt * 7); hurt.value = Math.max(0, hurt.value - dt * 5); const { inh, out, stun, bow } = C, A = C.air * (1 - stun), down = Math.max(stun, bow), gl = C.glide * A;
    U.heat.value = Math.max(inh, out, C.cry * 0.5) * (0.9 + 0.1 * Math.sin(T * 31)); phi += dt * 4.6 * C.flap * lerp(0.25, 1, A) * (1 - gl * 0.85) * (1 + 0.28 * Math.sin(phi)); const amp = 0.62 * lerp(0.08, 1, A) * (1 - gl * 0.8), c = Math.cos(phi), up = Math.max(0, -Math.sin(phi)) * A, fold = up * up * (3 - 2 * up); fo += (Math.max((1 - C.air) * (1 - stun * 0.55) * 0.9, tg, stun * 0.3) - fo) * Math.min(1, dt * 5); const f = fo;
    for (const [S, k] of [['L', 1], ['R', -1]]) { const L = (n, x, y, z) => by[n + S].rotation.set(x, y * k, z * k), sw = Math.sin(phi - 1.2) * 0.07 * A, sd = 1 - ss(0, 0.5, C.air);
      L('wS', 0.1 * Math.sin(phi) * A - 0.25 * f, 0.1 * fold + 0.45 * f, 0.14 + amp * c * (1 - f) + 0.5 * f * (1 - stun) - 0.25 * stun); L('wE', 0, -0.42 * fold - 1.15 * f, (-0.08 + 0.26 * Math.cos(phi - 0.6) * A - 0.16 * fold) * (1 - f) - 0.1 * f); L('wW', 0.05 * Math.sin(phi - 0.5) * A, 0.55 * fold + 1.5 * f, (0.02 + 0.24 * Math.cos(phi - 1.15) * A - 0.2 * fold) * (1 - f) - 0.1 * f);
      for (let i = 0; i < 4; i++) { L(`f${i}a`, 0, (0.34 - i * 0.1) * fold + [1.0, 0.62, 0.28, -0.02][i] * f, (0.1 * Math.cos(phi - 1.5 - i * 0.12) * A - 0.04 * i) * (1 - f)); L(`f${i}b`, 0, 0.12 * fold, (0.2 * Math.cos(phi - 1.95 - i * 0.12) * A - 0.08) * (1 - f)); }
      const st = sd * (1 - stun), tk = 1 - st; L('hT', (0.7 + sw) * tk - C.strike * 1.5, 0, 0.05); L('hS', (0.3 - sw) * tk + C.strike * 0.5, 0, 0); L('hF', 0.75 * tk - C.strike * 0.6, 0, 0); L('aU', (0.55 + sw) * tk - inh * 0.18 * A - C.strike * 0.9, 0, 0.04 + inh * 0.1); L('aL', (-0.5 - sw) * tk, 0, 0); L('aP', 0.85 * tk, 0, 0); }
    U.billow.value += (Math.sin(phi) * 0.42 * A * (1 - f) - U.billow.value) * Math.min(1, dt * 9); const br = Math.sin(T * 1.7) * (1 - A);
    const pitch = (-0.1 - 0.05 * Math.sin(phi - 0.6)) * A + C.pitch - inh * 0.1 + out * 0.08; g.scale.setScalar(size); g.position.set(pos.x, C.h + FEET * size * lerp(1, 0.52, stun) - bow * 0.3 * size, pos.z); g.rotation.set(0, C.yaw, 0);
    by.root.position.set(0, -0.22 * Math.cos(phi - 1) * A * (1 - gl) + 0.02 * br, -0.3 + inh * -0.12); by.root.rotation.set(pitch, 0, C.roll + 0.1 * stun); by.hips.rotation.x = 0.06 * A; by.chest.rotation.x = -0.05 * Math.sin(phi - 0.4) * A; by.chest.scale.setScalar(1 + inh * 0.04);
    // 머리는 상대를 본다
    let ty = 0, tp = 0; if (C.tgt) { const dx = C.tgt.x - pos.x, dz = C.tgt.z - pos.z, a = Math.atan2(dx, dz) - C.yaw; ty = clamp(Math.atan2(Math.sin(a), Math.cos(a)), -1, 1) * (riding ? 1 - tg : 1); tp = clamp(Math.atan2(C.h + 2.6 * size - (C.tgt.y || 1.5), Math.max(3, Math.hypot(dx, dz) - 3)), -0.3, 0.8); } const kk = 1 - Math.exp(-dt * 6); ly += (ty * (1 - down) - ly) * kk; lp += (tp * (1 - down) - lp) * kk; let sum = pitch + by.chest.rotation.x;
    for (let i = 0; i < NECK; i++) { const r = lerp(idle[i], flatN[i], down) + wind[i] * inh + lunge[i] * out - C.cry * 0.04 + 0.02 * Math.sin(phi - 0.5 - i * 0.35) * A + lp * 0.05; sum += r; by['neck' + i].rotation.set(r, ly * 0.11, 0); }
    by.head.rotation.set((0.05 + out * 0.05 - inh * 0.1 - sum) * lerp(1, 0.9, down) + lp * 0.9 - C.cry * 0.18 + 0.02 * C.cry * Math.sin(T * 40), ly * 0.25, 0.05 * Math.sin(T * 0.8) + 0.2 * stun * Math.sin(T * 2)); by.jaw.rotation.x = 0.07 + 0.03 * Math.sin(T * 1.6) + inh * 0.14 + out * 0.43 + C.cry * 0.5 + stun * 0.1;
    for (let i = 0; i < TAIL; i++) by['tail' + i].rotation.set((0.07 * Math.sin(phi - 1.3 - i * 0.42)) * A + (i < 4 ? 0.05 : -0.05) * A + (i < 3 ? 0.1 : -0.07) * (1 - C.air) * (1 - stun), 0.085 * Math.sin(T * 1.15 - i * 0.45) * (1 - stun * 0.7) + 0.03, 0);
    g.updateMatrixWorld(true); by.head.getWorldQuaternion(q0); mouth.set(0, -0.2, 1.0).applyMatrix4(by.head.matrixWorld); dir.set(0, -0.2, 1).normalize().applyQuaternion(q0); if (C.tgt && out > 0) { v0.copy(C.tgt).sub(mouth).normalize(); dir.lerp(v0, 0.85).normalize(); }
    const pw = ss(0.25, 0.8, out); if (fire.mesh.visible || pw > 0 || fire.wake) { fire.wake = false; fire.step(dt, pw, mouth, dir, T); }
    U.sun.value.copy(v0.copy(sun).normalize()).transformDirection(camera.matrixWorldInverse); Object.assign(S0, { pitch: pitch * 0.5, ph: (phi / 6.283) % 1, speed: riding ? spd : 0, yaw: C.yaw });
  }
  // 불덩이가 터지는 자리
  const boom = (x, y, z, n = 26, s = 3, em = 0.25) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, e = Math.random(); v0.set(Math.cos(a) * (1 - e * 0.6), 0.25 + e, Math.sin(a) * (1 - e * 0.6)); fire.spawn({ x: x + v0.x * 0.4, y, z: z + v0.z * 0.4 }, v0, s, 0.6, Math.random() < em, 0.01); } fire.wake = true; fire.mesh.visible = true; };
  const place = () => { g.position.x = pos.x; g.position.z = pos.z; g.rotation.y = C.yaw; };
  const ride = on => { riding = on; gear.visible = on; for (const r of reins) r.m.visible = on; if (on) { Object.assign(C, { air: 1, stun: 0, bow: 0, inh: 0, out: 0, cry: 0, strike: 0, tgt: null }); C.h = LOWD; } }; ride(false);
  const wv = (b, x = 0, y = 0, z = 0) => V(x, y, z).applyMatrix4(by[b].matrixWorld), spots = () => [['head', wv('head', 0, 0, 0.45), 0.5], ['neck4', wv('neck4', 0, 0, 0.2), 0.5], ['neck1', wv('neck1', 0, 0, 0.2), 0.62], ['chest', wv('chest', 0, -0.1, 0.4), 0.95], ['hips', wv('hips', 0, 0, 0), 0.75], ['wWL', wv('wWL'), 0.5], ['wWR', wv('wWR'), 0.5]].map(([n, p, r]) => [n, p, r * size]);
  function tack(hand, k) { sit.updateWorldMatrix(true, false); const inv = new THREE.Matrix4().copy(sit.matrixWorld).invert(), pm = V(0, 1.2, 2.2).lerp(hand.clone().applyMatrix4(inv), 1 - k); reins.forEach((r, i) => { const s = i ? -1 : 1; r.set(V(0.42 * s, 0.05, 0.05).applyMatrix4(by.neck2.matrixWorld).applyMatrix4(inv), pm.clone().add(V(0.1 * s, 0, 0)), 0.5 * s, 0.25, 1.3); }); }
  const set = o => { if ('size' in o) { size = o.size; sit.scale.setScalar(0.1 / size); g.scale.setScalar(size); } if ('want' in o) want = o.want; if ('dash' in o) dash = o.dash; if ('turn' in o) turn = o.turn; if ('yaw' in o) C.yaw = o.yaw; }; set({ size: 0.85 });
  const api = { horse: g, by, M, C, pos, S: S0, pose, place, ride, tack, set, spots, sit, home: V(0, -8.05, -0.3), far: 10.5, fly: true, fire, boom, get alt() { return C.h; }, mouth, get size() { return size; }, hit() { hurt.value = 1; }, busy: () => false, stop() { spd = 0; want = 0; dash = turn = 0; C.roll = C.pitch = 0; } };
  return api;
}
