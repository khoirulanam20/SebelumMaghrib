import * as THREE from 'three';
import { LUMPUR, kadarLumpur, kaliBasah, type Noda } from '../game/imersiAturan';

/**
 * Lumpur di kaki dan basahnya baju, sebagai lapisan sementara di atas warna titik badannya.
 * Bahan, tekstur, dan warna dasar tokohnya tidak disentuh: angka aslinya disimpan di sini, nodanya dihitung dari angka asli itu, dan begitu nodanya habis angka aslinya dikembalikan persis.
 * Tidak ada gambar, bahan, atau program baru. Angkanya baru ditulis ulang kalau kadarnya bergeser satu tingkat (1/20).
 */
const TINGKAT = 20, KAIN_ATAS = /kaus|baju|rambut|kerudung/, KAIN_BAWAH = /celana|rok/;
interface Simpan { a: THREE.BufferAttribute; asli: ArrayLike<number>; versi: number; tinggi: Float32Array; kain: 0 | 1 | 2; cap: number }

export class LapisNoda {
  private simpan = new Map<THREE.Object3D, Simpan>(); private cap = 0; private periksa = 0; private tinggi = 0;
  constructor(private akar: THREE.Object3D) {}
  /** `n` = kadar yang ditampilkan sekarang. Dipanggil tiap frame; hampir selalu langsung kembali. */
  atur(n: Noda, dt: number) {
    const q = (v: number) => Math.round(Math.max(0, Math.min(1, v)) * TINGKAT), cap = q(n.kotor) * 441 + q(n.bawah) * 21 + q(n.atas);
    if (!cap && !this.cap) return; // bersih dan kering: tidak ada yang dikerjakan
    if (cap === this.cap && (this.periksa -= dt) > 0) return; this.cap = cap; this.periksa = 0.5; // ganti baju di tengah jalan: bagian barunya ikut dalam setengah detik
    const k = q(n.kotor) / TINGKAT, bawah = q(n.bawah) / TINGKAT, atas = q(n.atas) / TINGKAT;
    if (!this.tinggi) this.akar.traverse((o) => { const p = (o as THREE.SkinnedMesh).isSkinnedMesh ? (o as THREE.SkinnedMesh).geometry.attributes.position : null; if (p) for (let i = 0; i < p.count; i++) this.tinggi = Math.max(this.tinggi, p.getY(i)); });
    this.akar.traverse((o) => {
      const m = o as THREE.SkinnedMesh; if (!m.isSkinnedMesh) return; const a = m.geometry.attributes.color as THREE.BufferAttribute | undefined; if (!a || !a.array) return;
      let s = this.simpan.get(m);
      // bagian baru, atau warnanya ditulis ulang pihak lain: yang ada sekarang dianggap warna aslinya
      if (!s || s.a !== a || s.versi !== a.version) {
        const p = m.geometry.attributes.position, t = new Float32Array(p.count); for (let i = 0; i < p.count; i++) t[i] = p.getY(i);
        s = { a, asli: (a.array as Uint16Array).slice(), versi: a.version, tinggi: t, kain: KAIN_ATAS.test(m.name) ? 2 : KAIN_BAWAH.test(m.name) ? 1 : 0, cap: 0 }; this.simpan.set(m, s);
      }
      const basah = s.kain === 2 ? atas : s.kain === 1 ? bawah : 0, kena = k > 0 && s.tinggi.some((y) => y < 0.2 * this.tinggi), capIni = (kena ? q(n.kotor) * 21 : 0) + q(basah); if (capIni === s.cap) return; s.cap = capIni;
      const d = a.array as Uint16Array, l = a.itemSize, penuh = a.normalized ? (d instanceof Uint8Array ? 255 : 65535) : 1, kali = kaliBasah(basah), H = this.tinggi || 1;
      for (let i = 0; i < a.count; i++) {
        const lumpur = kena ? kadarLumpur(s.tinggi[i] / H, k) * 0.8 : 0, j = i * l;
        for (let c = 0; c < 3; c++) d[j + c] = (s.asli[j + c] * (1 - lumpur) + LUMPUR[c] * penuh * lumpur) * kali;
      }
      a.needsUpdate = true; s.versi = a.version;
    });
  }
}
