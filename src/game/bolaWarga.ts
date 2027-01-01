import * as THREE from 'three';
import type { Player } from '../actors/player';
import type { NamaKlip } from '../actors/gerak';
import { mainkan } from '../core/audio';
import { GAWANG } from '../world/lapangan';
import { FIELD, type P2 } from '../world/layout';
import type { Ball } from './bola';
import { bolehAjak, bolehMain, jamMain, lapanganDipakai, luarLapangan } from './bolaAturan';
import type { Npc } from './game';
import type { Pemain } from './kegiatan/tanding';
import { Pemeran, type Titik } from './pemeran';
import type { GameState } from './state';
import type { Tetangga } from './tetangga';

// Anak-anak yang sedang di lapangan bermain sendiri, dan sesekali mengajak Farel. Jadwal datang dan pulangnya tetap di tetangga.ts.
/** Rizky dan Nabila ikut kalau sedang diajak ke lapangan. */
const PEMAIN_BOLA = ['Rangga', 'Dafa', 'Rizky', 'Nabila'] as const; type PemainBola = (typeof PEMAIN_BOLA)[number];
export interface DuniaBola {
  s: GameState; ball: Ball; farel: Player; tetangga: Tetangga; orang(): Npc[]; tokoh(t: PemainBola): Npc; /** Tokoh cerita sedang tidak dipakai apa pun. */ bebas(t: PemainBola): boolean; namaWarga(n: Npc): string;
  /** Dunia luar sedang berjalan biasa, dan bolanya tidak dipakai kegiatan. */ boleh(): boolean; /** Farel sedang bebas, jadi boleh diajak. */ luang(): boolean; ucap(n: Npc, teks: string): void;
}
/** Watak yang terlihat saat main: Kevin suka mencuri bola, Davin tidak mau berhenti, dan Adit tenang saja. */
type Gaya = 'pencuri' | 'ngotot' | 'tenang' | null; const GAYA: Record<string, Gaya> = { Kevin: 'pencuri', Davin: 'ngotot', Adit: 'tenang' };
interface Anak { gaya: Gaya; n: Npc; m: Pemeran; /** Sisa istirahat sebelum lari lagi (detik). */ jeda: number; tuju: P2 | null }
type Sasaran = { jenis: 'gawang' | 'depan' | 'farel'; di: P2 } | { jenis: 'teman'; di: P2; a: Anak };
const GX = FIELD.x + FIELD.hw, CZ = FIELD.z, /** Lebih jauh dari ini tidak ada yang bergerak (m). */ JAUH = 62, AJAKAN = 'Bang, nanti main bareng, ya!', RIANG: NamaKlip[] = ['sorak', 'tiruTendang', 'lambai', 'tertawa', 'tunjuk', 'terengah'];
const jarak = (a: P2, b: P2) => Math.hypot(a.x - b.x, a.z - b.z), arah = (a: P2, b: P2) => Math.atan2(b.x - a.x, b.z - a.z), jepit = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), acak = (a: number, b: number) => a + Math.random() * (b - a);
const dalam = (q: P2): P2 => ({ x: jepit(q.x, FIELD.x - FIELD.hw + 2, GX - 1.6), z: jepit(q.z, CZ - FIELD.hd + 2, CZ + FIELD.hd - 2) });

