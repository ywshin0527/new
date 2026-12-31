// 털, 나무 뿔, 잎, 풀의 재질. 무늬는 모두 수학으로 그린다.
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
  { // 털: 몸을 따라 뒤로 누운 결
    const m = M.coat = std({}), sx = texture(C, vec2(rp.z.mul(0.17).add(rp.y.mul(0.05)), rp.y.mul(1.1))), sz = texture(C, vec2(rp.y.mul(0.17), rp.x.mul(1.1))), sy = texture(C, vec2(rp.z.mul(0.17), rp.x.mul(1.1)));
    const st = sx.mul(w.x).add(sy.mul(w.y)).add(sz.mul(w.z)).toVar(), hoof = smoothstep(1.4, 1.8, mk.y), dark = saturate(mk.y).mul(hoof.oneMinus()), big = texture(C, rp.zy.mul(0.045).add(rp.x.mul(0.03))).r;
    let c = mix(vec3(0.12, 0.05, 0.019), vec3(0.3, 0.145, 0.058), big.mul(0.55).add(st.r.mul(0.4)).add(smoothstep(-0.2, -0.9, rn.y).mul(0.25)));
    c = mix(c, vec3(0.03, 0.017, 0.011).mul(st.r.add(0.6)), dark); c = mix(c, vec3(0.62, 0.56, 0.48).mul(st.r.mul(0.4).add(0.7)), mk.z);
    const ring = texture(C, vec2(rp.x.mul(0.05), rp.y.mul(0.9))).g; c = mix(c, mix(vec3(0.045, 0.035, 0.028), vec3(0.13, 0.1, 0.075), ring), hoof);
    const mo = smoothstep(0.25, 0.7, mk.w.add(texture(C, rp.xz.mul(0.45)).g.sub(0.5).mul(0.5))); c = mix(c, mix(vec3(0.028, 0.055, 0.008), vec3(0.11, 0.17, 0.022), texture(C, rp.xz.mul(1.3)).r), mo);
    m.colorNode = c.mul(ao.mul(0.68).add(0.32)).add(c.mul(fuzz).mul(0.55)); m.roughnessNode = mix(st.g.mul(0.2).add(0.4), float(0.38), hoof);
    const g = x => x.rg.sub(0.5); m.normalNode = normalize(normalView.add(tilt(rp.zy, g(sx).mul(0.16)).mul(w.x)).add(tilt(rp.zx, g(sy).mul(0.16)).mul(w.y)).add(tilt(rp.xy, g(sz).mul(0.16)).mul(w.z)));
  }
  { // 목털, 꼬리: 바람과 달리는 속도에 날린다. mk.y가 2면 흰 털
    const m = M.hair = std({}), s = texture(C, vec2(mk.z.mul(3).add(mk.y), mk.x.mul(0.12))).r, wh = smoothstep(1, 1.5, mk.y); m.colorNode = mix(mix(vec3(0.05, 0.022, 0.01), vec3(0.24, 0.125, 0.055), s.mul(mk.x.mul(0.65).add(0.35)).add(mk.y.mul(0.3))), vec3(0.6, 0.54, 0.45).mul(s.mul(0.5).add(0.6)), wh); m.roughnessNode = s.mul(0.25).add(0.45);
    const ph = mk.z.mul(6.28), k = mk.w; m.positionNode = positionLocal.add(U.wind.mul(k).mul(sin(U.t.mul(7).add(ph)).mul(0.28).add(0.85))).add(vec3(sin(U.t.mul(2.1).add(ph)), 0, sin(U.t.mul(1.7).add(ph.mul(2)))).mul(k).mul(0.1));
  }
  { // 나무껍질: 세로로 갈라진 결, 위쪽엔 이끼. 기술을 쓰면 틈에서 초록빛이 난다
    const m = M.bark = std({}), T = tri(Hd, 0.5), a = mk.z.mul(6.283), q = vec2(cos(a).mul(0.35).add(sin(a).mul(0.2)), mk.x.mul(0.55).add(sin(a).mul(0.05))), f = texture(C, q.mul(vec2(2.2, 0.8))).r, vine = smoothstep(0.85, 0.95, mk.y), crack = smoothstep(0.4, 0.2, f).mul(smoothstep(0.02, 0.2, f).mul(0.4).add(0.6));
    let c = mix(vec3(0.035, 0.021, 0.012), vec3(0.24, 0.155, 0.085), f).mul(T.t.b.mul(0.5).add(0.62)); const mo = smoothstep(0.2, 0.7, rn.y.add(texture(C, rp.xz.mul(0.5)).r.sub(0.5).mul(1.6))).mul(smoothstep(0.95, 0.45, mk.x)); c = mix(c, mix(vec3(0.03, 0.055, 0.008), vec3(0.11, 0.17, 0.025), T.t.a), mo.mul(0.85)); c = mix(c, vec3(0.07, 0.12, 0.025).mul(f.add(0.5)), vine.mul(0.8));
    m.colorNode = c; m.roughnessNode = float(0.88); m.normalNode = normalize(normalView.add(T.bump(0.75))); m.emissiveNode = vec3(0.1, 0.62, 0.09).mul(U.glow).mul(crack.mul(1.0).add(vine.mul(0.55)));
  }
  { // 잎: 0~1 초록에서 연두, 2 꽃잎, 3 꽃술
    const m = M.leaf = std({ side: THREE.DoubleSide }), vein = smoothstep(0.12, 0.0, abs(mk.z)).mul(0.5).add(smoothstep(0.75, 1, sin(mk.x.mul(26).sub(abs(mk.z).mul(9)))).mul(0.22)), n = texture(C, rp.xy.mul(0.7)).r, pet = smoothstep(1.4, 1.6, mk.y), pol = smoothstep(2.4, 2.6, mk.y);
    let c = mix(vec3(0.035, 0.085, 0.012), vec3(0.19, 0.27, 0.035), mk.y.mul(0.75).add(n.mul(0.4)).sub(0.12)); c = mix(c, c.mul(1.7), vein); c = mix(c, mix(vec3(0.8, 0.5, 0.52), vec3(0.88, 0.82, 0.78), smoothstep(0.1, 0.6, mk.x)), pet); c = mix(c, vec3(0.75, 0.42, 0.05), pol);
    m.colorNode = c; m.roughnessNode = float(0.55); m.emissiveNode = c.mul(0.14).add(vec3(0.07, 0.4, 0.05).mul(U.glow).mul(mix(vein.add(0.1), float(0.1), pet)));
    const ph = rp.x.mul(2.3).add(rp.z.mul(3.1)).add(rp.y), k = mk.w; m.positionNode = positionLocal.add(vec3(sin(U.t.mul(2.6).add(ph)), sin(U.t.mul(3.3).add(ph.mul(1.7))).mul(0.6), sin(U.t.mul(2.2).add(ph.mul(1.3)))).mul(k).mul(0.09)).add(U.wind.mul(k).mul(sin(U.t.mul(11).add(ph)).mul(0.1).add(0.1)));
  }
  { // 눈
    const m = M.eye = std({ roughness: 0.04 }), p = positionLocal.mul(1 / 0.33); m.colorNode = mix(vec3(0.004, 0.003, 0.003), mix(vec3(0.055, 0.025, 0.007), vec3(0.012, 0.006, 0.003), smoothstep(0.5, 0.85, p.yz.length())), smoothstep(0.16, 0.3, p.y.abs().mul(1.9).max(p.z.abs().mul(0.9))));
  }
  return M;
}

