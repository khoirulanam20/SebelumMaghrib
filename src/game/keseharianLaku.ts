import { hangat } from './imersiAturan';
import { pegangBenda } from '../actors/pegangBenda';
import { bendaHalus, kelerengHalus } from '../world/bendaHalus';
import * as THREE from 'three';
import { KLIP, N, PANJANG, type Lengan, type NamaKlip } from '../actors/gerak';
import type { Mood } from '../actors/wardrobe';
import { mainkan, sfx } from '../core/audio';
import { walkHeight } from '../world/layout';
import type { Npc } from './game';
import type { DuniaKeseharian } from './keseharian';
import { DAGANGAN, Taburan, kotak, petasan, rakit, sapuLidi, silinder } from './kegiatan/benda';
import { Pemeran, type P3 } from './pemeran';
import { LAMA_RONDA, POLA_RONDA, pukulKentongan, toa } from '../core/bunyiKampung';
import { KENTONGAN, LETAK, TITIK_RONDA, type Tempat, type Tokoh } from './tokoh';

// Isi keseharian: benda di tangan, dan daftar yang dikerjakan tokoh di tiap tempatnya.
type Sisi = 'L' | 'R';
type Bagian = [THREE.BufferGeometry, number][];
const bola = (r: number, x = 0, y = 0, z = 0) => new THREE.SphereGeometry(r, 10, 7).translate(x, y, z);
const kaus = (warna: number, x = 0): Bagian => [[kotak(0.2, 0.26, 0.018, x, -0.14), warna], [kotak(0.36, 0.09, 0.016, x, -0.06), warna]];
const ALAT = {
  catatan: () => rakit([[kotak(0.15, 0.012, 0.2), 0x7c2f2c], [kotak(0.138, 0.008, 0.186, 0, 0.009), 0xf6eed8], ...[0, 1, 2, 3, 4].map((i): Bagian[number] => [kotak(0.1 - (i % 3) * 0.015, 0.001, 0.004, 0, 0.0136, -0.06 + i * 0.026), 0x35508a])]),
  pulpen: DAGANGAN.pulpen, uang: DAGANGAN.tigaRibu, toples: DAGANGAN.toples, dagangan: DAGANGAN.teh, petasan, sapu: sapuLidi,
  kipas: () => rakit([[silinder(0.011, 0.011, 0.2, 0, 0.02), 0x8a6238], [new THREE.CylinderGeometry(0.115, 0.115, 0.008, 6).rotateX(Math.PI / 2).translate(0, 0.2, 0), 0xd8b45c], [new THREE.CylinderGeometry(0.075, 0.075, 0.011, 6).rotateX(Math.PI / 2).translate(0, 0.2, 0), 0xb5453a]]),
  lap: () => rakit([[kotak(0.13, 0.025, 0.1), 0xe8d9a8], [kotak(0.09, 0.09, 0.012, 0.01, -0.05, 0.04), 0xd8c48c]]),
  mangkuk: () => { const m = bendaHalus('mangkok', 'isi_biji'); m.geometry.scale(0.86, 0.86, 0.86); return m; },
  ketapel: () => rakit([[silinder(0.012, 0.012, 0.11, 0, 0.03), 0x7a4a2a], ...[-1, 1].map((s): Bagian[number] => [silinder(0.01, 0.009, 0.09, 0, 0.045).rotateZ(-s * 0.5).translate(0, 0.075, 0), 0x8a5a34]), [kotak(0.085, 0.006, 0.006, 0, 0.15), 0x2a2b2f]]),
  pemukul: () => rakit([[silinder(0.016, 0.012, 0.3, 0, 0.1), 0x8a5a34]]),
  mik: () => rakit([[silinder(0.016, 0.014, 0.15, 0, 0), 0x2a2b2f], [bola(0.028, 0, 0.085), 0x9aa2a8]]),
  obeng: () => rakit([[silinder(0.011, 0.011, 0.07, 0, 0.02), 0xf0b93a], [silinder(0.004, 0.004, 0.08, 0, -0.055), 0xb4bac0]]),
  butir: () => kelerengHalus(0.03, [[0, 0, 0, 0x3f8fd8]]),
  kelereng: () => kelerengHalus(0.03, ([[0, 0, 0x3f8fd8], [0.09, 0.03, 0xe2574c], [-0.08, 0.05, 0x59b36a], [0.02, 0.1, 0xf0b93a], [-0.04, -0.07, 0x9a63c4], [0.1, -0.06, 0xf08a3c]] as const).map(([x, z, w]) => [x, 0.03, z, w])),
  baju: () => rakit(kaus(0x6fb0d8)),
  bohlam: () => rakit([[bola(0.034, 0, 0.045), 0xfdf3d0], [silinder(0.014, 0.018, 0.035, 0, 0.002), 0xb4bac0]]),
  /** Tali jemuran rendah di halaman Nabila, dengan bakulnya. */
  jemuran: () => rakit([...[-0.85, 0.85].map((x): Bagian[number] => [silinder(0.022, 0.018, 1.05, x, 0.525, 0, 7), 0xc9a84e]), [kotak(1.7, 0.008, 0.008, 0, 0.95), 0xe8e2d0], ...[[-0.58, 0xe88aa8], [0.55, 0xf2d25a]].flatMap(([x, w]) => kaus(w, x)).map(([g, w]): Bagian[number] => [g.translate(0, 0.96, 0), w]), [silinder(0.13, 0.18, 0.16, -0.4, 0.08, -0.36, 14), 0xc49a5c], [bola(0.13, -0.4, 0.15, -0.36).scale(1, 0.9, 1), 0xf4efe6]]),
} satisfies Record<string, () => THREE.Mesh>;
export type Alat = keyof typeof ALAT;
const cetakan = new Map<Alat, THREE.Mesh>();
/** Bentuknya dibuat sekali, lalu dipakai bersama. */
export function alat(k: Alat) { let m = cetakan.get(k); if (!m) cetakan.set(k, (m = ALAT[k]())); const q = m.clone(); q.rotation.order = 'YXZ'; return q; }

