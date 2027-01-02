import type * as THREE from 'three';
import type { Look } from '../actors/character';
import type { Player } from '../actors/player';
import { rupaPenghuni } from '../actors/rupaPenghuni';
import { radio as siaran } from '../core/audio';
import type { Hud } from '../ui/hud';
import { bendaHalus } from '../world/bendaHalus';
import { resolveCircle } from '../world/collision';
import { HOUSES, SALURAN_AIR, TEMPAT, diTapak, walkHeight, type P2 } from '../world/layout';
import { bentukAlat } from './alatWarga';
import type { Npc } from './game';
import { kursiDongeng } from './giliranWarga';
import { bawa } from './kegiatan/bawa';
import type { Buat } from './kegiatan/jenis';
import { utakAtik } from './kegiatan/radioTua';
import { giliran } from './kabar';
import { kenalan } from './kenalan';
import type { Ketuk, Urusan } from './ketuk';
import { KATA_PINTU, NANTI_PINTU, PUNYA, bereskan, bolehTawar, kataMauDengar, sudahBeres, type KerjaPintu } from './ketukLanjutAturan';
import { Pemeran } from './pemeran';
import { basah } from './rute';
import type { Sapaan } from './sapaan';
import type { GameState } from './state';
import { suaraAsli } from './suaraOrang';
import { ambang, depan } from './tetanggaTempat';
import type { Tetangga } from './tetangga';
import { geser } from './timbangan';
import { hadap } from './tokoh';

// Pekerjaan kecil dari balik pintu: radio Mbah Sarmi, Fahri yang bolos mengaji, bekal Pak Teguh, dan pendengar dongeng Bu Warsinah. Tidak punya penanda arah; petunjuknya dari orangnya.
// Yang belum selesai hari itu hangus, dan bisa ditawarkan lagi dengan mengetuk pintunya.
export interface DuniaPintuan {
  s: GameState; scene: THREE.Scene; hud: Hud; player: Player; sapaan: Sapaan; ketuk: Ketuk; tetangga: Tetangga;
  tambah(look: Look, di: P2, yaw: number, kunci: string): Npc; lepas(n: Npc): void; /** Berjalan lewat jalan kampung. */ kirim(n: Npc, ke: P2 & { yaw: number }, laju: number): void; siapPintu(i: number): boolean; pintu(i: number): void;
  main(k: Buat, usai: (hasil?: string) => void): void; nanti(fn: () => void): void; terlihat(q: P2): boolean; /** Ada kegiatan, adegan, atau layar gelap. */ sibuk(): boolean; senang(): void; titik(q: { x: number; z: number; r: number; misi?: () => boolean; label(): string | null; use(): void }): void;
}
const jarak = (a: P2, b: P2) => Math.hypot(a.x - b.x, a.z - b.z), JAUH = { x: 1e6, z: 1e6 };
/** Tempat kosong pertama di teras rumah ke-`no`. */
const diTeras = (no: number, q: [number, number][]) => { const p = q.map(([u, v]) => diTapak(HOUSES[no], u, v)); return p.find((a) => { const g = { ...a }; return !resolveCircle(g, 0.16); }) ?? p[0]; };
const DI_RADIO = () => diTeras(20, [[1.15, 2.15], [1.4, 2.5], [1.7, 2.2], [0.95, 2.6]]), DI_BEKAL = () => diTeras(20, [[-1.5, 2.05], [-1.8, 2.3], [-2.1, 2.1], [-1.35, 2.6]]);
/** Di belakang pos ronda, menghadap dindingnya. */
const NGUMPET = () => { const P = TEMPAT.pos, q = [[0.4, -2.35], [-0.6, -2.4], [1, -2.6], [0, -2.9]].map(([u, v]) => diTapak(P, u, v)), a = q.find((p) => { const g = { ...p }; return !resolveCircle(g, 0.28); }) ?? q[0]; return hadap(a, P); };
/** Lama radionya menyala sesudah dibetulkan (detik), dan jauhnya terdengar (m). */
const SIARAN = 22, DENGAR = 12, /** Tutup rantang di bawah pegangannya (m). */ TINGGI = 0.31, DEKAT_TEGUH = 2.6;

