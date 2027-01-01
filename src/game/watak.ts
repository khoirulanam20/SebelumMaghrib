import { SENDIRI } from './kalimat';
import type { NamaKlip } from '../actors/gerak';
import type { Mood } from '../actors/wardrobe';
import { giliran } from './kabar';
import type { GameState } from './state';
import { orangDari, watakDari, type Watak } from './warga';

// Tingkah menurut watak: gerak, wajah, cara jalan, reaksi, dan lama marahnya. Tanpa Three.js.
export interface Tingkah {
  /** Laju jalannya (m/detik). */ laju: number;
  /** Sikap badan yang selalu terpasang: condong dada, tunduk leher, dan renggang lengan (radian). */ dada: number; leher: number; lengan: number;
  mood: Mood; /** Diselipkan di antara gerakan tempatnya. */ klip: NamaKlip[]; /** Seberapa sering ia menoleh ke Farel yang mendekat, 0 sampai 1. */ menoleh: number;
  /** Gerakan sekali waktu Farel mendekat, sebelum disapa. */ tegur?: NamaKlip;
  /** Jeda dan lama mengobrol dengan orang lain, dikali angka bawaannya. */ jeda: number; obrol: number; /** Pulang lebih cepat (jam). */ cepat: number;
}
export const TINGKAH: Record<Watak, Tingkah> = {
  pemarah: { laju: 1.85, dada: 0.1, leher: 0.1, lengan: 0.1, mood: 'kesal', klip: ['pinggang', 'geleng', 'lipatTangan'], menoleh: 0.35, tegur: 'pinggang', jeda: 1.6, obrol: 0.7, cepat: 0 },
  tenang: { laju: 1.15, dada: -0.03, leher: -0.02, lengan: 0, mood: 'biasa', klip: ['silau', 'lipatTangan'], menoleh: 0.2, jeda: 1, obrol: 1, cepat: 0 },
  ramah: { laju: 1.4, dada: -0.04, leher: -0.06, lengan: 0.04, mood: 'senang', klip: ['lambai', 'tertawa'], menoleh: 0.9, tegur: 'lambai', jeda: 0.7, obrol: 1.1, cepat: 0 },
  cerewet: { laju: 1.3, dada: 0.03, leher: -0.04, lengan: 0.05, mood: 'senang', klip: ['bicaraC', 'tunjuk', 'hitungUang'], menoleh: 0.7, tegur: 'bicaraC', jeda: 0.3, obrol: 1.7, cepat: 0 },
  pendiam: { laju: 1.25, dada: 0.08, leher: 0.24, lengan: -0.03, mood: 'biasa', klip: ['tunduk'], menoleh: 0, jeda: 3, obrol: 0.5, cepat: 0 },
  jahil: { laju: 1.45, dada: 0.16, leher: -0.14, lengan: 0.06, mood: 'senang', klip: ['bisik', 'tertawa', 'siul'], menoleh: 0.6, tegur: 'tertawa', jeda: 0.8, obrol: 1, cepat: 0 },
  tegas: { laju: 1.5, dada: -0.09, leher: -0.03, lengan: 0.02, mood: 'biasa', klip: ['lipatTangan', 'telunjuk'], menoleh: 0.5, jeda: 1.2, obrol: 0.9, cepat: 0 },
  penakut: { laju: 1.6, dada: 0.09, leher: 0.12, lengan: -0.05, mood: 'biasa', klip: ['intip', 'silau'], menoleh: 0.8, tegur: 'kaget', jeda: 1, obrol: 0.8, cepat: 0.5 },
};
/** Gerakan yang memakai kaki, jadi tidak untuk orang yang duduk di bangku. */
const KAKI: NamaKlip[] = ['jongkok', 'pungut', 'tendang', 'tiruTendang', 'engklek', 'dudukTanah', 'sorak', 'kecut', 'intip', 'pinggang', 'terengah'];
export const bisaDuduk = (k: NamaKlip) => !KAKI.includes(k);

