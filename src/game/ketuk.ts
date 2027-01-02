import type { Look } from '../actors/character';
import type { Player } from '../actors/player';
import { rupaPenghuni } from '../actors/rupaPenghuni';
import type { Hud } from '../ui/hud';
import { resolveCircle } from '../world/collision';
import { HOUSES, diTapak, type P2 } from '../world/layout';
import type { AjakMain } from './ajakMain';
import type { Npc } from './game';
import type { Buat } from './kegiatan/jenis';
import { ketukPintu } from './kegiatan/ketukPintu';
import { kenal, kenalan } from './kenalan';
import { ACARA, RUMAH_KOSONG, RUMAH_RANGGA, RUMAH_SENDIRI, TULISAN, dihukum, jamAjak, kataAjak, kataBantu, kataDiMana, kataFarel, kataKetuk, kataMau, kataTeman, pembuka, sedangDisuruh, sudahMalam, sudahTidur, teman, temanDi, tulisanKetuk, type Acara, type Keberadaan, type Teman } from './ketukAturan';
import { kataKhas } from './ketukLanjutAturan';
import type { Giliran, Sapaan } from './sapaan';
import type { GameState } from './state';
import { ambang, dalamPintu, sumbuPintu } from './tetanggaTempat';

// Mengetuk rumah siapa saja. Yang keluar memang penghuninya: pintunya terbuka, ia melangkah ke teras, mengobrol, lalu masuk lagi lewat pintu yang sama.
export interface DuniaKetuk {
  s: GameState; hud: Hud; player: Player; sapaan: Sapaan; ajak: AjakMain;
  /** Badan tetap orang ini, kalau ada, di dalam atau di luar rumah. */ badan(nama: string): Npc | undefined; /** Badannya memang sedang di dalam rumah, dan belum akan keluar sendiri. */ diDalam(nama: string): boolean;
  tambah(look: Look, di: P2, yaw: number, kunci: string): Npc; lepas(n: Npc): void; /** Pintunya sudah terbuka dan jalurnya kosong. */ siapPintu(i: number): boolean; pintu(i: number): void;
  main(k: Buat, usai: (hasil?: string) => void): void; /** Dialog berikutnya, sesudah tombol ini selesai. */ nanti(fn: () => void): void; /** Tidak ada tujuan misi yang sedang berjalan di dekat titik ini. */ sepi(q: P2, r: number): boolean;
  /** Tempat temannya sekarang, untuk jawaban orang rumahnya. */ dimana(t: Teman): Keberadaan; /** Adegan, layar gelap, atau Farel di dalam ruangan. */ terputus(): boolean; gelap(teks: string, fn: () => void): void; titik(q: P2 & { r: number; label(): string | null; use(): void }): void;
}
/** Yang dikatakan pemiliknya selain basa-basi: pekerjaan kecil dari balik pintu (ketukPintuan.ts). */
export interface Urusan { nama: string; kata: Giliran[]; lalu?: () => void; usai?: () => void }
/** Titik di depan pintu, menurut rumahnya: Farel mengetuk, lalu mundur; yang keluar berdiri di sisi yang tidak disapu daun pintu. */
const KETUK = [-0.12, 1.9] as const, MUNDUR = [[0.05, 3.05], [-0.2, 3.3], [0.35, 3.3], [0, 3.7]] as const, BERDIRI = [[-0.95, 2.45], [-0.85, 2.75], [-1.15, 2.7], [-0.8, 3.1], [-1.1, 3.4], [-0.75, 2.5], [-1.3, 3]] as const;
const SABAR = 14, PERGI = 8, LAJU = 1.1, jarak = (a: P2, b: P2) => Math.hypot(a.x - b.x, a.z - b.z);
type Tahap = 'jawab' | 'buka' | 'keluar' | 'bicara' | /** Menunggu jawaban Farel. */ 'tunggu' | 'masuk' | 'tutup';
interface Tamu { no: number; nama: string; n: Npc; /** Badannya hanya ada selama ketukan ini. */ sementara: boolean; tahap: Tahap; t: number; kata: Giliran[]; /** Sesudah bicara. */ lalu: (() => void) | null; /** Sesudah ia masuk lagi. */ usai: (() => void) | null; tegur: boolean }