export class KetukPintuan {
  private kini: KerjaPintu | null = null; private hari = -1; private t = 0;
  private radio: THREE.Object3D | null = null; private nyala = 0;
  private bekal: THREE.Object3D | null = null; private dibawa = false; private tegur = false;
  private fahri: { n: Npc; m: Pemeran; tahap: 'ngumpet' | /** Berdiri dulu sebelum menjawab. */ 'bangun' | 'bicara' | /** Menunggu jawaban Farel. */ 'tunggu' | 'pulang' | 'masuk' | 'biar'; u: number } | null = null; private fahriPulang = false;
  private anak: Npc[] = []; private bercerita = false; private tambahT = 0;
  constructor(private d: DuniaPintuan) {
    const aku = this; d.ketuk.urusan = (no, ada) => this.urusan(no, ada);
    d.titik({ get x() { return (aku.fahri?.n ?? JAUH).x; }, get z() { return (aku.fahri?.n ?? JAUH).z; }, r: 2.2, label: () => (aku.fahri?.tahap === 'ngumpet' && aku.kini === 'fahri' && !d.sapaan.aktif ? 'Panggil Fahri' : null), use: () => this.ketemuFahri() });
    d.titik({ get x() { return aku.bekal?.position.x ?? 1e6; }, get z() { return aku.bekal?.position.z ?? 1e6; }, r: 1.3, misi: () => aku.kini === 'bekal', label: () => (aku.kini === 'bekal' && !aku.dibawa ? 'Angkat bekal' : null), use: () => this.angkat() });
    const calon = () => (aku.kini === 'dongeng' && aku.anak.length < 2 && !d.sapaan.aktif ? d.tetangga.anakDekat(d.player.pos, 2.4) : null); d.titik({ get x() { return (calon() ?? JAUH).x; }, get z() { return (calon() ?? JAUH).z; }, r: 2.4, misi: () => true, label: () => 'Ajak dengar dongeng', use: () => this.ajakAnak(calon()) });
  }
  /** Badan Fahri sedang di sini, jadi ia tidak membuka pintu rumahnya. */
  diLuar(nama: string) { return nama === 'Fahri' && (!!this.fahri || (this.kini === 'fahri' && !this.fahriPulang)); }
  punya(n: Npc) { return this.fahri?.n === n; }

  // ---------- menawarkan ----------
  private urusan(no: number, ada: (nama: string) => boolean): Urusan | null {
    const { d } = this, { s } = d; if (no === PUNYA.fahri.no && this.fahriPulang && ada('Hasan')) { this.fahriPulang = false; bereskan(s, 'fahri'); this.kini = null; return { nama: 'Hasan', kata: [{ siapa: 'Hasan', teks: KATA_PINTU.fahri.beres, klip: 'tertawa', mood: 'senang' }], lalu: () => this.selesai() }; }
    if (this.kini) return null; const mau = (k: KerjaPintu) => PUNYA[k].no === no && bolehTawar(s, k) && ada(PUNYA[k].siapa) && this.siap(k); const k = (['bekal', 'radio', 'fahri', 'dongeng'] as const).find(mau); if (!k) return null;
    const { siapa } = PUNYA[k]; return { nama: siapa, kata: [{ siapa, teks: KATA_PINTU[k].minta, klip: k === 'bekal' || k === 'radio' ? 'tunjuk' : 'bicaraB', mood: k === 'dongeng' || k === 'bekal' ? 'biasa' : 'sedih' }], lalu: () => this.tanyakan(k) };
  }
  private siap(k: KerjaPintu) {
    const { d } = this, { s } = d; if (k === 'radio') return !!this.radio; if (k === 'bekal') return !!this.bekal && !!d.tetangga.sedangKeluar('Teguh'); if (k === 'fahri') return !d.terlihat(NGUMPET()) || !!this.fahri;
    return !d.tetangga.akanKeluar('Warsinah', s.hour + 1.6);
  }
  private tanyakan(k: KerjaPintu) {
    const { d } = this, { ketuk } = d, nanti = () => ketuk.bicara([{ siapa: 'Farel', teks: NANTI_PINTU, klip: 'lambai', mood: 'senang' }]), siapa = PUNYA[k].siapa;
    if (k === 'radio') return this.tanyaRadio(); const isi = { fahri: 'Cari Fahri di belakang pos ronda?', bekal: 'Rantangnya sudah siap di teras.', dongeng: 'Ajak dua anak yang sedang main di luar?' }[k];
    ketuk.tanyai(isi, [['Boleh', () => { this.mulai(k); ketuk.bicara([{ siapa: 'Farel', klip: 'angguk', mood: 'senang' }, { siapa, klip: 'angguk', mood: 'senang' }]); }], ['Nanti aja', nanti]]);
  }
  private mulai(k: KerjaPintu) { const { d } = this; this.kini = k; this.hari = d.s.day; this.tegur = false; if (k === 'fahri') this.sembunyikan(); }
  private selesai() { const { d } = this; d.senang(); geser(d.s, 1); this.kini = null; }

