import { giliran } from './kabar';
import { kenal } from './kenalan';
import { TEMAN, jamAjak, pasangCerita, ranggaDikenal, teman, type Teman } from './ketukAturan';
import { pilihKalimat } from './pilihan';
import type { GameState } from './state';
import { ber, suaraAsli, suaraTokoh } from './suaraOrang';
import { HUNIAN } from './warga';

// Ketuk rumah tahap 4 dan 5: teman yang mengetuk rumah Mbah, obrolan khas tiap rumah, dan pekerjaan kecil dari balik pintu. Tanpa Three.js.

// ---------- obrolan khas ----------
/** Satu cerita khas tiap rumah, diucapkan pemiliknya sendiri. Sesudah terpakai ia kembali ke obrolan biasa. */
export const KHAS: Record<string, string> = {
  Lastri: 'Ibu salah ukur celana Pak Wagiman. Sekarang jadi celana pendek.', Wartini: 'Semua kabar di gang ini lewat Ibu dulu, Nak. Baru ke Pak RT.', Tasya: 'Komikku halaman terakhirnya sobek. Jadi aku karang sendiri.', Sukesi: 'Tanaman Ibu diajak ngobrol tiap pagi. Yang jawab cuma kodok.',
  Endang: 'Kerupuk Ibu dimakan ayam. Sekarang ayamnya minta sambal.', Retno: 'Murid Ibu tanya, Ibu umurnya berapa. Ibu jawab, rahasia negara.', Gino: 'Badan Pak RT itu keras, Le. Yang pegal malah tangan Bapak.', Yayuk: 'Kevin Ibu suruh duduk diam lima menit. Kuatnya lima detik.',
  Aminah: 'Kalau Fahri bilang ngajinya libur, jangan percaya, Nak.', Keisha: 'Aku nyicip cilok Bapak satu. Terus satu lagi. Terus habis.', Warsinah: 'Pak Marto itu berani di makam. Di rumah, takut sama cicak.', Hartati: 'Ibu bukan tukang gosip, Nak. Ibu cuma menyampaikan.',
  Ratna: 'Caca tadi ditimbang. Berat, ternyata kantongnya isi kelereng.', Tumini: 'Kemarin ada yang jual panci bekas. Ternyata panci Ibu sendiri.', Yuni: 'Yang punya rental gim suami Ibu. Yang teriak pulang, Ibu.', Narti: 'Kue Ibu bantet. Kata Pak Tukiman enak, tapi mukanya tidak.',
  Kasih: 'Pak Sugeng bertengkar sama ayamnya. Yang menang ayamnya.', Warno: 'Bapak suka sendirian. Tapi kalau kamu yang mampir, boleh.', Sarmi: 'Mbah masih cantik, kan? Jawabnya jangan kelamaan.', Khotimah: 'Pak Nurdin kalau bisik-bisik, kedengarannya sampai musala.',
  Marni: 'Ikan asin Ibu dijaga kucing. Kucingnya gemuk, ikannya kurang.', Romlah: 'Pak Kosim punya tiga jam. Beda semua, tapi katanya benar semua.', Wati: 'Ibu mau cerita sebentar. Kamu ada waktu dua jam, kan?', Cinta: 'Abang sakit, ya? Lidahnya mana? Hm. Abang kurang jajan.',
  Jumilah: 'Ibu tidur saja pakai sandal. Siapa tahu kalinya naik.', Suparti: 'Kemarin kamu lewat, sandalnya terbalik. Ibu ingat semuanya.', Nining: 'Bakwan! Eh, kamu, Nak. Ibu kalau kaget memang begitu.', Rohani: 'Rizky bawa pulang ikan satu. Ceritanya sampai sepuluh.',
  Minah: 'Pak Karta itu, tiap anak dikasih gulali. Kapan kayanya?', Widodo: 'Saudara-saudara! Eh, maaf. Bapak lagi latihan pidato.', Ida: 'Bebek Pak Gunawan hilang dua. Ternyata lagi di kamar mandi.', Hindun: 'Tadi Ibu dengar geluduk. Ternyata perutnya Anton.',
  Imas: 'Kang Asep jual es. Yang paling banyak makan, Kang Asep.', Maria: 'Angel gambar Ibu. Hidungnya besar sekali. Mirip, sih.', Nuraini: 'Zaki main bola, Ibu yang deg-degan. Padahal cuma di teras.', Saminah: 'Yanto bilang motornya mogok lagi. Kasihan. Tiap Senin, lho.',
};
const tandaKhas = (nama: string) => `khas.${nama}`;
/** Orang ini punya cerita yang belum pernah didengar Farel. */
export const adaKhas = (s: GameState, nama: string) => nama in KHAS && !(tandaKhas(nama) in s.pilih);
/** Ceritanya, sekali saja. null = sudah pernah, atau memang tidak punya. */
export function kataKhas(s: GameState, nama: string): string | null { if (!adaKhas(s, nama)) return null; s.pilih[tandaKhas(nama)] = `${s.day}`; return ber(suaraAsli(nama), KHAS[nama]); }

