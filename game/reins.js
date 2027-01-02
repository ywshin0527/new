// 고삐: 재갈에서 안장까지 늘어진 끈 (그리핀, 드래곤)
import * as THREE from 'three/webgpu';
const V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, N = 22, S = 6;
export function makeRein(parent, color) {
  const g = new THREE.BufferGeometry(), ix = [], P = new THREE.BufferAttribute(new Float32Array((N + 1) * S * 3), 3), Q = new THREE.BufferAttribute(new Float32Array((N + 1) * S * 3), 3); g.setAttribute('position', P); g.setAttribute('normal', Q);
  for (let i = 0; i < N; i++) for (let j = 0; j < S; j++) { const a = i * S + j, b = i * S + (j + 1) % S; ix.push(a, b, a + S, b, b + S, a + S); } g.setIndex(ix);
  const m = new THREE.Mesh(g, new THREE.MeshStandardNodeMaterial({ color, roughness: 0.6, side: THREE.DoubleSide })); m.frustumCulled = false; m.castShadow = true; parent.add(m);
  // a에서 b까지. out: 옆으로 벌어지는 정도, sag: 처지는 정도, r: 두께
  return { m, set(a, b, out, sag, r = 1) { const at = t => a.clone().lerp(b, t).add(V(out * Math.sin(Math.PI * t), -sag * 4 * t * (1 - t), 0)); for (let i = 0; i <= N; i++) { const t = i / N, c = at(t), d = at(Math.min(1, t + 0.02)).sub(at(Math.max(0, t - 0.02))).normalize(), x = V(1, 0, 0).addScaledVector(d, -d.x).normalize(), y = V().crossVectors(d, x); for (let j = 0; j < S; j++) { const q = j / S * TAU, cs = Math.cos(q), sn = Math.sin(q), z = i * S + j; P.setXYZ(z, c.x + (x.x * cs * 0.03 + y.x * sn * 0.085) * r, c.y + (x.y * cs * 0.03 + y.y * sn * 0.085) * r, c.z + (x.z * cs * 0.03 + y.z * sn * 0.085) * r); Q.setXYZ(z, x.x * cs + y.x * sn, x.y * cs + y.y * sn, x.z * cs + y.z * sn); } } P.needsUpdate = Q.needsUpdate = true; } };
}
