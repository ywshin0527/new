// 빛나는 사슴 발자국: 숲길을 따라 말 앞쪽에만 나타났다가 지나가면 사라진다
import * as THREE from 'three/webgpu';
import { attribute, vec3, float, sin } from 'three/tsl';
export function makeTracks(G, pts, time) {
  const raw = []; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], n = Math.round(Math.hypot(b.x - a.x, b.z - a.z) / 1.5); for (let j = 0; j < n; j++) raw.push([a.x + (b.x - a.x) * j / n, a.z + (b.z - a.z) * j / n]); }
  const path = raw.map((_, i) => { let x = 0, z = 0, n = 0; const w = Math.min(3, i, raw.length - 1 - i); for (let k = -w; k <= w; k++) { x += raw[i + k][0]; z += raw[i + k][1]; n++; } return new THREE.Vector3(x / n, 0, z / n); }), N = path.length;
  // 갈라진 발굽 두 쪽
  const p = [], ix = []; for (const s of [1, -1]) { const b = p.length / 3, M = 14; p.push(s * 0.1, 0, 0); for (let i = 0; i < M; i++) { const a = i / M * 6.283, c = Math.cos(a), l = 0.24 * c; p.push(s * (0.1 - 0.035 * (c + 1) * 0.5) + 0.075 * Math.sin(a) * (1 - 0.45 * c), 0, l); ix.push(b, b + 1 + i, b + 1 + (i + 1) % M); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); const al = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2); g.setAttribute('al', al);
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }), a = attribute('al', 'vec2'); m.colorNode = vec3(1.7, 0.85, 0.06).mul(sin(time.mul(4).sub(a.y.mul(0.7))).mul(0.25).add(0.9)); m.opacityNode = a.x.mul(float(0.95));
  const e = new THREE.InstancedMesh(g, m, N), o = new THREE.Object3D(); path.forEach((q, i) => { const r = path[Math.min(N - 1, i + 1)], s = path[Math.max(0, i - 1)], y = Math.atan2(r.x - s.x, r.z - s.z), k = i % 2 ? 0.34 : -0.34; o.position.set(q.x + Math.cos(y) * k, 0.17, q.z - Math.sin(y) * k); o.rotation.y = y; o.scale.setScalar(1.75); o.updateMatrix(); e.setMatrixAt(i, o.matrix); al.array[i * 2 + 1] = i; }); e.frustumCulled = false; e.visible = false; G.add(e);
  const near = (q, from = 0, to = N) => { let b = from, d = 1e9; for (let i = from; i < to; i++) { const l = Math.hypot(path[i].x - q.x, path[i].z - q.z); if (l < d) { d = l; b = i; } } return [b, d]; };
  return { e, path, N, near, step(dt, on, from, to) { let any = false; for (let i = 0; i < N; i++) { const t = on && i >= from && i < to ? 1 : 0, v = al.array[i * 2], n = v + Math.max(-dt * 2.5, Math.min(dt * 3, t - v)); al.array[i * 2] = n; if (n > 0) any = true; } e.visible = any; al.needsUpdate = true; } };
}
