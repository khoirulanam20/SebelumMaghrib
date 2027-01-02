import { giliran } from './kabar';
import { kenal, sebutan } from './kenalan';
import { pilihKalimat } from './pilihan';
import type { GameState } from './state';
import { ber, suaraAsli, suaraTokoh, suaraWarga, type SuaraWarga } from './suaraOrang';
import { HUNIAN, PENJAGA, orangDari, rumahDari, type Orang } from './warga';

// Mengetuk rumah orang: siapa yang ada di dalam, rumah siapa itu menurut Farel, dan kalimatnya. Tanpa Three.js.
export const TEMAN = ['Rizky', 'Nabila', 'Dafa', 'Rangga'] as const;
export type Teman = (typeof TEMAN)[number];
export const teman = (nama: string): Teman | null => TEMAN.find((t) => t === nama) ?? null;
/** Rumah Mbah, rumah kosong, dan rumah yang penghuninya baru boleh diketahui sesudah hari 7. */
export const RUMAH_SENDIRI = 0, RUMAH_KOSONG = 21, RUMAH_RANGGA = 15;
export const ranggaDikenal = (s: GameState) => 'utangBuTejo' in s.tamat;
/** Teman yang tinggal di rumah ini dan sudah boleh diketahui. */
export const temanDi = (s: GameState, no: number): Teman | null => TEMAN.find((t) => rumahDari(t)!.no === no && kenal(s, t) && (t !== 'Rangga' || ranggaDikenal(s))) ?? null;
/** Nama pemilik rumah menurut Farel: temannya dulu, lalu siapa pun yang sudah dikenalnya. null = belum tahu. */
export function pemilik(s: GameState, no: number): string | null {
  if (no === RUMAH_SENDIRI || (no === RUMAH_RANGGA && !ranggaDikenal(s))) return null; const t = temanDi(s, no); if (t) return t;
  const o = HUNIAN.find((h) => h.no === no)?.isi.find((o) => kenal(s, o.nama)); return o ? sebutan(s, o.nama) : null;
}
export const tulisanKetuk = (s: GameState, no: number) => { const n = pemilik(s, no); return n ? `Ketuk rumah ${n}` : 'Ketuk pintu'; };
/** Untuk peta: nomor dan nama semua rumah yang sudah dikenal. Teman lebih dulu, supaya namanya yang menang kalau bertabrakan. */
export const rumahDikenal = (s: GameState): { no: number; nama: string }[] => HUNIAN.flatMap(({ no }) => { const nama = typeof no === 'number' ? pemilik(s, no) : null; return nama ? [{ no: no as number, nama }] : []; }).sort((a, b) => +!teman(a.nama) - +!teman(b.nama));

