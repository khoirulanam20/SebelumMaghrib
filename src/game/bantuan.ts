import * as THREE from 'three';
import type { Look } from '../actors/character';
import { WARGA } from '../actors/warga';
import { wrap, type Player } from '../actors/player';
import { hewan, sfx } from '../core/audio';
import { soft } from '../core/materials';
import { Rakit } from '../core/rakit';
import type { Hud } from '../ui/hud';
import { colliders, resolveCircle, type Collider } from '../world/collision';
import { HOUSES, PLACES, PUSAT, RUMAH_PASAR, TEMPAT, diTapak, inGutter, tepiJalan, walkHeight, type P2 } from '../world/layout';
import type { Chickens } from './activities';
import { rupaGiliran } from '../actors/wargaGiliran';
import { GALON_WARUNG, JAM_BANTUAN, JAM_BERHENTI, LAPAK, SALAH_RUMAH, adaKue, asal, banyakEmber, depanRumah, goyang, judulKerja, kataArah, kataBantuan, kataMinta, kataPanggil, kiriman, lepaskan, motorBebas, panggilan, pemberi, rumahnya, selesai, tampak, tempatAyam, terima, tolak, tugasBantuan, upah, waktuKirim, type Kiriman, type KerjaKini, type Tawaran } from './bantuanAturan';
import { ber, suaraRumah, suaraWarga } from './suaraOrang';
import type { Npc } from './game';
import { bawa } from './kegiatan/bawa';
import { cuciMotor, lumpurMotor, type Lumpur } from './kegiatan/cuciMotor';
import { daunBerserakan, sapuDi } from './kegiatan/halaman';
import type { Buat } from './kegiatan/jenis';
import { giliran } from './kabar';
import { kenal, kenalan, labelSapa, sebutan } from './kenalan';
import type { Mainan } from './mainan';
import { PENJAGA_TEMPAT } from './penjagaTempat';
import { rutePindah } from './pindah';
import type { Sapaan } from './sapaan';
import { PRICE, rupiah, type GameState } from './state';
import { hadap } from './tokoh';
import { TETANGGA_LAMA, orangDari, rumahDari } from './warga';

// Pekerjaan kecil dari warga, bagian dunianya: sebab yang terlihat, orang yang memanggil, dan pekerjaannya. Aturannya di bantuanAturan.ts.
// Tidak ada penanda sebelum Farel setuju. Semua benda dan orang datang dan pergi hanya di luar pandangan.
export interface TitikBantuan { x: number; z: number; r: number; label: () => string | null; use: () => void }
export interface TuanBantuan {
  scene: THREE.Scene; s: GameState; hud: Hud; player: Player; chickens: Chickens; mainan: Mainan; sapaan: Sapaan; /** Motor Mas Yanto yang diparkir. */ motor: THREE.Object3D;
  /** Badan orang ini yang sedang ada di dunia. */ badan(nama: string): Npc | undefined;
  /** Supaya kamera dialog menemukan orangnya dengan nama ini. */ sorot(nama: string, n: Npc): void;
  tamu(nama: string, look: Look, di: P2, yaw: number): Npc; pamitkan(nama: string): void; terlihat(q: P2): boolean;
  /** Tidak ada misi berjalan yang tujuannya sedekat ini. */ sepi(q: P2, r: number): boolean;
  /** Tokoh cerita sedang tidak dibutuhkan siapa pun. */ leluasa(t: 'Mbah' | 'Mas Yanto'): boolean;
  /** Ada kegiatan yang sedang berjalan. */ sibuk(): boolean; main(k: Buat, usai: (hasil?: string) => void): void; hentikan(): void;
  /** Warga yang bisa ditanyai jalan di dekat titik ini. */ penunjuk(q: P2): { n: Npc; kunci: string } | null;
  titik(q: TitikBantuan): void; nanti(fn: () => void): void; bukaPintu(i: number): void; bayar(n: number, rincian?: string): void; /** Diantar Mas Yanto ke pasar. */ antarPasar(/** Dijalankan saat layarnya gelap. */ gelap: () => void): void;
}
const jarak = (a: P2, b: P2) => Math.hypot(a.x - b.x, a.z - b.z), DEKAT = 80, LAPOR = 11, KOSONG = 21;
/** Yang badannya sudah diatur bagian lain. Yang bukan ini berdiri di teras rumahnya selama ia butuh bantuan. */
const BERBADAN = new Set(['Mbah', 'Yanto', ...Object.keys(LAPAK), ...TETANGGA_LAMA.map(([, n]) => n), ...PENJAGA_TEMPAT.map((p) => p.kunci)]);
const BAJU = [0x8fb0d8, 0xc9b27a, 0x7d8f5a, 0xd8793a, 0x5fb3a2, 0xb5a068, 0x9a86b8, 0xd0705a];
function rupa(nama: string): Look { const tetap = rupaGiliran(nama); if (tetap) return tetap; const o = orangDari(nama)!, u = giliran(nama), l = o.peran === 'ibu' ? [WARGA.ibu, WARGA.ibuPasar, WARGA.penjualTelur][Math.floor(u * 3)] : o.umur > 55 ? WARGA.pakDe : [WARGA.bapak, WARGA.arif, WARGA.eko][Math.floor(u * 3)]; return { ...l, shirt: BAJU[Math.floor(u * 97) % BAJU.length] }; }
const TERAS = (nama: string) => diTapak(rumahnya(nama)!, -1.1, 2.75);

