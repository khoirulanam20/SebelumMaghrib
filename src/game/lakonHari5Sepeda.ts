import { PLACES, TEMPAT, diTapak } from '../world/layout';
import { rangka } from './lakonKerangka';
import type { Lakon } from './sutradara';
import { LETAK } from './tokoh';

// Hari 5, adegan A sampai E: rak kosong, dadah, kalah motor, sepeda Bapak, dan punya kamu. ISI SEMENTARA untuk pekerja A: ganti `rangka(...)` dengan adegan sungguhan.
// Yang diharapkan game: nama adegannya tetap (dipanggil langkah di cerita.ts), kalimatnya persis (rekaman dicari dari teksnya), dan bidikan pertamanya punya kamera.
const W = TEMPAT.warung, G = TEMPAT.gudang, dw = (u: number, v: number) => diTapak(W, u, v), dg = (u: number, v: number) => diTapak(G, u, v);
const DI_WARUNG = { farel: { di: dw(0.7, 2.1), hadap: dw(0.5, 0) }, pemeran: { Mbah: { ...dw(0.62, 0.45), yaw: W.rot } }, kamera: dw(2.5, 3), tembus: true };
const O = LETAK.mangkal, DI_GUDANG = { farel: { di: dg(-0.7, 2.6), hadap: dg(0.8, 2.3) }, kamera: dg(-0.4, 5.6) };

export const HARI5_SEPEDA: Record<string, Lakon> = {
  /** A. Mbah menyerahkan buku utang. */
  rakKosong: rangka({ ...DI_WARUNG, kata: [['Mbah', 'Berasnya tinggal dua karung. Uang belanjanya kurang.'], ['Mbah', 'Kamu bantu Mbah nagih, ya. Tiga orang aja.'], ['Farel', 'Aku yang nagih, Mbah? Sendirian?'], ['Mbah', 'Ditagih yang tegas, Le. Tapi jangan sampai bikin orang malu.'], ['Mbah', 'Mulai dari Mas Yanto. Empat ribu. Kemarin penumpangnya ramai, orang pulang Natalan.']] }),
  /** B. Mas Yanto kabur. Acara `yantoKabur` memanggil Pelarian (pelarian.ts, pekerja B); sesudah adegan ia sudah tidak ada di pangkalan. */
  dadah: rangka({ farel: { di: { x: O.x + Math.sin(O.yaw + 0.7) * 2.2, z: O.z + Math.cos(O.yaw + 0.7) * 2.2 }, hadap: O }, pemeran: { 'Mas Yanto': { x: O.x, z: O.z, yaw: O.yaw } }, kamera: { x: O.x + Math.sin(O.yaw - 0.5) * 4.6, z: O.z + Math.cos(O.yaw - 0.5) * 4.6 }, sepi: true, akhir: 'yantoKabur',
    kata: [['Farel', 'Mas Yanto, aku disuruh Mbah...'], ['Mas Yanto', 'Waduh, buku itu... Aku ada penumpang! Dadah!'], ['Farel', 'Yah... kabur. Cepat banget lagi.']] }),
  /** C. Mbah mengajak ke gudang. Sesudahnya Mbah memandu dari depan warung, dan warungnya ditutup papan. */
  kalahMotor: rangka({ ...DI_WARUNG, kata: [['Farel', 'Mas Yanto kabur, Mbah. Naik motor.'], ['Mbah', 'Kakimu nggak bakal menang lawan motor, Le. Sini, ikut Mbah.']] }),
  /** D. Gudang dibuka. Langsung disambung kegiatan `betulkan` di frame yang sama. */
  sepedaBapak: rangka({ ...DI_GUDANG, pemeran: { Mbah: LETAK.depanGudang }, kata: [['Mbah', 'Ini sepeda bapakmu, waktu dia seumur kamu.'], ['Farel', 'Bapak pernah jatuh juga, Mbah?'], ['Mbah', 'Di selokan depan itu. Tiga kali.'], ['Mbah', 'Bannya kempis, rantainya lepas. Kamu pompa, Mbah yang pegangin.']] }),
  /** E. Sepedanya jadi milik Farel. Sejak langkah ini `sepedaFarelAda` benar. */
  punyaKamu: rangka({ ...DI_GUDANG, pemeran: { Mbah: LETAK.depanGudang, Rizky: LETAK.rizkyLatihan }, kata: [['Mbah', 'Nah. Sekarang punya kamu. Dirawat, ya.'], ['Rizky', 'Wih, sepeda! Ayo, Rel, aku lihatin dari sini!', { x: PLACES.belajar.x - 11, z: PLACES.belajar.z }]] }),
};
