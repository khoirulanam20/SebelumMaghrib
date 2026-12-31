import * as THREE from 'three';
import { MOTOR } from '../actors/bentukKendaraan';
import type { Dudukan } from '../actors/rig';
import { Kendaraan, diJalanRaya } from '../actors/vehicles';
import type { Pose } from '../actors/character';
import { Loop, sfx } from '../core/audio';
import { soft } from '../core/materials';
import { DESA, TEMPAT, diTapak, walkHeight, type P2 } from '../world/layout';
import { dekatDi } from '../world/jalur';
import { bersihkan, rakit, silinder } from './kegiatan/benda';
import { BENDA_UTANG } from './kegiatan/bendaUtang';
import type { Orang } from './kegiatan/jenis';
import { D_BELAJAR, D_DESA, JALUR_KABUR, LANTAI, LARI, Lintasan, MENYISIH, MOGOK, SABAR, SPREI, kejaran, lajuKabur, sisaFarel, type Titik } from './pelarianAturan';
import type { Acara } from './sutradara';
import { LETAK } from './tokoh';

export interface AlatPelarian { scene: THREE.Scene; /** Motor Mas Yanto. */ motor: THREE.Object3D; /** Cara duduknya di motor itu. */ santai: Dudukan; /** Langkah misi Mas Yanto sekarang. */ langkah(): string | undefined; yanto(): Orang; jarakFarel(q: P2): number; terlihat(q: P2): boolean; /** Kendaraan berhenti untuk titik ini. */ pejalan(q: P2): void; lengang(q: P2): boolean }
type Badan = Orang & { gerak?: { pose: Pose; laju: number } };
const batas = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), halus = (t: number) => { const k = batas(t, 0, 1); return k * k * (3 - 2 * k); }, dekati = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt)), beda = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const V = new THREE.Vector3(), W = new THREE.Vector3(), Q = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), LEHER = new THREE.Vector3(...MOTOR.leher), GAGANG = new THREE.Vector3(...MOTOR.arahGagang);
const salin = (d: Dudukan): Dudukan => ({ ...d, pinggul: d.pinggul.clone(), telapak: { L: d.telapak.L.clone(), R: d.telapak.R.clone() }, pegang: { L: d.pegang.L.clone(), R: d.pegang.R.clone() }, gagang: d.gagang?.clone() });
const MANGKAL = LETAK.mangkal, S0 = dekatDi(DESA, MANGKAL.x, MANGKAL.z).s, GAS = 3.4, REM = 6;
/** Dari tempat mangkal menyeberang ke lajur kiri, lalu ke timur. */
const KE_TIMUR = (() => {
  const b = diJalanRaya(S0 + 8, -1.4), c = diJalanRaya(S0 + 9, -1.4), y = Math.atan2(c.x - b.x, c.z - b.z), a = MANGKAL, p = [a, { x: a.x + Math.sin(a.yaw) * 3, z: a.z + Math.cos(a.yaw) * 3 }, { x: b.x - Math.sin(y) * 4, z: b.z - Math.cos(y) * 4 }, b];
  const di = (t: number, k: 'x' | 'z') => { const u = 1 - t; return u ** 3 * p[0][k] + 3 * u * u * t * p[1][k] + 3 * u * t * t * p[2][k] + t ** 3 * p[3][k]; };
  return new Lintasan([...Array.from({ length: 40 }, (_, i) => ({ x: di(i / 40, 'x'), z: di(i / 40, 'z') })), ...Array.from({ length: 150 }, (_, i) => diJalanRaya(S0 + 8 + i * 2, -1.4))], 2);
})();
/** Lantai pos ronda, tempat ia turun dari motor, tempat ia melompat naik, dan tempat ia berbaring (kakinya). */
const POS = TEMPAT.pos, TURUN = diTapak(POS, -1.9, 2.75), LOMPAT = diTapak(POS, -0.75, 1.95), KAKI = diTapak(POS, -0.74, 0.4), ARAH_BARING = Math.atan2(-Math.cos(POS.rot), Math.sin(POS.rot));
/** Spreinya sudah disingkirkan. */
const LEPAS = 99, KALENG = { x: -6.1, z: 8.2 };

