import * as THREE from 'three';
import type { Look } from '../actors/character';
import type { Player } from '../actors/player';
import type { Sepeda } from '../actors/sepeda';
import { mainkan, sfx } from '../core/audio';
import { layar, tulisanTombol } from '../core/setelan';
import type { Hud } from '../ui/hud';
import { DERMAGA, TEMPAT, diTapak, type P2 } from '../world/layout';
import { belSetang, dibonceng, ikanBesar, jinjing, joranRizky, peluk, pikulFarel, tongkat } from './bendaSampingan';
import type { TitikBantuan } from './bantuan';
import type { Npc } from './game';
import { serah } from './kegiatan/siMbah';
import { kenalan, labelSapa } from './kenalan';
import { berdua } from './lakonSampingan';
import type { PemancingRizky } from './mancing';
import { MbahKarso, NAMA_KARSO } from './mbahKarso';
import { sedang, type Kabar } from './misi';
import { DUDUK_FAREL, KARSO, OPSI_KACAMATA, PERIKSA, RAK_JORAN, TEMUAN, belDiSepeda, belDiTas, bertanda, tandai, tempatTemuan, type Temuan } from './sampingan';
import { bolehPanggil, bolehTawar, catatDengar, catatPanggil, harianSampingan, serahkanIkan, terimaTemuan, tolakTemuan } from './sampinganAturan';
import type { Sapaan } from './sapaan';
import type { GameState } from './state';
import { geser } from './timbangan';

// Side quest yang ditemukan sendiri, bagian dunianya: orangnya menunggu, memanggil, atau terlihat sedang butuh bantuan. Aturannya di sampinganAturan.ts.
// Tidak ada penanda sebelum Farel setuju. Benda dan orang datang dan pergi hanya di luar pandangan.
export type AcaraSampingan = 'joranSatu' | 'karsoDuduk' | 'laciBuka' | 'laciTutup' | 'kacamataDiambil' | 'kacamataDipakai' | 'kacamataFarel';
export interface TuanTemuan {
  scene: THREE.Scene; s: GameState; hud: Hud; player: Player; sapaan: Sapaan; pemancing: PemancingRizky; orang(n: string): Npc | undefined; sorot(n: string, o: Npc): void; tambah(look: Look, di: P2, yaw: number): Npc;
  terlihat(q: P2): boolean; /** Badannya sedang dipegang cutscene. */ punya(n: string): boolean; pintu(i: number): void; titik(q: TitikBantuan): void; putar(lakon: string, usai: (jawab?: string) => void, opsi: [string, string][]): void; periksa(...k: Kabar[]): void;
}
const jarak = (a: P2, b: P2) => Math.hypot(a.x - b.x, a.z - b.z), /** Di depan meja warung. */ BELI = diTapak(TEMPAT.warung, 0.7, 1.78), LIHAT = 7, /** Obrolannya berhenti sendiri di atas 6 m. */ PANGGIL = 5.6, NGEBUT = 3.2;

