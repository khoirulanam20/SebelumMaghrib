import { MAKS_LAYANGAN, layanganWarung } from './layangAturan';
import { PRICE, type GameState } from './state';
import { KOTAK, muat, terpakai } from './tas';

// Aturan warung Mbah: stok, membeli, dan jaga warung. Tanpa Three.js.

// ---------- barang ----------
/** Semua barang yang jumlahnya terlihat di rak. */
export type NamaBarang = 'esLilin' | 'permen' | 'kelereng' | 'umpan' | 'jagung' | 'kopi' | 'teh' | 'mi' | 'gula' | 'garam' | 'tepung' | 'kecap' | 'sabun' | 'obatNyamuk' | 'telur' | 'beras' | 'minyak' | 'kerupuk' | 'chiki' | 'kertas' | 'gelasan' | 'lem' | 'layangan';
interface Data { nama: string; /** Yang diucapkan saat dihitung, kalau lebih pendek dari namanya. */ sebut?: string; harga: number; /** Banyaknya di rak saat penuh. */ stok: number; /** Bagian stok yang habis dibeli warga sampai sore. */ laris?: number; /** Di dalam kresek, yang berat merusak yang rapuh di bawahnya. */ sifat?: 'berat' | 'rapuh' }
export const BARANG: Record<NamaBarang, Data> = {
  esLilin: { nama: 'Es lilin', harga: PRICE.esLilin, stok: 6, laris: 0.5 }, permen: { nama: 'Permen Aksara', sebut: 'Permen', harga: 50, stok: 60, laris: 0.3 }, kelereng: { nama: 'Kelereng', harga: PRICE.kelereng, stok: 12, laris: 0.2 }, umpan: { nama: 'Umpan pelet', harga: 100, stok: 6, laris: 0.2 }, jagung: { nama: 'Jagung', harga: PRICE.jagung, stok: 20 },
  kopi: { nama: 'Kopi Jempol', sebut: 'Kopi', harga: 300, stok: 12, laris: 0.5 }, teh: { nama: 'Teh', harga: 400, stok: 6, laris: 0.35 }, mi: { nama: 'Mi instan', sebut: 'Mi', harga: 350, stok: 12, laris: 0.5 }, gula: { nama: 'Gula', harga: 2500, stok: 6, laris: 0.3, sifat: 'berat' }, garam: { nama: 'Garam', harga: 500, stok: 6, laris: 0.2, sifat: 'berat' },
  tepung: { nama: 'Tepung', harga: 1000, stok: 6, laris: 0.3, sifat: 'berat' }, kecap: { nama: 'Kecap', harga: 750, stok: 6, laris: 0.2, sifat: 'berat' }, sabun: { nama: 'Sabun', harga: 500, stok: 8, laris: 0.3 }, obatNyamuk: { nama: 'Obat nyamuk', harga: 400, stok: 6, laris: 0.3 },
  telur: { nama: 'Telur', harga: 150, stok: 30, laris: 0.5, sifat: 'rapuh' }, beras: { nama: 'Beras', harga: 1000, stok: 6, laris: 0.3, sifat: 'berat' }, minyak: { nama: 'Minyak', harga: 1200, stok: 6, laris: 0.4, sifat: 'berat' }, kerupuk: { nama: 'Kerupuk', harga: 100, stok: 8, laris: 0.4, sifat: 'rapuh' },
  chiki: { nama: 'Kriuk berhadiah', harga: 200, stok: 63, laris: 0.3 }, kertas: { nama: 'Kertas layangan', harga: 100, stok: 7, laris: 0.2 }, gelasan: { nama: 'Benang gelasan', harga: 300, stok: 5, laris: 0.2 }, lem: { nama: 'Lem dan karet', harga: 100, stok: 3, laris: 0.3 }, layangan: { nama: 'Layang-layang', harga: 500, stok: 2 },
};
export const NAMA_BARANG = Object.keys(BARANG) as NamaBarang[];
/** Yang dilayani saat jaga warung. Jajan dan mainan yang digantung tidak pernah dipesan, jadi tidak perlu bisa dibidik. */
export const DILAYANI = NAMA_BARANG.filter((n) => !['chiki', 'kertas', 'gelasan', 'lem', 'layangan'].includes(n));

