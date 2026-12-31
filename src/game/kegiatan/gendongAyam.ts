import { N, PANJANG } from '../../actors/gerak';
import * as THREE from 'three';
import { wrap } from '../../actors/player';
import { sfx } from '../../core/audio';
import { Pemeran } from '../pemeran';
import { bawa } from './bawa';
import type { Buat } from './jenis';

/** Laju Farel sambil menggendong ayam (m/detik). */
const LAJU = 2;
/** Menyambar ayam ke-`i`. Kena kalau ia sedang mematuk; kalau tidak, tangkapannya kosong dan ayamnya kabur. */
export const sambarAyam = (i: number): Buat => (d, usai) => {
  const p = d.player, aku = new Pemeran('Farel', p.char, null), badan = new Float32Array(PANJANG), v = new THREE.Vector3(), kena = d.chickens.kena(i, p.pos), ke = d.chickens.di(i).clone(), arah = Math.atan2(ke.x - p.pos.x, ke.z - p.pos.z); let t = 0, sudah = false;
  if (kena) d.chickens.diamkan(i); if (p.riding) p.toggleBike();
  return {
    bebas: false,
    update(dt) { t += dt; p.terpaku = true; p.yaw += wrap(arah - p.yaw) * Math.min(1, dt * 14); if (t > 0.26 && !sudah) { sudah = true; if (kena) sfx.tabur(); else { d.chickens.kagetkan(i); sfx.fail(); } } if (t > (kena ? 0.3 : 0.85)) usai(kena ? 'dapat' : 'kabur'); },
    akhir(dt) {
      const k = Math.sin(Math.min(1, t / 0.6) * Math.PI); aku.mood = kena ? 'senang' : 'kaget'; aku.update(dt, -1, (_, q) => q.copy(ke), true, ke); badan.fill(0); badan[N.dada] = 0.8 * k; badan[N.jongkok] = 0.6 * k; badan[N.leher] = -0.3 * k; p.char.lakon(badan);
      for (const n of ['L', 'R'] as const) { const g = n === 'L' ? 1 : -1; p.char.raih(n, v.set(ke.x + Math.cos(p.yaw) * g * 0.12, ke.y + 0.16, ke.z - Math.sin(p.yaw) * g * 0.12), Math.min(1, t * 6)); }
    },
    tutup() { p.char.usaiEkspresi(); },
  };
};
/** Ayam ke-`i` di gendongan, sampai diturunkan. `serah` = tombol di tempat pemiliknya. */
export const gendongAyam = (i: number, serah?: () => { label: string; hasil: string } | null): Buat => (d, usai) => bawa(({ serahkan }) => {
  const dari = d.chickens.di(i).clone(); d.chickens.gendong(i);
  return {
    dari, atas: 0.52, depan: 0.27, lebar: 0.13, laju: LAJU, lepas: 'Turunkan ayam',
    pasang: (di, yaw, t, dt) => d.chickens.pegang(i, di.setY(di.y - 0.14), yaw + 0.5, t, dt),
    tombol: () => { const q = serah?.(); return q ? { label: q.label, tekan: () => { const s = Math.sin(d.player.yaw), c = Math.cos(d.player.yaw); d.chickens.turunkan(i, d.player.pos.x + s * 0.6, d.player.pos.z + c * 0.6); serahkan(q.hasil); } } : null; },
    turun: (x, z) => d.chickens.turunkan(i, x, z),
  };
})(d, usai);
