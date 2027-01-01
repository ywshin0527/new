// 바위 코뿔소(땅 타입): 두꺼운 가죽 위에 돌판 갑옷, 코에는 돌 뿔. 길이 단위 10cm, 앞이 +Z, 왼쪽이 +X.
import { V, mix, add, sm, bone, rigid, cone, weights, mesh, Builder, horn, makeSkeleton } from './clay.js';
export { makeSkeleton };

/* ---------- 뼈대: 말과 같은 이름을 써서 걸음을 함께 쓴다 ---------- */
const POLL = V(0, 12.9, 7.7), D = [0, -0.5, 0.866], U = [0, 0.866, 0.5];
export const hp = (x, a, u) => V(x, POLL[1] + D[1] * a + U[1] * u, POLL[2] + D[2] * a + U[2] * u);
const N = [V(0, 12.2, 4.6), V(0, 12.5, 5.5), V(0, 12.7, 6.3), V(0, 12.85, 7.0), POLL];
export const J = {
  root: V(0, 12, 0.6), croup: V(0, 11.6, -2.6), dock: V(0, 12.9, -6.0),
  F: [V(1.55, 10.5, 3.9), V(1.7, 8.0, 2.7), V(1.6, 4.8, 3.75), V(1.55, 1.75, 3.6), V(1.55, 0.95, 4.0)],
  H: [V(1.45, 10.6, -3.7), V(1.7, 7.9, -2.5), V(1.6, 4.8, -4.6), V(1.55, 1.75, -4.2), V(1.55, 0.95, -3.85)],
};
const TAIL = [J.dock, V(0, 12.4, -6.5), V(0, 11.5, -6.8), V(0, 10.5, -6.9), V(0, 9.5, -6.9), V(0, 8.6, -6.85), V(0, 7.8, -6.8)];
bone('root', null, J.root); bone('croup', 'root', J.croup);
for (let i = 0; i < 4; i++) bone('neck' + i, i ? 'neck' + (i - 1) : 'root', N[i]);
bone('head', 'neck3', POLL);
for (let i = 0; i < 6; i++) bone('tail' + i, i ? 'tail' + (i - 1) : 'croup', TAIL[i]);
for (const [S, k] of [['L', 1], ['R', -1]]) {
  const m = p => V(p[0] * k, p[1], p[2]); bone('ear' + S, 'head', m(hp(0.95, 0.1, 1.25)));
  for (const q of ['F', 'H']) J[q].forEach((p, i) => bone(`${q}${i}${S}`, i ? `${q}${i - 1}${S}` : q === 'F' ? 'root' : 'croup', m(p)));
}

