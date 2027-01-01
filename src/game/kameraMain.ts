import * as THREE from 'three';
import { colliders, pointBlocked, tiangKamera } from '../world/collision';
import type { Sutradara } from './sutradara';

// Kamera main: menyamping sedikit kalau ada tiang atau batang pohon tepat di antara kamera dan Farel, dan memutar mengelilingi Farel sesudah adegan.
// Geseran mouse pemain selalu ditambahkan langsung, jadi tidak ada yang terasa lambat.

interface Tiang { x: number; z: number; r: number; h: number }
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), halus = (t: number) => t * t * (3 - 2 * t);
/** Setengah lebar badan Farel yang harus tetap terlihat (m), dan geseran paling jauh saat diam dan saat berjalan (radian). */
const BADAN = 0.24, DIAM = 0.91, JALAN = 0.3, LANGKAH = 0.07;
/** Tiangnya baru dihindari sesudah menutupi selama ini (detik), supaya kamera tidak goyang saat Farel lari melewati sederet tiang. */
const SABAR = 0.16;
const H = new THREE.Vector3(), V = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), ATAS = new THREE.Vector3(0, 1, 0);

export class KameraMain {
  /** Tiangnya tidak bisa dihindari dengan menyamping, jadi kameranya perlu mendekat. */ buntu = false;
  private geser = 0; private tuju = 0; private tutup = 0; private yaw = 0; private tenang = 9;
  private tiang: Tiang[] = []; private cx = Infinity; private cz = 0;
  private a0 = 0; private r0 = 0; private h0 = 0; private arah = 0; private tarik = 1; private memutar = false;

  /** Tiang di sekitar Farel. Disusun ulang kalau ia sudah berpindah setengah meter. */
  private kumpulkan(x: number, y: number, z: number) {
    if (Math.hypot(x - this.cx, z - this.cz) < 0.5) return; this.cx = x; this.cz = z; this.tiang = [];
    const dekat = (qx: number, qz: number) => Math.abs(qx - x) < 9 && Math.abs(qz - z) < 9;
    for (const c of colliders) if (dekat(c.x, c.z) && Math.max(c.hw, c.hd) < 0.45 && c.h > y + 1.5 && c.y0 < y + 1) this.tiang.push({ x: c.x, z: c.z, r: Math.max(c.hw, c.hd), h: c.h });
    for (const c of tiangKamera) if (dekat(c.x, c.z)) this.tiang.push(c);
  }
  /** Ada tiang yang memotong garis dari Farel ke kamera di arah ini. */
  private tertutup(p: THREE.Vector3, yaw: number, pitch: number, l: number) {
    const s = Math.sin(yaw), k = Math.cos(yaw), datar = l * Math.cos(pitch), naik = Math.tan(pitch);
    return this.tiang.some((t) => { const dx = t.x - p.x, dz = t.z - p.z, maju = dx * s + dz * k; return maju > 0.2 && maju < datar + 0.1 && p.y + 0.9 + naik * maju < t.h && Math.abs(dx * k - dz * s) < t.r + BADAN * (1 - maju / (datar + 0.1)) + 0.05; });
  }
  /** Arah kamera sesudah menghindari tiang. `yaw` = arah dari pemain. */
  hindari(p: THREE.Vector3, yaw: number, pitch: number, l: number, laju: number, dt: number) {
    this.kumpulkan(p.x, p.y, p.z); this.tenang = Math.abs(wrap(yaw - this.yaw)) > dt * 0.3 ? 0 : this.tenang + dt; this.yaw = yaw;
    const batas = laju > 1 ? JALAN : DIAM, kini = this.tertutup(p, yaw + this.tuju, pitch, l); this.tutup = kini ? this.tutup + dt : 0;
    if (!kini && !this.tuju) this.buntu = false;
    // selama pemain memutar sendiri, geserannya dibiarkan
    if (this.tenang > 0.25 && (this.tutup > SABAR || this.tuju)) {
      let pilih = 0, harga = Infinity; for (let o = -batas; o <= batas + 1e-3; o += LANGKAH) { const n = Math.abs(o) < LANGKAH / 2 ? 0 : o, h = Math.abs(n) + 0.4 * Math.abs(n - this.tuju); if (h < harga && !this.tertutup(p, yaw + n, pitch, l)) { harga = h; pilih = n; } }
      this.buntu = harga === Infinity;
      if (kini || !this.tertutup(p, yaw, pitch, l) || Math.abs(this.tuju) > batas) this.tuju = pilih;
    }
    const d = (this.tuju - this.geser) * (1 - Math.exp(-dt * 5)); this.geser += Math.max(-1.5 * dt, Math.min(1.5 * dt, d)); return yaw + this.geser;
  }