// ---------- siapa yang di rumah ----------
/** Yang bekerja jauh dari rumah dan tidak punya tempat jaga: [pekerjaan, jam pergi, jam pulang]. */
const KERJA: [RegExp, [number, number][]][] = [
  [/di kota, pulang|merantau/, [[0, 24]]], [/^guru/, [[6.75, 13]]], [/^sopir/, [[5, 17.5]]], [/^(petani|buruh tanam|ketua kelompok tani)|di sawah/, [[6, 11.3], [13, 16.6]]],
  [/^(tukang batu|tukang listrik|penjaga|buruh angkut)/, [[7.5, 15.5]]], [/keliling|gendong/, [[6.5, 10]]], [/^(pengepul|peternak bebek)/, [[7, 11]]],
];
const di = (jam: number, [a, b]: [number, number]) => jam >= a && jam < b;
/** Sedang bekerja, atau bermain di tempat lain, jadi tidak ada di rumah. Tetap sepanjang dua jam yang sama. */
export function bepergian(s: GameState, o: Orang): boolean {
  const j = s.hour, tugas = PENJAGA.filter((p) => p.siapa.includes(o.nama) && !p.bergiliran); if (tugas.some((p) => p.jam.some(([a, b]) => di(j, [Math.min(a, p.berangkat ?? a) - 0.3, b + 0.3])))) return true;
  if (!tugas.length && KERJA.some(([k, jam]) => k.test(o.kerja) && jam.some((q) => di(j, q)))) return true;
  if (o.peran === 'sepuh' || teman(o.nama) || j < 7 || j >= 17) return false; return giliran(`pergi ${s.day}.${o.nama}.${Math.floor(j / 2)}`) < (o.umur < 15 ? 0.5 : 0.18);
}
/** Ada cerita khasnya yang belum didengar Farel (ketukLanjutAturan.ts): ia yang membuka pintu. */ let belumCerita = (_s: GameState, _nama: string) => false; export const pasangCerita = (f: typeof belumCerita) => { belumCerita = f; };
/** Yang bisa membukakan pintu, yang paling pantas lebih dulu. `ada` = badannya memang di dalam rumah. */
export function pembuka(s: GameState, no: number, ada: (nama: string) => boolean): Orang[] {
  if (no === RUMAH_RANGGA && !ranggaDikenal(s)) return []; const isi = HUNIAN.find((h) => h.no === no)?.isi ?? [];
  // anak di bawah enam tahun tidak membuka pintu, dan Mbah Karso punya urusannya sendiri di teras
  const q = isi.filter((o) => o.umur >= 6 && o.nama !== 'Karso' && ada(o.nama) && !bepergian(s, o)), bersuara = q.filter((o) => teman(o.nama) || !suaraTokoh(o.nama)), nilai = (o: Orang) => (teman(o.nama) ? -1 : (belumCerita(s, o.nama) ? -0.6 : 0) + giliran(`pintu ${s.day}.${o.nama}.${Math.floor(s.hour / 2)}`) + (o.umur < 15 ? 0.3 : 0));
  return bersuara.sort((a, b) => nilai(a) - nilai(b));
}
/** Sejak jam ini tamu ditegur halus, dan sejak jam ini rumahnya sudah tidur. */
export const MALAM = 19, TIDUR = 21.5, BANGUN = 5.2;
export const sudahMalam = (jam: number) => jam >= MALAM || jam < BANGUN, sudahTidur = (jam: number) => jam >= TIDUR || jam < BANGUN;

