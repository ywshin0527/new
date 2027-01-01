// 알을 찾는 큰 용: 이야기 장면에서 날아간다
import * as THREE from 'three/webgpu';
import { makeDragon, makeSkeleton, NECK, TAIL } from './body.js';
import { materials, U } from './look.js';
export async function dragonRig(scene, tick) {
  const M = materials(), geo = await makeDragon(true, tick), { bones, by, skeleton } = makeSkeleton(), g = new THREE.Group(); g.add(bones[0]); scene.add(g); g.scale.setScalar(1.5);
  for (const k of ['skin', 'horns', 'wing']) { const m = new THREE.SkinnedMesh(geo[k], M[k]); m.bind(skeleton, new THREE.Matrix4()); m.frustumCulled = false; m.castShadow = true; g.add(m); }
  for (const k of [1, -1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.088, 20, 14), M.eye); e.position.set(0.186 * k, 0.118, 0.45); e.rotation.y = k * 1.12; e.rotation.x = -0.12; by.head.add(e); }
  let phi = 0, T = 0; const idle = [-0.12, -0.16, -0.1, 0.03, 0.16, 0.22, 0.2], v = new THREE.Vector3();
  function pose(dt, cry, sun, camera) { // cry: 울부짖는 정도
    T += dt; U.time.value = T; U.heat.value = cry * 0.5; phi += dt * 4 * (1 + 0.28 * Math.sin(phi)); const c = Math.cos(phi), up = Math.max(0, -Math.sin(phi)), fold = up * up * (3 - 2 * up);
    for (const [S, k] of [['L', 1], ['R', -1]]) { const R = (n, x, y, z) => by[n + S].rotation.set(x, y * k, z * k), sw = Math.sin(phi - 1.2) * 0.07; R('wS', 0.1 * Math.sin(phi), 0.1 * fold, 0.16 + 0.66 * c); R('wE', 0, -0.42 * fold, -0.08 + 0.26 * Math.cos(phi - 0.6) - 0.16 * fold); R('wW', 0.05 * Math.sin(phi - 0.5), 0.55 * fold, 0.02 + 0.24 * Math.cos(phi - 1.15) - 0.2 * fold); for (let i = 0; i < 4; i++) { R(`f${i}a`, 0, (0.34 - i * 0.1) * fold, 0.1 * Math.cos(phi - 1.5 - i * 0.12) - 0.04 * i); R(`f${i}b`, 0, 0.12 * fold, 0.2 * Math.cos(phi - 1.95 - i * 0.12) - 0.08); } R('hT', 0.9 + sw, 0, 0.05); R('hS', 0.5 - sw, 0, 0); R('hF', 0.75, 0, 0); R('aU', 0.7 + sw, 0, 0.04); R('aL', -0.6 - sw, 0, 0); R('aP', 0.85, 0, 0); }
    U.billow.value += (Math.sin(phi) * 0.42 - U.billow.value) * Math.min(1, dt * 9); const pitch = -0.02 - 0.05 * Math.sin(phi - 0.6); by.root.position.set(0, -0.3 * Math.cos(phi - 1), 0); by.root.rotation.set(pitch, 0, 0.04 * Math.sin(T * 0.7)); let sum = pitch;
    for (let i = 0; i < NECK; i++) { const r = idle[i] * 0.55 - cry * 0.04 + 0.022 * Math.sin(phi - 0.5 - i * 0.35); sum += r; by['neck' + i].rotation.set(r, cry * 0.05 * Math.sin(T * 2), 0); } by.head.rotation.set(0.05 - sum - cry * 0.15 + 0.02 * cry * Math.sin(T * 40), 0, 0); by.jaw.rotation.x = 0.08 + cry * 0.5;
    for (let i = 0; i < TAIL; i++) by['tail' + i].rotation.set(0.07 * Math.sin(phi - 1.3 - i * 0.42), 0.06 * Math.sin(T * 1.15 - i * 0.45), 0);
    U.sun.value.copy(v.copy(sun).normalize()).transformDirection(camera.matrixWorldInverse); }
  return { g, by, geo, M, pose };
}