  // ---------- radio Mbah Sarmi ----------
  private tanyaRadio() {
    const { d } = this, { ketuk } = d, r = this.radio; if (!r) return; const utak = (cara: 'pukul' | 'buka', lalu: () => void) => () => { ketuk.tunggu(true); d.main(utakAtik(r, cara, ketuk.tamu), (h) => d.nanti(() => { ketuk.tunggu(false); if (h) lalu(); })); };
    const coba = (lalu: () => void) => ketuk.bicara([{ siapa: 'Farel', teks: KATA_PINTU.radio.farel, klip: 'angguk', mood: 'senang' }], lalu);
    ketuk.tanyai('Radionya tua, tapi masih bersih.', [
      ['Buka tutup baterainya', () => coba(utak('buka', () => { bereskan(d.s, 'radio'); this.nyala = SIARAN; ketuk.bicara([{ siapa: 'Sarmi', klip: 'kaget', mood: 'senang' }, { siapa: 'Sarmi', teks: KATA_PINTU.radio.beres, klip: 'tertawa', mood: 'senang' }]); this.selesai(); }))],
      ['Tepuk radionya', () => utak('pukul', () => ketuk.bicara([{ siapa: 'Sarmi', teks: KATA_PINTU.radio.pukul, klip: 'telunjuk', mood: 'kesal' }], () => this.tanyaRadio()))()],
      ['Nanti aja', () => ketuk.bicara([{ siapa: 'Farel', teks: NANTI_PINTU, klip: 'lambai', mood: 'senang' }])],
    ]);
  }