// ---------- bicara dan reaksi ----------
/** `teks` kosong = hanya gerakan. `{p}` diganti cara ia memanggil Farel. */
export interface Ucap { teks?: string; klip?: NamaKlip; mood?: Mood }
export type Sebab = 'tabrak' | 'bola' | 'ganggu' | 'jatuh';
type Reaksi = Record<Sebab, Ucap[]> & { /** Sesudahnya ia mundur, atau pergi dari situ. */ lalu?: 'mundur' | 'pergi' };
const JAHIL: Ucap[] = [{ teks: 'Aduuuh! Kakiku! Kakiku!', klip: 'terengah', mood: 'sedih' }, { teks: 'Hahaha, bercanda! Mukamu lucu banget!', klip: 'tertawa', mood: 'senang' }];
export const REAKSI: Record<Watak, Reaksi> = {
  pemarah: {
    tabrak: [{ teks: 'Heh! Kalau jalan itu lihat depan!', klip: 'tunjuk', mood: 'kesal' }, { klip: 'pinggang', mood: 'kesal' }], bola: [{ teks: 'Siapa yang nendang ini?! Kamu, ya?!', klip: 'tunjuk', mood: 'kesal' }, { klip: 'pinggang', mood: 'kesal' }],
    ganggu: [{ teks: 'Sudah! Jangan ganggu!', klip: 'tunjuk', mood: 'kesal' }], jatuh: [{ teks: 'Heh! Naik sepeda kok ngawur! Turun kamu!', klip: 'tunjuk', mood: 'kesal' }, { klip: 'pinggang', mood: 'kesal' }],
  },
  tenang: {
    tabrak: [{ klip: 'elusLengan', mood: 'kaget' }, { teks: 'Nggak apa-apa. Pelan-pelan aja, {p}.', klip: 'angguk', mood: 'biasa' }], bola: [{ klip: 'elusLengan', mood: 'kaget' }, { teks: 'Nggak apa-apa. Mainnya agak jauh, ya.', klip: 'angguk', mood: 'biasa' }],
    ganggu: [{ teks: 'Iya, {p}. Nanti lagi, ya.', klip: 'angguk', mood: 'biasa' }], jatuh: [{ klip: 'elusLengan', mood: 'kaget' }, { teks: 'Nggak apa-apa. Lututmu sendiri gimana, {p}?', klip: 'angguk', mood: 'biasa' }],
  },
  ramah: {
    tabrak: [{ klip: 'tertawa', mood: 'senang' }, { teks: 'Haha, nggak apa-apa. Kamu sakit nggak, {p}?', klip: 'bicaraA', mood: 'senang' }], bola: [{ klip: 'tertawa', mood: 'senang' }, { teks: 'Waduh, tendanganmu kencang juga, {p}!', klip: 'bicaraB', mood: 'senang' }],
    ganggu: [{ teks: 'Haha, iya, {p}. Ada apa, sih?', klip: 'tertawa', mood: 'senang' }], jatuh: [{ klip: 'tertawa', mood: 'senang' }, { teks: 'Aduh, haha! Lututmu nggak luka, {p}?', klip: 'bicaraA', mood: 'senang' }],
  },
  cerewet: {
    tabrak: [{ teks: 'Aduh, {p}! Kalau jalan lihat-lihat, dong!', klip: 'bicaraC', mood: 'kesal' }, { teks: 'Dari tadi lari terus. Kalau jatuh gimana?', klip: 'tunjuk', mood: 'kesal' }, { teks: 'Kemarin juga ada yang begini. Ujungnya nangis!', klip: 'bicaraB', mood: 'kesal' }, { teks: 'Nanti aku ceritain ke Mbahmu, lho!', klip: 'telunjuk', mood: 'kesal' }],
    bola: [{ teks: 'Aduh! Bolanya kena aku, {p}!', klip: 'bicaraC', mood: 'kesal' }, { teks: 'Lapangan kan luas. Kok nendangnya ke sini?', klip: 'tunjuk', mood: 'kesal' }, { teks: 'Untung bukan kena kaca. Kaca itu mahal!', klip: 'bicaraB', mood: 'kesal' }],
    ganggu: [{ teks: 'Dari tadi manggil terus. Kamu nggak punya kerjaan, ya?', klip: 'bicaraC', mood: 'kesal' }, { teks: 'Bantu Mbahmu sana, daripada mondar-mandir.', klip: 'tunjuk', mood: 'kesal' }],
    jatuh: [{ teks: 'Aduh! Aduh, pinggangku!', klip: 'bicaraC', mood: 'kesal' }, { teks: 'Sepeda itu ada remnya, {p}! Dipakai, dong!', klip: 'tunjuk', mood: 'kesal' }, { teks: 'Bajuku kotor semua. Baru dicuci, lho, ini!', klip: 'bicaraB', mood: 'kesal' }, { teks: 'Sekampung harus tahu ini!', klip: 'telunjuk', mood: 'kesal' }],
  },
  pendiam: { tabrak: [{ klip: 'geleng', mood: 'biasa' }], bola: [{ klip: 'geleng', mood: 'biasa' }], ganggu: [{ klip: 'geleng', mood: 'biasa' }], jatuh: [{ teks: 'Hm.', klip: 'geleng', mood: 'biasa' }], lalu: 'pergi' },
  jahil: { tabrak: JAHIL, bola: JAHIL, ganggu: [{ teks: 'Kangen aku, ya? Hahaha!', klip: 'tertawa', mood: 'senang' }], jatuh: JAHIL },
  tegas: {
    tabrak: [{ teks: 'Berhenti dulu, {p}. Kalau jalan, lihat depan.', klip: 'telunjuk', mood: 'biasa' }, { teks: 'Kalau salah, minta maaf dulu.', klip: 'lipatTangan', mood: 'biasa' }], bola: [{ teks: 'Main bolanya di lapangan, {p}. Di sini banyak orang.', klip: 'telunjuk', mood: 'biasa' }, { teks: 'Kalau salah, minta maaf dulu.', klip: 'lipatTangan', mood: 'biasa' }],
    ganggu: [{ teks: 'Kalau nggak ada perlu, jangan dipanggil terus, {p}.', klip: 'telunjuk', mood: 'biasa' }], jatuh: [{ teks: 'Kalau ramai, sepedanya dituntun, {p}.', klip: 'telunjuk', mood: 'biasa' }, { teks: 'Kalau salah, minta maaf dulu.', klip: 'lipatTangan', mood: 'biasa' }],
  },
  penakut: { tabrak: [{ teks: 'Aaah! Kaget!', klip: 'kaget', mood: 'kaget' }, { klip: 'lindungi', mood: 'kaget' }], bola: [{ teks: 'Aduh! Jangan ditendang lagi!', klip: 'lindungi', mood: 'kaget' }], ganggu: [{ teks: 'Jangan ngagetin terus, dong!', klip: 'kaget', mood: 'kaget' }], jatuh: [{ klip: 'lindungi', mood: 'kaget' }, { teks: 'Eh... sudah? Sepedanya sudah lewat?', klip: 'intip', mood: 'kaget' }], lalu: 'mundur' },
};
/** Geraknya tetap menurut wataknya. */
function reaksiSendiri(watak: Watak, sebab: Sebab, teks: string): Ucap[] { const a = REAKSI[watak][sebab], q = a.find((u) => u.teks) ?? a[0]; return [{ ...q, teks }]; }
/** Tokoh memakai kalimatnya sendiri, yang lain memakai kalimat menurut wataknya. */
export function tanggapanTokoh(kunci: string, watak: Watak, sebab: Sebab): [u: Ucap[], polos?: string[]] {
  const teks = kunci in KAGET ? KAGET[kunci] : SENDIRI[kunci] && (sebab === 'bola' ? SENDIRI[kunci].bola : sebab === 'jatuh' ? SENDIRI[kunci].tegur : undefined) || SENDIRI[kunci]?.kena;
  return !teks ? [REAKSI[watak][sebab]] : [kunci in KAGET ? [{ teks, klip: 'kaget', mood: 'kaget' }] : reaksiSendiri(watak, sebab, teks), [teks]];
}
const KAGET: Record<string, string> = { Mbah: 'Eh, Le! Ngagetin Mbah aja.', 'Mbah Karso': 'Walah, siapa ini? Pelan-pelan, Nak.' };
export const isiPanggilan = (u: Ucap, p: string): Ucap => (u.teks ? { ...u, teks: u.teks.replaceAll('{p}', p) } : u);
export type Condongnya = 'jujur' | 'seimbang' | 'geng';
/** Jawaban sapaan. `dasar` = kalimat lama yang sudah punya rekaman; `ke` = sapaan yang ke berapa hari ini, mulai dari 0. */
export function jawabSapa(watak: Watak, dasar: string, ke: number, c: Condongnya): Ucap[] {
  const { mood } = TINGKAH[watak], d = (klip: NamaKlip, m: Mood = mood): Ucap => ({ teks: dasar, klip, mood: c === 'geng' && m === 'senang' ? 'biasa' : m }), habis = ke % 3 === 2;
  switch (watak) {
    case 'pemarah': return habis ? [{ klip: 'pinggang', mood }] : ke % 3 ? [{ teks: 'Cepat, lagi repot.', klip: 'geleng', mood }] : [{ teks: 'Hm. Ada apa?', klip: 'pinggang', mood }];
    case 'tenang': return habis ? [{ klip: 'angguk', mood }] : [d('angguk')];
    case 'ramah': return habis ? [{ klip: 'lambai', mood }] : ke % 3 ? [{ teks: 'Sudah makan belum, {p}?', klip: 'bicaraA', mood }] : [d('lambai')];
    case 'cerewet': return ke % 3 ? [{ teks: 'Dari mana lagi, {p}? Mainnya jauh terus, ya?', klip: 'bicaraC', mood }, { teks: 'Tadi ayamnya Mbah sampai ke jalan, lho.', klip: 'tunjuk', mood }] : [d('bicaraA'), { teks: 'Panas banget hari ini. Jemuranku kering semua.', klip: 'bicaraC', mood }];
    case 'pendiam': return c === 'geng' && !ke ? [d('tunduk')] : [{ klip: 'angguk', mood }];
    case 'jahil': return habis ? [{ klip: 'tertawa', mood }] : ke % 3 ? [d('bicaraB')] : [{ teks: 'Eh, tali sandalmu copot, tuh!', klip: 'tunjuk', mood: 'kaget' }, { teks: 'Hahaha, ketipu!', klip: 'tertawa', mood }];
    case 'tegas': return habis ? [{ klip: 'angguk', mood }] : ke % 3 ? [{ teks: 'Jangan pulang kemalaman, ya.', klip: 'telunjuk', mood }] : [d('angguk'), { teks: 'Mau ke mana, {p}?', klip: 'lipatTangan', mood }];
    case 'penakut': return habis ? [{ klip: 'angguk', mood }] : [{ teks: 'Eh! Kaget aku.', klip: 'kaget', mood: 'kaget' }, d('angguk')];
  }
}

