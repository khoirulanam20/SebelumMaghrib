import type { Player } from '../actors/player';
import type { Input } from '../core/input';
import { BOUNDS, type P2 } from '../world/layout';

/** Kalimatnya baru diulang setelah selama ini (detik) dan sejauh ini (m) dari tempat ia terakhir mengatakannya. */
const LAGI = 40, PINDAH = 20;
/** Jarak ke batas tempat Farel mulai berhenti: jalan kaki, dan naik kendaraan (ditambah jarak remnya). Tetap di dalam 4 m, karena layangan putus boleh jatuh sampai 4 m dari batas. */
const KAKI = 1.7, RODA = 2.2;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), menuju = (a: number, ke: number, maks: number) => a + Math.max(-maks, Math.min(maks, wrap(ke - a)));

/** Farel sampai di ujung peta: berhenti, ingat pesan Mbah, lalu berbalik beberapa langkah. Geraknya lewat tombol tiruan, jadi langkah, gowesan, dan remnya sama dengan yang biasa. */
export class BatasPeta {
  private tahap: 'henti' | 'balik' | 'pulang' | null = null; private t = 0; private jam = 0; private bilang = false; private arah = 0; private ke = 0;
  private terakhir: (P2 & { jam: number }) | null = null; private dari: P2 = { x: 0, z: 0 };
  private maju = 0; private belok = 0; /** Lama kendaraan tertahan sesuatu saat berbalik, dan sisa waktu ia mundur dulu (detik). */ private macet = 0; private mundur = 0;
  private tiruan = { axis: () => ({ x: this.belok, y: this.maju }), held: () => false, hit: () => false } as unknown as Input;
  constructor(private f: Player, private kata: (teks: string) => void) {}
  get aktif() { return !!this.tahap; }
  /** Arah keluar peta di titik ini kalau Farel sedang menuju ke sana; null = masih di dalam. */
  private keluar(): P2 | null {
    const { pos: p, vel: v, riding, bike } = this.f, rem = Math.min(9, bike.fisik.rem ?? 9) * 0.8, dekat = (jarak: number, laju: number) => laju > 0.25 && jarak < (riding ? RODA + (laju * laju) / (2 * rem) + laju * 0.05 : KAKI + Math.max(0, laju - 3) * 0.3);
    const x = dekat(p.x - BOUNDS.minX, -v.x) ? -1 : dekat(BOUNDS.maxX - p.x, v.x) ? 1 : 0, z = dekat(p.z - BOUNDS.minZ, -v.z) ? -1 : dekat(BOUNDS.maxZ - p.z, v.z) ? 1 : 0;
    return x || z ? { x, z } : null;
  }
  private ganti(t: BatasPeta['tahap']) { this.tahap = t; this.t = this.belok = this.macet = this.mundur = 0; }
  batal() { if (!this.tahap) return; this.tahap = null; this.f.batasLaju = Infinity; }
  /** `bebas` = pemain sedang mengendalikan Farel di luar kegiatan. Selama ia berbalik, mengembalikan tombol dan arah kamera pengganti untuk Player.update. */
  update(dt: number, bebas: boolean, kamera: { yaw: number }): { input: Input; yaw: number } | null {
    this.jam += dt; const f = this.f; if (!bebas) { this.batal(); return null; }
    if (!this.tahap) {
      const n = f.grounded ? this.keluar() : null; if (!n) return null;
      const u = this.terakhir; this.bilang = !u || (this.jam - u.jam > LAGI && Math.hypot(f.pos.x - u.x, f.pos.z - u.z) > PINDAH);
      // berbalik ke dalam, serong kalau di sudut peta
      const { pos: p } = f, sudut = f.riding ? 10 : 5; if (!n.x) n.x = p.x < BOUNDS.minX + sudut ? -1 : p.x > BOUNDS.maxX - sudut ? 1 : 0; if (!n.z) n.z = p.z < BOUNDS.minZ + sudut ? -1 : p.z > BOUNDS.maxZ - sudut ? 1 : 0;
      this.arah = f.yaw; this.ke = Math.atan2(-n.x, -n.z); if (this.bilang) { this.terakhir = { x: f.pos.x, z: f.pos.z, jam: this.jam }; this.kata('Kata Mbah nggak boleh ke sana.'); } this.ganti('henti');
    }
    this.t += dt; const { riding } = f, berat = riding && f.bike.fisik.berat;
    if (this.tahap === 'henti') {
      if (riding) f.batasLaju = Infinity; this.maju = riding && f.vel.x * Math.sin(f.yaw) + f.vel.z * Math.cos(f.yaw) > 0.3 ? -1 : 0;
      if (this.t > (this.bilang ? 1.15 : 0.4) && f.speed < 0.35) { this.arah = f.yaw; this.ganti('balik'); } else if (this.t > 4) this.ganti('balik');
      return { input: this.tiruan, yaw: f.yaw + Math.PI };
    }
    // kamera ikut memutar pelan ke belakang Farel, jadi tombol maju sesudahnya membawa pulang
    const beda = wrap(this.ke + Math.PI - kamera.yaw); if (Math.abs(beda) > 0.6) kamera.yaw += Math.sign(beda) * Math.min(2.1, this.t * 4 + (this.tahap === 'pulang' ? 2.1 : 0), (Math.abs(beda) - 0.55) * 3) * dt;
    if (this.tahap === 'balik') {
      // kaki: badan berputar sambil melangkah kecil. Kendaraan: setang dibelokkan penuh dan lajunya ditahan
      this.arah = menuju(this.arah, this.ke, dt * 3.6); this.maju = riding ? 1 : 0.42; f.batasLaju = riding ? (berat ? 5 : 2.3) : Infinity;
      if (Math.abs(wrap(this.ke - f.yaw)) < (riding ? 0.6 : 0.2) || this.t > (riding ? 12 : 2.5)) { this.dari = { x: f.pos.x, z: f.pos.z }; this.ganti('pulang'); }
      if (riding && this.tahap === 'balik') { // tertahan tembok atau pohon: mundur sambil membelok, lalu maju lagi
        const sisa = wrap(this.ke - f.yaw); this.macet = this.mundur <= 0 && this.t > 0.6 && f.speed < 0.25 ? this.macet + dt : Math.min(0, this.macet + dt);
        if (this.macet > 0.3) { this.mundur = 1.7; this.belok = Math.sign(sisa) || 1; this.macet = 0; }
        if (this.mundur > 0) { this.mundur -= dt; if (this.mundur > 0) { this.maju = -1; return { input: this.tiruan, yaw: f.yaw + Math.PI }; } this.belok = 0; this.macet = -0.6; }
      }
      return { input: this.tiruan, yaw: (riding ? this.ke : this.arah) + Math.PI };
    }
    this.maju = riding ? 1 : 0.85; f.batasLaju = riding ? 2.6 : Infinity;
    if (Math.hypot(f.pos.x - this.dari.x, f.pos.z - this.dari.z) > (riding ? 3.5 : 2.3) || this.t > (riding ? 3 : 2.2)) { this.batal(); }
    return { input: this.tiruan, yaw: this.ke + Math.PI };
  }
}