export class TemuanDunia {
  readonly karso: MbahKarso; private aksi: (TitikBantuan | null)[] = Array(8).fill(null); private t = 0; private hari = -1; private lihatT = 0; private umur = 0;
  /** Joran yang dibawa Rizky selama berjalan atau menunggu. */ private bawaan = [joranRizky(), joranRizky()]; private banyak = 0; private serahU = 1; private dariP = new THREE.Vector3(); private dariQ = new THREE.Quaternion(); private jorFarel = joranRizky(); private rak = joranRizky();
  private ikan = ikanBesar(); /** Ikannya sedang di boncengan sepeda, dan sudah sejauh mana berpindahnya. */ private dibonceng = false; private bonceng = 1; private ikanMbah = 0; private ikanP = new THREE.Vector3(); private ikanQ = new THREE.Quaternion(); private belTerpasang = false; private V = new THREE.Vector3(); private Q = new THREE.Quaternion();
  constructor(private d: TuanTemuan) {
    const a = (i: number) => this.aksi[i]; for (let i = 0; i < this.aksi.length; i++) d.titik({ use: () => a(i)?.use(), get x() { return a(i)?.x ?? 1e6; }, get z() { return a(i)?.z ?? 1e6; }, get r() { return a(i)?.r ?? 1; }, label: () => a(i)?.label() ?? null });
    this.karso = new MbahKarso({ scene: d.scene, s: d.s, farel: d.player, tambah: d.tambah, pintu: d.pintu, terlihat: d.terlihat, sibuk: (n) => d.punya(NAMA_KARSO) || d.sapaan.punya(n) }); d.sorot(NAMA_KARSO, this.karso.n);
    this.rak.name = 'joran Rizky'; this.rak.position.set(RAK_JORAN.x, DERMAGA.h, RAK_JORAN.z); this.rak.rotation.z = 0.1; for (const m of [...this.bawaan, this.jorFarel, this.rak, this.ikan]) { m.visible = false; m.frustumCulled = false; d.scene.add(m); } this.rak.frustumCulled = true;
  }
  /** Si Mbah masih di pelukan Farel. */ get membawaIkan() { return sedang(this.d.s, 'mancingRizky', 'pulang') && !bertanda(this.d.s, 'ikanDiMbah'); }
  /** Mbah masih menerima ikannya: cerita berikutnya menunggu kalimatnya habis. */ get menyerahkan() { return this.ikanMbah > 0 && this.d.sapaan.aktif; }
  /** Orang yang menawarkannya, kalau sedang ada di tempatnya. */
  private penawar(t: Temuan): Npc | null { const n = this.d.orang(t.siapa), q = tempatTemuan(this.d.s, t); return !n || n.pergi || n.jalan || n.ke || n.c.sedangJatuh || jarak(n, q) > 0.6 || (t.id === 'mancingRizky' && this.banyak < 2) || (t.id === 'barangHilang' && !this.karso.diMeja) ? null : n; }
  /** Semua langsung menurut jam dan ceritanya: sesudah memuat, tidur, atau layar gelap. */
  langsung() { this.karso.langsung(); this.banyak = this.mauJoran; this.serahU = 1; this.ikanMbah = 0; serah.joran = false; this.belTerpasang = false; if (belDiSepeda(this.d.s)) this.pasangBel(); this.t = 0; }
  /** Sebelum tidur atau makan malam: ikan yang masih dijinjing diserahkan dulu. */
  titipIkan(kata = 'Ikannya kamu kasih ke Mbah. Digoreng buat makan malam berikutnya.') { const { s } = this.d; if (!sedang(s, 'mancingRizky', 'pulang') || bertanda(s, 'ikanDiMbah')) return; serahkanIkan(s); this.ikan.visible = false; this.ikanMbah = 0; this.d.hud.toast(kata, 4); this.d.periksa(); }

