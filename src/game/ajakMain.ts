import type * as THREE from 'three';
import type { Player } from '../actors/player';
import type { Hud } from '../ui/hud';
import { bendaHalus } from '../world/bendaHalus';
import { resolveCircle } from '../world/collision';
import { TUNGKU } from '../world/hiasRumahTeman';
import { HOUSES, diTapak, walkHeight, type P2 } from '../world/layout';
import { JANJI } from './janji';
import type { Npc } from './game';
import { cariKaleng, masakMasakan } from './kegiatan/ajakKecil';
import type { Buat } from './kegiatan/jenis';
import { kenal } from './kenalan';
import { TEMAN, jamDiRumah, kataJalan, kataTeman, ranggaDikenal, type Acara, type Teman } from './ketukAturan';
import type { Panduan, Pemandu } from './pemandu';
import type { Sapaan } from './sapaan';
import type { GameState } from './state';
import { sekaliSehari } from './timbangan';
import { depan } from './tetanggaTempat';
import { BUBAR_BOLA, LETAK, hadap, type Tempat } from './tokoh';

// Teman yang diajak dari rumahnya: berjalan bersama Farel sambil mengobrol, lalu tinggal di tempat mainnya sampai bosan. Permainannya dimulai dari tombol yang sudah ada di sana.
export interface DuniaAjak {
  s: GameState; scene: THREE.Scene; hud: Hud; player: Player; sapaan: Sapaan; orang(t: Teman): Npc; pandu(isi: Panduan, n: Npc): Pemandu; /** Langkah misi yang sedang berjalan memakai orang ini. */ terpakai(t: Teman): boolean; /** Ada misi cerita yang sedang berjalan. */ cerita(): boolean;
  main(k: Buat, usai: (hasil?: string) => void): void; /** Ada kegiatan, adegan, atau layar gelap. */ sibuk(): boolean; terputus(): boolean; terlihat(q: P2): boolean; senang(): void; titik(q: { x: number; z: number; r: number; label(): string | null; use(): void }): void;
}
/** Dekat pinggir lapangan, tempat orang membuang kaleng. */
const KALENG_DI: Tempat = { ...LETAK.nonton.Rizky, yaw: 0 }, MASAK_DI: Tempat = hadap(TUNGKU.nabila, TUNGKU.di);
const TEMPAT = (t: Teman, a: Acara): Tempat => (a === 'mancing' ? LETAK.mancing : a === 'bola' ? LETAK.mainBola[t] : a === 'kelereng' ? LETAK.benteng[t === 'Nabila' ? 'Nabila' : 'Rizky'] : a === 'markas' ? LETAK.markas.Rangga : a === 'masak' ? MASAK_DI : KALENG_DI);
/** Ia menunggu paling lama sekian jam di tempat mainnya. Farel sejauh ini (m) selama sekian detik berarti tidak jadi. */
const LAMA = 2.5, JAUH = 38, SABAR = 14, jarak = (a: P2, b: P2) => Math.hypot(a.x - b.x, a.z - b.z);

export class AjakMain {
  private k: { t: Teman; a: Acara; n: Npc; pandu: Pemandu | null; /** Sisa langkahnya ke halaman sendiri, terlalu dekat untuk dipandu. */ langkah: P2[]; jauh: number; diam: number; tunggu: number; /** Permainan kecilnya sedang berjalan. */ main?: boolean } | null = null; private cekT = 0; private cerita = false; private kaleng: THREE.Object3D[] = [];
  constructor(private d: DuniaAjak) {
    const aku = this, n = () => this.k?.n ?? d.player.pos; d.titik({ get x() { return n().x; }, get z() { return n().z; }, r: 2.2, label: () => (aku.k?.pandu && aku.k.diam > 1.4 && !d.sapaan.aktif ? 'Nggak jadi main' : null), use: () => this.urung() });
  }
  get aktif() { return !!this.k; }
  punya(n: Npc) { return this.k?.n === n; }
  bisa(t: Teman) { return !this.k && !this.d.terpakai(t); }
  /** Permainannya memang bisa dimainkan sekarang. */
  boleh(a: Acara) { const { s } = this.d; return a === 'mancing' || a === 'kelereng' ? 'temanPertama' in s.tamat : a === 'bola' || a === 'kaleng' ? 'anakKota' in s.tamat : a === 'markas' ? 'markas' in s.tamat : true; }
  /** Badannya sudah di teras dan dipegang; dari sini ia berjalan ke tempat mainnya. */
  mulai(t: Teman, a: Acara, no: number) {
    const { d } = this, { s } = d, n = d.orang(t), di = TEMPAT(t, a), ke = a === 'mancing' ? LETAK.dermaga : di; n.dipegang = true; n.ke = n.laju = undefined; JANJI.set(t, { hari: s.day, dari: s.hour - 0.01, sampai: Math.min(s.hour + LAMA, BUBAR_BOLA), di });
    if (a === 'kaleng') this.sebar(); if (a === 'markas') sekaliSehari(s, 'pamitMarkas', 0); /* ia tidak pamit ke markas kalau berangkatnya bersama */ const q = depan(no);
    if (a === 'masak') { this.k = { t, a, n, jauh: 0, diam: 0, tunggu: 0, pandu: null, langkah: [diTapak(HOUSES[no], -0.55, 3.6), di] }; return; }
    this.k = { t, a, n, jauh: 0, diam: 0, tunggu: 0, langkah: [], pandu: d.pandu({ siapa: t, dari: { x: n.x, z: n.z }, ke, singgah: [{ di: q, yaw: HOUSES[no].rot, lama: 0 }], kata: kataJalan(s, t) }, n) };
  }
  /** Kaleng ditaruh waktu tempatnya belum terlihat. */
  private sebar() {
    this.bersih(); const c = KALENG_DI, { d } = this;
    for (let i = 0; i < 3; i++) { let q = c as P2; for (let k = 0; k < 24; k++) { const a = i * 2.1 + k * 0.37 + this.d.s.day, r = 6 + ((i * 3 + k) % 5), u = { x: c.x + Math.sin(a) * r, z: c.z + Math.cos(a) * r }; if (!resolveCircle({ ...u }, 0.45) && Math.abs(walkHeight(u.x, u.z) - walkHeight(c.x, c.z)) < 0.25) { q = u; break; } } const m = bendaHalus('kaleng_umpan'); m.scale.setScalar(1.5); m.position.set(q.x, walkHeight(q.x, q.z) + 0.01, q.z); m.rotation.y = i * 2; d.scene.add(m); this.kaleng.push(m); }
  }
  private bersih() { for (const m of this.kaleng) { m.removeFromParent(); (m as THREE.Mesh).geometry.dispose(); } this.kaleng = []; }
  private lepas() { const k = this.k; if (!k) return; this.k = null; k.pandu?.tutup(); k.n.dipegang = false; k.n.ke = k.n.laju = undefined; }
  /** Farel berubah pikiran: temannya kembali ke kebiasaannya sendiri, berjalan kaki. */
  private urung() { const k = this.k; if (!k) return; this.lepas(); JANJI.delete(k.t); this.d.sapaan.mulai({ [k.t]: k.n }, [{ siapa: k.t, teks: kataTeman(this.d.s, k.t, 'batal'), klip: 'angkatBahu', mood: 'biasa' }], false); }
  /** Memuat simpanan, bangun tidur, atau adegan: semua janjinya lupa. */
  batal() { this.lepas(); JANJI.clear(); this.bersih(); this.cekT = 0; }

