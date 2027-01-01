// 비늘, 뿔, 날개막, 눈의 재질. 비늘 무늬도 수학으로 그린다.
import * as THREE from 'three/webgpu';
import { attribute, texture, uniform, vec2, vec3, vec4, float, normalView, positionView, positionLocal, normalLocal, mix, smoothstep, abs, dot, cross, max, sin, fract, normalize, saturate, Fn, pow, frontFacing , select } from 'three/tsl';

export const U = {
  heat: uniform(0), billow: uniform(0), time: uniform(0),
  sun: uniform(new THREE.Vector3(0, 0, 1)),  // 카메라 기준 해의 방향
};
const rnd = s => () => { s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 | 0; return ((s ^ s >>> 13) >>> 0) / 4294967296; };

// 이어 붙여도 티 안 나는 비늘 그림: rg 기울기, b 높이, a 비늘마다 다른 값
function scales(n) {
  const gx = 10, gy = 14, r = rnd(7), pt = Array.from({ length: gx * gy }, () => [r(), r(), r()]), H = new Float32Array(n * n), C = new Float32Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = x / n * gx, v = y / n * gy, iu = Math.floor(u), iv = Math.floor(v); let a = 9, b = 9, id = 0, du = 0;
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
      const cx = (iu + i + gx) % gx, cy = (iv + j + gy) % gy, p = pt[cx + cy * gx];
      const px = iu + i + 0.5 * (cy & 1) + 0.25 + p[0] * 0.5 - u, py = iv + j + 0.28 + p[1] * 0.44 - v, d = Math.hypot(px, py);
      if (d < a) { b = a; a = d; id = p[2]; du = px; } else if (d < b) b = d;
    }
    const e = Math.min(1, (b - a) / 0.42), s = e * e * (3 - 2 * e);
    H[y * n + x] = s * (0.72 + 0.3 * (0.5 - a) + du * 0.22 + (id - 0.5) * 0.12); C[y * n + x] = id; // 뒤로 갈수록 살짝 들린 비늘
  }
  const D = new Uint8Array(n * n * 4), w = i => (i + n) % n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x, hx = H[y * n + w(x - 1)] - H[y * n + w(x + 1)], hy = H[w(y - 1) * n + x] - H[w(y + 1) * n + x], k = n / 512 * 9;
    D[i * 4] = Math.max(0, Math.min(255, 127.5 + hx * k * 127)); D[i * 4 + 1] = Math.max(0, Math.min(255, 127.5 + hy * k * 127));
    D[i * 4 + 2] = Math.max(0, Math.min(255, H[i] * 255)); D[i * 4 + 3] = C[i] * 255;
  }
  return tex(D, n);
}
export function tex(D, n) {
  const t = new THREE.DataTexture(D, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t;
}
// 구름 같은 얼룩 (불, 피부 얼룩, 날개 핏줄에 같이 쓴다)
export function clouds(n = 256) {
  const r = rnd(3), D = new Uint8Array(n * n * 4), lay = [];
  for (let o = 0; o < 6; o++) { const g = 4 << o; lay.push([g, Array.from({ length: g * g * 2 }, r)]); }
  const s = t => t * t * (3 - 2 * t);
  const val = (o, c, u, v) => {
    const [g, a] = lay[o], x = u * g, y = v * g, i = Math.floor(x), j = Math.floor(y), f = s(x - i), h = s(y - j), at = (p, q) => a[((p % g) + (q % g) * g) * 2 + c];
    return (at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - h) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * h;
  };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let a = 0, b = 0, ri = 0, w = 0.5, t = 0;
    for (let o = 0; o < 6; o++) { const p = val(o, 0, x / n, y / n), q = val(o, 1, x / n, y / n); a += p * w; b += q * w; ri += (1 - Math.abs(p * 2 - 1)) * w; t += w; w *= 0.55; }
    const i = (y * n + x) * 4; D[i] = Math.min(255, Math.max(0, ((a / t - 0.5) * 2 + 0.5) * 255)); D[i + 1] = Math.min(255, Math.max(0, ((b / t - 0.5) * 2 + 0.5) * 255)); D[i + 2] = ri / t * 255; D[i + 3] = 255;
  }
  return tex(D, n);
}

