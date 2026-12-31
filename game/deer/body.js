// 나무뿔 사슴(풀 타입): 뿔은 살아 있는 나뭇가지, 등에는 이끼와 새싹. 길이 단위 10cm, 앞이 +Z, 왼쪽이 +X.
import { V, mix, mix3, add, sm, bone, rigid, cone, field, weights, mesh, Builder, horn, makeSkeleton } from './clay.js';
export { makeSkeleton };

/* ---------- 뼈대 ---------- */
const POLL = V(0, 19.0, 7.5), D = [0, -0.42, 0.9075], U = [0, 0.9075, 0.42], HA = 0.86, HU = 0.94, HX = 0.92; // 고개는 말보다 들고, 머리는 짧다
export const hp = (x, a, u) => V(x * HX, POLL[1] + D[1] * a * HA + U[1] * u * HU, POLL[2] + D[2] * a * HA + U[2] * u * HU); // 머리 좌표: 옆, 코 쪽으로, 이마 위로
const N = [V(0, 13.2, 3.9), V(0, 14.8, 5.2), V(0, 16.3, 6.15), V(0, 17.7, 6.9), POLL];
export const J = {
  root: V(0, 12, 0.6), croup: V(0, 12.6, -2.6), dock: V(0, 14.0, -5.75),
  F: [V(1.0, 12.3, 3.5), V(1.05, 9.6, 3.2), V(1.0, 5.6, 3.62), V(1.0, 2.05, 3.58), V(1.0, 1.0, 4.0)],
  H: [V(1.0, 12.4, -3.5), V(1.25, 9.6, -2.3), V(1.05, 6.25, -4.95), V(1.05, 2.1, -4.72), V(1.05, 1.0, -4.32)],
};
const TAIL = [J.dock, V(0, 13.75, -6.25), V(0, 13.2, -6.7), V(0, 12.55, -6.95), V(0, 11.9, -7.0), V(0, 11.3, -6.95), V(0, 10.8, -6.85)];
bone('root', null, J.root); bone('croup', 'root', J.croup);
for (let i = 0; i < 4; i++) bone('neck' + i, i ? 'neck' + (i - 1) : 'root', N[i]);
bone('head', 'neck3', POLL);
for (let i = 0; i < 6; i++) bone('tail' + i, i ? 'tail' + (i - 1) : 'croup', TAIL[i]);
for (const [S, k] of [['L', 1], ['R', -1]]) {
  const m = p => V(p[0] * k, p[1], p[2]); bone('ear' + S, 'head', m(hp(0.5, -0.1, 0.42)));
  for (const q of ['F', 'H']) J[q].forEach((p, i) => bone(`${q}${i}${S}`, i ? `${q}${i - 1}${S}` : q === 'F' ? 'root' : 'croup', m(p)));
}