  // ---------- menemukan dan menawarkan ----------
  /** `bebas` = Farel sedang digerakkan pemain, tanpa dialog, kegiatan, adegan, atau pemandu. */
  update(dt: number, bebas: boolean) {
    this.umur += dt; this.karso.update(dt); this.aturJoran(); if (!bebas) { this.aksi.fill(null); return; } if ((this.t -= dt) > 0) return; this.t = 0.2;
    const { s, player: p } = this.d; if (s.day !== this.hari) { this.hari = s.day; harianSampingan(s); } this.aksi.fill(null); let i = 0; if (p.aksi) return; const pelan = !p.riding || p.speed < NGEBUT;
    let terlihat = false; for (const t of TEMUAN) {
      if (!pelan || !bolehTawar(s, t)) continue; const n = this.penawar(t), l = n ? jarak(n, p.pos) : 99; if (!n || l > LIHAT || !this.d.terlihat(n)) continue; terlihat = true;
      this.aksi[i++] = { x: n.x, z: n.z, r: t.r, label: () => labelSapa(s, t.siapa), use: () => this.tawarkan(t, n) };
      if (this.lihatT > 1.2) catatDengar(s, t.id, 1); if (t.panggil && l < PANGGIL && l > 1.6 && !this.d.sapaan.aktif && bolehPanggil(s)) { catatPanggil(s); catatDengar(s, t.id, 1); this.d.sapaan.mulai({ [t.siapa]: n }, [{ siapa: t.siapa, teks: t.panggil, klip: 'lambai', mood: 'senang' }], false); }
    }
    this.lihatT = terlihat ? this.lihatT + 0.2 : 0; i = this.titikKarso(i); if (sedang(s, 'mancingRizky', 'pulang') && !bertanda(s, 'ikanDiMbah')) { const m = this.d.orang('Mbah'); if (m && !m.pergi && !m.jalan) this.aksi[i++] = { ...(m.bicara ? BELI : { x: m.x, z: m.z }), r: m.bicara ? 1.8 : 2.4, /* di warung diserahkan lewat mejanya */ label: () => (p.riding ? null : 'Kasih ikannya ke Mbah'), use: () => this.kasihMbah(m) }; }
    if (!this.belTerpasang && belDiSepeda(s) && p.adaMilik) this.pasangBel();
  }
  /** Sepeda Farel cukup dekat untuk dipasangi bel. */
  get dekatSepeda() { const p = this.d.player; return p.adaMilik && ((p.riding && p.bike === p.milik) || jarak(p.milik.root.position, p.pos) < 2.6); }
  /** Bel dari tas dipasang di setang. */
  belKeSepeda() {
    const { s } = this.d; if (!belDiTas(s) || !this.dekatSepeda) return; tandai(s, 'belPasang'); this.pasangBel(); mainkan('klik', { vol: 0.4 }); sfx.belKuno(); this.d.hud.toast(`Bel kuno Mbah Karso terpasang di sepedamu. ${layar.sentuh ? 'Ketuk Bel' : `Tekan ${tulisanTombol('lompat')}`} waktu bersepeda.`, 5);
  }
  private pasangBel() { this.belTerpasang = true; (this.d.player.milik as Sepeda).pasangBel(belSetang()); }
  private tawarkan(t: Temuan, n: Npc) {
    const { s, player: p } = this.d; if (p.riding) return p.naikTurun(); Object.assign(berdua, { siapa: t.siapa, dia: { x: n.x, z: n.z }, farel: { x: p.pos.x, z: p.pos.z } });
    this.d.putar(t.lakon, (jawab) => { kenalan(s, t.siapa); if (jawab === 'ya') { const k = terimaTemuan(s, t); s.lacak = t.id; this.d.periksa(k); } else tolakTemuan(s, t); this.t = 0; }, Object.entries(t.opsi));
  }

  // ---------- Mbah Karso ----------
  private titikKarso(i: number): number {
    const { s, sapaan, player: p } = this.d, k = this.karso, n = k.n; if (!k.diTeras) return i;
    if ('barangHilang' in s.misi) {
      if (!k.diMeja || p.riding) return i; if (!sapaan.punya(n)) for (const [nama, q] of Object.entries(PERIKSA)) { if (bertanda(s, `lihat:${nama}`) || jarak(q.di, p.pos) > 0.68) continue; /* dari agak jauh yang muncul bicara dengannya */ this.aksi[i++] = { ...q.di, r: 1.35, label: () => q.label, use: () => this.periksaBenda(nama, n) }; }
      this.aksi[i++] = { x: n.x, z: n.z, r: 2.3, label: () => 'Bicara sama Mbah Karso', use: () => this.d.putar('kacamataKetemu', (jawab) => this.ketemu(jawab), OPSI_KACAMATA) }; return i;
    }
    if (this.aksi.some((a) => a && a.x === n.x && a.z === n.z)) return i;
    this.aksi[i++] = { x: n.x, z: n.z, r: 2.4, label: () => (sapaan.punya(n) ? null : labelSapa(s, NAMA_KARSO)), use: () => { sapaan.mulai({ [NAMA_KARSO]: n }, [sapaan.pilih(s, NAMA_KARSO, 'karso', ['Kamu anaknya siapa, ya? Oh iya, cucunya Mbah.'])], !p.riding); kenalan(s, NAMA_KARSO); } }; return i;
  }
  private periksaBenda(nama: string, n: Npc) {
    const { s, sapaan } = this.d, tanya = nama !== 'kursi' && !Object.keys(PERIKSA).some((q) => bertanda(s, `lihat:${q}`)); tandai(s, `lihat:${nama}`); this.t = 0;
    sapaan.mulai({ [NAMA_KARSO]: n }, [...(tanya ? [{ siapa: 'Farel', teks: 'Terakhir dipakai buat apa, Mbah?' }] : []), { siapa: NAMA_KARSO, teks: PERIKSA[nama].kata, klip: nama === 'catur' ? 'garuk' : undefined }], false);
  }
  private ketemu(jawab?: string) {
    const { s } = this.d; if (jawab !== 'tunjuk' && jawab !== 'meja') return; s.pilih['barangHilang.cari'] = jawab; geser(s, 3); tandai(s, 'belKuno'); this.karso.dudukkan(); this.karso.kacamata('mata'); this.karso.bukaLaci(false); this.d.periksa(); this.t = 0; this.d.hud.toast('Bel kunonya masuk tas. Dekati sepedamu, buka tas, lalu pasang.', 5);
  }

