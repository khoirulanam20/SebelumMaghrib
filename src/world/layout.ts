// Data peta murni (tanpa Three.js), supaya nanti bisa dipakai server multiplayer juga.
// Satuan meter. +x = timur (arah pasar kecamatan), +z = selatan. Jalan dan bangunan kampung dibaca dari desa.json.
import desa from './desa.json';
import { buatJalur, dekatDi, semuaJalur, titikPada, type DataJalan, type Jalur } from './jalur.ts';
import { dalamLubang } from './rusak.ts';
export interface P2 { x: number; z: number }
export interface Paddy { x0: number; z0: number; nx: number; nz: number }
interface Bangunan { nama: string; x: number; z: number; rot: number; w: number; d: number }
const D = desa as unknown as {
  jalan: Record<string, DataJalan>; bangunan: Bangunan[]; tempat: Record<string, number[]>; hamparan_sawah: number[][][]; saluran: number[][]; lebar_saluran: number; makam: number[][]; kebun_bambu: number[][];
  potongan_gang: { nama: string; x0: number; x1: number; z: number; jembatan: number[]; papan: number[][]; polisi: number[] };
};

export const BOUNDS = { minX: -112, maxX: 334, minZ: -110, maxZ: 110 };
export const TERRAIN = { minX: -130, maxX: 350, minZ: -130, maxZ: 130 };
/** Mulai dari sini ke timur: lingkungan pasar kecamatan. */
export const CITY_X = 192;
export const CELL = 14;
export const PADDY_FLOOR = -0.38;
export const PADDY_WATER = -0.2;
export const RIVER_BED = -1.35;
export const RIVER_WATER = -0.75;

/** Sawah kotak di seberang kali. Sawah di sisi kampung berupa poligon (lihat paddyCell). */
export const PADDIES: Paddy[] = [
  { x0: 96, z0: 10, nx: 6, nz: 5 },
  { x0: 96, z0: -81, nx: 6, nz: 5 },
  // di selatan, utara, dan timur pasar
  { x0: 200, z0: 36, nx: 9, nz: 3 },
  { x0: 200, z0: -112, nx: 9, nz: 2 },
  { x0: 312, z0: -78, nx: 1, nz: 4 },
];
/** Petak kosong berair. */
export const isFallow = (i: number, j: number) => (i + j) % 3 === 0;

/** Jalan desa di timur jembatan, lurus sampai lewat pasar. Jalan kampung ada di JALUR. */
export interface Strip { x: number; z: number; w: number; d: number }
export const ROADS: Strip[] = [
  { x: 214, z: 0, w: 272, d: 5.5 },
];
export const RAYA = buatJalur('raya', { lebar: 5.5, jenis: 'aspal', titik: [[78, 0], [350, 0]], lurus: [[0, 1]] });
/** Sambungan jalan di luar batas peta, hanya untuk dilihat dan dilewati lalu lintas. Ujungnya membelok ke balik rumpun bambu. */
export const JALAN_BARAT = buatJalur('barat', { lebar: 5.5, jenis: 'aspal', titik: [[-130, 16], [-160, 22], [-195, 34], [-226, 58], [-244, 92], [-252, 130], [-256, 170]] });
/** Dimulai di batas ubin ke-19 RAYA, supaya tepi aspalnya bersambung. */
export const JALAN_TIMUR = buatJalur('timur', { lebar: 5.5, jenis: 'aspal', titik: [[344, 0], [374, 1], [402, 9], [426, 30], [440, 62], [446, 100], [448, 140]] });

// ---------- jalan kampung: kurva dari desa.json ----------
export const JALUR = semuaJalur(D.jalan);
export const jalur = (nama: string) => JALUR.find((j) => j.nama === nama)!;
export const DESA = jalur('desa'), MELATI = jalur('melati');
/** Tinggi permukaan tiap jenis jalan. Yang lebih penting lebih tinggi, jadi di pertigaan ia menutupi ujung jalan yang lebih kecil. */
export const TINGGI_JALAN: Record<string, number> = { aspal: 0.08, paving: 0.06, tanah: 0.03, setapak: 0.03 };
/** Sisi kanan jalan menurut arah titik-titiknya. Selokan Gang Melati ada di sisi ini. */
export const normal = (ax: number, az: number): [number, number] => [-az, ax];

// potongan jalan dikelompokkan per petak 8 m, supaya pencarian jalan terdekat tidak memeriksa semuanya
const PETAK = 8, JANGKAU = 8;
interface Ruas { j: Jalur; i: number; ax: number; az: number; dx: number; dz: number; l2: number }
const petak = new Map<number, Ruas[]>(), kunci = (cx: number, cz: number) => cx * 4096 + cz;
for (const j of JALUR) for (let i = 1; i < j.x.length; i++) {
  const r: Ruas = { j, i, ax: j.x[i - 1], az: j.z[i - 1], dx: j.x[i] - j.x[i - 1], dz: j.z[i] - j.z[i - 1], l2: 0 }; r.l2 = r.dx * r.dx + r.dz * r.dz || 1;
  const x0 = Math.min(r.ax, j.x[i]) - JANGKAU, x1 = Math.max(r.ax, j.x[i]) + JANGKAU, z0 = Math.min(r.az, j.z[i]) - JANGKAU, z1 = Math.max(r.az, j.z[i]) + JANGKAU;
  for (let cx = Math.floor(x0 / PETAK); cx <= Math.floor(x1 / PETAK); cx++) for (let cz = Math.floor(z0 / PETAK); cz <= Math.floor(z1 / PETAK); cz++) {
    const k = kunci(cx, cz); if (!petak.has(k)) petak.set(k, []); petak.get(k)!.push(r);
  }
}
export interface DiJalan { jalur: Jalur; s: number; jarak: number; sisi: number }
/** Posisi sebuah titik terhadap jalan: `s` jarak dari awal jalan, `jarak` ke garis tengah, `sisi` positif di kanan arah jalan. Hanya sampai 8 m dari jalan. */
export function diJalan(x: number, z: number, pilih?: (j: Jalur) => boolean, keTepi = false): DiJalan | null {
  const list = petak.get(kunci(Math.floor(x / PETAK), Math.floor(z / PETAK))); if (!list) return null;
  let best: DiJalan | null = null, nilai = JANGKAU;
  for (const r of list) {
    if (pilih && !pilih(r.j)) continue;
    const t = Math.max(0, Math.min(1, ((x - r.ax) * r.dx + (z - r.az) * r.dz) / r.l2)), ox = x - r.ax - r.dx * t, oz = z - r.az - r.dz * t, jarak = Math.hypot(ox, oz), v = keTepi ? jarak - r.j.lebar / 2 : jarak;
    if (v >= nilai) continue;
    const l = Math.sqrt(r.l2); nilai = v;
    best = { jalur: r.j, s: r.j.s[r.i - 1] + l * t, jarak, sisi: (ox * -r.dz + oz * r.dx) / l };
  }
  return best;
}
/** Jarak ke tepi jalan kampung terdekat. Negatif di atas jalan, 8 kalau jauh dari jalan mana pun. */
export function tepiJalan(x: number, z: number) { const q = diJalan(x, z, undefined, true); return q ? q.jarak - q.jalur.lebar / 2 : JANGKAU; }
/** Jalan kampung yang diinjak di titik ini; yang paling tinggi kalau ada dua. */
export function jalanDi(x: number, z: number): Jalur | null {
  const list = petak.get(kunci(Math.floor(x / PETAK), Math.floor(z / PETAK))); if (!list) return null;
  let best: Jalur | null = null;
  for (const r of list) {
    if (best && TINGGI_JALAN[r.j.jenis] <= TINGGI_JALAN[best.jenis]) continue;
    const t = Math.max(0, Math.min(1, ((x - r.ax) * r.dx + (z - r.az) * r.dz) / r.l2));
    if (Math.hypot(x - r.ax - r.dx * t, z - r.az - r.dz * t) < r.j.lebar / 2) best = r.j;
  }
  return best;
}
/** Titik di jalan pada jarak `s`, digeser `sisi` meter ke kanan. `rot` = putaran benda yang menghadap searah jalan. */
export function padaJalan(j: Jalur, s: number, sisi = 0) {
  const p = titikPada(j, s), [nx, nz] = normal(p.ax, p.az);
  return { x: p.x + nx * sisi, z: p.z + nz * sisi, ax: p.ax, az: p.az, nx, nz, rot: Math.atan2(p.ax, p.az) };
}