/** Tanda di `hariIni`: hilang saat hari berganti, yaitu sesudah Mbah belanja subuh dan raknya penuh lagi. */
const tanda = (n: NamaBarang) => `laku:${n}`;
export function terjual(s: GameState, n: NamaBarang, banyak = 1) { for (let i = 0; i < banyak; i++) s.hariIni.push(tanda(n)); }
/** Sisa barang di rak sekarang. Warga ikut membeli sepanjang hari, tetapi tidak pernah sampai habis; yang bisa menghabiskannya hanya Farel. */
export function stok(s: GameState, n: NamaBarang): number {
  const { stok: penuh, laris = 0 } = BARANG[n], siang = Math.max(0, Math.min(1, (s.hour - 7) / 10));
  return Math.max(0, penuh - Math.floor(penuh * laris * siang) - s.hariIni.filter((q) => q === tanda(n)).length);
}

// ---------- membeli ----------
/** Yang dijual ke Farel, urut dari kiri ke kanan di warungnya. */
export const DIJUAL = ['jagung', 'kelereng', 'kertas', 'gelasan', 'chiki', 'lem', 'esLilin', 'umpan', 'permen', 'layangan'] as const satisfies NamaBarang[];
export type Jual = (typeof DIJUAL)[number];
/** Isi satu kali beli, dan keterangannya. */
export const ISI: Record<Jual, [isi: number, satuan: string, kata: string]> = {
  jagung: [1, 'genggam', 'Buat ayam. Sekali tabur, langsung dikerubungi.'], kelereng: [5, 'butir', 'Lima butir. Buat taruhan sama Nabila.'], esLilin: [1, 'batang', 'Dingin. Habis ini larinya lebih kencang.'], umpan: [5, 'butir', 'Lima butir. Ikan yang besar lebih suka ini.'], permen: [1, 'butir', 'Manis. Enak dibawa buat bagi-bagi.'],
  chiki: [1, 'bungkus', 'Di dalamnya ada keping gambar, entah yang mana.'],
  kertas: [1, 'lembar', 'Kertas minyak. Selembar jadi satu layangan.'], gelasan: [1, 'gulung', 'Benangnya tajam. Buat nerbangin, dan buat ngadu.'], lem: [1, 'botol', 'Sama karetnya sekalian. Buat bikin layangan.'], layangan: [1, 'buah', 'Tinggal terbang. Tapi buatan sendiri bisa lebih jago.'],
};
/** Kelereng, jagung, umpan, dan perlengkapan layangan baru ditawarkan sesudah Farel tahu gunanya. */
export const terbuka = (s: GameState, n: Jual) => (n === 'kelereng' || n === 'umpan' || n === 'kertas' || n === 'gelasan' || n === 'lem' || n === 'layangan' ? 'temanPertama' in s.tamat : n !== 'jagung' || 'pagiMbah' in s.tamat);
export type Keranjang = Partial<Record<Jual, number>>;
export const isiKeranjang = (k: Keranjang) => DIJUAL.flatMap((n): [Jual, number][] => (k[n] ? [[n, k[n]!]] : []));
export const total = (k: Keranjang) => isiKeranjang(k).reduce((a, [n, b]) => a + b * BARANG[n].harga, 0);
/** Barangnya masuk ke tas. Es lilin tidak ikut: langsung dimakan. */
function masukTas(s: GameState, k: Keranjang) { s.jagung += (k.jagung ?? 0) * ISI.jagung[0]; s.kelereng += (k.kelereng ?? 0) * ISI.kelereng[0]; s.umpan += (k.umpan ?? 0) * ISI.umpan[0]; s.permen += (k.permen ?? 0) * ISI.permen[0]; s.chiki += (k.chiki ?? 0) * ISI.chiki[0]; s.kertas += k.kertas ?? 0; s.gelasan += k.gelasan ?? 0; s.lem += k.lem ?? 0; if (k.layangan) s.layangan = [...s.layangan, ...Array.from({ length: k.layangan }, (_, i) => layanganWarung(s.day + s.layangan.length + i))]; }
/** Alasan satu `n` lagi tidak bisa ditambahkan, atau null. `makan` = Farel masih memegang jajanan. */
export function halangan(s: GameState, k: Keranjang, n: Jual, makan: boolean): string | null {
  const baru = { ...k, [n]: (k[n] ?? 0) + 1 }; if (n === 'esLilin' && makan) return 'Habiskan dulu yang di tangan';
  if (n === 'esLilin' && k.esLilin) return 'Satu dulu, nanti keburu cair'; if (n === 'layangan' && s.layangan.length + baru.layangan! > MAKS_LAYANGAN) return 'Layanganmu sudah tiga'; if (stok(s, n) < baru[n]!) return 'Habis. Besok Mbah belanja lagi';
  if (total(baru) > s.money) return 'Uangmu nggak cukup'; const c = { ...s }, lama = terpakai(s); masukTas(c, baru); return terpakai(c) > Math.max(KOTAK, lama) ? 'Tasmu penuh' : null;
}
/** Bayar semuanya sekali. Mengembalikan false, tanpa mengubah apa pun, kalau uangnya kurang atau keranjangnya kosong. */
export function bayar(s: GameState, k: Keranjang): boolean {
  const n = total(k); if (!n || n > s.money) return false; s.money -= n; masukTas(s, k); for (const [b, j] of isiKeranjang(k)) terjual(s, b, j); return true;
}

