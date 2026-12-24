// Macht einen Song langsamer, ohne dass er tiefer klingt (WSOLA):
// kurze Stücke werden überlappend neu gesetzt, jedes an der Stelle, die am besten anschließt
export function stretch(L, R, sr, speed) {
  const H = Math.round(sr * 0.021), N = H * 2, tol = Math.round(sr * 0.0095), out = Math.floor(L.length / speed);
  const m = new Float32Array(L.length); for (let i = 0; i < m.length; i++) m[i] = L[i] + R[i];
  const w = new Float32Array(N); for (let i = 0; i < N; i++) w[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N);
  const a = new Float32Array(out), b = new Float32Array(out);
  const score = (p, q, st) => { let s = 0, e = 1e-6; for (let i = 0; i < H; i += st) { const x = m[p + i]; s += x * m[q + i]; e += x * x; } return s / Math.sqrt(e); };
  let prev = 0;
  for (let k = 0; k * H + N < out; k++) {
    const ideal = Math.round(k * H * speed); let pos = ideal;
    if (k) {
      const want = prev + H, lo = Math.max(0, ideal - tol), hi = Math.min(L.length - N - 1, ideal + tol); if (hi <= lo || want + H >= L.length) break;
      let best = -Infinity; pos = lo;
      for (let p = lo; p <= hi; p += 8) { const s = score(p, want, 8); if (s > best) { best = s; pos = p; } }
      const c = pos; for (let p = Math.max(lo, c - 7); p <= Math.min(hi, c + 7); p++) { const s = score(p, want, 4); if (s > best) { best = s; pos = p; } }
    }
    const o = k * H; for (let i = 0; i < N; i++) { a[o + i] += L[pos + i] * w[i]; b[o + i] += R[pos + i] * w[i]; }
    prev = pos;
  }
  return { L: a, R: b };
}