// ---------- benda ----------
let bahan: THREE.Material | null = null; const BENTUK = new Map<string, THREE.BufferGeometry>();
const mesh = (nama: string, buat: (r: Rakit) => void) => { let g = BENTUK.get(nama); if (!g) { const r = new Rakit(); buat(r); BENTUK.set(nama, (g = r.jadi())); } const m = new THREE.Mesh(g, (bahan ??= soft({ vertexColors: true }))); m.castShadow = m.receiveShadow = true; return m; };
/** Semua barang: titik nolnya di alas. */
/** Tiga galon di samping warung tidak bisa ditembus selama ada di sana. */
const PADAT_GALON: Collider = { ...diTapak(TEMPAT.warung, 4.1, 2.41), hw: 0.15, hd: 0.5, rot: TEMPAT.warung.rot, h: 0.5, y0: 0 };
const galon = (penuh: boolean) => mesh(`galon${penuh}`, (r) => {
  const c = penuh ? 0x5fa8d8 : 0xb9dcea; r.tambah(new THREE.CylinderGeometry(0.135, 0.135, 0.34, 18), c, [0, 0.17, 0]); for (const y of [0.09, 0.17, 0.25]) r.tambah(new THREE.TorusGeometry(0.135, 0.008, 5, 18), penuh ? 0x4a8fc0 : 0x9cc6d8, [0, y, 0], [Math.PI / 2, 0, 0]);
  r.tambah(new THREE.CylinderGeometry(0.035, 0.13, 0.08, 18), c, [0, 0.38, 0]); r.tambah(new THREE.CylinderGeometry(0.035, 0.035, 0.05, 12), penuh ? 0xd8483a : c, [0, 0.44, 0]);
});
const paket = (rupa: Kiriman['rupa']) => mesh(rupa, (r) => {
  if (rupa === 'tangga') { for (const x of [-0.17, 0.17]) r.kotak(0.04, 0.05, 1.5, x, 0.05, 0, 0xb98a55); for (let i = 0; i < 6; i++) r.kotak(0.34, 0.03, 0.035, 0, 0.06, -0.62 + i * 0.25, 0xa87745); }
  else if (rupa === 'panci') { r.tambah(new THREE.CylinderGeometry(0.18, 0.16, 0.22, 18), 0xb9c1c4, [0, 0.11, 0]); r.tambah(new THREE.CylinderGeometry(0.03, 0.19, 0.05, 18), 0xd4dadc, [0, 0.245, 0]); for (const x of [-0.2, 0.2]) r.kotak(0.05, 0.02, 0.08, x, 0.17, 0, 0x3a3030); }
  else if (rupa === 'karung') { r.tambah(new THREE.SphereGeometry(1, 14, 10), 0xe4d6b4, [0, 0.16, 0], [0, 0, 0], [0.24, 0.17, 0.17]); r.tambah(new THREE.ConeGeometry(0.06, 0.1, 8), 0xd6c59c, [0, 0.35, 0], [Math.PI, 0, 0]); r.kotak(0.2, 0.09, 0.005, 0, 0.17, 0.168, 0x4f8a5c); }
  else { r.kotak(0.36, 0.24, 0.28, 0, 0.12, 0, 0xc79a63); r.kotak(0.06, 0.245, 0.285, 0, 0.12, 0, 0xe3c48f); }
});
const ember = () => mesh('ember', (r) => { r.tambah(new THREE.CylinderGeometry(0.175, 0.125, 0.3, 18, 1, true), 0xd6564a, [0, 0.15, 0]); r.tambah(new THREE.CylinderGeometry(0.165, 0.12, 0.28, 18, 1, true).scale(-1, 1, 1), 0xa83c36, [0, 0.15, 0]); r.tambah(new THREE.CylinderGeometry(0.125, 0.125, 0.01, 18), 0xa83c36, [0, 0.01, 0]); r.tambah(new THREE.TorusGeometry(0.175, 0.008, 5, 18), 0xe0705f, [0, 0.3, 0], [Math.PI / 2, 0, 0]); });
/** Kandang bambu dengan pintu yang terbuka lebar. */
const kandang = () => mesh('kandang', (r) => {
  for (const x of [-0.45, 0.45]) for (const z of [-0.35, 0.35]) r.kotak(0.05, 0.75, 0.05, x, 0.375, z, 0x9a6f42); r.kotak(1.06, 0.04, 0.86, 0, 0.77, 0, 0xb98a55); r.kotak(0.95, 0.03, 0.75, 0, 0.14, 0, 0xa87745);
  for (let i = 0; i < 8; i++) r.kotak(0.03, 0.62, 0.02, -0.4 + i * 0.114, 0.45, -0.35, 0xc79a63); for (const x of [-0.45, 0.45]) for (let i = 0; i < 6; i++) r.kotak(0.02, 0.62, 0.03, x, 0.45, -0.28 + i * 0.112, 0xc79a63);
  for (let i = 0; i < 6; i++) r.kotak(0.02, 0.6, 0.03, 0.47, 0.45, 0.4 + i * 0.13, 0xc79a63); r.kotak(0.03, 0.04, 0.72, 0.47, 0.72, 0.72, 0x9a6f42); r.kotak(0.03, 0.04, 0.72, 0.47, 0.18, 0.72, 0x9a6f42);
});
const O = new THREE.Object3D();
/** Bulu rontok di titik-titik ini. */
function bulu(titik: P2[], tiap: number) {
  const m = new THREE.InstancedMesh(new THREE.CircleGeometry(0.075, 6).scale(0.42, 1, 1).rotateX(-Math.PI / 2), soft({ side: THREE.DoubleSide }), Math.max(1, titik.length * tiap)), w = [0xf4ead6, 0xc8793a, 0x8a4f2a].map((c) => new THREE.Color(c)); let i = 0;
  for (const q of titik) for (let k = 0; k < tiap; k++, i++) { const a = i * 2.4, r = 0.12 + ((i * 0.618) % 1) * 0.42, x = q.x + Math.cos(a) * r, z = q.z + Math.sin(a) * r; O.position.set(x, walkHeight(x, z) + 0.025, z); O.rotation.set(0.12, a * 1.7, 0); O.scale.setScalar(1); O.updateMatrix(); m.setMatrixAt(i, O.matrix); m.setColorAt(i, w[i % 3]); }
  m.receiveShadow = true; m.frustumCulled = false; return m;
}
/** Tempat kosong terdekat dari titik ini: tidak menembus benda, selokan, atau badan jalan. */
function lapang(q: P2, mulai = 0): P2 {
  for (let r = mulai; r <= mulai + 2.5; r += 0.5) for (let i = 0; i < (r ? 12 : 1); i++) { const c = { x: q.x + Math.cos(i * 0.5236) * r, z: q.z + Math.sin(i * 0.5236) * r }, g = { ...c }; resolveCircle(g, 0.42); if (jarak(g, c) < 0.01 && !inGutter(c.x, c.z, -0.2) && tepiJalan(c.x, c.z) > 0.3) return c; }
  return q;
}
/** Tempat benda sebabnya. */
function tempat(t: Tawaran): P2 & { rot: number } {
  const h = rumahnya(t.siapa), rot = h?.rot ?? 0;
  switch (t.kerja) {
    case 'galon': return { ...diTapak(h!, 1.5, 2.9), rot }; case 'sapu': return { ...diTapak(h!, 0, 4.3), rot }; case 'timba': return { ...lapang(diTapak(h!, -5.2, -1.6), 1.5), rot }; case 'ayam': return { ...lapang(diTapak(h!, 2.7, 4.4)), rot }; case 'motor': return { ...asal(t), rot: 0 };
    default: return t.siapa === 'Mbah' ? { ...diTapak(TEMPAT.warung, 3.7, 1.6), rot: TEMPAT.warung.rot } : t.siapa === 'KUD' ? { ...lapang(diTapak(PUSAT.kud, 1.9, 4.6)), rot: PUSAT.kud.rot } : t.siapa === 'Hadi' ? { ...lapang(diTapak(TEMPAT.rental, 1.9, 4.6)), rot: TEMPAT.rental.rot } : t.siapa in LAPAK ? { ...lapang(LAPAK[t.siapa], 1.7), rot: 0 } : { ...diTapak(h!, 1.5, 2.9), rot };
  }
}
/** Benda sebab satu tawaran. */
interface Tanda { t: Tawaran; di: P2 & { rot: number }; g: THREE.Group; lumpur: Lumpur | null; daun: THREE.Object3D | null; /** Barang yang diangkat, ikut hilang dari tumpukannya. */ ambil: THREE.Object3D | null; /** Bagian yang tidak bisa ditembus. */ padat?: Collider[] }
const LIHAT: Record<string, [label: string, isi: string]> = {
  galon: ['Lihat galonnya', 'Galonnya kosong.'], sapu: ['Lihat halamannya', 'Daunnya berserakan. Yang punya rumah lagi nggak kelihatan.'], timba: ['Lihat embernya', 'Embernya kosong semua. Yang punya rumah lagi keluar.'], ayam: ['Lihat kandangnya', 'Pintunya terbuka. Yang punya lagi nggak ada di rumah.'], kirim: ['Lihat paketnya', 'Paketnya menumpuk. Yang jaga lagi nggak ada.'],
};

