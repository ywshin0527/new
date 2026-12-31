// 찰흙 도구: 숫자로 적은 덩어리(SDF)를 삼각형으로 바꾸고 뼈대에 붙인다. 길이 단위는 10cm.
import * as THREE from 'three/webgpu';

export const V = (x, y, z) => [x, y, z];
export const mix = (a, b, t) => a + (b - a) * t;
export const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

const names = [], defs = [], id = {};
export function bone(n, parent, p) { id[n] = names.length; names.push(n); defs.push({ n, parent, p }); }
const bid = (n, x) => id[n.endsWith('*') ? n.slice(0, -1) + (x >= 0 ? 'L' : 'R') : n];
export const rigid = n => [[id[n], 1], [0, 0], [0, 0], [0, 0]];
export function makeSkeleton() {
  const bones = defs.map(d => { const b = new THREE.Bone(); b.name = d.n; return b; });
  defs.forEach((d, i) => {
    const q = d.parent ? defs[id[d.parent]].p : [0, 0, 0];
    bones[i].position.set(d.p[0] - q[0], d.p[1] - q[1], d.p[2] - q[2]);
    if (d.parent) bones[id[d.parent]].add(bones[i]);
  });
  bones[0].updateMatrixWorld(true);
  return { bones, by: Object.fromEntries(bones.map(b => [b.name, b])), skeleton: new THREE.Skeleton(bones) };
}