const ANGKA = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
/** Angka menjadi kata: 1250 = seribu dua ratus lima puluh. */
export function terbilang(n: number): string {
  if (n < 12) return ANGKA[n]; if (n < 20) return `${ANGKA[n - 10]} belas`; const sisa = (a: string, b: number) => (b ? `${a} ${terbilang(b)}` : a);
  if (n < 100) return sisa(`${ANGKA[Math.floor(n / 10)]} puluh`, n % 10); if (n < 200) return sisa('seratus', n - 100); if (n < 1000) return sisa(`${ANGKA[Math.floor(n / 100)]} ratus`, n % 100); if (n < 2000) return sisa('seribu', n - 1000);
  return sisa(`${terbilang(Math.floor(n / 1000))} ribu`, n % 1000);
}
/** Kalimat Mbah saat menghitung satu macam barang, lalu jumlah semuanya. */
export const hitungan = (n: Jual, b: number) => `${BARANG[n].nama}${b > 1 ? ` ${terbilang(b)}` : ''}, ${terbilang(b * BARANG[n].harga)}.`;
export const jumlahnya = (k: Keranjang) => `${isiKeranjang(k).length > 1 ? 'Jadi' : 'Semuanya'} ${terbilang(total(k))}, Le.`;
/** Skala ikan yang tersambar. Dengan pelet, yang besar lebih sering. */
export const besarIkan = (tenaga: number, acak: number, pelet: boolean) => Math.max(0.4, Math.min(0.74, 0.4 + 0.12 * tenaga + acak ** (pelet ? 0.7 : 1.6) * 0.3));

// ---------- jaga warung: pesanan ----------
export const UPAH_JAGA = 500, BONUS_PERMEN = 3;
export type Isi = Partial<Record<NamaBarang, number>>;
export const daftar = (i: Isi) => NAMA_BARANG.flatMap((n): [NamaBarang, number][] => (i[n] ? [[n, i[n]!]] : []));
export const hargaIsi = (i: Isi) => daftar(i).reduce((a, [n, b]) => a + b * BARANG[n].harga, 0);
export const banyaknya = (i: Isi) => daftar(i).reduce((a, [, b]) => a + b, 0);
/** Pesanan yang diucapkan: "kopi dua, telur tiga, sama garam satu". */
export function ucapan(i: Isi): string { const q = daftar(i).map(([n, b]) => `${(BARANG[n].sebut ?? BARANG[n].nama).toLowerCase()} ${terbilang(b)}`); return q.length < 2 ? q.join('') : `${q.slice(0, -1).join(', ')}${q.length > 2 ? ',' : ''} sama ${q.at(-1)}`; }

/** Satu barang di dalam kresek, dari yang paling bawah. */
export interface DiKresek { n: NamaBarang; rusak?: boolean }
/** Memasukkan barang. Yang rapuh di bawah barang berat langsung rusak. */
export const masukkan = (isi: DiKresek[], n: NamaBarang): DiKresek[] => [...(BARANG[n].sifat === 'berat' ? isi.map((q) => (BARANG[q.n].sifat === 'rapuh' ? { ...q, rusak: true } : q)) : isi), { n }];
/** Pembeli mengecek isinya. */
export function periksaKresek(pesan: Isi, isi: DiKresek[]): { kurang: Isi; lebih: Isi; rusak: NamaBarang[]; pas: boolean } {
  const kurang: Isi = {}, lebih: Isi = {}, rusak = isi.filter((q) => q.rusak).map((q) => q.n);
  for (const n of NAMA_BARANG) { const d = isi.filter((q) => q.n === n && !q.rusak).length - (pesan[n] ?? 0); if (d < 0) kurang[n] = -d; if (d > 0) lebih[n] = d; }
  return { kurang, lebih, rusak, pas: !banyaknya(kurang) && !banyaknya(lebih) && !rusak.length };
}

