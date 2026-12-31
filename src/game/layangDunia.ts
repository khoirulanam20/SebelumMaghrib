import * as THREE from 'three';
import { sfx } from '../core/audio';
import type { Hud } from '../ui/hud';
import type { LayarDunia } from '../ui/layarChiki';
import { LayarRakit } from '../ui/layarRakit';
import type { Player } from '../actors/player';
import { pointBlocked } from '../world/collision';
import { BUDI, FIELD, diTapak, paddyCell, walkHeight, type P2 } from '../world/layout';
import { terpotong, tepi } from './rute';
import type { Npc } from './game';
import { BATANG, KebunBambu } from './kebunBambu';
import type { Buat } from './kegiatan/jenis';
import { PenandaAngin, TITIK_LAWAN, TITIK_LAYANG, terbang } from './kegiatan/layang';
import { tebangBambu } from './kegiatan/tebang';
import { CIRI, CUKUP, LAWAN, angin, catatAdu, halanganTebang, kataAngin, kurangBahan, lepas, pungut, sebutan, sudahAdu, umurBatang, type Layangan } from './layangAturan';
import { LayangJatuh } from './layangJatuh';
import type { Peristiwa } from './senang';
import { BARANG } from './warungAturan';
import { rupiah, type GameState } from './state';

// Layang-layang di dunia: kebun bambu, teras tempat merakit, dan tepi sawah tempat menerbangkannya.

