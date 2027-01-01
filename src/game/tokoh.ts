import { menurutJanji } from './janji';
import { DENAH_MBAH, DERMAGA, DESA, HALTE, HOUSES, MELATI, PLACES, PUSAT, TEMPAT, diTapak, padaJalan, type P2 } from '../world/layout';
import { dekatDi } from '../world/jalur.ts';
import type { GameState } from './state';

// Daftar tokoh cerita dan tempatnya sehari-hari. Tanpa Three.js.
export const TOKOH = ['Mbah', 'Rangga', 'Rizky', 'Nabila', 'Dafa', 'Mas Yanto', 'Pak RT'] as const;
export type Tokoh = (typeof TOKOH)[number];
/** Yang memanggil, mencari, dan memberi izin main malam. */
export const ORANG_RUMAH: Tokoh = 'Mbah';

export interface Tempat extends P2 {
  yaw: number; masak?: boolean;
  /** Duduk di bangku setinggi ini (m). */
  duduk?: number;
  /** Duduk di motor yang diparkir di titik ini. */
  motor?: boolean;
  /** Duduk memancing di tepi dermaga. */
  mancing?: boolean;
  /** Titik pemain berdiri saat mengajak bicara, kalau bukan di tempat tokohnya (misalnya di depan meja warung). */
  bicara?: P2;
}
/** Menghadap ke sebuah titik. */
export const hadap = (dari: P2, ke: P2): Tempat => ({ ...dari, yaw: Math.atan2(ke.x - dari.x, ke.z - dari.z) });
const di = (p: P2, dx: number, dz: number): P2 => ({ x: p.x + dx, z: p.z + dz });

