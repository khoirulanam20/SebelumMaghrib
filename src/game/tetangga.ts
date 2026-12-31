import type * as THREE from 'three';
import type { Look } from '../actors/character';
import { KLIP, type NamaKlip } from '../actors/gerak';
import { WARGA } from '../actors/warga';
import { HOUSES, type P2 } from '../world/layout';
import type { Npc } from './game';
import { giliran } from './kabar';
import { Pemeran, type Titik } from './pemeran';
import { diJalanRaya, type Perjalanan } from './pindah';
import { SapuWarga } from './sapuWarga';
import type { GameState } from './state';
import { TETANGGA, ambang, depan, perhentian, type DataWarga, type Tujuan } from './tetanggaTempat';
import type { Tempat } from './tokoh';

// Warga biasa: rumahnya, tujuannya hari ini, dan pertemuannya dengan orang lain.
export interface DuniaTetangga {
  s: GameState; tambah(look: Look, di: P2, yaw: number, sapa: 'ibu' | 'bapak' | 'anak'): Npc;
  /** Berjalan ke `ke` lewat jalan kampung. null = ke `rumah`, lalu masuk. */ berangkat(n: Npc, ke: Tempat | null, rumah: P2): void;
  berhenti(n: Npc): void; /** Sedang diajak bicara, dipakai kegiatan, atau dipegang adegan. */ sibuk(n: Npc): boolean; terlihat(p: P2): boolean;
  /** Pintu rumah ke-`i` di HOUSES dibuka sebentar. */ pintu(i: number): void; lampu(i: number, nyala: boolean): void; warungBuka(): boolean;
}
/** rumah → buka → keluar → pilih → jalan → di → pilih ... → jalan → masuk → rumah. Mengobrol bisa terjadi di tengah jalan atau di tujuan. */
type Tahap = 'rumah' | 'buka' | 'keluar' | 'pilih' | 'jalan' | 'di' | 'masuk' | 'obrol';
interface Warga {
  i: number; n: Npc; data: DataWarga; depan: P2; ambang: P2; /** Jam keluar dan pulangnya hari ini, sedikit berbeda tiap hari. */ hari: number; keluar: number; pulang: number; tahap: Tahap; /** Sisa waktu di tahap ini (detik). */ t: number; urut: number;
  /** Yang dituju atau sedang didatangi; null = rumahnya. */ kini: Tujuan | null; /** Titik yang masih harus dilewati, terakhir tujuannya. */ henti: P2[]; /** Ujung rute yang sedang ditempuh. */ ujung: P2 | null;
  lawan: Warga | null; /** Rute yang ditunda selama mengobrol, dan tempatnya berhenti. */ simpan: Perjalanan | null; sx: number; sz: number; dipakai: boolean; ketuk: boolean;
  m: Pemeran; kt: number; k: number; /** Lama gerakannya masih memudar. */ pudar: number; sapu: SapuWarga; titik: (q: Titik, ke: THREE.Vector3) => THREE.Vector3;
}
const LAJU_PINTU = 1.1, BICARA: NamaKlip[] = ['bicaraA', 'bicaraC', 'bicaraB', 'bicaraA', 'bicaraC'], /** Pasangan yang sama tidak mengobrol lagi selama ini (detik). */ JEDA_OBROL = 180, /** Rute lebih panjang dari ini dianggap gagal (m). */ JAUH = 260;
const kuadrat = (a: P2, b: P2) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2, arah = (a: P2, b: P2) => Math.atan2(b.x - a.x, b.z - a.z);
/** Rumah tokoh cerita selalu ada orangnya. */
const RUMAH_CERITA = [0, 12, 13, 15, 29, 30];