export interface TitikMain { readonly x: number; readonly z: number; r: number; label: () => string | null; use: () => void }
export interface TuanLayang {
  s: GameState; hud: Hud; scene: THREE.Scene; player: Player; orang(n: string): Npc | undefined; leluasa(t: 'Rizky' | 'Nabila' | 'Dafa'): boolean; /** Tokohnya mau diajak bicara untuk misi, atau harus pindah tempat. */ dicari(t: 'Rizky'): boolean;
  /** Titik ini mungkin sedang tampak di layar. */ terlihat(p: P2): boolean; /** Tidak ada misi yang memakai tempat ini. */ sepi(p: P2, r: number): boolean; /** Bola sedang dipakai di dekat titik ini. */ bola: P2; titik(q: TitikMain): void;
  layar(buat: () => LayarDunia): void; main(k: Buat, usai: (hasil?: string) => void): void; nanti(fn: () => void): void; senangkan(p: Peristiwa): void; periksa(): void;
}
/** Di depan bangku teras Mbah. */
const MEJA = diTapak(BUDI, -0.7, 2.3);
export class LayangDunia {
  private kebun: KebunBambu; private tiang: PenandaAngin; private ditebang = -1; /** Rizky yang sedang ikut ke kebun bambu. */ private guru: Npc | null = null; private jatuh: LayangJatuh | null = null; /** Pemilik asalnya: null = punya Farel sendiri. */ private punya: string | null = null; private hari = 0;
  constructor(private d: TuanLayang) {
    this.kebun = new KebunBambu(d.scene); this.tiang = new PenandaAngin(d.scene); const { s } = d;
    BATANG.forEach((q, i) => d.titik({ x: q.x, z: q.z, r: 1.7, label: () => (umurBatang(s, i) && !d.player.riding && d.sepi(q, 14) ? 'Lihat bambunya' : null), use: () => this.lihat(i) }));
    d.titik({ ...MEJA, r: 1.15, label: () => (s.bambu && !d.player.riding && d.sepi(MEJA, 4) ? 'Buat layangan' : null), use: () => this.rakit() });
    d.titik({ ...TITIK_LAYANG, r: 2.6, label: () => (s.layangan.length && !this.jatuh && !this.tiba && !d.player.riding && d.sepi(TITIK_LAYANG, 24) ? 'Main layangan' : null), use: () => this.mainLayang() }); const ini = this;
    d.titik({ get x() { return ini.jatuh?.ke.x ?? 1e4; }, get z() { return ini.jatuh?.ke.z ?? 1e4; }, r: 1.8, label: () => (this.jatuh?.mendarat ? 'Ambil layangannya' : null), use: () => this.ambil() });
  }
  /** `sibuk` = ada kegiatan atau adegan yang berjalan: perebutannya selesai, dan layangan Farel sendiri tidak hilang karenanya. */
  update(dt: number, bebas: boolean, sibuk: boolean) {
    const { s, player: p } = this.d; this.kebun.update(s, p.pos, this.ditebang); this.tiang.update(dt, p.pos, angin(s.day, s.hour)); const g = this.guru;
    if (g && this.ditebang < 0 && (this.d.dicari('Rizky') || Math.hypot(g.x - p.pos.x, g.z - p.pos.z) > 16)) this.lepasGuru();
    const q0 = this.sampai; if (q0 && !g) this.sampai = null; else if (q0 && g && bebas && ((q0.t += dt) > 5 || !g.ke)) { this.sampai = null; g.ke = undefined; g.laju = undefined; g.yaw = Math.atan2(p.pos.x - g.x, p.pos.z - g.z); q0.fn(); }
    const l = this.tiba; if (l && (sibuk || Math.hypot(TITIK_LAYANG.x - p.pos.x, TITIK_LAYANG.z - p.pos.z) > 16)) this.lepasLawan(); else if (l?.fn && bebas && ((l.t += dt) > 14 || !l.n.ke)) { const { fn } = l; l.fn = null; l.n.ke = undefined; l.n.yaw = Math.atan2(p.pos.x - l.n.x, p.pos.z - l.n.z); fn(); }
    const j = this.jatuh; if (!j) return; if (sibuk) { if (this.punya === null) pungut(s, j.l); return this.beresJatuh(); } if (s.day !== this.hari) return this.beresJatuh(); if (!bebas) return; const q = j.update(dt); if (!q) return; const siapa = this.punya ?? this.lawanKini; this.beresJatuh(); this.d.hud.toast(q === 'hilang' ? 'Layangannya sudah dibawa orang' : `Keduluan ${siapa}!`, 3);
  }
  /** Rizky masih berjalan mendekat; bicaranya menunggu ia sampai. */
  private sampai: { t: number; fn: () => void } | null = null;
  /** Lawan yang sedang berjalan mendekat atau sudah di samping Farel. `fn` = ajakannya, sesudah ia sampai. */
  private tiba: { n: Npc; k: string; t: number; fn: (() => void) | null } | null = null;
  private lepasLawan() { const q = this.tiba; if (!q) return; this.tiba = null; Object.assign(q.n, { dipegang: false, patuh: false, ke: undefined, laju: 1.6 }); }
  /** Menyusul dari lapangan: muncul di luar pandangan, lalu berjalan sampai ke samping Farel. */
  private datangkan(k: string, fn: () => void) {
    const n = this.d.orang(k)!, ke = { ...TITIK_LAWAN }, f = this.d.player.pos, lega = (q: P2) => { const x = q.x - ke.x, z = q.z - ke.z, u = Math.max(0, Math.min(1, ((f.x - ke.x) * x + (f.z - ke.z) * z) / (x * x + z * z))); return Math.hypot(ke.x + x * u - f.x, ke.z + z * u - f.z) > 1.1; }; let di: P2 | null = null;
    for (let i = 0; i < 96 && !di; i++) { const r = 18 - (i >> 4) * 1.4, a = (i % 16) * (Math.PI / 8), q = { x: ke.x + Math.sin(a) * r, z: ke.z + Math.cos(a) * r }; if (lega(q) && !this.d.terlihat(q) && !tepi(q) && !paddyCell(q.x, q.z) && !pointBlocked(q.x, walkHeight(q.x, q.z) + 0.6, q.z, 0.4) && !terpotong(q, ke)) di = q; }
    const taruh = (q: P2) => { n.c.dudukan = null; Object.assign(n, { x: q.x, z: q.z, yaw: Math.atan2(ke.x - q.x, ke.z - q.z), pergi: false, duduk: undefined, tempel: undefined, ke, laju: 2.6, path: undefined, patuh: true, dipegang: true }); this.tiba = { n, k, t: 0, fn }; }, teks = `${LAWAN[k].sebut} datang bawa layangannya`;
    if (di) { taruh(di); this.d.hud.toast(teks, 3); } else this.d.hud.fade(teks, () => taruh(ke), 0.6);
  }
  private lepasGuru() { const g = this.guru; if (!g) return; this.guru = null; g.c.usaiEkspresi(); Object.assign(g, { dipegang: false, patuh: false, ke: undefined }); }
  // ---------- bambu ----------
  private lihat(i: number) {
    const { s, hud } = this.d, u = umurBatang(s, i); if (!u) return; const h = halanganTebang(s); if (h) return hud.toast(h, 3);
    if (!s.layangTahu && this.d.leluasa('Rizky')) return this.ajari(i);
    hud.ask('', CIRI[u], [{ text: 'Panggil Pak Supri, tebang yang ini', run: () => this.d.nanti(() => this.tebang(i)) }, { text: 'Cari yang lain', run: () => {} }]);
  }
  /** Pertama kali: Rizky menyusul dan mengajari memilih. */
  private ajari(i: number) {
    const { s, hud } = this.d; hud.fade('Rizky menyusul ke kebun bambu', () => {
      const n = this.d.orang('Rizky')!, { aman } = BATANG[i], p = this.d.player.pos, l = Math.hypot(aman.x - p.x, aman.z - p.z) || 1, ax = (aman.x - p.x) / l, az = (aman.z - p.z) / l, ke = { x: p.x - az * 1.2, z: p.z + ax * 1.2 }, x = ke.x + ax * 7, z = ke.z + az * 7; n.c.dudukan = null; Object.assign(n, { x, z, yaw: Math.atan2(p.x - x, p.z - z), pergi: false, duduk: undefined, tempel: undefined, ke, laju: 2.6, path: undefined, dipegang: true, patuh: true }); n.c.root.rotation.y = n.yaw; this.guru = n; s.layangTahu = true;
      this.sampai = { t: 0, fn: () => hud.say([['Rizky', 'Bapakku yang nebang. Kita tinggal pilih batangnya.'], ['Rizky', 'Yang masih ada pelepahnya jangan. Masih muda, gampang patah.'], ['Rizky', 'Yang kuning kusam juga jangan. Kuat sih, tapi berat.'], ['Rizky', 'Cari yang hijau tua dan bersih. Itu yang pas.']], () => this.d.nanti(() => this.lihat(i))) };
    }, 0.7);
  }
  private tebang(i: number) {
    const { s, hud } = this.d; if (halanganTebang(s) || !umurBatang(s, i) || !this.d.sepi(BATANG[i], 14)) return; const guru = this.guru;
    hud.fade('Pak Supri datang bawa arit', () => { this.ditebang = i; this.d.main(tebangBambu(i, guru, (ya) => (this.ditebang = ya ? i : -1)), () => { this.lepasGuru(); this.d.periksa(); hud.toast('Bambunya diikat di tas. Raut di teras Mbah.', 4); }); }, 0.7);
  }
  // ---------- merakit ----------
  private rakit() { const { s, hud } = this.d, k = kurangBahan(s); if (k) return hud.toast(k, 3.5); this.d.layar(() => new LayarRakit(s, (l) => { if (!l) return; this.d.senangkan('mainBareng'); this.d.periksa(); hud.toast('Layangannya masuk tas. Main di tepi sawah dekat Dusun Kidul kalau ada angin.', 4); })); }
  // ---------- menerbangkan ----------
  private lawanKini = '';
  /** Anak yang sedang berdiri di lapangan, bebas, dan tidak sedang main bola. */
  private calon(): string | null {
    const { s, bola } = this.d; return Object.keys(LAWAN).find((k) => { const n = this.d.orang(k); return !!n && !sudahAdu(s, k) && !n.pergi && !n.patuh && !n.dipegang && !n.jalan && !n.tempel && Math.abs(n.x - FIELD.x) < FIELD.hw + 3 && Math.abs(n.z - FIELD.z) < FIELD.hd + 3 && Math.hypot(n.x - bola.x, n.z - bola.z) > 3 && (k === 'Kiper kecil' || this.d.leluasa(k as 'Rizky')); }) ?? null;
  }
  private mainLayang() {
    const { s, hud } = this.d, a = angin(s.day, s.hour); if (a < CUKUP) return hud.toast(`${kataAngin(a)} ${s.hour < 12 ? 'Coba agak siang.' : 'Besok lagi.'}`, 3.5); if (!s.gelasan) return hud.toast(`Benang gelasannya habis. Di warung ${rupiah(BARANG.gelasan.harga)}.`, 3.5);
    const lanjut = (l: Layangan) => { const k = this.calon(); if (!k) return this.terbangkan(l, null); const { sebut } = LAWAN[k]; this.datangkan(k, () => hud.ask(sebut, 'Adu, yuk! Yang putus boleh diambil siapa aja.', [{ text: `Adu sama ${sebut}`, run: () => this.d.nanti(() => this.terbangkan(l, k)) }, { text: 'Main sendiri dulu', run: () => { this.lepasLawan(); this.d.nanti(() => this.terbangkan(l, null)); } }])); };
    if (s.layangan.length === 1) return lanjut(s.layangan[0]); hud.ask('', 'Mau nerbangin yang mana?', s.layangan.map((l, i) => ({ text: `Nomor ${i + 1}, yang ${sebutan(l).toLowerCase()}${l.beli ? ' dari warung' : ''}`, run: () => lanjut(l) })));
  }
  private terbangkan(l: Layangan, k: string | null) {
    const { s, hud, player } = this.d, n = k ? this.d.orang(k)! : null, data = k ? LAWAN[k] : null, akhir = new THREE.Vector3(); if (!s.layangan.includes(l) || !s.gelasan || (k && this.tiba?.k !== k)) return;
    hud.fade('Ngulur benang dulu', () => { this.tiba = null; this.d.main(terbang(l, n && data ? { nama: k!, o: n, data } : null, akhir), (h) => {
      if (data && h !== 'turun') catatAdu(s, k!); this.lawanKini = data?.sebut ?? ''; this.d.senangkan(h === 'menang' ? 'menang' : h === 'kalah' ? 'kalah' : 'mainBareng'); 
      if (h === 'kalah' || h === 'putus' || h === 'menang') { const milikku = h !== 'menang'; if (milikku) lepas(s, l); this.beresJatuh(); this.hari = s.day; this.punya = milikku ? null : data!.sebut; this.jatuh = new LayangJatuh(this.d.scene, milikku ? l : { ...data!.l }, player.pos, akhir, n); hud.toast(milikku ? 'Kejar layanganmu!' : 'Kejar! Siapa cepat dia dapat', 3); }
      else if (n) Object.assign(n, { laju: 1.6, ke: undefined }); this.d.periksa();
    }); }, 0.6);
  }
  private beresJatuh() { this.jatuh?.buang(); this.jatuh = null; }
  private ambil() { const { s, hud } = this.d, j = this.jatuh; if (!j?.mendarat) return; const punya = this.punya; if (!pungut(s, j.l)) return hud.toast('Layanganmu sudah tiga. Nggak kebawa lagi.', 3); this.beresJatuh(); sfx.coin(); if (punya) this.d.senangkan('menang'); this.d.periksa(); hud.toast(punya ? `Layangan ${punya} jadi punyamu` : 'Dapat! Layanganmu balik lagi', 3); }
}