/**
 * Mulut Gang Melati di jalan desa, di kedua ujungnya. Sudutnya melengkung: `k` = pojok, `a` = awal lengkungan di tepi gang, `b` = akhirnya di tepi aspal.
 * `dari`, `sampai` = rentangnya di jalan desa, `sisi` = sisi jalan desa tempat gang itu masuk.
 */
export const TEPI_ASPAL = 2.78, LENGKUNG = 2.3;
export interface Sudut { o: 1 | -1; sk: number; sa: number; jk: number; jb: number; k: P2; a: P2; b: P2 }
export const MULUT = [1, -1].map((arah) => {
  const ujung = arah > 0 ? 0 : MELATI.panjang, dalam = padaJalan(MELATI, ujung + arah * 5), sisi = Math.sign(diJalan(dalam.x, dalam.z, (j) => j === DESA)!.sisi);
  const sudut = ([-1, 1] as const).map((o): Sudut => {
    let sk = ujung; const di = (s: number) => { const p = padaJalan(MELATI, s, (o * MELATI.lebar) / 2); return { p, q: diJalan(p.x, p.z, (j) => j === DESA)! }; };
    while (di(sk).q.sisi * sisi < TEPI_ASPAL) sk += arah * 0.02;
    const { p, q } = di(sk), tengah = diJalan(dalam.x, dalam.z, (j) => j === DESA)!.s, jb = q.s + Math.sign(q.s - tengah) * LENGKUNG, sa = sk + arah * LENGKUNG;
    return { o, sk, sa, jk: q.s, jb, k: { x: p.x, z: p.z }, a: padaJalan(MELATI, sa, (o * MELATI.lebar) / 2), b: padaJalan(DESA, jb, sisi * TEPI_ASPAL) };
  });
  return { arah, sisi, sudut, dari: Math.min(...sudut.map((q) => q.jb)), sampai: Math.max(...sudut.map((q) => q.jb)) };
});
/** Di atas sudut melengkung sebuah mulut gang. */
function diMulut(x: number, z: number) {
  for (const m of MULUT) for (const { k, a, b } of m.sudut) {
    const ax = a.x - k.x, az = a.z - k.z, bx = b.x - k.x, bz = b.z - k.z, d = ax * bz - az * bx, u = ((x - k.x) * bz - (z - k.z) * bx) / d, v = (ax * (z - k.z) - az * (x - k.x)) / d;
    if (u >= 0 && v >= 0 && Math.sqrt(u) + Math.sqrt(v) <= 1) return true;
  }
  return false;
}

export const FIELD = { x: -30, z: 49, hw: 27, hd: 19 };
/** Pelataran pasar kecamatan. Gerbangnya di tengah sisi selatan. */
export const PASAR = { x: 262, z: -37, hw: 35, hd: 28 };
export const riverX = (z: number) => 72 + 6 * Math.sin(z * 0.03);
/** Dermaga bambu tempat mancing: jalan masuk dari tebing, lalu lantai yang lebar di atas air. Farel memancing di PLACES.mancing. */
export const DERMAGA = { h: 0.12, jalan: { x: 60.15, z: -24.4, w: 4.1, d: 1.8 }, lantai: { x: 63.8, z: -24.4, w: 3.2, d: 3.8 }, /** Rak joran di sudut belakang, dan tempat berdiri untuk mengambilnya. */ rak: { x: 62.36, z: -25.8 }, ambil: { x: 63, z: -25.75 }, /** Tempat duduk di tepi, kakinya menggantung ke air. */ farel: { x: 65.28, z: -25.2 }, rizky: { x: 65.28, z: -23.7 }, /** Kaleng cacing di sebelah kiri Farel. */ umpan: { x: 65.27, z: -25.53 } };
export const FISHING: P2[] = [-62, 26, 58].map((z) => ({ x: riverX(z) - 6.2, z }));

// ---------- bangunan ----------
/** Bangunan dengan putaran dalam radian. rot 0 = menghadap selatan (+z). */
export interface Tapak { x: number; z: number; rot: number; w: number; d: number }
/** Titik (u, v) di sebuah bangunan: u ke kanannya, v ke depannya. */
export const diTapak = (t: { x: number; z: number; rot: number }, u: number, v: number): P2 => ({ x: t.x + u * Math.cos(t.rot) + v * Math.sin(t.rot), z: t.z - u * Math.sin(t.rot) + v * Math.cos(t.rot) });
/** Kebalikannya: posisi dunia dilihat dari bangunan. */
export const keTapak = (t: { x: number; z: number; rot: number }, x: number, z: number) => { const dx = x - t.x, dz = z - t.z, s = Math.sin(t.rot), c = Math.cos(t.rot); return { u: c * dx - s * dz, v: s * dx + c * dz }; };
const tapak = (nama: string): Tapak => { const b = D.bangunan.find((q) => q.nama === nama)!; return { x: b.x, z: b.z, rot: (b.rot * Math.PI) / 180, w: b.w, d: b.d }; };

