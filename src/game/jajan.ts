import { mulutSuap } from './makan';
import { arahTangan } from '../actors/pegangBenda';
import { bendaHalus } from '../world/bendaHalus';
import * as THREE from 'three';
import { sfx } from '../core/audio';
import { KANVAS, soft } from '../core/materials';
import { Rakit } from '../core/rakit';
import type { Player } from '../actors/player';
import type { Rig } from '../actors/rig';
import type { Look, Pose } from '../actors/character';
import type { Villager } from '../actors/villager';
import { WARGA } from '../actors/warga';
import type { Hud } from '../ui/hud';
import { GEROBAK, depanGerobak, type NamaJajan } from '../world/gerobak';
import { diTapak, type P2 } from '../world/layout';
import { JAM } from './hari';
import { KAMPUNG, PedagangPulang, type DuniaPedagang, type Kampung } from './pedagangPulang';
import type { Npc } from './game';
import type { Giliran, Lawan } from './sapaan';
import { bisaDisimpan, muat } from './tas';
import { OBROLAN } from './kalimat';
import { pilihObrolan } from './pilihan';
import { telan } from './tenaga';
import { PRICE, rupiah, type GameState } from './state';

// Jajanan kampung: penjual di tiap gerobak, membeli, dan Farel memakannya. Letak gerobaknya di world/gerobak.ts.

/** Jam penjual mulai berjualan dan pulang. */
const BUKA = JAM.bangun, TUTUP = JAM.magrib;
interface Jajan {
  /** Nama jajanan di tombol, dan nama penjualnya di dialog. */
  nama: string; penjual: string; look: Look; pose?: Pose;
  /** Lama larinya lebih cepat setelah makan (detik). */
  segar: number; efek: string;
  tawar: string; /** Jawaban Farel atas tawarannya. */ jawab: string; kurang: string; makasih: string;
}
const JAJAN: Record<NamaJajan, Jajan> = {
  cilok: { nama: 'cilok', penjual: 'Mang Ujang', look: WARGA.penjualCilok, segar: 50, efek: 'Kenyal, pedas, manis. Larimu lebih cepat sebentar',
    tawar: 'Cilok, cilok! Masih ngebul, Dek. Bumbu kacangnya mau banyak?', jawab: 'Satu, Mang. Bumbunya yang banyak!', kurang: 'Wah, duitnya kurang, Dek. Nggak apa-apa, nanti balik lagi, ya.', makasih: 'Nih, awas panas. Ditiup dulu!' },
  bakso: { nama: 'bakso', penjual: 'Pak De', look: WARGA.pakDe, pose: 'masak', segar: 80, efek: 'Kenyang dan hangat. Larimu lebih cepat sebentar',
    tawar: 'Baksonya, Le? Ada yang urat, ada yang halus. Kuahnya Pak De tambahin.', jawab: 'Yang urat, Pak De. Kuahnya yang banyak, ya!', kurang: 'Uangnya belum cukup, Le. Simpan dulu, besok ke sini lagi.', makasih: 'Mangkuknya nanti taruh di sini lagi, ya, Le.' },
  telurGulung: { nama: 'telur gulung', penjual: 'Teh Euis', look: WARGA.penjualTelur, pose: 'masak', segar: 65, efek: 'Gurih! Larimu lebih cepat sebentar',
    tawar: 'Telur gulung, Dek! Baru diangkat, masih renyah.', jawab: 'Mau satu, Teh. Saosnya jangan pedas-pedas!', kurang: 'Aduh, uangnya kurang, Dek. Telur lagi mahal, nih.', makasih: 'Saosnya udah Teteh kasih. Hati-hati tusuknya, ya!' },
  gulali: { nama: 'gulali', penjual: 'Pak Karta', look: WARGA.penjualGulali, segar: 30, efek: 'Manis banget! Larimu lebih cepat sebentar',
    tawar: 'Gulali, gulali! Yang merah jambu paling manis, Cu.', jawab: 'Yang merah jambu satu, Pak!', kurang: 'Seratus aja, Cu. Coba cari lagi di sakumu.', makasih: 'Jangan lupa sikat gigi nanti malam, ya!' },
  esLilin: { nama: 'es lilin', penjual: 'Kang Asep', look: WARGA.penjualEs, segar: 60, efek: 'Segar! Larimu lebih cepat sebentar',
    tawar: 'Es lilin, es lilin! Habis main bola enaknya yang dingin-dingin.', jawab: 'Satu, Kang. Haus banget, nih!', kurang: 'Uangnya kurang, Dek. Esnya nggak bisa diutang, keburu cair!', makasih: 'Gigit ujung plastiknya, terus sedot. Mantap!' },
  siomay: { nama: 'siomay', penjual: 'Mang Dadang', look: WARGA.penjualSiomay, segar: 65, efek: 'Bumbu kacangnya mantap! Larimu lebih cepat sebentar',
    tawar: 'Siomay Bandung asli, Dek! Pakai kol sama kentang?', jawab: 'Pakai semuanya, Mang. Pare-nya jangan!', kurang: 'Belum cukup uangnya, Dek. Cari dulu kembaliannya, saya tungguin.', makasih: 'Jeruk nipisnya udah diperas. Selamat makan!' },
  esKrim: { nama: 'es krim', penjual: 'Mas Bagus', look: WARGA.penjualEsKrim, segar: 90, efek: 'Segar! Larimu lebih cepat sebentar',
    tawar: 'Es krim, Dek! Dua tingkat, stroberi sama vanila.', jawab: 'Wah, mau, Mas! Satu, ya!', kurang: 'Uangnya kurang, Dek. Seribu satu contong.', makasih: 'Cepat dimakan, ya, nanti meleleh!' },
};
const NAMA = Object.keys(JAJAN) as NamaJajan[];

