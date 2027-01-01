// 별빛 아기 용: 큰 눈, 여우 귀, 짧은 다리, 돌돌 만 꼬리. 길이 단위 10cm, 앞이 +Z, 왼쪽이 +X. 앉은 모습으로 빚는다.
import { V, mix, mix3, add, sm, bone, cone, weights, mesh, rigid, dist, field, Builder, horn, makeSkeleton } from './clay.js';
export { makeSkeleton };
export const HD = V(0, 7.35, 1.35), EYE = V(1.06, 7.5, 2.72), ER = 0.72, SH = V(1.0, 5.1, -0.95);
const TAIL = [V(0, 1.15, -1.9), V(0.5, 0.85, -3.5), V(2.1, 0.72, -4.25), V(3.75, 0.62, -3.55), V(4.7, 0.58, -1.9), V(4.85, 0.6, -0.1), V(4.35, 0.85, 1.5), V(3.85, 1.35, 2.5)];
bone('root', null, V(0, 0, 0)); bone('chest', 'root', V(0, 3.2, -0.3)); bone('neck', 'chest', V(0, 5.0, 0.5)); bone('head', 'neck', V(0, 6.3, 0.9));
for (let i = 0; i < 7; i++) bone('tail' + i, i ? 'tail' + (i - 1) : 'root', TAIL[i]);
export const WG = { S: SH, E: V(2.15, 7.0, -2.0), T: [V(4.9, 8.3, -2.9), V(5.2, 6.2, -3.1), V(4.1, 4.5, -2.9)], B: V(1.1, 3.5, -2.1) };
for (const [S, k] of [['L', 1], ['R', -1]]) { const m = p => V(p[0] * k, p[1], p[2]); bone('ear' + S, 'head', m(V(1.1, 8.75, 0.85))); bone('tip' + S, 'ear' + S, m(V(2.1, 10.3, 0.35))); bone('w0' + S, 'chest', m(WG.S)); bone('w1' + S, 'w0' + S, m(WG.E)); }