// ---------- teman datang ----------
type KataTamu = Record<'panggil' | 'buka' | 'pergi', string>;
const TAMU: Record<Teman, KataTamu> = {
  Rizky: { panggil: 'Rel! Farel! Ini aku!', buka: 'Kirain kamu masih tidur. Main, yuk!', pergi: 'Ya udah, Rel. Aku duluan, ya!' }, Nabila: { panggil: 'Farel. Aku tahu kamu di dalam.', buka: 'Lama. Aku hitung sampai tiga puluh.', pergi: 'Oke. Aku anggap kamu lagi mandi.' },
  Dafa: { panggil: 'Rel! Keluar, dong! Panas, nih!', buka: 'Nah! Aku bosan. Kamu harus tanggung jawab.', pergi: 'Aku pergi, lho! Beneran, nih! Ya udah.' }, Rangga: { panggil: 'Rel. Keluar bentar.', buka: 'Aku nganggur. Ikut, nggak?', pergi: 'Ya udah. Aku jalan dulu.' },
};
/** Ditolak baik-baik: memakai rekaman lama. */
const TOLAK_TAMU: Record<Teman, string> = { Rizky: '{rizky}Ya udah, nggak apa-apa. Lain kali, ya, Rel.', Nabila: 'Besok lagi. Kelerengnya nggak ke mana-mana.', Dafa: '{dafa}Yah! Padahal aku udah pakai sandal yang bagus.', Rangga: '{rangga}Ya udah. Santai.' };
export const kataTamu = (t: Teman, k: keyof KataTamu) => ber(suaraTokoh(t)!, TAMU[t][k]), kataTolakTamu = (t: Teman) => TOLAK_TAMU[t];
/** Farel sudah di dalam selama ini (detik) sebelum ada yang datang, lama ketukan kedua, sampai pamit, dan sampai sudah jauh. */
export const TUNGGU_TAMU = 12, KETUK_LAGI = 12, PAMIT = 25, SUDAH_JAUH = 14;
/** Hari ini ada teman yang datang: kira-kira tiga hari dari lima, paling banyak sekali. Dua hari pertama belum. */
export const hariTamu = (s: GameState) => s.day > 2 && !s.hariIni.includes('tamu') && giliran(`tamu ${s.day}`) < 0.6;
export const jamTamu = (jam: number) => jam >= 6.5 && jamAjak(jam + 0.3);
/** Ambang jalur cerita: lebih halus daripada `condong`. */
const JALUR = 10;
/** Siapa yang datang: menurut jalannya Farel, dan yang lebih akrab lebih sering. */
export function pilihTamu(s: GameState, bisa: (t: Teman) => boolean): Teman | null {
  const ada = TEMAN.filter((t) => kenal(s, t) && (t !== 'Rangga' || ranggaDikenal(s)) && bisa(t)), pihak: Teman[] = s.timbangan >= JALUR ? ['Rizky', 'Nabila'] : s.timbangan <= -JALUR ? ['Dafa', 'Rangga'] : [...TEMAN], calon = ada.filter((t) => pihak.includes(t));
  if (!calon.length) return null; const bobot = (t: Teman) => 1 + Math.min(6, s.akrab[t] ?? 0) * 0.5; let u = giliran(`siapa tamu ${s.day}`) * calon.reduce((a, t) => a + bobot(t), 0); return calon.find((t) => (u -= bobot(t)) <= 0) ?? calon[0];
}

