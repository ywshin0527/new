import * as THREE from 'three/webgpu';
import { pass } from 'three/tsl';
import { bloom } from './vendor/BloomNode.js';
import { OrbitControls } from './vendor/OrbitControls.js';
import { makeDragon, makeSkeleton, NECK, TAIL } from './body.js';
import { materials, U } from './look.js';
import { Fire } from './fire.js';

const $ = s => document.querySelector(s), clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, ss = (a, b, x) => THREE.MathUtils.smoothstep(x, a, b);
const phone = matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 820, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const bar = v => { $('#bar i').style.width = v * 100 + '%'; };

async function start() {
  const renderer = new THREE.WebGPURenderer({ antialias: true, canvas: $('canvas') });
  await renderer.init();
  let dpr = Math.min(devicePixelRatio, phone ? 1.5 : 2);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, 0.1, 200);

  const sky = await new THREE.TextureLoader().loadAsync('./sky.jpg');
  sky.mapping = THREE.EquirectangularReflectionMapping; sky.colorSpace = THREE.SRGBColorSpace;
  scene.background = scene.environment = sky; scene.backgroundIntensity = 0.36; scene.environmentIntensity = 0.8;
  const sunDir = new THREE.Vector3(0.64, 0.26, 0.77).normalize();
  const sun = new THREE.DirectionalLight(0xffa869, 3.9); sun.castShadow = true; sun.shadow.mapSize.set(phone ? 1024 : 2048, phone ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 50 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
  const key = new THREE.DirectionalLight(0xc9d2ff, 1.7); key.position.set(-9, 8, 1);
  const glow = new THREE.PointLight(0xff6a1c, 0, 16, 1.6), glow2 = new THREE.PointLight(0xff5512, 0, 26, 1.5);
  scene.add(sun, sun.target, key, glow, glow2); bar(0.08);

  const M = materials(), geo = await makeDragon(phone, v => bar(0.1 + v * 0.75));
  const { bones, by, skeleton } = makeSkeleton(), dragon = new THREE.Group(); dragon.add(bones[0]); scene.add(dragon);
  for (const k of ['skin', 'horns', 'wing']) {
    const m = new THREE.SkinnedMesh(geo[k], M[k]); m.bind(skeleton, new THREE.Matrix4()); m.frustumCulled = false; m.castShadow = true; m.receiveShadow = k !== 'wing'; dragon.add(m);
  }
  for (const k of [1, -1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.088, 28, 20), M.eye); e.position.set(0.186 * k, 0.118, 0.45); e.rotation.y = k * 1.12; e.rotation.x = -0.12; by.head.add(e);
  }
  const fire = new Fire(M.C, phone ? 520 : 950); scene.add(fire.mesh);

  const ctl = new OrbitControls(camera, renderer.domElement); ctl.enableDamping = true; ctl.enablePan = false; ctl.minDistance = 5; ctl.maxDistance = 64; ctl.maxPolarAngle = 2.5;
  const back = Math.atan2(-sunDir.x, -sunDir.z) + 0.42; // 해를 살짝 비껴 마주 보는 자리
  dragon.rotation.y = back - 0.72;
  let touched = false; ctl.addEventListener('start', () => { touched = true; });
  const post = new THREE.PostProcessing(renderer), sc = pass(scene, camera), col = sc.getTextureNode(); post.outputNode = col.add(bloom(col, 0.2, 0.5, 1.0));

  function size() {
    const w = innerWidth, hh = innerHeight; renderer.setPixelRatio(dpr); renderer.setSize(w, hh, false); camera.aspect = w / hh; camera.updateProjectionMatrix();
    if (!touched) { const d = clamp(37 / Math.min(1.45, camera.aspect), 24, 56); camera.position.set(Math.sin(back) * d, 1.4 + d * 0.03, Math.cos(back) * d); const o = camera.aspect < 1 ? 0.6 : 2; ctl.target.set(-Math.cos(back) * o, 1.0, Math.sin(back) * o); camera.position.x += ctl.target.x; camera.position.z += ctl.target.z; ctl.update(); }
  }
  addEventListener('resize', size); size();

  /* ---- 움직임 ---- */
  let phi = 0, speed = 1, want = 1, f = -1, autoAt = 2.2, T = 0;
  const X = 0.9, END = 4.3, m4 = new THREE.Vector3(), dir = new THREE.Vector3(), q4 = new THREE.Quaternion();
  const breathe = () => { if (f < 0) f = 0; autoAt = Infinity; };
  const idle = [-0.12, -0.16, -0.1, 0.03, 0.16, 0.22, 0.2], wind = [-0.16, -0.18, -0.12, 0.04, 0.17, 0.2, 0.12], lunge = [0.16, 0.18, 0.13, 0.05, -0.06, -0.12, -0.1];
  function pose(dt) {
    T += dt; speed += (want - speed) * Math.min(1, dt * 2);
    if (T > autoAt) { f = 0; autoAt = T + 11; }
    if (f >= 0) { f += dt; if (f > END + 0.9) { f = -1; if (autoAt === Infinity) autoAt = T + 14; } }
    const inh = f < 0 ? 0 : ss(0, X * 0.85, f) * (1 - ss(X * 0.95, X + 0.22, f)), out = f < 0 ? 0 : ss(X, X + 0.2, f) * (1 - ss(END - 0.25, END + 0.5, f)), blow = f > X + 0.08 && f < END ? ss(X, X + 0.35, f) * (1 - ss(END - 0.45, END, f)) : 0;
    U.heat.value = Math.max(inh, out) * (0.9 + 0.1 * Math.sin(T * 31)); U.time.value = T;
    // 날갯짓: 내려칠 때 빠르고 힘차게, 올릴 때는 접으면서
    phi += dt * (3.5 + 1.5 * (speed - 1)) * (1 + 0.28 * Math.sin(phi)); const amp = 0.62 + 0.14 * (speed - 1);
    const c = Math.cos(phi), up = Math.max(0, -Math.sin(phi)), fold = up * up * (3 - 2 * up);
    for (const [S, k] of [['L', 1], ['R', -1]]) {
      const R = (n, x, y, z) => by[n + S].rotation.set(x, y * k, z * k);
      R('wS', 0.1 * Math.sin(phi), 0.1 * fold, 0.16 + amp * c);
      R('wE', 0, -0.42 * fold, -0.08 + 0.26 * Math.cos(phi - 0.6) - 0.16 * fold);
      R('wW', 0.05 * Math.sin(phi - 0.5), 0.55 * fold, 0.02 + 0.24 * Math.cos(phi - 1.15) - 0.2 * fold);
      for (let i = 0; i < 4; i++) {
        R(`f${i}a`, 0, (0.34 - i * 0.1) * fold, 0.1 * Math.cos(phi - 1.5 - i * 0.12) - 0.04 * i);
        R(`f${i}b`, 0, 0.12 * fold, 0.2 * Math.cos(phi - 1.95 - i * 0.12) - 0.08 + 0.015 * Math.sin(T * 9 + i));
      }
      const sway = Math.sin(phi - 1.2) * 0.07, br = Math.sin(T * 1.3 + k) * 0.03;
      R('hT', 0.42 + sway + br, 0, 0.05); R('hS', 0.1 - sway, 0, 0); R('hF', 0.75 + sway * 1.5, 0, 0);
      R('aU', 0.32 + sway - inh * 0.18, 0, 0.04 + inh * 0.1); R('aL', -0.3 - sway - inh * 0.2, 0, 0); R('aP', 0.85 + br * 3, 0, 0);
    }
    U.billow.value += (Math.sin(phi) * 0.42 - U.billow.value) * Math.min(1, dt * 9);
    // 몸
    const pitch = -0.2 - 0.06 * Math.sin(phi - 0.6) - inh * 0.1 + out * 0.1;
    by.root.position.set(0, -0.26 * Math.cos(phi - 1.0) * amp / 0.62, -0.3 - out * 0.25 + inh * -0.15); by.root.rotation.set(pitch, 0, 0.03 * Math.sin(T * 0.7));
    by.hips.rotation.x = 0.07 * Math.sin(phi - 1.1) + 0.06; by.chest.rotation.x = -0.05 * Math.sin(phi - 0.4); by.chest.scale.setScalar(1 + inh * 0.035);
    const yaw = 0.16 * Math.sin(T * 0.6) * (1 - out) + out * 0.3 * Math.sin((f - X) * 1.7 - 0.7); let sum = pitch + by.chest.rotation.x;
    for (let i = 0; i < NECK; i++) { const r = idle[i] + wind[i] * inh + lunge[i] * out + 0.022 * Math.sin(phi - 0.5 - i * 0.35); sum += r; by['neck' + i].rotation.set(r, yaw * 0.13, 0); }
    by.head.rotation.set(0.1 + out * 0.08 - inh * 0.1 - sum + 0.03 * Math.sin(T * 1.1) + blow * 0.012 * Math.sin(T * 47), yaw * 0.25, 0.05 * Math.sin(T * 0.8));
    by.jaw.rotation.x = 0.07 + 0.03 * Math.sin(T * 1.6) + inh * 0.14 + out * 0.43 + blow * 0.02 * Math.sin(T * 39);
    for (let i = 0; i < TAIL; i++) by['tail' + i].rotation.set(0.07 * Math.sin(phi - 1.3 - i * 0.42) + (i < 4 ? 0.055 : -0.05), 0.085 * Math.sin(T * 1.15 - i * 0.45) + 0.03, 0);
    // 불
    dragon.updateMatrixWorld(true); by.head.getWorldQuaternion(q4); dir.set(0, -0.2, 1).normalize().applyQuaternion(q4); m4.set(0, -0.2, 1.0).applyMatrix4(by.head.matrixWorld);
    for (let n = Math.max(1, Math.ceil(dt / 0.02)), i = 0; i < n; i++) fire.step(dt / n, blow, m4, dir, T);
    const fl = 0.8 + 0.2 * Math.sin(T * 43) * Math.sin(T * 27); glow.position.copy(m4).addScaledVector(dir, 0.7); glow.intensity = (blow * 7 + inh * 1.5) * fl; glow2.position.copy(m4).addScaledVector(dir, 4.2); glow2.intensity = blow * 38 * fl;
  }

  /* ---- 조작 ---- */
  $('#fire').onclick = breathe;
  document.querySelectorAll('[name=flap]').forEach(r => r.onchange = () => { want = +r.value; });
  addEventListener('keydown', e => { if (e.code === 'Space' && !e.repeat && e.target.name !== 'flap') { e.preventDefault(); breathe(); } });
  let last = 0, slow = 0, cnt = 0, hold = false;
  function draw(dt) {
    pose(dt); if (!touched && !calm) { const a = Math.sin(T * 0.13) * 0.0009; camera.position.applyAxisAngle(THREE.Object3D.DEFAULT_UP, a); }
    ctl.update(); sun.position.copy(sunDir).multiplyScalar(24); U.sun.value.copy(sunDir).transformDirection(camera.matrixWorldInverse); return post.renderAsync();
  }
  bar(0.92); await draw(0.001); bar(1); document.body.classList.add('ready');
  renderer.setAnimationLoop(now => {
    if (hold) return; const dt = Math.min(0.05, (now - last) / 1000 || 0.016), raw = now - last; last = now;
    if (raw < 200) { slow += raw; if (++cnt === 60) { if (slow / 60 > 23 && dpr > 0.75) { dpr = Math.max(0.75, dpr * 0.85); size(); } slow = cnt = 0; } } // 느리면 해상도를 낮춘다
    draw(dt);
  });
  window.dragon = { breathe, camera, ctl, backend: renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL 2', tris: Object.fromEntries(Object.entries(geo).map(([k, g]) => [k, g.index.count / 3])),
    async film(sec, fps = 30) { hold = true; for (let i = 0; i < sec * fps; i++) pose(1 / fps); await new Promise(requestAnimationFrame); await draw(0.0001); }, post, renderer, view(x, y, z, tx = 0, ty = 0.3, tz = 0) { touched = true; camera.position.set(x, y, z); ctl.target.set(tx, ty, tz); ctl.update(); }, by, heading: () => dragon.rotation.y };
}
start().catch(e => { console.error(e); $('#load p').textContent = '이 브라우저에서는 드래곤을 그릴 수 없어요. 최신 크롬이나 엣지로 열어 주세요.'; });
