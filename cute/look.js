// 별빛 피부, 뿔, 날개막, 눈, 풀의 재질. 무늬는 모두 수학으로 그린다.
import * as THREE from 'three/webgpu';
import { attribute, uniform, positionGeometry, cameraViewMatrix, normalMap, uv, varying, vec4, cos, texture, vec2, vec3, float, normalView, positionView, positionLocal, positionViewDirection, mix, smoothstep, abs, dot, cross, max, sin, atan, fract, floor, length, normalize, saturate, pow } from 'three/tsl';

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

export const U = { wind: uniform(new THREE.Vector3()), t: uniform(0), at: uniform(new THREE.Vector3()), glow: uniform(0.35), pupil: uniform(0.5), gaze: uniform(new THREE.Vector2()) };

export function materials() {
  const C = noise(256), Hd = hide(), rp = attribute('rest', 'vec3'), rn = attribute('restN', 'vec3'), mk = attribute('mask', 'vec4');
  const std = o => new THREE.MeshStandardNodeMaterial(o), rgb = h => { const c = new THREE.Color(h); return vec3(c.r, c.g, c.b); };
  const w0 = pow(abs(rn), vec3(4)), w = w0.div(w0.x.add(w0.y).add(w0.z)), tri = (T, f) => {
    const a = rp.zy.mul(f), b = rp.xz.mul(f), c = rp.xy.mul(f), x = texture(T, a), y = texture(T, b), z = texture(T, c);
    return { t: x.mul(w.x).add(y.mul(w.y)).add(z.mul(w.z)).toVar(), bump: k => tilt(a, x.rg.sub(0.5).mul(k)).mul(w.x).add(tilt(b, y.rg.sub(0.5).mul(k)).mul(w.y)).add(tilt(c, z.rg.sub(0.5).mul(k)).mul(w.z)) };
  };
  const ao = mk.x, shade = ao.mul(0.72).add(0.28), blot = texture(C, rp.xy.mul(0.11).add(rp.z.mul(0.07))), fuzz = pow(saturate(dot(normalView, positionViewDirection)).oneMinus(), float(3));
  const M = { C }, cells = tri(Hd, 0.42), big = texture(C, rp.xy.mul(0.05).add(rp.z.mul(0.04))).r, rim = pow(saturate(dot(normalView, positionViewDirection)).oneMinus(), float(3.2)), tw = k => sin(U.t.mul(1.6).add(k.mul(40))).mul(0.35).add(0.75);
  // 피부에 박힌 별: 칸마다 하나씩, 어떤 칸은 비운다
  const stars = (p, n, thr) => { const q = p.mul(n), id = floor(q), a = texture(C, id.mul(0.137).add(0.03)), f = fract(q).sub(0.5).sub(a.rg.sub(0.5).mul(0.7)), d = length(f); return smoothstep(0.13, 0.03, d).mul(smoothstep(thr, thr + 0.02, a.r)).mul(tw(a.g)); };
  {
    const m = M.coat = std({}), belly = saturate(mk.y), pink = saturate(mk.z), claw = saturate(mk.w), up = smoothstep(-0.5, 0.75, rn.y.add(big.sub(0.5))), st = stars(rp.zy, 1.15, 0.5).mul(w.x).add(stars(rp.xy.add(7), 1.15, 0.5).mul(w.z)).add(stars(rp.xz.add(3), 1.15, 0.5).mul(w.y)).mul(smoothstep(-0.25, 0.25, rn.y.add(0.1))).mul(belly.oneMinus()).mul(pink.oneMinus());
    let c = mix(vec3(0.035, 0.12, 0.23), vec3(0.042, 0.035, 0.155), up); c = mix(c, vec3(0.025, 0.2, 0.25), smoothstep(0.55, 0.85, big).mul(0.5)); c = c.mul(cells.t.a.mul(0.35).add(0.8)); c = mix(c, vec3(0.62, 0.5, 0.56).mul(cells.t.a.mul(0.15).add(0.88)), belly); c = mix(c, vec3(0.82, 0.3, 0.36), pink); c = mix(c, vec3(0.85, 0.78, 0.68), claw);
    m.colorNode = c.mul(ao.mul(0.62).add(0.38)); m.roughnessNode = mix(float(0.42), float(0.62), belly.add(pink).min(1)); m.normalNode = normalize(normalView.add(cells.bump(0.3).mul(pink.oneMinus()))); m.emissiveNode = vec3(0.12, 0.3, 0.55).mul(rim).mul(0.38).add(vec3(0.75, 1.1, 1.3).mul(st).mul(U.glow.mul(0.9).add(0.25)));
  }
  { const m = M.horn = std({ roughness: 0.4 }); m.colorNode = mix(vec3(0.5, 0.34, 0.22), vec3(0.95, 0.85, 0.68), smoothstep(0, 0.55, mk.x)); }
  { const m = M.bone = std({ roughness: 0.45 }); m.colorNode = mix(vec3(0.045, 0.04, 0.16), vec3(0.03, 0.15, 0.26), mk.x); m.emissiveNode = vec3(0.12, 0.3, 0.55).mul(rim).mul(0.3); }
  { const m = M.wing = std({ side: THREE.DoubleSide, roughness: 0.5 }), vein = smoothstep(0.06, 0.0, abs(fract(mk.y.mul(3).add(texture(C, rp.xy.mul(0.1)).r.mul(0.7))).sub(0.5)).mul(mk.x.oneMinus().add(0.35))), st = stars(rp.xy.add(11), 1.6, 0.5), c = mix(vec3(0.05, 0.05, 0.22), mix(vec3(0.05, 0.3, 0.42), vec3(0.5, 0.2, 0.5), smoothstep(0.45, 1, mk.x)), smoothstep(0, 0.6, mk.x)); m.colorNode = mix(c, c.mul(0.45), vein.mul(0.6)); m.emissiveNode = c.mul(0.3).add(vec3(0.75, 1.1, 1.3).mul(st).mul(U.glow.mul(0.9).add(0.25))); }
  { const m = M.star = std({ side: THREE.DoubleSide, roughness: 0.5 }), e = abs(mk.y.sub(0.5)).mul(2), c = mix(vec3(0.06, 0.25, 0.42), vec3(0.45, 0.85, 0.9), smoothstep(0.1, 1, mk.x)); m.colorNode = mix(c, c.mul(0.6), smoothstep(0.12, 0.0, e)); m.emissiveNode = mix(vec3(0.03, 0.2, 0.35), vec3(0.25, 0.9, 1.0), mk.x).mul(U.glow.mul(1.5).add(0.15)); }
  { // 눈: 앞(+Z)을 보는 공. 금빛 홍채와 크게 열리는 동자
    const m = M.eye = std({ roughness: 0.03 }), p = normalize(positionLocal), q = p.xy.sub(U.gaze), r = length(q), a = atan(q.y, q.x), fib = texture(C, vec2(a.mul(0.955), r.mul(0.35))).r, IR = 0.78, pu = vec2(q.x.div(U.pupil.mul(0.55).add(0.42)), q.y).length(), pr = U.pupil.mul(0.3).add(0.3);
    let c = mix(vec3(1.0, 0.5, 0.05), vec3(0.35, 0.72, 0.16), smoothstep(0.3, IR, r)).mul(fib.mul(0.9).add(0.45)); c = mix(c, vec3(0.03, 0.05, 0.05), smoothstep(IR - 0.14, IR, r)); c = mix(c, vec3(0.85, 0.83, 0.8), smoothstep(IR, IR + 0.05, r)); const hole = smoothstep(pr.add(0.03), pr.sub(0.03), pu); c = mix(c, vec3(0.004, 0.005, 0.01), hole); m.colorNode = c.mul(0.95);
    const g1 = smoothstep(0.2, 0.15, length(p.xy.sub(vec2(-0.24, 0.34)))), g2 = smoothstep(0.1, 0.06, length(p.xy.sub(vec2(0.28, -0.26)))); m.emissiveNode = vec3(1.1, 1.15, 1.2).mul(g1.add(g2.mul(0.6))).add(mix(vec3(0.5, 0.24, 0.02), vec3(0.14, 0.3, 0.06), smoothstep(0.3, IR, r)).mul(hole.oneMinus()).mul(smoothstep(IR, IR - 0.1, r)).mul(0.5));
  }
  M.lid = std({ roughness: 0.5, side: THREE.DoubleSide }); M.lid.colorNode = vec3(0.045, 0.06, 0.19);
  M.lash = std({ color: 0x0a0912, roughness: 0.6 });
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