/* ---------- 몸 덩어리 ---------- */
export const B = [], barrel = []; const CUT = [], c = (a, b, ra, rb, bn, o) => cone(B, a, b, ra, rb, bn, o);
c(V(0, 11.75, 2.6), V(0, 11.9, -0.6), 2.62, 2.35, 'root', { s: [0.72, 1, 1], k: 0.5 });
c(V(0, 12.0, -0.6), V(0, 12.5, -3.3), 2.3, 2.15, 'croup', { s: [0.77, 1, 1], k: 0.5 });
c(V(0, 12.3, 3.4), V(0, 11.8, 4.5), 2.3, 1.95, 'root', { s: [0.72, 1, 1], k: 0.5 });
c(V(0, 14.3, 3.3), V(0, 13.5, 0.2), 0.72, 0.55, 'root', { k: 0.8 }); c(V(0, 13.45, 0), V(0, 13.85, -3.6), 0.52, 0.66, 'croup', { k: 0.6 });
for (const p of B) barrel.push(p);
c(V(0.72, 13.0, -3.5), V(0.7, 12.7, -4.8), 1.6, 1.2, 'croup', { k: 0.4 }); c(V(0, 13.6, -5.2), V(0, 13.3, -6.3), 0.5, 0.33, 'tail0', { k: 0.3 });
c(V(0.92, 13.0, 2.9), V(0.96, 10.9, 4.2), 0.98, 0.94, 'F0*', { k: 0.6 }); c(V(0.62, 11.2, 4.95), V(0.6, 10.4, 4.7), 0.85, 0.7, 'root', { k: 0.3 });
// 목
const nr = [2.2, 1.8, 1.42, 1.16, 1.0];
for (let i = 0; i < 4; i++) c(N[i], N[i + 1], nr[i], nr[i + 1], 'neck' + i, { prev: i ? 'neck' + (i - 1) : 'root', next: i < 3 ? 'neck' + (i + 1) : 'head', k: 0.4, s: [0.52, 1, 1] });
// 머리
const h = (a, b, ra, rb, o) => c(hp(...a), hp(...b), ra, rb, 'head', { k: 0.12, ...o });
h([0, 0.15, -0.2], [0, 1.7, -0.25], 0.94, 0.86, { s: [0.8, 1, 1], k: 0.3 }); h([0, 1.7, -0.3], [0, 4.3, -0.48], 0.8, 0.46, { s: [0.7, 1, 1], k: 0.3 });
h([0, 4.3, -0.5], [0, 4.95, -0.56], 0.5, 0.46, { s: [0.9, 1, 1], k: 0.2 }); h([0.32, 0.9, -0.85], [0.24, 1.9, -0.92], 0.55, 0.42, { k: 0.3 });
h([0, 2.0, -1.0], [0, 4.4, -0.92], 0.36, 0.27, { k: 0.2, s: [0.95, 1, 1] }); h([0, 4.65, -0.95], [0, 4.8, -0.93], 0.25, 0.24, { k: 0.1 });
h([0, 5.18, -0.52], [0, 5.1, -0.4], 0.3, 0.33, { k: 0.12, s: [1.15, 1, 1] }); h([0.26, 5.0, -0.26], [0.28, 4.75, -0.22], 0.17, 0.13, { k: 0.1 });
h([0.52, 1.35, 0.16], [0.52, 1.95, 0.1], 0.3, 0.25, { k: 0.18 }); h([0.58, 1.3, 0.42], [0.56, 1.95, 0.36], 0.14, 0.12, { k: 0.2 });
h([0.52, -0.02, 0.62], [0.62, -0.1, 1.1], 0.36, 0.34, { k: 0.2 });
export const EYE = hp(0.65, 1.66, 0.13);
cone(CUT, hp(0.92, 1.52, 0.11), hp(0.9, 1.82, 0.13), 0.19, 0.18, 'head', { k: 0.07 });
cone(CUT, hp(0.44, 5.08, -0.26), hp(0.38, 4.82, -0.16), 0.1, 0.06, 'head', { k: 0.05 }); cone(CUT, hp(0.52, 3.9, -0.78), hp(0.26, 5.45, -0.74), 0.045, 0.045, 'head', { k: 0.05 });
for (const [a, b, ra, rb] of [[[0.5, -0.1, 0.42], [1.0, -0.3, 0.7], 0.27, 0.42], [[1.0, -0.3, 0.7], [1.75, -0.4, 1.05], 0.42, 0.36], [[1.75, -0.4, 1.05], [2.5, -0.3, 1.3], 0.36, 0.05]]) c(hp(...a), hp(...b), ra, rb, 'ear*', { k: 0.12 });
cone(CUT, hp(0.95, 0.12, 0.85), hp(1.7, 0.02, 1.12), 0.3, 0.32, 'ear*', { k: 0.08 }); cone(CUT, hp(1.7, 0.02, 1.12), hp(2.3, -0.12, 1.3), 0.32, 0.08, 'ear*', { k: 0.08 });
// 앞다리
const f = J.F, g = J.H, thin = y => mix(1.0, 1.07, sm(6, 10.5, y)), leg = (a, b, ra, rb, bn, k = 0.2, o = {}) => c(a, b, ra * thin(a[1]), rb * thin(b[1]), bn, { k, ...o });
leg(V(1.0, 11.6, 4.1), f[1], 1.0, 0.9, 'F0*', 0.4); leg(V(1.08, 9.8, 2.75), V(1.05, 9.0, 3.1), 0.62, 0.6, 'F1*', 0.3);
leg(f[1], V(1.0, 6.1, 3.58), 0.86, 0.44, 'F1*', 0.3); leg(V(1.02, 8.9, 3.65), V(1.0, 6.6, 3.8), 0.5, 0.3, 'F1*');
leg(V(1, 5.95, 3.7), V(1, 5.3, 3.7), 0.48, 0.43, 'F2*'); leg(V(1, 5.9, 3.32), V(1, 5.7, 3.3), 0.2, 0.2, 'F2*', 0.15);
leg(V(1, 5.3, 3.68), V(1, 2.4, 3.64), 0.34, 0.29, 'F2*'); leg(V(1, 5.2, 3.38), V(1, 2.3, 3.3), 0.19, 0.2, 'F2*', 0.1);
// 뒷다리
leg(V(0.95, 12.1, -3.7), V(1.2, 9.8, -2.7), 1.62, 1.12, 'H0*', 0.4); leg(V(0.9, 11.8, -5.0), V(1.08, 8.7, -4.3), 1.12, 0.62, 'H0*', 0.4); leg(V(1.22, 9.7, -2.0), V(1.25, 9.4, -2.1), 0.62, 0.6, 'H1*', 0.3);
leg(g[1], V(1.05, 6.8, -4.55), 1.0, 0.44, 'H1*', 0.3); leg(V(1.08, 8.6, -4.0), V(1.05, 7.0, -5.15), 0.42, 0.17, 'H1*');
leg(V(1.05, 6.95, -5.35), V(1.05, 6.0, -5.2), 0.2, 0.26, 'H2*', 0.18); leg(V(1.05, 6.35, -4.8), V(1.05, 5.6, -4.85), 0.46, 0.4, 'H2*');
leg(V(1.05, 5.6, -4.85), V(1.05, 2.45, -4.68), 0.36, 0.3, 'H2*'); leg(V(1.05, 5.6, -5.15), V(1.05, 2.3, -5.0), 0.2, 0.2, 'H2*', 0.1);
// 발목, 발굽
for (const [q, l] of [[f, 'F'], [g, 'H']]) {
  leg(q[3], q[3], 0.41, 0.41, l + '3*', 0.2, { sym: true }); leg(add(q[3], V(0, -0.1, -0.28)), add(q[3], V(0, -0.25, -0.25)), 0.22, 0.2, l + '3*', 0.12);
  leg(q[3], add(q[4], V(0, 0.15, 0)), 0.33, 0.37, l + '3*', 0.12); leg(add(q[4], V(0, 0.05, 0)), add(q[4], V(0, -0.85, 0.24)), 0.5, 0.66, l + '4*', 0.03, { slab: { n: [0, 0.94, -0.34], a: -99, b: (q[4][1] + 0.02) * 0.94 - 0.34 * q[4][2] }, m: 1 });
}