export class Tetangga {
  private w: Warga[]; private T = 0; private mulai = 0; private lampuT = 0;
  /** Kapan pasangan i dan j boleh mengobrol lagi. */ private lagi = new Float32Array(TETANGGA.length ** 2);
  /** Lampu tiap rumah: -1 belum diatur, 0 padam, 1 menyala. Lalu jam nyala, padam, dan bangunnya. */ private nyala = new Int8Array(HOUSES.length).fill(-1); private jamLampu: Float32Array[];
  constructor(private d: DuniaTetangga) {
    this.w = TETANGGA.map((data, i) => {
      const n = d.tambah(WARGA[data.nama], ambang(data.rumah), HOUSES[data.rumah].rot, data.sapa), w: Warga = { i, n, data, depan: depan(data.rumah), ambang: ambang(data.rumah), hari: -1, keluar: 0, pulang: 0, tahap: 'rumah', t: 0, urut: 0, kini: null, henti: [], ujung: null, lawan: null, simpan: null, sx: 0, sz: 0, dipakai: false, ketuk: false, m: new Pemeran(data.nama, n.c, n), kt: 0, k: i, pudar: 0, sapu: new SapuWarga(), titik: (_q, ke) => (w.lawan ?? w).n.c.kepala(ke) };
      return w;
    });
    this.jamLampu = HOUSES.map((_, i) => { const cerita = RUMAH_CERITA.includes(i), a = giliran(`lampu ${i}`), b = giliran(`padam ${i}`), warga = TETANGGA.some((q) => q.rumah === i), kosong = !cerita && !warga && a > 0.88; return Float32Array.of(kosong ? 99 : warga ? 17.6 : 17.6 + a * (cerita ? 0.4 : 0.9), i === 0 ? 22.5 : 21.5 + b, kosong ? 99 : 4.4 + a * 0.8); });
    this.langsung();
  }
  orang(nama: DataWarga['nama']) { return this.w.find((w) => w.data.nama === nama)!.n; }
  private acak(w: Warga, apa = '') { return giliran(`${this.d.s.day}.${w.data.nama}.${w.urut}${apa}`); }
  private waktuRumah(w: Warga) { const j = this.d.s.hour; if (w.hari !== this.d.s.day) { w.hari = this.d.s.day; const u = giliran(`${w.hari}.${w.data.nama}.jam`); w.keluar = w.data.keluar + u * 0.3; w.pulang = w.data.pulang - u * 0.15; } return j < w.keluar || j >= w.pulang; }
  private bisa(q: Tujuan) { const j = this.d.s.hour; return (!q.jam || (j >= q.jam[0] && j < q.jam[1])) && (!q.warung || this.d.warungBuka()); }
  /** Tujuan berikutnya. Tetap untuk hari dan urutan yang sama, dan tidak dua kali berturut-turut kecuali tempat mainnya. */
  private pilih(w: Warga): Tujuan | null {
    w.urut++; const ada = w.data.tujuan.filter((q) => this.bisa(q)), pasti = ada.find((q) => q.pasti); if (pasti) return pasti;
    let boleh = ada.filter((q) => q !== w.kini || (q.bobot ?? 1) > 1); if (!boleh.length) boleh = ada; let u = this.acak(w) * boleh.reduce((a, q) => a + (q.bobot ?? 1), 0);
    return boleh.find((q) => (u -= q.bobot ?? 1) <= 0) ?? boleh[0] ?? null;
  }
  private lama(w: Warga) { const u = this.acak(w, 'lama'); return (w.kini?.bobot ?? 1) > 1 ? 35 + u * 25 : 22 + u * 36; }

