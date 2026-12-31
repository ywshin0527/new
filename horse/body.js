// 첫 번째 펫: 기술은 없지만 튼튼한 갈색 말. 길이 단위 10cm, 앞이 +Z, 말의 왼쪽이 +X.
import { V, mix, mix3, add, sm, bone, rigid, cone, field, weights, mesh, Builder, horn, makeSkeleton } from './clay.js';
export { makeSkeleton };

/* ---------- 뼈대 ---------- */
const POLL = V(0, 18.7, 8.1), D = [0, -0.74, 0.673], U = [0, 0.673, 0.74];
export const hp = (x, a, u) => V(x, POLL[1] + D[1] * a + U[1] * u, POLL[2] + D[2] * a + U[2] * u); // 머리 좌표: 옆, 코 쪽으로, 이마 위로
const N = [V(0, 13.0, 3.9), V(0, 14.75, 5.1), V(0, 16.3, 6.15), V(0, 17.65, 7.15), POLL];
export const J = {
  root: V(0, 12, 0.6), croup: V(0, 12.6, -2.6), dock: V(0, 14.0, -5.75),
  F: [V(1.0, 12.3, 3.5), V(1.05, 9.6, 3.2), V(1.0, 5.6, 3.62), V(1.0, 2.05, 3.58), V(1.0, 1.0, 4.0)],
  H: [V(1.0, 12.4, -3.5), V(1.25, 9.6, -2.3), V(1.05, 6.25, -4.95), V(1.05, 2.1, -4.72), V(1.05, 1.0, -4.32)],
};
const TAIL = [J.dock, V(0, 13.2, -6.5), V(0, 11.6, -6.95), V(0, 9.8, -7.1), V(0, 8.0, -7.1), V(0, 6.2, -7.05), V(0, 4.4, -7.0)];
bone('root', null, J.root); bone('croup', 'root', J.croup);
for (let i = 0; i < 4; i++) bone('neck' + i, i ? 'neck' + (i - 1) : 'root', N[i]);
bone('head', 'neck3', POLL);
for (let i = 0; i < 6; i++) bone('tail' + i, i ? 'tail' + (i - 1) : 'croup', TAIL[i]);
for (const [S, k] of [['L', 1], ['R', -1]]) {
  const m = p => V(p[0] * k, p[1], p[2]); bone('ear' + S, 'head', m(hp(0.42, -0.1, 0.6)));
  for (const q of ['F', 'H']) J[q].forEach((p, i) => bone(`${q}${i}${S}`, i ? `${q}${i - 1}${S}` : q === 'F' ? 'root' : 'croup', m(p)));
}