export type HouseKind = 'rumah' | 'rumah_a' | 'rumah_a2' | 'rumah_b' | 'rumah_b2' | 'rumah_c';
export interface HouseDef extends Tapak { kind: HouseKind }
export const BUDI: HouseDef = { ...tapak('Rumah Budi'), kind: 'rumah' };
// Warga 1 sampai 13 di Gang Melati, sisanya di gang tembus, Gang Kebon, jalan ke kali, dan Dusun Kidul.
const JENIS: HouseKind[] = ['rumah_a2', 'rumah_b', 'rumah_c', 'rumah_a', 'rumah_b2', 'rumah_c', 'rumah_a', 'rumah_b', 'rumah_a2', 'rumah_c', 'rumah_b2', 'rumah_a', 'rumah_b'];
const LAIN: HouseKind[] = ['rumah_a', 'rumah_b2', 'rumah_a2', 'rumah_b', 'rumah_c', 'rumah_a2', 'rumah_b', 'rumah_a', 'rumah_b2'];
const WARGA = D.bangunan.filter((q) => q.nama.startsWith('Warga ')).length;
export const HOUSES: HouseDef[] = [BUDI, ...Array.from({ length: WARGA }, (_, i): HouseDef => ({ ...tapak(`Warga ${i + 1}`), kind: JENIS[i] ?? LAIN[(i - JENIS.length) % LAIN.length] }))];
/** Bangku pendek di balik meja warung, tempat Farel berpijak supaya setinggi mejanya. */
export const DINGKLIK = { u: 0.87, v: 0.44, w: 0.42, d: 0.34, h: 0.27 };
export const TEMPAT = { warung: tapak('Warung Mbah'), rental: tapak('Rental PS'), pos: tapak('Pos ronda'), musala: tapak('Musala Al-Ikhlas'), markas: tapak('Markas'), benteng: tapak('Benteng'), /** Di belakang rumah Mbah, pintunya menghadap ke barat. */ gudang: tapak('Gudang Mbah') };
/** Bangunan yang bisa dimasuki (world/ruang.ts). Namanya tersimpan di kaleng pemain. */
export const NAMA_RUANG = ['rumah', 'musala', 'puskesmas'] as const;
export type NamaRuang = (typeof NAMA_RUANG)[number];
/** Pusat desa dan tempat cerita. */
export const PUSAT = { balai: tapak('Balai desa'), sd: tapak('SD Negeri'), tk: tapak('TK Melati'), puskesmas: tapak('Puskesmas'), kud: tapak('KUD'), warnet: tapak('Warnet'), engkong: tapak('Rumah Mbah Kakung') };
export const SEKOLAH = PUSAT.sd;
export const MAKAM = D.makam, KEBUN_BAMBU = D.kebun_bambu;
/** Di dalam poligon (daftar titik [x, z]). */
export function dalamPoligon(p: number[][], x: number, z: number) {
  let dalam = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > z !== p[j][1] > z && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) dalam = !dalam;
  return dalam;
}

// halte kampung berdiri di selatan jalan desa dan menghadap ke jalan
const dekatHalte = dekatDi(DESA, D.tempat.halteKampung[0], D.tempat.halteKampung[1]), arahHalte = padaJalan(DESA, dekatHalte.s), selatan = arahHalte.nz > 0 ? 1 : -1;
export const HALTE = { ...padaJalan(DESA, dekatHalte.s, selatan * (DESA.lebar / 2 + 2.7)), rot: Math.atan2(-selatan * arahHalte.nx, -selatan * arahHalte.nz) };

/** Jari-jari lingkaran kelereng di depan benteng (m). */
export const LINGKARAN = 1.15;
const t = (nama: string): P2 => ({ x: D.tempat[nama][0], z: D.tempat[nama][1] });
export const PLACES = {
  rumah: t('rumah'), ibu: t('ibu'), sepeda: t('sepeda'), udin: t('udin'), siti: t('siti'), tungku: t('tungku'),
  warung: diTapak(TEMPAT.warung, 0, 4.4), rental: diTapak(TEMPAT.rental, 0, 4.6), pakRt: diTapak(TEMPAT.pos, 0.4, 2.7),
  halteKampung: diTapak(HALTE, 0, 0.8), markas: diTapak(TEMPAT.markas, 0, 3), benteng: diTapak(TEMPAT.benteng, 0, 2.3), kelereng: diTapak(TEMPAT.benteng, 0.4, 4.6),
  balai: diTapak(PUSAT.balai, 0, PUSAT.balai.d / 2 + 1.5), sd: diTapak(PUSAT.sd, 0, PUSAT.sd.d / 2 + 2), engkong: diTapak(PUSAT.engkong, 0, PUSAT.engkong.d / 2 + 1.5), warnet: diTapak(PUSAT.warnet, 0, PUSAT.warnet.d / 2 + 1.2),
  /** Hari 5 dan 6: depan pintu gudang, awal latihan sepeda di Gang Melati, jemuran di samping Warga 16, dan samping balai yang sepi. */ gudang: diTapak(TEMPAT.gudang, 0, 2.4), belajar: { x: -21.6, z: -33.8 }, jemuran: diTapak(HOUSES[16], -5.2, 1.4), sampingBalai: diTapak(PUSAT.balai, 7.6, 1.2),
  mancing: t('mancing'), lapangan: { x: -34, z: 38 }, bola: { x: -34, z: 41 }, /** Separuh barat lapangan, tempat belajar main bola. */ latihan: { x: -42, z: 45 }, /** Tengah lapangan, untuk main 2 lawan 2. */ tanding: { x: -30, z: 49 }, /** Tempat Rangga memanggil dari gang. */ panggil: { x: -24.6, z: -33.4 }, sapu: { x: -22, z: -38.3 }, ayam: { x: -30, z: -34.3 },
  halteKota: { x: 244, z: -6 },
  pasar: { x: 262, z: -10 },
  /** Lapak ikan di los pasar: tempat pembeli, dan tempat penjaganya. */ lapakIkan: { x: 282.2, z: -36.4 }, penjagaIkan: { x: 282, z: -38.75 },
  tokoMainan: { x: 244, z: -46.6 }, penjualMainan: { x: 244, z: -51 },
  dingdong: { x: 282, z: -52 }, esKrim: { x: 277.4, z: -30 },
} satisfies Record<string, P2>;

