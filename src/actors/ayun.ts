import * as THREE from 'three';

/**
 * Tas, rambut, dan ujung kain tertinggal sedikit dari badannya lalu kembali, seperti tergantung di pegas.
 * Pegasnya dihitung sekali per tokoh, dan titik modelnya digeser di kartu grafis menurut beratnya.
 */
export type Lentur = 'tas' | 'kain';
/** Kekakuan, redaman, dan geseran paling jauh (m). */
const SIFAT: Record<Lentur, [kaku: number, redam: number, maks: number]> = { tas: [17, 0.32, 0.03], kain: [15, 0.3, 0.05] };
const halus = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Seberapa ikut berayun tiap titik (0..1) di tiap bagian, menurut letaknya di model; `luar` = hanya boleh menjauh dari badan. */
const BERAT: Record<string, { luar?: boolean; w: (x: number, y: number, z: number) => number }> = {
  tas: { w: (_, y, z) => halus(-0.115, -0.2, z) * (0.3 + 0.7 * halus(0.74, 0.5, y)) },
  rambut: { w: (x, y, z) => 0.6 * halus(0.25, 0.37, Math.hypot(x, y - 1.03, z + 0.03)) },
  // rambut Farel: poni menempel di dahi, jadi jaraknya dari tengah kepala kecil. Diberi berat sendiri supaya ikut bergoyang bersama jabrik belakangnya.
  jabrik: { w: (x, y, z) => Math.max(0.6 * halus(0.25, 0.37, Math.hypot(x, y - 1.03, z + 0.03)), 0.42 * halus(-0.14, -0.03, z) * halus(1.32, 1.2, y)) }, pendek: { w: (x, y, z) => 0.5 * halus(0.25, 0.34, Math.hypot(x, y - 1.03, z + 0.03)) },
  bob: { luar: true, w: (_, y) => 0.6 * halus(1, 0.84, y) }, kuncir: { w: (_x, _y, z) => 0.3 * halus(-0.24, -0.34, z) }, ekor: { w: (_, y, z) => halus(-0.24, -0.3, z) * halus(1.22, 0.8, y) }, kerudung: { luar: true, w: (_, y) => 0.45 * halus(0.86, 0.72, y) },
  kaus: { luar: true, w: (_, y) => 0.3 * halus(0.53, 0.43, y) }, anak_kaus: { luar: true, w: (_, y) => 0.3 * halus(0.53, 0.43, y) }, kemeja: { luar: true, w: (_, y) => 0.3 * halus(0.86, 0.72, y) }, blus: { luar: true, w: (_, y) => 0.3 * halus(0.86, 0.72, y) },
  anak_rok: { luar: true, w: (_, y) => 0.75 * halus(0.5, 0.3, y) }, rok_panjang: { luar: true, w: (_, y) => 0.6 * halus(0.7, 0.2, y) },
};
/** Apakah bagian ini ikut berayun. */
export const lentur = (bagian: string) => bagian in BERAT;
/** Isi berat ayun satu bagian ke `ke`, empat angka per titik mulai dari titik `mulai`. */
export function isiBerat(bagian: string, p: { count: number; getX(i: number): number; getY(i: number): number; getZ(i: number): number }, ke: Uint8Array, mulai = 0) {
  const b = BERAT[bagian]; if (!b) return; for (let i = 0; i < p.count; i++) { ke[(mulai + i) * 4] = Math.round(b.w(p.getX(i), p.getY(i), p.getZ(i)) * 255); ke[(mulai + i) * 4 + 1] = b.luar ? 255 : 0; }
}
/** Pasang berat ayun di satu bagian yang berdiri sendiri. */
export function beriBerat(g: THREE.BufferGeometry, bagian: string) { if (g.attributes.ayun || !lentur(bagian)) return; const p = g.attributes.position, a = new Uint8Array(p.count * 4); isiBerat(bagian, p, a); g.setAttribute('ayun', new THREE.BufferAttribute(a, 4, true)); }
/** Bahan yang titiknya digeser oleh `nilai`, sesudah tulangnya dihitung. Panggil sesudah pengubah shader lainnya dipasang. */
export function berayun(m: THREE.Material, nilai: THREE.Vector3) {
  const dulu = m.onBeforeCompile, kunci = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    dulu.call(m, s, r); s.uniforms.uAyun = { value: nilai };
    s.vertexShader = 'uniform vec3 uAyun;\nattribute vec4 ayun;\n' + s.vertexShader.replace('#include <skinning_vertex>', '#include <skinning_vertex>\ntransformed += uAyun * ayun.x * mix(1.0, smoothstep(-0.1, 0.6, dot(objectNormal.xz, uAyun.xz) / max(length(uAyun.xz), 1e-4)), ayun.y);');
  };
  m.customProgramCacheKey = () => kunci + 'ayun';
}

