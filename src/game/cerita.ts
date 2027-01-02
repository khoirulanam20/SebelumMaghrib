import type { Bab, Langkah, Misi } from './misi';
import { PLACES } from '../world/layout';
import { BUKU_JATUH, DAFA, KEPING, terimaBuku } from './kepingAturan';
import type { GameState } from './state';
import { ANAK, IBU } from './sepiAturan';
import { KETUK_TEJO, DALAM, DEPAN_TEJO, TERAS, dt } from './tejoAturan';
import { MOGOK } from './pelarianAturan';
import { BUBAR_BOLA, LETAK, WARUNG_BUKA, KUNCI_SEMBUNYI, acakSembunyi, sembunyi } from './tokoh';
import { TUGAS_MANCING, bagianMancing } from './mancingAturan';
import { DEKAT_MEJA_MBAH, TEBARAN, kurangJagung, pernahJagung, sarapanBeres, terimaJagung, tertebar } from './mengajar';

// Naskah cerita utama. Kalimat yang direkam ditulis persis seperti di docs/DIALOG-DAFTAR.md: rekamannya dicari menurut teksnya (tools/dialog.mjs).
// Nama misi, langkah, dan opsi tersimpan di kaleng pemain: jangan diganti.
export const BAB: Record<string, Bab> = {
  liburan: { nomor: 'Liburan sekolah, 2003', judul: 'Turun dari Bus', adegan: 'pembuka' },
};