/* ---------- 몸 덩어리 ---------- */
export const B = [], barrel = []; const CUT = [], c = (a, b, ra, rb, bn, o) => cone(B, a, b, ra, rb, bn, o);
c(V(0, 11.75, 2.6), V(0, 11.75, -0.6), 2.5, 2.42, 'root', { s: [0.72, 1, 1], k: 0.5 });
c(V(0, 11.85, -0.6), V(0, 12.4, -3.3), 2.36, 2.2, 'croup', { s: [0.76, 1, 1], k: 0.5 });
c(V(0, 12.2, 3.4), V(0, 11.7, 4.4), 2.15, 1.75, 'root', { s: [0.72, 1, 1], k: 0.5 });
c(V(0, 14.4, 3.3), V(0, 13.55, 0.2), 0.75, 0.62, 'root', { k: 0.7 }); c(V(0, 13.5, 0), V(0, 14.0, -3.6), 0.6, 0.75, 'croup', { k: 0.6 });
for (const p of B) barrel.push(p);
c(V(0.72, 13.0, -3.5), V(0.7, 12.7, -4.8), 1.62, 1.25, 'croup', { k: 0.4 }); c(V(0, 13.6, -5.2), V(0, 13.3, -6.3), 0.5, 0.33, 'tail0', { k: 0.3 });
c(V(0.92, 13.0, 2.9), V(0.96, 10.9, 4.2), 0.98, 0.94, 'F0*', { k: 0.6 }); c(V(0.62, 11.2, 4.95), V(0.6, 10.4, 4.7), 0.85, 0.7, 'root', { k: 0.3 });
// 목
const nr = [2.05, 1.72, 1.36, 1.12, 0.98];
for (let i = 0; i < 4; i++) c(N[i], N[i + 1], nr[i], nr[i + 1], 'neck' + i, { prev: i ? 'neck' + (i - 1) : 'root', next: i < 3 ? 'neck' + (i + 1) : 'head', k: 0.4, s: [0.52, 1, 1] });
// 머리
const h = (a, b, ra, rb, o) => c(hp(...a), hp(...b), ra, rb, 'head', { k: 0.12, ...o });
h([0, 0.2, -0.3], [0, 1.9, -0.3], 0.92, 0.92, { s: [0.76, 1, 1], k: 0.3 }); h([0, 1.9, -0.34], [0, 4.5, -0.42], 0.84, 0.54, { s: [0.72, 1, 1], k: 0.25 });
h([0, 4.5, -0.46], [0, 5.2, -0.56], 0.6, 0.55, { s: [0.86, 1, 1], k: 0.2 }); h([0.33, 1.0, -1.05], [0.27, 1.95, -1.05], 0.64, 0.5, { k: 0.25 });
h([0, 2.2, -1.12], [0, 4.7, -0.98], 0.4, 0.33, { k: 0.2, s: [0.95, 1, 1] }); h([0, 5.0, -1.08], [0, 5.1, -1.05], 0.3, 0.29, { k: 0.1 });
h([0, 5.42, -0.7], [0, 5.35, -0.55], 0.37, 0.42, { k: 0.14, s: [1.1, 1, 1] }); h([0.34, 5.22, -0.28], [0.36, 4.95, -0.24], 0.22, 0.17, { k: 0.1 });
h([0.5, 1.5, 0.1], [0.5, 2.05, 0.06], 0.3, 0.26, { k: 0.18 }); h([0.55, 1.45, 0.36], [0.53, 2.05, 0.33], 0.15, 0.13, { k: 0.2 });
h([0.6, 2.1, -0.4], [0.42, 3.5, -0.46], 0.1, 0.08, { k: 0.18 });
export const EYE = hp(0.5, 1.78, 0.08);
cone(CUT, hp(0.84, 1.66, 0.07), hp(0.82, 1.92, 0.1), 0.17, 0.16, 'head', { k: 0.07 });
cone(CUT, hp(0.56, 5.3, -0.3), hp(0.5, 5.02, -0.18), 0.12, 0.08, 'head', { k: 0.06 }); cone(CUT, hp(0.62, 4.25, -0.86), hp(0.34, 5.75, -0.86), 0.05, 0.05, 'head', { k: 0.05 });
for (const [a, b, ra, rb] of [[[0.42, -0.1, 0.45], [0.5, -0.2, 1.1], 0.28, 0.3], [[0.5, -0.2, 1.1], [0.46, -0.06, 2.0], 0.3, 0.05]]) c(hp(...a), hp(...b), ra, rb, 'ear*', { k: 0.1 });
cone(CUT, hp(0.56, 0.12, 0.95), hp(0.5, 0.1, 1.75), 0.2, 0.05, 'ear*', { k: 0.06 });
// 앞다리
const f = J.F, g = J.H, leg = (a, b, ra, rb, bn, k = 0.2, o = {}) => c(a, b, ra, rb, bn, { k, ...o });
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
  leg(q[3], add(q[4], V(0, 0.15, 0)), 0.33, 0.37, l + '3*', 0.12); leg(add(q[4], V(0, 0.05, 0)), add(q[4], V(0, -0.85, 0.24)), 0.47, 0.66, l + '4*', 0.03, { slab: { n: [0, 0.94, -0.34], a: -99, b: (q[4][1] + 0.02) * 0.94 - 0.34 * q[4][2] }, m: 1 });
}

/* ---------- 색: 다리와 주둥이는 검고 이마에 흰 별, 왼쪽 뒷발에 흰 양말 ---------- */
const headCo = (y, z) => { const p = y - POLL[1], q = z - POLL[2]; return [p * D[1] + q * D[2], p * U[1] + q * U[2]]; };
function paint(x, y, z, n, m) {
  const [a, u] = headCo(y, z), ax = Math.abs(x), hd = z > 7.6 && y > 13.2 ? 1 : 0, ear = hd && u > 0.75 && a < 0.9;
  let dark = 0, white = 0;
  if (!hd && y < 9) dark = sm(7.6, 5.4, y + 0.5 * Math.sin(x * 3 + z * 2));
  if (hd) { dark = Math.max(sm(3.5, 5.0, a), ear ? sm(1.3, 1.9, u) : 0, sm(0.5, 0.2, Math.hypot(a - 1.78, (u - 0.07) * 1.7)) * 0.75 * (ax > 0.4)); white = sm(0.34, 0.24, Math.hypot(x, (a - 1.55) * 0.55)) * (u > -0.2); white = Math.max(white, sm(0.17, 0.1, ax + 0.03 * Math.sin(a * 5)) * sm(1.6, 1.9, a) * sm(4.4, 3.9, a) * (u > -0.45)); }
  if (x > 0 && z < -3 && y < 4) { white = sm(3.4, 3.1, y + 0.12 * Math.sin(z * 9 + x * 6)); }
  return [m > 0.5 ? 2 : Math.max(0, dark - white), white, 0];
}