/* ---------- 몸 덩어리 ---------- */
export const B = []; const CUT = [], c = (a, b, ra, rb, bn, o) => cone(B, a, b, ra, rb, bn, o);
c(V(0, 2.1, -0.75), V(0, 4.4, 0.25), 2.2, 1.55, 'root', { k: 0.7, next: 'chest', s: [1, 1, 0.94] }); c(V(0, 4.3, 0.2), V(0, 5.3, 0.6), 1.55, 1.28, 'chest', { k: 0.6, next: 'neck' }); c(V(0, 5.1, 0.55), V(0, 6.5, 1.0), 1.28, 1.25, 'neck', { k: 0.6, next: 'head', prev: 'chest' });
// 머리: 둥글고 넓적하게
c(V(0, 7.45, 1.0), V(0, 7.35, 1.7), 1.95, 1.85, 'head', { s: [1.14, 0.93, 1], k: 0.5 }); c(V(0, 6.85, 2.7), V(0, 6.75, 3.35), 1.16, 0.95, 'head', { s: [1.28, 0.84, 1], k: 0.7 });
c(V(1.05, 6.6, 2.2), V(0.85, 6.5, 2.7), 0.92, 0.85, 'head', { k: 0.55 }); c(V(0, 6.15, 2.4), V(0, 6.2, 3.1), 0.85, 0.72, 'head', { s: [1.3, 0.75, 1], k: 0.4 });
c(V(1.0, 8.35, 2.3), V(1.5, 8.1, 2.0), 0.42, 0.36, 'head', { k: 0.6 }); c(V(0, 7.12, 4.0), V(0, 7.1, 4.05), 0.42, 0.42, 'head', { k: 0.4, s: [1.5, 0.7, 1] }); // 눈두덩, 코
// 눈구멍, 입, 콧구멍
cone(CUT, V(EYE[0] + 0.1, EYE[1], EYE[2] + 0.22), V(EYE[0] + 0.14, EYE[1], EYE[2] + 0.3), 0.7, 0.72, 'head', { k: 0.16 });
const surf = (x, y) => { let z = 5.4; for (let i = 0; i < 300; i++) { const d = field(B, null, x, y, z); if (d < 0.004) break; z -= Math.max(0.004, d * 0.7); } return V(x, y, z - 0.01); };
cone(CUT, V(0.3, 7.2, 4.5), V(0.38, 7.24, 4.3), 0.085, 0.06, 'head', { k: 0.08 });
{ const L = [[0, 6.5], [0.2, 6.4], [0.45, 6.36], [0.75, 6.42], [1.05, 6.56], [1.32, 6.78], [1.5, 7.02]].map(p => surf(...p)); for (let i = 0; i < L.length - 1; i++) cone(CUT, L[i], L[i + 1], 0.062 - i * 0.004, 0.058 - i * 0.004, 'head', { k: 0.1, sym: true }); cone(CUT, L[6], L[6], 0.075, 0.075, 'head', { k: 0.1, sym: true }); }
// 여우 귀
const E0 = V(1.1, 8.75, 0.85), E1 = V(2.1, 10.3, 0.35), E2 = V(2.95, 11.9, -0.25), fl = { s: [1, 1, 0.42], k: 0.25 };
c(E0, V(1.65, 9.6, 0.6), 0.72, 0.92, 'ear*', fl); c(V(1.65, 9.6, 0.6), E1, 0.92, 0.8, 'ear*', { ...fl, next: 'tip*' }); c(E1, E2, 0.8, 0.07, 'tip*', { ...fl, prev: 'ear*' });
cone(CUT, V(1.5, 9.25, 1.12), V(1.72, 9.75, 1.0), 0.5, 0.68, 'ear*', { k: 0.16, s: [1, 1, 0.55] }); cone(CUT, V(1.72, 9.75, 1.0), V(2.16, 10.4, 0.72), 0.68, 0.56, 'ear*', { k: 0.16, s: [1, 1, 0.55] }); cone(CUT, V(2.16, 10.4, 0.72), V(2.75, 11.5, 0.2), 0.56, 0.05, 'tip*', { k: 0.16, s: [1, 1, 0.55] });
// 다리와 발
const toes = (x, z, r, s, bn) => { for (const a of [-0.55, 0, 0.55]) c(V(x + Math.sin(a) * s, 0.36, z + Math.cos(a) * s), V(x + Math.sin(a) * (s + 0.28), 0.32, z + Math.cos(a) * (s + 0.28)), r, r * 0.92, bn, { k: 0.1 }); };
c(V(1.0, 3.9, 0.95), V(1.05, 2.1, 1.75), 0.86, 0.62, 'root', { k: 0.6, prev: 'chest' }); c(V(1.05, 2.1, 1.75), V(1.05, 0.6, 1.95), 0.62, 0.6, 'root', { k: 0.3 }); c(V(1.05, 0.5, 1.95), V(1.05, 0.42, 2.3), 0.62, 0.6, 'root', { k: 0.3 }); toes(1.05, 2.1, 0.33, 0.62, 'root');
c(V(1.6, 1.75, -0.75), V(1.75, 1.45, 0.05), 1.5, 1.28, 'root', { k: 0.45, s: [0.78, 1, 1] }); c(V(1.95, 0.55, 0.3), V(2.1, 0.45, 1.25), 0.62, 0.62, 'root', { k: 0.35 }); toes(2.12, 1.1, 0.34, 0.6, 'root');
// 꼬리와 등의 둥근 돌기
const tr = [1.35, 0.98, 0.78, 0.62, 0.5, 0.4, 0.32, 0.2]; for (let i = 0; i < 7; i++) c(TAIL[i], TAIL[i + 1], tr[i], tr[i + 1], 'tail' + i, { sym: false, k: i ? 0.2 : 0.7, next: i < 6 ? 'tail' + (i + 1) : undefined, prev: i ? 'tail' + (i - 1) : 'root' });
for (const [y, z, r, bn] of [[9.28, 1.5, 0.3, 'head'], [9.1, 0.45, 0.36, 'head'], [8.35, -0.5, 0.38, 'head'], [7.0, -0.75, 0.36, 'neck'], [5.75, -0.95, 0.38, 'chest'], [4.5, -1.5, 0.42, 'chest'], [3.3, -2.45, 0.42, 'root'], [2.1, -2.95, 0.38, 'root']]) c(V(0, y, z), V(0, y + r * 0.7, z - r * 1.1), r, r * 0.35, bn, { k: 0.22 });
for (let i = 1; i < 6; i++) { const p = mix3(TAIL[i], TAIL[i + 1], 0.35), r = tr[i]; c(add(p, V(0, r * 0.85, 0)), add(p, V(0, r * 0.85 + 0.3, -0.12)), 0.24 - i * 0.018, 0.08, 'tail' + i, { sym: false, k: 0.18 }); }

