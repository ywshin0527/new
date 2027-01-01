// 말 탄 사냥꾼: 안장에 앉아 활을 쏜다. 좌표는 사냥꾼 기준(앞 +Z, 왼쪽 +X, 10cm 단위).
import * as THREE from 'three/webgpu';
import { makeBody, makeSkeleton, J, EYE } from './body.js';
import { materials } from './look.js';
import { Bow, Cape, makeArrow, makeQuiver } from './gear.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = THREE.MathUtils.clamp, ss = (a, b, x) => THREE.MathUtils.smoothstep(x, a, b), { lerp } = THREE.MathUtils, CANT = 1.0, TAU = Math.PI * 2, UP = V(0, 1, 0), RT = V(1, 0, 0);
export const SEAT = V(0, 6.75, 0.7); // 말 좌표에서 사냥꾼 발밑이 놓이는 곳
export const LOOSE = 2.96, END = 4.7;

export async function heroRig(seatBone, seatJ, res, phone, tick) {
  const M = materials(), geo = await makeBody(res, tick), { bones, by, skeleton } = makeSkeleton();
  const hero = new THREE.Group(); hero.position.copy(SEAT).sub(V(...seatJ)); hero.add(bones[0]); seatBone.add(hero);
  for (const k in geo) { const m = new THREE.SkinnedMesh(geo[k], M[k]); m.bind(skeleton, new THREE.Matrix4()); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; hero.add(m); }
  const eyes = [1, -1].map(k => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.19, 28, 20), M.eye); e.position.set(EYE[0] * k, EYE[1] - J.head[1], EYE[2]); by.head.add(e); return e; });
  const at = (b, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const r = J[{ hips: 'hips', chest: 'chest', spine: 'spine' }[b]]; m.position.set(x, y - r[1], z); m.rotation.set(rx, ry, rz); m.traverse(o => { o.castShadow = true; }); by[b].add(m); return m; };
  const buckle = (w, h) => { const s = new THREE.Shape(); s.moveTo(-w, -h); s.lineTo(w, -h); s.lineTo(w, h); s.lineTo(-w, h); s.closePath(); const q = new THREE.Path(), t = 0.09; q.moveTo(-w + t, -h + t); q.lineTo(-w + t, h - t); q.lineTo(w - t, h - t); q.lineTo(w - t, -h + t); q.closePath(); s.holes.push(q); return new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 }), M.metal); };
  at('hips', buckle(0.36, 0.33), 0, 10.35, 1.08); at('chest', buckle(0.2, 0.3), 0.42, 12.2, 1.13, -0.03, 0.18, 0.82);
  const QB = V(-2.3, 7.2, -2.6), QD = V(-0.22, 0.93, 0.25).normalize(); at('hips', makeQuiver(M), QB.x, QB.y, QB.z).quaternion.setFromUnitVectors(V(0, 1, 0), QD);
  [1, -1].map(k => at('chest', new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 12).scale(1, 1, 0.45), M.metal), 1.12 * k, 13.72, 0.82, -0.35, 0.5 * k, 0));
  const bow = new Bow(M), arrow = makeArrow(M); hero.add(bow.o, arrow); arrow.visible = false;
  const cape = new Cape(M.cape, phone ? 17 : 25, phone ? 20 : 30); hero.add(cape.mesh);

  const m4 = new THREE.Matrix4(), inv = new THREE.Matrix4(), qA = new THREE.Quaternion(), basis = (a, s) => { const x = a.clone().normalize(), z = V().crossVectors(x, s).normalize(), y = V().crossVectors(z, x); return new THREE.Matrix4().makeBasis(x, y, z); };
  const turn = (a0, s0, a1, s1) => new THREE.Quaternion().setFromRotationMatrix(basis(a1, s1).multiply(basis(a0, s0).transpose()));
  const local = b => m4.copy(b.matrixWorld).premultiply(inv), wpos = b => V().setFromMatrixPosition(local(b)), wquat = b => { const q = new THREE.Quaternion(); local(b).decompose(V(), q, V()); return q; };
  const setW = (b, q) => { b.quaternion.copy(wquat(b.parent).invert().multiply(q)); b.updateMatrixWorld(true); };
  function limb(up, lo, end, T, pole, a0, s0, endQ, twist) {
    const S = wpos(up), d = T.clone().sub(S), l1 = lo.position.length(), l2 = end.position.length(), D = clamp(d.length(), 0.6, (l1 + l2) * 0.9995); d.normalize();
    const b = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(), x = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), E = S.clone().addScaledVector(d, x).addScaledVector(b, h);
    setW(up, turn(a0, s0, E.clone().sub(S), b)); const f = S.clone().addScaledVector(d, D).sub(E), s = twist ? b.clone().multiplyScalar(0.45).add(s0.clone().applyQuaternion(endQ).multiplyScalar(0.7)) : b; setW(lo, turn(a0, s0, f, s)); setW(end, endQ);
  }
  // 손 방향: d 손끝, p 손바닥
  const hand = (k, d, p) => turn(V(k, 0, 0), V(0, -1, 0), d, p);
  // 몸의 자세. aw: 팔을 얼마나 과녁 쪽으로 돌리는지
  const I = { turn: 0, look: 0, lp: V(3.35, 11.2, 2.5), ld: V(0, -0.5, 0.87), lm: V(-0.95, -0.3, 0), le: V(0.9, -0.3, -0.7), rp: V(-0.75, 10.9, 2.7), rd: V(0.45, -0.2, 0.87), rm: V(0.85, -0.5, -0.4), re: V(-0.8, -0.5, -0.6), hook: 0.9, grab: 0, str: 0, pull: 0, st: 0, aw: 0, rein: 0 };
  const mk = o => ({ ...I, ...o }), fw = V(0, 0.03, 1).normalize();
  const reach = mk({ turn: -0.2, look: 0.45, lp: V(3.7, 12.3, 2.4), ld: V(0.55, -0.15, 0.8), lm: V(-0.8, -0.25, 0.55), le: V(0.8, -1, -0.2), rp: V(-3.35, 13.4, -0.75), rd: V(0.2, -0.95, -0.15), rm: V(0.6, 0, 0.75), re: V(-0.8, 0.1, -1), hook: 0, grab: 1, st: 0.5, rein: 1 });
  const lift = mk({ ...reach, turn: -0.1, look: 0.8, lp: V(2.4, 12.8, 3.9), ld: V(0.3, -0.05, 0.95), lm: V(-0.95, -0.1, 0.3), rp: V(-2.5, 14.3, 1.6), rd: V(0.35, 0.1, 0.9), rm: V(0.8, -0.5, -0.2), aw: 0.5, st: 0.8 });
  const nock = mk({ turn: -1.1, look: 0.95, lp: V(0.05, 13.0, 5.2), ld: V(-0.12, -0.06, 1), lm: V(-1, -0.05, 0), le: V(0.7, -1, 0), rp: V(-0.9, 13.0, 3), rd: V(0.1, 0, 1), rm: V(0.8, -0.5, 0), re: V(-0.9, -0.2, -0.8), hook: 1, str: 1, st: 1, aw: 1, rein: 1 });
  const drawn = mk({ ...nock, turn: -1.5, look: 1.43, lp: V(-0.72, 14.78, 6.2), ld: fw, lm: V(-1, 0, 0), le: V(0.8, -0.8, 0), rd: V(0.16, -0.02, 1), rm: V(0.95, -0.15, 0), re: V(-0.55, 0.28, -1), pull: 1 });
  const loose = mk({ ...drawn, pull: 0, str: 0, hook: 0, rp: V(-1.5, 15.0, -2.3), rd: V(-0.1, 0.25, 1), rm: V(1, 0, 0), re: V(-0.6, 0, -1) });
  const lower = mk({ ...I, look: 0.4, lp: V(4.3, 12.4, 2.7), ld: V(0.25, -0.35, 0.9), aw: 0, st: 0.4, rein: 0.6 });
  const If = mk({ ...nock, turn: -0.75, look: 0.6, lp: V(0.6, 13.7, 5.5), ld: V(-0.1, 0.05, 1), lm: V(-0.95, -0.35, 0), rp: V(-1.6, 11.2, 3.2), hook: 0.7, str: 0, st: 1, rein: 0 }); let wasFoot = false;
  const keys = [[0, I], [0.6, reach], [0.72, reach], [1.05, lift], [1.45, nock], [1.55, nock], [2.3, drawn], [2.95, drawn], [3.1, loose], [3.6, loose], [4.2, lower], [4.7, I]];
  const blend = (a, b, t) => { const o = {}; for (const k in a) o[k] = a[k].isVector3 ? a[k].clone().lerp(b[k], t) : a[k] + (b[k] - a[k]) * t; return o; };
  let f = -1, sd = 1, flip = 0, power = 0, Q = null, T = 0, capeT = 0, buzz = 9, A = 1.3, B = 0; const caps = Array.from({ length: 12 }, () => ({ a: V(), d: V(), l: 1, r: 1 })), aim = V(), R = { P: I };
  const curl = (S, k, j, a, b, c) => { for (let i = 0; i < 4; i++) { const w = 1 + (i - 1) * j; by[`f${i}a${S}`].rotation.z = -k * a * w; by[`f${i}b${S}`].rotation.z = -k * b * w; by[`f${i}c${S}`].rotation.z = -k * c * w; by[`f${i}a${S}`].rotation.y = k * (i - 1.5) * 0.05 * (1 - Math.min(1, a)); } };
  // H: 말의 움직임, target: 겨눌 곳(세계 좌표), onLoose: 화살이 떠나는 순간
  function pose(dt, H, target, onLoose, hold, foot) {
    if (foot !== wasFoot) { wasFoot = foot; Q = null; f = -1; sd = 1; hero.scale.x = Math.abs(hero.scale.x); flip = 0; A = foot ? 0 : 1.3; for (const k of keys) if (k[1] === I || k[1] === If) k[1] = foot ? If : I; }
    T += dt; buzz += dt; let shot = false;
    if (hold && (f < 0 || f > LOOSE + 0.2)) f = f < 0 ? 0.15 : 0.35;
    if (flip > 0) flip -= dt; else if (f >= LOOSE) { f += dt * 1.7; if (f > END) f = -1; }
    else if (f >= 0) { f = Math.min(2.6, f + dt * (f < 1.45 ? 3.5 : 1.75)); if (!hold && f > 1.72) { power = clamp((f - 1.5) / 0.8, 0.15, 1); f = LOOSE; shot = true; buzz = 0; } }
    let i = 0; const t = Math.max(0, f); while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
    const u = f < 0 ? 0 : clamp((t - keys[i][0]) / (keys[i + 1][0] - keys[i][0]), 0, 1), P = blend(keys[i][1], keys[i + 1][1], keys[i + 1][1] === loose ? 1 - (1 - u) ** 3 : u * u * (3 - 2 * u)), br = Math.sin(T * 1.5), S = x => Math.sin(TAU * x); if (flip > 0) for (const k in P) P[k] = P[k].isVector3 ? P[k].lerp(I[k], 0.7) : lerp(P[k], I[k], 0.7);
    { const k = Q ? 1 - Math.exp(-dt * 24) : 1; Q ??= {}; for (const e in P) { if (P[e].isVector3) { Q[e] = Q[e] ? Q[e].lerp(P[e], k) : P[e].clone(); P[e] = Q[e].clone(); } else P[e] = Q[e] = lerp(Q[e] ?? P[e], P[e], k); } } R.P = P;
    hero.updateMatrixWorld(true); inv.copy(hero.matrixWorld).invert();
    // 겨누기: 과녁이 사냥꾼에게서 어느 쪽에 있나
    if (target && (foot || (f >= 0 && f <= LOOSE))) { aim.copy(target).applyMatrix4(inv); let a = Math.atan2(aim.x, aim.z); if (a < -2.75) a += TAU; if (a < -0.3 && flip <= 0 && !shot && !foot) { sd = -sd; hero.scale.x = sd; flip = 0.13; a = -a; A = a; hero.updateMatrixWorld(true); inv.copy(hero.matrixWorld).invert(); } const k = 1 - Math.exp(-dt * 20); A += (clamp(a, -0.3, 3.2) - A) * k; B += (clamp(Math.atan2(aim.y - 14.8, Math.hypot(aim.x, aim.z)), foot ? -0.9 : -0.45, foot ? 1.2 : 0.95) - B) * k; }
    // 엉덩이는 말과 함께, 가슴은 흔들림을 줄여서
    const up = H.run * (0.32 + 0.24 * S(H.ph - 0.3)) + H.wk * 0.04 * S(H.ph * 2), lean = 0.03 + H.run * 0.3 * (1 - 0.55 * P.st) + 0.01 * br, sway = H.wk * 0.05 * S(H.ph), yaw = A * P.aw + P.turn, hx = -0.12 * H.run;
    by.hips.position.set(H.wk * 0.1 * S(H.ph), J.hips[1] + up, hx); by.hips.rotation.set(-0.12 + lean * 0.35, yaw * 0.12, sway); const tilt = lean - H.pitch * 0.85;
    by.spine.rotation.set(tilt * 0.45 + 0.1, yaw * 0.42, -sway * 0.6); by.chest.rotation.set(tilt * 0.2 + 0.01 * br, yaw * 0.46, -sway * 0.4); by.chest.scale.setScalar(1 + 0.006 * br);
    const gaze = (Math.sin(T * 0.37) + 0.5 * Math.sin(T * 0.9)) * 0.14 * (1 - P.st); by.neck.rotation.set(-tilt * 0.4, P.look * 0.42 + gaze * 0.4, 0); by.head.rotation.set(-tilt * 0.45 - 0.02 - B * 0.6 * P.aw, P.look * 0.58 + gaze * 0.6, -0.04 * P.pull); eyes.forEach(e => e.rotation.set(0.02, gaze * 0.4, 0));
    by.hips.updateMatrixWorld(true);
    // 두 발은 발걸이에
    if (!foot) for (const [s, k] of [['L', 1], ['R', -1]]) {
      const tr = V(k * (1.98 + 0.77 * seat.wide + 4.17 * Math.sin(0.24)), 12.6 - 0.3 * seat.wide - 4.12 * Math.cos(0.24), 1.35).sub(SEAT), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.16, 0.2 * k, 0, 'YXZ')), F = tr.sub(V(0, -0.95, 0.95).applyQuaternion(q)); limb(by['th' + s], by['sh' + s], by['ft' + s], F, V(0.62 * k, 0.1, 1), V(0, -1, 0), V(0, 0, 1), q);
    }
    // 손이 갈 곳: 과녁 쪽으로 돌리고, 가슴이 움직인 만큼 옮긴다
    const c0 = wpos(by.chest).sub(V(...J.chest)), wa = A * P.aw, pv = V(0, 14.4, 0), dir = v => v.applyAxisAngle(RT, -B * P.aw).applyAxisAngle(UP, wa), at3 = v => dir(v.sub(pv)).add(pv).add(c0);
    at3(P.lp); at3(P.rp); for (const k of ['ld', 'lm', 'le', 'rd', 'rm', 're']) dir(P[k]);
    P.lm.applyAxisAngle(P.ld.clone().normalize(), CANT * P.aw * (1 - ss(0.55, 1.15, A))); // 앞을 겨눌 때는 활을 눕혀 말 목을 피한다
    P.lp.y += 0.03 * br; const qL = hand(1, P.ld, P.lm); limb(by.arL, by.foL, by.haL, P.lp, P.le, V(1, 0, 0), V(0, 0, -1), qL, true);
    const wL = wpos(by.haL); bow.o.quaternion.copy(turn(V(0, 0, 1), V(-1, 0, 0), V(1, 0, 0).applyQuaternion(qL), V(0, -1, 0).applyQuaternion(qL))); bow.o.position.set(0.86, -0.2, 0.04).applyQuaternion(qL).add(wL);
    const z = buzz < 0.8 ? Math.sin(buzz * 95) * Math.exp(-buzz * 7) * 0.22 : 0; bow.pull(f > LOOSE && f < 3.4 ? 0 : P.pull, z);
    const N = bow.nock.clone().applyQuaternion(bow.o.quaternion).add(bow.o.position), qR = hand(-1, P.rd, P.rm), held = f > LOOSE ? 0 : ss(0.35, 1, P.str); P.rp.lerp(N.clone().sub(V(-1.2, -0.24, 0.02).applyQuaternion(qR)), held);
    limb(by.arR, by.foR, by.haR, P.rp, P.re, V(-1, 0, 0), V(0, 0, -1), qR, true);
    curl('L', 1, -0.03, 1.0, 1.35, 0.75); by.taL.rotation.set(0, 0.75, -0.4); by.tbL.rotation.set(0, 0.4, -0.45); by.tcL.rotation.set(0, 0.2, -0.5);
    const g = Math.max(P.hook, P.grab * 0.8), rl = 0.3; curl('R', -1, 0.12 * (1 - g), rl * (1 - g) + 0.45 * g, 0.42 * (1 - g) + 1.35 * g, 0.22 * (1 - g) + 0.7 * g); by.taR.rotation.set(0, -0.35 - 0.4 * g, 0.2 + 0.35 * g); by.tbR.rotation.set(0, -0.15 - 0.25 * g, 0.1 + 0.3 * g); by.tcR.rotation.set(0, -0.15, 0.2);
    // 화살: 화살통에서 (바닥을 뚫지 않게) 뽑아 머리 앞으로 돌려 시위에 건다
    arrow.visible = (f > 0.66 && f < LOOSE) || shot; if (arrow.visible) { const rest = V(0.24, 0.1, 0.05).applyQuaternion(bow.o.quaternion).add(bow.o.position), nk = V(-1.2, -0.24, 0.02).applyQuaternion(wquat(by.haR)).add(wpos(by.haR)), k = ss(0.78, 1.42, f), q0 = QB.clone().sub(V(...J.hips).setX(0)).applyMatrix4(local(by.hips)).sub(nk), d = q0.clone().normalize().lerp(rest.sub(nk).normalize(), k); d.x -= 1.1 * Math.sin(k * Math.PI); d.y += 0.9 * Math.sin(k * Math.PI); arrow.scale.z = Math.min(1, (q0.length() - 0.3) / 7.8 + ss(0, 0.35, k)); arrow.position.copy(nk); arrow.quaternion.setFromUnitVectors(V(0, 0, 1), d.normalize()); }
    hero.updateMatrixWorld(true); if (shot) { onLoose(arrow, power); arrow.visible = false; }
    // 망토: 사냥꾼의 몸과 말 엉덩이, 짐에 부딪힌다
    const cm = local(by.chest).clone().multiply(new THREE.Matrix4().makeTranslation(-J.chest[0], -J.chest[1], -J.chest[2])), hm = local(by.hips).clone().multiply(new THREE.Matrix4().makeTranslation(0, -J.hips[1], 0));
    const cap = (n, a, b, r) => { const c = caps[n]; c.a.copy(a); c.d.copy(b).sub(a); c.l = c.d.lengthSq() || 1; c.r = r; }, hs = (x, y, z) => V(x, y, z).sub(SEAT);
    cap(0, V(0.55, 13.7, -0.05).applyMatrix4(cm), V(0.5, 10, 0).applyMatrix4(hm), 1.26); cap(1, V(-0.55, 13.7, -0.05).applyMatrix4(cm), V(-0.5, 10, 0).applyMatrix4(hm), 1.26); cap(2, V(0.5, 10, 0).applyMatrix4(hm), V(0.5, 9, 0).applyMatrix4(hm), 1.35); cap(3, V(-0.5, 10, 0).applyMatrix4(hm), V(-0.5, 9, 0).applyMatrix4(hm), 1.35);
    cap(4, hs(-1.3, 14.72, -1.32), hs(1.3, 14.72, -1.32), 0.75); cap(5, hs(0.6, 12.9, -1), hs(0.68, 12.95, -4.9), 1.85); cap(6, V(...QB.toArray()).applyMatrix4(hm), QB.clone().addScaledVector(QD, 6.3).applyMatrix4(hm), 0.6); cap(7, wpos(by.arL), wpos(by.foL), 0.72); cap(8, wpos(by.arR), wpos(by.foR), 0.72); cap(9, hs(-0.6, 12.9, -1), hs(-0.68, 12.95, -4.9), 1.85); cap(10, wpos(by.thL), wpos(by.shL), 0.95); cap(11, wpos(by.thR), wpos(by.shR), 0.95);
    capeT = foot ? 0 : Math.min(capeT + dt, 0.07); while (capeT >= 1 / 60) { capeT -= 1 / 60; cape.step(cm, caps, T, H.speed); }
    R.hand = V(-0.95, -0.25, 0.05).applyQuaternion(wquat(by.haR)).add(wpos(by.haR)).applyMatrix4(hero.matrixWorld);
  }
  // 걸을 때(1인칭)는 눈앞을 가리는 머리와 다리, 망토를 숨긴다
  const seat = { wide: 0, home: hero.position.clone() };
  const afoot = on => { by.head.scale.setScalar(on ? 0.001 : 1); by.thL.scale.setScalar(on ? 0.001 : 1); by.thR.scale.setScalar(on ? 0.001 : 1); cape.mesh.visible = !on; hero.traverse(o => { if (o.isMesh) o.castShadow = !on; }); hero.rotation.set(0, 0, 0); if (on) hero.position.set(0, 0, 0); else hero.position.copy(SEAT).sub(V(...seatJ)); f = -1; Q = null; };
  return { afoot, seat, hero, by, geo, M, bow, arrow, cape, R, pose, makeArrow: () => makeArrow(M), busy: () => f >= 0 && f < LOOSE, get f() { return f; }, get A() { return A; }, get side() { return sd; }, get draw() { return f < 0 || f >= LOOSE ? 0 : clamp((f - 1.5) / 0.8, 0, 1); }, reset() { f = -1; Q = null; flip = 0; } };
}
