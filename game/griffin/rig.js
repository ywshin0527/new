// 그리핀: 보스일 때는 griffinboss.js가 움직이고, 펫일 때는 낮게 날아서 사람을 태운다.
import * as THREE from 'three/webgpu';
import { texture, attribute, uniform, vec2, vec3, sin, smoothstep, fract } from 'three/tsl';
import { makeGriffin, makeSkeleton, J, W, TOE, EYE, POLL } from './body.js';
import { materials, U } from './look.js';
import { makeRein } from '../reins.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), { clamp, lerp } = THREE.MathUtils, ss = (a, b, x) => THREE.MathUtils.smoothstep(x, a, b), TAU = Math.PI * 2, UP = V(0, 1, 0);
export const GUST = 3.4, BIG = 1.35, LOW = 0.45, HIGH = 4.7; // BIG: 경기장의 주인은 보통 그리핀보다 크다. LOW, HIGH: 태우고 나는 높이(m)

const UPY = 0.25; // 등이 말보다 이만큼 높다
export async function griffinRig(scene, res, phone, HM, tick) {
  let size = BIG, riding = false;
  const M = materials(), geo = await makeGriffin(res, tick), { bones, by, skeleton } = makeSkeleton(), body = new THREE.Group(); body.scale.setScalar(0.1 * size); body.visible = false; body.add(bones[0]); scene.add(body);
  const part = {}; M.blanket = HM.blanket; M.tack = HM.tack; for (const k in geo) { const m = part[k] = new THREE.SkinnedMesh(geo[k], M[k]); m.bind(skeleton, new THREE.Matrix4()); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; body.add(m); }
  for (const k of [1, -1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.27, 28, 20), M.eye); e.position.set(EYE[0] * k, EYE[1] - POLL[1], EYE[2] - POLL[2]); e.position.x += 0.03 * k; e.rotation.set(0.02, k * 1.15, 0); e.scale.setScalar(1.15); by.head.add(e); }

  const R1 = V(...J.root), stir = [1, -1].map(k => { const g = new THREE.Group(), s = new THREE.Mesh(new THREE.BoxGeometry(0.09, 3.4, 0.42), HM.strap); s.position.y = -1.7; const a = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.06, 8, 24, Math.PI).scale(1, 1.15, 1), HM.steel); a.position.y = -4.17; const t = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.09, 0.45), HM.steel); t.position.y = -4.17; g.add(s, a, t); g.rotation.set(0, 0, k * 0.24, 'ZXY'); g.position.set(2.5 * k, 12.45 + UPY, 0.35).sub(R1); g.traverse(o => { o.castShadow = true; }); by.root.add(g); return g; }), reins = [1, -1].map(() => makeRein(body, 0x3a2213));
  const gust = { k: uniform(0), t: uniform(0) }, SW = phone ? 12 : 20, SN = 60, sg = new THREE.BufferGeometry(); {
    const p = [], q = [], ix = []; for (let s = 0; s < SW; s++) { const a0 = s / SW * TAU * 3.1, rr = 0.55 + (s * 37 % 10) / 10 * 0.75, w = 0.1 + (s * 13 % 7) / 7 * 0.22, b = p.length / 3; for (let i = 0; i <= SN; i++) { const u = i / SN, a = a0 + u * 4.6, r = (1.5 + 9.5 * Math.pow(u, 0.8)) * rr, z = 5 + u * 62; for (const e of [0, 1]) { const R = r + (e - 0.5) * w * (3 + 6 * u); p.push(Math.cos(a) * R, 13 - 3 * u + Math.sin(a) * R * 0.75, z + e * w * 4); q.push(u, e, s / SW, 0); } if (i < SN) { const c = b + i * 2; ix.push(c, c + 1, c + 2, c + 1, c + 3, c + 2); } } }
    sg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); sg.setAttribute('pq', new THREE.Float32BufferAttribute(q, 4)); sg.setIndex(ix); }
  const sm = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }), pq = attribute('pq', 'vec4'); { const f = fract(gust.t.mul(0.95).sub(pq.x.mul(0.8)).add(pq.z.mul(5.3))), dash = smoothstep(0, 0.35, f).mul(smoothstep(0.75, 0.4, f)), e = sin(pq.y.mul(3.1416)); sm.colorNode = vec3(0.8, 0.95, 1.0); sm.opacityNode = dash.mul(e).mul(texture(M.C, vec2(pq.x.mul(2).sub(gust.t), pq.y.mul(0.25).add(pq.z))).r.mul(0.9).add(0.25)).mul(smoothstep(0, 0.06, pq.x)).mul(smoothstep(1, 0.6, pq.x)).mul(gust.k).mul(0.5); }
  const swirl = new THREE.Mesh(sg, sm); swirl.frustumCulled = false; body.add(swirl); swirl.visible = false;
  swirl.scale.z = 2;
  const basis = (a, n) => { const s = V().crossVectors(n, a); return new THREE.Matrix4().makeBasis(a, n, s); }, qm = new THREE.Matrix4();
  const turn = (a0, a1, n1) => new THREE.Quaternion().setFromRotationMatrix(qm.copy(basis(a1, n1)).multiply(basis(a0, UP).transpose())), R0 = V(...J.root);
  const restA = W.open.map(a => V(Math.cos(a), 0, Math.sin(a))), restF = W.f.map(f => V(Math.sin(f.phi), 0, -Math.cos(f.phi)));
  // fold 접음, th 들어 올린 각도, lag 끝이 늦게 따라오는 정도, tw 비틀기
  function wing(S, k, fold, th, lag, tw, fan = 0) {
    const mir = v => (k < 0 ? V(-v.x, v.y, v.z) : v), plane = th => { const t = lerp(th, -1.3, fold); return { a: V(Math.cos(t), Math.sin(t), 0), n: V(-Math.sin(t), Math.cos(t), 0) }; }, pl = [plane(th), plane(th + lag * 0.45), plane(th + lag)], P = [V(W.S[0] + 0.95 * fold, W.S[1] + 0.1 * fold, W.S[2])], F = V(0, 0, 1);
    for (let i = 0; i < 3; i++) { const a = lerp(W.open[i], W.fold[i], fold), d = pl[i].a.clone().multiplyScalar(Math.cos(a)).addScaledVector(F, Math.sin(a)); P.push(P[i].clone().addScaledVector(d, W.len[i])); const b = by[`w${i}${S}`]; b.position.copy(mir(P[i].clone())).sub(R0); b.quaternion.copy(turn(mir(restA[i].clone()), mir(d), mir(pl[i].n.clone()))); b.scale.set(1, lerp(1, 0.04, fold), lerp(1, 0.04, fold)); }
    W.f.forEach((f, i) => {
      const q = f.seg + f.t, j = Math.min(1, Math.floor(Math.max(0, q - 0.5))), u = clamp(q - 0.5 - j, 0, 1), a = pl[j].a.clone().lerp(pl[j + 1].a, u).normalize(), n = V().crossVectors(F, a).normalize(), phi = lerp(f.phi + fan * (f.phi - 0.3), f.fphi, fold), tp = tw * (0.4 + 0.6 * q / 3);
      const d = a.clone().multiplyScalar(Math.sin(phi)).addScaledVector(F, -Math.cos(phi)).addScaledVector(n, tp - 0.03 * fold).normalize(); n.addScaledVector(d, -n.dot(d)).normalize();
      const b = by[`q${i}${S}`], p = P[f.seg].clone().lerp(P[f.seg + 1], f.t).addScaledVector(n, fold * (0.42 - 0.03 * i)); b.position.copy(mir(p)).sub(R0); b.quaternion.copy(turn(mir(restF[i].clone()), mir(d), mir(n))); { const z = lerp(1, i > 15 ? 0.8 : 0.9, fold); b.scale.set(z, z * lerp(1, 0.5, fold), z); }
    });
  }

  const inv = new THREE.Matrix4(), wp = b => V().setFromMatrixPosition(b.matrixWorld).applyMatrix4(inv), ang = (y, z) => Math.atan2(-z, -y), LEG = {}; for (const q of ['F', 'H']) { const p = J[q], s = [0, 1, 2].map(i => [p[i + 1][1] - p[i][1], p[i + 1][2] - p[i][2]]); LEG[q] = { l: s.map(v => Math.hypot(...v)), a: s.map(v => ang(...v)), f: p[3], bend: q === 'F' ? -1 : 1 }; }
  // 바깥에서 정하는 값. h 높이(m), air 0 땅 1 하늘, g 돌풍 시각(-1 없음), cry 울기, strike 발톱 내밀기, stun 쓰러짐, bow 고개 숙임
  const pos = V(), S0 = { E: 0, run: 0, wk: 0, pitch: 0, ph: 0, speed: 0, yaw: 0, per: 1 }, C = { get x() { return pos.x; }, set x(v) { pos.x = v; }, get z() { return pos.z; }, set z(v) { pos.z = v; }, tight: 0, yaw: 0, h: 0, air: 0, g: -1, cry: 0, glide: 0, roll: 0, pitch: 0, strike: 0, stun: 0, bow: 0, look: null, flap: 1 };
  let T = 0, fph = 0, fo = 1, lk = 0, lp = 0, want = 0, dash = 0, turn2 = 0, spd = 0, soar = false, tg = 0;
  function fly(dt) { // 사람을 태우고 날기
    const v = want > 1 ? 9.6 * (1 + 0.85 * dash) : want > 0 ? 3.6 : 0; spd += (v - spd) * Math.min(1, dt * (v > spd ? 4.5 : 3)); C.yaw += turn2 * dt; pos.x += Math.sin(C.yaw) * spd * dt; pos.z += Math.cos(C.yaw) * spd * dt;
    C.air = 1; C.h += ((soar ? HIGH : LOW) - C.h) * (1 - Math.exp(-dt * (soar ? 3.4 : 2.6))); C.g = -1; C.look = null; C.stun = C.bow = C.strike = C.cry = 0; C.roll += (clamp(-turn2 * 0.14 * Math.min(1, spd / 6), -0.4, 0.4) - C.roll) * Math.min(1, dt * 6); C.pitch += ((spd > 5 ? 0.06 : -0.04) - C.pitch) * Math.min(1, dt * 4); C.flap = soar ? 1.5 : 1.25; C.glide += ((spd > 8 && Math.sin(T * 1.3) > 0.1 ? 0.75 : 0) - C.glide) * Math.min(1, dt * 3); } const hurt = uniform(0);
  function pose(dt) {
    if (riding) fly(dt); tg += (C.tight - tg) * Math.min(1, dt * 8); T += dt; U.t.value = T; const { g, stun, bow, strike } = C, st1 = 1 - stun, wind = g < 0 ? 0 : ss(0, 0.55, g) * (1 - ss(2.65, 3.3, g)), beat = clamp((g - 0.62) / 0.66, 0, 3), beating = g > 0.62 && beat < 3;
    const A = ss(0.07, 1, C.air) * st1, gnd = Math.max(1 - ss(0.05, 0.4, C.air), stun), B3 = ss(0.22, 0.6, C.air) * st1, up = wind * (1 - ss(0, 0.3, C.air)), gl = C.glide * A;
    fph += dt * C.flap / lerp(0.85, 1.0, A) * (1 - gl * 0.85); const c = Math.cos(TAU * fph), s = Math.sin(TAU * fph), S = x => Math.sin(TAU * x), br = Math.sin(T * (1.6 + stun * 3)) * (1 - A), up2 = beating ? Math.cos(TAU * beat) : 1;
    const rise = C.h * 10 / size - (1 - gl) * A * 0.9 * s; body.position.set(C.x, 0, C.z); body.rotation.y = C.yaw;
    const pitch = -0.5 * up + 0.05 * up * up2 + A * (-0.1 + 0.05 * c * (1 - gl)) + C.pitch + 0.1 * bow + 0.05 * stun, low = 0.25 + 1.05 * gnd * (1 - up * 0.6) + stun * 3.1 + bow * 1.2, c0 = V(0, 12, -4.2), p0 = V(...J.root).sub(c0), cp = Math.cos(pitch), sp = Math.sin(pitch);
    by.root.position.set(0, c0.y + p0.y * cp - p0.z * sp - low + rise - up * 0.4 + 0.03 * br, c0.z + p0.y * sp + p0.z * cp); by.root.rotation.set(pitch, 0, C.roll + 0.16 * stun); by.croup.rotation.set(0.1 * A - up * 0.1, 0, 0); by.root.scale.setScalar(1 + 0.006 * br);
    // 머리는 상대를 본다
    let ty = 0, tp = 0; if (C.look) { const dx = C.look.x - C.x, dz = C.look.z - C.z, a = Math.atan2(dx, dz) - C.yaw; ty = clamp(Math.atan2(Math.sin(a), Math.cos(a)), -1.1, 1.1); tp = clamp(Math.atan2(C.h + 1.9 * size - C.look.y, Math.hypot(dx, dz)), -0.2, 0.6) * A; } const kk = 1 - Math.exp(-dt * 9); lk += (ty * st1 - lk) * kk; lp += (tp * st1 - lp) * kk;
    const nk = [0.42, 0.34, 0.2]; let sum = pitch; for (let i = 0; i < 3; i++) { const r = nk[i] * A + 0.13 * up + 0.015 * br - 0.06 * C.cry + [0.55, 0.4, 0.25][i] * Math.max(stun, bow); by['neck' + i].rotation.set(r, lk * 0.24, 0); sum += r; }
    by.head.rotation.set(-sum * lerp(0.92, 0.55, Math.max(stun, bow)) + 0.1 * A + lp + 0.03 * br, lk * 0.35, 0.25 * stun * Math.sin(T * 2.3)); by.head.scale.setScalar(1.1); by.jaw.rotation.x = Math.max(0.5 * C.cry, 0.18 * stun); by.crest.rotation.x = -0.22 + 0.75 * C.cry - 0.1 * A;
    const spread = Math.max(A > 0.01 ? ss(0, 0.12, C.air) : 0, wind, stun * 0.55); fo += (1 - spread - fo) * (1 - Math.exp(-dt * 9)); const fl = Math.max(0, c) * 0.34 * (1 - gl) * A, g1 = beating ? Math.cos(TAU * beat) : 1, g2 = beating ? -Math.sin(TAU * beat) : 0;
    const th = lerp(lerp(0.18 + 0.5 * (1 - A) + 0.72 * s * (1 - gl) * (0.6 + 0.4 * A), 0.42 + 0.66 * g1, wind), -0.12, stun) + strike * 0.35, lag = lerp(-0.5 * c * (1 - gl) + 0.16 * gl, -0.6 * g2 + 0.15, wind) * st1, tw = lerp(-0.16 * c * (1 - gl), 0.3 * g2, wind) * st1, f1 = clamp(Math.max(fo, fl * (1 - wind) * (1 - fo) + 0.2 * wind * Math.max(0, g2), strike * 0.3, tg * 0.97), 0, 1);
    for (const [q, k] of [['L', 1], ['R', -1]]) wing(q, k, f1, th, lag, tw, 0.05 * gl);
    for (let i = 0; i < 6; i++) by['tail' + i].rotation.set([0.35, 0.42, 0.25, 0.1, -0.1, -0.2][i] * A + 0.05 * Math.sin(T * 1.7 - i * 0.6) * A - 0.05 * up - 0.12 * stun, (0.05 + 0.05 * i) * Math.sin(T * 1.15 - i * 0.55) * (1 - A * 0.4) * st1 + 0.1 * up * Math.sin(T * 6 - i), 0);
    body.updateMatrixWorld(true); inv.copy(body.matrixWorld).invert();
    for (const q of ['F', 'H']) for (const e of ['L', 'R']) {
      const L = LEG[q], fr = q === 'F', sh = wp(by[q + '0' + e]), k = e === 'L' ? 1 : -1, foot = V(0, L.f[1], L.f[2]), B2 = 1 - gnd, sw = 0.12 * Math.sin(T * 2.1 + k); let can = L.a[2], toe = 0;
      foot.lerp(fr ? V(0, sh.y - 5 + sw + strike * 0.6, sh.z - 0.5 + strike * 3.6) : V(0, sh.y - 4.3 + sw, sh.z - 6.8), B2); can = lerp(can, fr ? 0.95 - strike * 0.7 : 1.3, B2); toe = lerp(0, fr ? 1.0 - strike * 1.4 : 1.5, B3);
      if (fr && up > 0) { const paw = Math.sin(g * 7 + k); foot.lerp(V(0, sh.y - 4.6 + paw * 0.4, sh.z + 3.4 + paw * 0.3), up); can = lerp(can, 0.55, up); toe = lerp(toe, 0.1, up); }
      const ky = foot.y + Math.cos(can) * L.l[2], kz = foot.z + Math.sin(can) * L.l[2], dy = ky - sh.y, dz = kz - sh.z, dd = clamp(Math.hypot(dy, dz), 1.6, (L.l[0] + L.l[1]) * 0.998), t0 = ang(dy, dz), a0 = t0 - L.bend * Math.acos(clamp((L.l[0] ** 2 + dd * dd - L.l[1] ** 2) / (2 * L.l[0] * dd), -1, 1)), a1 = ang(-Math.cos(t0) * dd + Math.cos(a0) * L.l[0], -Math.sin(t0) * dd + Math.sin(a0) * L.l[0]);
      let pr = pitch + (fr ? 0 : by.croup.rotation.x); [a0 - L.a[0], a1 - L.a[1], can - L.a[2], toe, toe * 0.8].slice(0, fr ? 4 : 5).forEach((v, i) => { by[`${q}${i}${e}`].rotation.x = v - pr; pr = v; });
      if (fr) for (let t = 0; t < 4; t++) { const v = B3 * (t === 3 ? 0.35 : 0.5) * (1 - strike * 1.5) - up * 0.25, ax = V(Math.cos(TOE[t]), 0, -Math.sin(TOE[t]) * k); by[`t${t}a${e}`].quaternion.setFromAxisAngle(ax, v); by[`t${t}b${e}`].quaternion.setFromAxisAngle(ax, v * 1.5 + 0.3 * up); }
    }
    const bk = g < 0 ? 0 : ss(0.75, 1.05, g) * (1 - ss(2.6, 3.35, g)); gust.k.value = bk; gust.t.value += dt * 1.35; swirl.visible = bk > 0.002; hurt.value = Math.max(0, hurt.value - dt * 5);
    swirl.visible &&= !riding; body.updateMatrixWorld(true); const q = S0; Object.assign(q, { E: 1, run: 0.45, wk: 0, pitch, ph: fph % 1, speed: spd, yaw: C.yaw, per: 1 }); if (!riding) { q.speed = 0; } }
  const place = () => { body.position.set(pos.x, 0, pos.z); body.rotation.y = C.yaw; };
  const ride = on => { riding = on; for (const m of [part.blanket, part.tack, ...stir, ...reins.map(r => r.m)]) m.visible = on; if (on) { C.air = 1; C.h = Math.max(LOW, Math.min(C.h, HIGH)); C.stun = C.bow = 0; } }; ride(false);
  // 고삐 끝: 탄 사람의 손(세계 좌표)이나 안장 앞머리(k = 1)
  function tack(hand, k) { inv.copy(body.matrixWorld).invert(); const pm = V(0, 16, 2.4).sub(R1).applyMatrix4(by.root.matrixWorld).lerp(hand, 1 - k).applyMatrix4(inv); reins.forEach((r, i) => { const s = i ? -1 : 1, b = V(0.62 * s, 0.1, 2.2).applyMatrix4(by.head.matrixWorld).applyMatrix4(inv); r.set(b, pm.clone().add(V(0.1 * s, 0, 0)), 1.3 * s, 0.6); }); }
  for (const k of ['coat', 'plume']) M[k].emissiveNode = vec3(0.9, 0.35, 0.2).mul(hurt); // 맞으면 번쩍
  // 화살이 맞는 곳(세계 좌표)
  const w = (b, x = 0, y = 0, z = 0) => V(x, y, z).applyMatrix4(by[b].matrixWorld), spots = () => [['head', w('head', 0, 0.2, 1.3), 0.42], ['neck2', w('neck1', 0, 0.8, 0.3), 0.4], ['root', w('root', 0, -0.2, 2.6), 0.62], ['croup', w('croup', 0, 0, -0.6), 0.6], ...['L', 'R'].flatMap(s => [['w0' + s, w('w1' + s), 0.42], ['w2' + s, w('w2' + s), 0.4]])].map(([n, p, r]) => [n, p, r * size]);
  return { horse: body, swirl, by, geo, M, C, J, pos, S: S0, pose, spots, place, ride, tack, far: 7, fly: true, home: V(0, 6.75 + UPY - J.root[1], -0.3 - J.root[2]), get alt() { return C.h; }, soar(on) { soar = on; }, get soaring() { return soar; }, hit() { hurt.value = 1; }, busy: () => false, blowing: () => gust.k.value,
    set(o) { if ('size' in o) { size = o.size; body.scale.setScalar(0.1 * size); } if ('want' in o) want = o.want; if ('dash' in o) dash = o.dash; if ('turn' in o) turn2 = o.turn; if ('yaw' in o) C.yaw = o.yaw; }, stop() { spd = 0; want = 0; dash = turn2 = 0; soar = false; C.roll = 0; } };
}
