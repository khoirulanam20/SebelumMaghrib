import { WARGA } from '../actors/warga';
import { BUDI, TEMPAT, diTapak, walkHeight, type P2 } from '../world/layout';
import type { GameState } from './state';
import type { Isyarat, Lakon, P3 } from './sutradara';
import { LETAK } from './tokoh';

// Alasan Farel menagih utang: malam hari 4 ia mendengar Mbah dan agen warung di teras, dan pagi hari 5 sepeda Bapak hampir dijual.
const halus = (t: number) => { const u = Math.max(0, Math.min(1, t)); return u * u * (3 - 2 * u); }, naik = (p: P2, y: number): P3 => [p.x, walkHeight(p.x, p.z) + y, p.z];

// ---------- malam hari 4 ---------- (tinggi di rumah dihitung dari 0)
const k2 = (u: number, v: number) => diTapak(BUDI, u, v), k3 = (u: number, y: number, v: number): P3 => { const p = k2(u, v); return [p.x, y, p.z]; };
const YAW = BUDI.rot, GALON = k2(2.72, -0.15), PINTU = k2(0.3, 0.74), BANGKU = LETAK.teras, AGEN = { ...k2(-1.02, 2.5), yaw: YAW + Math.PI + 0.75 };
/** Gelas di bawah keran galon, lalu di bibirnya. */
const KERAN = k3(3.02, 1.12, -0.13), KE_PINTU = k3(-0.2, 1.35, 1.2);
/** Agen pulang: turun dari teras, lewat jembatan, lalu menyusuri gang ke timur sampai gelap. */
const PULANG = [k2(-0.05, 2.9), k2(0, 4.2), k2(0.1, 6.9), k2(15, 7.5)];
const koin = (t: number): P3 => k3(-1.93, 0.98 + 0.12 * Math.abs(Math.cos(t * 2.6)), 1.98), PANGKU = k3(-1.76, 0.86, 1.99);
export const TANDA_AGEN = 'agen';
/** Malam sesudah misi markas, sebelum misi Mas Yanto. Yang simpanannya sudah lewat hari itu tidak mendapatkannya. */
export const malamAgen = (s: GameState) => s.tamat.markas === s.day && !('utangYanto' in s.misi) && !('utangYanto' in s.tamat) && !s.hariIni.includes(TANDA_AGEN);
/** Jam yang terlihat di layar selama adegannya. */
export const JAM_AGEN = 20.5;
const telinga = { siapa: 'Farel', lihat: KE_PINTU, hadap: k2(0.15, 1.3) } satisfies Isyarat;

