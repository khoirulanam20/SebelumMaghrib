import { OBROLAN, SITUASI } from './kalimat';
import type { GameState } from './state';

// Memilih kalimat tanpa mengulang: semua kalimat sebuah situasi terpakai dulu, urutannya acak, dan yang terakhir tidak langsung diulang. Diingat antar hari di `s.ucap`.
export type Ucapan = [siapa: string, teks: string];
/** Per situasi: yang terakhir dipakai, lalu semua yang sudah terpakai di putaran ini. */
export type CatatanUcap = Record<string, number[]>;
const MAKS = 60;
const sidik = (t: string) => { let h = 7; for (let i = 0; i < t.length; i++) h = (Math.imul(h, 31) + t.charCodeAt(i)) >>> 0; return h % 1e7; };
/** `dulu` = yang cocok dengan kejadian hari ini: dipakai lebih dulu selama belum terpakai di putaran ini. */
function pilih<T>(s: GameState, kunci: string, isi: readonly T[], teks: (q: T) => string, dulu: readonly T[] = [], acak = Math.random): T {
  const [akhir = -1, ...sudah] = s.ucap[kunci] ?? [], semua = [...dulu, ...isi], no = new Map(semua.map((q) => [q, sidik(teks(q))])), baru = (a: readonly T[]) => a.filter((q) => !sudah.includes(no.get(q)!) && (no.get(q) !== akhir || semua.length === 1)); let pakai = sudah, calon = baru(dulu); if (!calon.length) calon = baru(isi);
  if (!calon.length) { pakai = sudah.filter((h) => !semua.some((q) => no.get(q) === h)); const lain = semua.filter((q) => no.get(q) !== akhir); calon = lain.length ? lain : semua; }
  const q = calon[Math.min(calon.length - 1, Math.floor(acak() * calon.length))], h = no.get(q)!; s.ucap[kunci] = [h, ...[...pakai, h].slice(-MAKS)]; return q;
}
export const pilihKalimat = (s: GameState, kunci: string, kalimat: readonly string[], dulu: readonly string[] = []): string => pilih(s, kunci, kalimat, (q) => q, dulu);
export const pilihObrolan = (s: GameState, kunci: string, isi: readonly Ucapan[][], dulu: readonly Ucapan[][] = []): Ucapan[] => pilih(s, kunci, isi, (q) => q[0][1], dulu);
/** Isian yang rusak dibuang; simpanan lama belum punya apa-apa. */
export function rapikanUcap(d: unknown): CatatanUcap {
  const a: CatatanUcap = {}; if (!d || typeof d !== 'object' || Array.isArray(d)) return a;
  for (const [k, v] of Object.entries(d)) if (Array.isArray(v) && v.length && v.every((q) => Number.isInteger(q) && q >= 0)) a[k] = v.slice(0, MAKS + 1); return a;
}