/** Permainan berdua. `usai` = keduanya kembali ke tempatnya. */
export interface Sesi { usai: boolean; readonly dua: Aktor[]; putus(): void; /** Sebelum badannya digerakkan. */ saat(a: Aktor): void }
/** Satu tokoh yang sedang mengerjakan kesehariannya. */
export class Aktor {
  readonly m: Pemeran; readonly benda = new Map<Alat, THREE.Mesh>(); readonly pose = new Float32Array(PANJANG); readonly arah: P3 = [0, 0, 0];
  hidup = false; tahap: 'diam' | 'pergi' | 'laku' | 'pulang' = 'diam'; tempat: Tempat | null = null; laku: Laku | null = null; /** Lama mengerjakannya, dan sampai kapan (detik). */ u = 0; lama = 0; jeda = 1; lalu = ''; antre: Laku[] = [];
  /** Kemunculan gerakannya, 0..1. */ w = 0; sela = 0; nanti = 0; ganti = 0; jarak = 99; lepas = 0; tJalan = 0; /** Yang dipasang sendiri, supaya milik orang lain tidak ikut dihapus. */ keKu: object | null = null; rantauKu: object | null = null; yawKu: number | null = null;
  sesi: Sesi | null = null; taburan: Taburan | null = null; readonly panjang: number;
  constructor(readonly t: Tokoh, readonly n: Npc, readonly d: DuniaKeseharian, private mood: Mood) { this.m = new Pemeran(t, n.c, n); this.panjang = (t === 'Mbah' || t === 'Mas Yanto' || t === 'Pak RT' ? 0.5 : 0.36) * n.c.root.scale.x; this.m.mood = mood; }
  get yaw() { return this.n.c.root.rotation.y; }
  alat(k: Alat) { let b = this.benda.get(k); if (!b) { this.benda.set(k, (b = alat(k))); this.d.scene.add(b); } b.visible = true; return b; }
  simpan() { for (const b of this.benda.values()) b.visible = false; if (this.taburan) this.taburan.mesh.visible = false; }
  hadap(yaw: number) { this.n.yaw = this.yawKu = yaw; }
  private fR = (v: THREE.Vector3) => this.laku?.R?.(this, v) ?? v.copy(this.rBekas); private fL = (v: THREE.Vector3) => this.laku?.L?.(this, v) ?? v; private rBekas = new THREE.Vector3();
  mulai(l: Laku | null) {
    const { m } = this; if (this.laku?.R) { this.n.c.telapakTangan('R', this.rBekas); } this.laku = l; this.u = this.w = this.sela = this.nanti = this.ganti = 0; if (m.klip !== (l?.klip ?? null)) m.main(l?.klip ?? null); m.merem = false; m.mood = l?.mood ?? this.mood; m.lihat = null; m.tujuKiri = l?.L ? this.fL : null; m.raihKe = l?.R ? 1 : 0; if (l?.R) m.tuju = this.fR;
    if (l) { this.lama = l.lama[0] + Math.random() * (l.lama[1] - l.lama[0]); if (this.tempat) this.hadap((this.tahap === 'laku' && l.ke ? this.yawTuju : this.tempat.yaw) + (l.yaw ?? 0)); }
  }
  yawTuju = 0;
  /** Titik di depan bahu, dalam panjang lengan: maju, menjauh dari badan, ke atas. */
  depan(sisi: Sisi, maju: number, samping: number, naik: number, v: THREE.Vector3) { this.n.c.bahu(sisi, v); return this.geser(v, maju * this.panjang, samping * this.panjang * (sisi === 'L' ? 1 : -1), naik * this.panjang); }
  /** Geser titik di dunia menurut arah hadapnya (m). */
  geser(v: THREE.Vector3, maju: number, kiri: number, naik: number) { const s = Math.sin(this.yaw), c = Math.cos(this.yaw); v.x += s * maju + c * kiri; v.z += c * maju - s * kiri; v.y += naik; return v; }
  /** Titik di tanah: `maju` dan `kiri` dari kakinya. */
  tanah(maju: number, kiri: number, naik: number, v: THREE.Vector3) { this.geser(v.set(this.n.x, 0, this.n.z), maju, kiri, 0); v.y = walkHeight(v.x, v.z) + naik; return v; }
  /** Melihat ke satu titik sejauh 9 m; `sudut` dari arah hadapnya. */
  pandang(sudut: number, naik = 0.9) { const y = this.yaw + sudut; this.arah[0] = this.n.x + Math.sin(y) * 9; this.arah[1] = walkHeight(this.n.x, this.n.z) + naik; this.arah[2] = this.n.z + Math.cos(y) * 9; this.m.lihat = this.arah; }
  lihatDi(v: THREE.Vector3) { v.toArray(this.arah); this.m.lihat = this.arah; }
  /** Benda di satu tangan, digenggam seperti di adegan. */
  pegang(k: Alat, sisi: Sisi, rx = 0.25, rz = 0.15, ry = 0, kepal = 1) { const b = this.alat(k), r = this.n.c; if (k === 'pulpen' || k === 'uang') { pegangBenda(b, r, sisi, k, this.u, 1 / 40); return b; } r.telapakTangan(sisi, b.position); r.genggam(sisi, kepal); b.rotation.set(rx, this.yaw + ry, rz); return b; }
}