// ---------- kalimat ----------
type Keadaan = 'dalam' | 'baru' | 'buka' | 'obrol' | 'lagi' | 'ketiga' | 'malam' | 'tidur' | 'geser' | 'sore';
/** Yang ditandai * memakai rekaman lama. */
const WARGA: Record<SuaraWarga, Record<Keadaan, string[]>> = {
  ibu: {
    dalam: ['Iya, sebentar!', 'Siapa, ya? Sebentar!', 'Tunggu, kompornya Ibu matikan dulu!'], baru: ['Oh, ini cucunya Mbah yang dari kota itu, ya?', 'Eh, kamu yang tinggal di rumah Mbah, kan?'],
    buka: ['Eh, Farel. Ada perlu apa, Nak?', 'Lho, Farel. Ibu kira tukang kredit.', 'Farel, toh. Ketukannya sopan, Ibu suka.'],
    obrol: [/* * */ 'Sudah makan belum, Nak?', 'Dari mana lagi, Nak? Mainnya jauh terus, ya?', 'Panas banget hari ini. Jemuranku kering semua.', 'Tadi ayamnya Mbah sampai ke jalan, lho.', 'Salam buat Mbahmu, ya. Bilang, sambalnya kemarin enak.', 'Ibu lagi masak sayur lodeh. Gosong sedikit, tapi jangan bilang-bilang.'],
    lagi: ['Lho, kamu lagi? Ada yang ketinggalan?', 'Baru juga Ibu duduk, Nak.'], ketiga: ['Hahaha! Kamu ini ngetes pintu Ibu, ya?', 'Tiga kali! Besok Ibu pasang bel, khusus buat kamu.'],
    malam: ['Lho, Nak, sudah malam. Nanti Mbahmu nyariin.', 'Besok lagi, ya, mainnya. Anak-anak sudah di rumah semua.'], tidur: ['Sudah malam, Nak. Besok saja, ya.', 'Siapa, ya? Kami sudah tidur. Besok lagi, ya.'], geser: ['Nak, geser sedikit. Pintunya mau dibuka.'], sore: ['Jangan pulang kemalaman, ya.'],
  },
  bapak: {
    dalam: ['Ya, sebentar!', 'Siapa itu? Tunggu, ya!', 'Sebentar, sarungnya dibetulkan dulu!'], baru: ['Oh, kamu cucunya Mbah, ya? Yang dari kota?', 'Kamu yang sering lewat naik sepeda itu, kan?'],
    buka: ['Eh, Farel. Ada apa, Le?', 'Lho, kirain Pak RT. Ada apa, Le?', 'Farel. Tumben mampir.'],
    obrol: [/* * */ 'Sudah makan belum, Le?', 'Mau ke mana, Le?', 'Tadi ayamnya Mbah sampai ke jalan, lho.', 'Salam buat Mbahmu. Kopi di warungnya paling pas.', 'Bapak lagi betulin radio. Dari tadi bunyinya cuma kresek.', 'Dulu bapakmu juga suka ngetuk pintu begini. Terus lari.'],
    lagi: ['Lho, balik lagi? Ada yang lupa?', 'Kamu lagi. Kopi Bapak belum sempat diminum.'], ketiga: ['Hahaha! Sudah, pintunya dibuka terus saja, ya?', 'Tiga kali. Kalau sekali lagi, kamu Bapak suruh jaga pintu.'],
    malam: ['Sudah malam, Le. Pulang dulu, ya.', 'Besok saja, Le. Kasihan Mbahmu kalau nunggu.'], tidur: ['Sudah malam, Le. Besok saja, ya.', 'Besok saja, ya. Ini sudah pada tidur.'], geser: ['Geser sedikit, Le. Pintunya mau dibuka.'], sore: ['Jangan pulang kemalaman, ya.'],
  },
  anak: {
    dalam: ['Sebentar!', 'Siapa, ya?', 'Iya, iya! Aku bukain!'], baru: ['Abang yang dari kota itu, ya?', 'Abang cucunya Mbah warung, kan?'],
    buka: ['Eh, Bang Farel! Ada apa?', 'Bang Farel! Kirain Ibu udah pulang.'],
    obrol: [/* * */ 'Sudah makan belum, Bang?', 'Bang, nanti main bareng, ya!', 'Aku lagi jaga rumah. Jaganya sambil tiduran.', 'Bang, di kota ada kunang-kunang, nggak?', 'Aku disuruh nyuci piring. Makanya aku senang ada tamu.'],
    lagi: ['Lho, Abang lagi?', /* * */ 'Kangen aku, ya? Hahaha!'], ketiga: ['Hahaha! Abang iseng banget!', 'Tiga kali, Bang! Dapat piring cantik!'],
    malam: ['Udah malam, Bang. Nanti dimarahin Mbah, lho.', 'Besok aja, Bang. Aku udah disuruh tidur.'], tidur: ['Besok aja, Bang. Udah pada tidur.'], geser: ['Bang, geser dikit. Pintunya nggak bisa dibuka.'], sore: ['Jangan pulang kemalaman, ya.'],
  },
};
/** Kalimat teman sendiri. */
type KataTeman = Record<'dalam' | 'buka' | 'lagi' | 'ketiga' | 'malam' | 'tidur' | 'geser' | 'tolak' | 'batal' | 'sampai' | 'obrol', string[]>;
const KATA_TEMAN: Record<Teman, KataTeman> = {
  Rizky: {
    dalam: ['Rel, ya? Bentar!', 'Bentar, lagi pakai sandal!'], buka: ['Rel! Pas banget, aku lagi nggak ngapa-ngapain.', 'Eh, Farel! Main, yuk!'], lagi: ['Lho, Rel? Ada yang ketinggalan?'], ketiga: ['Hahaha! Rel, pintunya nanti copot!'], malam: ['Udah malam, Rel. Besok aku tungguin, ya.'], tidur: ['Besok, Rel... aku udah ngantuk.'], geser: ['Rel, geser dikit. Pintunya kena kamu.'],
    tolak: ['Aku disuruh jemur padi dulu. Nanti sore, ya.'], batal: ['Ya udah, nggak apa-apa. Lain kali, ya, Rel.'], sampai: ['Nah, sampai!'], obrol: ['Lala dari tadi ngikutin aku terus. Ke kamar mandi aja ditungguin.', 'Ibuku tadi nanya, kamu suka pepes, nggak?'],
  },
  Nabila: {
    dalam: ['Siapa? Sebentar.', 'Iya, aku dengar. Nggak usah keras-keras.'], buka: ['Oh, kamu. Ada apa, Rel?', 'Ketukannya tiga kali, jaraknya sama. Pasti kamu.'], lagi: ['Kamu lagi. Ada yang lupa?'], ketiga: ['Oke, itu lucu. Sedikit.'], malam: ['Ini jam berapa, Rel? Pulang, sana.'], tidur: ['Rel, orang tidur itu nggak bisa buka pintu.'], geser: ['Rel, kamu berdiri di jalur pintunya.'],
    tolak: ['Belum selesai nyapu. Kamu mau bantu?'], batal: ['Ya sudah. Lain kali bilang dari awal.'], sampai: ['Sampai. Nggak ada yang nyasar, bagus.'], obrol: ['Caca niru semua omonganku. Sekarang aku harus ngomong yang bener terus.', 'Aku lagi nyusun kelereng menurut warna. Kurang satu yang hijau.'],
  },
  Dafa: {
    dalam: ['Siapa itu? Siapa?!', 'Kalau mau nagih, Dafanya nggak ada!'], buka: ['Oh, kamu, Rel! Kirain siapa. Aku nggak takut, kok.', 'Farel! Untung kamu. Aku lagi disuruh nyapu.'], lagi: ['Kamu lagi! Kaget, tahu!'], ketiga: ['Hahaha! Jantungku bisa pindah ke lutut, Rel!'], malam: ['Rel, malam-malam jangan ngetuk. Aku kira apaan!'], tidur: ['Nggak ada orang! Eh, maksudnya, udah tidur!'], geser: ['Rel, minggir! Nanti hidungmu kena pintu!'],
    tolak: ['Aku masih dihukum. Dikit lagi, kok.'], batal: ['Yah! Padahal aku udah pakai sandal yang bagus.'], sampai: ['Sampai! Aku duluan, kamu kedua!'], obrol: ['Mbak Mita ngaduin aku lagi. Padahal kali ini aku beneran nggak salah.', 'Ibuku kalau kaget nyebut nama sayuran. Lucu banget.'],
  },
  Rangga: {
    dalam: ['Siapa?', 'Bentar.'], buka: ['Rel. Ada apa?', 'Oh, kamu. Kirain siapa.'], lagi: ['Apa lagi, Rel?'], ketiga: ['Hahaha! Kamu lebih berisik dari si Dafa, Rel.'], malam: ['Udah malam, Rel. Ibuku capek. Besok aja.'], tidur: ['Besok, Rel. Ibuku udah tidur.'], geser: ['Geser, Rel.'],
    tolak: ['Aku bantu Ibu dulu. Nanti, ya.'], batal: ['Ya udah. Santai.'], sampai: ['Nah, sampai.'], obrol: ['Kalau main ke sini, ngetuknya pelan aja. Ibuku suka tiduran siang.', 'Sandalmu yang itu awet juga, ya.'],
  },
};
/** Orang rumahnya memberi tahu di mana temannya. `hukum` dan `ada` = ia di dalam. */
export type Keberadaan = 'kali' | 'benteng' | 'lapangan' | 'lain' | 'ada' | 'hukum';
const DI_MANA: Partial<Record<Teman, Partial<Record<SuaraWarga, Partial<Record<Keberadaan, string[]>>>>>> = {
  Rizky: {
    ibu: { kali: ['Rizky lagi di kali, Nak. Dari pagi belum pulang.'], benteng: ['Rizky di benteng bambu. Katanya lagi jaga, entah jaga apa.'], lain: ['Rizky lagi main, Nak. Coba cari di dekat kali.'], ada: ['Nyari Rizky? Sebentar, Ibu panggil.'] },
    bapak: { kali: ['Rizky di kali.'], benteng: ['Di kebun bambu. Mainannya di situ.'], lain: ['Rizky keluar. Nanti juga pulang kalau lapar.'], ada: ['Sebentar. Bapak panggil.'] },
  },
  Nabila: {
    ibu: { benteng: ['Nabila di benteng bambu, Nak. Kelerengnya dibawa semua.'], lain: ['Nabila lagi keluar. Kalau ketemu, suruh pulang sebelum magrib, ya.'], ada: ['Nabila ada. Sebentar, Ibu panggil.'] },
    bapak: { benteng: ['Nabila di benteng, Le. Tadi pamitnya sampai jam lima.'], lain: ['Nabila lagi keluar, Le.'], ada: ['Ada, Le. Sebentar, Bapak panggil.'] },
  },
  Dafa: {
    ibu: { lapangan: ['Eh, copot, copot! Oh, Farel. Dafa di lapangan, Nak.'], lain: ['Dafa? Aduh, terong! Ibu kira dia sama kamu.'], ada: ['Dafa! Ada Farel! Sebentar, ya, Nak.'], hukum: ['Dafa lagi dihukum. Jangan tanya kenapa.'] },
    bapak: { lapangan: ['Di lapangan. Kalau ketemu, suruh pulang!'], lain: ['Nggak tahu. Anak itu nggak pernah pamit.'], ada: ['Dafa! Temanmu, ini!'], hukum: ['Dafa nggak boleh main hari ini.'] },
  },
};
export const FAREL = {
  permisi: ['Permisi!', 'Permisi! Ada orang?'], mampir: ['Nggak ada apa-apa. Cuma mampir.', 'Hehe, cuma mau nyapa.', 'Aku lagi keliling aja, kok.'], kosong: ['Nggak ada orang, ya? Aku ngomong sama pintu, dong.', 'Sepi. Mungkin lagi di sawah semua.', 'Ya udah, pintu. Aku pamit, ya.'],
  rumahKosong: ['Kayaknya rumah ini memang nggak ada isinya.'], pamit: ['Iya. Maaf, ya. Aku pulang dulu.'], dah: ['Ya udah, aku main lagi, ya!'],
};
export type KataFarel = keyof typeof FAREL;
export const kataFarel = (s: GameState, k: KataFarel) => pilihKalimat(s, `ketuk farel ${k}`, FAREL[k]);