/* ---------- 몸을 감싸는 것 ---------- */
const box = (v, a, b) => Math.max(a - v, v - b), r2 = (a, b, r) => Math.hypot(Math.max(a + r, 0), Math.max(b + r, 0)) - r + Math.min(Math.max(a + r, b + r), 0);
const wraps = {
  blanket: { list: barrel, pad: 0.3, fn: (d, x, y, z) => r2(d - 0.18, r2(box(z, -1.7, 3.3), 10.0 - y, 0.7), 0.09), lo: V(-2.3, 9.8, -2), hi: V(2.3, 15.9, 3.6) },
  tack: { list: barrel, pad: 0.5, lo: V(-2.4, 8.7, -0.8), hi: V(2.4, 15.9, 3.4), fn: (d, x, y, z) => {
    const flap = r2(d - 0.34, r2(box(z - 0.1 * (13 - y), -0.1, 2.5), 10.7 - y, 0.9), 0.11), skirt = r2(d - 0.48, r2(box(z, -0.55, 2.55), 13.0 - y, 0.5), 0.12), girth = r2(d - 0.26, box(z, 1.95, 2.55), 0.08); return Math.min(flap, skirt, girth); } },
};
const headGear = (d, x, y, z) => {
  const [a, u] = headCo(y, z), t = d - 0.065, lim = Math.max(7.95 - z, 13.5 - y);
  const nose = box(a, 3.0, 3.24), side = Math.max(box(u + 0.43 + 0.05 * (a - 2), -0.1, 0.1), box(a, -0.2, 4.25)), brow = Math.max(box(a - 0.35 * (u - 0.2), 0.62, 0.84), -0.55 - u), crown = box(a + 0.1 * u, -0.42, -0.18), throat = Math.max(box(a - 0.35 * u, 0.0, 0.2) + 0, u + 0.2);
  return Math.max(r2(t, Math.min(nose, side, brow, crown, throat), 0.045), lim);
};
const SEAT = []; {
  const s = (a, b, ra, rb, o) => cone(SEAT, a, b, ra, rb, 'root', { k: 0.35, ...o });
  s(V(0, 14.35, 2.0), V(0, 14.15, 0.3), 0.78, 0.85, { s: [1.15, 0.85, 1] }); s(V(0, 14.9, 2.5), V(0, 14.75, 2.2), 0.42, 0.6, {}); s(V(0, 15.2, 2.62), V(0, 15.45, 2.75), 0.2, 0.24, { k: 0.1 });
  s(V(0, 15.05, -0.55), V(0.75, 14.75, -0.35), 0.33, 0.33, { sym: true }); s(V(0.55, 14.4, 1.4), V(0.75, 14.3, 0.2), 0.6, 0.65, { sym: true });
}

