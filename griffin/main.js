import * as THREE from 'three/webgpu';
import { pass, texture, attribute, uniform, uv, vec2, vec3, vec4, sin, smoothstep, positionWorld, positionGeometry, cameraProjectionMatrix, cameraViewMatrix, varying, saturate, normalMap, fract } from 'three/tsl';
import { bloom } from './vendor/BloomNode.js';
import { OrbitControls } from './vendor/OrbitControls.js';
import { makeGriffin, makeSkeleton, J, W, TOE, EYE, POLL } from './body.js';
import { materials, U } from './look.js';

const $ = s => document.querySelector(s), V = (x, y, z) => new THREE.Vector3(x, y, z), { clamp, lerp } = THREE.MathUtils, ss = (a, b, x) => THREE.MathUtils.smoothstep(x, a, b), TAU = Math.PI * 2, UP = V(0, 1, 0);
const phone = matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 820, bar = v => { $('#bar i').style.width = v * 100 + '%'; };

async function start() {
  const renderer = new THREE.WebGPURenderer({ antialias: true, canvas: $('canvas') }); await renderer.init();
  let dpr = Math.min(devicePixelRatio, phone ? 1.5 : 2);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.05, 160), ld = new THREE.TextureLoader();
  const [sky, gd, gn] = await Promise.all(['cliff', 'rock', 'rock_n'].map(n => ld.loadAsync(`./${n}.jpg`)));
  sky.mapping = THREE.EquirectangularReflectionMapping; sky.colorSpace = gd.colorSpace = THREE.SRGBColorSpace; for (const t of [gd, gn]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; }
  scene.background = scene.environment = sky; scene.backgroundIntensity = 0.85; scene.environmentIntensity = 0.95;
  const sunDir = V(0.734, 0.5, 0.534).normalize(), sun = new THREE.DirectionalLight(0xffe2b8, 4.4), fill = new THREE.DirectionalLight(0xdfe8ff, 1.2); sun.castShadow = true; sun.shadow.mapSize.set(phone ? 1024 : 2048, phone ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -3.6, right: 3.6, top: 3.6, bottom: -3.6, near: 1, far: 26 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.012; scene.add(sun, sun.target, fill, fill.target);
  const at = uniform(V(0, 0, 0)), floor = new THREE.Mesh(new THREE.CircleGeometry(60, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardNodeMaterial({ transparent: true, roughness: 0.95 }));
  floor.material.colorNode = texture(gd, positionWorld.xz.mul(0.22)).rgb.mul(texture(gd, positionWorld.xz.mul(0.057)).r.mul(1.2).add(0.75)).mul(vec3(1.45, 1.4, 1.3)); floor.material.normalNode = normalMap(texture(gn, uv().mul(120 * 0.22))); floor.material.opacityNode = smoothstep(4.5, 13, positionWorld.xz.sub(at.xz).length()).oneMinus(); floor.receiveShadow = true; scene.add(floor); bar(0.06);

  const M = materials(), geo = await makeGriffin(phone ? 1.6 : 1.15, v => bar(0.08 + v * 0.85)), { bones, by, skeleton } = makeSkeleton(), body = new THREE.Group(); body.scale.setScalar(0.1); body.add(bones[0]); scene.add(body);
  for (const k in geo) { const m = new THREE.SkinnedMesh(geo[k], M[k]); m.bind(skeleton, new THREE.Matrix4()); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; body.add(m); }
  for (const k of [1, -1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.27, 28, 20), M.eye); e.position.set(EYE[0] * k, EYE[1] - POLL[1], EYE[2] - POLL[2]); e.position.x += 0.03 * k; e.rotation.set(0.02, k * 1.15, 0); e.scale.setScalar(1.15); by.head.add(e); }

  /* ---- 바람: 앞으로 말려 나가는 줄기, 흙먼지, 나뭇잎 ---- */
  const gust = { k: uniform(0), t: uniform(0) }, SW = phone ? 12 : 20, SN = 60, sg = new THREE.BufferGeometry(); {
    const p = [], q = [], ix = []; for (let s = 0; s < SW; s++) { const a0 = s / SW * TAU * 3.1, rr = 0.55 + (s * 37 % 10) / 10 * 0.75, w = 0.1 + (s * 13 % 7) / 7 * 0.22, b = p.length / 3; for (let i = 0; i <= SN; i++) { const u = i / SN, a = a0 + u * 4.6, r = (1.5 + 9.5 * Math.pow(u, 0.8)) * rr, z = 5 + u * 62; for (const e of [0, 1]) { const R = r + (e - 0.5) * w * (3 + 6 * u); p.push(Math.cos(a) * R, 13 - 3 * u + Math.sin(a) * R * 0.75, z + e * w * 4); q.push(u, e, s / SW, 0); } if (i < SN) { const c = b + i * 2; ix.push(c, c + 1, c + 2, c + 1, c + 3, c + 2); } } }
    sg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); sg.setAttribute('pq', new THREE.Float32BufferAttribute(q, 4)); sg.setIndex(ix); }
  const sm = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }), pq = attribute('pq', 'vec4'); { const f = fract(gust.t.mul(0.95).sub(pq.x.mul(0.8)).add(pq.z.mul(5.3))), dash = smoothstep(0, 0.35, f).mul(smoothstep(0.75, 0.4, f)), e = sin(pq.y.mul(3.1416)); sm.colorNode = vec3(0.8, 0.95, 1.0); sm.opacityNode = dash.mul(e).mul(texture(M.C, vec2(pq.x.mul(2).sub(gust.t), pq.y.mul(0.25).add(pq.z))).r.mul(0.9).add(0.25)).mul(smoothstep(0, 0.06, pq.x)).mul(smoothstep(1, 0.6, pq.x)).mul(gust.k).mul(0.5); }
  const swirl = new THREE.Mesh(sg, sm); swirl.frustumCulled = false; body.add(swirl);
  const DN = phone ? 70 : 130, dg = new THREE.InstancedBufferGeometry(), pg = new THREE.PlaneGeometry(1, 1); dg.index = pg.index; dg.setAttribute('position', pg.attributes.position); dg.setAttribute('uv', pg.attributes.uv); dg.instanceCount = DN; const da = new THREE.InstancedBufferAttribute(new Float32Array(DN * 4), 4), db = new THREE.InstancedBufferAttribute(new Float32Array(DN * 2), 2); dg.setAttribute('pa', da); dg.setAttribute('pb', db);
  const dm = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }), PA = attribute('pa', 'vec4'), PB = attribute('pb', 'vec2'); dm.vertexNode = cameraProjectionMatrix.mul(cameraViewMatrix.mul(vec4(PA.xyz, 1)).add(vec4(positionGeometry.xy.mul(PB.x), 0, 0)));
  { const age = varying(PA.w), sd = varying(PB.y), sf = saturate(uv().sub(0.5).length().mul(2).oneMinus()); dm.colorNode = vec3(0.5, 0.45, 0.38); dm.opacityNode = smoothstep(0.15, 0.85, sf.add(texture(M.C, uv().mul(0.45).add(sd)).r.sub(0.5))).mul(age.oneMinus()).mul(age.oneMinus()).mul(0.26); }
  const dust = new THREE.Mesh(dg, dm); dust.frustumCulled = false; scene.add(dust); const dv = new Float32Array(DN * 3), dl = new Float32Array(DN).fill(9); let di = 0;
  const puff = (x, z, vx, vz, n, s = 1) => { for (let k = 0; k < n; k++) { const i = di++ % DN; dl[i] = 0; da.array.set([x + (Math.random() - 0.5) * 0.8 * s, 0.08, z + (Math.random() - 0.5) * 0.8 * s, 0], i * 4); db.array.set([0.1, Math.random() * 9], i * 2); dv.set([vx + (Math.random() - 0.5) * 2 * s, 0.3 + Math.random() * 1.1, vz + (Math.random() - 0.5) * 2 * s], i * 3); } };
  const LN = phone ? 40 : 90, lv = Array.from({ length: LN }, () => ({ p: V(0, 0, 0), v: V(0, 0, 0), r: Math.random() * 9, s: 0, t: 9 })), leafG = new THREE.CircleGeometry(0.05, 6).scale(1, 0.55, 1), leaf = new THREE.InstancedMesh(leafG, new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, roughness: 0.8 }), LN), o3 = new THREE.Object3D(), lc = new THREE.Color(); leaf.frustumCulled = false; leaf.castShadow = true; for (let i = 0; i < LN; i++) leaf.setColorAt(i, lc.setHSL(0.07 + Math.random() * 0.15, 0.6, 0.2 + Math.random() * 0.15)); scene.add(leaf); let li = 0;

  /* ---- 카메라 ---- */
  const ctl = new OrbitControls(camera, renderer.domElement); ctl.enableDamping = true; ctl.enablePan = false; ctl.minDistance = 2; ctl.maxDistance = 34; ctl.maxPolarAngle = 1.75;
  const post = new THREE.PostProcessing(renderer), sc = pass(scene, camera), col = sc.getTextureNode(); post.outputNode = col.add(bloom(col, 0.1, 0.6, 1.0));
  const RAD = 16; let yaw = -0.35, air = 0, rise = 0, zoom = 1; const cen = V(Math.cos(yaw) * RAD, 0, -Math.sin(yaw) * RAD), pos = V(0, 0, 0), eye = V(0, 0, 0), old = V(0, 0, 0);
  const place = () => { pos.set(cen.x - Math.cos(yaw) * RAD, 0, cen.z + Math.sin(yaw) * RAD); body.position.copy(pos); body.rotation.y = yaw; eye.copy(pos).setY(rise * 0.1); }; place(); old.copy(eye);
  const dist = () => lerp(7.6, 11.2, zoom - 1) / Math.min(1, camera.aspect / 1.2), jump = () => { const d = dist(), a = yaw + 0.88; ctl.target.copy(eye).add(V(Math.sin(yaw) * 0.1, 1.2, Math.cos(yaw) * 0.1)); camera.position.copy(ctl.target).add(V(Math.sin(a) * d, 0.35 + d * 0.03, Math.cos(a) * d)); ctl.update(); };
  function size(j) { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); if (j) jump(); }
  addEventListener('resize', () => size(true)); size(true);

  /* ---- 날개: 어깨부터 깃 끝까지 각도로 계산한다 ---- */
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

  /* ---- 움직임 ---- */
  const inv = new THREE.Matrix4(), wp = b => V().setFromMatrixPosition(b.matrixWorld).applyMatrix4(inv), ang = (y, z) => Math.atan2(-z, -y), LEG = {}; for (const q of ['F', 'H']) { const p = J[q], s = [0, 1, 2].map(i => [p[i + 1][1] - p[i][1], p[i + 1][2] - p[i][2]]); LEG[q] = { l: s.map(v => Math.hypot(...v)), a: s.map(v => ang(...v)), f: p[3], bend: q === 'F' ? -1 : 1 }; }
  let T = 0, want = 0, fph = 0, g = -1, autoAt = 2.2, head = [0, 0, 0, 0], nextLook = 0, blown = 0, landed = true, fo = 1; const GL = 3.4, blow = () => { if (g < 0) g = 0; autoAt = Infinity; };
  function pose(dt) {
    T += dt; U.t.value = T; if (T > autoAt) blow();
    if (g >= 0) { g += dt; if (g > GL) g = -1; } const wind = g < 0 ? 0 : ss(0, 0.55, g) * (1 - ss(2.65, 3.3, g)), beat = clamp((g - 0.62) / 0.66, 0, 3), beating = g > 0.62 && beat < 3;
    air = clamp(air + (want ? dt / 1.5 : -dt / 1.9), 0, 1); const A = ss(0.07, 1, air), crouch = want ? ss(0, 0.1, air) * (1 - ss(0.1, 0.3, air)) : ss(0, 0.05, air) * (1 - ss(0.05, 0.22, air)), gnd = 1 - ss(0.05, 0.4, air), up = wind * (1 - ss(0, 0.3, air));
    if ((air > 0.16) === landed) { landed = !landed; puff(pos.x, pos.z, 0, 0, 16, 1.6); }
    // 날갯짓
    const gl = ss(0.35, 0.75, Math.sin(T * 0.5)) * ss(0.95, 1, air) * (1 - wind) * (want ? 1 : 0); fph += dt / lerp(0.85, 1.12, A) * (1 - gl * 0.85); const c = Math.cos(TAU * fph), s = Math.sin(TAU * fph);
    rise = 27 * A + (1 - gl) * A * -1.1 * s * 0.8 + A * 1.4 * Math.sin(T * 0.7); const speed = 8.5 * ss(0.35, 1, air), was = yaw; yaw += speed * dt / RAD; place(); at.value.copy(pos);
    { const z0 = zoom; zoom = 1 + Math.max(A, 0.55 * wind); const dy = yaw - was, o = camera.position.clone().sub(ctl.target).applyAxisAngle(UP, dy).multiplyScalar(lerp(7.6, 11.2, zoom - 1) / lerp(7.6, 11.2, z0 - 1)), t = ctl.target.clone().sub(old).applyAxisAngle(UP, dy); ctl.target.copy(eye).add(t); camera.position.copy(ctl.target).add(o); old.copy(eye); }
    const S = x => Math.sin(TAU * x), br = Math.sin(T * 1.6) * (1 - A), up2 = beating ? Math.cos(TAU * beat) : 1;
    // 몸: 바람을 일으킬 때는 앞발을 든다
    const pitch = -0.5 * up + 0.05 * up * up2 + A * (-0.1 + 0.05 * c * (1 - gl)) - 0.12 * wind * A, c0 = V(0, 12.0, -4.2), p0 = V(...J.root).sub(c0), cp = Math.cos(pitch), sp = Math.sin(pitch); by.root.position.set(0, c0.y + p0.y * cp - p0.z * sp - 0.25 - 1.05 * gnd * (1 - up * 0.6) - crouch * 1.3 + rise - up * 0.4 + 0.03 * br, c0.z + p0.y * sp + p0.z * cp);
    by.root.rotation.set(pitch, 0, -0.16 * A * (1 + gl * 0.6)); by.croup.rotation.set(0.1 * A - up * 0.1, 0, 0); by.root.scale.setScalar(1 + 0.006 * br);
    // 새처럼 머리를 톡톡 돌려 본다
    if (T > nextLook) { nextLook = T + 0.9 + Math.random() * 2.2; head[2] = (Math.random() - 0.35) * 1.1; head[3] = (Math.random() - 0.5) * 0.5; } const kk = 1 - Math.exp(-dt * 13); head[0] += (head[2] * (1 - A * 0.7) * (1 - wind) - head[0]) * kk; head[1] += (head[3] * (1 - A) * (1 - wind) - head[1]) * kk;
    const cry = g < 0 ? 0 : ss(0.55, 0.75, g) * (1 - ss(2.4, 2.8, g)), nk = [0.42, 0.34, 0.2]; let sum = pitch; for (let i = 0; i < 3; i++) { const r = nk[i] * A + 0.13 * up + 0.015 * br - 0.06 * cry; by['neck' + i].rotation.set(r, head[0] * 0.24, 0); sum += r; }
    by.head.rotation.set(-sum * 0.92 + 0.1 * A + 0.03 * br + 0.05 * cry * Math.sin(T * 40) * 0.3, head[0] * 0.4, head[1]); by.jaw.rotation.x = 0.5 * cry; by.head.scale.setScalar(1.1); by.crest.rotation.x = -0.22 + 0.75 * cry - 0.12 * A;
    // 날개
    const fT = Math.max(A > 0 || want ? 1 - ss(0.0, 0.12, air) : 1, 0); fo += (Math.min(fT, 1 - wind) - fo) * (1 - Math.exp(-dt * 9)); const fly = 1 - wind, fl = Math.max(0, c) * 0.34 * (1 - gl), g1 = beating ? Math.cos(TAU * beat) : 1, g2 = beating ? -Math.sin(TAU * beat) : 0;
    const th = lerp(0.18 + 0.5 * (1 - A) + (0.72 * s) * (1 - gl) * (0.6 + 0.4 * A), 0.42 + 0.66 * g1, wind), lag = lerp(-0.5 * c * (1 - gl) + 0.16 * gl, -0.6 * g2 + 0.15, wind), tw = lerp(-0.16 * c * (1 - gl), 0.3 * g2, wind), f1 = clamp(Math.max(fo, fl * fly * (1 - fo) + 0.2 * wind * Math.max(0, g2)), 0, 1);
    for (const [q, k] of [['L', 1], ['R', -1]]) wing(q, k, clamp(f1 + (fo > 0.9 ? 0.015 * Math.sin(T * 1.6 + k) - 0.015 : 0), 0, 1), th, lag, tw, 0.05 * gl);
    // 꼬리
    for (let i = 0; i < 6; i++) by['tail' + i].rotation.set([0.35, 0.42, 0.25, 0.1, -0.1, -0.2][i] * A + 0.05 * Math.sin(T * 1.7 - i * 0.6) * A - 0.05 * up, (0.05 + 0.05 * i) * Math.sin(T * 1.15 - i * 0.55) * (1 - A * 0.4) + 0.1 * up * Math.sin(T * 6 - i), 0);
    // 다리
    body.updateMatrixWorld(true); inv.copy(body.matrixWorld).invert();
    for (const q of ['F', 'H']) for (const e of ['L', 'R']) {
      const L = LEG[q], fr = q === 'F', sh = wp(by[q + '0' + e]), k = e === 'L' ? 1 : -1, foot = V(0, L.f[1], L.f[2]); let can = L.a[2], toe = 0;
      const B2 = 1 - gnd, B3 = ss(0.22, 0.6, air), sw = 0.12 * Math.sin(T * 2.1 + k); foot.lerp(fr ? V(0, sh.y - 5 + sw, sh.z - 0.5) : V(0, sh.y - 4.3 + sw, sh.z - 6.8), B2); can = lerp(can, fr ? 0.95 : 1.3, B2); toe = lerp(0, fr ? 1.0 : 1.5, B3);
      if (fr && up > 0) { const paw = Math.sin(g * 7 + k); foot.lerp(V(0, sh.y - 4.6 + paw * 0.4, sh.z + 3.4 + paw * 0.3), up); can = lerp(can, 0.55, up); toe = lerp(toe, 0.1, up); }
      const ky = foot.y + Math.cos(can) * L.l[2], kz = foot.z + Math.sin(can) * L.l[2], dy = ky - sh.y, dz = kz - sh.z, dd = clamp(Math.hypot(dy, dz), 1, (L.l[0] + L.l[1]) * 0.998), t0 = ang(dy, dz), a0 = t0 - L.bend * Math.acos(clamp((L.l[0] ** 2 + dd * dd - L.l[1] ** 2) / (2 * L.l[0] * dd), -1, 1)), a1 = ang(-Math.cos(t0) * dd + Math.cos(a0) * L.l[0], -Math.sin(t0) * dd + Math.sin(a0) * L.l[0]);
      let pr = pitch + (fr ? 0 : by.croup.rotation.x); [a0 - L.a[0], a1 - L.a[1], can - L.a[2], toe, toe * 0.8].slice(0, fr ? 4 : 5).forEach((v, i) => { by[`${q}${i}${e}`].rotation.x = v - pr; pr = v; });
      if (fr) for (let t = 0; t < 4; t++) { const cu = t === 3 ? 0.35 : 0.5, open = up * -0.25, v = B3 * cu + open + (up > 0 ? 0.15 * up * Math.sin(g * 9 + t) : 0), ax = V(Math.cos(TOE[t]), 0, -Math.sin(TOE[t]) * k); by[`t${t}a${e}`].quaternion.setFromAxisAngle(ax, v); by[`t${t}b${e}`].quaternion.setFromAxisAngle(ax, v * 1.5 + 0.3 * up); }
    }
    // 바람 줄기, 먼지, 나뭇잎
    const fz = V(Math.sin(yaw), 0, Math.cos(yaw)), blowK = g < 0 ? 0 : ss(0.75, 1.05, g) * (1 - ss(2.6, 3.35, g)); gust.k.value = blowK; gust.t.value += dt * 1.35; swirl.visible = blowK > 0.002; swirl.position.set(0, rise, 0);
    if (blowK > 0.3 && (blown += dt) > 0.05) { blown = 0; const r = 1 + Math.random() * 3, x = (Math.random() - 0.5) * 3; if (A < 0.5) puff(pos.x + fz.x * r + fz.z * x, pos.z + fz.z * r - fz.x * x, fz.x * 7, fz.z * 7, 2); for (let i = 0; i < 2; i++) { const l = lv[li++ % LN]; l.p.copy(pos).addScaledVector(fz, 0.8 + Math.random() * 2.5); l.p.x += fz.z * (Math.random() - 0.5) * 3; l.p.z -= fz.x * (Math.random() - 0.5) * 3; l.p.y = A * 2.6 + 0.1 + Math.random() * 1.2; l.v.copy(fz).multiplyScalar(6 + Math.random() * 4 + speed); l.v.y = 1 + Math.random() * 2.5; l.s = 0.7 + Math.random() * 0.9; l.t = 0; } }
    lv.forEach((l, i) => { l.t += dt; if (l.t < 4) { const a = l.r + T * 7; l.v.multiplyScalar(Math.exp(-0.75 * dt)); l.v.y -= 1.9 * dt; l.v.x += Math.cos(a) * 9 * dt; l.v.z += Math.sin(a) * 9 * dt; l.p.addScaledVector(l.v, dt); if (l.p.y < 0.02) { l.p.y = 0.02; l.v.multiplyScalar(0.9); } o3.position.copy(l.p); o3.rotation.set(l.r + T * 6 * (l.p.y > 0.03 ? 1 : 0), l.r * 2, T * 4 * (l.p.y > 0.03 ? 1 : 0)); o3.scale.setScalar(l.s * ss(0, 0.15, l.t) * (1 - ss(3, 4, l.t))); } else o3.scale.setScalar(0); o3.updateMatrix(); leaf.setMatrixAt(i, o3.matrix); }); leaf.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < DN; i++) { if (dl[i] > 1.3) { db.array[i * 2] = 0; continue; } dl[i] += dt; const a = Math.min(1, dl[i] / 1.3); for (let j = 0; j < 3; j++) { dv[i * 3 + j] *= Math.exp(-2 * dt); da.array[i * 4 + j] += dv[i * 3 + j] * dt; } da.array[i * 4 + 3] = a; db.array[i * 2] = 0.2 + 1.3 * Math.sqrt(a); } da.needsUpdate = db.needsUpdate = true;
    sun.target.position.copy(pos).setY(1.2 + rise * 0.06); sun.position.copy(sun.target.position).addScaledVector(sunDir, 13); fill.target.position.copy(eye); fill.position.copy(camera.position).add(V(0, 2, 0));
  }

  /* ---- 조작 ---- */
  $('#gust').onclick = blow; document.querySelectorAll('[name=mode]').forEach(r => r.onchange = () => { want = +r.value; autoAt = Infinity; });
  addEventListener('keydown', e => { if (e.code === 'Space' && !e.repeat && e.target.type !== 'radio') { e.preventDefault(); blow(); } });
  let last = 0, slow = 0, cnt = 0, hold = false; const draw = dt => { pose(dt); ctl.update(); return post.renderAsync(); };
  for (let i = 0; i < 20; i++) pose(1 / 60); jump(); bar(0.95); await draw(0.001); bar(1); document.body.classList.add('ready');
  renderer.setAnimationLoop(t => { if (hold) return; const raw = t - last, dt = Math.min(0.05, raw / 1000 || 0.016); last = t; if (raw < 200) { slow += raw; if (++cnt === 60) { if (slow / 60 > 23 && dpr > 0.75) { dpr = Math.max(0.75, dpr * 0.85); size(false); } slow = cnt = 0; } } draw(dt); });
  window.griffin = { blow, camera, ctl, renderer, post, by, body, geo, backend: renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL 2', tris: Object.fromEntries(Object.entries(geo).map(([k, g]) => [k, g.index.count / 3])), go(v) { want = v; autoAt = Infinity; }, jump, state: () => ({ air, rise, yaw, g, x: pos.x, z: pos.z, jaw: by.jaw.rotation.x }), stop() { hold = true; autoAt = Infinity; },
    step(s, fps = 60) { hold = true; for (let i = 0; i < s * fps; i++) pose(1 / fps); }, async film(s = 0, fps = 60) { this.step(s, fps); await new Promise(requestAnimationFrame); await draw(0.0001); }, look(a, d, y, ty = 1.2, f = 0) { ctl.target.copy(eye).add(V(Math.sin(yaw) * f, ty, Math.cos(yaw) * f)); camera.position.copy(ctl.target).add(V(Math.sin(yaw + a) * d, y - ty, Math.cos(yaw + a) * d)); ctl.update(); } };
}
start().catch(e => { console.error(e); $('#load p').textContent = '이 브라우저에서는 그리핀을 그릴 수 없어요. 최신 크롬이나 엣지로 열어 주세요.'; });