export type HasilYanto = 'baik' | 'malu'; export type HasilPakRt = 'tolak' | 'terima' | 'bongkar';
/** Cara Farel menagih Mas Yanto dan Pak RT; null = belum. */
export const hasilYanto = (s: GameState) => (s.pilih['utangYanto.pangkalan'] ?? null) as HasilYanto | null, hasilPakRt = (s: GameState) => (s.pilih['utangPakRt.sst'] ?? null) as HasilPakRt | null;
/** Suasana Natal mengikuti misinya, bukan tanggal: dari pagi hari Mas Yanto sampai malam hari Pak RT. */
export const suasanaNatal = (s: GameState) => 'utangYanto' in s.misi || ('utangYanto' in s.tamat && (s.tamat.utangPakRt ?? Infinity) >= s.day);
/** Sampai uangnya dibayar, Mas Yanto tidak menarik ojek. */
export const ojekLibur = (s: GameState) => 'utangYanto' in s.misi && s.misi.utangYanto !== 'setor';
/** Bukunya sedang dibawa Farel untuk menagih. */
export const bukuDibawa = (s: GameState) => ('utangYanto' in s.misi && s.misi.utangYanto !== 'pagiGudang' && s.misi.utangYanto !== 'rakKosong') || ('utangPakRt' in s.misi && s.misi.utangPakRt !== 'namaKedua') || ('utangBuTejo' in s.misi && s.misi.utangBuTejo !== 'bukuTerakhir');
/** Mbah sedang di gudang, jadi warungnya ditutup papan. */
export const mbahDiGudang = (s: GameState) => ['pagiGudang', 'keGudang', 'betulkan', 'punyaKamu'].includes(s.misi.utangYanto);
/** Gudangnya terkunci. Di hari Mas Yanto kabur Mbah membukanya dua kali: pagi waktu sepedanya mau dijual, dan waktu sepedanya diberikan. */
export const gudangTerkunci = (s: GameState) => !('utangYanto' in s.tamat) && (!('utangYanto' in s.misi) || ['rakKosong', 'dadah', 'kalah'].includes(s.misi.utangYanto));
const KEPING_SORE: [number, string] = [17, 'Besok aja, udah mau Magrib.'], TUTUP: [number, string] = [16.5, 'Warungnya sebentar lagi tutup.'], YANTO_PULANG: [number, string] = [17, 'Mas Yanto sudah nggak kelihatan.'], BALAI_TUTUP: [number, string] = [16, 'Balai desanya sebentar lagi tutup.'];
/** Arah larinya Mas Yanto dari pos ronda. Ia dicari sendiri di sekitar situ, dan titiknya hanya muncul kalau Farel sudah pergi jauh. */
const ARAH_LARI: Langkah['samar'] = { di: { x: -40, z: -9 }, r: 45 };
/** Mas Yanto di sebelah kiri motornya: mengambilnya di pos ronda, memutarnya di depan pangkalan, lalu memundurkannya ke tempat mangkal.  Tempat memutarnya di luar aspal, jadi tidak menunggu kendaraan. */
const SINGGAH = (() => { const M = LETAK.mangkal, kiri = (q: { x: number; z: number; yaw: number }, maju = 0) => ({ di: { x: q.x + Math.cos(q.yaw) * 0.6 + Math.sin(q.yaw) * maju, z: q.z - Math.sin(q.yaw) * 0.6 + Math.cos(q.yaw) * maju }, yaw: q.yaw }); return [{ ...kiri(MOGOK), lama: 1.2 }, { ...kiri(M, 1.5), lama: 1.2 }, { ...kiri(M), lama: 1.35, mundur: true }]; })();
const BAPAK_PANGKALAN: Langkah['warga'] = { 'Bapak 1': { look: 'bapak', di: LETAK.bapakPangkalan[0] }, 'Bapak 2': { look: 'edi', di: LETAK.bapakPangkalan[1] } };
const WARGA_BALAI: Langkah['warga'] = { 'Warga Balai 1': { look: 'hadi', di: LETAK.wargaBalai[0] }, 'Warga Balai 2': { look: 'ibuPasar', di: LETAK.wargaBalai[1] }, 'Warga Balai 3': { look: 'kosim', di: LETAK.wargaBalai[2] }, 'Ibu Lewat': { look: 'ibuKota', di: IBU.rumah }, 'Anak SD 1': { look: 'kiper', di: ANAK.dekat[0] }, 'Anak SD 2': { look: 'anakRental', di: ANAK.dekat[1] } };
const DI_BALAI: Langkah['letak'] = { 'Pak RT': LETAK.balai, ...LETAK.pagarBalai };
/** Paginya Mbah baru membuka warung. */
const susulMbah = (s: GameState) => (s.hour < WARUNG_BUKA ? 'Susul Mbah ke warung. Ia sedang siap-siap buka jam 07.00' : 'Ambil bukunya. Temui Mbah di warung');
/** Sepanjang hari ini Rangga tidak kelihatan. */
const TANPA_RANGGA: Langkah['letak'] = { Rangga: null }, DI_MEJA: Langkah['ingat'] = { Mbah: [['Mbah', 'Nanti aja di rumah, Le. Sambil makan.']] };
const BU_TEJO = (di: typeof TERAS): Langkah['warga'] => ({ 'Bu Tejo': { look: 'buTejo', di } }), KESOREAN: [number, string] = [17, 'Sebentar lagi magrib.'];
export type HasilMarkas = 'ambil' | 'bayar' | 'tolak';
/** Segenggam permen dari toples sedang dibawa ke markas: belum boleh dimakan. */
export const PERMEN_TOPLES = 6, permenTitipan = (s: GameState) => s.misi.markas === 'setor' && ['ambil', 'bayar'].includes(hasilMarkas(s) ?? '');
/** Yang dilakukan Farel terhadap permen di warung Mbah; null = belum memilih. */
export const hasilMarkas = (s: GameState) => (s.pilih['markas.tantangan'] === 'tolak' ? 'tolak' : s.pilih['markas.permen'] ?? null) as HasilMarkas | null;
const jujurDiWarung = (s: GameState) => s.pilih['pagiMbah.jaga'] === 'kembalikan';
const keMarkas = () => PLACES.markas;

