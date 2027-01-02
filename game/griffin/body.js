// 그리핀: 독수리 머리와 앞발, 날개에 사자 몸. 길이 단위 10cm, 앞이 +Z, 왼쪽이 +X.
import { V, mix, mix3, add, sm, bone, rigid, cone, field, weights, mesh, Builder, horn, makeSkeleton } from './clay.js';
export { makeSkeleton };

/* ---------- 뼈대 ---------- */
export const POLL = V(0, 20.1, 7.2); const D = [0, -0.16, 0.987], U = [0, 0.987, 0.16];
export const hp = (x, a, u) => V(x, POLL[1] + D[1] * a + U[1] * u, POLL[2] + D[2] * a + U[2] * u); // 머리 좌표: 옆, 부리 쪽, 위
const N = [V(0, 14.3, 4.0), V(0, 16.4, 5.5), V(0, 18.3, 6.5), POLL];
export const J = {
  root: V(0, 13, 0.6), croup: V(0, 13.2, -2.4), jaw: hp(0, 1.35, -0.5),
  F: [V(1.15, 12.4, 3.4), V(1.3, 9.2, 2.9), V(1.2, 5.6, 3.7), V(1.2, 0.8, 3.75)],
  H: [V(1.0, 12.9, -3.6), V(1.35, 9.4, -2.5), V(1.15, 4.9, -5.0), V(1.15, 0.95, -4.5), V(1.15, 0.6, -3.6)],
};
const TAIL = [V(0, 14.1, -5.6), V(0, 13.5, -7.0), V(0, 12.0, -8.2), V(0, 10.2, -8.9), V(0, 8.4, -9.4), V(0, 6.8, -10.2), V(0, 5.8, -11.4)];
export const TOE = [-0.5, 0, 0.5, Math.PI]; // 발가락 방향: 앞 셋, 뒤 하나
bone('root', null, J.root); bone('croup', 'root', J.croup);
for (let i = 0; i < 3; i++) bone('neck' + i, i ? 'neck' + (i - 1) : 'root', N[i]);
bone('head', 'neck2', POLL); bone('jaw', 'head', J.jaw); bone('crest', 'head', hp(0, 0.1, 0.9));
for (let i = 0; i < 6; i++) bone('tail' + i, i ? 'tail' + (i - 1) : 'croup', TAIL[i]);
const toeAt = (t, r, y) => V(J.F[3][0] + Math.sin(TOE[t]) * r, y, J.F[3][2] + Math.cos(TOE[t]) * r), tl = t => (t === 3 ? 0.8 : t === 1 ? 1.12 : 1);
for (const [S, k] of [['L', 1], ['R', -1]]) {
  const m = p => V(p[0] * k, p[1], p[2]);
  for (const q of ['F', 'H']) J[q].forEach((p, i) => bone(`${q}${i}${S}`, i ? `${q}${i - 1}${S}` : q === 'F' ? 'root' : 'croup', m(p)));
  for (let t = 0; t < 4; t++) { bone(`t${t}a${S}`, 'F3' + S, m(toeAt(t, 0.3, 0.5))); bone(`t${t}b${S}`, `t${t}a${S}`, m(toeAt(t, 0.3 + 0.95 * tl(t), 0.42))); }
}
/* 날개: 활짝 편 모습이 기준. 깃 하나마다 뼈가 하나씩 있어서 부채처럼 접힌다 */
export const W = { S: V(1.6, 14.9, 2.6), len: [6.2, 7.0, 5.4], open: [-0.29, 0.48, -0.26], fold: [-1.4, 1.38, -1.42], n: 26, f: [] };
{
  const P = [W.S]; W.open.forEach((a, i) => P.push(add(P[i], V(Math.cos(a) * W.len[i], 0, Math.sin(a) * W.len[i])))); W.P = P;
  for (let i = 0; i < W.n; i++) {
    let seg, t, phi, len, w, fphi;
    if (i < 5) { t = 0.25 + i / 5 * 0.75; seg = 0; phi = mix(-0.22, 0.0, i / 5); len = mix(4.6, 6.4, i / 5); w = 0.85; fphi = -0.1; }
    else if (i < 16) { const q = (i - 5) / 11; t = q; seg = 1; phi = mix(0.02, 0.3, q); len = mix(6.8, 8.2, q); w = 0.82; fphi = mix(-0.09, -0.04, q); }
    else { const q = (i - 16) / 9; t = 0.04 + q * 0.96; seg = 2; phi = mix(0.36, 1.32, Math.pow(q, 1.15)); len = mix(9, 12.4, Math.sin(Math.min(1, q * 1.25) * 1.5708)) * (q > 0.8 ? 1 - (q - 0.8) * 0.7 : 1); w = mix(0.82, 0.62, q); fphi = mix(-0.03, 0.0, q); }
    W.f.push({ seg, t, phi, fphi, len, w, b: mix3(P[seg], P[seg + 1], t) });
  }
  for (const [S, k] of [['L', 1], ['R', -1]]) { for (let i = 0; i < 3; i++) bone(`w${i}${S}`, 'root', V(P[i][0] * k, P[i][1], P[i][2])); W.f.forEach((f, i) => bone(`q${i}${S}`, 'root', V(f.b[0] * k, f.b[1], f.b[2]))); }
}