// ---------- benda di tangan ----------
type V3 = [number, number, number];
/** Yang dipegang tangan kanan, dan wadah di tangan kiri kalau ada. Isi `gigit` hilang satu per satu selama dimakan. Asalnya di telapak tangan. */
interface Benda { kanan: THREE.Group; kiri: THREE.Group; gigit: THREE.Mesh[]; /** Yang di ujung tusuk atau sendok; terlihat hanya saat disuapkan. */ suap: THREE.Mesh | null }
const cat = soft({ vertexColors: true });
const jadi = (isi: (r: Rakit) => void) => { const r = new Rakit(); isi(r); const m = new THREE.Mesh(r.jadi(), cat); m.receiveShadow = true; return m; };
const TUSUK = 0xe0c28c, silinder = (r: Rakit, r0: number, r1: number, h: number, p: V3, c: number, seg = 14) => r.tambah(new THREE.CylinderGeometry(r1, r0, h, seg), c, p);

/** Plastik bening berisi bulatan bersaus, dimakan dengan tusuk. */
function plastik(isi: number[], saus: number): Benda {
  const kiri = new THREE.Group(), kanan = new THREE.Group();
  const bening = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.045, 0.15, 14, 1, true).translate(0, 0.03, 0.02), BENING); kiri.add(bening, jadi((r) => silinder(r, 0.043, 0.05, 0.03, [0, -0.03, 0.02], saus)));
  const gigit = isi.map((c, i) => { const a = i * 1.7, m = jadi((r) => r.bola(0.03, 0, 0, 0, c)); m.position.set(Math.cos(a) * 0.03, 0.005 + i * 0.013, 0.02 + Math.sin(a) * 0.03); kiri.add(m); return m; });
  const suap = jadi((r) => r.bola(0.028, 0, 0.13, 0, isi[0])); kanan.add(jadi((r) => silinder(r, 0.004, 0.004, 0.17, [0, 0.06, 0], TUSUK, 5)), suap);
  return { kanan, kiri, gigit: gigit.reverse(), suap };
}
const BENING = new THREE.MeshPhysicalMaterial({ color: 0xf2f8fa, transparent: true, opacity: 0.32, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false });
/** Jajanan bertusuk atau berbungkus yang digigit dari atas. `isi` diurut dari ujung atas. */
function batang(pegangan: (r: Rakit) => void, isi: ((r: Rakit) => void)[]): Benda {
  const kanan = new THREE.Group(), gigit = isi.map(jadi); kanan.add(jadi(pegangan), ...gigit); return { kanan, kiri: new THREE.Group(), gigit, suap: null };
}
const BUAT: Record<NamaJajan, () => Benda> = {
  cilok: () => plastik([0xe9dcc4, 0xe4d3b6, 0xeadfc9, 0xe1cfae, 0xe9dcc4], 0x9a4a24),
  siomay: () => plastik([0xe8d8b0, 0xd9c48c, 0xb9cf8a, 0xe8d8b0, 0xdcc79a], 0x7a4524),
  bakso: () => {
    const kiri = new THREE.Group(), kanan = new THREE.Group();
    const wadah = bendaHalus('mangkok', 'isi_bakso'); wadah.position.z = 0.05; kiri.add(wadah);
    const gigit = [[-0.035, 0.03], [0.035, 0.035], [0, 0.085], [-0.045, 0.075], [0.048, 0.08]].map(([x, z], i) => { const m = bendaHalus('pentol'); m.position.set(x, 0.064, z); m.rotation.set(i, i * 2, 0); kiri.add(m); return m; });
    const suap = bendaHalus('pentol'); suap.position.set(0, 0.115, 0.016); suap.scale.setScalar(0.9); kanan.add(bendaHalus('sendok'), suap);
    return { kanan, kiri, gigit, suap };
  },
  telurGulung: () => batang((r) => silinder(r, 0.005, 0.005, 0.26, [0, 0.07, 0], TUSUK, 5), [0.19, 0.155, 0.12, 0.085].map((y, i) => (r: Rakit) => { r.bola(0.032, 0, y, 0, i % 2 ? 0xe8a834 : 0xf2c445, [1, 0.75, 1]); r.ruas([-0.014, y - 0.012, 0.028], [0.012, y + 0.012, 0.028], 0.005, 0xc8321f, 4); })),
  gulali: () => batang((r) => silinder(r, 0.006, 0.006, 0.2, [0, 0.03, 0], TUSUK, 5), [[0.27, 0.045], [0.22, 0.07], [0.16, 0.075], [0.115, 0.05]].map(([y, R], i) => (r: Rakit) => { for (let k = 0; k < 5; k++) r.bola(R * 0.72, Math.cos(k * 1.257 + i) * R * 0.45, y, Math.sin(k * 1.257 + i) * R * 0.45, k % 2 ? 0xf8b2cc : 0xf59abf); })),
  esLilin: () => batang((r) => { silinder(r, 0.017, 0.02, 0.08, [0, 0.02, 0], 0xf08fb0); silinder(r, 0.004, 0.016, 0.03, [0, -0.035, 0], 0xf6dfe8, 8); }, [0.16, 0.12, 0.08].map((y, i) => (r: Rakit) => { silinder(r, 0.02, 0.02, 0.042, [0, y, 0], i ? 0xf08fb0 : 0xf6a9c2); if (!i) r.bola(0.02, 0, y + 0.02, 0, 0xf6a9c2, [1, 0.6, 1]); })),
  esKrim: () => batang((r) => { silinder(r, 0.012, 0.045, 0.14, [0, 0.03, 0], 0xd9a35c); silinder(r, 0.047, 0.047, 0.02, [0, 0.1, 0], 0xc98f48); }, [(r) => { r.bola(0.012, 0.02, 0.235, 0.01, 0xd8322c); r.bola(0.036, 0, 0.2, 0, 0xfaf0dc); }, (r) => r.bola(0.042, 0, 0.165, 0, 0xfaf0dc), (r) => r.bola(0.05, 0, 0.125, 0, 0xf6b8cc)]),
};

