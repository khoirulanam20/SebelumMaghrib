import type { Bab, Kata, Misi } from './misi';
import { PLACES } from '../world/layout';
import type { GameState } from './state';
import { BUBAR_BOLA, LETAK } from './tokoh';

// Naskah cerita utama. Kalimat yang direkam ditulis persis seperti di docs/DIALOG-DAFTAR.md: rekamannya dicari menurut teksnya (tools/dialog.mjs).
// Nama misi, langkah, dan opsi tersimpan di kaleng pemain: jangan diganti.
export const BAB: Record<string, Bab> = {
  liburan: { nomor: 'Liburan sekolah, 2003', judul: 'Turun dari Bus', adegan: 'pembuka' },
};

export type HasilMarkas = 'ambil' | 'bayar' | 'tolak';
/** Yang dilakukan Farel terhadap permen di warung Mbah; null = belum memilih. */
export const hasilMarkas = (s: GameState) => (s.pilih['markas.tantangan'] === 'tolak' ? 'tolak' : s.pilih['markas.permen'] ?? null) as HasilMarkas | null;
const jujurDiWarung = (s: GameState) => s.pilih['pagiMbah.jaga'] === 'kembalikan';
const TOLAK: Kata[] = [
  ['Farel', 'Nggak. Itu warung Mbahku.'], ['Dafa', 'Cieee, cucu kesayangan Mbah!'], ['Rangga', 'Hm. Baru kamu yang berani nolak.'], ['Rangga', 'Ya udah, kamu tamu. Tapi tamu nggak boleh megang radio.'],
];
const keMarkas = () => PLACES.markas;

