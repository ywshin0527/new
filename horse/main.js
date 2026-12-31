import * as THREE from 'three/webgpu';
import { pass, texture, attribute, uv, vec3, vec4, float, smoothstep, positionWorld, positionGeometry, cameraProjectionMatrix, cameraViewMatrix, varying, saturate } from 'three/tsl';
import { bloom } from './vendor/BloomNode.js';
import { OrbitControls } from './vendor/OrbitControls.js';
import { makeHorse, makeSkeleton, J, EYE, hp } from './body.js';
import { materials, makeGrass, U } from './look.js';

const $ = s => document.querySelector(s), V = (x, y, z) => new THREE.Vector3(x, y, z), { clamp, lerp } = THREE.MathUtils, ss = (a, b, x) => THREE.MathUtils.smoothstep(x, a, b), TAU = Math.PI * 2;
const phone = matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 820, bar = v => { $('#bar i').style.width = v * 100 + '%'; };

async function start() {
  const renderer = new THREE.WebGPURenderer({ antialias: true, canvas: $('canvas') }); await renderer.init();
  let dpr = Math.min(devicePixelRatio, phone ? 1.5 : 2);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.05, 120), ld = new THREE.TextureLoader();
  const [sky, gd] = await Promise.all(['field', 'ground'].map(n => ld.loadAsync(`./${n}.jpg`)));
  sky.mapping = THREE.EquirectangularReflectionMapping; sky.colorSpace = gd.colorSpace = THREE.SRGBColorSpace; gd.wrapS = gd.wrapT = THREE.RepeatWrapping; gd.anisotropy = 8;
  scene.background = scene.environment = sky; scene.backgroundIntensity = 0.8; scene.environmentIntensity = 1.0;
  const sunDir = V(0.752, 0.45, 0.554).normalize(), sun = new THREE.DirectionalLight(0xffdcae, 4.4); sun.castShadow = true; sun.shadow.mapSize.set(phone ? 1024 : 2048, phone ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -2.3, right: 2.3, top: 2.3, bottom: -2.3, near: 1, far: 14 }); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.008; scene.add(sun, sun.target);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(40, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardNodeMaterial({ transparent: true, roughness: 0.95 }));
  floor.material.colorNode = texture(gd, positionWorld.xz.mul(0.45)).rgb.mul(vec3(0.5, 0.74, 0.3)); floor.material.opacityNode = smoothstep(5, 13, positionWorld.xz.sub(U.at.xz).length()).oneMinus(); floor.receiveShadow = true; scene.add(floor); bar(0.06);

  const M = materials(), geo = await makeHorse(phone, v => bar(0.08 + v * 0.85)), { bones, by, skeleton } = makeSkeleton(), horse = new THREE.Group(); horse.scale.setScalar(0.1); horse.add(bones[0]); scene.add(horse);
  for (const k in geo) { const m = new THREE.SkinnedMesh(geo[k], M[k]); m.bind(skeleton, new THREE.Matrix4()); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; horse.add(m); }
  scene.add(makeGrass(phone ? 12000 : 48000, phone ? 6 : 8, M.C));
  const put = (b, m, x, y, z, r) => { m.position.set(x, y, z).sub(r); m.traverse(o => { o.castShadow = o.receiveShadow = true; }); by[b].add(m); return m; }, R0 = V(...J.root), HP = V(...hp(0, 0, 0));
  for (const k of [1, -1]) put('head', new THREE.Mesh(new THREE.SphereGeometry(0.33, 28, 20), M.eye), EYE[0] * k, EYE[1], EYE[2], HP);
  // 짐: 안장 뒤에 돌돌 만 담요
  const roll = new THREE.Group(), cap = new THREE.CapsuleGeometry(0.52, 2.5, 10, 28).rotateZ(Math.PI / 2); roll.add(new THREE.Mesh(cap, M.roll)); for (const x of [-0.8, 0.8]) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.535, 0.055, 8, 28).rotateY(Math.PI / 2), M.strap); t.position.x = x; const b = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.035, 6, 4), M.metal); b.position.set(x, 0.38, -0.42); b.rotation.set(0.7, 0, 0.78); roll.add(t, b); } put('root', roll, 0, 14.72, -1.32, R0);
  // 등자
  const stir = [1, -1].map(k => { const g = new THREE.Group(), s = new THREE.Mesh(new THREE.BoxGeometry(0.09, 3.6, 0.42), M.strap); s.position.y = -1.8; const a = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.06, 8, 24, Math.PI).rotateY(0), M.steel); a.position.y = -4.15; const t = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.09, 0.4), M.steel); t.position.y = -4.17; const q = new THREE.Group(); q.add(a, t); g.add(s, q); g.rotation.order = 'ZXY'; put('root', g, 1.98 * k, 12.6, 1.35, R0); g.userData.k = k; return g; });
  const bit = [1, -1].map(k => put('head', new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.04, 8, 24).rotateY(Math.PI / 2), M.steel), 0.53 * k, ...hp(0, 4.3, -0.72).slice(1), HP));
  // 고삐: 재갈에서 안장까지 늘어진 끈
  const RN = 22, RS = 6, reins = [1, -1].map(() => { const g = new THREE.BufferGeometry(), ix = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((RN + 1) * RS * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array((RN + 1) * RS * 3), 3)); for (let i = 0; i < RN; i++) for (let j = 0; j < RS; j++) { const a = i * RS + j, b = i * RS + (j + 1) % RS; ix.push(a, b, a + RS, b, b + RS, a + RS); } g.setIndex(ix); const mt = new THREE.MeshStandardNodeMaterial({ color: 0x3a2213, roughness: 0.6, side: THREE.DoubleSide }); const m = new THREE.Mesh(g, mt); m.frustumCulled = false; m.castShadow = true; horse.add(m); return g; });
  function rein(g, a, b, k, sag) { const P = g.attributes.position, Q = g.attributes.normal, at = t => a.clone().lerp(b, t).add(V(k * 1.35 * Math.sin(Math.PI * t ** 1.7), -sag * 4 * t * (1 - t), 0)); for (let i = 0; i <= RN; i++) { const t = i / RN, c = at(t), d = at(Math.min(1, t + 0.02)).sub(at(Math.max(0, t - 0.02))).normalize(), x = V(1, 0, 0).addScaledVector(d, -d.x).normalize(), y = V().crossVectors(d, x); for (let j = 0; j < RS; j++) { const q = j / RS * TAU, n = x.clone().multiplyScalar(Math.cos(q)).addScaledVector(y, Math.sin(q)), z = i * RS + j; P.setXYZ(z, c.x + x.x * Math.cos(q) * 0.03 + y.x * Math.sin(q) * 0.085, c.y + x.y * Math.cos(q) * 0.03 + y.y * Math.sin(q) * 0.085, c.z + x.z * Math.cos(q) * 0.03 + y.z * Math.sin(q) * 0.085); Q.setXYZ(z, n.x, n.y, n.z); } } P.needsUpdate = Q.needsUpdate = true; }
  // 흙먼지
  const DN = 90, dg = new THREE.InstancedBufferGeometry(), pq = new THREE.PlaneGeometry(1, 1); dg.index = pq.index; dg.setAttribute('position', pq.attributes.position); dg.setAttribute('uv', pq.attributes.uv); dg.instanceCount = DN; const da = new THREE.InstancedBufferAttribute(new Float32Array(DN * 4), 4), db = new THREE.InstancedBufferAttribute(new Float32Array(DN * 2), 2); dg.setAttribute('pa', da); dg.setAttribute('pb', db);
  const dm = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }), A = attribute('pa', 'vec4'), Bq = attribute('pb', 'vec2'); dm.vertexNode = cameraProjectionMatrix.mul(cameraViewMatrix.mul(vec4(A.xyz, 1)).add(vec4(positionGeometry.xy.mul(Bq.x), 0, 0)));
  { const age = varying(A.w), sd = varying(Bq.y), sf = saturate(uv().sub(0.5).length().mul(2).oneMinus()); dm.colorNode = vec3(0.36, 0.3, 0.2); dm.opacityNode = smoothstep(0.15, 0.8, sf.add(texture(M.C, uv().mul(0.45).add(sd)).r.sub(0.5))).mul(age.oneMinus()).mul(age.oneMinus()).mul(0.3); }
  const dust = new THREE.Mesh(dg, dm); dust.frustumCulled = false; scene.add(dust); const dv = new Float32Array(DN * 3), dl = new Float32Array(DN).fill(9); let di = 0;
  const puff = (p, v) => { for (let n = 0; n < 3; n++) { const i = di++ % DN; dl[i] = 0; da.array.set([p.x, 0.05, p.z, 0], i * 4); db.array.set([0.1, Math.random() * 9], i * 2); dv.set([v.x + (Math.random() - 0.5) * 0.8, 0.35 + Math.random() * 0.8, v.z + (Math.random() - 0.5) * 0.8], i * 3); } };

  const ctl = new OrbitControls(camera, renderer.domElement); ctl.enableDamping = true; ctl.enablePan = false; ctl.minDistance = 1.6; ctl.maxDistance = 14; ctl.maxPolarAngle = 1.55;
  const post = new THREE.PostProcessing(renderer), sc = pass(scene, camera), col = sc.getTextureNode(); post.outputNode = col.add(bloom(col, 0.1, 0.6, 1.0));
  let touched = false; ctl.addEventListener('start', () => { touched = true; });
  const RAD = 17; let yaw = 0.42; const cen = V(Math.cos(yaw) * RAD, 0, -Math.sin(yaw) * RAD), pos = V();   // 큰 원을 그리며 달린다
  const place = () => { pos.set(cen.x - Math.cos(yaw) * RAD, 0, cen.z + Math.sin(yaw) * RAD); horse.position.copy(pos); horse.rotation.y = yaw; };
  const VIEW = 0.98, CY = 1.12, seat0 = a => { const d = 7.4 / Math.min(1, camera.aspect / 1.35); camera.position.copy(pos).add(V(Math.sin(yaw + a) * d, 1.5, Math.cos(yaw + a) * d)); ctl.target.copy(pos).add(V(Math.sin(yaw) * 0.22, CY, Math.cos(yaw) * 0.22)); ctl.update(); };
  function size(j) { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); if (j && !touched) seat0(VIEW); }
  place(); addEventListener('resize', () => size(true)); size(true);

  /* ---- 걸음: 발굽이 갈 곳을 정하면 다리 관절은 계산한다 ---- */
  const inv = new THREE.Matrix4(), wp = b => V().setFromMatrixPosition(b.matrixWorld).applyMatrix4(inv), ang = (y, z) => Math.atan2(-z, -y);
  const LEG = {}; for (const q of ['F', 'H']) { const p = J[q], seg = i => [p[i + 1][1] - p[i][1], p[i + 1][2] - p[i][2]], s = [0, 1, 2].map(seg); LEG[q] = { l: s.map(v => Math.hypot(...v)), a: s.map(v => ang(...v)), f: p[3], bend: q === 'F' ? -1 : 1 }; }
  const G = { walk: { T: 1.08, duty: 0.63, len: 8.6, lift: 1.5, off: { HL: 0, FL: 0.24, HR: 0.5, FR: 0.74 }, fold: [0.75, 0.45] }, run: { T: 0.5, duty: 0.27, len: 14.5, lift: 3.6, off: { HR: 0, HL: 0.13, FR: 0.38, FL: 0.52 }, fold: [1.75, 1.15] } };
  let want = 0, w = 0, g = 0, ph = 0, T = 0, rear = -1, autoAt = 3, speed = 0; const last4 = {}, rearUp = () => { if (rear < 0) rear = 0; autoAt = Infinity; };
  function pose(dt) {
    T += dt; U.t.value = T; if (T > autoAt) { if (want === 0) rear = 0; autoAt = Infinity; }
    w += clamp((want > 0 ? 1 : 0) - w, -dt * 1.6, dt * 2.2); g += clamp((want > 1 ? 1 : 0) - g, -dt * 0.9, dt * 0.8); if (w === 0) g = want > 1 ? g : 0;
    const E = ss(0, 1, w), Q = ss(0, 1, g), mx = (a, b) => lerp(a, b, Q), per = mx(G.walk.T, G.run.T), duty = mx(G.walk.duty, G.run.duty), len = mx(G.walk.len, G.run.len) * (0.35 + 0.65 * E), lift = mx(G.walk.lift, G.run.lift);
    if (w > 0) ph = (ph + dt / per) % 1; speed = E * len / (duty * per) * 0.1; const was = yaw; yaw += speed * dt / RAD; const old = pos.clone(); place();
    { const o = camera.position.clone().sub(ctl.target).applyAxisAngle(V(0, 1, 0), yaw - was), t = ctl.target.clone().sub(old).applyAxisAngle(V(0, 1, 0), yaw - was); ctl.target.copy(pos).add(t); camera.position.copy(ctl.target).add(o); }
    // 앞발 들기
    if (rear >= 0) { rear += dt; if (rear > 3.0) rear = -1; } const up = rear < 0 ? 0 : ss(0.25, 0.95, rear) * (1 - ss(1.75, 2.55, rear)), dip = rear < 0 ? 0 : ss(0, 0.25, rear) * (1 - ss(0.25, 0.7, rear)) + ss(2.4, 2.6, rear) * (1 - ss(2.6, 3.0, rear));
    const S = x => Math.sin(TAU * x), C = x => Math.cos(TAU * x), br = Math.sin(T * 1.5), run = E * Q, wk = E * (1 - Q);
    const pitch = run * 0.075 * S(ph - 0.22) + wk * 0.012 * S(ph * 2) - up * 0.72 + dip * 0.06, bob = run * (0.55 * C(ph - 0.86) - 0.2) + wk * 0.1 * C(ph * 2 - 0.1) - 0.12 - dip * 0.5, c0 = V(0, 11.0, -4.4), p0 = V(...J.root).sub(c0), cp = Math.cos(pitch), sp = Math.sin(pitch), k = up > 0 ? 1 : 0;
    by.root.position.set(0, J.root[1] + bob, J.root[2]); if (k) by.root.position.set(0, c0.y + p0.y * cp - p0.z * sp + bob - up * 0.55, c0.z + p0.y * sp + p0.z * cp + up * 0.5);
    by.root.rotation.set(pitch, 0, -0.07 * run + 0.018 * wk * S(ph) + 0.006 * br * (1 - E)); by.croup.rotation.set(run * 0.13 * S(ph - 0.68) + up * 0.12, 0.03 * wk * S(ph), 0); by.root.scale.setScalar(1 + 0.004 * br);
    // 목과 머리
    const look = (1 - E) * (0.22 * Math.sin(T * 0.42) + 0.1 * Math.sin(T * 0.97)), nod = wk * 0.035 * S(ph * 2 + 0.2) + run * 0.055 * S(ph - 0.05) + (1 - E) * 0.02 * br; let sum = pitch;
    for (let i = 0; i < 4; i++) { const r = [0.03, 0.02, 0.01, 0][i] * wk + run * [0.17, 0.1, 0.05, 0.02][i] + nod - up * [0.02, 0.02, -0.12, -0.2][i]; by['neck' + i].rotation.set(r, look * 0.3 + run * 0.02, 0); sum += r; }
    by.head.rotation.set(-0.45 * sum - run * 0.14 + 0.03 * Math.sin(T * 0.8) - up * 0.12 + 0.02 * S(ph * 2), look * 0.25, 0.04 * Math.sin(T * 0.6) * (1 - E) + 0.12 * up * Math.sin(rear * 9));
    for (const [s, m] of [['L', 1], ['R', -1]]) { const tw = Math.max(0, Math.sin(T * 0.7 + m * 1.3) - 0.72) * 2.2; by['ear' + s].rotation.set(-0.75 * run - up * 0.7 + tw * 0.2 * (1 - E), m * tw * (1 - E), 0); }
    for (let i = 0; i < 6; i++) { const sw = Math.max(0, Math.sin(T * 0.55)) ** 3 * (1 - E); by['tail' + i].rotation.set((i ? 0.13 : 0.42) * run * (i > 3 ? 0.6 : 1) + 0.045 * run * S(ph - i * 0.11) + (i ? 0.02 : 0.1) * wk + 0.05 * up, 0, (0.05 + 0.13 * sw) * Math.sin(T * (1.3 + 2.2 * sw * 0) - i * 0.5) + 0.05 * wk * S(ph - i * 0.1)); }
    // 다리
    horse.updateMatrixWorld(true); inv.copy(horse.matrixWorld).invert();
    for (const q of ['F', 'H']) for (const s of ['L', 'R']) {
      const L = LEG[q], n = q + s, fr = q === 'F', off = lerp(G.walk.off[n], G.run.off[n] + (n === 'FL' || n === 'HR' ? 0 : 0), Q), p = ((ph - off) % 1 + 1) % 1, st = p < duty, u = st ? p / duty : (p - duty) / (1 - duty), fold = mx(G.walk.fold[fr ? 0 : 1], G.run.fold[fr ? 0 : 1]);
      let x, y, can, hoof; const bias = fr ? 0.6 : 0.2;
      if (st) { x = len * (0.5 - u); y = ss(0.62, 1, u) * 0.55; can = lerp(-0.2, fr ? 0.42 : 0.5, u); hoof = ss(0.62, 1, u) * 0.75; }
      else { const e = u * u * (3 - 2 * u); x = len * (e - 0.5); y = 0.55 * (1 - ss(0, 0.3, u)) + lift * Math.sin(Math.PI * Math.pow(u, 0.85)) ** 1.3 * (fr ? 1 : 0.85); can = lerp(fr ? 0.42 : 0.5, -0.2, e) + fold * Math.sin(Math.PI * Math.min(1, u * 1.12)); hoof = lerp(0.75, -0.08, ss(0.35, 1, u)) + 0.95 * Math.sin(Math.PI * u) * mx(0.5, 1); }
      const foot = V(L.f[0], L.f[1] + y * E, L.f[2] + (x + bias) * E); can = L.a[2] + can * E; hoof *= E;
      if (fr && up > 0) { const paw = Math.sin(rear * 8.5 + (s === 'L' ? 0 : 2.4)), sh = wp(by['F0' + s]); foot.lerp(V(foot.x, sh.y - 3.3 + paw * 0.9, sh.z + 3.6 + paw * 0.8), up); can = lerp(can, 1.0 + paw * 0.35, up); hoof = lerp(hoof, 1.35 + paw * 0.3, up); } else if (!fr && up > 0) foot.z += up * 1.3;
      if (st && !last4[n] && E > 0.7) { const f = V(foot.x * (s === 'L' ? 1 : -1), 0, foot.z).applyMatrix4(horse.matrixWorld); if (Q > 0.5) puff(f, V(-Math.sin(yaw), 0, -Math.cos(yaw)).multiplyScalar(speed * 0.12)); } last4[n] = st;
      const H = wp(by[n[0] + '0' + s]), ky = foot.y + Math.cos(can) * L.l[2], kz = foot.z + Math.sin(can) * L.l[2]; let dy = ky - H.y, dz = kz - H.z; const dd = clamp(Math.hypot(dy, dz), 1, (L.l[0] + L.l[1]) * 0.998), th = ang(dy, dz), co = clamp((L.l[0] ** 2 + dd * dd - L.l[1] ** 2) / (2 * L.l[0] * dd), -1, 1), a0 = th - L.bend * Math.acos(co), ey = -Math.cos(a0) * L.l[0], ez = -Math.sin(a0) * L.l[0], tx = -Math.cos(th) * dd, tz = -Math.sin(th) * dd, a1 = ang(tx - ey, tz - ez);
      const base = pitch + (fr ? 0 : by.croup.rotation.x), d = [a0 - L.a[0], a1 - L.a[1], can - L.a[2], hoof * 0.75 - (st ? 0.16 * Math.sin(Math.PI * u) * run : 0), hoof]; let pr = base; d.forEach((v, i) => { by[`${q}${i}${s}`].rotation.x = v - pr; pr = v; });
    }
    // 고삐, 등자, 갈기
    horse.updateMatrixWorld(true); inv.copy(horse.matrixWorld).invert(); const pm = V(0, 15.25, 2.7).sub(R0).applyMatrix4(by.root.matrixWorld).applyMatrix4(inv); bit.forEach((b, i) => { const a = wp(b), k = i ? -1 : 1; rein(reins[i], a, pm.clone().add(V(0.12 * k, 0, 0)), k, 1.1 + 0.12 * Math.sin(TAU * ph * 2) * E); });
    stir.forEach(m => { const k = m.userData.k; m.rotation.set(run * 0.14 * S(ph - 0.2) + wk * 0.05 * S(ph * 2) + 0.6 * up - pitch * 0.5, 0, k * (0.07 + run * 0.07 * Math.abs(S(ph)))); });
    const v = speed; U.wind.value.lerp(V(-0.25 + 0.15 * Math.sin(T * 0.9), run * (0.75 + 0.55 * S(ph + 0.1)) + up * 0.4, -v * 0.17 - 0.1), Math.min(1, dt * 8)); U.at.value.copy(pos);
    for (let i = 0; i < DN; i++) { if (dl[i] > 1.1) { db.array[i * 2] = 0; continue; } dl[i] += dt; const a = Math.min(1, dl[i] / 1.1); for (let j = 0; j < 3; j++) { dv[i * 3 + j] *= Math.exp(-2.2 * dt); da.array[i * 4 + j] += dv[i * 3 + j] * dt; } da.array[i * 4 + 3] = a; db.array[i * 2] = 0.12 + 0.75 * Math.sqrt(a); } da.needsUpdate = db.needsUpdate = true;
    sun.target.position.copy(pos).add(V(0, 0.9, 0)); sun.position.copy(sun.target.position).addScaledVector(sunDir, 7);
  }

  /* ---- 조작 ---- */
  $('#rear').onclick = rearUp; document.querySelectorAll('[name=gait]').forEach(r => r.onchange = () => { want = +r.value; autoAt = Infinity; });
  addEventListener('keydown', e => { if (e.code === 'Space' && !e.repeat && e.target.name !== 'gait') { e.preventDefault(); rearUp(); } });
  let last = 0, slow = 0, cnt = 0, hold = false; const draw = dt => { pose(dt); ctl.update(); return post.renderAsync(); };
  for (let i = 0; i < 20; i++) pose(1 / 60); bar(0.95); await draw(0.001); bar(1); document.body.classList.add('ready');
  renderer.setAnimationLoop(t => { if (hold) return; const raw = t - last, dt = Math.min(0.05, raw / 1000 || 0.016); last = t; if (raw < 200) { slow += raw; if (++cnt === 60) { if (slow / 60 > 23 && dpr > 0.75) { dpr = Math.max(0.75, dpr * 0.85); size(false); } slow = cnt = 0; } } draw(dt); });
  window.horse = { rearUp, camera, ctl, renderer, post, by, backend: renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL 2', tris: Object.fromEntries(Object.entries(geo).map(([k, g]) => [k, g.index.count / 3])), go(v) { want = v; autoAt = Infinity; }, state: () => ({ speed, yaw, ph, rear }),
    hoofs: () => Object.fromEntries(['FL', 'FR', 'HL', 'HR'].map(n => { const b = by[n[0] + '4' + n[1]]; let m = 9; for (const z of [-0.45, 0.85]) m = Math.min(m, V(0, -0.98, z).applyMatrix4(b.matrixWorld).y * 10); return [n, +m.toFixed(2)]; })),
    step(s, fps = 60) { hold = true; for (let i = 0; i < s * fps; i++) pose(1 / fps); }, async film(s, fps = 60) { hold = true; for (let i = 0; i < s * fps; i++) pose(1 / fps); await new Promise(requestAnimationFrame); await draw(0.0001); }, look(a, d, y, ty = CY, f = 0.22) { touched = true; ctl.target.copy(pos).add(V(Math.sin(yaw) * f, ty, Math.cos(yaw) * f)); camera.position.copy(ctl.target).add(V(Math.sin(yaw + a) * d, y - ty, Math.cos(yaw + a) * d)); ctl.update(); } };
}
start().catch(e => { console.error(e); $('#load p').textContent = '이 브라우저에서는 말을 그릴 수 없어요. 최신 크롬이나 엣지로 열어 주세요.'; });
