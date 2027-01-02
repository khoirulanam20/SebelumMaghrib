import { MISI, awalCerita, belumBeres, kabarPagi, langkah, maju, menungguHari, mulai, opsiTerbuka, putuskan, segarkan, tandaTahu, tugasKini, usai } from '../game/misi';
import type { Game } from '../game/game';
import type { HasilBuTejo } from '../game/bukuTejo';
import { disembunyikan, tutupBuku } from '../game/bukuTejo';
import type { HasilPakRt, HasilYanto } from '../game/cerita';
import { JAM as WAKTU, akhiriHari } from '../game/hari';
import { TEBARAN } from '../game/mengajar';
import type { GameState } from '../game/state';
import { TEMUAN, tandai, tempatTemuan } from '../game/sampingan';
import { AMBANG_JALUR, JALUR } from '../game/jalurAturan';
import { geser } from '../game/timbangan';
import { LETAK } from '../game/tokoh';
import { PLACES, type P2 } from '../world/layout';

// Tombol J: lompat ke misi mana saja. Tombol N: langsung ke pagi hari berikutnya. Hanya di mode pengembangan.
type Permen = 'ambil' | 'bayar' | 'tolak';
/** Hasil misi yang dilewati, seolah sudah dimainkan. */
interface Hasil { permen?: Permen; uang?: 'kembalikan' | 'simpan'; kelereng?: 'menang' | 'kalah'; keping?: 'kembalikan' | 'simpan'; yanto?: HasilYanto; rt?: HasilPakRt; tejo?: HasilBuTejo; malam?: 'ngaku' | 'diam' }
/** Hari terakhir yang sudah punya cerita. */
const TERAKHIR = Math.max(...Object.values(MISI).map((m) => (m.bab && m.hari) || 0));
const BOBOT: Record<Permen, number> = { ambil: -8, bayar: -4, tolak: 8 };
/** Kejadian malam bukan bagian dari misi: diputar di tempat Farel sekarang. */
const MALAM = { telat: 'Pulang telat', toplesAmbil: 'Mbah bertanya, permen diambil', toplesBayar: 'Mbah bertanya, permen dibayar', dijemput: 'Dijemput Mas Yanto' } as const;