export class BolaWarga {
  private anak: Anak[] = []; private cekT = 0; private dipakai = true; private sejak = 60; private fase: 'ambil' | 'ayun' | 'gulir' = 'ambil'; private f = 0; private oper = 0; private p: Anak | null = null; private sasaran: Sasaran | null = null; private penendang: Anak | null = null; /** Yang akan mencuri operan ini. */ private curi: Anak | null = null;
  constructor(private d: DuniaBola) {}
  punya(n: Npc) { return this.anak.some((a) => a.n === n); }
  private get penjaga() { return this.d.ball.keeper.root.visible; }
  private di(n: Npc) { return !n.pergi && luarLapangan(n) < 2; }
  /** Yang bisa diajak main sekarang, selain penjaga gawang bambu. */
  pemain(): Pemain[] {
    const { d } = this; return [...PEMAIN_BOLA.filter((t) => this.di(d.tokoh(t)) && d.bebas(t)).map((t) => ({ nama: t as string, n: d.tokoh(t) })), ...d.orang().filter((n) => n.sapa === 'anak' && this.di(n) && d.tetangga.diLapangan(n)).map((n) => ({ nama: d.namaWarga(n), n }))];
  }
  /** Dipanggil saat permainannya dimulai: semua anak dilepas dulu. */
  serahkan() { const q = this.pemain(); this.bubar(); return q; }
  /** Tombol "Main bola" ada: Farel di dalam lapangan, dekat bola atau anak yang bermain. */
  get bisa() {
    const { d } = this, f = d.farel; if (f.riding || luarLapangan(f.pos) > 0 || !this.penjaga || !d.luang() || !d.ball.lepas || d.ball.kiper.patuh || !jamMain(d.s)) return false; const q = this.pemain();
    return [d.ball.pos, d.ball.kiper, ...q.map((a) => a.n)].some((o) => jarak(o, f.pos) < 10) && bolehMain(d.s, q.length + 1);
  }
  /** Bolanya masuk oleh kaki mereka sendiri. */
  gol() { for (const a of this.anak) a.m.main(a.gaya === 'tenang' ? 'angguk' : a === this.penendang ? 'sorak' : a.gaya === 'ngotot' ? 'pinggang' : Math.random() < 0.5 ? 'tertawa' : 'sorak'); }

  private lepas(a: Anak) { const { n } = a; this.d.tetangga.bermain.delete(n); a.m.main(null); n.c.usaiEkspresi(); if (n.patuh || n.dipegang) return; n.lari = false; if (!n.jalan) n.ke = n.laju = undefined; }
  private bubar() { if (!this.anak.length) return; for (const a of this.anak) this.lepas(a); this.anak = []; this.p = this.sasaran = null; this.fase = 'ambil'; this.d.ball.teman = () => []; }
  private ke(a: Anak, q: P2, laju: number) { const l = jarak(a.n, q); if (l < 0.18) { a.n.ke = undefined; return true; } a.n.ke = { x: q.x, z: q.z }; a.n.laju = l < 1 ? Math.min(laju, 1.9) : laju; a.n.lari = a.n.laju > 2.6; return false; }
  private hadap(a: Anak, q: P2) { if (!a.n.ke) a.n.yaw = arah(a.n, q); }
  /** Berlarian ke tempat baru di sekitar `c`, lalu berhenti sebentar. */
  private berlari(a: Anak, c: P2, r: number, dt: number, lihat: P2) {
    if (a.tuju) { if (this.ke(a, a.tuju, 3.5)) { a.tuju = null; a.jeda = a.gaya === 'ngotot' ? acak(0.3, 0.8) : a.gaya === 'tenang' ? acak(1.8, 3.6) : acak(0.8, 2.4); a.m.main(Math.random() < 0.6 ? RIANG[Math.floor(Math.random() * RIANG.length)] : null); } return; }
    this.hadap(a, lihat); if ((a.jeda -= dt) <= 0) { const w = Math.random() * 6.28, l = acak(0.4, 1) * r; a.tuju = dalam({ x: c.x + Math.sin(w) * l, z: c.z + Math.cos(w) * l }); a.m.main(null); }
  }