/** Teras rumah Mbah: letak bangku kayu di samping pintu. */
export const DENAH_MBAH = { bangku: diTapak(BUDI, -1.85, 1.66) };

// ---------- aspal ----------
const sZebra = (x: number, z: number) => dekatDi(DESA, x, z).s;
/** Semua jalan beraspal yang dilukis world/aspal.ts, dan letak zebra cross-nya dalam jarak dari awal jalan: depan SD, antara lapangan dan halte, serta gerbang pasar. Urutannya menentukan letak lubang. */
export const ASPAL: { jalur: Jalur; dari: number; sampai: number; y: number; zebra: number[]; /** Ubin di sini tanpa lubang: zebra cross dan mulut gang. */ utuh: number[] }[] = [
  // berhenti di jembatan; dari sana disambung RAYA
  { jalur: DESA, dari: 0, sampai: DESA.s[DESA.x.findIndex((x) => x > 65)], y: 0.075, zebra: [sZebra(PLACES.sd.x, PLACES.sd.z), sZebra(-16.5, 0)], utuh: [sZebra(PLACES.sd.x, PLACES.sd.z), sZebra(-16.5, 0), ...MULUT.map((m) => (m.dari + m.sampai) / 2)] },
  { jalur: RAYA, dari: 0, sampai: JALAN_TIMUR.x[0] - RAYA.x[0], y: 0.05, zebra: [PASAR.x - 5 - RAYA.x[0]], utuh: [PASAR.x - 5 - RAYA.x[0]] },
  { jalur: JALAN_BARAT, dari: 0, sampai: JALAN_BARAT.panjang, y: 0.075, zebra: [], utuh: [] }, { jalur: JALAN_TIMUR, dari: 0, sampai: JALAN_TIMUR.panjang, y: 0.05, zebra: [], utuh: [] },
];
/** Dalamnya lubang aspal di titik ini, dalam meter. */
function lubangAspal(nomor: number, x: number, z: number) {
  const { jalur: j, utuh } = ASPAL[nomor]; if (j === RAYA) return dalamLubang(nomor, x - j.x[0], z, utuh);
  const q = diJalan(x, z, (o) => o === j); return q ? dalamLubang(nomor, q.s, q.sisi, utuh) : 0;
}

// ---------- pasar ----------
/** Rumah warga di sekitar pasar. */
export const RUMAH_PASAR: HouseDef[] = ([[206.5, -12.5, 4, 'rumah_a'], [217.5, -14.5, -7, 'rumah_b2'], [203.5, 12.5, 176, 'rumah_c'], [214.5, 13.5, 186, 'rumah_a2'], [303, -13, -5, 'rumah_b'], [306, 13, 183, 'rumah_a'], [317.5, 14, 175, 'rumah_b2'], [214, -30, 82, 'rumah_a2']] as const).map(([x, z, rot, kind]) => ({ x, z, rot: (rot * Math.PI) / 180, w: 7.5, d: 6.5, kind }));
/** Jarak ke tepi pelataran pasar; negatif di dalamnya. */
export const tepiPasar = (x: number, z: number) => Math.max(Math.abs(x - PASAR.x) - PASAR.hw, Math.abs(z - PASAR.z) - PASAR.hd);

// ---------- selokan Gang Melati ----------
/** Potongan gang lurus di depan rumah Budi. Modelnya dibuat Blender dari data yang sama; sisanya dibentuk di game. */
export const POTONGAN = D.potongan_gang;
const sDari = (x: number) => dekatDi(MELATI, x, POTONGAN.z).s;
/** Bagian Gang Melati yang lurus, dalam jarak dari awal gang. */
export const LURUS = { dari: sDari(POTONGAN.x1), sampai: sDari(POTONGAN.x0) };
/** Selokan di sisi kanan Gang Melati: dari `dari` sampai `sampai` sepanjang gang, `dalam`..`luar` meter dari garis tengah. */
export const SELOKAN = { /** Tepat di depan umpak gapura; dari situ airnya lewat bawah tanah. */ dari: 7.35, sampai: MELATI.panjang - 11, dalam: MELATI.lebar / 2, luar: MELATI.lebar / 2 + 1, tengah: MELATI.lebar / 2 + 0.5 };
/** Penutup selokan: jembatan ke rumah, papan semen, dan jalan yang menyeberang. [jarak sepanjang gang, setengah lebar]. */
export const TUTUP: [number, number][] = [...POTONGAN.jembatan.map((x): [number, number] => [sDari(x), 1.2]), ...POTONGAN.papan.map(([x, w]): [number, number] => [sDari(x), w / 2])];
const diKanan = (x: number, z: number, batas: number) => { const q = dekatDi(MELATI, x, z), p = padaJalan(MELATI, q.s); return q.jarak < batas && (x - p.x) * p.nx + (z - p.z) * p.nz > 0 ? q.s : null; };
const diLurus = (s: number) => s > LURUS.dari - 1.5 && s < LURUS.sampai + 1.5;
for (const j of JALUR) if (j !== MELATI && j !== DESA) for (const k of [0, j.x.length - 1]) {
  // jalan lain yang berpangkal di Gang Melati dan mengarah ke sisi selokan
  const m = Math.min(j.x.length - 1, Math.max(0, k ? k - 5 : 5)), s = dekatDi(MELATI, j.x[k], j.z[k]);
  if (s.jarak < 2.5 && diKanan(j.x[m], j.z[m], 12) !== null) TUTUP.push([s.s, j.lebar / 2 + 0.5]);
}
for (const h of [...HOUSES, TEMPAT.musala]) { const p = diTapak(h, 0, h.d / 2 + 0.6), s = diKanan(p.x, p.z, 14); if (s !== null && !diLurus(s)) TUTUP.push([s, 1.2]); }
/** Saluran dari pintu air di kali, melingkari desa di utara dan barat, lalu ke sawah selatan. */
export const SALURAN = buatJalur('saluran', { lebar: D.lebar_saluran, jenis: 'air', titik: D.saluran });
/**
 * Lanjutan selokan di kedua ujung gang, lebarnya sama. Airnya masuk dari saluran irigasi di barat, menyusuri jalan desa ke Gang Melati,
 * lewat gorong-gorong di bawah jalan desa, lalu keluar ke sawah di seberangnya. Garis tengahnya searah dengan Gang Melati: dari hilir ke hulu.
 */
