import * as THREE from 'three';
import { N, PANJANG } from '../../actors/gerak';
import { wrap } from '../../actors/player';
import { sfx } from '../../core/audio';
import { resolveCircle } from '../../world/collision';
import { walkHeight } from '../../world/layout';
import type { Buat } from './jenis';

// Membawa barang besar dengan dua tangan: jalannya pelan, tidak bisa naik sepeda, dan tidak masuk tas. Bisa diturunkan kapan saja, jadi tidak pernah macet.
const halus = (t: number) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };
const ANGKAT = 0.7, TURUN = 0.5;
export interface Bawaan {
  /** Letak awal barangnya di dunia. */ dari: { x: number; y: number; z: number };
  /** Titik tengah barang di depan badan Farel (atas, depan) dan setengah lebarnya di antara dua tangan. */ atas: number; depan: number; lebar: number;
  laju: number; /** Tulisan tombol untuk menurunkannya. */ lepas: string;
  /** Pasang barangnya tiap frame. `k` = 0 di tanah sampai 1 di gendongan. */ pasang(di: THREE.Vector3, yaw: number, t: number, dt: number, k: number): void;
  /** Tombol lain di tempat ini, misalnya menyerahkannya. Didahulukan dari menurunkan. */ tombol?(): { label: string; tekan(): void } | null;
  /** Selama dibawa. Mengembalikan miringnya badan (radian). */ tiap?(dt: number): number | void;
  /** Barangnya sudah di tanah di titik ini. Selalu dipanggil sekali kalau belum diserahkan, juga saat kegiatannya dihentikan. */ turun(x: number, z: number, yaw: number): void;
  tutup?(): void;
}
export interface Kendali { /** Barangnya sudah berpindah tangan: selesai tanpa diturunkan. */ serahkan(hasil?: string): void }
export const bawa = (buat: (k: Kendali) => Bawaan): Buat => (d, usai) => {
  const p = d.player, badan = new Float32Array(PANJANG), v = new THREE.Vector3(), a = new THREE.Vector3(), q = { x: 0, z: 0 }; let tahap: 'angkat' | 'bawa' | 'turun' = 'angkat', u = 0, t = 0, lepas = false, miring = 0, langkah = 0;
  const o = buat({ serahkan: (hasil) => { lepas = true; usai(hasil); } }), awal = new THREE.Vector3(o.dari.x, o.dari.y, o.dari.z), arah = Math.atan2(awal.x - p.pos.x, awal.z - p.pos.z); if (p.riding) p.toggleBike(); p.batasLaju = o.laju;
  /** Titik di depan kaki yang tidak menembus tembok. */
  const depan = () => { q.x = p.pos.x + Math.sin(p.yaw) * (o.depan + 0.22); q.z = p.pos.z + Math.cos(p.yaw) * (o.depan + 0.22); resolveCircle(q, 0.2); return q; };
  const turunkan = () => { if (lepas) return; lepas = true; const { x, z } = depan(); o.turun(x, z, p.yaw); };
  return {
    get bebas() { return tahap === 'bawa'; },
    get tombol() { return tahap === 'bawa' ? { label: o.tombol?.()?.label ?? o.lepas } : null; },
    update(dt) {
      t += dt; if (tahap !== 'bawa') {
        p.terpaku = true; u += dt / (tahap === 'angkat' ? ANGKAT : TURUN); if (tahap === 'angkat') p.yaw += wrap(arah - p.yaw) * Math.min(1, dt * 12);
        if (u >= 1) { if (tahap === 'turun') { turunkan(); return usai(); } tahap = 'bawa'; } return;
      }
      miring += (((o.tiap?.(dt) as number | undefined) ?? 0) - miring) * Math.min(1, dt * 8); langkah += p.speed * dt; if (lepas) return;
      if (d.input.hit('interaksi')) { const k = o.tombol?.(); if (k) return k.tekan(); tahap = 'turun'; u = 0; sfx.blip(); }
    },
    akhir(dt) {
      if (lepas) return; const k = tahap === 'angkat' ? halus(u * 1.5 - 0.5) : tahap === 'turun' ? 1 - halus(u) : 1, bungkuk = tahap === 'angkat' ? Math.sin(Math.min(1, u) * Math.PI) : tahap === 'turun' ? halus(u) : 0, c = p.char;
      badan.fill(0); badan[N.dada] = -0.1 * k + 0.75 * bungkuk; badan[N.leher] = -0.25 * bungkuk; badan[N.jongkok] = 0.55 * bungkuk; badan[N.dada + 2] = miring; badan[N.pinggul + 2] = miring * 0.4; c.lakon(badan);
      const s = Math.sin(p.yaw), z = Math.cos(p.yaw), goyang = Math.sin(langkah * 5) * 0.012; v.set(p.pos.x + s * o.depan, p.pos.y + o.atas + goyang, p.pos.z + z * o.depan);
      if (k < 1) { if (tahap === 'angkat') v.lerpVectors(awal, v, k); else { const g = depan(); a.set(g.x, walkHeight(g.x, g.z), g.z); v.lerpVectors(a, v, k); } } o.pasang(v, p.yaw, t, dt, k);
      const w = tahap === 'angkat' ? halus(u * 2.5) : 1; for (const n of ['L', 'R'] as const) { const g = n === 'L' ? 1 : -1; c.genggam(n, 0.45); c.raih(n, a.set(v.x + z * g * o.lebar, v.y - 0.03 + miring * g * 0.3, v.z - s * g * o.lebar), w); }
    },
    tutup() { turunkan(); p.batasLaju = Infinity; p.char.usaiEkspresi(); o.tutup?.(); },
  };
};