export class Bantuan {
  private tanda = new Map<string, Tanda>(); private aksi: (TitikBantuan | null)[] = Array(6).fill(null); private t = 0; private hari = -1; private panggil = new Set<string>(); private pintu: { i: number; di: P2 }[];
  private barang: THREE.Object3D | null = null; private punyaku = false; private tamuku = new Map<string, P2>(); private jejak: THREE.InstancedMesh | null = null; private penuh = new THREE.Group();
  private ayam = -1; /** Pekerjaan yang ayamnya sedang hilang. */ private ayamId = ''; private pulangkan = -1; private bunyi = 0; private naik: (() => void) | null = null; private salahT = 0; private baru = true; /** Sedang memilih upah cuci motor. */ private memilih = false; private pilihT = 0;
  constructor(private d: TuanBantuan) {
    const a = (i: number) => this.aksi[i];
    for (let i = 0; i < this.aksi.length; i++) d.titik({ use: () => a(i)?.use(), get x() { return a(i)?.x ?? 1e6; }, get z() { return a(i)?.z ?? 1e6; }, get r() { return a(i)?.r ?? 1; }, label: () => a(i)?.label() ?? null });
    this.pintu = [...HOUSES.map((h, i) => ({ i, di: diTapak(h, 0, h.d / 2 + 0.9) })), ...RUMAH_PASAR.map((h) => ({ i: -1, di: diTapak(h, 0, h.d / 2 + 0.9) }))].filter((q) => q.i !== 0);
    for (let i = 0; i < 3; i++) { const m = galon(true), q = diTapak(TEMPAT.warung, 4.1, 2.75 - i * 0.34); m.position.set(q.x, walkHeight(q.x, q.z), q.z); this.penuh.add(m); } this.penuh.visible = false; d.scene.add(this.penuh);
  }
  /** Motor Mas Yanto sedang dicuci: orangnya berdiri di sampingnya. */ get cuci() { return !!this.naik; }

  // ---------- sambungan untuk cara menemukan yang lain ----------
  /** Sebab yang sedang bisa ditemukan sekarang, dengan tempat dan orangnya. Untuk obrolan, kertas, atau kabar di putaran berikutnya. */
  get terbuka() { return [...this.tanda.values()].filter((q) => q.t.id !== this.d.s.bantuan.kini?.id && this.boleh(q.t)).map((q) => ({ tawaran: q.t, di: q.di as P2, siapa: pemberi(q.t, this.d.s.day) })); }
  /** Orangnya meminta, lalu Farel memilih. Satu-satunya jalan masuk ke sebuah pekerjaan. */
  minta(t: Tawaran) {
    const { s, hud } = this.d, nama = pemberi(t, s.day), n = this.d.badan(nama), siapa = panggilan(nama), sibuk = !!s.bantuan.kini; if (!this.boleh(t)) return; if (n) this.d.sorot(siapa, n); const kata = kataMinta(s, t); kenalan(s, nama); this.d.sapaan.tutup();
    if (sibuk) return hud.ask(siapa, kata, [{ text: 'Sebentar, ada yang belum selesai', run: () => {} }]);
    hud.ask(siapa, kata, [{ text: 'Boleh', run: () => { terima(s, t); this.t = 0; hud.kabar('Bantu warga', judulKerja(t.kerja), tugasBantuan(s)!.tugas); this.d.nanti(() => hud.gumam(siapa, kataBantuan(t, nama, 'boleh'), 4)); } }, { text: 'Nanti, ya', run: () => { tolak(s, t); this.t = 0; } }]);
  }