/** Bentuk satu jajanan, untuk diangkat dari tas. */
export function bentukJajan(n: NamaJajan) { const b = BUAT[n](), g = new THREE.Group(); if (b.suap) { b.suap.visible = false; b.kanan.position.set(0.078, 0.15, 0.05); b.kanan.rotation.set(0, Math.PI / 2, 2.39, 'ZYX'); } /* sendoknya bersandar di bibir mangkok */ g.add(b.kiri, b.kanan); return g; }

// ---------- gerak makan ----------
/** Sudut satu lengan: [lengan ke depan, terbuka, siku, ke dalam]. Dicari supaya telapaknya sampai di mulut, dada, atau atas wadah. */
type Lengan = [number, number, number, number];
const TURUN: Lengan = [0, 0.05, -0.15, 0], DEPAN: Lengan = [-0.5, -0.3, -1.2, -0.2], MULUT: Lengan = [-1.4, -0.4, -0.9, -0.2], AMBIL: Lengan = [-1.3, 0, -0.2, -1], WADAH: Lengan = [-0.6, -0.2, -0.8, -0.6];
/** Lama satu gigitan, dan lama tangan naik ke depan sebelum gigitan pertama (detik). */
const GIGIT = 1.5, SIAP = 0.45;
const halus = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const campur = (a: Lengan, b: Lengan, t: number) => a.map((v, i) => v + (b[i] - v) * t) as Lengan;