  // ---------- Fahri ----------
  private sembunyikan() { if (this.fahri) return; const { d } = this, q = NGUMPET(), n = d.tambah(rupaPenghuni('Fahri'), q, q.yaw, 'Fahri'); n.dipegang = true; n.patuh = true; this.fahri = { n, m: new Pemeran('Fahri', n.c, n), tahap: 'ngumpet', u: 0 }; }
  private ketemuFahri() {
    const { d } = this, f = this.fahri; if (!f) return; f.tahap = 'bangun'; f.u = 0; kenalan(d.s, 'Fahri'); f.m.main(null);
  }
  private sahutFahri(f: NonNullable<KetukPintuan['fahri']>) {
    const { d } = this; f.tahap = 'bicara'; f.u = 0; d.sapaan.mulai({ Fahri: f.n }, [{ siapa: 'Farel', teks: KATA_PINTU.fahri.farel, klip: 'tunjuk', mood: 'biasa' }, { siapa: 'Fahri', teks: KATA_PINTU.fahri.fahri, klip: 'bisik', mood: 'sedih' }], false);
  }
  private jawabFahri(f: NonNullable<KetukPintuan['fahri']>) {
    const { d } = this, pilih = (fn: () => void) => () => d.nanti(fn); f.tahap = 'tunggu'; f.u = 0; d.hud.ask('', 'Fahri menunggu jawabanmu.', [
      { text: 'Ayo pulang', run: pilih(() => { f.tahap = 'pulang'; f.u = 0; d.sapaan.mulai({ Fahri: f.n }, [{ siapa: 'Farel', klip: 'tunjukBelakang', mood: 'senang' }, { siapa: 'Fahri', teks: KATA_PINTU.fahri.pulang, klip: 'garuk', mood: 'sedih' }], false); }) },
      { text: 'Pura-pura nggak lihat', run: pilih(() => { f.tahap = 'biar'; f.u = 0; geser(d.s, -1); bereskan(d.s, 'fahri'); this.kini = null; d.sapaan.mulai({ Fahri: f.n }, [{ siapa: 'Farel', klip: 'angkatBahu', mood: 'biasa' }, { siapa: 'Fahri', klip: 'angguk', mood: 'senang' }], false); }) },
    ]);
  }
  private aturFahri(dt: number) {
    const { d } = this, f = this.fahri; if (!f) return; const { n } = f, bicara = d.sapaan.punya(n); f.u += dt;
    if (f.tahap === 'bangun') { if (f.u > 0.6) this.sahutFahri(f); return; } if (f.tahap === 'tunggu' && f.u > 3 && !bicara) { f.tahap = 'ngumpet'; return; }
    if (f.tahap === 'bicara' && !bicara) { if (f.u > 4 && jarak(n, d.player.pos) < 6) this.jawabFahri(f); else f.tahap = 'ngumpet'; return; }
    if (f.tahap === 'biar' && !bicara && !d.terlihat(n) && jarak(n, d.player.pos) > 14) return this.buangFahri();
    if (f.tahap === 'pulang' && !bicara) {
      if (!f.m.klip && !n.jalan && jarak(n, depan(9)) > 1 && f.u > 1) { n.patuh = false; d.kirim(n, { ...depan(9), yaw: HOUSES[9].rot + Math.PI }, 1.7); return; }
      if (!n.jalan && jarak(n, depan(9)) <= 1 && d.siapPintu(9)) { const a = ambang(9); n.ke = { x: a.x, z: a.z }; n.laju = 1.1; f.tahap = 'masuk'; f.u = 0; }
    }
    if (f.tahap === 'masuk') { d.pintu(9); if (n.pergi) { if (!n.luar && !n.bukaan) { this.buangFahri(); this.fahriPulang = true; if (jarak(d.player.pos, depan(9)) > 20) d.hud.toast('Fahri sudah sampai di rumahnya.', 3); } return; } if (jarak(n, ambang(9)) < 0.25 || f.u > 12) { n.ke = undefined; n.pergi = true; } }
  }
  private buangFahri() { const f = this.fahri; if (!f) return; this.fahri = null; f.n.dipegang = f.n.patuh = false; f.n.c.usaiEkspresi(); this.d.lepas(f.n); }

