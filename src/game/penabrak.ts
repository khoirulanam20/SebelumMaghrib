import type { Player } from '../actors/player';
import { sfx } from '../core/audio';
import { layar, tulisanTombol } from '../core/setelan';
import type { Hud } from '../ui/hud';
import { resolveCircle } from '../world/collision';
import { diSelokan, walkHeight, type P2 } from '../world/layout';
import type { Npc } from './game';
import { sebutan } from './kenalan';
import { belDiSepeda } from './sampingan';
import { kataAcak } from './pilihan';
import type { Sapaan } from './sapaan';
import type { GameState } from './state';
import { akanKena, benturan, catatTabrak, dengarBel, diJalur, kataDitabrak, sasaran, sesudahJatuh, BEL, type Benturan } from './tabrakOrang';
import { TOLEH_BEL, dengarDariJauh } from './imersiAturan';
import { orangDari } from './warga';
import { catatMarah } from './watak';

// Sepeda Farel dan orang di jalan: bel, yang minggir, dan yang tertabrak. Aturannya di tabrakOrang.ts.
/** Satu tabrakan. `arah` = arah dorongannya di dunia (panjang 1), `laju` = laju mendekat (m/detik). */
export interface Tabrakan { /** Kunci orangnya (`Warga 3`, `Rangga`), atau null kalau tidak punya nama. */ siapa: string | null; n: Npc; akibat: Exclude<Benturan, 'luput'>; arah: P2; laju: number }
interface Minggir { n: Npc; asal: P2; rantau?: P2; ke: P2; tahap: 'lari' | 'tunggu' | 'pulang'; t: number; /** Melangkah sambil tetap menghadap Farel. */ pelan?: boolean }
interface Bahan { s: GameState; player: Player; hud: Hud; sapaan: Sapaan; orang: () => Npc[]; /** Kunci orang ini, atau null. */ kunci: (n: Npc) => string | null; /** Sama, juga untuk penjual. */ nama: (n: Npc) => string | null; /** Namanya di obrolan, supaya kamera dan suaranya cocok. */ panggil: (n: Npc) => string; /** Tokoh yang misinya sedang berjalan, atau sedang dipakai kegiatan dan adegan. */ bermisi: (n: Npc) => boolean; /** Kegiatan yang tidak menunggu sedang berjalan, misalnya mengejar motor: Farel minta maaf sambil jalan, tanpa kartu pilihan. */ sibuk: () => boolean }
/** Orang lewat tanpa nama: suaranya menurut badannya. */
const suaraLewat = (n: Npc) => (n.c.look.skirt || n.c.look.veil ? 'ibu' : undefined);
const LEBAR = 0.44, LARI = 3, ISTIRAHAT = 2.5;

