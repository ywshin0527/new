// 털, 깃털, 비늘, 부리의 재질. 무늬는 모두 수학으로 그린다.
import * as THREE from 'three/webgpu';
import { attribute, uniform, texture, vec2, vec3, float, normalView, positionView, positionLocal, positionViewDirection, mix, smoothstep, abs, dot, cross, max, sin, normalize, saturate, pow } from 'three/tsl';

const rnd = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
function tex(D, n) {
  const t = new THREE.DataTexture(D, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t;
}
// 높낮이 그림 → rg 기울기, b 높이, a 조각마다 다른 값
function relief(n, k, fn) {
  const H = new Float32Array(n * n), C = new Float32Array(n * n), D = new Uint8Array(n * n * 4), w = i => (i + n) % n, u8 = v => Math.max(0, Math.min(255, v * 255));
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) [H[y * n + x], C[y * n + x]] = fn(x / n, y / n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x; D[i * 4] = u8(0.5 + (H[y * n + w(x - 1)] - H[y * n + w(x + 1)]) * k); D[i * 4 + 1] = u8(0.5 + (H[w(y - 1) * n + x] - H[w(y + 1) * n + x]) * k);
    D[i * 4 + 2] = u8(H[i]); D[i * 4 + 3] = u8(C[i]);
  }
  return tex(D, n);
}
function noise(n) {
  const r = rnd(11), lay = []; for (let o = 0; o < 6; o++) { const g = 4 << o; lay.push([g, Array.from({ length: g * g * 2 }, r)]); }
  const s = t => t * t * (3 - 2 * t), D = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (let c = 0; c < 2; c++) {
    let a = 0, w = 0.5, t = 0;
    for (const [g, v] of lay) { const p = x / n * g, q = y / n * g, i = Math.floor(p), j = Math.floor(q), f = s(p - i), h = s(q - j), at = (a, b) => v[(a % g + (b % g) * g) * 2 + c]; a += ((at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - h) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * h) * w; t += w; w *= 0.58; }
    D[(y * n + x) * 4 + c] = Math.max(0, Math.min(255, ((a / t - 0.5) * 2.2 + 0.5) * 255)); D[(y * n + x) * 4 + 3] = 255;
  }
  return tex(D, n);
}
const hide = () => { const g = 26, r = rnd(9), P = Array.from({ length: g * g }, () => [r(), r(), r()]); return relief(384, 1.0, (u, v) => {
  const x = u * g, y = v * g, i = Math.floor(x), j = Math.floor(y); let a = 9, b = 9, id = 0;
  for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { const c = P[(i + p + g) % g + ((j + q + g) % g) * g], d = Math.hypot(i + p + c[0] - x, j + q + c[1] - y); if (d < a) { b = a; a = d; id = c[2]; } else if (d < b) b = d; }
  return [Math.min(1, (b - a) * 3.2) * 0.8 + id * 0.12, id]; }); };

const tilt = (p, g) => {
  const q0 = positionView.dFdx(), q1 = positionView.dFdy(), s0 = p.dFdx(), s1 = p.dFdy(), N = normalView, a = cross(q1, N), b = cross(N, q0);
  const T = a.mul(s0.x).add(b.mul(s1.x)), B = a.mul(s0.y).add(b.mul(s1.y)); return T.mul(g.x).add(B.mul(g.y)).mul(max(dot(T, T), dot(B, B)).max(1e-12).inverseSqrt());
};

export const U = { wind: uniform(new THREE.Vector3()), t: uniform(0), at: uniform(new THREE.Vector3()) };