  // ---------- tiap frame ----------
  update(dt: number, bebas: boolean) {
    const { d } = this, { s } = d; if (!s.bantuan.benih) s.bantuan.benih = 1 + Math.floor(Math.random() * 2147483646);
    if (this.punyaku && !d.sibuk()) this.punyaku = false; if (this.memilih && (this.pilihT = d.hud.blocking ? 0 : this.pilihT + dt) > 3) this.memilih = false; if (this.naik && !this.punyaku && !this.memilih) this.berdiriLagi(); this.salahT -= dt;
    const k = s.bantuan.kini; if (k?.kerja === 'ayam' && this.ayam >= 0 && !d.chickens.digendong(this.ayam) && (this.bunyi -= dt) < 0) { this.bunyi = 5 + Math.random() * 3; hewan('ayam_ribut', d.chickens.di(this.ayam), 0.8, 7, 1.05); }
    if (bebas || this.punyaku) this.hitungWaktu(dt); if (this.panggilan(bebas)) return; if ((this.t -= dt) > 0) return; this.t = 0.3; this.periksaHari(); this.susun(); this.orang(); this.susunBarang(); this.susunAyam(); this.titik(); this.baru = false;
  }
  private boleh(t: Tawaran) {
    const { s } = this.d; if (s.hour < JAM_BANTUAN[0] || s.hour >= JAM_BANTUAN[1] || !this.aman(t)) return false; return t.siapa === 'Mbah' ? this.d.leluasa('Mbah') && jarak(this.d.badan('Mbah') ?? { x: 1e6, z: 0 }, PLACES.warung) < 6 : t.siapa === 'Yanto' ? this.d.leluasa('Mas Yanto') && !!this.d.badan('Yanto')?.tempel : true;
  }
  /** Misi utama tidak sedang membutuhkan tempatnya. */
  private aman(t: Tawaran) { const k = this.d.s.bantuan.kini; return this.d.sepi(k?.id === t.id && t.kerja === 'kirim' ? kiriman(t).di : asal(t), 4) && (t.kerja !== 'motor' || motorBebas(this.d.s)); }
  private periksaHari() {
    const { d } = this, { s } = d, k = s.bantuan.kini, ganti = this.hari >= 0 && this.hari !== s.day; if (this.hari !== s.day) { this.hari = s.day; this.panggil.clear(); } if (!k) return;
    if (ganti || s.hour >= JAM_BERHENTI || s.hour < 5) { this.berhenti(); lepaskan(s); if (!ganti) d.hud.toast(`${judulKerja(k.kerja)} belum selesai. Udah sore, besok lagi.`, 3.6); }
    else if (this.punyaku && !this.aman(k)) { this.berhenti(); d.hud.toast('Bantuannya dilanjutkan nanti', 2.8); }
  }
  private berhenti() { if (this.punyaku) this.d.hentikan(); else if (this.ayam >= 0 && this.d.chickens.digendong(this.ayam) && this.d.sibuk()) this.d.hentikan(); this.punyaku = false; }
  /** Sekali sehari tiap orang: melambai dan memanggil waktu Farel lewat di dekatnya. */
  private panggilan(bebas: boolean) {
    const { d } = this, { s, player: p } = d; if (!bebas || d.sapaan.aktif || s.bantuan.kini || d.hud.blocking) return false;
    for (const { t } of this.tanda.values()) {
      if (this.panggil.has(t.id)) continue; const nama = pemberi(t, s.day), n = d.badan(nama); if (!n || n.pergi || jarak(n, p.pos) > LAPOR || !d.terlihat(n) || !this.boleh(t)) continue;
      this.panggil.add(t.id); d.sapaan.mulai({ [nama]: n }, [{ siapa: nama, teks: kataPanggil(nama, kenal(s, nama)), klip: 'lambai', mood: 'senang' }], false); return true;
    }
    return false;
  }