/** Satu porsi yang sedang dimakan seseorang. */
export interface Santapan { b: Benda; n: NamaJajan; t: number; awal: number; /** Gigitan yang sudah ditelan. */ telan: number; /** Hanya sebanyak ini gigitan; kosong = sampai habis. */ porsi?: number; /** Letak bendanya sebelum pindah ke tangan yang ini, supaya tidak meloncat. */ dari?: Letak2 }
type Letak2 = { kanan: [THREE.Vector3, THREE.Quaternion]; kiri: [THREE.Vector3, THREE.Quaternion] };
export const namaJajan = (n: NamaJajan) => JAJAN[n].nama;
export function buatSantapan(n: NamaJajan, sisa = 1): Santapan { const b = BUAT[n](); return { b, n, t: 0, awal: Math.min(b.gigit.length - 1, Math.round((1 - sisa) * b.gigit.length)), telan: 0 }; }
/** Bendanya pindah ke badan orang ini tanpa bergeser, lalu ikut tangannya begitu ia mulai makan. */
export function pindahKe(k: Rig, m: Santapan, porsi?: number) { k.root.updateWorldMatrix(true, false); for (const g of [m.b.kanan, m.b.kiri]) k.root.attach(g); m.dari = { kanan: [m.b.kanan.position.clone(), m.b.kanan.quaternion.clone()], kiri: [m.b.kiri.position.clone(), m.b.kiri.quaternion.clone()] }; m.t = m.telan = 0; m.porsi = porsi; }
export function buangSantapan(m: Santapan) { for (const g of [m.b.kanan, m.b.kiri]) { g.removeFromParent(); g.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); } }

type Penjual = Npc; const pulangKampung = (n: NamaJajan): n is Kampung => (KAMPUNG as NamaJajan[]).includes(n);
/** Yang diperlukan dari game.ts. */
export interface DuniaJajan {
  scene: THREE.Scene; s: GameState; hud: Hud; player: Player;
  npc: (look: Look, at: P2, yaw: number, pose?: Pose) => Npc;
  /** Untuk pedagang kampung yang berjalan pulang. */ jalan: Omit<DuniaPedagang, 'scene' | 's' | 'farel'>;
  terlihat: (q: P2) => boolean;
  /** Mengobrol sambil jalan, tanpa kotak dialog. */
  obrol: (nama: string, siapa: Lawan, giliran: Giliran[]) => void;
  /** Duduk santai: tangannya bebas, jadi makannya jalan terus. */ santai?: () => boolean;
}
export interface TitikJajan extends P2 { r: number; label: () => string | null; use: () => void }

