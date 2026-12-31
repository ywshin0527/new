// 주인공: 후드와 스카프를 두른 활 사냥꾼. 기준 자세는 양팔을 옆으로 벌린 모습, 앞이 +Z, 왼손이 +X.
import { V, mix, mix3, add, sm, bone, rigid, cone, field, weights, mesh, Builder, horn, makeSkeleton } from './clay.js';
export { makeSkeleton };

/* ---------- 뼈대 ---------- */
export const J = {
  hips: V(0, 9.6, 0), spine: V(0, 10.8, 0), chest: V(0, 12.2, 0), neck: V(0, 14.3, -0.12), head: V(0, 15.2, 0),
  sh: V(1.62, 13.95, -0.1), el: V(4.3, 13.95, -0.14), wr: V(6.75, 13.95, -0.05),
  th: V(0.92, 9.25, 0), kn: V(0.98, 5.0, 0.08), an: V(1.0, 0.95, -0.15), to: V(1.02, 0.35, 0.85),
};
const K = [V(7.62, 14.0, 0.27), V(7.68, 14.02, 0.07), V(7.63, 14.0, -0.13), V(7.52, 13.96, -0.32)];
const FL = [[0.42, 0.27, 0.2], [0.47, 0.3, 0.21], [0.43, 0.28, 0.2], [0.33, 0.21, 0.18]];
const TH = [V(6.98, 13.9, 0.18), V(7.3, 13.8, 0.5), V(7.55, 13.76, 0.72), V(7.74, 13.75, 0.88)];
bone('hips', null, J.hips); bone('spine', 'hips', J.spine); bone('chest', 'spine', J.chest); bone('neck', 'chest', J.neck); bone('head', 'neck', J.head);
for (const [S, k] of [['L', 1], ['R', -1]]) {
  const m = p => V(p[0] * k, p[1], p[2]);
  bone('ar' + S, 'chest', m(J.sh)); bone('fo' + S, 'ar' + S, m(J.el)); bone('ha' + S, 'fo' + S, m(J.wr));
  K.forEach((p, i) => { bone(`f${i}a${S}`, 'ha' + S, m(p)); bone(`f${i}b${S}`, `f${i}a${S}`, m(add(p, V(FL[i][0], 0, 0)))); bone(`f${i}c${S}`, `f${i}b${S}`, m(add(p, V(FL[i][0] + FL[i][1], 0, 0)))); });
  bone('ta' + S, 'ha' + S, m(TH[0])); bone('tb' + S, 'ta' + S, m(TH[1])); bone('tc' + S, 'tb' + S, m(TH[2]));
  bone('th' + S, 'hips', m(J.th)); bone('sh' + S, 'th' + S, m(J.kn)); bone('ft' + S, 'sh' + S, m(J.an)); bone('to' + S, 'ft' + S, m(J.to));
}

const Y = (a, b) => ({ n: [0, 1, 0], a, b });
const L = { face: [], faceCut: [], hand: [], shirt: [], pants: [], gear: [], scarf: [], hood: [], hoodCut: [] };
const c = (l, a, b, ra, rb, bn, o) => cone(L[l], a, b, ra, rb, bn, o);

/* 얼굴: 스카프 위로 눈과 콧등이 보인다 */
const EYE = V(0.305, 15.98, 0.66);
c('face', V(0, 16.3, -0.2), V(0, 16.25, 0.12), 0.86, 0.8, 'head', { s: [0.9, 1.02, 1], k: 0.2 });
c('face', V(0, 15.75, 0.3), V(0, 15.35, 0.42), 0.6, 0.42, 'head', { k: 0.3 });
c('face', V(0.36, 15.72, 0.5), V(0.26, 15.6, 0.62), 0.24, 0.2, 'head', { k: 0.2 });
c('face', V(0.1, 16.2, 0.78), V(0.42, 16.22, 0.63), 0.09, 0.09, 'head', { k: 0.14 });
c('face', V(0, 16.12, 0.8), V(0, 15.76, 1.0), 0.06, 0.082, 'head', { k: 0.12 });
c('face', V(0.07, 15.7, 0.92), V(0.075, 15.7, 0.88), 0.06, 0.06, 'head', { k: 0.06 });
c('face', V(0, 15.3, -0.05), V(0, 14.0, -0.15), 0.48, 0.52, 'neck', { k: 0.2 });
c('face', EYE, EYE, 0.208, 0.208, 'head', { k: 0.07, sym: true });           // 눈꺼풀
cone(L.faceCut, add(EYE, V(-0.05, -0.028, 0.1)), add(EYE, V(-0.05, -0.028, 0.6)), 0.09, 0.09, 'head', { s: [1.4, 0.72, 1], k: 0.025, sym: true });
cone(L.faceCut, add(EYE, V(0.055, -0.012, 0.08)), add(EYE, V(0.075, -0.01, 0.6)), 0.09, 0.09, 'head', { s: [1.35, 0.62, 1], k: 0.025, sym: true });