/* ---------- 몸 덩어리 ---------- */
export const B = []; const CUT = [], c = (a, b, ra, rb, bn, o) => cone(B, a, b, ra, rb, bn, o);
const bs = [0.82, 1, 1];
c(V(0, 12.6, 3.1), V(0, 12.7, 0), 2.85, 2.45, 'root', { s: bs, k: 0.6 }); c(V(0, 12.7, 0), V(0, 13.2, -3.0), 2.4, 2.05, 'croup', { s: [0.8, 1, 1], k: 0.6 });
c(V(0, 12.5, 3.9), V(0, 13.9, 4.5), 2.5, 2.3, 'root', { s: [0.86, 1, 1], k: 0.6 }); c(V(0, 14.5, 2.4), V(0, 14.4, -0.8), 0.85, 0.7, 'root', { k: 0.7 }); c(V(0, 14.4, -0.8), V(0, 14.5, -3.6), 0.7, 0.8, 'croup', { k: 0.7 });
c(V(0.72, 13.4, -3.3), V(0.68, 13.0, -4.7), 1.75, 1.4, 'croup', { k: 0.5 });
c(V(1.0, 13.2, 3.0), V(1.18, 11.2, 3.2), 1.55, 1.4, 'F0*', { k: 0.5 }); c(V(1.05, 14.6, 2.7), V(1.5, 14.7, 2.5), 0.95, 0.75, 'root', { k: 0.5 });
const nr = [2.4, 1.95, 1.55, 1.25];
for (let i = 0; i < 3; i++) c(N[i], N[i + 1], nr[i], nr[i + 1], 'neck' + i, { prev: i ? 'neck' + (i - 1) : 'root', next: i < 2 ? 'neck' + (i + 1) : 'head', k: 0.5, s: [0.86, 1, 1] });
// 탈 때 얹는 안장
const barrel = B.slice(0, 6), box = (v, a, b) => Math.max(a - v, v - b), r2 = (a, b, r) => Math.hypot(Math.max(a + r, 0), Math.max(b + r, 0)) - r + Math.min(Math.max(a + r, b + r), 0);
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
const wraps = {
  blanket: { list: barrel, pad: 0.35, fn: (d, x, y, z) => r2(d - 0.24, r2(box(z, -2.3, 2.1), 10.4 - y, 0.7), 0.1), lo: V(-3.4, 10, -2.6), hi: V(3.4, 16.4, 2.5) },
  tack: { list: barrel, pad: 0.55, lo: V(-3.6, 8.4, -1.4), hi: V(3.6, 16.4, 2.4), fn: (d, x, y, z) => { const flap = r2(d - 0.4, r2(box(z - 0.05 * (13 - y), -0.9, 1.5), 11 - y, 0.8), 0.12), skirt = r2(d - 0.54, r2(box(z, -1.1, 1.7), 13.4 - y, 0.5), 0.13), girth = r2(d - 0.32, box(z, 0.5, 1.2), 0.09); return Math.min(flap, skirt, girth); } },
};
// 머리와 부리
const h = (a, b, ra, rb, o, bn = 'head') => c(hp(...a), hp(...b), ra, rb, bn, { k: 0.14, ...o });
h([0, 0.35, 0.05], [0, 1.45, 0.0], 1.12, 0.96, { s: [0.88, 0.95, 1], k: 0.4 }); h([0.36, 1.35, -0.4], [0.28, 2.0, -0.35], 0.58, 0.42, { k: 0.25 });
h([0.5, 0.95, 0.52], [0.46, 2.12, 0.4], 0.26, 0.15, { k: 0.16 });                                  // 매서운 눈썹뼈
h([0, 1.9, 0.0], [0, 2.75, 0.06], 0.66, 0.56, { s: [0.76, 1, 1], k: 0.22 }); h([0, 2.75, 0.06], [0, 3.45, -0.14], 0.56, 0.43, { s: [0.68, 1, 1], k: 0.12 });
h([0, 3.45, -0.14], [0, 3.92, -0.62], 0.43, 0.25, { s: [0.66, 1, 1], k: 0.12 }); h([0, 3.92, -0.62], [0, 3.98, -1.28], 0.25, 0.045, { s: [0.7, 1, 1], k: 0.1 });
h([0, 1.5, -0.68], [0, 2.7, -0.68], 0.42, 0.3, { s: [0.95, 0.85, 1], k: 0.12 }, 'jaw'); h([0, 2.7, -0.68], [0, 3.42, -0.7], 0.3, 0.12, { s: [0.95, 0.85, 1], k: 0.1 }, 'jaw');
cone(CUT, hp(0, 2.1, -0.42), hp(0, 3.3, -0.46), 0.75, 0.5, 'head', { s: [1, 0.035, 1], k: 0.015 });
export const EYE = hp(0.62, 1.66, 0.14);
cone(CUT, hp(0.98, 1.6, 0.12), hp(0.96, 1.78, 0.12), 0.2, 0.2, 'head', { k: 0.07 }); cone(CUT, hp(0.5, 2.52, 0.2), hp(0.46, 2.66, 0.16), 0.1, 0.07, 'head', { k: 0.05 });
// 앞다리: 허벅지는 깃털, 아래는 비늘 덮인 독수리 다리
const f = J.F, g = J.H, leg = (a, b, ra, rb, bn, k = 0.25, o = {}) => c(a, b, ra, rb, bn, { k, ...o });
leg(V(1.15, 11.8, 3.4), f[1], 1.4, 1.22, 'F0*', 0.4); leg(f[1], V(1.2, 6.1, 3.62), 1.22, 0.74, 'F1*', 0.35); leg(V(1.2, 6.1, 3.62), V(1.2, 5.2, 3.66), 0.74, 0.6, 'F1*', 0.12);
leg(f[2], V(1.2, 1.2, 3.75), 0.47, 0.42, 'F2*', 0.12); leg(f[3], f[3], 0.54, 0.54, 'F3*', 0.15);
for (let t = 0; t < 4; t++) { const a = toeAt(t, 0.3, 0.5), b = toeAt(t, 0.3 + 0.95 * tl(t), 0.42), e = toeAt(t, 0.3 + 1.75 * tl(t), 0.34); leg(a, b, 0.32, 0.27, `t${t}a*`, 0.08); leg(b, b, 0.31, 0.31, `t${t}b*`, 0.05); leg(b, e, 0.26, 0.23, `t${t}b*`, 0.06); }
// 뒷다리: 사자
leg(V(0.95, 12.8, -3.6), V(1.28, 9.9, -2.8), 2.0, 1.5, 'H0*', 0.5); leg(V(0.95, 12.2, -4.7), V(1.15, 9.0, -3.9), 1.0, 0.6, 'H0*', 0.4);
leg(g[1], V(1.18, 5.6, -4.65), 1.18, 0.62, 'H1*', 0.35); leg(V(1.18, 7.6, -4.3), V(1.15, 5.2, -5.35), 0.35, 0.22, 'H1*', 0.25); leg(V(1.15, 5.3, -5.2), V(1.15, 4.6, -5.0), 0.42, 0.46, 'H2*', 0.25);
leg(g[2], V(1.15, 1.3, -4.6), 0.6, 0.56, 'H2*', 0.25); leg(V(1.15, 0.85, -4.6), V(1.15, 0.72, -3.8), 0.72, 0.74, 'H3*', 0.2);
for (const x of [-0.45, -0.16, 0.16, 0.45]) leg(V(1.15 + x * 0.85, 0.55, -3.7), V(1.15 + x * 1.12, 0.36, -3.02 + (Math.abs(x) < 0.3 ? 0.14 : 0)), 0.42, 0.34, 'H4*', 0.06);
// 꼬리
for (let i = 0; i < 6; i++) c(TAIL[i], TAIL[i + 1], mix(0.5, 0.2, Math.min(1, i / 3)), mix(0.5, 0.2, Math.min(1, (i + 1) / 3)), 'tail' + i, { k: 0.15, prev: i ? 'tail' + (i - 1) : 'croup', next: i < 5 ? 'tail' + (i + 1) : undefined });
// 날개 팔
const ARM = []; for (let i = 0; i < 3; i++) cone(ARM, W.P[i], W.P[i + 1], [0.85, 0.62, 0.45][i], [0.6, 0.48, 0.14][i], `w${i}*`, { s: [1, 0.62, 1], k: 0.2, prev: i ? `w${i - 1}*` : undefined, next: i < 2 ? `w${i + 1}*` : undefined });