/* ---------- 갈기와 꼬리 ---------- */
function hair() {
  const o = new Builder(); let s = 17; const R = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const crest = t => { const q = t * 4, i = Math.min(3, Math.floor(q)), p = mix3(N[i], N[i + 1], q - i), r = mix(nr[i], nr[i + 1], q - i), dx = N[i + 1][1] - N[i][1], dz = N[i + 1][2] - N[i][2], l = Math.hypot(dx, dz); return add(p, V(0, dz / l * r * 0.93, -dx / l * r * 0.93)); };
  const lock = (p, r, w, ph, amp, flat) => { const b = o.p.length / 3; horn(o, p, r, w[0], R(), { seg: 12, rad: 6, flat, shape: t => Math.pow(Math.sin(Math.min(1, 0.22 + t * 0.78) * Math.PI), 0.6) + 0.03 }); for (let i = b; i < o.p.length / 3; i++) { const t = o.m[i * 4]; o.m[i * 4 + 3] = t * t * amp; o.m[i * 4 + 2] = ph; if (w[1]) { const e = w[1](t); for (let j = 0; j < 4; j++) { o.si[i * 4 + j] = e[j][0]; o.sw[i * 4 + j] = e[j][1]; } } } };
  for (let i = 0; i < 300; i++) { // 갈기는 오른쪽으로 넘어간다
    const t = 0.13 + 0.87 * (i / 299), p = crest(t), w = weights(B, p[0], p[1], p[2]).w, side = R() < 0.9 ? -1 : 1, len = (1.5 + 1.0 * Math.sin(t * 3)) * (0.75 + R() * 0.45) * (side > 0 ? 0.55 : 1), nw = mix(1.02, 0.55, t) + 0.12 + R() * 0.1;
    lock([add(p, V(0.12 * R(), -0.12, 0)), add(p, V(side * 0.22, 0.12 + R() * 0.08, 0.08)), add(p, V(side * nw * 0.82, -len * 0.35, -0.02 + R() * 0.1)), add(p, V(side * (nw + 0.12), -len, (R() - 0.5) * 0.7))], 0.095 + R() * 0.045, [w], R(), 1, [0.45, 1, 1]);
  }
  for (let i = 0; i < 30; i++) { const x = (R() - 0.5) * 0.5, l = 1.1 + R() * 0.8; lock([hp(x * 0.6, -0.25, 0.55), hp(x, 0.25, 0.85), hp(x * 1.3, 0.8, 0.78), hp(x * 1.6 - 0.08, 0.6 + l, 0.62 + R() * 0.08)], 0.09 + R() * 0.03, [rigid('head')], R(), 0.35, [1, 0.6, 0.6]); }
  const bi = weights(B, 0, 13.6, -5.6).w; void bi; const tb = Array.from({ length: 6 }, (_, i) => rigid('tail' + i)[0][0]);
  for (let i = 0; i < 230; i++) {
    const st = Math.pow(R(), 1.7) * 0.42, a = R() * 6.28, e = 0.72 + R() * 0.32, pts = [];
    const at = q => { const v = Math.min(5.999, q * 6), j = Math.floor(v); return mix3(TAIL[j], TAIL[j + 1], v - j); };
    for (let j = 0; j < 6; j++) { const u = j / 5, q = mix(st, e, u), sp = (0.2 + 0.62 * Math.sin(Math.min(1, u * 0.95 + 0.1) * 2.6)) * (0.55 + 0.45 * R()); pts.push(add(at(q), V(Math.cos(a) * sp, 0, Math.sin(a) * sp * 0.8))); }
    lock(pts, 0.13 + R() * 0.06, [rigid('tail0'), t => { const v = Math.min(5.49, Math.max(0, mix(st, e, t) * 6 - 0.5)), j = Math.floor(v), fr = v - j; return [[tb[j], 1 - fr], [tb[j + 1], fr], [0, 0], [0, 0]]; }], R(), 0.8, [1, 1, 0.6]);
  }
  return o.geo();
}

const rest = () => new Promise(r => setTimeout(r));
export async function makeHorse(q, tick) {
  const r = q ? 1.45 : 1, out = {}, zc = 7.9, coat = { paint, solid: B };
  const jobs = [
    ['coat', async () => { const G = mesh(B, null, V(-3.2, 6.2, -7.2), V(3.2, 19.8, 8.2), 0.095 * r, { ...coat, keep: (x, y, z) => z < zc + 0.04 && y > 6.6 - 0.04 }); tick(0.25); await rest();
      G.append(mesh(B, null, V(-2.3, -0.7, -6.4), V(2.3, 6.9, 5.8), 0.062 * r, { ...coat, keep: (x, y) => y < 6.6 + 0.04 })); tick(0.45); await rest();
      G.append(mesh(B, CUT, V(-1.05, 13.4, 7.6), V(1.05, 21.2, 12.8), 0.05 * r, { ...coat, keep: (x, y, z) => z > zc - 0.04 })); return G.geo(); }],
    ['blanket', () => { const w = wraps.blanket; return mesh(w.list, null, w.lo, w.hi, 0.075 * r, { wrap: w.fn, pad: w.pad, solid: B, paint: (x, y, z) => [sm(0.62, 0.5, -r2(box(z, -1.7, 3.3), 10.0 - y, 0.7)) * sm(0.24, 0.3, -r2(box(z, -1.7, 3.3), 10.0 - y, 0.7)), 0, 0] }).geo(); }],
    ['tack', () => { const w = wraps.tack, G = mesh(w.list, null, w.lo, w.hi, 0.062 * r, { wrap: w.fn, pad: w.pad, solid: barrel, paint: () => [0.35, 0, 0] });
      G.append(mesh(SEAT, null, V(-1.7, 13, -1.2), V(1.7, 16, 3.3), 0.055 * r, { solid: SEAT, paint: (x, y, z) => [y > 14.55 && z > 0 && z < 2 ? 1 : 0.7, 0, 0] }));
      G.append(mesh(B, null, V(-1.1, 13.4, 7.8), V(1.1, 20.2, 12.6), 0.045 * r, { wrap: headGear, pad: 0.2, solid: B, paint: () => [0.1, 0, 0] })); return G.geo(); }],
    ['hair', hair],
  ];
  for (let i = 0; i < jobs.length; i++) { out[jobs[i][0]] = await jobs[i][1](); tick([0.6, 0.72, 0.9, 1][i]); await rest(); }
  return out;
}
