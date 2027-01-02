import * as THREE from 'three';
import type { Player } from '../actors/player';
import type { Look } from '../actors/character';
import type { Rig } from '../actors/rig';
import type { NamaKlip } from '../actors/gerak';
import type { Mood } from '../actors/wardrobe';
import { radio, sfx, suaraDialog } from '../core/audio';
import type { Input } from '../core/input';
import type { Hud } from '../ui/hud';
import { pointBlocked, resolveCircle } from '../world/collision';
import type { AcaraGudang } from '../world/gudang';
import { bentukKresek, gembung } from '../world/isiWarung';
import type { AcaraTejo } from './rumahTejo';
import { walkHeight, type P2 } from '../world/layout';
import type { Orang } from './kegiatan/jenis';
import { DAGANGAN, garam, gimbot, helaiBulu, petasan, sandal } from './kegiatan/benda';
import { BENDA_UTANG } from './kegiatan/bendaUtang';
import { BENDA_SAMPINGAN } from './bendaSampingan';
import type { AcaraSampingan } from './temuan';
import { BENDA_JALUR } from './bendaJalur';
import { BENDA_KEPING } from './bendaKeping';
import { letakPipih, pegangBenda, putarHalus } from '../actors/pegangBenda';
import { tangkapan, kantongBerisi } from './kegiatan/tangkap';
import { bukaanWarung, rutePindah } from './pindah';
import { PUTAR_ADEGAN, Pemeran, bacaan, type P3, type Titik } from './pemeran';

// Memutar cutscene tanpa tombol: tiap babak berisi satu kalimat, gerakan, dan kamera, lalu babak berikutnya mulai sendiri.
export type { P3, Titik };
export interface Kamera {
  dari: P3; ke?: P3; lihat: Titik; lihatKe?: Titik; /** Geser titik yang dilihat ke atas atau ke bawah (m). */ naik?: number;
  fov?: number; fovKe?: number; /** Lama gerakannya (detik). Sesudah itu kamera tetap hanyut pelan. */ lama: number;
  /** Lama berpindah dari bidikan sebelumnya. Kosong = langsung berganti. */ geser?: number; /** Mengikuti dari belakang punggung Farel yang sedang berjalan. */ ikut?: boolean;
}
export interface Isyarat {
  /** Detik sejak babak dimulai. */ t?: number; siapa: string | string[];
  /** Tempat barang yang diambil sebelum sampai di tangan: di tanah, atau di mulut tas. */ dari?: P3;
  /** null = berhenti dan berdiri biasa. */ klip?: NamaKlip | null; mood?: Mood; /** null = lihat ke depan. */ lihat?: Titik | null;
  ke?: P2; laju?: number; /** Melangkah mundur, tetap menghadap ke depan. */ mundur?: boolean; hadap?: P2;
  /** Tangan kanan menuju sandal, lalu memegangnya, lalu melepasnya. */ tangan?: 'raih' | 'pegang' | 'lepas';
  /** Tangan kanan menepuk bahu orang ini; null = ditarik lagi. */ tepuk?: string | null; /** Tangan ini menyambut barang yang masih dipegang orang lain, sampai barangnya diterima. */ sambut?: { dari: string; sisi: 'L' | 'R' }; /** Barang di tangan kanan dan kiri; null = disimpan. */ bawa?: Bawaan | null; bawaKiri?: Bawaan | null; bunyi?: 'siul' | 'jago' | 'tabur' | 'coin' | 'fail' | 'terengah';
  /** Tangan menuju titik ini, dihitung dari detik sejak isyaratnya. null = ditarik lagi. */ raih?: ((t: number) => P3) | null; raihKiri?: ((t: number) => P3) | null; /** Matanya terpejam. */ merem?: boolean;
  /** Berjabat tangan kanan dengan orang ini; null = dilepas. Dipasang di keduanya. */ jabat?: string | null;
  /** Tangan menyentuh orang ini: dua tangan di pipi, atau tangan kanan mengusap kepala. null = ditarik lagi. */ sentuh?: { siapa: string; di: 'pipi' | 'kepala' } | null; /** Terlihat atau tidak. */ tampak?: boolean;
}
const BARANG = { petasan, gimbot, garam, bulu: helaiBulu, ...DAGANGAN, ikan: () => { const m = tangkapan('ikan', 1.6); m.scale.setScalar(0.55); return m as THREE.Mesh; }, kantongIkan: kantongBerisi, /** Kresek belanjaan yang berisi gula. */ kresekGula: () => { const m = bentukKresek(), g = gembung(1), isi = DAGANGAN.gula(); m.scale.set(g.xz, g.y, g.xz); isi.position.y = 0.075; m.add(isi); return m; }, ...BENDA_UTANG, ...BENDA_SAMPINGAN, ...BENDA_KEPING, ...BENDA_JALUR };
export type Bawaan = keyof typeof BARANG;
interface Barang { m: THREE.Mesh; apa: Bawaan; n: string; sisi: 'L' | 'R'; /** Tempatnya sebelum berpindah tangan. */ dari: THREE.Vector3 | null; /** Dan putarannya. */ dariQ: THREE.Quaternion | null; t: number }
/** Lama barang berpindah tangan dan masuk saku (detik). */
const PINDAH = 0.32, SAKU = 0.45;
/** Kejadian di dunia yang diatur game.ts selama adegan. */
export type Acara = 'angkotDatang' | 'angkotPergi' | 'cabutBulu' | 'bolaKeFarel' | 'bolaDigiring' | 'bolaDiRangga' | 'bolaDigulirkan' | 'plester' | 'kePuskesmas' | 'dariPuskesmas' | 'tidur' | 'selimut' | 'dudukDiKasur' | 'turunKasur' | 'bangun' | 'malamTurun' | 'malamBangun' | 'terasLihat' | 'terasDengar' | 'bukuBuka' | 'bukuTutup' | 'bukuSelip' | 'bukuHilang' | 'sore' | 'tudungBuka' | 'mulaiSuap' | 'yantoKabur' | 'yantoMogok' | 'yantoTurun' | 'yantoMelek' | 'yantoHilang' | 'spreiJatuh' | 'spreiLepas' | 'kalengAmbil' | 'kalengTaruh' | 'bukuAmbil' | 'warungTutup' | 'selimuti' | 'pulas' | 'rebah' | 'taruhSendok' | 'bukuKepingAmbil' | 'bukuKepingEmas' | AcaraGudang | AcaraSampingan | AcaraTejo;
export interface Babak {
  siapa?: string; teks?: string; /** Yang mulutnya ikut bergerak kalau `siapa` bukan satu tokoh. */ mulut?: string[];
  /** Paling sebentar (detik). */ lama?: number; /** Jeda sesudah kalimatnya selesai. Negatif = babak berikutnya menyela. */ jeda?: number;
  /** Waktu melompat: layarnya menggelap selama babak ini, lalu terang lagi di babak berikutnya. */ gelap?: boolean; /** Selesai begitu Farel sampai di tempatnya. */ sampai?: boolean; kamera?: Kamera; isyarat?: Isyarat[]; /** Benda: [detik, yang dilakukan]. */ benda?: [t: number, lakukan: (b: Benda) => void][]; /** Kejadian di dunia: [detik, nama]. */ acara?: [t: number, nama: Acara][];
  /** Pilihan 1, 2, 3 muncul dan adegannya menunggu. Kelanjutannya ada di `Lakon.cabang`. */ pilih?: boolean; /** Dilakukan kalau pemain lama tidak menjawab. */ tunggu?: Isyarat[];
}
export interface Lakon {
  /** Farel berjalan sendiri ke `di` kalau sudah dekat. */ farel: { /** Kosong = tetap di tempatnya. */ di?: P2; hadap: P2; /** Titik yang dilewati dulu supaya tidak menembus benda di depannya. */ lewat?: (dari: P2) => P2[]; /** Posenya diatur dari luar, misalnya terduduk atau di ranjang: tidak dipindah dan tidak diputar. */ diam?: boolean }; pemeran: Record<string, P2 & { yaw: number }>; /** Anak tambahan yang pulang sendiri setelah tidak terlihat. */ tamu?: Record<string, { look: Look; di: P2; yaw: number }>;
  /** Keadaan sejak gambar pertama. */ awal?: Isyarat[]; babak: Babak[]; /** Farel mulai dengan sandal kiri terlepas. */ sandal?: boolean; /** Semua orang langsung di tempatnya, tidak berjalan ke sana. */ langsung?: boolean; /** Bidikan pertama sudah berjalan selagi Farel menuju tempatnya. */ sambil?: boolean; /** Jalan raya dikosongkan. */ sepi?: boolean; /** Kamera langsung berganti di akhir, tidak meluncur ke belakang Farel. */ potong?: boolean;
  /** Kelanjutan sesudah pilihan, menurut nama opsinya di cerita.ts. */ cabang?: Record<string, Babak[]>; /** Radio tua berbunyi selama adegan. */ radio?: boolean; /** Menyambung adegan sebelumnya: petunjuk tombolnya tidak ditampilkan lagi. */ lanjutan?: boolean; /** Tanpa tabrakan, karena adegannya di dalam warung dan bangunannya satu balok padat. */ tembus?: boolean; /** Tidak kembali ke tempat semula sesudah adegan. */ tinggal?: string[];
}