const CLEFT = []; for (const q of [f, g]) { cone(CLEFT, V(1.02, -0.3, q[4][2] + 1.05), V(1.02, 1.15, q[4][2] + 0.62), 0.13, 0.05, 'F4*', { k: 0.06 }); cone(CLEFT, V(1.02, -0.05, q[4][2] - 0.6), V(1.02, -0.05, q[4][2] + 1.1), 0.11, 0.13, 'F4*', { k: 0.05 }); } // 두 갈래 발굽

/* ---------- 색: 다리와 주둥이는 검고 이마에 흰 별, 왼쪽 뒷발에 흰 양말 ---------- */
const headCo = (y, z) => { const p = y - POLL[1], q = z - POLL[2]; return [(p * D[1] + q * D[2]) / HA, (p * U[1] + q * U[2]) / HU]; }, side = (y, z) => (y - POLL[1] + 1.2) * 0.6 + (z - POLL[2] + 0.1) * 0.8 + 0.35; // side: 0보다 크면 머리
const wob = (x, y, z) => Math.sin(x * 2.3 + z * 1.7) * 0.5 + Math.sin(z * 3.9 - y * 2.1 + x) * 0.3 + Math.sin(x * 7 + y * 5 + z * 6) * 0.2;
export const mossAt = (x, y, z, ny) => sm(0.12, 0.62, ny + 0.24 * wob(x, y, z) - 0.1) * sm(12.7, 13.5, y + 0.35 * wob(z, x, y)) * sm(-5.8, -4.6, z) * sm(17.6, 15.4, y);
function paint(x, y, z, n, m) {
  const [a, u] = headCo(y, z), ax = Math.abs(x), hd = side(y, z) > 0, ear = hd && ax > 0.95;
  let dark = 0, white = 0, moss = 0;
  if (!hd && y < 9) dark = sm(8.2, 4.5, y + 0.5 * Math.sin(x * 3 + z * 2)) * 0.8;
  if (hd) {
    const eye = Math.hypot(a - 1.66, (u - 0.12) * 1.5);
    dark = Math.max(sm(4.62, 5.0, a + 0.3 * u), ear ? sm(2.0, 2.45, ax) : 0, sm(0.42, 0.24, eye) * (ax > 0.4) * (ear ? 0 : 1), sm(0.5, 0.2, ax) * sm(4.6, 1.5, a) * sm(-0.2, 0.3, u) * 0.45 * (ear ? 0 : 1));
    white = Math.max(sm(-0.95, -1.15, u) * sm(1.5, 2.6, a), sm(0.62, 0.45, eye) * sm(0.3, 0.42, eye) * 0.32 * (ax > 0.4), sm(4.0, 4.3, a) * sm(4.72, 4.5, a) * 0.75, ear ? sm(0.1, 0.4, n[2]) * 0.6 : 0);
  } else {
    white = Math.max(sm(-5.0, -5.7, z + 0.15 * wob(x, y, z)) * sm(9.2, 10.4, y) * sm(1.45, 1.1, ax), sm(-0.55, -0.9, n[1]) * sm(9, 10, y) * 0.6);
    const sx = Math.round(z / 1.15), sy = Math.round((y + (sx & 1) * 0.55) / 1.1), dx = z / 1.15 - sx + 0.22 * Math.sin(sx * 5 + sy * 3), dy = (y + (sx & 1) * 0.55) / 1.1 - sy + 0.2 * Math.sin(sx * 3 - sy * 7); // 옆구리의 옅은 점무늬
    white = Math.max(white, sm(0.2, 0.13, Math.hypot(dx, dy)) * sm(10.7, 11.3, y) * sm(14, 13.2, y) * sm(-5, -4.2, z) * sm(2.6, 1.6, z) * 0.75); moss = mossAt(x, y, z, n[1]);
  }
  return [m > 0.5 ? 2 : Math.max(0, dark - white * 0.7), white, moss];
}