/* ---------- 색칠: 비늘, 뿔 같은 곳, 깃털 밑, 입 안 ---------- */
const headCo = (y, z) => { const p = y - POLL[1], q = z - POLL[2]; return [p * D[1] + q * D[2], p * U[1] + q * U[2]]; };
const plume = (x, y, z) => { if (y > 15.2 && z > 3) return 1; const e = 0.9 + 0.5 * Math.sin(y * 1.9 + Math.abs(x)) + 0.12 * (13 - y); return sm(e - 0.35, e + 0.35, z) * sm(5.15, 5.4, y); };
function paint(x, y, z) {
  const [a, u] = headCo(y, z), ax = Math.abs(x), hd = y > 17.5 && z > 8.2;
  if (hd && a > 1.9) { if (Math.abs(u + 0.43) < 0.1 && ax < 0.36 && a < 3.2) return [0, 0, 2]; const cere = sm(2.1, 2.2, a + 0.08 * Math.sin(u * 5)), k = sm(2.62, 2.74, a - 0.1 * u) * (u > -0.46 ? 1 : 1); return [cere * (1 - k), k, 1 - cere]; }
  if (z > 1.5 && y < 6) return [sm(5.5, 5.2, y + 0.15 * Math.sin(z * 7 + x * 5)), 0, plume(x, y, z)];
  return [0, hd ? sm(0.42, 0.34, Math.hypot(a - 1.7, u - 0.12)) * (ax > 0.4) * 0.9 : 0, plume(x, y, z)];
}

