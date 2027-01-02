import type { GameState } from './state';

// Semua orang di kampung dan di sekitar pasar: rumahnya, keluarganya, wataknya, dan tempat kerjanya. Data saja, tanpa Three.js.
// `nama` tersimpan di kaleng pemain (state.kenal): jangan diganti, dan jangan ada dua yang sama.
export const WATAK = ['pemarah', 'tenang', 'ramah', 'cerewet', 'pendiam', 'jahil', 'tegas', 'penakut'] as const;
/** Menentukan tingkahnya nanti; `ciri` hanya ciri khasnya. */
export type Watak = (typeof WATAK)[number];
/** Kedudukan di rumahnya. `sepuh` = orang tua salah satu dari suami istri di rumah itu, `ipar` = adik istri. */
export type Peran = 'bapak' | 'ibu' | 'anak' | 'cucu' | 'sepuh' | 'ipar';
export type Rahasia = 'buTejo' | 'tejo';
export interface Orang {
  nama: string; umur: number; kerja: string; ciri: string; watak: Watak; peran: Peran;
  /** Cara Farel memanggilnya. */ panggilan: string;
  /** Orang tua dari siapa; hanya untuk `sepuh`. */ orangTua?: 'bapak' | 'ibu';
  /** Namanya diketahui semua orang, jadi boleh ditulis sebelum berkenalan. */ umum?: boolean;
  /** Tidak boleh muncul di mana pun sebelum rahasianya terbuka. */ rahasia?: Rahasia; /** Tulisan namanya sebelum itu. */ samaran?: string;
}
export type NomorRumah = number | `K${number}`;
/** `letak` dibaca pemain, jadi tanpa nomor rumah dan tanpa nama orang yang belum tentu dikenalnya. */
export interface Hunian { no: NomorRumah; letak: string; kosong?: boolean; isi: Orang[] }

type Lain = Partial<Omit<Orang, 'panggilan'>> & { sapaan?: string; panggilan?: string };
const orang = (peran: Peran, sapaan: string, nama: string, umur: number, kerja: string, ciri: string, watak: Watak, { sapaan: lain, ...q }: Lain = {}): Orang => ({ nama, umur, kerja, ciri, watak, peran, panggilan: `${lain ?? sapaan} ${nama}`.trim(), ...q });
const bapak = (nama: string, umur: number, kerja: string, ciri: string, watak: Watak, q?: Lain) => orang('bapak', 'Pak', nama, umur, kerja, ciri, watak, q);
const ibu = (nama: string, umur: number, kerja: string, ciri: string, watak: Watak, q?: Lain) => orang('ibu', 'Bu', nama, umur, kerja, ciri, watak, q);
const anak = (nama: string, umur: number, ciri: string, watak: Watak, q?: Lain) => orang('anak', '', nama, umur, '', ciri, watak, q);
const RT = 'ibu rumah tangga', MAS = { sapaan: 'Mas' };

