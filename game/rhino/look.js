// 코뿔소의 가죽, 돌판, 뿔 재질. 무늬는 모두 수학으로 그린다.
import * as THREE from 'three/webgpu';
import { attribute, uniform, positionGeometry, cameraViewMatrix, normalMap, uv, varying, vec4, cos, texture, vec2, vec3, float, normalView, positionView, positionLocal, positionViewDirection, mix, smoothstep, abs, dot, cross, max, sin, normalize, saturate, pow } from 'three/tsl';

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

export const U = { wind: uniform(new THREE.Vector3()), t: uniform(0), at: uniform(new THREE.Vector3()), glow: uniform(0) };

export function materials() {
  const C = noise(256), Hd = hide(), rp = attribute('rest', 'vec3'), rn = attribute('restN', 'vec3'), mk = attribute('mask', 'vec4');
  const std = o => new THREE.MeshStandardNodeMaterial(o), rgb = h => { const c = new THREE.Color(h); return vec3(c.r, c.g, c.b); };
  const w0 = pow(abs(rn), vec3(4)), w = w0.div(w0.x.add(w0.y).add(w0.z)), tri = (T, f) => {
    const a = rp.zy.mul(f), b = rp.xz.mul(f), c = rp.xy.mul(f), x = texture(T, a), y = texture(T, b), z = texture(T, c);
    return { t: x.mul(w.x).add(y.mul(w.y)).add(z.mul(w.z)).toVar(), bump: k => tilt(a, x.rg.sub(0.5).mul(k)).mul(w.x).add(tilt(b, y.rg.sub(0.5).mul(k)).mul(w.y)).add(tilt(c, z.rg.sub(0.5).mul(k)).mul(w.z)) };
  };
  const ao = mk.x, shade = ao.mul(0.72).add(0.28), blot = texture(C, rp.xy.mul(0.11).add(rp.z.mul(0.07))), fuzz = pow(saturate(dot(normalView, positionViewDirection)).oneMinus(), float(3));
  const M = { C };
  const cells = tri(Hd, 0.34), fine = tri(Hd, 1.1), big = texture(C, rp.zy.mul(0.06).add(rp.x.mul(0.04))).r, sand = texture(C, rp.xz.mul(0.5)).r;
  { // 가죽: 두껍고 갈라진 회색 피부. 틈에서는 땅의 힘이 비친다
    const m = M.coat = std({}), nail = smoothstep(1.4, 1.8, mk.y), dust = saturate(mk.y).mul(nail.oneMinus()), crack = smoothstep(0.3, 0.05, cells.t.b);
    let c = mix(vec3(0.085, 0.068, 0.056), vec3(0.235, 0.195, 0.16), big.mul(0.6).add(cells.t.a.mul(0.25)).add(fine.t.b.mul(0.2))); c = mix(c, vec3(0.34, 0.2, 0.1).mul(sand.mul(0.5).add(0.6)), dust.mul(sand.add(0.35)).min(0.85)); c = mix(c, vec3(0.04, 0.03, 0.026), mk.z.mul(0.7)); c = mix(c, c.mul(0.45), crack.mul(0.75)); c = mix(c, mix(vec3(0.06, 0.05, 0.04), vec3(0.2, 0.17, 0.13), fine.t.b), nail);
    m.colorNode = c.mul(ao.mul(0.7).add(0.3)).add(c.mul(fuzz).mul(0.35)); m.roughnessNode = mix(float(0.74), float(0.45), nail); m.normalNode = normalize(normalView.add(cells.bump(1.1)).add(fine.bump(0.6)));
  }
  { // 돌판과 뿔: 누런 사암. 위에는 모래, 가장자리는 밝게 닳았다
    const m = M.rock = std({ side: THREE.DoubleSide }), lay = texture(C, vec2(rp.x.add(rp.z).mul(0.05), rp.y.mul(0.5).add(big.mul(0.6)))).r, pit = fine.t.b;
    let c = mix(vec3(0.17, 0.095, 0.05), vec3(0.46, 0.3, 0.17), lay.mul(0.6).add(mk.y.mul(0.35)).add(pit.mul(0.15))); c = mix(c, vec3(0.6, 0.46, 0.3), mk.z.mul(0.5).mul(pit)); c = mix(c, vec3(0.55, 0.4, 0.24), smoothstep(0.6, 0.98, rn.y).mul(sand).mul(0.5));
    m.colorNode = c.mul(ao.mul(0.5).add(0.5)).mul(smoothstep(-0.9, 0.3, rn.y).mul(0.5).add(0.5)); m.roughnessNode = float(0.92); m.normalNode = normalize(normalView.add(fine.bump(0.9)).add(cells.bump(0.5))); m.emissiveNode = vec3(1.0, 0.36, 0.05).mul(U.glow).mul(mk.z.mul(mk.z)).mul(0.5);
  }
  { const m = M.bark = std({}), a = mk.z.mul(6.283), f = texture(C, vec2(cos(a).mul(0.5).add(sin(a).mul(0.3)), mk.x.mul(0.35))).r, ve = smoothstep(0.42, 0.3, f); let c = mix(vec3(0.1, 0.07, 0.05), vec3(0.42, 0.33, 0.24), f.mul(0.8).add(mk.x.mul(0.35))); m.colorNode = c.mul(fine.t.b.mul(0.4).add(0.7)); m.roughnessNode = float(0.8); m.normalNode = normalize(normalView.add(fine.bump(0.7))); m.emissiveNode = vec3(1.0, 0.36, 0.05).mul(U.glow).mul(ve.mul(0.5).add(0.03)); }
  M.hair = std({ color: 0x1c1511, roughness: 0.8 });
  { // 눈
    const m = M.eye = std({ roughness: 0.04 }), p = positionLocal.mul(1 / 0.33); m.colorNode = mix(vec3(0.004, 0.003, 0.003), mix(vec3(0.2, 0.09, 0.012), vec3(0.012, 0.006, 0.003), smoothstep(0.5, 0.85, p.yz.length())), smoothstep(0.16, 0.3, p.y.abs().mul(1.9).max(p.z.abs().mul(0.9))));
  }
  return M;
}