/** Lama layarnya menggelap dan terang lagi (detik). */
const REDUP = 0.5;
const JEDA = 0.28, TAHAN = 0.8, KETUK = 0.35;
/** Sedekat ini (m) orangnya berjalan ke tempatnya; lebih jauh dari itu langsung di tempat. Dan lama menunggu jawaban sebelum ada yang gelisah (detik). */
const BERJALAN = 6.5, GELISAH = 8;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), halus = (u: number) => u * u * (3 - 2 * u), batas = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Sandal yang terbang, tergeletak, atau dipegang. */
export class Benda {
  readonly mesh: THREE.Mesh; readonly pos: THREE.Vector3; pemegang: Rig | null = null; private v = new THREE.Vector3(); private terbang = false;
  constructor(private scene: THREE.Scene, readonly farel: Player) { this.mesh = sandal(farel.char); this.pos = this.mesh.position; this.mesh.visible = false; scene.add(this.mesh); }
  /** Lempar dari `dari` (atau dari tempatnya sekarang) sampai jatuh di `ke` setelah `lama` detik. */
  lempar(ke: P2, lama: number, dari?: P3) {
    this.pemegang = null; if (dari) this.pos.set(...dari); const y = walkHeight(ke.x, ke.z) + 0.02;
    this.v.set((ke.x - this.pos.x) / lama, (y - this.pos.y) / lama + 4.9 * lama, (ke.z - this.pos.z) / lama); this.terbang = true; this.mesh.visible = true;
  }
  /** Farel memasukkan kakinya lagi. */
  pakai() { this.mesh.visible = false; this.farel.char.sandalSebelah(false); }
  update(dt: number) {
    const m = this.mesh, r = this.pemegang;
    if (r) { // digenggam di bagian tumit, ujungnya ke atas dan alasnya menghadap ke depan
      r.genggam('R'); r.telapakTangan('R', this.pos); m.rotation.set(-1.15, r.root.rotation.y, 0, 'YXZ'); this.pos.sub(this.v.set(0, 0, -0.055).applyQuaternion(m.quaternion)); return;
    }
    if (!this.terbang) return;
    this.v.y -= 9.8 * dt; this.pos.addScaledVector(this.v, dt); m.rotation.x += dt * 9; m.rotation.z += dt * 4;
    const y = walkHeight(this.pos.x, this.pos.z) + 0.02; if (this.v.y < 0 && this.pos.y <= y) { this.pos.y = y; m.rotation.set(0, m.rotation.y + 0.7, 0); this.terbang = false; sfx.guncang(0.7); }
  }
  buang() { this.scene.remove(this.mesh); this.mesh.geometry.dispose(); }
}

const ATAS = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), W = new THREE.Vector3(), Q = new THREE.Quaternion(), M4 = new THREE.Matrix4(), GX = new THREE.Vector3(), GY = new THREE.Vector3(), GZ = new THREE.Vector3(), BUKU_Q = new THREE.Quaternion(), /** Kemiringan buku yang dipegang di pangkuan (radian). */ MIRING_BUKU = 0.55;

interface Alat { scene: THREE.Scene; camera: THREE.PerspectiveCamera; hud: Hud; input: Input; farel: Player; orang(n: string): Orang | undefined; tamu(n: string, look: Look, di: P2, yaw: number): Orang; /** `langsung` = adegannya dilewati. */ acara(n: Acara, langsung: boolean): void }

