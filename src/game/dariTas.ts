import * as THREE from 'three';
import type { Player } from '../actors/player';
import { walkHeight } from '../world/layout';
import { PANJANG } from '../actors/gerak';

// Mengeluarkan sesuatu dari tas dan mendekatkan kamera ke sana, selama dunia berhenti. Dipakai Buku Tulis (bacaBuku.ts).
/** Kemajuan halus 0..1 saat `x` berjalan dari `a` ke `b`. */
export const halus = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Satu benda yang dikeluarkan. `u` = 0 (masih di tas) sampai 1 (siap dilihat); saat ditutup mundur lagi ke 0. Semua titik di koordinat badan Farel: x = kirinya, y = atas, z = depannya. */
export interface DariTas {
  /** Lama membuka dan menutup (detik). */ lama: [buka: number, tutup: number];
  /** Pose lengan dan letak bendanya. Dipanggil tiap frame setelah badan Farel digerakkan; isi `lakon` (lihat N di gerak.ts) untuk menundukkan dada dan leher. */
  pose: (u: number, dudukan: THREE.Vector3 | null, lakon: Float32Array) => void;
  /** Letak kamera dan titik yang dilihatnya di akhir gerakan. */ mata: (dudukan: THREE.Vector3 | null) => [mata: THREE.Vector3, lihat: THREE.Vector3];
  /** Sudut pandang kamera di akhir (derajat). */ fov: number;
  /** Bendanya sudah kembali ke tas. */ usai?: () => void;
}
interface Bebas { /** Farel sedang duduk diam di bangku. */ duduk: () => boolean; /** Tangannya sedang memegang yang lain. */ sibuk: () => boolean }

export class PengambilTas {
  private kini: { b: DariTas; u: number; arah: 0 | 1 | -1; selesai: () => void; dari: { pos: THREE.Vector3; lihat: THREE.Vector3; fov: number } } | null = null; private lakon = new Float32Array(PANJANG);
  constructor(private p: Player, private camera: THREE.PerspectiveCamera, private bebas: Bebas) {
    // tombol atau ketukan apa pun melompat ke akhir gerakannya, dan tidak diteruskan ke permainan. Yang sudah dipakai menu, misalnya untuk menutup buku, tidak dihitung
    const lompat = (e: Event) => { const k = this.kini; if (!k?.arah || e.defaultPrevented || (e as KeyboardEvent).repeat) return; e.preventDefault(); e.stopPropagation(); this.tuntas(); };
    for (const n of ['keydown', 'pointerdown'] as const) addEventListener(n, lompat, true);
  }
  /** Farel berdiri atau duduk diam di tempat kering dengan tangan kosong. */
  get bisa() { const p = this.p; return !p.riding && !p.aksi && p.grounded && !this.bebas.sibuk() && (p.kendali ? this.bebas.duduk() : walkHeight(p.pos.x, p.pos.z) > -0.3 || p.pos.y > -0.15); }
  /** Keluarkan, lalu panggil `selesai`. Kalau keadaannya tidak memungkinkan, `selesai` langsung dipanggil tanpa gerakan. */
  buka(b: DariTas, selesai: () => void) {
    if (!this.bisa) return selesai(); const { camera: c, p } = this, arah = c.getWorldDirection(new THREE.Vector3()), pos = c.position.clone();
    p.vel.set(0, 0, 0); p.speed = 0; if (!p.kendali) p.pose = 'diam'; document.getElementById('hud')!.classList.add('dari-tas');
    const lihat = pos.clone().addScaledVector(arah, Math.max(0.6, pos.distanceTo(p.pos))); this.kini = { b, u: 0, arah: 1, selesai, dari: { pos, lihat, fov: c.fov } };
  }
  /** Masukkan lagi, kamera kembali ke tempat semula, lalu panggil `selesai`. */
  tutup(selesai: () => void) { const k = this.kini; if (!k) return selesai(); k.arah = -1; k.selesai = selesai; }
  private tuntas() { const k = this.kini!; k.u = k.arah > 0 ? 1 : 0; this.pasang(0); }
  /** Dipanggil tiap frame selama permainan dijeda. */
  update(dt: number) { const k = this.kini; if (!k?.arah) return; k.u = Math.max(0, Math.min(1, k.u + (k.arah * dt) / k.b.lama[k.arah > 0 ? 0 : 1])); this.pasang(dt); }
  private pasang(dt: number) {
    const k = this.kini!, { p, camera: c, lakon } = this, { char } = p, root = char.root, duduk = p.kendali && char.dudukan ? char.dudukan.pinggul : null, { u, b } = k;
    char.update(dt, p.pose, 0); lakon.fill(0); root.updateMatrixWorld(true); b.pose(u, duduk, lakon); this.kamera(k, duduk); c.updateProjectionMatrix();
    if (u !== (k.arah > 0 ? 1 : 0)) return;
    const selesai = k.selesai; if (k.arah > 0) k.arah = 0; else { this.kini = null; b.usai?.(); document.getElementById('hud')!.classList.remove('dari-tas'); } selesai();
  }
  /** Kamera memutari Farel ke atas bahu kanannya, tidak pernah menembus badannya, lalu turun ke bendanya. */
  private kamera({ u, b, dari }: NonNullable<PengambilTas['kini']>, duduk: THREE.Vector3 | null) {
    const root = this.p.char.root, a = root.worldToLocal(dari.pos.clone()), la = root.worldToLocal(dari.lihat.clone()), kepala = root.worldToLocal(this.p.char.kepala(new THREE.Vector3())), [e, le] = b.mata(duduk), v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
    const w1 = halus(0, 0.66, u), w2 = halus(0.42, 1, u), s = v(-0.52, kepala.y + 0.24, -0.36), sa = Math.atan2(a.x, a.z), ss = Math.atan2(s.x, s.z), putar = Math.atan2(Math.sin(ss - sa), Math.cos(ss - sa));
    const r = THREE.MathUtils.lerp(Math.hypot(a.x, a.z), Math.hypot(s.x, s.z), w1), sudut = sa + putar * w1, q = v(Math.sin(sudut) * r, THREE.MathUtils.lerp(a.y, s.y, w1), Math.cos(sudut) * r);
    const belok = v(-0.72, kepala.y + 0.2, e.z + 0.22), m = q.multiplyScalar((1 - w2) ** 2).addScaledVector(belok, 2 * w2 * (1 - w2)).addScaledVector(e, w2 * w2);
    const lihat = la.lerp(v(0, kepala.y - 0.25, 0.3), w1).lerp(le, w2); this.camera.position.copy(root.localToWorld(m)); this.camera.lookAt(root.localToWorld(lihat)); this.camera.fov = THREE.MathUtils.lerp(dari.fov, b.fov, w2);
  }
}