export class Ketuk {
  private k: Tamu | null = null; private hari = 0; /** Ketukan hari ini di tiap rumah: yang dijawab, dan yang sunyi. */ private jawab = new Map<number, number>(); private sunyi = new Map<number, number>(); private jeda = 0; private tanya = false;
  /** Diisi ketukPintuan.ts. */ urusan: ((no: number, ada: (nama: string) => boolean) => Urusan | null) | null = null;
  constructor(private d: DuniaKetuk) {
    for (let no = 0; no < HOUSES.length; no++) if (no !== RUMAH_SENDIRI) { const q = this.letak(no, 0, 2.5); d.titik({ x: q.x, z: q.z, r: 1.5, label: () => (this.boleh(no) ? tulisanKetuk(d.s, no) : null), use: () => this.ketuk(no) }); }
  }
  private letak(no: number, u: number, v: number) { return diTapak(HOUSES[no], sumbuPintu(no) + u, v); }
  private lapang(no: number, q: readonly (readonly [number, number])[], r: number, jauhi?: P2) { const p = q.map(([u, v]) => this.letak(no, u, v)), bebas = p.filter((p) => !resolveCircle({ ...p }, r)); return bebas.find((p) => !jauhi || jarak(p, jauhi) > 0.9) ?? bebas[0] ?? p[0]; }
  /** Badannya sedang dipakai di sini: tidak ikut disapa biasa. */ punya(n: Npc) { return this.k?.n === n; }
  /** Orangnya sedang dipanggil ke pintu: jadwalnya sendiri menunggu. */ memakai(nama: string) { return this.k?.nama === nama; }
  get aktif() { return !!this.k; } /** Yang sedang keluar menemui Farel. */ get tamu(): P2 | null { return this.k?.n ?? null; }
  /** Tombol yang baru dipakai hal lain (menaruh galon di depan pintu) tidak ikut mengetuk. */ tahan(detik: number) { this.jeda = Math.max(this.jeda, detik); }
  private boleh(no: number) {
    const { d } = this, p = d.player; return !this.k && this.jeda <= 0 && !p.riding && !p.aksi && !p.kendali && !d.sapaan.aktif && !d.ajak.aktif && d.sepi(this.letak(no, 0, 2.5), no === RUMAH_RANGGA ? 14 : 5);
  }
  private kali(m: Map<number, number>, no: number) { if (this.d.s.day !== this.hari) { this.hari = this.d.s.day; this.jawab.clear(); this.sunyi.clear(); } const n = (m.get(no) ?? 0) + 1; m.set(no, n); return n; }