export const MISI: Record<string, Misi> = {
  turunBus: {
    judul: 'Turun dari Bus', bab: 'liburan', hari: 1, buka: () => true, gambar: 'garam',
    catatan: 'Baterai habis, dikejar ayam, tapi garamnya sampai. Rumah Mbah jauh dari mana-mana.',
    langkah: {
      ojek: { tugas: () => 'Temui tukang ojek di depan pasar', di: () => 'Mas Yanto', letak: { Mbah: LETAK.halaman, 'Pak RT': LETAK.balai, 'Mas Yanto': LETAK.ojekPasar }, tiba: { r: 3.8, adegan: 'mangkal', kata: [] } },
      dibonceng: { tugas: () => 'Naik ojek ke rumah Mbah', di: () => PLACES.rumah, letak: { Mbah: LETAK.halaman, 'Pak RT': LETAK.balai, 'Mas Yanto': null }, kegiatan: { nama: 'ojek', r: Infinity } },
      sampai: {
        tugas: () => 'Temui Mbah di depan rumah', di: () => 'Mbah', letak: { Mbah: LETAK.halaman, 'Pak RT': LETAK.balai },
        tiba: { r: Infinity, adegan: 'bertemuMbah', kata: [], efek: (s) => { s.garam = true; } },
      },
      nyasar: { tugas: () => 'Antar garam ke Pak RT di balai desa', di: () => 'Pak RT', letak: { Mbah: LETAK.halaman, 'Pak RT': LETAK.balai }, tiba: { r: 62, gumam: true, kata: [['Farel', 'Garam. Pak RT. Garam. Pak RT. Oke... ini belok mana, ya?']] } },
      ayam: { tugas: () => 'Antar garam ke Pak RT di balai desa', di: () => 'Pak RT', letak: { 'Pak RT': LETAK.balai }, kegiatan: { nama: 'dikejar', r: 46 } },
      antarGaram: { tugas: () => 'Antar garam ke Pak RT di balai desa', di: () => 'Pak RT', letak: { 'Pak RT': LETAK.balai }, tiba: { r: 5, adegan: 'garam', hadiah: 1000, kata: [], efek: (s) => { s.garam = false; } } },
    },
  },
  anakKota: {
    judul: 'Anak Kota', bab: 'liburan', hari: 1, buka: (s) => 'turunBus' in s.tamat, gambar: 'bola',
    catatan: 'Sandalku terbang di depan semua orang. Yang nolongin namanya Rangga. Sandalnya beda warna, kiri biru kanan kuning. Belum sempat kutanya.',
    langkah: {
      keLapangan: { sampai: [BUBAR_BOLA, 'Lapangannya sudah sepi.'], tugas: () => 'Ikuti anak yang membawa bola', di: () => PLACES.lapangan, letak: LETAK.mainBola, pandu: { siapa: 'Dafa', dari: LETAK.ambilBola, ke: LETAK.bawaBola, bola: true, kata: [[1.4, 'Dafa', 'Lho, kamu ngikutin aku, ya?'], [0.5, 'Farel', 'Kata Pak RT, ada yang main bola.'], [0.5, 'Dafa', 'Ada. Tapi kalau mau ikut, tanya Rangga dulu.']] }, tiba: { r: 9, adegan: 'bolehIkut', kata: [] } },
      tendang: { tugas: () => 'Lari dan tendang bolanya', di: () => PLACES.bola, letak: LETAK.mainBola, kegiatan: { nama: 'tendang', r: Infinity } },
      dibela: { tugas: () => 'Kenalan sama Rangga', di: () => PLACES.lapangan, letak: LETAK.mainBola, tiba: { r: Infinity, adegan: 'sandalTerbang', kata: [] } },
      latihan: { tugas: (s) => ({ oper: 'Oper bolanya ke Rangga', tembak: 'Tendang bolanya ke gawang', rayakan: 'Gol!' })[s.pilih['anakKota.latihan']] ?? 'Bawa bolanya ke Rangga', di: () => PLACES.latihan, letak: { ...LETAK.mainBola, Rangga: LETAK.ajakMain }, kegiatan: { nama: 'latihan', r: 24 } },
      tanding: { tugas: (s) => `Main bola 2 lawan 2. Skor ${(s.pilih['anakKota.skor'] ?? '0-0').replace('-', ' - ')}`, di: () => PLACES.tanding, letak: { ...LETAK.mainBola, ...LETAK.nonton }, kegiatan: { nama: 'tanding', r: 29 } },
    },
  },
  pagiMbah: {
    judul: 'Pagi di Rumah Mbah', bab: 'liburan', hari: 2, buka: (s) => 'anakKota' in s.tamat, gambar: 'sapu',
    catatan: (s) => (jujurDiWarung(s) ? 'Jaga warung. Ada ibu-ibu uangnya kelebihan, terus kubalikin. Kata Mbah, orang jujur tidurnya nyenyak.' : 'Jaga warung. Lima ratusnya masih di sakuku. Mbah bilang mungkin dia yang salah hitung.'),
    langkah: {
      bangun: { tugas: () => 'Keluar ke halaman', di: () => 'Mbah', letak: { Mbah: LETAK.halaman }, tiba: { r: Infinity, adegan: 'bangunPagi', kata: [] } },
      sapu: { tugas: () => 'Sapu halaman depan', di: () => PLACES.sapu, letak: { Mbah: LETAK.halaman }, kegiatan: { nama: 'sapu', label: 'Ambil sapu lidi', r: 2.4 } },
      ayam: { tugas: () => 'Kasih makan ayam di seberang gang', di: () => PLACES.ayam, letak: { Mbah: LETAK.halaman }, kegiatan: { nama: 'ayam', label: 'Tebar jagung', r: 3.4 } },
      keWarung: { sampai: [16.5, 'Warungnya sebentar lagi tutup.'], tugas: () => 'Ikut Mbah ke warung', di: () => PLACES.warung, perlu: 'Mbah', letak: { Mbah: LETAK.warung }, pandu: { siapa: 'Mbah', dari: LETAK.halaman, ke: LETAK.depanWarung,
        kata: [[0.8, 'Mbah', 'Ayo, ikut Mbah ke warung.'], [1.4, 'Farel', 'Mbah jualannya udah lama?'], [0.4, 'Mbah', 'Dari sebelum kamu lahir, Le.'], [0.9, 'Farel', 'Rame nggak, Mbah?'], [0.4, 'Mbah', 'Warungnya kecil, Le. Tapi yang datang tetangga semua.'], [0.5, 'Mbah', 'Ada yang bayar sekarang, ada yang bayar nanti. Namanya juga tetangga.']] }, tiba: { r: 9, adegan: 'bukuWarung', kata: [] } },
      jaga: { tugas: () => 'Jaga warung', di: () => PLACES.warung, letak: { Mbah: null }, kegiatan: { nama: 'jaga', r: Infinity } },
      upah: {
        tugas: () => 'Lapor ke Mbah', di: () => 'Mbah', letak: { Mbah: LETAK.warung },
        tiba: { r: 7, hadiah: 1000, adegan: (s) => (jujurDiWarung(s) ? 'laporJujur' : 'laporSimpan'), kata: [] },
      },
    },
  },
  temanPertama: {
    judul: 'Teman Pertama', bab: 'liburan', hari: 3, buka: (s) => 'pagiMbah' in s.tamat, gambar: 'kelereng',
    catatan: 'Dapat ikan, dapat teman. Namanya Rizky sama Nabila. Mereka punya benteng, dan ada huruf R di tiangnya. Rizky kira itu buat dia.',
    langkah: {
      rizky: { sampai: [17, 'Rizky sudah pulang.'], tugas: () => 'Ada anak mancing di kali. Samperin', di: () => 'Rizky', letak: { Rizky: LETAK.mancing }, bicara: { Rizky: { kata: [['Rizky', 'Kamu yang sandalnya terbang, kan? Aku Rizky.'], ['Rizky', 'Kalau umpannya goyang, jangan langsung ditarik. Tunggu dulu.']] } } },
      pancing: { sampai: [17.4, 'Rizky sudah pulang.'], tugas: () => 'Mancing bareng Rizky', di: () => PLACES.mancing, letak: { Rizky: LETAK.mancing }, kegiatan: { nama: 'pancing', label: 'Lempar kail', r: 3 } },
      dapat: { tugas: () => 'Mancing bareng Rizky', di: () => 'Rizky', letak: { Rizky: LETAK.mancing }, tiba: { r: Infinity, kata: [['Farel', 'Dapat! Rizky, aku dapat ikan!'], ['Rizky', 'Tuh, kan! Kamu bisa!'], ['', 'Rizky menggulung pancingnya. Katanya ada tempat yang harus kamu lihat, dekat beringin di balai desa.']] } },
      benteng: { sampai: [17.4, 'Rizky dan Nabila sudah pulang.'], tugas: () => 'Susul Rizky ke pohon beringin', di: () => PLACES.benteng, letak: LETAK.benteng, tiba: { r: 4.2, adegan: 'benteng', kata: [] } },
      kelereng: { sampai: [17.4, 'Rizky dan Nabila sudah pulang.'], tugas: () => 'Main kelereng di depan benteng', di: () => PLACES.kelereng, letak: LETAK.benteng, kegiatan: { nama: 'kelereng', label: 'Main kelereng', r: 2.6 } },
      sore: { tugas: () => 'Ngobrol sama Rizky', di: () => 'Rizky', letak: LETAK.benteng, tiba: { r: Infinity, kata: [['Rizky', 'Kemarin aku mau belain. Tapi mulutku nggak mau kebuka.'], ['Farel', 'Nggak apa-apa, Riz. Aku juga pasti takut.']] } },
    },
  },
  markas: {
    judul: 'Markas Pos Ronda', bab: 'liburan', hari: 4, buka: (s) => 'temanPertama' in s.tamat, gambar: 'permen',
    catatan: (s) => ({
      ambil: 'Aku anak pos ronda sekarang. Permennya manis. Tapi tiap lihat toples Mbah, perutku nggak enak.',
      bayar: 'Mereka kira aku berani nyuri. Padahal kubayar. Kenapa aku malah malu bilang yang sebenarnya?',
      tolak: 'Aku nolak. Diejek cucu kesayangan. Tapi Rangga ngelihatin aku lama banget, kayak kaget.',
    })[hasilMarkas(s) ?? 'tolak'],
    langkah: {
      dipanggil: { sampai: [17, 'Rangga sudah pulang.'], tugas: () => 'Ada yang manggil di depan rumah', di: () => 'Rangga', letak: { Rangga: LETAK.depanRumah, Dafa: LETAK.markas.Dafa }, tiba: { r: 7, adegan: 'dipanggil', kata: [] } },
      tantangan: {
        sampai: [17.6, 'Rangga sudah pulang.'],
        tugas: () => 'Ikuti Rangga', di: keMarkas, letak: LETAK.markas,
        pandu: { siapa: 'Rangga', dari: LETAK.depanRumah, ke: LETAK.markas.Rangga, kata: [[0.6, 'Rangga', 'Ikut aku. Ada yang mau kutunjukin.'], [0.5, 'Farel', 'Jauh, nggak?'], [0.35, 'Rangga', 'Nggak. Kenapa, takut nyasar?'], [5, 'Rangga', 'Kalau Mbahmu nanya, bilang aja main.']] },
        tiba: {
          r: 6, adegan: 'tantangan', kata: [],
          pilih: { tanya: ['Farel', 'Ambil permen? Dari warung Mbah?'], opsi: { terima: { teks: 'Mengangguk pelan' }, tolak: { teks: 'Nggak mau', bobot: 8, ke: 'tamat' } } },
        },
      },
      permen: { sampai: [17, 'Warungnya sudah tutup.'], tugas: () => 'Ke warung Mbah. Permennya di toples', di: () => PLACES.warung, letak: { Mbah: LETAK.rak, ...LETAK.markas }, kegiatan: { nama: 'permen', label: 'Dekati toples permen', r: 2.6 } },
      setor: {
        sampai: [17.6, 'Rangga sudah pulang.'],
        tugas: (s) => (hasilMarkas(s) === 'tolak' ? 'Balik ke markas dengan tangan kosong' : 'Bawa permennya ke markas'), di: keMarkas, letak: LETAK.markas,
        tiba: { r: 2.6, kata: (s) => (hasilMarkas(s) === 'tolak' ? TOLAK : [...(hasilMarkas(s) === 'bayar' ? [['Farel', 'Nih. Aku... aku ambil dari warung.']] as Kata[] : []), ['Dafa', 'Wah, permen susu! Bagi dua, bagi dua!'], ['Rangga', 'Mantap! Mulai sekarang, kamu anak pos ronda.']]) },
      },
    },
  },
};