/* ---------- 색: y 밝은 배, z 분홍(귀 안, 볼), w 발톱 ---------- */
function paint(x, y, z, n) {
  const ax = Math.abs(x), head = y > 5.9 && z > -0.9, ear = y > 8.9 && ax > 0.75; let belly = 0, pink = 0, claw = 0;
  if (ear) { let d = 9; for (const q of CUT) if (/ear|tip/.test(q.bone)) d = Math.min(d, dist(q, ax, y, z)); pink = sm(0.16, 0.03, d); }
  else if (head) { belly = sm(6.75, 6.3, y + 0.1 * ax) * sm(1.0, 2.0, z); pink = 0.75 * sm(0.55, 0.15, Math.hypot(ax - 1.72, y - 6.72, (z - 2.75) * 0.8)); }
  else if (y < 6.2) { belly = sm(0.15, 0.6, n[2] - ax * 0.17) * sm(0.35, 0.95, z + y * 0.08) * sm(1.35, 0.95, ax) * sm(0.5, 1.3, y); if (x > 2.6 || z < -2.2) belly = 0; }
  if (y < 0.62) { for (const [fx, fz, s] of [[1.05, 2.1, 0.62], [2.12, 1.1, 0.6]]) for (const a of [-0.55, 0, 0.55]) claw = Math.max(claw, sm(0.24, 0.16, Math.hypot(ax - fx - Math.sin(a) * (s + 0.62), (y - 0.34) * 0.9, z - fz - Math.cos(a) * (s + 0.6)))); }
  return [belly, pink, claw];
}

/* ---------- 작은 뿔, 꼬리 끝의 별잎 ---------- */
function horns() { const o = new Builder(), w = rigid('head'); for (const k of [1, -1]) horn(o, [V(0.62 * k, 8.85, 1.5), V(0.78 * k, 9.5, 1.35), V(0.86 * k, 10.05, 0.95), V(0.8 * k, 10.35, 0.4)], 0.29, w, 0, { seg: 26, rad: 14, ring: 42 }); return o.geo(); }
function star() { // 꼬리 끝에서 펼쳐지는 다섯 갈래 잎
  const o = new Builder(), w = rigid('tail6'), P = TAIL[7], f = [0.05, 0.55, 0.83]; const up = V(-0.3, 0.84, 0.46), sd = V(0.83, -0.02, 0.55); void f; for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.66, d = [0, 1, 2].map(k => up[k] * Math.cos(a) + sd[k] * Math.sin(a)), s = [0, 1, 2].map(k => -up[k] * Math.sin(a) + sd[k] * Math.cos(a)), nn = V(d[1] * s[2] - d[2] * s[1], d[2] * s[0] - d[0] * s[2], d[0] * s[1] - d[1] * s[0]), L = 1.75 - Math.abs(i - 2) * 0.22, N = 10, b = o.p.length / 3; for (let j = 0; j <= N; j++) { const t = j / N, W = 0.34 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.1 + t * 0.9)), 0.75), c0 = [0, 1, 2].map(k => P[k] - up[k] * 0.12 + d[k] * t * L + nn[k] * (0.28 * t * t)); for (const e of [-1, -0.5, 0, 0.5, 1]) o.vert([0, 1, 2].map(k => c0[k] + s[k] * e * W + nn[k] * Math.abs(e) * W * 0.3), nn, w, [t, e * 0.5 + 0.5, i / 5, 0]); } for (let j = 0; j < N; j++) for (let e = 0; e < 4; e++) { const q = b + j * 5 + e; o.idx.push(q, q + 1, q + 5, q + 1, q + 6, q + 5); } } return o.geo(true); }

