// 그리핀 경기장: 말을 몰고, 직접 겨눠서, 그리핀 한 마리와 싸운다.
import * as THREE from 'three/webgpu';
import { pass, uniform, uv, vec3, smoothstep, positionLocal } from 'three/tsl';
import { bloom } from './vendor/BloomNode.js';
import { horseRig } from './horse/rig.js';
import { heroRig } from './hero/rig.js';
import { griffinRig } from './griffin/rig.js';
import { makeBrain, HP, STAG } from './brain.js';
import { makePlace, pillars, R, PH } from './place.js';
import { S as SND, wake, mute } from './sound.js';

const $ = s => document.querySelector(s), V = (x, y, z) => new THREE.Vector3(x, y, z), { clamp, lerp } = THREE.MathUtils, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), root = document.body.classList;
let touch = matchMedia('(pointer:coarse)').matches; const phone = touch && Math.min(screen.width, screen.height) < 820; root.add(touch ? 'isTouch' : 'mouse'); const bar = v => { $('#lb i').style.width = v * 100 + '%'; };
const LIFE = 100, COST = 34;

async function start() {
  const renderer = new THREE.WebGPURenderer({ antialias: true, canvas: $('canvas') }); await renderer.init();
  let dpr = Math.min(devicePixelRatio, phone ? 1.4 : 1.75);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(58, 1, 0.1, 160), ld = new THREE.TextureLoader(), sky = await ld.loadAsync('./field.jpg');
  sky.mapping = THREE.EquirectangularReflectionMapping; sky.colorSpace = THREE.SRGBColorSpace; scene.background = scene.environment = sky; scene.environmentIntensity = 1.05; scene.backgroundIntensity = 0.9;
  const sun = new THREE.DirectionalLight(0xffdcae, 4.2), MS = phone ? 1024 : 2048; sun.position.set(0.752, 0.62, 0.554).multiplyScalar(45); sun.castShadow = true; sun.shadow.mapSize.set(MS, MS); Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 5, far: 95 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; const sunDir = sun.position.clone(); const fill = new THREE.DirectionalLight(0xe4ebff, 1.7); scene.add(sun, sun.target, fill, fill.target);
  const place = await makePlace(scene, ld); bar(0.06);
  const H = await horseRig(scene, phone ? 2.1 : 1.6, v => bar(0.06 + v * 0.3), k => SND.hoof(k)), K = await heroRig(H.by.root, H.J.root, phone ? 2.1 : 1.6, phone, v => bar(0.36 + v * 0.27)), G = await griffinRig(scene, phone ? 2.1 : 1.6, phone, v => bar(0.63 + v * 0.32)), C = G.C, pos = H.pos;

  /* ---- 신호와 바람 칼날 ---- */
  const flat = (geo, node, col) => { const k = uniform(0), hot = uniform(0), m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false }); m.colorNode = vec3(...col).mul(hot.mul(1.2).add(1)); m.opacityNode = node.mul(k); const e = new THREE.Mesh(geo, m); e.position.y = 0.04; e.visible = false; e.renderOrder = 1; scene.add(e); return { e, k, hot }; };
  const ex = smoothstep(0, 0.08, uv().x).mul(smoothstep(1, 0.92, uv().x)), line = flat(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5), ex.oneMinus().mul(0.4).add(0.52), [0.95, 0.035, 0.01]);
  const rr = positionLocal.xz.length().div(14), cone = flat(new THREE.CircleGeometry(14, 40, Math.PI / 2 - 0.5, 1).rotateX(Math.PI / 2), smoothstep(0.9, 1, rr).mul(0.45).add(0.36), [0.06, 0.5, 0.85]); cone.e.material.side = THREE.DoubleSide;
  const bg = new THREE.TorusGeometry(1.0, 0.13, 6, 28, 2.2).rotateZ(Math.PI / 2 - 1.1).scale(1, 1, 2.2).rotateX(Math.PI / 2), bm = new THREE.MeshBasicNodeMaterial({ transparent: true, opacity: 0.88, depthWrite: false, color: new THREE.Color(0.3, 1.5, 2.1) }); { const p = bg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), t = 1 - (x / 0.95) ** 2; p.setY(i, p.getY(i) * Math.max(0.05, t)); } bg.scale(1.35, 1.35, 1.35); }
  const blades = Array.from({ length: 10 }, () => { const e = new THREE.Mesh(bg, bm); e.visible = false; scene.add(e); return { e, on: false, d: V(), n: 0 }; });
  // 약초: 지나가면 체력이 찬다
  const herb = new THREE.Group(); { const lm = new THREE.MeshStandardNodeMaterial({ color: 0x4f9a35, roughness: 0.6, side: THREE.DoubleSide, emissive: 0x2c6d1c, emissiveIntensity: 0.9 }), fl = new THREE.MeshStandardNodeMaterial({ color: 0xffe9a8, emissive: 0xffc75a, emissiveIntensity: 1.2 }); for (let i = 0; i < 9; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6).scale(0.32, 1, 0.08).translate(0, 0.27, 0), lm); l.rotation.set(0.35 + (i % 3) * 0.28, i * 2.4, 0, 'YXZ'); l.castShadow = true; herb.add(l); } for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), fl); f.position.set(Math.sin(i * 1.7) * 0.12, 0.5 + 0.06 * i, Math.cos(i * 1.7) * 0.12); herb.add(f); } herb.scale.setScalar(1.5); herb.visible = false; scene.add(herb); }
  const ringH = flat(new THREE.RingGeometry(0.8, 1.05, 40).rotateX(-Math.PI / 2), uv().x.mul(0).add(0.7), [0.55, 1, 0.4]);

  /* ---- 상태 ---- */
  const me = { pos, vel: V() }, inp = { x: 0, z: 0, fire: false }, st = { on: false, over: '', hp: LIFE, sta: 100, dash: 0, safe: 0, t: 0, shots: 0, hits: 0, heads: 0, shake: 0, slow: 0, herbT: 14, flapT: 0, endT: 0 }, aimAt = V(0, 2, 10);
  let yaw = 0, pit = 0, dist = 5.5, turn = 0, sayT = 0, crossT = 0, redK = 0, stuck = 0;
  const say = (t, k = '') => { const e = $('#say'); e.textContent = t; e.className = 'on ' + k; sayT = 2.2; };
  const hitSeg = (ax, az, bx, bz, p, r) => { const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz || 1, t = clamp(((p.x - ax) * dx + (p.z - az) * dz) / l, 0, 1); return Math.hypot(ax + dx * t - p.x, az + dz * t - p.z) < r ? t : -1; };
  const burst = (x, z, n, s) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28; H.puff(V(x + Math.sin(a) * 0.7, 0, z + Math.cos(a) * 0.7), V(Math.sin(a) * s, 0, Math.cos(a) * s)); } };
  const world = { R, pillars, player: me, say,
    hurt(d, x, z, soft) { if (st.over || (st.safe > 0 && !soft) || st.dash > 0) return; st.hp = Math.max(0, st.hp - d); st.safe = soft ? 0 : 0.9; st.shake = Math.max(st.shake, soft ? 0.12 : 0.35); st.slow = soft ? 0.1 : 0.35; redK = soft ? 0.5 : 1; SND.hurt(); if (st.hp === 0) end('lose'); },
    push(x, z) { if (st.dash <= 0) { pos.x += x; pos.z += z; } }, covered: (x, z) => pillars.some(p => hitSeg(x, z, pos.x, pos.z, p, p.r + 0.15) >= 0),
    blade(x, y, z, a) { const b = blades.find(b => !b.on); if (!b) return; b.on = true; b.n = 0; b.near = false; const d = Math.hypot(pos.x - x, pos.z - z), v = 14; b.d.set(Math.sin(a) * v, -(y - 1.5) / Math.max(0.4, d / v), Math.cos(a) * v); b.e.position.set(x, y, z); b.e.rotation.set(0, a, 0); b.e.visible = true; SND.blade(); },
    line(k, x, z, a, far, hot) { line.e.visible = k > 0; line.k.value = k; if (!k) return; line.hot.value = hot ? 1 : 0; line.e.position.set(x, 0.04, z); line.e.rotation.y = a; line.e.scale.set(3.6, 1, far); }, cone(k, x, z, a, hot) { cone.e.visible = k > 0; cone.k.value = k; if (!k) return; cone.hot.value = hot ? 0.6 : 0; cone.e.position.set(x, 0.045, z); cone.e.rotation.y = a; },
    fx(n, l) { if (n === 'cry') SND.cry(l); if (n === 'dive') SND.dive(); if (n === 'gust') { SND.gust(); burst(C.x, C.z, 8, 4); } if (n === 'land') { burst(C.x, C.z, 6, 2.5); } if (n === 'crash' || n === 'dead') { SND.crash(); st.shake = 0.3; burst(C.x, C.z, 10, 3); } if (n === 'dead') end('win'); } };
  const boss = makeBrain(C, world);
  function end(how) { if (st.over) return; st.over = how; st.endT = 0; inp.fire = false; line.e.visible = cone.e.visible = false; if (how === 'win') { SND.win(); say('이겼어요! 그리핀이 고개를 숙여요', 'good'); } else { SND.lose(); say('말이 지쳐서 멈췄어요', 'warn'); } }

  /* ---- 화살 ---- */
  const pool = Array.from({ length: 26 }, () => { const a = K.makeArrow(); a.scale.setScalar(0.1); a.visible = false; scene.add(a); return { e: a, fly: false, v: V(), life: 0 }; }), Z = V(0, 0, 1), tip = V(), tip2 = V(), tmp = V(); let ai = 0;
  const loosed = (arrow, p) => { const o = pool[ai++ % pool.length]; o.e.removeFromParent(); scene.add(o.e); o.e.scale.setScalar(0.1); o.e.visible = true; o.fly = true; o.life = 0; o.p = p; o.e.position.setFromMatrixPosition(arrow.matrixWorld); const v = lerp(28, 58, p), d = aimAt.clone().sub(o.e.position), t = d.length() / v; o.v.copy(d).normalize().multiplyScalar(v); o.v.y += 3 * t; o.e.quaternion.setFromUnitVectors(Z, tmp.copy(o.v).normalize()); st.shots++; SND.shoot(p); };
  function arrows(dt) {
    let sp = null; for (const o of pool) { if (!o.fly) continue; o.life += dt; o.v.y -= 6 * dt; const u = tmp.copy(o.v).normalize(); tip.copy(o.e.position).addScaledVector(u, 0.78); if (o.life <= dt * 1.5) tip.copy(o.e.position); o.e.position.addScaledVector(o.v, dt); tip2.copy(o.e.position).addScaledVector(u, 0.78); o.e.quaternion.setFromUnitVectors(Z, u); if (o.life > 3) { o.fly = false; o.e.visible = false; continue; }
      const d = tip2.clone().sub(tip), l = d.length() || 1; d.divideScalar(l); let best = null, bt = 9;
      if (!['dead', 'sleep'].includes(boss.state)) { sp ??= G.spots(); for (const [n, c, r] of sp) { const q = c.clone().sub(tip), t = clamp(q.dot(d), 0, l), e = tip.clone().addScaledVector(d, t).distanceTo(c), rr = r + (touch ? 0.2 : 0.1); if (e < rr && t / l < bt) { bt = t / l; best = [n, e, r]; } } }
      if (best) { const [n, e, r] = best, head = n === 'head'; o.fly = false; tip.addScaledVector(d, bt * l); const c = sp.find(s => s[0] === n)[1], off = c.clone().sub(tip); if (e > r * 0.6) tip.addScaledVector(off.normalize(), e - r * 0.6); o.e.position.copy(tip).addScaledVector(d, -0.62); o.e.updateMatrixWorld(true); G.by[n].attach(o.e); const dmg = boss.damage((7 + 17 * o.p) * (head ? 1.6 : 1), head); if (dmg) { st.hits++; if (head) st.heads++; G.hit(); SND.hit(head); num(tip, dmg, head); crossT = 0.18; $('#cross').classList.toggle('head', head); } continue; }
      let s = -1; for (const p of pillars) { const t = hitSeg(tip.x, tip.z, tip2.x, tip2.z, p, 0.93); if (t >= 0 && lerp(tip.y, tip2.y, t) < PH) { s = t; break; } } if (s < 0 && tip2.y < 0.02) s = clamp(tip.y / Math.max(0.001, tip.y - tip2.y), 0, 1); if (s < 0 && Math.hypot(tip2.x, tip2.z) > R && tip2.y < 3.2) s = 0.9; if (s < 0 && Math.hypot(tip2.x, tip2.z) > R + 4) { o.fly = false; o.e.visible = false; }
      if (s >= 0) { o.fly = false; o.e.position.copy(tip).lerp(tip2, s).addScaledVector(u, -0.66); SND.wood(); } }
  }
  const nums = Array.from({ length: 8 }, () => { const e = document.createElement('span'); e.className = 'num'; $('#hud').append(e); return { e, t: 9, p: V() }; }); let ni = 0;
  const num = (p, d, big) => { const n = nums[ni++ % 8]; n.t = 0; n.p.copy(p); n.e.textContent = d; n.e.classList.toggle('big', big); };

  /* ---- 한 걸음 ---- */
  const PROBE = [[1.75, 0.42], [0.7, 0.62], [-0.4, 0.62], [-1.35, 0.55]];
  function bump() { const sn = Math.sin(H.S.yaw ?? 0), cs = Math.cos(H.S.yaw ?? 0); let hit = false; for (let it = 0; it < 3; it++) for (const [z, r] of PROBE) { const x = pos.x + sn * z, y = pos.z + cs * z, d = Math.hypot(x, y), M = R - 0.3 - r; if (d > M) { pos.x -= x / d * (d - M); pos.z -= y / d * (d - M); hit = true; } const solid = (px, pz, pr) => { const a = pos.x + sn * z - px, b = pos.z + cs * z - pz, l = Math.hypot(a, b) || 0.01, m = pr + r + 0.22; if (l < m) { pos.x += a / l * (m - l); pos.z += b / l * (m - l); hit = true; } }; for (const p of pillars) solid(p.x, p.z, p.r); if (C.h < 1.2 && boss.state !== 'swoop') for (const k of [1.3, 0.2, -0.9]) solid(C.x + Math.sin(C.yaw) * k, C.z + Math.cos(C.yaw) * k, 0.95); } return hit; }
  const doDash = () => { if (!st.on || st.over || st.dash > 0 || st.sta < COST) return; st.sta -= COST; st.dash = 0.42; SND.dash(); burst(pos.x, pos.z, 4, 2); };
  function aimPoint() { const o = camera.position, d = V(); camera.getWorldDirection(d); let t = d.y < -0.02 ? Math.min(42, o.y / -d.y) : 42, b = 9; for (const [, c, r] of G.spots()) { const q = c.clone().sub(o), s = q.dot(d), e = Math.sqrt(Math.max(0, q.lengthSq() - s * s)) - r; if (s > dist && e < 0.5 && e < b) { b = e; t = s; } } aimAt.copy(o).addScaledVector(d, Math.max(t, dist + 3)); }
  function cam(dt) {
    const asp = camera.aspect, up = asp < 0.8, sh = up ? 0.55 : 1.0, dr = K.draw, D = (up ? 7 : 5.6) - dr * 0.9, fov = (up ? 66 : 58) - 7 * dr; if (Math.abs(camera.fov - fov) > 0.05) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 9); camera.updateProjectionMatrix(); }
    const d = V(Math.sin(yaw) * Math.cos(pit), Math.sin(pit), Math.cos(yaw) * Math.cos(pit)), T = V(pos.x - Math.cos(yaw) * sh, 2.55, pos.z + Math.sin(yaw) * sh), ok = l => { const x = T.x - d.x * l, y = T.y - d.y * l, z = T.z - d.z * l; return y > 0.35 && (Math.hypot(x, z) < R - 0.5) && !pillars.some(p => y < PH + 0.4 && Math.hypot(p.x - x, p.z - z) < p.r + 0.45); }; { const h = Math.hypot(T.x, T.z), M = R - 0.6; if (h > M) { T.x *= M / h; T.z *= M / h; } for (const p of pillars) { const a = T.x - p.x, b = T.z - p.z, l = Math.hypot(a, b) || 1, m = p.r + 0.5; if (l < m) { T.x = p.x + a / l * m; T.z = p.z + b / l * m; } } }
    let l = 0.4; while (l < D && ok(l + 0.12)) l += 0.12; dist = l < dist ? l : Math.min(l, dist + dt * 4); st.shake = Math.max(0, st.shake - dt * 0.9); const s = st.shake * 0.35;
    camera.position.set(T.x - d.x * dist + (Math.random() - 0.5) * s, T.y - d.y * dist + (Math.random() - 0.5) * s, T.z - d.z * dist + (Math.random() - 0.5) * s); camera.lookAt(tmp.copy(camera.position).add(d)); camera.updateMatrixWorld(true);
  }
  // 이기면 카메라가 고개 숙인 그리핀에게 간다
  let shotA = null; function winCam() { const k0 = clamp((st.endT - 1.3) / 1.6, 0, 1), k = k0 * k0 * (3 - 2 * k0); if (st.over !== 'win' || !k) { shotA = null; return; } const at = a => [C.x + Math.sin(a) * 6.2, C.z + Math.cos(a) * 6.2]; if (shotA === null) { shotA = C.yaw + 0.7; for (const d of [0.7, -0.7, 1.2, -1.2, 0.3, 2, -2]) { const [x, z] = at(C.yaw + d); if (Math.hypot(x, z) < R - 1 && Math.hypot(x - pos.x, z - pos.z) > 2.5 && !pillars.some(p => hitSeg(x, z, C.x, C.z, p, p.r + 0.6) >= 0)) { shotA = C.yaw + d; break; } } }
    const [x, z] = at(shotA), dir = V(); camera.getWorldDirection(dir); tmp.copy(camera.position).addScaledVector(dir, 8).lerp(V(C.x, 1.5, C.z), k); camera.position.lerp(V(x, 1.9, z), k); camera.lookAt(tmp); camera.updateMatrixWorld(true); }
  function assist(dt) { if (K.draw < 0.05 || st.over) return; const lim = touch ? 0.24 : 0.07, k = touch ? 5 : 2; let b = lim, m = null; for (const [, c] of G.spots().slice(0, 4)) { const q = c.clone().sub(camera.position), a = wrap(Math.atan2(q.x, q.z) - yaw), p = Math.atan2(q.y, Math.hypot(q.x, q.z)) - pit, e = Math.hypot(a, p); if (e < b) { b = e; m = [a, p]; } } if (m) { yaw += m[0] * Math.min(1, dt * k); pit += m[1] * Math.min(1, dt * k); } }
  function sim(dt) {
    st.t += st.over ? 0 : dt; const L = Math.min(1, Math.hypot(inp.x, inp.z)), go = !st.over && L > 0.2; st.dash = Math.max(0, st.dash - dt); st.safe = Math.max(0, st.safe - dt); st.slow = Math.max(0, st.slow - dt); st.sta = Math.min(100, st.sta + dt * 21);
    const d = go ? wrap(yaw + Math.atan2(-inp.x, inp.z) - (H.S.yaw ?? 0)) : 0, max = st.dash > 0 ? 1.6 : 3.1; turn += (clamp(d * 5.5, -max, max) * Math.min(1, H.S.speed / 3 + 0.25) - turn) * Math.min(1, dt * 11); if (!go && H.S.speed < 0.3) turn = 0;
    H.set({ want: st.dash > 0 || go ? (st.dash > 0 || (L > 0.6 && st.slow <= 0) ? 2 : 1) : 0, dash: st.dash > 0 ? Math.min(1, st.dash / 0.12) : 0, turn });
    const x0 = pos.x, z0 = pos.z; H.pose(dt); if (bump()) { H.place(); stuck = 0.3; } stuck = Math.max(0, stuck - dt); me.vel.set((pos.x - x0) / dt, 0, (pos.z - z0) / dt); H.horse.updateMatrixWorld(true);
    boss.step(dt); if (C.air > 0.3 && C.glide < 0.5 && !st.over) { st.flapT -= dt * C.flap; if (st.flapT < 0) { st.flapT = 1; SND.flap(); } } G.pose(dt); cam(dt); winCam(); assist(dt); aimPoint();
    K.pose(dt, H.S, aimAt, loosed, inp.fire && !st.over); H.tack(K.R.hand, K.R.P.rein); arrows(dt);
    for (const b of blades) { if (!b.on) continue; b.n += dt; const p = b.e.position, x = p.x, z = p.z; p.addScaledVector(b.d, dt); if (p.y < 1.35) { p.y = 1.35; b.d.y = 0; } b.e.rotation.z = 0.35 * Math.sin(b.n * 9); const h = Math.hypot(pos.x - p.x, pos.z - p.z); if (p.y < 3 && h < 1.25) { world.hurt(13, p.x, p.z); b.on = st.dash > 0; } if (b.n > 4 || Math.hypot(p.x, p.z) > R - 0.4 || (p.y < PH && pillars.some(q => hitSeg(x, z, p.x, p.z, q, q.r + 0.3) >= 0))) { b.on = false; burst(p.x, p.z, 2, 1.5); } b.e.visible = b.on; }
    // 약초
    if (!st.over && !herb.visible && st.hp < 85 && (st.herbT -= dt) < 0) { for (let i = 0; i < 30; i++) { const a = Math.random() * 6.28, r = 4 + Math.random() * 15; herb.position.set(Math.sin(a) * r, 0, Math.cos(a) * r); if (pillars.every(p => Math.hypot(p.x - herb.position.x, p.z - herb.position.z) > 3) && Math.hypot(pos.x - herb.position.x, pos.z - herb.position.z) > 7) break; } herb.visible = ringH.e.visible = true; ringH.e.position.set(herb.position.x, 0.05, herb.position.z); say('약초가 자랐어요! 지나가면 체력이 차요'); }
    if (herb.visible) { herb.rotation.y += dt; ringH.k.value = 0.6 + 0.3 * Math.sin(st.t * 4); if (!st.over && Math.hypot(pos.x - herb.position.x, pos.z - herb.position.z) < 1.7) { herb.visible = ringH.e.visible = false; st.herbT = 24; st.hp = Math.min(LIFE, st.hp + 30); SND.heal(); say('체력이 찼어요', 'good'); } }
    if (st.over) { st.endT += dt; if (st.on && st.endT > (st.over === 'win' ? 5.5 : 2.8)) result(); }
    fill.target.position.copy(pos); fill.position.copy(camera.position); fill.position.y += 3; place.time.value += dt; sun.target.position.set((pos.x + C.x) / 2, 0, (pos.z + C.z) / 2); sun.position.copy(sun.target.position).add(sunDir);
    { const z = clamp(Math.hypot(pos.x - C.x, pos.z - C.z) / 2 + 5, 9, 26), c = sun.shadow.camera; const q = Math.ceil(z / 3) * 3; if (c.right !== q) { c.left = c.bottom = -q; c.right = c.top = q; c.updateProjectionMatrix(); } }
    sayT -= dt; crossT -= dt; redK = Math.max(st.hp < 28 && !st.over ? 0.35 : 0, redK - dt * 2);
  }
  /* ---- 화면 글씨 ---- */
  const el = { boss: $('#boss .bar i'), stag: $('#boss .st i'), hp: $('#hp i'), sta: $('#me .st i'), draw: $('#cross .d'), cross: $('#cross'), say: $('#say'), red: $('#red'), find: $('#find') };
  function hud(dt) {
    const sx = (e, v) => { e.style.transform = `scaleX(${clamp(v, 0, 1).toFixed(3)})`; }; sx(el.boss, boss.hp / HP); sx(el.stag, boss.state === 'stun' ? 1 - boss.t / boss.long : boss.stag / STAG); sx(el.hp, st.hp / LIFE); sx(el.sta, st.sta / 100);
    el.draw.style.strokeDashoffset = 151 * (1 - K.draw); el.cross.classList.toggle('hit', crossT > 0); if (sayT <= 0) el.say.classList.remove('on'); el.red.style.opacity = redK;
    for (const n of nums) { if (n.t > 1) continue; n.t += dt; tmp.copy(n.p).project(camera); n.e.style.opacity = tmp.z > 1 ? 0 : clamp(2 - n.t * 2, 0, 1); n.e.style.transform = `translate(${(tmp.x + 1) / 2 * innerWidth}px,${(1 - tmp.y) / 2 * innerHeight - n.t * 46}px)`; }
    tmp.set(C.x, C.h + 1.4, C.z).applyMatrix4(camera.matrixWorldInverse); const beh = tmp.z > 0, x0 = tmp.x, y0 = tmp.y; tmp.applyMatrix4(camera.projectionMatrix); const off = !st.over && (beh || Math.abs(tmp.x) > 0.95 || Math.abs(tmp.y) > 0.95); el.find.style.display = off ? 'block' : 'none'; if (off) { const a = Math.atan2(-y0, x0), m = Math.min(innerWidth, innerHeight) * 0.34; el.find.style.transform = `translate(${innerWidth / 2 + Math.cos(a) * m}px,${innerHeight / 2 + Math.sin(a) * m}px) rotate(${a}rad)`; }
  }

  /* ---- 시작, 멈춤, 결과 ---- */
  function reset() { H.stop(); K.reset(); pos.set(-5, 0, -13); H.set({ yaw: 0.22 }); H.place(); yaw = 0.22; pit = 0.04; turn = 0; dist = 5; Object.assign(st, { over: '', hp: LIFE, sta: 100, dash: 0, safe: 0, t: 0, shots: 0, hits: 0, heads: 0, shake: 0, slow: 0, herbT: 14, endT: 0 }); inp.x = inp.z = 0; inp.fire = false; herb.visible = ringH.e.visible = false; for (const b of blades) b.on = b.e.visible = false; for (const o of pool) { o.fly = false; o.e.visible = false; } boss.start(); }
  const keys = {}; let locked = false, mode = 'title';
  function play() { camera.clearViewOffset(); if (mode !== 'pause') reset(); mode = 'play'; st.on = true; root.remove('first'); root.add('play'); wake(); if (!touch) { try { $('canvas').requestPointerLock()?.catch?.(() => {}); } catch { /* 잠글 수 없으면 그냥 움직인다 */ } } }
  function menu(h, t, b, help) { st.on = false; root.remove('play'); $('h1').textContent = h; $('#txt').textContent = t; $('#go').textContent = b; document.querySelectorAll('dl').forEach(d => { d.hidden = !help; d.style.display = help ? '' : 'none'; }); inp.fire = false; inp.x = inp.z = 0; for (const k in keys) keys[k] = false; if (document.pointerLockElement) document.exitPointerLock(); }
  const pause = () => { if (mode === 'play' && st.on && !st.over) { mode = 'pause'; menu('잠깐 멈춤', '준비되면 이어서 싸워요.', '계속하기', true); } };
  function result() { const win = st.over === 'win', m = Math.floor(st.t / 60), s = Math.round(st.t % 60), acc = st.shots ? Math.round(st.hits / st.shots * 100) : 0; mode = win ? 'win' : 'lose'; menu(win ? '이겼어요!' : '아깝다!', (win ? '그리핀이 고개를 숙였어요. ' : `그리핀의 체력이 ${Math.ceil(boss.hp / HP * 100)}% 남았어요. `) + `걸린 시간 ${m ? m + '분 ' : ''}${s}초, 명중률 ${acc}%, 머리 맞힌 횟수 ${st.heads}번.` + (win ? '' : ' 바람이 불 때는 기둥 뒤로 숨어 보세요.'), '다시 싸우기', false); }
  $('#go').onclick = play; $('#pause').onclick = pause; $('#mute').onclick = () => { wake(); $('#mute').classList.toggle('off', !mute()); };
  document.addEventListener('pointerlockchange', () => { const was = locked; locked = !!document.pointerLockElement; if (was && !locked) pause(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

  /* ---- 조작 ---- */
  const move = () => { inp.x = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0); inp.z = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0); }, look = (x, y, k) => { yaw = wrap(yaw - x * k * (1 - 0.35 * K.draw)); pit = clamp(pit - y * k * (1 - 0.35 * K.draw), -0.5, 1.0); };
  addEventListener('keydown', e => { if (!st.on) return; if (/^(Key[WASD]|Arrow|Space|Shift)/.test(e.code)) e.preventDefault(); if (e.repeat) return; keys[e.code] = true; if (e.code === 'Space' || e.code.startsWith('Shift')) doDash(); else if (e.code === 'Escape' || e.code === 'KeyP') pause(); else if (e.code === 'KeyM') $('#mute').click(); move(); });
  addEventListener('keyup', e => { keys[e.code] = false; if (st.on) move(); }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; inp.fire = false; if (!touch) inp.x = inp.z = 0; });
  const cv = $('canvas'); addEventListener('mousemove', e => { if (st.on && !touch) look(e.movementX, e.movementY, 0.0024); }); addEventListener('mousedown', e => { if (st.on && !touch && e.button === 0 && !e.target.closest('button')) { inp.fire = true; if (!locked) try { cv.requestPointerLock()?.catch?.(() => {}); } catch { /* 괜찮다 */ } } }); addEventListener('mouseup', e => { if (e.button === 0 && !touch) inp.fire = false; }); addEventListener('contextmenu', e => e.preventDefault());
  // 터치: 왼쪽은 말, 오른쪽은 둘러보기, 활 단추는 누른 채 끌어서 겨눈다
  const drag = (e, f) => { let id = -1, x = 0, y = 0; e.addEventListener('pointerdown', v => { if (v.pointerType === 'mouse' && !touch) return; if (id >= 0) return; id = v.pointerId; x = v.clientX; y = v.clientY; try { e.setPointerCapture(id); } catch { /* 괜찮다 */ } f('down', x, y); v.preventDefault(); }); e.addEventListener('pointermove', v => { if (v.pointerId !== id) return; f('move', v.clientX - x, v.clientY - y, v.clientX, v.clientY); x = v.clientX; y = v.clientY; }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) e.addEventListener(n, v => { if (v.pointerId === id) { id = -1; f('up'); } }); };
  const LK = 0.0062, nub = $('#stick i'), stick = $('#stick'); let sx = 0, sy = 0; const nubTo = (x, y) => { nub.style.transform = `translate(${x}px,${y}px)`; };
  drag($('#pad'), (t, a, b, cx, cy) => { if (t === 'down') { const r = stick.getBoundingClientRect(); sx = r.left + r.width / 2; sy = r.top + r.height / 2; cx = a; cy = b; if (Math.hypot(cx - sx, cy - sy) > 90) { sx = cx; sy = cy; } } if (t === 'up') { inp.x = inp.z = 0; nubTo(0, 0); return; } const x = cx - sx, y = cy - sy, l = Math.hypot(x, y) || 1, m = Math.min(l, 48); nubTo(x / l * m, y / l * m); inp.x = x / l * m / 48; inp.z = -y / l * m / 48; });
  drag(cv, (t, x, y) => { if (t === 'move' && st.on) look(x, y, LK); }); drag($('#fire'), (t, x, y) => { if (!st.on) return; if (t === 'down') inp.fire = true; if (t === 'move') look(x, y, LK); if (t === 'up') inp.fire = false; }); $('#dash').addEventListener('pointerdown', e => { e.preventDefault(); doDash(); });

  const post = new THREE.PostProcessing(renderer), sc = pass(scene, camera), col = sc.getTextureNode(); post.outputNode = col.add(bloom(col, 0.12, 0.6, 1.0));
  function size() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); } addEventListener('resize', size); size();
  reset(); C.air = 0; let idle = 0; const title = dt => { idle += dt; H.pose(dt); G.pose(dt); K.pose(dt, H.S, null, loosed, false); H.tack(K.R.hand, K.R.P.rein); const tall = camera.aspect < 0.9, a = (tall ? -2.51 : -2.0) + 0.1 * Math.sin(idle * 0.25), w = tall ? 5.4 / camera.aspect : 7.4; camera.position.set(Math.sin(a) * w, 1.5, Math.cos(a) * w); camera.lookAt(0, tall ? 1.9 : 1.75, 0); fill.position.copy(camera.position).setY(4); fill.target.position.set(0, 1, 0); if (tall) camera.setViewOffset(innerWidth, innerHeight, 0, innerHeight * 0.24, innerWidth, innerHeight); else camera.setViewOffset(innerWidth, innerHeight, -innerWidth * 0.2, 0, innerWidth, innerHeight); place.time.value += dt; };
  { const p = 1 / 60; pos.set(-1.2, 0, -2.6); H.set({ yaw: -0.25 }); H.place(); C.x = 0.9; C.z = 2.9; C.yaw = Math.PI + 0.1; C.look = pos; for (let i = 0; i < 40; i++) title(p); }
  let last = 0, slow = 0, cnt = 0, hold = false; const frame = dt => { if (st.on) { sim(dt); hud(dt); } else if (mode === 'title') title(dt); K.cape.done(); return post.renderAsync(); };
  // 효과를 미리 한 번 그려 둔다. 처음 나올 때 안 보이거나 멈칫하지 않게
  { bar(0.97); const fx = [line.e, cone.e, ringH.e, herb, blades[0].e, pool[0].e, G.swirl], at = V(0, 0.5, 0); for (const e of fx) { e.visible = true; if (e !== G.swirl) e.position.copy(at); } for (let i = 0; i < 3; i++) { await post.renderAsync(); await new Promise(requestAnimationFrame); } for (const e of fx) e.visible = false; line.e.position.y = cone.e.position.y = 0.04; }
  await frame(0.001); bar(1); root.add('ready'); $('#go').focus();
  renderer.setAnimationLoop(t => { if (hold) return; const raw = t - last, dt = clamp(raw / 1000, 0.001, 0.05); last = t; if (raw < 200) { slow += raw; if (++cnt === 45) { if (slow / 45 > 21 && dpr > 0.7) { dpr = Math.max(0.7, dpr * 0.85); size(); } slow = cnt = 0; } } frame(dt); });
  const n = o => Object.values(o).reduce((s, g) => s + g.index.count / 3, 0);
  window.arena = { H, K, G, C, boss, st, inp, camera, world, blades, herb, renderer, post, play, reset, pause, doDash, sim, hud, end, size, get mode() { return mode; }, get yaw() { return yaw; }, get pit() { return pit; }, aim(a, p) { yaw = a; pit = p; }, hold(v = true) { hold = v; }, spots: G.spots, backend: renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL 2', tris: { horse: n(H.geo), hero: n(K.geo), griffin: n(G.geo) }, async film() { hud(0.001); K.cape.done(); await post.renderAsync(); } };
}
start().catch(e => { console.error(e); $('#load p').textContent = '이 브라우저에서는 그릴 수 없어요. 최신 크롬이나 엣지로 열어 주세요.'; });
