// Cara sopir bereaksi terhadap Farel di jalan, dan hitungan tabrakannya. Tanpa Three.js, supaya bisa diuji tools/cek-seberang.mjs.
// Semua jarak dalam kerangka kendaraan: `depan` = sejauh apa di depannya, `samping` = ke kanan garis tengah jalan.

/** Lama sopir sadar ada orang (detik), dan rem terkuatnya (m/detik²). */
export const REAKSI = 0.35, REM = 11;
/** Jarak berhenti dari orang, supaya masih bisa memutar. */
const SELA = 2.4, HALUS = 4.5, PANJANG_SERONG = 4.5;
/** Menunggu selama ini (detik) sebelum mengomel, mengomel lagi, lalu memutar. */
export const SABAR = [2, 5, 9] as const;
/** Laju benturan (m/detik) yang membuat jatuh, dan yang membuat terluka. */
export const JATUH = 2, LUKA = 5;
/** Menabrak kendaraan yang sedang berhenti: laju Farel yang membuatnya jatuh, dan yang membuatnya terluka. */
const HANTAM = 7, HANTAM_KERAS = 11;
/** Menyerempet dihitung sekian bagian dari laju kendaraannya. */
const GESEK = 0.22;

export type Akibat = 'dorong' | 'jatuh' | 'luka';
export type Reaksi = 'klakson' | 'omel1' | 'omel2' | 'omel3' | 'makasih';
/** Laju terbesar yang masih bisa berhenti halus dalam `jarak`, atau menyamai `laju` orang di depannya. */
const lajuAman = (jarak: number, laju = 0) => Math.sqrt(laju * laju + 2 * HALUS * Math.max(0, jarak));
const halus = (u: number) => u * u * (3 - 2 * u), jepit = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export interface Farel { /** Di depan titik tengah kendaraan (m). */ depan: number; samping: number; /** Lajunya searah kendaraan dan ke samping. */ maju: number; geser: number; /** Lingkaran badannya: [maju, samping, jari-jari] dari titik di atas. */ lingkar: [number, number, number][]; naik: boolean }
export interface Keadaan {
  farel: Farel | null; /** Letak sampingnya sekarang, dan lajur asalnya. */ lajur: number; max: number; gas: number;
  /** Jarak bemper ke garis berhenti zebra yang harus ditunggu; null = tidak ada yang menunggu. */ zebra: number | null; /** Melewati zebra yang ada orangnya: pelan. */ pelan: boolean;
  /** Kendaraan di depannya: jarak bemper ke bemper, dan lajunya. */ muka: [number, number] | null; /** Lajur sebelah kosong. */ lega: boolean;
}

/** Satu kendaraan di jalan. `antre` = sudah sampai ujung, dan baru masuk lagi setelah kendaraan terdekat searahnya sejauh ini (m). */
export interface DiJalan { u: number; dir: number; sopir: Sopir; hilang?: boolean; antre: number | null }
/** Yang harus dijaga jaraknya di depan `c`: [bemper ke bemper, lajunya], dan apakah lajur sebelah kosong untuk memutar. */
export function sekitar(c: DiJalan, semua: DiJalan[]): { muka: [number, number] | null; lega: boolean } {
  let muka: [number, number] | null = null, lega = true; const S = c.sopir, dekat = (sela: number, v: number) => { if (!muka || sela < muka[0]) muka = [sela, v]; }, serong = (s: Sopir) => s.lewat || s.geser > 0.3;
  for (const o of semua) if (o !== c && o.antre === null) {
    const a = (o.u - c.u) * c.dir, sela = a - S.P - o.sopir.P;
    if (o.dir === c.dir) { if (a > 0 || (a === 0 && semua.indexOf(o) < semua.indexOf(c))) dekat(sela, o.sopir.v); }
    else { if (a > -4 && a < 58) lega = false; if (a > 0 && sela < 40) { if (serong(o.sopir)) dekat(sela - 16, 0); else if (serong(S)) dekat(sela - 0.5, 0); } } // yang memutar didahulukan dan diberi ruang
  }
  return { muka, lega };
}
/** Sampai di ujung: kembali ke awal, tetapi menunggu dulu sampai jalannya kosong. Mengembalikan true saat ia baru berpindah. */
export function ujungJalan(c: DiJalan, semua: DiJalan[], panjang: number, acak = Math.random, /** Letak ujung baratnya. */ mula = 0): boolean {
  const awal = c.dir > 0 ? mula : panjang;
  if (c.antre === null) { if (c.u >= mula && c.u <= panjang) return false; c.u = awal; c.antre = 14 + acak() * 26; c.sopir.v = 0; return true; }
  if (semua.every((o) => o === c || o.dir !== c.dir || o.antre !== null || (o.u - awal) * c.dir > c.antre!)) { c.antre = null; c.hilang = true; c.sopir.v = 6; }
  return false;
}

