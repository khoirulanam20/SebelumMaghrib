import type { Player } from '../actors/player';
import type { Pose } from '../actors/character';
import { suaraDialog } from '../core/audio';
import type { Hud } from '../ui/hud';
import { resolveCircle } from '../world/collision';
import type { P2 } from '../world/layout';
import type { Orang } from './kegiatan/jenis';
import { Pemeran, bacaan } from './pemeran';
import { cariRute, diRute, lewatKering, sama, titikRute } from './rute';
import type { Geser } from './sisih';
import type { GameState } from './state';
import type { Tokoh } from './tokoh';

// Seseorang yang berjalan di depan dan diikuti Farel. Tidak ada gagal: kalau Farel tertinggal, ia menunggu dan melambai.
type Obrolan = [jeda: number, siapa: string, teks: string][];
export interface Panduan {
  siapa: Tokoh; dari: P2; ke: P2; /** Sambil menggiring bola. */ bola?: boolean;
  /** Berjalan sejauh ini (m) dari tengah jalan desa. */ bahu?: number;
  /** Berhenti dulu di tempat-tempat ini sebelum sampai, menghadap `yaw` selama `lama` detik. `mundur` = melangkah mundur sampai ke sana. */
  singgah?: { di: P2; yaw: number; lama: number; mundur?: boolean }[];
  /** Obrolan sambil jalan: [jeda sebelumnya (detik), siapa, kalimat]. */ kata: Obrolan; /** Obrolan pengganti menurut apa yang sudah terjadi. */ kataLain?: (s: GameState) => Obrolan | null;
}
/** Jarak (m) Farel dianggap tertinggal, jarak ia dianggap menyusul lagi, dan jarak yang dijaga orang di depan. */
const TERTINGGAL = 10, MENYUSUL = 5.5, DEPAN = 2.6;
/** Paling lama menunggu di tepi jalan raya (detik). Sesudah itu ia menyeberang, dan tetap dianggap menyeberang sejauh sekian meter. */
export const SABAR = 8; const /** Kalau Farel sudah di seberang duluan. */ SABAR_SUSUL = 2, SEBERANG = 4; /** Berhenti sekian meter sebelum aspal, jadi tidak terserempet kendaraan yang lewat. */ export const TEPI = 1.6;
/** Laju paling kencang. Teman sebaya sedikit di atas lari Farel (6,2), jadi yang diikuti tidak pernah kalah cepat. */
const LAJU_ANAK = 7.4, LAJU_DEWASA = 5.6, /** Mbah tidak berlari. Farel ikut berjalan selama di dekatnya, seperti di RDR. */ LAJU_MBAH = 2.6, BARENG = 6, SEBAYA: readonly Tokoh[] = ['Rangga', 'Rizky', 'Nabila', 'Dafa'], LARI = 3.4, LAMBAI = 5;
const batas = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export type Pejalan = Orang & { gerak?: { pose: Pose; laju: number } };