/* ---------- 안장: 펫이 되면 얹는다 ---------- */
const box = (v, a, b) => Math.max(a - v, v - b), r2 = (a, b, r) => Math.hypot(Math.max(a + r, 0), Math.max(b + r, 0)) - r + Math.min(Math.max(a + r, b + r), 0);
const wraps = {
  blanket: { list: barrel, pad: 0.3, fn: (d, x, y, z) => r2(d - 0.18, r2(box(z, -1.7, 3.3), 10.0 - y, 0.7), 0.09), lo: V(-2.3, 9.8, -2), hi: V(2.3, 15.9, 3.6) },
  tack: { list: barrel, pad: 0.5, lo: V(-2.4, 8.7, -0.8), hi: V(2.4, 15.9, 3.4), fn: (d, x, y, z) => {
    const flap = r2(d - 0.34, r2(box(z - 0.1 * (13 - y), -0.1, 2.5), 10.7 - y, 0.9), 0.11), skirt = r2(d - 0.48, r2(box(z, -0.55, 2.55), 13.0 - y, 0.5), 0.12), girth = r2(d - 0.26, box(z, 1.95, 2.55), 0.08); return Math.min(flap, skirt, girth); } },
};
const SEAT = []; {
  const s = (a, b, ra, rb, o) => cone(SEAT, a, b, ra, rb, 'root', { k: 0.35, ...o });
  s(V(0, 14.35, 2.0), V(0, 14.15, 0.3), 0.78, 0.85, { s: [1.15, 0.85, 1] }); s(V(0, 14.9, 2.5), V(0, 14.75, 2.2), 0.42, 0.6, {}); s(V(0, 15.2, 2.62), V(0, 15.45, 2.75), 0.2, 0.24, { k: 0.1 });
  s(V(0, 15.05, -0.55), V(0.75, 14.75, -0.35), 0.33, 0.33, { sym: true }); s(V(0.55, 14.4, 1.4), V(0.75, 14.3, 0.2), 0.6, 0.65, { sym: true });
}