export const PARIT: { jalur: Jalur; tutup: [number, number][] }[] = (() => {
  const titik = (q: P2) => [q.x, q.z], parit = (nama: string, t: number[][], lurus?: [number, number][]) => buatJalur(nama, { lebar: 1, jenis: 'air', titik: t, lurus }, 0.5);
  const timur = MULUT[0], barat = MULUT[1], g = (s: number) => titik(padaJalan(MELATI, s, SELOKAN.tengah)), tepi = (s: number, jauh: number, sisi: number) => titik(padaJalan(DESA, s, sisi * jauh));
  const sT = dekatDi(DESA, 15.2, 4).s, mulut = tepi(sT, 4.5, -timur.sisi);
  // menyusuri tepi jalan desa sampai bertemu saluran irigasi
  const b: number[][] = [g(SELOKAN.sampai), g(SELOKAN.sampai + 1), /* lewat belakang pohon di pojok */ [-80.7, -5.3]], sB = dekatDi(DESA, -84, 2).s, arah = Math.sign(dekatDi(DESA, -95, 4).s - sB);
  for (let s = sB; b.length < 30; s += arah * 3) { const q = tepi(s, 4.75, barat.sisi), d = dekatDi(SALURAN, q[0], q[1]); if (d.jarak < 3.5) { b.push([d.x + (q[0] - d.x) * 0.3, d.z + (q[1] - d.z) * 0.3]); break; } b.push(q); }
  const P = [{ jalur: parit('paritSawah', [[17.3, 15], [16.3, 12.4], mulut]), tutup: [] as [number, number][] }, { jalur: parit('paritBarat', b, [[0, 1]]), tutup: [[20, 1.2]] as [number, number][] }];
  for (const h of HOUSES) { const q = diTapak(h, 0, h.d / 2 + 1.5), d = dekatDi(P[1].jalur, q.x, q.z); if (d.jarak < 9 && d.s > 3) P[1].tutup.push([d.s, 1.2]); }
  return P;
})();
const KOTAK_PARIT = PARIT.map(({ jalur: j }) => [Math.min(...j.x) - 1, Math.max(...j.x) + 1, Math.min(...j.z) - 1, Math.max(...j.z) + 1]);
/** Titik di dalam salah satu lanjutan selokan: jarak dari garis tengahnya, dan apakah di bawah penutup. */
function parit(x: number, z: number, jauh = 0.5) {
  for (let i = 0; i < PARIT.length; i++) {
    const [x0, x1, z0, z1] = KOTAK_PARIT[i]; if (x < x0 || x > x1 || z < z0 || z > z1) continue; const { jalur: j, tutup } = PARIT[i], q = dekatDi(j, x, z);
    if (q.jarak < jauh && q.s > 0.001 && q.s < j.panjang - 0.001) return { jalur: j, s: q.s, jarak: q.jarak, tertutup: tutup.some(([t, w]) => Math.abs(q.s - t) < w) };
  }
  return null;
}
const melati = (j: Jalur) => j === MELATI;
function selokan(x: number, z: number) { const q = diJalan(x, z, melati); return q && q.sisi > SELOKAN.dalam && q.sisi < SELOKAN.luar && q.s > SELOKAN.dari && q.s < SELOKAN.sampai ? q : null; }
/** Tanah yang dilubangi untuk selokan. */
export const inGutter = (x: number, z: number, tepi = 0) => { const q = selokan(x, z); if (q) return q.sisi > SELOKAN.dalam + tepi && q.sisi < SELOKAN.luar - tepi; return !!parit(x, z, 0.5 - tepi); };
/** Jarak ke tepi Gang Melati, 8 kalau jauh. */
export const tepiMelati = (x: number, z: number) => { const q = diJalan(x, z, melati); return q ? q.jarak - MELATI.lebar / 2 : JANGKAU; };
/** Lempeng penutup persis seperti yang digambar (kampung.py dan jalan.ts): pinggirnya menjorok ke luar selokan, dan di tikungan tetap lurus. */
const PENUTUP = [
  ...TUTUP.map(([s, w], i) => { const papan = i >= POTONGAN.jembatan.length && s > LURUS.dari && s < LURUS.sampai, p = padaJalan(MELATI, s, SELOKAN.tengah); return { x: p.x, z: p.z, rot: p.rot, hw: papan ? 0.53 : 0.57, hd: w, h: papan ? 0.135 : 0.16 }; }),
  ...PARIT.flatMap(({ jalur, tutup }) => tutup.map(([s, w]) => { const p = padaJalan(jalur, s); return { x: p.x, z: p.z, rot: p.rot, hw: 0.57, hd: w, h: 0.16 }; })),
];
function gutterHeight(x: number, z: number) {
  for (const t of PENUTUP) { if (Math.abs(x - t.x) > 2.2 || Math.abs(z - t.z) > 2.2) continue; const { u, v } = keTapak(t, x, z); if (Math.abs(u) < t.hw && Math.abs(v) < t.hd) return t.h; }
  const q = selokan(x, z); if (!q) { const p = parit(x, z); return p && (p.jarak < 0.3 ? -0.28 : 0.1); }
  return Math.abs(q.sisi - SELOKAN.tengah) < 0.3 ? -0.28 : 0.1;
}

/** Lubang selokan yang terbuka, tempat roda bisa terperosok. */
export const diSelokan = (x: number, z: number) => (gutterHeight(x, z) ?? 0) < 0;
/** Jarak ke tengah selokan (m), Infinity di luar ujung-ujungnya dan di bawah penutupnya. */
export function keSelokan(x: number, z: number) { const q = parit(x, z, 1.4); if (q) return q.tertutup ? Infinity : q.jarak; const s = dekatDi(MELATI, x, z).s; if (s < SELOKAN.dari || s > SELOKAN.sampai || TUTUP.some(([t, w]) => Math.abs(s - t) < w)) return Infinity; const p = padaJalan(MELATI, s, SELOKAN.tengah); return Math.hypot(p.x - x, p.z - z); }
/** Muka air selokan. Sedikit di atas air diam yang ikut di model gang (kampung.glb, y -0,27), jadi yang itu tertutup seluruhnya. */
export const AIR_SELOKAN = -0.26;
/** Tengah selokan terdekat, arah gangnya, dan arah ke tengah jalan. */
export function tengahSelokan(x: number, z: number) { const q = parit(x, z, 1.4), t = q && padaJalan(q.jalur, q.s); if (t) return { x: t.x, z: t.z, yaw: Math.atan2(-t.nz, t.nx), nx: -t.nx, nz: -t.nz }; const p = padaJalan(MELATI, dekatDi(MELATI, x, z).s, SELOKAN.tengah); return { x: p.x, z: p.z, yaw: Math.atan2(-p.nz, p.nx), nx: -p.nx, nz: -p.nz }; }
/** Punggung polisi tidur, seukuran modelnya di Blender; null = tidak di atasnya. */
function polisiTidur(x: number, z: number) {
  if (Math.abs(z - POTONGAN.z) > 1.75) return null;
  for (const p of POTONGAN.polisi) { const d = Math.abs(x - p); if (d < 0.12) return 0.01 + Math.sqrt(0.13 ** 2 - d * d); }
  return null;
}

