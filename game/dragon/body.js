// 드래곤의 몸을 코드로 빚는다. 숫자로 적은 덩어리(SDF) → 삼각형 → 뼈대에 붙이기.
// 기준 자세: 앞이 +Z, 위가 +Y, 드래곤의 왼쪽이 +X. 좌우 대칭인 것은 +X 쪽만 적는다.
import * as THREE from 'three/webgpu';

const V = (x, y, z) => [x, y, z];
const mix = (a, b, t) => a + (b - a) * t;
const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/* ---------- 뼈대 ---------- */
export const H = V(0, 2.0, 4.6);           // 머리 관절
export const NECK = 7, TAIL = 12;
const neckP = [], tailP = [];
for (let i = 0; i <= NECK; i++) {
  const t = i / NECK;
  neckP.push(V(0, 0.22 + 1.78 * (t * 1.15 - 0.15 * t * t), 1.5 + 3.1 * t));
}
neckP[NECK] = H;
for (let i = 0; i <= TAIL; i++) { const t = i / TAIL; tailP.push(V(0, 0.02 - 0.35 * Math.sin(t * 2.6) * t, -1.9 - 7.4 * t)); }

const W = {
  sh: V(0.5, 0.6, 0.95), el: V(1.95, 0.72, 0.15), wr: V(4.0, 0.8, 1.35),
  tip: [V(9.0, 0.62, 0.15), V(8.1, 0.56, -2.3), V(6.3, 0.52, -3.75), V(4.1, 0.5, -3.95)],
};
W.mid = W.tip.map((t, i) => add(mix3(W.wr, t, 0.48), V(0.12, 0.1, [0.34, 0.26, 0.1, 0][i])));
const L = {
  hip: V(0.42, -0.12, -1.45), kn: V(0.92, -0.72, -0.85), an: V(0.9, -1.12, -1.95), ft: V(0.92, -1.62, -2.1),
  sh: V(0.5, -0.2, 1.05), el: V(0.92, -0.82, 0.5), wr: V(0.86, -1.18, 1.2), pw: V(0.86, -1.42, 1.32),
};

const names = [], defs = [];
const bone = (n, parent, p) => { names.push(n); defs.push({ n, parent, p }); };
bone('root', null, V(0, 0, -0.3)); bone('hips', 'root', V(0, 0, -1.2)); bone('chest', 'root', V(0, 0.05, 0.4));
for (let i = 0; i < NECK; i++) bone('neck' + i, i ? 'neck' + (i - 1) : 'chest', neckP[i]);
bone('head', 'neck' + (NECK - 1), H); bone('jaw', 'head', add(H, V(0, -0.1, 0.12)));
for (let i = 0; i < TAIL; i++) bone('tail' + i, i ? 'tail' + (i - 1) : 'hips', tailP[i]);
for (const [s, k] of [['L', 1], ['R', -1]]) {
  const m = p => V(p[0] * k, p[1], p[2]);
  bone('wS' + s, 'chest', m(W.sh)); bone('wE' + s, 'wS' + s, m(W.el)); bone('wW' + s, 'wE' + s, m(W.wr));
  for (let f = 0; f < 4; f++) { bone(`f${f}a${s}`, 'wW' + s, m(W.wr)); bone(`f${f}b${s}`, `f${f}a${s}`, m(W.mid[f])); }
  bone('hT' + s, 'hips', m(L.hip)); bone('hS' + s, 'hT' + s, m(L.kn)); bone('hF' + s, 'hS' + s, m(L.an));
  bone('aU' + s, 'chest', m(L.sh)); bone('aL' + s, 'aU' + s, m(L.el)); bone('aP' + s, 'aL' + s, m(L.wr));
}
const id = Object.fromEntries(names.map((n, i) => [n, i]));
// 대칭 덩어리는 이름 끝의 '*'를 왼쪽/오른쪽으로 바꿔 쓴다
const bid = (n, x) => id[n.endsWith('*') ? n.slice(0, -1) + (x >= 0 ? 'L' : 'R') : n];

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