  /** Siang hari temannya sesekali ada di rumah, asal tidak sedang dipakai cerita. */
  private aturRumah() {
    const { d } = this, { s } = d, cerita = d.cerita(); // selama ada misi cerita semuanya tetap di tempat biasanya
    for (const t of TEMAN) {
      const j = JANJI.get(t); if (j && ((cerita && !j.di) || d.terpakai(t) || j.hari !== s.day || s.hour >= j.sampai)) JANJI.delete(t); else if (j) continue; if (cerita || this.k?.t === t || d.terpakai(t) || !kenal(s, t) || (t === 'Rangga' && !ranggaDikenal(s))) continue;
      const q = jamDiRumah(s.day, t); if (q && s.hour >= q[0] && s.hour < q[1] - 0.2 && !s.hariIni.includes(`diajak${t}`)) JANJI.set(t, { hari: s.day, dari: q[0], sampai: q[1], di: null });
    }
  }
  update(dt: number, bebas: boolean) {
    const { d } = this; if ((this.cekT -= dt) <= 0 && !d.sibuk()) { this.cekT = 1; this.aturRumah(); if (this.kaleng.length && this.k?.a !== 'kaleng' && !this.kaleng.some((m) => d.terlihat(m.position as unknown as P2))) this.bersih(); }
    const k = this.k; if (!k) return; const { s, player: p } = d; if (k.main && d.sibuk()) return; if ((k.tunggu += dt) > 1) { k.tunggu = 0; this.cerita = d.terpakai(k.t); } if (k.main || d.terputus() || this.cerita || !JANJI.has(k.t) || s.hour >= JANJI.get(k.t)!.sampai) { this.lepas(); JANJI.delete(k.t); this.cerita = false; return; }
    const l = jarak(k.n, p.pos); k.diam = p.speed < 0.25 && l < 2.2 ? k.diam + dt : 0; k.jauh = l > JAUH ? k.jauh + dt : 0; if (k.jauh > SABAR) { this.lepas(); JANJI.delete(k.t); return d.hud.toast(`${k.t} nggak jadi ikut. Kamu kejauhan.`, 3); }
    if (k.pandu) { k.pandu.update(dt, bebas && !d.sapaan.aktif); if (!k.pandu.sampai || l > 9) return; k.pandu.tutup(); k.pandu = null; if (!s.hariIni.includes(`diajak${k.t}`)) s.hariIni.push(`diajak${k.t}`); d.sapaan.mulai({ [k.t]: k.n }, [{ siapa: k.t, teks: kataTeman(s, k.t, 'sampai'), klip: 'tunjuk', mood: 'senang' }], false); return; }
    if (k.n.ke || k.langkah.length) { if (!k.n.ke) { const [q] = k.langkah; k.n.ke = { x: q.x, z: q.z }; k.n.laju = 1.3; k.langkah.shift(); } return; }
    if (d.sapaan.punya(k.n)) return; if (k.a !== 'masak' && k.a !== 'kaleng') return this.lepas(); // tombol permainannya sudah ada di sana
    if (!bebas || p.riding || d.sibuk()) return; const { n } = k, usai = (h?: string) => { if (h) d.senang(); this.lepas(); if (k.a === 'masak') JANJI.delete(k.t); };
    k.main = true; d.main(k.a === 'masak' ? masakMasakan(n, TUNGKU.di, TUNGKU.farel) : cariKaleng(n, this.kaleng), usai);
  }
  akhir(dt: number) { this.k?.pandu?.akhir(dt); }
}
