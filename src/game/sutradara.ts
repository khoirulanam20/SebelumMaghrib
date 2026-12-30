import * as THREE from 'three';
import type { Player } from '../actors/player';
import type { Look } from '../actors/character';
import type { Rig } from '../actors/rig';
import { KLIP, N, PANJANG, Pegas, ambil, type NamaKlip } from '../actors/gerak';
import type { Bibir, Mood } from '../actors/wardrobe';
import { sfx, suaraDialog } from '../core/audio';
import type { Input } from '../core/input';
import type { Hud } from '../ui/hud';
import { walkHeight, type P2 } from '../world/layout';
import type { Orang } from './kegiatan/jenis';
import { sandal } from './kegiatan/benda';

// Memutar cutscene tanpa tombol: tiap babak berisi satu kalimat, gerakan, dan kamera, lalu babak berikutnya mulai sendiri.
export type P3 = [x: number, y: number, z: number];
/** Nama tokoh (kepalanya diikuti), 'sandal', atau titik di dunia. */
export type Titik = string | P3;
export interface Kamera {
  dari: P3; ke?: P3; lihat: Titik; lihatKe?: Titik; /** Geser titik yang dilihat ke atas atau ke bawah (m). */ naik?: number;
  fov?: number; fovKe?: number; /** Lama gerakannya (detik). Sesudah itu kamera tetap hanyut pelan. */ lama: number;
  /** Lama berpindah dari bidikan sebelumnya. Kosong = langsung berganti. */ geser?: number;
}
export interface Isyarat {
  /** Detik sejak babak dimulai. */ t?: number; siapa: string | string[];
  /** null = berhenti dan berdiri biasa. */ klip?: NamaKlip | null; mood?: Mood; /** null = lihat ke depan. */ lihat?: Titik | null;
  ke?: P2; laju?: number; /** Melangkah mundur, tetap menghadap ke depan. */ mundur?: boolean; hadap?: P2;
  /** Tangan kanan menuju sandal, lalu memegangnya, lalu melepasnya. */ tangan?: 'raih' | 'pegang' | 'lepas';
}
export interface Babak {
  siapa?: string; teks?: string; /** Yang mulutnya ikut bergerak kalau `siapa` bukan satu tokoh. */ mulut?: string[];
  /** Paling sebentar (detik). */ lama?: number; /** Jeda sesudah kalimatnya selesai. Negatif = babak berikutnya menyela. */ jeda?: number;
  kamera?: Kamera; isyarat?: Isyarat[]; /** Benda: [detik, yang dilakukan]. */ benda?: [t: number, lakukan: (b: Benda) => void][];
}
export interface Lakon {
  farel: { di: P2; hadap: P2 }; pemeran: Record<string, P2 & { yaw: number }>; /** Anak tambahan yang pulang sendiri setelah tidak terlihat. */ tamu?: Record<string, { look: Look; di: P2; yaw: number }>;
  /** Keadaan sejak gambar pertama. */ awal?: Isyarat[]; babak: Babak[]; /** Farel mulai dengan sandal kiri terlepas. */ sandal?: boolean;
}

const JEDA = 0.28, TAHAN = 0.8, KETUK = 0.35;
const bacaan = (t: string) => Math.max(1.3, 0.7 + t.length * 0.062);
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), halus = (u: number) => u * u * (3 - 2 * u), batas = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Sandal yang terbang, tergeletak, atau dipegang. */
export class Benda {
  readonly mesh = sandal(); readonly pos = this.mesh.position; pemegang: Rig | null = null; private v = new THREE.Vector3(); private terbang = false;
  constructor(private scene: THREE.Scene, readonly farel: Player) { this.mesh.visible = false; scene.add(this.mesh); }
  /** Lempar dari `dari` (atau dari tempatnya sekarang) sampai jatuh di `ke` setelah `lama` detik. */
  lempar(ke: P2, lama: number, dari?: P3) {
    this.pemegang = null; if (dari) this.pos.set(...dari); const y = walkHeight(ke.x, ke.z) + 0.02;
    this.v.set((ke.x - this.pos.x) / lama, (y - this.pos.y) / lama + 4.9 * lama, (ke.z - this.pos.z) / lama); this.terbang = true; this.mesh.visible = true;
  }
  /** Farel memasukkan kakinya lagi. */
  pakai() { this.mesh.visible = false; this.farel.char.sandalSebelah(false); }
  update(dt: number) {
    const m = this.mesh; if (this.pemegang) { this.pemegang.telapakTangan('R', this.pos); m.rotation.set(0.5, this.pemegang.root.rotation.y, 1.2); return; }
    if (!this.terbang) return;
    this.v.y -= 9.8 * dt; this.pos.addScaledVector(this.v, dt); m.rotation.x += dt * 9; m.rotation.z += dt * 4;
    const y = walkHeight(this.pos.x, this.pos.z) + 0.02; if (this.v.y < 0 && this.pos.y <= y) { this.pos.y = y; m.rotation.set(0, m.rotation.y + 0.7, 0); this.terbang = false; sfx.guncang(0.7); }
  }
  buang() { this.scene.remove(this.mesh); this.mesh.geometry.dispose(); }
}

