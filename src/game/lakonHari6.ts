import { LAMA_KALENG, masukKaleng } from './kalengAgen';
import { PLACES, PUSAT, TEMPAT, diTapak, walkHeight, type P2 } from '../world/layout';
import { BUKU } from './lakonHari2';
import type { Babak, Isyarat, Kamera, Lakon, P3 } from './sutradara';
import { LETAK, hadap, type Tempat } from './tokoh';

// Hari 6, adegan K sampai N: nama kedua, ada urusan, sst, dan lapor ke Mbah.

// ---------- warung ---------- (tinggi dihitung dari tanah)
const W = TEMPAT.warung, dw = (u: number, v: number) => diTapak(W, u, v), w3 = (u: number, y: number, v: number): P3 => { const p = dw(u, v); return [p.x, y, p.z]; };
const TULIS = dw(0.62, 0.45), BELI = dw(0.7, 1.78), HALAMAN = BUKU.tinggi + 0.05, DI_BUKU = w3(0.64, 1.1, 0.95), LUAR = w3(2.9, 1.1, 5);
/** Pak RT lewat di gang, tidak menoleh ke warung. */
const LEWAT: [Tempat, P2] = [hadap(dw(-14, 6.6), dw(9, 6.4)), dw(9, 6.4)];
const DI_WARUNG = { farel: { di: BELI, hadap: TULIS }, pemeran: { Mbah: { ...TULIS, yaw: W.rot } }, tembus: true } satisfies Omit<Lakon, 'babak'>;
/** Mbah dari depan mejanya, Farel dari samping: toples, tumpukan kaleng, dan mejanya tidak menutupi mukanya. */
const wajahMbah: Kamera = { dari: w3(0.64, 1.6, 1.52), ke: w3(0.62, 1.58, 1.44), lihat: 'Mbah', naik: -0.1, fov: 40, lama: 4 };
const wajahFarel: Kamera = { dari: w3(1.85, 1.3, 1.5), ke: w3(1.75, 1.28, 1.5), lihat: 'Farel', naik: -0.12, fov: 40, lama: 4 };
const berdua: Kamera = { dari: w3(2.75, 1.7, 1.35), ke: w3(2.55, 1.62, 1.3), lihat: w3(0.75, 1.25, 1.2), fov: 48, lama: 4 };
/** Jari Mbah menyusuri baris yang sudah dicoret, lalu berhenti di baris di bawahnya. */
const jari = (t: number): P3 => w3(0.58 + 0.1 * Math.min(1, t / 1.1) - 0.07 * Math.max(0, Math.min(1, (t - 1.3) / 0.4)), HALAMAN, 0.91 + 0.03 * Math.max(0, Math.min(1, (t - 1.3) / 0.4)));
const pena = (t: number): P3 => w3(0.62 + ((t * 0.045) % 0.06) + Math.sin(t * 13) * 0.006, HALAMAN + 0.02, 0.94 + Math.sin(t * 17) * 0.004), sampul = (): P3 => w3(0.68, HALAMAN - 0.01, 0.92);
/** Penutup ketiga jalan: bukunya ditutup, tangan Mbah berhenti sebentar di sampulnya. */
const tinggalSatu = (mood: Isyarat['mood'], teks = 'Tinggal satu. Besok aja, Le.'): Babak => ({ siapa: 'Mbah', teks, jeda: 0.9, acara: [[0.35, 'bukuTutup']], kamera: { dari: w3(0.68, 1.85, 1.36), ke: w3(0.64, 1.62, 1.5), lihat: DI_BUKU, lihatKe: 'Mbah', fov: 36, fovKe: 42, lama: 3.4 },
  isyarat: [{ siapa: 'Mbah', klip: null, bawa: null, sentuh: null, lihat: DI_BUKU, raih: sampul, mood }, { siapa: 'Farel', lihat: DI_BUKU }, { t: 1.7, siapa: 'Mbah', lihat: 'Farel' }] });