/* ---------- 몸 덩어리 ---------- */
export const B = [], barrel = []; const CUT = [], c = (a, b, ra, rb, bn, o) => cone(B, a, b, ra, rb, bn, o);
c(V(0, 10.7, 2.9), V(0, 10.35, -0.8), 3.4, 3.72, 'root', { s: [0.84, 1, 1], k: 0.6 });
c(V(0, 10.35, -0.8), V(0, 10.9, -3.6), 3.72, 3.1, 'croup', { s: [0.84, 1, 1], k: 0.6 });
c(V(0, 11.1, 3.6), V(0, 11.0, 4.9), 3.15, 2.6, 'root', { s: [0.86, 1, 1], k: 0.6 });
for (const p of B) barrel.push(p);
c(V(0, 13.3, 5.2), V(0, 13.5, 4.3), 1.7, 1.5, 'neck0', { k: 0.9, prev: 'root' }); // 어깨 혹
c(V(0.95, 10.8, -3.9), V(0.9, 10.0, -4.9), 2.15, 1.75, 'croup', { k: 0.5 }); c(V(1.35, 11.0, 3.8), V(1.5, 7.9, 3.9), 1.85, 1.55, 'F0*', { k: 0.7 });
const nr = [2.45, 2.2, 1.95, 1.75, 1.6];
for (let i = 0; i < 4; i++) c(N[i], N[i + 1], nr[i], nr[i + 1], 'neck' + i, { prev: i ? 'neck' + (i - 1) : 'root', next: i < 3 ? 'neck' + (i + 1) : 'head', k: 0.6, s: [0.88, 1, 1] });
c(V(0, 10.9, 5.6), V(0, 11.2, 7.2), 1.5, 1.2, 'neck1', { k: 0.5, s: [0.7, 1, 1] }); // 목 아래 주름살
const h = (a, b, ra, rb, o) => c(hp(...a), hp(...b), ra, rb, 'head', { k: 0.25, ...o });
h([0, 0.1, -0.1], [0, 2.2, -0.2], 1.6, 1.35, { s: [0.9, 1, 1], k: 0.5 }); h([0, 2.2, -0.25], [0, 4.6, -0.35], 1.28, 1.05, { s: [0.85, 1, 1], k: 0.4 });
h([0, 4.5, -0.3], [0, 5.5, -0.5], 1.08, 0.98, { s: [0.98, 1, 1], k: 0.35 }); h([0, 2.4, -1.2], [0, 5.0, -1.25], 0.72, 0.6, { s: [1.05, 1, 1], k: 0.25 }); // 넓은 입
h([0.75, 1.1, -0.6], [0.6, 2.4, -0.8], 0.85, 0.65, { k: 0.5 }); h([0.72, 1.7, 0.72], [0.66, 2.7, 0.6], 0.42, 0.36, { k: 0.35 }); // 볼, 눈두덩
h([0, 3.1, 0.6], [0, 4.9, 0.4], 0.62, 0.72, { k: 0.4 });
export const EYE = hp(1.08, 2.12, 0.28);
cone(CUT, hp(1.28, 1.98, 0.26), hp(1.26, 2.26, 0.27), 0.2, 0.19, 'head', { k: 0.1 });
cone(CUT, hp(0.72, 5.5, -0.1), hp(0.62, 5.25, 0), 0.19, 0.13, 'head', { k: 0.12 }); cone(CUT, hp(1.1, 3.6, -0.98), hp(0.3, 6.2, -0.98), 0.055, 0.055, 'head', { k: 0.08 });
for (const [a, b, ra, rb] of [[[0.95, 0.1, 1.25], [1.15, -0.1, 1.9], 0.34, 0.44], [[1.15, -0.1, 1.9], [1.35, -0.15, 2.6], 0.44, 0.34], [[1.35, -0.15, 2.6], [1.45, -0.1, 3.1], 0.34, 0.08]]) c(hp(...a), hp(...b), ra, rb, 'ear*', { k: 0.15 });
cone(CUT, hp(1.2, 0.5, 2.0), hp(1.4, 0.4, 2.7), 0.38, 0.28, 'ear*', { k: 0.1 });
// 다리: 통나무처럼 굵다
const f = J.F, g = J.H, leg = (a, b, ra, rb, bn, k = 0.35, o = {}) => c(a, b, ra, rb, bn, { k, ...o });
leg(V(1.55, 9.8, 3.9), f[1], 1.5, 1.3, 'F0*', 0.5); leg(f[1], V(1.6, 5.2, 3.65), 1.32, 1.0, 'F1*', 0.45); leg(V(1.6, 5.1, 3.75), V(1.6, 4.3, 3.75), 1.02, 0.96, 'F2*', 0.35); leg(V(1.6, 4.4, 3.72), V(1.55, 1.9, 3.62), 0.95, 0.9, 'F2*');
leg(V(1.35, 10.2, -3.8), V(1.6, 7.6, -3.0), 2.15, 1.75, 'H0*', 0.6); leg(V(1.65, 7.9, -2.9), V(1.6, 5.3, -4.35), 1.45, 0.98, 'H1*', 0.45); leg(V(1.6, 5.2, -4.55), V(1.6, 4.3, -4.5), 0.98, 0.94, 'H2*', 0.35); leg(V(1.6, 4.4, -4.5), V(1.55, 1.9, -4.22), 0.94, 0.9, 'H2*');
for (const [q, l] of [[f, 'F'], [g, 'H']]) {
  leg(q[3], add(q[4], V(0, 0.1, -0.15)), 0.93, 1.0, l + '3*', 0.3); leg(add(q[4], V(0, 0.1, -0.1)), add(q[4], V(0, -0.5, 0.1)), 1.02, 1.16, l + '4*', 0.15, { slab: { n: [0, 1, 0], a: 0, b: 99 } });
  for (const a of [-0.95, 0, 0.95]) { const s = Math.sin(a), k = Math.cos(a); cone(B, add(q[4], V(s * 0.85, -0.5, k * 0.85 + 0.05)), add(q[4], V(s * 1.0, -0.8, k * 1.0 + 0.05)), 0.36, 0.4, l + '4*', { k: 0.06, m: 1, sym: true, slab: { n: [0, 1, 0], a: 0, b: 99 } }); }
}
c(V(0, 12.9, -5.8), V(0, 11.9, -6.7), 0.55, 0.36, 'tail0', { k: 0.4 }); for (let i = 1; i < 5; i++) c(TAIL[i + (i > 1 ? 0 : 0)], TAIL[i + 1], 0.33 - i * 0.03, 0.3 - i * 0.03, 'tail' + i, { k: 0.15 });