/** Mas Yanto dan motornya selama hari 5: kabur dari pangkalan, dikejar lewat gang, mogok di pos ronda, sampai motornya dituntun pulang. Selama `aktif`, game tidak memindahkan Mas Yanto. */
export class Pelarian {
  /** Motornya terlihat walaupun tidak ada yang mendudukinya. */ ditaruh = false;
  /** Farel berdiri di depan motornya terlalu lama. */ mendesak = false;
  private mode: 'kabur' | 'lewat' | 'kejar' | 'habis' | 'mogok' | 'tidur' | 'lari' | null = null; private t = 0; private d0 = 0; private v = 0; private w = 1; private geser = 0; private halang = 0; private tengok = 0; private q: Titik = { x: 0, z: 0, yaw: 0 }; private r: Titik = { x: 0, z: 0, yaw: 0 };
  private farel: P2 | null = null; private jatuh = false; private jalan = true; private selisih = 0;
  private k: Kendaraan | null = null; private diam: THREE.Object3D[] = []; private asli: Dudukan | null = null; private mesin = new Loop('motor', { ref: 5 });
  private topi: THREE.Mesh | null = null; private melek = 0; private sandal = 0; private sisa = 0;
  private sprei: THREE.Mesh | null = null; private kain: THREE.Mesh | null = null; private jatuhT = -1; private kaleng: THREE.Mesh | null = null; private diambil = false;
  private tuntun = 0; private diMana: 'mogok' | 'tuntun' | 'pangkalan' | null = null;
  constructor(readonly d: AlatPelarian) {}
  get aktif() { return this.mode !== null; }
  /** Motornya sudah berhenti di pos ronda. */
  get berhenti() { return this.mode === 'habis'; }
  /** Mas Yanto baru lewat di adegannya, jadi kejar-kejarannya menyambung dari sana. */
  get lewat() { return this.mode === 'lewat'; }
  /** Sejauh ini Farel tertinggal, lewat jalan (m). Negatif = Farel di depan. */
  get tertinggal() { return this.selisih; }

  /** Adegan `dadah`. Kalau adegannya dilewati, kepergiannya tetap terlihat, hanya ia sudah mulai melaju. */
  kabur(langsung: boolean) { this.batal(); this.pasang(0); if (langsung) this.t = 0.5; this.mode = 'kabur'; }
  /** Kejadian lain di adegan hari 5. */
  acara(n: Acara, langsung: boolean) {
    const o = this.d.yanto();
    if (n === 'yantoLewat') { this.batal(); if (!langsung) { this.pasang(1); this.mode = 'lewat'; this.d0 = 0; this.v = 5.5; this.letak(this.titik(0), 0); } }
    if (n === 'yantoMogok') { this.batal(); if (!langsung) { this.pasang(1); this.mode = 'mogok'; this.d0 = JALUR_KABUR.panjang - 7.5; this.v = 3.6; this.letak(this.titik(this.d0), 0); } }
    if (n === 'yantoTurun') { this.batal(); this.taruhMotor(MOGOK); this.mode = 'tidur'; Object.assign(o, { x: MOGOK.x, z: MOGOK.z, pergi: false, ke: undefined }); this.t = langsung ? 9 : 0; this.melek = 0; }
    if (n === 'yantoMelek') this.melek = 1;
    if (n === 'yantoHilang') { this.batal(); this.taruhMotor(MOGOK); o.pergi = langsung; if (!langsung) { this.mode = 'lari'; this.d0 = this.sisa = 0; this.sandal = 3.4; } }
    if (n === 'spreiJatuh') this.jatuhT = langsung ? LEPAS : 0; if (n === 'spreiLepas') this.jatuhT = LEPAS;
    if (n === 'kalengAmbil') this.diambil = true; if (n === 'kalengTaruh') this.diambil = false;
  }
  /** Mulai dikejar. Yang menyambung adegan melanjutkan dari letaknya; yang dibuka dari simpanan mulai 9 m di depan Farel. */
  mulai(farel: P2) {
    if (!this.lewat) { this.batal(); this.pasang(1); this.d0 = Math.max(D_BELAJAR, JALUR_KABUR.dekat(farel).s) + 9; this.v = 0; } else if (this.d0 < D_BELAJAR + 6) { this.d0 = D_BELAJAR + 7; this.v = 2.5; }
    kejaran.dicegat = false; this.mode = 'kejar'; this.t = 0; this.halang = 0; this.mendesak = false; this.jalan = true; this.letak(this.titik(this.d0), 0);
  }
  /** Dipanggil kegiatannya tiap frame. `tunggu` = Farel belum siap, jadi motornya belum lari. */
  kejar(farel: P2, jatuh: boolean, tunggu: boolean) { this.farel = farel; this.jatuh = jatuh; this.jalan = !tunggu; }
  batal() {
    this.lepas(); const n = this.d.yanto() as Badan; if (this.mode === 'tidur' || this.mode === 'lari') { n.c.root.rotation.set(0, n.yaw, 0); n.gerak = undefined; } if (this.aktif && this.mode !== 'kabur') n.pergi = true;
    if (this.mode === 'kabur') n.pergi = true; this.mode = null; this.t = this.v = this.geser = 0; this.farel = null; this.mendesak = false; this.sandal = 0; if (this.topi) this.topi.visible = false;
  }

