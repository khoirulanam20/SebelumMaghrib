import { HOUSES, PLACES, PUSAT, RUMAH_PASAR, TEMPAT, diTapak, type P2 } from '../world/layout';
import { giliran } from './kabar';
import type { GameState } from './state';
import { LETAK } from './tokoh';
import type { SuaraKunci } from '../core/ucapan';
import { ber, suaraDari } from './suaraOrang';
import { orangDari, rumahDari, watakDari } from './warga';

// Pekerjaan kecil dari warga: kapan muncul, siapa yang minta, dan upahnya. Tanpa Three.js. Bagian dunianya di bantuan.ts.
export const KERJA = ['kirim', 'sapu', 'galon', 'ayam', 'timba', 'motor'] as const;
export type Kerja = (typeof KERJA)[number];
/** Satu sebab yang muncul di dunia. `acak` 0..1 menentukan rinciannya: penerima, isi paket, letak daun, bagian yang kotor, tempat ayamnya. */
export interface Tawaran { id: string; kerja: Kerja; siapa: string; hari: number; acak: number }
/** Yang sedang dikerjakan. `langkah` 0 = barangnya belum di tangan. `barang` = tempat barangnya terakhir diturunkan. `salah` = berapa kali tumpah atau terbentur. */
export interface KerjaKini extends Tawaran { langkah: number; salah: number; barang: P2 | null; /** Sisa waktu kirimannya (detik), mulai dihitung sejak diangkat. */ sisa?: number; /** Berapa kali kelamaan lalu dicoba lagi. */ ulang?: number }
/** Disimpan di kaleng. `benih` 0 = belum diundi. */
export interface CatatanBantuan { benih: number; /** Id tawaran ke hari selesainya. */ beres: Record<string, number>; /** Id tawaran ke hari ia boleh muncul lagi. */ tunda: Record<string, number>; /** Berapa kali tiap orang sudah dibantu. */ kali: Record<string, number>; kini: KerjaKini | null }

/** Hari pertama ada bantuan, tandanya bertahan berapa hari, jeda untuk orang dan pekerjaan yang sama, paling banyak sehari, dan lama sesudah ditolak. */
export const MULAI = 3, LAMA_TANDA = 2, JEDA_ORANG = 4, JEDA_KERJA = 3, SEHARI = 2, TUNDA = 2;
/** Jam bantuan boleh ditawarkan, dan jam semuanya berhenti supaya Farel sempat pulang. */
export const JAM_BANTUAN = [7, 16.5] as const, JAM_BERHENTI = 17.25;
/** Banyaknya sebab baru per hari dalam satu putaran 12 hari, urutannya diacak: ada tiga hari kosong. */
const ISI_HARI = [0, 0, 0, 1, 1, 1, 1, 1, 2, 2, 2, 2];
/** Petugas KUD hari itu, sama dengan penjagaTempat.ts. */
export const PETUGAS_KUD = ['Edi', 'Arif', 'Eko'], HARI_HADI = 2;
/** Yang cocok untuk tiap pekerjaan (docs/PLAN-WARGA.md bagian D). */
export const PEMBERI: Record<Kerja, string[]> = {
  kirim: ['Mbah', 'KUD', 'Parman', 'Ujang', 'Euis', 'Samsul', 'Hadi', 'Paimin', 'Dadang'], sapu: ['Aminah', 'Warsinah', 'Romlah', 'Minah'], galon: ['Sukesi', 'Endang', 'Retno', 'Wartini'],
  ayam: ['Sugeng', 'Tarno', 'Hasan'], timba: ['Rumini', 'Narti', 'Wati', 'Jumilah'], motor: ['Yanto'],
};
/** Penerima tiap pengirim, dan isi kirimannya. `pecah` = tidak boleh terbentur. */
export interface Isi { isi: string; pecah?: boolean; rupa: 'kardus' | 'panci' | 'tangga' | 'karung' }
const KIRIM: Record<string, { ke: string[]; isi: Isi[] }> = {
  Mbah: { ke: ['Mulyono', 'Lilis', 'Suparti', 'Marto', 'Kosim'], isi: [{ isi: 'telur sepapan', pecah: true, rupa: 'kardus' }, { isi: 'gula dan teh', rupa: 'kardus' }, { isi: 'botol kecap', pecah: true, rupa: 'kardus' }] },
  KUD: { ke: ['Widodo', 'Teguh', 'Slamet', 'Supri'], isi: [{ isi: 'pupuk', rupa: 'karung' }, { isi: 'bibit cabai', rupa: 'kardus' }, { isi: 'lampu petromaks', pecah: true, rupa: 'kardus' }] },
  Parman: { ke: ['Togar', 'Sundari', 'Mamat'], isi: [{ isi: 'mangkuk bakso', pecah: true, rupa: 'kardus' }, { isi: 'bumbu bakso', rupa: 'kardus' }] },
  Ujang: { ke: ['Euis'], isi: [{ isi: 'tepung aci', rupa: 'karung' }, { isi: 'botol saus', pecah: true, rupa: 'kardus' }] },
  Euis: { ke: ['Asep'], isi: [{ isi: 'telur', pecah: true, rupa: 'kardus' }, { isi: 'plastik es', rupa: 'kardus' }] },
  Samsul: { ke: ['Nurdin'], isi: [{ isi: 'tangga pinjaman', rupa: 'tangga' }] }, Hadi: { ke: ['Basuki'], isi: [{ isi: 'disket', pecah: true, rupa: 'kardus' }, { isi: 'majalah game', rupa: 'kardus' }] },
  Paimin: { ke: ['Parman'], isi: [{ isi: 'singkong', rupa: 'karung' }] }, Dadang: { ke: ['Ujang'], isi: [{ isi: 'panci pinjaman', rupa: 'panci' }] },
};
/** Gerobak yang ditinggali seharian. Letaknya sama dengan world/gerobak.ts. */
export const LAPAK: Record<string, P2> = { Ujang: { x: 4.45, z: -0.85 }, Euis: { x: -102.6, z: 16.6 }, Asep: { x: -13.9, z: 27.6 }, Parman: { x: 252.5, z: 6.9 }, Dadang: { x: 291.4, z: -9.6 } };
const nilai = (benih: number, ...k: (string | number)[]) => giliran(`${benih}.${k.join('.')}`), jarak = (a: P2, b: P2) => Math.hypot(a.x - b.x, a.z - b.z);