/** Bukunya sudah terbuka di meja. Farel datang, lalu Mbah menunggu. */
const lapor = (mood: Isyarat['mood'], babak: Babak[], akhir: Isyarat['mood'], lain: Partial<Lakon> = {}, teks?: string): Lakon => ({ ...DI_WARUNG, ...lain, awal: [{ siapa: 'Mbah', lihat: 'Farel' }, { siapa: 'Farel', mood }], babak: [...babak, tinggalSatu(akhir, teks)] });

// ---------- balai desa ----------
const B = PUSAT.balai, db = (u: number, v: number) => diTapak(B, u, v), b3 = (u: number, y: number, v: number): P3 => { const p = db(u, v); return [p.x, Math.min(0.1, walkHeight(p.x, p.z)) + y, p.z]; };
const WARGA = ['Warga Balai 1', 'Warga Balai 2', 'Warga Balai 3'], WARGA_BALAI = Object.fromEntries(WARGA.map((n, i) => [n, LETAK.wargaBalai[i]]));
const MENONTON = b3(-5.1, 1, 6.8), KERUMUNAN = b3(0.2, 1.2, 7.3), RT = LETAK.sampingBalai, F = PLACES.sampingBalai;
/** Tempat uangnya disodorkan, rendah supaya tidak kelihatan warga. */
const RENDAH: P3 = b3(6.76, 0.74, 0.7), GOYANG = (t: number): P3 => b3(6.76 + Math.sin(t * 9) * 0.025, 0.78 + Math.abs(Math.sin(t * 9)) * 0.02, 0.7);
/** Farel berdiri di depan balai, dan Pak RT menyusul di antara dia dan warga. */
const DEPAN = db(4.2, 6.05), SUSUL = db(2.9, 5.8);
const BUBAR = [db(-1.6, 12), db(0.4, 12.6), db(2, 12)] satisfies P2[];