// ---------- halaman ----------
const dalam = (t: Tapak, x: number, z: number, sisi: number, depan: number, belakang = sisi) => { const { u, v } = keTapak(t, x, z); return Math.abs(u) < t.w / 2 + sisi && v < t.d / 2 + depan && v > -t.d / 2 - belakang; };
/** Halaman tanah di depan warung, rental, pos ronda, dan musala. `lebih` = tambahan meter ke segala arah. */
export const halamanUmum = (x: number, z: number, lebih = 0) => [...Object.values(TEMPAT), ...Object.values(PUSAT)].some((q) => dalam(q, x, z, 1.6 + lebih, 4 + lebih, 1 + lebih));
/** Beringin tua: titik paling lapang di antara balai desa, SD, dan TK. */
export const BERINGIN: P2 = { x: -92, z: 16 };
/** Halaman dan jalan: tanah bersih, tanpa rumput dan pohon acak. */
export const inYard = (x: number, z: number) => (x > -29.4 && x < -14.8 && z > -53 && z < -31)
  || HOUSES.some((h) => dalam(h, x, z, 1.5, 1.8)) || halamanUmum(x, z) || tepiJalan(x, z) < 0.5 || tepiMelati(x, z) < 2.4;
/** Kamar Mbah di belakang ruang tengah rumah Budi, dalam koordinat rumahnya. */
export const KAMAR_MBAH = { u0: -1.45, u1: 1.35, v0: -5.6, v1: -3.05 }, SAJADAH = { u: 0.42, v: -4.35 };
const tapakKamar = (x: number, z: number, m: number) => { const { u, v } = keTapak(BUDI, x, z), k = KAMAR_MBAH; return u > k.u0 - m && u < k.u1 + m && v > k.v0 - 0.15 - m && v < k.v1; };
/** Titik ini di dalam tapak bangunan, dengan jarak bebas `m`. */
export const tertutup = (x: number, z: number, m = 0, kecuali?: Tapak) => [...HOUSES, ...Object.values(TEMPAT), ...Object.values(PUSAT)].some((q) => q !== kecuali && dalam(q, x, z, m, m)) || (kecuali !== BUDI && tapakKamar(x, z, m));

// ---------- sawah ----------
/** Hamparan sawah di barat kali: poligon dari desa.json, dibagi jadi petak tak beraturan oleh pematang yang berkelok. */
const SAWAH = D.hamparan_sawah.map((p) => ({ p, x0: Math.min(...p.map((q) => q[0])), x1: Math.max(...p.map((q) => q[0])), z0: Math.min(...p.map((q) => q[1])), z1: Math.max(...p.map((q) => q[1])) }));
export const HAMPARAN = D.hamparan_sawah;
/** Jarak ke tepi poligon; negatif kalau di luar. */
function tepiPoligon(p: number[][], x: number, z: number) {
  let dalam = false, d = Infinity;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, zi] = p[i], [xj, zj] = p[j], dx = xj - xi, dz = zj - zi;
    if (zi > z !== zj > z && x < (dx * (z - zi)) / dz + xi) dalam = !dalam;
    const t = Math.max(0, Math.min(1, ((x - xi) * dx + (z - zi) * dz) / (dx * dx + dz * dz || 1)));
    d = Math.min(d, Math.hypot(x - xi - dx * t, z - zi - dz * t));
  }
  return dalam ? d : -d;
}
const PETAK_X = 13, PETAK_Z = 11, PEMATANG = 0.8;
/** Petak sawah di sebuah titik. depth 0 = di atas pematang, 1 = di dasar petak. k = nomor hamparan (100 ke atas: sawah kotak di seberang kali). */
export interface Petak { depth: number; i: number; j: number; k: number; kosong: boolean }
export function paddyCell(x: number, z: number): Petak | null {
  for (let k = 0; k < SAWAH.length; k++) {
    const h = SAWAH[k]; if (x < h.x0 || x > h.x1 || z < h.z0 || z > h.z1) continue;
    const tepi = tepiPoligon(h.p, x, z); if (tepi < 0) continue;
    // garis petak dibengkokkan supaya pematangnya tidak lurus
    const u = x + 3.2 * Math.sin(z * 0.071 + k * 1.7) + 1.3 * Math.sin(z * 0.19), v = z + 3 * Math.sin(x * 0.063 + k * 2.3) + 1.2 * Math.sin(x * 0.17);
    const i = Math.floor(u / PETAK_X), j = Math.floor(v / PETAK_Z), fu = u - i * PETAK_X, fv = v - j * PETAK_Z, d = Math.min(fu, PETAK_X - fu, fv, PETAK_Z - fv, tepi);
    return { depth: Math.max(0, Math.min(1, (d - PEMATANG) / 0.8)), i, j, k, kosong: k === 0 && isFallow(i, j) };
  }
  for (let k = 0; k < PADDIES.length; k++) {
    const p = PADDIES[k], u = x - p.x0, v = z - p.z0;
    if (u >= 0 && v >= 0 && u <= p.nx * CELL + 1 && v <= p.nz * CELL + 1) {
      const cu = u % CELL, cv = v % CELL;
      const du = cu <= 1 ? 0 : Math.min(cu - 1, CELL - cu);
      const dv = cv <= 1 ? 0 : Math.min(cv - 1, CELL - cv);
      return { depth: Math.min(du, dv, 1), i: Math.floor(u / CELL), j: Math.floor(v / CELL), k: 100 + k, kosong: false };
    }
  }
  return null;
}
/** Petak berair tanpa padi di sawah dekat kampung. Tiap petak membawa titik-titik dasarnya. */
export const PETAK_BERAIR: { i: number; j: number; titik: P2[] }[] = [];
{
  const h = SAWAH[0], peta = new Map<string, P2[]>();
  for (let x = h.x0; x <= h.x1; x += 0.75) for (let z = h.z0; z <= h.z1; z += 0.75) { const c = paddyCell(x, z); if (c?.kosong && c.depth >= 1) { const key = `${c.i},${c.j}`; if (!peta.has(key)) peta.set(key, []); peta.get(key)!.push({ x, z }); } }
  for (const [key, titik] of peta) if (titik.length > 40) { const [i, j] = key.split(',').map(Number); PETAK_BERAIR.push({ i, j, titik }); }
}

