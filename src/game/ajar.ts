import type { Input } from '../core/input';
import type { Player } from '../actors/player';
import type { Hud } from '../ui/hud';
import { inGutter, type P2 } from '../world/layout';
import { ikuti, layar, tulisanTombol, type Aksi } from '../core/setelan';
import { sedang } from './misi';
import { sedangAyam, senterBaru } from './mengajar';
import { alasan } from './roda';
import type { GameState } from './state';

// Pengenalan tombol: tiap petunjuk muncul saat tombolnya memang dibutuhkan, dan hilang begitu pemain melakukannya.
export type Pelajaran = 'jalan' | 'kamera' | 'lari' | 'lompat' | 'peta' | 'buku' | 'tas' | 'roda' | 'pakai' | 'rodaJagung' | 'pakaiJagung' | 'senter' | 'naik' | 'kayuh' | 'ngebut' | 'rem';
const T = tulisanTombol, ARAH: Aksi[] = ['maju', 'kiri', 'mundur', 'kanan'];
const ISI: Record<Pelajaran, () => [tombol: string, kata: string][]> = {
  jalan: () => [[ARAH.map(T).join(' '), 'jalan']],
  kamera: () => [['Mouse', 'lihat sekitar']],
  lari: () => [[T('lari'), 'tahan untuk lari']],
  lompat: () => [[T('lompat'), 'lompat keluar dari selokan']],
  peta: () => [[T('peta'), 'buka peta']],
  buku: () => [[T('buku'), 'buka Buku Tulis']],
  tas: () => [[T('tas'), 'buka tas']],
  roda: () => [[T('mainan'), 'tahan, arahkan, lalu lepas untuk memilih mainan']],
  pakai: () => [['Klik kiri', 'pakai yang di tangan']],
  rodaJagung: () => [[`Tahan ${T('mainan')}`, 'arahkan ke jagung, lalu lepas']],
  pakaiJagung: () => [['Klik kiri', 'tebar jagungnya']],
  senter: () => [[`Tahan ${T('mainan')}`, 'arahkan ke senter, lalu lepas']],
  naik: () => [[T('interaksi'), 'naik sepeda']],
  kayuh: () => [[[T('maju'), T('kiri'), T('kanan')].join(' '), 'kayuh dan belok']],
  ngebut: () => [[T('lari'), 'tahan untuk ngebut']],
  rem: () => [[T('mundur'), 'rem']],
};
const ISI_SENTUH: Record<Pelajaran, [tombol: string, kata: string][]> = {
  jalan: [['Jempol kiri', 'geser untuk jalan']],
  kamera: [['Sisi kanan', 'geser untuk lihat sekitar']],
  lari: [['Dorong penuh', 'untuk lari']],
  lompat: [['B', 'untuk lompat keluar dari selokan']],
  peta: [['Ketuk peta', 'untuk membukanya']],
  buku: [['Ketuk tugas', 'untuk membuka Buku Tulis']],
  tas: [['Ketuk tas', 'untuk melihat isinya']],
  roda: [['Tahan tombol mainan', 'lalu geser untuk memilih']],
  pakai: [['Ketuk tombol mainan', 'untuk memakainya']],
  rodaJagung: [['Tahan tombol mainan', 'geser ke jagung, lalu lepas']],
  pakaiJagung: [['Ketuk tombol mainan', 'untuk menebar jagung']],
  senter: [['Tahan tombol mainan', 'geser ke senter, lalu lepas']],
  naik: [['A', 'untuk naik sepeda']],
  kayuh: [['Jempol kiri', 'geser untuk mengayuh dan belok']],
  ngebut: [['Dorong penuh', 'untuk ngebut']],
  rem: [['Tarik ke bawah', 'untuk mengerem']],
};
/** Lama pemain harus melakukannya (detik, atau radian untuk kamera) sampai dianggap bisa. */
const CUKUP: Record<Pelajaran, number> = { jalan: 1.2, kamera: 0.9, lari: 1, lompat: 0.01, peta: 0.01, buku: 0.01, tas: 0.01, roda: 0.01, pakai: 0.01, rodaJagung: Infinity, pakaiJagung: Infinity, senter: Infinity, naik: 0.01, kayuh: 2, ngebut: 1, rem: 0.4 };
/** Petunjuk yang tidak mendesak menyerah setelah selama ini (detik). */
const SABAR = 14, TERSESAT = 25;
/** Petunjuk untuk satu mainan: diminta tugasnya, jadi tidak menyerah. Yang sudah bisa rodanya baru diingatkan kalau lama diam. */
const DASAR: Partial<Record<Pelajaran, Pelajaran>> = { rodaJagung: 'roda', pakaiJagung: 'pakai', senter: 'roda' };
/** Tulisan petunjuknya menurut alat yang sedang dipakai, juga untuk halaman "Cara main". */
export const petunjuk = (p: Pelajaran) => (layar.sentuh ? ISI_SENTUH[p] : ISI[p]());
/** Setelah dipakai sebanyak ini, tulisan sebuah interaksi tinggal tombolnya. */
const HAFAL = 2;
/** Yang menyangkut uang atau mengakhiri hari selalu ditulis lengkap. */
const PENTING = /Rp|[Tt]idur/;