  // ---------- benda dan orang ----------
  private get semua(): Tawaran[] { const { s } = this.d, k = s.bantuan.kini; return [...(k ? [k] : []), ...tampak(s)]; }
  private susun() {
    const { d } = this, mau = new Map(this.semua.map((t) => [t.id, t]));
    for (const [id, q] of this.tanda) if (!mau.has(id) && !(this.punyaku || this.memilih) && !d.terlihat(q.di)) { this.buang(q); this.tanda.delete(id); }
    for (const [id, t] of mau) if (!this.tanda.has(id)) { const di = tempat(t); if (!this.baru && d.terlihat(di)) continue; const q = this.buat(t, di); this.tanda.set(id, q); }
    const perlu = [...mau.values()].some((t) => t.kerja === 'galon'); if (perlu !== this.penuh.visible && (this.baru || !d.terlihat(GALON_WARUNG))) { this.penuh.visible = perlu; const i = colliders.indexOf(PADAT_GALON); if (perlu && i < 0) colliders.push(PADAT_GALON); else if (!perlu && i >= 0) colliders.splice(i, 1); }
  }
  private buat(t: Tawaran, di: P2 & { rot: number }): Tanda {
    const g = new THREE.Group(), q: Tanda = { t, di, g, lumpur: null, daun: null, ambil: null }, y = walkHeight(di.x, di.z), taruh = (m: THREE.Object3D, u: number, v: number, rot = 0, atas = 0) => { m.position.set(u, atas, v); m.rotation.y = rot; g.add(m); return m; };
    if (t.kerja === 'motor') { q.lumpur = lumpurMotor(t.acak); q.g = q.lumpur.g; this.d.motor.add(q.g); return q; }
    if (t.kerja === 'sapu') { q.daun = daunBerserakan({ ...di, acak: t.acak }); g.add(q.daun); this.d.scene.add(g); return q; }
    g.position.set(di.x, y, di.z); g.rotation.y = di.rot; this.d.scene.add(g);
    { const n = banyakEmber(t), ukur = t.kerja === 'galon' ? [0.2, 0.05, 0.33, 0.14, 0.45] : t.kerja === 'timba' ? [0, 0, 0.16, n * 0.21 - 0.04, 0.35] : t.kerja === 'ayam' ? [0, 0, 0.5, 0.4, 0.8] : kiriman(t).rupa !== 'tangga' ? [-0.41, -0.09, 0.2, 0.16, 0.5] : null; q.padat = [ukur, t.kerja === 'ayam' ? [0.47, 0.75, 0.04, 0.36, 0.75] : null /* daun pintunya terbuka */].flatMap((u) => { if (!u) return []; const o = diTapak(di, u[0], u[1]); return [{ x: o.x, z: o.z, hw: u[2], hd: u[3], rot: di.rot, h: u[4] + y, y0: 0 }]; }); colliders.push(...q.padat); }
    if (t.kerja === 'galon') { taruh(galon(false), 0, 0); const m = taruh(galon(false), 0.42, 0.12, 0.7); m.rotation.set(Math.PI / 2, 0, 0.7); m.position.y = 0.14; }
    else if (t.kerja === 'timba') for (let i = 0; i < banyakEmber(t); i++) taruh(ember(), 0, (i - (banyakEmber(t) - 1) / 2) * 0.42);
    else if (t.kerja === 'ayam') { taruh(kandang(), 0, 0); const b = bulu([di, diTapak(di, 0.3, 0.9), diTapak(di, -0.2, 1.5)], 5); this.d.scene.add(b); g.userData.bulu = b; }
    else { const r = kiriman(t).rupa; q.ambil = taruh(paket(r), 0, 0.05); if (r !== 'tangga') { taruh(paket('kardus'), -0.42, -0.1, 0.3); taruh(paket('kardus'), -0.4, -0.08, -0.2, 0.245); } }
    return q;
  }
  private buang(q: Tanda) { q.g.removeFromParent(); for (const c of q.padat ?? []) { const n = colliders.indexOf(c); if (n >= 0) colliders.splice(n, 1); } const lepas = (o: THREE.Object3D | null | undefined) => { if (!(o instanceof THREE.InstancedMesh)) return; o.removeFromParent(); o.geometry.dispose(); (o.material as THREE.Material).dispose(); o.dispose(); }; lepas(q.daun); lepas(q.g.userData.bulu); }
  /** Orang yang butuh bantuan, dan yang menunggu kiriman, berdiri di terasnya. */
  private orang() {
    const sedangKeluar = (b: Npc | undefined) => !!b && !b.pergi && this.d.terlihat(b); // ia masih berjalan pulang di depan mata
    const { d } = this, { s, player: p } = d, k = s.bantuan.kini, mau = new Map<string, P2>(), jam = s.hour >= JAM_BANTUAN[0] - 0.5 && s.hour < JAM_BERHENTI, tambah = (n: string) => { if (jam && !BERBADAN.has(n) && jarak(TERAS(n), p.pos) < DEKAT) mau.set(n, TERAS(n)); };
    for (const { t } of this.tanda.values()) if (this.semua.some((q) => q.id === t.id)) tambah(pemberi(t, s.day)); if (k?.kerja === 'kirim' && kiriman(k).rumah) tambah(kiriman(k).ke);
    for (const [n, di] of this.tamuku) { const b = d.badan(n); if (!mau.has(n) && !d.terlihat(di) && !(b && d.sapaan.punya(b))) { d.pamitkan(n); this.tamuku.delete(n); } }
    for (const [n, di] of mau) if (!this.tamuku.has(n) && !d.terlihat(di) && !sedangKeluar(d.badan(n))) { const h = rumahnya(n)!, b = d.tamu(n, rupa(n), di, hadap(di, diTapak(h, -0.6, 8)).yaw); b.kunci = n; this.tamuku.set(n, di); }
  }
  /** Barang yang sedang diantar: di tumpukannya, di tanah tempat terakhir diturunkan, atau di tangan. */
  private susunBarang() {
    const k = this.d.s.bantuan.kini, perlu = k && (k.kerja === 'galon' || k.kerja === 'kirim') ? k : null, q = perlu && this.tanda.get(perlu.id); if (q?.ambil) q.ambil.visible = !(perlu!.barang || perlu!.langkah);
    if (!perlu) { if (this.barang && !this.d.terlihat(this.barang.position)) { this.barang.removeFromParent(); this.barang = null; } return; }
    if (this.barang?.userData.id !== perlu.id) { this.barang?.removeFromParent(); this.barang = perlu.kerja === 'galon' ? galon(true) : paket(kiriman(perlu).rupa); this.barang.userData.id = perlu.id; this.d.scene.add(this.barang); }
    if (!perlu.langkah) { this.barang!.visible = !!perlu.barang; if (perlu.barang) this.barang!.position.set(perlu.barang.x, walkHeight(perlu.barang.x, perlu.barang.z), perlu.barang.z); }
  }