// ---------- jadwal ----------
const urut = <T>(a: T[], u: (q: T) => number) => a.map((q) => [u(q), q] as const).sort((x, y) => x[0] - y[0]).map(([, q]) => q);
/** Sebab yang muncul sampai hari `sampai`. Benih yang sama selalu memberi hasil yang sama, jadi memuat ulang tidak mengganti apa pun. */
export function jadwal(benih: number, sampai: number): Tawaran[] {
  const a: Tawaran[] = [], kerjaLalu: Partial<Record<Kerja, number>> = {}, orangLalu: Record<string, number> = {}, kali: Partial<Record<Kerja, number>> = {}, n = ISI_HARI.length; let isi: number[] = [];
  for (let h = MULAI; h <= sampai; h++) {
    const k = h - MULAI, putaran = Math.floor(k / n); if (k % n === 0) isi = urut(ISI_HARI.map((q, i) => [q, i]), ([, i]) => nilai(benih, 'hari', putaran, i)).map(([q]) => q);
    for (let i = 0; i < isi[k % n]; i++) {
      const bisa = (q: Kerja) => PEMBERI[q].filter((o) => h - (orangLalu[o] ?? -99) >= JEDA_ORANG && (o !== 'Hadi' || h % 3 === HARI_HADI)), calon = KERJA.filter((q) => bisa(q).length && h - (kerjaLalu[q] ?? -99) >= JEDA_KERJA); if (!calon.length) continue;
      const kerja = urut(calon, (q) => (kali[q] ?? 0) + nilai(benih, h, i, q) * 0.99)[0], siapa = urut(bisa(kerja), (o) => (orangLalu[o] !== undefined ? 1 : 0) + nilai(benih, h, i, kerja, o) * 0.99)[0];
      kerjaLalu[kerja] = orangLalu[siapa] = h; kali[kerja] = (kali[kerja] ?? 0) + 1; a.push({ id: `${h}.${kerja}`, kerja, siapa, hari: h, acak: nilai(benih, h, kerja, 'rinci') });
    }
  }
  return a;
}
let ingat: { benih: number; sampai: number; a: Tawaran[] } | null = null;
const jadwalKini = (benih: number, hari: number) => (ingat?.benih === benih && ingat.sampai === hari ? ingat.a : (ingat = { benih, sampai: hari, a: jadwal(benih, hari) }).a);
/** Motornya sedang dipakai misi hari 5. */
export const motorBebas = (s: GameState) => !('utangYanto' in s.misi);
export const beresHariIni = (s: GameState) => Object.values(s.bantuan.beres).filter((h) => h === s.day).length;
/** Sebab yang sedang tampak di dunia, paling banyak dua dengan yang sudah atau sedang dikerjakan hari ini. */
export function tampak(s: GameState): Tawaran[] {
  const b = s.bantuan, sisa = SEHARI - beresHariIni(s) - (b.kini ? 1 : 0); if (!b.benih || sisa <= 0) return [];
  return jadwalKini(b.benih, s.day).filter((t) => t.id !== b.kini?.id && !(t.id in b.beres) && s.day - Math.max(t.hari, b.tunda[t.id] ?? 0) <= LAMA_TANDA + (t.kerja === 'motor' ? 2 : 0) && (b.tunda[t.id] ?? 0) <= s.day && (t.kerja !== 'motor' || motorBebas(s))).slice(0, sisa);
}
/** Peminta dan penerima pekerjaan hari ini: hari ini mereka tidak ikut giliran keluar rumah. Tidak berubah sepanjang hari. */
export function yangMembantu(benih: number, hari: number): ReadonlySet<string> {
  if (sibukIni?.benih === benih && sibukIni.hari === hari) return sibukIni.a; const a = new Set<string>(); if (benih) for (const t of jadwalKini(benih, hari)) if (hari - t.hari <= LAMA_TANDA) { a.add(pemberi(t, hari)); if (t.kerja === 'kirim') a.add(kiriman(t).ke); }
  sibukIni = { benih, hari, a }; return a;
}
let sibukIni: { benih: number; hari: number; a: ReadonlySet<string> } | null = null;
/** Pekerjaan yang ditunda dari hari lain, atau yang sedang dikerjakan, juga memakai orangnya. */
export const sedangMembantu = (s: GameState, nama: string) => (!!s.bantuan.kini || Object.keys(s.bantuan.tunda).length > 0) && [...tampak(s), ...(s.bantuan.kini ? [s.bantuan.kini] : [])].some((t) => pemberi(t, s.day) === nama || (t.kerja === 'kirim' && kiriman(t).ke === nama));
/** Ditolak dengan halus: muncul lagi sesudah dua hari, selama belum diurus sendiri oleh orangnya. */
export const tolak = (s: GameState, t: Tawaran) => { s.bantuan.tunda[t.id] = s.day + TUNDA; };
export function terima(s: GameState, t: Tawaran) { s.bantuan.kini = { ...t, langkah: 0, salah: 0, barang: null }; s.lacak = LACAK; }
/** Pekerjaannya berhenti di tengah jalan. Sebabnya tetap ada, jadi boleh ditawarkan lagi. */
export function lepaskan(s: GameState) { s.bantuan.kini = null; if (s.lacak === LACAK) s.lacak = ''; }
export function selesai(s: GameState): { upah: number; kali: number } | null {
  const k = s.bantuan.kini; if (!k) return null; const u = upah(k, k.salah + (k.ulang ?? 0)), o = pemberi(k, s.day); s.bantuan.beres[k.id] = s.day; s.bantuan.kali[o] = (s.bantuan.kali[o] ?? 0) + 1; lepaskan(s); return { upah: u, kali: s.bantuan.kali[o] };
}