  /** Dipanggil tiap frame sesudah warga digerakkan. */
  update(dt: number) {
    this.susunan(dt); if (this.sandal > 0) this.menjauh(dt); if (!this.mode) return; this.t += dt; const { d } = this, m = this.mode;
    if (m === 'tidur') return this.tidur(dt); if (m === 'lari') return this.berlari(dt);
    if (m === 'kabur') {
      this.w = halus(this.t / 0.7); if (this.t < 0.8) return this.letak(KE_TIMUR.di(0, this.q), dt); this.gas(dt, this.d0 < 9 ? 5 : 11); this.d0 += this.v * dt; this.letak(KE_TIMUR.di(this.d0, this.q), dt); d.pejalan(this.q);
      const l = d.jarakFarel(this.q); if (l > 210 || (l > 60 && !d.terlihat(this.q)) || this.d0 > KE_TIMUR.panjang - 6) this.batal(); return;
    }
    if (m === 'lewat') { // melintas santai, kaget melihat sepedanya, lalu tancap gas
      const lalu = this.d0 - D_BELAJAR; this.gas(dt, lalu < -5 ? 5.6 : lalu < 4 ? 2.9 : lalu < 13 ? 4.4 : 1.2); this.d0 += this.v * dt; this.tengok = lalu < -5 ? 0 : 1; return this.letak(this.titik(this.d0), dt);
    }
    if (m === 'mogok') { // tersendat tiga kali, lalu mati
      const L = JALUR_KABUR.panjang, sisa = L - this.d0, sendat = this.t < 2.7 ? Math.max(0, Math.sin(this.t * 7)) : 1; this.v = sisa > 0.02 ? Math.max(0.6, Math.min(3.6, sisa * 0.95)) * (0.55 + 0.45 * sendat) : 0; this.d0 = Math.min(L, this.d0 + this.v * dt); this.w = 1 - halus((this.t - 3) / 0.6) * 0.35;
      this.letak(this.titik(this.d0), dt, this.t < 2.7 ? 0.35 + 0.65 * sendat : 0); return;
    }
    if (m === 'habis') { this.v = 0; this.w = dekati(this.w, 0.65, 3, dt); this.tengok = Math.sin(this.t * 0.9) * 0.8; return this.letak(this.titik(this.d0), dt, 0); }
    // dikejar
    const L = JALUR_KABUR.panjang, sisa = L - this.d0; this.selisih = this.farel ? sisaFarel(this.farel) - sisa : 0; let ke = this.jalan ? lajuKabur({ selisih: this.selisih, jatuh: this.jatuh, tajam: JALUR_KABUR.tajam(this.d0, 3 + this.v * 0.6), sisa }) : 0;
    this.menyisih(dt); const diDepan = this.terhalang(2 + (this.v * this.v) / (2 * REM)); if (diDepan) { ke = 0; if (this.halang === 0) sfx.honk({ x: this.q.x, y: 1, z: this.q.z }, true); if (this.v < 0.3) this.halang += dt; } else this.halang = Math.max(0, this.halang - dt * 2);
    this.mendesak = this.halang > SABAR; this.gas(dt, ke); this.d0 = Math.min(L, this.d0 + this.v * dt); this.tengok = this.selisih > 22 || !this.jalan ? 1 : this.t % 6 < 1 ? 0.9 : 0; this.letak(this.titik(this.d0), dt); d.pejalan(this.q);
    // Farel mencegat di depan pos: motornya mati di situ juga
    if (sisa < 0.6 || (diDepan && this.v < 0.4 && sisa < 16)) { this.mode = 'habis'; this.t = 0; kejaran.dicegat = !!this.farel && sisaFarel(this.farel) < Math.min(14, sisa + 6) && this.selisih < 0; }
  }
  /** Tangannya di setang selama motornya dituntun. Dipanggil paling akhir, sesudah gerakan bicaranya. */
  akhir() {
    if (this.asli && this.w > 0.9 && this.mode !== 'habis' && this.d.yanto().c.root.visible) for (const s of ['L', 'R'] as const) this.d.yanto().c.tahanSetang(s);
    if (this.diMana !== 'tuntun' || this.tuntun < 0.3 || !this.k) return; const n = this.d.yanto(), g = this.d.motor, w = halus((this.tuntun - 0.3) / 0.7); if (!n.c.root.visible) return;
    for (const [s, x] of [['L', MOTOR.gagang[0]], ['R', MOTOR.gagang[0] - 0.12]] as const) { V.set(-x, MOTOR.gagang[1], MOTOR.gagang[2] + (s === 'L' ? 0 : 0.03)).applyQuaternion(g.quaternion).add(g.position); n.c.raih(s, V, w); n.c.genggam(s, w); }
  }