/* 손: 손가락 마디까지 */
const fing = (l, g, i, from, to) => {
  let p = K[i]; const r = [0.1, 0.09, 0.078, 0.06].map(v => v * (i === 3 ? 0.88 : 1) + g);
  FL[i].forEach((n, j) => { const q = add(p, V(n, 0, 0)); if (j >= from && j < to) { c(l, p, q, r[j], r[j + 1], `f${i}${'abc'[j]}*`, { k: 0.02 }); c(l, p, p, r[j] + 0.008, r[j] + 0.008, `f${i}${'abc'[j]}*`, { k: 0.03 }); } p = q; });
};
const palm = (l, g) => {
  K.forEach((p, i) => c(l, mix3(J.wr, V(6.95, 13.95, [0.12, 0.04, -0.06, -0.14][i]), 1), p, 0.17 + g, 0.115 + g, 'ha*', { k: 0.1 }));
  c(l, V(7.1, 13.87, -0.2), V(7.42, 13.87, -0.28), 0.14 + g, 0.12 + g, 'ha*', { k: 0.1 });
  c(l, TH[0], TH[1], 0.17 + g, 0.13 + g, 'ta*', { k: 0.1 });
};
palm('hand', 0); for (let i = 0; i < 4; i++) fing('hand', 0, i, 0, 3);
c('hand', TH[1], TH[2], 0.115, 0.1, 'tb*', { k: 0.03 }); c('hand', TH[2], TH[3], 0.1, 0.068, 'tc*', { k: 0.03 });

