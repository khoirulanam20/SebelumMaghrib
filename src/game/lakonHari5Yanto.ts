import { PLACES, TEMPAT, diTapak } from '../world/layout';
import { rangka } from './lakonKerangka';
import type { Lakon } from './sutradara';
import { LETAK, hadap } from './tokoh';

// Hari 5, adegan F sampai J: punya sepeda, lagi tidur, cuma jemuran, empat ribu, dan setor ke Mbah. ISI SEMENTARA untuk pekerja B: ganti `rangka(...)` dengan adegan sungguhan.
// Yang diharapkan game: nama adegannya tetap (dipanggil langkah di cerita.ts), kalimatnya persis (rekaman dicari dari teksnya), bidikan pertamanya punya kamera, dan `empatRibu` punya satu babak `pilih` serta cabang `baik` dan `malu`.
const W = TEMPAT.warung, dw = (u: number, v: number) => diTapak(W, u, v), P = PLACES.belajar, J = PLACES.jemuran, Y = LETAK.pangkalan['Mas Yanto'];
const setor = (akhir: string): Lakon => rangka({ farel: { di: dw(0.7, 2.1), hadap: dw(0.5, 0) }, pemeran: { Mbah: { ...dw(0.62, 0.45), yaw: W.rot } }, kamera: dw(2.5, 3), tembus: true, kata: [['Farel', 'Ini, Mbah. Empat ribu.'], ['Mbah', akhir]] });

export const HARI5_YANTO: Record<string, Lakon> = {
  /** F. Mas Yanto lewat di gang. Langsung disambung kegiatan `kejar` di frame yang sama. */
  punyaSepeda: rangka({ farel: { di: P, hadap: { x: P.x - 7, z: P.z } }, pemeran: { 'Mas Yanto': hadap({ x: P.x - 6, z: P.z - 0.3 }, P) }, kamera: { x: P.x + 2.6, z: P.z + 0.9 }, kata: [['Mas Yanto', 'Lho, kok kamu punya sepeda?!', { x: P.x - 2.6, z: P.z + 0.9 }], ['Farel', 'Mas Yanto! Tunggu!', { x: P.x - 3, z: P.z + 0.9 }]] }),
  /** G. Bensinnya habis di pos ronda, lalu pura-pura tidur. */
  lagiTidur: rangka({ farel: { di: PLACES.pakRt, hadap: TEMPAT.pos }, pemeran: { 'Mas Yanto': LETAK.yantoPos }, kamera: diTapak(TEMPAT.pos, 1.8, 4.2), kata: [['Mas Yanto', 'Yah... bensinnya habis.'], ['Mas Yanto', 'Hhhh... Mas Yanto lagi tidur...']] }),
  /** H. Ketahuan di balik jemuran. Sesudahnya ia memandu ke pangkalan. */
  cumaJemuran: rangka({ farel: { di: J, hadap: LETAK.yantoJemuran }, pemeran: { 'Mas Yanto': LETAK.yantoJemuran }, kamera: { x: J.x - 1.6, z: J.z + 2.4 }, kata: [['Farel', 'Mas Yanto! Aku lihat kakinya, lho!'], ['Mas Yanto', 'Nggak ada orang di sini. Cuma jemuran.'], ['Mas Yanto', 'Uangnya di kaleng, di bawah bangku pangkalan. Ayo, ke sana.']] }),
  /** I. Menagih di depan orang. `Bapak 1` dan `Bapak 2` ditaruh langkahnya (`warga` di cerita.ts). */
  empatRibu: rangka({ farel: { di: { x: -8.9, z: 4.9 }, hadap: Y }, pemeran: { ...LETAK.pangkalan, 'Bapak 1': LETAK.bapakPangkalan[0], 'Bapak 2': LETAK.bapakPangkalan[1] }, kamera: { x: -8.6, z: 2.4 }, sepi: true, kata: [['Rangga', 'Baca aja keras-keras di depan orang. Pasti langsung bayar!']], tunggu: [{ siapa: 'Mas Yanto', klip: 'bicaraA', lihat: 'Farel' }],
    cabang: {
      baik: [['Farel', 'Empat ribu, Mas. Hari ini, ya.'], ['Mas Yanto', 'Iya, iya, nyerah! Nih, empat ribu. Gigih banget kamu.']],
      malu: [['Farel', 'Bapak-bapak! Mas Yanto utangnya belum dibayar, nih!'], ['Mas Yanto', 'Aduh, Dek... nggak usah teriak juga.'], ['Rangga', 'Mukanya Mas Yanto! Kamu lihat, nggak?']],
    } }),
  /** J. Setor ke Mbah, menurut pilihannya. */
  setorYanto: setor('Pas. Orangnya masih ketawa, kan?'), setorYantoMalu: setor('Suaramu kedengaran sampai sini, Le.'),
};
