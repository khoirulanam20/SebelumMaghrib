import type { GameState } from './state';
import type { Tokoh } from './tokoh';
import { BELUM_TAHU, HUNIAN, LUAR_PETA, cariWarga, orangDari, tersembunyi, type NomorRumah, type Orang, type Watak } from './warga';

// Siapa saja yang sudah dikenal Farel, dan tulisan namanya. Tanpa Three.js.
/** Tokoh cerita baru bisa disapa setelah berkenalan di cerita. Sebelum itu jawabannya tidak akan nyambung. */
export const KENAL_TOKOH: Record<Tokoh, (s: GameState) => boolean> = {
  Mbah: () => true, 'Mas Yanto': (s) => s.misi.turunBus !== 'ojek', 'Pak RT': (s) => 'turunBus' in s.tamat, Rangga: (s) => 'anakKota' in s.tamat, Dafa: (s) => 'anakKota' in s.tamat, Rizky: (s) => 'temanPertama' in s.tamat, Nabila: (s) => 'temanPertama' in s.tamat,
};
const pembeli = (s: GameState) => 'pagiMbah' in s.tamat || 'pagiMbah.jaga' in s.pilih, teman = (s: GameState) => 'anakKota' in s.tamat;
/** Yang ditemui lewat cerita langsung dikenal: tiga pembeli di hari 2, anak-anak yang ikut main bola di hari 1, dan bidan yang merawat Farel. Dihitung dari ceritanya, jadi berlaku juga untuk simpanan lama. */
const LEWAT_CERITA: Record<string, (s: GameState) => boolean> = { ...Object.fromEntries(Object.entries(KENAL_TOKOH).map(([t, f]) => [orangDari(t)!.nama, f])), Narti: pembeli, Slamet: pembeli, Azka: pembeli, Ilham: teman, Zaki: teman, Herlina: (s) => s.celaka > 0, 'Bu Tejo': () => true };

/** `kunci` = nama, panggilan, atau `Warga 0` dan seterusnya. Yang masih rahasia tidak pernah dikenal. */
export function kenal(s: GameState, kunci: string): boolean { const o = cariWarga(s, kunci); return !!o && (s.kenal.includes(o.nama) || !!LEWAT_CERITA[o.nama]?.(s)); }
/** Dicatat sesudah sapaan pertama. */
export function kenalan(s: GameState, kunci: string) { const o = cariWarga(s, kunci); if (o && !kenal(s, kunci)) s.kenal.push(o.nama); }
/** Nama di tombol dan dialog. Sebelum kenal: `Warga`, atau sebutan yang dipakai naskah. */
export function sebutan(s: GameState, kunci: string): string {
  const o = orangDari(kunci); if (o && kenal(s, kunci)) return o.panggilan;
  return o && tersembunyi(s, o) ? o.samaran ?? 'Warga' : /^Warga \d+$/.test(kunci) || (o?.nama === kunci && !(kunci in KENAL_TOKOH)) ? 'Warga' : kunci;
}
export const labelSapa = (s: GameState, kunci: string) => (kenal(s, kunci) ? `Sapa ${sebutan(s, kunci)}` : 'Sapa');