/** Nama tiap bagian misi di daftar. Yang tidak ada di sini memakai tulisan tugasnya. */
const NAMA: Record<string, string> = {
  'turunBus.ojek': 'Turun dari bus', 'turunBus.dibonceng': 'Dibonceng Mas Yanto', 'turunBus.sampai': 'Bertemu Mbah', 'turunBus.nyasar': 'Mengantar garam', 'turunBus.ayam': 'Dikejar ayam', 'turunBus.antarGaram': 'Garam sampai ke Pak RT',
  'anakKota.keLapangan': 'Ikuti Dafa ke lapangan', 'anakKota.tendang': 'Menendang bola', 'anakKota.dibela': 'Sandal terbang', 'anakKota.latihan': 'Latihan bola bersama Rangga', 'anakKota.tanding': 'Main 2 lawan 2',
  'pagiMbah.bangun': 'Bangun pagi', 'pagiMbah.sarapan': 'Sarapan pertama', 'pagiMbah.sapu': 'Menyapu halaman', 'pagiMbah.jagung': 'Mbah memberi jagung', 'pagiMbah.ayam': 'Memberi makan ayam', 'pagiMbah.keWarung': 'Ikut Mbah ke warung', 'pagiMbah.jaga': 'Jaga warung',
  'kepingHilang.panik': 'Dafa kehilangan buku keping gambar', 'kepingHilang.satu': 'Keping di pinggir gang', 'kepingHilang.selokan': 'Keping di tepi selokan', 'kepingHilang.keAyam': 'Ikuti Dafa menyusuri gang', 'kepingHilang.ayam': 'Mengejar ayam', 'kepingHilang.keLapangan': 'Ikuti Dafa ke lapangan, bukunya ketemu',
  'temanPertama.rizky': 'Bertemu Rizky di kali', 'temanPertama.pancing': 'Mancing', 'temanPertama.dapat': 'Dapat ikan', 'temanPertama.benteng': 'Ikuti Rizky ke benteng', 'temanPertama.kelereng': 'Main kelereng',
  'markas.dipanggil': 'Dipanggil Rangga', 'markas.tantangan': 'Ikuti Rangga ke markas', 'markas.permen': 'Permen di warung Mbah',
  'utangYanto.pagiGudang': 'Sepeda Bapak mau dijual', 'utangYanto.rakKosong': 'Mbah menyerahkan buku utang', 'utangYanto.dadah': 'Mas Yanto kabur', 'utangYanto.kalah': 'Lapor ke Mbah, kalah sama motor', 'utangYanto.keGudang': 'Ikuti Mbah ke gudang', 'utangYanto.betulkan': 'Membetulkan sepeda', 'utangYanto.punyaKamu': 'Sepedanya jadi milik Farel', 'utangYanto.belajar': 'Belajar naik sepeda',
  'utangYanto.kejar': 'Kejar-kejaran', 'utangYanto.lagiTidur': 'Mas Yanto meninggalkan motornya', 'utangYanto.jemuran': 'Mencari di jemuran', 'utangYanto.ketahuan': 'Ketahuan di balik jemuran', 'utangYanto.pangkalan': 'Ikuti Mas Yanto ke pangkalan',
  'utangPakRt.namaKedua': 'Nama kedua di buku utang', 'utangPakRt.keBalai': 'Ke balai bareng Rangga', 'utangPakRt.cariSepi': 'Menunggu Pak RT sendirian', 'utangPakRt.sst': 'Pak RT menyodorkan uang',
  'mancingRizky.jalan': 'Ikut Rizky dari rumahnya', 'mancingRizky.jalanDua': 'Ikut Rizky dari depan rumah Mbah', 'mancingRizky.mancing': 'Mencari riak besar', 'mancingRizky.pulang': 'Membawa ikannya ke Mbah', 'barangHilang.cari': 'Mencari kacamata', 'jagaMarkas.jalan': 'Ke markas, Dafa menunggu', 'jagaMarkas.jaga': 'Ada yang mengendap-endap', 'jagaMarkas.lewat': 'Anak kecil mau lewat',
  'utangBuTejo.bukuTerakhir': 'Nama terakhir di buku utang', 'utangBuTejo.rumahBuTejo': 'Mengetuk pintu di gang tembus', 'utangBuTejo.jemuran': 'Menyelamatkan jemuran', 'utangBuTejo.limaBelasRibu': 'Lima belas ribu, lalu sandal',
};
/** Bagian yang ceritanya berbeda menurut hasil sebelumnya: satu baris untuk tiap hasil. */
const CABANG: Record<string, [string, Hasil][]> = {
  'pagiMbah.upah': [['Lapor ke Mbah, uang dikembalikan', { uang: 'kembalikan' }], ['Lapor ke Mbah, uang disimpan', { uang: 'simpan' }]],
  'kepingHilang.keWarung': [['Balik ke warung, bukunya dikembalikan utuh', { keping: 'kembalikan' }], ['Balik ke warung, yang emas disimpan', { keping: 'simpan' }]],
  'kepingHilang.adu': [['Adu pertama di depan warung', { keping: 'kembalikan' }]],
  'temanPertama.sore': [['Sore, sesudah menang', { kelereng: 'menang' }], ['Sore, sesudah kalah', { kelereng: 'kalah' }]],
  'markas.setor': [['Kembali ke markas, permen diambil', { permen: 'ambil' }], ['Kembali ke markas, permen dibayar', { permen: 'bayar' }], ['Kembali ke markas tanpa permen', { permen: 'tolak' }]],
  'utangYanto.setor': [['Setor ke Mbah, ditagih baik-baik', { yanto: 'baik' }], ['Setor ke Mbah, dibaca keras-keras', { yanto: 'malu' }]],
  'utangPakRt.lapor': [['Lapor ke Mbah, uangnya ditolak', { rt: 'tolak' }], ['Lapor ke Mbah, uangnya diterima', { rt: 'terima' }], ['Lapor ke Mbah, dibongkar di depan warga', { rt: 'bongkar' }]],
  'utangBuTejo.tungguMalam': [['Menunggu malam, minta kelonggaran', { rt: 'tolak', tejo: 'kelonggaran' }], ['Menunggu malam, ditulis lunas', { rt: 'tolak', tejo: 'lunas' }], ['Menunggu malam, ditagih', { rt: 'tolak', tejo: 'tagih' }]],
  'utangBuTejo.bukuDitutup': (['kelonggaran', 'lunas', 'tagih'] as const).flatMap((tejo): [string, Hasil][] => (['tolak', 'terima'] as const).map((rt): [string, Hasil] => [`Makan malam: ${{ kelonggaran: 'kelonggaran', lunas: 'ditulis lunas', tagih: 'ditagih' }[tejo]}${rt === 'terima' ? ', uang Pak RT masih disimpan' : ''}`, { rt, tejo }])),
};
/** Tempat mulai yang bukan di dekat tujuannya. */
const MULAI: Record<string, P2> = { 'turunBus.ojek': PLACES.halteKota, 'turunBus.dibonceng': LETAK.ojekPasar, 'turunBus.nyasar': PLACES.rumah, 'turunBus.ayam': PLACES.rumah };
const JAM: Record<string, number> = { anakKota: 10, kepingHilang: 11, temanPertama: 9, markas: 9, utangYanto: 7.5, utangPakRt: 9, utangBuTejo: 9 };