export class Penabrak {
  /** Titik sambung untuk gerak jatuh warga: dipanggil sekali tiap tabrakan, tepat saat bersentuhan. Boleh mengembalikan lamanya orang itu sampai berdiri lagi (detik); pilihan minta maaf menunggunya. */
  saatMenabrak: ((t: Tabrakan) => number | void) | null = null;
  private dengar = new Map<Npc, number>(); private istirahat = new Map<Npc, number>(); private minggir: Minggir[] = []; private dorongan: { n: Npc; x: number; z: number; t: number }[] = []; private jatuh: { n: Npc; kunci: string | null; t: number } | null = null;
  constructor(private a: Bahan) {}
  /** Bel sepeda: yang ada di jalurnya minggir. */
  bel() { const p = this.a.player; belDiSepeda(this.a.s) && p.bike === p.milik ? sfx.belKuno() : sfx.bell(); for (const n of this.a.orang()) { if (!n.pergi && !n.tempel && dengarDariJauh(n.x - p.pos.x, n.z - p.pos.z)) this.toleh.set(n, TOLEH_BEL.lama); if (this.nyata(n) && dengarBel(n.x - p.pos.x, n.z - p.pos.z, p.yaw)) this.dengar.set(n, BEL.ingat); } }
  /** Yang baru mendengar bel dan sedang menoleh ke sepedanya, dengan sisa waktunya (detik). Kepalanya diputar game/imersi.ts sesudah badannya digerakkan. */
  get menoleh(): ReadonlyMap<Npc, number> { return this.toleh; } private toleh = new Map<Npc, number>();
  private nyata(n: Npc) { return !n.pergi && !n.tempel && !n.duduk; }
  private lapang(q: P2) { return !diSelokan(q.x, q.z) && walkHeight(q.x, q.z) > -0.2 && !resolveCircle({ ...q }, 0.24); }
  /** `bebas` = Farel sedang digerakkan pemain, di luar adegan dan dialog. */
  update(dt: number, bebas: boolean) {
    const { player: p, s } = this.a; for (const m of [this.dengar, this.istirahat, this.toleh]) for (const [n, t] of m) t > dt ? m.set(n, t - dt) : m.delete(n);
    this.geserkan(dt); this.pulangkan(dt); if (this.jatuh) this.tanya(dt, bebas);
    const v = p.vel.x * Math.sin(p.yaw) + p.vel.z * Math.cos(p.yaw); if (!bebas || !p.riding || p.aksi || v < 0.9) return;
    if (!s.ajar.bel && p.bike.jenis !== 'motor') { s.ajar.bel = 1; this.a.hud.toast(`${layar.sentuh ? 'Ketuk Bel' : `Tekan ${tulisanTombol('lompat')}`} supaya orang di depan minggir`, 5); }
    const muka = p.bike.fisik.depan + (p.bike.fisik.jari ?? 0.3);
    for (const n of this.a.orang()) {
      const dx = n.x - p.pos.x, dz = n.z - p.pos.z; if (Math.abs(dx) > BEL.jauh || Math.abs(dz) > BEL.jauh || !this.nyata(n)) continue;
      const { maju, samping } = diJalur(dx, dz, p.yaw); if (maju < 0 || Math.abs(samping) > 1.6) continue;
      const kunci = this.a.kunci(n), o = sasaran(kunci ? orangDari(kunci) : null, this.a.bermisi(n), this.dengar.has(n)), sempat = benturan(v, o) === 'luput';
      if (sempat && (akanKena(dx, dz, p.yaw, v) || (o.dengar && Math.abs(samping) < BEL.jalur)) && this.menepi(n, samping)) continue;
      if (maju > muka + 0.22 + v * dt || Math.abs(samping) > LEBAR || this.minggir.some((q) => q.n === n && q.tahap === 'lari')) continue;
      // tidak ada tempat untuk minggir, atau baru saja ditabrak: Farel hanya tertahan
      if (sempat || this.istirahat.has(n)) { p.vel.multiplyScalar(0.2); continue; }
      this.kena(n, kunci, benturan(v, o) as Tabrakan['akibat'], v, s); if (p.aksi) return;
    }
  }
  private kena(n: Npc, kunci: string | null, akibat: Tabrakan['akibat'], laju: number, s: GameState) {
    const { player: p, sapaan, hud } = this.a, arah = { x: Math.sin(p.yaw), z: Math.cos(p.yaw) }, siapa = this.a.panggil(n), kata = kataDitabrak(kunci ?? this.a.nama(n), n.sapa ?? suaraLewat(n)); this.istirahat.set(n, ISTIRAHAT); this.minggir = this.minggir.filter((q) => q.n !== n);
    p.menabrakOrang(akibat); const lama = this.saatMenabrak?.({ siapa: kunci, n, akibat, arah, laju }) || 0, kuat = akibat === 'dorong' ? 1.1 : akibat === 'oleng' ? 2 : 2.8; this.dorongan.push({ n, x: arah.x * kuat, z: arah.z * kuat, t: 0.32 });
    const sengaja = akibat !== 'dorong' && catatTabrak(s, kunci ?? 'orang'); if (sengaja) hud.toast('Orang-orang mulai kesal. Bunyikan bel dan pelan-pelan, ya.', 3.6);
    if (akibat === 'jatuh') this.jatuh = { n, kunci, t: Math.max(lama, 0.6) }; sapaan.mulai({ [siapa]: n }, [{ siapa, teks: akibat === 'jatuh' ? kata.aduh : kata.tegur }], false);
  }
  /** Sesudah keduanya berdiri lagi, Farel memilih. */
  private tanya(dt: number, bebas: boolean) {
    const { player: p, hud, s, sapaan } = this.a, j = this.jatuh!; j.t -= dt; if (j.t < -12 || j.n.pergi) { this.jatuh = null; return; } if (j.t > 0 || p.aksi || !bebas) return;
    this.jatuh = null; const siapa = this.a.panggil(j.n), kata = kataDitabrak(j.kunci ?? this.a.nama(j.n), j.n.sapa ?? suaraLewat(j.n)), maaf = kataAcak(s, 'maafTabrak');
    if (this.a.sibuk()) { sesudahJatuh(s, 'maaf'); sapaan.mulai({ [siapa]: j.n }, [{ siapa: 'Farel', teks: maaf }], false); return; }
    hud.ask(j.kunci ? sebutan(s, j.kunci) : 'Orang', kata.tegur, [
      { text: 'Minta maaf', run: () => { sesudahJatuh(s, 'maaf'); sapaan.mulai({ [siapa]: j.n }, [{ siapa: 'Farel', teks: maaf }, { siapa, teks: kata.maaf }], false); } },
      { text: 'Pergi', run: () => { sesudahJatuh(s, 'pergi'); if (j.kunci && j.n.sapa) catatMarah(s, j.kunci); sapaan.mulai({ [siapa]: j.n }, [{ siapa, teks: kata.pergi, klip: kata.pergi ? undefined : 'geleng' }], false); } },
    ]);
  }
  /** Menepi keluar dari jalur sepeda, ke sisi yang lapang. */
  private menepi(n: Npc, samping: number) {
    if (this.minggir.some((q) => q.n === n && q.tahap !== 'pulang')) return true;
    const { player: p } = this.a, jauh = BEL.jalur + 0.15 - Math.abs(samping), sisi = samping < 0 ? -1 : 1;
    for (const [k, l] of [[sisi, jauh], [-sisi, jauh + 2 * Math.abs(samping)], [sisi, jauh * 0.6]]) {
      const ke = { x: n.x + Math.cos(p.yaw) * k * l, z: n.z - Math.sin(p.yaw) * k * l }; if (!this.lapang(ke)) continue; if (n.tepikan) { n.tepikan(ke.x - n.x, ke.z - n.z); return true; }
      if (n.jalan || n.path || n.ke) this.dorongan.push({ n, x: ((ke.x - n.x) / l) * LARI, z: ((ke.z - n.z) / l) * LARI, t: l / LARI }); // sedang berjalan: jalurnya sendiri yang membawanya kembali
      const lama = this.minggir.find((q) => q.n === n); this.minggir = this.minggir.filter((q) => q.n !== n);
      this.minggir.push({ n, asal: lama?.asal ?? { x: n.x, z: n.z }, rantau: lama ? lama.rantau : n.rantau, ke, tahap: 'lari', t: 0 });
      if (!n.jalan && !n.path && !n.ke) { n.rantau ??= { x: n.x, z: n.z }; n.ke = ke; n.lari = true; n.laju = LARI; } return true;
    }
    return false;
  }
  /** Farel mau lewat ke `ke`, di samping sepedanya: orang ini melangkah ke tempat kosong terdekat di luar jalurnya. */
  beriJalan(n: Npc, ke: P2) {
    if (!this.nyata(n) || n.tepikan || n.ke || n.jalan || n.path || n.c.sedangJatuh || this.minggir.some((q) => q.n === n && q.tahap !== 'pulang')) return;
    const { player: p } = this.a, b = p.bike.root, { depan, belakang } = p.bike.fisik, s = Math.sin(b.rotation.y), c = Math.cos(b.rotation.y), ruas = (q: P2, a: P2, z: P2) => { const x = z.x - a.x, y = z.z - a.z, t = Math.max(0, Math.min(1, ((q.x - a.x) * x + (q.z - a.z) * y) / (x * x + y * y || 1))); return Math.hypot(q.x - a.x - x * t, q.z - a.z - y * t); };
    const muka = { x: b.position.x + s * depan, z: b.position.z + c * depan }, buntut = { x: b.position.x + s * belakang, z: b.position.z + c * belakang }; let pilih: P2 | null = null, nilai = 9;
    for (const j of [0.6, 0.9, 1.3]) for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2, q = { x: n.x + Math.sin(a) * j, z: n.z + Math.cos(a) * j }; if (ruas(q, p.pos, ke) < 0.72 || ruas(q, muka, buntut) < 0.6 || ruas(p.pos, n, q) < 0.34 || !this.lapang(q)) continue;
      if (j < nilai) { nilai = j; pilih = q; }
    }
    if (!pilih) return; const lama = this.minggir.find((q) => q.n === n); this.minggir = this.minggir.filter((q) => q.n !== n);
    this.minggir.push({ n, asal: lama?.asal ?? { x: n.x, z: n.z }, rantau: lama ? lama.rantau : n.rantau, ke: pilih, tahap: 'lari', t: 0, pelan: true }); n.rantau ??= { x: n.x, z: n.z }; n.ke = pilih; n.mundur = true; n.laju = 1.6;
  }
  private pulangkan(dt: number) {
    const p = this.a.player.pos;
    this.minggir = this.minggir.filter((q) => {
      const { n } = q, milikku = n.ke === q.ke || (q.tahap === 'pulang' && n.ke === q.asal); q.t += dt; const berjalan = !!(n.jalan || n.path);
      if (n.pergi || berjalan || (n.ke && !milikku)) { if (milikku) n.ke = undefined; n.lari = false; if (q.pelan && q.tahap === 'lari') n.mundur = undefined; return berjalan && q.t < 1; } // sudah diatur yang lain
      if (q.tahap === 'lari') { if (n.ke && q.t < 1.2) return true; n.ke = undefined; n.lari = false; n.laju = undefined; if (q.pelan) n.mundur = undefined; q.tahap = 'tunggu'; q.t = 0; return true; }
      if (q.tahap === 'tunggu') { if (this.dengar.has(n) || (Math.hypot(n.x - p.x, n.z - p.z) < 3 && q.t < 8)) return true; q.tahap = 'pulang'; q.t = 0; n.ke = q.asal; return true; }
      if (n.ke && q.t < 6) return true; n.ke = undefined; n.x = q.asal.x; n.z = q.asal.z; n.rantau = q.rantau; return false;
    });
  }
  private geserkan(dt: number) { this.dorongan = this.dorongan.filter((d) => { const ke = { x: d.n.x + d.x * dt, z: d.n.z + d.z * dt }; if (this.lapang(ke)) { d.n.x = ke.x; d.n.z = ke.z; } return (d.t -= dt) > 0; }); }
}
