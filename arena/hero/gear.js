// 활, 화살, 화살통, 망토
import * as THREE from 'three/webgpu';
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

export function makeArrow(M) {
  const g = new THREE.Group(), add = (geo, m, z = 0) => { const e = new THREE.Mesh(geo, m); e.position.z = z; e.castShadow = true; g.add(e); return e; };
  const cyl = (a, b, l) => new THREE.CylinderGeometry(a, b, l, 8).rotateX(Math.PI / 2); // 시위에 닿는 끝이 0, 앞이 +Z
  add(cyl(0.036, 0.036, 7.2), M.shaft, 3.6); add(cyl(0.045, 0.045, 0.18), M.feather, 0.09); add(cyl(0.044, 0.044, 0.12), M.metal, 7.12);
  const h = new THREE.ConeGeometry(0.15, 0.62, 4).rotateX(Math.PI / 2); h.scale(1, 0.3, 1); add(h, M.steel, 7.48);
  const s = new THREE.Shape(); s.moveTo(0, 0.03); s.lineTo(-0.02, 0.2); s.quadraticCurveTo(0.35, 0.3, 1.15, 0.03);
  for (let i = 0; i < 3; i++) { const f = new THREE.ShapeGeometry(s).rotateY(-Math.PI / 2); add(f, i ? M.feather : M.feather2, 0.3).rotation.z = i * 2.094 + 1.57; }
  return g;
}

export class Bow { // 원점이 손잡이, 위가 +Y, 과녁이 +Z
  constructor(M) {
    this.o = new THREE.Group(); this.N = 26; this.R = 8; this.limbs = [];
    for (const k of [1, -1]) {
      const n = (this.N + 1) * this.R, g = new THREE.BufferGeometry(), m = new Float32Array(n * 4), idx = [];
      for (let i = 0; i <= this.N; i++) for (let j = 0; j < this.R; j++) m.set([i / this.N, 0, j / this.R, 0], (i * this.R + j) * 4);
      for (let i = 0; i < this.N; i++) for (let j = 0; j < this.R; j++) { const a = i * this.R + j, b = i * this.R + (j + 1) % this.R; k > 0 ? idx.push(a, b, a + this.R, b, b + this.R, a + this.R) : idx.push(a, a + this.R, b, b, a + this.R, b + this.R); }
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('mask', new THREE.BufferAttribute(m, 4)); g.setIndex(idx);
      const e = new THREE.Mesh(g, M.wood); e.castShadow = e.receiveShadow = true; e.frustumCulled = false; this.o.add(e); this.limbs.push([g, k]);
    }
    const grip = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 1.15, 6, 14), M.leather); grip.scale.z = 1.15; grip.castShadow = true; this.o.add(grip);
    for (const y of [0.78, -0.78]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.035, 8, 20).rotateX(Math.PI / 2), M.metal); r.position.y = y; this.o.add(r); }
    this.st = [0, 1].map(() => { const e = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 1, 6), M.string); e.castShadow = true; this.o.add(e); return e; });
    this.nock = V3(0, 0, -1.7); this.bend(0);
  }
  mid(s, d, k) { // 활채의 휜 모양: 당길수록(d) 뒤로 휜다
    const a = s * (0.24 + 0.33 * d), z = 0.06 - 2.0 * s * s * (0.75 + 0.62 * d) + 1.15 * Math.max(0, s - 0.68) ** 1.5 * 3.1 * (1 - 0.25 * d);
    return V3(0, k * (0.5 + 6.7 * s * Math.cos(a * 0.75)), z);
  }
  bend(d) {
    const T = V3(), A = V3(1, 0, 0), B = V3(), v = V3();
    for (const [g, k] of this.limbs) {
      const p = g.attributes.position, n = g.attributes.normal;
      for (let i = 0; i <= this.N; i++) {
        const s = i / this.N, c = this.mid(s, d, k); T.copy(this.mid(Math.min(1, s + 0.01), d, k)).sub(this.mid(Math.max(0, s - 0.01), d, k)).normalize(); B.crossVectors(A, T).normalize();
        const wx = 0.2 * (1 - 0.62 * s) + 0.01, wz = 0.14 * (1 - 0.6 * s) + 0.01;
        for (let j = 0; j < this.R; j++) { const a = j / this.R * 6.2832 + 0.39, q = i * this.R + j; v.copy(c).addScaledVector(A, Math.cos(a) * wx).addScaledVector(B, Math.sin(a) * wz); p.setXYZ(q, v.x, v.y, v.z); v.set(0, 0, 0).addScaledVector(A, Math.cos(a) / wx).addScaledVector(B, Math.sin(a) / wz).normalize(); n.setXYZ(q, v.x, v.y, v.z); }
      }
      p.needsUpdate = n.needsUpdate = true;
    }
  }
  pull(d, buzz = 0) { // d: 0 놓음, 1 끝까지 당김
    this.bend(d); this.nock.set(0, 0, -1.72 - 4.25 * d + buzz);
    [1, -1].forEach((k, i) => { const t = this.mid(0.955, d, k), e = this.st[i], v = t.clone().sub(this.nock); e.scale.y = v.length(); e.position.copy(t).add(this.nock).multiplyScalar(0.5); e.quaternion.setFromUnitVectors(V3(0, 1, 0), v.normalize()); });
  }
}