  /** Semua langsung di tempatnya menurut jam: sesudah memuat, bangun tidur, atau layar gelap. */
  langsung() {
    for (const w of this.w) {
      const { n } = w; w.lawan = null; w.simpan = null; w.ujung = null; w.henti = []; if (n.dipegang || n.patuh) { w.dipakai = true; continue; } // sedang dipakai kegiatan
      this.d.berhenti(n); Object.assign(n, { ke: undefined, laju: undefined, geser: undefined, pose: 'diam' }); this.diam(w); w.kini = null; w.dipakai = false; w.urut = Math.floor(this.d.s.hour * 2);
      const q = this.waktuRumah(w) ? null : this.pilih(w), p = q?.di ?? w.ambang; n.x = p.x; n.z = p.z; n.yaw = q ? q.di.yaw : HOUSES[w.data.rumah].rot; n.c.root.rotation.y = n.yaw; n.pergi = !q;
      w.kini = q; w.tahap = q ? 'di' : 'rumah'; w.t = q ? 5 + this.acak(w, 'awal') * 45 : 0;
    }
    this.nyala.fill(-1); this.lampuT = 0; this.aturLampu();
  }
  /** Lampu rumah warga menyala kalau orangnya sudah pulang; rumah lain menurut jamnya sendiri. */
  private aturLampu() {
    const j = this.d.s.hour;
    for (let i = 0; i < this.nyala.length; i++) {
      const [a, b, c] = this.jamLampu[i]; let y = (j >= a && j < b) || (j >= c && j < 5.6); if (y) for (const w of this.w) if (w.data.rumah === i && !w.n.pergi) y = false;
      if (this.nyala[i] !== +y) { this.nyala[i] = +y; this.d.lampu(i, y); }
    }
  }