/* ---------- 깃털 ---------- */
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s], nor = a => mul(a, 1 / (Math.hypot(...a) || 1)), cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
class Plumage extends Builder {
  constructor() { super(); this.c = []; }
  // p 뿌리, d 방향, n 겉면, l 길이, w 너비
  add(p, d, n, l, w, bw, col, { kind = 0, seg = 4, curl = 0, sweep = 0, R = 0.5, camber = 0.22, tip = 0.5 } = {}) {
    const s = cr(n, d), b = this.p.length / 3;
    for (let i = 0; i <= seg; i++) {
      const t = i / seg, q = Math.min(1, t / 0.22), e = Math.max(0, (t - tip) / (1 - tip)), hw = w * (0.3 + 0.7 * q * (2 - q)) * Math.sqrt(Math.max(0, 1 - e * e * 0.985)), m = add(add(p, mul(d, l * t)), add(mul(n, curl * l * t * t), mul(s, sweep * l * t * t)));
      for (let j = -1; j <= 1; j++) this.vert(add(m, add(mul(s, j * hw), mul(n, -camber * hw * j * j))), nor(add(add(n, mul(s, j * 0.45)), mul(d, -2 * curl * t))), bw, [t, j * 0.5 + 0.5, kind, R]), this.c.push(...col);
      if (i < seg) for (let j = 0; j < 2; j++) { const a = b + i * 3 + j; this.idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); }
    }
  }
  done() { const g = this.geo(); g.attributes.restN.array.set(this.c); return g; } // 깃털은 restN 자리에 색을 담는다
}
const rand = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const CREAM = V(0.8, 0.7, 0.54), GOLD = V(0.36, 0.18, 0.052), BROWN = V(0.15, 0.072, 0.027), DARK = V(0.06, 0.04, 0.03);