// ---------- marah dan memaafkan ----------
export interface Marah { /** Berapa kali dalam beberapa hari ini. */ kali: number; /** Hari kejadian terakhir. */ hari: number; /** Reda sendiri pada jam ini, dihitung dari hari 0. */ sampai: number; /** Hanya mendengar ceritanya dari orang cerewet. */ dengar?: boolean }
const SEHARI = 24, TIGA_HARI = 72;
/** Mulai kejadian ke berapa ia tersinggung. Sebelum itu cukup ditanggapi. */
const TERSINGGUNG: Record<Watak, number> = { pemarah: 1, tegas: 1, cerewet: 1, penakut: 2, pendiam: 2, tenang: 3, ramah: 3, jahil: 3 };
/** Lama marahnya si pemarah: beberapa jam, lalu sehari, lalu tiga hari. */
const LAMA_PEMARAH = [4, SEHARI, TIGA_HARI];
export const waktu = (s: GameState) => s.day * SEHARI + s.hour;
const besok = (s: GameState) => (s.day + 1) * SEHARI + 4;
const nama = (kunci: string) => orangDari(kunci)?.nama ?? kunci;
export function catatMarah(s: GameState, kunci: string) {
  const watak = watakDari(kunci); if (!watak) return; const n = nama(kunci), a = s.marah[n], kali = a && !a.dengar && s.day - a.hari < 3 ? a.kali + 1 : 1;
  const sampai = kali < TERSINGGUNG[watak] ? 0 : watak === 'pemarah' ? waktu(s) + LAMA_PEMARAH[Math.min(kali, 3) - 1] : watak === 'tegas' ? waktu(s) + TIGA_HARI : besok(s);
  s.marah[n] = { kali, hari: s.day, sampai };
}
export const masihMarah = (s: GameState, kunci: string) => { const m = s.marah[nama(kunci)]; return !!m && !m.dengar && waktu(s) < m.sampai; };
/** Farel minta maaf. Pemarah belum mau hari itu juga, tetapi redanya jadi lebih cepat. */
export function mintaMaaf(s: GameState, kunci: string): boolean {
  const n = nama(kunci), m = s.marah[n]; if (!m) return true;
  if (watakDari(kunci) === 'pemarah') { m.sampai = Math.min(m.sampai, waktu(s) + LAMA_PEMARAH[0]); return false; }
  m.sampai = 0; return true;
}
export const TERIMA_MAAF: Record<Watak, Ucap> = {
  pemarah: { teks: 'Hm. Nanti saja.', klip: 'geleng', mood: 'kesal' }, tenang: { teks: 'Iya, sudah.', klip: 'angguk', mood: 'biasa' }, ramah: { teks: 'Haha, iya, {p}. Sudah lupa, kok.', klip: 'tertawa', mood: 'senang' }, cerewet: { teks: 'Ya sudah. Tapi jangan diulang, ya, {p}!', klip: 'bicaraA', mood: 'biasa' },
  pendiam: { klip: 'angguk', mood: 'biasa' }, jahil: { teks: 'Maaf diterima. Bayarnya pakai permen!', klip: 'tertawa', mood: 'senang' }, tegas: { teks: 'Nah, begitu. Berani minta maaf itu bagus.', klip: 'angguk', mood: 'senang' }, penakut: { teks: 'Iya... asal jangan ngagetin lagi.', klip: 'angguk', mood: 'biasa' },
};
export const KATA_DENGAR = 'Katanya kamu habis bikin ulah. Hati-hati, {p}.';
/** Yang tadinya hanya mendengar cerita menegurnya sekali, lalu lupa. */
export function tegurKabar(s: GameState, kunci: string): boolean { const n = nama(kunci), m = s.marah[n]; if (!m?.dengar) return false; delete s.marah[n]; return waktu(s) < m.sampai; }
/** Orang cerewet menceritakannya ke dua orang yang belum tahu. */
export function ceritakan(s: GameState, dari: string, orang: string[]): string[] {
  if (watakDari(dari) !== 'cerewet') return []; const p = orang.filter((k) => nama(k) !== nama(dari) && !s.marah[nama(k)]).sort((a, b) => giliran(`${s.day}.${dari}.${a}`) - giliran(`${s.day}.${dari}.${b}`)).slice(0, 2);
  for (const k of p) s.marah[nama(k)] = { kali: 0, hari: s.day, sampai: besok(s), dengar: true }; return p;
}
/** Saksi sebuah kejadian: tiap saksi cerewet langsung memberi tahu dua orang lagi, dan yang pendiam tidak pernah bercerita. */
export function sebaran(saksi: string[], orang: string[], hari: number): string[] {
  const cerita = saksi.filter((k) => watakDari(k) !== 'pendiam'), tahu = new Set(cerita); if (!cerita.length) return [];
  for (const k of cerita) if (watakDari(k) === 'cerewet') for (const q of orang.filter((o) => !saksi.includes(o) && !tahu.has(o)).sort((a, b) => giliran(`${hari}.${k}.${a}`) - giliran(`${hari}.${k}.${b}`)).slice(0, 2)) tahu.add(q);
  for (const k of saksi) tahu.add(k); return [...tahu];
}