/* 윗옷 */
const T = { s: [1.32, 1, 1], k: 0.3 };
c('shirt', V(0, 13.0, -0.08), V(0, 12.2, 0), 1.12, 1.06, 'chest', T); c('shirt', V(0, 12.2, 0), V(0, 11.0, 0), 1.06, 0.93, 'spine', T);
c('shirt', V(0, 11.0, 0), V(0, 9.7, 0), 0.93, 1.05, 'hips', T);
c('shirt', V(0.6, 9.8, 0), V(0.78, 8.0, 0.02), 0.88, 0.98, 'th*', { k: 0.35, slab: Y(7.95, 11) });
c('shirt', V(0.3, 14.25, -0.18), V(1.3, 13.95, -0.12), 0.46, 0.5, 'chest', { k: 0.25 });
c('shirt', V(1.62, 13.95, -0.1), J.el, 0.6, 0.45, 'ar*', { k: 0.2 }); c('shirt', J.el, V(5.6, 13.95, -0.1), 0.45, 0.46, 'fo*', { k: 0.15 });
/* 바지 */
c('pants', V(0, 9.5, 0), V(0, 9.0, 0), 1.0, 0.8, 'hips', { k: 0.3, s: [1.15, 1, 1] });
c('pants', V(0.85, 9.2, 0), J.kn, 0.86, 0.58, 'th*', { k: 0.25 }); c('pants', J.kn, V(1.0, 2.8, 0), 0.6, 0.55, 'sh*', { k: 0.15 });
/* 가죽 장비: m 값으로 밝은 가죽(1)과 어두운 가죽(0)을 나눈다 */
const G = (a, b, ra, rb, bn, o) => c('gear', a, b, ra, rb, bn, { k: 0.035, ...o });
G(V(0.99, 4.1, 0.0), V(1.0, 0.95, -0.14), 0.74, 0.5, 'sh*', { slab: Y(0.6, 4.0) });
G(V(0.99, 4.4, 0.0), V(0.99, 3.2, 0.0), 0.87, 0.84, 'sh*', { slab: Y(3.45, 4.05), m: 1 });
G(V(1.0, 0.62, -0.3), V(1.02, 0.45, 0.75), 0.46, 0.4, 'ft*', { k: 0.2 }); G(V(1.02, 0.42, 0.8), V(1.03, 0.38, 1.12), 0.4, 0.33, 'to*', { k: 0.12 });
for (const [a, b, bn] of [[V(1.0, 0.3, -0.36), V(1.02, 0.3, 0.8), 'ft*'], [V(1.02, 0.3, 0.8), V(1.03, 0.3, 1.16), 'to*']]) G(a, b, 0.5, bn === 'to*' ? 0.39 : 0.46, bn, { slab: Y(0, 0.24), k: 0.09 });
for (const y of [1.35, 2.7]) G(V(1.0, y + 0.4, -0.06), V(1.0, y - 0.4, -0.1), y > 2 ? 0.74 : 0.63, y > 2 ? 0.68 : 0.59, 'sh*', { slab: Y(y - 0.11, y + 0.11), m: 1 });
G(V(0.99, 5.15, 0.32), V(0.99, 4.75, 0.34), 0.48, 0.42, 'sh*', { m: 1, k: 0.05 });
const X = (a, b) => ({ n: [1, 0, 0], a, b });
for (const [s, a, b] of [[1, 5.15, 6.62], [-1, -6.62, -5.15]]) {
  const e = V(s * 4.9, 13.95, -0.12), f = V(s * 6.9, 13.95, -0.05), bn = s > 0 ? 'foL' : 'foR';
  G(e, f, 0.53, 0.34, bn, { slab: X(a, b), sym: false });
  for (const q of [0.12, 0.5, 0.88]) { const x = mix(s > 0 ? a : b, s > 0 ? b : a, q); G(e, f, 0.575, 0.385, bn, { slab: X(x - 0.075, x + 0.075), sym: false, m: 1 }); }
}
K.forEach((p, i) => { c('gear', p, add(p, V(FL[i][0] * 0.62, 0, 0)), 0.13, 0.122, `f${i}a*`, { k: 0.02, slab: { n: [1, 0, 0], a: -99, b: 99 } }); });
{ const n = L.gear.length; palm('gear', 0.03); for (let i = n; i < L.gear.length; i++) L.gear[i].k = 0.08; }
c('gear', TH[1], mix3(TH[1], TH[2], 0.6), 0.142, 0.138, 'tb*', { k: 0.03 });
const vs = [1.32, 1, 1.02];
G(V(0, 13.0, -0.06), V(0, 12.2, 0), 1.17, 1.13, 'chest', { s: vs, slab: Y(11.5, 13.55) }); G(V(0, 12.2, 0), V(0, 11.0, 0), 1.13, 1.0, 'spine', { s: vs, slab: Y(10.7, 12.8) });
G(V(0, 11.4, 0), V(0, 9.6, 0), 1.07, 1.12, 'hips', { s: vs, slab: Y(10.12, 10.58), m: 1 });
const dg = (q, w) => { const n = [0.68, 0.733, 0]; return { n, a: q - w, b: q + w }; };           // 가슴을 가로지르는 끈
G(V(0, 13.1, -0.06), V(0, 11.0, 0), 1.27, 1.11, 'chest', { s: vs, slab: dg(9.0, 0.2), m: 1 });
for (const [r, y0, y1, x] of [[0.86, 13.95, 14.95, 1.75], [0.92, 13.62, 14.15, 1.95], [0.98, 13.25, 13.8, 2.12]]) // 왼쪽 어깨 보호대
  G(V(x, 13.85, -0.1), V(x + 0.12, 13.85, -0.1), r, r, 'arL', { sym: false, s: [0.86, 1, 1.02], slab: { n: [0.26, 0.966, 0], a: y0 * 0.966 + x * 0.26 - 0.15, b: y1 * 0.966 + x * 0.26 }, k: 0.02, m: y0 > 13.9 ? 1 : 0.35 });