/* ---------- 목털과 꼬리 ---------- */
const seeded = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
function hair() {
  const o = new Builder(), R = seeded(17);
  const lock = (p, r, w, ph, amp, flat, tone = 0) => { const b = o.p.length / 3; horn(o, p, r, w, tone, { seg: 6, rad: 4, flat, shape: t => Math.pow(Math.sin(Math.min(1, 0.22 + t * 0.78) * Math.PI), 0.6) + 0.03 }); for (let i = b; i < o.p.length / 3; i++) { const t = o.m[i * 4]; o.m[i * 4 + 3] = t * t * amp; o.m[i * 4 + 2] = ph; } };
  for (let i = 0; i < 1250; i++) { // 가슴과 목의 덥수룩한 털
    const t = Math.pow(R(), 0.85) * 0.86, q = t * 4, k = Math.min(3, Math.floor(q)), p = mix3(N[k], N[k + 1], q - k), r = mix(nr[k], nr[k + 1], q - k), dy = N[k + 1][1] - N[k][1], dz = N[k + 1][2] - N[k][2], l = Math.hypot(dy, dz), f = (R() + R() - 1) * 2.7, c = Math.cos(f), s = Math.sin(f);
    const nr0 = V(s, -dz / l * c, dy / l * c), at = V(p[0] + s * r * 0.5, p[1] + nr0[1] * r * 0.94, p[2] + nr0[2] * r * 0.94), len = (1.0 + 1.7 * Math.max(0, c)) * (0.75 + R() * 0.5) * (1 - 0.35 * t), w = weights(B, at[0], at[1], at[2]).w, out = 0.1 + R() * 0.24;
    lock([add(at, V(-nr0[0] * 0.12, -nr0[1] * 0.12, -nr0[2] * 0.12)), add(at, V(nr0[0] * out, -len * 0.18, nr0[2] * out)), add(at, V(nr0[0] * out * 1.35, -len * 0.6, nr0[2] * out * 1.2)), add(at, V(nr0[0] * out * 1.1 + (R() - 0.5) * 0.6, -len, nr0[2] * out * 0.9 + (R() - 0.5) * 0.2))], 0.055 + R() * 0.04, w, R(), 0.6, [1, 1, 1], 0.6 * R());
  }
  for (let i = 0; i < 90; i++) { // 짧은 꼬리: 위는 갈색, 아래는 흰색
    const a = R() * 6.28, sp = 0.1 + R() * 0.24, e = 2 + Math.floor(R() * 4), up = Math.sin(a) > -0.1, P = []; for (let j = 0; j <= e; j++) P.push(add(TAIL[j], V(Math.cos(a) * sp * (0.7 + j * 0.16), 0, Math.sin(a) * sp * -0.8))); lock(P, 0.12 + R() * 0.05, rigid('tail' + Math.min(3, e >> 1)), R(), 0.12, [1, 1, 1], up ? 0.2 : 2);
  }
  return o.geo();
}