  // ---------- titik dan pekerjaannya ----------
  private titik() {
    const { d } = this, { s } = d, k = s.bantuan.kini, a: TitikBantuan[] = [];
    if (k && !d.sibuk() && this.aman(k)) {
      const q = this.tanda.get(k.id), di = q?.di ?? tempat(k), tambah = (p: P2, r: number, label: string, use: () => void) => a.push({ x: p.x, z: p.z, r, label: () => label, use });
      if (k.kerja === 'galon' || k.kerja === 'kirim') tambah(this.letakBarang(k), 1.5, k.barang ? 'Angkat lagi' : k.kerja === 'galon' ? 'Angkat galon' : 'Angkat kiriman', () => this.angkat(k));
      else if (k.kerja === 'sapu') tambah(di, 2.8, 'Mulai nyapu', () => this.nyapu(k, di)); else if (k.kerja === 'timba') tambah(diTapak(rumahnya(k.siapa)!, -5.2, -0.9), 2, 'Isi ember', () => this.nimba(k));
      else if (k.kerja === 'motor' && q?.lumpur && this.boleh(k)) tambah(d.badan('Yanto')!, 2.2, 'Cuci motor', () => this.nyuci(q.lumpur!));
    }
    for (const { t, di } of this.tanda.values()) {
      if (t.id === k?.id || !this.boleh(t) || !tampak(s).some((q) => q.id === t.id)) continue; const nama = pemberi(t, s.day), n = d.badan(nama), ada = n && !n.pergi, tumpukan = t.siapa === 'Mbah' || t.siapa in LAPAK;
      if (ada && !tumpukan) a.push({ get x() { return n.x; }, get z() { return n.z; }, r: 2.2, label: () => (n.pergi || d.sapaan.punya(n) ? null : labelSapa(s, nama)), use: () => this.minta(t) });
      if (t.kerja !== 'motor' && (tumpukan || !ada || jarak(n, di) > 8)) a.push({ ...di, r: t.kerja === 'sapu' ? 2.4 : 1.5, label: () => LIHAT[t.kerja][0], use: () => (ada && tumpukan ? this.minta(t) : d.hud.toast(LIHAT[t.kerja][1], 3)) });
    }
    for (let i = 0; i < this.aksi.length; i++) this.aksi[i] = a[i] ?? null;
  }
  /** Melepas barangnya dari tangan tanpa menaruhnya, dipakai saat waktunya habis. */ private lepaskanTangan: (() => void) | null = null; private berwaktu = false;
  /** Waktu mengantar kiriman. Berhenti selama dialog, adegan, dan jeda. */
  private hitungWaktu(dt: number) {
    const { hud, s } = this.d, k = s.bantuan.kini, ada = k?.kerja === 'kirim' && k.sisa !== undefined; if (!ada) { if (this.berwaktu) { this.berwaktu = false; hud.ukur(null); } return; }
    const penuh = waktuKirim(k); this.berwaktu = true; k.sisa = Math.max(0, k.sisa! - dt); const d = Math.ceil(k.sisa); hud.ukur(k.sisa / penuh, `${Math.floor(d / 60)}:${String(d % 60).padStart(2, '0')}`, 'jam'); if (k.sisa > 0 || hud.busyFade) return;
    const beres = () => { this.lepaskanTangan?.(); k.langkah = 0; k.barang = null; this.berwaktu = false; hud.ukur(null); this.t = 0; };
    hud.gagal('Kelamaan. Kirimannya sudah ditunggu dari tadi.', [
      { text: 'Coba lagi, upahnya dipotong', run: () => { beres(); k.ulang = (k.ulang ?? 0) + 1; k.salah = 0; k.sisa = undefined; const a = this.tanda.get(k.id)?.di ?? tempat(k), o = lapang({ x: a.x + 0.9, z: a.z + 0.9 }), p = this.d.player; if (p.riding) p.toggleBike(); p.teleport(o.x, o.z); p.yaw = Math.atan2(a.x - o.x, a.z - o.z); this.susunBarang(); } },
      { text: 'Nanti saja', run: () => { beres(); lepaskan(s); this.susunBarang(); } },
    ]);
  }
  private letakBarang(k: KerjaKini): P2 { return k.barang ?? (k.kerja === 'galon' ? GALON_WARUNG : this.tanda.get(k.id)?.di ?? tempat(k)); }
  private main(k: Buat, usai: (h?: string) => void) { if (this.d.sibuk()) return; this.punyaku = true; this.d.main(k, (h) => { this.punyaku = false; this.t = 0; usai(h); }); }
  /** Bayar, ucapan terima kasih, dan catatannya. `siapa` = yang berbicara; kosong = pemberinya. */
  private beres(rincian?: (u: number) => string, siapa?: string) {
    const { s, hud } = this.d, k = s.bantuan.kini; if (!k) return; const nama = siapa ?? pemberi(k, s.day), teks = kataBantuan(k, nama, k.salah && (k.kerja !== 'kirim' || kiriman(k).pecah) ? 'kurang' : 'beres'), r = selesai(s)!, kue = adaKue(k, r.kali - 1), n = this.d.badan(nama); kenalan(s, nama);
    if (n) this.d.sorot(panggilan(nama), n); if (k.kerja !== 'motor') hud.gumam(panggilan(nama), teks, 4.5); if (kue) s.perut = Math.min(1, s.perut + 0.2);
    this.d.bayar(r.upah, rincian?.(r.upah) ?? `+${rupiah(r.upah)}${kue ? ', dan dikasih kue' : ''}${this.tanpaOrang(nama) ? '. Dititipkan di teras' : ''}`); this.t = 0;
  }
  private tanpaOrang(nama: string) { const n = this.d.badan(nama); return !n || !!n.pergi || jarak(n, this.d.player.pos) > 12; }