const L = PLACES.lapangan, M = TEMPAT.markas, B = TEMPAT.benteng, G = TEMPAT.gudang;
const halte = dekatDi(DESA, HALTE.x, HALTE.z).s, ojek = padaJalan(DESA, halte + 6.5, 4.3), jalanOjek = padaJalan(DESA, halte + 8, 0);
/** Kentongan di tiang depan pos ronda, setinggi tempat memukulnya. */
export const KENTONGAN = { ...diTapak(TEMPAT.pos, 1.6, 1.53), y: 1.72 };
/** Tiang listrik yang lampunya menerangi halte kampung. */
export const TIANG_LAMPU: P2 = { x: -23.74, z: 3.09 };
const OJEK_PASAR = { x: 259.6, z: -6.3 };
export const LETAK = {
  halaman: { ...PLACES.ibu, yaw: 0 }, teras: { ...DENAH_MBAH.bangku, yaw: 0, duduk: 0.42 },
  warung: { x: TEMPAT.warung.x, z: TEMPAT.warung.z, yaw: TEMPAT.warung.rot, bicara: PLACES.warung },
  /** Tempat Mbah berhenti saat berjalan ke warung bersama Farel. */
  depanWarung: { ...diTapak(TEMPAT.warung, 1.9, 3.6), yaw: TEMPAT.warung.rot },
  /** Mbah menata rak di ujung, dekat toples permen. */
  rak: { ...diTapak(TEMPAT.warung, 1.3, -0.95), yaw: TEMPAT.warung.rot, bicara: PLACES.warung },
  /** Mangkal di tepi jalan, motornya menghadap ke jalan. */
  ojek: { ...ojek, yaw: Math.atan2(jalanOjek.x - ojek.x, jalanOjek.z - ojek.z), motor: true },
  /** Hari 1 ia mangkal di depan gerbang pasar. */
  ojekPasar: { ...OJEK_PASAR, yaw: Math.atan2(-1.5, -OJEK_PASAR.z), motor: true },
  /** Di bawah lampu jalan dekat halte kampung: tiang listrik terdekat dari halte, lihat world.ts. */
  lampuJalan: hadap({ x: TIANG_LAMPU.x + 0.62, z: TIANG_LAMPU.z - 0.62 }, TIANG_LAMPU),
  balai: { ...PLACES.balai, yaw: 0 }, pos: { ...PLACES.pakRt, yaw: TEMPAT.pos.rot }, kentongan: hadap(diTapak(TEMPAT.pos, 1.78, 2.06), KENTONGAN), /** Di samping serambi musala, memegang mikrofon toanya. */ toa: { ...diTapak(TEMPAT.musala, 2.3, 5.9), yaw: TEMPAT.musala.rot },
  mancing: { ...DERMAGA.rizky, yaw: Math.PI / 2, mancing: true },
  /** Berdiri di dermaga, sesudah mancing. */
  dermaga: { ...di(PLACES.mancing, 0.4, 1.6), yaw: 1.4 },
  /** Setengah lingkaran di lapangan, menghadap pemain. */
  mainBola: { Rangga: hadap(di(L, 0.2, -2.6), L), Dafa: hadap(di(L, 1.9, -2.2), L), Rizky: hadap(di(L, -1.9, -2.1), L), Nabila: hadap(di(L, -2.7, -1.1), L) },
  /** Yang menonton dari pinggir lapangan. */
  nonton: { Rizky: { x: -19, z: 31.2, yaw: 0 }, Nabila: { x: -17.8, z: 31, yaw: 0 } },
  /** Anak kecil di pinggir lapangan yang jadi kiper tim Farel. */
  kiperKecil: { x: -27.4, z: 31, yaw: 0 },
  /** Tempat Rangga berdiri sesudah mengembalikan sandal Farel. */
  ajakMain: hadap(di(L, 0.78, -1.64), di(L, 0, 0.5)),
  /** Di depan balai, tempat Dafa mengambil bola, dan ujung larinya di lapangan. */
  ambilBola: { ...di(PLACES.balai, 1.9, -2.6), yaw: 0 }, bawaBola: { ...di(L, 1.6, 0.4), yaw: 0 },
  markas: { Rangga: hadap(diTapak(M, 0.5, 2.1), PLACES.markas), Dafa: hadap(diTapak(M, -1.1, 2.3), PLACES.markas) },
  benteng: { Nabila: hadap(diTapak(B, 0.9, 1.9), PLACES.kelereng), Rizky: hadap(diTapak(B, -1.6, 3), PLACES.kelereng) },
  /** Nabila menata kelereng di lingkaran saat Farel pertama kali datang. */
  susunKelereng: hadap(diTapak(B, 1.4, 3.45), PLACES.kelereng),
  depanRumah: hadap(PLACES.panggil, PLACES.rumah),
  // ---------- hari 5 dan 6 ----------
  /** Sama dengan `ojek`, tetapi milik misi: selama memakai ini ia tidak menarik penumpang. */
  mangkal: { ...ojek, yaw: Math.atan2(jalanOjek.x - ojek.x, jalanOjek.z - ojek.z), motor: true },
  depanGudang: hadap(diTapak(G, 0.8, 2.3), G), /** Di dalam gudang, di samping sepeda Bapak. */ dalamGudang: hadap(diTapak(G, -0.02, 0.1), diTapak(G, -0.12, -0.42)), rizkyLatihan: hadap({ x: -33.2, z: -33 }, PLACES.belajar), /** Menonton di tepi gang. */ rizkyBelajar: hadap({ x: -23.6, z: -32.4 }, { x: -19.9, z: -34.3 }),
  yantoPos: { ...diTapak(TEMPAT.pos, -1.9, 2.75), yaw: TEMPAT.pos.rot }, /** Tempat sembunyinya kali ini, dan tempat ia keluar: diisi `aturSembunyi`. */ yantoJemuran: hadap(diTapak(HOUSES[16], -4.45, -1), diTapak(HOUSES[16], -6.4, -1)), yantoKeluar: { ...PLACES.jemuran, yaw: 0 },
  /** Yang hadir di pangkalan saat Mas Yanto ditagih. */
  pangkalan: { 'Mas Yanto': hadap({ x: -7.2, z: 6 }, { x: -9.2, z: 4.8 }), Rangga: hadap({ x: -9.6, z: 6.4 }, { x: -7.2, z: 6 }), Dafa: hadap({ x: -10.5, z: 5.9 }, { x: -7.2, z: 6 }) },
  bapakPangkalan: [{ ...hadap({ x: -4.3, z: 8.18 }, { x: -5.1, z: 6 }), duduk: 0.46 }, { ...hadap({ x: -5.35, z: 8.18 }, { x: -5.1, z: 6 }), duduk: 0.46 }],
  /** Rangga menunggu di tiang warung, lalu menonton dari pagar balai bersama Dafa. */
  tiangWarung: hadap(diTapak(TEMPAT.warung, 2.9, 3.9), PLACES.warung),
  pagarBalai: { Rangga: hadap(diTapak(PUSAT.balai, -4.6, 7), PLACES.balai), Dafa: hadap(diTapak(PUSAT.balai, -5.7, 6.6), PLACES.balai) },
  sampingBalai: hadap(diTapak(PUSAT.balai, 6.3, 0.4), PLACES.sampingBalai),
  wargaBalai: [hadap(diTapak(PUSAT.balai, -1.4, 7.2), PLACES.balai), hadap(diTapak(PUSAT.balai, 0.55, 7.7), PLACES.balai), hadap(diTapak(PUSAT.balai, 1.4, 7.1), PLACES.balai)],
  /** Nabila membantu di halaman rumahnya. */
  halamanNabila: { ...diTapak(HOUSES[13], 1.5, HOUSES[13].d / 2 + 2.1), yaw: HOUSES[13].rot + 0.6 },
} satisfies Record<string, Tempat | Tempat[] | Partial<Record<Tokoh, Tempat>>>;

