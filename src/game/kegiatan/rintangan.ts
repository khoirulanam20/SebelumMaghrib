import * as THREE from 'three';
import { Critter } from '../../actors/critter';
import { hewan, sfx } from '../../core/audio';
import { resolveCircle } from '../../world/collision';
import { walkHeight, type P2 } from '../../world/layout';
import { AYAM_LEWAT, RINTANGAN } from '../pelarianAturan';
import { bersihkan, kotak, rakit, silinder } from './benda';

// Ember, bangku, dan ayam di jalur kejaran. Bendanya bisa ditabrak: ia terpental, dan Farel oleng.
const JENIS = {
  ember: () => rakit([[new THREE.CylinderGeometry(0.17, 0.125, 0.28, 18, 1, true).translate(0, 0.14, 0), 0xd6564a], [new THREE.CylinderGeometry(0.155, 0.115, 0.26, 18, 1, true).scale(-1, 1, 1).translate(0, 0.145, 0), 0xa83c33], [silinder(0.125, 0.125, 0.012, 0, 0.012, 0, 18), 0xa83c33], [new THREE.TorusGeometry(0.17, 0.011, 6, 20).rotateX(Math.PI / 2).translate(0, 0.28, 0), 0xe67a6d]]),
  bangku: () => rakit([[kotak(0.8, 0.035, 0.26, 0, 0.4), 0x9a7448], ...([-1, 1] as const).flatMap((x) => ([-1, 1] as const).map((z): [THREE.BufferGeometry, number] => [kotak(0.045, 0.385, 0.045, x * 0.33, 0.192, z * 0.09), 0x7d5c38])), [kotak(0.62, 0.035, 0.03, 0, 0.16, 0.09), 0x7d5c38], [kotak(0.62, 0.035, 0.03, 0, 0.16, -0.09), 0x7d5c38]]),
};
const TINGGI = { ember: 0.15, bangku: 0.12 }, KENA = { ember: 0.42, bangku: 0.58 }, JAUH = 45;
interface Barang { m: THREE.Mesh; q: (typeof RINTANGAN)[number]; v: THREE.Vector3; rebah: number; arah: number; kena: boolean }
interface Ayam { c: Critter; dari: P2; ke: P2; u: number; tunda: number; l: number; kaget: number; t: number }