  // ---------- naik motor ----------
  private pasang(w: number) {
    const { motor, santai } = this.d, n = this.d.yanto() as Badan; this.susunMotor(); this.asli ??= salin(santai); this.w = w; this.ditaruh = false; this.diMana = null; this.tuntun = 0; this.t = this.d0 = this.v = this.geser = this.tengok = 0;
    Object.assign(n, { pergi: false, ke: undefined, duduk: undefined, bicara: undefined, gerak: undefined, tempel: { g: motor, di: new THREE.Vector3(), yaw: 0, dudukan: santai } }); n.c.dudukan = santai;
  }
  /** Motor yang setang dan rodanya bergerak, menggantikan motor parkir yang satu bentuk. */
  private susunMotor() { const { motor } = this.d; this.k ??= new Kendaraan('motor', 0x2b7a5c, null); this.k.mulai(); if (this.k.g.parent === motor) return; this.diam = motor.children.filter((c) => c.visible); for (const c of this.diam) c.visible = false; motor.add(this.k.g); motor.visible = true; }
  private lepasMotor() { if (!this.k?.g.parent) return; this.k.g.removeFromParent(); for (const c of this.diam) c.visible = true; this.diam = []; }
  private lepas() {
    this.mesin.henti(); this.lepasMotor(); const n = this.d.yanto(), u = this.d.santai, a = this.asli; if (!a) return; this.asli = null;
    u.pinggul.copy(a.pinggul); for (const m of ['L', 'R'] as const) { u.telapak[m].copy(a.telapak[m]); u.pegang[m].copy(a.pegang[m]); } Object.assign(u, { condong: a.condong, tegak: a.tegak, tengok: 0, kepal: a.kepal, gagang: undefined });
    n.c.root.rotation.z = 0; n.tempel = undefined; n.c.dudukan = null;
  }
  private titik(d: number, ke = this.q) { JALUR_KABUR.di(d, ke); const g = this.geser * halus((JALUR_KABUR.panjang - d) / 4); ke.x -= Math.cos(ke.yaw) * g; ke.z += Math.sin(ke.yaw) * g; return ke; }
  private gas(dt: number, ke: number) { this.v = this.v < ke ? Math.min(ke, this.v + GAS * dt) : Math.max(ke, this.v - REM * dt); }
  /** Farel ada di jalurnya, paling jauh `sampai` meter di depan. */
  private terhalang(sampai: number) { if (!this.farel) return false; for (let m = 0.8; m <= sampai; m += 0.6) { const p = this.titik(this.d0 + m, this.r); if (Math.hypot(p.x - this.farel.x, p.z - this.farel.z) < 1) return true; } return false; }
  /** Melewati Farel di sampingnya, di sisi yang lebih lapang. */
  private menyisih(dt: number) {
    let mau = 0; const f = this.farel; if (f && this.selisih < 1) { const p = JALUR_KABUR.dekat(f), a = JALUR_KABUR.di(p.s, this.r), kanan = (f.z - a.z) * Math.sin(a.yaw) - (f.x - a.x) * Math.cos(a.yaw), [kiriMaks, kananMaks] = this.d0 > D_DESA ? MENYISIH.desa : MENYISIH.gang;
      if (p.s > this.d0 - 1 && p.s < this.d0 + 10 && Math.abs(kanan) < 1.5) { const a1 = kanan - 1.35, a2 = kanan + 1.35; mau = batas(a2 <= kananMaks && (a1 < kiriMaks || Math.abs(a2) < Math.abs(a1)) ? a2 : a1, kiriMaks, kananMaks); } }
    this.geser += batas(mau - this.geser, -1.6 * dt, 1.6 * dt);
  }
  private letak(q: Titik, dt: number, hidup = 1) {
    const g = this.d.motor, k = this.k!, w = this.w, n = this.d.yanto(), putar = dt > 0 ? batas(beda(q.yaw, g.rotation.y) / dt, -2.5, 2.5) : 0; g.position.set(q.x, walkHeight(q.x, q.z), q.z); g.rotation.set(0, q.yaw, 0);
    k.g.rotation.z = -MOTOR.miring * (1 - w); k.maju(dt, this.v, { putar, jauh: this.d.jarakFarel(q) > 45, setir: w < 1 ? 0.42 * (1 - w) : undefined }); const gas = this.v / 11; this.mesin.atur(hidup * (0.34 + 0.32 * gas), 0.72 + 0.6 * gas, g.position); if (!hidup) this.mesin.henti();
    const u = this.d.santai, a = this.asli!, miring = -k.g.children[0].rotation.z, jok = MOTOR.jok.depan, p = MOTOR.pijak.depan, kaki = halus((this.v - 0.5) / 1.4); u.pinggul.lerpVectors(a.pinggul, V.set(miring * 0.05, jok[1] + 0.075, jok[2]), w);
    for (const [m, s] of [['L', 1], ['R', -1]] as const) { u.telapak[m].lerpVectors(a.telapak[m], V.set(s * p[0], p[1], p[2] + 0.01), m === 'L' ? w * kaki : w); V.set(s * MOTOR.gagang[0], MOTOR.gagang[1], MOTOR.gagang[2]).sub(LEHER).applyQuaternion(k.setang).add(LEHER); u.pegang[m].lerpVectors(a.pegang[m], V, w); }
    u.condong = a.condong + 0.01 * w; u.tegak = dekati(u.tegak, miring * 0.42, 10, dt); u.kepal = w; u.gagang = w > 0.6 ? GAGANG : undefined;
    // menoleh ke Farel, sejauh lehernya bisa
    const f = this.farel ?? null, sisi = f ? Math.sign(beda(Math.atan2(f.x - q.x, f.z - q.z), q.yaw)) || 1 : 1; u.tengok = dekati(u.tengok, this.mode === 'habis' ? this.tengok : this.mode === 'lewat' || this.mode === 'mogok' || this.mode === 'kabur' ? 0 : this.tengok * sisi, 6, dt);
    const r = n.c.root; n.ke = undefined; r.visible = true; r.position.copy(g.position); r.rotation.set(0, q.yaw, k.g.children[0].rotation.z); Object.assign(n, { x: q.x, z: q.z, yaw: q.yaw });
  }

