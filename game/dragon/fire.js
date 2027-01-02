// 불길: 작은 불덩이 수백 개를 뿜고, 하나하나 커지고 식고 연기가 되게 한다.
import * as THREE from 'three/webgpu';
import { attribute, texture, uv, vec2, vec3, vec4, float, mix, smoothstep, cameraProjectionMatrix, cameraViewMatrix, positionGeometry, cos, sin, saturate, pow, varying } from 'three/tsl';

export class Fire {
  constructor(noise, N) {
    this.N = N; this.next = 0; this.debt = 0; this.k = 1; // k: 불길이 뻗는 힘
    const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1);
    g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); g.instanceCount = N;
    this.A = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); this.B = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4);
    this.A.setUsage(THREE.DynamicDrawUsage); this.B.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('pa', this.A); g.setAttribute('pb', this.B);
    this.vel = new Float32Array(N * 3); this.life = new Float32Array(N).fill(1); this.age = new Float32Array(N).fill(9); this.s = new Float32Array(N * 2);
    const m = this.material = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false });
    m.blending = THREE.CustomBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor;
    const a = attribute('pa', 'vec4'), b = attribute('pb', 'vec4'); // 위치+나이, 크기·씨앗·회전·종류
    const c = cos(b.z), s = sin(b.z), p = positionGeometry.xy, r = vec2(p.x.mul(c).sub(p.y.mul(s)), p.x.mul(s).add(p.y.mul(c))).mul(b.x);
    m.vertexNode = cameraProjectionMatrix.mul(cameraViewMatrix.mul(vec4(a.xyz, 1)).add(vec4(r, 0, 0)));
    const age = varying(a.w), seed = varying(b.y), ember = varying(b.w), d = uv().sub(0.5).length().mul(2), soft = saturate(d.oneMinus());
    const n = texture(noise, uv().mul(0.5).add(vec2(seed, seed.mul(7.3).sub(age.mul(0.25))))).r, n2 = texture(noise, uv().mul(0.9).add(vec2(seed.mul(3.1), age.mul(0.3)))).g;
    const body = soft.mul(0.8).add(n.mul(1.15).add(n2.mul(0.6)).sub(0.88)), cut = age.mul(0.62).add(0.12);
    const shape = smoothstep(cut, cut.add(0.38), body).mul(smoothstep(0, 0.25, soft));
    const hot = saturate(shape.mul(1.15).sub(age.mul(1.35)));
    const ramp = mix(mix(vec3(0.5, 0.022, 0.002), vec3(1, 0.14, 0.01), smoothstep(0, 0.35, hot)), mix(vec3(1, 0.36, 0.045), vec3(1, 0.66, 0.24), smoothstep(0.65, 1, hot)), smoothstep(0.3, 0.8, hot));
    const flame = ramp.mul(shape).mul(pow(age.oneMinus(), float(1.4))).mul(mix(float(0.42), float(0.5), hot));
    const smoke = shape.mul(smoothstep(0.35, 0.75, age)).mul(age.oneMinus()).mul(0.5);
    const sp = pow(soft, float(2.5)).mul(age.oneMinus());
    m.colorNode = mix(flame.add(vec3(0.02, 0.015, 0.016).mul(smoke)), vec3(3, 0.8, 0.1).mul(sp), ember);
    m.opacityNode = mix(smoke.add(shape.mul(age.oneMinus()).mul(0.42)), float(0), ember);
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5;
  }
  spawn(o, d, v, spread, ember, lead) {
    const i = this.next; this.next = (i + 1) % this.N; const R = () => Math.random() * 2 - 1, sp = v * (0.82 + Math.random() * 0.3);
    const vx = d.x * sp + R() * spread, vy = d.y * sp + R() * spread, vz = d.z * sp + R() * spread;
    this.vel.set([vx, vy, vz], i * 3); this.A.array.set([o.x + vx * lead, o.y + vy * lead, o.z + vz * lead, 0], i * 4);
    this.age[i] = lead; this.life[i] = ember ? 0.9 + Math.random() * 1.3 : 0.75 + Math.random() * 0.55; this.s[i * 2] = R() * 2.5; this.s[i * 2 + 1] = ember ? 0.03 + Math.random() * 0.05 : 0.75 + Math.random() * 0.65;
    this.B.array.set([0, Math.random(), Math.random() * 6.28, ember ? 1 : 0], i * 4);
  }
  step(dt, power, o, d, t) {
    this.debt += dt * power * this.N * 0.72;
    while (this.debt > 1) { this.debt--; const e = Math.random() < 0.13; this.spawn(o, d, (e ? 11 : 15) * this.k, e ? 2.6 : 0.95, e, Math.random() * dt); }
    const { A, B, vel } = this, P = A.array, Q = B.array;
    for (let i = 0; i < this.N; i++) {
      if (this.age[i] > this.life[i]) { Q[i * 4] = 0; P[i * 4 + 3] = 1; continue; }
      this.age[i] += dt; const k = i * 3, j = i * 4, a = Math.min(1, this.age[i] / this.life[i]), em = Q[j + 3] > 0.5, dr = Math.exp(-(em ? 1.1 : 1.55) * dt);
      const x = P[j], y = P[j + 1], z = P[j + 2], w = (em ? 7 : 3.4) * dt * Math.min(1, a * 3);
      vel[k] = vel[k] * dr + Math.sin(y * 1.7 + z * 1.1 + t * 4) * w; vel[k + 1] = vel[k + 1] * dr + (Math.sin(z * 1.5 + x * 1.3 - t * 3) + 0.35 + a * 1.5) * w; vel[k + 2] = vel[k + 2] * dr + Math.sin(x * 1.6 + y * 1.2 + t * 5) * w;
      P[j] += vel[k] * dt; P[j + 1] += vel[k + 1] * dt; P[j + 2] += vel[k + 2] * dt; P[j + 3] = a;
      Q[j] = em ? this.s[i * 2 + 1] : 0.16 + this.s[i * 2 + 1] * 1.9 * Math.pow(a, 0.75); Q[j + 2] += this.s[i * 2] * dt;
    }
    A.needsUpdate = B.needsUpdate = true; this.mesh.visible = power > 0 || this.age.some((a, i) => a < this.life[i]);
  }
}