  private ketuk(no: number) {
    const { d } = this, { s } = d;
    d.main(ketukPintu({ dekat: this.letak(no, ...KETUK), mundur: this.lapang(no, MUNDUR, 0.26), yaw: HOUSES[no].rot + Math.PI, kata: no === RUMAH_KOSONG ? null : kataFarel(s, 'permisi') }), (h) => { this.jeda = 1; if (h) this.dijawab(no); });
  }
  private dijawab(no: number) {
    const { d } = this, { s } = d, [o] = no === RUMAH_KOSONG ? [] : pembuka(s, no, (n) => d.diDalam(n));
    if (!o) { const n = this.kali(this.sunyi, no); if (n % 3 === 0) d.nanti(() => d.hud.gumam('Farel', kataFarel(s, no === RUMAH_KOSONG ? 'rumahKosong' : 'kosong'), 3.5)); this.jeda = 1.6; return; }
    if (sudahTidur(s.hour)) { this.kali(this.jawab, no); this.jeda = 4.5; return d.nanti(() => d.hud.gumam('Dari dalam', kataKetuk(s, o.nama, 'tidur'), 4)); }
    const t = temanDi(s, no), ke = this.kali(this.jawab, no), nama = o.nama, farel = (teks: string): Giliran => ({ siapa: 'Farel', teks, klip: 'garuk', mood: 'senang' });
    if (sudahMalam(s.hour)) return this.panggil(no, nama, [{ siapa: nama, teks: kataKetuk(s, nama, 'malam'), klip: 'geleng', mood: 'biasa' }, { siapa: 'Farel', teks: kataFarel(s, 'pamit'), klip: 'angguk' }]);
    const urusan = this.urusan?.(no, (n) => d.diDalam(n)); if (urusan) return this.panggil(no, urusan.nama, urusan.kata, urusan.lalu ?? null, urusan.usai ?? null);
    // orang tuanya yang keluar: temannya dipanggilkan, atau diberi tahu di mana
    const ortu = t && teman(nama) ? pembuka(s, no, (n) => n !== t && d.diDalam(n)).find((q) => kataDiMana(s, q.nama, t, 'ada')) : null, hukum = t === 'Dafa' && nama === 'Dafa' && dihukum(s) && !!ortu;
    if (ortu && (hukum || ke % 3 === 1 && s.day % 2 === 0)) return this.panggil(no, ortu.nama, [{ siapa: ortu.nama, teks: kataDiMana(s, ortu.nama, t!, hukum ? 'hukum' : 'ada')!, klip: hukum ? 'geleng' : 'tunjukBelakang', mood: hukum ? 'kesal' : 'senang' }], null, hukum ? null : () => this.temani(no, t!));
    if (t && nama === t) return this.temani(no, t, ke);
    const kata: Giliran[] = ke % 3 === 0 ? [{ siapa: nama, teks: kataKetuk(s, nama, 'ketiga'), klip: 'tertawa', mood: 'senang' }] : ke % 3 === 2 ? [{ siapa: nama, teks: kataKetuk(s, nama, 'lagi'), klip: 'pinggang', mood: 'senang' }] : [{ siapa: nama, teks: kataKetuk(s, nama, kenal(s, nama) ? 'buka' : 'baru'), klip: 'angguk', mood: 'senang' }];
    const cari = t ? kataDiMana(s, nama, t, d.dimana(t)) : null; if (cari) kata.splice(ke % 3 === 1 ? 0 : 1, ke % 3 === 1 ? 1 : 0, { siapa: nama, teks: cari, klip: 'tunjuk', mood: 'senang' });
    else if (ke % 3 === 1) kata.push(farel(kataFarel(s, 'mampir')), { siapa: nama, teks: kataKhas(s, nama) ?? kataKetuk(s, nama, s.hour >= 17.4 ? 'sore' : 'obrol'), klip: 'bicaraA', mood: 'senang' });
    if (ke % 3 === 1) kata.push({ siapa: 'Farel', teks: kataFarel(s, 'dah'), klip: 'lambai', mood: 'senang' }); this.panggil(no, nama, kata);
  }
  /** Temannya sendiri yang keluar, lalu diajak main. */
  private temani(no: number, t: Teman, ke = 1) {
    if (!this.d.diDalam(t)) return;
    const { d } = this, { s } = d, buka: Giliran = { siapa: t, teks: kataKetuk(s, t, ke % 3 === 0 ? 'ketiga' : ke % 3 === 2 ? 'lagi' : 'buka'), klip: ke % 3 === 0 ? 'tertawa' : 'lambai', mood: 'senang' };
    this.panggil(no, t, [buka], () => (jamAjak(s.hour) && d.ajak.bisa(t) ? d.nanti(() => this.tawari(t)) : this.bicara([{ siapa: t, teks: kataTeman(s, t, 'obrol'), klip: 'bicaraA', mood: 'senang' }, { siapa: 'Farel', teks: kataFarel(s, 'dah'), klip: 'lambai', mood: 'senang' }])));
  }
  private tawari(t: Teman) {
    const { d } = this, { s, hud } = d, pilih = (fn: () => void) => () => d.nanti(() => { this.tanya = false; fn(); }); if (!this.k) return; this.tanya = true;
    hud.ask('', `${t} nunggu kamu ngomong.`, [...ACARA[t].filter((a) => d.ajak.boleh(a)).map((a) => ({ text: TULISAN[a], run: pilih(() => this.mengajak(t, a)) })), { text: 'Ngobrol aja', run: pilih(() => this.bicara([{ siapa: t, teks: kataTeman(s, t, 'obrol'), klip: 'bicaraA', mood: 'senang' }, { siapa: 'Farel', teks: kataFarel(s, 'dah'), klip: 'lambai', mood: 'senang' }])) }]);
  }
  private mengajak(t: Teman, a: Acara) {
    const { d } = this, { s } = d, ajak: Giliran = { siapa: 'Farel', teks: kataAjak(a), klip: 'tunjukBelakang', mood: 'senang' }, berangkat = () => this.berangkat(t, a);
    if (!sedangDisuruh(s, t)) return this.bicara([ajak, { siapa: t, teks: kataMau(t, a), klip: 'angguk', mood: 'senang' }], berangkat);
    this.bicara([ajak, { siapa: t, teks: kataTeman(s, t, 'tolak'), klip: 'angkatBahu', mood: 'sedih' }], t !== 'Nabila' ? null : () => d.nanti(() => { if (!this.k) return; this.tanya = true; const pilih = (fn: () => void) => () => d.nanti(() => { this.tanya = false; fn(); });
      d.hud.ask('', 'Halamannya masih setengah disapu.', [{ text: 'Bantu nyapu', run: pilih(() => this.bicara([{ siapa: 'Farel', teks: kataBantu.farel, klip: 'angguk', mood: 'senang' }], () => this.bantu(a))) }, { text: 'Nanti aja', run: pilih(() => this.bicara([{ siapa: 'Farel', teks: kataBantu.nanti, klip: 'lambai', mood: 'senang' }])) }]); }));
  }
  /** 1 = layarnya sedang gelap, 2 = menunggu layarnya terang lagi. */ private menyapu = 0; private sesudahSapu: (() => void) | null = null;
  private bantu(a: Acara) { const { d } = this, { s } = d; this.menyapu = 1; this.sesudahSapu = () => this.bicara([{ siapa: 'Nabila', teks: kataBantu.nabila, klip: 'pinggang', mood: 'senang' }], () => this.berangkat('Nabila', a)); d.gelap('Nyapu bareng Nabila...', () => { s.hour += 0.3; s.hariIni.push('bantuNabila'); this.menyapu = 2; }); }
  /** Badannya diserahkan ke ajakMain.ts, yang membawanya berjalan. */
  private berangkat(t: Teman, a: Acara) { const k = this.k; if (!k) return; this.k = null; this.d.ajak.mulai(t, a, k.no); }