/* ---------- 덩어리 ---------- */
const P = [];     // 몸통, 위턱
const J = [];     // 아래턱
const CUT = [];   // 파내는 자리(눈구멍, 콧구멍, 입천장)
const cone = (list, a, b, ra, rb, bone, o = {}) => list.push({
  a, d: [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ra, rb, bone, k: o.k ?? 0.12, s: o.s, sym: o.sym ?? a[0] > 0.001,
  prev: o.prev, next: o.next, limb: o.limb ? 1 : 0,
  l2: Math.max(1e-9, (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 + (b[2] - a[2]) ** 2),
});
// 몸통
cone(P, V(0, 0, -1.9), V(0, 0, -1.0), 0.4, 0.48, 'hips', { next: 'root', k: 0.2 });
cone(P, V(0, 0, -1.0), V(0, 0, 0.1), 0.48, 0.6, 'root', { prev: 'hips', next: 'chest', k: 0.2 });
cone(P, V(0, 0, 0.1), V(0, 0.02, 1.0), 0.6, 0.72, 'chest', { prev: 'root', k: 0.2 });
cone(P, V(0, 0.02, 1.0), V(0, 0.24, 1.75), 0.7, 0.44, 'chest', { k: 0.25 });
cone(P, V(0, -0.3, 0.1), V(0, -0.34, 1.15), 0.36, 0.46, 'chest', { k: 0.25 });
cone(P, V(0.3, -0.28, 1.2), V(0.46, 0.12, 0.85), 0.34, 0.34, 'chest', { k: 0.12 });
cone(P, V(0.36, 0.42, 0.95), V(0.26, 0.4, -0.3), 0.32, 0.17, 'chest', { k: 0.14 });
cone(P, V(0.3, -0.02, -1.35), V(0.34, -0.1, -1.6), 0.38, 0.3, 'hips', { k: 0.15 });
cone(P, V(0, 0.6, 1.2), V(0, 0.4, -1.8), 0.13, 0.1, 'root', { k: 0.15 });
// 목, 꼬리
for (let i = 0; i < NECK; i++) {
  const r = t => 0.47 * Math.pow(1 - t, 1.5) + 0.235 + 0.02 * Math.sin(t * 3.1), t0 = i / NECK, t1 = (i + 1) / NECK;
  cone(P, neckP[i], neckP[i + 1], r(t0), r(t1), 'neck' + i, { prev: i ? 'neck' + (i - 1) : 'chest', next: i < NECK - 1 ? 'neck' + (i + 1) : 'head', k: 0.1, s: [0.88, 1.08, 1] });
}
for (let i = 0; i < TAIL; i++) {
  const r = t => 0.4 * Math.pow(1 - t, 1.25) + 0.045, t0 = i / TAIL, t1 = (i + 1) / TAIL;
  cone(P, tailP[i], tailP[i + 1], r(t0), r(t1), 'tail' + i, { prev: i ? 'tail' + (i - 1) : 'hips', next: i < TAIL - 1 ? 'tail' + (i + 1) : undefined, k: 0.1 });
}
// 다리
const lim = { limb: 1, k: 0.1 };
cone(P, L.hip, L.kn, 0.38, 0.2, 'hT*', { limb: 1, k: 0.18 });
cone(P, add(L.hip, V(0.2, -0.28, 0.12)), L.kn, 0.26, 0.16, 'hT*', lim);
cone(P, L.kn, L.an, 0.19, 0.1, 'hS*', lim);
cone(P, add(L.kn, V(0, -0.12, -0.25)), mix3(L.kn, L.an, 0.6), 0.16, 0.08, 'hS*', lim);
cone(P, L.an, L.ft, 0.115, 0.1, 'hF*', lim);
cone(P, L.sh, L.el, 0.3, 0.155, 'aU*', { limb: 1, k: 0.18 });
cone(P, L.el, L.wr, 0.165, 0.09, 'aL*', lim);
cone(P, mix3(L.el, L.wr, 0.1), mix3(L.el, L.wr, 0.55), 0.17, 0.11, 'aL*', lim);
cone(P, L.wr, L.pw, 0.1, 0.105, 'aP*', lim);
const toes = [];
for (const [base, bn, dz, len] of [[L.ft, 'hF*', 0.05, 0.36], [L.pw, 'aP*', 0.16, 0.3]])
  for (const s of [-1, 0, 1]) {
    const m = add(base, V(s * 0.12, -0.13, dz + 0.1)), e = add(m, V(s * 0.05, -len * 0.75, dz * 0.4 - 0.04));
    cone(P, add(base, V(s * 0.05, 0, 0)), m, 0.075, 0.062, bn, { limb: 1, k: 0.05 });
    cone(P, m, e, 0.06, 0.042, bn, { limb: 1, k: 0.03 }); toes.push([e, bn]);
  }
// 날개 팔과 손가락
cone(P, W.sh, W.el, 0.27, 0.15, 'wS*', { limb: 1, k: 0.2 });
cone(P, add(W.sh, V(0.1, -0.02, -0.2)), mix3(W.sh, W.el, 0.6), 0.2, 0.13, 'wS*', { limb: 1, k: 0.15 });
cone(P, W.el, W.wr, 0.15, 0.095, 'wE*', { limb: 1, k: 0.08 });
cone(P, mix3(W.el, W.wr, 0.08), mix3(W.el, W.wr, 0.5), 0.17, 0.1, 'wE*', { limb: 1, k: 0.08 });
cone(P, W.wr, add(W.wr, V(0.05, 0, 0)), 0.13, 0.12, 'wW*', { limb: 1, k: 0.06 });
for (let f = 0; f < 4; f++) {
  cone(P, W.wr, W.mid[f], 0.085, 0.058, `f${f}a*`, { limb: 1, k: 0.05 });
  cone(P, W.mid[f], W.mid[f], 0.074, 0.074, `f${f}b*`, { limb: 1, k: 0.04 });
  cone(P, W.mid[f], W.tip[f], 0.058, 0.034, `f${f}b*`, { limb: 1, k: 0.03 });
}
// 머리(위턱)
const h = (x, y, z) => add(H, V(x, y, z)), hd = k => ({ k });
cone(P, h(0, 0.06, -0.02), h(0, 0.09, 0.34), 0.28, 0.24, 'head', hd(0.12));
cone(P, h(0, 0.07, 0.35), h(0, 0.0, 1.22), 0.2, 0.125, 'head', { k: 0.1, s: [1, 0.85, 1] });
cone(P, h(0.12, -0.01, 0.35), h(0.075, -0.04, 1.2), 0.135, 0.085, 'head', hd(0.06));
cone(P, h(0.07, 0.055, 1.2), h(0.075, 0.03, 1.12), 0.07, 0.075, 'head', hd(0.05));
cone(P, h(0.12, 0.17, 0.68), h(0.235, 0.235, 0.3), 0.035, 0.068, 'head', hd(0.045));
cone(P, h(0.235, 0.235, 0.3), h(0.25, 0.22, 0.02), 0.068, 0.07, 'head', hd(0.05));
cone(P, h(0.2, -0.03, 0.02), h(0.19, -0.05, 0.3), 0.17, 0.12, 'head', hd(0.08));
cone(P, h(0.17, 0.0, 0.62), h(0.23, -0.0, 0.3), 0.045, 0.06, 'head', hd(0.04));
cone(P, h(0.175, -0.115, 0.28), h(0.085, -0.115, 1.2), 0.05, 0.045, 'head', hd(0.03));
cone(P, h(0, -0.105, 1.27), h(0, -0.06, 1.27), 0.065, 0.075, 'head', hd(0.05));
cone(P, h(0, 0.2, 0.35), h(0, 0.105, 1.1), 0.045, 0.035, 'head', hd(0.05));
cone(CUT, h(0.262, 0.115, 0.44), h(0.255, 0.115, 0.47), 0.07, 0.07, 'head', hd(0.03));
cone(CUT, h(0.115, 0.075, 1.27), h(0.1, 0.07, 1.22), 0.028, 0.02, 'head', hd(0.025));
cone(CUT, h(0, -0.19, 0.3), h(0, -0.18, 1.12), 0.12, 0.075, 'head', hd(0.04));
// 아래턱
cone(J, h(0.185, -0.16, 0.1), h(0.17, -0.2, 0.35), 0.095, 0.08, 'jaw', hd(0.05));
cone(J, h(0.17, -0.2, 0.35), h(0.07, -0.225, 1.14), 0.075, 0.055, 'jaw', hd(0.05));
cone(J, h(0, -0.27, 0.2), h(0, -0.265, 1.12), 0.11, 0.06, 'jaw', { k: 0.07, s: [1.25, 0.6, 1] });
cone(J, h(0, -0.25, 1.16), h(0, -0.23, 1.19), 0.07, 0.055, 'jaw', hd(0.06));

function dist(p, x, y, z) {
  if (p.sym && x < 0) x = -x;
  const a = p.a, d = p.d; let ax = x - a[0], ay = y - a[1], az = z - a[2];
  let t = (ax * d[0] + ay * d[1] + az * d[2]) / p.l2; t = t < 0 ? 0 : t > 1 ? 1 : t; p.t = t;
  ax -= d[0] * t; ay -= d[1] * t; az -= d[2] * t;
  if (p.s) { ax /= p.s[0]; ay /= p.s[1]; az /= p.s[2]; }
  return Math.sqrt(ax * ax + ay * ay + az * az) - (p.ra + (p.rb - p.ra) * t);
}
function field(list, cut, x, y, z) {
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
const acc = new Float32Array(names.length);
function weights(list, x, y, z) {
  acc.fill(0); let m = 1e9; const ds = [];
  for (const p of list) { const d = dist(p, x, y, z); ds.push([d, p.t]); if (d < m) m = d; }
  let limb = 0, tot = 0;
  list.forEach((p, i) => {
    const w = Math.exp(-(ds[i][0] - m) / 0.05); if (w < 0.004) return;
    const t = ds[i][1]; let self = 1;
    if (p.prev && t < 0.5) { const q = 0.5 - t; acc[bid(p.prev, x)] += w * q; self -= q; }
    if (p.next && t > 0.5) { const q = t - 0.5; acc[bid(p.next, x)] += w * q; self -= q; }
    acc[bid(p.bone, x)] += w * self; limb += w * p.limb; tot += w;
  });
  return { w: top4(acc), limb: limb / tot };
}
function top4(a) {
  const e = []; for (let i = 0; i < a.length; i++) if (a[i] > 1e-3) e.push([i, a[i]]);
  e.sort((p, q) => q[1] - p[1]); e.length = Math.min(4, e.length);
  const s = e.reduce((t, v) => t + v[1], 0); while (e.length < 4) e.push([0, 0]);
  return e.map(v => [v[0], v[1] / s]);
}

/* ---------- 겉면을 삼각형으로 (surface nets) ---------- */
function mesh(list, cut, lo, hi, res, keep) {
  const n = lo.map((v, i) => Math.ceil((hi[i] - v) / res) + 1), [nx, ny, nz] = n;
  const F = new Float32Array(nx * ny * nz).fill(1), B = 8, half = B * res * 0.87;
  const at = (i, j, k) => i + nx * (j + ny * k);
  for (let bk = 0; bk < nz; bk += B) for (let bj = 0; bj < ny; bj += B) for (let bi = 0; bi < nx; bi += B) {
    const cx = lo[0] + (bi + B / 2) * res, cy = lo[1] + (bj + B / 2) * res, cz = lo[2] + (bk + B / 2) * res;
    let dm = 1e9; const dd = list.map(p => { const d = dist(p, cx, cy, cz); if (d < dm) dm = d; return d; });
    if (dm > half * 1.3 + 0.12) continue;
    const act = list.filter((p, i) => dd[i] < dm + half * 2.4 + p.k + 0.1);
    for (let k = bk; k < Math.min(nz, bk + B); k++) for (let j = bj; j < Math.min(ny, bj + B); j++) for (let i = bi; i < Math.min(nx, bi + B); i++)
      F[at(i, j, k)] = field(act, cut, lo[0] + i * res, lo[1] + j * res, lo[2] + k * res);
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
      const near = list.filter(p => dist(p, x, y, z) < 0.35 + p.k);
      for (let it = 0; it < 2; it++) {
        const f0 = field(near, cut, x, y, z);
        g = [field(near, cut, x + e, y, z) - f0, field(near, cut, x, y + e, z) - f0, field(near, cut, x, y, z + e) - f0];
        const l = Math.hypot(...g) || 1; g = g.map(v => v / l);
        if (!it) { const s = Math.max(-res, Math.min(res, f0)); x -= g[0] * s; y -= g[1] * s; z -= g[2] * s; }
      }
      const W4 = weights(near, x, y, z);
      out.vert([x, y, z], g, W4.w, paint(x, y, z, g, W4.limb, list === J));
    }
    idx[q] = map[v];
  }
  out.idx = idx; return out;
}
// 부위 정보: 배, 등줄기, 목의 불빛, 입속
function paint(x, y, z, n, limb, jaw) {
  const body = 1 - limb;
  const spine = z > 1.5 ? mix(0.22, 2.0, Math.min(1, (z - 1.5) / 3.1)) : 0;
  const belly = z < 4.7 ? body * sm(-0.35, -0.8, n[1]) * sm(-7.5, -4, z) : jaw ? sm(-0.1, -0.7, n[1]) : 0;
  const ridge = body * sm(0.55, 0.95, n[1]);
  const glow = sm(0.3, 1.6, z) * body * sm(0.35, -0.7, n[1] + (y - spine) * 0.3);
  let flesh = 0;
  if (z > H[2] + 0.1) flesh = jaw ? sm(0.35, 0.75, n[1]) * sm(0.17, 0.1, Math.abs(x)) : sm(-0.4, -0.8, n[1]) * sm(0.15, 0.1, Math.abs(x));
  return [belly, ridge, glow, flesh];
}

class Builder {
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

/* ---------- 뿔, 이빨, 발톱, 가시 ---------- */
function horn(out, pts, r0, w, kind, o = {}) {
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
const rigid = n => [[id[n], 1], [0, 0], [0, 0], [0, 0]];
function makeHorns() {
  const o = new Builder(), HORN = 0, TOOTH = 1, FLESH = 2;
  const pair = (pts, r, bn, kind, opt) => { for (const k of [1, -1]) horn(o, pts.map(p => V(p[0] * k, p[1], p[2])), r, rigid(bn.replace('*', k > 0 ? 'L' : 'R')), kind, opt); };
  // 큰 뿔과 작은 뿔
  pair([h(0.17, 0.16, 0.12), h(0.27, 0.42, -0.2), h(0.36, 0.56, -0.7), h(0.38, 0.62, -1.2), h(0.33, 0.86, -1.62)], 0.105, 'head', HORN, { seg: 34, rad: 12, ring: 95 });
  pair([h(0.26, 0.1, 0.05), h(0.42, 0.14, -0.22), h(0.54, 0.16, -0.55), h(0.56, 0.28, -0.85)], 0.062, 'head', HORN, { seg: 18, rad: 9, ring: 60 });
  pair([h(0.29, -0.05, 0.02), h(0.42, -0.08, -0.14), h(0.52, -0.06, -0.36)], 0.045, 'head', HORN);
  pair([h(0.27, -0.13, 0.08), h(0.36, -0.2, -0.04), h(0.42, -0.24, -0.2)], 0.036, 'head', HORN);
  for (let i = 0; i < 4; i++) pair([h(0.245 - i * 0.033, 0.28 - i * 0.012, 0.22 + i * 0.12), h(0.28 - i * 0.034, 0.345 - i * 0.02, 0.15 + i * 0.12), h(0.29 - i * 0.034, 0.385 - i * 0.028, 0.06 + i * 0.12)], 0.03 - i * 0.003, 'head', HORN, { seg: 6, rad: 6 });
  for (let i = 0; i < 4; i++) pair([h(0.2 - i * 0.026, -0.24, 0.3 + i * 0.2), h(0.23 - i * 0.026, -0.3, 0.23 + i * 0.2), h(0.24 - i * 0.026, -0.35, 0.12 + i * 0.2)], 0.028, 'jaw', HORN, { seg: 6, rad: 6 });
  horn(o, [h(0, -0.27, 1.12), h(0, -0.37, 1.08), h(0, -0.45, 0.97)], 0.04, rigid('jaw'), HORN);
  horn(o, [h(0, 0.08, 1.12), h(0, 0.2, 1.1), h(0, 0.29, 1.0)], 0.045, rigid('head'), HORN, { flat: [0.6, 1, 1] });
  // 이빨: 입술 선을 따라 크기를 다르게
  for (let i = 0; i < 13; i++) {
    const t = i / 12, z = 0.36 + t * 0.89, x = mix(0.165, 0.075, t), l = 0.055 + 0.055 * Math.abs(Math.sin(i * 1.9 + 0.6)) + (i === 10 ? 0.06 : 0);
    pair([h(x, -0.125, z), h(x + 0.006, -0.135 - l * 0.6, z + 0.004), h(x - 0.004, -0.14 - l, z - 0.02)], 0.021, 'head', TOOTH, { seg: 5, rad: 6 });
  }
  for (let i = 0; i < 12; i++) {
    const t = i / 11, z = 0.42 + t * 0.76, x = mix(0.142, 0.058, t), l = 0.05 + 0.045 * Math.abs(Math.sin(i * 2.3)) + (i === 10 ? 0.055 : 0);
    pair([h(x, -0.17, z), h(x + 0.004, -0.165 + l * 0.6, z + 0.004), h(x, -0.16 + l, z - 0.018)], 0.019, 'jaw', TOOTH, { seg: 5, rad: 6 });
  }
  // 혀, 목구멍
  horn(o, [h(0, -0.2, 0.2), h(0, -0.185, 0.5), h(0, -0.18, 0.8), h(0, -0.15, 1.02)], 0.075, rigid('jaw'), FLESH, { flat: [1, 0.4, 1], seg: 12, rad: 10, shape: t => Math.pow(1 - t * t, 0.5) });
  horn(o, [h(0, -0.13, -0.1), h(0, -0.14, 0.12), h(0, -0.14, 0.3)], 0.15, rigid('head'), FLESH, { seg: 8, rad: 12, shape: t => Math.pow(Math.max(0, 1 - t * t), 0.5) });
  // 등 가시: 목 → 등 → 꼬리
  const line = [...neckP.slice(1).reverse(), V(0, 0.2, 1.0), V(0, 0.05, 0), V(0, 0, -1), ...tailP].map(p => new THREE.Vector3(...p));
  const c = new THREE.CatmullRomCurve3(line), N = 58;
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1) * 0.985 + 0.005, p = c.getPointAt(t); let y = p.y; if (p.z > 0.3 && p.z < 1.95) continue; // 사람이 앉는 자리
    while (field(P, null, 0, y, p.z) < -0.02 && y < 4) y += 0.012;
    const s = 0.12 + 0.3 * Math.exp(-(((t - 0.3) / 0.2) ** 2)) + 0.1 * sm(0.25, 0, t) - 0.03 * sm(0.7, 1, t), q = i % 2 ? 0.72 : 1, l = s * q;
    horn(o, [V(0, y - 0.05, p.z + l * 0.25), V(0, y + l * 0.55, p.z - l * 0.05), V(0, y + l, p.z - l * 0.75)], l * 0.42, weights(P, 0, y, p.z).w, HORN, { seg: 6, rad: 8, flat: [0.3, 1, 1] });
  }
  // 꼬리 끝 칼날
  const te = tailP[TAIL];
  horn(o, [te, add(te, V(0, 0, -0.4)), add(te, V(0, 0.05, -0.95))], 0.1, rigid('tail11'), HORN, { flat: [1.2, 0.4, 1] });
  pair([add(te, V(0.02, 0, 0.12)), add(te, V(0.26, 0.02, -0.16)), add(te, V(0.36, 0.05, -0.6))], 0.09, 'tail11', HORN, { flat: [1, 0.35, 1] });
  pair([add(te, V(0.02, 0, 0.55)), add(te, V(0.22, 0.02, 0.3)), add(te, V(0.3, 0.05, 0.0))], 0.07, 'tail11', HORN, { flat: [1, 0.35, 1] });
  // 발톱, 날개 발톱
  for (const [e, bn] of toes) pair([add(e, V(0, 0.03, 0)), add(e, V(0, -0.1, 0.05)), add(e, V(0, -0.21, 0.0))], 0.046, bn, HORN, { seg: 7 });
  pair([add(W.wr, V(-0.02, 0.02, 0.05)), add(W.wr, V(0.05, 0.12, 0.32)), add(W.wr, V(0.22, 0.02, 0.56))], 0.075, 'wW*', HORN);
  for (let f = 0; f < 4; f++) { const d = mix3(W.mid[f], W.tip[f], 1.045); pair([mix3(W.mid[f], W.tip[f], 0.97), d, add(mix3(W.mid[f], W.tip[f], 1.09), V(0, -0.05, -0.05))], 0.04, `f${f}b*`, HORN, { seg: 5, rad: 6 }); }
  return o.geo();
}

/* ---------- 날개막 ---------- */
function makeMembrane() {
  const out = new Builder();
  for (const k of [1, -1]) {
    const S = k > 0 ? 'L' : 'R', B = n => id[n + S];
    const wAdd = (list) => { acc.fill(0); for (const [i, v] of list) acc[i] += v; return top4(acc); };
    const scale = (l, s) => l.map(([i, v]) => [i, v * s]);
    const rib = f => t => {
      const p = t < 0.48 ? mix3(W.wr, W.mid[f], t / 0.48) : mix3(W.mid[f], W.tip[f], (t - 0.48) / 0.52), q = sm(0.4, 0.56, t);
      return { p, w: [[B(`f${f}a`), 1 - q], [B(`f${f}b`), q]] };
    };
    const arm = s => { // 0 손목 → 1 어깨
      const p = s < 0.55 ? mix3(W.wr, W.el, s / 0.55) : mix3(W.el, W.sh, (s - 0.55) / 0.45);
      const e = sm(0.46, 0.64, s), c = sm(0.9, 1, s); return { p, w: [[B('wE'), 1 - e], [B('wS'), e * (1 - c)], [id.chest, e * c]] };
    };
    const patch = (nu, nv, fn) => {
      const base = out.p.length / 3;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
        const { p, w, b, e } = fn(i / nu, j / nv); out.vert([p[0] * k, p[1], p[2]], [0, 1, 0], wAdd(w), [i / nu, j / nv, b, e]);
      }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
        const a = base + j * (nu + 1) + i, c = a + nu + 1; k > 0 ? out.idx.push(a, a + 1, c, a + 1, c + 1, c) : out.idx.push(a, c, a + 1, a + 1, c, c + 1);
      }
    };
    for (let f = 0; f < 3; f++) patch(18, 40, (s, t) => { // 손가락 사이: 뒤 가장자리는 안으로 패인다
      const arc = 4 * s * (1 - s), tt = t * (1 - 0.17 * arc), a = rib(f)(tt), b = rib(f + 1)(tt);
      return { p: mix3(a.p, b.p, s), w: [...scale(a.w, 1 - s), ...scale(b.w, s)], b: arc * Math.sin(Math.PI * Math.min(1, t * 0.92 + 0.04)), e: 1 };
    });
    const tail = V(0.3, 0.16, -2.0);
    patch(34, 34, (s, t) => { // 넷째 손가락과 몸통 사이
      const top = arm(s), bot = rib(3)(1), arc = 4 * s * (1 - s), e = mix3(bot.p, tail, s), tt = t * (1 - 0.2 * arc);
      const side0 = rib(3)(tt), side1 = mix3(W.sh, tail, tt), lin = mix3(top.p, e, tt);
      const c0 = mix3(W.wr, bot.p, tt), p = lin.map((v, i) => v + (side0.p[i] - c0[i]) * (1 - s) + (side1[i] - mix3(W.sh, tail, tt)[i]) * s);
      const hip = sm(0.3, 0.9, tt), r = (1 - s) ** 1.3;
      return { p, w: [...scale(top.w, (1 - tt) * (1 - r)), ...scale(side0.w, r), ...scale([[id.hips, hip], [id.root, 1 - hip]], s * tt), [B('wE'), tt * Math.max(0, 1 - r - s)]], b: arc * Math.sin(Math.PI * t * 0.95), e: 1 };
    });
    const nb = V(0.36, 0.46, 1.62);
    patch(26, 8, (s, t) => { // 팔 앞쪽
      const a = arm(s), e = mix3(add(W.wr, V(-0.05, 0, 0.06)), nb, s), arc = 4 * s * (1 - s); e[2] -= 0.28 * arc;
      const c = sm(0.75, 1, s); return { p: mix3(a.p, e, t), w: [...scale(a.w, 1 - t * c), [id.chest, t * c]], b: arc * t * 0.3, e: 0 };
    });
  }
  return out.geo(true);
}