export function makeQuiver(M) {
  const g = new THREE.Group(), prof = [[0.02, 0], [0.32, 0.02], [0.36, 0.3], [0.4, 2.5], [0.45, 5.0], [0.47, 5.05], [0.41, 5.05], [0.36, 3.0]].map(p => new THREE.Vector2(...p));
  const add = (geo, m) => { const e = new THREE.Mesh(geo, m); e.castShadow = e.receiveShadow = true; g.add(e); return e; };
  add(new THREE.LatheGeometry(prof, 28), new THREE.MeshStandardNodeMaterial({ color: 0x4a2a16, roughness: 0.62, side: THREE.DoubleSide }));
  for (const [y, r] of [[0.32, 0.375], [2.6, 0.41], [4.75, 0.455]]) add(new THREE.TorusGeometry(r, 0.045, 8, 30).rotateX(Math.PI / 2), y === 2.6 ? M.leather : M.metal).position.y = y;
  for (let i = 0; i < 8; i++) { const a = makeArrow(M), q = i * 2.4, r = i ? 0.12 + 0.03 * (i % 4) : 0; a.rotation.set(Math.PI / 2 + Math.cos(q) * 0.035, 0, i, 'YXZ'); a.scale.z = 0.82; a.position.set(Math.cos(q) * r, 6.6 + (i * 37 % 10) * 0.035, Math.sin(q) * r); g.add(a); }
  return g;
}