  // ---------- bekal Pak Teguh ----------
  private angkat() {
    const { d } = this, b = this.bekal; if (!b) return; const p = d.player, teguh = () => { const n = d.tetangga.sedangKeluar('Teguh'); return n && jarak(n, p.pos) < DEKAT_TEGUH ? n : null; }, rumah = DI_BEKAL(); this.dibawa = true;
    const kering = () => { const q = { x: p.pos.x + Math.sin(p.yaw) * 0.49, z: p.pos.z + Math.cos(p.yaw) * 0.49 }; return !basah(q) && walkHeight(q.x, q.z) > SALURAN_AIR; };
    d.main(bawa(() => ({
      dari: { x: b.position.x, y: b.position.y - TINGGI, z: b.position.z }, atas: 0.5, depan: 0.27, lebar: 0.07, laju: Infinity, get lepas() { return teguh() ? 'Kasih bekal ke Pak Teguh' : jarak(p.pos, rumah) < 2.5 ? 'Kembalikan bekal' : 'Taruh bekal'; }, tombol: () => (!kering() ? { label: 'Cari tempat kering dulu', tekan: () => {} } : null),
      pasang: (o, y) => { b.position.set(o.x, o.y + TINGGI, o.z); b.rotation.y = y; }, turun: (x, z) => { this.dibawa = false; b.position.set(x, walkHeight(x, z) + TINGGI, z); this.diturunkan(teguh()); },
    })), () => {});
  }
  private diturunkan(n: Npc | null) {
    const { d } = this; if (n) { bereskan(d.s, 'bekal'); this.selesai(); kenalan(d.s, 'Teguh'); d.nanti(() => d.sapaan.mulai({ Teguh: n }, [{ siapa: 'Farel', teks: KATA_PINTU.bekal.farel, klip: 'tunjuk', mood: 'senang' }, { siapa: 'Teguh', teks: KATA_PINTU.bekal.beres, klip: 'tertawa', mood: 'senang' }], false)); return; }
    if (this.bekal && jarak(this.bekal.position, DI_BEKAL()) < 3) { this.kini = null; d.hud.toast('Bekalnya dikembalikan ke teras. Masih bisa diantar nanti.', 3.2); }
  }

  // ---------- dongeng ----------
  private ajakAnak(n: Npc | null) {
    const { d } = this; if (!n) return; const nama = d.tetangga.namaAnak(n); d.sapaan.mulai({ [nama]: n }, [{ siapa: 'Farel', teks: KATA_PINTU.dongeng.farel, klip: 'tunjukBelakang', mood: 'senang' }, { siapa: nama, teks: suaraAsli(nama) === 'anak' ? kataMauDengar(d.s) : undefined /* jawabannya hanya direkam dengan suara anak laki-laki */, klip: 'sorak', mood: 'senang' }], false);
    d.tetangga.suruh(n, kursiDongeng(this.anak.length)); this.anak.push(n); if (this.anak.length === 2) d.hud.toast('Sudah dua. Mereka jalan ke rumah Bu Warsinah.', 3.4); else d.hud.toast('Satu lagi.', 2.4);
  }
  private aturDongeng() {
    const { d } = this, { ketuk } = d, ibu = this.bercerita ? ketuk.tamu : null, duduk = this.anak.filter((n) => d.tetangga.sudahDuduk(n)); for (const n of duduk) { n.tekun = true; const q = ibu ?? diTapak(HOUSES[11], 0, 2.05); n.yaw = Math.atan2(q.x - n.x, q.z - n.z); } // mereka menghadap yang bercerita, bukan Farel
    if (this.bercerita) return; this.anak = this.anak.filter((n) => d.tetangga.disuruh(n)); if (this.anak.length < 2 || !this.anak.every((n) => d.tetangga.sudahDuduk(n)) || ketuk.aktif || d.sapaan.aktif || jarak(d.player.pos, depan(11)) > 7 || !d.tetangga.diRumah('Warsinah')) return;
    this.bercerita = true; const q = KATA_PINTU.dongeng; ketuk.panggil(11, 'Warsinah', [{ siapa: 'Warsinah', teks: q.cerita[0], klip: 'bicaraB', mood: 'senang' }, { siapa: 'Warsinah', teks: q.cerita[1], klip: 'bicaraC', mood: 'senang' }, { siapa: 'Farel', teks: q.tanya, klip: 'garuk', mood: 'biasa' }, { siapa: 'Warsinah', teks: q.tutup, klip: 'tertawa', mood: 'senang' }], () => { bereskan(d.s, 'dongeng'); this.selesai(); ketuk.bicara([{ siapa: 'Farel', klip: 'tertawa', mood: 'senang' }]); }, () => this.bubar());
  }
  private bubar() { for (const n of this.anak) { n.tekun = false; this.d.tetangga.suruh(n, null); } this.anak = []; this.bercerita = false; }