/* ---------- 모두 합치기 ---------- */
const rest = () => new Promise(r => setTimeout(r));
export async function makeDragon(q, tick) {
  const zc = H[2] - 0.3, xc = 1.15, ov = 0.03, skin = new Builder(), r = q ? 0.06 : 0.042;
  skin.append(mesh(P, null, [-1.36, -2.35, -9.45], [1.36, 2.5, 4.55], r, (x, y, z) => z < zc + ov && Math.abs(x) < xc + ov)); tick(0.4); await rest();
  skin.append(mesh(P, CUT, [-0.55, 1.4, zc - 0.2], [0.55, 2.55, 6.1], q ? 0.03 : 0.019, (x, y, z) => z > zc - ov)); tick(0.6); await rest();
  skin.append(mesh(J, null, [-0.4, 1.5, 4.5], [0.4, 2.05, 6.0], q ? 0.026 : 0.018)); tick(0.68); await rest();
  for (const k of [1, -1]) {
    skin.append(mesh(P, null, k > 0 ? [xc - 0.2, 0.2, -4.2] : [-9.3, 0.2, -4.2], k > 0 ? [9.3, 1.25, 2.0] : [-xc + 0.2, 1.25, 2.0], q ? 0.05 : 0.036, x => Math.abs(x) > xc - ov));
    tick(k > 0 ? 0.8 : 0.9); await rest();
  }
  const out = { skin: skin.geo(), horns: makeHorns(), wing: makeMembrane() }; tick(1); await rest();
  return out;
}