/** Penjual jajanan dikenali dari penampilannya (kunci di actors/warga.ts). */
export const PENJUAL: Record<string, string> = { penjualCilok: 'Mang Ujang', pakDe: 'Pak De', penjualTelur: 'Teh Euis', penjualGulali: 'Pak Karta', penjualEs: 'Kang Asep', penjualSiomay: 'Mang Dadang', penjualEsKrim: 'Mas Bagus' };

// ---------- pertemuan dua orang ----------
/** Gerakan satu orang selama mengobrol dengan `l`; `k` = giliran ke berapa. null = pakai percakapan biasa. */
export function gayaObrol(w: Watak, l: Watak, k: number): Ucap | null {
  const pilih = (q: NamaKlip[], mood: Mood): Ucap => ({ klip: q[k % q.length], mood });
  if (w === 'pemarah' && l === 'pemarah') return pilih(['tunjuk', 'pinggang', 'telunjuk', 'geleng'], 'kesal');
  if (w === 'jahil' && l === 'penakut') return pilih(['bisik', 'tertawa', 'tunjukBelakang', 'tertawa'], 'senang'); if (w === 'penakut' && l === 'jahil') return pilih(['kaget', 'lindungi', 'geleng'], 'kaget');
  if (w === 'cerewet') return pilih(['bicaraC', 'bicaraA', 'tunjuk', 'bicaraB', 'tertawa'], 'senang'); if (l === 'cerewet') return pilih(['angguk', 'angguk', w === 'pendiam' ? 'tunduk' : 'garuk'], TINGKAH[w].mood);
  return w === 'pendiam' ? pilih(['angguk', 'tunduk'], 'biasa') : null;
}
