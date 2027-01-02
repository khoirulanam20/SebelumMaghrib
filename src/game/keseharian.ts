import * as THREE from 'three';
import { toa } from '../core/bunyiKampung';
import { N, PANJANG } from '../actors/gerak';
import type { Player } from '../actors/player';
import { colliders, resolveCircle, type Collider } from '../world/collision';
import { inGutter, walkHeight, type P2 } from '../world/layout';
import type { Ball } from './bola';
import type { Npc } from './game';
import { Kelereng, Oper } from './keseharianBerdua';
import { terik } from '../core/bunyiAturan';
import { Aktor, alat, berulang, lakuDi } from './keseharianLaku';
import type { Titik } from './pemeran';
import { Senter } from './peraga';
import type { GameState } from './state';
import { LETAK, RONDA, type Tempat, type Tokoh } from './tokoh';

// Yang dikerjakan tokoh cerita di tempatnya sehari-hari. Daftarnya di keseharianLaku.ts, yang berdua di keseharianBerdua.ts.
export interface DuniaKeseharian {
  scene: THREE.Scene; s: GameState; ball: Ball; farel: Player; orang(t: Tokoh): Npc;
  /** Tempat resminya sekarang; null = di dalam rumah. */ letak(t: Tokoh): Tempat | null;
  /** Boleh berkegiatan: tidak sedang dipakai misi, adegan, obrolan, atau perjalanan. */ bebas(t: Tokoh): boolean;
  terlihat(p: P2): boolean;
}
/** Lebih jauh dari ini tidak ada yang dikerjakan (m). */
const JAUH = 45, DEKAT = 3, SANTAI = 1.4, NOL = new Float32Array(PANJANG);
const jarak = (a: P2, b: P2) => Math.hypot(a.x - b.x, a.z - b.z);
/** Garis lurusnya kosong: tidak ada benda, selokan, atau tanah yang turun. */
export function lega(a: P2, b: P2) {
  const l = jarak(a, b), n = Math.ceil(l / 0.3), h = walkHeight(a.x, a.z), q = { x: 0, z: 0 };
  for (let i = 1; i <= n; i++) { q.x = a.x + ((b.x - a.x) * i) / n; q.z = a.z + ((b.z - a.z) * i) / n; if (inGutter(q.x, q.z, -0.15) || Math.abs(walkHeight(q.x, q.z) - h) > 0.15 || resolveCircle(q, 0.3)) return false; } return true;
}