// ---------- uang ----------
export const PECAHAN = [50, 100, 500, 1000, 5000] as const;
/** Pecahan paling sedikit yang jumlahnya `n`. */
export function pecah(n: number): number[] { const hasil: number[] = []; for (const p of [...PECAHAN].reverse()) while (n >= p) { hasil.push(p); n -= p; } return hasil; }
/** Uang yang diserahkan pembeli: kadang pas, kebanyakan dibulatkan ke lembar terdekat. */
export function uangPembeli(harga: number, acak: number): number { if (acak < 0.2) return harga; const l = harga < 500 && acak < 0.6 ? 500 : harga <= 5000 && acak > 0.85 ? 5000 : 1000; return Math.ceil(harga / l) * l; }
/** 0 = pas, negatif = pembelinya menagih, positif = kelebihan dan tidak ada yang bilang. */
export const selisih = (bayar: number, harga: number, kembali: number) => kembali - (bayar - harga);

// ---------- pembeli ----------
export type JenisPembeli = 'anak' | 'bapak' | 'ibu';
export interface Pelanggan { /** Namanya di warga.ts. */ nama: string; jenis: JenisPembeli; /** Yang selalu ada di pesanannya. */ biasa: NamaBarang[]; /** Yang kadang ditambahkan. */ kadang: NamaBarang[] }
export const PELANGGAN: Pelanggan[] = [
  { nama: 'Suroso', jenis: 'bapak', biasa: ['kopi'], kadang: ['gula', 'obatNyamuk', 'kerupuk'] },
  { nama: 'Slamet', jenis: 'bapak', biasa: ['kopi', 'obatNyamuk'], kadang: ['mi', 'teh', 'telur'] },
  { nama: 'Narti', jenis: 'ibu', biasa: ['tepung', 'telur'], kadang: ['gula', 'minyak', 'garam'] },
  { nama: 'Azka', jenis: 'anak', biasa: ['permen'], kadang: ['kerupuk'] },
  { nama: 'Wartini', jenis: 'ibu', biasa: ['garam'], kadang: ['kecap', 'sabun', 'telur', 'teh'] },
  { nama: 'Bambang', jenis: 'bapak', biasa: ['teh'], kadang: ['mi', 'kopi', 'kerupuk', 'telur'] },
  { nama: 'Endang', jenis: 'ibu', biasa: ['minyak'], kadang: ['tepung', 'garam', 'sabun', 'beras'] },
  { nama: 'Nanda', jenis: 'anak', biasa: ['kerupuk'], kadang: ['permen', 'mi'] },
  { nama: 'Yayuk', jenis: 'ibu', biasa: ['beras'], kadang: ['telur', 'kecap', 'sabun', 'minyak'] },
  { nama: 'Kosim', jenis: 'bapak', biasa: ['sabun'], kadang: ['teh', 'gula', 'mi'] },
];
/** Uangnya kelebihan, anaknya kurang uang, atau minta utang. */
export type Kejadian = 'lebih' | 'kurang' | 'utang';
export interface Pesanan { siapa: Pelanggan; isi: Isi; harga: number; uang: number; kejadian?: Kejadian; /** Datang bersama pembeli sebelumnya. */ bareng?: boolean }
/** Giliran ke-`kali` (0 = pertama). Makin sering jaga, makin banyak pembeli dan barangnya, lalu ada yang datang berdua. */
export function susunGiliran(kali: number, acak: () => number): Pesanan[] {
  const n = Math.min(5, 3 + Math.floor(kali / 2)), maks = Math.min(4, 2 + Math.floor((kali + 1) / 2)), sisa = [...PELANGGAN], q: Pesanan[] = [], ambil = <T>(a: T[]) => a.splice(Math.min(a.length - 1, Math.floor(acak() * a.length)), 1)[0];
  // Pak RT mampir di giliran pertama, supaya kebiasaannya cepat dikenal
  for (let i = 0; i < n; i++) {
    const siapa = i === 0 && kali === 0 ? sisa.splice(0, 1)[0] : ambil(sisa), anak = siapa.jenis === 'anak', macam = Math.min(anak ? 2 : 4, Math.max(1, Math.min(maks, 1 + Math.floor(acak() * maks)))), isi: Isi = {}, biasa = [...siapa.biasa], kadang = [...siapa.kadang];
    for (let k = 0; k < macam; k++) { const b = biasa.shift() ?? (kadang.length ? ambil(kadang) : undefined); if (b) isi[b] = b === 'permen' ? 2 * (1 + Math.floor(acak() * 2)) : ['beras', 'gula', 'minyak', 'kecap'].includes(b) ? 1 : 1 + Math.floor(acak() * Math.min(3, 1 + kali)); }
    const harga = hargaIsi(isi); q.push({ siapa, isi, harga, uang: uangPembeli(harga, acak()), bareng: kali >= 3 && i === n - 1 });
  }
  if (kali > 0 && acak() < 0.6) { // satu kejadian paling banyak, dan hanya pada orang yang cocok
    const k: Kejadian = (['lebih', 'kurang', 'utang'] as const)[Math.min(2, Math.floor(acak() * 3))], o = q.find((p) => (k === 'kurang' ? p.siapa.jenis === 'anak' && p.harga > 50 : p.siapa.jenis !== 'anak' && p.siapa.nama !== 'Suroso'));
    if (o) { o.kejadian = k; o.uang = k === 'lebih' ? o.harga + 500 : k === 'kurang' ? o.harga - 50 : 0; }
  }
  return q;
}