export class Rintangan {
  private barang: Barang[] = []; private ayam: Ayam[] = []; private jeda = 0;
  /** `boleh` = titik ini tidak terlihat pemain, jadi bendanya boleh ditaruh. */
  constructor(private scene: THREE.Scene, private boleh: (q: P2) => boolean) {}
  /** Ditaruh satu per satu selagi tempatnya belum terlihat. Yang terlanjur terlihat ditunggu sampai Farel menoleh. */
  private taruh() {
    for (const q of RINTANGAN) if (!this.barang.some((b) => b.q === q) && this.boleh(q)) { const m = JENIS[q.apa](); m.position.set(q.x, walkHeight(q.x, q.z), q.z); m.rotation.set(0, q.yaw, 0, 'YXZ'); this.scene.add(m); this.barang.push({ m, q, v: new THREE.Vector3(), rebah: 0, arah: 0, kena: false }); }
    for (const q of AYAM_LEWAT) if (!this.ayam.some((a) => a.dari === q.dari) && this.boleh(q.dari)) { const c = new Critter('babon'); c.root.position.set(q.dari.x, walkHeight(q.dari.x, q.dari.z), q.dari.z); this.scene.add(c.root); this.ayam.push({ c, dari: q.dari, ke: q.ke, u: 0, tunda: -1, l: Math.hypot(q.ke.x - q.dari.x, q.ke.z - q.dari.z), kaget: 0, t: Math.random() * 9 }); }
  }
  /** Mengembalikan true saat sepeda Farel menabrak sesuatu. `motor` = letak motornya, yang mengagetkan ayam. */
  update(dt: number, farel: P2 & { vx: number; vz: number; naik: boolean }, motor: P2 | null): boolean {
    this.taruh(); let kena = false; this.jeda -= dt; const v = Math.hypot(farel.vx, farel.vz), dekat = (q: P2, r: number) => farel.naik && this.jeda <= 0 && v > 2 && Math.hypot(q.x + 0 - farel.x - (farel.vx / v) * 0.3, q.z - farel.z - (farel.vz / v) * 0.3) < r;
    for (const b of this.barang) {
      const p = b.m.position; if (!b.kena && dekat(p, KENA[b.q.apa])) { b.kena = kena = true; b.v.set(farel.vx * 0.75, 1.9, farel.vz * 0.75); b.arah = Math.atan2(farel.vx, farel.vz); sfx.guncang(0.9); }
      if (!b.kena) continue; const y = walkHeight(p.x, p.z); b.v.y -= 9.8 * dt; p.addScaledVector(b.v, dt); if (p.y < y + TINGGI[b.q.apa] * b.rebah) { p.y = y + TINGGI[b.q.apa] * b.rebah; if (b.v.y < -1.2) sfx.guncang(0.4); b.v.y = Math.abs(b.v.y) > 1.2 ? -b.v.y * 0.3 : 0; b.v.x *= Math.exp(-dt * 3.5); b.v.z *= Math.exp(-dt * 3.5); }
      if (resolveCircle(p, 0.2)) b.v.multiplyScalar(0.4); b.rebah = Math.min(1, b.rebah + dt * 3.2); const lari = Math.hypot(b.v.x, b.v.z); b.m.rotation.set(b.q.apa === 'ember' ? Math.PI / 2 : (Math.PI / 2) * b.rebah, b.q.apa === 'ember' ? b.arah + Math.PI / 2 : b.q.yaw, b.q.apa === 'ember' ? b.m.rotation.z + (lari / 0.16) * dt : 0, 'YXZ'); if (b.q.apa === 'ember') b.m.rotation.x = (Math.PI / 2) * b.rebah;
    }
    for (const a of this.ayam) {
      const q = a.c.root.position, l = Math.hypot(q.x - farel.x, q.z - farel.z); a.t += dt; if (!a.c.near(l)) continue;
      if (a.tunda < 0 && ((motor && Math.hypot(motor.x - q.x, motor.z - q.z) < 3.4) || l < 9)) { a.tunda = 0.25 + (a.t % 1) * 0.9; hewan('ayam_ribut', q, 0.7, 4); }
      if (a.tunda > 0) a.tunda = Math.max(0, a.tunda - dt); const lari = a.tunda === 0 && a.u < 1; if (lari) a.u = Math.min(1, a.u + (2.5 * dt) / a.l);
      if (!a.kaget && lari && dekat(q, 0.45)) { a.kaget = 0.01; kena = true; hewan('ayam_ribut', q, 1, 5); } if (a.kaget) a.kaget = Math.min(1, a.kaget + dt * 1.6);
      q.x = a.dari.x + (a.ke.x - a.dari.x) * a.u; q.z = a.dari.z + (a.ke.z - a.dari.z) * a.u; q.y = walkHeight(q.x, q.z) + 0.55 * Math.sin(Math.PI * a.kaget); const mau = Math.atan2(a.ke.x - a.dari.x, a.ke.z - a.dari.z), beda = Math.atan2(Math.sin(mau - a.c.root.rotation.y), Math.cos(mau - a.c.root.rotation.y)); if (lari || a.tunda > 0) a.c.root.rotation.y += beda * Math.min(1, dt * 9);
      const k = lari ? Math.sin(a.t * 24) * 0.75 : 0, patuk = !lari && a.tunda < 0 ? Math.max(0, Math.sin(a.t * 1.7)) ** 6 * 0.9 : 0; a.c.j.badan.set(lari ? 0.14 : patuk * 0.35); a.c.j.kepala.set(lari ? Math.sin(a.t * 20) * 0.12 : patuk); a.c.j.kakiL.set(k); a.c.j.kakiR.set(-k);
    }
    if (kena) this.jeda = 1.4; return kena;
  }
  /** Sesudah kejaran: tiap benda diambil begitu tidak terlihat lagi. Mengembalikan false kalau sudah habis. */
  bereskan(farel: P2) {
    this.barang = this.barang.filter((b) => { if (Math.hypot(b.m.position.x - farel.x, b.m.position.z - farel.z) < JAUH && !this.boleh(b.m.position)) return true; bersihkan(b.m); return false; });
    this.ayam = this.ayam.filter((a) => { if (!this.boleh(a.c.root.position)) return true; a.c.root.removeFromParent(); return false; }); return this.barang.length + this.ayam.length > 0;
  }
  buang() { for (const b of this.barang) bersihkan(b.m); for (const a of this.ayam) a.c.root.removeFromParent(); this.barang = []; this.ayam = []; }
}