/** Satu hal yang dikerjakan. */
export interface Laku {
  id: string; lama: [number, number]; klip?: NamaKlip; /** Jeda sebelum gerakan sekali jalan diulang (detik). */ sela?: number; mood?: Mood; /** Hadapnya, dari arah tempatnya. */ yaw?: number; /** Dikerjakan di titik ini: maju, kiri (m) dari tempatnya. */ ke?: [maju: number, kiri: number, hadap?: number];
  /** Membelakangi tamu: berhenti kalau Farel mendekat. */ jauh?: boolean; /** Tidak menengok ke Farel. */ asyik?: boolean; /** Dikerjakan begitu tiba, sekali saja. */ dulu?: boolean; boleh?(a: Aktor): boolean;
  /** Sebelum badannya digerakkan. */ saat?(a: Aktor, dt: number): void; /** Tujuan tangannya. */ R?(a: Aktor, v: THREE.Vector3): THREE.Vector3; L?(a: Aktor, v: THREE.Vector3): THREE.Vector3;
  /** Sikap tambahan di atas klipnya. */ pose?(a: Aktor, p: Float32Array): void; /** Sesudah badannya digerakkan: letak bendanya. */ benda?(a: Aktor, dt: number): void;
}
const V = new THREE.Vector3(), W = new THREE.Vector3(), U = new THREE.Vector3(), BAWAH = new THREE.Vector3(0, -1, 0);
const tangan = (p: Float32Array, sisi: Sisi, l: Lengan) => { p.set(l, N[sisi]); p[sisi === 'L' ? N.bL : N.bR] = 1; }, halus = (t: number) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };
/** Melirik ke kanan dan kiri, tiap kali ke arah lain. */
const celingak = (lebar: number, tiap = 2.4) => (a: Aktor) => { if (a.u < a.ganti) return; a.ganti = a.u + tiap * (0.7 + Math.random() * 0.7); a.nanti = a.nanti > 0 ? -1 : 1; a.pandang(a.nanti * lebar * (0.35 + Math.random() * 0.65)); };
const lihatTangan = (sisi: Sisi) => (a: Aktor) => a.lihatDi(a.n.c.telapakTangan(sisi, U));