export class Sutradara {
  aktif = false; readonly lihat = new THREE.Vector3();
  private l!: Lakon; private i = 0; private t = 0; private bicara = 0; private tahan = 0; private tertahan = false; private usai: (jawab?: string) => void = () => {};
  private main = new Map<string, Pemeran>(); private benda: Benda | null = null; private isyarat: Isyarat[] = []; private aksi: [number, (b: Benda) => void][] = []; private acara: [number, Acara][] = []; private letak = new Map<string, { x: number; z: number; yaw: number; patuh?: boolean; laju?: number }>();
  private kam: Kamera | null = null; private kamT = 0; private dariPos = new THREE.Vector3(); private dariLihat = new THREE.Vector3(); private dariFov = 50; private umur = 0;
  private opsi: [nama: string, teks: string][] = []; private jawab: string | undefined; private gelisah = false; private farelKe: { di: P2; laju: number; t: number; lewat: P2[] } | null = null; private farelHadap: number | null = null; private bawaan = new Map<string, Barang>(); /** Barang yang baru dilepas, supaya yang menerima melanjutkan dari situ. */ private bekas: { apa: Bawaan; m: THREE.Mesh; umur: number } | null = null; private masukSaku: { m: THREE.Mesh; rig: Pemeran['rig']; t: number }[] = [];
  private redup = 0; private surut = 0; private lepas = 9; private lepasPos = new THREE.Vector3(); private lepasQ = new THREE.Quaternion(); private lepasFov = 50;
  constructor(private a: Alat) {}
  /** Tokoh ini sedang dipegang adegan. */
  punya(n: string) { return this.aktif && this.main.has(n); }
  /** Adegannya di dalam warung: tidak ada tabrakan. */
  get tembus() { return this.aktif && !!this.l.tembus; }
  /** Badan seseorang masih dipegang, termasuk saat gerakannya memudar. */
  get sibuk() { return this.main.size > 0; }