/** Data mentah, termasuk yang masih rahasia. Untuk ditampilkan ke pemain, pakai `penghuni` dan `cariWarga`. */
export const HUNIAN: Hunian[] = [
  // ---------- Gang Melati dan gang tembus ----------
  { no: 0, letak: 'Gang Melati, di bagian gang yang lurus', isi: [ibu('Mbah', 68, 'pemilik warung', 'hangat dan tegas', 'tegas', { panggilan: 'Mbah', umum: true }), orang('cucu', '', 'Farel', 10, '', 'berlibur', 'ramah', { umum: true })] },
  { no: 1, letak: 'Gang Melati, sebelah timur rumah Mbah', isi: [bapak('Harno', 50, 'kuli bangunan di kota, pulang dua minggu sekali', 'pendiam', 'pendiam'), ibu('Lastri', 46, 'penjahit', 'cerewet tetapi sabar', 'cerewet'), orang('sepuh', 'Mbah', 'Karso', 78, '', 'pelupa', 'ramah', { orangTua: 'ibu' }), anak('Gilang', 17, 'suka gitar', 'tenang', MAS)] },
  { no: 2, letak: 'Gang Melati, sebelah barat rumah Mbah', isi: [bapak('Paimin', 52, 'petani', 'suka bercanda', 'jahil'), ibu('Wartini', 47, 'penjual sayur keliling', 'tahu semua kabar', 'cerewet'), anak('Dimas', 15, 'malas bangun', 'tenang'), anak('Alya', 9, 'penyayang kucing', 'ramah')] },
  { no: 3, letak: 'Gang Melati, dua rumah di barat rumah Mbah', isi: [bapak('Slamet', 47, 'petani', 'rajin ronda', 'tegas'), ibu('Rumini', 43, 'petani', 'hemat', 'tenang'), anak('Tasya', 12, 'suka membaca komik', 'pendiam')] },
  { no: 4, letak: 'Gang Melati, seberang rumah Mbah agak ke barat', isi: [bapak('Wagiman', 54, 'sekretaris desa', 'rapi', 'tegas'), ibu('Sukesi', 50, RT, 'suka tanaman', 'tenang')] },
  { no: 5, letak: 'Gang Melati, seberang rumah Mbah agak ke timur', isi: [bapak('Bambang', 41, 'tukang kayu', 'teliti', 'tenang'), ibu('Endang', 38, 'pembuat kerupuk', 'periang', 'ramah'), anak('Salsa', 10, 'gampang tertawa', 'jahil'), anak('Arya', 5, 'suka bertanya', 'cerewet')] },
  { no: 6, letak: 'Gang Melati, dekat mulut gang dan warung', isi: [bapak('Joko', 36, 'guru SD', 'sabar', 'tenang'), ibu('Retno', 33, 'guru TK', 'ceria', 'ramah'), anak('Azka', 6, 'penasaran', 'cerewet')] },
  { no: 7, letak: 'seberang mulut Gang Melati, agak masuk', isi: [bapak('Gino', 55, 'tukang pijat', 'tenang', 'tenang'), ibu('Painem', 52, 'penjual jamu gendong', 'kuat berjalan', 'ramah'), anak('Bima', 13, 'cepat lapar', 'jahil')] },
  { no: 8, letak: 'Gang Melati, tengah gang, sisi dalam', isi: [bapak('Sutrisno', 44, 'sopir angkot 03', 'tidak sabaran', 'pemarah'), ibu('Yayuk', 40, RT, 'tukang mengatur', 'tegas'), anak('Putri', 14, 'pemalu', 'pendiam'), anak('Kevin', 8, 'tidak bisa diam', 'jahil')] },
  { no: 9, letak: 'Gang Melati, seberang musala', isi: [bapak('Hasan', 45, 'imam musala', 'lembut', 'tenang', { sapaan: 'Ustaz' }), ibu('Aminah', 42, 'guru mengaji', 'teliti', 'tegas'), anak('Zahra', 13, 'pintar', 'ramah'), anak('Fahri', 9, 'suka bolos mengaji', 'jahil')] },
  { no: 10, letak: 'Gang Melati, sisi dalam gang ke arah musala', isi: [bapak('Ujang', 39, 'penjual cilok', 'ramah', 'ramah', { sapaan: 'Mang' }), ibu('Euis', 36, 'penjual telur gulung', 'gesit', 'cerewet', { sapaan: 'Teh' }), anak('Keisha', 7, 'suka mencicipi dagangan', 'jahil')] },
  { no: 11, letak: 'Gang Melati, ujung barat, dekat jalan ke makam', isi: [bapak('Marto', 63, 'penjaga makam', 'tidak takut gelap', 'pendiam'), ibu('Warsinah', 60, RT, 'suka mendongeng', 'cerewet'), orang('cucu', '', 'Vino', 11, '', 'penakut', 'penakut')] },
  { no: 12, letak: 'Gang Melati, ujung barat, dekat balai desa', isi: [bapak('Suroso', 55, 'ketua RT', 'terpandang dan suka mengatur', 'tegas', { panggilan: 'Pak RT', umum: true }), ibu('Hartati', 51, 'ketua PKK', 'cepat membawa kabar', 'cerewet', { panggilan: 'Bu RT', umum: true }), anak('Wulan', 20, 'santai', 'ramah', { sapaan: 'Mbak', kerja: 'kuliah di kota, sedang libur' })] },
  { no: 13, letak: 'Gang Melati, seberang rumah Pak RT', isi: [bapak('Arif', 42, 'pembukuan KUD', 'teliti seperti Nabila', 'tenang'), ibu('Ratna', 37, 'kader posyandu', 'tegas', 'tegas'), anak('Nabila', 11, 'galak dan teliti', 'tegas'), anak('Caca', 4, 'suka meniru kakaknya', 'jahil')] },
  { no: 14, letak: 'gang tembus, sebelah utara', isi: [bapak('Mulyono', 50, 'pengepul botol dan barang bekas', 'jujur menimbang', 'ramah'), ibu('Tumini', 48, 'pengepul barang bekas', 'blak-blakan', 'tegas'), anak('Rendi', 16, 'suka membongkar radio', 'pendiam')] },
  // Rahasia: nama kedua orang tuanya tidak boleh terbaca pemain, dan di sini pun jangan ditulis alasannya
  { no: 15, letak: 'gang tembus, dekat jalan desa', isi: [bapak('Tejo', 40, 'merantau', 'jarang pulang', 'tenang', { rahasia: 'tejo' }), ibu('Bu Tejo', 38, 'buruh cuci', 'menjaga harga diri', 'pendiam', { panggilan: 'Bu Tejo', rahasia: 'buTejo', samaran: 'Ibu tukang cuci' }), anak('Rangga', 12, 'berani dan gampang meledak', 'pemarah')] },
  { no: 16, letak: 'gang tembus, sebelah rental gim', isi: [bapak('Hadi', 45, 'pemilik rental gim', 'perhitungan', 'tegas'), ibu('Yuni', 41, RT, 'sering menyuruh anaknya pulang', 'cerewet'), anak('Fajar', 20, 'santai', 'tenang', { ...MAS, kerja: 'penjaga rental gim' }), anak('Aldi', 12, 'jago main gim', 'jahil')] },
  // ---------- Gang Kebon ----------
  { no: 17, letak: 'Gang Kebon, rumah pertama dari Gang Melati', isi: [bapak('Tukiman', 49, 'petani', 'gampang kesal', 'pemarah'), ibu('Narti', 44, 'pembuat kue', 'ramah', 'ramah'), anak('Nanda', 10, 'suka bersepeda', 'jahil')] },
  { no: 18, letak: 'Gang Kebon, rumah kedua', isi: [bapak('Sugeng', 46, 'peternak ayam', 'keras kepala', 'pemarah'), ibu('Kasih', 43, 'penjual telur', 'pemaaf', 'tenang'), anak('Intan', 12, 'hafal nama semua ayamnya', 'ramah')] },
  { no: 19, letak: 'Gang Kebon, rumah ketiga, dekat belokan', isi: [bapak('Warno', 58, 'penjaga pintu air', 'suka menyendiri', 'pendiam'), ibu('Sumi', 55, 'petani', 'telaten', 'tenang'), anak('Galih', 18, 'pendiam', 'pendiam', { ...MAS, kerja: 'membantu di sawah' })] },
  { no: 20, letak: 'Gang Kebon, ujung utara', isi: [bapak('Teguh', 38, 'petani', 'sopan', 'tenang'), ibu('Lilis', 35, 'petani', 'pandai memasak', 'ramah'), orang('sepuh', 'Mbah', 'Sarmi', 62, '', 'suka menggoda', 'jahil', { orangTua: 'bapak' }), anak('Reza', 9, 'suka ikut-ikutan', 'ramah')] },
  { no: 21, letak: 'Gang Kebon, sisi dalam', kosong: true, isi: [] },
  { no: 22, letak: 'Gang Kebon, sebelah barat rumah kosong', isi: [bapak('Nurdin', 48, 'tukang batu', 'bersuara keras', 'pemarah'), ibu('Khotimah', 45, RT, 'tidur cepat', 'tenang'), anak('Yoga', 14, 'suka adu biji karet', 'jahil')] },
  { no: 23, letak: 'Gang Kebon, seberang rumah kosong agak ke barat', isi: [bapak('Rusdi', 43, 'penjual ikan di pasar', 'jenaka', 'jahil'), ibu('Marni', 39, 'pengolah ikan asin', 'tidak suka berutang', 'tegas'), anak('Adit', 11, 'bau ikan dan tidak peduli', 'tenang')] },
  { no: 24, letak: 'Gang Kebon, ujung barat, belakang musala', isi: [bapak('Kosim', 66, 'muazin dan pengurus musala', 'tepat waktu', 'tegas'), ibu('Romlah', 61, RT, 'sering membagi makanan', 'ramah')] },
  // ---------- jalan ke kali ----------
  { no: 25, letak: 'jalan ke kali, belakang puskesmas', isi: [bapak('Heru', 44, 'penjaga SD', 'suka bersiul', 'ramah'), ibu('Wati', 40, RT, 'suka mengobrol', 'cerewet'), anak('Dinda', 13, 'suka menyanyi', 'ramah'), anak('Syifa', 3, 'sering pilek', 'pendiam')] },
  { no: 26, letak: 'jalan ke kali, antara puskesmas dan KUD', isi: [bapak('Edi', 40, 'kepala gudang KUD', 'pelit bicara', 'pendiam'), ibu('Herlina', 36, 'bidan desa', 'tenang', 'tenang', { sapaan: 'Bu Bidan' }), anak('Cinta', 6, 'pura-pura jadi dokter', 'cerewet')] },
  { no: 27, letak: 'jalan ke kali, sisi utara', isi: [bapak('Tarno', 51, 'petani dan pemelihara kambing', 'penyabar', 'tenang'), ibu('Jumilah', 49, 'petani', 'takut kali meluap', 'penakut'), anak('Iqbal', 13, 'pelari cepat', 'ramah')] },
  { no: 28, letak: 'jalan ke kali, paling dekat ke kebun bambu', isi: [bapak('Rohmat', 56, 'perajin bambu', 'tidak suka terburu-buru', 'tenang'), ibu('Suparti', 53, 'penganyam tikar', 'tajam ingatannya', 'tegas'), anak('Eko', 22, 'suka pamer otot', 'jahil', { ...MAS, kerja: 'buruh angkut KUD' })] },
  // ---------- Dusun Kidul dan jalan lapangan ----------
  { no: 29, letak: 'Dusun Kidul, paling dekat jalan desa', isi: [bapak('Agus', 41, 'sopir truk sayur', 'galak', 'pemarah'), ibu('Nining', 37, 'penjual gorengan di rumah', 'latah', 'penakut'), anak('Mita', 16, 'suka mengadu', 'cerewet'), anak('Dafa', 11, 'banyak omong dan penakut', 'jahil')] },
  { no: 30, letak: 'Dusun Kidul, selatan TK', isi: [bapak('Supri', 43, 'petani', 'punya arit dan sepeda jengki', 'pendiam'), ibu('Rohani', 40, 'buruh tanam', 'lembut', 'tenang'), anak('Rizky', 10, 'lugu dan setia', 'ramah'), anak('Lala', 5, 'ekor kakaknya', 'penakut')] },
  { no: 31, letak: 'Dusun Kidul, rumah kedua di selatan TK', isi: [bapak('Karta', 65, 'penjual gulali', 'penyayang anak', 'ramah'), ibu('Minah', 62, 'pembuat gula-gula', 'suka mengomel', 'cerewet')] },
  { no: 32, letak: 'Dusun Kidul, sisi barat jalan melingkar', isi: [bapak('Widodo', 47, 'ketua kelompok tani', 'suka berpidato', 'cerewet'), ibu('Puji', 44, 'petani', 'tertib', 'tegas'), anak('Davin', 12, 'pantang menyerah', 'tegas'), anak('Tika', 9, 'suka menghitung', 'pendiam')] },
  { no: 33, letak: 'Dusun Kidul, sudut barat daya', isi: [bapak('Gunawan', 39, 'peternak bebek', 'ceroboh', 'ramah'), ibu('Ida', 35, 'penjual telur asin', 'gigih', 'tegas'), anak('Miko', 8, 'suka lumpur', 'jahil')] },
  { no: 34, letak: 'Dusun Kidul, sisi selatan bagian tengah', isi: [bapak('Samsul', 53, 'tukang listrik dan radio', 'serba bisa', 'ramah'), ibu('Hindun', 50, RT, 'takut petir', 'penakut'), anak('Anton', 21, 'percaya diri', 'jahil', { ...MAS, kerja: 'pemain bola kampung' })] },
  { no: 35, letak: 'selatan lapangan', isi: [bapak('Asep', 33, 'penjual es lilin', 'jahil', 'jahil', { sapaan: 'Kang' }), ibu('Imas', 30, 'pembuat es lilin', 'cekatan', 'tegas'), anak('Rara', 2, 'belum banyak bicara', 'pendiam')] },
  { no: 36, letak: 'Dusun Kidul, ujung timur, dekat jalan sawah', isi: [bapak('Yohanes', 45, 'guru SMP di kecamatan', 'bijak', 'tenang'), ibu('Maria', 42, 'penjahit', 'murah senyum', 'ramah'), anak('Angel', 10, 'suka menggambar', 'pendiam')] },
  { no: 37, letak: 'jalan lapangan, dekat warnet', isi: [bapak('Basuki', 40, 'pemilik warnet', 'suka barang baru', 'ramah'), ibu('Nuraini', 37, RT, 'khawatiran', 'penakut'), anak('Wahyu', 19, 'sering menguap', 'tenang', { ...MAS, kerja: 'penjaga warnet' }), anak('Zaki', 8, 'tidak takut bola', 'jahil')] },
  { no: 38, letak: 'jalan lapangan, belakang pos ronda', isi: [bapak('Wiryo', 57, 'petani', 'mudah dikelabui', 'tenang'), ibu('Saminah', 52, RT, 'percaya sekali pada anaknya', 'ramah'), anak('Yanto', 28, 'punya seribu alasan', 'jahil', { ...MAS, kerja: 'tukang ojek' }), anak('Ilham', 11, 'jago menendang', 'ramah')] },
  // ---------- kecamatan, urutannya sama dengan RUMAH_PASAR di world/layout.ts ----------
  { no: 'K1', letak: 'dekat pasar, sebelah barat, utara jalan, paling ujung', isi: [bapak('Parman', 56, 'penjual bakso', 'kebapakan', 'tenang', { sapaan: 'Pak De' }), ibu('Tutik', 53, 'pembuat bakso', 'cepat curiga', 'tegas', { sapaan: 'Bu De' })] },
  { no: 'K2', letak: 'dekat pasar, sebelah barat, utara jalan', isi: [ibu('Darmi', 50, 'pemilik warung nasi', 'dermawan', 'ramah'), bapak('Kasno', 54, 'mencuci piring di warung nasi', 'menurut saja', 'pendiam')] },
  { no: 'K3', letak: 'dekat pasar, sebelah barat, selatan jalan, paling ujung', isi: [bapak('Mamat', 60, 'pemilik toko sembako', 'dihormati', 'tenang', { sapaan: 'Haji' }), ibu('Maimunah', 56, 'memegang uang toko', 'teliti soal uang', 'tegas', { sapaan: 'Hajah' })] },
  { no: 'K4', letak: 'dekat pasar, sebelah barat, selatan jalan', isi: [bapak('Dadang', 42, 'penjual siomay', 'suka menawar', 'cerewet', { sapaan: 'Mang' }), ibu('Iis', 38, 'pembuat bumbu kacang', 'sabar', 'tenang', { sapaan: 'Teh' }), anak('Tio', 9, 'kolektor keping gambar', 'jahil')] },
  { no: 'K5', letak: 'dekat pasar, sebelah timur, utara jalan', isi: [ibu('Sundari', 52, 'penjual jamu dan obat', 'serba tahu', 'cerewet'), anak('Bagus', 26, 'periang', 'ramah', { ...MAS, kerja: 'penjual es krim' })] },
  { no: 'K6', letak: 'dekat pasar, sebelah timur, selatan jalan', isi: [bapak('Togar', 45, 'pemilik bengkel', 'blak-blakan', 'tegas', { sapaan: 'Bang' }), ibu('Rosma', 40, 'pencatat utang bengkel', 'tidak lupa satu angka pun', 'pemarah'), orang('ipar', 'Bang', 'Ruli', 29, 'penjaga ding dong', 'betah duduk lama', 'pendiam')] },
  { no: 'K7', letak: 'dekat pasar, paling timur, selatan jalan', isi: [bapak('Jaya', 34, 'penjual mainan', 'pandai membujuk', 'ramah', MAS), ibu('Yuli', 30, 'penjaga Konveksi Barokah', 'rapi', 'tenang', { sapaan: 'Mbak' })] },
  { no: 'K8', letak: 'dekat pasar, di barat pelataran', isi: [bapak('Sarip', 48, 'tukang becak', 'suka menyanyi', 'ramah'), ibu('Ijah', 45, 'penjual sayur', 'hafal harga semua lapak', 'cerewet')] },
];
const pria = bapak, wanita = ibu; // perannya di rumah tidak dipakai
/** Tinggal di dusun lain, pulang naik angkot 03. */
export const LUAR_PETA: Orang[] = [
  wanita('Tarsih', 44, 'penjual bumbu', 'tegas', 'tegas'), pria('Dulah', 50, 'penjual sembako di los', 'suka melawak', 'jahil'), wanita('Hamidah', 41, 'penjual pakaian', 'pandai menawar', 'cerewet'), wanita('Ginem', 67, 'penjual cabai dan tomat', 'tidak mau kalah', 'pemarah', { sapaan: 'Mbok' }),
  pria('Wasis', 49, 'penjual buah', 'murah hati', 'ramah'), pria('Kelik', 37, 'penjual tahu dan tempe', 'pemalu', 'pendiam', MAS), wanita('Lela', 35, '', 'pemilih', 'cerewet'), wanita('Anita', 32, '', 'terburu-buru', 'pemarah', { sapaan: 'Mbak' }), wanita('Sinta', 27, '', 'hemat', 'tenang', { sapaan: 'Mbak' }), pria('Irwan', 38, 'pegawai koperasi', 'sopan', 'tenang'), wanita('Vera', 34, '', 'ramah', 'ramah', { sapaan: 'Mbak' }),
];