/* ---------- 나무 뿔 ---------- */
const BEAM = [hp(0.52, -0.02, 0.8), hp(0.72, -0.15, 1.6), V(1.6, 21.6, 6.0), V(2.95, 23.2, 5.1), V(4.1, 25.3, 5.2), V(4.35, 27.4, 6.1), V(3.85, 29.1, 7.3)];
const TINES = [[0.13, [0.35, 0.35, 1.5], [0.45, 1.6, 2.5], 0.2], [0.26, [0.7, 0.7, 1.2], [1.1, 1.9, 1.9], 0.17], [0.44, [1.0, 0.3, 0.9], [1.7, 1.4, 1.7], 0.17], [0.5, [0.3, 1.0, -0.9], [0.4, 2.3, -1.4], 0.13], [0.62, [1.0, 0.7, -0.5], [1.9, 2.0, -0.7], 0.15], [0.74, [0.9, 0.8, 0.6], [1.4, 2.1, 1.3], 0.13], [0.8, [-0.7, 0.9, -0.3], [-1.2, 2.2, -0.2], 0.12], [0.9, [0.4, 0.9, -0.4], [0.7, 1.7, -0.8], 0.1]];
const at = (P, t) => { const q = Math.min(P.length - 1.0001, t * (P.length - 1)), i = Math.floor(q), f = q - i, g = j => P[Math.min(P.length - 1, Math.max(0, j))], a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2); return [0, 1, 2].map(k => 0.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f)); };
const mir = (p, k) => V(p[0] * k, p[1], p[2]);
function branches() { // 가지마다 [점들, 굵기]
  const R = seeded(41), L = [];
  for (const k of [1, -1]) {
    L.push([BEAM.map(p => mir(p, k)), 0.46]);
    for (const [t, a, b, r] of TINES) {
      const s = at(BEAM, t), j = () => (R() - 0.5) * 0.3, mid = add(s, V(a[0] + j(), a[1] + j(), a[2] + j())), end = add(s, V(b[0] + j(), b[1] + j(), b[2] + j())), P = [s, mid, add(mix3(mid, end, 0.6), V(0.12 * j(), j(), j())), end]; L.push([P.map(p => mir(p, k)), r * 1.25]);
      for (let i = 0; i < 3; i++) { const q = at(P, 0.35 + 0.28 * i), d = V((R() - 0.3) * 1.1, 0.35 + R() * 0.7, (R() - 0.5) * 1.3); L.push([[q, add(q, V(d[0] * 0.5, d[1] * 0.4, d[2] * 0.5)), add(q, d)].map(p => mir(p, k)), 0.06]); }
    }
  }
  return L;
}
function antler() {
  const o = new Builder(), w = rigid('head');
  for (const [P, r] of branches()) { const big = r > 0.3; horn(o, P, r, w, big ? 0 : 0.5, { seg: big ? 44 : r > 0.09 ? 14 : 5, rad: big ? 14 : r > 0.09 ? 9 : 5, shape: t => (big ? 1.25 - t * 0.98 + 0.5 * Math.pow(1 - t, 14) : 1 - t * 0.82) * (1 + 0.09 * Math.sin(t * 61) + 0.06 * Math.sin(t * 23 + 1)) }); }
  for (const k of [1, -1]) for (let j = 0; j < 3; j++) { const P = []; for (let i = 0; i <= 26; i++) { const t = i / 26 * (0.72 - j * 0.12), c = at(BEAM, t), a = t * 15 + j * 2.1, r = 0.45 * (1.22 - t * 0.9 + 0.5 * Math.pow(1 - t, 14)); P.push(mir(add(c, V(Math.cos(a) * r, Math.sin(a) * r * 0.3, Math.sin(a) * r)), k)); } horn(o, P, 0.085, w, 1, { seg: 60, rad: 6, shape: t => 1 - t * 0.6 }); } // 뿔을 감고 오르는 덩굴
  return o.geo();
}