  // ---------- kejadian selama adegan ----------
  acara(n: string, langsung: boolean) {
    const k = this.karso, p = this.d.player; if (n === 'joranSatu') { if (this.banyak !== 2) return; this.dariP.copy(this.bawaan[1].position); this.dariQ.copy(this.bawaan[1].quaternion); this.banyak = 1; this.serahU = langsung ? 1 : 0; serah.joran = true; tandai(this.d.s, 'joranTitip'); }
    if (n === 'karsoDuduk') { k.dudukkan(); k.kacamata('mata', true); p.teleport(DUDUK_FAREL.x, DUDUK_FAREL.z); p.yaw = Math.atan2(KARSO.kursi.x - DUDUK_FAREL.x, KARSO.kursi.z - DUDUK_FAREL.z); }
    if (n === 'laciBuka') k.bukaLaci(true, langsung); if (n === 'laciTutup') k.bukaLaci(false, langsung); if (n === 'kacamataDiambil') k.kacamata('karso', langsung); if (n === 'kacamataDipakai') k.kacamata('mata', langsung); if (n === 'kacamataFarel') k.kacamata('farel', langsung);
  }

  // ---------- joran dan ikan yang dibawa ----------
  private get mauJoran() {
    const { s } = this.d, l = s.misi.mancingRizky, n = this.d.orang('Rizky'); if (!n || n.pergi) return 0; if (l === 'jalan' || l === 'jalanDua') return serah.joran || bertanda(s, 'joranTitip') ? 1 : 2;
    if (l === 'mancing') return serah.dipakai && !this.d.pemancing.siap && !this.d.pemancing.tergeletak && !this.d.pemancing.berdiri && !n.tempel ? Math.min(this.banyak, 1) : 0;
    if (l === 'pulang') return n.jalan ? 2 : 0; if (l) return 0; const t = TEMUAN[0]; return bolehTawar(s, t) && !n.jalan && jarak(n, tempatTemuan(s, t)) < 0.6 ? 2 : 0;
  }
  /** Bertambah atau berkurang hanya saat tidak terlihat, kecuali jorannya memang berpindah tangan atau langsung dipakai duduk. */
  private aturJoran() {
    const n = this.d.orang('Rizky'), mau = this.mauJoran; if (mau === this.banyak || !n) return; const l = this.d.s.misi.mancingRizky;
    if (n.pergi || n.tempel || !this.d.terlihat(n) || (l === 'pulang' && mau === 2)) this.banyak = mau; if (this.d.pemancing.tergeletak && !serah.dipakai && !this.d.terlihat(DERMAGA.rizky)) this.d.pemancing.angkat();
  }
  private kasihMbah(m: Npc) {
    const { s, sapaan } = this.d; serahkanIkan(s); this.ikanMbah = 0.001; this.ikanP.copy(this.ikan.position); this.ikanQ.copy(this.ikan.quaternion); this.aksi.fill(null); sapaan.mulai({ Mbah: m }, [{ siapa: 'Mbah', teks: 'Walah, gede banget, Le! Mbah goreng, ya.', klip: 'terima', mood: 'senang' }], false); this.d.periksa();
  }
  /** Paling akhir, sesudah semua badan digerakkan. `luar` = Farel tidak di dalam ruangan. */
  akhir(dt: number, luar: boolean) {
    const { s, player: p } = this.d; if (luar) this.karso.akhir(dt); serah.akhir?.(dt);
    const n = this.d.orang('Rizky'), r = n?.c.root, ada = luar && !!n && !n.pergi && !!r?.visible && r.position.distanceToSquared(p.pos) < 3000;
    if (ada && this.banyak) { const jalan = !!n!.jalan || !!n!.ke || !!(n as { gerak?: unknown }).gerak; this.V.set(0.27, (jalan ? 0.66 : 0.6) * r!.scale.x, 0.2).applyAxisAngle(ATAS, r!.rotation.y).add(r!.position); n!.c.raih('L', this.V, 1); }
    this.bawaan.forEach((m, i) => { m.visible = ada && i < this.banyak; if (m.visible) tongkat(m, n!.c, 'L', 0.58, i * 0.13); });
    this.jorFarel.visible = serah.joran; if (serah.joran) { pikulFarel(this.jorFarel, p.char, p.char.root.rotation.y); if (this.serahU < 1) { this.serahU = Math.min(1, this.serahU + dt / 0.45); const k = this.serahU * this.serahU * (3 - 2 * this.serahU), m = this.jorFarel; m.position.lerpVectors(this.dariP, this.V.copy(m.position), k); m.quaternion.slerpQuaternions(this.dariQ, this.Q.copy(m.quaternion), k); } }
    if (!serah.dipakai) this.rak.visible = !serah.joran && (bertanda(s, 'joranRizky') || bertanda(s, 'joranTitip'));
    const bawa = this.membawaIkan && !this.d.punya('Farel'), m = this.d.orang('Mbah'); /* selama cutscene tangannya dipakai adegannya */
    if (this.ikanMbah > 0 && (!m || m.pergi || this.d.punya('Mbah') || !this.d.terlihat(m) || jarak(m, p.pos) > 30 || !luar)) this.ikanMbah = 0; this.ikan.visible = bawa || this.ikanMbah > 0; if (bawa) {
      if (p.riding !== this.dibonceng) { this.dibonceng = p.riding; this.bonceng = 0; this.ikanP.copy(this.ikan.position); this.ikanQ.copy(this.ikan.quaternion); } p.riding ? dibonceng(this.ikan, p.bike.root) : peluk(this.ikan, p.char, this.umur);
      if ((this.bonceng = Math.min(1, this.bonceng + dt / 0.45)) < 1 && this.ikanP.distanceToSquared(this.ikan.position) < 9) { const k = this.bonceng * this.bonceng * (3 - 2 * this.bonceng); this.ikan.position.lerpVectors(this.ikanP, this.V.copy(this.ikan.position), k); this.ikan.quaternion.slerpQuaternions(this.ikanQ, this.Q.copy(this.ikan.quaternion), k); }
    }
    else if (this.ikanMbah > 0 && m) { this.ikanMbah = Math.min(1, this.ikanMbah + dt / 0.5); jinjing(this.ikan, m.c, this.umur, 'R'); const k = this.ikanMbah * this.ikanMbah * (3 - 2 * this.ikanMbah); this.ikan.position.lerpVectors(this.ikanP, this.V.copy(this.ikan.position), k); this.ikan.quaternion.slerpQuaternions(this.ikanQ, this.Q.copy(this.ikan.quaternion), k); }
  }
}
const ATAS = new THREE.Vector3(0, 1, 0);