// ---------- penjaga tempat dan pedagang ----------
/** `siapa` = nama di atas. `jam` = jam tugasnya, boleh lebih dari satu kali sehari. Tempat tanpa orang sedang libur. */
export interface Penjaga { tempat: string; di: 'kampung' | 'pasar'; siapa: string[]; jam: [number, number][]; /** Hanya satu orang tiap hari, selain yang pertama. */ bergiliran?: boolean; /** Jam berangkat, kalau jauh sebelum buka. */ berangkat?: number }
const jaga = (di: Penjaga['di'], tempat: string, siapa: string | string[], jam: [number, number][], q: Partial<Penjaga> = {}): Penjaga => ({ tempat, di, siapa: [siapa].flat(), jam, ...q });
const GEROBAK: [number, number][] = [[6.5, 17.75]], PASAR: [number, number][] = [[7, 16]];
export const PENJAGA: Penjaga[] = [
  jaga('kampung', 'Warung Mbah', 'Mbah', [[7, 17]]), jaga('kampung', 'Puskesmas', 'Herlina', [[8, 14]]), jaga('kampung', 'Puskesmas, pagi', 'Ratna', [[8, 11]]), jaga('kampung', 'Rental PS', ['Fajar', 'Hadi'], [[8, 21]]), jaga('kampung', 'KUD', ['Edi', 'Arif', 'Eko'], [[8, 15]]),
  jaga('kampung', 'Gerobak cilok', 'Ujang', GEROBAK), jaga('kampung', 'Gerobak telur gulung', 'Euis', GEROBAK), jaga('kampung', 'Gerobak gulali', 'Karta', GEROBAK), jaga('kampung', 'Es lilin', 'Asep', GEROBAK), jaga('kampung', 'Pangkalan ojek', 'Yanto', [[5.5, 21]]),
  jaga('kampung', 'Balai desa', ['Wagiman', 'Suroso'], [[8.5, 15]]), jaga('kampung', 'Musala Al-Ikhlas', ['Hasan', 'Kosim'], [[4.75, 5.5], [11.7, 12.3], [17.45, 19.25]]), jaga('kampung', 'Pos ronda', ['Suroso', 'Slamet', 'Nurdin', 'Samsul', 'Tarno'], [[20.8, 22.8]], { bergiliran: true }),
  jaga('kampung', 'Warnet', 'Wahyu', [[9, 21]]), jaga('kampung', 'SD Negeri', 'Heru', [[6.5, 9]]), jaga('kampung', 'TK Melati', [], []), jaga('kampung', 'Makam', 'Marto', [[7, 10]]), jaga('kampung', 'Pintu air', 'Warno', [[7, 9], [15, 16]]), jaga('kampung', 'Kebun bambu', 'Rohmat', [[8, 10]]), jaga('kampung', 'Keliling kampung', ['Painem', 'Wartini'], [[6.5, 9.5]]),
  jaga('pasar', 'Gerobak bakso', 'Parman', GEROBAK), jaga('pasar', 'Gerobak siomay', 'Dadang', GEROBAK), jaga('pasar', 'Gerobak es krim', 'Bagus', GEROBAK), jaga('pasar', 'Toko Mainan Jaya', 'Jaya', PASAR), jaga('pasar', 'Bengkel', 'Togar', [[8, 16]]), jaga('pasar', 'Ding dong', 'Ruli', PASAR), jaga('pasar', 'Lapak ikan', 'Rusdi', PASAR, { berangkat: 5.5 }),
  jaga('pasar', 'Warung nasi', 'Darmi', PASAR), jaga('pasar', 'Toko sembako', 'Mamat', PASAR), jaga('pasar', 'Kios jamu dan obat', 'Sundari', PASAR), jaga('pasar', 'Konveksi Barokah', 'Yuli', PASAR), jaga('pasar', 'Becak', 'Sarip', PASAR), jaga('pasar', 'Tikar sayur', 'Ijah', PASAR),
  jaga('pasar', 'Lapak bumbu', 'Tarsih', PASAR), jaga('pasar', 'Lapak sembako di los', 'Dulah', PASAR), jaga('pasar', 'Lapak pakaian', 'Hamidah', PASAR), jaga('pasar', 'Tikar cabai dan tomat', 'Ginem', PASAR), jaga('pasar', 'Tikar buah', 'Wasis', PASAR), jaga('pasar', 'Tikar tahu dan tempe', 'Kelik', PASAR),
];