  // ---------- pura-pura tidur ----------
  private tidur(dt: number) {
    const n = this.d.yanto() as Badan, r = n.c.root, t = this.t, turun = 0.55, lari = 1.2, lompat = 1.6, baring = 2.3, arah = Math.atan2(LOMPAT.x - TURUN.x, LOMPAT.z - TURUN.z);
    if (t < turun) { const u = halus(t / turun), a = Math.atan2(TURUN.x - MOGOK.x, TURUN.z - MOGOK.z); n.x = MOGOK.x + (TURUN.x - MOGOK.x) * u; n.z = MOGOK.z + (TURUN.z - MOGOK.z) * u; n.gerak = { pose: u > 0.1 && u < 0.9 ? 'jalan' : 'diam', laju: 1.6 }; r.position.set(n.x, walkHeight(n.x, n.z) + Math.sin(Math.PI * u) * 0.16, n.z); r.rotation.set(0, MOGOK.yaw + beda(a, MOGOK.yaw) * u, 0); }
    else if (t < lari) { const u = (t - turun) / (lari - turun); n.x = TURUN.x + (LOMPAT.x - TURUN.x) * u; n.z = TURUN.z + (LOMPAT.z - TURUN.z) * u; n.gerak = { pose: 'lari', laju: 4 }; r.position.set(n.x, walkHeight(n.x, n.z), n.z); r.rotation.set(0, arah, 0); }
    else {
      const u = batas((t - lari) / (lompat - lari), 0, 1), b = halus((t - lompat) / (baring - lompat)); n.gerak = { pose: u < 1 ? 'udara' : 'diam', laju: 0 }; n.x = LOMPAT.x + (KAKI.x - LOMPAT.x) * u; n.z = LOMPAT.z + (KAKI.z - LOMPAT.z) * u;
      r.position.set(n.x, LANTAI * u + Math.sin(Math.PI * u) * 0.25 + 0.11 * b, n.z); r.quaternion.setFromAxisAngle(Y, arah + beda(ARAH_BARING, arah) * halus(u)).multiply(Q.setFromAxisAngle(X, (-Math.PI / 2) * b));
    }
    n.yaw = ARAH_BARING; this.topi ??= this.buatTopi(); this.topi.visible = t > lompat && !n.pergi;
    // capingnya menutup muka, lalu melorot ke ubun-ubun saat ia mengintip
    const m = (this.geser = dekati(this.geser, this.melek, 9, dt)); n.c.kepala(V); W.set(0, 0, 1).applyAxisAngle(Y, ARAH_BARING); this.topi.position.copy(V).addScaledVector(Y, 0.15 - m * 0.07 + Math.sin(t * 1.9) * 0.006).addScaledVector(W, -0.02 - m * 0.2); this.topi.quaternion.setFromAxisAngle(Y, ARAH_BARING).multiply(Q.setFromAxisAngle(X, -m * 0.95));
  }
  private buatTopi() { const m = rakit([[new THREE.ConeGeometry(0.21, 0.12, 20, 1), 0xd9bb7a], [silinder(0.212, 0.212, 0.012, 0, -0.06, 0, 20), 0xb08e4f], [silinder(0.02, 0.02, 0.02, 0, 0.062, 0, 8), 0x8a6a3a]]); this.d.scene.add(m); return m; }
  /** Lari ke balik jemuran. Sampai di sana ia tinggal di situ, jadi tidak pernah hilang di tengah jalan. */
  private berlari(dt: number) {
    const n = this.d.yanto() as Badan, L = LARI.panjang; this.d0 = Math.min(L, this.d0 + (L - this.d0 < 4 ? 2 : 4.3) * dt); const q = LARI.di(this.d0, this.q), y = n.c.root.rotation.y; Object.assign(n, { x: q.x, z: q.z, yaw: q.yaw, pergi: false, ke: undefined, gerak: { pose: L - this.d0 < 4 ? 'jalan' : 'lari', laju: L - this.d0 < 4 ? 2 : 4.3 } });
    n.c.root.position.set(q.x, walkHeight(q.x, q.z), q.z); n.c.root.rotation.set(0, y + beda(q.yaw, y) * Math.min(1, dt * 9), 0); if (this.d0 < L - 0.05) return;
    const S = LETAK.yantoJemuran, l = Math.hypot(S.x - q.x, S.z - q.z), u = Math.min(1, ((this.sisa += dt) * 1.5) / (l || 1)); n.x = q.x + (S.x - q.x) * u; n.z = q.z + (S.z - q.z) * u; n.c.root.position.set(n.x, walkHeight(n.x, n.z), n.z); if (u < 1) return; n.gerak = undefined; this.mode = null; Object.assign(n, S);
  }
  /** Bunyi sandalnya, dari pos ronda ke gang tembus. */
  private menjauh(dt: number) { const lalu = this.sandal; this.sandal = Math.max(0, lalu - dt); if (Math.floor(lalu / 0.19) !== Math.floor(this.sandal / 0.19)) sfx.langkah('aspal', 3 + this.sandal * 1.6); }