  private angkat(k: KerjaKini) {
    const { d } = this, { player: p, hud } = d, air = k.kerja === 'galon', q = air ? null : kiriman(k), di = this.letakBarang(k), m = air ? 'galon' : q!.rupa; k.langkah = 1; this.susunBarang(); const b = this.barang!; b.visible = true; let v = 0, yaw = p.yaw, jeda = 0; const c = { x: 0, z: 0 };
    if (q) k.sisa ??= waktuKirim(k); if (!k.barang) hud.toast(air ? 'Galonnya berat. Jangan lari, dan belok pelan-pelan.' : q!.pecah ? 'Awas pecah! Sudah ditunggu, tapi jangan sampai terbentur.' : `Sudah ditunggu ${panggilan(q!.ke)}. Tanya warga kalau bingung.`, 4);
    this.main(bawa(({ serahkan }) => { this.lepaskanTangan = () => serahkan('habis'); return ({
      dari: { x: di.x, y: walkHeight(di.x, di.z), z: di.z }, atas: air ? 0.42 : 0.5, depan: m === 'karung' || m === 'tangga' ? 0.36 : 0.33, lebar: m === 'kardus' ? 0.19 : m === 'karung' ? 0.23 : m === 'tangga' ? 0.18 : 0.15, laju: air ? 3.3 : 2.9, lepas: air ? 'Taruh galon' : 'Taruh dulu',
      pasang: (o, y) => { b.position.set(o.x, o.y - 0.02, o.z); b.rotation.y = y; b.rotation.z = air ? Math.sin(v * 9) * v * 0.22 : 0; },
      tombol: () => (air ? this.serahGalon(serahkan) : this.serahKiriman(k, q!, serahkan)),
      tiap: (dt) => {
        const belok = dt > 0 ? wrap(p.yaw - yaw) / dt : 0; yaw = p.yaw; jeda -= dt;
        if (air) { v = goyang(v, dt, { laju: p.speed, belok, lari: p.speed > 2.7 }); hud.ukur(v, v > 0.65 ? 'Oleng!' : 'Goyang', 'air'); if (v >= 1) { v = 0.4; k.salah++; sfx.splash(); hud.toast('Tumpah! Berhenti sebentar biar tenang.', 2.8); } return Math.sin(performance.now() * 0.006) * v * 0.16; }
        if (jeda < 0 && p.speed > 1.2) { c.x = p.pos.x + Math.sin(p.yaw) * 0.4; c.z = p.pos.z + Math.cos(p.yaw) * 0.4; const { x, z } = c; resolveCircle(c, 0.24); if (Math.hypot(c.x - x, c.z - z) > 0.03) { jeda = 1.5; sfx.fail(); if (q!.pecah) { k.salah++; hud.toast('Duk! Isinya bunyi krek.', 2.6); } else hud.toast('Duk! Untung nggak kenapa-kenapa.', 2.2); } }
      },
      turun: (x, z) => { k.langkah = 0; k.barang = { x, z }; b.rotation.z = 0; this.susunBarang(); },
      tutup: () => { hud.ukur(null); this.lepaskanTangan = null; },
    }); }), (h) => { if (!h || h === 'habis') return; const o = lapang({ x: p.pos.x + Math.sin(p.yaw) * 0.55, z: p.pos.z + Math.cos(p.yaw) * 0.55 }); b.position.set(o.x, walkHeight(o.x, o.z), o.z); b.rotation.z = 0; this.beres(undefined, q?.ke); }); // ditaruh di dekat penerimanya, dan dibawa masuk sesudah tidak terlihat
  }
  private serahGalon(serahkan: (h?: string) => void) {
    const k = this.d.s.bantuan.kini; if (!k) return null; const p = this.d.player.pos, n = this.d.badan(k.siapa); return (n && jarak(n, p) < 2.3) || jarak(depanRumah(k.siapa), p) < 2 ? { label: 'Serahkan galon', tekan: () => serahkan('beres') } : null;
  }
  /** Tidak ada penandanya: rumahnya dicari dari tulisan tugas, bertanya, atau mengetuk pintu. */
  private serahKiriman(k: KerjaKini, q: Kiriman, serahkan: (h?: string) => void) {
    const { d } = this, p = d.player.pos, n = d.badan(q.ke), beri = { label: 'Serahkan kiriman', tekan: () => serahkan('beres') }; if (n && !n.pergi && jarak(n, p) < 2.2) return beri; if (!q.rumah && jarak(q.di, p) < 2.4) return beri;
    const pintu = this.pintu.find((o) => jarak(o.di, p) < 1.5); if (pintu && this.salahT <= 0) return { label: 'Ketuk pintu', tekan: () => {
      sfx.blip(); if (jarak(pintu.di, q.di) < 0.5) { if (pintu.i > 0) d.bukaPintu(pintu.i); return serahkan('beres'); } this.salahT = 3; if (pintu.i === KOSONG) return d.hud.toast('Rumahnya kosong. Nggak ada yang jawab.', 2.8); d.hud.gumam('Warga', ber(suaraRumah(Math.max(1, pintu.i)), SALAH_RUMAH), 3.4);
    } };
    const tanya = this.salahT <= 0 && !d.sapaan.aktif ? d.penunjuk(p) : null; return tanya ? { label: 'Tanya jalan', tekan: () => { this.salahT = 5; d.hud.gumam(sebutan(d.s, tanya.kunci), this.arah(q, tanya.n, tanya.kunci), 5); } } : null;
  }
  private arah(q: Kiriman, n: P2, kunci: string) {
    const dx = q.di.x - n.x, dz = q.di.z - n.z, l = Math.hypot(dx, dz), mata = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 'timur' : 'barat') : dz > 0 ? 'selatan' : 'utara', h = q.rumah ? rumahDari(q.ke) : null;
    return kataArah(suaraWarga(kunci), mata, l < 25, `${panggilan(q.ke)}: ${h ? h.letak : 'mangkal pakai gerobak'}`);
  }
  private nyapu(k: KerjaKini, di: P2 & { rot: number }) {
    const daun = this.tanda.get(k.id)?.daun; if (daun) daun.visible = false; this.main((d, usai) => { const g = sapuDi({ ...di, acak: k.acak }, 'Halamannya bersih!', 9)(d, usai), { tutup } = g; g.tutup = () => { tutup.call(g); if (daun) daun.visible = true; }; return g; }, (h) => { if (h === 'tinggal') return this.d.hud.toast('Halamannya belum bersih', 2.6); if (daun) daun.visible = false; this.beres(); });
  }
  private nimba(k: KerjaKini) {
    const h = rumahnya(k.siapa)!; if (!this.d.mainan.isiEmber(diTapak(h, -5.2, -1.6), banyakEmber(k), (penuh) => { if (!penuh || this.d.s.bantuan.kini?.id !== k.id) return; this.beres(); })) this.d.hud.toast('Pompanya lagi dipakai', 2.4);
  }
  private nyuci(l: Lumpur) {
    const { d } = this, y = d.badan('Yanto'); if (!y?.tempel) return;
    d.hud.fade('Mas Yanto turun dulu dari motornya...', () => {
      const n = d.badan('Yanto'), k = d.s.bantuan.kini; if (!n?.tempel || d.sibuk() || k?.kerja !== 'motor' || !this.boleh2()) return; const { tempel, x, z, yaw } = n, { dudukan } = n.c, s = lapang({ x: x + Math.cos(d.motor.rotation.y) * -2, z: z + Math.sin(d.motor.rotation.y) * 2 });
      n.tempel = undefined; n.c.dudukan = null; n.dipegang = true; Object.assign(n, s, { yaw: Math.atan2(x - s.x, z - s.z) }); n.c.root.rotation.y = n.yaw; this.naik = () => { Object.assign(n, { tempel, x, z, yaw, dipegang: false }); n.c.dudukan = dudukan; };
      this.main(cuciMotor(d.motor, l), (h) => { if (h !== 'beres') { this.bersihkanUlang(); return d.hud.toast('Motornya belum selesai dicuci', 2.6); } this.memilih = true; this.pilihT = 0; d.nanti(() => this.upahMotor(n)); });
    }, 0.5);
  }
  private boleh2() { return motorBebas(this.d.s) && this.d.sepi(asal({ siapa: 'Yanto' } as Tawaran), 4); }
  private upahMotor(n: Npc) {
    const { d } = this, k = d.s.bantuan.kini; if (!k) { this.memilih = false; return; } d.sorot('Mas Yanto', n);
    d.hud.ask('Mas Yanto', kataBantuan(k, 'Yanto', 'beres'), [{ text: `Uang aja (${rupiah(upah(k))})`, run: () => { this.beres(); this.memilih = false; } }, { text: `Antar ke pasar (gratis, biasanya ${rupiah(PRICE.angkot)})`, run: () => { selesai(d.s); this.memilih = false; const naik = this.naik; this.naik = null; d.antarPasar(() => naik?.()); } }]);
  }
  /** Noda yang ditinggal di tengah jalan kembali seperti semula. */
  private bersihkanUlang() { for (const [, q] of this.tanda) if (q.lumpur) { this.buang(q); Object.assign(q, this.buat(q.t, q.di)); } }
  /** Mas Yanto kembali duduk di motornya, di balik layar gelap. */
  private berdiriLagi() { const f = this.naik; if (!f) return; if (this.d.hud.busyFade || this.d.hud.adegan || !this.d.terlihat(this.d.motor.position)) { this.naik = null; return f(); } this.d.hud.fade('', () => { this.naik = null; f(); }, 0.2); }

  // ---------- ayam hilang ----------
  private susunAyam() {
    // ayamnya sudah hilang sejak tawarannya terbuka: sesudah diterima, tempat sembunyinya bisa terus terlihat sepanjang jalan ke sana
    const { d } = this, kini = d.s.bantuan.kini, k = kini?.kerja === 'ayam' ? kini : this.terbuka.find((q) => q.tawaran.kerja === 'ayam')?.tawaran, c = d.chickens; if (this.pulangkan >= 0 && !c.digendong(this.pulangkan) && !d.terlihat(c.di(this.pulangkan)) && c.titipkan(this.pulangkan, null, true)) this.pulangkan = -1;
    if (this.ayam >= 0 && this.ayamId !== k?.id && !c.digendong(this.ayam)) { this.pulangkan = this.ayam; this.ayam = -1; } if (k !== kini || !k) { if (this.jejak && !(this.jejak.userData.di as P2[]).some((q) => d.terlihat(q))) { this.jejak.removeFromParent(); this.jejak.geometry.dispose(); (this.jejak.material as THREE.Material).dispose(); this.jejak.dispose(); this.jejak = null; } if (!k) return; }
    const ke = tempatAyam(k); if (this.ayam < 0) { const i = c.terdekat(asal(k)); if (c.titipkan(i, ke, true)) { this.ayam = i; this.ayamId = k.id; if (this.pulangkan === i) this.pulangkan = -1; } }
    if (!kini || k !== kini) return; if (!this.jejak) { const r = rutePindah(this.tanda.get(k.id)?.di ?? asal(k), ke, (p) => resolveCircle(p, 0.3)).filter((_, i) => i > 2 && i % 4 === 0); r.push(ke); this.jejak = bulu(r, 3); this.jejak.userData.di = r; d.scene.add(this.jejak); }
    kini.langkah = this.ayam >= 0 && c.digendong(this.ayam) ? 1 : 0;
  }
  /** Tombol di gendongan: menyerahkan ayam yang dicari kepada pemiliknya. */
  serahAyam(i: number): { label: string; hasil: string } | null {
    const k = this.d.s.bantuan.kini; if (k?.kerja !== 'ayam' || i !== this.ayam) return null; const p = this.d.player.pos, di = this.tanda.get(k.id)?.di ?? asal(k), n = this.d.badan(k.siapa); return jarak(di, p) < 2.2 || jarak(asal(k), p) < 2 || (n && !n.pergi && jarak(n, p) < 2.2) ? { label: 'Serahkan ayam', hasil: 'serah' } : null;
  }
  /** Ayam lepas dari gendongan. */
  ayamLepas(i: number, hasil?: string) {
    const c = this.d.chickens; if (i !== this.ayam) return; if (hasil !== 'serah') { const q = c.di(i); c.titipkan(i, { x: q.x, z: q.z }); return; }
    const k = this.d.s.bantuan.kini, di = k && (this.tanda.get(k.id)?.di ?? asal(k)); if (di) c.titipkan(i, di); this.pulangkan = i; this.ayam = -1; this.beres((u) => `+${rupiah(u)}, dan telur untuk Mbah`);
  }
}