export class Keseharian {
  private semua: Aktor[]; private oper: Oper; private kelereng: Kelereng; private senter: Senter | null = null; private nyala = false; private t = 0; private jemuran: THREE.Mesh | null = null;
  constructor(private d: DuniaKeseharian) {
    const a = (t: Tokoh, mood: 'biasa' | 'senang' = 'biasa') => new Aktor(t, d.orang(t), d, mood), [rangga, dafa, nabila, rizky] = [a('Rangga'), a('Dafa', 'senang'), a('Nabila'), a('Rizky')];
    this.semua = [a('Mbah', 'senang'), rangga, dafa, nabila, rizky, a('Mas Yanto', 'senang'), a('Pak RT')]; this.oper = new Oper(d, rangga, dafa, (q, ke) => this.jalan(q, ke)); this.kelereng = new Kelereng(d, nabila, rizky, (q, ke) => this.jalan(q, ke));
  }
  /** Berjalan ke `ke` di sekitar tempatnya. Mengembalikan false kalau jalannya terhalang. */
  private jalan(a: Aktor, ke: P2, paksa = false) {
    const { n } = a, q = a.tempat!; if (n.tempel || n.duduk || q === LETAK.warung || (!paksa && !lega(n, ke))) return false;
    if (n.rantau !== a.rantauKu || !a.rantauKu) n.rantau = (a.rantauKu = { x: q.x, z: q.z }) as P2; n.ke = (a.keKu = { x: ke.x, z: ke.z }) as P2; a.tJalan = 0; return true;
  }
  /** Tepat di tempat resminya lagi. */
  private sampai(a: Aktor) { const { n } = a, q = a.tempat!; n.x = q.x; n.z = q.z; n.ke = n.rantau = undefined; a.keKu = a.rantauKu = null; a.hadap(q.yaw); a.tahap = 'diam'; a.jeda = 0.6 + Math.random() * 1.8; }
  private pulang(a: Aktor) { a.mulai(null); a.sesi = null; a.tahap = 'pulang'; if (a.n.tempel || jarak(a.n, a.tempat!) < 0.02 || !this.jalan(a, a.tempat!, true)) this.sampai(a); }
  /** Badannya dilepas sekarang juga: dipakai adegan, misi, obrolan, atau sudah terlalu jauh. */
  private henti(a: Aktor) {
    const { n, m } = a; a.simpan(); if (a.keKu && n.ke === a.keKu) n.ke = undefined; a.keKu = null; if (a.tempat && a.yawKu !== null && n.yaw === a.yawKu && !n.jalan) n.yaw = a.tempat.yaw; a.yawKu = null;
    const s = a.sesi; a.sesi = null; s?.putus(); a.mulai(null); m.main(null); m.raih = m.raihKiri = 0; n.c.usaiEkspresi(); a.hidup = false; a.tahap = 'diam'; a.lepas = 2; a.yawKu = null;
    if (a.rantauKu && n.rantau === a.rantauKu && a.tempat && n.x === a.tempat.x && n.z === a.tempat.z) { n.rantau = undefined; a.rantauKu = null; }
  }
  /** Tertinggal beberapa langkah dari tempatnya sesudah dilepas: dikembalikan tanpa terlihat, atau diserahkan ke game supaya berjalan sendiri. */
  private tertinggal(a: Aktor, dt: number) {
    const { n } = a, q = a.tempat; if (!a.rantauKu) return; if (n.rantau !== a.rantauKu || !q) { a.rantauKu = null; return; } if (n.patuh || n.dipegang || n.ke || n.jalan) return;
    if (a.jarak > JAUH && !this.d.terlihat(n) && !this.d.terlihat(q)) { n.x = q.x; n.z = q.z; n.yaw = q.yaw; n.rantau = undefined; a.rantauKu = null; } else if ((a.lepas -= dt) <= 0) { n.rantau = undefined; a.rantauKu = null; }
  }
  /** Sebelum warga digerakkan. */
  update(dt: number) {
    const { d } = this, f = d.farel.pos; this.t += dt;
    for (const a of this.semua) {
      const { n } = a, q = d.letak(a.t); a.jarak = jarak(n, f); if (a.taburan && a.hidup && !a.laku) a.taburan.mesh.visible = false;
      if (!q || q.mancing || (a.t === 'Rizky' && n.tempel) || a.jarak > JAUH + (a.hidup ? 2 : 0) || !d.bebas(a.t)) { if (a.hidup) this.henti(a); this.tertinggal(a, dt); continue; }
      if (a.tempat !== q) { if (a.hidup) this.henti(a); a.tempat = q; a.antre = lakuDi(q).filter((l) => l.dulu); }
      const di = jarak(n, q);
      if (!a.hidup) {
        const punya = !!a.rantauKu && n.rantau === a.rantauKu; if (n.ke || (di > 0.02 && !punya) || (q.motor && !n.tempel)) continue;
        a.hidup = true; a.m.pegas.langsung(NOL); a.mulai(null); a.jeda = 0.8 + Math.random() * 1.5; a.yawKu = null; if (di > 0.02) this.pulang(a); else this.sampai(a); continue;
      }
      if (a.sesi) continue; const datang = !n.ke; a.tJalan += dt;
      if (a.tahap === 'pergi') { if (datang && a.tJalan > 0.1) { a.tahap = 'laku'; const l = a.laku!; a.mulai(l); } else if (a.tJalan > 9) this.pulang(a); }
      else if (a.tahap === 'pulang') { if (di < 0.45 && datang) this.sampai(a); else if (a.tJalan > 14) { n.ke = undefined; this.henti(a); a.lepas = 0; } else if (datang) { const t = a.tJalan; this.jalan(a, q, true); a.tJalan = t; } }
      else if (a.tahap === 'laku') { a.u += dt; if (a.u > a.lama || (a.laku!.jauh && a.jarak < 3.5)) this.pulang(a); }
      else if ((a.jeda -= dt) <= 0) this.pilih(a);
    }
    this.oper.update(dt); this.kelereng.update(dt); for (const s of [this.oper, this.kelereng]) if (s.usai) { s.usai = false; for (const a of s.dua) if (a.hidup) this.pulang(a); }
    this.jemur();
  }
  /** Kegiatan berikutnya: urutannya diacak, dan yang barusan tidak langsung diulang. */
  private pilih(a: Aktor) {
    if (this.oper.menunggu(a) || this.kelereng.menunggu(a)) { a.jeda = 0.4; return; } const daftar = lakuDi(a.tempat!);
    if (!a.antre.length) { a.antre = daftar.filter((l) => !l.dulu); for (let i = a.antre.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a.antre[i], a.antre[j]] = [a.antre[j], a.antre[i]]; } if (a.antre.length > 1 && a.antre[a.antre.length - 1].id === a.lalu) a.antre.unshift(a.antre.pop()!); }
    if (terik(this.d.s.hour) > 0.6 && a.lalu !== 'kipas') { const i = a.antre.findIndex((l) => l.id === 'kipas'); if (i >= 0) a.antre.push(...a.antre.splice(i, 1)); } // siang terik: kipasnya diambil lebih dulu
    const l = a.antre.pop()!; a.jeda = 0.3; if (l.id === a.lalu || (l.jauh && a.jarak < 4) || (l.boleh && !l.boleh(a))) return; a.lalu = l.id;
    if (l.ke) { const q = a.tempat!, s = Math.sin(q.yaw), c = Math.cos(q.yaw), [m, k, h = 0] = l.ke; a.yawTuju = q.yaw + h; if (!this.jalan(a, { x: q.x + s * m + c * k, z: q.z + c * m - s * k })) return; a.laku = l; a.tahap = 'pergi'; return; }
    a.tahap = 'laku'; a.mulai(l);
  }
  /** Tali jemuran di halaman Nabila, dipasang dan dilipat selagi tidak ada yang melihat. */
  private padatJemur: Collider | null = null;
  private jemur() {
    const q = LETAK.halamanNabila, f = this.d.farel.pos, l = jarak(q, f), siang = this.d.s.hour > 5.5 && this.d.s.hour < 17; if (l > 80 || (this.jemuran && this.jemuran.visible === siang) || (this.jemuran && this.d.terlihat(q))) return;
    if (!this.jemuran) { if (!siang) return; const m = (this.jemuran = alat('jemuran')); m.position.set(q.x + Math.sin(q.yaw) * 0.42, walkHeight(q.x, q.z), q.z + Math.cos(q.yaw) * 0.42); m.rotation.y = q.yaw; this.d.scene.add(m); this.padatJemur = { x: m.position.x, z: m.position.z, hw: 0.87, hd: 0.06, rot: q.yaw, h: m.position.y + 1.05, y0: 0 }; } this.jemuran.visible = siang;
    const c = this.padatJemur!, i = colliders.indexOf(c); if (siang && i < 0) colliders.push(c); else if (!siang && i >= 0) colliders.splice(i, 1);
  }
  private titik = (q: Titik, ke: THREE.Vector3) => (typeof q !== 'string' ? ke.set(q[0], q[1], q[2]) : q === 'Farel' ? this.d.farel.char.kepala(ke) : this.d.orang(q as Tokoh).c.kepala(ke));

  /** Sesudah semua badan digerakkan: pose dan benda di tangan. */
  akhir(dt: number) {
    for (const a of this.semua) {
      if (!a.hidup) continue; const { n, m, laku: l } = a; if (!n.c.root.visible || !this.d.bebas(a.t)) { a.simpan(); a.sesi?.putus(); continue; }
      const kaki = !!n.ke, kerja = !kaki && a.tahap === 'laku' && l && !a.sesi; a.w = kerja ? Math.min(1, a.w + dt * 3.5) : a.w; a.m.lihat = null;
      if (kerja) { l.saat?.(a, dt); if (l.klip && !berulang(l.klip) && !m.klip && (a.sela += dt) >= (l.sela ?? SANTAI)) { a.sela = 0; m.main(l.klip); } } else if (!kaki) a.sesi?.saat(a);
      if (a.jarak < DEKAT && !a.sesi && !kaki && !(kerja && l.asyik)) m.lihat = 'Farel';
      m.update(dt, a.t === 'Pak RT' && kerja && toa.jalan ? Math.max(0, Math.sin(this.t * 17) * Math.sin(this.t * 5.3)) : -1, this.titik, true, n.c.root.position, kaki || !!n.duduk || !!n.tempel);
      if (!kerja) { if (!a.sesi) a.simpan(); continue; }
      if (l.pose) { const p = a.pose, w = a.w * a.w * (3 - 2 * a.w); p.fill(0); l.pose(a, p); for (let i = 0; i < PANJANG; i++) if (i < N.L || i > N.bR || i === N.bL || i === N.bR) p[i] *= w; n.c.lakon(p); }
      l.benda?.(a, dt);
    }
    this.oper.akhir(dt); this.kelereng.akhir(dt); this.ronda();
  }
  /** Pak RT membawa senter selama ronda, juga di perjalanan. */
  private ronda() {
    const a = this.semua[6], { n } = a, h = this.d.s.hour, r = n.c.root, ya = h >= RONDA && !n.pergi && r.visible && a.laku?.id !== 'kentong' && !n.patuh && !n.dipegang && !n.tempel && a.jarak < JAUH && (a.hidup ? this.d.bebas('Pak RT') : !!n.jalan);
    if (!ya) { if (this.nyala) { this.nyala = false; this.senter!.update(false, 0, 0, 0, 0, false); } return; } this.nyala = true; const y = r.rotation.y; (this.senter ??= new Senter(this.d.scene)).update(true, n.x, n.z, y, this.t, false);
    // tangannya mengikuti letak senter di peraga.ts, termasuk goyangnya
    const g = y + Math.sin(this.t * 0.9) * 0.35, s = Math.sin(g), c = Math.cos(g), v = this.genggam.set(n.x - 0.2 * c + 0.28 * s, r.position.y + 0.95, n.z + 0.2 * s + 0.28 * c); n.c.genggam('R'); n.c.raih('R', v, 1);
  }
  /** Pak RT sedang di kentongan dan pukulannya dibunyikan dari gerakannya. */
  get diKentongan() { const a = this.semua[6]; return a.hidup && a.tempat === LETAK.kentongan; }
  private genggam = new THREE.Vector3();
}