// ---------- halaman Warga di Buku Tulis ----------
/** Catatan Farel tentang orang yang sudah bisa ditemui. Hanya yang wajar diketahui sejak berkenalan. */
const CATATAN: Record<string, string> = {
  Mbah: 'Nenekku. Hangat, tapi kalau sudah tegas, aku nggak berani nawar.', Rangga: 'Ketua gengnya. Berani, tapi gampang meledak.', Dafa: 'Banyak omong dan jahil. Ketawanya paling kencang.', Rizky: 'Jago mancing. Baik banget sama siapa aja.', Nabila: 'Galak dan teliti. Jangan coba-coba curang main kelereng.', Yanto: 'Tukang ojek. Alasannya ada seribu.', Suroso: 'Suka mengatur, tapi semua orang hormat sama dia.',
  Aldi: 'Jahil, dan mainnya di rental terus. Pasti jago main gim.', Slamet: 'Orangnya tegas. Katanya rajin ronda.', Narti: 'Ramah banget. Senyum terus tiap ketemu.', Ilham: 'Tendangannya kencang. Ramah juga orangnya.', Zaki: 'Kecil-kecil berani jadi kiper. Bola kencang pun nggak takut.', Wati: 'Cerewet, tapi seru. Sekali disapa, ceritanya panjang.', Azka: 'Masih kecil, tapi nanyanya nggak habis-habis.', Herlina: 'Tenang banget. Lukaku diobati sampai aku lupa takut.',
  Ujang: 'Penjual cilok. Ramah, bumbu kacangnya nggak pelit.', Euis: 'Penjual telur gulung. Tangannya gesit, ngomongnya juga.', Karta: 'Penjual gulali. Ramah sama semua anak.', Asep: 'Penjual es lilin. Jahil, tapi esnya segar.', Parman: 'Penjual bakso. Orangnya tenang, kuahnya hangat.', Dadang: 'Penjual siomay. Cerewet kalau lagi nawarin dagangan.', Bagus: 'Penjual es krim. Kayaknya dia nggak pernah sedih.', Jaya: 'Penjual mainan. Ramah, dan pintar banget ngebujuk.',
};
/** Kesan pertama untuk yang belum punya catatan sendiri. */
const KESAN: Record<Watak, string> = {
  pemarah: 'Gampang kesal. Aku hati-hati kalau lewat.', tenang: 'Bicaranya pelan. Dekat orangnya jadi ikut tenang.', ramah: 'Ramah. Selalu senyum duluan.', cerewet: 'Ngobrolnya lama. Aku sampai lupa mau ke mana.',
  pendiam: 'Nggak banyak omong. Paling cuma mengangguk.', jahil: 'Suka menggoda. Aku harus siap-siap.', tegas: 'Tegas. Aku jadi berdiri tegak kalau ditanya.', penakut: 'Gampang kaget. Aku jangan datang tiba-tiba.',
};
const HUBUNGAN: Partial<Record<`${Orang['peran']}-${Orang['peran']}`, string>> = {
  'bapak-ibu': 'Istri', 'ibu-bapak': 'Suami', 'bapak-anak': 'Anak', 'ibu-anak': 'Anak', 'anak-bapak': 'Bapak', 'anak-ibu': 'Ibu', 'bapak-cucu': 'Cucu', 'ibu-cucu': 'Cucu', 'cucu-bapak': 'Kakek', 'cucu-ibu': 'Nenek',
  'anak-sepuh': 'Mbah', 'sepuh-anak': 'Cucu', 'bapak-ipar': 'Adik ipar', 'ibu-ipar': 'Adik', 'ipar-bapak': 'Kakak ipar', 'ipar-ibu': 'Kakak',
};
/** `o` itu siapanya `p`. */
function hubungan(p: Orang, o: Orang): string {
  if (p.peran === 'anak' && o.peran === 'anak') return o.umur > p.umur ? 'Kakak' : 'Adik';
  if (o.peran === 'sepuh') return p.peran === 'anak' ? 'Mbah' : o.orangTua === p.peran ? 'Orang tua' : 'Mertua';
  if (p.peran === 'sepuh' && o.peran !== 'anak') return p.orangTua === o.peran ? 'Anak' : 'Menantu';
  return HUBUNGAN[`${p.peran}-${o.peran}`] ?? 'Keluarga';
}
export interface Kenalan {
  /** Nama tetapnya, untuk penanda di tampilan. */ id: string; /** Yang ditulis. */ nama: string;
  /** null = tinggal di dusun lain. */ no: NomorRumah | null; rumah: string; watak: Watak; catatan: string;
  /** Yang belum dikenal bernama `belum tahu`. */ keluarga: { hubungan: string; nama: string; kenal: boolean }[];
}
/** Semua yang sudah dikenal Farel, urut menurut rumahnya. Farel sendiri tidak ikut. */
export function wargaDikenal(s: GameState): Kenalan[] {
  const kartu = (o: Orang, no: NomorRumah | null, rumah: string, serumah: Orang[]): Kenalan => ({
    id: o.nama, nama: o.panggilan, no, rumah, watak: o.watak, catatan: CATATAN[o.nama] ?? KESAN[o.watak],
    keluarga: serumah.filter((q) => q !== o).map((q) => { const tahu = !tersembunyi(s, q) && (!!q.umum || kenal(s, q.nama)); return { hubungan: hubungan(o, q), nama: !tahu ? BELUM_TAHU : q.nama === 'Farel' ? s.aku.nama : q.panggilan, kenal: tahu }; }),
  });
  return [...HUNIAN.flatMap((h) => h.isi.filter((o) => o.nama !== 'Farel' && kenal(s, o.nama)).map((o) => kartu(o, h.no, h.letak, h.isi))), ...LUAR_PETA.filter((o) => kenal(s, o.nama)).map((o) => kartu(o, null, 'dusun lain, pulang naik angkot', []))];
}