/** Kalimat seseorang untuk keadaan ini, tanpa mengulang. */
export function kataKetuk(s: GameState, nama: string, k: Keadaan): string {
  const t = teman(nama); if (t) { const q = KATA_TEMAN[t][k as keyof KataTeman] ?? KATA_TEMAN[t].buka; return ber(suaraTokoh(nama)!, pilihKalimat(s, `ketuk ${t} ${k}`, q)); }
  const v = suaraWarga(nama), isi = pilihKalimat(s, `ketuk ${v} ${k}`, WARGA[v][k]), asli = suaraAsli(nama); return asli === v ? berUmum(v, isi) : ber(asli, isi);
}
/** Satu kalimat lama terekam tanpa kunci. */
const berUmum = (v: SuaraWarga, t: string) => (t === 'Bang, nanti main bareng, ya!' ? t : ber(v, t));
export const kataTeman = (s: GameState, t: Teman, k: keyof KataTeman) => ber(suaraTokoh(t)!, pilihKalimat(s, `ketuk ${t} ${k}`, KATA_TEMAN[t][k]));
/** Jawaban orang rumah tentang temannya; null = ia tidak tahu apa-apa. */
export function kataDiMana(s: GameState, nama: string, t: Teman, k: Keberadaan): string | null {
  const v = suaraWarga(nama), q = DI_MANA[t]?.[v], isi = q?.[k] ?? (k === 'ada' || k === 'hukum' ? undefined : q?.lain); return isi && ['ibu', 'bapak'].includes(orangDari(nama)?.peran ?? '') ? ber(v, pilihKalimat(s, `di mana ${t} ${v} ${k}`, isi)) : null;
}