export const MISI: Record<string, Misi> = {
  turunBus: {
    judul: 'Turun dari Bus', kabar: { dari: 'Mas Yanto' }, bab: 'liburan', hari: 1, buka: () => true, gambar: 'garam',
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
    judul: 'Anak Kota', kabar: { dari: 'Pak RT' }, bab: 'liburan', hari: 1, buka: (s) => 'turunBus' in s.tamat, gambar: 'bola',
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
    judul: 'Pagi di Rumah Mbah', kabar: { dari: 'Mbah' }, bab: 'liburan', hari: 2, buka: (s) => 'anakKota' in s.tamat, gambar: 'sapu',
    catatan: (s) => (jujurDiWarung(s) ? 'Jaga warung. Ada ibu-ibu uangnya kelebihan, terus kubalikin. Kata Mbah, orang jujur tidurnya nyenyak.' : 'Jaga warung. Lima ratusnya masih di sakuku. Mbah bilang mungkin dia yang salah hitung.'),
    langkah: {
      bangun: { tugas: () => 'Keluar ke halaman', di: () => 'Mbah', letak: { Mbah: LETAK.halaman }, tiba: { r: Infinity, adegan: 'bangunPagi', kata: [] } },
      sarapan: { tugas: () => 'Sarapan dulu di meja makan', di: () => DEKAT_MEJA_MBAH, letak: { Mbah: LETAK.halaman }, masuk: (s) => { s.perut = Math.min(s.perut, 0.35); }, selesai: sarapanBeres, ingat: { Mbah: [['Mbah', 'Sarapan dulu, Le. Perut kosong itu gampang marah.']] } },
      sapu: { tugas: () => 'Sapu halaman depan', di: () => PLACES.sapu, letak: { Mbah: LETAK.teras }, kegiatan: { nama: 'sapu', label: 'Ambil sapu lidi', r: 2.4 } },
      jagung: { tugas: () => 'Minta jagung ke Mbah', di: () => 'Mbah', letak: { Mbah: LETAK.halaman }, tiba: { r: 4, tunggu: 'Mbah', adegan: (s) => (pernahJagung(s) ? 'jagungLagi' : 'kasihJagung'), kata: [], efek: terimaJagung } },
      ayam: { tugas: (s) => `Kasih makan ayam di seberang gang${tertebar(s) && tertebar(s) < TEBARAN ? ` (${TEBARAN - tertebar(s)} genggam lagi)` : ''}`, di: () => PLACES.ayam, letak: { Mbah: LETAK.halaman }, kegiatan: { nama: 'ayam', r: 5.5 }, mundur: { kalau: kurangJagung, ke: 'jagung' } },
      keWarung: { sampai: [16.5, 'Warungnya sebentar lagi tutup.'], tugas: () => 'Ikut Mbah ke warung', di: () => PLACES.warung, perlu: 'Mbah', letak: { Mbah: LETAK.warung }, pandu: { siapa: 'Mbah', dari: LETAK.halaman, ke: LETAK.depanWarung,
        kata: [[0.8, 'Mbah', 'Ayo, ikut Mbah ke warung.'], [1.4, 'Farel', 'Mbah jualannya udah lama?'], [0.4, 'Mbah', 'Dari sebelum kamu lahir, Le.'], [0.9, 'Farel', 'Rame nggak, Mbah?'], [0.4, 'Mbah', 'Warungnya kecil, Le. Tapi yang datang tetangga semua.'], [0.5, 'Mbah', 'Ada yang bayar sekarang, ada yang bayar nanti. Namanya juga tetangga.']] }, tiba: { r: 9, adegan: 'bukuWarung', kata: [] } },
      jaga: { tugas: () => 'Jaga warung', di: () => PLACES.warung, letak: { Mbah: null }, kegiatan: { nama: 'jaga', r: Infinity } },
      upah: {
        tugas: () => 'Lapor ke Mbah', di: () => 'Mbah', letak: { Mbah: LETAK.warung },
        tiba: { r: 7, hadiah: 1000, rincian: (s) => (jujurDiWarung(s) ? undefined : '+Rp1.500: upah Rp1.000, uang lebih Rp500'), adegan: (s) => (jujurDiWarung(s) ? 'laporJujur' : 'laporSimpan'), kata: [] },
      },
    },
  },
  kepingHilang: {
    judul: 'Keping Gambar yang Hilang', kabar: { dari: 'Dafa' }, bab: 'liburan', hari: 2, buka: (s) => 'pagiMbah' in s.tamat, gambar: 'kelereng',
    catatan: (s) => (s.pilih['kepingHilang.keLapangan'] === 'simpan' ? 'Buku keping gambar Dafa ketemu. Yang emas kusimpan. Dia nyarinya lama banget, aku diam aja.' : 'Nyari keping gambar Dafa sampai ngejar ayam. Bukunya ketemu, lengkap. Aku dikasih buku sendiri!'),
    langkah: {
      panik: { sampai: KEPING_SORE, tugas: () => 'Dafa lari-lari ke warung. Samperin', di: () => PLACES.warung, perlu: 'Dafa', letak: { Dafa: DAFA.datang }, tiba: { r: 14, adegan: 'dafaPanik', kata: [] } },
      satu: { sampai: KEPING_SORE, tugas: () => 'Cari keping gambar di pinggir gang', di: () => KEPING.satu.di, perlu: 'Dafa', letak: { Dafa: DAFA.satu }, kegiatan: { nama: 'cariKeping', r: 18 } },
      selokan: { sampai: KEPING_SORE, tugas: () => 'Cari di tepi selokan', di: () => KEPING.selokan.di, perlu: 'Dafa', letak: { Dafa: DAFA.selokan }, kegiatan: { nama: 'cariKeping', r: 18 } },
      keAyam: { sampai: KEPING_SORE, tugas: () => 'Ikuti Dafa menyusuri gang', di: () => DAFA.ayam, perlu: 'Dafa', letak: { Dafa: DAFA.ayam },
        pandu: { siapa: 'Dafa', dari: DAFA.selokan, ke: DAFA.ayam, kata: [[0.8, 'Dafa', 'Harusnya masih ada lagi.'], [0.5, 'Farel', 'Kamu punya berapa, sih?'], [0.4, 'Dafa', 'Banyak. Kukumpulin dari kelas satu.']] }, tiba: { r: 8, gumam: true, kata: [['Dafa', 'Lho, itu yang dipatuk ayam!']] } },
      ayam: { sampai: KEPING_SORE, tugas: () => 'Kejar ayam yang membawa keping gambar', di: () => KEPING.ayam.di, perlu: 'Dafa', letak: { Dafa: DAFA.ayam }, kegiatan: { nama: 'cariKeping', r: 12 } },
      keLapangan: {
        sampai: KEPING_SORE, tugas: () => 'Ikuti Dafa ke lapangan', di: () => BUKU_JATUH, perlu: 'Dafa', letak: { Dafa: DAFA.lapangan },
        pandu: { siapa: 'Dafa', dari: DAFA.ayam, ke: DAFA.lapangan, kata: [[0.8, 'Dafa', 'Tadi aku sempat main di lapangan.'], [0.5, 'Farel', 'Berarti bukunya di sana.']] },
        tiba: { r: 9, adegan: 'bukuKeping', kata: [], pilih: { tanya: ['Farel', 'Wah... yang emas.'], opsi: { kembalikan: { teks: 'Kembalikan semuanya', bobot: 3, efek: (s) => terimaBuku(s, true) }, simpan: { teks: 'Simpan yang emas', bobot: -3, efek: (s) => terimaBuku(s, false) } } } },
      },
      keWarung: { sampai: KEPING_SORE, tugas: () => 'Balik ke warung bareng Dafa', di: () => DAFA.teras, perlu: 'Dafa', letak: { Dafa: DAFA.teras }, pandu: { siapa: 'Dafa', dari: DAFA.dariBuku, ke: DAFA.teras, kata: [[1, 'Dafa', 'Sini, aku ajarin cara ngadunya.']] }, tiba: { r: 7, gumam: true, kata: [['Dafa', 'Pakai punyaku dulu. Kalah juga nggak apa-apa.']] } },
      adu: { sampai: KEPING_SORE, tugas: () => 'Adu keping gambar di depan warung', di: () => DAFA.teras, perlu: 'Dafa', letak: { Dafa: DAFA.teras }, kegiatan: { nama: 'ajarKeping', r: 2 } },
    },
  },
  temanPertama: {
    judul: 'Teman Pertama', kabar: { dari: 'Mbah', saat: 'sarapan', kata: 'Di kali ada anak seumuranmu, Le. Suka mancing sendirian. Sana, samperin.' }, bab: 'liburan', hari: 3, buka: (s) => 'kepingHilang' in s.tamat, gambar: 'kelereng',
    catatan: 'Dapat ikan, dapat teman. Namanya Rizky sama Nabila. Mereka punya benteng, dan ada huruf R di tiangnya. Rizky kira itu buat dia.',
    langkah: {
      rizky: { sampai: [17, 'Rizky sudah pulang.'], tugas: () => 'Ada anak mancing di kali. Samperin', di: () => 'Rizky', letak: { Rizky: LETAK.mancing, Nabila: LETAK.susunKelereng }, tiba: { r: 5, adegan: 'rizkyDiKali', kata: [] } },
      pancing: { sampai: [17.4, 'Rizky sudah pulang.'], tugas: (s) => TUGAS_MANCING[bagianMancing(s)], di: () => PLACES.mancing, letak: { Rizky: LETAK.mancing, Nabila: LETAK.susunKelereng }, kegiatan: { nama: 'pancing', r: 3 } },
      dapat: { tugas: () => 'Mancing bareng Rizky', di: () => 'Rizky', letak: { Rizky: LETAK.dermaga, Nabila: LETAK.susunKelereng }, tiba: { r: Infinity, adegan: 'dapatIkan', kata: [] } },
      benteng: {
        sampai: [17.4, 'Rizky dan Nabila sudah pulang.'], tugas: () => 'Ikuti Rizky', di: () => PLACES.benteng, letak: { Rizky: LETAK.benteng.Rizky, Nabila: LETAK.susunKelereng },
        pandu: { siapa: 'Rizky', dari: LETAK.dermaga, ke: LETAK.benteng.Rizky, kata: [[4, 'Rizky', 'Tempatnya rahasia. Eh, nggak rahasia-rahasia banget, sih.'], [0.6, 'Farel', 'Siapa aja yang tahu?'], [0.4, 'Rizky', 'Aku sama Nabila. Sekarang kamu.']] },
        tiba: { r: 5, adegan: 'benteng', kata: [] },
      },
      kelereng: { sampai: [17.4, 'Rizky dan Nabila sudah pulang.'], tugas: () => 'Main kelereng di depan benteng', di: () => PLACES.kelereng, letak: { Rizky: LETAK.benteng.Rizky, Nabila: LETAK.susunKelereng }, kegiatan: { nama: 'kelereng', r: 2.6 } },
      sore: { tugas: () => 'Ngobrol sama Rizky', di: () => 'Rizky', letak: LETAK.benteng, tiba: { r: Infinity, adegan: (s) => (s.pilih['temanPertama.kelereng'] === 'menang' ? 'soreMenang' : 'soreKalah'), kata: [] } },
    },
  },
  markas: {
    judul: 'Markas Kebun Bambu', kabar: { dari: 'Rangga' }, bab: 'liburan', hari: 4, buka: (s) => 'temanPertama' in s.tamat, gambar: 'permen',
    catatan: (s) => ({
      ambil: 'Aku anak markas sekarang. Permennya manis. Tapi tiap lihat toples Mbah, perutku nggak enak.',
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
      permen: { sampai: [17, 'Warungnya sudah tutup.'], tugas: () => 'Ke warung Mbah. Permennya di toples', di: () => PLACES.warung, letak: { Mbah: LETAK.rak, ...LETAK.markas }, kegiatan: { nama: 'permen', r: 2.6 } },
      setor: {
        sampai: [17.6, 'Rangga sudah pulang.'],
        tugas: (s) => (hasilMarkas(s) === 'tolak' ? 'Balik ke markas dengan tangan kosong' : 'Bawa permennya ke markas'), di: keMarkas, letak: LETAK.markas,
        tiba: { r: 6, adegan: (s) => ({ ambil: 'setorAmbil', bayar: 'setorBayar', tolak: 'setorTolak' })[hasilMarkas(s) ?? 'tolak'], kata: [] },
      },
    },
  },
  utangYanto: {
    judul: 'Buku Utang Mbah: Mas Yanto', kabar: { dari: 'Catatan Mbah', saat: 'catatan', kata: 'Mbah di gudang belakang rumah. Habis sarapan ke sini, ya.' }, bab: 'liburan', hari: 5, buka: (s) => 'markas' in s.tamat, gambar: 'sepeda',
    catatan: 'Sepeda Bapak sekarang punyaku. Mbah bilang Bapak jatuh di selokan tiga kali. Aku baru sekali. Kayaknya.',
    langkah: {
      pagiGudang: { sampai: TUTUP, tugas: () => 'Cari Mbah di gudang belakang rumah', di: () => PLACES.gudang, letak: { Mbah: LETAK.dalamGudang, 'Mas Yanto': LETAK.mangkal }, tiba: { r: 6, adegan: 'sepedaDijual', kata: [] } },
      rakKosong: { sampai: TUTUP, tugas: () => 'Temui Mbah di warung', di: () => PLACES.warung, perlu: 'Mbah', letak: { Mbah: LETAK.warung, 'Mas Yanto': LETAK.mangkal }, tiba: { r: 7, adegan: 'rakKosong', tunggu: 'Mbah', kata: [] } },
      dadah: { sampai: YANTO_PULANG, tugas: () => 'Cari Mas Yanto di pangkalan ojek', di: () => 'Mas Yanto', letak: { 'Mas Yanto': LETAK.mangkal }, tiba: { r: 3.8, adegan: 'dadah', kata: [] } },
      kalah: { sampai: TUTUP, tugas: () => 'Balik ke Mbah di warung', di: () => PLACES.warung, perlu: 'Mbah', letak: { Mbah: LETAK.warung, 'Mas Yanto': null }, tiba: { r: 7, adegan: 'kalahMotor', kata: [] } },
      keGudang: {
        sampai: TUTUP, tugas: () => 'Ikuti Mbah', di: () => PLACES.gudang, letak: { Mbah: LETAK.depanGudang, 'Mas Yanto': null },
        pandu: { siapa: 'Mbah', dari: LETAK.depanWarung, ke: LETAK.depanGudang, kata: [[1.2, 'Farel', 'Mau ke mana, Mbah?'], [0.5, 'Mbah', 'Ke gudang. Ada yang udah lama nunggu dipakai.']] }, tiba: { r: 6, adegan: 'sepedaBapak', kata: [] },
      },
      betulkan: { sampai: TUTUP, tugas: () => 'Betulkan sepedanya bareng Mbah', di: () => PLACES.gudang, letak: { Mbah: LETAK.depanGudang, 'Mas Yanto': null }, kegiatan: { nama: 'betulkan', r: 5 } },
      punyaKamu: { tugas: () => 'Betulkan sepedanya bareng Mbah', di: () => PLACES.gudang, letak: { Mbah: LETAK.depanGudang, Rizky: LETAK.rizkyLatihan, 'Mas Yanto': null }, tiba: { r: Infinity, adegan: 'punyaKamu', kata: [] } },
      belajar: { sampai: YANTO_PULANG, tugas: () => 'Belajar naik sepeda di depan rumah', di: () => PLACES.belajar, letak: { Rizky: LETAK.rizkyBelajar, 'Mas Yanto': null }, kegiatan: { nama: 'belajar', r: 9 } },
      // ditutup di tengah kejaran = mulai lagi dari gang ini
      kejar: { sampai: YANTO_PULANG, tugas: () => 'Kejar Mas Yanto!', di: () => PLACES.belajar, letak: { Rizky: LETAK.rizkyBelajar, 'Mas Yanto': null, 'Pak RT': null }, kegiatan: { nama: 'kejar', r: 18 } },
      lagiTidur: { masuk: acakSembunyi, tugas: () => 'Kejar Mas Yanto!', di: () => PLACES.pakRt, letak: { 'Mas Yanto': LETAK.yantoPos, 'Pak RT': null }, tiba: { r: Infinity, adegan: 'lagiTidur', kata: [] } },
      jemuran: { sampai: YANTO_PULANG, tugas: () => 'Cari Mas Yanto di dekat gang kecil', di: () => PLACES.jemuran, samar: ARAH_LARI, letak: { 'Mas Yanto': LETAK.yantoJemuran, 'Pak RT': null }, kegiatan: { nama: 'jemuran', r: 26 } },
      ketahuan: { tugas: () => 'Cari Mas Yanto di dekat gang kecil', di: () => PLACES.jemuran, samar: ARAH_LARI, letak: { 'Mas Yanto': LETAK.yantoJemuran, 'Pak RT': null }, tiba: { r: Infinity, adegan: (s) => (sembunyi(s) === 'sprei' ? 'cumaJemuran' : 'cumaKucing'), kata: [] } },
      pangkalan: {
        sampai: YANTO_PULANG, tugas: () => 'Ikuti Mas Yanto ke pangkalan', di: () => LETAK.pangkalan['Mas Yanto'], letak: LETAK.pangkalan, warga: BAPAK_PANGKALAN,
        pandu: { siapa: 'Mas Yanto', dari: LETAK.yantoKeluar, ke: LETAK.pangkalan['Mas Yanto'], bahu: 3, singgah: SINGGAH, kata: [[2, 'Mas Yanto', 'Aku tuh mau bayar dari kemarin. Cuma kakiku jalan sendiri.']] },
        tiba: { r: 6, adegan: 'empatRibu', kata: [], pilih: { tanya: ['Farel', 'Tagihnya gimana, ya?'], opsi: { baik: { teks: 'Tagih baik-baik', bobot: 3 }, malu: { teks: 'Baca keras-keras', bobot: -5 } } } },
      },
      setor: { masuk: (s) => void delete s.pilih[KUNCI_SEMBUNYI], sampai: TUTUP, tugas: () => 'Setor uangnya ke Mbah', di: () => PLACES.warung, perlu: 'Mbah', letak: { Mbah: LETAK.warung }, tiba: { r: 7, adegan: (s) => (hasilYanto(s) === 'malu' ? 'setorYantoMalu' : 'setorYanto'), kata: [] } },
    },
  },
  utangPakRt: {
    // yang simpanannya sudah lewat hari 6 tetap mendapat satu malam di antara keduanya
    judul: 'Buku Utang Mbah: Pak RT', kabar: { dari: 'Mbah', saat: 'bangun', kata: 'Mbah duluan. Nanti ambil bukunya di warung, ya.' }, bab: 'liburan', hari: 6, buka: (s) => s.tamat.utangYanto < s.day, gambar: 'buku',
    catatan: 'Pak RT ternyata juga punya utang. Kata Rangga orang utang biar malu. Aku nggak yakin.',
    langkah: {
      namaKedua: { sampai: TUTUP, tugas: susulMbah, di: () => PLACES.warung, perlu: 'Mbah', letak: { Rangga: LETAK.tiangWarung }, tiba: { r: 7, adegan: 'namaKedua', tunggu: 'Mbah', kata: [] } },
      keBalai: {
        sampai: BALAI_TUTUP, jam: 8.5, tugas: () => 'Ke balai desa bareng Rangga', di: () => PLACES.balai, letak: DI_BALAI, warga: WARGA_BALAI,
        pandu: { siapa: 'Rangga', dari: LETAK.tiangWarung, ke: LETAK.pagarBalai.Rangga, kata: [[0.8, 'Rangga', 'Hari ini siapa lagi? Bacain, dong.'], [0.5, 'Farel', 'Nggak boleh. Kata Mbah jangan bikin orang malu.'], [0.5, 'Rangga', 'Yang utang ya biar malu. Biar kapok.']],
          // kemarin ia sendiri yang membuat Mas Yanto malu
          kataLain: (s) => (hasilYanto(s) === 'malu' ? [[0.8, 'Rangga', 'Hari ini siapa lagi? Bacain, dong.'], [0.5, 'Farel', 'Nggak boleh. Kemarin aja Mas Yanto jadi malu.'], [0.5, 'Rangga', 'Yang utang ya biar malu. Biar kapok.']] : null) },
        tiba: { r: 9, adegan: 'adaUrusan', kata: [] },
      },
      cariSepi: { sampai: BALAI_TUTUP, tugas: () => 'Tagih Pak RT waktu nggak ada orang', di: () => PLACES.balai, letak: DI_BALAI, warga: WARGA_BALAI, kegiatan: { nama: 'cariSepi', r: 26 } },
      sst: {
        tugas: () => 'Bicara dengan Pak RT', di: () => PLACES.sampingBalai, letak: { ...DI_BALAI, 'Pak RT': LETAK.sampingBalai }, warga: WARGA_BALAI,
        tiba: { r: Infinity, adegan: 'sst', kata: [], pilih: { tanya: ['Farel', 'Uangnya diapain, ya?'], opsi: { tolak: { teks: 'Tolak uangnya', bobot: 5 }, terima: { teks: 'Terima uangnya', bobot: -3, hadiah: 2000 }, bongkar: { teks: 'Bongkar di depan warga', bobot: -5 } } } },
      },
      lapor: { sampai: TUTUP, tugas: () => 'Lapor ke Mbah di warung', di: () => PLACES.warung, perlu: 'Mbah', letak: { Mbah: LETAK.warung }, tiba: { r: 7, adegan: (s) => ({ tolak: 'laporCicil', terima: 'laporPergi', bongkar: 'laporLunas' })[hasilPakRt(s) ?? 'tolak'], kata: [] } },
    },
  },
  // Namanya baru disebut Mbah di adegan pertama, dan ibunya siapa baru ketahuan dari sandal di undakan: judul dan tugasnya tidak boleh mendahului.
  utangBuTejo: {
    judul: 'Buku Utang Mbah: Nama Terakhir', kabar: { dari: 'Mbah', saat: 'bangun', kata: 'Mbah duluan. Nanti ambil bukunya di warung, ya.' }, bab: 'liburan', hari: 7, buka: (s) => s.tamat.utangPakRt < s.day, gambar: 'buku',
    catatan: 'Sandal beda warna itu punya Rangga. Berarti Bu Tejo ibunya. Dan dia minta aku nggak cerita.',
    langkah: {
      bukuTerakhir: { sampai: TUTUP, tugas: susulMbah, di: () => PLACES.warung, perlu: 'Mbah', letak: TANPA_RANGGA, tiba: { r: 7, adegan: 'namaTerakhir', tunggu: 'Mbah', kata: [] } },
      rumahBuTejo: { sampai: KESOREAN, tugas: () => 'Pergi ke rumah Bu Tejo di gang tembus', di: () => DEPAN_TEJO, letak: TANPA_RANGGA, ingat: DI_MEJA, tiba: { r: 2.4, adegan: 'ketukPintu', kata: [], efek: (s) => { if (!s.hariIni.includes(KETUK_TEJO)) s.hariIni.push(KETUK_TEJO); } } },
      // ditinggal sampai besok: paginya sudah dijemur lagi
      jemuran: { sampai: [18, 'Sudah terlalu gelap.'], tugas: () => 'Selamatkan jemurannya', di: () => dt(1, 8), letak: TANPA_RANGGA, warga: BU_TEJO(DALAM), ingat: DI_MEJA, kegiatan: { nama: 'pungutJemuran', r: 15 }, mundur: { /* bukan hari yang sama dengan ketukannya: jam saja tidak cukup, karena yang datang subuh akan mengetuk terus */ kalau: (s) => s.hour < 7 && !s.hariIni.includes(KETUK_TEJO), ke: 'rumahBuTejo' } },
      limaBelasRibu: {
        tugas: () => 'Bicara dengan Bu Tejo', di: () => DEPAN_TEJO, letak: TANPA_RANGGA, warga: BU_TEJO(DALAM),
        tiba: { r: Infinity, adegan: (s) => (s.pilih['utangBuTejo.jemuran'] === 'dibantu' ? 'limaBelasRibuDibantu' : 'limaBelasRibu'), kata: [], pilih: { tanya: ['Farel', 'Aku bilang apa, ya?'], opsi: { kelonggaran: { teks: 'Minta kelonggaran ke Mbah', bobot: 7 }, lunas: { teks: 'Tulis sudah lunas' }, tagih: { teks: 'Harus dibayar sekarang', bobot: -5 } } } },
      },
      tungguMalam: { tugas: () => 'Main dulu sampai jam 18.00, atau tunggu Mbah di bangku teras rumah', di: () => null, letak: TANPA_RANGGA, warga: BU_TEJO(TERAS), ingat: { ...DI_MEJA, Dafa: [['Dafa', 'Nggak tahu. Bantuin ibunya, kali.']] }, selesai: (s) => s.hour >= 18 },
      // diserahkan sambil makan malam, lihat adeganMakan
      bukuDitutup: { jam: 18, sampai: [21, 'Mbah sudah mau tidur.'], tugas: () => 'Makan malam bareng Mbah di dalam rumah, sekalian kasih bukunya', di: () => PLACES.rumah, letak: TANPA_RANGGA, ingat: DI_MEJA },
    },
  },
};