const catat = (id = 'catat', o: Partial<Laku> = {}): Laku => ({ id, lama: [8, 13], klip: 'menulis',
  L: (a, v) => a.depan('L', 0.66, -0.22, -0.4, v),
  R: (a, v) => { const t = a.u, henti = Math.sin(t * 0.8) > 0.75; a.depan('L', 0.66, -0.22, -0.4, v); return a.geser(v, 0.02 - (Math.floor(t * 0.4) % 4) * 0.012, 0.03 - ((t * 0.4) % 1) * 0.08 + (henti ? 0 : Math.sin(t * 17) * 0.006), henti ? 0.1 : 0.055 + Math.sin(t * 13) * 0.004); },
  saat: (a) => { if (Math.sin(a.u * 0.8) > 0.75) a.pandang(0.5, 1.2); else lihatTangan('L')(a); },
  benda: (a) => { a.pegang('catatan', 'L', -0.45, 0, 0, 0.6).position.y += 0.02; a.pegang('pulpen', 'R'); }, ...o });
const kipas: Laku = { id: 'kipas', lama: [7, 12], boleh: (a) => hangat(a.d.s.hour), saat: celingak(0.7, 3), pose: (a, p) => { const k = Math.sin(a.u * 8.5); p[N.dada] = -0.04; p[N.leher] = -0.06; p[N.leher + 2] = 0.06; tangan(p, 'R', [-0.82 + k * 0.05, 0, 0.3, -1.7, -0.35 + k * 0.2]); }, benda: (a) => { a.pegang('kipas', 'R', -0.25, 0.2, Math.sin(a.u * 8.5 - 0.4) * 0.55); } };
const hitung: Laku = { id: 'hitung', lama: [6, 10], klip: 'hitungUang', saat: lihatTangan('L'), benda: (a) => { a.pegang('uang', 'L', -0.7, 0, 0, 0.6); a.n.c.genggam('R', 0.5); } };
/** Mengambil dagangan satu per satu, dilihat, lalu disusun lagi. */
const tataRak: Laku = { id: 'tataRak', lama: [8, 12], yaw: Math.PI, jauh: true,
  R: (a, v) => { const u = (a.u % 3.2) / 3.2, k = halus(u / 0.3) - halus((u - 0.7) / 0.3), i = Math.floor(a.u / 3.2) % 3; return a.depan('R', 0.95 - 0.35 * k, 0.15 - 0.45 * k + (i - 1) * 0.12, (i % 2 ? 0.05 : 0.4) * (1 - k) - 0.2 * k, v); },
  saat: lihatTangan('R'), pose: (a, p) => { const u = (a.u % 3.2) / 3.2; p[N.dada] = 0.16 * (1 - Math.sin(u * Math.PI)); tangan(p, 'L', [-0.35, 0, 0.15, -1.1, -0.5]); }, benda: (a) => { a.pegang('dagangan', 'R', 0.05, 0, 0, 0.5); } };
const lapToples: Laku = { id: 'lapToples', lama: [7, 11], L: (a, v) => a.depan('L', 0.55, -0.35, -0.55, v), saat: lihatTangan('L'),
  R: (a, v) => { a.depan('L', 0.55, -0.35, -0.55, v); return a.geser(v, 0.09 + Math.cos(a.u * 6) * 0.025, -0.1 + Math.cos(a.u * 6) * 0.03, 0.11 + Math.sin(a.u * 6) * 0.05); }, benda: (a) => { const b = a.pegang('toples', 'L', 0, 0, 0, 0.4); a.geser(b.position, 0.05, -0.04, -0.03); a.pegang('lap', 'R', 1.2, 0, 0, 0.5); } };
const menguap: Laku = { id: 'menguap', lama: [4, 6], klip: 'menguap', sela: 9, asyik: true, saat: (a) => { a.m.merem = a.u > 0.5 && a.u < 2; } };
const lihat = (id: string, lebar: number, klip?: NamaKlip, o: Partial<Laku> = {}): Laku => ({ id, lama: [5, 9], klip, saat: celingak(lebar), ...o });
const sekali = (id: string, klip: NamaKlip, sela: number, o: Partial<Laku> = {}): Laku => ({ id, lama: [4, 6], klip, sela, ...o });

