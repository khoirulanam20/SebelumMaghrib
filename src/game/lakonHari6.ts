import { PLACES, PUSAT, TEMPAT, diTapak } from '../world/layout';
import { rangka, type Rangka } from './lakonKerangka';
import type { Lakon } from './sutradara';
import { LETAK } from './tokoh';

// Hari 6, adegan K sampai N: nama kedua, ada urusan, sst, dan lapor ke Mbah. ISI SEMENTARA untuk pekerja C: ganti `rangka(...)` dengan adegan sungguhan.
// Yang diharapkan game: nama adegannya tetap (dipanggil langkah di cerita.ts), kalimatnya persis (rekaman dicari dari teksnya), bidikan pertamanya punya kamera, dan `sst` punya satu babak `pilih` serta cabang `tolak`, `terima`, dan `bongkar`.
const W = TEMPAT.warung, B = PUSAT.balai, dw = (u: number, v: number) => diTapak(W, u, v), db = (u: number, v: number) => diTapak(B, u, v);
const DI_WARUNG = { farel: { di: dw(0.7, 2.1), hadap: dw(0.5, 0) }, pemeran: { Mbah: { ...dw(0.62, 0.45), yaw: W.rot } }, kamera: dw(2.5, 3), tembus: true };
const lapor = (...kata: Rangka['kata']): Lakon => rangka({ ...DI_WARUNG, kata: [...kata, ['Mbah', 'Tinggal satu. Besok aja, Le.']] });

export const HARI6: Record<string, Lakon> = {
  /** K. */
  namaKedua: rangka({ ...DI_WARUNG, kata: [['Mbah', 'Hari ini Pak RT, Le. Sepuluh ribu. Pelan-pelan aja ngomongnya.']] }),
  /** L. Pak RT dikelilingi warga (`warga` di cerita.ts). Langsung disambung kegiatan `cariSepi` di frame yang sama. */
  adaUrusan: rangka({ farel: { di: db(1.6, 9), hadap: PLACES.balai }, pemeran: { 'Pak RT': LETAK.balai }, kamera: db(3.4, 10.4), kata: [['Pak RT', 'Nanti dulu, Dek. Bapak lagi ada urusan.']] }),
  /** M. Pak RT menyodorkan dua ribu. Uangnya ditambahkan cerita.ts (`hadiah`), bukan adegannya. */
  sst: rangka({ farel: { di: PLACES.sampingBalai, hadap: LETAK.sampingBalai }, pemeran: { 'Pak RT': LETAK.sampingBalai, ...LETAK.pagarBalai }, kamera: db(8.4, 4), tunggu: [{ siapa: 'Pak RT', klip: 'beri', bawa: 'uang', lihat: 'Farel' }],
    kata: [['Farel', 'Pak, soal utang di warung Mbah.'], ['Pak RT', 'Utang? Sst! Pelan-pelan, Dek. Pelan-pelan.'], ['Pak RT', 'Ini dua ribu buat jajan. Bilang aja Bapak lagi pergi. Ya?']],
    cabang: {
      tolak: [['Farel', 'Maaf, Pak. Uangnya aku kembalikan. Kita ngobrol berdua aja, ya.'], ['Pak RT', 'Kamu benar. Bapak yang salah. Bapak cicil mulai besok.']],
      terima: [['Farel', 'Ya udah... nanti aku bilang Bapak lagi pergi.'], ['Pak RT', 'Nah, anak pintar.']],
      bongkar: [['Farel', 'Pak RT utangnya sepuluh ribu!'], ['Pak RT', 'Astaga! Jangan keras-keras!'], ['Dafa', 'Wih, Pak RT aja dilawan!', db(-3.4, 9.6)]],
    } }),
  /** N. Tiga cara melapor, menurut pilihannya. */
  laporCicil: lapor(['Farel', 'Pak RT mau nyicil, Mbah. Mulai besok.'], ['Mbah', 'Ngomongnya berdua aja, ya? Pinter.']),
  laporPergi: lapor(['Farel', 'Pak RT... lagi pergi, Mbah.'], ['Mbah', 'Pergi? Oh... ya sudah.']),
  laporLunas: lapor(['Farel', 'Lunas, Mbah. Sepuluh ribu.'], ['Mbah', 'Uangnya pas. Tapi Pak RT tadi lewat, nggak mau mampir.']),
};