function bodyFeathers(G, q) { // 몸 겉면에 기와처럼 겹쳐 심는다
  const o = new Plumage(), R = rand(41), n = G.p.length / 3, order = Array.from({ length: n }, (_, i) => i), cell = new Map(); for (let i = n - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  for (const i of order) {
    const p = [G.p[i * 3], G.p[i * 3 + 1], G.p[i * 3 + 2]], [x, y, z] = p; if (plume(x, y, z) < 0.45) continue;
    const [a, u] = headCo(y, z), hd = y > 17.5 && z > 6.4; if (hd && (a > 2.1 || (Math.hypot(a - 1.75, u - 0.1) < 0.36 && Math.abs(x) > 0.35))) continue;
    const l = hd ? mix(0.95, 0.4, sm(0, 1.8, a)) : y > 16 ? 1.25 : y > 9.5 ? 1.5 : 1.05, sp = l * 0.3 * (q ? 1.3 : 1), k = [x, y, z].map(v => Math.floor(v / 0.45)); let ok = true;
    for (let e = -1; ok && e < 2; e++) for (let f = -1; ok && f < 2; f++) for (let h = -1; ok && h < 2; h++) for (const v of cell.get(`${k[0] + e},${k[1] + f},${k[2] + h}`) ?? []) if (Math.hypot(v[0] - x, v[1] - y, v[2] - z) < sp) { ok = false; break; }
    if (!ok) continue; const key = k.join(); cell.has(key) ? cell.get(key).push(p) : cell.set(key, [p]);
    const nn = [G.n[i * 3], G.n[i * 3 + 1], G.n[i * 3 + 2]], hf = sm(17.6, 19.2, y + (a > 0 ? 1 : 0)), ne = sm(13.5, 16, y), fl = mix3(mix3(y < 11 ? V(0, -1, -0.12) : V(0, -0.55, -1), V(0, -1, -0.5), ne), V(x * 0.3, -0.22, -1), hf);
    let d = add(fl, mul(nn, -dot(fl, nn))); if (Math.hypot(...d) < 0.12) continue; d = nor(add(nor(d), mul(cr(nn, nor(d)), (R() - 0.5) * 0.35))); { const e = add(p, mul(d, l)), q = add(p, mul(d, l * 0.5)), near = B.length ? field(B, null, ...e) : 0, md = field(B, null, ...q); d = nor(add(d, mul(nn, Math.max((0.1 + R() * 0.07 - near) / l, (0.09 - md) / l * 2)))); }
    const col = mul(y > 16.6 ? mix3(GOLD, CREAM, sm(16.8, 19, y + (R() - 0.5) * 1.2)) : mix3(BROWN, GOLD, sm(12.2, 16.4, y + (R() - 0.5) * 2)), 0.72 + R() * 0.5), bw = [0, 1, 2, 3].map(e => [G.si[i * 4 + e], G.sw[i * 4 + e]]);
    o.add(add(p, mul(nn, 0.01)), d, nn, l * (0.85 + R() * 0.35), l * 0.31, bw, col, { R: R(), curl: 0, seg: hd ? 3 : 4, tip: 0.35, camber: 0.16 });
  }
  for (let i = 0; i < 46; i++) { const t = R(), x = (R() - 0.5) * 1.3, d = nor(V(x * 0.35, 0.42 - t * 0.25 + R() * 0.12, -1)), p = hp(x * 0.75, 0.55 - t * 1.3, 0.92 - t * 0.45 - x * x * 0.35); o.add(p, d, nor(cr(d, V(1, x * 0.6, 0))), 1.7 + R() * 0.9, 0.2, rigid('crest'), mul(mix3(CREAM, GOLD, R() * 0.7), 0.8 + R() * 0.3), { R: R(), seg: 5, curl: -0.12, tip: 0.3 }); } // 뒤통수의 긴 깃
  return o;
}
function wingFeathers() {
  const o = new Plumage(), R = rand(77);
  for (const [S, k] of [['L', 1], ['R', -1]]) {
    const m = v => V(v[0] * k, v[1], v[2]), put = (i, off, l, w, up, col, opt = {}) => { // off: [바깥쪽, 앞쪽, 위쪽]
      const f = W.f[i], d = V(Math.sin(f.phi), 0, -Math.cos(f.phi)), s = V(Math.cos(f.phi), 0, Math.sin(f.phi)), n = nor(add(V(0, up, 0), mul(s, -0.13 * up))), p = add(add(f.b, mul(s, off[0])), add(mul(d, -off[1]), V(0, off[2], 0))), t = opt.lift ?? 0; const dd = nor(add(d, V(0, t, 0)));
      o.add(m(p), m(dd), m(n), l, w, rigid(`q${i}${S}`), col, { R: R(), ...opt, sweep: (opt.sweep ?? 0) * k * up });
    };
    for (let i = 0; i < W.n; i++) {
      const f = W.f[i], pr = sm(14, 19, i), v = () => 0.8 + R() * 0.4;
      put(i, [0, 0, -0.012 * i], f.len, f.w, 1, mul(mix3(mix3(BROWN, DARK, 0.35), DARK, pr), v()), { kind: 1, seg: 14, curl: -0.03, sweep: 0.05 + 0.05 * pr, tip: 0.72 - 0.2 * pr, camber: 0.12 });
      for (const up of [1, -1]) {
        for (const e of [0, 0.42]) put(i, [e, 0.1, up * 0.16], f.len * 0.5 * (0.94 + R() * 0.1), 0.5, up, mul(up > 0 ? mix3(BROWN, DARK, pr * 0.5) : CREAM, v() * (up > 0 ? 1.1 : 0.7)), { kind: up > 0 ? 2 : 0, seg: 7, curl: -0.03 * up, tip: 0.62 });
        for (const e of [0, 0.28, 0.56]) put(i, [e, 0.25, up * 0.27], f.len * 0.3 * (0.9 + R() * 0.2), 0.42, up, mul(up > 0 ? mix3(BROWN, GOLD, 0.45) : CREAM, v() * (up > 0 ? 1 : 0.8)), { kind: up > 0 ? 2 : 0, seg: 5, curl: -0.05 * up, tip: 0.5 });
      }
      const th = [0.62, 0.48, 0.3][f.seg] * 1.05, wd = [0.72, 0.55, 0.36][f.seg];
      for (let r = 0; r < 5; r++) for (const e of f.seg === 1 ? [0, 1.1, 2.2, -2, -3.4, -4.8] : [0, 1.1, 2.2]) { const g = 0.1 + r * 0.36 + R() * 0.2, y = th * Math.sqrt(Math.max(0, 1 - (g / 1.95) ** 2)) * 0.9 + 0.03; put(i, [e * 0.23 + R() * 0.08, g * wd, y + 0.04], 1.45 - r * 0.14, 0.34, 1, mul(mix3(GOLD, BROWN, 0.62 - r * 0.08 + R() * 0.12), 0.88 + R() * 0.22), { seg: 3, curl: -0.1, lift: 0.05 + r * 0.06, tip: 0.4 }); }
      const ah = mul(V(Math.sin(f.phi), 0, -Math.cos(f.phi)), -1), al = V(Math.cos(f.phi), 0, Math.sin(f.phi)), er = [0.8, 0.6, 0.36][f.seg]; // 날개 앞 가장자리를 감싸는 깃
      for (const q of [0.55, 1.05, 1.55, 2.1]) for (let e = 0; e < 5; e++) { const sn = Math.sin(q), cs = Math.cos(q), n = nor(add(mul(ah, sn), V(0, cs, 0))), d = nor(add(add(mul(ah, -cs), V(0, sn * 0.62, 0)), mul(n, 0.12))), p = add(add(f.b, mul(al, e * 0.17 + R() * 0.08)), add(mul(ah, er * sn), V(0, er * 0.64 * cs + 0.03, 0))); o.add(m(p), m(d), m(n), 0.72, 0.2, rigid(`q${i}${S}`), mul(mix3(GOLD, BROWN, 0.35 + R() * 0.3), v()), { R: R(), seg: 3, tip: 0.35, curl: -0.1 }); }
      for (let e = 0; e < 3; e++) put(i, [e * 0.3, 0.7 * wd, -0.12], 1.1, 0.3, -1, mul(mix3(CREAM, GOLD, 0.35), v() * 0.8), { seg: 3, tip: 0.4 });
    }
  }
  return o;
}

/* ---------- 발톱과 꼬리 끝 털 ---------- */
function claws() {
  const o = new Builder(); for (const [S, k] of [['L', 1], ['R', -1]]) {
    const m = v => V(v[0] * k, v[1], v[2]);
    for (let t = 0; t < 4; t++) { const r = 0.3 + 1.62 * tl(t); horn(o, [toeAt(t, r, 0.4), toeAt(t, r + 0.42, 0.52), toeAt(t, r + 0.8, 0.36), toeAt(t, r + 0.95, 0.04)].map(m), 0.19, rigid(`t${t}b${S}`), 0, { seg: 9, rad: 9 }); }
    for (const x of [-0.45, -0.16, 0.16, 0.45]) { const z = -2.86 + (Math.abs(x) < 0.3 ? 0.14 : 0), X = 1.15 + x * 1.14; horn(o, [V(X, 0.42, z), V(X, 0.42, z + 0.2), V(X, 0.22, z + 0.38)].map(m), 0.1, rigid('H4' + S), 0, { seg: 5, rad: 7 }); }
  } return o.geo();
}
function tuft() {
  const o = new Builder(), R = rand(9), a = TAIL[5], b = TAIL[6], d = nor(sub(b, a));
  for (let i = 0; i < 90; i++) { const q = R(), t = R() * 6.28, r = 0.55 * R(), s = V(Math.cos(t) * r, Math.sin(t) * r * 0.8, Math.sin(t) * r * 0.5), p = mix3(a, b, 0.35 + q * 0.7), l = 1.3 + R() * 0.9, n = o.p.length / 3;
    horn(o, [p, add(add(p, mul(d, l * 0.4)), s), add(add(p, mul(d, l * 0.75)), mul(s, 1.1)), add(add(p, mul(d, l)), mul(s, 0.35))], 0.14, rigid('tail5'), R(), { seg: 7, rad: 5, shape: v => Math.pow(Math.sin(Math.min(1, 0.2 + v * 0.8) * Math.PI), 0.7) + 0.03 }); for (let e = n; e < o.p.length / 3; e++) { o.m[e * 4 + 2] = i / 90; o.m[e * 4 + 3] = o.m[e * 4] ** 2 * 0.5; } }
  return o.geo();
}

const rest = () => new Promise(r => setTimeout(r));
export async function makeGriffin(r, tick) {
  const out = {}, zc = 8.3, o = { paint, solid: B };
  const G = mesh(B, null, V(-3.2, 6.2, -12.2), V(3.2, 22.2, 8.6), 0.1 * r, { ...o, keep: (x, y, z) => z < zc + 0.04 && y > 6.6 - 0.04 }); tick(0.3); await rest();
  G.append(mesh(B, null, V(-3.0, 4.9, -12.2), V(3.0, 6.9, 5.5), 0.075 * r, { ...o, keep: (x, y) => y < 6.6 + 0.04 && y > 5.2 - 0.04 })); G.append(mesh(B, null, V(-3.4, -0.6, -7), V(3.4, 5.5, 6.6), 0.062 * r, { ...o, keep: (x, y) => y < 5.2 + 0.04 })); tick(0.5); await rest();
  G.append(mesh(B, CUT, V(-1.5, 17.3, 7.9), V(1.5, 22.2, 11.9), 0.05 * r, { ...o, keep: (x, y, z) => z > zc - 0.04 })); tick(0.68); await rest();
  const P = bodyFeathers(G, r > 1.2); tick(0.8); await rest(); const w = wingFeathers(); for (const v of w.c) P.c.push(v); P.append(w); out.plume = P.done(); tick(0.9); await rest();
  const A = mesh(ARM, null, V(0.3, 13.6, -1), V(20, 16.2, 6), 0.11 * r, { paint: () => [0, 0, 1] }); A.append(mesh(ARM, null, V(-20, 13.6, -1), V(-0.3, 16.2, 6), 0.11 * r, { paint: () => [0, 0, 1] })); G.append(A);
  out.coat = G.geo(); out.claw = claws(); out.hair = tuft(); await rest();
  { const w = wraps.blanket, e = (x, y, z) => -r2(box(z, -2.3, 2.1), 10.4 - y, 0.7); out.blanket = mesh(w.list, null, w.lo, w.hi, 0.1 * r, { wrap: w.fn, pad: w.pad, solid: B, paint: (x, y, z) => [sm(0.62, 0.5, e(x, y, z)) * sm(0.24, 0.3, e(x, y, z)), 0, 0] }).geo(); }
  { const w = wraps.tack, T = mesh(w.list, null, w.lo, w.hi, 0.1 * r, { wrap: w.fn, pad: w.pad, solid: barrel, paint: () => [0.35, 0, 0] }); T.append(mesh(SEAT, null, V(-2, 13, -1.2), V(2, 16, 3.3), 0.075 * r, { solid: SEAT, paint: (x, y, z) => [y > 14.55 && z > 0 && z < 2 ? 1 : 0.7, 0, 0] })); const g = out.tack = T.geo(); void g; }
  tick(1); return out;
}
