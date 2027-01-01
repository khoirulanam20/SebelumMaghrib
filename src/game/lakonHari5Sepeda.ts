import { WARGA as LOOKS } from '../actors/warga';
import { AWAL_TUNTUN, KELUAR, LETAK_BETULKAN, LUAR_V, PINTU, TUNTUN, setangDituntun } from '../world/gudangLetak';
import { TEMPAT, diTapak, walkHeight, type P2 } from '../world/layout';
import { BUKU, bukuDi } from './lakonHari2';
import type { Isyarat, Lakon, P3 } from './sutradara';
import { LETAK } from './tokoh';

// Hari 5, adegan A sampai E: rak kosong, dadah, kalah motor, sepeda Bapak, dan punya kamu. Tinggi (y) di sini dihitung dari tanah.
const halus = (t: number) => { const u = Math.max(0, Math.min(1, t)); return u * u * (3 - 2 * u); }, naik = (p: P2, y: number): P3 => [p.x, walkHeight(p.x, p.z) + y, p.z];
const W = TEMPAT.warung, dw = (u: number, v: number) => diTapak(W, u, v), w3 = (u: number, y: number, v: number): P3 => { const p = dw(u, v); return [p.x, y, p.z]; };
const G = TEMPAT.gudang, dg = (u: number, v: number) => diTapak(G, u, v), g3 = (u: number, y: number, v: number) => naik(dg(u, v), y);
/** Pangkalan ojek: sumbu v ke arah jalan, sumbu u ke barat. */
const O = LETAK.mangkal, om = (u: number, v: number) => diTapak({ x: O.x, z: O.z, rot: O.yaw }, u, v), o3 = (u: number, y: number, v: number) => naik(om(u, v), y);
const TULIS = dw(0.62, 0.45), BELI = dw(0.7, 1.78), BUKU_AKHIR = bukuDi(BUKU.lama), ambilBuku = (): P3 => w3(BUKU_AKHIR.u + 0.03, BUKU.tinggi + 0.04, BUKU_AKHIR.v - 0.05);
/** Tempat Farel berhenti di samping warung, menghadap pangkalan di seberang jalan, dan `n` meter dari sana ke arah pangkalan. */
const LUAR = dw(-1, 3.05), menuju = (n: number): P2 => { const x = O.x - LUAR.x, z = O.z - LUAR.z, l = Math.hypot(x, z); return { x: LUAR.x + (x / l) * n, z: LUAR.z + (z / l) * n }; };
/** Mbah menggeser kaleng di rak: tangannya maju, menyamping, lalu ditarik. */
const geserKaleng = (u: number) => (t: number): P3 => w3(u + 0.22 * halus((t - 0.35) / 0.7), 1.3, -0.78 + 0.12 * halus((t - 1.05) / 0.3));
/** Tepi pintu gudang yang sedang ditarik, `t` detik sesudah mulai terbuka. */
const tepiPintu = (t: number): P3 => { const a = PINTU.buka * halus(t / PINTU.lama); return g3(PINTU.u - 0.92 * Math.cos(a), 0.98, PINTU.v + 0.92 * Math.sin(a) + 0.05); };
/** Tangan di sepeda: mengusap sadelnya di dalam gudang, melapnya di luar, dan menepuknya. */
const usap = (t: number): P3 => g3(-0.22 + Math.sin(t * 2.4) * 0.07, 0.63, -0.42), lap = (t: number): P3 => g3(-0.38 + (t * 0.2) % 0.62 + Math.sin(t * 9) * 0.06, 0.6 + Math.sin(t * 4.5) * 0.05, LUAR_V + 0.06), tepuk = (t: number): P3 => g3(-0.2, 0.68 + 0.2 * Math.max(0, Math.sin(t * 5.2)), LUAR_V - 0.02);
const setang = (x: number) => (t: number): P3 => setangDituntun(t, x), diam = (x: number) => (): P3 => setangDituntun(KELUAR.lama, x), saku = (): P3 => g3(0.62, 0.72, 2.24), keKaleng = w3(-0.2, 1.1, 0.8);
/** Papan warung ditahan dan didorong ke relnya, lalu palangnya dinaikkan. */
const papan = (t: number): P3 => w3(-0.42 + Math.sin(t * 2.6) * 0.32, 1.72, 1.52), palang = (t: number): P3 => w3(-0.1, 1.0 + 0.72 * halus(t / 0.55), 1.46);
const peluk: Isyarat = { siapa: 'Farel', klip: 'lipatTangan', bawa: 'bukuUtang' }, KEJAR: P2 = { x: O.x + 4.4, z: 3.9 }, HALAMAN: P2 = { x: LETAK.rizkyBelajar.x, z: LETAK.rizkyBelajar.z }, JAUH = [O.x + 30, 1, 0] satisfies P3;