const MALAM: Lakon = {
  farel: { hadap: k2(0, 0), diam: true }, langsung: true, tembus: true, sepi: true, tinggal: ['Agen'], pemeran: { Mbah: BANGKU }, tamu: { Agen: { look: WARGA.arif, di: AGEN, yaw: AGEN.yaw } },
  awal: [{ siapa: 'Farel', merem: true }, { siapa: 'Agen', lihat: 'Mbah', bawaKiri: 'kaleng' }, { siapa: 'Mbah', lihat: 'Agen', mood: 'sedih' }],
  babak: [
    // a. terbangun karena haus
    { lama: 2.6, acara: [[0, 'tidur'], [1.5, 'dudukDiKasur']], kamera: { dari: k3(-1.35, 1.9, 0.5), ke: k3(-1.5, 1.75, 0.1), lihat: k3(-2.7, 0.85, -1.9), fov: 48, lama: 3 }, isyarat: [{ t: 1, siapa: 'Farel', merem: false }] },
    { lama: 2.3, acara: [[0.35, 'malamTurun']], kamera: { dari: k3(-1.62, 1.72, 0.62), ke: k3(-1.7, 1.78, 0.75), lihat: k3(-2.15, 0.95, -1.95), fov: 46, lama: 2.4 }, isyarat: [{ siapa: 'Farel', klip: null }] },
    { lama: 3.5, acara: [[0, 'malamBangun']], kamera: { dari: k3(2.95, 1.75, 0.85), ke: k3(2.75, 1.7, 0.8), lihat: k3(0.2, 0.85, -0.6), lihatKe: k3(2.3, 0.95, -0.3), fov: 58, lama: 3.5 }, isyarat: [{ t: 0.02, siapa: 'Farel', ke: k2(-0.9, -0.35), laju: 1.5 }, { t: 1, siapa: 'Farel', ke: GALON, laju: 1.35, hadap: k2(3.4, -0.13) }] },
    { lama: 2.9, kamera: { dari: k3(1.75, 1.3, 0.75), ke: k3(1.9, 1.28, 0.7), lihat: k3(2.85, 0.98, -0.15), fov: 42, lama: 3 }, isyarat: [{ siapa: 'Farel', bawa: 'gelas', raih: () => KERAN, lihat: KERAN, hadap: k2(3.4, -0.13) }, { t: 1.1, siapa: 'Farel', lihat: null, raih: () => k3(2.9, 1.16, -0.1) }] },
    // b. ada suara dari teras
    { siapa: 'Agen', teks: 'Barang yang bulan lalu belum lunas, Mbah.', jeda: 0.2, kamera: { dari: k3(1.5, 1.35, 0.6), ke: k3(1.62, 1.33, 0.56), lihat: 'Farel', naik: -0.06, fov: 38, fovKe: 35, lama: 3.6 }, isyarat: [{ t: 0.5, siapa: 'Farel', raih: null, lihat: KE_PINTU, mood: 'kaget' }, { t: 1.3, siapa: 'Farel', hadap: PINTU }, { t: 2.2, siapa: 'Farel', bawa: null }] },
    { siapa: 'Mbah', teks: 'Iya, Mas. Yang ngutang di warung juga belum pada bayar.', jeda: 0.2, lama: 3.4, kamera: { dari: k3(-1.0, 1.55, -0.95), ke: k3(-0.9, 1.5, -0.85), lihat: k3(1.3, 0.95, 0.3), lihatKe: k3(0.4, 1, 0.65), fov: 50, lama: 4 }, isyarat: [{ siapa: 'Farel', klip: 'jinjit', ke: k2(1.2, 0.3), laju: 0.95 }, { t: 1.7, siapa: 'Farel', ke: PINTU, laju: 0.7, hadap: k2(0.15, 1.3) }, { ...telinga, t: 3.1, klip: 'intip' }] },
    // c. di teras
    { siapa: 'Agen', teks: 'Bos saya cuma kasih waktu sampai tanggal tiga Januari.', jeda: 0.3, acara: [[0, 'terasLihat']], kamera: { dari: k3(1.25, 1.75, 3.9), ke: k3(0.95, 1.7, 3.75), lihat: k3(-1.4, 1.08, 2.05), fov: 42, lama: 4.6 }, isyarat: [{ siapa: 'Agen', klip: 'bicaraC', lihat: 'Mbah' }, telinga] },
    { siapa: 'Mbah', teks: 'Kalau lewat?', jeda: 0.3, kamera: { dari: k3(-0.78, 1.2, 1.98), ke: k3(-0.84, 1.2, 1.96), lihat: 'Mbah', naik: -0.03, fov: 38, lama: 2.6 } },
    { siapa: 'Agen', teks: 'Kirimannya dihentikan, Mbah. Maaf.', jeda: 0.6, kamera: { dari: k3(-1.12, 1.42, 1.42), ke: k3(-1.1, 1.42, 1.5), lihat: 'Agen', naik: -0.06, fov: 42, fovKe: 39, lama: 3.6 }, isyarat: [{ siapa: 'Agen', klip: null, mood: 'sedih' }, { t: 1.9, siapa: 'Agen', klip: 'tunduk' }] },
    // d. di balik pintu
    { siapa: 'Farel', teks: 'Tanggal tiga... itu kan hari aku pulang.', jeda: 0.5, acara: [[0, 'terasDengar']], kamera: { dari: k3(-0.95, 1.2, 0.3), ke: k3(-0.85, 1.19, 0.33), lihat: 'Farel', naik: -0.04, fov: 38, fovKe: 34, lama: 3.8 }, isyarat: [{ ...telinga, mood: 'sedih', klip: 'intip' }, { t: 1.5, siapa: 'Farel', klip: null, lihat: k3(-0.4, 0.5, 0.4) }] },
    // e. kaleng, dan tanah di pinggir sawah
    { siapa: 'Agen', teks: 'Dikumpulin di kaleng ini aja, Mbah. Nanti saya ambil sekalian.', jeda: 0.3, acara: [[0, 'terasLihat']], kamera: { dari: k3(-2.95, 1.42, 2.9), ke: k3(-2.8, 1.4, 2.8), lihat: k3(-1.6, 1.0, 2.0), fov: 50, lama: 4.8 },
      isyarat: [{ siapa: 'Agen', klip: null, mood: 'biasa', bawaKiri: null, bawa: 'kaleng', ke: k2(-1.3, 2.38), laju: 0.8, hadap: BANGKU }, { t: 0.6, siapa: 'Agen', raih: () => k3(-1.62, 0.96, 2.05) }, { t: 1.1, siapa: 'Mbah', sambut: { dari: 'Agen', sisi: 'L' }, lihat: k3(-1.62, 0.96, 2.05) }, { t: 1.8, siapa: 'Mbah', bawaKiri: 'kaleng', raihKiri: () => PANGKU }, { t: 1.81, siapa: 'Agen', bawa: null, raih: null }, { t: 2.4, siapa: 'Mbah', lihat: 'Agen' }] },
    { siapa: 'Agen', teks: 'Oh iya. Ada yang nanya-nanya tanah di pinggir sawah. Harganya bagus, lho.', jeda: 0.2, kamera: { dari: k3(-1.1, 1.42, 1.36), ke: k3(-1.05, 1.42, 1.42), lihat: 'Agen', naik: -0.06, fov: 46, lama: 5 }, isyarat: [{ siapa: 'Agen', hadap: k2(-1.5, 1.66), mood: 'senang' }, { t: 1, siapa: 'Agen', klip: 'tunjukBelakang' }, { t: 3, siapa: 'Agen', klip: null }] },
    { siapa: 'Mbah', teks: 'Tanah itu nggak dijual, Mas.', jeda: 0.7, kamera: { dari: k3(-0.72, 1.2, 1.84), ke: k3(-0.82, 1.19, 1.83), lihat: 'Mbah', naik: -0.03, fov: 38, fovKe: 35, lama: 3.4 }, isyarat: [{ siapa: 'Mbah', mood: 'biasa' }, { t: 0.5, siapa: 'Mbah', klip: 'geleng' }] },
    // f. ia pamit dan berjalan pulang, lalu Mbah sendirian dengan kalengnya
    { siapa: 'Agen', teks: 'Ya sudah. Mari, Mbah.', jeda: 0, lama: 4.6, kamera: { dari: k3(-3.0, 1.95, 1.75), ke: k3(-3.05, 2.0, 1.72), lihat: k3(-0.9, 1.05, 2.9), lihatKe: k3(0.3, 0.9, 5.2), fov: 50, lama: 4.6 }, isyarat: [{ siapa: 'Agen', klip: 'angguk', mood: 'biasa' }, { t: 1.1, siapa: 'Agen', klip: null, lihat: null, ke: PULANG[0], laju: 1.3 }, { t: 2, siapa: 'Agen', ke: PULANG[1], laju: 1.3 }, { t: 3.05, siapa: 'Agen', ke: PULANG[2], laju: 1.5 }, { t: 1.2, siapa: 'Mbah', klip: null, lihat: 'Agen' }] },
    { lama: 4, kamera: { dari: k3(-0.55, 1.22, 2.95), ke: k3(-0.8, 1.15, 2.75), lihat: k3(-1.84, 1.0, 1.8), fov: 36, lama: 4.2 }, isyarat: [{ t: 0.6, siapa: 'Agen', ke: PULANG[3], laju: 1.6 }, { siapa: 'Mbah', lihat: PANGKU, mood: 'sedih', bawa: 'uang', raih: koin }, { t: 0.65, siapa: 'Mbah', bunyi: 'coin' }, { t: 1.85, siapa: 'Mbah', bunyi: 'coin' }, { t: 2.1, siapa: 'Mbah', bawa: null, raih: null }, { t: 2.9, siapa: 'Mbah', lihat: k3(-1.6, 1.1, 6) }] },
    // g. Farel kembali ke kasur dengan kepala menunduk
    { lama: 3.2, acara: [[0, 'terasDengar'], [1.5, 'pulas']], kamera: { dari: k3(0.9, 1.5, -0.9), ke: k3(0.8, 1.55, -0.95), lihat: k3(0.1, 0.9, 0.5), lihatKe: k3(-1.6, 0.9, -0.9), fov: 50, lama: 3.2 }, isyarat: [{ siapa: 'Farel', klip: null, lihat: null, mood: 'sedih', ke: k2(-0.8, 0.1), laju: 0.95 }, { t: 1.2, siapa: 'Farel', ke: k2(-1.9, -1.1), laju: 0.95 }] },
  ],
};