export interface CatatanJaga { /** Semua pembeli yang dijadwalkan. */ dijadwalkan: number; dilayani: number; /** Pesanan yang benar sejak pertama diserahkan. */ benar: number; /** Uang kembalian yang kelebihan, dan harga barang yang rusak. */ rugi: number }
/** Upahnya mengikuti banyaknya pembeli yang dilayani, dikurangi yang rugi. */
export function upahJaga(c: CatatanJaga): { upah: number; bonus: boolean } {
  const penuh = c.dijadwalkan ? Math.round((UPAH_JAGA * c.dilayani) / c.dijadwalkan / 50) * 50 : 0;
  return { upah: Math.max(0, penuh - c.rugi), bonus: c.dilayani > 0 && c.dilayani === c.dijadwalkan && c.benar === c.dijadwalkan && !c.rugi };
}
const JAGA = 'jagaWarung';
/** Sekali sehari, selama warungnya buka, sesudah misi hari 2. */
export const bisaJaga = (s: GameState) => 'pagiMbah' in s.tamat && s.hour >= 7 && s.hour < 16.5 && !s.hariIni.includes(JAGA);
export function mulaiJaga(s: GameState) { if (!bisaJaga(s)) return false; s.hariIni.push(JAGA); return true; }
/** Catat hasilnya. Bonus permennya hanya kalau tasnya muat. */
export function selesaiJaga(s: GameState, c: CatatanJaga) { const u = upahJaga(c), bonus = u.bonus && muat(s, 'permen', BONUS_PERMEN); s.money += u.upah; if (bonus) s.permen += BONUS_PERMEN; if (c.dilayani) s.jaga++; return { upah: u.upah, bonus }; }
/** Pesanan disesuaikan dengan yang masih ada di rak, supaya selalu bisa dilayani. */
export function sesuaikan(q: Pesanan, sisa: (n: NamaBarang) => number): Pesanan {
  const isi: Isi = {}; for (const [n, b] of daftar(q.isi)) { const k = Math.min(b, sisa(n)); if (k > 0) isi[n] = k; }
  if (!banyaknya(isi)) { const n = (['permen', 'kerupuk', 'telur', 'kopi', 'mi', 'garam'] as const).find((k) => sisa(k) > 0); if (n) isi[n] = 1; }
  const harga = hargaIsi(isi); if (harga === q.harga) return { ...q, isi }; const kejadian = q.kejadian === 'kurang' && harga <= 50 ? undefined : q.kejadian;
  return { ...q, isi, harga, kejadian, uang: kejadian === 'lebih' ? harga + 500 : kejadian === 'kurang' ? harga - 50 : kejadian === 'utang' ? 0 : uangPembeli(harga, 0.5) };
}
