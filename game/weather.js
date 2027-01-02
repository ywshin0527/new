// 경기장마다 다른 날씨: 눈, 바람에 날리는 잎, 불티. 점 하나하나의 움직임은 그래픽 카드가 계산한다.
import * as THREE from 'three/webgpu';
import { attribute, uniform, vec3, vec4, sin, fract, positionGeometry, cameraViewMatrix, cameraProjectionMatrix, uv, smoothstep } from 'three/tsl';
export function makeWeather(scene, phone) {
  const N = phone ? 320 : 700, g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1), s = new Float32Array(N * 4); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); for (let i = 0; i < N * 4; i++) s[i] = Math.random(); g.setAttribute('sd', new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = N;
  const t = uniform(0), at = uniform(new THREE.Vector3()), v = uniform(new THREE.Vector3()), size = uniform(0.05), col = uniform(new THREE.Color(1, 1, 1)), a = attribute('sd', 'vec4'), B = vec3(30, 14, 30), m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
  const p = fract(a.xyz.add(v.mul(t).mul(a.w.mul(0.5).add(0.75)).sub(at).div(B))).sub(vec3(0.5, 0, 0.5)).mul(B).add(vec3(at.x, 0, at.z)).add(vec3(sin(t.mul(1.3).add(a.w.mul(40))), 0, sin(t.mul(1.1).add(a.x.mul(40)))).mul(0.35));
  m.vertexNode = cameraProjectionMatrix.mul(cameraViewMatrix.mul(vec4(p, 1)).add(vec4(positionGeometry.xy.mul(size).mul(a.w.mul(0.8).add(0.6)), 0, 0))); m.colorNode = col; m.opacityNode = smoothstep(0.5, 0.15, uv().sub(0.5).length()).mul(0.9);
  const e = new THREE.Mesh(g, m); e.frustumCulled = false; e.visible = false; e.renderOrder = 3; scene.add(e);
  const K = { snow: [[-0.9, -1.6, 0.4], 0.055, [0.95, 0.98, 1.05]], wind: [[-9, -0.9, 3], 0.05, [0.75, 0.7, 0.5]], ember: [[0.7, 1.5, 0.3], 0.045, [3.2, 0.85, 0.12]] };
  return { e, set(k) { e.visible = !!k; if (k) { const [a, b, c] = K[k]; v.value.set(...a); size.value = b; col.value.setRGB(...c); } }, step(dt, p) { t.value += dt; at.value.set(p.x, 0, p.z); } };
}