// ---------- siapa, di mana, dan upahnya ----------
/** Nama orang yang benar-benar meminta. KUD bergiliran petugasnya. */
export const pemberi = (t: Tawaran, hari = t.hari) => (t.siapa === 'KUD' ? PETUGAS_KUD[hari % 3] : t.siapa);
export const panggilan = (nama: string) => orangDari(nama)?.panggilan ?? nama;
export const rumahnya = (nama: string) => { const no = rumahDari(nama)?.no; return typeof no === 'number' ? HOUSES[no] : no ? RUMAH_PASAR[+no.slice(1) - 1] : null; };
export const depanRumah = (nama: string): P2 => { const h = rumahnya(nama)!; return diTapak(h, 0, h.d / 2 + 0.9); };
/** Tempat Farel menemui pemberinya. */
export function asal(t: Tawaran): P2 { return t.siapa === 'Mbah' ? PLACES.warung : t.siapa === 'KUD' ? diTapak(PUSAT.kud, 0, 4.4) : t.siapa === 'Hadi' ? diTapak(TEMPAT.rental, 0, 4.4) : t.siapa === 'Yanto' ? LETAK.ojek : LAPAK[t.siapa] ?? depanRumah(t.siapa); }
export interface Kiriman extends Isi { ke: string; di: P2; /** Rumah, atau gerobaknya. */ rumah: boolean }
export function kiriman(t: Tawaran): Kiriman {
  const q = KIRIM[t.siapa], a = asal(t), di = (n: string) => LAPAK[n] ?? depanRumah(n), jauh = q.ke.filter((n) => jarak(di(n), a) >= BUKAN_TETANGGA), ke = jauh.length ? jauh : q.ke, n = ke[Math.floor(t.acak * ke.length) % ke.length];
  return { ...q.isi[Math.floor(t.acak * 97) % q.isi.length], ke: n, di: di(n), rumah: !(n in LAPAK) };
}
/** Kiriman tidak pernah ke rumah sebelah (m). */
export const BUKAN_TETANGGA = 35;
/** Tempat ayam bisa bersembunyi, semuanya di dalam kampung: belakang rumah-rumah yang sepi. */
export const SEMBUNYI: P2[] = [21, 1, 22, 19, 26, 8, 14, 24, 5, 10].map((i) => diTapak(HOUSES[i], i % 2 ? 1.2 : -1.2, -HOUSES[i].d / 2 - 1.9));
export function tempatAyam(t: Tawaran): P2 { const a = asal(t), q = SEMBUNYI.filter((p) => { const l = jarak(p, a); return l > 24 && l < 75; }); return q[Math.floor(t.acak * q.length) % q.length]; }
/** Goyangnya galon 0..1. Berjalan terus, belok tajam, dan lari menambahnya; berhenti sebentar menenangkannya. 1 = tumpah. */
export const goyang = (v: number, dt: number, q: { laju: number; /** Belokan (radian per detik). */ belok: number; lari: boolean }) => Math.max(0, Math.min(1, v + dt * (q.laju < 0.4 ? -0.55 : 0.05 * (q.laju / 2.4) + (q.lari ? 0.3 : 0)) + Math.min(0.3, dt * Math.abs(q.belok) * 0.15)));
/** Dari 2 sampai 4 ember. */
export const banyakEmber = (t: Tawaran) => 2 + Math.floor(t.acak * 3);
/** Mengikuti jarak dan beratnya, tidak ikut diacak. Yang kurang rapi dibayar lebih sedikit, tetapi tetap dibayar. */
/** Waktu mengantar (detik): cukup untuk berjalan membawa barang, tersasar sebentar, dan bertanya. */
export const waktuKirim = (t: Tawaran) => Math.round(50 + (jarak(asal(t), kiriman(t).di) * 1.4) / 2.2);
export function upah(t: Tawaran, salah = 0): number {
  if (t.kerja === 'kirim') { const l = jarak(asal(t), kiriman(t).di); return Math.max(100, (l < 60 ? 300 : l < 110 ? 400 : 500) - salah * 100); }
  return t.kerja === 'galon' ? Math.max(150, 300 - salah * 50) : { timba: 300, motor: 400, sapu: 200, ayam: 300 }[t.kerja];
}