  update(dt: number) {
    this.T += dt; if ((this.lampuT -= dt) <= 0) { this.lampuT = 0.5; this.aturLampu(); }
    let rute = true; this.mulai = (this.mulai + 1) % this.w.length; // giliran mencari rute bergantian, paling banyak satu tiap frame
    for (let a = 0; a < this.w.length; a++) if (this.langkah(this.w[(this.mulai + a) % this.w.length], dt, rute)) rute = false;
    this.bertemu();
  }
  /** Satu langkah hidupnya. Mengembalikan true kalau ia baru saja mencari rute. */
  private langkah(w: Warga, dt: number, rute: boolean): boolean {
    const { n } = w, { d } = this;
    if (d.sibuk(n)) { if (n.dipegang || n.patuh) { d.berhenti(n); w.dipakai = true; } return false; }
    if (w.dipakai) { w.dipakai = false; n.ke = undefined; n.laju = undefined; w.lawan = null; w.simpan = null; w.kini = null; w.tahap = 'pilih'; w.t = 1 + w.i * 0.6; }
    if (n.pergi && w.tahap !== 'rumah' && w.tahap !== 'buka') { w.tahap = 'rumah'; w.lawan = null; w.simpan = null; } // sudah masuk tanpa terlihat
    if (!n.pergi && w.tahap === 'rumah') { w.tahap = 'pilih'; w.t = 0; }
    w.t -= dt; const pulang = this.waktuRumah(w);
    switch (w.tahap) {
      case 'rumah': if (!pulang) { d.pintu(w.data.rumah); w.tahap = 'buka'; w.t = 0.7; } return false;
      case 'buka':
        if (w.t > 0) return false; Object.assign(n, { x: w.ambang.x, z: w.ambang.z, yaw: HOUSES[w.data.rumah].rot, pergi: false, geser: undefined, ke: { x: w.depan.x, z: w.depan.z }, laju: LAJU_PINTU }); n.c.root.rotation.y = n.yaw; w.tahap = 'keluar'; w.t = 9; return false;
      case 'keluar': if (n.ke && w.t > 0) return false; n.ke = undefined; n.laju = undefined; w.kini = null; w.tahap = 'pilih'; w.t = 0.2; return false;
      case 'pilih': {
        if (w.t > 0 || !rute) return false; const dari = w.kini, ke = pulang ? null : this.pilih(w); if (!pulang && !ke) { w.t = 5; return false; }
        if (ke && kuadrat(n, ke.di) < 0.3) { n.yaw = ke.di.yaw; this.tiba(w, ke); return false; }
        w.kini = ke; w.ketuk = false; w.henti = []; if (dari?.lewat) w.henti.push(dari.lewat); if (ke?.lewat) w.henti.push(ke.lewat); w.henti.push(ke ? ke.di : w.depan); return this.lanjut(w);
      }
      case 'jalan': {
        if (pulang && w.kini && !diJalanRaya(n).di) { d.berhenti(n); w.kini = null; w.tahap = 'pilih'; w.t = 0; return false; } // sudah waktunya pulang
        if (!w.kini && w.henti.length === 1) {
          const l = kuadrat(n, w.depan); if (l < 6.25 && !w.ketuk) { w.ketuk = true; d.pintu(w.data.rumah); }
          if (l < 0.25) { d.berhenti(n); n.ke = { x: w.ambang.x, z: w.ambang.z }; n.laju = LAJU_PINTU; w.tahap = 'masuk'; w.t = 7; return false; }
        }
        if (n.jalan) return false; if (!w.ujung || kuadrat(n, w.ujung) > 0.4) { w.tahap = 'pilih'; w.t = 1; return false; } // rutenya terputus
        if (w.ujung === w.henti[0]) w.henti.shift(); if (!w.henti.length) { if (w.kini) this.tiba(w, w.kini); else { w.tahap = 'pilih'; w.t = 0; } return false; }
        return rute && this.lanjut(w);
      }
      case 'masuk':
        if (n.ke && kuadrat(n, w.ambang) > 0.06 && (w.t > 0 || (d.terlihat(n) && w.t > -10))) return false; n.ke = undefined; n.laju = undefined; n.pergi = true; w.kini = null; w.tahap = 'rumah'; return false;
      case 'di':
        if (w.kini?.sapu) n.yaw = w.kini.di.yaw + Math.sin(this.T * 0.23) * 0.7;
        if (!pulang && w.kini && this.bisa(w.kini) && (w.t > 0 || w.kini.pasti) && (w.kini.pasti || !this.adaPasti(w))) return false; w.tahap = 'pilih'; w.t = 0; return false;
      case 'obrol': {
        const l = w.lawan; if (w.t > 0 && l && l.lawan === w && !l.n.pergi) return false; w.lawan = null;
        if (w.simpan && Math.hypot(n.x - w.sx, n.z - w.sz) < 0.35) { n.jalan = w.simpan; n.laju = w.simpan.laju; w.tahap = 'jalan'; } else if (!w.simpan && w.kini) { n.yaw = w.kini.di.yaw; w.tahap = 'di'; w.t = 4 + this.acak(w, 'sisa') * 10; } else { w.tahap = 'pilih'; w.t = 0.5; }
        w.simpan = null; return false;
      }
    }
  }
  private adaPasti(w: Warga) { for (const q of w.data.tujuan) if (q.pasti && this.bisa(q)) return true; return false; }
  private tiba(w: Warga, q: Tujuan) { w.kini = q; w.tahap = 'di'; w.t = this.lama(w); w.kt = 0.6; w.ujung = null; w.henti = []; }
  /** Berangkat ke perhentian berikutnya. */
  private lanjut(w: Warga): true {
    const { n } = w, { d } = this; while (w.henti.length > 1 && kuadrat(n, w.henti[0]) < 0.3) w.henti.shift();
    const b = w.henti[0], q = perhentian(n, b), akhir = w.henti.length === 1 && q === b; w.ujung = q; w.tahap = 'jalan';
    d.berangkat(n, akhir ? w.kini?.di ?? null : { x: q.x, z: q.z, yaw: arah(n, q) }, w.depan);
    if (n.jalan && n.jalan.rute.length > JAUH) { d.berhenti(n); w.tahap = 'pilih'; w.t = 4; } return true;
  }