// ---------- pekerjaan kecil dari balik pintu ----------
export const KERJA_PINTU = ['radio', 'fahri', 'bekal', 'dongeng'] as const;
export type KerjaPintu = (typeof KERJA_PINTU)[number];
export const PUNYA: Record<KerjaPintu, { no: number; siapa: string }> = { radio: { no: 20, siapa: 'Sarmi' }, fahri: { no: 9, siapa: 'Hasan' }, bekal: { no: 20, siapa: 'Lilis' }, dongeng: { no: 11, siapa: 'Warsinah' } };
/** Jam pekerjaan ini boleh ditawarkan. */
const JAM: Record<KerjaPintu, [number, number]> = { radio: [7, 18.5], fahri: [13, 16.6], bekal: [6, 16.6], dongeng: [9, 15.4] };
const tanda = (k: KerjaPintu) => `pintu.${k}`;
export const sudahBeres = (s: GameState, k: KerjaPintu) => s.pilih[tanda(k)] === 'beres';
export const bereskan = (s: GameState, k: KerjaPintu) => { s.pilih[tanda(k)] = 'beres'; };
/** Belum pernah selesai, dan jamnya cocok. Mulai hari 3, supaya tidak bertumpuk dengan hari-hari perkenalan. */
export const bolehTawar = (s: GameState, k: KerjaPintu) => s.day > 2 && !sudahBeres(s, k) && s.hour >= JAM[k][0] && s.hour < JAM[k][1];
const W = (nama: string, t: string) => ber(suaraAsli(nama), t);
export const KATA_PINTU = {
  radio: { minta: W('Sarmi', 'Radio Mbah mati, Nak. Padahal semalam masih nyanyi.'), farel: 'Coba aku lihat, Mbah.', pukul: W('Sarmi', 'Jangan dipukul! Itu lebih tua dari bapakmu.'), beres: W('Sarmi', 'Oalah, baterainya kebalik. Mbah pasangnya sambil merem.') },
  fahri: { minta: W('Hasan', 'Fahri belum datang ngaji, Le. Biasanya ngumpet di belakang pos ronda.'), farel: 'Fahri, dicari Ustaz Hasan.', fahri: W('Fahri', 'Sst! Jangan keras-keras, Bang. Aku lagi jadi semak.'), pulang: W('Fahri', 'Iya, iya. Bilangin, aku tadi nyasar, ya.'), beres: W('Hasan', 'Fahri sudah pulang. Katanya nyasar. Makasih, ya, Le.') },
  bekal: { minta: W('Lilis', 'Bekal Pak Teguh ketinggalan. Antar ke sawah, ya, Nak. Mumpung hangat.'), farel: 'Pak Teguh, ini bekalnya!', beres: W('Teguh', 'Wah, masih hangat. Bapak kira hari ini disuruh puasa.') },
  dongeng: { minta: W('Warsinah', 'Ibu mau mendongeng, tapi tidak ada yang dengar. Ajak dua anak, ya.'), farel: 'Ada dongeng di rumah Bu Warsinah. Ikut, yuk!', mau: ['Mau, Bang! Ceritanya serem, nggak?', 'Ikut! Tapi aku duduk di tengah.'].map((t) => ber('anak', t)), cerita: ['Dulu ada kancil yang pinjam sandal Pak Tani.', 'Sampai sekarang belum dikembalikan. Makanya Pak Tani marah terus.'].map((t) => W('Warsinah', t)), tanya: 'Terus sandal kirinya ke mana?', tutup: W('Warsinah', 'Nah, itu dongeng besok.') },
};
export const NANTI_PINTU = 'Oke. Nanti aku ke sini lagi.';
/** Kalimat anak yang diajak ke dongeng, tanpa mengulang. */
export const kataMauDengar = (s: GameState) => pilihKalimat(s, 'mau dengar dongeng', KATA_PINTU.dongeng.mau);

/** Rumah yang seharusnya punya obrolan khas, untuk pemeriksaan. */
export const RUMAH_KHAS = HUNIAN.filter((h) => typeof h.no === 'number' && h.no > 0 && !h.kosong && h.no !== 15).map((h) => ({ no: h.no as number, siapa: h.isi.filter((o) => o.nama in KHAS && !teman(o.nama)).map((o) => o.nama) }));
export const SEMUA_KETUK_LANJUT = (): string[] => [...Object.entries(KHAS).map(([n, t]) => W(n, t)), ...TEMAN.flatMap((t) => [...(['panggil', 'buka', 'pergi'] as const).map((k) => kataTamu(t, k)), kataTolakTamu(t)]), ...Object.values(KATA_PINTU).flatMap((q) => Object.values(q).flat()), NANTI_PINTU];
pasangCerita(adaKhas);