  // ---------- keluar masuk pintu ----------
  panggil(no: number, nama: string, kata: Giliran[], lalu: (() => void) | null = null, usai: (() => void) | null = null) {
    const { d } = this, ada = d.badan(nama), q = dalamPintu(no), n = ada ?? d.tambah(rupaPenghuni(nama), q, HOUSES[no].rot, nama);
    if (!ada) { n.pergi = true; n.c.root.visible = false; } n.dipegang = true; n.ke = undefined; this.k = { no, nama, n, sementara: !ada, tahap: 'jawab', t: 0, kata, lalu, usai, tegur: false };
    d.nanti(() => d.hud.gumam('Dari dalam', kataKetuk(d.s, nama, 'dalam'), 2.6));
  }
  /** Bertanya selagi orangnya menunggu di teras. */
  tanyai(teks: string, opsi: [string, () => void][]) { const { d } = this; d.nanti(() => { if (!this.k) return; this.tanya = true; d.hud.ask('', teks, opsi.map(([text, fn]) => ({ text, run: () => d.nanti(() => { this.tanya = false; fn(); }) }))); }); }
  /** Orangnya menunggu Farel selesai mengerjakan sesuatu di terasnya. */ tunggu(ya: boolean) { this.tanya = ya; if (this.k) this.k.t = 0; }
  bicara(kata: Giliran[], lalu: (() => void) | null = null) { const k = this.k; if (!k) return; k.kata = kata; k.lalu = lalu; k.tahap = 'bicara'; k.t = 0; this.d.sapaan.mulai({ [k.nama]: k.n }, kata, false); }
  private pulang() { const k = this.k!; k.tahap = 'masuk'; k.t = 0; k.lalu = null; const q = ambang(k.no); k.n.ke = { x: q.x, z: q.z }; k.n.laju = LAJU; }
  private lepas(k: Tamu) { const { n } = k; n.dipegang = false; n.ke = n.laju = undefined; if (k.sementara) this.d.lepas(n); }
  /** Adegan atau layar gelap datang di tengahnya: semuanya dibereskan di balik layar. */
  batal() { const k = this.k; if (!k) return; this.k = null; this.tanya = false; this.menyapu = 0; if (this.d.sapaan.punya(k.n)) this.d.sapaan.tutup(); k.n.pergi = true; k.n.luar = false; k.n.bukaan = undefined; k.n.c.root.visible = false; this.lepas(k); }

