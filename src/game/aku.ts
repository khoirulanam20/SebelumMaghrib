// Tokoh pemain: penampilannya bisa diganti, namanya tetap. Murni data, ikut tersimpan di kaleng. Gambarnya ada di actors/wardrobe.ts.
interface Opsi { nama: string; /** Warna contoh di layar cermin. */ warna?: string; /** Belum ditawarkan di layar cermin. Kaleng lama yang memakainya tetap terbuka. */ nanti?: true }
/** Nama pilihan tersimpan di kaleng: jangan diganti. Pilihan yang tidak dikenal kembali ke bawaan. */
export const PILIHAN = {
  kulit: { k1: { nama: 'Kuning langsat', warna: '#ffd0a6' }, k2: { nama: 'Hangat', warna: '#fab583' }, k3: { nama: 'Sawo matang', warna: '#e9a470' }, k4: { nama: 'Cokelat', warna: '#cf8a5a' }, k5: { nama: 'Cokelat tua', warna: '#a5673f' }, k6: { nama: 'Gelap', warna: '#77492f' } },
  rambut: { jabrik: { nama: 'Jabrik' }, pendek: { nama: 'Pendek' }, cepak: { nama: 'Cepak' }, kribo: { nama: 'Kribo' }, bob: { nama: 'Sebahu' }, kuncir: { nama: 'Kuncir kuda', nanti: true }, cepol: { nama: 'Cepol', nanti: true }, kerudung: { nama: 'Kerudung', nanti: true } },
  warnaRambut: { cokelat: { nama: 'Hitam kecokelatan', warna: '#4a3734' }, hitam: { nama: 'Hitam', warna: '#2e2528' }, terang: { nama: 'Cokelat', warna: '#6b4531' }, matahari: { nama: 'Kemerahan kena matahari', warna: '#8f5530' } },
  mata: { biasa: { nama: 'Biasa' }, besar: { nama: 'Bulat besar' }, lentik: { nama: 'Lentik' }, sayu: { nama: 'Mengantuk' }, tajam: { nama: 'Tajam' } },
  alis: { biasa: { nama: 'Biasa' }, tebal: { nama: 'Tebal' }, tipis: { nama: 'Tipis' }, datar: { nama: 'Datar' }, tinggi: { nama: 'Melengkung' } },
  mulut: { terbuka: { nama: 'Senyum lebar' }, tipis: { nama: 'Senyum tipis' }, miring: { nama: 'Senyum miring' }, datar: { nama: 'Datar' }, ompong: { nama: 'Ompong satu' } },
  baju: { mobil: { nama: 'Raglan mobil' }, bintang: { nama: 'Kaus bintang' }, nomor: { nama: 'Kaus bola nomor 10' }, garis: { nama: 'Kaus garis' }, saku: { nama: 'Kaus saku' }, dino: { nama: 'Kaus dinosaurus' }, bunga: { nama: 'Kaus bunga' }, hijau: { nama: 'Raglan hijau' } },
  bawahan: { hijau: { nama: 'Celana hijau' }, jin: { nama: 'Celana jin' }, krem: { nama: 'Celana krem' }, merah: { nama: 'Celana merah' }, hitam: { nama: 'Celana hitam' }, rokMerahMuda: { nama: 'Rok merah muda', nanti: true }, rokJin: { nama: 'Rok jin', nanti: true }, rokMerah: { nama: 'Rok merah', nanti: true } },
  alas: { sandalBiru: { nama: 'Sandal jepit biru' }, sandalCokelat: { nama: 'Sandal cokelat' }, sandalMerah: { nama: 'Sandal jepit merah' }, sepatuHitam: { nama: 'Sepatu hitam' }, sepatuMerah: { nama: 'Sepatu merah' }, sepatuCokelat: { nama: 'Sepatu cokelat' } },
  aksesori: { tanpa: { nama: 'Tidak pakai' }, kacamata: { nama: 'Kacamata' }, topi: { nama: 'Topi' }, topiBalik: { nama: 'Topi dibalik' }, peci: { nama: 'Peci' }, bando: { nama: 'Bando', nanti: true } },
  tas: { biru: { nama: 'Tas biru' }, merah: { nama: 'Tas merah' }, cokelat: { nama: 'Tas cokelat' }, tanpa: { nama: 'Tidak pakai' } },
} satisfies Record<string, Record<string, Opsi>>;
export type Bagian = keyof typeof PILIHAN;
export type Gender = 'laki' | 'perempuan';
export type Aku = { nama: string; gender: Gender } & { [K in Bagian]: keyof (typeof PILIHAN)[K] };
export const BAGIAN = Object.keys(PILIHAN) as Bagian[];
/** Yang ditawarkan di layar cermin. */
export const opsi = (b: Bagian) => (Object.entries(PILIHAN[b]) as [string, Opsi][]).filter(([, o]) => !o.nanti);
export const namaOpsi = (b: Bagian, id: string) => (PILIHAN[b] as Record<string, Opsi>)[id].nama;

/** Nama tokohnya tetap, karena dialognya direkam dengan nama ini. */
export const NAMA = 'Farel';
export const BAWAAN_AKU: Record<Gender, Aku> = {
  laki: { nama: NAMA, gender: 'laki', kulit: 'k2', rambut: 'jabrik', warnaRambut: 'cokelat', mata: 'biasa', alis: 'biasa', mulut: 'terbuka', baju: 'mobil', bawahan: 'hijau', alas: 'sandalBiru', aksesori: 'tanpa', tas: 'biru' },
  perempuan: { nama: NAMA, gender: 'perempuan', kulit: 'k2', rambut: 'kuncir', warnaRambut: 'cokelat', mata: 'lentik', alis: 'tipis', mulut: 'terbuka', baju: 'bunga', bawahan: 'rokMerahMuda', alas: 'sandalMerah', aksesori: 'tanpa', tas: 'merah' },
};
/** Baca dari kaleng. Isian yang hilang atau tidak dikenal diganti bawaan, jadi kalengnya tetap bisa dibuka. */
export function bacaAku(v: unknown): Aku {
  const d = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>, g: Gender = d.gender === 'perempuan' ? 'perempuan' : 'laki';
  const a = { ...BAWAAN_AKU[g] } as Record<string, string>;
  for (const b of BAGIAN) { const x = d[b]; if (typeof x === 'string' && Object.hasOwn(PILIHAN[b], x)) a[b] = x; }
  return a as unknown as Aku;
}

/** Nama yang diteriakkan dari jauh: Farel menjadi FAREEEL, Agus menjadi AGUUUS. */
export function teriak(nama: string) { const n = nama.split(' ')[0].toUpperCase(), i = Math.max(...[...'AIUEO'].map((v) => n.lastIndexOf(v))); return i < 0 ? n : n.slice(0, i) + n[i].repeat(3) + n.slice(i + 1); }
/** Isi {nama} dan {TERIAK} di teks dialog. */
export const sebut = (teks: string, a: Aku) => teks.replaceAll('{nama}', a.nama).replaceAll('{TERIAK}', teriak(a.nama));