/* ---------- 잎, 새싹, 꽃 ---------- */
const nrm = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); }, crs = (a, b) => V(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]), sc = (a, k) => a.map(q => q * k);
export function leaf(o, p, dir, up, len, wid, w, tone, sway, curl = 0.35) { // 가운데 잎맥에서 살짝 접힌 잎 한 장
  const d = nrm(dir), s = nrm(crs(d, up)), n = nrm(crs(s, d)), b = o.p.length / 3, SH = [0.08, 0.75, 1, 0.72, 0.04];
  SH.forEach((h, i) => { const t = i / 4, c = add(add(p, sc(d, t * len)), sc(n, -curl * t * t * len)); for (const e of [-1, 0, 1]) o.vert(add(add(c, sc(s, e * h * wid)), sc(n, Math.abs(e) * h * wid * 0.35)), nrm(add(n, sc(s, -e * 0.35))), w, [t, tone, e * h, sway * (0.25 + t)]); });
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const q = b + i * 3 + j; o.idx.push(q, q + 1, q + 3, q + 1, q + 4, q + 3); }
}
function plants() {
  let o = new Builder(); const o1 = o, o2 = new Builder(), R = seeded(73), hw = rigid('head'), rd = () => V(R() - 0.5, R() - 0.5, R() - 0.5);
  const flower = (p, n, r, w) => { const a = nrm(crs(n, V(0.3, 0.2, 1))), b = crs(n, a), t0 = R() * 6; for (let i = 0; i < 5; i++) { const q = t0 + i * 1.2566; leaf(o, p, add(add(sc(a, Math.cos(q)), sc(b, Math.sin(q))), sc(n, 0.45)), n, r, r * 0.42, w, 2, 0.15, -0.1); } for (let i = 0; i < 3; i++) leaf(o, p, add(n, sc(rd(), 0.9)), a, r * 0.42, r * 0.12, w, 3, 0.15, 0); };
  for (const [P, r] of branches()) { // 잔가지 끝에 잎 뭉치, 굵은 가지에는 드문드문
    const tw = r < 0.09, big = r > 0.3, n = tw ? 7 : big ? 26 : 13; for (let i = 0; i < n; i++) { const t = tw ? 0.55 + 0.45 * R() : big ? 0.3 + 0.7 * R() : 0.4 + 0.6 * R(), p = at(P, t), e = at(P, Math.min(1, t + 0.05)), f = nrm(add(add(e, sc(p, -1)), sc(rd(), tw ? 0.25 : 0.45))); leaf(o, p, add(add(sc(f, 0.8), rd()), V(0, 0.18, 0)), nrm(V((R() - 0.5) * 0.8, 1, (R() - 0.5) * 0.8)), 0.5 + R() * 0.4, 0.18 + R() * 0.08, hw, R() * 0.9, 0.5); }
    if (!tw && R() < 0.62) { const p = at(P, big ? 0.55 : 0.97), n = nrm(V((R() - 0.5), 1, (R() - 0.2))); flower(add(p, sc(n, big ? 0.24 : 0.04)), n, 0.36 + R() * 0.1, hw); }
  }
  // 등: 이끼 털, 새싹, 고사리, 작은 꽃. 살갗 높이를 찾아 심는다
  const skin = (x, z) => { const L = B.filter(p => ['root', 'croup', 'neck0', 'F0*', 'H0*'].includes(p.bone)); let y = 17; for (let i = 0; i < 60; i++) { const d = field(L, null, x, y, z); if (d < 0.01) break; y -= Math.max(0.012, d * 0.85); } const e = 0.05, g = V(field(L, null, x + e, y, z) - field(L, null, x - e, y, z), field(L, null, x, y + e, z) - field(L, null, x, y - e, z), field(L, null, x, y, z + e) - field(L, null, x, y, z - e)); return [V(x, y, z), nrm(g)]; };
  let made = 0; for (let i = 0; i < 2600 && made < 1300; i++) { const x = (R() + R() - 1) * 1.75, z = -5.2 + R() * 8.6, [p, n] = skin(x, z); if (mossAt(p[0], p[1], p[2], n[1]) < 0.35 + R() * 0.4) continue; made++; const w = weights(B, ...p).w, big = made % 11 === 0; o = z > -2.4 ? o2 : o1;
    if (big && Math.abs(x) < 1.0) { const m = 3 + Math.floor(R() * 3), t = R() * 0.9; for (let j = 0; j < m; j++) { const a = j / m * 6.28 + R(); leaf(o, add(p, sc(n, -0.02)), add(n, V(Math.cos(a) * 0.9, 0, Math.sin(a) * 0.9)), n, 0.34 + R() * 0.3, 0.12 + R() * 0.05, w, t, 0.3); } if (made % 66 === 0) flower(add(p, sc(n, 0.3)), n, 0.26, w); }
    else for (let j = 0; j < 3; j++) leaf(o, add(p, sc(n, -0.03)), add(n, sc(rd(), 1.5)), nrm(rd()), 0.13 + R() * 0.13, 0.035, w, 0.35 + R() * 0.4, 0.05); }
  return [o1.geo(), o2.geo()];
}
// 기술: 땅에서 솟는 가시뿌리 세 가지
export function makeRoots() {
  const w = [[0, 1], [0, 0], [0, 0], [0, 0]]; return [5, 11, 19].map(sd => { const R = seeded(sd * 977), o = new Builder(), n = 3 + (sd % 2);
    for (let i = 0; i < n; i++) { const a = i / n * 6.28 + R(), h = i ? 5 + R() * 5 : 13 + R() * 3, ln = V(Math.cos(a), 0, Math.sin(a)), q = i ? 1.6 : 0.5, P = [V(ln[0] * q * 0.6, -3, ln[2] * q * 0.6), V(ln[0] * q, 0, ln[2] * q), V(ln[0] * q * 1.7 + R() - 0.5, h * 0.42, ln[2] * q * 1.7 + R() - 0.5), V(ln[0] * q * (i ? 2.2 : -1), h * 0.78, ln[2] * q * (i ? 2.2 : -1)), V(ln[0] * q * (i ? 1.2 : 1.6), h, ln[2] * q * (i ? 1.2 : 1.6) + 0.6)];
      horn(o, P, i ? 0.72 : 1.15, w, 0, { seg: 26, rad: 9, shape: t => Math.pow(1 - t, 0.62) * (1 + 0.08 * Math.sin(t * 40)) }); for (let j = 0; j < (i ? 6 : 13); j++) { const t = 0.2 + 0.7 * j / (i ? 6 : 13), p = at(P, t), b = R() * 6.28, r = (i ? 0.72 : 1.15) * Math.pow(1 - t, 0.62), d = V(Math.cos(b), 0.35, Math.sin(b)); horn(o, [add(p, sc(d, r * 0.6)), add(p, sc(d, r + 0.55)), add(p, add(sc(d, r + 1.15), V(0, 0.45, 0)))], 0.26, w, 0.8, { seg: 4, rad: 5, shape: t => 1 - t }); } }
    return o.geo(); });
}