// ---------- menyapu: gerakannya sama dengan Farel di kegiatan/halaman.ts ----------
const SERET = 0.56, arahSapu = (f: number) => { const u = f - Math.floor(f); return u < SERET ? -0.78 + 1.42 * halus(u / SERET) : 0.64 - 1.42 * halus((u - SERET) / (1 - SERET)); }, angkatSapu = (f: number) => { const u = f - Math.floor(f); return u < SERET ? 0 : Math.sin(((u - SERET) / (1 - SERET)) * Math.PI) ** 1.5 * 0.13; };
const sapu = (id: string, ke?: Laku['ke']): Laku => ({ id, lama: [9, 14], ke, asyik: true,
  saat: (a, dt) => { const f = a.u / 1.15; if (Math.floor(f) !== Math.floor(f - dt / 1.15) && a.jarak < 18) mainkan('langkah_rumput_lari', { pos: a.n.c.root.position, vol: 0.4, ref: 2, laju: 0.7 + Math.random() * 0.12 }); },
  pose: (a, p) => { const g = arahSapu(a.u / 1.15 + 0.07); p[N.pinggul + 1] = g * 0.12; p[N.dada] = 0.42; p[N.dada + 1] = g * 0.32; p[N.dada + 2] = -g * 0.06; p[N.leher] = -0.05; p[N.leher + 1] = -g * 0.2; p[N.jongkok] = 0.16; p[N.geser] = g * 0.03; },
  benda: (a) => {
    const k = a.n.c, besar = a.t === 'Mbah' ? 1.58 : 1, f = a.u / 1.15, lengan = arahSapu(f + 0.03), naik = angkatSapu(f), y = a.yaw + arahSapu(f - 0.02), b = a.alat('sapu'); k.root.updateMatrixWorld(true); k.root.localToWorld(V.set(-0.15 + lengan * 0.15, 0.4 + naik * 0.35, 0.27 - Math.abs(lengan) * 0.05).multiplyScalar(besar));
    const tinggi = V.y - walkHeight(V.x + Math.sin(y) * 0.6, V.z + Math.cos(y) * 0.6) - naik, maju = Math.sqrt(Math.max(0.04, 0.76 ** 2 - tinggi ** 2)); W.set(Math.sin(y) * maju, -tinggi, Math.cos(y) * maju).normalize();
    k.genggam('R'); k.raih('R', V, a.w, W); k.genggam('L', 0.35); k.raih('L', k.root.localToWorld(U.set(0.19, 0.47, 0.03).multiplyScalar(besar)), a.w); k.telapakTangan('R', b.position); b.quaternion.setFromUnitVectors(BAWAH, W); } });
const ayam: Laku = { id: 'ayam', lama: [7, 10], ke: [-0.3, -0.3, -1.4], klip: 'lempar', sela: 1.5, asyik: true, L: (a, v) => a.depan('L', 0.55, -0.1, -0.5, v), saat: (a) => { if (a.m.klip && a.ganti !== 1 && a.u > a.nanti + 0.45) { a.ganti = 1; if (a.jarak < 14) mainkan('langkah_rumput_jalan', { pos: a.n.c.root.position, vol: 0.5, ref: 2, laju: 1.6 }); a.n.c.telapakTangan('R', V); (a.taburan ??= new Taburan(a.d.scene, new THREE.IcosahedronGeometry(0.02), 0xf0c33a, 36)).lempar(V.x, V.y, V.z, a.yaw, 12, 1.6, walkHeight(V.x + Math.sin(a.yaw), V.z + Math.cos(a.yaw))); } if (!a.m.klip) { a.ganti = 0; a.nanti = a.u; } a.lihatDi(a.tanah(1.4, 0, 0, U)); },
  benda: (a, dt) => { a.pegang('mangkuk', 'L', 0, 0, 0, 0.5); a.n.c.genggam('R', 0.6); if (a.taburan) { a.taburan.mesh.visible = true; a.taburan.update(dt); } } };