// ---------- mencari orang ----------
/** Tujuh warga yang sudah berjalan-jalan: nama di tetanggaTempat.ts ke nama orangnya. Urutannya sama dengan TETANGGA (`Warga 0` sampai `Warga 6`), jangan ditukar. */
/** Anak dan remaja perempuan; sisanya laki-laki. */
export const PUTRI = new Set(['Alya', 'Tasya', 'Salsa', 'Putri', 'Zahra', 'Keisha', 'Wulan', 'Caca', 'Intan', 'Dinda', 'Syifa', 'Cinta', 'Mita', 'Lala', 'Tika', 'Rara', 'Angel']);
export const TETANGGA_LAMA: [kode: string, nama: string][] = [['anakRental', 'Aldi'], ['bapak', 'Slamet'], ['ibuPasar', 'Narti'], ['anakBola', 'Ilham'], ['kiperKecil', 'Zaki'], ['ibu', 'Wati'], ['anakKecil', 'Azka']];
/** Sebutan lain yang dipakai di kode dan naskah. */
const ALIAS: Record<string, string> = { ...Object.fromEntries(TETANGGA_LAMA.map(([, n], i) => [`Warga ${i}`, n])), 'Pak De': 'Parman', 'Mas Penjual': 'Jaya', 'Penjual ikan': 'Rusdi', 'Bu Bidan': 'Herlina', 'Anak bola': 'Ilham', 'Kiper kecil': 'Zaki' };
export const SEMUA_WARGA: Orang[] = [...HUNIAN.flatMap((h) => h.isi), ...LUAR_PETA];
const INDEKS = new Map<string, Orang>(); for (const o of SEMUA_WARGA) INDEKS.set(o.panggilan, o); for (const o of SEMUA_WARGA) INDEKS.set(o.nama, o); for (const [k, n] of Object.entries(ALIAS)) INDEKS.set(k, INDEKS.get(n)!);
const RUMAHNYA = new Map(HUNIAN.flatMap((h) => h.isi.map((o) => [o.nama, h] as const)));
/** Kunci apa pun yang dipakai game (`Warga 2`, `Mas Yanto`, `Pak De`, atau namanya) ke orangnya, tanpa melihat rahasia. Jangan dipakai untuk tulisan. */
export const orangDari = (kunci: string): Orang | null => INDEKS.get(kunci) ?? null;
export const rumahDari = (kunci: string): Hunian | null => RUMAHNYA.get(orangDari(kunci)?.nama ?? '') ?? null;
/** Watak orang ini, untuk tingkahnya di dunia. */
export const watakDari = (kunci: string): Watak | null => orangDari(kunci)?.watak ?? null;

