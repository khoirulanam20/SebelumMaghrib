import { Loop, adzan, aturLembap, mainkan, pendengar, pujian, suaraDialog } from '../core/audio';
import { bunyiRumah, serangga, terik } from '../core/bunyiAturan';
import { BASAH } from '../render/air';
import { benda } from '../render/kumpulan';
import type { Player } from '../actors/player';
import { FIELD, HOUSES, PINTU_AIR, RIVER_WATER, SALURAN, SALURAN_AIR, TEMPAT, diTapak, paddyCell, riverX } from '../world/layout';
import { dekatDi, titikPada } from '../world/jalur.ts';

/** Jam adzan. Hari bermain dari 06.30 sampai 23.00 (hari.ts), jadi Subuh tidak terdengar. */
export const JADWAL = { Subuh: 4.5, Dzuhur: 11.9, Ashar: 15.2, Magrib: 17.75, Isya: 19.05 };
/** Pujian menjelang magrib: mulainya, mulai meredupnya (1,6 detik sebelum azan), dan banyaknya rekaman. Tiap hari berganti (docs/PUJIAN.md). */
export const PUJIAN = { mulai: 17.02, selesai: JADWAL.Magrib - 1.6 / 120, jumlah: 7 };
export const pujianHari = (hari: number) => `pujian_${((((hari - 1) % PUJIAN.jumlah) + PUJIAN.jumlah) % PUJIAN.jumlah) + 1}`;
/** Lompatan jam yang masih memicu adzan: main PS (0,5) dan naik angkot (0,25). */
const LOMPATAN = 0.6;
export const TOA = { ...diTapak(TEMPAT.musala, 5.35, -3.3), y: 6.55 };
const PINTU = { ...titikPada(SALURAN, PINTU_AIR), y: -0.6 };
const naik = (a: number, b: number, v: number) => Math.max(0, Math.min(1, (v - a) / (b - a)));
/** Volume loop di sumber yang makin jauh, nol di `batas` supaya sumbernya bisa dilepas. */
const jangkau = (jarak: number, batas: number) => 1 - naik(batas * 0.7, batas, jarak);

/** Volume angin, termasuk saat ngebut: 0 = mati (permintaan pemilik), 1 = nyala. */
const ANGIN = 0;

/** Suara latar kampung dan adzan. */
export class Suara {
  private angin = new Loop('angin', { bus: 'suasana' }); private burung = new Loop('burung', { bus: 'suasana' }); private jangkrik = new Loop('jangkrik', { bus: 'suasana' }); private kodok = new Loop('kodok', { bus: 'suasana' }); private tonggeret = new Loop('tonggeret', { bus: 'suasana', ref: 9 });
  private kali = new Loop('kali', { bus: 'suasana', ref: 6 }); private saluran = new Loop('kali', { bus: 'suasana', ref: 1.5 }); private pintu = new Loop('kali', { bus: 'suasana', ref: 3 });
  private jam: number | null = null; private t = 0; private cek = 0; private terbuka = 0; private basah = 0; private redup = 1;
  private dekatPohon: { x: number; z: number } | null = null;
  private di = { terbuka: 0, basah: 0, saluran: { x: 0, y: SALURAN_AIR, z: 0 }, jarak: 99, pohon: 0 };
  /** Pohon besar di dunia, dikumpulkan sekali sesudah dunianya jadi; tonggeret terdengar dari pohon terdekat. */
  private pohon: { x: number; z: number }[] | null = null; private diPohon = { x: 0, y: 5, z: 0 }; private rindang = 0; private sela = 1;
  /** Volume tiap suara latar pada frame terakhir, untuk alat uji. */
  readonly kini = { jangkrik: 0, kodok: 0, tonggeret: 0, burung: 0, lembap: 0, air: 0, pohon: 0, malam: 0, sela: 1 };