export class Penjaja {
  readonly pulang: PedagangPulang; private orang = {} as Record<NamaJajan, Penjual>; private terpal = {} as Record<NamaJajan, THREE.Group>;
  private makanan: Santapan | null = null;
  constructor(private d: DuniaJajan) {
    const kain = soft({ color: 0x2f6aa8, side: THREE.DoubleSide });
    for (const n of NAMA) {
      const g = GEROBAK[n], j = JAJAN[n], p = (this.orang[n] = d.npc(j.look, diTapak(g, ...g.penjual), g.rot, j.pose));
      kecilkan(p.c); if (pulangKampung(n)) continue; const t = (this.terpal[n] = new THREE.Group()); t.add(new THREE.Mesh(bentukTerpal(...g.terpal), kain)); t.position.set(g.x, 0, g.z); t.rotation.y = g.rot; t.children[0].receiveShadow = true; t.visible = false; d.scene.add(t);
    }
    this.pulang = new PedagangPulang({ ...d.jalan, scene: d.scene, s: d.s, farel: d.player }, this.orang, Object.fromEntries(KAMPUNG.map((k) => [k, JAJAN[k].penjual.split(' ')[1]])) as Record<Kampung, string>, (k) => bentukTerpal(...GEROBAK[k].terpal));
  }
  /** Tangannya masih memegang jajanan. */
  get sedangMakan() { return !!this.makanan; }
  /** Penjualnya ada dan sedang melayani. */
  buka(n: NamaJajan) { return pulangKampung(n) ? this.pulang.buka(n) : !this.orang[n].pergi; }
  /** Penjualnya kalau ia sedang di tempat jualannya. */
  penjual(n: NamaJajan) { return this.buka(n) && !(pulangKampung(n) && this.pulang.kosong(n)) ? this.orang[n] : null; }
  /** Titik beli di depan tiap gerobak. */
  titik(): TitikJajan[] {
    return NAMA.map((n) => ({ ...depanGerobak(GEROBAK[n]), r: 1.9, label: () => (this.makanan || (pulangKampung(n) && this.pulang.kosong(n)) ? null : !this.buka(n) ? `Gerobak ${JAJAN[n].nama} (tutup)` : `Beli ${JAJAN[n].nama} (${rupiah(PRICE[n])})`), use: () => this.beli(n) }));
  }
  private beli(n: NamaJajan) {
    const { s, hud, player: p } = this.d, j = JAJAN[n], harga = PRICE[n], g = GEROBAK[n];
    if (!this.buka(n)) return hud.toast(s.hour < 12 ? (this.orang[n].pergi || s.hour < BUKA ? `${j.penjual} belum datang.` : `${j.penjual} lagi siap-siap. Sebentar, ya.`) : `${j.penjual} sudah pulang. Besok pagi jualan lagi.`, 3);
    if (this.makanan) return hud.toast('Habiskan dulu yang di tangan');
    p.yaw = Math.atan2(g.x - p.pos.x, g.z - p.pos.z); // seluruh jual belinya lewat obrolan; menjauh sebelum membayar berarti batal
    const cukup = s.money >= harga;
    const [[, tawar], [, jawab], [, makasih]] = pilihObrolan(s, `jajan:${n}`, [[[j.penjual, j.tawar], ['Farel', j.jawab], [j.penjual, j.makasih]], ...OBROLAN[`jajan:${n}`]]);
    this.d.obrol(j.penjual, this.orang[n], [{ siapa: j.penjual, teks: tawar, mood: 'senang' }, { siapa: 'Farel', teks: jawab, mood: 'senang' },
      cukup ? { siapa: j.penjual, teks: makasih, mood: 'senang', saat: () => { s.money -= harga; sfx.coin(); this.makan(n); } } : { siapa: j.penjual, teks: j.kurang, saat: () => sfx.fail() }]);
  }
  /** Farel memegang dan memakannya. Efeknya mulai terasa sejak gigitan pertama. `sisa` = bagian yang belum dimakan kalau diambil dari tas. */
  makan(n: NamaJajan, sisa = 1) {
    this.berhenti(); const m = (this.makanan = buatSantapan(n, sisa)), p = this.d.player; p.char.root.add(m.b.kanan, m.b.kiri); p.char.mood = 'senang'; this.efek(n, sisa);
  }
  private efek(n: NamaJajan, sisa: number) { const { player: p, hud } = this.d; p.boost = Math.max(p.boost, JAJAN[n].segar * sisa); hud.toast(JAJAN[n].efek); }
  /** Jajanan di tangan yang masih cukup untuk dibagi dua sesudah gigitan yang sekarang. */
  get bisaBagi() { const m = this.makanan; return m && m.b.gigit.length - m.awal - Math.max(0, Math.ceil((m.t - SIAP) / GIGIT)) >= 2 ? m.n : null; }
  /** Jajanannya dipegang kegiatan berbagi, belum dianggap habis. */
  ambilAlih() { const m = this.makanan; this.makanan = null; return m; }
  /** Farel menghabiskan gigitannya dulu. true = tangannya sudah turun dari mulut. */
  tahan(m: Santapan, dt: number) { m.t += dt; const r = gerakMakan(this.d.player.char, m); this.telan(r.habis, m); return r.diam; }
  /** Farel meneruskan makan jajanan yang sama. `baru` = bukan dari tangannya sendiri tadi, jadi efeknya baru mulai. */
  lanjut(m: Santapan, baru: boolean) { this.berhenti(); pindahKe(this.d.player.char, m); this.makanan = m; this.d.player.char.mood = 'senang'; if (baru) this.efek(m.n, 1 - m.awal / m.b.gigit.length); }
  /** Jajanan yang sedang dipegang. */
  get tangan() { return this.makanan?.n ?? null; }
  /** Sembunyikan jajanannya selama tangan dipakai membuka tas. */
  sembunyi(ya: boolean) { if (this.makanan) for (const g of [this.makanan.b.kanan, this.makanan.b.kiri]) g.visible = !ya; }
  /** Masukkan yang di tangan ke tas. Efek dari bagian yang belum dimakan ikut disimpan. */
  simpan(): boolean {
    const m = this.makanan, { s, player: p } = this.d; if (!m || !bisaDisimpan(m.n) || !muat(s, 'bekal')) return false;
    const n = m.b.gigit.length, sisa = Math.max(1, n - m.awal - Math.max(0, Math.round((m.t - SIAP) / GIGIT))) / n; s.bekal.push({ n: m.n, sisa }); p.boost = Math.max(0, p.boost - JAJAN[m.n].segar * sisa); this.berhenti(false); return true;
  }
  /** Isi perut dan tenaganya masuk sedikit demi sedikit, sampai `k` gigitan. */
  private telan(k: number, m = this.makanan!) { const n = m.b.gigit.length, baru = Math.min(k, n - m.awal) - m.telan; if (baru > 0) { m.telan += baru; telan(this.d.s, m.n, baru / n); } }
  /** `habis` = sisanya dianggap sudah dimakan. */
  private berhenti(habis = true) {
    const m = this.makanan; if (!m) return; if (habis) this.telan(99); this.makanan = null; this.d.player.char.mood = this.d.player.char.suapan = null;
    buangSantapan(m);
  }
  /** Buka atau tutup gerobak menurut jam. Yang sedang terlihat pemain menunggu sampai tidak dilihat, kecuali `langsung`. */
  atur(langsung = false) {
    const h = this.d.s.hour, tutup = h < BUKA || h >= TUTUP;
    if (langsung) this.pulang.langsung(); for (const n of NAMA) if (!pulangKampung(n)) { const p = this.orang[n]; if (!!p.pergi !== tutup && (langsung || !this.d.terlihat(p))) p.pergi = tutup; this.terpal[n].visible = !!p.pergi; }
  }
  /** Dipanggil setelah pemain dan mainan bergerak. `bebas` false = tangannya dipakai hal lain, jadi jajanannya dianggap habis. */
  update(dt: number, bebas: boolean) {
    this.atur(); const m = this.makanan, p = this.d.player; if (!m) return;
    if (!bebas || p.riding || p.aksi || (p.kendali && !this.d.santai?.())) return this.berhenti();
    m.t += dt; const r = gerakMakan(p.char, m); if (r.selesai) return this.berhenti(); this.telan(r.habis);
  }
}