/** Selesaikan satu langkah misi seolah sudah dimainkan. */
function lewati(s: GameState, id: string, h: Hasil) {
  if (id === 'utangBuTejo') s.hour = Math.max(JAM[id], s.hour); // kalau masih subuh, jemurannya dianggap ditinggal semalam
  const l = langkah(s, id)!, o = l.tiba ?? Object.values(l.bicara ?? {})[0], uang = (n = 0) => void (s.money += n), permen = h.permen ?? 'tolak';
  if (o?.pilih) {
    const q = opsiTerbuka(s, o.pilih), [nama, x] = q.find(([n]) => n === (id === 'utangYanto' ? h.yanto : id === 'utangPakRt' ? h.rt : id === 'utangBuTejo' ? h.tejo : id === 'kepingHilang' ? h.keping : null)) || (permen === 'tolak' && q.find(([n]) => n === 'tolak')) || q[0];
    o.efek?.(s); uang((o.hadiah ?? 0) + (x.hadiah ?? 0)); putuskan(s, id, nama, x);
  } else if (l.kegiatan) {
    const n = l.kegiatan.nama, simpan = n === 'jaga' && h.uang === 'simpan'; geser(s, n === 'permen' ? BOBOT[permen] : simpan ? -2 : n === 'jaga' ? 2 : 0); if (simpan) uang(500);
    if (n === 'ayam') s.jagung = Math.max(0, s.jagung - TEBARAN); usai(s, id, n === 'jaga' ? h.uang ?? 'kembalikan' : n === 'permen' ? permen : n === 'kelereng' ? h.kelereng ?? 'menang' : undefined);
  } else if (s.misi[id] === 'bukuDitutup') { const d = disembunyikan(s); tutupBuku(s, d.suap || d.bohong ? h.malam ?? 'ngaku' : undefined); }
  else { o?.efek?.(s); uang(o?.hadiah); maju(s, id); }
  segarkan(s);
}
/** Selesaikan misi utama hari ini. Warungnya selalu jujur, dan `permen` = jawaban di markas. */
export function tamatkan(s: GameState, permen: Permen = 'tolak') {
  for (let i = 0; i < 60; i++) { const id = belumBeres(s)[0]; if (!id) return; lewati(s, id, { permen }); }
}
/** Cerita dari awal sampai tepat sebelum langkah ini dimainkan. */
export function sampaiKe(id: string, ke: string, h: Hasil = {}): GameState {
  const s = awalCerita();
  for (let i = 0; i < 200 && s.misi[id] !== ke; i++) {
    const kini = belumBeres(s)[0]; if (!kini) { akhiriHari(s); continue; }
    // masuk ke markas dulu: menolak di tantangan langsung menamatkan misinya
    if (id === 'markas' && kini === id && s.misi[id] === 'tantangan') { const [nama, x] = Object.entries(langkah(s, id)!.tiba!.pilih!.opsi).find(([n]) => n !== 'tolak')!; putuskan(s, id, nama, x); segarkan(s); } else lewati(s, kini, h);
  }
  if (s.misi[id] !== ke) throw Error(`${id}.${ke} tidak bisa dicapai`);
  if (id !== 'turunBus' || ke !== 'ojek') s.bab = MISI[id].bab ?? '';
  s.hour = ke === 'bukuDitutup' ? 18.5 : JAM[id] ?? s.hour; s.lacak = id; const k = kabarPagi(s); if (k) s.hariIni.push(tandaTahu(k)); return s; // tugasnya langsung terlihat
}
/** Side quest: ceritanya dimainkan sampai ia bisa ditemukan, dan misi hari itu sudah beres. `ke` kosong = belum ditemukan. */
export function sampaiSampingan(id: string, ke = '', h: Hasil & { siMbah?: 'lepas' | 'bawa' } = {}): GameState {
  if (id === 'jagaMarkas') h = { permen: 'ambil', ...h }; const s = awalCerita(), condong = () => { if (id in JALUR) s.timbangan = JALUR[id] * (AMBANG_JALUR + 15); return true; };
  for (let i = 0; i < 200 && condong() && !MISI[id].buka(s); i++) { const kini = belumBeres(s)[0]; kini ? lewati(s, kini, h) : akhiriHari(s); } tamatkan(s); segarkan(s);
  const m = Object.keys(s.misi)[0]; s.bab = (m && MISI[m].bab) || Object.keys(s.tamat).map((t) => MISI[t]?.bab).filter(Boolean).at(-1) || ''; s.hour = 9; if (!ke) return s;
  mulai(s, id); s.lacak = id; if (ke === 'mancing') tandai(s, 'joranTitip'); if (ke === 'pulang') s.pilih['mancingRizky.mancing'] = 'bawa'; if (s.misi[id] !== ke) maju(s, id, ke); return s;
}
/** Lompat ke side quest. Sebelum ditemukan, Farel berdiri agak jauh dari orangnya. */
export function lompatSampingan(g: Game, id: string, ke = '') {
  const s = sampaiSampingan(id, ke), t = TEMUAN.find((q) => q.id === id)!, q = tempatTemuan(s, t), l = ke ? MISI[id].langkah[ke] : null, { aku, ajar } = g.s;
  g.keMisi(MISI[id].judul, { ...s, aku, ajar }, l ? l.pandu?.dari ?? tugasKini(s, id).di : id === 'barangHilang' ? PLACES.rumah : { x: q.x + Math.sin(q.yaw + 0.9) * 9, z: q.z + Math.cos(q.yaw + 0.9) * 9 }, false);
}
/** Misi dari paling awal: pagi harinya, sebelum ada yang memberi kabar. Misi kedua di hari pertama mulai sesudah Farel dari rumah Pak RT. */
export function awalMisi(id: string): GameState {
  const s = sampaiKe(id, Object.keys(MISI[id].langkah)[0]); if (s.day > 1) { s.hour = WAKTU.bangun; s.hariIni = []; } return s;
}
/** Semua yang bisa dilompati dalam satu misi: tulisan, langkah, dan hasil sebelumnya. */
export const bagian = (id: string): [string, string, Hasil][] => Object.keys(MISI[id].langkah).flatMap((l): [string, string, Hasil][] => CABANG[`${id}.${l}`]?.map(([t, h]): [string, string, Hasil] => [t, l, h]) ?? [[NAMA[`${id}.${l}`] ?? MISI[id].langkah[l].tugas(awalCerita()), l, {}]]);