/* ---------- 색: y 흙먼지, z 밝은 주름, w 돌빛 ---------- */
const side = (y, z) => (z - 7.6) * 0.9 - (y - 12.6) * 0.35, fold = (y, z, x) => Math.max(...[[2.3, 0.15], [5.2, -0.1], [-2.2, 0.1]].map(([a, b]) => sm(0.32, 0.05, Math.abs(z - a - b * (y - 11) - 0.12 * Math.sin(y * 1.7 + x))))) * sm(7, 8.5, y);
function paint(x, y, z, n, m) { const e = Math.hypot(...[0, 1, 2].map(i => (i ? [y, z][i - 1] : Math.abs(x)) - EYE[i])), fo = fold(y, z, x); return [m > 0.5 ? 2 : Math.max(sm(5.5, 1.5, y) * 0.9, sm(-0.3, -0.9, n[1]) * 0.35), Math.max(sm(0.62, 0.36, e) * 0.9, fo * 1.3), sm(0.45, 0.95, n[1]) * 0.5]; }

/* ---------- 안장 ---------- */
const box = (v, a, b) => Math.max(a - v, v - b), r2 = (a, b, r) => Math.hypot(Math.max(a + r, 0), Math.max(b + r, 0)) - r + Math.min(Math.max(a + r, b + r), 0);
const wraps = {
  blanket: { list: barrel, pad: 0.3, fn: (d, x, y, z) => r2(d - 0.2, r2(box(z, -1.9, 3.5), 9.4 - y, 0.7), 0.1), lo: V(-3.5, 9.2, -2.2), hi: V(3.5, 15.9, 3.8) },
  tack: { list: barrel, pad: 0.5, lo: V(-3.8, 6.4, -0.8), hi: V(3.7, 15.9, 3.4), fn: (d, x, y, z) => { const flap = r2(d - 0.38, r2(box(z - 0.1 * (13 - y), -0.1, 2.5), 10.4 - y, 0.9), 0.12), skirt = r2(d - 0.52, r2(box(z, -0.55, 2.55), 12.8 - y, 0.5), 0.13), girth = r2(d - 0.3, box(z, 1.9, 2.6), 0.09); return Math.min(flap, skirt, girth); } },
};
const SEAT = []; { const s = (a, b, ra, rb, o) => cone(SEAT, a, b, ra, rb, 'root', { k: 0.35, ...o });
  s(V(0, 14.35, 2.0), V(0, 14.15, 0.3), 0.78, 0.85, { s: [1.3, 0.85, 1] }); s(V(0, 14.9, 2.5), V(0, 14.75, 2.2), 0.42, 0.6, {}); s(V(0, 15.2, 2.62), V(0, 15.45, 2.75), 0.2, 0.24, { k: 0.1 });
  s(V(0, 15.05, -0.55), V(0.75, 14.75, -0.35), 0.33, 0.33, { sym: true }); s(V(0.65, 14.3, 1.4), V(0.9, 14.2, 0.2), 0.65, 0.7, { sym: true }); }