export const HARI5_SEPEDA: Record<string, Lakon> = {
  /** A. Mbah menyerahkan buku utang. */
  rakKosong: {
    farel: { di: dw(2.6, 3.4), hadap: TULIS }, langsung: true, tembus: true, pemeran: { Mbah: { ...dw(0.45, -0.3), yaw: W.rot + Math.PI } }, awal: [{ siapa: 'Mbah', mood: 'sedih', lihat: w3(0.4, 1.3, -0.95), raih: geserKaleng(0.2) }, { siapa: 'Farel', lihat: 'Mbah' }],
    babak: [
      { lama: 3.4, kamera: { dari: w3(-0.75, 1.42, -1.12), ke: w3(-0.05, 1.42, -1.1), lihat: w3(0.45, 1.2, 0.6), lihatKe: w3(0.8, 1.15, 1.2), fov: 54, lama: 3.6 }, isyarat: [{ t: 0.3, siapa: 'Farel', ke: BELI, laju: 1.5, hadap: TULIS }, { t: 1.6, siapa: 'Mbah', raih: geserKaleng(0.62) }, { t: 3, siapa: 'Mbah', raih: null, ke: TULIS, laju: 1.2 }] },
      { siapa: 'Mbah', teks: 'Berasnya tinggal dua karung. Uang belanjanya kurang.', jeda: 0.4, kamera: { dari: w3(-0.62, 1.4, 0.5), ke: w3(-0.5, 1.42, 0.62), lihat: 'Mbah', naik: -0.2, fov: 40, lama: 4.4 },
        isyarat: [{ siapa: 'Mbah', hadap: BELI, klip: 'hitungUang', bawaKiri: 'seribu', lihat: w3(0.62, 1.05, 0.85) }, { siapa: 'Farel', mood: 'biasa', klip: 'intip', lihat: 'Mbah' }, { t: 2.6, siapa: 'Mbah', klip: null, bawaKiri: null, bawa: 'kaleng', lihat: 'Farel' }, { t: 3, siapa: 'Farel', klip: null, mood: 'sedih' }] },
      { siapa: 'Mbah', teks: 'Kamu bantu Mbah nagih, ya. Tiga orang aja.', jeda: 0.3, acara: [[1.25, 'bukuAmbil']], kamera: { dari: w3(0.85, 1.62, 1.55), ke: w3(0.62, 1.52, 1.62), lihat: keKaleng, lihatKe: 'Mbah', fov: 42, lama: 3.2 },
        isyarat: [{ siapa: 'Mbah', bawa: null, ke: dw(-0.05, 0.42), laju: 1.3, lihat: ambilBuku() }, { t: 0.55, siapa: 'Mbah', raih: ambilBuku }, { t: 1.25, siapa: 'Mbah', bawa: 'bukuUtang' }, { t: 1.7, siapa: 'Mbah', klip: 'pamer', ke: dw(0.42, 0.45), laju: 0.9, hadap: BELI, lihat: 'Farel', mood: 'biasa' }] },
      { siapa: 'Farel', teks: 'Tiga orang aja? Bisa, Mbah.', jeda: 0.4, kamera: { dari: w3(0.82, 1.5, 0.72), ke: w3(0.8, 1.48, 0.8), lihat: 'Farel', naik: -0.12, fov: 42, fovKe: 39, lama: 3.2 }, isyarat: [{ siapa: 'Mbah', klip: 'beri', hadap: BELI }, { siapa: 'Farel', mood: 'senang', lihat: w3(0.45, 1.2, 0.95) }, { t: 0.25, siapa: 'Farel', ke: dw(0.74, 2.05), laju: 0.8, klip: 'tunjukDada', lihat: 'Mbah' }] },
      { siapa: 'Mbah', teks: 'Ditagih yang tegas, Le. Tapi jangan sampai bikin orang malu.', jeda: 0.6, kamera: { dari: w3(3.0, 1.55, 1.45), ke: w3(2.75, 1.5, 1.38), lihat: w3(0.7, 1.18, 1.15), fov: 42, fovKe: 38, lama: 5 },
        isyarat: [{ siapa: 'Farel', ke: dw(0.66, 1.66), laju: 0.9, hadap: TULIS, mood: 'biasa' }, { t: 0.7, siapa: 'Farel', klip: 'terima', sambut: { dari: 'Mbah', sisi: 'R' } }, { t: 1.2, siapa: 'Farel', lihat: 'Mbah' }, { t: 3.7, siapa: 'Farel', bawa: 'bukuUtang' }, { t: 3.72, siapa: 'Mbah', bawa: null }, { t: 3.9, siapa: 'Mbah', klip: 'angguk' }, { t: 4, siapa: 'Farel', klip: 'angguk' }] },
      { siapa: 'Mbah', teks: 'Mulai dari Mas Yanto. Empat ribu. Kemarin penumpangnya ramai, orang pulang Natalan.', jeda: 0.3, kamera: { dari: naik(menuju(-2.5), 1.75), ke: naik(menuju(-2.1), 1.65), lihat: naik(menuju(8), 0.9), fov: 50, fovKe: 44, lama: 6 },
        isyarat: [{ ...peluk, ke: LUAR, laju: 2, hadap: O, lihat: [O.x, 1.2, O.z] }, { siapa: 'Mbah', ke: dw(-0.5, 0.5), laju: 1.3, hadap: O, klip: 'tunjuk', lihat: [O.x, 1.2, O.z] }, { t: 2.2, siapa: 'Mbah', klip: 'tunjuk', hadap: O }, { t: 2.2, siapa: 'Farel', lihat: 'Mbah' }, { t: 3, siapa: 'Farel', lihat: null, ke: dw(-2, 3.1), laju: 1.3, hadap: O }] }, // menyusuri depan warung, di luar bangkunya
    ],
  },
  /** B. Mas Yanto kabur. Acara `yantoKabur` memanggil Pelarian (pelarian.ts); sesudah adegan ia sudah tidak ada di pangkalan. */
  dadah: {
    farel: { di: om(1.7, 3.3), hadap: O }, potong: true, sepi: true, pemeran: { 'Mas Yanto': { x: O.x, z: O.z, yaw: O.yaw } }, awal: [{ ...peluk, lihat: 'Mas Yanto' }, { siapa: 'Mas Yanto', mood: 'senang', lihat: o3(-2.5, 1.6, 5), bunyi: 'siul' }],
    babak: [
      { siapa: 'Farel', teks: 'Mas Yanto, aku disuruh Mbah...', jeda: 0, lama: 3, kamera: { dari: o3(-2.5, 1.3, 2.7), ke: o3(-2.3, 1.28, 2.6), lihat: o3(0.5, 0.95, 0.9), fov: 46, lama: 3.4 }, isyarat: [{ siapa: 'Farel', ke: om(0.95, 1.6), laju: 1.2, hadap: O }] },
      { siapa: 'Mas Yanto', teks: 'Waduh, buku itu... Aku ada penumpang! Dadah!', jeda: 0, kamera: { dari: o3(0.75, 1.42, 1.5), ke: o3(0.62, 1.42, 1.3), lihat: 'Mas Yanto', naik: -0.04, fov: 36, fovKe: 32, lama: 3.6 },
        isyarat: [{ siapa: 'Mas Yanto', mood: 'kaget', lihat: o3(0.95, 0.85, 1.6) }, { t: 1.3, siapa: 'Mas Yanto', lihat: o3(3, 1.4, 1) }, { t: 1.75, siapa: 'Mas Yanto', lihat: o3(-3, 1.4, 1.2) }, { t: 2.2, siapa: 'Mas Yanto', lihat: 'Farel', mood: 'malu', klip: 'lambai' }] },
      // menstarter: tangannya ke setang, badannya menunduk
      { lama: 1.1, kamera: { dari: o3(2.6, 1.15, 1.9), ke: o3(2.7, 1.2, 2.1), lihat: o3(0, 0.95, 0.3), fov: 40, lama: 1.4 }, isyarat: [{ siapa: 'Mas Yanto', klip: null, mood: 'biasa', lihat: o3(0, 0.8, 0.7), raih: () => o3(-0.24, 0.98, 0.42) }, { t: 0.95, siapa: 'Mas Yanto', raih: null, lihat: o3(-3, 1.2, 6) }, { siapa: 'Farel', klip: null, mood: 'kaget', lihat: 'Mas Yanto' }] },
      // satu bidikan: berangkat, berbelok ke timur, mengecil. Farel mengejar di sampingnya
      { lama: 5.2, acara: [[0, 'yantoKabur']], kamera: { dari: [O.x - 3.4, 1.65, 4.3], ke: [O.x + 0.9, 1.5, 4.7], lihat: 'Mas Yanto', fov: 50, fovKe: 34, lama: 5 }, isyarat: [{ siapa: 'Farel', hadap: { x: O.x + 3, z: 1 } }, { t: 1.5, siapa: 'Farel', ke: KEJAR, laju: 3.2, hadap: { x: 30, z: 0 } }, { t: 3.3, siapa: 'Farel', klip: 'terengah', bunyi: 'terengah', mood: 'sedih' }] },
      { siapa: 'Farel', teks: 'Yah... kabur. Cepat banget lagi.', jeda: 0.7, kamera: { dari: [KEJAR.x + 1.75, 1.15, KEJAR.z + 0.95], ke: [KEJAR.x + 1.5, 1.1, KEJAR.z + 0.95], lihat: 'Farel', naik: -0.1, fov: 44, fovKe: 40, lama: 3.8 }, isyarat: [{ siapa: 'Farel', klip: 'terengah', lihat: JAUH }, { t: 2.3, siapa: 'Farel', klip: 'lesu', lihat: null }] },
    ],
  },
  /** C. Mbah mengajak ke gudang. Sesudahnya Mbah memandu dari depan warung, dan warungnya ditutup papan. */
  kalahMotor: {
    farel: { di: dw(1.3, 4.2), hadap: TULIS }, langsung: true, tembus: true, tinggal: ['Mbah'], pemeran: { Mbah: { ...TULIS, yaw: W.rot } }, /* ibu yang di hari 2 itu lagi: berasnya masih setengah liter */ tamu: { 'Ibu pembeli': { look: LOOKS.buTejo, di: dw(-0.35, 2.3), yaw: W.rot - 0.9 } }, awal: [{ siapa: 'Ibu pembeli', bawaKiri: 'beras', ke: dw(-5.5, 5.2), laju: 1.25 }, { siapa: 'Mbah', klip: 'hitungUang' }, { siapa: 'Farel', bawa: 'bukuUtang', mood: 'sedih' }],
    babak: [
      { lama: 1.5, kamera: { dari: w3(-0.3, 1.58, -0.95), ke: w3(-0.22, 1.54, -0.8), lihat: w3(0.75, 1.05, 1.9), fov: 50, lama: 4.4 }, isyarat: [{ siapa: 'Farel', ke: BELI, laju: 2.8, hadap: TULIS }, { t: 0.7, siapa: 'Mbah', klip: null, lihat: 'Farel' }, { t: 1, siapa: 'Farel', klip: 'terengah', bunyi: 'terengah' }] },
      { siapa: 'Farel', teks: 'Mas Yanto kabur, Mbah. Naik motor.', jeda: 0.3, kamera: { dari: w3(2.7, 1.55, 1.3), ke: w3(2.5, 1.5, 1.34), lihat: 'Farel', naik: -0.12, fov: 36, fovKe: 33, lama: 3.4 }, isyarat: [{ siapa: 'Farel', klip: 'terengah', lihat: 'Mbah' }, { t: 1.5, siapa: 'Farel', klip: 'tunjukBelakang', mood: 'kesal' }] },
      { siapa: 'Mbah', teks: 'Kakimu nggak bakal menang lawan motor, Le. Sini, ikut Mbah.', jeda: 0.1, kamera: { dari: w3(0.66, 1.62, 1.56), ke: w3(0.64, 1.6, 1.48), lihat: 'Mbah', naik: -0.1, fov: 42, lama: 4.6 }, isyarat: [{ siapa: 'Mbah', klip: 'tertawa', mood: 'senang' }, { siapa: 'Farel', klip: null, lihat: 'Mbah' }, { t: 1.7, siapa: 'Mbah', klip: 'bicaraA' }, { t: 3.3, siapa: 'Mbah', klip: null, ke: dw(0.8, -0.6), laju: 1.5 }] },
      { lama: 2.3, kamera: { dari: w3(3.5, 2.05, 5.2), ke: w3(3.0, 2.0, 5.3), lihat: w3(0.9, 1.1, 1.2), fov: 48, lama: 2.6 }, isyarat: [{ siapa: 'Mbah', ke: dw(1.95, 0.2), laju: 2 }, { t: 0.65, siapa: 'Mbah', ke: dw(2.0, 1.95), laju: 1.9, lihat: null }, { t: 1.6, siapa: 'Mbah', ke: dw(-0.2, 1.97), laju: 1.7, hadap: dw(-0.35, 1) }, { siapa: 'Farel', bawa: null, ke: dw(0.7, 4.0), laju: 1.4, hadap: dw(0, 1.3), mood: 'biasa' }] },
      // papannya masuk satu per satu dari samping kiri, lalu palangnya naik
      { lama: 3.3, acara: [[0.35, 'warungTutup']], kamera: { dari: w3(1.5, 1.95, 4.9), ke: w3(1.1, 1.85, 5.0), lihat: w3(-0.25, 1.45, 1.3), fov: 48, lama: 3.4 }, isyarat: [{ t: 0.6, siapa: 'Mbah', hadap: dw(-0.35, 1), raih: papan, lihat: w3(-0.5, 1.8, 1.3) }, { t: 2.15, siapa: 'Mbah', raih: palang, lihat: w3(-0.1, 1.7, 1.3) }, { t: 3, siapa: 'Mbah', raih: null }] },
      { lama: 1.9, isyarat: [{ siapa: 'Mbah', ke: LETAK.depanWarung, laju: 1.5, lihat: 'Farel' }, { t: 0.3, siapa: 'Farel', hadap: LETAK.depanWarung, lihat: 'Mbah' }, { t: 1.3, siapa: 'Mbah', lihat: null }] },
    ],
  },
  /** D. Gudang dibuka. Langsung disambung kegiatan `betulkan` di frame yang sama. */
  sepedaBapak: {
    farel: { di: dg(-1.45, 1.95), hadap: dg(-0.3, 1.3) }, tembus: true, pemeran: { Mbah: LETAK.depanGudang }, awal: [{ siapa: 'Farel', lihat: 'Mbah' }],
    babak: [
      // a. kunci dari saku, gembok, lalu pintunya ditarik dan didorong berdua
      { lama: 4.3, acara: [[2.95, 'gudangKunci'], [3.35, 'gudangBuka']], kamera: { dari: g3(-3.3, 1.5, 5.5), ke: g3(-2.7, 1.4, 4.9), lihat: g3(0.05, 0.95, 1.4), fov: 42, lama: 4.6 },
        isyarat: [{ siapa: 'Mbah', raih: saku, lihat: g3(-0.4, 0.93, 1.3) }, { t: 0.75, siapa: 'Mbah', bawa: 'kunci' }, { t: 0.85, siapa: 'Mbah', ke: dg(-0.5, 1.9), laju: 1.4, hadap: dg(-0.4, 1.2) }, { t: 1.95, siapa: 'Mbah', hadap: dg(-0.4, 1.2), raih: () => g3(-0.42, 0.95, 1.36) }, { t: 2.95, siapa: 'Mbah', bawa: null }, { t: 3.35, siapa: 'Mbah', raih: tepiPintu, ke: dg(-0.35, 2.7), laju: 0.8, mundur: true, lihat: g3(0, 1, 1.3) }] },
      { lama: 1.5, isyarat: [{ siapa: 'Farel', ke: dg(-0.42, 1.72), laju: 1.7, hadap: dg(0.6, 2) }, { t: 0.3, siapa: 'Mbah', raih: null }, { t: 0.55, siapa: 'Farel', klip: 'dorongPintu', hadap: dg(0.6, 2) }] },
      { lama: 2.6, kamera: { dari: g3(-0.2, 1.22, -1.0), ke: g3(-0.1, 1.24, -0.85), lihat: g3(0, 0.98, 1.4), fov: 58, lama: 3 }, isyarat: [{ siapa: 'Mbah', ke: dg(0.36, 2.0), laju: 1.2, hadap: G, lihat: g3(0, 0.6, -0.4) }, { t: 0.2, siapa: 'Farel', klip: 'silau', hadap: G }, { t: 1.8, siapa: 'Farel', klip: null, ke: dg(-0.45, 1.0), laju: 0.8, lihat: g3(-1, 0.5, -0.9) }] },
      // b. isi gudangnya, dari karung sampai peti dan radio rusak
      { lama: 3.4, kamera: { dari: g3(0.12, 1.5, 1.15), ke: g3(0.3, 1.36, 1.0), lihat: g3(-1.1, 0.55, -0.9), lihatKe: g3(1.1, 0.6, -0.9), fov: 50, lama: 3.4 }, isyarat: [{ siapa: 'Farel', ke: dg(-1.02, 0.3), laju: 1.1, hadap: dg(0, -0.42), lihat: g3(-0.9, 1.4, -1.05) }, { t: 0.4, siapa: 'Mbah', ke: dg(0.6, 1.0), laju: 1.1 }, { t: 1.4, siapa: 'Mbah', ke: dg(1.0, 0.2), laju: 1, hadap: dg(0.2, -0.42) }, { t: 1.8, siapa: 'Farel', lihat: g3(0, 0.6, -0.42) }] },
      // c. kainnya
      { lama: 2.5, acara: [[0.75, 'gudangKain']], kamera: { dari: g3(-0.35, 1.3, 1.1), ke: g3(0.05, 1.24, 1.08), lihat: g3(0.05, 0.55, -0.35), fov: 56, lama: 2.6 }, isyarat: [{ t: 0.35, siapa: 'Mbah', klip: 'tarikKain', hadap: dg(0, -0.42) }, { t: 1.1, siapa: 'Farel', mood: 'kaget' }] },
      { siapa: 'Mbah', teks: 'Yang mau beli sudah Mbah tolak. Kamu lebih butuh, Le.', jeda: 0.6, kamera: { dari: g3(-0.72, 0.72, 0.42), ke: g3(0.42, 0.8, 0.5), lihat: g3(-0.4, 0.42, -0.42), lihatKe: g3(0.15, 0.55, -0.42), fov: 50, lama: 4.6 }, isyarat: [{ siapa: 'Mbah', klip: null, mood: 'senang', lihat: g3(0, 0.6, -0.4) }, { t: 1.6, siapa: 'Mbah', lihat: 'Farel' }, { siapa: 'Farel', mood: 'kaget', lihat: 'Mbah' }, { t: 2, siapa: 'Farel', mood: 'senang', lihat: g3(0, 0.6, -0.4) }] },
      { siapa: 'Farel', teks: 'Bapak pernah jatuh juga, Mbah?', jeda: 0.3, kamera: { dari: g3(0.42, 0.62, -1.0), ke: g3(0.34, 0.6, -0.95), lihat: 'Farel', naik: -0.04, fov: 42, lama: 3.4 }, isyarat: [{ siapa: 'Farel', ke: dg(-0.42, 0.14), laju: 1.4, hadap: dg(-0.2, -0.42), klip: 'merendah', mood: 'biasa', raih: usap, lihat: g3(-0.1, 0.6, -0.42) }, { t: 1.4, siapa: 'Farel', lihat: 'Mbah' }] },
      { siapa: 'Mbah', teks: 'Di selokan depan itu. Tiga kali.', jeda: 1.1, kamera: { dari: g3(-0.12, 1.32, 0.95), ke: g3(-0.02, 1.32, 0.86), lihat: 'Mbah', naik: -0.05, fov: 40, fovKe: 36, lama: 4.4 }, isyarat: [{ siapa: 'Mbah', klip: 'tertawa', mood: 'senang', lihat: 'Farel', hadap: dg(-0.2, -0.1) }, { siapa: 'Farel', raih: null, klip: null, mood: 'senang' }, { t: 2, siapa: 'Farel', ke: dg(-0.78, 0.36), laju: 0.8, hadap: dg(0, -0.3) }, { t: 2.2, siapa: 'Mbah', klip: null, lihat: g3(0, 0.5, -0.42), mood: 'biasa', ke: AWAL_TUNTUN, laju: 0.8, hadap: dg(0, -0.42) }] },
      // d. dituntun keluar lewat pintu. Farel keluar duluan
      { lama: KELUAR.lama + 0.1, acara: [[0, 'gudangKeluar']], kamera: { dari: g3(-2.5, 1.25, 4.5), ke: g3(-2.0, 1.15, 4.9), lihat: g3(0, 0.8, 1.0), lihatKe: g3(0, 0.6, LUAR_V), fov: 44, lama: 5 },
        isyarat: [{ siapa: 'Mbah', raih: setang(-0.19), raihKiri: setang(-0.06), lihat: null }, { siapa: 'Farel', ke: dg(-0.3, 1.5), laju: 1.8 }, { t: 0.8, siapa: 'Farel', ke: dg(1.25, 3.15), laju: 1.7, hadap: dg(0, 1.2), lihat: 'Mbah' }, { t: 3.9, siapa: 'Farel', hadap: dg(0, LUAR_V), lihat: g3(0, 0.5, LUAR_V) }] },
      // e. sepedanya distandarkan, Mbah memutar lewat belakangnya, dan debunya dilap Farel
      { lama: 4.6, acara: [[1.5, 'gudangLap']], kamera: { dari: g3(1.5, 1.05, 4.2), ke: g3(1.0, 0.92, 3.95), lihat: g3(-0.05, 0.62, LUAR_V), fov: 44, lama: 4.6 }, isyarat: [{ siapa: 'Mbah', raih: null, raihKiri: null, ke: dg(-1.15, 2.72), laju: 1.7 }, { t: 0.8, siapa: 'Mbah', ke: dg(-1.1, 1.85), laju: 1.7 }, { t: 1.4, siapa: 'Mbah', ke: LETAK_BETULKAN.mbah, laju: 1.6, hadap: dg(0, LUAR_V + 1) }, { t: 2.35, siapa: 'Mbah', raih: diam(0.19), raihKiri: diam(0.06), hadap: dg(0, LUAR_V + 1), lihat: 'Farel' }, { t: 0.45, siapa: 'Farel', bawa: 'kain', ke: dg(-0.1, LUAR_V + 0.62), laju: 1.6 }, { t: 1.4, siapa: 'Farel', hadap: dg(-0.1, LUAR_V), klip: 'merendah', raih: lap, lihat: g3(-0.1, 0.55, LUAR_V) }] },
      { lama: 1.7, kamera: { dari: g3(-1.9, 1.15, 4.1), ke: g3(-1.8, 1.12, 4.0), lihat: g3(0, 1.0, LUAR_V), fov: 42, lama: 1.9 }, isyarat: [{ siapa: 'Farel', raih: null, klip: 'bersin', lihat: null }, { t: 0.25, siapa: 'Mbah', raih: null, raihKiri: null, klip: 'bersin', lihat: null }] },
      // f. bannya kempis
      { siapa: 'Mbah', teks: 'Bannya kempis, rantainya lepas. Kamu pompa, Mbah yang pegangin.', jeda: 0.2, kamera: { dari: g3(-1.75, 0.5, 3.4), ke: g3(-1.35, 0.6, 4.1), lihat: g3(-0.5, 0.22, LUAR_V), lihatKe: g3(-0.45, 0.6, LUAR_V - 0.05), fov: 44, lama: 5 },
        isyarat: [{ siapa: 'Farel', bawa: null, ke: LETAK_BETULKAN.farel, laju: 1.6, hadap: dg(-0.4, LUAR_V), mood: 'biasa', klip: null, lihat: g3(-0.45, 0.15, LUAR_V) }, { siapa: 'Mbah', klip: 'merendah', lihat: g3(-0.45, 0.2, LUAR_V) }, { t: 0.95, siapa: 'Farel', klip: 'jongkok', raih: (t) => g3(-0.66, 0.2 - 0.03 * Math.max(0, Math.sin(t * 5)), LUAR_V + 0.02) }, { t: 2.8, siapa: 'Farel', raih: null, klip: null, lihat: 'Mbah' }, { t: 2.9, siapa: 'Mbah', klip: 'beri', bawa: 'pompa', lihat: 'Farel' }, { t: 3.7, siapa: 'Farel', klip: 'angguk', mood: 'senang' }] },
    ],
  },
  /** E. Sepedanya jadi milik Farel. Sejak langkah ini `sepedaFarelAda` benar. */
  punyaKamu: {
    farel: { di: dg(0.42, 3.07), hadap: dg(-0.2, LUAR_V) }, potong: true, tembus: true, tinggal: ['Rizky'], pemeran: { Mbah: { ...LETAK_BETULKAN.mbah, yaw: G.rot }, Rizky: LETAK.rizkyLatihan }, awal: [{ siapa: ['Farel', 'Mbah'], mood: 'senang', lihat: g3(-0.44, 0.25, LUAR_V) }],
    babak: [
      { lama: 2.8, acara: [[1.85, 'gudangTepuk']], kamera: { dari: g3(-1.3, 0.34, 3.35), ke: g3(-1.55, 0.7, 4.05), lihat: g3(-0.44, 0.27, LUAR_V), lihatKe: g3(-0.1, 0.62, LUAR_V - 0.05), fov: 42, lama: 2.8 }, isyarat: [{ t: 1.2, siapa: 'Mbah', raih: tepuk, lihat: g3(-0.2, 0.6, LUAR_V) }, { t: 2.5, siapa: 'Mbah', raih: null, ke: dg(1.05, 2.0), laju: 1.5 }] },
      { siapa: 'Mbah', teks: 'Nah. Sekarang punya kamu. Dirawat, ya.', jeda: 0.7, kamera: { dari: g3(-0.95, 1.2, 5.1), ke: g3(-0.6, 1.16, 4.8), lihat: g3(0.85, 1.02, 2.8), fov: 40, fovKe: 35, lama: 4.4 }, isyarat: [{ siapa: 'Farel', ke: dg(0.9, 3.25), laju: 1.3, hadap: dg(1.05, 2.6), lihat: 'Mbah' }, { t: 0.15, siapa: 'Mbah', ke: dg(1.05, 2.62), laju: 1.3, hadap: dg(0.9, 3.25), lihat: 'Farel' }, { t: 1, siapa: 'Mbah', hadap: dg(0.9, 3.25), sentuh: { siapa: 'Farel', di: 'kepala' } }] },
      // Farel ke sisi kanan sepedanya, lalu menuntunnya ke arah rumah
      { lama: 3.9, acara: [[1.35, 'gudangSerah']], kamera: { dari: g3(-2.3, 1.45, 4.5), ke: g3(-1.9, 1.5, 4.4), lihat: g3(0.2, 0.8, 2.6), lihatKe: g3(2.4, 0.8, 2.9), fov: 44, lama: 4 }, isyarat: [{ siapa: 'Mbah', sentuh: null }, { t: 0.6, siapa: 'Mbah', ke: dg(1.3, 3.75), laju: 1.1, hadap: dg(1.2, 2.6) }, { siapa: 'Farel', ke: dg(-0.02, LUAR_V + 0.33), laju: 1.5, hadap: dg(2, LUAR_V + 0.33) }, { t: 1.25, siapa: 'Farel', klip: 'menuntun', hadap: dg(2, LUAR_V + 0.33), lihat: null }, { t: 1.75, siapa: 'Farel', ke: dg(2.7, 2.75), laju: 1.25, hadap: dg(5, 2.75) }, { t: 2, siapa: 'Mbah', klip: 'lambai', lihat: 'Farel' }] },
      // di depan rumah: Farel keluar dari samping, Rizky sudah kelihatan berjalan dari ujung gang
      { lama: 4.3, acara: [[0, 'gudangTuntun']], kamera: { dari: [-16.9, 1.45, -32.7], ke: [-17.2, 1.35, -32.8], lihat: [-23.8, 0.85, -36.2], lihatKe: [-20.9, 0.9, -34.1], fov: 50, lama: 4.4 }, isyarat: [{ siapa: 'Mbah', klip: null }, { t: 0.02, siapa: 'Farel', klip: 'menuntun', ke: TUNTUN.lewat[0], laju: 1.5, lihat: null, hadap: TUNTUN.lewat[1] }, { t: 2.1, siapa: 'Farel', ke: TUNTUN.lewat[1], laju: 1.5, hadap: TUNTUN.ke }, { t: 3.85, siapa: 'Farel', ke: TUNTUN.ke, laju: 1.2, hadap: { x: -10, z: TUNTUN.ke.z } }, { siapa: 'Rizky', ke: { x: -25.2, z: -33.1 }, laju: 1.9, mood: 'biasa', lihat: null }, { t: 3.3, siapa: 'Rizky', lihat: 'Farel' }] },
      { lama: 1.3, isyarat: [{ siapa: 'Rizky', mood: 'kaget', lihat: 'Farel' }, { t: 0.35, siapa: 'Rizky', ke: HALAMAN, laju: 3.4, hadap: TUNTUN.ke }] },
      { siapa: 'Rizky', teks: 'Wih, sepeda! Ayo, Rel, aku lihatin dari sini!', jeda: 0.6, kamera: { dari: [-17.5, 1.3, -33.2], ke: [-17.8, 1.28, -33.2], lihat: [-20.7, 0.95, -33.4], fov: 46, lama: 4 }, acara: [[2.4, 'gudangStandar']], isyarat: [{ t: 0.3, siapa: 'Rizky', klip: 'jingkrak', mood: 'senang', hadap: TUNTUN.ke }, { t: 0.6, siapa: 'Farel', lihat: 'Rizky', mood: 'senang' }, { t: 1.8, siapa: 'Rizky', klip: 'lambai', hadap: TUNTUN.ke }] },
      { lama: 0.05, acara: [[0, 'gudangTiba']], isyarat: [{ siapa: 'Farel', klip: null, hadap: { x: -10, z: TUNTUN.ke.z } }] },
    ],
  },
};