const rest = () => new Promise(r => setTimeout(r));
export async function makeDeer(q, tick) {
  const r = q, out = {}, coat = { paint, solid: B };
  const jobs = [
    ['coat', async () => { const G = mesh(B, null, V(-3.0, 6.2, -7.2), V(3.0, 21.4, 8.2), 0.095 * r, { ...coat, keep: (x, y, z) => side(y, z) < 0.04 && y > 6.6 - 0.04 }); tick(0.25); await rest();
      G.append(mesh(B, CLEFT, V(-2.2, -0.7, -6.4), V(2.2, 6.9, 5.8), 0.062 * r, { ...coat, keep: (x, y) => y < 6.6 + 0.04 })); tick(0.45); await rest();
      G.append(mesh(B, CUT, V(-2.7, 15.0, 6.0), V(2.7, 21.5, 13.0), 0.055 * r, { ...coat, keep: (x, y, z) => side(y, z) > -0.04 })); return G.geo(); }],
    ['hair', hair], ['bark', antler], ['leaf', plants],
    ['blanket', () => { const w = wraps.blanket; return mesh(w.list, null, w.lo, w.hi, 0.085 * r, { wrap: w.fn, pad: w.pad, solid: B, paint: (x, y, z) => [sm(0.62, 0.5, -r2(box(z, -1.7, 3.3), 10.0 - y, 0.7)) * sm(0.24, 0.3, -r2(box(z, -1.7, 3.3), 10.0 - y, 0.7)), 0, 0] }).geo(); }],
    ['tack', () => { const w = wraps.tack, G = mesh(w.list, null, w.lo, w.hi, 0.075 * r, { wrap: w.fn, pad: w.pad, solid: barrel, paint: () => [0.35, 0, 0] }); G.append(mesh(SEAT, null, V(-1.7, 13, -1.2), V(1.7, 16, 3.3), 0.065 * r, { solid: SEAT, paint: (x, y, z) => [y > 14.55 && z > 0 && z < 2 ? 1 : 0.7, 0, 0] })); return G.geo(); }],
  ];
  for (let i = 0; i < jobs.length; i++) { out[jobs[i][0]] = await jobs[i][1](); tick([0.6, 0.68, 0.74, 0.85, 0.92, 1][i]); await rest(); }
  [out.leaf, out.sprout] = out.leaf;
  return out;
}
