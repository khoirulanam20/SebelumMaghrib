import * as THREE from 'three';
import { mainkan } from '../core/audio';
import { BUDI, diTapak } from '../world/layout';
import { KASUR_ATAS, SELIMUT } from './lakonHari2';
import type { Lakon, P3 } from './sutradara';

// Pergantian hari: Farel naik ke kasur, malamnya lewat cepat di atas rumah Mbah sambil kalimat Buku Tulisnya ditulis, lalu ia bangun. Tidak ada layar gelap.
const k2 = (u: number, v: number) => diTapak(BUDI, u, v), k3 = (u: number, y: number, v: number): P3 => { const p = k2(u, v); return [p.x, y, p.z]; }, halus = (t: number) => { const u = Math.max(0, Math.min(1, t)); return u * u * (3 - 2 * u); };
/** Sesudah badannya rebah, kedua tangannya menarik selimut dari perut sampai dada. Seirama dengan `Kamar.rebah`. */
export const REBAH = { duduk: 0.9, baring: 1.15, tarik: [2.25, 3.15] as const };
const tepi = (s: 1 | -1) => (t: number): P3 => k3(SELIMUT.u + s * 0.12, KASUR_ATAS + 0.33, -1.8 - 0.42 * halus(t / (REBAH.tarik[1] - REBAH.tarik[0])));
export const TIDUR: Lakon = {
  farel: { hadap: k2(0, 0), diam: true }, langsung: true, potong: true, pemeran: {},
  babak: [
    { lama: 4.3, acara: [[0, 'rebah'], [4, 'pulas']], kamera: { dari: k3(-1.42, 1.62, -0.95), ke: k3(-1.66, 1.6, -1.35), lihat: k3(-2.62, 1.02, -2.0), lihatKe: k3(-2.85, 0.86, -2.25), fov: 52, fovKe: 46, lama: 4.4 },
      isyarat: [{ siapa: 'Farel', klip: 'menguap' }, { t: REBAH.duduk - 0.1, siapa: 'Farel', klip: null }, { t: REBAH.tarik[0], siapa: 'Farel', raih: tepi(-1), raihKiri: tepi(1) }, { t: 3.1, siapa: 'Farel', merem: true }] }, // tangannya tetap di atas selimut
  ],
};
/** Pagi biasa, tanpa kejadian apa-apa. */
export const BANGUN: Lakon = {
  farel: { hadap: k2(0, 0), diam: true }, langsung: true, pemeran: {}, awal: [{ siapa: 'Farel', merem: true }],
  babak: [
    { lama: 2.5, acara: [[0, 'tidur'], [1.35, 'dudukDiKasur']], kamera: { dari: k3(-1.5, 1.6, -1.15), ke: k3(-1.42, 1.62, -0.95), lihat: k3(-2.85, 0.86, -2.25), lihatKe: k3(-2.5, 1.05, -2.0), fov: 46, fovKe: 52, lama: 2.6 }, isyarat: [{ t: 0.8, siapa: 'Farel', merem: false }] },
    { lama: 3.15, acara: [[0.15, 'turunKasur']], kamera: { dari: k3(-1.62, 1.72, 0.62), ke: k3(-1.75, 1.8, 0.8), lihat: k3(-2.15, 0.95, -1.95), fov: 46, lama: 3.4 }, isyarat: [{ t: 1.2, siapa: 'Farel', klip: 'pungut' }, { t: 1.95, siapa: 'Farel', klip: null }] },
    { lama: 0.1, acara: [[0, 'bangun']] },
  ],
};

const LAMA = 7.6, PAGI = 30.4;
/** Kamera di halaman samping, menengadah: atap rumah Mbah di bawah dan langit timur di atasnya. Halamannya di luar bingkai, jadi orang yang sudah bangun tidak ikut terlihat. */
const DARI = k3(-6.2, 1.5, 6.4), KE = k3(-5.6, 1.7, 6.0), LIHAT = k3(1.2, 5.3, -0.6), LIHAT_KE = k3(1.4, 5.0, -0.6);
const M = new THREE.Matrix4(), A = new THREE.Vector3(), B = new THREE.Vector3(), antara = (o: THREE.Vector3, a: P3, b: P3, k: number) => o.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k);

/** Malam yang lewat cepat. Hanya langit, cahaya, dan bunyinya yang berjalan; orang-orangnya sudah di tempat paginya. */
export class MalamCepat {
  aktif = false; jam = 0; private t = 0; private dari = 22; private kokok = 0; private e = document.createElement('div'); private kata: { q: HTMLElement; a: number; l: number }[] = [];
  constructor(private c: THREE.PerspectiveCamera, private usai: () => void) { this.e.id = 'malam-cepat'; this.e.innerHTML = '<small></small><p></p>'; document.getElementById('hud')!.append(this.e); }
  /** `dari` = jam tidurnya. `tulis` = kalimat Buku Tulis hari yang baru lewat. */
  mulai(dari: number, hari: number, tulis: string) {
    Object.assign(this, { aktif: true, t: 0, dari: dari < 5 ? dari + 24 : Math.max(dari, 18.6), kokok: 0 }); this.jam = this.dari % 24; const [s, p] = this.e.children;
    s.textContent = tulis ? `Buku Tulis, hari ${hari}` : ''; let n = 0; this.kata = []; const jumlah = tulis.length || 1;
    p.replaceChildren(...tulis.split(' ').map((k) => { const q = document.createElement('span'); q.textContent = k + ' '; this.kata.push({ q, a: 0.9 + (n / jumlah) * 3.2, l: 0.1 + (k.length / jumlah) * 3.2 }); n += k.length + 1; return q; })); this.tulis();
    this.e.classList.remove('usai'); this.e.classList.toggle('on', !!tulis); this.kamera();
  }
  update(dt: number) {
    if (!this.aktif) return; this.t += dt; const u = this.t / LAMA, k = 0.35 * u + 0.65 * halus(u), j = this.dari + (PAGI - this.dari) * Math.min(1, k), lalu = this.kokok; this.jam = j % 24;
    if (j > 28.9) this.kokok = 1; if (j > 29.9) this.kokok = 2; if (this.kokok > lalu) mainkan('jago', { vol: this.kokok === 1 ? 0.14 : 0.24 });
    this.tulis(); if (u > 0.9) this.e.classList.add('usai'); this.kamera(); if (this.t >= LAMA) this.selesai();
  }
  /** Katanya muncul dari kiri ke kanan seperti sedang ditulis. */
  private tulis() { for (const { q, a, l } of this.kata) { const k = Math.max(0, Math.min(1, (this.t - a) / l)); q.style.clipPath = k < 1 ? `inset(-20% ${(1 - k) * 100}% -20% 0)` : ''; } }
  kamera() { const k = halus(this.t / LAMA), { c } = this; antara(A, DARI, KE, k); antara(B, LIHAT, LIHAT_KE, k); c.position.copy(A); c.quaternion.setFromRotationMatrix(M.lookAt(A, B, THREE.Object3D.DEFAULT_UP)); c.fov = 52; c.updateProjectionMatrix(); c.updateMatrixWorld(); }
  /** Sampai pagi sekarang juga. */
  lewati() { if (this.aktif && this.t > 0.5) this.selesai(); }
  private selesai() { if (this.t === Infinity) return; this.t = Infinity; this.e.classList.add('usai'); this.usai(); }
  tutup() { this.aktif = false; this.e.classList.remove('on', 'usai'); }
}