// slab: 덩어리를 납작하게 잘라 띠나 판을 만든다 { n: 방향, a, b: 범위 }
export const cone = (list, a, b, ra, rb, bone, o = {}) => list.push({
  a, d: [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ra, rb, bone, k: o.k ?? 0.12, s: o.s, sym: o.sym ?? a[0] > 0.001,
  prev: o.prev, next: o.next, slab: o.slab, m: o.m ?? 0,
  l2: Math.max(1e-9, (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 + (b[2] - a[2]) ** 2),
});
/* ---------- 거리 계산 ---------- */
export function dist(p, x, y, z) {
  if (p.sym && x < 0) x = -x;
  const a = p.a, d = p.d; let ax = x - a[0], ay = y - a[1], az = z - a[2];
  let t = (ax * d[0] + ay * d[1] + az * d[2]) / p.l2; t = t < 0 ? 0 : t > 1 ? 1 : t; p.t = t;
  ax -= d[0] * t; ay -= d[1] * t; az -= d[2] * t;
  if (p.s) { ax /= p.s[0]; ay /= p.s[1]; az /= p.s[2]; }
  let r = Math.sqrt(ax * ax + ay * ay + az * az) - (p.ra + (p.rb - p.ra) * t);
  if (p.slab) { const n = p.slab.n, q = x * n[0] + y * n[1] + z * n[2]; r = Math.max(r, p.slab.a - q, q - p.slab.b); }
  return r;
}
export function field(list, cut, x, y, z) {
  let r = 1e3;
  for (const p of list) {
    const d = dist(p, x, y, z), k = p.k, q = Math.abs(r - d);
    r = q < k ? Math.min(r, d) - (k - q) * (k - q) / (4 * k) : Math.min(r, d);
  }
  if (cut) for (const p of cut) {
    const d = -dist(p, x, y, z), k = p.k, q = Math.abs(r - d);
    r = q < k ? Math.max(r, d) + (k - q) * (k - q) / (4 * k) : Math.max(r, d);
  }
  return r;
}

/* ---------- 뼈에 붙이는 비율 ---------- */
const acc = new Float32Array(128);
export function weights(list, x, y, z) {
  acc.fill(0); let m = 1e9; const ds = [];
  for (const p of list) { const d = dist(p, x, y, z); ds.push([d, p.t]); if (d < m) m = d; }
  let mm = 0, tot = 0;
  list.forEach((p, i) => {
    const w = Math.exp(-(ds[i][0] - m) / 0.14); if (w < 0.004) return;
    const t = ds[i][1]; let self = 1;
    if (p.prev && t < 0.5) { const q = 0.5 - t; acc[bid(p.prev, x)] += w * q; self -= q; }
    if (p.next && t > 0.5) { const q = t - 0.5; acc[bid(p.next, x)] += w * q; self -= q; }
    acc[bid(p.bone, x)] += w * self; mm += w * p.m; tot += w;
  });
  return { w: top4(acc), m: mm / tot };
}
function top4(a) {
  const e = []; for (let i = 0; i < a.length; i++) if (a[i] > 1e-3) e.push([i, a[i]]);
  e.sort((p, q) => q[1] - p[1]); e.length = Math.min(4, e.length);
  const s = e.reduce((t, v) => t + v[1], 0); while (e.length < 4) e.push([0, 0]);
  return e.map(v => [v[0], v[1] / s]);
}

/* ---------- 겉면을 삼각형으로 (surface nets) ---------- */
export function mesh(list, cut, lo, hi, res, { keep, disp, paint, solid, wrap, pad = 0 } = {}) {
  const raw = (l, x, y, z) => field(l, cut, x, y, z) + (disp ? disp(x, y, z) : 0), fld = wrap ? (l, x, y, z) => wrap(raw(l, x, y, z), x, y, z) : raw; // wrap: 몸을 감싸는 것(안장, 끈)을 만들 때
  const n = lo.map((v, i) => Math.ceil((hi[i] - v) / res) + 1), [nx, ny, nz] = n;
  const F = new Float32Array(nx * ny * nz).fill(1), B = 8, half = B * res * 0.87;
  const at = (i, j, k) => i + nx * (j + ny * k);
  for (let bk = 0; bk < nz; bk += B) for (let bj = 0; bj < ny; bj += B) for (let bi = 0; bi < nx; bi += B) {
    const cx = lo[0] + (bi + B / 2) * res, cy = lo[1] + (bj + B / 2) * res, cz = lo[2] + (bk + B / 2) * res;
    let dm = 1e9; const dd = list.map(p => { const d = dist(p, cx, cy, cz); if (d < dm) dm = d; return d; });
    if (dm > half * 1.3 + 0.12 + pad) continue;
    const act = list.filter((p, i) => dd[i] < dm + half * 2.4 + p.k + 0.1 + pad);
    for (let k = bk; k < Math.min(nz, bk + B); k++) for (let j = bj; j < Math.min(ny, bj + B); j++) for (let i = bi; i < Math.min(nx, bi + B); i++)
      F[at(i, j, k)] = fld(act, lo[0] + i * res, lo[1] + j * res, lo[2] + k * res);
  }
  const vid = new Int32Array(nx * ny * nz).fill(-1), pos = [], idx = [];
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], c = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0; for (let q = 0; q < 8; q++) { c[q] = F[at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; if (c[q] < 0) m |= 1 << q; }
    if (m === 0 || m === 255) continue;
    let x = 0, y = 0, z = 0, s = 0;
    for (const [a, b] of E) if ((c[a] < 0) !== (c[b] < 0)) {
      const t = c[a] / (c[a] - c[b]);
      x += mix(a & 1, b & 1, t); y += mix(a >> 1 & 1, b >> 1 & 1, t); z += mix(a >> 2, b >> 2, t); s++;
    }
    vid[at(i, j, k)] = pos.length / 3;
    pos.push(lo[0] + (i + x / s) * res, lo[1] + (j + y / s) * res, lo[2] + (k + z / s) * res);
  }
  const quad = (a, b, c, d, f) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (keep && ![a, b, c, d].some(v => keep(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]))) return;
    f ? idx.push(a, b, c, a, c, d) : idx.push(a, c, b, a, d, c);
  };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = F[at(i, j, k)] < 0;
    if (s !== F[at(i + 1, j, k)] < 0) quad(vid[at(i, j - 1, k - 1)], vid[at(i, j, k - 1)], vid[at(i, j, k)], vid[at(i, j - 1, k)], s);
    if (s !== F[at(i, j + 1, k)] < 0) quad(vid[at(i - 1, j, k - 1)], vid[at(i - 1, j, k)], vid[at(i, j, k)], vid[at(i, j, k - 1)], s);
    if (s !== F[at(i, j, k + 1)] < 0) quad(vid[at(i - 1, j - 1, k)], vid[at(i, j - 1, k)], vid[at(i, j, k)], vid[at(i - 1, j, k)], s);
  }
  // 안 쓰는 점을 버리고, 겉면에 딱 맞춘 뒤 색칠할 정보를 붙인다
  const map = new Int32Array(pos.length / 3).fill(-1), out = new Builder(); let nv = 0;
  for (let q = 0; q < idx.length; q++) {
    const v = idx[q];
    if (map[v] < 0) {
      map[v] = nv++; let x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2], e = 0.006, g;
      const near = list.filter(p => dist(p, x, y, z) < 0.35 + p.k + pad);
      for (let it = 0; it < 2; it++) {
        const f0 = fld(near, x, y, z);
        g = [fld(near, x + e, y, z) - f0, fld(near, x, y + e, z) - f0, fld(near, x, y, z + e) - f0];
        const l = Math.hypot(...g) || 1; g = g.map(v => v / l);
        if (!it) { const s = Math.max(-res, Math.min(res, f0)); x -= g[0] * s; y -= g[1] * s; z -= g[2] * s; }
      }
      const W4 = weights(near, x, y, z);
      let ao = 1; // 옷 틈처럼 가려진 곳은 어둡게
      if (solid) { ao = 0; for (const s of [0.12, 0.35, 0.8]) ao += Math.min(1, Math.max(0, field(solid.filter(p => dist(p, x + g[0] * s, y + g[1] * s, z + g[2] * s) < s), null, x + g[0] * s, y + g[1] * s, z + g[2] * s) / s)) / 3; }
      out.vert([x, y, z], g, W4.w, [ao, ...(paint ? paint(x, y, z, g, W4.m) : [W4.m, 0, 0])]);
    }
    idx[q] = map[v];
  }
  out.idx = idx; return out;
}
export class Builder {
  constructor() { this.p = []; this.n = []; this.si = []; this.sw = []; this.m = []; this.idx = []; }
  vert(p, n, w, m) { this.p.push(...p); this.n.push(...n); for (const [i, v] of w) { this.si.push(i); this.sw.push(v); } this.m.push(...m); return this.p.length / 3 - 1; }
  append(o) { const b = this.p.length / 3; for (const k of ['p', 'n', 'si', 'sw', 'm']) for (const v of o[k]) this[k].push(v); for (const i of o.idx) this.idx.push(i + b); }
  geo(fix) {
    const g = new THREE.BufferGeometry(), f = (a, k) => new THREE.BufferAttribute(new Float32Array(a), k);
    g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('rest', f(this.p, 3));
    g.setAttribute('restN', f(this.n, 3)); g.setAttribute('mask', f(this.m, 4));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(this.si), 4)); g.setAttribute('skinWeight', f(this.sw, 4));
    g.setIndex(this.idx); if (fix) g.computeVertexNormals(); return g;
  }
}