export class Sopir {
  v: number; sabar = 0; private lihat = 0; private tahap = 0; private serong = 0; lewat = false; private diklakson = false;
  /** `P` dan `L` = separuh panjang dan separuh lebar badannya, `pindah` = sejauh apa bergeser saat memutar. */
  readonly P: number; readonly L: number; private pindah: number;
  constructor(P: number, L: number, pindah: number, v: number) { this.P = P; this.L = L; this.pindah = pindah; this.v = v; }
  /** Pergeseran dari lajurnya, ke arah lajur sebelah. */
  get geser() { return this.pindah * halus(this.serong); }
  /** Kemiringan arahnya saat bergeser (m ke samping per m maju). */
  get miring() { const u = this.serong; return this.v < 0.05 || u <= 0 || u >= 1 ? 0 : ((this.lewat ? 1 : -1) * this.pindah * 6 * u * (1 - u)) / PANJANG_SERONG; }
  /** Lajur yang akan dipakai saat bempernya sampai di Farel. */
  private lajurNanti(lajur: number, jarak: number, lewat: boolean) { return lajur - Math.sign(lajur) * this.pindah * halus(jepit(this.serong + ((lewat ? 1 : -1) * Math.max(0, jarak)) / PANJANG_SERONG, 0, 1)); }
  private menghalangi(f: Farel, x: number, sela: number) {
    return f.lingkar.some(([, s, r]) => { const a = f.samping + s - x, b = a + jepit(f.geser * 0.45, -4, 4), d = a * b < 0 ? 0 : Math.min(Math.abs(a), Math.abs(b)); return d < this.L + r + sela; });
  }
  maju(dt: number, k: Keadaan): Reaksi | null {
    const f = k.farel; let batas = k.max, reaksi: Reaksi | null = null;
    const ujung = f ? Math.min(...f.lingkar.map(([m, , r]) => f.depan + m - r)) - this.P : 99, belakang = f ? Math.max(...f.lingkar.map(([m, , r]) => f.depan + m + r)) + this.P : -99;
    const ancam = !!f && belakang > 0 && ujung < 16 && this.menghalangi(f, this.lajurNanti(k.lajur, ujung, this.lewat), this.lewat ? 0.22 : 0.4);
    if (ancam) {
      if (this.lihat === 0 && this.v > 3.5 && ujung < 11) { reaksi = 'klakson'; this.diklakson = true; }
      this.lihat += dt; const aman = lajuAman(ujung - SELA, Math.max(0, f!.maju));
      if (this.lihat > REAKSI || this.v < 4.2) batas = Math.min(batas, aman); // yang sudah pelan sudah melihatnya
      if (!this.diklakson && this.v > 3.5 && ujung < 9) { reaksi = 'klakson'; this.diklakson = true; }
    } else { this.lihat = 0; if (!f || ujung > 16 || belakang < 0) this.diklakson = false; }
    if (k.zebra !== null && k.zebra > -0.2) batas = Math.min(batas, lajuAman(k.zebra)); if (k.pelan) batas = Math.min(batas, 3.6);
    if (k.muka) { const [sela, laju] = k.muka, jaga = 1.6 + this.v * 0.9; batas = Math.min(batas, sela < jaga ? laju * jepit(sela / jaga, 0, 1) : lajuAman(sela - jaga, laju)); } // makin kencang makin jauh jaraknya; yang kedekatan melambat sampai renggang lagi
    if (this.lewat) batas = Math.min(batas, 3);
    this.v = batas > this.v ? Math.min(batas, this.v + Math.min((k.max - this.v) * 1.2 + 0.2, k.gas) * dt) : Math.max(batas, this.v - REM * dt); if (this.v < 0.02) this.v = 0;

    // kesabaran: hanya berkurang kalau benar-benar berhenti karena Farel, bukan karena antre
    const dihadang = ancam && this.v < 0.6 && ujung < SELA + 1.5 && k.zebra === null; this.sabar = dihadang ? this.sabar + dt : Math.max(0, this.sabar - dt * 2);
    if (dihadang && this.tahap < 3 && this.sabar >= SABAR[this.tahap]) { this.tahap++; reaksi = `omel${this.tahap}` as Reaksi; }
    if (this.tahap && !ancam && !this.lewat) { if (this.v > 0.3) { reaksi ??= 'makasih'; this.tahap = 0; this.sabar = 0; } }
    if (this.lewat) { if (ancam && this.v === 0) { this.lewat = false; this.sabar = SABAR[1]; } else if (belakang < -1.2 || !f) { this.lewat = false; this.tahap = 0; this.sabar = 0; } }
    if (f && dihadang && this.sabar >= SABAR[2] && k.lega && !this.lewat && !this.menghalangi(f, this.lajurNanti(k.lajur, ujung, true), 0.22)) this.lewat = true;
    this.serong = jepit(this.serong + ((this.lewat ? 1 : -1) * this.v * dt) / PANJANG_SERONG, 0, 1);
    return reaksi;
  }
  /** Sentuhan dengan badan kendaraan: sejauh apa Farel harus keluar (kerangka kendaraan), dan akibatnya. */
  sentuh(f: Farel, x: number): { maju: number; samping: number; akibat: Akibat | null; laju: number } | null {
    let hasil: { maju: number; samping: number; laju: number } | null = null, dalam = 0;
    for (const [m, s, r] of f.lingkar) {
      const a = f.depan + m, b = f.samping + s - x, da = a - jepit(a, -this.P, this.P), db = b - jepit(b, -this.L, this.L), d = Math.hypot(da, db); let na: number, nb: number, masuk = r - d;
      if (d > 1e-4) { na = da / d; nb = db / d; } else { const p = this.P - Math.abs(a), l = this.L - Math.abs(b); na = p < l ? Math.sign(a) || 1 : 0; nb = p < l ? 0 : Math.sign(b) || 1; masuk = r + Math.min(p, l); }
      if (masuk <= dalam) continue; dalam = masuk;
      // yang berjalan kaki tidak terluka oleh langkahnya sendiri; yang naik kendaraan dihitung dari selisih lajunya
      const datang = f.naik ? (this.v - f.maju) * na - f.geser * nb : this.v * na, gesek = this.v > 0.4 ? Math.abs((this.v - (f.naik ? f.maju : 0)) * nb) * GESEK : 0;
      hasil = { maju: na * masuk, samping: nb * masuk, laju: Math.max(0, datang) + gesek };
    }
    if (!hasil) return null; const diam = this.v < 0.4, [j, l] = diam ? [HANTAM, HANTAM_KERAS] : [JATUH, LUKA];
    return { ...hasil, akibat: diam && !f.naik ? null : hasil.laju >= l ? 'luka' : hasil.laju >= j ? 'jatuh' : !diam && hasil.laju > 0.5 ? 'dorong' : null };
  }
}