// 망토: 천을 점과 끈으로 나누어 바람과 몸에 부딪히게 한다
export class Cape {
  constructor(mat, nu, nv) {
    this.nu = nu; this.nv = nv; const n = nu * nv, g = this.g = new THREE.BufferGeometry(); this.p = new Float32Array(n * 3); this.o = new Float32Array(n * 3); this.pins = [];
    const mask = new Float32Array(n * 4), rest = new Float32Array(n * 3), rn = new Float32Array(n * 3), idx = [], flat = [];
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const u = i / (nu - 1), v = j / (nv - 1), k = j * nu + i, a = (u - 0.5) * 2, wide = 1.8 + 2.1 * v, len = 9.2 * v;
      const x = Math.sin(a * 1.05) * wide, z = -0.36 - Math.cos(a * 1.05) * (1.32 + 0.8 * v), y = 14.62 - 0.85 * a * a - len;
      this.p.set([x, y, z], k * 3); mask.set([1, u, v, 0], k * 4); rest.set([a * wide * 1.1, -len, 0], k * 3); rn.set([0, 0, 1], k * 3); flat.push([a * wide * 1.12, len, 0.22 * Math.sin(a * 9) * v]);
      if (!j) this.pins.push(V3(x, y, z));
      if (i < nu - 1 && j < nv - 1) idx.push(k, k + 1, k + nu, k + 1, k + nu + 1, k + nu);
    }
    this.o.set(this.p); this.L = []; const link = (i, j, a, b, s) => { if (a >= 0 && a < nu && b < nv) { const p = j * nu + i, q = b * nu + a; this.L.push([p, q, Math.hypot(...flat[p].map((v, d) => v - flat[q][d])), s]); } };
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { link(i, j, i + 1, j, 1); link(i, j, i, j + 1, 1); link(i, j, i + 1, j + 1, 0.4); link(i, j, i - 1, j + 1, 0.4); link(i, j, i + 2, j, 0.12); link(i, j, i, j + 2, 0.12); }
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('mask', new THREE.BufferAttribute(mask, 4)); g.setAttribute('rest', new THREE.BufferAttribute(rest, 3)); g.setAttribute('restN', new THREE.BufferAttribute(rn, 3)); g.setIndex(idx); g.computeVertexNormals();
    this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false; this.mesh.castShadow = this.mesh.receiveShadow = true;
  }
  step(m, caps, t, wind = 0) { // m: 가슴이 움직인 만큼, caps: 부딪힐 몸통
    const { p, o, nu, nv } = this, dt = 1 / 60, v = V3(), gust = 5 + 5 * Math.sin(t * 0.8) + 4 * Math.sin(t * 1.9);
    for (let k = nu; k < nu * nv; k++) { const i = k * 3, a = Math.sin(t * 2.3 + p[i] * 0.9 + p[i + 1] * 0.5);
      for (let d = 0; d < 3; d++) { const q = p[i + d], f = d === 1 ? -75 + wind * (3.2 + 2.6 * Math.sin(t * 9 + p[i + 2] * 0.8)) : d === 0 ? gust * 0.55 + a * 5 + wind * 1.6 * Math.sin(t * 8 + p[i + 2] * 1.1) : -3 - gust * 0.5 + a * 6 - wind * (9 + 2.5 * Math.sin(t * 7 + p[i + 1] * 0.7)); p[i + d] += (q - o[i + d]) * 0.972 + f * dt * dt; o[i + d] = q; } }
    this.pins.forEach((q, i) => { v.copy(q).applyMatrix4(m); p.set([v.x, v.y, v.z], i * 3); o.set([v.x, v.y, v.z], i * 3); });
    for (let it = 0; it < 7; it++) {
      for (const [a, b, r, s] of this.L) { const i = a * 3, j = b * 3, x = p[j] - p[i], y = p[j + 1] - p[i + 1], z = p[j + 2] - p[i + 2], l = Math.hypot(x, y, z) || 1, e = (l - r) / l * s, wa = a < nu ? 0 : b < nu ? 1 : 0.5, wb = a < nu ? 1 : b < nu ? 0 : 0.5; if (a < nu && b < nu) continue; p[i] += x * e * wa; p[i + 1] += y * e * wa; p[i + 2] += z * e * wa; p[j] -= x * e * wb; p[j + 1] -= y * e * wb; p[j + 2] -= z * e * wb; }
      if (it % 2 === 0) for (let k = nu; k < nu * nv; k++) { const i = k * 3; for (const c of caps) {
        const ax = p[i] - c.a.x, ay = p[i + 1] - c.a.y, az = p[i + 2] - c.a.z; let h = (ax * c.d.x + ay * c.d.y + az * c.d.z) / c.l; h = h < 0 ? 0 : h > 1 ? 1 : h; const x = ax - c.d.x * h, y = ay - c.d.y * h, z = az - c.d.z * h, l = Math.hypot(x, y, z); if (l < c.r && l > 1e-5) { const f = c.r / l - 1; p[i] += x * f; p[i + 1] += y * f; p[i + 2] += z * f; } }
      }
    }
  }
  done() { this.g.attributes.position.needsUpdate = true; this.g.computeVertexNormals(); this.g.attributes.normal.needsUpdate = true; }
}
