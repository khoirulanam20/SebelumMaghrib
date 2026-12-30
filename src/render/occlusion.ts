// Occlusion culling di CPU, tanpa Three.js. Badan bangunan digambar sebagai balok ke peta kedalaman kecil,
// lalu kotak pembungkus tiap benda dites terhadapnya. Semua pembulatan condong ke "terlihat".

/** Balok padat yang menutupi pandangan. Harus sedikit lebih kecil dari dinding aslinya. */
export interface Occluder { x: number; z: number; hw: number; hd: number; rot: number; y0: number; h: number }
/** Diisi `Builder.occlude`. Sengaja terpisah dari `colliders`: bangunan yang terbuka tetap punya tabrakan, tapi tidak menutupi pandangan. */
export const occluders: Occluder[] = [];

export const TERLIHAT = 0, TERTUTUP = 1, DI_LUAR = 2;
const NEAR = 0.12;
/** Empat sudut tiap sisi. Bit 0 = x, bit 1 = y, bit 2 = z. */
const FACES = [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]];
type P3 = [number, number, number];

/** Selubung cembung, berlawanan arah jarum jam. */
function hull(p: P3[]) {
  p.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: P3, a: P3, b: P3) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (q: P3[]) => { const out: P3[] = []; for (const v of q) { while (out.length > 1 && cross(out[out.length - 2], out[out.length - 1], v) <= 0) out.pop(); out.push(v); } out.pop(); return out; };
  const low = half(p); return low.concat(half(p.reverse()));
}

export class OcclusionBuffer {
  /** 1/jarak penutup terdekat di tiap piksel. 0 = kosong. */
  readonly depth: Float32Array; drawn = 0;
  private m: ArrayLike<number> = [];
  constructor(readonly w = 256, readonly h = 144) { this.depth = new Float32Array(w * h); }

  /** `m` = proyeksi x pandangan (urutan kolom). Hanya `max` penutup yang tampak paling besar yang dipakai. */
  draw(list: readonly Occluder[], m: ArrayLike<number>, eye: { x: number; y: number; z: number }, max = 40) {
    this.depth.fill(0); this.m = m; this.drawn = 0;
    const pick: { o: Occluder; size: number }[] = [];
    for (const o of list) {
      const r = Math.hypot(o.hw, o.hd), w = m[3] * o.x + m[7] * ((o.y0 + o.h) / 2) + m[11] * o.z + m[15];
      if (w < -r - o.h) continue; // seluruhnya di belakang kamera
      const d = Math.max(0.5, Math.hypot(o.x - eye.x, o.z - eye.z) - r);
      pick.push({ o, size: (r * (o.h - o.y0)) / (d * d) });
    }
    pick.sort((a, b) => b.size - a.size);
    for (let i = 0; i < pick.length && this.drawn < max; i++) if (this.box(pick[i].o, eye)) this.drawn++;
  }