  /** Farel berjalan ke tempatnya dulu sambil diikuti kamera dari belakang, baru adegannya mulai. Dipakai cerita yang mulai karena Farel mendekat. */
  datang(l: Lakon, usai: (jawab?: string) => void, opsi: [string, string][] = []) {
    const p = this.a.farel.pos, di = l.farel.di, jauh = di ? Math.hypot(di.x - p.x, di.z - p.z) : 0; if (!di || l.sambil || l.farel.diam || l.babak[0]?.gelap || jauh < 0.9 || jauh > 16) return this.mulai(l, usai, opsi);
    const dari = { x: p.x, z: p.z }, r = (l.farel.lewat?.(dari) ?? rutePindah(dari, di, (q) => resolveCircle(q, 0.3)).slice(1, -1)).filter((q) => Math.hypot(q.x - di.x, q.z - di.z) > 0.7), titik = [dari, ...r, di], panjang = titik.slice(1).reduce((a, q, i) => a + Math.hypot(q.x - titik[i].x, q.z - titik[i].z), 0);
    const laju = batas(panjang / 3, 1.9, 4.2), lama = panjang / laju;
    this.mulai({ farel: { hadap: l.farel.hadap }, pemeran: {}, tembus: l.tembus, sepi: l.sepi, lanjutan: true, babak: [{ sampai: true, kamera: { ikut: true, dari: [0, 0, 0], lihat: 'Farel', fov: 46, lama: lama + 1, geser: 1 } }] }, () => this.mulai(l, usai, opsi));
    this.farelHadap = Math.atan2(l.farel.hadap.x - di.x, l.farel.hadap.z - di.z); this.jalanFarel(di, laju, r, lama + 2);
  }
  /** `opsi` = [nama, tulisan] untuk babak `pilih`. */
  mulai(l: Lakon, usai: (jawab?: string) => void, opsi: [string, string][] = []) {
    l = { ...l }; /* yang mengikuti keadaan dibaca sekali saja */ this.bersihkan(); const { farel: p, hud, camera } = this.a; Object.assign(this, { l, usai, opsi, jawab: undefined, gelisah: false, farelKe: null, farelHadap: null, aktif: true, i: -1, tahan: 0, tertahan: true, kam: null, umur: 0, lepas: 1 });
    hud.lakon(true, !l.lanjutan); if (p.riding) p.toggleBike(); const tetap = !!(l.sandal || (l.langsung && !l.sambil)), F = { di: l.farel.di ?? { x: p.pos.x, z: p.pos.z }, hadap: l.farel.hadap }, jauh = Math.hypot(F.di.x - p.pos.x, F.di.z - p.pos.z); this.farelHadap = Math.atan2(F.hadap.x - F.di.x, F.hadap.z - F.di.z);
    if (l.farel.diam) this.farelHadap = null;
    else if (!tetap && jauh < BERJALAN) { if (jauh > 0.15) { const r = l.farel.lewat?.({ x: p.pos.x, z: p.pos.z }) ?? bukaanWarung(p.pos, F.di) ?? (l.sambil ? rutePindah({ x: p.pos.x, z: p.pos.z }, F.di, (q) => resolveCircle(q, 0.3)).slice(1, -1).filter((q) => Math.hypot(q.x - F.di.x, q.z - F.di.z) > 0.7) : []), titik: P2[] = [p.pos, ...r, F.di], panjang = titik.slice(1).reduce((a, q, i) => a + Math.hypot(q.x - titik[i].x, q.z - titik[i].z), 0); this.jalanFarel(F.di, batas(panjang / 1.7, 1.4, 3.1), r); } }
    else { p.teleport(F.di.x, F.di.z); p.yaw = this.farelHadap; p.char.root.rotation.y = p.yaw; p.char.root.position.copy(p.pos); }
    if (l.sandal) p.char.sandalSebelah(true); this.benda = new Benda(this.a.scene, p);
    for (const [n, q] of Object.entries(l.tamu ?? {})) this.a.tamu(n, q.look, q.di, q.yaw);
    this.main.set('Farel', new Pemeran('Farel', p.char, null));
    for (const n of [...Object.keys(l.pemeran), ...Object.keys(l.tamu ?? {})]) {
      const o = this.a.orang(n) as (Orang & { laju?: number }) | undefined, q = l.pemeran[n]; if (!o) continue; const dekat = !!q && !o.pergi && !tetap && Math.hypot(o.x - q.x, o.z - q.z) < BERJALAN;
      if (q && !dekat) { Object.assign(o, { x: q.x, z: q.z, yaw: q.yaw, pergi: false }); o.c.root.rotation.y = q.yaw; }
      this.letak.set(n, { x: q?.x ?? o.x, z: q?.z ?? o.z, yaw: q?.yaw ?? o.yaw, patuh: o.patuh, laju: o.laju }); o.patuh = true; o.ke = dekat && Math.hypot(o.x - q.x, o.z - q.z) > 0.15 ? { x: q.x, z: q.z } : undefined; if (dekat) o.laju = 1.6; if (dekat && !o.ke) o.yaw = q.yaw; this.main.set(n, new Pemeran(n, o.c, o));
    }
    this.dariPos.copy(camera.position); camera.getWorldDirection(V); this.lihat.copy(this.dariLihat.copy(camera.position).addScaledVector(V, 3)); /* bidikan pertama yang bergeser berangkat dari pandangan pemain */ this.dariFov = camera.fov;
    for (const q of l.awal ?? []) this.jalankan(q); this.lanjut(); void suaraDialog.siap([...l.babak, ...Object.values(l.cabang ?? {}).flat()].map((b) => b.teks));
  }
  /** Farel berjalan sendiri. Kalau tersangkut, ia langsung di tempatnya. */
  private jalanFarel(di: P2, laju: number, lewat: P2[] = [], habis = 4.5) {
    const p = this.a.farel, k = (this.farelKe = { di, laju, t: 0, lewat }); let macet = 0;
    p.kendali = (dt) => {
      while (lewat.length && Math.hypot(lewat[0].x - p.pos.x, lewat[0].z - p.pos.z) < 0.35) k.lewat = lewat = lewat.slice(1); const q = lewat[0] ?? di, dx = q.x - p.pos.x, dz = q.z - p.pos.z, d = Math.hypot(dx, dz), v = lewat.length ? laju : Math.min(laju, 0.5 + d * 4); k.t += dt;
      if (d < 0.06 || k.t > habis) return this.farelSampai();
      const x0 = p.pos.x, z0 = p.pos.z; p.pos.x += (dx / d) * Math.min(d, v * dt); p.pos.z += (dz / d) * Math.min(d, v * dt); if (k.t < habis - 1.5 && !this.l.tembus) resolveCircle(p.pos, 0.28);
      // tujuannya menempel benda: sudah cukup dekat, berhenti di situ dan tidak ditarik masuk ke bendanya
      macet = !lewat.length && d < 0.5 && Math.hypot(p.pos.x - x0, p.pos.z - z0) < Math.min(d, v * dt) * 0.35 ? macet + dt : 0; if (macet > 0.2) { k.di = { x: p.pos.x, z: p.pos.z }; return this.farelSampai(); } p.pos.y += (walkHeight(p.pos.x, p.pos.z) - p.pos.y) * Math.min(1, dt * 18);
      p.yaw += batas(wrap((d > 0.4 ? Math.atan2(dx, dz) : this.farelHadap ?? p.yaw) - p.yaw) * Math.min(1, dt * 9), -PUTAR_ADEGAN * dt, PUTAR_ADEGAN * dt); p.speed = v; p.pose = v > 3.6 ? 'lari' : v > 0.6 ? 'jalan' : 'diam'; p.sync(dt);
    };
  }
  private farelSampai() { const p = this.a.farel, k = this.farelKe; p.kendali = null; if (!k) return; this.farelKe = null; p.pos.set(k.di.x, walkHeight(k.di.x, k.di.z), k.di.z); p.speed = 0; p.pose = 'diam'; p.sync(0); }
  /** `langsung` = adegannya dilewati, jadi yang berjalan sudah sampai. */
  private jalankan(q: Isyarat, langsung = false, menyusul = false) {
    for (const n of Array.isArray(q.siapa) ? q.siapa : [q.siapa]) {
      const m = this.main.get(n); if (!m) continue; const o = m.orang as (Orang & { laju?: number; duduk?: number }) | null;
      if (q.klip !== undefined) m.main(q.klip); if (q.mood) m.mood = q.mood; if (q.lihat !== undefined) m.lihat = q.lihat;
      if (n === 'Farel' && q.hadap) this.farelHadap = Math.atan2(q.hadap.x - this.a.farel.pos.x, q.hadap.z - this.a.farel.pos.z);
      if (n === 'Farel' && q.ke) { const p = this.a.farel.pos, v = q.laju ?? 1.3, r = bukaanWarung(p, q.ke) ?? [], l = [p, ...r, q.ke].reduce((a, t, i, s) => (i ? a + Math.hypot(t.x - s[i - 1].x, t.z - s[i - 1].z) : 0), 0); /* keluar masuk warung lewat bukaannya */ const lama = menyusul && !langsung ? this.farelKe : null; if (lama) { /* belum sampai di titik sebelumnya: titik itu tetap dilewati, tidak memotong pagar */ const s = [...lama.lewat, lama.di, ...r], w = Math.min(3, Math.max(v, lama.laju) * 1.5), j = [p, ...s, q.ke].reduce((a, t, i, u) => (i ? a + Math.hypot(t.x - u[i - 1].x, t.z - u[i - 1].z) : 0), 0); this.jalanFarel(q.ke, w, s, Math.max(4.5, j / w + 1.5)); } else this.jalanFarel(q.ke, v, r, Math.max(4.5, l / v + 1.5)); if (langsung) this.farelSampai(); }
      if (q.tepuk !== undefined) { const lawan = q.tepuk && this.main.get(q.tepuk); m.raihKe = lawan ? 1 : 0; if (lawan) m.tuju = (v) => { lawan.rig.bahu(this.sisiDekat(m.rig, lawan.rig), v); v.y += 0.05 + Math.max(0, Math.sin(this.t * 9)) * 0.05; return v; }; }
      for (const [apa, sisi] of [[q.bawa, 'R'], [q.bawaKiri, 'L']] as const) if (apa !== undefined) { const k = n + sisi, lama = this.bawaan.get(k); if (lama) this.lepasBarang(k, lama, !langsung); if (apa) { this.ambilBarang(k, m, apa, n, sisi, !!q.raih); if (q.dari && !langsung) { const b = this.bawaan.get(k)!; b.dari = new THREE.Vector3(...q.dari); b.dariQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, m.rig.root.rotation.y + Math.PI, 0, 'YXZ')); } } }
      if (q.sambut) { const { dari, sisi } = q.sambut, ke = (v: THREE.Vector3) => { const b = [...this.bawaan.values()].find((o) => o.n === dari); return b ? v.copy(b.m.position).add(W.set(0, -0.055, 0)) : m.rig.telapakTangan(sisi, v); }; if (sisi === 'R') { m.tuju = ke; m.raihKe = 1; } else m.tujuKiri = ke; }
      if (q.sentuh !== undefined) this.sentuh(m, q.sentuh); if (q.jabat !== undefined) this.jabat(m, q.jabat);
      if (q.tampak !== undefined) m.rig.root.visible = q.tampak;
      if (q.merem !== undefined) m.merem = q.merem; if (q.bunyi && !langsung) sfx[q.bunyi]();
      for (const [f, sisi] of [[q.raih, 'R'], [q.raihKiri, 'L']] as const) if (f !== undefined) { const t0 = this.umur, ke = f && ((v: THREE.Vector3) => v.set(...f(this.umur - t0))); if (sisi === 'L') m.tujuKiri = ke; else { m.raihKe = ke ? 1 : 0; if (ke) m.tuju = ke; } }
      if (o && q.ke && langsung) { o.x = q.ke.x; o.z = q.ke.z; o.ke = undefined; } else if (o && q.ke) { if (this.l.tinggal?.includes(n)) o.duduk = undefined; /* pergi sungguhan, tidak duduk lagi */ o.ke = { ...q.ke }; o.laju = q.laju ?? 1.3; o.mundur = q.mundur; } if (o && q.hadap) o.yaw = Math.atan2(q.hadap.x - o.x, q.hadap.z - o.z);
      if (q.tangan === 'raih') { m.raihKe = 1; m.tuju = null; } if (q.tangan === 'pegang') { m.raihKe = 0; this.benda!.pemegang = m.rig; } if (q.tangan === 'lepas') m.raihKe = 0;
    }
  }
  private ambilBarang(k: string, m: Pemeran, apa: Bawaan, n: string, sisi: 'L' | 'R', sudah = false) {
    const b = BARANG[apa](), lain = [...this.bawaan.values()].find((o) => o.apa === apa), asal = lain?.m ?? (this.bekas?.apa === apa && this.umur - this.bekas.umur < 0.1 ? this.bekas.m : null), dari = asal && asal.position.clone(), dariQ = asal && asal.quaternion.clone(); this.a.scene.add(b);
    this.bawaan.set(k, { m: b, apa, n, sisi, dari, dariQ, t: 0 }); if (sisi === 'R') { if (!sudah) m.raihKe = 0; } else if (!sudah) m.tujuKiri = null;
    if (apa !== 'gimbot') return; const tepi = (s: 1 | -1) => (v: THREE.Vector3) => { this.letakGimbot(m, b); return v.set(s * 0.05, -0.012, s > 0 && m.klip === 'ketukGimbot' ? Math.abs(Math.sin(this.umur * 7)) * 0.06 : -0.004).applyQuaternion(b.quaternion).add(b.position); };
    // kedua tangan di tepi alatnya sejak gambar pertama
    m.tuju = tepi(1); m.tujuKiri = tepi(-1); m.raih = m.raihKe = m.raihKiri = 1;
  }
  /** Di depan dada dengan layar menghadap wajah. Alatnya yang ditaruh dulu, lalu tangannya menyusul. */
  private letakGimbot(m: Pemeran, b: THREE.Mesh) {
    const r = m.rig, u = r.root.scale.x; r.bahu('L', b.position); r.bahu('R', V); b.position.lerp(V, 0.5).add(V.set(0, -0.115 * u, 0.205 * u).applyAxisAngle(ATAS, r.root.rotation.y)); r.kepala(V);
    M4.lookAt(V, b.position, ATAS); b.quaternion.setFromRotationMatrix(M4); m.gagang = (m.gagang ?? new THREE.Vector3()).set(0, 0, 1).applyQuaternion(b.quaternion);
  }
  private lepasBarang(k: string, b: Barang, pelan = false) {
    this.bekas = { apa: b.apa, m: b.m, umur: this.umur }; this.bawaan.delete(k); const m = this.main.get(b.n);
    if (b.apa === 'gimbot' && m) { m.raihKe = 0; m.tujuKiri = m.gagang = null; m.tuju = (v) => v.copy(b.m.position); if (pelan) return void this.masukSaku.push({ m: b.m, rig: m.rig, t: 0 }); }
    b.m.removeFromParent(); b.m.geometry.dispose();
  }
  private sentuh(m: Pemeran, s: { siapa: string; di: 'pipi' | 'kepala' } | null) {
    const q = s && this.main.get(s.siapa); m.raihKe = q ? 1 : 0; m.tujuKiri = null; if (!q) return;
    // tangan kananku ke pipi kirinya, karena kami berhadapan
    const pipi = (sisi: 1 | -1) => (v: THREE.Vector3) => { const r = q.rig.root, u = r.scale.x; q.rig.kepala(v); return v.add(W.set(sisi * 0.115 * u, -0.03 * u, 0.05 * u).applyAxisAngle(ATAS, r.rotation.y)); };
    if (s.di === 'pipi') { m.tuju = pipi(1); m.tujuKiri = pipi(-1); } else m.tuju = (v) => { q.rig.kepala(v); v.y += 0.15 * q.rig.root.scale.x; return v.add(W.set(Math.sin(this.umur * 7) * 0.05, 0, -0.02).applyAxisAngle(ATAS, q.rig.root.rotation.y)); };
  }
  /** Kedua telapak bertemu di antara bahu kanannya, lebih dekat ke yang lengannya pendek, lalu naik turun bersama. */
  private jabat(m: Pemeran, n: string | null) {
    const q = n && this.main.get(n); m.raihKe = q ? 1 : 0; if (!q) return; m.jabat = true; const t0 = this.umur, [a, b] = m.rig.panjangLengan < q.rig.panjangLengan ? [m, q] : [q, m], maju = m.rig.majuJabat;
    m.tuju = (v) => { a.rig.bahu('R', v); b.rig.bahu('R', W); const la = a.rig.panjangLengan, lb = b.rig.panjangLengan, t = this.umur - t0, y = Math.max(v.y - la * 0.28, W.y - lb * 0.74) + Math.sin(Math.max(0, t - 0.45) * 9) * 0.03 * batas((t - 0.45) * 4, 0, 1); v.lerp(W, la / (la + lb)).setY(y); W.sub(v).setY(0).normalize(); return v.addScaledVector(W, m === b ? -maju : maju); };
  }
  private sisiDekat(a: Rig, b: Rig): 'L' | 'R' { b.bahu('L', V); const l = V.distanceTo(a.root.position); b.bahu('R', V); return V.distanceTo(a.root.position) < l ? 'R' : 'L'; }
  /** Lewati semuanya sampai pilihan berikutnya. Pilihannya sendiri tidak pernah terlewat. */
  private loncat(ke: number) {
    for (const q of this.isyarat) this.jalankan(q, true); for (const [, f] of this.aksi) f(this.benda!); this.sisaAcara(ke);
    for (let i = this.i + 1; i < ke; i++) { const b = this.l.babak[i]; for (const q of [...(b.isyarat ?? [])].sort((x, y) => (x.t ?? 0) - (y.t ?? 0))) this.jalankan(q, true); for (const [, f] of b.benda ?? []) f(this.benda!); }
    this.farelSampai(); for (const m of this.main.values()) if (m.orang?.ke) { const o = m.orang; o.x = o.ke!.x; o.z = o.ke!.z; o.ke = undefined; }
    this.isyarat = []; this.aksi = []; this.acara = []; this.i = ke - 1; this.tahan = 0; this.tertahan = true; this.lanjut();
  }
  /** Kejadian yang belum sempat terjadi sebelum babak `ke`, dijalankan seketika. */
  private sisaAcara(ke: number) { for (const [, n] of [...this.acara, ...this.l.babak.slice(this.i + 1, ke).flatMap((b) => b.acara ?? [])]) this.a.acara(n, true); this.acara = []; }
  private pilih(nama: string) { this.jawab = nama; this.tahan = 0; this.tertahan = true; this.l = { ...this.l, babak: [...this.l.babak.slice(0, this.i + 1), ...(this.l.cabang?.[nama] ?? [])] }; this.lanjut(); }
  /** Babak berikutnya. Isyarat yang belum sempat terjadi dijalankan dulu, supaya melewati satu kalimat tidak merusak kelanjutannya. */
  private lanjut() {
    for (const q of this.isyarat) this.jalankan(q, false, true); for (const [, f] of this.aksi) f(this.benda!); for (const [, n] of this.acara) this.a.acara(n, false);
    if (this.l.babak[this.i]?.gelap) this.redup = 1; this.i++; this.t = 0; const b = this.l.babak[this.i]; if (!b) return this.selesai(false);
    this.isyarat = [...(b.isyarat ?? [])].sort((x, y) => (x.t ?? 0) - (y.t ?? 0)); this.aksi = [...(b.benda ?? [])]; this.acara = [...(b.acara ?? [])];
    if (b.kamera) { if (b.kamera.geser) { this.dariPos.copy(this.a.camera.position); this.dariLihat.copy(this.lihat); this.dariFov = this.a.camera.fov; } this.kam = b.kamera; this.kamT = 0; }
    this.bicara = b.teks ? bacaan(b.teks) : 0; this.a.hud.kataLakon(b.siapa ?? null, b.teks); this.gelisah = false;
    if (b.pilih) this.a.hud.pilihLakon(this.opsi.map(([nama, teks]) => ({ text: teks, run: () => this.pilih(nama) })));
    this.waktunya();
  }
  /** Dipanggil tiap frame sebelum pemain dan warga digerakkan. */
  update(dt: number) {
    if (!this.aktif) return; const { input, hud } = this.a, tekan = input.held('interaksi'); this.t += dt; this.umur += dt;
    if (this.redup || this.l.babak[this.i].gelap) { this.redup = batas(this.redup + (this.l.babak[this.i].gelap ? dt : -dt) / REDUP, 0, 1); hud.redup(this.redup || null); }
    if (this.farelHadap !== null && !this.farelKe) this.a.farel.yaw += batas(wrap(this.farelHadap - this.a.farel.yaw) * Math.min(1, dt * 7), -PUTAR_ADEGAN * dt, PUTAR_ADEGAN * dt);
    const kini = this.l.babak[this.i], menunggu = !!kini.pilih;
    if (menunggu) { this.waktunya(); this.tertahan ||= tekan; hud.lewati(0); if (this.t > GELISAH && !this.gelisah) { this.gelisah = true; for (const q of kini.tunggu ?? []) this.jalankan(q); } return; }
    // ketuk = kalimat berikutnya, tahan = lewati semuanya. Tombol yang masih ditekan sejak sebelum adegan tidak dihitung.
    if (!tekan) { if (this.tahan > 0 && this.tahan < KETUK) { this.tahan = 0; return this.lanjut(); } this.tahan = 0; this.tertahan = false; } else if (!this.tertahan) this.tahan += dt;
    hud.lewati(Math.min(1, Math.max(0, this.tahan - 0.15) / (TAHAN - 0.15))); if (this.tahan >= TAHAN) { const ke = this.l.babak.findIndex((b, i) => i > this.i && b.pilih); return ke > 0 && !this.jawab ? this.loncat(ke) : this.selesai(true); }
    this.waktunya();
    const b = this.l.babak[this.i], jeda = b.jeda ?? JEDA;
    // selama rekamannya masih berbunyi, waktunya mengikuti rekaman
    if (b.teks) { const sisa = suaraDialog.sisa(); if (sisa !== null) this.bicara = Math.min(this.t + sisa, suaraDialog.lama(bacaan(b.teks)) + 1); } // rekaman yang tersendat tidak boleh menahan cerita
    if (b.sampai ? !this.farelKe : this.t >= Math.max(b.lama ?? 0, b.teks ? this.bicara + jeda : 0)) this.lanjut();
  }
  private waktunya() {
    while (this.isyarat.length && (this.isyarat[0].t ?? 0) <= this.t) this.jalankan(this.isyarat.shift()!);
    const jadi = this.aksi.filter(([t]) => t <= this.t); if (jadi.length) { this.aksi = this.aksi.filter((q) => !jadi.includes(q)); for (const [, f] of jadi) f(this.benda!); }
    while (this.acara.length && this.acara[0][0] <= this.t) this.a.acara(this.acara.shift()![1], false);
  }
  private bicaraKini(n: string) { const b = this.l.babak[this.i]; return !!b?.teks && this.t < this.bicara && (b.siapa === n || !!b.mulut?.includes(n)); }
  /** Dipanggil setelah semua badan digerakkan: gerakan, wajah, benda. */
  akhir(dt: number) {
    if (!this.main.size) return; if (!this.aktif && (this.surut -= dt) <= 0) return this.bersihkan();
    const keras = suaraDialog.sisa() === null ? batas(0.45 + 0.75 * Math.sin(this.umur * 17) * Math.sin(this.umur * 5.3), 0, 1) : suaraDialog.keras();
    for (const [n, m] of this.main) m.update(dt, this.aktif && this.bicaraKini(n) ? keras : -1, this.titik, this.aktif, this.benda!.pos, n === 'Farel' ? !!this.farelKe || !!this.l.farel.diam : !!(m.orang?.ke || m.orang?.tempel));
    this.benda!.update(dt); if (this.l.radio) radio.atur(this.aktif ? 0.5 : 0);
    this.masukSaku = this.masukSaku.filter((q) => { q.t += dt; const u = Math.min(1, q.t / SAKU); q.rig.genggam('R', 1 - u); q.rig.telapakTangan('R', V); q.m.position.lerp(V, Math.min(1, u * 1.6)); q.m.scale.setScalar(1 - halus(Math.max(0, u * 2 - 1))); if (u < 1) return true; q.m.removeFromParent(); q.m.geometry.dispose(); return false; });
    for (const q of this.bawaan.values()) {
      const { m: b, apa, n, sisi } = q, r = this.main.get(n)!.rig, y = r.root.rotation.y; q.t += dt; b.visible = r.root.visible; // orangnya belum terlihat, misalnya masih di dalam angkot
      if (apa === 'gimbot') { r.genggam('L', 0.6); r.genggam('R', 0.6); continue; } // letaknya sudah diatur sebelum tangannya
      if (apa.startsWith('buku')) { r.telapakTangan(sisi, b.position); r.genggam(sisi, 0.85); this.pegangBuku(r, sisi, b, dt, this.main.get(n)!); }
      else pegangBenda(b, r, sisi, apa, this.umur + sisi.charCodeAt(0), dt);
      if (apa === 'bulu') b.position.y += 0.035;
      if (apa === 'ikan') { const g = Math.sin(this.umur * 19) * 0.14; b.position.add(W.set(0.01, -0.03, 0.035).applyAxisAngle(ATAS, y)); b.rotation.set(-1.35 + g, y + 0.6, g, 'YXZ'); }
      if (q.dari && q.t < PINDAH) { const u = 1 - halus(q.t / PINDAH); b.position.lerp(q.dari, u); b.quaternion.slerp(q.dariQ!, u); }
    }
  }
  /** Buku dijepit di tepinya: jempol di satu sampul, empat jari di sampul lainnya. */
  private pegangBuku(r: Rig, sisi: 'L' | 'R', b: THREE.Object3D, dt: number, m: Pemeran) {
    // tangannya sedang dituntun ke satu titik: bukunya rebah miring menghadap pembacanya, dipegang di tepi kiri dan kanannya
    const kanan = m.raih * +!!m.raihKe, kiri = m.raihKiri * +!!m.tujuKiri, u = sisi === 'R' ? kanan : kiri, berdua = kanan > 0.5 && kiri > 0.5 && ![...this.bawaan.values()].some((o) => o.m !== b && this.main.get(o.n) === m); if (u > 0.5) {
      const maju = V.set(Math.sin(r.root.rotation.y), 0, Math.cos(r.root.rotation.y)), y = GY.copy(maju).multiplyScalar(Math.cos(MIRING_BUKU)).addScaledVector(ATAS, Math.sin(MIRING_BUKU)), z = GZ.copy(ATAS).multiplyScalar(Math.cos(MIRING_BUKU)).addScaledVector(maju, -Math.sin(MIRING_BUKU)), x = GX.crossVectors(y, z); M4.makeBasis(x, y, z); putarHalus(b, r, sisi, BUKU_Q.setFromRotationMatrix(M4), dt);
      if (berdua) b.position.add(r.telapakTangan(sisi === 'R' ? 'L' : 'R', W)).multiplyScalar(0.5); else b.position.addScaledVector(x, sisi === 'R' ? -0.06 : 0.06); b.position.addScaledVector(y, -0.06); r.genggam(sisi, 0.6); if (berdua) r.genggam(sisi === 'R' ? 'L' : 'R', 0.6); return;
    }
    // dijepit di antara jempol dan jari: berdiri di depan badan, atau menjulur dari ujung tangan selama lengannya ke bawah atau terangkat tinggi
    const w = halus(batas((Math.abs(r.arahLengan(sisi, W).y) - 0.45) / 0.4, 0, 1)); r.bentuk(sisi, w > 0.5 ? 'bukuGantung' : 'buku'); letakPipih(r, sisi, 'buku', b.position, b.quaternion); if (w <= 0) return;
    letakPipih(r, sisi, 'bukuGantung', GX, BUKU_Q); b.position.lerp(GX, w); b.quaternion.slerp(BUKU_Q, w);
  }
  private titik = (q: Titik, ke: THREE.Vector3) => (typeof q !== 'string' ? ke.set(...q) : q === 'sandal' ? ke.copy(this.benda!.pos) : this.main.get(q)?.rig.kepala(ke) ?? ke);

  /** Kamera adegan. Mengembalikan false kalau adegan tidak sedang berjalan. */
  kamera(dt: number) {
    const k = this.kam, c = this.a.camera; if (!this.aktif || !k) return false;
    if (k.ikut) return this.kameraIkut(dt, k); this.kamT += dt; const u = this.kamT / k.lama, e = u < 1 ? halus(u) * 0.94 + u * 0.06 : 1 + (u - 1) * 0.06, ke = k.ke ?? k.dari, g = k.geser ? halus(Math.min(1, this.kamT / k.geser)) : 1, s = this.umur;
    c.position.set(k.dari[0] + (ke[0] - k.dari[0]) * e, k.dari[1] + (ke[1] - k.dari[1]) * e, k.dari[2] + (ke[2] - k.dari[2]) * e);
    this.titik(k.lihat, V); if (k.lihatKe) V.lerp(this.titik(k.lihatKe, W), Math.min(1, e)); V.y += k.naik ?? 0;
    const baru = this.kamT <= dt && !k.geser; if (baru) this.lihat.copy(V); else if (g >= 1) this.lihat.lerp(V, Math.min(1, dt * 6)); else this.lihat.lerpVectors(this.dariLihat, V, g);
    if (g < 1) c.position.lerpVectors(this.dariPos, c.position, g);
    c.position.y = Math.max(c.position.y, walkHeight(c.position.x, c.position.z) + 0.12);
    // seperti dipegang tangan: goyang sangat pelan
    c.position.x += Math.sin(s * 0.9) * 0.006 + Math.sin(s * 2.3) * 0.002; c.position.y += Math.sin(s * 1.3 + 1) * 0.005; c.lookAt(this.lihat);
    const f0 = k.fov ?? 32, f1 = k.fovKe ?? f0, f = f0 + (f1 - f0) * Math.min(1, e); c.fov = this.dariFov + (f - this.dariFov) * (k.geser ? g : 1); c.updateProjectionMatrix(); return true;
  }
  private ikutPos = new THREE.Vector3(); private ikutTarik = 1; private ikutSisi = 1; private ikutArah = 0;
  /** Bagian jarak yang lega dari kepala Farel ke titik ini; 1 = tidak ada tiang atau tembok di antaranya. */
  private lega(qx: number, qy: number, qz: number) {
    const { x, y, z } = this.a.farel.pos, hy = y + 1.25, dx = qx - x, dy = qy - hy, dz = qz - z, n = Math.min(40, Math.ceil(Math.hypot(dx, dy, dz) / 0.2)); for (let i = 2; i <= n; i++) if (pointBlocked(x + (dx * i) / n, hy + (dy * i) / n, z + (dz * i) / n, 0.15)) return (i - 1.5) / n; return 1;
  }
  private kameraIkut(dt: number, k: Kamera) {
    const c = this.a.camera, p = this.a.farel; if (!this.kamT) this.ikutArah = p.yaw; this.ikutArah += wrap(p.yaw - this.ikutArah) * (1 - Math.exp(-dt * 2.6));
    const s = Math.sin(this.ikutArah), z = Math.cos(this.ikutArah), y = p.pos.y, o = this.ikutPos, di = (m: number) => ({ x: p.pos.x - s * 2.7 + z * 0.75 * m, z: p.pos.z - z * 2.7 - s * 0.75 * m });
    if (!this.kamT) { o.copy(c.position); this.ikutTarik = 1; } this.kamT += dt; let q = di(this.ikutSisi); if (this.lega(q.x, y + 1.75, q.z) < 1) { const r = di(-this.ikutSisi); if (this.lega(r.x, y + 1.75, r.z) >= 1) { this.ikutSisi *= -1; q = r; } }
    const g = halus(Math.min(1, this.kamT / (k.geser ?? 1))); o.lerp(V.set(q.x, y + 1.75, q.z), 1 - Math.exp(-dt * (1 + 3 * g))); // kameranya mendekat pelan kalau terhalang, tidak meloncat
    const mau = Math.max(0.36, this.lega(o.x, o.y, o.z)); this.ikutTarik += (mau - this.ikutTarik) * (1 - Math.exp(-dt * (mau < this.ikutTarik ? 13 : 3))); const u = this.ikutTarik, hy = y + 1.25; c.position.set(p.pos.x + (o.x - p.pos.x) * u, hy + (o.y - hy) * u + (1 - u) * 0.5, p.pos.z + (o.z - p.pos.z) * u); c.position.y = Math.max(c.position.y, walkHeight(c.position.x, c.position.z) + 0.12);
    this.lihat.lerp(V.set(p.pos.x + s * 1.2, y + 1.15, p.pos.z + z * 1.2), 1 - Math.exp(-dt * (2 + 5 * g))); c.lookAt(this.lihat); c.fov = this.dariFov + ((k.fov ?? 46) - this.dariFov) * g; c.updateProjectionMatrix(); return true;
  }
  /** Jalan raya dikosongkan selama adegan ini. */
  get sepi() { return this.aktif && !!this.l.sepi; }
  /** Mulai meluncur dari letak kamera sekarang. */
  mulaiLuncur() { const c = this.a.camera; this.lepas = 0; this.lepasPos.copy(c.position); this.lepasQ.copy(c.quaternion); this.lepasFov = c.fov; }
  /** Kamera meluncur dari bidikan terakhir ke belakang Farel, sementara pemain sudah bisa bergerak. */
  luncur(dt: number) {
    if (this.lepas >= 1) return; this.lepas = Math.min(1, this.lepas + dt / 1.3); const c = this.a.camera, e = halus(this.lepas);
    c.position.lerpVectors(this.lepasPos, c.position, e); Q.copy(c.quaternion); c.quaternion.copy(this.lepasQ).slerp(Q, e); c.fov = this.lepasFov + (c.fov - this.lepasFov) * e; c.updateProjectionMatrix();
  }
  /** Hentikan adegannya tanpa melanjutkan ceritanya. */
  batal() { if (this.aktif) { this.usai = () => {}; this.selesai(true); } }
  private selesai(dilewati: boolean) {
    if (dilewati) { this.sisaAcara(this.l.babak.length); for (const q of this.isyarat) if (q.siapa === 'Farel') this.jalankan(q, true); for (const b of this.l.babak.slice(this.i + 1)) for (const q of b.isyarat ?? []) if (q.siapa === 'Farel' && (q.ke || q.hadap)) this.jalankan(q, true); }
    this.farelSampai(); const { farel: p, hud, input } = this.a; if (this.farelHadap !== null) p.yaw = this.farelHadap; this.aktif = false; this.isyarat = []; this.aksi = []; this.acara = []; p.char.root.visible = true; this.surut = 0.7;
    for (const [n, m] of this.main) {
      m.main(null); m.lihat = null; m.raihKe = 0; m.tujuKiri = null; m.rig.usaiEkspresi(); const o = m.orang as (Orang & { laju?: number }) | null, q = this.letak.get(n); if (!o || !q) continue;
      // pulang ke tempatnya: berjalan kalau adegannya ditonton, langsung kalau dilewati
      o.patuh = q.patuh; o.mundur = false; if (this.l.tinggal?.includes(n) && o.ke && (o.laju ?? 0) > 3) continue; /* yang sedang lari keluar meneruskan larinya */ o.laju = q.laju; if (this.l.tinggal?.includes(n)) continue; o.ke = undefined; if (dilewati) { o.x = q.x; o.z = q.z; o.yaw = q.yaw; } else if (Math.hypot(o.x - q.x, o.z - q.z) > 0.15) o.ke = { x: q.x, z: q.z }; else o.yaw = q.yaw;
    }
    for (const m of this.main.values()) m.merem = false; this.benda!.pemegang = null; this.benda!.pakai(); for (const [k, b] of [...this.bawaan]) this.lepasBarang(k, b); input.yaw = p.yaw + Math.PI; input.pitch = 0.3;
    if (this.l.potong || (dilewati && this.l.farel.diam)) this.lepas = 1; else this.mulaiLuncur();
    if (this.redup) { this.redup = 0; hud.redup(null); } suaraDialog.henti(); hud.lakon(false); this.usai(this.jawab);
  }
  private bersihkan() { if (this.redup) { this.redup = 0; this.a.hud.redup(null); } radio.atur(0); this.main.clear(); this.letak.clear(); for (const { m } of [...this.bawaan.values(), ...this.masukSaku]) { m.removeFromParent(); m.geometry.dispose(); } this.bawaan.clear(); this.masukSaku = []; this.bekas = null; this.benda?.buang(); this.benda = null; }
}