/* ---------- 끝이 뾰족한 것, 끈, 막대 ---------- */
export function horn(out, pts, r0, w, kind, o = {}) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg = o.seg ?? 10, rad = o.rad ?? 8;
  const fr = c.computeFrenetFrames(seg), base = out.p.length / 3, fx = o.flat;
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, p = c.getPoint(t);
    let r = r0 * (o.shape ? o.shape(t) : Math.pow(1 - t, 0.75)) + 0.0015; if (o.ring) r *= 1 + 0.07 * Math.sin(t * o.ring);
    for (let j = 0; j < rad; j++) {
      const a = j / rad * Math.PI * 2;
      const v = fr.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(fr.binormals[i], Math.sin(a));
      const q = v.clone().multiplyScalar(r); if (fx) { q.x *= fx[0]; q.y *= fx[1]; q.z *= fx[2]; v.x /= fx[0]; v.y /= fx[1]; v.z /= fx[2]; v.normalize(); }
      out.vert([p.x + q.x, p.y + q.y, p.z + q.z], [v.x, v.y, v.z], w, [t, kind, a / 6.283, 0]);
    }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < rad; j++) {
    const a = base + i * rad + j, b = base + i * rad + (j + 1) % rad; out.idx.push(a, b, a + rad, b, b + rad, a + rad);
  }
}