  /** Sebelum warga digerakkan. */
  update(dt: number) {
    if (this.jeda > 0) this.jeda -= dt; const k = this.k, { d } = this; if (!k) return; if (d.terputus() && !this.menyapu) return this.batal(); if (this.menyapu === 2 && !d.terputus()) { this.menyapu = 0; this.sesudahSapu?.(); } if (this.tanya || this.menyapu) return;
    const { n } = k, jauh = jarak(d.player.pos, this.letak(k.no, 0, 2.5)) > PERGI; k.t += dt;
    switch (k.tahap) {
      case 'jawab': if (k.t > 1.5) { k.tahap = 'buka'; k.t = 0; } return;
      case 'buka': {
        if (jauh || k.t > SABAR) { this.k = null; this.jeda = 2; return this.lepas(k); } if (k.t > 3.5 && !k.tegur) { k.tegur = true; d.hud.gumam('Dari dalam', kataKetuk(d.s, k.nama, 'geser'), 3); }
        if (!d.siapPintu(k.no) || k.t < 0.5) return; const a = ambang(k.no), ke = this.lapang(k.no, BERDIRI, 0.26, d.player.pos); Object.assign(n, { x: a.x, z: a.z, yaw: HOUSES[k.no].rot, pergi: false, geser: undefined, duduk: undefined, bicara: undefined, pose: 'diam', ke, laju: LAJU }); n.c.root.rotation.set(0, n.yaw, 0); k.tahap = 'keluar'; k.t = 0; return;
      }
      case 'keluar': d.pintu(k.no); if ((n.ke || n.bukaan) && k.t < 7) return; n.ke = n.laju = undefined; if (jauh) return this.pulang(); return this.bicara(k.kata, k.lalu);
      case 'bicara': if (d.sapaan.punya(n)) return; kenalan(d.s, k.nama); { const { lalu } = k; if (jauh || !lalu) return this.pulang(); k.lalu = null; k.tahap = 'tunggu'; k.t = 0; return lalu(); }
      case 'tunggu': if (jauh || k.t > 6) this.pulang(); return;
      case 'masuk': { const a = ambang(k.no); if (jarak(n, a) > 0.25 && k.t < 20) { n.ke ??= { x: a.x, z: a.z }; n.laju = LAJU; return; } n.ke = undefined; n.pergi = true; k.tahap = 'tutup'; k.t = 0; return; }
      case 'tutup': if (n.luar || n.bukaan || k.t < 0.1) return; this.k = null; this.jeda = 1; this.lepas(k); if (k.usai) { const { usai } = k; usai(); }
    }
  }
}