  // ---------- berpapasan ----------
  private bebas(w: Warga) { return !w.n.pergi && !w.n.ke && (w.tahap === 'jalan' ? !!w.n.jalan : w.tahap === 'di'); }
  /** Dua orang yang berdekatan berhenti, berhadapan, dan mengobrol sebentar. */
  private bertemu() {
    const { w, d } = this, n = w.length;
    for (let i = 0; i < n; i++) if (this.bebas(w[i])) for (let j = i + 1; j < n; j++) {
      const a = w[i], b = w[j]; if (this.lagi[i * n + j] > this.T || kuadrat(a.n, b.n) > 4 || !this.bebas(b) || d.sibuk(a.n) || d.sibuk(b.n) || diJalanRaya(a.n).di || diJalanRaya(b.n).di) continue;
      this.lagi[i * n + j] = this.T + JEDA_OBROL; const lama = 6 + giliran(`obrol ${i}.${j}.${a.urut}.${b.urut}`) * 6; this.obrol(a, b, lama, 0); this.obrol(b, a, lama, 1); break;
    }
  }
  private obrol(w: Warga, l: Warga, lama: number, kedua: number) {
    const { n } = w; w.simpan = n.jalan ?? null; n.jalan = undefined; w.sx = n.x; w.sz = n.z; w.lawan = l; w.tahap = 'obrol'; w.t = lama; w.k = kedua; w.kt = kedua ? 0.7 : 0.35; n.yaw = arah(n, l.n);
  }

  // ---------- badan ----------
  private diam(w: Warga) { if (w.pudar > 0) { w.pudar = 0; w.m.main(null); w.n.c.usaiEkspresi(); } w.sapu.simpan(); }
  /** Sesudah semua badan digerakkan: tangan, kepala, dan wajah. */
  akhir(dt: number) {
    for (const w of this.w) {
      const { n, m } = w; if (!n.c.root.visible || n.pergi) { if (w.pudar > 0 || w.sapu.dipegang) this.diam(w); continue; }
      const kerja = w.tahap === 'di' || w.tahap === 'obrol'; if (!kerja && w.pudar <= 0 && !w.sapu.dipegang) continue;
      if (this.d.sibuk(n)) { if (w.pudar > 0) { w.pudar = 0; m.main(null); n.c.usaiEkspresi(); } if (w.sapu.dipegang) { if (n.dipegang || n.patuh) w.sapu.simpan(); else w.sapu.update(dt, n, false, true); } continue; }
      if (!this.d.terlihat(n)) continue; // jauh atau di belakang kamera: cukup posisinya
      const menyapu = w.tahap === 'di' && !!w.kini?.sapu; if (menyapu || w.sapu.dipegang) w.sapu.update(dt, n, menyapu); if (menyapu) { if (w.pudar > 0) { w.pudar = 0; n.c.usaiEkspresi(); } continue; }
      if (kerja) { w.pudar = 0.8; this.gerakkan(w, dt); } else if ((w.pudar -= dt) <= 0) { m.main(null); n.c.usaiEkspresi(); continue; }
      m.mood = 'senang'; m.lihat = kerja && w.lawan ? 'lawan' : null; m.update(dt, -1, w.titik, kerja, n.c.root.position);
    }
  }
  private gerakkan(w: Warga, dt: number) {
    if ((w.kt -= dt) > 0) return; const { m } = w; w.k++;
    if (w.lawan) { // bergantian bicara dan mengangguk, sesekali tertawa
      const bicara = w.k % 2 === 1, k: NamaKlip = bicara ? BICARA[(w.k + w.i) % 5] : (w.k + w.i) % 3 ? 'angguk' : 'tertawa'; m.main(w.t < 0.8 ? null : k); w.kt = 2; return;
    }
    const daftar = w.kini?.klip; if (!daftar?.length || m.klip) { m.main(null); w.kt = 0.8 + Math.random() * 2; return; } // jeda sebentar di antara dua gerakan
    const k = daftar[w.k % daftar.length], q = KLIP[k] as { lama: number; ulang?: boolean }; m.main(k); w.kt = !q.ulang ? q.lama + 0.8 + Math.random() * 2.5 : k === 'tertawa' || k === 'sorak' ? 2.1 : 3.5 + Math.random() * 4;
  }
}