// ---------- kumpulan kalimat ----------
// Kalimat lama yang sudah terekam ikut di kumpulannya, jadi kalimat baru menambah, bukan mengganti.
const S = SITUASI;
export const TELAT = 'Nasinya udah Mbah angetin lagi. Ayo, makan dulu.', BUKA_PERTAMA = 'Nah, duduk sini, Le. Nasi gorengnya masih anget.', TUTUP_PERTAMA: Ucapan[] = [['Farel', 'Enak banget, Mbah!'], ['Mbah', 'Dihabisin, ya. Habis ini Mbah buka warung.']];
export const KUMPULAN = {
  sarapanBuka: ['Sarapan dulu, Le. Perut kosong itu gampang marah.', ...S.sarapanBuka], malamBuka: ['Makan yang banyak, Le. Seharian lari terus.', ...S.malamBuka], siang: ['Asyik, ada sayur asem!', ...S.siang],
  mbahPagi: [...S.mbahPagi, ...S.mbahSiang], mbahSiang: S.mbahSiang, mbahPamit: ['Udah sore, mandi dulu sana!', ...S.mbahSore], mbahIzin: S.mbahIzin, mbahMalam: S.mbahMalam, mbahTegur: S.mbahTegur,
  warungTanya: ['Mau jajan apa, Le?', S.warungSambut[0]], warungSambut: ['Mau jajan apa, Le?', ...S.warungSambut], warungPas: ['Pas. Makasih, ya, Le.', ...S.warungPas], batas: ['Kata Mbah nggak boleh ke sana.', ...S.batas], maafTabrak: S.maafTabrak,
  ranggaAwal: ['Tendanganmu masih jelek. Tapi datang terus aja.', 'Sandalmu masih utuh, nggak?', ...S.ranggaAwal], ranggaMalam: ['Tuh kan, malam lebih seru!', ...S.ranggaMalam], ranggaMarkas: ['Woi, Rel! Sini!', 'Nah, ini dia anak markas!', ...S.ranggaMarkas],
  ranggaTolak: ['Eh, si tamu. Masih takut sama Mbah?', 'Nggak mau ambil permen, ya nggak apa-apa. Main bola tetap boleh.', 'Kamu tuh aneh, Rel. Tapi berani.', 'Permen di warung Mbahmu masih banyak, kan? Bercanda, Rel!'],
  dafaAwal: ['Sandalnya diikat pakai karet, biar nggak terbang lagi!', ...S.dafaAwal], dafaTolak: ['Cieee, cucu kesayangan Mbah!', ...S.dafaTolak], dafaMarkas: ['Petasan baru. Yang ini bunyinya dua kali. Kayaknya.', ...S.dafaMarkas],
  nabilaSiang: ['Kalau mau main kelereng lagi, gacukmu bawa sendiri.', ...S.nabilaSiang], nabilaSore: ['Aku pulang. Kamu juga harusnya pulang.', ...S.nabilaSore], yanto: ['Ojek, ojek! Eh, Farel!', ...S.yanto],
  rtPagi: ['Pagi, Farel! Rajin sekali.', ...S.rtPagi], rtSiang: ['Eh, Farel! Main ke mana hari ini?', ...S.rtSiang],
} satisfies Record<string, string[]>;
/** Pagi dan siang sebagian kalimatnya sama, jadi catatannya satu. */
export const kataAcak = (s: GameState, n: keyof typeof KUMPULAN) => pilihKalimat(s, n === 'mbahPagi' ? 'mbahSiang' : n, KUMPULAN[n]);
const SARAPAN: Ucapan[][] = [TUTUP_PERTAMA, ...OBROLAN.sarapan], MALAM: Ucapan[][] = [[['Mbah', 'Tadi main ke mana aja, Le? Cerita sama Mbah.'], ['Farel', 'Banyak, Mbah! Sampai lupa capek.']], [['Mbah', 'Ambil lagi ikannya. Mbah udah kenyang lihat kamu makan.'], ['Farel', 'Enak banget, Mbah!']], ...OBROLAN.malam];
/** Obrolan makan malam yang menyambung ke kejadian hari ini. */
const MALAM_INI: [kunci: string, kalau: (s: GameState) => boolean][] = [['malamLuka', (s) => s.hariIni.includes('celaka')], ['malamIkan', (s) => !!s.ikan], ['malamWarung', (s) => s.hariIni.includes('jagaWarung')], ['malamBola', (s) => s.hariIni.includes('mainBola')]];
export interface KataMakan { buka: string; obrolan: Ucapan[] }
/** Pembuka dan obrolan untuk satu kali makan. Siang hari Farel makan sendiri. */
export function kataMakan(s: GameState, m: 'sarapan' | 'siang' | 'malam', { telat = false, pertama = false, /** Obrolannya diganti percakapan lain. */ bukaSaja = false, /** Tidak ada Mbah di meja. */ sendiri = false } = {}): KataMakan {
  if (m === 'siang') return { buka: kataAcak(s, 'siang'), obrolan: [] };
  if (sendiri) return { buka: '', obrolan: [] };
  if (m === 'sarapan') return pertama ? { buka: BUKA_PERTAMA, obrolan: TUTUP_PERTAMA } : { buka: kataAcak(s, 'sarapanBuka'), obrolan: pilihObrolan(s, 'sarapan', SARAPAN) };
  return { buka: telat ? TELAT : kataAcak(s, 'malamBuka'), obrolan: bukaSaja ? [] : pilihObrolan(s, 'malam', MALAM, MALAM_INI.filter(([, kalau]) => kalau(s)).flatMap(([k]) => OBROLAN[k])) };
}
/** Semua kalimat yang bisa keluar dari sini, untuk alat pemeriksa. */
export const SEMUA_PILIHAN = (): string[] => [TELAT, BUKA_PERTAMA, ...Object.values(KUMPULAN).flat(), ...Object.values(SITUASI).flat(), ...[...SARAPAN, ...MALAM, ...Object.values(OBROLAN).flat()].flat().map(([, t]) => t)];