const cabang: Record<string, Babak[]> = {
  tolak: [
    { siapa: 'Farel', teks: 'Maaf, Pak. Uangnya aku kembalikan. Aku nggak mau bohong sama Mbah.', jeda: 0.4, kamera: { dari: b3(8.15, 1.15, -1.05), ke: b3(7.95, 1.12, -0.8), lihat: b3(6.95, 0.95, 0.8), fov: 40, lama: 5 },
      isyarat: [{ siapa: 'Farel', bawaKiri: 'bukuUtang', klip: 'geleng', mood: 'biasa', lihat: 'Pak RT' }, { t: 0.9, siapa: 'Farel', raih: () => RENDAH }, { t: 1.5, siapa: 'Pak RT', raih: () => b3(6.5, 0.8, 0.52), mood: 'kaget' }, { t: 2.2, siapa: 'Pak RT', raih: null, bawa: null }, { t: 2.3, siapa: 'Farel', raih: null }, { t: 2.6, siapa: 'Pak RT', lihat: 'Farel' }] },
    // ia mengaku ke mana uangnya, sambil melihat warga di halaman
    { siapa: 'Pak RT', teks: 'Uangnya kepakai nutup iuran warga, Dek. Banyak yang belum bayar.', jeda: 0.3, kamera: { dari: b3(7.7, 1.25, 2.35), ke: b3(7.5, 1.22, 2.2), lihat: 'Pak RT', naik: -0.08, fov: 40, lama: 6 },
      isyarat: [{ siapa: 'Pak RT', sentuh: { siapa: 'Pak RT', di: 'kepala' }, mood: 'malu', lihat: null }, { t: 1.1, siapa: 'Pak RT', sentuh: null, lihat: KERUMUNAN }, { t: 3.4, siapa: 'Pak RT', lihat: 'Farel', klip: 'lesu' }] },
    { siapa: 'Pak RT', teks: 'Lampu jalan yang baru itu juga uang Bapak. Kasnya kosong.', jeda: 0.5, kamera: { dari: b3(5.95, 1.12, 1.2), ke: b3(6.05, 1.1, 1.2), lihat: 'Farel', naik: -0.1, fov: 40, fovKe: 37, lama: 5 },
      isyarat: [{ siapa: 'Pak RT', klip: null, lihat: 'Farel' }, { siapa: 'Farel', lihat: 'Pak RT' }, { t: 1.2, siapa: 'Farel', mood: 'kaget' }, { t: 3, siapa: 'Farel', mood: 'sedih' }] },
    // lalu ia menjabat tangan Farel seperti orang dewasa
    { siapa: 'Pak RT', teks: 'Kamu benar. Bapak yang salah. Bapak cicil mulai besok.', jeda: 0.3, kamera: { dari: b3(5.3, 1.35, 2.75), ke: b3(5.45, 1.32, 2.6), lihat: b3(6.95, 1.05, 0.8), fov: 42, lama: 5 },
      isyarat: [{ siapa: 'Pak RT', klip: 'tunduk' }, { t: 1.6, siapa: 'Pak RT', klip: null, lihat: 'Farel' }, { t: 2.4, siapa: 'Farel', klip: 'angguk', mood: 'biasa' }] },
    { lama: 3.1, kamera: { dari: b3(5.95, 1.35, 2.75), ke: b3(6.15, 1.22, 2.55), lihat: b3(7.25, 0.9, 1.0), fov: 36, lama: 3.3 },
      isyarat: [{ siapa: 'Pak RT', ke: db(7.07, 0.88), laju: 1, mood: 'senang' }, { t: 0.65, siapa: 'Pak RT', klip: 'salamanRendah', jabat: 'Farel' }, { t: 0.8, siapa: 'Farel', klip: 'salaman', jabat: 'Pak RT', mood: 'senang' }, { t: 2.45, siapa: ['Pak RT', 'Farel'], klip: null, jabat: null }] },
  ],
  terima: [
    { siapa: 'Farel', teks: 'Ya udah... nanti aku bilang Bapak lagi pergi.', jeda: 0.5, kamera: { dari: b3(8.5, 0.95, 0.15), ke: b3(8.35, 0.98, 0.25), lihat: b3(7.45, 0.72, 1.1), fov: 38, lama: 4 },
      isyarat: [{ siapa: 'Pak RT', klip: 'beri', raih: null }, { siapa: 'Farel', bawaKiri: null, mood: 'malu', lihat: RENDAH }, { t: 0.3, siapa: 'Farel', klip: 'terima', sambut: { dari: 'Pak RT', sisi: 'R' } }, { t: 0.8, siapa: 'Farel', bawa: 'duaRibu' }, { t: 0.81, siapa: 'Pak RT', bawa: null }, { t: 1.1, siapa: ['Pak RT', 'Farel'], klip: null },
        // masuk saku, matanya ke tanah
        { t: 1.5, siapa: 'Farel', raih: () => b3(7.62, 0.55, 1.0), lihat: b3(7.1, 0, 1.4) }, { t: 2.2, siapa: 'Farel', bawa: null, bunyi: 'coin' }, { t: 2.4, siapa: 'Farel', raih: null }] },
    { siapa: 'Pak RT', teks: 'Nah, anak pintar.', jeda: 0.2, kamera: { dari: b3(9.0, 1.4, 1.75), ke: b3(9.15, 1.42, 1.8), lihat: 'Pak RT', naik: -0.1, fov: 40, lama: 3 },
      isyarat: [{ siapa: 'Pak RT', ke: db(6.95, 0.8), laju: 1.4, mood: 'senang', lihat: 'Farel' }, { t: 0.4, siapa: 'Pak RT', klip: 'tepuk', tepuk: 'Farel' }] },
    { lama: 2.4, kamera: { dari: b3(9.15, 1.42, 1.8), ke: b3(9.3, 1.5, 1.7), lihat: b3(6.7, 0.95, 1.9), fov: 42, lama: 2.6 }, isyarat: [{ siapa: 'Pak RT', tepuk: null, klip: null, lihat: null, ke: db(6.3, 5.6), laju: 1.9 }, { t: 0.8, siapa: 'Farel', klip: 'tunduk' }] },
  ],
  bongkar: [
    // kameranya mundur cepat ke halaman
    { lama: 2.3, kamera: { dari: b3(8.7, 1.4, 3), ke: b3(7.2, 1.9, 8.9), lihat: 'Farel', naik: -0.1, fov: 44, lama: 1.9 },
      isyarat: [{ siapa: 'Farel', bawaKiri: null, bawa: 'bukuUtang', ke: DEPAN, laju: 3.6, mood: 'kesal', lihat: null }, { siapa: 'Pak RT', raih: null, bawa: null, klip: 'kaget', mood: 'kaget', lihat: 'Farel' }, { t: 1.2, siapa: WARGA, hadap: DEPAN, lihat: 'Farel' }] },
    { siapa: 'Farel', teks: 'Pak RT utangnya sepuluh ribu!', jeda: 0.1, kamera: { dari: b3(2.7, 0.9, 7.4), ke: b3(2.85, 0.88, 7.3), lihat: 'Farel', naik: 0.02, fov: 46, lama: 3 },
      isyarat: [{ siapa: 'Farel', hadap: db(0, 7.4), klip: 'angkatBuku' }, { t: 0.5, siapa: 'Pak RT', klip: null, ke: SUSUL, laju: 3.2 }, { t: 0.7, siapa: WARGA, klip: 'kaget', mood: 'kaget' }] },
    { siapa: 'Pak RT', teks: 'Astaga! Jangan keras-keras!', jeda: 0.3, kamera: { dari: b3(5.2, 1.45, 5.35), ke: b3(5.0, 1.42, 5.35), lihat: 'Pak RT', naik: -0.1, fov: 42, lama: 3 },
      isyarat: [{ t: 0.2, siapa: 'Pak RT', hadap: DEPAN, klip: 'rentang', mood: 'malu', lihat: 'Farel' }, { siapa: WARGA[0], klip: 'bisik', lihat: WARGA[1] }, { t: 0.3, siapa: WARGA[1], klip: 'geleng', lihat: 'Pak RT' }, { t: 0.5, siapa: WARGA[2], klip: 'lipatTangan', lihat: 'Pak RT' }, { t: 0.7, siapa: 'Farel', klip: null }, { t: 1.2, siapa: 'Farel', bawa: null, bawaKiri: 'bukuUtang' }] },
    // warga yang membelanya
    { siapa: WARGA[1], teks: 'Lho, lampu jalan kemarin itu kan uangnya Pak RT sendiri.', jeda: 0.3, kamera: { dari: b3(1.9, 1.5, 5.2), ke: b3(1.75, 1.48, 5.35), lihat: WARGA[1], naik: -0.1, fov: 42, lama: 4.4 },
      isyarat: [{ siapa: WARGA[1], klip: 'bicaraC', lihat: 'Farel', mood: 'biasa' }, { t: 0.6, siapa: WARGA[0], klip: null, lihat: WARGA[1] }, { t: 0.8, siapa: 'Farel', lihat: WARGA[1], mood: 'kaget' }, { t: 1, siapa: 'Pak RT', klip: 'tunduk' }] },
    // ia mengaku pelan, lalu menyerahkan uang belanja istrinya
    { siapa: 'Pak RT', teks: 'Itu buat nutup iuran warga. Nih... uang belanja istri Bapak.', jeda: 0.7, kamera: { dari: b3(2.85, 1.35, 8.1), ke: b3(2.95, 1.2, 7.75), lihat: b3(3.75, 1.2, 6.05), lihatKe: b3(3.75, 0.95, 6.05), fov: 40, lama: 5.4 },
      isyarat: [{ siapa: 'Pak RT', klip: null, lihat: null, ke: db(3.4, 6.05), laju: 1.2 }, { t: 0.5, siapa: 'Pak RT', hadap: DEPAN, lihat: 'Farel' }, { siapa: 'Farel', hadap: SUSUL, lihat: 'Pak RT' }, { t: 3.1, siapa: 'Pak RT', bawa: 'tigaRibu', klip: 'beri' }, { t: 3.6, siapa: 'Farel', klip: 'terima', sambut: { dari: 'Pak RT', sisi: 'R' }, mood: 'kaget' }, { t: 4.1, siapa: 'Farel', bawa: 'tigaRibu' }, { t: 4.11, siapa: 'Pak RT', bawa: null }, { t: 4.5, siapa: ['Pak RT', 'Farel'], klip: null }, { t: 4.6, siapa: 'Pak RT', klip: 'lesu' }, { t: 4.7, siapa: 'Farel', mood: 'malu' }, { t: 5.4, siapa: 'Farel', bawa: null }, ...WARGA.map((siapa, i): Isyarat => ({ t: 1.4 + i * 0.6, siapa, klip: null, lihat: null, ke: BUBAR[i], laju: 1.3 }))] },
    { siapa: 'Dafa', teks: 'Wih, Pak RT aja dilawan!', jeda: 0.8, kamera: { dari: b3(-3.2, 1.2, 8.7), ke: b3(-3.4, 1.15, 8.45), lihat: b3(-5.15, 0.98, 6.8), fov: 40, lama: 3 },
      isyarat: [{ siapa: 'Dafa', klip: 'sorak', mood: 'senang', lihat: 'Farel' }, { t: 0.4, siapa: 'Rangga', klip: 'angguk', mood: 'senang', lihat: 'Farel' }, { t: 1.4, siapa: 'Rangga', klip: 'lipatTangan' }] },
  ],
};