/** Memasang lengan, mulut, dan jajanannya untuk saat `m.t`. Dipanggil sesudah badannya digerakkan. `kuat` < 1 = tangannya sedang turun. */
export function gerakMakan(k: Rig, m: Santapan, kuat = 1): { habis: number; selesai: boolean; /** Tidak sedang menyuap. */ diam: boolean } {
    const { b } = m, n = m.porsi ?? b.gigit.length - m.awal, u = m.t - SIAP, i = Math.floor(u / GIGIT), f = u / GIGIT - i, wadah = b.suap !== null, selesai = i >= n && u - n * GIGIT > SIAP;
    // satu gigitan: ambil dari wadah (kalau ada), naik ke mulut, lalu turun sambil mengunyah
    const masuk = kuat * halus(0, SIAP, m.t) * (1 - halus(0, SIAP, u - n * GIGIT)), naik = i < 0 || i >= n ? 0 : halus(0.18, 0.45, f) * (1 - halus(0.6, 0.85, f)), habis = i < 0 ? 0 : Math.min(n, i + (f > 0.52 ? 1 : 0)); k.suapan = i < 0 ? 0 : i >= n ? mulutSuap(0, u, true) : mulutSuap(f, u, i > 0);
    const ambil = wadah && i >= 0 && i < n ? i + (f > 0.12 ? 1 : 0) : habis;
    b.gigit.forEach((g, k) => { g.visible = k - m.awal >= (wadah ? ambil : habis); }); if (b.suap) b.suap.visible = i >= 0 && i < n && f > 0.12 && f < 0.52;
    // jajanan yang masih panjang dipegang lebih rendah supaya ujungnya yang sampai di mulut
    const tinggi = wadah ? 0.7 : 0.5 + 0.35 * (Math.max(0, i) / n);
    k.lengan('R', ...campur(TURUN, campur(wadah ? AMBIL : DEPAN, MULUT, naik * tinggi), masuk)); if (wadah) k.lengan('L', ...campur(TURUN, WADAH, masuk));
    const r = k.root, taruh = (g: THREE.Group, sisi: 'L' | 'R') => { r.worldToLocal(k.telapakTangan(sisi, TELAPAK)); g.position.copy(TELAPAK); };
    // ujung yang digigit sampai di bibir, dan batangnya searah genggaman
    r.updateMatrixWorld(true); const ujung = Math.max(0.08, ...b.gigit.filter((g) => !wadah && g.visible).map(puncak), wadah ? 0.115 : 0), bibir = r.worldToLocal(k.mulut(TELAPAK)), arah = ARAH.set(wadah ? 0.22 : 0.3, 0.62, -0.72).normalize(), w = naik * masuk;
    if (w > 0) k.raih('R', r.localToWorld(bibir.addScaledVector(arah, -ujung * 0.94)), w, ke(r, arah));
    if (wadah) {
      k.genggam('L', 0.5); k.genggam('R', 0.9); taruh(b.kiri, 'L'); taruh(b.kanan, 'R'); b.kanan.rotation.set(2.8 + (-0.86 - 2.8) * w, 0, -0.35 + 0.13 * w);
    } else {
      k.genggam('R', 0.95); taruh(b.kanan, 'R'); arahTangan(k, 'R', Q1).premultiply(Q2.copy(r.getWorldQuaternion(Q2)).invert()); // di depan dada batangnya sedikit ditegakkan, di mulut mengarah ke bibir
      const g = GAGANG.set(0, 1, 0).applyQuaternion(Q1), tuju = TUJU.set(0, 1, 0).lerp(g, 0.35).normalize().lerp(arah, w).normalize(); b.kanan.quaternion.copy(Q2.setFromUnitVectors(g, tuju)).multiply(Q1);
    }
    if (m.dari) { const w = halus(0, SIAP, m.t); b.kiri.quaternion.identity(); for (const s of ['kanan', 'kiri'] as const) { const g = b[s], [p, q] = m.dari[s]; g.position.lerpVectors(p, TELAPAK.copy(g.position), w); g.quaternion.copy(Q1.copy(q).slerp(Q2.copy(g.quaternion), w)); } if (w >= 1) m.dari = undefined; }
    return { habis, selesai, diam: i < 0 || i >= n || f < 0.1 || f > 0.86 };
}

