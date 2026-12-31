// 천, 가죽, 피부, 나무의 재질. 무늬는 모두 수학으로 그린다.
import * as THREE from 'three/webgpu';
import { attribute, texture, vec2, vec3, float, normalView, positionView, positionLocal, positionViewDirection, mix, smoothstep, abs, dot, cross, max, sin, normalize, saturate, pow } from 'three/tsl';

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
const weave = () => { const N = 24, r = rnd(5), warp = Array.from({ length: N }, r), weft = Array.from({ length: N }, r); return relief(384, 1.1, (u, v) => {
  const x = u * N, y = v * N, i = Math.floor(x), j = Math.floor(y), fx = x - i - 0.5, fy = y - j - 0.5, over = (i + j) % 2, a = Math.sqrt(Math.max(0, 0.25 - fx * fx)) * 2, b = Math.sqrt(Math.max(0, 0.25 - fy * fy)) * 2;
  const p = a * (over ? 0.72 + 0.28 * Math.cos(fy * 3.14) : 0.42), q = b * (over ? 0.42 : 0.72 + 0.28 * Math.cos(fx * 3.14)); return [Math.max(p, q), p > q ? warp[i] : weft[j]]; }); };
const hide = () => { const g = 26, r = rnd(9), P = Array.from({ length: g * g }, () => [r(), r(), r()]); return relief(384, 1.0, (u, v) => {
  const x = u * g, y = v * g, i = Math.floor(x), j = Math.floor(y); let a = 9, b = 9, id = 0;
  for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { const c = P[(i + p + g) % g + ((j + q + g) % g) * g], d = Math.hypot(i + p + c[0] - x, j + q + c[1] - y); if (d < a) { b = a; a = d; id = c[2]; } else if (d < b) b = d; }
  return [Math.min(1, (b - a) * 3.2) * 0.8 + id * 0.12, id]; }); };

const tilt = (p, g) => {
  const q0 = positionView.dFdx(), q1 = positionView.dFdy(), s0 = p.dFdx(), s1 = p.dFdy(), N = normalView, a = cross(q1, N), b = cross(N, q0);
  const T = a.mul(s0.x).add(b.mul(s1.x)), B = a.mul(s0.y).add(b.mul(s1.y)); return T.mul(g.x).add(B.mul(g.y)).mul(max(dot(T, T), dot(B, B)).max(1e-12).inverseSqrt());
};