  /** Pengganti `Sutradara.luncur`: kalau bidikan terakhirnya dari depan Farel, kamera memutarinya, bukan menembusnya. Ia tetap di tengah layar sepanjang jalan. */
  luncur(s: Sutradara, c: THREE.PerspectiveCamera, p: THREE.Vector3, diDalam: boolean, dt: number) {
    const q = s as unknown as { lepas: number; lepasPos: THREE.Vector3; lepasQ: THREE.Quaternion; lepasFov: number }; if (q.lepas >= 1) return;
    H.set(p.x, p.y + 1.15, p.z); const a1 = Math.atan2(c.position.x - H.x, c.position.z - H.z), r1 = Math.hypot(c.position.x - H.x, c.position.z - H.z), h1 = c.position.y - H.y;
    if (!q.lepas) {
      V.copy(q.lepasPos).sub(H); this.a0 = Math.atan2(V.x, V.z); this.r0 = Math.hypot(V.x, V.z); this.h0 = V.y; this.tarik = 1; const d = wrap(a1 - this.a0);
      this.memutar = !diDalam && this.r0 < 8 && this.r0 > 0.3 && Math.abs(d) > 0.9; if (!this.memutar) return s.luncur(dt);
      // sisi yang lebih lega
      const halang = (k: number) => { let n = 0; for (let i = 1; i < 6; i++) { const a = this.a0 + (k * i) / 6; for (let r = 0.6; r < 3.4; r += 0.4) if (pointBlocked(H.x + Math.sin(a) * r, H.y + 0.2, H.z + Math.cos(a) * r)) n++; } return n; }, lain = d - Math.sign(d) * Math.PI * 2;
      this.arah = Math.abs(d) > 2.2 && halang(lain) + 3 < halang(d) ? Math.sign(lain) : Math.sign(d);
    } else if (!this.memutar) return s.luncur(dt);
    let d = wrap(a1 - this.a0); if (Math.sign(d) !== this.arah && Math.abs(d) > 0.5) d += this.arah * Math.PI * 2;
    q.lepas = Math.min(1, q.lepas + (dt / (1.1 + 0.25 * Math.min(4, Math.abs(d)))) * (this.tenang < 0.1 ? 2 : 1)); const e = halus(q.lepas), a = this.a0 + d * e, r = this.r0 + (r1 - this.r0) * e, h = this.h0 + (h1 - this.h0) * e, x = Math.sin(a), z = Math.cos(a);
    let mau = 1; if (e < 1) for (let k = 0.5; k < r; k += 0.2) if (pointBlocked(H.x + x * k, H.y + (h * k) / r, H.z + z * k)) { mau = Math.max(0.8, k - 0.3) / r; break; }
    this.tarik += (mau - this.tarik) * (1 - Math.exp(-dt * (mau < this.tarik ? 16 : 4))); const u = this.tarik + (1 - this.tarik) * e * e * e; c.position.set(H.x + x * r * u, H.y + h * u, H.z + z * r * u);
    Q.setFromRotationMatrix(M.lookAt(c.position, H, ATAS)); c.quaternion.copy(q.lepasQ).slerp(Q, halus(Math.min(1, q.lepas * 2.4))); c.fov = q.lepasFov + (c.fov - q.lepasFov) * e; c.updateProjectionMatrix();
  }
}