// ---------- tulisan ----------
export const LACAK = 'bantuan';
const JUDUL: Record<Kerja, string> = { kirim: 'Kirim barang', sapu: 'Nyapu halaman', galon: 'Angkat galon', ayam: 'Ayam hilang', timba: 'Isi bak air', motor: 'Cuci motor' };
export const judulKerja = (k: Kerja) => JUDUL[k];
/** Tulisan tugas dan tempatnya. Hanya untuk yang sudah disetujui; penerima kiriman dan ayam yang hilang tidak pernah ditandai. */
export function tugasBantuan(s: GameState): { judul: string; tugas: string; di: P2 | null } | null {
  const k = s.bantuan.kini; if (!k) return null; const judul = JUDUL[k.kerja], o = panggilan(pemberi(k, s.day)), rumah = asal(k), lagi = !k.langkah && !!k.barang;
  switch (k.kerja) {
    case 'galon': return { judul, tugas: k.langkah ? `Bawa galonnya ke rumah ${o}. Jalan pelan, jangan sampai tumpah.` : lagi ? 'Angkat lagi galonnya.' : 'Ambil galon penuh di samping Warung Mbah.', di: k.langkah ? rumah : k.barang ?? GALON_WARUNG };
    case 'kirim': { const q = kiriman(k), h = q.rumah ? rumahDari(q.ke)!.letak : 'cari gerobaknya'; return { judul, tugas: lagi ? `Angkat lagi kirimannya, untuk ${panggilan(q.ke)}.` : `Antar ${q.isi} ke ${panggilan(q.ke)}: ${h}.${q.pecah ? ' Awas pecah!' : ''}`, di: lagi ? k.barang : null }; }
    case 'ayam': return k.langkah ? { judul, tugas: `Bawa ayamnya pulang ke rumah ${o}.`, di: rumah } : { judul, tugas: `Cari ayam ${o}. Ikuti bulunya, dengarkan suaranya.`, di: null };
    case 'motor': return { judul, tugas: 'Cuci motor Mas Yanto di pangkalan.', di: rumah };
    case 'timba': return { judul, tugas: `Isi ember di pompa rumah ${o}.`, di: diTapak(rumahnya(k.siapa)!, -5.2, -0.4) };
    default: return { judul, tugas: `Sapu halaman rumah ${o}.`, di: rumah };
  }
}
/** Galon penuh berjejer di samping warung, menjauh dari gerobak cilok. */
export const GALON_WARUNG = diTapak(TEMPAT.warung, 4.1, 2.4);
interface Kata { awal: string; lagi: string; boleh: string; beres: string; kurang?: string }
/** Ditulis umum supaya satu rekaman bisa dipakai banyak orang. Nama penerimanya hanya ada di tulisan tugas. */
export const KATA: Record<Kerja, Kata> = {
  galon: { awal: 'Air di rumah habis, Nak. Bisa tolong ambilkan galon di warung?', lagi: 'Eh, Farel. Galonnya habis lagi. Bisa bantu seperti waktu itu?', boleh: 'Makasih, ya. Galonnya sudah dibayar. Jalannya pelan-pelan aja.', beres: 'Wah, kuat juga kamu! Ini buat jajan.', kurang: 'Yah, tumpah di jalan, ya? Nggak apa-apa. Ini buat jajan.' },
  timba: { awal: 'Pompanya seret, tangan Ibu pegal. Bisa bantu isi embernya?', lagi: 'Pompanya kumat lagi, Farel. Kamu kan sudah jago. Bantu, ya?', boleh: 'Ikuti iramanya, jangan buru-buru.', beres: 'Penuh semua! Ini buat jajan, ya.' },
  motor: { awal: 'Aduh, motorku habis lewat jalan becek. Bantu cuci, yuk? Ada upahnya!', lagi: 'Becek lagi, Rel! Cucianmu yang kemarin paling bersih. Mau lagi?', boleh: 'Sip! Siram dulu, terus sabun yang kotor, baru bilas.', beres: 'Kinclong! Sampai bisa buat ngaca. Mau uang, atau diantar gratis?' },
  sapu: { awal: 'Daunnya rontok semua, pinggang Ibu lagi sakit. Bisa bantu nyapu?', lagi: 'Halaman Ibu penuh daun lagi, Farel. Bantu seperti waktu itu, ya?', boleh: 'Sapunya di dekat pintu. Kumpulkan ke tengah, ya.', beres: 'Nah, enak dilihat. Ini buat jajan.' },
  ayam: { awal: 'Kandangnya lupa ditutup, ayamku lepas satu! Bisa bantu cari?', lagi: 'Farel, ayamku lepas lagi. Kamu yang paling pintar nangkapnya. Bantu, ya?', boleh: 'Bulunya rontok di jalan. Coba ikuti, terus dekati dari belakang.', beres: 'Ketemu! Ini upahnya, dan ini telur buat Mbahmu.' },
  kirim: { awal: 'Ada kiriman yang harus diantar, tapi nggak bisa ditinggal. Kamu mau bantu?', lagi: 'Farel! Ada kiriman lagi. Yang kemarin aman, jadi titip ke kamu, ya?', boleh: 'Makasih! Tanya-tanya aja kalau bingung rumahnya.', beres: 'Wah, sudah sampai! Makasih, ya. Ini ongkosnya.', kurang: 'Lho, ada yang pecah. Lain kali pelan-pelan, ya. Ini ongkosnya.' },
};
/** Panggilan dari jauh, sekali tiap Farel mendekat. */
export const PANGGIL = 'Nak, sini sebentar!', PANGGIL_KENAL = 'Eh, Farel! Mampir sini!', SALAH_RUMAH = 'Kiriman? Bukan ke sini, Nak. Coba rumah yang lain.';
export const kataMinta = (s: GameState, t: Tawaran) => kataBantuan(t, pemberi(t, s.day), s.bantuan.kali[pemberi(t, s.day)] ? 'lagi' : 'awal');
/** Kalimatnya dengan suara `nama`. */
export const kataBantuan = (t: Tawaran, nama: string, q: keyof Kata) => ber(suaraDari(nama), KATA[t.kerja][q] ?? KATA[t.kerja].beres);
/** Panggilan dari jauh oleh `nama`. */
export const kataPanggil = (nama: string, kenal: boolean) => (nama === 'Mbah' ? 'Le, sini sebentar!' : ber(suaraDari(nama), nama === 'Yanto' ? 'Rel! Sini, Rel!' : kenal ? PANGGIL_KENAL : PANGGIL));
export const MATA_ANGIN = ['utara', 'selatan', 'timur', 'barat'] as const;
/** Penunjuk jalan hanya mengucapkan arahnya; nama dan letak rumahnya tertulis. */
export const kataArah = (suara: SuaraKunci, mata: (typeof MATA_ANGIN)[number], dekat: boolean, rincian = '') => `${ber(suara, dekat ? `Sudah dekat, kok, ke ${mata}.` : `Dari sini ke ${mata}.`)}${rincian && `‖ (${rincian})`}`;
/** Orang ramah kadang memberi makanan, dan yang sudah sering dibantu selalu. */
export const adaKue = (t: Tawaran, kali: number) => kali >= 2 || (watakDari(pemberi(t)) === 'ramah' && t.acak < 0.6);