/** Titik ronda Pak RT: memukul kentongan di pos, berkeliling di Gang Melati, lalu memukulnya lagi sebelum pulang. */
export const TITIK_RONDA: Tempat[] = [LETAK.kentongan, ...[0.45, 0.8, 0.45].map((u) => { const { x, z } = padaJalan(MELATI, MELATI.panjang * u, 0.9); return { x, z, yaw: 0 }; }), LETAK.kentongan];
/** Pagi-pagi Pak RT di musala mengumumkan bersih selokan lewat toa. Bukan undangan: kerja baktinya side quest sendiri. */
export const diToa = (s: GameState) => (s.day === 3 || s.day === 7) && s.hour >= 6.4 && s.hour < 8.5;

/** Hari 3 menjelang siang Pak RT mengganti lampu jalan sendirian. Baru di hari 6 Farel tahu lampunya dibeli dengan uang siapa. */
export const gantiLampu = (s: GameState) => s.day === 3 && s.hour >= 9.5 && s.hour < 13;

/** Jam pagi saat semua orang keluar rumah, dan jam mereka pulang. */
export const KELUAR = 5.5, PULANG = 17.75, BUBAR = 22;
/** Pak RT berkeliling membawa senter di antara jam ini. */
export const RONDA = 20.8, RONDA_SELESAI = 22.8;
/** Jam anak-anak berhenti main bola. */
export const BUBAR_BOLA = 17.4;
/** Jam Mbah membuka warung, dan jam ia menutupnya lalu pulang. */
export const WARUNG_BUKA = 7, WARUNG_TUTUP = 17;
/** Mbah berangkat sebelum jam buka, supaya jam 7 sudah siap. */
const BERANGKAT_WARUNG = WARUNG_BUKA - 0.31;
/** Pagi hari ini Mbah pamit duluan waktu Farel bangun (lihat lakonTidur.ts), jadi ia sudah berangkat. */
const pamitDuluan = (s: GameState) => s.misi.utangPakRt === 'namaKedua' || s.misi.utangBuTejo === 'bukuTerakhir';
const siang = (s: GameState) => s.hour >= KELUAR && s.hour < PULANG;
/** Farel sudah kenal markas, jadi gengnya berkumpul di sana sampai malam. */
const kenalMarkas = (s: GameState) => 'markas' in s.tamat;
/** Tempat biasa menurut hari dan jam; null = tidak ada di luar. Langkah misi boleh memindahkan tokoh lewat `letak`. */
export const SEHARI_HARI: Record<Tokoh, (s: GameState) => Tempat | null> = {
  // yang sudah sering telat ditunggu Mbah sambil duduk di teras
  Mbah: (s) => (s.hour >= (pamitDuluan(s) ? 6.5 : BERANGKAT_WARUNG) && s.hour < WARUNG_TUTUP ? LETAK.warung : s.hour >= 19 ? LETAK.teras : LETAK.halaman),
  Rangga: (s) => (kenalMarkas(s) && s.hour >= 13 && s.hour < BUBAR ? LETAK.markas.Rangga : siang(s) && s.hour >= 7.5 ? LETAK.mainBola.Rangga : null),
  Dafa: (s) => (kenalMarkas(s) && s.hour >= 13 && s.hour < BUBAR - 0.5 ? LETAK.markas.Dafa : siang(s) && s.hour >= 8 ? LETAK.mainBola.Dafa : null),
  // siang ia pulang sebentar membawa ikan
  // kadang pagi-pagi ia sudah menunggu di depan rumah Mbah
  Rizky: (s) => ('temanPertama' in s.tamat && s.day > 4 && s.day % 2 === 1 && s.hour >= 6 && s.hour < 7.6 ? LETAK.depanRumah : !siang(s) || (s.hour >= 12 && s.hour < 13) ? null : s.hour >= 15 && 'temanPertama' in s.tamat ? LETAK.benteng.Rizky : LETAK.mancing),
  Nabila: (s) => (!siang(s) || (s.hour >= 12 && s.hour < 12.8) ? null : s.hour < 9 ? LETAK.halamanNabila : LETAK.benteng.Nabila),
  'Mas Yanto': (s) => (s.hour >= KELUAR && s.hour < 21 ? LETAK.ojek : null),
  // di hari ia menerima garam, ia tetap di balai sampai pulang. Sesudah itu: pos, balai, pos lagi, lalu ronda
  'Pak RT': (s) => {
    if (s.tamat.turunBus === s.day) return siang(s) ? LETAK.balai : null;
    if (s.hour < KELUAR || s.hour >= RONDA_SELESAI) return null;
    return s.hour >= RONDA ? TITIK_RONDA[Math.floor((s.hour - RONDA) / 0.4) % TITIK_RONDA.length] : diToa(s) ? LETAK.toa : gantiLampu(s) ? LETAK.lampuJalan : s.hour >= 8.5 && s.hour < 15 ? LETAK.balai : LETAK.pos;
  },
};
// teman yang diajak main, atau yang siang ini sedang di rumah, mengikuti janjinya dulu
for (const t of ['Rizky', 'Nabila', 'Dafa', 'Rangga'] as const) { const biasa = SEHARI_HARI[t]; SEHARI_HARI[t] = (s) => { const q = menurutJanji(s, t); return q === undefined ? biasa(s) : q; }; }
/** Tempat Mas Yanto bersembunyi di hari 5, diacak tiap kali ia lari. Yang tidak dipakai jadi pengecoh. */
export type NamaSembunyi = 'sprei' | 'karung' | 'belakang' | 'samping';
export const SEMBUNYI: Record<NamaSembunyi, { di: Tempat; keluar: P2; /** Sisa jalannya dari mulut gang tembus. */ jalan: P2[] }> = {
  sprei: { di: { ...LETAK.yantoJemuran }, keluar: { ...PLACES.jemuran }, jalan: [{ x: -37.5, z: -20.6 }, { x: -34.95, z: -20.3 }, { x: -34.2, z: -20.05 }, { x: -33.7, z: -19.3 }, { x: -32.43, z: -19.1 }] },
  karung: { di: hadap({ x: -36.8, z: -23.55 }, { x: -36.8, z: -20 }), keluar: { x: -38.3, z: -22.6 }, jalan: [{ x: -38.6, z: -20.8 }, { x: -38.4, z: -23.2 }, { x: -36.8, z: -23.55 }] },
  belakang: { di: hadap({ x: -27.6, z: -30 }, { x: -36, z: -30 }), keluar: { x: -34.2, z: -29.4 }, jalan: [{ x: -38.4, z: -21 }, { x: -35.4, z: -25.4 }, { x: -34.4, z: -29.2 }, { x: -32.5, z: -30 }, { x: -27.6, z: -30 }] },
  samping: { di: hadap({ x: -28.9, z: -14.6 }, { x: -28.9, z: -20 }), keluar: { x: -29.3, z: -18.6 }, jalan: [{ x: -37.5, z: -21 }, { x: -34.5, z: -21.4 }, { x: -30.6, z: -21.3 }, { x: -29.4, z: -19 }, { x: -28.9, z: -14.6 }] },
};
export const NAMA_SEMBUNYI = Object.keys(SEMBUNYI) as NamaSembunyi[], KUNCI_SEMBUNYI = 'utangYanto.sembunyi';
export const sembunyi = (s: GameState): NamaSembunyi => { const n = s.pilih[KUNCI_SEMBUNYI] as NamaSembunyi; return n in SEMBUNYI ? n : 'sprei'; };
/** Letaknya disamakan dengan simpanan. Objeknya tetap sama, jadi adegan dan petanya ikut. */
export function aturSembunyi(s: GameState) { const q = SEMBUNYI[sembunyi(s)]; if (LETAK.yantoJemuran.x === q.di.x && LETAK.yantoJemuran.z === q.di.z) return; Object.assign(LETAK.yantoJemuran, q.di); Object.assign(LETAK.yantoKeluar, q.keluar); }
export function acakSembunyi(s: GameState, acak = Math.random) { s.pilih[KUNCI_SEMBUNYI] = NAMA_SEMBUNYI[Math.floor(acak() * NAMA_SEMBUNYI.length)]; aturSembunyi(s); }