// ---------- rahasia ----------
/** Misi yang membuka tiap rahasia. Belum ada di cerita.ts: samakan namanya saat misinya dibuat. */
export const PEMBUKA: Record<Rahasia, string> = { buTejo: 'utangBuTejo', tejo: 'rahasiaRangga' };
export const terbuka = (s: GameState, r: Rahasia) => PEMBUKA[r] in s.tamat || (r === 'buTejo' && ['tungguMalam', 'bukuDitutup'].includes(s.misi[PEMBUKA.buTejo])); // sandalnya sudah dilihat
export const tersembunyi = (s: GameState, o: Orang) => !!o.rahasia && !terbuka(s, o.rahasia);
export const BELUM_TAHU = 'belum tahu';
/** Orangnya, atau null kalau tidak ada atau masih rahasia. */
export const cariWarga = (s: GameState, kunci: string): Orang | null => { const o = orangDari(kunci); return o && !tersembunyi(s, o) ? o : null; };
/** Isi sebuah rumah yang boleh diketahui: yang masih rahasia hanya kedudukannya. */
export const penghuni = (s: GameState, no: NomorRumah): { peran: Peran; nama: string; orang: Orang | null }[] => (HUNIAN.find((h) => h.no === no)?.isi ?? []).map((o) => (tersembunyi(s, o) ? { peran: o.peran, nama: BELUM_TAHU, orang: null } : { peran: o.peran, nama: o.panggilan, orang: o }));