// ---------- pagi hari 5 ---------- (tinggi dihitung dari tanah)
const G = TEMPAT.gudang, dg = (u: number, v: number) => diTapak(G, u, v), g3 = (u: number, y: number, v: number) => naik(dg(u, v), y);
const SEPEDA = g3(0, 0.6, -0.42), MASUK = dg(-0.86, 0.34), MBAH = LETAK.dalamGudang;
/** Kain lap di sadel dan palangnya. */
const lap = (t: number): P3 => g3(-0.16 + Math.sin(t * 3.1) * 0.13, 0.67 + Math.abs(Math.cos(t * 3.1)) * 0.03, -0.4), sadel = (): P3 => g3(-0.24, 0.66, -0.4);
/** Engselnya di (0.52, 1.23): Mbah memegang ujung daunnya dan mengitarinya dari luar sampai rapat. Seirama dengan PINTU.lama di gudangLetak.ts. */
const sudut = (t: number) => 2.8 * (1 - halus(t / 2.4)), ujung = (t: number): P3 => g3(0.52 - 0.9 * Math.cos(sudut(t)), 1, 1.23 + 0.9 * Math.sin(sudut(t)) + 0.05), putari = (a: number): P2 => dg(0.52 - 1.42 * Math.cos(a), 1.23 + 1.42 * Math.sin(a));
const gembok = (): P3 => g3(-0.4, 0.95, 1.36);