type Badan = Rig & { ekspresi(m: Mood, b: Bibir, l: -1 | 0 | 1, k: boolean): void; usaiEkspresi(): void };
class Pemeran {
  readonly pegas = new Pegas(); mood: Mood = 'biasa'; lihat: Titik | null = null; raih = 0; raihKe = 0; private klip: NamaKlip | null = null; private t = 0; private umur = Math.random() * 20; private kedip = 1 + Math.random() * 3; private ke = new Float32Array(PANJANG);
  private giliran = Math.floor(Math.random() * 3); private bibir: Bibir = 0; private bibirT = 0; private maju = Math.random() * 6;
  constructor(readonly nama: string, readonly rig: Badan, readonly orang: Orang | null) {}
  main(k: NamaKlip | null) { this.klip = k; this.t = 0; }
  /** `keras` = kerasnya suara 0..1 kalau sedang bicara, atau -1. */
  update(dt: number, keras: number, titik: (q: Titik, ke: THREE.Vector3) => THREE.Vector3, aktif: boolean, sandal: THREE.Vector3) {
    const { ke, rig } = this; this.umur += dt; this.t += dt; const bicara = keras >= 0;
    if (this.klip && !(KLIP[this.klip] as { ulang?: boolean }).ulang && this.t >= KLIP[this.klip].lama) this.klip = null;
    if (!aktif) this.klip = null; else if (bicara && !this.klip) { this.klip = (['bicaraA', 'bicaraB', 'bicaraC'] as const)[this.giliran++ % 3]; this.t = 0; }
    if (this.klip) ambil(KLIP[this.klip], this.t, ke); else ke.fill(0);
    let lirik: -1 | 0 | 1 = 0;
    if (aktif) {
      // berat badan berpindah kaki, dan badan tidak pernah benar-benar diam
      const u = this.umur + this.maju, geser = Math.tanh(Math.sin(u * 0.62) * 2.2); ke[N.geser] += geser * 0.022; ke[N.pinggul + 2] += geser * 0.035; ke[N.dada + 2] -= geser * 0.04; ke[N.dada] += Math.sin(u * 1.9) * 0.012; ke[N.leher + 2] += Math.sin(u * 0.83) * 0.03;
      if (bicara) { ke[N.leher] += Math.sin(u * 7.3) * 0.05 * keras + 0.04 * keras; ke[N.leher + 1] += Math.sin(u * 2.7) * 0.07; ke[N.leher + 2] += Math.sin(u * 3.9) * 0.04; }
      if (this.lihat) {
        const q = titik(this.lihat, V), k = rig.kepala(W), dx = q.x - k.x, dz = q.z - k.z, d = wrap(Math.atan2(dx, dz) - rig.root.rotation.y), a = batas(d, -1.35, 1.35);
        ke[N.leher + 1] += a * 0.62; ke[N.dada + 1] += a * 0.22; ke[N.leher] += batas(-Math.atan2(q.y - k.y, Math.hypot(dx, dz)), -0.45, 0.6) * 0.85;
        const sisa = d - (this.pegas.v[N.leher + 1] + this.pegas.v[N.dada + 1]); lirik = sisa > 0.24 ? 1 : sisa < -0.24 ? -1 : 0; // mata sampai lebih dulu daripada kepala
      }
    }
    this.pegas.update(dt, ke); rig.lakon(this.pegas.v);
    this.raih += (this.raihKe - this.raih) * Math.min(1, dt * 7); if (this.raih > 0.01) rig.raih('R', sandal, this.raih);
    if (!aktif) return;
    if ((this.kedip -= dt) < -0.11) this.kedip = 1.6 + Math.random() * 3.2;
    if ((this.bibirT -= dt) <= 0) { const b: Bibir = !bicara ? 0 : keras > 0.5 ? 2 : keras > 0.12 ? 1 : 0; if (b !== this.bibir) { this.bibir = b; this.bibirT = 0.07; } }
    rig.ekspresi(this.mood, this.bibir, lirik, this.kedip < 0);
  }
}
const V = new THREE.Vector3(), W = new THREE.Vector3(), Q = new THREE.Quaternion();