// ---------- saluran irigasi ----------
const sx0 = Math.min(...SALURAN.x) - 3, sx1 = Math.max(...SALURAN.x) + 3, sz0 = Math.min(...SALURAN.z) - 3, sz1 = Math.max(...SALURAN.z) + 3;
const ruasAir = new Map<number, number[]>();
for (let i = 1; i < SALURAN.x.length; i++) for (let cx = Math.floor((Math.min(SALURAN.x[i - 1], SALURAN.x[i]) - 3) / PETAK); cx <= Math.floor((Math.max(SALURAN.x[i - 1], SALURAN.x[i]) + 3) / PETAK); cx++)
  for (let cz = Math.floor((Math.min(SALURAN.z[i - 1], SALURAN.z[i]) - 3) / PETAK); cz <= Math.floor((Math.max(SALURAN.z[i - 1], SALURAN.z[i]) + 3) / PETAK); cz++) { const k = kunci(cx, cz); if (!ruasAir.has(k)) ruasAir.set(k, []); ruasAir.get(k)!.push(i); }
/** Jarak ke garis tengah saluran, 9 kalau jauh. */
export function keSaluran(x: number, z: number) {
  if (x < sx0 || x > sx1 || z < sz0 || z > sz1) return 9;
  const list = ruasAir.get(kunci(Math.floor(x / PETAK), Math.floor(z / PETAK))); if (!list) return 9;
  let d = 9;
  for (const i of list) {
    const ax = SALURAN.x[i - 1], az = SALURAN.z[i - 1], dx = SALURAN.x[i] - ax, dz = SALURAN.z[i] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    d = Math.min(d, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return d;
}
export const SALURAN_DASAR = -0.55, SALURAN_AIR = -0.24;

/** Saluran induk: parit lebar bertanggul yang mengelilingi desa di utara, barat, dan selatan, tepat di luar batas peta. Hanya di barat kali. */
export const INDUK = { sisi: 117.6, timur: 57.5, air: -0.12, sudut: 9 };
/** Jarak ke garis tengah saluran induk, 99 kalau jauh. */
export function keInduk(x: number, z: number) {
  if (x > INDUK.timur || (x > -104 && Math.abs(z) < 104)) return 99;
  const k = INDUK.sisi - INDUK.sudut, a = -k - x, b = Math.abs(z) - k, d = Math.abs(Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0)) - INDUK.sudut + 0.45 * Math.sin((x + z) * 0.09)); return d < 6 ? d : 99;
}
const halusi = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Letak pintu air, dalam jarak dari pangkal saluran. Di sisi kali (s lebih kecil), dasar dan airnya setinggi kali. */
export const PINTU_AIR = 9;
/** Dasar mulut saluran di antara kali dan pintu air. null = bukan di sana. */
function mulut(x: number, z: number, q: number) {
  if (q > 2.1 || Math.abs(x - riverX(z)) > 24 || dekatDi(SALURAN, x, z).s > PINTU_AIR) return null;
  const k = Math.max(0, Math.min(1, (2.1 - q) / 1.1)); return -1.2 * k * k * (3 - 2 * k);
}
/** Tinggi tanah asli (tanpa jembatan). */
export function terrainHeight(x: number, z: number) {
  const q = keInduk(x, z); if (q > 4.2 || tepiJalan(x, z) < 1.3) return tanahDalam(x, z);
  const tanggul = -0.8 + 1.12 * halusi(1.2, 2.5, q); return q < 3.1 ? tanggul : tanggul + (tanahDalam(x, z) - tanggul) * halusi(3.1, 4.2, q);
}
function tanahDalam(x: number, z: number) {
  const d = Math.abs(x - riverX(z));
  if (d < 9) {
    const t = Math.min(1, (9 - d) / 4), sungai = RIVER_BED * t * t * (3 - 2 * t), q = keSaluran(x, z);
    // mulut saluran menembus tebing kali, tidak terhalang punggung tanah
    return Math.min(sungai, mulut(x, z, q) ?? 0);
  }
  const c = paddyCell(x, z);
  if (c) return PADDY_FLOOR * c.depth;
  // saluran: parit berdasar rata dengan tebing landai; di bawah jalan ia masuk gorong-gorong
  const s = keSaluran(x, z), m = mulut(x, z, s);
  if (m !== null) return m;
  if (s < 1.7 && tepiJalan(x, z) > 0.7) { const t = Math.max(0, Math.min(1, (1.7 - s) / 1.1)); return SALURAN_DASAR * t * t * (3 - 2 * t); }
  return 0;
}
export const onBridge = (x: number, z: number) => Math.abs(z) < 4.6 && Math.abs(x - 72) < 13;
/** Bahan yang diinjak, untuk bunyi langkah dan ban. */
export type Permukaan = 'aspal' | 'paving' | 'beton' | 'keramik' | 'tanah' | 'rumput' | 'lumpur' | 'air';
/** Lantai yang lebih tinggi dari tanah: teras, lantai warung. Boleh berputar mengikuti bangunannya. */
interface Floor { x: number; z: number; rot: number; hw: number; hd: number; h: number; bahan: Permukaan }
const lantai = (t: { x: number; z: number; rot: number }, u: number, v: number, hw: number, hd: number, h: number, bahan: Permukaan): Floor => ({ ...diTapak(t, u, v), rot: t.rot, hw, hd, h, bahan });
const FLOORS: Floor[] = [
  // tikar, keset, dan sajadah: tipis, tetapi telapak harus di atasnya. Ukurannya dari tools/blender/dalam.py dan kamarMbah.ts
  lantai(BUDI, 0.1, -1.3, 1, 0.72, 0.315, 'keramik'), lantai(BUDI, 0, 0.86, 0.35, 0.18, 0.32, 'keramik'),
  lantai({ ...diTapak(BUDI, SAJADAH.u, SAJADAH.v), rot: TEMPAT.musala.rot + Math.PI }, 0, 0, 0.29, 0.56, 0.316, 'keramik'),
  lantai(TEMPAT.musala, 0, -0.86, 3.62, 2.27, 0.417, 'keramik'), lantai(TEMPAT.musala, 0, -3.92, 0.36, 0.6, 0.414, 'keramik'),
  lantai(BUDI, (KAMAR_MBAH.u0 + KAMAR_MBAH.u1) / 2, -4.4, 1.45, 1.35, 0.3, 'keramik'),
  ...[...HOUSES, ...RUMAH_PASAR].flatMap((q) => [lantai(q, 0, 0, 3.6, 3.25, 0.3, 'keramik'), lantai(q, 0, 3.5, 0.85, 0.27, 0.15, 'beton')]),
  lantai(TEMPAT.warung, DINGKLIK.u, DINGKLIK.v, DINGKLIK.w / 2, DINGKLIK.d / 2, 0.18 + DINGKLIK.h, 'beton'), lantai(TEMPAT.warung, 0, 0.15, 3.2, 2.75, 0.18, 'beton'), ...[-1.2, 1.3].map((u) => lantai(TEMPAT.rental, u, -0.6, 1, 0.65, 0.226, 'beton')) /* karpetnya */, lantai(TEMPAT.rental, 0, 0, 3.5, 3.2, 0.2, 'beton'),
  lantai(TEMPAT.musala, 0, 0, 4.45, 4.45, 0.4, 'keramik'), lantai(TEMPAT.musala, 0, 4.65, 1.5, 0.2, 0.26, 'beton'), lantai(TEMPAT.musala, 0, 5, 1.5, 0.18, 0.13, 'beton'),
  ...Object.values(PUSAT).map((q) => lantai(q, 0, 0, q.w / 2, q.d / 2, 0.25, 'keramik')),
  ...[HALTE, { x: PLACES.halteKota.x, z: -7, rot: 0 }].map((q) => lantai(q, 0, 0, 2.55, 1.15, 0.16, 'beton')),
  ...[DERMAGA.jalan, DERMAGA.lantai].map((q) => ({ x: q.x, z: q.z, rot: 0, hw: q.w / 2, hd: q.d / 2, h: DERMAGA.h, bahan: 'beton' as const })),
  ...ROADS.map((q) => ({ x: q.x, z: q.z, rot: 0, hw: q.w / 2, hd: q.d / 2, h: 0.06, bahan: 'aspal' as const })),
];
/** Lantai yang ukurannya baru diketahui saat bangunannya dibuat, misalnya lempeng semen kios pasar. */
export function catatLantai(t: { x: number; z: number; rot: number }, w: number, d: number, h: number, bahan: Permukaan) { FLOORS.push(lantai(t, 0, 0, w / 2, d / 2, h, bahan)); }
function lantaiDi(x: number, z: number) {
  for (const f of FLOORS) {
    if (Math.abs(x - f.x) > f.hw + f.hd || Math.abs(z - f.z) > f.hw + f.hd) continue;
    const { u, v } = keTapak(f, x, z); if (Math.abs(u) < f.hw && Math.abs(v) < f.hd) return f;
  }
  return null;
}
/** Bahu tanah yang digambar menanjak ke tepi aspal (aspal.ts), selebar setengah jalan sampai BAHU_ASPAL dari garis tengahnya. */
export const BAHU_ASPAL = 3.55;
function bahuAspal(x: number, z: number) {
  const naik = (jarak: number, puncak: number) => puncak * Math.max(0, Math.min(1, (BAHU_ASPAL - jarak) / (BAHU_ASPAL - DESA.lebar / 2)));
  if (x > 78 && x < 350 && Math.abs(z) < BAHU_ASPAL) return naik(Math.abs(z), 0.06);
  const q = diJalan(x, z, (j) => j === DESA); return q ? naik(q.jarak, TINGGI_JALAN.aspal) : 0;
}
/** Tepi jalan yang menonjol (kanstin), dicatat per petak 6 cm dari bentuk yang benar-benar digambar, supaya kaki berdiri di atasnya. */
const SEL = 0.06, TEPI = new Map<number, number>(), sel = (i: number, j: number) => i * 1e5 + j;
export function catatTepi(titik: ArrayLike<number>) {
  for (let i = 0; i < titik.length; i += 9) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = Array.from({ length: 9 }, (_, k) => titik[i + k]), D = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(D) < 1e-7 || Math.max(ay, by, cy) < 0.07) continue;
    for (let p = Math.floor(Math.min(ax, bx, cx) / SEL); p <= Math.ceil(Math.max(ax, bx, cx) / SEL); p++) for (let q = Math.floor(Math.min(az, bz, cz) / SEL); q <= Math.ceil(Math.max(az, bz, cz) / SEL); q++) {
      const x = p * SEL, z = q * SEL, u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / D, v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / D; if (u < -0.05 || v < -0.05 || u + v > 1.05) continue;
      const y = u * ay + v * by + (1 - u - v) * cy, k = sel(p, q); if (y > (TEPI.get(k) ?? 0.02)) TEPI.set(k, Math.min(y, 0.16));
    }
  }
}
/** Tinggi pijakan pemain. */
export function walkHeight(x: number, z: number) {
  const y = dasar(x, z), t = TEPI.size ? TEPI.get(sel(Math.round(x / SEL), Math.round(z / SEL))) : undefined; return t !== undefined && t > y ? t : y;
}
function dasar(x: number, z: number) {
  if (onBridge(x, z)) return 0.08;
  const g = gutterHeight(x, z); if (g !== null) return g;
  const f = lantaiDi(x, z); if (f) return f.bahan === 'aspal' ? f.h - lubangAspal(1, x, z) : f.h;
  const t = polisiTidur(x, z); if (t !== null) return t;
  const j = jalanDi(x, z); if (j === DESA) return TINGGI_JALAN.aspal - lubangAspal(0, x, z); if (j?.jenis === 'paving') return TINGGI_JALAN.paving; // jalan tanah hanya warna di tanah, jadi pijakannya tanah itu sendiri
  if (diMulut(x, z)) return TINGGI_JALAN.paving;
  const tanah = terrainHeight(x, z); return tanah > -0.03 ? Math.max(tanah, bahuAspal(x, z)) : tanah;
}
/** Bahan yang diinjak pemain. Urutannya sama dengan walkHeight. */
export function permukaan(x: number, z: number): Permukaan {
  if (onBridge(x, z) || gutterHeight(x, z) !== null) return 'beton';
  const f = lantaiDi(x, z); if (f) return f.bahan;
  const j = jalanDi(x, z); if (j) return j.jenis === 'aspal' || j.jenis === 'paving' ? j.jenis : 'tanah';
  if (diMulut(x, z)) return 'paving';
  const c = paddyCell(x, z); if (c) return c.depth > 0.5 ? 'lumpur' : 'tanah';
  if (terrainHeight(x, z) < -0.24) return 'air'; // di bawah muka air saluran
  if (inYard(x, z)) return 'tanah';
  return tepiPasar(x, z) < 0 || RUMAH_PASAR.some((h) => dalam(h, x, z, 1.5, 1.8)) ? 'tanah' : 'rumput';
}