  /** Sesudah tetangga.update dan sebelum warga digerakkan. */
  update(dt: number) {
    const { d } = this, { s, ball, farel } = d; this.sejak += dt; if ((this.cekT -= dt) <= 0) { this.cekT = 0.5; this.dipakai = lapanganDipakai(s); }
    if (this.dipakai || !jamMain(s) || !d.boleh() || jarak(farel.pos, { x: FIELD.x, z: CZ }) > JAUH) return this.bubar();
    const ada = d.orang().filter((n) => n.sapa === 'anak' && this.di(n) && d.tetangga.diLapangan(n));
    for (const a of this.anak) if (!ada.includes(a.n)) { this.lepas(a); if (a === this.p || (this.sasaran?.jenis === 'teman' && this.sasaran.a === a)) this.ulang(); } this.anak = this.anak.filter((a) => ada.includes(a.n));
    for (const n of ada) if (!this.punya(n)) { this.anak.push({ gaya: GAYA[n.kunci ?? ''] ?? null, n, m: new Pemeran('Anak', n.c, n), jeda: acak(0, 1), tuju: null }); this.anak[this.anak.length - 1].m.mood = 'senang'; d.tetangga.bermain.add(n); }
    if (!this.anak.length) { ball.teman = () => []; return; } ball.teman = this.teman;
    const b = ball.pos;
    if (ball.dikuasai) { this.ulang(); for (const [i, a] of this.anak.entries()) this.berlari(a, { x: farel.pos.x + 4, z: farel.pos.z + (i % 2 ? 5 : -5) }, 3, dt, farel.pos); } // membuka ruang supaya bisa dioper
    else if ((['Rangga', 'Dafa'] as const).every((t) => this.di(d.tokoh(t)))) for (const a of this.anak) this.berlari(a, { x: GX - 12, z: CZ + 7 }, 6, dt, b); // bolanya sedang dipakai Rangga dan Dafa
    else if (!ball.lepas || ball.jala || ball.diluar > 0.3) { this.ulang(); for (const a of this.anak) { if (jarak(a.n, b) > 16) this.ke(a, dalam({ x: GX - 11, z: CZ + 3 }), 3.4); else a.n.ke = undefined; this.hadap(a, b); } }
    else this.bermain(dt);
    for (let i = 0; i < this.anak.length; i++) for (let j = i + 1; j < this.anak.length; j++) { const a = this.anak[i].n, c = this.anak[j].n, dx = c.x - a.x, dz = c.z - a.z, l = Math.hypot(dx, dz); if (l < 0.6 && l > 1e-3) { const k = (0.6 - l) / 2 / l; a.x -= dx * k; a.z -= dz * k; c.x += dx * k; c.z += dz * k; } }
  }
  private teman = () => this.anak.map((a) => a.n);
  private ulang() { this.p = null; this.sasaran = null; this.fase = 'ambil'; this.f = 0; }
  private pilih(a: Anak): Sasaran {
    const { d } = this, b = d.ball.pos, f = d.farel.pos, lf = jarak(f, a.n), lain = this.anak.filter((q) => q !== a), l = jarak(b, { x: GX, z: CZ });
    if (d.luang() && !d.farel.riding && lf > 4 && lf < 15 && luarLapangan(f) < 0 && bolehAjak(d.s, this.sejak)) { this.sejak = 0; return { jenis: 'farel', di: f }; }
    if (l < 13 && b.x < GX - 2.5 && Math.abs(b.z - CZ) < 8 && (!lain.length || this.oper > 1 || a.gaya === 'ngotot' || Math.random() < 0.35)) { this.oper = 0; return { jenis: 'gawang', di: { x: GX + 0.3, z: CZ + acak(-1, 1) * (GAWANG.lebar + 0.3) } }; }
    if (lain.length && Math.random() < 0.7) { this.oper++; const q = lain[Math.floor(Math.random() * lain.length)]; if (jarak(q.n, b) < 14) return { jenis: 'teman', di: q.n, a: q }; }
    const q = { x: GX - 9, z: CZ + acak(-3, 3) }, k = Math.min(1, 5.5 / (jarak(q, b) || 1)); return { jenis: 'depan', di: { x: b.x + (q.x - b.x) * k, z: b.z + (q.z - b.z) * k } };
  }
  private bermain(dt: number) {
    const { ball, farel } = this.d, b = ball.pos, v = Math.hypot(ball.vel.x, ball.vel.z), T = this.sasaran; this.f += dt;
    const terima = this.fase === 'gulir' && T?.jenis === 'teman' ? T.a : null; for (const a of this.anak) if (a !== this.p && a !== terima) this.berlari(a, { x: GX - 10, z: CZ }, 6.5, dt, b);
    if (this.fase === 'gulir') {
      if (this.curi && this.f > 0.3) { // operannya dicegat sebelum sampai
        const c = this.curi; this.curi = null; if (terima && this.anak.includes(c)) { this.sasaran = null; this.p = c; this.fase = 'ambil'; this.f = 0; c.m.main(null); terima.n.ke = undefined; terima.m.main('pinggang'); terima.jeda = 1.6; return; }
      }
      if (this.p) this.hadap(this.p, b);
      if (terima) { const l = jarak(terima.n, b); terima.tuju = null; if (l < 0.75) { terima.n.ke = undefined; ball.vel.x *= Math.exp(-dt * 14); ball.vel.z *= Math.exp(-dt * 14); } else if (this.f > 0.3) this.ke(terima, dalam({ x: b.x + ball.vel.x * 0.4, z: b.z + ball.vel.z * 0.4 }), 3.6); this.hadap(terima, b); }
      if (v < 0.6 || this.f > 4) { this.ulang(); if (terima) this.p = terima; } return;
    }
    if (jarak(farel.pos, b) < 2 && this.fase === 'ambil' && this.f < 3) { if (this.p) { this.p.n.ke = undefined; this.hadap(this.p, farel.pos); } return; } // Farel mungkin mau mengambilnya: ditunggu sebentar
    const K = ball.kiper; if (this.fase === 'ambil' && this.penjaga && !K.patuh && b.x > GX - 1.6 && jarak(K, b) < 2.6 && v < 2) { ball.gulir(b, { x: GX - 9, z: CZ + acak(-4, 4) }, 1.7); mainkan('tendang', { pos: b, vol: 0.5, ref: 3 }); return this.ulang(); } // tertahan di depan garis: penjaganya yang membuang
    const a = (this.p ??= this.anak.reduce((m, q) => (jarak(q.n, b) < jarak(m.n, b) ? q : m))), S = (this.sasaran ??= this.pilih(a)), y = arah(b, S.di); a.tuju = null;
    if (this.fase === 'ambil') { if (this.ke(a, { x: b.x - Math.sin(y) * 0.5, z: b.z - Math.cos(y) * 0.5 }, 3.7)) { a.n.yaw = y; if (Math.abs(Math.sin((a.n.c.root.rotation.y - y) / 2)) > 0.2) return; this.fase = 'ayun'; this.f = 0; a.m.main('tendang'); } else if (this.f > 12) this.ulang(); return; }
    if (this.f < 0.14) return; if (jarak(a.n, b) > 1) return this.ulang(); const l = jarak(b, S.di), k = S.jenis === 'gawang' ? acak(8.5, 11) : Math.min(9, l * 0.96 + (S.jenis === 'depan' ? 0.6 : 1.3));
    ball.sepak(Math.sin(y) * k, S.jenis === 'gawang' ? acak(0.5, 2.2) : 0.5, Math.cos(y) * k); mainkan('tendang', { pos: b, vol: S.jenis === 'gawang' ? 0.8 : 0.45, ref: 3, laju: 1.1 + Math.random() * 0.1 }); this.penendang = a; this.fase = 'gulir'; this.f = 0; this.curi = S.jenis === 'teman' && Math.random() < 0.55 ? this.anak.find((q) => q.gaya === 'pencuri' && q !== a && q !== S.a && jarak(q.n, b) < 12) ?? null : null; if (S.jenis === 'farel') { a.m.main('lambai'); this.d.ucap(a.n, AJAKAN); }
  }
  private titik = (q: Titik, ke: THREE.Vector3) => (typeof q === 'string' ? this.d.farel.char.kepala(ke) : ke.set(...q));
  /** Sesudah semua badan digerakkan. */
  akhir(dt: number) { const b = this.d.ball.pos; for (const { n, m } of this.anak) if (n.c.root.visible && !n.c.sedangJatuh) { m.lihat = [b.x, b.y, b.z]; m.update(dt, -1, this.titik, true, b, !!n.ke); } }
}