// ---------- anak-anak ----------
/** Duduk di tanah sambil mengutak-atik barang di tangan kiri dengan tangan kanan. */
const DI_PANGKUAN = [0.8, -0.3, -0.12] as const;
const utak = (id: string, o: Partial<Laku>): Laku => ({ id, lama: [9, 14], klip: 'dudukTunduk', L: (a, v) => a.depan('L', ...DI_PANGKUAN, v), R: (a, v) => { a.depan('L', ...DI_PANGKUAN, v); return a.geser(v, Math.sin(a.u * 5) * 0.012, -0.06 + Math.sin(a.u * 9) * 0.008, 0.06 + Math.sin(a.u * 3) * 0.012); }, saat: lihatTangan('L'), ...o });
const ketapel = utak('ketapel', { benda: (a) => { a.pegang('ketapel', 'L', 0.1, 0.1); a.pegang('obeng', 'R', 0.3, -0.5); } });
/** Dafa merakit petasan, lalu kaget sendiri. */
const MELETUP = 6.5, LEPAS = MELETUP + 0.35;
const rakitPetasan: Laku = utak('petasan', { lama: [10.5, 11.5], asyik: true,
  saat: (a) => { const { m } = a, k = a.u < MELETUP ? 0 : a.u < MELETUP + 1.3 ? 1 : 2; if (k !== a.nanti) { a.nanti = k; if (k === 1) { m.main('kaget'); m.mood = 'kaget'; m.raihKe = 0; m.tujuKiri = null; } else { m.main('tertawa'); m.mood = 'senang'; } } if (k < 2) a.lihatDi(k ? a.tanah(0.5, 0, 0, U) : a.n.c.telapakTangan('L', U)); else m.lihat = 'Rangga'; },
  benda: (a) => { if (a.u < MELETUP) { a.pegang('petasan', 'L', 0.2, 0.1, 0, 0.5); a.n.c.genggam('R', 0.6); return; } const b = a.alat('petasan'), u = Math.min(1, (a.u - MELETUP) / (LEPAS - MELETUP)); if (u < 1) { a.tanah(0.5, 0, 0.03, V); b.position.lerp(V, u * u); b.rotation.set(1.57 * u, a.yaw, 0); } } });
const jemur: Laku = { id: 'jemur', lama: [10, 14.5], asyik: true,
  saat: (a) => { const u = a.u % 5, k = u < 1.3 ? 'pungut' : null; if (a.m.klip !== k) a.m.main(k); a.lihatDi(u < 1.3 ? a.tanah(0.1, -0.4, 0.15, U) : a.geser(a.tanah(0.4, 0, 0, U), 0, 0, 0.9)); },
  R: (a, v) => (a.u % 5 < 1.3 ? a.tanah(0.12, -0.36, 0.18, v) : a.depan('R', 0.85, 0.05, 0.5, v)), L: (a, v) => (a.u % 5 < 1.3 ? a.depan('L', 0.6, 0, -0.6, v) : a.depan('L', 0.85, 0.05 - Math.max(0, Math.sin(a.u * 5)) * 0.2, 0.5, v)),
  benda: (a) => { const u = a.u % 5; if (u < 0.9 || u > 4.75) { const b = a.benda.get('baju'); if (b) b.visible = false; return; } const b = a.alat('baju'), k = halus((u - 1.4) / 0.6); a.n.c.telapakTangan('R', V); a.n.c.telapakTangan('L', W); b.position.copy(V).lerp(W.add(V).multiplyScalar(0.5), k); b.rotation.set(Math.sin(a.u * 7) * 0.12 * (1 - halus((u - 3) / 0.8)), a.yaw, 0); a.n.c.genggam('R', 0.8); a.n.c.genggam('L', 0.8 * k); } };
const tata: Laku = { id: 'tata', lama: [8, 13], klip: 'pungut', saat: (a) => a.lihatDi(a.tanah(0.4, -0.05, 0, U)), R: (a, v) => { const i = Math.floor(a.u / 1.1), u = (a.u / 1.1) % 1, w = i * 2.4; return a.tanah(0.38 + Math.cos(w) * 0.08, -0.08 + Math.sin(w) * 0.09, 0.06 + Math.sin(u * Math.PI) * 0.07, v); }, benda: (a) => { const b = a.alat('kelereng'); a.tanah(0.4, -0.05, 0.004, b.position); b.rotation.set(0, a.yaw, 0); a.n.c.genggam('R', 0.6); } };
const amati: Laku = { id: 'amati', lama: [5, 8], klip: 'amati', saat: lihatTangan('R'), benda: (a) => { a.pegang('butir', 'R', 0, 0, 0, 0.6).position.y += 0.03; } };
const siul: Laku = sekali('siul', 'siul', 4, { lama: [4, 6], saat: (a) => { if (!a.nanti && a.u > 0.3) { a.nanti = 1; if (a.jarak < 9) sfx.siul(); } if (a.u > 1.6) a.m.lihat = 'Dafa'; } });
const duduk: Laku = { id: 'duduk', lama: [8, 13], klip: 'dudukTanah', saat: celingak(0.8, 3) };