export class Pemandu {
  readonly rute: P2[] = []; /** Meter ke berapa tiap persinggahannya, yang sedang dituju, dan sudah berapa lama di sana (detik). */ private perhentian: number[] = []; ke = 0; diam = 0; private tunggu = 0; private lewat = -1; /** Sudah sampai di tujuan. */ sampai = false; menunggu = false; private henti = false;
  private s: number; private v = 0; private pose: Pose = 'diam'; private lambai = 0; private i = 0; private jeda: number; private t = 0; private lama = 0; /** Kalimat yang sedang diucapkan. */ private ucap = false;
  private dia: Pemeran; private farel: Pemeran; private patuh?: boolean; private farelBicara = false; private geser: Geser = { o: 0, tunggu: 0 }; /** Arah jalurnya di tempatnya sekarang. */ private hx = 0; private hz = 1;
  constructor(readonly p: Panduan, private n: Pejalan, private a: { farel: Player; hud: Hud; /** Letak badannya setelah memutari benda di jalan. */ sisih: (g: Geser, p: P2, hx: number, hz: number, dt: number, sisa: number) => P2 & { henti: boolean }; /** Di tepi jalan raya dan belum aman. `sabar` = sudah lama menunggu. */ raya: (kini: P2, muka: P2, sabar: boolean) => boolean }, private kata = p.kata) {
    const f = a.farel.pos; let dari = p.dari; for (const q of [...(p.singgah ?? []), { di: p.ke }]) { const lurus = Math.hypot(q.di.x - dari.x, q.di.z - dari.z) < 6, r = lurus ? sama([dari, q.di]) : lewatKering(cariRute(dari, q.di, undefined, p.bahu), (o) => resolveCircle({ ...o }, 0.3)); r[r.length - 1] = { x: q.di.x, z: q.di.z }; this.rute.push(...(this.rute.length ? r.slice(1) : r)); this.perhentian.push(this.rute.length - 1); dari = q.di; } this.jeda = kata[0]?.[0] ?? 0;
    // baru saja beradegan di dekat sini: lanjut dari tempatnya. Kalau permainan dibuka di tengah jalan, ia menunggu di dekat Farel. Selain itu di titik awal.
    const kini = diRute(this.rute, n), dekat = diRute(this.rute, f), jarak = Math.hypot(n.x - f.x, n.z - f.z), akhir = this.rute.length - 1;
    if (!n.pergi && kini.d < 3 && kini.s < akhir - 3 && jarak < 25) this.s = kini.s;
    else { this.s = dekat.d < 12 ? Math.min(akhir - 1, dekat.s + 3) : 0; Object.assign(n, titikRute(this.rute, this.s)); }
    while (this.ke < this.perhentian.length - 1 && this.s > this.perhentian[this.ke] + 0.01) this.ke++;
    this.patuh = n.patuh; Object.assign(n, { pergi: false, patuh: true, ke: undefined, mundur: false, duduk: undefined, bicara: undefined }); n.gerak = { pose: 'diam', laju: 0 };
    n.tepikan = (x, z) => { const g = this.geser, k = -x * this.hz + z * this.hx; if (Math.abs(k) < 0.2) return; g.minta = batas(g.o + k, -1.6, 1.6); g.lama = 0.9; };
    void suaraDialog.siap(kata.map((k) => k[2])); this.dia = new Pemeran(p.siapa, n.c, n); this.farel = new Pemeran('Farel', a.farel.char, null);
  }
  get berbicara() { return this.ucap; }
  /** `bebas` = pemain sedang bisa bergerak. Selama tidak, orangnya berdiri menunggu dan kalimatnya diulang nanti. */
  update(dt: number, bebas: boolean) {
    const { p } = this;
    const { n, rute } = this, f = this.a.farel, akhir = rute.length - 1, d = Math.hypot(n.x - f.pos.x, n.z - f.pos.z), depan = this.s - diRute(rute, f.pos, this.s - 25, this.s + 25).s;
    if (!this.menunggu && d > TERTINGGAL && depan > 0) { this.menunggu = true; this.lambai = 0.7; } else if (this.menunggu && d < MENYUSUL) { this.menunggu = false; this.dia.main(null); }
    const singgah = p.singgah?.[this.ke], batasnya = singgah ? this.perhentian[this.ke] : akhir, sisa = batasnya - this.s, tiba = !!singgah && sisa < 0.03, mundur = !!singgah?.mundur, sabar = depan < -3 ? SABAR_SUSUL : SABAR; let mau = 0;
    if (tiba) { this.diam += dt; if (this.diam >= singgah.lama && bebas) { this.ke++; this.diam = 0; } }
    if (bebas && !this.menunggu && !this.sampai) mau = Math.min(batas(f.speed + (DEPAN - depan) * 0.9, depan < 4 ? 1.7 : 1.1, SEBAYA.includes(p.siapa) ? LAJU_ANAK : p.siapa === 'Mbah' ? LAJU_MBAH : LAJU_DEWASA), 0.6 + sisa * 2); if (mundur) mau = Math.min(mau, 0.9);
    if (tiba || (mau > 0 && this.a.raya(n, titikRute(rute, Math.min(akhir, this.s + TEPI)), (this.tunggu += dt) > sabar || this.s < this.lewat))) mau = 0; else { if (this.tunggu > sabar) this.lewat = this.s + SEBERANG; this.tunggu = 0; }
    if (this.henti) mau = 0; this.v += batas(mau - this.v, this.henti ? -30 * dt : -7 * dt, (f.speed > 4 ? 9 : 4) * dt); this.s = Math.min(batasnya, this.s + this.v * dt); if (!singgah && sisa < 0.05 && !this.sampai) { this.sampai = true; this.v = 0; }
    const q = titikRute(rute, this.s), maju = titikRute(rute, Math.min(akhir, this.s + 1.2)), lalu = titikRute(rute, Math.max(0, this.s - 0.5)), hl = Math.hypot(maju.x - lalu.x, maju.z - lalu.z) || 1;
    this.hx = (maju.x - lalu.x) / hl; this.hz = (maju.z - lalu.z) / hl; const k = this.a.sisih(this.geser, q, this.hx, this.hz, dt, sisa); this.henti = k.henti; n.x = k.x; n.z = k.z;
    if (singgah && (tiba || mundur || sisa < 0.3)) n.yaw += Math.max(-1.7 * dt, Math.min(1.7 * dt, Math.atan2(Math.sin(singgah.yaw - n.yaw), Math.cos(singgah.yaw - n.yaw)))); else if (this.v > 0.2 && sisa > 0.3) n.yaw = Math.atan2(maju.x - n.x, maju.z - n.z); else if (this.menunggu || this.sampai || !bebas) n.yaw = Math.atan2(f.pos.x - n.x, f.pos.z - n.z);
    this.pose = this.v < 0.2 ? 'diam' : this.v > (this.pose === 'lari' ? LARI - 0.5 : LARI) ? 'lari' : 'jalan'; n.gerak = { pose: this.pose, laju: this.v };
    if (this.menunggu && bebas && (this.lambai -= dt) < 0) { this.lambai = LAMBAI; this.dia.main('lambai'); }
    if (p.siapa === 'Mbah') this.pelan(dt, bebas && !this.sampai && !f.riding && d < BARENG && depan > -2.5); this.obrolan(dt, bebas, d);
  }
  /** Laju Farel turun dan naik lagi pelan-pelan, jadi tidak terasa direm. */ private bareng = false;
  private pelan(dt: number, ya: boolean) {
    const f = this.a.farel; if (ya) { f.batasLaju = Math.max(LAJU_MBAH + 0.2, (this.bareng ? f.batasLaju : Math.max(f.speed, LAJU_MBAH + 0.2)) - dt * 5); this.bareng = true; }
    else if (this.bareng && (f.batasLaju += dt * 5) > 6.4) { f.batasLaju = Infinity; this.bareng = false; }
  }
  private obrolan(dt: number, bebas: boolean, d: number) {
    const k = this.kata[this.i], { hud } = this.a; if (!k) return;
    if (!bebas) { if (this.ucap) { this.ucap = false; this.jeda = 0.8; } return; }
    if (this.ucap) {
      this.t += dt; const sisa = suaraDialog.sisa(); if (sisa !== null) this.lama = Math.min(this.t + sisa, suaraDialog.lama(bacaan(k[2])) + 1);
      if (this.t >= this.lama) { this.ucap = false; hud.gumam(null); this.jeda = this.kata[++this.i]?.[0] ?? 0; } return;
    }
    if (this.menunggu || this.sampai || d > 7 || (this.jeda -= dt) > 0) return;
    this.ucap = true; this.t = 0; this.lama = bacaan(k[2]); hud.gumam(k[1], k[2], 30);
  }
  /** Kepala, mulut, dan tangan. Dipanggil setelah semua badan digerakkan. */
  akhir(dt: number) {
    const k = this.ucap ? this.kata[this.i] : null, keras = suaraDialog.sisa() === null ? batas(0.45 + 0.75 * Math.sin(this.t * 17) * Math.sin(this.t * 5.3), 0, 1) : suaraDialog.keras(), f = this.a.farel;
    const titik = (_: unknown, ke: Parameters<Pemeran['rig']['kepala']>[0]) => (_ === 'Farel' ? f.char : this.n.c).kepala(ke);
    // menoleh sebentar di awal kalimat, lalu melihat jalan lagi
    const sudut = Math.abs(wrap(Math.atan2(f.pos.x - this.n.x, f.pos.z - this.n.z) - this.n.c.root.rotation.y));
    this.dia.lihat = this.menunggu || this.sampai || (k && (k[1] === 'Farel' || this.t < 1.5) && sudut < 2.9) ? 'Farel' : null;
    if (this.n.c.root.visible) this.dia.update(dt, k && k[1] === this.p.siapa ? keras : -1, titik, true, f.pos, this.v > 0.2);
    const bicara = !!k && k[1] === 'Farel' && !f.riding && !f.aksi; if (this.farelBicara && !bicara) f.char.usaiEkspresi(); this.farelBicara = bicara;
    if (!f.riding && !f.aksi) { this.farel.lihat = bicara ? this.p.siapa : null; this.farel.update(dt, bicara ? keras : -1, titik, bicara, f.pos, f.speed > 0.2); }
  }
  tutup() { if (this.bareng) this.a.farel.batasLaju = Infinity; if (this.ucap) this.a.hud.gumam(null); this.n.c.usaiEkspresi(); if (this.farelBicara) this.a.farel.char.usaiEkspresi(); this.n.gerak = this.n.tepikan = undefined; this.n.patuh = this.patuh; }
}