const SEPEDA_DIJUAL: Lakon = {
  farel: { di: dg(-0.3, 2.15), hadap: G }, tembus: true, potong: true, tinggal: ['Mbah'], pemeran: { Mbah: MBAH }, awal: [{ siapa: 'Mbah', bawa: 'kain', raih: lap, lihat: SEPEDA, mood: 'sedih' }, { siapa: 'Farel', lihat: 'Mbah' }],
  babak: [
    // dari luar: pintunya terbuka, dan Mbah mengelap sepeda yang belum pernah dilihat Farel
    { lama: 3, kamera: { dari: g3(0.5, 1.62, 4.0), ke: g3(0.3, 1.5, 3.3), lihat: g3(-0.1, 0.85, 0.2), fov: 44, lama: 3.2 }, isyarat: [{ t: 0.9, siapa: 'Farel', ke: dg(-0.42, 1.4), laju: 1, hadap: G, lihat: SEPEDA }] },
    { siapa: 'Mbah', teks: 'Ini sepeda bapakmu, waktu dia seumur kamu.', jeda: 0.5, kamera: { dari: g3(0.74, 1.0, -0.98), ke: g3(0.58, 0.95, -1.0), lihat: g3(-0.35, 0.72, -0.1), fov: 60, lama: 4.6 }, isyarat: [{ siapa: 'Farel', ke: MASUK, laju: 1, hadap: dg(-0.2, -0.42), mood: 'kaget', lihat: SEPEDA }] },
    { siapa: 'Mbah', teks: 'Besok ada yang mau lihat.', jeda: 0.3, kamera: { dari: g3(-0.72, 1.28, -0.95), ke: g3(-0.68, 1.27, -0.9), lihat: 'Mbah', naik: -0.05, fov: 42, lama: 3.2 }, isyarat: [{ siapa: 'Mbah', raih: sadel, lihat: SEPEDA }, { t: 0.02, siapa: 'Mbah', klip: 'angguk' }, { t: 1, siapa: 'Mbah', klip: 'angguk' }, { t: 2, siapa: 'Mbah', klip: 'angguk' }] }, // mengangguk saja, tangannya diam: gambar berikutnya muka Farel, tepat di belakangnya
    { siapa: 'Farel', teks: 'Dijual?', jeda: 0.7, kamera: { dari: g3(0.35, 0.95, -0.95), ke: g3(0.28, 0.94, -0.88), lihat: 'Farel', naik: -0.04, fov: 38, fovKe: 35, lama: 2.6 }, isyarat: [{ siapa: 'Farel', lihat: 'Mbah', mood: 'kaget' }] },
    { siapa: 'Mbah', teks: 'Sepeda kan nggak bisa dimakan, Le.', jeda: 1, kamera: { dari: g3(-0.72, 1.24, -0.92), ke: g3(-0.62, 1.24, -0.85), lihat: 'Mbah', naik: -0.05, fov: 40, fovKe: 36, lama: 4 }, isyarat: [{ siapa: 'Mbah', lihat: 'Farel', mood: 'senang' }, { t: 1.7, siapa: 'Mbah', raih: lap, lihat: SEPEDA, mood: 'sedih' }] },
    { siapa: 'Farel', teks: 'Semalam aku dengar, Mbah. Yang utang di warung... biar aku yang nagih.', jeda: 0.5, kamera: { dari: g3(0.35, 0.95, -0.95), ke: g3(0.2, 0.94, -0.8), lihat: 'Farel', naik: -0.04, fov: 40, fovKe: 35, lama: 5.4 }, isyarat: [{ siapa: 'Farel', lihat: SEPEDA, mood: 'sedih' }, { t: 1.6, siapa: 'Farel', lihat: 'Mbah' }, { t: 2.6, siapa: 'Farel', mood: 'biasa', klip: 'tunjukDada' }] },
    { siapa: 'Mbah', teks: 'Ya sudah, kita coba. Yang mau lihat biar nunggu dulu.', jeda: 0.4, kamera: { dari: g3(-0.9, 1.3, -1.0), ke: g3(-0.82, 1.28, -0.98), lihat: g3(-0.4, 1.0, 0.2), fov: 60, lama: 4.4 }, isyarat: [{ siapa: 'Mbah', raih: null, hadap: MASUK, lihat: 'Farel', mood: 'senang' }, { t: 1.2, siapa: 'Mbah', sentuh: { siapa: 'Farel', di: 'kepala' } }, { t: 1.3, siapa: 'Farel', klip: null, mood: 'senang' }, { t: 3.2, siapa: 'Mbah', sentuh: null, bawa: null }] },
    // kainnya dipasang lagi, lalu keduanya keluar
    { lama: 2.4, acara: [[0.75, 'gudangTutupKain']], kamera: { dari: g3(-0.92, 1.4, -1.0), ke: g3(-0.88, 1.36, -0.96), lihat: g3(0.12, 0.75, 0.0), fov: 62, lama: 2.5 }, isyarat: [{ siapa: 'Farel', ke: dg(-0.4, 1.1), laju: 1.2, lihat: null }, { siapa: 'Mbah', ke: dg(0.5, 0.2), laju: 1, hadap: dg(0.2, -0.42), lihat: SEPEDA }, { t: 0.6, siapa: 'Mbah', klip: 'tarikKain' }, { t: 1.2, siapa: 'Farel', ke: dg(-1.85, 2.5), laju: 1.7, hadap: dg(-0.2, 1.5) }] },
    { lama: 2.9, kamera: { dari: g3(-2.3, 1.75, 5.5), ke: g3(-2.1, 1.7, 5.3), lihat: g3(0, 0.9, 1.5), fov: 46, lama: 6 }, isyarat: [{ siapa: 'Mbah', klip: null, ke: dg(0.12, 1.15), laju: 1.3, lihat: null }, { t: 0.95, siapa: 'Mbah', ke: dg(0.45, 2.75), laju: 1.5 }, { t: 2, siapa: 'Mbah', ke: putari(2.5), laju: 1.5, hadap: dg(1.39, 1.54) }, { siapa: 'Farel', lihat: 'Mbah' }] },
    // daun pintunya didorong rapat, lalu digembok
    { lama: 2.9, acara: [[0.35, 'gudangTutup']], isyarat: [{ siapa: 'Mbah', raih: () => ujung(0), hadap: dg(1.39, 1.54) }, ...[2.1, 1.6, 1.1, 0.55].map((a, i): Isyarat => ({ t: 0.35 + i * 0.5, siapa: 'Mbah', ke: putari(a), laju: 1.9, lihat: g3(0, 1, 1.3) })), { t: 0.35, siapa: 'Mbah', raih: ujung }, { t: 2.35, siapa: 'Mbah', ke: dg(-0.5, 1.95), laju: 1.3, hadap: dg(-0.4, 1.2) }] },
    { lama: 2, acara: [[0.9, 'gudangGembok']], kamera: { dari: g3(-1.5, 1.35, 2.75), ke: g3(-1.35, 1.3, 2.65), lihat: g3(-0.4, 0.98, 1.45), fov: 40, lama: 2 }, isyarat: [{ siapa: 'Mbah', ke: dg(-0.5, 1.95), laju: 1.3, hadap: dg(-0.4, 1.2), raih: gembok, bawa: 'kunci', lihat: gembok() }, { siapa: 'Farel', hadap: dg(-0.4, 1.3) }, { t: 1.3, siapa: 'Mbah', raih: null }, { t: 1.6, siapa: 'Mbah', bawa: null, lihat: 'Farel' }] },
  ],
};

export const AGEN_WARUNG: Record<string, Lakon> = { malamAgen: MALAM, sepedaDijual: SEPEDA_DIJUAL };