const A = new THREE.Vector3(), Q = new THREE.Quaternion();
/** Pegas milik satu tokoh. Geserannya di koordinat tokoh: x kiri, y atas, z depan. */
export class Ayun {
  readonly nilai: Record<Lentur, THREE.Vector3> = { tas: new THREE.Vector3(), kain: new THREE.Vector3() };
  /** Badan condong ke arah percepatannya (radian): ke depan saat mulai lari, ke belakang saat mengerem, dan ke dalam saat berbelok. */ readonly condong = { maju: 0, kiri: 0 };
  private x = { tas: new THREE.Vector3(), kain: new THREE.Vector3() }; private v = { tas: new THREE.Vector3(), kain: new THREE.Vector3() };
  private lalu = new THREE.Vector3(); private laju = new THREE.Vector3(); private naik = 0; private vNaik = 0; private baru = true; private t = Math.random() * 9;
  /** Kembali diam, misalnya selagi jauh dari kamera. */
  diam() { if (this.baru) return; this.baru = true; this.condong.maju = this.condong.kiri = 0; for (const k of ['tas', 'kain'] as const) { this.x[k].set(0, 0, 0); this.v[k].set(0, 0, 0); this.nilai[k].set(0, 0, 0); } }
  /** `naik` = naik turunnya badan di atas kakinya. */
  maju(dt: number, root: THREE.Object3D, naik: number) {
    if (dt <= 0) return; const e = root.parent?.type === 'Scene' ? A.copy(root.position) : A.setFromMatrixPosition(root.matrixWorld), jauh = e.distanceTo(this.lalu);
    if (this.baru || jauh > 1.2 || dt > 0.12) { this.baru = false; this.lalu.copy(e); this.laju.set(0, 0, 0); this.naik = naik; this.vNaik = 0; this.condong.maju *= 0.8; this.condong.kiri *= 0.8; return; }
    // percepatan badan di koordinat tokohnya; lajunya diratakan dulu supaya satu gambar yang tersendat tidak menyentaknya
    const w = 1 - Math.exp(-dt / 0.07), v = e.clone().sub(this.lalu).divideScalar(dt); this.lalu.copy(e); const a = v.sub(this.laju).multiplyScalar(w); this.laju.add(a); a.divideScalar(dt);
    const vn = (naik - this.naik) / dt; a.y = a.y * 0.5 + Math.max(-25, Math.min(25, (vn - this.vNaik) / dt)); this.naik = naik; this.vNaik = vn; this.t += dt;
    root.getWorldQuaternion(Q).invert(); a.applyQuaternion(Q); const c = this.condong, h = 1 - Math.exp(-dt / 0.11), miring = (v: number, b: number) => b * Math.tanh((v * 0.05) / b); c.maju += (miring(a.z, 0.08) - c.maju) * h; c.kiri += (miring(a.x, 0.11) - c.kiri) * h; const maju = A.copy(this.laju).applyQuaternion(Q).z, angin = Math.max(0, Math.abs(maju) - 2.5) * 0.0045 * Math.sign(maju);
    for (const k of ['tas', 'kain'] as const) {
      const [f, redam, maks] = SIFAT[k], x = this.x[k], u = this.v[k], n = Math.ceil(dt / 0.01), h = dt / n, kibar = k === 'kain' ? angin : 0;
      for (let i = 0; i < n; i++) for (const s of ['x', 'y', 'z'] as const) { const ke = s === 'z' ? -kibar * (1 + 0.35 * Math.sin(this.t * 23)) : s === 'x' ? kibar * 0.3 * Math.sin(this.t * 17) : 0; u[s] += ((ke - x[s]) * f * f - 2 * redam * f * u[s] - a[s]) * h; x[s] += u[s] * h; }
      const l = x.length(); this.nilai[k].copy(x).multiplyScalar(l > 1e-5 ? (maks * Math.tanh(l / maks)) / l : 1); if (k === 'tas') this.nilai.tas.z = Math.min(0.003, this.nilai.tas.z); // tasnya tertahan punggung
    }
  }
}