// ---------- mengajak main ----------
export type Acara = 'mancing' | 'bola' | 'kelereng' | 'masak' | 'kaleng' | 'markas';
export const ACARA: Record<Teman, Acara[]> = { Rizky: ['mancing', 'bola', 'kelereng'], Nabila: ['kelereng', 'masak', 'bola'], Dafa: ['bola', 'kaleng'], Rangga: ['bola', 'markas'] };
export const TULISAN: Record<Acara, string> = { mancing: 'Ajak mancing', bola: 'Ajak main bola', kelereng: 'Ajak main kelereng', masak: 'Ajak masak-masakan', kaleng: 'Ajak cari kaleng', markas: 'Ajak ke markas' };
const AJAK: Record<Acara, string> = { mancing: 'Mancing, yuk!', bola: 'Main bola, yuk!', kelereng: 'Main kelereng, yuk!', masak: 'Main masak-masakan, yuk!', kaleng: 'Cari kaleng, yuk!', markas: 'Ke markas, yuk!' };
const MAU: Record<Teman, Partial<Record<Acara, string>>> = {
  Rizky: { mancing: 'Ayo! Umpannya udah aku siapin dari kemarin.', bola: 'Ayo! Tapi nendangnya jangan kencang-kencang, ya.', kelereng: 'Boleh. Aku kalah juga nggak apa-apa.' },
  Nabila: { kelereng: 'Boleh. Siap-siap kalah, ya.', masak: 'Boleh, tapi aku kokinya. Kamu bagian daun.', bola: 'Oke. Tapi aturannya yang benar, bukan aturan Dafa.' },
  Dafa: { bola: 'Ayo! Aku penyerangnya, kamu penyerang cadangan!', kaleng: 'Nah, ini baru seru! Yang paling gede punyaku!' },
  Rangga: { bola: 'Ayo. Jangan nangis kalau kalah.', markas: 'Yuk. Dafa pasti udah di sana.' },
};
type Cakap = [jeda: number, siapa: string, teks: string][];
/** Obrolan di jalan. Tiap ajakan memakai satu. */
const JALAN: Record<Teman, [string, string][][]> = {
  Rizky: [[['Rizky', 'Rel, di kota kalau mau mancing ke mana?'], ['Farel', 'Ke kolam. Bayar, terus ikannya dihitung.'], ['Rizky', 'Dihitung? Ikannya nggak malu?']], [['Rizky', 'Aku pernah nangkap sandal. Dua kali. Kanan semua.'], ['Farel', 'Terus sandal kirinya ke mana?'], ['Rizky', 'Itu dia yang aku tunggu-tunggu.']]],
  Nabila: [[['Nabila', 'Tadi kamu ngetuk pintunya sudah benar. Nggak kayak Dafa.'], ['Farel', 'Emang Dafa gimana?'], ['Nabila', 'Dia teriak dari pagar. Ayamku sampai pindah kandang.']], [['Farel', 'Kamu kok bisa jago kelereng, sih?'], ['Nabila', 'Latihan. Sama Caca, lawan yang nggak pernah ngaku kalah.']]],
  Dafa: [[['Dafa', 'Rel, kalau ada anjing, kamu yang di depan, ya.'], ['Farel', 'Katanya kamu nggak takut.'], ['Dafa', 'Nggak takut. Aku cuma lebih suka di belakang.']], [['Dafa', 'Aku tadi hampir nggak boleh keluar.'], ['Farel', 'Terus kamu bilang apa?'], ['Dafa', 'Aku bilang mau belajar sama kamu. Jadi kamu harus kelihatan pintar.']]],
  Rangga: [[['Rangga', 'Ibuku nanya kamu terus. Katanya kamu anaknya sopan.'], ['Farel', 'Terus kamu jawab apa?'], ['Rangga', 'Aku bilang, belum lihat aja dia main bola.']], [['Farel', 'Jalanmu cepat banget, sih.'], ['Rangga', 'Kakimu yang pendek.']]],
};
const BANTU = { mau: 'Mau. Sapunya mana?', selesai: 'Nah, rapi. Sekarang kita main.' }, NANTI = 'Oke. Nanti aku ke sini lagi.';
const SU = (siapa: string, teks: string) => (siapa === 'Farel' ? teks : ber(suaraTokoh(siapa)!, teks));
export const kataAjak = (a: Acara) => AJAK[a], kataMau = (t: Teman, a: Acara) => SU(t, MAU[t][a]!), kataBantu = { farel: BANTU.mau, nabila: SU('Nabila', BANTU.selesai), nanti: NANTI };
export function kataJalan(s: GameState, t: Teman): Cakap { const kunci = pilihKalimat(s, `jalan ${t}`, JALAN[t].map((q) => q[0][1])); return JALAN[t].find((q) => q[0][1] === kunci)!.map(([siapa, teks], i) => [i ? 0.6 : 2.5, siapa, SU(siapa, teks)]); }
/** Hari ini temannya sedang punya pekerjaan rumah, jadi belum bisa diajak. Rizky bebas lagi sore harinya. */
export const sedangDisuruh = (s: GameState, t: Teman) => giliran(`disuruh ${s.day}.${t}`) < 0.3 && s.hour < 15 && !s.hariIni.includes(`bantu${t}`);
export const dihukum = (s: GameState) => giliran(`hukum ${s.day}`) < 0.25 && s.hour < 15;
/** Jam mengajak main: tidak terlalu pagi, dan masih sempat sebelum bubar. */
export const jamAjak = (jam: number) => jam >= 6 && jam < 16.6;
/** Satu setengah jam tiap hari temannya sedang di rumah, jadi bisa diketuk. Hari pertama belum. */
export function jamDiRumah(hari: number, t: Teman): [number, number] | null { if (hari < 2) return null; const a = [9.2, 10.4, 13.3, 14.2][Math.floor(giliran(`di rumah ${hari}.${t}`) * 4) % 4]; return [a, a + 1.5]; }

