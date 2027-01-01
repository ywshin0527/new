// 바위 코뿔소: 보스이면서 나중에는 펫. 어디로 갈지는 바깥(set)에서 정한다.
import * as THREE from 'three/webgpu';
import { attribute, texture, uv, vec3, vec4, smoothstep, positionGeometry, cameraProjectionMatrix, cameraViewMatrix, varying, saturate, uniform } from 'three/tsl';
import { makeRhino, makeSkeleton, J, EYE, hp } from './body.js';
import { materials, U } from './look.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), { clamp, lerp } = THREE.MathUtils, ss = (a, b, x) => THREE.MathUtils.smoothstep(x, a, b), TAU = Math.PI * 2;
export const HIT = 1.62;

export async function rhinoRig(scene, res, HM, tick, onStep) { // HM: 말에게 쓴 가죽과 천 재질
  const M = materials(), geo = await makeRhino(res, tick), { bones, by, skeleton } = makeSkeleton(), deer = new THREE.Group(), part = {}; deer.scale.setScalar(0.1); deer.add(bones[0]); scene.add(deer); M.sprout = M.rock; M.blanket = HM.blanket; M.tack = HM.tack;
  for (const k in geo) { const m = part[k] = new THREE.SkinnedMesh(geo[k], M[k]); m.bind(skeleton, new THREE.Matrix4()); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; deer.add(m); }
  const put = (b, m, x, y, z, r) => { m.position.set(x, y, z).sub(r); m.traverse(o => { o.castShadow = o.receiveShadow = true; }); by[b].add(m); return m; }, R0 = V(...J.root), HP = V(...hp(0, 0, 0));
  for (const k of [1, -1]) put('head', new THREE.Mesh(new THREE.SphereGeometry(0.26, 28, 20), M.eye), EYE[0] * k, EYE[1], EYE[2], HP);
  // 등자
  const stir = [1, -1].map(k => { const g = new THREE.Group(), s = new THREE.Mesh(new THREE.BoxGeometry(0.09, 3.4, 0.42), HM.strap); s.position.y = -1.7; const a = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.06, 8, 24, Math.PI).scale(1, 1.15, 1), HM.steel); a.position.y = -4.17; const t = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.09, 0.45), HM.steel); t.position.y = -4.17; const q = new THREE.Group(); q.add(a, t); g.add(s, q); g.rotation.order = 'ZXY'; put('root', g, 2.75 * k, 12.3, 1.35, R0); g.userData.k = k; return g; });
  const bit = [1, -1].map(k => put('head', new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.04, 8, 24).rotateY(Math.PI / 2), HM.steel), 1.0 * k, ...hp(0, 4.2, -0.95).slice(1), HP));
  // 고삐: 재갈에서 안장까지 늘어진 끈
  const reinM = []; const RN = 22, RS = 6, reins = [1, -1].map(() => { const g = new THREE.BufferGeometry(), ix = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((RN + 1) * RS * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array((RN + 1) * RS * 3), 3)); for (let i = 0; i < RN; i++) for (let j = 0; j < RS; j++) { const a = i * RS + j, b = i * RS + (j + 1) % RS; ix.push(a, b, a + RS, b, b + RS, a + RS); } g.setIndex(ix); const mt = new THREE.MeshStandardNodeMaterial({ color: 0x5a3a1c, roughness: 0.6, side: THREE.DoubleSide }); const m = new THREE.Mesh(g, mt); m.frustumCulled = false; m.castShadow = true; deer.add(m); reinM.push(m); return g; });
  function rein(g, a, b, k, sag) { const P = g.attributes.position, Q = g.attributes.normal, at = t => a.clone().lerp(b, t).add(V(k * 1.35 * Math.sin(Math.PI * t ** 1.7), -sag * 4 * t * (1 - t), 0)); for (let i = 0; i <= RN; i++) { const t = i / RN, c = at(t), d = at(Math.min(1, t + 0.02)).sub(at(Math.max(0, t - 0.02))).normalize(), x = V(1, 0, 0).addScaledVector(d, -d.x).normalize(), y = V().crossVectors(d, x); for (let j = 0; j < RS; j++) { const q = j / RS * TAU, n = x.clone().multiplyScalar(Math.cos(q)).addScaledVector(y, Math.sin(q)), z = i * RS + j; P.setXYZ(z, c.x + x.x * Math.cos(q) * 0.03 + y.x * Math.sin(q) * 0.085, c.y + x.y * Math.cos(q) * 0.03 + y.y * Math.sin(q) * 0.085, c.z + x.z * Math.cos(q) * 0.03 + y.z * Math.sin(q) * 0.085); Q.setXYZ(z, n.x, n.y, n.z); } } P.needsUpdate = Q.needsUpdate = true; }
  // 흙먼지
  const DN = 90, dg = new THREE.InstancedBufferGeometry(), pq = new THREE.PlaneGeometry(1, 1); dg.index = pq.index; dg.setAttribute('position', pq.attributes.position); dg.setAttribute('uv', pq.attributes.uv); dg.instanceCount = DN; const da = new THREE.InstancedBufferAttribute(new Float32Array(DN * 4), 4), db = new THREE.InstancedBufferAttribute(new Float32Array(DN * 2), 2); dg.setAttribute('pa', da); dg.setAttribute('pb', db);
  const dm = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }), A = attribute('pa', 'vec4'), Bq = attribute('pb', 'vec2'); dm.vertexNode = cameraProjectionMatrix.mul(cameraViewMatrix.mul(vec4(A.xyz, 1)).add(vec4(positionGeometry.xy.mul(Bq.x), 0, 0)));
  { const age = varying(A.w), sd = varying(Bq.y), sf = saturate(uv().sub(0.5).length().mul(2).oneMinus()); dm.colorNode = vec3(0.36, 0.3, 0.2); dm.opacityNode = smoothstep(0.15, 0.8, sf.add(texture(M.C, uv().mul(0.45).add(sd)).r.sub(0.5))).mul(age.oneMinus()).mul(age.oneMinus()).mul(0.3); }
  const dust = new THREE.Mesh(dg, dm); dust.frustumCulled = false; scene.add(dust); const dv = new Float32Array(DN * 3), dl = new Float32Array(DN).fill(9); let di = 0;
  const puff = (p, v) => { for (let n = 0; n < 3; n++) { const i = di++ % DN; dl[i] = 0; da.array.set([p.x, 0.05, p.z, 0], i * 4); db.array.set([0.1, Math.random() * 9], i * 2); dv.set([v.x + (Math.random() - 0.5) * 0.8, 0.35 + Math.random() * 0.8, v.z + (Math.random() - 0.5) * 0.8], i * 3); } };

  let yaw = 0, dash = 0, turn = 0, size = 1; const pos = V(), S0 = {}, hurt = uniform(0); const place = () => { deer.position.copy(pos); deer.rotation.y = yaw; }; place();
  M.coat.emissiveNode = vec3(0.9, 0.35, 0.2).mul(hurt); // 맞으면 번쩍
  /* ---- 걸음: 발굽이 갈 곳을 정하면 다리 관절은 계산한다 ---- */
  const inv = new THREE.Matrix4(), wp = b => V().setFromMatrixPosition(b.matrixWorld).applyMatrix4(inv), ang = (y, z) => Math.atan2(-z, -y);
  const LEG = {}; for (const q of ['F', 'H']) { const p = J[q], seg = i => [p[i + 1][1] - p[i][1], p[i + 1][2] - p[i][2]], s = [0, 1, 2].map(seg); LEG[q] = { l: s.map(v => Math.hypot(...v)), a: s.map(v => ang(...v)), f: p[3], bend: q === 'F' ? -1 : 1 }; }
  const G = { walk: { T: 1.15, duty: 0.65, len: 6.4, lift: 1.0, off: { HL: 0, FL: 0.24, HR: 0.5, FR: 0.74 }, fold: [0.75, 0.45] }, run: { T: 0.46, duty: 0.3, len: 10.6, lift: 2.0, off: { HR: 0, HL: 0.13, FR: 0.38, FL: 0.52 }, fold: [1.1, 0.8] } };
  // 바깥에서 정하는 값. low 몸을 낮춤, nod 고개 숙임, stun 비틀거림, glow 뿔의 빛
  const ctl = { low: 0, nod: 0, stun: 0, glow: 0 };
  let want = 0, w = 0, g = 0, ph = 0, T = 0, rear = -1, rate = 1, hit = false, speed = 0, onHit = null; const last4 = {};
  function pose(dt) {
    T += dt; U.t.value = T; hurt.value = Math.max(0, hurt.value - dt * 5); const wt = rear >= 0 ? 0 : want;
    w += clamp((wt > 0 ? 1 : 0) - w, -dt * 3.2, dt * 3.2); g += clamp((wt > 1 ? 1 : 0) - g, -dt * 1.7, dt * 1.6); if (w === 0) g = wt > 1 ? g : 0;
    const E = ss(0, 1, w), Q = ss(0, 1, g), mx = (a, b) => lerp(a, b, Q), per = mx(G.walk.T, G.run.T), duty = mx(G.walk.duty, G.run.duty), len = mx(G.walk.len, G.run.len) * (0.35 + 0.65 * E), lift = mx(G.walk.lift, G.run.lift);
    if (w > 0) ph = (ph + dt * (1 + 0.4 * dash) / per) % 1; speed = E * len / (duty * per) * 0.1 * size * (1 + 0.95 * dash); yaw += turn * dt; pos.x += Math.sin(yaw) * speed * dt; pos.z += Math.cos(yaw) * speed * dt; place();
    // 앞발 들기
    if (rear >= 0) { rear += dt * rate; if (rear > HIT && !hit) { hit = true; const s = Math.sin(yaw), c = Math.cos(yaw); for (const k of [0.32, 0, -0.32]) puff(V(pos.x + s * 0.9 + c * k, 0, pos.z + c * 0.9 - s * k), V(s + c * k * 3, 0, c - s * k * 3)); onHit?.(); } if (rear > 3.4) rear = -1; } const up = rear < 0 ? 0 : ss(0.25, 0.95, rear) * (1 - ss(1.42, HIT, rear) ** 1.5), dip = rear < 0 ? 0 : ss(0, 0.25, rear) * (1 - ss(0.25, 0.7, rear)) + 2.2 * ss(HIT - 0.1, HIT + 0.06, rear) * (1 - ss(HIT + 0.1, HIT + 0.9, rear)), bow = rear < 0 ? 0 : ss(HIT - 0.15, HIT + 0.05, rear) * (1 - ss(2.5, 3.3, rear));
    U.glow.value = ctl.glow + (rear < 0 ? 0 : ss(0.2, 1.3, rear) * (1 - ss(2.5, 3.4, rear)) * (1 + 0.25 * Math.sin(T * 13)));
    const S = x => Math.sin(TAU * x), C = x => Math.cos(TAU * x), br = Math.sin(T * 1.5), run = E * Q, wk = E * (1 - Q);
    const pitch = run * 0.075 * S(ph - 0.22) + wk * 0.012 * S(ph * 2) - up * 0.4 + dip * 0.06, bob = run * (0.8 * C(ph - 0.86) - 0.1) + wk * 0.1 * C(ph * 2 - 0.1) - 0.12 - dip * 0.5 - ctl.low * 2.6 - ctl.stun * 2.2, c0 = V(0, 11.0, -4.4), p0 = V(...J.root).sub(c0), cp = Math.cos(pitch), sp = Math.sin(pitch), k = up > 0 ? 1 : 0;
    by.root.position.set(0, J.root[1] + bob, J.root[2]); if (k) by.root.position.set(0, c0.y + p0.y * cp - p0.z * sp + bob - up * 0.55, c0.z + p0.y * sp + p0.z * cp + up * 0.5);
    by.root.rotation.set(pitch, 0, -0.1 * run * turn + 0.09 * ctl.stun * Math.sin(T * 2.4) + 0.018 * wk * S(ph) + 0.006 * br * (1 - E)); by.croup.rotation.set(run * 0.13 * S(ph - 0.68) + up * 0.12, 0.03 * wk * S(ph), 0); by.root.scale.setScalar(1 + 0.004 * br);
    // 목과 머리
    const look = (1 - E) * (0.22 * Math.sin(T * 0.42) + 0.1 * Math.sin(T * 0.97)), nod = wk * 0.035 * S(ph * 2 + 0.2) + run * 0.055 * S(ph - 0.05) + (1 - E) * 0.02 * br; let sum = pitch;
    for (let i = 0; i < 4; i++) { const r = [0.03, 0.02, 0.01, 0][i] * wk + run * [0.17, 0.1, 0.05, 0.02][i] + nod - up * [0.02, 0.02, -0.1, -0.16][i] + bow * [0.3, 0.22, 0.14, 0.1][i] + ctl.nod * [0.42, 0.34, 0.22, 0.12][i] + ctl.stun * 0.2; by['neck' + i].rotation.set(r, look * 0.3 + clamp(turn, -2, 2) * 0.06, 0.08 * ctl.stun * Math.sin(T * 3 + i)); sum += r; }
    by.head.rotation.set(-0.5 * sum - run * 0.1 + bow * 0.12 + ctl.nod * 0.25 + 0.03 * Math.sin(T * 0.8) - up * 0.12 + 0.02 * S(ph * 2), look * 0.25, 0.04 * Math.sin(T * 0.6) * (1 - E) + 0.12 * up * Math.sin(rear * 9));
    for (const [s, m] of [['L', 1], ['R', -1]]) { const tw = Math.max(0, Math.sin(T * 0.7 + m * 1.3) - 0.72) * 2.2; by['ear' + s].rotation.set(-0.3 * run - up * 0.3 + tw * 0.25 * (1 - E), m * (0.55 * run + 0.4 * up + bow * 0.3 - tw * 0.6 * (1 - E)), m * -0.12 * run); }
    { const fl = Math.max(0, Math.sin(T * 0.6)) ** 6 * (1 - E); for (let i = 0; i < 6; i++) by['tail' + i].rotation.set((i < 2 ? 0.55 : 0.1) * run + (i ? 0.03 : 0.1) * wk + 0.12 * up, 0, 0.16 * fl * Math.sin(T * 19 - i * 0.4) + 0.04 * wk * S(ph - i * 0.1)); }
    // 다리
    deer.updateMatrixWorld(true); inv.copy(deer.matrixWorld).invert();
    for (const q of ['F', 'H']) for (const s of ['L', 'R']) {
      const L = LEG[q], n = q + s, fr = q === 'F', off = lerp(G.walk.off[n], G.run.off[n] + (n === 'FL' || n === 'HR' ? 0 : 0), Q), p = ((ph - off) % 1 + 1) % 1, st = p < duty, u = st ? p / duty : (p - duty) / (1 - duty), fold = mx(G.walk.fold[fr ? 0 : 1], G.run.fold[fr ? 0 : 1]);
      let x, y, can, hoof; const bias = fr ? 0.6 : 0.2;
      if (st) { x = len * (0.5 - u); y = ss(0.62, 1, u) * 0.55; can = lerp(-0.2, fr ? 0.42 : 0.5, u); hoof = ss(0.62, 1, u) * 0.75; }
      else { const e = u * u * (3 - 2 * u); x = len * (e - 0.5); y = 0.55 * (1 - ss(0, 0.3, u)) + lift * Math.sin(Math.PI * Math.pow(u, 0.85)) ** 1.3 * (fr ? 1 : 0.85); can = lerp(fr ? 0.42 : 0.5, -0.2, e) + fold * Math.sin(Math.PI * Math.min(1, u * 1.12)); hoof = lerp(0.75, -0.08, ss(0.35, 1, u)) + 0.95 * Math.sin(Math.PI * u) * mx(0.5, 1); }
      const foot = V(L.f[0], L.f[1] + y * E, L.f[2] + (x + bias) * E); can = L.a[2] + can * E; hoof *= E;
      if (fr && up > 0) { const paw = Math.sin(rear * 8.5 + (s === 'L' ? 0 : 2.4)), sh = wp(by['F0' + s]); foot.lerp(V(foot.x, sh.y - 3.3 + paw * 0.9, sh.z + 3.6 + paw * 0.8), up); can = lerp(can, 1.0 + paw * 0.35, up); hoof = lerp(hoof, 1.35 + paw * 0.3, up); } else if (!fr && up > 0) foot.z += up * 1.3;
      if (st && !last4[n] && E > 0.7) { onStep?.(Q); const f = V(foot.x * (s === 'L' ? 1 : -1), 0, foot.z).applyMatrix4(deer.matrixWorld); if (Q > 0.5) puff(f, V(-Math.sin(yaw), 0, -Math.cos(yaw)).multiplyScalar(speed * 0.12)); } last4[n] = st;
      const H = wp(by[n[0] + '0' + s]), ky = foot.y + Math.cos(can) * L.l[2], kz = foot.z + Math.sin(can) * L.l[2]; let dy = ky - H.y, dz = kz - H.z; const dd = clamp(Math.hypot(dy, dz), 1, (L.l[0] + L.l[1]) * 0.998), th = ang(dy, dz), co = clamp((L.l[0] ** 2 + dd * dd - L.l[1] ** 2) / (2 * L.l[0] * dd), -1, 1), a0 = th - L.bend * Math.acos(co), ey = -Math.cos(a0) * L.l[0], ez = -Math.sin(a0) * L.l[0], tx = -Math.cos(th) * dd, tz = -Math.sin(th) * dd, a1 = ang(tx - ey, tz - ez);
      const base = pitch + (fr ? 0 : by.croup.rotation.x), d = [a0 - L.a[0], a1 - L.a[1], can - L.a[2], hoof * 0.75 - (st ? 0.16 * Math.sin(Math.PI * u) * run : 0), hoof]; let pr = base; d.forEach((v, i) => { by[`${q}${i}${s}`].rotation.x = v - pr; pr = v; });
    }
    // 털
    const v = speed; U.wind.value.lerp(V(-0.25 + 0.15 * Math.sin(T * 0.9), run * (0.75 + 0.55 * S(ph + 0.1)) + up * 0.4, -v * 0.17 - 0.1), Math.min(1, dt * 8)); U.at.value.copy(pos);
    for (let i = 0; i < DN; i++) { if (dl[i] > 1.1) { db.array[i * 2] = 0; continue; } dl[i] += dt; const a = Math.min(1, dl[i] / 1.1); for (let j = 0; j < 3; j++) { dv[i * 3 + j] *= Math.exp(-2.2 * dt); da.array[i * 4 + j] += dv[i * 3 + j] * dt; } da.array[i * 4 + 3] = a; db.array[i * 2] = 0.12 + 0.75 * Math.sqrt(a); } da.needsUpdate = db.needsUpdate = true;
    stir.forEach(m => m.rotation.set(0.02 * run * S(ph - 0.2), 0, m.userData.k * 0.24)); Object.assign(S0, { E, run, wk, pitch, ph, speed, yaw, per }); deer.updateMatrixWorld(true);
  }
  // 고삐 끝: 말 탄 사람의 손(세계 좌표)이나 안장 앞머리(k = 1)
  function tack(hand, k) {
    inv.copy(deer.matrixWorld).invert(); const pm = V(0, 15.5, 2.95).sub(R0).applyMatrix4(by.root.matrixWorld).lerp(hand, 1 - k).applyMatrix4(inv);
    bit.forEach((b, i) => { const s = i ? -1 : 1; rein(reins[i], wp(b), pm.clone().add(V(0.1 * s, 0, 0)), s, 0.55 + 0.5 * k + 0.12 * Math.sin(TAU * ph * 2) * S0.E); });
  }
  const ride = on => { part.sprout.visible = !on; for (const m of [part.blanket, part.tack, ...stir, ...bit, ...reinM]) m.visible = on; }; ride(false);
  const wv = (b, x = 0, y = 0, z = 0) => V(x, y, z).applyMatrix4(by[b].matrixWorld), spots = () => [['head', wv('head', 0, -0.2, 1.6), 0.46 * size], ['neck1', wv('neck1', 0, 0.6, 0.5), 0.6 * size], ['root', wv('root', 0, 0, 2.6), 0.8 * size], ['root', wv('root', 0, 0.2, 0), 0.8 * size], ['croup', wv('croup', 0, 0, -1.2), 0.78 * size]];
  return { horse: deer, by, geo, M, U, J, C: ctl, pos, S: S0, pose, tack, puff, place, ride, spots, hit() { hurt.value = 1; }, busy: () => rear >= 0, stomp(r, f) { if (rear >= 0) return false; rear = 0; rate = r; hit = false; onHit = f; return true; }, calm() { rear = -1; }, set(o) { if ('size' in o) { size = o.size; deer.scale.setScalar(0.1 * size); } if ('want' in o) want = o.want; if ('dash' in o) dash = o.dash; if ('turn' in o) turn = o.turn; if ('yaw' in o) yaw = o.yaw; }, stop() { w = g = 0; want = 0; dash = turn = 0; rear = -1; } };
}