export const HARI6: Record<string, Lakon> = {
  /** K. */
  namaKedua: {
    ...DI_WARUNG, pemeran: { ...DI_WARUNG.pemeran, Rangga: LETAK.tiangWarung }, tinggal: ['Rangga'], awal: [{ siapa: 'Mbah', raih: jari, lihat: DI_BUKU }, { siapa: 'Farel', lihat: DI_BUKU }, { siapa: 'Rangga', klip: 'lipatTangan' }],
    babak: [
      { siapa: 'Mbah', teks: 'Hari ini Pak RT, Le. Sepuluh ribu. Pelan-pelan aja ngomongnya.', jeda: 0.3, acara: [[0, 'bukuBuka']], kamera: { dari: w3(1.02, 1.66, 0.46), ke: w3(0.95, 1.58, 0.52), lihat: DI_BUKU, fov: 36, fovKe: 33, lama: 5, geser: 1 }, isyarat: [{ t: 2.2, siapa: 'Mbah', lihat: 'Farel' }] },
      // bukunya berpindah ke tangan Farel
      { lama: 2.4, acara: [[0, 'bukuHilang']], kamera: berdua,
        isyarat: [{ siapa: 'Mbah', raih: null, bawa: 'bukuUtang', klip: 'beri' }, { siapa: 'Farel', lihat: 'Mbah', mood: 'kaget' }, { t: 0.4, siapa: 'Farel', klip: 'terima', sambut: { dari: 'Mbah', sisi: 'R' } }, { t: 1, siapa: 'Farel', bawa: 'bukuUtang' }, { t: 1.01, siapa: 'Mbah', bawa: null }, { t: 1.4, siapa: ['Mbah', 'Farel'], klip: null }, { t: 1.6, siapa: 'Farel', klip: 'angguk', mood: 'biasa' }] },
      { lama: 2.7, kamera: { dari: w3(2.3, 1.55, 2.5), ke: w3(4.2, 1.8, 6.2), lihat: w3(0.9, 1, 1.7), lihatKe: w3(1.9, 1, 2.9), fov: 44, lama: 2.8 },
        isyarat: [{ t: 0.3, siapa: 'Farel', bawa: null }, { t: 0.8, siapa: 'Farel', hadap: LETAK.tiangWarung, lihat: 'Rangga' }, { t: 0.8, siapa: 'Mbah', lihat: 'Farel', mood: 'senang' }, { t: 1.3, siapa: 'Rangga', klip: null, lihat: 'Farel', hadap: BELI, mood: 'senang' }] },
    ],
  },
  /** L. Pak RT dikelilingi warga. Langsung disambung kegiatan `cariSepi` di frame yang sama, jadi Pak RT tetap di tempatnya yang terakhir. */
  adaUrusan: {
    farel: { di: db(2.8, 5.9), hadap: PLACES.balai }, pemeran: { 'Pak RT': { ...PLACES.balai, yaw: B.rot }, ...LETAK.pagarBalai, ...WARGA_BALAI }, tinggal: ['Pak RT'], sepi: true, awal: [{ siapa: 'Pak RT', klip: 'pinggang', mood: 'senang', lihat: KERUMUNAN }, { siapa: WARGA, lihat: 'Pak RT' }],
    babak: [
      { lama: 2.8, kamera: { dari: b3(6.2, 2.2, 9.8), ke: b3(5.4, 1.95, 9.2), lihat: b3(-0.6, 0.95, 6.3), fov: 46, lama: 3, geser: 0.9 }, isyarat: [{ t: 0.4, siapa: WARGA[0], klip: 'bicaraB' }, { t: 0.9, siapa: 'Pak RT', klip: 'bicaraA' }, { t: 1.2, siapa: WARGA[2], klip: 'angguk' }, { t: 1.4, siapa: 'Rangga', klip: 'lipatTangan', lihat: 'Farel' }, { t: 1.6, siapa: 'Farel', bawa: 'bukuUtang', klip: 'beri', lihat: 'Pak RT' }] },
      { siapa: 'Pak RT', teks: 'Nanti dulu, Dek. Bapak lagi ada urusan.', jeda: 0.2, kamera: { dari: b3(3.9, 1.35, 6.5), ke: b3(3.75, 1.33, 6.42), lihat: 'Pak RT', naik: -0.08, fov: 40, lama: 4 },
        isyarat: [{ siapa: 'Pak RT', klip: null, hadap: db(2.8, 5.9), lihat: b3(2.5, 0.85, 5.9), mood: 'kaget' }, { t: 0.8, siapa: 'Pak RT', mood: 'senang', lihat: 'Farel', klip: 'kecut' }, { t: 1.2, siapa: WARGA, lihat: 'Farel' }] },
      { lama: 1.9, kamera: { dari: b3(1.2, 1.5, 8.4), ke: b3(1.9, 1.5, 8.2), lihat: 'Pak RT', naik: -0.12, fov: 42, lama: 2 },
        isyarat: [{ siapa: 'Pak RT', sentuh: { siapa: 'Pak RT', di: 'kepala' }, lihat: null }, { t: 0.6, siapa: 'Pak RT', sentuh: null, ke: db(5.6, 4.6), laju: 2.6, mood: 'biasa' }, { t: 0.7, siapa: 'Farel', lihat: 'Pak RT', klip: null, bawa: null }, { t: 0.9, siapa: WARGA, lihat: 'Pak RT' }] },
    ],
  },
  /** M. Pak RT menyodorkan dua ribu. Uangnya ditambahkan cerita.ts (`hadiah`), bukan adegannya. */
  sst: {
    farel: { di: F, hadap: RT }, pemeran: { 'Pak RT': RT, ...LETAK.pagarBalai, ...WARGA_BALAI }, tinggal: ['Pak RT', ...WARGA], sepi: true, awal: [{ siapa: 'Pak RT', lihat: 'Farel' }, { siapa: 'Farel', lihat: 'Pak RT' }], cabang,
    babak: [
      { siapa: 'Farel', teks: 'Pak, soal utang di warung Mbah.', jeda: 0.2, kamera: { dari: b3(9.5, 1.7, -1.7), ke: b3(9.2, 1.6, -1.3), lihat: b3(5.6, 0.95, 2.4), fov: 44, lama: 4, geser: 0.9 }, isyarat: [{ t: 0.3, siapa: 'Farel', bawaKiri: 'bukuTerbuka' }] },
      { siapa: 'Pak RT', teks: 'Utang? Sst! Pelan-pelan, Dek. Pelan-pelan.', jeda: 0.3, kamera: { dari: b3(7.35, 1.32, 1.75), ke: b3(7.2, 1.3, 1.55), lihat: 'Pak RT', naik: -0.05, fov: 38, fovKe: 35, lama: 4 },
        isyarat: [{ siapa: 'Pak RT', mood: 'kaget' }, { t: 0.5, siapa: 'Pak RT', klip: 'telunjuk', lihat: KERUMUNAN }, { t: 1.7, siapa: 'Pak RT', lihat: 'Farel', mood: 'malu' }, { t: 2.5, siapa: 'Pak RT', klip: 'merendah' }] },
      { siapa: 'Pak RT', teks: 'Ini dua ribu buat jajan. Bilang aja Bapak lagi pergi. Ya?', jeda: 0.3, kamera: { dari: b3(7.55, 1.0, -0.25), ke: b3(7.35, 0.95, -0.02), lihat: RENDAH, lihatKe: b3(6.7, 0.86, 0.66), fov: 38, lama: 4.5 },
        isyarat: [{ siapa: 'Pak RT', klip: 'merendah', bawa: 'duaRibu', raih: () => RENDAH, mood: 'senang' }, { t: 0.4, siapa: 'Farel', lihat: RENDAH }] },
      { pilih: true, kamera: { dari: b3(5.95, 1.12, 1.2), ke: b3(6.05, 1.1, 1.2), lihat: 'Farel', naik: -0.1, fov: 40, fovKe: 37, lama: 9 }, isyarat: [{ siapa: 'Farel', mood: 'malu', lihat: RENDAH }, { t: 1.7, siapa: 'Farel', lihat: KERUMUNAN }, { t: 3.4, siapa: 'Farel', lihat: MENONTON }, { t: 5.1, siapa: 'Farel', lihat: RENDAH }],
        tunggu: [{ siapa: 'Pak RT', raih: GOYANG, lihat: KERUMUNAN, mood: 'malu' }, { siapa: 'Farel', lihat: 'Pak RT' }] },
    ],
  },
  /** N. Tiga cara melapor, menurut pilihannya. */
  laporCicil: lapor('senang', [
    { siapa: 'Farel', teks: 'Pak RT mau nyicil, Mbah. Mulai besok.', jeda: 0.2, acara: [[0, 'bukuBuka']], kamera: { ...berdua, geser: 0.9 }, isyarat: [{ t: 0.4, siapa: 'Farel', klip: 'bicaraB' }] },
    { lama: 1.7, kamera: { dari: w3(0.72, 1.95, 1.34), ke: w3(0.7, 1.88, 1.3), lihat: DI_BUKU, fov: 36, lama: 2 }, isyarat: [{ siapa: 'Mbah', klip: 'menulis', bawa: 'pulpen', raih: pena, lihat: DI_BUKU }] },
    { siapa: 'Mbah', teks: 'Ngomongnya berdua aja, ya? Pinter.', jeda: 0.4, kamera: { ...berdua, dari: w3(2.3, 1.6, 1.6), ke: w3(2.1, 1.55, 1.55), fov: 42 }, isyarat: [{ siapa: 'Mbah', klip: null, bawa: null, raih: null, lihat: 'Farel', mood: 'senang' }, { t: 0.2, siapa: 'Farel', ke: dw(0.68, 1.62), laju: 0.8 }, { t: 0.7, siapa: 'Mbah', sentuh: { siapa: 'Farel', di: 'kepala' } }] },
  ], 'senang'),
  laporPergi: lapor('malu', [
    { siapa: 'Farel', teks: 'Pak RT... lagi pergi, Mbah.', jeda: 0.5, acara: [[0, 'bukuBuka']], kamera: { ...wajahFarel, geser: 0.9 }, isyarat: [{ siapa: 'Pak RT', ke: LEWAT[1], laju: 1.8 }, { siapa: 'Farel', raih: () => w3(0.56, 0.72, 1.7), lihat: w3(0.9, 0.2, 1.3) }] },
    { siapa: 'Mbah', teks: 'Pergi? Oh... ya sudah.', jeda: 0.6, kamera: { ...wajahMbah, lama: 5 }, isyarat: [{ t: 0.3, siapa: 'Mbah', lihat: LUAR }, { t: 1.5, siapa: 'Mbah', mood: 'sedih' }, { t: 2.3, siapa: 'Mbah', lihat: 'Farel' }] },
    // Pak RT lewat di gang, di belakang Farel yang tidak tahu
    { lama: 3, kamera: { dari: w3(0.1, 1.62, -0.35), ke: w3(0.2, 1.6, -0.25), lihat: w3(1.2, 1.15, 4), fov: 46, lama: 3.2 }, isyarat: [{ siapa: 'Mbah', lihat: 'Pak RT' }, { siapa: 'Farel', lihat: w3(0.8, 0.3, 1.2) }] },
    { siapa: 'Mbah', teks: 'Padahal lampu jalan yang baru itu dia beli pakai uangnya sendiri.', jeda: 0.6, kamera: { ...wajahMbah, lama: 5 }, isyarat: [{ siapa: 'Mbah', lihat: LUAR }, { t: 1.6, siapa: 'Mbah', lihat: 'Farel' }, { t: 1.4, siapa: 'Farel', mood: 'malu', klip: 'tunduk' }] },
  ], 'sedih', { pemeran: { ...DI_WARUNG.pemeran, 'Pak RT': LEWAT[0] }, tinggal: ['Pak RT'] }, 'Berarti masih dua. Besok aja, Le.'),
  laporLunas: lapor('biasa', [
    // sepuluh ribunya di meja, dan Mbah tidak langsung mengambilnya
    { siapa: 'Farel', teks: 'Lunas, Mbah. Sepuluh ribu.', jeda: 0.8, acara: [[0, 'bukuBuka']], kamera: { ...berdua, geser: 0.9 }, isyarat: [{ siapa: 'Farel', bawa: 'tigaRibu', klip: 'beri' }, { t: 0.8, siapa: 'Farel', raih: () => w3(0.86, 1.2, 1.18) }, { t: 1.2, siapa: 'Mbah', lihat: w3(0.86, 1.15, 1.18) }] },
    { siapa: 'Mbah', teks: 'Uangnya pas. Tapi Pak RT tadi lewat, nggak mau mampir.', jeda: 0.6, kamera: { ...wajahMbah, lama: 6 }, isyarat: [{ siapa: 'Mbah', klip: 'terima', sambut: { dari: 'Farel', sisi: 'R' } }, { t: 0.6, siapa: 'Mbah', bawa: 'tigaRibu' }, { t: 0.61, siapa: 'Farel', bawa: null, raih: null, klip: null }, { t: 0.9, siapa: 'Mbah', klip: 'hitungUang' }, { t: 2.6, siapa: 'Mbah', klip: null, lihat: LUAR, mood: 'sedih' }, { t: 3.8, siapa: 'Mbah', lihat: 'Farel' }] },
    { lama: LAMA_KALENG + 0.1, kamera: { dari: w3(-0.1, 1.85, 1.5), ke: w3(0, 1.8, 1.46), lihat: w3(0.78, 1.26, 0.72), fov: 42, lama: LAMA_KALENG + 0.2 }, isyarat: [{ siapa: 'Farel', lihat: w3(0.76, 1.25, 0.84) }, ...masukKaleng(0.05)] },
    { siapa: 'Farel', teks: 'Itu... uang belanja istrinya, Mbah.', jeda: 0.7, kamera: wajahFarel, isyarat: [{ siapa: 'Farel', klip: 'garuk', mood: 'malu', lihat: w3(0.8, 0.9, 1.1) }, { t: 1, siapa: 'Farel', klip: null }] },
  ], 'sedih'),
};
