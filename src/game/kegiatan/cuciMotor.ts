import * as THREE from 'three';
import { N, PANJANG } from '../../actors/gerak';
import { sfx } from '../../core/audio';
import { soft } from '../../core/materials';
import type { Buat } from './jenis';

// Mencuci motor: disiram, disabun di bagian yang kotor, lalu dibilas. Farel berjalan sendiri mengitari motornya.
type V3 = [number, number, number];
/** Bagian yang bisa belepotan, di koordinat motornya. */
const BAGIAN: V3[] = [[0.13, 0.36, 0.62], [-0.13, 0.36, 0.62], [0.24, 0.58, 0.36], [-0.24, 0.58, 0.36], [0.17, 0.62, -0.4], [-0.17, 0.62, -0.4], [0.13, 0.34, -0.6], [-0.13, 0.34, -0.6]];
const KOTOR = 5, DEKAT = 1.9, RAIH = 1.25, PERGI = 6, SIRAM = 2.4, GOSOK = 1.2, BILAS = 2.6, TETES = 26;
/** Bagian mana yang kotor kali ini. */
export const bagianKotor = (acak: number) => BAGIAN.map((_, i) => i).sort((a, b) => ((a * 0.618 + acak * 7.3) % 1) - ((b * 0.618 + acak * 7.3) % 1)).slice(0, KOTOR);
export interface Lumpur { g: THREE.Group; noda: { i: number; m: THREE.Mesh; busa: THREE.Mesh }[] }
/** Noda lumpur yang menempel di motornya, jadi ikut ke mana pun motornya pergi. */
export function lumpurMotor(acak: number): Lumpur {
  const g = new THREE.Group(), lumpur = soft({ color: 0x6b4a2e }), putih = soft({ color: 0xf7f8f4 }), bola = new THREE.SphereGeometry(1, 9, 6);
  return { g, noda: bagianKotor(acak).map((i) => { const [x, y, z] = BAGIAN[i], m = new THREE.Mesh(bola, lumpur), busa = new THREE.Mesh(bola, putih); m.scale.set(0.035, 0.09, 0.13); m.position.set(x, y, z); busa.position.set(x + Math.sign(x) * 0.015, y, z); busa.scale.setScalar(0.001); busa.visible = false; g.add(m, busa); return { i, m, busa }; }) };
}
/** `usai('beres')`, atau 'tinggal' kalau Farel menjauh. */
export const cuciMotor = (motor: THREE.Object3D, l: Lumpur): Buat => (d, usai) => {
  const p = d.player, badan = new Float32Array(PANJANG), v = new THREE.Vector3(), o = new THREE.Object3D(), sudah = new Set<number>(), tetes = new THREE.InstancedMesh(new THREE.SphereGeometry(0.018, 5, 4), soft({ color: 0xbfe3ea }), TETES);
  let tahap: 'siram' | 'sabun' | 'bilas' | 'beres' = 'siram', maju = 0, t = 0, bunyi = 0, kerja = false, kini = -1; tetes.frustumCulled = false; tetes.visible = false; d.scene.add(tetes); if (p.riding) p.toggleBike();
  const di = (i: number) => v.copy(l.noda[i].m.position).applyMatrix4(motor.matrixWorld), dekat = () => Math.hypot(motor.position.x - p.pos.x, motor.position.z - p.pos.z);
  /** Noda terdekat yang belum disabun, atau yang terdekat saja saat menyiram. */
  const cari = (semua: boolean) => { let n = -1, j = semua ? 9 : RAIH; l.noda.forEach((_, i) => { if (!semua && sudah.has(i)) return; const q = di(i), k = Math.hypot(q.x - p.pos.x, q.z - p.pos.z); if (k < j) { j = k; n = i; } }); return n; };
  d.hud.toast('Tahan tombolnya untuk menyiram. Kitari motornya.', 3.6);
  return {
    bebas: true,
    get tombol() { return tahap === 'beres' ? null : tahap === 'sabun' ? (kini >= 0 ? { label: 'Tahan: sabuni' } : { label: 'Dekati yang masih berlumpur', redup: true }) : dekat() < DEKAT ? { label: tahap === 'siram' ? 'Tahan: siram' : 'Tahan: bilas' } : { label: 'Dekati motornya', redup: true }; },
    update(dt) {
      t += dt; if (dekat() > PERGI) return usai('tinggal'); if (tahap === 'beres') { if ((maju += dt) > 1) usai('beres'); return; }
      const siram = tahap !== 'sabun', dulu = kini; kini = cari(siram); if (!siram && dulu !== kini) maju = 0; kerja = d.input.held('interaksi') && p.speed < 0.5 && (siram ? dekat() < DEKAT : kini >= 0);
      if (kerja) {
        maju += dt; if ((bunyi -= dt) < 0) { bunyi = siram ? 0.9 : 0.34; if (siram) sfx.splash(); else sfx.tabur(); }
        if (tahap === 'siram' && maju > SIRAM) { tahap = 'sabun'; maju = 0; d.hud.toast('Sekarang sabuni bagian yang masih berlumpur', 3); }
        else if (tahap === 'sabun') { const q = l.noda[kini], k = Math.min(1, maju / GOSOK); q.m.scale.set(0.035 * (1 - k) + 0.001, 0.09 * (1 - k) + 0.001, 0.13 * (1 - k) + 0.001); q.busa.visible = true; q.busa.scale.set(0.05 * k, 0.1 * k, 0.14 * k); if (k >= 1) { q.m.visible = false; sudah.add(kini); maju = 0; sfx.blip(); if (sudah.size === l.noda.length) { tahap = 'bilas'; d.hud.toast('Tinggal dibilas!', 2.6); } } }
        else if (tahap === 'bilas') { const k = 1 - Math.min(1, maju / BILAS); for (const q of l.noda) q.busa.scale.set(0.05 * k + 0.001, 0.1 * k + 0.001, 0.14 * k + 0.001); if (k <= 0) { for (const q of l.noda) q.busa.visible = false; tahap = 'beres'; maju = 0; } }
      }
      d.hud.ukur(tahap === 'beres' ? null : tahap === 'sabun' ? (sudah.size + maju / GOSOK) / l.noda.length : maju / (tahap === 'siram' ? SIRAM : BILAS), tahap === 'siram' ? 'Menyiram' : tahap === 'sabun' ? 'Menyabun' : 'Membilas', 'air');
    },
    akhir() {
      const siram = tahap !== 'sabun', aktif = kerja && tahap !== 'beres' && kini >= 0; tetes.visible = aktif && siram; if (!aktif) return p.char.usaiEkspresi();
      const q = di(kini), k = siram ? 0 : Math.sin(t * 16) * 0.07; badan.fill(0); badan[N.dada] = 0.4; badan[N.jongkok] = q.y < 0.5 ? 0.6 : 0.3; badan[N.leher] = -0.1; p.char.lakon(badan); p.yaw = Math.atan2(q.x - p.pos.x, q.z - p.pos.z);
      if (siram) { const s = Math.sin(p.yaw), c = Math.cos(p.yaw), ax = p.pos.x + s * 0.35, ay = p.pos.y + 0.75, az = p.pos.z + c * 0.35; for (let i = 0; i < TETES; i++) { const u = (t * 2.2 + i / TETES) % 1, g = Math.sin(i * 9.1) * 0.16 * u; o.position.set(ax + (q.x - ax) * u + c * g, ay + (q.y - ay) * u + Math.sin(u * Math.PI) * 0.16, az + (q.z - az) * u - s * g); o.updateMatrix(); tetes.setMatrixAt(i, o.matrix); } tetes.instanceMatrix.needsUpdate = true; q.set(ax, ay, az); }
      p.char.raih('R', q.set(q.x, q.y + k, q.z), 1);
    },
    tutup() { d.hud.ukur(null); tetes.removeFromParent(); tetes.geometry.dispose(); (tetes.material as THREE.Material).dispose(); tetes.dispose(); p.char.usaiEkspresi(); },
  };
};
