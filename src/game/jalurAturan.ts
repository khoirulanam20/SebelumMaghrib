import { TEMPAT, diTapak, type P2 } from '../world/layout';
import type { Misi } from './misi';
import type { GameState } from './state';
import { LETAK, type Tempat } from './tokoh';

// Side quest yang hanya muncul menurut posisi timbangan. Tanpa Three.js. Ditemukan seperti side quest lain, lihat sampingan.ts.
/** Lebih dari ini ke arahnya, orangnya datang. Kalau posisinya kembali ke tengah sebelum diambil, ia tidak datang. */
export const AMBANG_JALUR = 10;
/** 1 = jalur jujur, -1 = jalur geng. */
export const JALUR: Record<string, 1 | -1> = { jagaMarkas: -1 };
const diJalur = (s: GameState, id: string) => s.timbangan * JALUR[id] > AMBANG_JALUR;

// ---------- Jaga Markas ----------
/** u ke kanan gubuknya, v ke depan. */
export const mk = (u: number, v: number): P2 => diTapak(TEMPAT.markas, u, v);
const menghadap = (a: P2, b: P2): Tempat => ({ ...a, yaw: Math.atan2(b.x - a.x, b.z - a.z) });
/** Anaknya bersembunyi di balik rumpun bambu, mengendap ke samping markas, lalu ketahuan di dekat papannya. */
export const LAYANGAN = { sembunyi: menghadap(mk(4.7, 12.2), mk(6.3, 7.4)), jalur: [mk(6.5, 10.4), mk(6.3, 7.4), mk(5.5, 4.3)], /** Berhenti dan mengintip di titik jalur ini. */ intip: 1, ketahuan: menghadap(mk(4.55, 4.75), mk(3.3, 5)) };
const bubar: [number, string] = [16.75, 'Sudah sore. Dafa mau pulang.'], TANPA_RANGGA = { Rangga: null, Dafa: LETAK.markas.Dafa };

export const SAMPINGAN_JALUR: Record<string, Misi> = {
  jagaMarkas: {
    judul: 'Jaga Markas', buka: (s) => (s.tamat.markas ?? Infinity) < s.day && s.pilih['markas.tantangan'] !== 'tolak' && diJalur(s, 'jagaMarkas'), butuh: ['Rangga', 'Dafa'], gambar: 'permen',
    catatan: (s) => (s.pilih['jagaMarkas.lewat'] === 'minta' ? 'Aku jaga markas. Ada anak kecil mau ambil layangan, terus kelerengnya kuminta. Cuma satu. Tapi itu satu-satunya punya dia.' : 'Aku jaga markas. Ada anak kecil mau ambil layangan. Kubiarin lewat. Rangga malah nggak marah.'),
    langkah: {
      jalan: { jam: 7, sampai: bubar, tugas: () => 'Jaga markas bareng Dafa', di: () => mk(0, 3), letak: TANPA_RANGGA, tiba: { r: 6, adegan: 'jagaMulai', kata: [] } },
      jaga: { jam: 7, sampai: bubar, tugas: () => 'Jaga markas. Cari siapa yang mengendap-endap', di: () => mk(0, 3), letak: TANPA_RANGGA, warga: { 'Anak kecil': { look: 'anakKecil', di: LAYANGAN.sembunyi } }, kegiatan: { nama: 'jagaMarkas', r: 9 } },
      lewat: {
        tugas: () => 'Bicara sama anak itu', di: () => mk(3.3, 5), letak: TANPA_RANGGA, warga: { 'Anak kecil': { look: 'anakKecil', di: LAYANGAN.ketahuan } },
        tiba: { r: Infinity, adegan: 'anakLewat', kata: [], pilih: { tanya: ['Farel', 'Aku bilang apa, ya?'], opsi: { minta: { teks: 'Minta kelerengnya', bobot: -6, efek: (s) => { s.kelereng++; } }, biarkan: { teks: 'Biarkan dia lewat', bobot: 6 } } } },
      },
    },
  },
};