  private box(o: Occluder, eye: { x: number; y: number; z: number }) {
    const { m, w: W, h: H, depth } = this, s = Math.sin(o.rot), k = Math.cos(o.rot), v: P3[] = [];
    for (let i = 0; i < 8; i++) {
      const lx = i & 1 ? o.hw : -o.hw, y = i & 2 ? o.h : o.y0, lz = i & 4 ? o.hd : -o.hd, x = o.x + k * lx + s * lz, z = o.z - s * lx + k * lz;
      v.push([m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[3] * x + m[7] * y + m[11] * z + m[15]]);
    }
    const out = (f: (q: P3) => boolean) => v.every(f);
    if (out((q) => q[2] < NEAR) || out((q) => q[0] > q[2]) || out((q) => q[0] < -q[2]) || out((q) => q[1] > q[2]) || out((q) => q[1] < -q[2])) return false;
    const dx = eye.x - o.x, dz = eye.z - o.z, ex = k * dx - s * dz, ez = s * dx + k * dz;
    const front = [ez < -o.hd, ez > o.hd, eye.y < o.y0, eye.y > o.h, ex < -o.hw, ex > o.hw];
    const pts: P3[] = [], planes: P3[] = [];
    FACES.forEach((f, fi) => {
      if (!front[fi]) return; // siluet balok seluruhnya terbentuk dari sisi yang menghadap kamera
      const poly: P3[] = [];
      for (let i = 0; i < 4; i++) {
        const a = v[f[i]], b = v[f[(i + 1) % 4]];
        if (a[2] >= NEAR) poly.push(a);
        if (a[2] >= NEAR !== b[2] >= NEAR) { const t = (NEAR - a[2]) / (b[2] - a[2]); poly.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, NEAR]); }
      }
      if (poly.length < 3) return;
      const q = poly.map((c): P3 => [(c[0] / c[2] / 2 + 0.5) * W, (c[1] / c[2] / 2 + 0.5) * H, 1 / c[2]]);
      // 1/jarak berubah lurus di layar, jadi satu sisi cukup diwakili satu bidang
      let best: P3[] | null = null, area = 0;
      for (let i = 1; i < q.length - 1; i++) {
        const [a, b, c] = [q[0], q[i], q[i + 1]], n = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
        if (Math.abs(n) > Math.abs(area)) { area = n; best = [a, b, c]; }
      }
      pts.push(...q);
      if (!best || Math.abs(area) < 1e-3) return;
      const [a, b, c] = best, A = ((b[2] - a[2]) * (c[1] - a[1]) - (c[2] - a[2]) * (b[1] - a[1])) / area, B = ((c[2] - a[2]) * (b[0] - a[0]) - (b[2] - a[2]) * (c[0] - a[0])) / area;
      planes.push([A, B, a[2] - A * a[0] - B * a[1] - (Math.abs(A) + Math.abs(B)) / 2]); // dikurangi setengah piksel: titik terjauh di piksel itu
    });
    if (!planes.length) return false;
    const e = hull(pts); if (e.length < 3) return false;
    let y0 = Infinity, y1 = -Infinity; for (const q of e) { y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
    // hanya piksel yang tertutup penuh yang diisi
    const edges = e.map((a, i): P3 => { const b = e[(i + 1) % e.length], A = a[1] - b[1], B = b[0] - a[0]; return [A, B, -(A * a[0] + B * a[1]) - (Math.abs(A) + Math.abs(B)) / 2]; });
    for (let y = Math.max(0, Math.ceil(y0)), end = Math.min(H, Math.floor(y1)); y < end; y++) {
      const cy = y + 0.5; let a = 0, b = W - 1;
      for (const [A, B, C] of edges) {
        const r = B * cy + C;
        if (Math.abs(A) < 1e-9) { if (r < 0) b = -1; } else if (A > 0) a = Math.max(a, Math.ceil(-r / A - 0.5)); else b = Math.min(b, Math.floor(-r / A - 0.5));
      }
      for (let x = a, i = y * W + a; x <= b; x++, i++) {
        let d = Infinity; for (const p of planes) { const q = p[0] * (x + 0.5) + p[1] * cy + p[2]; if (q < d) d = q; }
        if (d > depth[i]) depth[i] = d;
      }
    }
    return true;
  }

  /** Tes satu kotak pembungkus dalam koordinat dunia terhadap hasil `draw` terakhir. */
  test(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) {
    const { m, w: W, h: H, depth } = this; let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity, near = 0;
    for (let i = 0; i < 8; i++) {
      const x = i & 1 ? x1 : x0, y = i & 2 ? y1 : y0, z = i & 4 ? z1 : z0, w = m[3] * x + m[7] * y + m[11] * z + m[15];
      if (w < NEAR) return TERLIHAT;
      const u = ((m[0] * x + m[4] * y + m[8] * z + m[12]) / w / 2 + 0.5) * W, v = ((m[1] * x + m[5] * y + m[9] * z + m[13]) / w / 2 + 0.5) * H;
      if (u < a) a = u; if (u > b) b = u; if (v < c) c = v; if (v > d) d = v; if (1 / w > near) near = 1 / w;
    }
    if (b < 0 || a >= W || d < 0 || c >= H) return DI_LUAR;
    const u0 = Math.max(0, Math.floor(a)), u1 = Math.min(W - 1, Math.floor(b)), v0 = Math.max(0, Math.floor(c)), v1 = Math.min(H - 1, Math.floor(d));
    for (let v = v0; v <= v1; v++) for (let i = v * W + u0, end = v * W + u1; i <= end; i++) if (depth[i] <= near) return TERLIHAT;
    return TERTUTUP;
  }
}