/* ---------- 돌판 갑옷: 몸을 감싸는 껍질을 불규칙한 칸으로 쪼갠다 ---------- */
const hash = (i, j, k) => { const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); }, CS = 1.75;
function cell(x, y, z) { x = Math.abs(x); const X = x / CS, Y = y / CS, Z = z / CS, a = Math.floor(X), b = Math.floor(Y), d = Math.floor(Z); let m = 9, n = 9, id = 0; for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) for (let k = d - 1; k <= d + 1; k++) { const e = Math.hypot(i + 0.15 + 0.7 * hash(i, j, k) - X, j + 0.15 + 0.7 * hash(j, k, i) - Y, k + 0.15 + 0.7 * hash(k, i, j) - Z); if (e < m) { n = m; m = e; id = hash(i + 7, j, k); } else if (e < n) n = e; } return [(n - m) * CS, id]; }
const seatZone = (y, z) => r2(box(z, -2.15, 3.75), 9.0 - y, 0.3);
const rough = (x, y, z) => 0.05 * Math.sin(x * 5 + y * 3) * Math.sin(z * 4.3 + x * 2) + 0.035 * Math.sin(y * 9 + z * 7);
function plates(r, seat) {
  const fn = (d, x, y, z) => { if (d > 1.4) return d; const [gap, id] = cell(x, y, z), hd = side(y, z) > 0, top = hd ? 99 : 9.7 + 0.9 * Math.sin(z * 0.7 + 1) + (z > 3.5 ? -0.8 : 0) + id * 0.9; return Math.max(d - (0.24 + 0.34 * id + rough(x, y, z)) * sm(0.1, 0.75, gap + 0.12), (0.17 - gap) * 0.55, top - y, 0.12 - d - 0.3, seat ? seatZone(y, z) + 0.1 : 0.12 - seatZone(y, z), box(z, -6.2, 7.0)); };
  return mesh(B.filter(p => !/tail|ear|F[1-4]|H[1-4]|head/.test(p.bone)), null, seat ? V(-3.9, 9, -2.3) : V(-4.2, 9, -6.6), seat ? V(3.9, 15.4, 3.9) : V(4.2, 16.2, 7.4), 0.125 * r, { wrap: fn, pad: 0.75, paint: (x, y, z) => { const [gap, id] = cell(x, y, z); return [id, sm(0.34, 0.12, gap), 0]; } }).geo();
}
/* ---------- 뿔: 결이 거친 돌. 이마와 어깨에도 작은 돌기 ---------- */
function horns() {
  const o = new Builder(), w = rigid('head'), sh = e => t => Math.pow(1 - t, 0.62) * (1 + 0.05 * Math.sin(t * e));
  horn(o, [hp(0, 4.75, 0.3), hp(0, 5.1, 1.5), hp(0, 5.15, 3.0), hp(0, 4.6, 4.7), hp(0, 3.6, 6.3)], 0.92, w, 0, { seg: 40, rad: 16, shape: sh(46), flat: [0.85, 1, 1] });
  horn(o, [hp(0, 2.95, 0.55), hp(0, 3.0, 1.5), hp(0, 2.7, 2.5), hp(0, 2.2, 3.3)], 0.66, w, 0.3, { seg: 24, rad: 14, shape: sh(33) });
  for (const k of [1, -1]) { for (const [x, a, u, l, r] of [[0.85, 1.0, 1.05, 0.8, 0.26], [0.6, 1.9, 1.0, 0.6, 0.2], [0.95, 3.4, 0.35, 0.5, 0.2], [0.35, 0.3, 1.45, 0.9, 0.26]]) horn(o, [hp(x * k, a, u - 0.25), hp(x * k * 1.15, a - 0.1, u + l * 0.5), hp(x * k * 1.2, a - 0.35, u + l)], r, w, 0.6, { seg: 7, rad: 7 }); }
  for (const [x, y, z, l, r] of [[0, 14.9, 4.9, 1.7, 0.55], [0.85, 14.6, 4.6, 1.2, 0.42], [-0.9, 14.6, 4.9, 1.3, 0.42], [1.7, 13.7, 4.4, 1.0, 0.38], [-1.7, 13.7, 4.3, 0.95, 0.38], [0.1, 13.9, -3.4, 1.0, 0.4], [-0.1, 13.5, -4.7, 0.8, 0.34]]) { const v = weights(B, x, y, z).w, d = Math.hypot(x, 2.2), q = [x / d, 2.2 / d]; horn(o, [V(x - q[0] * 0.5, y - q[1] * 0.5, z), V(x + q[0] * l * 0.5, y + q[1] * l * 0.5, z - 0.15), V(x + q[0] * l, y + q[1] * l, z - 0.55)], r, v, 0.6, { seg: 8, rad: 7 }); }
  return o.geo();
}
const seeded = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
function hair() { const o = new Builder(), R = seeded(31); for (let i = 0; i < 70; i++) { const a = R() * 6.28, s = 0.12 + R() * 0.12, l = 0.9 + R() * 0.9, p = add(TAIL[5], V(Math.cos(a) * s * 0.6, 0.2 - R() * 0.3, Math.sin(a) * s * 0.6)); horn(o, [p, add(p, V(Math.cos(a) * s, -l * 0.5, Math.sin(a) * s)), add(p, V(Math.cos(a) * s * 1.5, -l, Math.sin(a) * s * 1.5))], 0.045, rigid('tail5'), 0, { seg: 4, rad: 4 }); } return o.geo(); }