interface Alat { scene: THREE.Scene; camera: THREE.PerspectiveCamera; hud: Hud; input: Input; farel: Player; orang(n: string): Orang | undefined; tamu(n: string, look: Look, di: P2, yaw: number): Orang }

export class Sutradara {
  aktif = false; readonly lihat = new THREE.Vector3();
  private l!: Lakon; private i = 0; private t = 0; private bicara = 0; private tahan = 0; private tertahan = false; private usai: () => void = () => {};
  private main = new Map<string, Pemeran>(); private benda: Benda | null = null; private isyarat: Isyarat[] = []; private aksi: [number, (b: Benda) => void][] = []; private letak = new Map<string, { x: number; z: number; yaw: number; patuh?: boolean; laju?: number }>();
  private kam: Kamera | null = null; private kamT = 0; private dariPos = new THREE.Vector3(); private dariLihat = new THREE.Vector3(); private dariFov = 50; private umur = 0;
  private surut = 0; private lepas = 9; private lepasPos = new THREE.Vector3(); private lepasQ = new THREE.Quaternion(); private lepasFov = 50;
  constructor(private a: Alat) {}
  /** Tokoh ini sedang dipegang adegan. */
  punya(n: string) { return this.aktif && this.main.has(n); }

  mulai(l: Lakon, usai: () => void) {
    this.bersihkan(); const { farel: p, hud, camera } = this.a; Object.assign(this, { l, usai, aktif: true, i: -1, tahan: 0, tertahan: true, kam: null, umur: 0 });
    hud.lakon(true); if (p.riding) p.toggleBike(); p.teleport(l.farel.di.x, l.farel.di.z); p.yaw = Math.atan2(l.farel.hadap.x - l.farel.di.x, l.farel.hadap.z - l.farel.di.z); p.char.root.rotation.y = p.yaw; p.char.root.position.copy(p.pos);
    if (l.sandal) p.char.sandalSebelah(true); this.benda = new Benda(this.a.scene, p);
    for (const [n, q] of Object.entries(l.tamu ?? {})) this.a.tamu(n, q.look, q.di, q.yaw);
    this.main.set('Farel', new Pemeran('Farel', p.char, null));
    for (const n of [...Object.keys(l.pemeran), ...Object.keys(l.tamu ?? {})]) {
      const o = this.a.orang(n) as (Orang & { laju?: number }) | undefined, q = l.pemeran[n]; if (!o) continue; if (q) { Object.assign(o, { x: q.x, z: q.z, yaw: q.yaw, pergi: false }); o.c.root.rotation.y = q.yaw; }
      this.letak.set(n, { x: o.x, z: o.z, yaw: o.yaw, patuh: o.patuh, laju: o.laju }); o.patuh = true; o.ke = undefined; this.main.set(n, new Pemeran(n, o.c, o));
    }
    this.dariPos.copy(camera.position); camera.getWorldDirection(V); this.dariLihat.copy(camera.position).addScaledVector(V, 3); this.dariFov = camera.fov;
    for (const q of l.awal ?? []) this.jalankan(q); this.lanjut();
  }
  private jalankan(q: Isyarat) {
    for (const n of Array.isArray(q.siapa) ? q.siapa : [q.siapa]) {
      const m = this.main.get(n); if (!m) continue; const o = m.orang as (Orang & { laju?: number }) | null;
      if (q.klip !== undefined) m.main(q.klip); if (q.mood) m.mood = q.mood; if (q.lihat !== undefined) m.lihat = q.lihat;
      if (o && q.ke) { o.ke = { ...q.ke }; o.laju = q.laju ?? 1.3; o.mundur = q.mundur; } if (o && q.hadap) o.yaw = Math.atan2(q.hadap.x - o.x, q.hadap.z - o.z);
      if (q.tangan === 'raih') m.raihKe = 1; if (q.tangan === 'pegang') { m.raihKe = 0; this.benda!.pemegang = m.rig; } if (q.tangan === 'lepas') m.raihKe = 0;
    }
  }
  /** Babak berikutnya. Isyarat yang belum sempat terjadi dijalankan dulu, supaya melewati satu kalimat tidak merusak kelanjutannya. */
  private lanjut() {
    for (const q of this.isyarat) this.jalankan(q); for (const [, f] of this.aksi) f(this.benda!);
    this.i++; this.t = 0; const b = this.l.babak[this.i]; if (!b) return this.selesai(false);
    this.isyarat = [...(b.isyarat ?? [])].sort((x, y) => (x.t ?? 0) - (y.t ?? 0)); this.aksi = [...(b.benda ?? [])];
    if (b.kamera) { if (b.kamera.geser) { this.dariPos.copy(this.a.camera.position); this.dariLihat.copy(this.lihat); this.dariFov = this.a.camera.fov; } this.kam = b.kamera; this.kamT = 0; }
    this.bicara = b.teks ? bacaan(b.teks) : 0; this.a.hud.kataLakon(b.siapa ?? null, b.teks); this.waktunya();
  }
  /** Dipanggil tiap frame sebelum pemain dan warga digerakkan. */
  update(dt: number) {
    if (!this.aktif) return; const { input, hud } = this.a, tekan = input.held('interaksi'); this.t += dt; this.umur += dt;
    // ketuk = kalimat berikutnya, tahan = lewati semuanya. Tombol yang masih ditekan sejak sebelum adegan tidak dihitung.
    if (!tekan) { if (this.tahan > 0 && this.tahan < KETUK) { this.tahan = 0; return this.lanjut(); } this.tahan = 0; this.tertahan = false; } else if (!this.tertahan) this.tahan += dt;
    hud.lewati(Math.min(1, Math.max(0, this.tahan - 0.15) / (TAHAN - 0.15))); if (this.tahan >= TAHAN) return this.selesai(true);
    this.waktunya();
    const b = this.l.babak[this.i], jeda = b.jeda ?? JEDA;
    // selama rekamannya masih berbunyi, waktunya mengikuti rekaman
    if (b.teks) { const sisa = suaraDialog.sisa(); if (sisa !== null) this.bicara = Math.min(this.t + sisa, suaraDialog.lama(bacaan(b.teks)) + 1); } // rekaman yang tersendat tidak boleh menahan cerita
    if (this.t >= Math.max(b.lama ?? 0, b.teks ? this.bicara + jeda : 0)) this.lanjut();
  }
  private waktunya() {
    while (this.isyarat.length && (this.isyarat[0].t ?? 0) <= this.t) this.jalankan(this.isyarat.shift()!);
    const jadi = this.aksi.filter(([t]) => t <= this.t); if (jadi.length) { this.aksi = this.aksi.filter((q) => !jadi.includes(q)); for (const [, f] of jadi) f(this.benda!); }
  }
  private bicaraKini(n: string) { const b = this.l.babak[this.i]; return !!b?.teks && this.t < this.bicara && (b.siapa === n || !!b.mulut?.includes(n)); }
  /** Dipanggil setelah semua badan digerakkan: gerakan, wajah, benda. */
  akhir(dt: number) {
    if (!this.main.size) return; if (!this.aktif && (this.surut -= dt) <= 0) return this.bersihkan();
    const keras = suaraDialog.sisa() === null ? batas(0.45 + 0.75 * Math.sin(this.umur * 17) * Math.sin(this.umur * 5.3), 0, 1) : suaraDialog.keras();
    for (const [n, m] of this.main) m.update(dt, this.aktif && this.bicaraKini(n) ? keras : -1, this.titik, this.aktif, this.benda!.pos);
    this.benda!.update(dt);
  }
  private titik = (q: Titik, ke: THREE.Vector3) => (typeof q !== 'string' ? ke.set(...q) : q === 'sandal' ? ke.copy(this.benda!.pos) : this.main.get(q)?.rig.kepala(ke) ?? ke);