  // ---------- motor, sprei, dan kaleng menurut langkah misinya ----------
  private taruhMotor(q: Titik) { this.lepasMotor(); const g = this.d.motor; g.position.set(q.x, walkHeight(q.x, q.z), q.z); g.rotation.set(0, q.yaw, 0); this.ditaruh = true; }
  private susunan(dt: number) {
    const l = this.d.langkah(), n = this.d.yanto(); this.jemuran(dt, l); this.uang();
    if (this.aktif) return;
    if (l === 'lagiTidur' || l === 'jemuran' || l === 'ketahuan') { if (this.diMana !== 'mogok' || !this.ditaruh) { this.diMana = 'mogok'; this.taruhMotor(MOGOK); } return; }
    if (l === 'pangkalan') return this.menuntun(dt, n);
    if (this.diMana) { if (this.diMana === 'tuntun') { this.taruhMotor(MANGKAL); this.diMana = 'pangkalan'; } if (n.tempel || n.pergi) { this.diMana = null; this.ditaruh = false; } } // tetap di pangkalan sampai pemiliknya duduk atau pulang
  }
  /** Motornya diambil waktu Mas Yanto melewati pos ronda, dituntun di sebelah kirinya, lalu diparkir di pangkalan. */
  private menuntun(dt: number, n: Orang) {
    const tujuan = LETAK.pangkalan['Mas Yanto'], g = this.d.motor, jauhnya = Math.hypot(n.x - tujuan.x, n.z - tujuan.z), parkir = halus(1 - (jauhnya - 0.2) / 3.3); // makin dekat ke tempatnya, motornya makin disorong ke tempat mangkal
    if (parkir >= 1) { if (this.diMana !== 'pangkalan') { this.taruhMotor(MANGKAL); this.diMana = 'pangkalan'; } return; } if (this.diMana === 'pangkalan') return;
    const lewat = n.z > -8 && n.x > MOGOK.x + 0.8; // simpanan yang dibuka di tengah jalan
    if (this.diMana !== 'tuntun') { const jauh = Math.hypot(n.x - g.position.x, n.z - g.position.z); if (this.diMana !== 'mogok') { this.taruhMotor(MOGOK); this.diMana = 'mogok'; } else if (lewat || (jauh < 1.9 && n.z > -8)) { this.susunMotor(); this.k!.g.rotation.z = 0; this.diMana = 'tuntun'; this.tuntun = lewat && jauh > 3 ? 1 : 0; this.ditaruh = true; } return; }
    this.tuntun = parkir > 0 ? Math.min(this.tuntun, 1 - parkir) : Math.min(1, this.tuntun + dt / 0.9); const y = n.c.root.rotation.y, w = 1 - Math.exp(-dt * (parkir > 0 ? 14 : 3 + 22 * this.tuntun ** 3)), sx = n.x + Math.cos(y) * 0.6 + Math.sin(y) * 0.05, sz = n.z - Math.sin(y) * 0.6 + Math.cos(y) * 0.05, x = sx + (MANGKAL.x - sx) * parkir, z = sz + (MANGKAL.z - sz) * parkir, lx = g.position.x, lz = g.position.z;
    g.position.x += (x - lx) * w; g.position.z += (z - lz) * w; g.position.y = walkHeight(g.position.x, g.position.z); const putar = beda(y + beda(MANGKAL.yaw, y) * parkir, g.rotation.y) * w; g.rotation.set(0, g.rotation.y + putar, 0); this.k!.maju(dt, dt > 0 ? Math.min(3, Math.hypot(g.position.x - lx, g.position.z - lz) / dt) : 0, { setir: batas(putar * 8, -0.4, 0.4) }); this.d.pejalan({ x: g.position.x, z: g.position.z });
  }
  /** Sprei di jemuran Warga 16. Hanya ada selama Mas Yanto bersembunyi, dan hanya dia yang bergerak padahal tidak ada angin. */
  private jemuran(dt: number, l: string | undefined) {
    const ada = l === 'jemuran' || l === 'ketahuan'; if (!ada && !this.sprei) return;
    if (l === 'jemuran' ? this.jatuhT >= 0 : !ada && this.jatuhT < 0) return this.buangKain();
    if (!this.sprei) { this.sprei = buatSprei(); this.sprei.position.set(SPREI.x, 1.72, SPREI.z); this.sprei.rotation.y = SPREI.yaw; this.d.scene.add(this.sprei); this.jatuhT = -1; }
    const m = this.sprei; if (this.d.jarakFarel(SPREI) > 60) return;
    this.t2 += dt; const p = m.geometry.attributes.position, t = this.t2, dorong = 0.5 + 0.5 * Math.sin(t * 0.9);
    if (this.jatuhT >= LEPAS) { this.melorot(dt, ada); return; }
    if (this.jatuhT < 0) { for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = -p.getY(i); p.setZ(i, y * (0.05 * Math.sin(t * 2.1 + x * 3.1) + 0.03 * Math.sin(t * 5.3 + x * 6)) + 0.16 * dorong * Math.exp(-((x - Math.sin(t * 0.7) * 0.3) ** 2) * 7) * Math.sin(Math.min(1, y / 1.3) * Math.PI)); } p.needsUpdate = true; return; }
    // talinya turun, kainnya menutupi kepala dan badannya
    this.jatuhT = Math.min(LEPAS - 1, this.jatuhT + dt); const u = halus(this.jatuhT / 0.38), n = this.d.yanto(); m.visible = u < 1; m.position.y = 1.72 - 0.35 * u; m.position.z = SPREI.z + (n.z - SPREI.z) * u; m.scale.y = 1 - 0.3 * u;
    if (!this.kain) { this.kain = buatSelubung(); this.d.scene.add(this.kain); } this.kain.visible = u >= 1; n.c.kepala(V); this.kain.position.set(V.x, V.y + 0.19, V.z); this.kain.rotation.y = n.c.root.rotation.y + Math.sin(t * 3) * 0.05; this.kain.scale.set(1 + Math.sin(t * 7) * 0.02, 1, 1 + Math.cos(t * 6) * 0.02);
  }
  /** Kainnya melorot ke tanah dan tetap di situ sampai Farel pergi dari sana. */
  private melorot(dt: number, ada: boolean) {
    const S = LETAK.yantoJemuran; this.sprei!.visible = false; if (!this.kain) { this.kain = buatSelubung(); this.d.scene.add(this.kain); this.kain.position.set(S.x, 0.2, S.z); this.jatuhT = LEPAS + 1; } this.kain.visible = true; this.jatuhT += dt; const u = halus((this.jatuhT - LEPAS) / 0.5);
    this.kain.scale.set(1 + 0.25 * u, 1 - 0.86 * u, 1 + 0.25 * u); this.kain.position.y += (0.17 - this.kain.position.y) * u; if (!ada && this.d.jarakFarel(S) > 14 && !this.d.terlihat(S)) this.buangKain();
  }
  private t2 = 0;
  private buangKain() { for (const m of [this.sprei, this.kain]) if (m) bersihkan(m); this.sprei = this.kain = null; this.jatuhT = -1; }
  /** Kaleng uang di bawah bangku pangkalan. */
  private uang() { if (!this.kaleng) { if (this.d.jarakFarel(KALENG) > 45) return; this.kaleng = BENDA_UTANG.kaleng(); this.kaleng.scale.setScalar(1.25); this.kaleng.position.set(KALENG.x, walkHeight(KALENG.x, KALENG.z) + 0.035, KALENG.z); this.d.scene.add(this.kaleng); } if (this.d.langkah() !== 'pangkalan') this.diambil = false; this.kaleng.visible = !this.diambil; }
}
const KAIN = soft({ vertexColors: true, side: THREE.DoubleSide });
const garis = (g: THREE.BufferGeometry, warna: (x: number, y: number) => number) => { const p = g.attributes.position, a = new Float32Array(p.count * 3), c = new THREE.Color(); for (let i = 0; i < p.count; i++) c.set(warna(p.getX(i), p.getY(i))).toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); const m = new THREE.Mesh(g, KAIN); m.castShadow = m.receiveShadow = true; return m; };
/** Sisi atasnya di titik nol, sisi bawahnya kira-kira setinggi betis. */
const buatSprei = () => garis(new THREE.PlaneGeometry(2.1, 1.34, 14, 10).translate(0, -0.67, 0).toNonIndexed(), (_, y) => (y < -1.02 && y > -1.25 ? 0x7fb0d8 : 0xe9eef2));
/** Sprei yang jatuh menutupi orangnya: puncaknya di ubun-ubun, tepinya bergelombang. */
function buatSelubung() {
  const g = new THREE.LatheGeometry([[0.001, 0], [0.1, -0.012], [0.165, -0.08], [0.19, -0.2], [0.24, -0.34], [0.31, -0.42], [0.35, -0.65], [0.4, -0.95], [0.44, -1.12]].map(([x, y]) => new THREE.Vector2(x, y)), 28), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + Math.min(1, -y) * 0.12 * Math.sin(a * 7); p.setX(i, x * k * (y < -0.3 ? 1.12 : 1)); p.setZ(i, z * k); if (y < -0.9) p.setY(i, y + 0.07 * Math.sin(a * 4 + 1)); } g.computeVertexNormals();
  return garis(g, (_, y) => (y < -0.8 && y > -1 ? 0x7fb0d8 : 0xe9eef2));
}
