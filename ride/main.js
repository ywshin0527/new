import * as THREE from 'three/webgpu';
import { pass, texture, vec3, smoothstep, positionWorld, positionLocal, mix, step } from 'three/tsl';
import { bloom } from './vendor/BloomNode.js';
import { OrbitControls } from './vendor/OrbitControls.js';
import { horseRig } from './horse/rig.js';
import { makeGrass, U } from './horse/look.js';
import { heroRig, LOOSE } from './hero/rig.js';

const $ = s => document.querySelector(s), V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
const phone = matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 820, bar = v => { $('#bar i').style.width = v * 100 + '%'; };
const RAD = 17, RING = 8.3, NT = 8; // 말이 도는 원, 과녁이 선 원, 과녁 수

async function start() {
  const renderer = new THREE.WebGPURenderer({ antialias: true, canvas: $('canvas') }); await renderer.init();
  let dpr = Math.min(devicePixelRatio, phone ? 1.5 : 2);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.05, 120), ld = new THREE.TextureLoader();
  const [sky, gd] = await Promise.all(['field', 'ground'].map(n => ld.loadAsync(`./${n}.jpg`)));
  sky.mapping = THREE.EquirectangularReflectionMapping; sky.colorSpace = gd.colorSpace = THREE.SRGBColorSpace; gd.wrapS = gd.wrapT = THREE.RepeatWrapping; gd.anisotropy = 8;
  scene.background = scene.environment = sky; scene.backgroundIntensity = 0.8; scene.environmentIntensity = 1.1;
  const sunDir = V(0.752, 0.5, 0.554).normalize(), sun = new THREE.DirectionalLight(0xffdcae, 4.4); sun.castShadow = true; sun.shadow.mapSize.set(phone ? 1024 : 2048, phone ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -2.7, right: 2.7, top: 2.7, bottom: -2.7, near: 1, far: 16 }); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.009; const fill = new THREE.DirectionalLight(0xdfe8ff, 1.5); scene.add(sun, sun.target, fill, fill.target); // fill: 보는 쪽에서 비추는 약한 빛
  const floor = new THREE.Mesh(new THREE.CircleGeometry(60, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardNodeMaterial({ transparent: true, roughness: 0.95 }));
  floor.material.colorNode = texture(gd, positionWorld.xz.mul(0.45)).rgb.mul(vec3(0.5, 0.74, 0.3)); floor.material.opacityNode = smoothstep(6, 17, positionWorld.xz.sub(U.at.xz).length()).oneMinus(); floor.receiveShadow = true; scene.add(floor); bar(0.05);

  // 렉을 줄이려고 따로 볼 때보다 삼각형을 줄인다
  const res = phone ? 1.75 : 1.35, H = await horseRig(scene, res, RAD, v => bar(0.05 + v * 0.45)), K = await heroRig(H.by.root, H.J.root, res, phone, v => bar(0.5 + v * 0.42)), { pos, cen, S } = H;
  scene.add(makeGrass(phone ? 9000 : 32000, phone ? 6 : 8, H.M.C));

  /* ---- 과녁 ---- */
  const wood = new THREE.MeshStandardNodeMaterial({ color: 0x5a3b22, roughness: 0.85 }), faceM = new THREE.MeshStandardNodeMaterial({ roughness: 0.92 }), strawM = new THREE.MeshStandardNodeMaterial({ roughness: 1 });
  { const r = positionLocal.xy.length().add(texture(H.M.C, positionLocal.xy.mul(0.5)).r.sub(0.5).mul(0.012)), n = texture(H.M.C, positionLocal.xy.mul(1.3)).g.mul(0.5).add(0.7), red = vec3(0.46, 0.045, 0.02), iv = vec3(0.68, 0.58, 0.4);
    faceM.colorNode = mix(vec3(0.75, 0.42, 0.05), mix(red, mix(iv, mix(red, iv, step(0.46, r)), step(0.34, r)), step(0.22, r)), step(0.1, r)).mul(n); strawM.colorNode = vec3(0.42, 0.29, 0.1).mul(texture(H.M.C, positionLocal.xz.mul(vec3(0.7, 3, 0).xy).add(positionLocal.y.mul(2))).r.add(0.45)); }
  const targets = Array.from({ length: NT }, (_, i) => {
    const a = i / NT * Math.PI * 2 + 0.3, g = new THREE.Group(), b = new THREE.Group(), add = (p, geo, m) => { const e = new THREE.Mesh(geo, m); e.castShadow = e.receiveShadow = true; p.add(e); return e; };
    add(b, new THREE.CylinderGeometry(0.6, 0.6, 0.18, 48, 1).rotateX(Math.PI / 2), strawM).position.z = -0.095; add(b, new THREE.CircleGeometry(0.575, 48), faceM); add(b, new THREE.TorusGeometry(0.6, 0.035, 8, 48), strawM).position.z = -0.03; add(b, new THREE.TorusGeometry(0.6, 0.035, 8, 48), strawM).position.z = -0.16; b.position.y = 1.35; b.rotation.x = -0.1; g.add(b);
    for (const [x, z, tx, tz] of [[-0.55, 0.02, -0.18, -0.24], [0.55, 0.02, 0.18, -0.24], [0, -1.05, 0, -0.3]]) { const p = V(x, -0.03, z), q = V(tx, 2.08, tz), l = add(g, new THREE.CylinderGeometry(0.032, 0.042, p.distanceTo(q), 8), wood); l.position.copy(p).add(q).multiplyScalar(0.5); l.quaternion.setFromUnitVectors(UP, q.sub(p).normalize()); }
    const bar2 = add(g, new THREE.CylinderGeometry(0.03, 0.03, 0.95, 8).rotateZ(Math.PI / 2), wood); bar2.position.set(0, 0.7, 0.0);
    g.position.set(cen.x + Math.cos(a) * RING, 0, cen.z + Math.sin(a) * RING); g.rotation.y = Math.atan2(Math.cos(a), Math.sin(a)); g.userData = { b, shake: 9 }; scene.add(g); g.updateMatrixWorld(true); return g;
  });
  const center = (g, x = 0, y = 0) => V(x, y, 0.005).applyMatrix4(g.userData.b.matrixWorld);
  // 화살이 떠날 때 왼쪽 옆에 올 과녁을 고른다
  function pick() { const y = S.yaw + S.speed * (LOOSE / 1.15) / RAD, px = cen.x - Math.cos(y) * RAD, pz = cen.z + Math.sin(y) * RAD; let best = null, m = 9; for (const g of targets) { const dx = g.position.x - px, dz = g.position.z - pz, b = Math.atan2(dx * Math.cos(y) - dz * Math.sin(y), dx * Math.sin(y) + dz * Math.cos(y)), e = Math.abs(b - 1.25); if (e < m) { m = e; best = g; } } return best; }
  const pool = Array.from({ length: 14 }, () => { const a = K.makeArrow(); a.scale.setScalar(0.1); a.visible = false; scene.add(a); return a; }); let ai = 0, tg = null, hits = 0; const air = [], hitAt = V();
  const shoot = () => { if (K.busy()) return; tg = pick(); const r = 0.03 + Math.random() * 0.16, a = Math.random() * 6.28; hitAt.set(Math.cos(a) * r, Math.sin(a) * r, 0); K.shoot(); };
  const loosed = arrow => { const e = pool[ai++ % pool.length], n = V().setFromMatrixPosition(arrow.matrixWorld), end = center(tg, hitAt.x, hitAt.y), d = end.clone().sub(n).normalize(), old = air.findIndex(o => o.e === e); if (old >= 0) air.splice(old, 1); scene.attach(e); e.visible = true; e.position.copy(n); air.push({ e, a: n, b: end.clone().addScaledVector(d, -0.69), t: 0, g: tg, d }); };
  function fly(dt) {
    for (let i = air.length - 1; i >= 0; i--) { const o = air[i], L = o.a.distanceTo(o.b); o.t = Math.min(1, o.t + dt * 42 / L); const h = 0.035 * L; o.e.position.lerpVectors(o.a, o.b, o.t); o.e.position.y += h * 4 * o.t * (1 - o.t) * 0.5; o.e.quaternion.setFromUnitVectors(V(0, 0, 1), o.b.clone().sub(o.a).normalize().add(V(0, h * 2 * (1 - 2 * o.t) / L, 0)).normalize()); if (o.t === 1) { o.g.userData.b.attach(o.e); o.g.userData.shake = 0; hits++; air.splice(i, 1); } }
    for (const g of targets) { const u = g.userData; if (u.shake < 1.5) { u.shake += dt; u.b.rotation.x = -0.1 - 0.09 * Math.sin(u.shake * 26) * Math.exp(-u.shake * 5); } }
  }

  /* ---- 카메라 ---- */
  const ctl = new OrbitControls(camera, renderer.domElement); ctl.enableDamping = true; ctl.enablePan = false; ctl.minDistance = 2.2; ctl.maxDistance = 16; ctl.maxPolarAngle = 1.55;
  const post = new THREE.PostProcessing(renderer), sc = pass(scene, camera), col = sc.getTextureNode(); post.outputNode = col.add(bloom(col, 0.1, 0.6, 1.0));
  const views = { side: () => [0.62, 8.6 / Math.min(1, camera.aspect / 1.05), 1.75, 1.25, 0.15, 0.1], back: () => [camera.aspect < 0.8 ? -2.06 : -2.38, 8 / Math.min(1, camera.aspect / 1.0), 2.75, 1.12, 0.7, camera.aspect < 0.8 ? 0.75 : 1.1] }; let now = 'side', glide = 0, camYaw = 0; const old = V();
  const goal = () => { const [a, d, y, ty, fz, lx] = views[now](), w = S.yaw, t = pos.clone().add(V(Math.sin(w) * fz + Math.cos(w) * lx, ty, Math.cos(w) * fz - Math.sin(w) * lx)); return [t, t.clone().add(V(Math.sin(w + a) * d, y - ty, Math.cos(w + a) * d))]; };
  const jump = () => { const [t, c] = goal(); ctl.target.copy(t); camera.position.copy(c); ctl.update(); };
  function size(j) { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); if (j) jump(); }
  ctl.addEventListener('start', () => { glide = 0; });

  let T = 0, autoAt = 1.2;
  function pose(dt) {
    T += dt; if (T > autoAt && !K.busy()) { shoot(); autoAt = T + 7.5; }
    old.copy(pos); H.pose(dt); const dy = S.yaw - camYaw; camYaw = S.yaw; // 카메라도 말과 함께
    const o = camera.position.clone().sub(ctl.target).applyAxisAngle(UP, dy), t = ctl.target.clone().sub(old).applyAxisAngle(UP, dy); ctl.target.copy(pos).add(t); camera.position.copy(ctl.target).add(o);
    if (glide > 0) { const [gt, gc] = goal(), k = 1 - Math.exp(-dt * 4.5); glide -= dt; const c = pos.clone().setY(1.4), p = camera.position.clone().sub(c), q = gc.sub(c), a0 = Math.atan2(p.x, p.z), a1 = Math.atan2(q.x, q.z), da = Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)) * k, r = THREE.MathUtils.lerp(Math.hypot(p.x, p.z), Math.hypot(q.x, q.z), k); camera.position.set(c.x + Math.sin(a0 + da) * r, c.y + THREE.MathUtils.lerp(p.y, q.y, k), c.z + Math.cos(a0 + da) * r); ctl.target.lerp(gt, k); }
    K.pose(dt, S, tg && center(tg, hitAt.x, hitAt.y), loosed); H.tack(K.R.hand, K.R.P.rein); fly(dt);
    sun.target.position.copy(pos).add(V(0, 1.1, 0)); sun.position.copy(sun.target.position).addScaledVector(sunDir, 8); fill.target.position.copy(sun.target.position); fill.position.copy(camera.position).add(V(0, 2.5, 0));
  }

  /* ---- 조작 ---- */
  $('#shoot').onclick = () => { shoot(); autoAt = T + 14; };
  document.querySelectorAll('[name=gait]').forEach(r => r.onchange = () => H.go(+r.value)); document.querySelectorAll('[name=view]').forEach(r => r.onchange = () => { now = r.value; glide = 1.6; });
  addEventListener('keydown', e => { if (e.code === 'Space' && !e.repeat && e.target.type !== 'radio') { e.preventDefault(); if (e.target.id !== 'shoot') $('#shoot').click(); } });
  let last = 0, slow = 0, cnt = 0, hold = false; const draw = dt => { pose(dt); K.cape.done(); ctl.update(); return post.renderAsync(); };
  autoAt = Infinity; for (let i = 0; i < 150; i++) pose(1 / 60); autoAt = T + 1.2; addEventListener('resize', () => size(true)); size(true); bar(0.96); await draw(0.001); bar(1); document.body.classList.add('ready');
  renderer.setAnimationLoop(t => { if (hold) return; const raw = t - last, dt = Math.min(0.05, raw / 1000 || 0.016); last = t; if (raw < 200) { slow += raw; if (++cnt === 60) { if (slow / 60 > 23 && dpr > 0.75) { dpr = Math.max(0.75, dpr * 0.85); size(false); } slow = cnt = 0; } } draw(dt); });
  const n = o => Object.values(o).reduce((s, g) => s + g.index.count / 3, 0);
  window.ride = { H, K, camera, ctl, renderer, post, shoot, targets, size, pose, get hits() { return hits; }, backend: renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL 2', tris: { horse: n(H.geo), hero: n(K.geo) }, stop() { hold = true; autoAt = Infinity; }, step(s, fps = 60) { hold = true; for (let i = 0; i < s * fps; i++) pose(1 / fps); },
    until(f) { this.stop(); while (K.busy()) pose(1 / 60); shoot(); while (K.f < f) pose(1 / 60); }, view(v) { now = v; jump(); }, look(a, d, y, ty = 1.5, z = 0) { const w = S.yaw; ctl.target.copy(pos).add(V(Math.sin(w) * z, ty, Math.cos(w) * z)); camera.position.copy(ctl.target).add(V(Math.sin(w + a) * d, y - ty, Math.cos(w + a) * d)); ctl.update(); }, async film(s = 0, fps = 60) { this.step(s, fps); await new Promise(requestAnimationFrame); await draw(0.0001); } };
}
start().catch(e => { console.error(e); $('#load p').textContent = '이 브라우저에서는 그릴 수 없어요. 최신 크롬이나 엣지로 열어 주세요.'; });