  /** Kamera adegan. Mengembalikan false kalau adegan tidak sedang berjalan. */
  kamera(dt: number) {
    const k = this.kam, c = this.a.camera; if (!this.aktif || !k) return false;
    this.kamT += dt; const u = this.kamT / k.lama, e = u < 1 ? halus(u) * 0.94 + u * 0.06 : 1 + (u - 1) * 0.06, ke = k.ke ?? k.dari, g = k.geser ? halus(Math.min(1, this.kamT / k.geser)) : 1, s = this.umur;
    c.position.set(k.dari[0] + (ke[0] - k.dari[0]) * e, k.dari[1] + (ke[1] - k.dari[1]) * e, k.dari[2] + (ke[2] - k.dari[2]) * e);
    this.titik(k.lihat, V); if (k.lihatKe) V.lerp(this.titik(k.lihatKe, W), Math.min(1, e)); V.y += k.naik ?? 0;
    const baru = this.kamT <= dt && !k.geser; if (baru) this.lihat.copy(V); else if (g >= 1) this.lihat.lerp(V, Math.min(1, dt * 6)); else this.lihat.lerpVectors(this.dariLihat, V, g);
    if (g < 1) c.position.lerpVectors(this.dariPos, c.position, g);
    c.position.y = Math.max(c.position.y, walkHeight(c.position.x, c.position.z) + 0.12);
    // seperti dipegang tangan: goyang sangat pelan
    c.position.x += Math.sin(s * 0.9) * 0.006 + Math.sin(s * 2.3) * 0.002; c.position.y += Math.sin(s * 1.3 + 1) * 0.005; c.lookAt(this.lihat);
    const f0 = k.fov ?? 32, f1 = k.fovKe ?? f0, f = f0 + (f1 - f0) * Math.min(1, e); c.fov = this.dariFov + (f - this.dariFov) * (k.geser ? g : 1); c.updateProjectionMatrix(); return true;
  }
  /** Kamera meluncur dari bidikan terakhir ke belakang Farel, sementara pemain sudah bisa bergerak. */
  luncur(dt: number) {
    if (this.lepas >= 1) return; this.lepas = Math.min(1, this.lepas + dt / 1.3); const c = this.a.camera, e = halus(this.lepas);
    c.position.lerpVectors(this.lepasPos, c.position, e); Q.copy(c.quaternion); c.quaternion.copy(this.lepasQ).slerp(Q, e); c.fov = this.lepasFov + (c.fov - this.lepasFov) * e; c.updateProjectionMatrix();
  }
  private selesai(dilewati: boolean) {
    const { farel: p, camera: c, hud, input } = this.a; this.aktif = false; this.isyarat = []; this.aksi = []; this.surut = 0.7;
    for (const [n, m] of this.main) {
      m.main(null); m.lihat = null; m.raihKe = 0; m.rig.usaiEkspresi(); const o = m.orang as (Orang & { laju?: number }) | null, q = this.letak.get(n); if (!o || !q) continue;
      // pulang ke tempatnya: berjalan kalau adegannya ditonton, langsung kalau dilewati
      o.patuh = q.patuh; o.laju = q.laju; o.ke = undefined; o.mundur = false; if (dilewati) { o.x = q.x; o.z = q.z; o.yaw = q.yaw; } else if (Math.hypot(o.x - q.x, o.z - q.z) > 0.15) o.ke = { x: q.x, z: q.z }; else o.yaw = q.yaw;
    }
    this.benda!.pemegang = null; this.benda!.pakai(); input.yaw = p.yaw + Math.PI; input.pitch = 0.3;
    this.lepas = 0; this.lepasPos.copy(c.position); this.lepasQ.copy(c.quaternion); this.lepasFov = c.fov;
    suaraDialog.henti(); hud.lakon(false); this.usai();
  }
  private bersihkan() { this.main.clear(); this.letak.clear(); this.benda?.buang(); this.benda = null; }
}