G(V(1.62, 10.05, 0.55), V(1.6, 9.65, 0.55), 0.36, 0.38, 'hips', { sym: false, s: [0.75, 1, 1], m: 0.4, k: 0.06 }); G(V(1.62, 10.12, 0.55), V(1.62, 10.05, 0.55), 0.41, 0.41, 'hips', { sym: false, s: [0.8, 0.8, 1.02], m: 1 });
/* 스카프: 목을 두 번 감고 입을 가린다 */
const ring = (y, r, th, tilt, n = 14) => { for (let i = 0; i < n; i++) { const p = a => V(Math.sin(a) * r * 1.06, y + Math.cos(a) * tilt + 0.05 * Math.sin(a * 3 + y), Math.cos(a) * r - 0.02), q = i / n * 6.2832, w = (i + 1) / n * 6.2832, t = j => th * (1 + 0.12 * Math.sin(j * 2.3 + y)); c('scarf', p(q), p(w), t(i), t((i + 1) % n), y > 14.7 ? 'neck' : 'chest', { sym: false, k: 0.07 }); } };
ring(14.45, 0.93, 0.36, -0.16); ring(14.95, 0.8, 0.31, -0.02);
c('scarf', V(0, 15.72, 0.34), V(0, 15.3, 0.4), 0.7, 0.62, 'head', { s: [1.02, 1, 1], k: 0.1, slab: { n: [0, 0.94, -0.34], a: 12, b: 14.47 } });
c('scarf', V(0, 15.72, 0.93), V(0, 15.45, 0.86), 0.17, 0.2, 'head', { k: 0.16, slab: { n: [0, 0.94, -0.34], a: 12, b: 14.47 } });
/* 후드 */
c('hood', V(0, 16.32, -0.28), V(0, 15.6, -0.28), 1.22, 1.18, 'head', { s: [0.96, 1.06, 1.02], k: 0.25 });
c('hood', V(0, 16.7, -0.85), V(0, 16.2, -1.85), 0.66, 0.16, 'head', { k: 0.5 });
c('hood', V(0, 15.2, -0.42), V(0, 14.35, -0.25), 1.16, 1.16, 'neck', { s: [1.12, 1, 0.98], k: 0.35 });
c('hood', V(0, 14.2, -0.2), V(0, 13.95, -0.15), 1.12, 1.1, 'chest', { s: [1.55, 0.72, 1.08], k: 0.3 });
const hc = (a, b, ra, rb, o) => cone(L.hoodCut, a, b, ra, rb, 'head', { k: 0.06, ...o });
hc(V(0, 16.28, -0.22), V(0, 15.5, -0.22), 1.03, 1.0, { s: [0.96, 1.06, 1.02] }); hc(V(0, 14.85, -0.35), V(0, 13.6, -0.2), 0.9, 1.0, { s: [1.08, 1, 0.98] });
hc(V(0, 16.02, 0.1), V(0, 15.98, 2.6), 0.86, 1.0, { s: [0.96, 1.12, 1] }); hc(V(0, 15.1, 0.5), V(0, 14.7, 2.6), 0.85, 1.0, {});
hc(V(0, 13.2, -0.2), V(0, 12.2, -0.2), 1.02, 1.1, { s: [1.65, 1, 1.12] });

/* ---------- 천 주름 ---------- */
const n3 = (x, y, z) => Math.sin(x * 1.7 + Math.sin(y * 1.3 + z)) * Math.sin(y * 1.9 + Math.sin(z * 1.5 + x * 0.7)) * Math.sin(z * 1.6 + Math.sin(x * 1.1 + y));
const fold = {
  // 겉옷에 덮이는 곳은 안으로 눌러서 비집고 나오지 않게 한다
  shirt: (x, y, z) => { const a = Math.abs(x), arm = sm(1.9, 2.6, a), under = 0.17 * sm(2.05, 1.5, a) * sm(10.0, 10.3, y) * sm(13.75, 13.3, y) + 0.09 * sm(5.05, 5.3, a), el = Math.exp(-(((a - 4.35) / 0.75) ** 2)); return under + arm * (0.012 + 0.035 * el) * Math.sin(a * 9 + y * 3.5 + Math.sin(z * 4 + y * 2) * 2.2) + arm * 0.045 * n3(x * 2.2, y * 2, z * 2) + (1 - arm) * 0.05 * sm(9.9, 9.5, y) * n3(x * 1.6, y * 1.3, z * 1.6) + (y < 9.8 && a < 2.4 ? 0.06 * Math.sin(Math.atan2(z, x) * 11 + y) * sm(9.9, 8.2, y) : 0); },
  pants: (x, y, z) => { const k = Math.exp(-(((y - 5.0) / 0.9) ** 2)), t = sm(4.6, 3.9, y); return 0.08 * sm(4.05, 3.7, y) + 0.27 * sm(7.95, 8.6, y) + (0.008 + 0.028 * k + 0.045 * t) * Math.sin(y * 8.5 + Math.sin(x * 3 + z * 2.4) * 2.4) + 0.07 * n3(x * 2, y, z * 2); },
  scarf: (x, y, z) => 0.03 * Math.sin(y * 20 + Math.sin(Math.atan2(x, z) * 3) * 3.2 + z * 3) + 0.03 * n3(x * 3, y * 3, z * 3),
  hood: (x, y, z) => 0.028 * n3(x * 1.8 + 1, y * 1.5, z * 1.5) + 0.02 * Math.sin(y * 6 + Math.abs(x) * 5 - z * 4) * sm(15.6, 14.6, y),
};