const skin = (x, y, z) => { const f = fold(y, z, x); return 0.11 * f * sm(0.4, 1.2, Math.abs(x)) + 0.03 * Math.sin(z * 6 + Math.sin(y * 2.2) * 1.5) * sm(7.5, 9, y) * sm(8.5, 7, z); };
const rest = () => new Promise(r => setTimeout(r));
export async function makeRhino(r, tick) {
  const out = {}, jobs = [
    ['coat', () => mesh(B, CUT, V(-4.1, -0.15, -7.9), V(4.1, 16.0, 14.0), 0.125 * r, { paint, solid: B, disp: skin }).geo()],
    ['rock', () => plates(r, false)], ['sprout', () => plates(r, true)], ['bark', horns], ['hair', hair],
    ['blanket', () => { const w = wraps.blanket, e = (x, y, z) => -r2(box(z, -1.9, 3.5), 9.4 - y, 0.7); return mesh(w.list, null, w.lo, w.hi, 0.1 * r, { wrap: w.fn, pad: w.pad, solid: B, paint: (x, y, z) => [sm(0.62, 0.5, e(x, y, z)) * sm(0.24, 0.3, e(x, y, z)), 0, 0] }).geo(); }],
    ['tack', () => { const w = wraps.tack, G = mesh(w.list, null, w.lo, w.hi, 0.1 * r, { wrap: w.fn, pad: w.pad, solid: barrel, paint: () => [0.35, 0, 0] }); G.append(mesh(SEAT, null, V(-2, 13, -1.2), V(2, 16, 3.3), 0.075 * r, { solid: SEAT, paint: (x, y, z) => [y > 14.55 && z > 0 && z < 2 ? 1 : 0.7, 0, 0] })); return G.geo(); }],
  ]; let i = 0; for (const [k, fn] of jobs) { out[k] = fn(); tick(++i / jobs.length); await rest(); } return out;
}