const TELAPAK = new THREE.Vector3(), ARAH = new THREE.Vector3(), GAGANG = new THREE.Vector3(), TUJU = new THREE.Vector3(), DUNIA = new THREE.Vector3(), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion();
const ke = (r: THREE.Object3D, v: THREE.Vector3) => DUNIA.copy(v).applyQuaternion(r.getWorldQuaternion(Q2));
/** Tinggi ujung atas satu gigitan dari genggamannya. */
const puncak = (m: THREE.Mesh) => { m.geometry.boundingBox ?? m.geometry.computeBoundingBox(); return m.position.y + m.geometry.boundingBox!.max.y; };

/** Tekstur penjual cukup setengahnya, seperti pedagang di pasar.ts. */
function kecilkan(v: Villager) {
  const peta = (v.mesh.material as THREE.MeshToonMaterial).map!, c = document.createElement('canvas'); c.width = c.height = 512;
  c.getContext('2d', KANVAS)!.drawImage(peta.image as HTMLCanvasElement, 0, 0, 512, 512); peta.image = c;
}
/** Terpal biru yang diselimutkan ke gerobak: tepi bawahnya bergelombang dan sedikit melebar. */
function bentukTerpal(w: number, h: number, d: number, y: number, x: number) {
  const g = new THREE.BoxGeometry(w, h, d, 14, 5, 8), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i), b = p.getY(i) / h + 0.5, c = p.getZ(i), k = (1 - b) * (0.05 + 0.03 * Math.sin(a * 17 + c * 13)), l = Math.hypot(a, c) || 1;
    p.setXYZ(i, a + (a / l) * k + x, y + b * h + (b > 0.9 ? Math.sin(a * 5 + c * 7) * 0.02 : b < 0.1 ? Math.sin(a * 9 + c * 11) * 0.03 : 0), c + (c / l) * k);
  }
  g.computeVertexNormals(); return g;
}