/** Lompat ke satu langkah. Cerita di kaleng ikut berpindah. */
export function lompatKe(g: Game, id: string, ke: string, h: Hasil = {}) {
  const baru = sampaiKe(id, ke, h), l = MISI[id].langkah[ke], { aku, ajar } = g.s;
  g.keMisi(MISI[id].judul, { ...baru, aku, ajar }, MULAI[`${id}.${ke}`] ?? l.pandu?.dari ?? tugasKini(baru, id).di, l.tiba?.adegan === 'bangunPagi');
}

/** Main satu misi utuh: bangun di kamar, dengar kabarnya, jalan ke tempatnya, sampai selesai. */
export function mainkan(g: Game, id: string) {
  const baru = awalMisi(id), { aku, ajar } = g.s, ke = Object.keys(MISI[id].langkah)[0];
  g.keMisi(MISI[id].judul, { ...baru, aku, ajar }, MULAI[`${id}.${ke}`] ?? PLACES.pakRt, baru.day > 1);
}

export function pasangLompat(g: Game) {
  const tidur = (permen?: Permen) => { tamatkan(g.s, permen); g.tidurDev(); };
  const batal = { text: 'Batal' };
  const misi = (run: (id: string) => void) => Object.entries(MISI).filter(([, m]) => m.bab).map(([id, m]) => ({ text: `Hari ${m.hari}: ${m.judul}`, run: () => run(id) }));
  const isi = (id: string) => g.hud.ask('Developer', `${MISI[id].judul}: mulai dari bagian mana? Cerita yang tersimpan ikut berpindah.`, [...bagian(id).map(([text, l, h]) => ({ text, run: () => lompatKe(g, id, l, h) })), { text: 'Kembali', run: () => pilihBagian() }]);
  const sampingan = () => g.hud.ask('Developer', 'Side quest yang mana? Cerita yang tersimpan ikut berpindah.', [...TEMUAN.flatMap((t) => [{ text: `${MISI[t.id].judul}: belum ditemukan`, run: () => lompatSampingan(g, t.id) }, ...Object.entries(MISI[t.id].langkah).map(([l, q]) => ({ text: `${MISI[t.id].judul}: ${NAMA[`${t.id}.${l}`] ?? q.tugas(g.s)}`, run: () => lompatSampingan(g, t.id, l) }))]), { text: 'Kembali', run: () => daftar() }]);
  const pilihBagian = () => g.hud.ask('Developer', 'Lompat ke bagian dari misi yang mana?', [...misi((id) => isi(id)), { text: 'Kembali', run: () => daftar() }]);
  const malam = () => g.hud.ask('Developer', 'Tonton kejadian malam yang mana? Ceritanya tidak berubah.', [...Object.entries(MALAM).map(([n, text]) => ({ text, run: () => g.malam(n as keyof typeof MALAM, () => {}) })), { text: 'Kembali', run: () => daftar() }]);
  const daftar = () => g.hud.ask('Developer', 'Main misi yang mana? Mulai dari paling awal sampai selesai. Cerita yang tersimpan ikut berpindah.', [
    ...misi((id) => mainkan(g, id)), { text: 'Lompat ke bagian tertentu', run: pilihBagian }, { text: 'Side quest', run: sampingan }, ...(g.ruang.aktif || !g.aman ? [] : [{ text: 'Kejadian malam', run: malam }]), batal]);
  addEventListener('keydown', (e) => {
    if (e.code === 'KeyJ' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && g.bolehLompat) return daftar();
    if (e.code !== 'KeyN' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || !g.hud.started || g.dijeda || g.cermin) return;
    if (!g.aman) return g.hud.toast('Selesaikan dulu yang sedang berjalan, baru lompat hari');
    const s = g.s, sisa = belumBeres(s).filter((id) => !menungguHari(s, id));
    if (!sisa.length) { if (s.day >= TERAKHIR) g.hud.toast(`Cerita baru ada sampai hari ${TERAKHIR}`, 4); return tidur(); }
    const markas = sisa.includes('markas') && !('markas.permen' in s.pilih);
    g.hud.ask('Developer', `Cerita hari ${s.day} belum selesai. Anggap selesai, lalu lompat ke besok?`, [
      ...(markas ? [{ text: 'Ya, permennya diambil', run: () => tidur('ambil') }, { text: 'Ya, permennya dibayar', run: () => tidur('bayar') }, { text: 'Ya, Farel menolak', run: () => tidur('tolak') }] : [{ text: 'Ya, lompat', run: () => tidur() }]),
      batal,
    ]);
  });
}