export function materials() {
  const C = noise(256), Hd = hide(), rp = attribute('rest', 'vec3'), rn = attribute('restN', 'vec3'), mk = attribute('mask', 'vec4');
  const g = x => x.rg.sub(0.5), std = o => new THREE.MeshStandardNodeMaterial(o), rgb = h => { const c = new THREE.Color(h); return vec3(c.r, c.g, c.b); };
  const w0 = pow(abs(rn), vec3(4)), w = w0.div(w0.x.add(w0.y).add(w0.z)), tri = (T, f) => {
    const a = rp.zy.mul(f), b = rp.xz.mul(f), c = rp.xy.mul(f), x = texture(T, a), y = texture(T, b), z = texture(T, c);
    return { t: x.mul(w.x).add(y.mul(w.y)).add(z.mul(w.z)).toVar(), bump: k => tilt(a, x.rg.sub(0.5).mul(k)).mul(w.x).add(tilt(b, y.rg.sub(0.5).mul(k)).mul(w.y)).add(tilt(c, z.rg.sub(0.5).mul(k)).mul(w.z)) };
  };
  const ao = mk.x, shade = ao.mul(0.72).add(0.28), blot = texture(C, rp.xy.mul(0.11).add(rp.z.mul(0.07))), fuzz = pow(saturate(dot(normalView, positionViewDirection)).oneMinus(), float(3));
  const M = { C };
  { // 사자 털 + 깃털 밑 + 비늘(y) + 부리(z)
    const m = M.coat = std({}), down = smoothstep(11.5, 9.5, rp.y), sx = mix(texture(C, vec2(rp.z.mul(0.3).add(rp.y.mul(0.1)), rp.y.mul(2.1))), texture(C, vec2(rp.y.mul(0.3), rp.z.mul(2.1))), down), sz = texture(C, vec2(rp.y.mul(0.3), rp.x.mul(2.1))), sy = texture(C, vec2(rp.z.mul(0.3), rp.x.mul(2.1)));
    const st = sx.mul(w.x).add(sy.mul(w.y)).add(sz.mul(w.z)).toVar(), big = texture(C, rp.zy.mul(0.045).add(rp.x.mul(0.03))).r, H = tri(Hd, 0.62), sc = saturate(mk.y), ke = saturate(mk.z), pl = saturate(mk.w), mouth = smoothstep(1.4, 1.8, mk.w);
    let c = mix(vec3(0.13, 0.055, 0.016), vec3(0.42, 0.205, 0.065), big.mul(0.5).add(st.r.mul(0.45)).add(smoothstep(-0.1, -0.9, rn.y).mul(0.4)));
    c = mix(c, mix(mix(vec3(0.1, 0.05, 0.02), vec3(0.24, 0.125, 0.04), smoothstep(12.5, 16.5, rp.y)), vec3(0.42, 0.34, 0.23), smoothstep(16.8, 19, rp.y)), pl);
    c = mix(c, mix(vec3(0.42, 0.2, 0.02), vec3(0.78, 0.46, 0.06), H.t.b), sc);
    c = mix(c, mix(vec3(0.035, 0.032, 0.035), vec3(0.16, 0.14, 0.12), smoothstep(11.6, 10, rp.z).mul(0.8).add(st.r.mul(0.2))), ke); c = mix(c, vec3(0.3, 0.05, 0.045), mouth);
    m.colorNode = c.mul(ao.mul(0.7).add(0.3)).add(c.mul(fuzz).mul(0.45).mul(ke.oneMinus())); m.roughnessNode = mix(mix(st.g.mul(0.2).add(0.55), float(0.46), sc), float(0.24), ke);
    const fur = float(0.34).mul(sc.max(ke).oneMinus()); m.normalNode = normalize(normalView.add(tilt(rp.zy, g(sx).mul(fur)).mul(w.x)).add(tilt(rp.zx, g(sy).mul(fur)).mul(w.y)).add(tilt(rp.xy, g(sz).mul(fur)).mul(w.z)).add(H.bump(1).mul(sc.mul(0.6))));
  }
  { // 깃털: 깃대에서 비스듬히 뻗은 결, 가장자리는 들쭉날쭉
    const m = M.plume = std({ side: THREE.DoubleSide, alphaTest: 0.5 }), t = mk.x, e = mk.y.sub(0.5).abs().mul(2), fl = smoothstep(0.5, 0.9, mk.z).mul(smoothstep(1.5, 1.1, mk.z)), cov = smoothstep(1.5, 1.9, mk.z), dens = mix(float(2.2), float(9), fl);
    const barb = texture(C, vec2(t.mul(dens).sub(e.mul(0.55)).add(mk.w.mul(7)), e.mul(0.12).add(mk.w))), bar = smoothstep(0.42, 0.62, sin(t.mul(34).add(e.mul(2)).add(barb.r.mul(2))).mul(0.5).add(0.5)).mul(fl).mul(smoothstep(0.75, 0.35, t));
    let c = rn.mul(barb.r.mul(0.7).add(0.62)); c = c.mul(smoothstep(0, 0.55, t).mul(0.62).add(0.38)); c = c.add(c.mul(bar).mul(1.6)); c = mix(c, c.mul(1.9).add(vec3(0.1, 0.07, 0.035)), smoothstep(0.78, 0.97, t.add(e.mul(0.1))).mul(cov.mul(0.75).add(fl.oneMinus().mul(0.18))));
    c = mix(c, c.mul(1.7).add(0.02), smoothstep(0.09, 0.03, e).mul(smoothstep(0.98, 0.8, t)).mul(fl.mul(0.8).add(0.25))); m.colorNode = c.add(c.mul(fuzz).mul(0.3)); m.roughnessNode = mix(float(0.72), float(0.5), fl);
    m.opacityNode = smoothstep(0.97, 0.9, e.add(barb.g.sub(0.5).mul(0.22).mul(smoothstep(0.25, 0.8, t))));
    m.normalNode = normalize(normalView.add(tilt(vec2(t, e), g(barb).mul(0.22))));
  }
  { const m = M.claw = std({ roughness: 0.25 }); m.colorNode = mix(vec3(0.1, 0.085, 0.075), vec3(0.018, 0.016, 0.018), smoothstep(0, 0.5, mk.x)); }
  { // 꼬리 끝 털
    const m = M.hair = std({}), s = texture(C, vec2(mk.z.mul(3).add(mk.y), mk.x.mul(0.12))).r; m.colorNode = mix(vec3(0.05, 0.022, 0.01), vec3(0.22, 0.1, 0.035), s.mul(mk.x.mul(0.6).add(0.4))); m.roughnessNode = s.mul(0.25).add(0.45);
    const ph = mk.z.mul(6.28); m.positionNode = positionLocal.add(vec3(sin(U.t.mul(2.1).add(ph)), 0, sin(U.t.mul(1.7).add(ph.mul(2)))).mul(mk.w).mul(0.2));
  }
  { // 눈: 호박색 눈동자
    const m = M.eye = std({ roughness: 0.05 }), p = positionLocal.mul(1 / 0.27), r = p.xy.length(), ray = texture(C, normalize(p.xy.add(0.001)).mul(0.35).add(0.5)).r; m.colorNode = mix(vec3(0.004, 0.003, 0.003), mix(mix(vec3(0.95, 0.5, 0.04), vec3(0.6, 0.17, 0.01), ray), vec3(0.015, 0.008, 0.004), smoothstep(0.7, 0.8, r)), smoothstep(0.33, 0.39, r)); m.emissiveNode = m.colorNode.mul(0.25);
  }
  return M;
}