// ---------- Mas Yanto dan Pak RT ----------
const diMotor = (a: Aktor, x: number, y: number, z: number, v: THREE.Vector3) => a.n.tempel!.g.localToWorld(v.set(x, y, z));
const lapMotor: Laku = { id: 'lapMotor', lama: [8, 12], asyik: true, pose: (_a, p) => { p[N.dada] = 0.34; p[N.leher] = 0.12; }, R: (a, v) => diMotor(a, 0.1 + Math.sin(a.u * 4.2) * 0.1, 1.0 + Math.cos(a.u * 8.4) * 0.02, 0.3 + Math.cos(a.u * 4.2) * 0.05, v), saat: lihatTangan('R'), benda: (a) => { a.pegang('lap', 'R', 0.2, 0, 0, 0.5); } };
/** Tertidur: kepalanya jatuh pelan-pelan, lalu tersentak. */
const ngantuk: Laku = { id: 'ngantuk', lama: [11, 17], asyik: true, saat: (a) => { a.m.merem = a.u > 1.2 && a.u < a.lama - 1.2; }, pose: (a, p) => { const t = a.u % 5.2, k = halus(a.u / 2.5) * (a.u > a.lama - 1.2 ? halus((a.lama - a.u) / 0.4) : 1) * (0.72 + 0.28 * halus(t / 4) * (t > 4.9 ? 0 : 1)); p[N.dada] = 0.2 * k; p[N.leher] = 0.62 * k; p[N.leher + 2] = 0.12 * k; } };
const jam: Laku = { id: 'jam', lama: [4, 6], pose: (a, p) => { const k = halus(a.u / 0.4) - halus((a.u - 2.6) / 0.5); tangan(p, 'L', [-0.2 - 0.62 * k, 0, 0.12 + 0.08 * k, -0.2 - 1.4 * k, -0.95 * k]); p[N.leher] = 0.12 * k; }, saat: (a) => { if (a.u < 2.6) lihatTangan('L')(a); else if (!a.ganti) { a.ganti = 1; a.pandang(0.5); } } };
const belakang: Laku = { id: 'belakang', lama: [7, 11], saat: celingak(0.9, 2.8), pose: (_a, p) => { p[N.dada] = -0.07; tangan(p, 'L', [0.52, 0, 0.12, -0.15, -1.15]); tangan(p, 'R', [0.52, 0, 0.12, -0.15, -1.2]); } };
const sorot: Laku = { id: 'sorot', lama: [6, 9], saat: (a) => { if (a.u < a.ganti) return; a.ganti = a.u + 2.6 + Math.random() * 1.5; a.hadap(a.n.yaw + (Math.random() < 0.5 ? -1 : 1) * (0.7 + Math.random() * 0.9)); } };
/** Memukul kentongan di pos. Bunyinya dari sini, jadi selalu tepat dengan ayunannya. */
const kentong: Laku = { id: 'kentong', lama: [LAMA_RONDA, LAMA_RONDA], asyik: true, dulu: true,
  saat: (a, dt) => { a.lihatDi(U.set(KENTONGAN.x, KENTONGAN.y, KENTONGAN.z)); if (POLA_RONDA.some((t) => a.u >= t && a.u - dt < t)) pukulKentongan(KENTONGAN); },
  R: (a, v) => { let d = 9; for (const t of POLA_RONDA) { const e = a.u - t; if (e > -0.22 && e < 0.3) d = Math.min(d, e < 0 ? -e / 0.22 : e / 0.3); } const s = Math.sin(a.yaw), c = Math.cos(a.yaw), m = 0.2 + 0.15 * halus(Math.min(1, d)); return v.set(KENTONGAN.x - s * m, KENTONGAN.y - 0.1 + 0.1 * halus(Math.min(1, d)), KENTONGAN.z - c * m); },
  benda: (a) => { const b = a.pegang('pemukul', 'R', 1.15); b.position.y += 0.01; } };
