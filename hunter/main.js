import * as THREE from 'three/webgpu';
import { pass, texture, uv, positionWorld, smoothstep, vec3, normalMap } from 'three/tsl';
import { bloom } from './vendor/BloomNode.js';
import { OrbitControls } from './vendor/OrbitControls.js';
import { makeBody, makeSkeleton, J, EYE } from './body.js';
import { materials } from './look.js';
import { Bow, Cape, makeArrow, makeQuiver } from './gear.js';

const $ = s => document.querySelector(s), V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = THREE.MathUtils.clamp, ss = (a, b, x) => THREE.MathUtils.smoothstep(x, a, b);
const phone = matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 820, bar = v => { $('#bar i').style.width = v * 100 + '%'; };

async function start() {
  const renderer = new THREE.WebGPURenderer({ antialias: true, canvas: $('canvas') }); await renderer.init();
  let dpr = Math.min(devicePixelRatio, phone ? 1.5 : 2);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.05, 80), ld = new THREE.TextureLoader();
  const [sky, gd, gn] = await Promise.all(['forest', 'ground', 'ground_n'].map(n => ld.loadAsync(`./${n}.jpg`)));
  sky.mapping = THREE.EquirectangularReflectionMapping; sky.colorSpace = gd.colorSpace = THREE.SRGBColorSpace; for (const t of [gd, gn]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; }
  scene.background = scene.environment = sky; scene.backgroundIntensity = 0.75; scene.environmentIntensity = 1.1;
  const sunDir = V(0.576, 0.641, 0.506), sun = new THREE.DirectionalLight(0xffdfb0, 4.6); sun.castShadow = true; sun.shadow.mapSize.set(phone ? 1024 : 2048, phone ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -1.6, right: 1.6, top: 1.6, bottom: -1.6, near: 1, far: 9 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.006; sun.position.copy(sunDir).multiplyScalar(5).add(V(0, 0.9, 0)); sun.target.position.set(0, 0.9, 0); scene.add(sun, sun.target);
  const face = 1.75, view = face + 0.5, fill = new THREE.DirectionalLight(0xbcd4ff, 1.4); fill.position.set(Math.sin(view - 0.9), 0.6, Math.cos(view - 0.9)); scene.add(fill);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(9, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardNodeMaterial({ transparent: true, roughness: 0.95 })), guv = positionWorld.xz.mul(0.42);
  floor.material.colorNode = texture(gd, guv).rgb.mul(vec3(0.72, 0.72, 0.55)); floor.material.normalNode = normalMap(texture(gn, uv().mul(7.5))); floor.material.opacityNode = smoothstep(3.2, 8.6, positionWorld.xz.length()).oneMinus(); floor.receiveShadow = true; scene.add(floor); bar(0.08);

  const M = materials(), geo = await makeBody(phone, v => bar(0.1 + v * 0.8)), { bones, by, skeleton } = makeSkeleton();
  const hero = new THREE.Group(); hero.scale.setScalar(0.1); hero.rotation.y = face; hero.add(bones[0]); scene.add(hero);
  for (const k in geo) { const m = new THREE.SkinnedMesh(geo[k], M[k]); m.bind(skeleton, new THREE.Matrix4()); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; hero.add(m); }
  const eyes = [1, -1].map(k => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.19, 28, 20), M.eye); e.position.set(EYE[0] * k, EYE[1] - J.head[1], EYE[2]); by.head.add(e); return e; });
  const at = (b, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const r = J[{ hips: 'hips', chest: 'chest', spine: 'spine' }[b]]; m.position.set(x, y - r[1], z); m.rotation.set(rx, ry, rz); m.traverse(o => { o.castShadow = true; }); by[b].add(m); return m; };
  const buckle = (w, h) => { const s = new THREE.Shape(); s.moveTo(-w, -h); s.lineTo(w, -h); s.lineTo(w, h); s.lineTo(-w, h); s.closePath(); const q = new THREE.Path(), t = 0.09; q.moveTo(-w + t, -h + t); q.lineTo(-w + t, h - t); q.lineTo(w - t, h - t); q.lineTo(w - t, -h + t); q.closePath(); s.holes.push(q); return new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 }), M.metal); };
  at('hips', buckle(0.36, 0.33), 0, 10.35, 1.08); at('chest', buckle(0.2, 0.3), 0.42, 12.2, 1.13, -0.03, 0.18, 0.82);
  const quiver = at('hips', makeQuiver(M), -1.62, 6.75, -0.62, -0.22, 0, 0.1);
  [1, -1].map(k => at('chest', new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 12).scale(1, 1, 0.45), M.metal), 1.12 * k, 13.72, 0.82, -0.35, 0.5 * k, 0));
  const bow = new Bow(M), arrow = makeArrow(M), fly = makeArrow(M); hero.add(bow.o, arrow, fly); fly.visible = arrow.visible = false;
  const cape = new Cape(M.cape, phone ? 17 : 25, phone ? 20 : 30); hero.add(cape.mesh);

  const ctl = new OrbitControls(camera, renderer.domElement); ctl.enableDamping = true; ctl.enablePan = false; ctl.minDistance = 0.55; ctl.maxDistance = 9; ctl.maxPolarAngle = 1.62;
  const post = new THREE.PostProcessing(renderer), sc = pass(scene, camera), col = sc.getTextureNode(); post.outputNode = col.add(bloom(col, 0.12, 0.6, 1.0));
  const views = { full: () => { const n = Math.min(1, camera.aspect / 0.78); return [view, 5.6 / n, 1.08, 1.0]; }, face: () => [face + 0.38, 1.75 / Math.min(1, camera.aspect / 0.7), 1.6, 1.53], back: () => [face + Math.PI - 0.55, 5.0 / Math.min(1, camera.aspect / 0.78), 1.5, 0.86] };
  let now = 'full', glide = 0; const goal = V(), goalT = V();
  const aim = () => { const [a, d, y, ty] = views[now](); goal.set(Math.sin(a) * d, y, Math.cos(a) * d); goalT.set(0, ty, 0); };
  function size(jump) { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); if (jump) { aim(); camera.position.copy(goal); ctl.target.copy(goalT); ctl.update(); } }
  addEventListener('resize', () => size(true)); size(true); ctl.addEventListener('start', () => { glide = 0; });

  /* ---- 자세: 손과 발이 갈 곳을 정하면 팔꿈치와 무릎은 계산한다 ---- */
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
  const I = { yaw: 0, chest: 0, lean: 0.02, look: 0, lp: V(3.0, 8.95, 0.45), ld: V(0.1, -0.93, -0.3), lm: V(-1, -0.1, 0), le: V(0.45, 0.1, -1), rp: V(-2.35, 8.8, 0.62), rd: V(0.08, -0.97, 0.22), rm: V(0.95, 0, -0.3), re: V(-0.4, 0, -1), hook: 0, grab: 0, str: 0, pull: 0, st: 0 };
  const mk = o => ({ ...I, ...o }), fw = V(0, 0.03, 1).normalize();
  const reach = mk({ yaw: -0.35, chest: -0.12, lean: 0.05, look: 0.35, lp: V(1.5, 11.4, 3.6), ld: V(-0.25, 0.05, 0.96), lm: V(-0.95, -0.2, -0.2), le: V(0.8, -1, -0.2), rp: V(-2.35, 13.0, -0.55), rd: V(0.12, -0.98, -0.12), rm: V(0.75, 0, 0.65), re: V(-0.8, 0.1, -1), grab: 1, st: 0.35 });
  const nock = mk({ yaw: -0.8, chest: -0.3, lean: 0.03, look: 0.95, lp: V(0.05, 13.0, 5.2), ld: V(-0.12, -0.06, 1), lm: V(-1, -0.05, 0), le: V(0.7, -1, 0), rd: V(0.1, 0, 1), rm: V(0.8, -0.5, 0), re: V(-0.9, -0.2, -0.8), hook: 1, str: 1, st: 1 });
  const drawn = mk({ yaw: -0.95, chest: -0.55, lean: -0.02, look: 1.43, lp: V(-0.72, 14.78, 6.2), ld: fw, lm: V(-1, 0, 0), le: V(0.8, -0.8, 0), rd: V(0.16, -0.02, 1), rm: V(0.95, -0.15, 0), re: V(-0.55, 0.28, -1), hook: 1, str: 1, pull: 1, st: 1 });
  const loose = mk({ ...drawn, pull: 0, str: 0, hook: 0, rp: V(-1.5, 15.0, -2.3), rd: V(-0.1, 0.25, 1), rm: V(1, 0, 0), re: V(-0.6, 0, -1) });
  const keys = [[0, I], [0.6, reach], [0.72, reach], [1.35, nock], [1.5, nock], [2.3, drawn], [2.95, drawn], [3.1, loose], [3.7, loose], [4.7, I]], END = 4.7, LOOSE = 2.96;
  const blend = (a, b, t) => { const o = {}; for (const k in a) o[k] = a[k].isVector3 ? a[k].clone().lerp(b[k], t) : a[k] + (b[k] - a[k]) * t; return o; };
  let f = -1, T = 0, autoAt = 2.5, capeT = 0, flew = 9, buzz = 9; const fp = V(), fd = V(), caps = Array.from({ length: 9 }, () => ({ a: V(), d: V(), l: 1, r: 1 }));
  const shoot = () => { if (f < 0) f = 0; autoAt = Infinity; };
  const curl = (S, k, j, a, b, c) => { for (let i = 0; i < 4; i++) { const w = 1 + (i - 1) * j; by[`f${i}a${S}`].rotation.z = -k * a * w; by[`f${i}b${S}`].rotation.z = -k * b * w; by[`f${i}c${S}`].rotation.z = -k * c * w; by[`f${i}a${S}`].rotation.y = k * (i - 1.5) * 0.05 * (1 - Math.min(1, a)); } };
  function pose(dt) {
    T += dt; flew += dt; buzz += dt; if (T > autoAt) { f = 0; autoAt = T + 11; }
    if (f >= 0) { const was = f; f += dt; if (was < LOOSE && f >= LOOSE) { flew = 0; buzz = 0; } if (f > END) { f = -1; if (autoAt === Infinity) autoAt = T + 14; } }
    let i = 0; const t = Math.max(0, f); while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
    const u = f < 0 ? 0 : clamp((t - keys[i][0]) / (keys[i + 1][0] - keys[i][0]), 0, 1), P = blend(keys[i][1], keys[i + 1][1], i === 6 ? 1 - (1 - u) ** 3 : u * u * (3 - 2 * u)), idle = 1 - P.st, br = Math.sin(T * 1.5), sw = Math.sin(T * 0.55) * idle;
    // 몸통, 다리
    hero.updateMatrixWorld(true); inv.copy(hero.matrixWorld).invert();
    by.hips.position.set(0.16 * sw - 0.1 * P.st, 9.6 - 0.2 - 0.32 * P.st + 0.02 * br, 0.05 + 0.05 * P.st); by.hips.rotation.set(0, P.yaw, 0.02 * sw);
    by.spine.rotation.set(P.lean + 0.012 * br, P.chest * 0.5, -0.02 * sw); by.chest.rotation.set(-0.015 * br + 0.02, P.chest * 0.5, 0); by.chest.scale.setScalar(1 + 0.006 * br);
    const gaze = (Math.sin(T * 0.37) + 0.5 * Math.sin(T * 0.9)) * 0.13 * idle + 0.12 * idle; by.neck.rotation.set(0.05, P.look * 0.42 + gaze * 0.4, 0); by.head.rotation.set(-0.05 + 0.02 * Math.sin(T * 0.7), P.look * 0.58 + gaze * 0.6, -0.04 * P.pull); eyes.forEach(e => e.rotation.set(0.02, gaze * 0.5 + 0.07 * Math.sign(Math.sin(T * 0.8)) * idle, 0));
    by.hips.updateMatrixWorld(true);
    const s1 = ss(0, 0.55, P.st), s2 = ss(0.4, 1, P.st);
    for (const [S, s, a, b, ya, yb] of [['L', s1, V(1.12, 0.97, 0.4), V(0.45, 0.97, 2.0), 0.2, -0.45], ['R', s2, V(-1.2, 0.97, -0.3), V(-0.6, 0.97, -1.95), -0.42, -1.35]]) {
      const F = a.lerp(b, s), y = ya + (yb - ya) * s; F.y += Math.sin(s * Math.PI) * 0.7; const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.sin(s * Math.PI) * 0.25, y, 0)); limb(by['th' + S], by['sh' + S], by['ft' + S], F, V(Math.sin(y), 0.15, Math.cos(y)), V(0, -1, 0), V(0, 0, 1), q);
    }
    // 왼손과 활
    P.lp.y += 0.03 * br; const qL = hand(1, P.ld, P.lm); limb(by.arL, by.foL, by.haL, P.lp, P.le, V(1, 0, 0), V(0, 0, -1), qL, true);
    const wL = wpos(by.haL); bow.o.quaternion.copy(turn(V(0, 0, 1), V(-1, 0, 0), V(1, 0, 0).applyQuaternion(qL), V(0, -1, 0).applyQuaternion(qL))); bow.o.position.set(0.86, -0.2, 0.04).applyQuaternion(qL).add(wL);
    const z = buzz < 0.8 ? Math.sin(buzz * 95) * Math.exp(-buzz * 7) * 0.22 : 0; bow.pull(f > LOOSE && f < 3.7 ? 0 : P.pull, z);
    // 오른손: 시위를 잡으면 시위를 따라간다
    const N = bow.nock.clone().applyQuaternion(bow.o.quaternion).add(bow.o.position), qR = hand(-1, P.rd, P.rm), held = f > LOOSE ? 0 : ss(0.35, 1, P.str) || 0; const tgt = N.clone().sub(V(-1.2, -0.24, 0.02).applyQuaternion(qR)); P.rp.lerp(tgt, held);
    limb(by.arR, by.foR, by.haR, P.rp, P.re, V(-1, 0, 0), V(0, 0, -1), qR, true);
    curl('L', 1, -0.03, 1.0, 1.35, 0.75); by.taL.rotation.set(0, 0.75, -0.4); by.tbL.rotation.set(0, 0.4, -0.45); by.tcL.rotation.set(0, 0.2, -0.5);
    const g = Math.max(P.hook, P.grab * 0.8), rl = 0.3 + 0.04 * br; curl('R', -1, 0.12 * (1 - g), rl * (1 - g) + 0.45 * g, 0.42 * (1 - g) + 1.35 * g, 0.22 * (1 - g) + 0.7 * g); by.taR.rotation.set(0, -0.35 - 0.4 * g, 0.2 + 0.35 * g); by.tbR.rotation.set(0, -0.15 - 0.25 * g, 0.1 + 0.3 * g); by.tcR.rotation.set(0, -0.15, 0.2);
    // 화살
    arrow.visible = f > 0.66 && f < LOOSE; if (arrow.visible) { const rest = V(0.24, 0.1, 0.05).applyQuaternion(bow.o.quaternion).add(bow.o.position), nk = V(-1.2, -0.24, 0.02).applyQuaternion(wquat(by.haR)).add(wpos(by.haR)), k = ss(0.8, 1.3, f), d = V(0.1, -1, 0.15).normalize().lerp(rest.sub(nk).normalize(), k).normalize(); arrow.position.copy(nk); arrow.quaternion.setFromUnitVectors(V(0, 0, 1), d); fp.copy(nk); fd.copy(d); }
    fly.visible = flew < 0.9; if (fly.visible) { fly.position.copy(fp).addScaledVector(fd, 4.6 + flew * 330); fly.quaternion.setFromUnitVectors(V(0, 0, 1), fd); }
    // 망토
    hero.updateMatrixWorld(true); const cm = local(by.chest).clone().multiply(new THREE.Matrix4().makeTranslation(-J.chest[0], -J.chest[1], -J.chest[2])), hm = local(by.hips).clone().multiply(new THREE.Matrix4().makeTranslation(0, -J.hips[1], 0));
    const cap = (n, a, b, r) => { const c = caps[n]; c.a.copy(a); c.d.copy(b).sub(a); c.l = c.d.lengthSq() || 1; c.r = r; };
    cap(0, V(0.55, 13.7, -0.05).applyMatrix4(cm), V(0.5, 10, 0).applyMatrix4(hm), 1.26); cap(1, V(-0.55, 13.7, -0.05).applyMatrix4(cm), V(-0.5, 10, 0).applyMatrix4(hm), 1.26); cap(2, V(0.6, 10, 0).applyMatrix4(hm), V(0.7, 8, 0).applyMatrix4(hm), 1.3); cap(3, V(-0.6, 10, 0).applyMatrix4(hm), V(-0.7, 8, 0).applyMatrix4(hm), 1.3);
    cap(4, wpos(by.thL), wpos(by.shL), 1.0); cap(5, wpos(by.thR), wpos(by.shR), 1.0); cap(6, V(-1.62, 7, -0.6).applyMatrix4(hm), V(-1.95, 12.6, -1.5).applyMatrix4(hm), 0.55); cap(7, wpos(by.arL), wpos(by.foL), 0.72); cap(8, wpos(by.arR), wpos(by.foR), 0.72);
    capeT = Math.min(capeT + dt, 0.07); while (capeT >= 1 / 60) { capeT -= 1 / 60; cape.step(cm, caps, T); }
  }

  /* ---- 조작 ---- */
  $('#shoot').onclick = shoot; document.querySelectorAll('[name=view]').forEach(r => r.onchange = () => { now = r.value; aim(); glide = 1; });
  addEventListener('keydown', e => { if (e.code === 'Space' && !e.repeat && e.target.name !== 'view') { e.preventDefault(); shoot(); } });
  let last = 0, slow = 0, cnt = 0, hold = false;
  const draw = dt => { pose(dt); cape.done(); if (glide) { const k = 1 - Math.exp(-dt * 4.5); camera.position.lerp(goal, k); if (camera.position.length() < 1.5 && now !== 'face') camera.position.setLength(1.5); ctl.target.lerp(goalT, k); if (camera.position.distanceTo(goal) < 0.01) glide = 0; } ctl.update(); return post.renderAsync(); };
  for (let i = 0; i < 90; i++) pose(1 / 60); bar(0.95); await draw(0.001); bar(1); document.body.classList.add('ready'); autoAt = T + 2.5;
  renderer.setAnimationLoop(t => { if (hold) return; const raw = t - last, dt = Math.min(0.05, raw / 1000 || 0.016); last = t; if (raw < 200) { slow += raw; if (++cnt === 60) { if (slow / 60 > 23 && dpr > 0.75) { dpr = Math.max(0.75, dpr * 0.85); size(false); } slow = cnt = 0; } } draw(dt); });
  window.hunter = { shoot, camera, ctl, renderer, post, by, face, backend: renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL 2', tris: Object.fromEntries(Object.entries(geo).map(([k, g]) => [k, g.index.count / 3])),
    async film(s, fps = 60) { hold = true; for (let i = 0; i < s * fps; i++) pose(1 / fps); await new Promise(requestAnimationFrame); await draw(0.0001); }, look(a, d, y, ty, tx = 0) { glide = 0; camera.position.set(Math.sin(face + a) * d, y, Math.cos(face + a) * d); ctl.target.set(tx, ty, 0); ctl.update(); } };
}
start().catch(e => { console.error(e); $('#load p').textContent = '이 브라우저에서는 캐릭터를 그릴 수 없어요. 최신 크롬이나 엣지로 열어 주세요.'; });