// 매끈한 겉면에 울퉁불퉁한 느낌을 준다
const tilt = (p, g) => {
  const q0 = positionView.dFdx(), q1 = positionView.dFdy(), s0 = p.dFdx(), s1 = p.dFdy(), N = normalView;
  const a = cross(q1, N), b = cross(N, q0), T = a.mul(s0.x).add(b.mul(s1.x)), B = a.mul(s0.y).add(b.mul(s1.y));
  return T.mul(g.x).add(B.mul(g.y)).mul(max(dot(T, T), dot(B, B)).max(1e-12).inverseSqrt());
};

export function materials() {
  const S = scales(512), C = clouds(256), rp = attribute('rest', 'vec3'), rn = attribute('restN', 'vec3'), mk = attribute('mask', 'vec4');
  const std = o => new THREE.MeshStandardNodeMaterial(o);

  /* 몸 */
  const skin = std(); {
    const w0 = pow(abs(rn), vec3(4)), w = w0.div(w0.x.add(w0.y).add(w0.z));
    const f = float(1.35), px = rp.zy.mul(f), py = rp.zx.mul(f), pz = rp.xy.mul(f).mul(1.3);
    const tx = texture(S, px), ty = texture(S, py), tz = texture(S, pz);
    const t = tx.mul(w.x).add(ty.mul(w.y)).add(tz.mul(w.z)).toVar();
    const belly = smoothstep(0.25, 0.75, mk.x), flesh = mk.w, rough = belly.max(flesh).oneMinus();
    // 배는 가로로 긴 판이 겹친 모양
    const pl = fract(rp.z.mul(4.6).add(rp.y.mul(1.2))), groove = smoothstep(0, 0.1, pl).mul(smoothstep(0.9, 1, pl).oneMinus()), slope = pl.sub(0.5).mul(0.5).add(groove.oneMinus().mul(select(pl.lessThan(0.5), float(-0.9), float(0.9))));
    const g = x => x.rg.mul(2).sub(1).mul(0.85).mul(rough.mul(0.85).add(0.15));
    const bump = tilt(px, g(tx)).mul(w.x).add(tilt(py, g(ty).add(vec2(slope.mul(belly), 0))).mul(w.y)).add(tilt(pz, g(tz)).mul(w.z));
    skin.normalNode = normalize(normalView.add(bump));

    const big = texture(C, rp.zy.mul(0.16).add(rp.x.mul(0.1))).r, fine = texture(C, rp.zx.mul(0.9).add(rp.y.mul(0.7))).g;
    const crease = smoothstep(0.05, 0.5, t.b), stripe = smoothstep(0.35, 0.75, sin(rp.z.mul(4.2).add(big.mul(5))).mul(0.5).add(0.5)).mul(smoothstep(-0.5, 0.5, rn.y));
    const red = mix(vec3(0.11, 0.01, 0.008), vec3(0.34, 0.036, 0.014), big.mul(0.6).add(t.a.mul(0.5))), dark = vec3(0.022, 0.014, 0.016);
    let c = mix(red, dark, saturate(mk.y.mul(0.85).add(stripe.mul(0.6))));
    c = c.mul(crease.mul(0.85).add(0.15)).mul(fine.mul(0.5).add(0.75));
    const bel = mix(vec3(0.3, 0.14, 0.055), vec3(0.52, 0.3, 0.13), fine).mul(groove.mul(0.75).add(0.25));
    c = mix(c, bel, belly);
    skin.colorNode = mix(c, vec3(0.2, 0.018, 0.02).mul(fine.add(0.5)), flesh);
    skin.roughnessNode = mix(mix(float(0.75), t.a.mul(0.16).add(0.34), crease), float(0.24), flesh).add(belly.mul(0.12));
    // 불을 모으면 비늘 틈에서 빛이 샌다
    const pulse = sin(rp.z.mul(5).sub(U.time.mul(9))).mul(0.3).add(0.7), gap = mix(crease.oneMinus().mul(2.2), groove.oneMinus().mul(2).add(0.35), belly);
    skin.emissiveNode = vec3(1, 0.23, 0.03).mul(U.heat).mul(mk.z.mul(gap.add(0.12)).mul(pulse).mul(0.85).add(flesh.mul(0.45)));
  }

  /* 뿔 · 이빨 · 혀 */
  const horns = std(); {
    const n = texture(C, vec2(mk.z.mul(2), mk.x.mul(3).add(rp.z))).r, tooth = smoothstep(0.5, 0.9, mk.y), flesh = smoothstep(1.5, 1.9, mk.y);
    const hc = mix(vec3(0.03, 0.022, 0.02), vec3(0.4, 0.27, 0.15), smoothstep(0.25, 1.05, mk.x.add(n.sub(0.5).mul(0.35))));
    const tc = mix(vec3(0.42, 0.27, 0.13), vec3(0.82, 0.74, 0.58), smoothstep(0, 0.55, mk.x));
    horns.colorNode = mix(mix(hc, tc, tooth), vec3(0.34, 0.035, 0.04).mul(n.add(0.5)), flesh);
    horns.roughnessNode = mix(n.mul(0.25).add(0.36), float(0.22), tooth);
    horns.emissiveNode = vec3(1, 0.22, 0.03).mul(U.heat).mul(flesh).mul(0.6);
  }

  /* 날개막: 얇아서 해가 비친다 */
  const wing = std({ side: THREE.DoubleSide }); {
    const s = mk.x, t = mk.y, edge = min4(s), n1 = texture(C, rp.xz.mul(0.22)), n2 = texture(C, rp.xz.mul(vec2(0.3, 0.5)).add(n1.rg.mul(0.1)));
    const vein = smoothstep(0.62, 0.95, n2.b).mul(0.38), wr = sin(s.mul(26).add(n1.r.mul(7))).mul(0.5).add(0.5);
    const tint = mix(vec3(0.13, 0.014, 0.012), vec3(0.34, 0.06, 0.022), n1.g.mul(0.7).add(t.mul(0.35)));
    const col = mix(tint, vec3(0.03, 0.01, 0.012), saturate(vein.add(smoothstep(0, 0.1, edge).oneMinus().mul(0.55)).add(smoothstep(0.94, 1, t).mul(mk.w).mul(0.5))));
    wing.colorNode = col.mul(0.5).mul(wr.mul(0.18).add(0.86)); wing.roughnessNode = n1.r.mul(0.15).add(0.72);
    const N = normalView;
    wing.normalNode = normalize(N.add(tilt(rp.xz.mul(1.4), texture(C, rp.xz.mul(1.4)).rg.sub(0.5).mul(0.16))));
    const back = smoothstep(-0.25, 1, dot(N.negate(), U.sun));
    wing.emissiveNode = col.mul(back).mul(vec3(2.3, 1.5, 0.9)).mul(vein.oneMinus());
    wing.positionNode = positionLocal.add(normalLocal.mul(mk.z.mul(U.billow)));
  }

  /* 눈 */
  const eye = std({ roughness: 0.06 }); {
    const p = positionLocal.mul(1 / 0.088), r = p.xy.length(), front = smoothstep(0, 0.2, p.z), fib = texture(C, vec2(p.y.atan(p.x).mul(0.5), r.mul(0.25))).r;
    const slit = smoothstep(0.09, 0.15, abs(p.x).add(p.y.mul(p.y).mul(0.24))), iris = smoothstep(0.74, 0.86, r).oneMinus().mul(front);
    const ic = mix(vec3(1, 0.62, 0.08), vec3(0.75, 0.1, 0.01), smoothstep(0.15, 0.8, r)).mul(fib.add(0.5));
    eye.colorNode = mix(vec3(0.02, 0.008, 0.006), ic, iris.mul(slit)); eye.emissiveNode = ic.mul(iris).mul(slit).mul(U.heat.mul(1.6).add(0.55));
  }
  return { skin, horns, wing, eye, C };
}
const min4 = s => s.min(s.oneMinus());