const umumkan: Laku = { id: 'umumkan', lama: [600, 600], asyik: true, saat: (a) => { if (!toa.jalan) celingak(0.6, 3)(a); }, R: (a, v) => (toa.jalan ? a.depan('R', 0.42, -0.34, 0.12, v) : a.depan('R', 0.5, -0.2, -0.45, v)), benda: (a) => { a.pegang('mik', 'R', toa.jalan ? -0.9 : -0.3); } };
const tunjukJalan = sekali('tunjuk', 'tunjuk', 2.5, { saat: (a) => { if (!a.ganti) { a.ganti = 1; a.pandang(-0.2); } } });

/** Pak RT di kaki tangganya: bohlam baru dilap dan dilihat, lalu melihat lampu yang mati di atas. */
const lampuBaru: Laku = { id: 'lampu', lama: [11, 15], R: (a, v) => a.depan('R', 0.6, -0.3, -0.1, v), L: (a, v) => { a.depan('R', 0.6, -0.3, -0.1, v); return a.geser(v, 0.02 + Math.sin(a.u * 5) * 0.02, 0.07 + Math.cos(a.u * 5) * 0.015, 0.04); },
  saat: (a) => { if (a.u % 6 < 3.6) lihatTangan('R')(a); else a.pandang(0.35, 6.5); }, benda: (a) => { a.pegang('bohlam', 'R', 0, 0, 0, 0.6).position.y += 0.02; a.pegang('lap', 'L', 1.2, 0, 0, 0.5); } };
/** Yang dikerjakan di tiap tempat. Tempat lain memakai BIASA. */
const DI = new Map<Tempat, Laku[]>([
  [LETAK.warung, [catat('bukuUtang'), kipas, hitung, tataRak, lapToples]], [LETAK.halaman, [sapu('sapuA', [-0.3, -1.3, 1.45]), ayam, lihat('halaman', 1, 'pinggang'), sapu('sapuB', [-0.3, 0.5, -1.45])]], [LETAK.teras, [kipas, menguap, lihat('duduk', 0.9)]],
  [LETAK.mainBola.Rangga, [lihat('pinggang', 0.9, 'pinggang'), sekali('tunjuk', 'tunjuk', 2), siul, sekali('pemanasan', 'engklek', 0, { lama: [3, 4] })]], [LETAK.mainBola.Dafa, [sekali('garuk', 'garuk', 3), duduk, sekali('lompat', 'sorak', 0, { lama: [2.2, 3], mood: 'senang' }), lihat('tengok', 1)]],
  [LETAK.markas.Rangga, [ketapel, siul, sekali('tertawa', 'tertawa', 0, { lama: [2.6, 4], mood: 'senang', saat: (a) => { a.m.lihat = 'Dafa'; } }), duduk]], [LETAK.markas.Dafa, [rakitPetasan, duduk, sekali('garuk', 'garuk', 3), lihat('lipat', 0.9, 'lipatTangan')]],
  [LETAK.halamanNabila, [jemur, sapu('sapu', [-0.3, 1.5, 0.7]), lihat('pinggang', 0.9, 'pinggang')]], [LETAK.benteng.Nabila, [tata, catat(), amati, lihat('pinggang', 0.9, 'pinggang')]], [LETAK.benteng.Rizky, [duduk, amati, sekali('garuk', 'garuk', 3), lihat('tengok', 1)]],
  [LETAK.ojek, [lapMotor, ngantuk, lihat('jalan', 1.2), sekali('lambai', 'lambai', 5, { mood: 'senang' }), menguap, sekali('jok', 'tepukJok', 2)]], [LETAK.lampuJalan, [lampuBaru]], [LETAK.balai, [catat(), jam, belakang, tunjukJalan]], [LETAK.pos, [belakang, jam, lihat('pinggang', 1, 'pinggang'), catat(), tunjukJalan]],
  ...TITIK_RONDA.map((q): [Tempat, Laku[]] => [q, q === LETAK.kentongan ? [kentong, jam, belakang] : [sorot, jam]]), [LETAK.toa, [umumkan, sekali('siap', 'angguk', 9, { lama: [1, 1.5] })]],
]);
const BIASA = [lihat('tengok', 1), sekali('garuk', 'garuk', 3), lihat('pinggang', 0.9, 'pinggang')];
export const lakuDi = (q: Tempat) => DI.get(q) ?? BIASA;
export const berulang = (k: NamaKlip) => !!(KLIP[k] as { ulang?: boolean }).ulang;