// ---------- simpanan ----------
/** Isian yang rusak dibuang satu per satu; simpanan lama belum punya apa-apa. */
export function rapikanBantuan(d: unknown): CatatanBantuan {
  const b: CatatanBantuan = { benih: 0, beres: {}, tunda: {}, kali: {}, kini: null }; if (!d || typeof d !== 'object' || Array.isArray(d)) return b; const q = d as Record<string, unknown>, bulat = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0;
  if (bulat(q.benih)) b.benih = q.benih; for (const n of ['beres', 'tunda', 'kali'] as const) for (const [k, v] of Object.entries((q[n] ?? {}) as object)) if (bulat(v)) b[n][k] = v;
  const k = q.kini as Partial<KerjaKini> | null; if (!k || typeof k !== 'object' || !KERJA.includes(k.kerja as Kerja) || !PEMBERI[k.kerja!].includes(k.siapa!) || typeof k.id !== 'string' || !bulat(k.hari) || !bulat(k.salah) || typeof k.acak !== 'number' || !(k.acak >= 0 && k.acak < 1)) return b;
  const g = k.barang, ada = !!g && Number.isFinite(g.x) && Number.isFinite(g.z); b.kini = { id: k.id, kerja: k.kerja!, siapa: k.siapa!, hari: k.hari, acak: k.acak, salah: k.salah, langkah: 0, barang: ada ? { x: g.x, z: g.z } : null }; if (typeof k.sisa === 'number' && k.sisa > 0 && k.sisa < 600) b.kini.sisa = k.sisa; if (bulat(k.ulang)) b.kini.ulang = k.ulang; return b; // sesudah dimuat tangannya kosong
}