  private rumahLagi = 8; private rumahTadi = '';
  /** Sesekali terdengar orang di dalam rumah warga yang dilewati. Rumah Mbah (nomor 0) tidak ikut: penghuninya cuma Mbah dan Farel. */
  private dariRumah(dt: number, jam: number, x: number, z: number) {
    if ((this.rumahLagi -= dt) > 0) return; this.rumahLagi = 2; if (suaraDialog.jalan || adzan.jalan || pujian.jalan) return;
    let no = 0, dekat = 13; for (let i = 1; i < HOUSES.length; i++) { const l = Math.hypot(HOUSES[i].x - x, HOUSES[i].z - z); if (l < dekat) { dekat = l; no = i; } } if (!no) return;
    const ada = bunyiRumah(no, jam).filter((n) => n !== this.rumahTadi), n = ada[Math.floor(Math.random() * ada.length)]; if (!n) return;
    if (mainkan(n, { pos: { x: HOUSES[no].x, y: 1.4, z: HOUSES[no].z }, ref: 4, vol: 0.32, bus: 'suasana' })) { this.rumahTadi = n; this.rumahLagi = 16 + Math.random() * 18; }
  }
  /** Dipanggil saat jam diloncatkan (memuat simpanan, tidur), supaya adzan yang terlewat tidak berbunyi. */
  lupakanJam() { this.jam = null; adzan.henti(2); pujian.henti(2); }
  /** `dalam` = pemain di dalam ruangan: suara luar jadi pelan dan teredam dinding. */
  update(dt: number, jam: number, p: Player, yaw: number, dalam = false, hari = 1) {
    const { x, z } = p.pos; this.t += dt; pendengar(p.pos, yaw); aturLembap(BASAH.value);
    if (this.jam !== null && jam > this.jam && jam - this.jam < LOMPATAN) for (const w of Object.values(JADWAL)) if (this.jam < w && jam >= w) { pujian.henti(0.4); adzan.mulai(TOA); }
    if (this.jam !== null && this.jam < PUJIAN.mulai && jam >= PUJIAN.mulai && jam - this.jam < LOMPATAN && jam < PUJIAN.mulai + 0.3) pujian.mulai(TOA, pujianHari(hari));
    // selesai meredup tepat sebelum azan, dan ikut berhenti kalau jamnya diloncatkan keluar dari waktunya
    if (pujian.jalan && (jam < PUJIAN.mulai || jam > PUJIAN.selesai)) pujian.henti(1.5);
    this.jam = jam; if (!dalam) this.dariRumah(dt, jam, x, z);
    // letak pemain terhadap sawah dan air cukup diperiksa empat kali per detik
    if ((this.cek -= dt) <= 0) {
      this.cek = 0.25; const s = dekatDi(SALURAN, x, z), sawah = !!paddyCell(x, z), kali = Math.abs(x - riverX(z));
      this.di.terbuka = sawah || (Math.abs(x - FIELD.x) < FIELD.hw && Math.abs(z - FIELD.z) < FIELD.hd) || kali < 9 ? 1 : 0;
      this.di.basah = sawah ? 1 : Math.max(1 - naik(4, 25, s.jarak), 1 - naik(9, 30, kali)); this.di.saluran.x = s.x; this.di.saluran.z = s.z; this.di.jarak = s.jarak;
      // pohon terdekat hanya dicari di siang hari yang terik
      if (terik(jam) > 0 && !dalam) { const daftar = (this.pohon ??= benda.filter((b) => b.nama === 'tumbuhan' && !b.kecil).map((b) => ({ x: b.x, z: b.z }))); let dekat = 1e9, q = null; for (const b of daftar) { const l = (b.x - x) ** 2 + (b.z - z) ** 2; if (l < dekat) { dekat = l; q = b; } } if (!daftar.length) this.pohon = null; this.di.pohon = q ? jangkau(Math.sqrt(dekat), 40) : 0; if (q) { if (!this.tonggeret.hidup) { this.diPohon.x = q.x; this.diPohon.z = q.z; } this.dekatPohon = q; } } else this.di.pohon = 0;
    }
    const k = Math.min(1, dt * 0.8), { t } = this; this.terbuka += (this.di.terbuka - this.terbuka) * k; this.basah += (this.di.basah - this.basah) * k; this.redup += ((adzan.jalan || pujian.jalan ? 0.63 : 1) * (dalam ? 0.4 : 1) - this.redup) * k;
    const embusan = 0.5 + 0.3 * Math.sin(t * 0.23) + 0.2 * Math.sin(t * 0.61 + 1.7), ngebut = p.riding ? Math.min(1, p.speed / 12) ** 2 : 0, malam = Math.max(naik(17.5, 18.5, jam), 1 - naik(5, 6, jam)), r = this.redup, dinding = dalam ? 1400 : 20000;
    this.angin.atur(((0.05 + 0.08 * this.terbuka) * (0.5 + embusan) + 0.2 * ngebut) * r * ANGIN, 0.92 + embusan * 0.12 + ngebut * 0.15, undefined, dinding);
    // sumber tonggeret bergeser pelan ke pohon terdekat, tidak melompat dari telinga kiri ke kanan
    const dp0 = this.dekatPohon, o = this.diPohon; if (dp0) { o.x += (dp0.x - o.x) * Math.min(1, dt * 0.6); o.z += (dp0.z - o.z) * Math.min(1, dt * 0.6); } this.rindang += (this.di.pohon - this.rindang) * k; this.sela += ((suaraDialog.jalan ? 0.55 : 1) - this.sela) * Math.min(1, dt * 3);
    const lembap = BASAH.value, g = serangga({ malam, terik: terik(jam), lembap, air: this.basah, pohon: this.rindang }), rs = r * this.sela, c = this.kini;
    c.jangkrik = g.jangkrik * rs; c.kodok = g.kodok * rs; c.tonggeret = g.tonggeret * rs; c.burung = 0.4 * (1 - malam) * r; c.lembap = lembap; c.air = this.basah; c.pohon = this.rindang; c.malam = malam; c.sela = this.sela;
    this.burung.atur(c.burung, 1, undefined, dinding); this.jangkrik.atur(c.jangkrik, 1, undefined, dinding); this.kodok.atur(c.kodok, g.laju, undefined, dinding); this.tonggeret.atur(c.tonggeret, 1, o, dinding);
    const xk = riverX(z), dk = Math.abs(x - xk), dp = Math.hypot(x - PINTU.x, z - PINTU.z);
    this.kali.atur(0.8 * jangkau(dk, 60) * r, 0.95, { x: xk, y: RIVER_WATER, z }, dinding); this.saluran.atur(0.5 * jangkau(this.di.jarak, 22) * r, 1.25, this.di.saluran, dinding); this.pintu.atur(1.1 * jangkau(dp, 45) * r, 1.1, PINTU, dinding);
  }
}