export class Ajar {
  private kini: Pelajaran | null = null; private t = 0; private maju = 0; private yaw = 0; private jauh = 0; private dekat = Infinity; private kunciTujuan = '';
  constructor(private a: { s: () => GameState; hud: Hud; input: Input; player: Player }) { ikuti(() => this.tulis()); }
  /** Farel sedang memegang mainan, dan ada yang bisa dipilih di Roda Mainan. */
  pegang = false; adaMainan = false; private diam = 0; private minta: Pelajaran | undefined; private roda = false;
  /** Roda Mainan sedang terbuka: petunjuk di bawah mengalah pada tulisan di tengah roda. */
  set rodaBuka(v: boolean) { if (v === this.roda) return; this.roda = v; this.tulis(); }
  /** Mainan yang sedang dicari di roda, supaya bagiannya berkedip. */
  get cari() { return this.kini === 'rodaJagung' || this.minta === 'rodaJagung' ? 'jagung' as const : this.kini === 'senter' ? 'senter' as const : undefined; }
  sudah(p: Pelajaran) { return !!this.a.s().ajar[p]; }
  bisa(p: Pelajaran) { this.a.s().ajar[p] = 1; if (this.kini === p) this.ganti(null); }
  private ganti(p: Pelajaran | null) { this.kini = p; this.t = this.maju = 0; if (p) this.a.s().ajar[`m:${DASAR[p] ?? p}`] = 1; this.tulis(); }
  private tulis() { const p = this.roda ? null : this.kini; this.a.hud.ajar(p && petunjuk(p)); }

  /** `bebas` = pemain sedang menggerakkan Farel. `minta` = pelajaran yang diminta kegiatan yang sedang berjalan. */
  update(dt: number, bebas: boolean, minta: Pelajaran | undefined, tujuan: P2 | null) {
    const { input, player: p } = this.a, s = this.a.s(), putar = Math.abs(input.yaw - this.yaw); this.yaw = input.yaw;
    if (minta !== this.minta) { this.minta = minta; this.diam = 0; } if (!bebas) { if (this.kini) this.ganti(null); return; }
    const mau = this.pilih(dt, minta, tujuan); if (mau !== this.kini) this.ganti(mau);
    const k = this.kini; if (!k) return; this.t += dt;
    const jalan = !p.riding && p.speed > 0.6 && ARAH.some((q) => input.held(q));
    if (k === 'jalan' || k === 'lari') { if (jalan && (k === 'jalan' || input.held('lari'))) this.maju += dt; } else if (k === 'kamera') { if (!layar.sentuh || input.memutar) this.maju += Math.min(putar, 0.3); } else if (k === 'lompat' && input.hit('lompat')) this.maju = 1;
    if (k === 'naik' ? p.riding : p.riding && p.speed > 0.6 && (k === 'kayuh' ? ARAH.some((q) => input.held(q)) : k === 'ngebut' ? input.held('lari') : k === 'rem' && input.held('mundur'))) this.maju += dt;
    if (this.maju >= CUKUP[k]) return this.bisa(k);
    if ((k === 'kamera' || k === 'peta' || k === 'buku' || k === 'tas' || k === 'roda' || k === 'pakai' || k === 'senter') && this.t > SABAR) s.ajar[k] = 1;
  }
  private pilih(dt: number, minta: Pelajaran | undefined, tujuan: P2 | null): Pelajaran | null {
    const p = this.a.player, s = this.a.s(), perlu = (q: Pelajaran) => !this.sudah(q);
    if (minta === 'rodaJagung' || minta === 'pakaiJagung') { this.diam += dt; return perlu(DASAR[minta]!) || this.diam > SABAR ? minta : null; }
    if (minta) return perlu(minta) ? minta : null;
    if (perlu('lompat') && !p.riding && p.pos.y < -0.12 && inGutter(p.pos.x, p.pos.z)) return 'lompat';
    if (sedang(s, 'turunBus', 'ojek')) return perlu('jalan') ? 'jalan' : perlu('kamera') ? 'kamera' : null;
    // tersesat: lama sekali tidak bertambah dekat ke tujuan
    const kunci = JSON.stringify(s.misi); if (kunci !== this.kunciTujuan) { this.kunciTujuan = kunci; this.dekat = Infinity; this.jauh = 0; }
    if (perlu('peta') && tujuan) {
      const d = Math.hypot(tujuan.x - p.pos.x, tujuan.z - p.pos.z); if (d < this.dekat - 2) { this.dekat = d; if (this.kini !== 'peta') this.jauh = 0; } else if (d > 25) this.jauh += dt;
      if (this.jauh > TERSESAT) return 'peta';
    }
    if (perlu('tas') && (sedang(s, 'turunBus', 'nyasar') || s.ikan || s.kepiting || s.bekal.length) && !p.riding) return 'tas';
    if (sedangAyam(s)) return null; // diajarkan di depan ayamnya
    if (senterBaru(s) && !this.pegang && !p.riding && perlu('senter') && !alasan(s, 'senter', { dalam: false, sepeda: false, makan: false })) return 'senter';
    if (this.pegang && perlu('pakai')) return 'pakai'; if (this.adaMainan && perlu('roda') && !p.riding) return 'roda';
    return perlu('buku') && !!s.tamat.anakKota ? 'buku' : null;
  }

  /** Tulisan tombol interaksi sudah hafal, jadi cukup tombolnya. */
  hafal(label: string) { return !PENTING.test(label) && (this.a.s().ajar[`e:${label}`] ?? 0) >= HAFAL; }
  pakai(label: string) { const a = this.a.s().ajar, k = `e:${label}`; if (!PENTING.test(label) && (a[k] ?? 0) < HAFAL) a[k] = (a[k] ?? 0) + 1; }
}