/* ---------- 작은 날개 ---------- */
function wings() {
  const bone2 = new Builder(), skin = new Builder(), Q = (a, b, c2, t) => mix3(mix3(a, b, t), mix3(b, c2, t), t);
  for (const [S, k] of [['L', 1], ['R', -1]]) { const m = p => V(p[0] * k, p[1], p[2]), w0 = rigid('w0' + S), w1 = rigid('w1' + S), { S: s, E, T, B: b0 } = WG, mid = T.map((t, i) => add(mix3(E, t, 0.5), V(0.12, 0.42 - i * 0.2, -0.3)));
    horn(bone2, [s, add(mix3(s, E, 0.5), V(0.1, 0.1, -0.2)), E].map(m), 0.34, w0, 0, { seg: 14, rad: 10, shape: t => 1 - 0.45 * t }); T.forEach((t, i) => horn(bone2, [E, mid[i], t].map(m), 0.19, w1, 0, { seg: 16, rad: 8, shape: t => 1 - 0.75 * t })); horn(bone2, [E, add(E, V(0.1, 0.45, 0.25)), add(E, V(0.25, 0.75, 0.2))].map(m), 0.15, w1, 1, { seg: 7, rad: 7 });
    const rows = [t => mix3(s, E, 0) && Q(E, mid[0], T[0], t), t => Q(E, mid[1], T[1], t), t => Q(E, mid[2], T[2], t), t => mix3(E, b0, t)];
    for (let r = 0; r < 3; r++) { const N = 14, M = 9, b = skin.p.length / 3; for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { const u = j / M, t = i / N, sc = 1 - 0.17 * Math.sin(Math.PI * u) * t, p = mix3(rows[r](t * sc), rows[r + 1](t * sc), u), bul = Math.sin(Math.PI * u) * t * 0.26, q = add(p, V(0, 0, -bul)), h = r < 2 ? 0 : sm(0.55, 1, u); skin.vert(m(q), V(0, 0, 1), [[w1[0][0], 1 - h], [w0[0][0], h], [0, 0], [0, 0]], [t, r + u, 0, 0]); } for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = b + i * (M + 1) + j; skin.idx.push(a, a + 1, a + M + 1, a + 1, a + M + 2, a + M + 1); } }
    { const N = 8, b = skin.p.length / 3; for (let i = 0; i <= N; i++) for (let j = 0; j <= 6; j++) { const t = i / N, u = j / 6, p = mix3(mix3(E, b0, t), mix3(s, b0, t), u); skin.vert(m(add(p, V(0, 0, -0.1 * Math.sin(Math.PI * u)))), V(0, 0, 1), w0, [t, 3 + u, 0, 0]); } for (let i = 0; i < N; i++) for (let j = 0; j < 6; j++) { const a = b + i * 7 + j; skin.idx.push(a, a + 1, a + 7, a + 1, a + 8, a + 7); } } }
  return [bone2.geo(), skin.geo(true)];
}
const rest = () => new Promise(r => setTimeout(r));
export async function makeCute(r, tick) { const o = {}; const G = mesh(B, CUT, V(-3.4, -0.1, -4.9), V(5.6, 12.1, 4.9), 0.1 * r, { paint, solid: B, keep: (x, y, z) => !(y > 5.9 && z > -1.2) }); tick(0.45); await rest(); G.append(mesh(B, CUT, V(-3.2, 5.8, -1.35), V(3.2, 12.2, 4.9), 0.065 * r, { paint, solid: B, keep: (x, y, z) => y > 5.86 && z > -1.24 })); tick(0.9); await rest(); o.coat = G.geo(); o.horn = horns(); o.star = star(); [o.bone, o.wing] = wings(); tick(1); return o; }
void mix; void weights;