// ---------- permainan kecil ----------
export const MASAK: { label: string; teman: string; farel: string | null }[] = [
  { label: 'Petik daun', teman: SU('Nabila', 'Daunnya yang lebar. Itu ceritanya bayam.'), farel: null }, { label: 'Aduk', teman: SU('Nabila', 'Ngaduknya searah. Kalau nggak, rasanya pusing.'), farel: null }, { label: 'Cicipi', teman: SU('Nabila', 'Gimana? Jujur aja.'), farel: 'Enak. Ada rasa tanahnya sedikit.' },
];
export const KALENG = [SU('Dafa', 'Satu! Karatan, tapi bunyinya pasti mantap.'), SU('Dafa', 'Dua! Ini bekas susu. Semutnya masih ada.'), SU('Dafa', 'Tiga! Cukup, Rel. Nanti aku bikin telepon-teleponan.')];

/** Semua kalimat dari sini, untuk alat pemeriksa. */
export const SEMUA_KETUK = (): string[] => [
  ...Object.entries(WARGA).flatMap(([v, q]) => Object.values(q).flat().map((t) => berUmum(v as SuaraWarga, t))), ...Object.values(WARGA.anak).flat().flatMap((t) => (['putri', 'putrib', 'putric'] as const).map((v) => ber(v, t))), ...Object.entries(KATA_TEMAN).flatMap(([t, q]) => Object.values(q).flat().map((k) => SU(t, k))),
  ...Object.values(DI_MANA).flatMap((q) => Object.entries(q!).flatMap(([v, k]) => Object.values(k!).flat().map((t) => ber(v as SuaraWarga, t!)))), ...Object.values(FAREL).flat(), ...Object.values(AJAK), ...Object.entries(MAU).flatMap(([t, q]) => Object.values(q).map((k) => SU(t, k!))),
  ...Object.values(JALAN).flat(2).map(([n, t]) => SU(n, t)), ...Object.values(kataBantu), ...MASAK.flatMap((q) => [q.teman, ...(q.farel ? [q.farel] : [])]), ...KALENG,
];