export function materials() {
  const C = noise(256), Wv = weave(), Hd = hide(), rp = attribute('rest', 'vec3'), rn = attribute('restN', 'vec3'), mk = attribute('mask', 'vec4');
  const std = o => new THREE.MeshStandardNodeMaterial(o), rgb = h => { const c = new THREE.Color(h); return vec3(c.r, c.g, c.b); };
  const w0 = pow(abs(rn), vec3(4)), w = w0.div(w0.x.add(w0.y).add(w0.z)), tri = (T, f) => {
    const a = rp.zy.mul(f), b = rp.xz.mul(f), c = rp.xy.mul(f), x = texture(T, a), y = texture(T, b), z = texture(T, c);
    return { t: x.mul(w.x).add(y.mul(w.y)).add(z.mul(w.z)).toVar(), bump: k => tilt(a, x.rg.sub(0.5).mul(k)).mul(w.x).add(tilt(b, y.rg.sub(0.5).mul(k)).mul(w.y)).add(tilt(c, z.rg.sub(0.5).mul(k)).mul(w.z)) };
  };
  const ao = mk.x, shade = ao.mul(0.72).add(0.28), blot = texture(C, rp.xy.mul(0.11).add(rp.z.mul(0.07))), fuzz = pow(saturate(dot(normalView, positionViewDirection)).oneMinus(), float(3));
  const cloth = (hex, freq, o = {}) => { // 천: 실의 결, 물 빠진 얼룩, 가장자리 보풀
    const m = std(o.side ? { side: o.side } : {}), T = tri(Wv, freq), base = rgb(hex);
    let c = base.mul(T.t.b.mul(0.65).add(0.5)).mul(T.t.a.mul(0.35).add(0.82)).mul(blot.r.mul(0.55).add(0.72));
    if (o.dust) c = mix(c, vec3(0.13, 0.095, 0.06), smoothstep(0, o.dust, rp.y).oneMinus().mul(blot.g).mul(0.8));
    if (o.edit) c = o.edit(c, T);
    m.colorNode = c.mul(shade).add(base.mul(fuzz).mul(0.28).mul(ao)); m.roughnessNode = float(0.93); m.normalNode = normalize(normalView.add(T.bump(o.bump ?? 0.9))); return m;
  };
  const M = { C };
  M.shirt = cloth(0x9a8d78, 1.7, { bump: 0.5 }); M.pants = cloth(0x3c352d, 1.9, { dust: 7, bump: 0.5 }); M.hood = cloth(0x1f4a4c, 1.5, { bump: 0.6 });
  M.scarf = cloth(0xa63a16, 1.15, { bump: 0.75 });
  M.cape = cloth(0x1f4a4c, 1.5, { side: THREE.DoubleSide, bump: 0.6, edit: (c, T) => { // 단을 따라 수놓은 줄
    const u = mk.y, v = mk.z, e = u.min(u.oneMinus()).mul(5.6), d = e.min(v.oneMinus().mul(8.6)), ln = smoothstep(0.22, 0.25, d).mul(smoothstep(0.34, 0.37, d).oneMinus()).max(smoothstep(0.43, 0.45, d).mul(smoothstep(0.48, 0.5, d).oneMinus()));
    return mix(mix(c, vec3(0.1, 0.075, 0.05), smoothstep(0.72, 1, v).mul(blot.g).mul(0.7)), vec3(0.5, 0.2, 0.05).mul(T.t.b.mul(0.7).add(0.4)), ln);
  } });
  { // 가죽
    const m = M.gear = std({}), T = tri(Hd, 0.55), wear = smoothstep(0.55, 0.95, blot.g.add(ao.mul(0.12)));
    const c = mix(vec3(0.05, 0.03, 0.02), vec3(0.17, 0.083, 0.036), mk.y); m.colorNode = mix(c, c.mul(2).add(0.012), wear.mul(0.6)).mul(T.t.b.mul(0.35).add(0.72)).mul(shade); m.colorNode = mix(m.colorNode, vec3(0.12, 0.09, 0.06), smoothstep(0, 2.2, rp.y).oneMinus().mul(blot.r).mul(0.55));
    m.roughnessNode = mix(float(0.44), float(0.68), blot.r).add(T.t.b.oneMinus().mul(0.15)); m.normalNode = normalize(normalView.add(T.bump(0.42)));
  }
  { // 피부: 얇은 곳은 붉은빛이 돈다
    const m = M.skin = std({}), T = tri(Hd, 1.5), c = mix(vec3(0.6, 0.335, 0.215), vec3(0.7, 0.42, 0.29), blot.r);
    m.colorNode = mix(mix(c, vec3(0.6, 0.22, 0.14), mk.z.mul(0.35)).mul(mix(vec3(0.45, 0.2, 0.15), vec3(1), smoothstep(0.1, 0.75, ao))), vec3(0.05, 0.022, 0.016), mk.y.mul(0.85));
    m.roughnessNode = float(0.52).add(blot.g.mul(0.12)); m.normalNode = normalize(normalView.add(T.bump(0.1))); m.emissiveNode = vec3(0.05, 0.012, 0.005).mul(fuzz.add(0.25)).mul(ao);
  }
  { // 머리카락
    const m = M.hair = std({}), s = texture(C, vec2(mk.z.mul(3).add(mk.y), mk.x.mul(0.12))).r; m.colorNode = mix(vec3(0.028, 0.016, 0.01), vec3(0.13, 0.066, 0.032), s.mul(mk.x.mul(0.6).add(0.4))); m.roughnessNode = s.mul(0.25).add(0.34);
  }
  { // 눈
    const m = M.eye = std({ roughness: 0.05 }), p = positionLocal.mul(1 / 0.19), r = p.xy.length(), f = texture(C, vec2(p.y.atan(p.x).mul(0.8), r.mul(0.2))).r;
    const ir = mix(vec3(0.3, 0.17, 0.05), vec3(0.09, 0.17, 0.13), smoothstep(0.2, 0.5, r)).mul(f.add(0.55)).mul(1.5), iris = mix(ir, vec3(0.015), smoothstep(0.58, 0.69, r));
    m.colorNode = mix(mix(vec3(0.004), iris, smoothstep(0.26, 0.31, r)), vec3(0.5, 0.44, 0.4), smoothstep(0.68, 0.76, r)).mul(smoothstep(0, 0.42, p.y).oneMinus().mul(0.72).add(0.28));
  }
  { // 나무
    const m = M.wood = std({}), g = texture(C, vec2(mk.z.mul(1.2), mk.x.mul(0.35))).r; m.colorNode = mix(mix(vec3(0.075, 0.03, 0.014), vec3(0.26, 0.115, 0.045), g), vec3(0.42, 0.33, 0.2), smoothstep(0.93, 0.95, mk.x)); m.roughnessNode = g.mul(0.2).add(0.32);
  }
  M.metal = std({ metalness: 1, roughness: 0.38, color: 0xa07a44 }); M.steel = std({ metalness: 1, roughness: 0.3, color: 0x9aa0a6 });
  M.shaft = std({ roughness: 0.6, color: 0xa98a5c }); M.string = std({ roughness: 0.7, color: 0xd8ccb0 }); M.feather = std({ roughness: 0.85, color: 0xc2461c, side: THREE.DoubleSide }); M.feather2 = std({ roughness: 0.85, color: 0xe6dcc6, side: THREE.DoubleSide });
  M.leather = std({ roughness: 0.6, color: 0x4a2c18 });
  return M;
}