  // ---------- tiap frame ----------
  /** Benda yang jadi sebabnya sudah ada di teras sebelum diketuk. Datang dan perginya hanya di luar pandangan. */
  private susun() {
    const { d } = this, { s } = d, q = DI_RADIO(), b = DI_BEKAL();
    if (!this.radio && s.day > 2 && !d.terlihat(q)) { const m = (this.radio = bendaHalus('radio')); m.position.set(q.x, walkHeight(q.x, q.z), q.z); m.rotation.y = HOUSES[20].rot; d.scene.add(m); }
    const perlu = this.kini === 'bekal' || (!sudahBeres(s, 'bekal') && bolehTawar(s, 'bekal') && giliran(`bekal ${s.day}`) < 0.7 && !!d.tetangga.sedangKeluar('Teguh')); if (!this.bekal && perlu && !d.terlihat(b)) { const m = (this.bekal = bentukAlat('rantang')); m.castShadow = true; m.position.set(b.x, walkHeight(b.x, b.z) + TINGGI, b.z); m.rotation.y = HOUSES[20].rot; d.scene.add(m); } else if (this.bekal && !perlu && !this.dibawa && !d.terlihat(this.bekal.position)) { this.bekal.removeFromParent(); this.bekal = null; }
  }
  update(dt: number, bebas: boolean) {
    const { d } = this, { s } = d; if ((this.t -= dt) <= 0) { this.t = 0.5; if (!d.sibuk() || this.dibawa) this.susun(); }
    if (this.nyala > 0) { this.nyala = Math.max(0, this.nyala - dt); const l = this.radio ? jarak(this.radio.position, d.player.pos) : 99; siaran.atur(this.nyala > 0 && l < DENGAR ? 0.45 * (1 - l / DENGAR) * Math.min(1, this.nyala / 2) : 0); }
    if (bebas || (this.fahri && !d.sibuk())) this.aturFahri(dt); if (!this.kini) return;
    if (this.hari !== s.day) return this.batal(); if (this.kini === 'dongeng' && (bebas || this.bercerita)) { this.aturDongeng(); if (s.hour > 17 && !this.bercerita) { this.bubar(); this.kini = null; d.hud.toast('Sudah sore. Dongengnya lain kali.', 3); } }
    if (this.kini === 'fahri' && this.fahri?.tahap === 'ngumpet' && s.hour > 17.6) { this.kini = null; this.fahri.tahap = 'biar'; }
    if (this.kini === 'bekal' && !this.tegur && !d.tetangga.sedangKeluar('Teguh')) { this.tegur = true; this.tambahT = 0; d.hud.toast('Pak Teguh sudah pulang dari sawah. Bekalnya dikembalikan ke teras saja.', 4); }
    if (this.kini === 'bekal' && this.tegur && !this.dibawa && (this.tambahT += dt) > 3 && this.bekal && !d.terlihat(this.bekal.position)) this.kini = null;
  }
  akhir(dt: number) { const f = this.fahri; if (!f || f.tahap === 'masuk' || this.d.sapaan.punya(f.n) || !f.n.c.root.visible) return; if (f.tahap === 'pulang') { if (f.n.jalan) f.n.c.usaiEkspresi(); return; } const klip = f.tahap === 'bangun' || f.tahap === 'tunggu' || f.tahap === 'bicara' ? null : 'jongkok'; if (f.m.klip !== klip) f.m.main(klip); f.m.mood = 'biasa'; f.m.lihat = 'Farel'; f.m.update(dt, -1, (q, v) => (typeof q === 'string' ? this.d.player.char.kepala(v) : v.set(q[0], q[1], q[2])), true, this.d.player.pos, true); }
  /** Memuat simpanan, tidur, atau adegan. */
  batal() { this.buangFahri(); this.bubar(); this.fahriPulang = false; this.kini = null; this.dibawa = false; if (this.nyala > 0) siaran.atur(0); this.nyala = 0; if (this.bekal) { this.bekal.removeFromParent(); this.bekal = null; } }
}