/* ---------- 머리카락 ---------- */
function hair() {
  const o = new Builder(); let s = 5; const R = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < 34; i++) {
    const t = i / 33 * 2 - 1, x = t * 0.74, side = Math.abs(t), up = 16.98 - side * 0.3, len = 0.62 + side * 0.75 + R() * 0.3, sweep = 0.2 + R() * 0.16, z = 0.55 - side * 0.35 + R() * 0.08;
    const p = [V(x * 0.75, up, z - 0.25), V(x * 0.95 + sweep * 0.2, up - 0.16, z + 0.22), V(x * 1.02 + sweep * 0.7, up - len * 0.55, z + 0.42 - side * 0.12), V(x * 1.0 + sweep * (side > 0.7 ? 0.5 : 1.15), up - len, z + 0.4 - side * 0.12)];
    horn(o, p, 0.1 + R() * 0.045, rigid('head'), R(), { seg: 14, rad: 7, flat: [1, 1, 0.42], shape: q => Math.pow(Math.sin(Math.min(1, 0.25 + q * 0.75) * Math.PI), 0.7) + 0.02 });
  }
  for (const k of [1, -1]) for (let i = 0; i < 7; i++) { // 눈썹
    const t = i / 6, a = V(k * mix(0.13, 0.47, t), 16.245 + 0.05 * Math.sin(t * 2.6), mix(0.885, 0.7, t * t));
    horn(o, [a, add(a, V(k * 0.05, 0.025, 0)), add(a, V(k * 0.12, 0.018, -0.03))], 0.03 * (1 - t * 0.35), rigid('head'), 0.1, { seg: 4, rad: 5, flat: [1, 1, 0.6] });
  }
  return o.geo();
}

const rest = () => new Promise(r => setTimeout(r));
export async function makeBody(q, tick) {
  const all = [...L.shirt, ...L.pants, ...L.gear, ...L.scarf, ...L.hood], r = q, out = {};
  const both = (l, cut, lo, hi, res, o) => { const g = mesh(l, cut, lo, hi, res, o); g.append(mesh(l, cut, V(-hi[0], lo[1], lo[2]), V(-lo[0], hi[1], hi[2]), res, o)); return g.geo(); };
  const jobs = [
    ['skin', () => { const g = mesh(L.face, L.faceCut, V(-1.1, 14.6, -1.3), V(1.1, 17.3, 1.3), 0.03 * r, { solid: L.hood.concat(L.scarf), paint: (x, y, z) => { const a = Math.abs(x), d = Math.hypot((a - 0.32) / 1.45, (y - 15.98) / 0.8); return [sm(0.155, 0.1, d) * sm(0.6, 0.75, z), sm(0.4, 0.1, Math.hypot(a - 0.42, y - 15.72)), 0]; } });
      for (const s of [1, -1]) g.append(mesh(L.hand, null, V(s > 0 ? 7.2 : -9, 13.4, -0.6), V(s > 0 ? 9 : -7.2, 14.4, 1.2), 0.032 * r, { solid: L.hand })); return g.geo(); }],
    ['shirt', () => mesh(L.shirt, null, V(-5.9, 7.7, -1.7), V(5.9, 14.95, 1.7), 0.075 * r, { disp: fold.shirt, solid: all }).geo()],
    ['pants', () => both(L.pants, null, V(-0.15, 2.4, -1.2), V(2.0, 10, 1.2), 0.07 * r, { disp: fold.pants, solid: all })],
    ['gear', () => { const g = mesh(L.gear, null, V(-2, 9.0, -1.6), V(3.4, 15.2, 1.6), 0.048 * r, { solid: all });
      for (const s of [1, -1]) { g.append(mesh(L.gear, null, V(s > 0 ? 0.0 : -2.05, -0.1, -1), V(s > 0 ? 2.05 : 0.0, 5.8, 1.7), 0.062 * r, { solid: all })); g.append(mesh(L.gear, null, V(s > 0 ? 4.9 : -8.3, 13.2, -0.8), V(s > 0 ? 8.3 : -4.9, 14.7, 1.0), 0.034 * r, { solid: all })); } return g.geo(); }],
    ['scarf', () => mesh(L.scarf, null, V(-1.6, 13.8, -1.5), V(1.6, 16.1, 1.6), 0.045 * r, { disp: fold.scarf, solid: all }).geo()],
    ['hood', () => mesh(L.hood, L.hoodCut, V(-2.1, 13.0, -2.1), V(2.1, 17.9, 1.5), 0.06 * r, { disp: fold.hood, solid: L.hood.concat(L.gear) }).geo()],
    ['hair', hair],
  ];
  for (let i = 0; i < jobs.length; i++) { out[jobs[i][0]] = jobs[i][1](); tick((i + 1) / jobs.length); await rest(); }
  return out;
}
export { EYE };