// 풀: 말 둘레에만 심고, 말이 움직이면 뒤의 풀을 앞으로 옮겨 심는다
export function makeGrass(n, R, C) {
  const g = new THREE.InstancedBufferGeometry(), p = [], idx = [], seg = 3; for (let i = 0; i <= seg; i++) { const t = i / seg, w = (1 - t * t) * 0.5; p.push(-w, t, 0, w, t, 0); if (i < seg) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2, a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.instanceCount = n; const s = new Float32Array(n * 4), r = rnd(77);
  for (let i = 0; i < n; i++) s.set([r() * R * 2, r() * R * 2, r() * 6.28, r()], i * 4); g.setAttribute('seed', new THREE.InstancedBufferAttribute(s, 4));
  const m = new THREE.MeshStandardNodeMaterial({ side: THREE.FrontSide, roughness: 0.8 }), a = attribute('seed', 'vec4'), P = positionGeometry, o = a.xy.sub(U.at.xz), wp = o.sub(o.div(R * 2).floor().mul(R * 2)).sub(R).add(U.at.xz);
  const far = wp.sub(U.at.xz).length().div(R), big = texture(C, wp.mul(0.09)).level(0).r, hgt = a.w.mul(0.13).add(0.07).mul(big.mul(1.1).add(0.45)).mul(smoothstep(0.62, 1, far).oneMinus()), bend = a.w.mul(0.5).add(0.25).add(sin(U.t.mul(1.9).add(wp.x.mul(0.8)).add(wp.y.mul(0.5))).mul(0.14)), y = P.y;
  const x = P.x.mul(0.017), c = cos(a.z), sn = sin(a.z), l = y.mul(y).mul(bend).mul(hgt); m.positionNode = vec3(wp.x.add(x.mul(c)).add(l.mul(sn)), y.mul(hgt), wp.y.sub(x.mul(sn)).add(l.mul(c)));
  m.normalNode = normalize(cameraViewMatrix.mul(vec4(normalize(vec3(sn.mul(0.35), 1, c.mul(0.35))), 0)).xyz); const v = varying(y), k = varying(a.w), b = varying(big);
  m.colorNode = mix(vec3(0.075, 0.12, 0.022), mix(vec3(0.17, 0.27, 0.045), vec3(0.34, 0.33, 0.1), k.mul(k).mul(0.7)), v.mul(0.85).add(0.1)).mul(b.mul(0.5).add(0.75)); const e = new THREE.Mesh(g, m); e.frustumCulled = false; e.receiveShadow = true; return e;
}
