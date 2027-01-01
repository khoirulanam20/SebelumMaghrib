import * as THREE from 'three';
import { Critter } from '../../actors/critter';
import { hewan, sfx } from '../../core/audio';
import { resolveCircle } from '../../world/collision';
import { LETAK, sembunyi } from '../tokoh';
import { Pemeran } from '../pemeran';
import { kejaran, INTIP, PERGI, SPREI, bersin, intipan, type NamaIntip } from '../pelarianAturan';
import { Taburan } from './benda';
import type { Buat } from './jenis';

// Mencari Mas Yanto di sekitar Warga 16. Tempatnya diacak: di balik sprei, tumpukan karung, belakang rumah, atau samping rumah. Petunjuknya kaki di bawah sprei, kain yang bergerak sendiri, dan arah bersinnya. Tempat lain isinya ayam.
export const jemuran: Buat = (d, usai) => {
  const { player: p, hud } = d, sudah = new Set<NamaIntip>(), Y = LETAK.yantoJemuran, yanto = d.orang('Mas Yanto'); const sini = sembunyi(d.s), dia = yanto && new Pemeran('Mas Yanto', yanto.c, yanto); let t = 0, nanti = 5, habis = false, dilihat: NamaIntip | null = null;
  let ayam: { c: Critter; t: number; arah: number } | null = null, bulu: Taburan | null = null;
  if (yanto) yanto.patuh = true; hud.toast('Mas Yanto sembunyi di sekitar sini', 3.4);
  const lepas = (n: NamaIntip) => { // hanya ayam
    sudah.add(n); const q = INTIP[n], arah = Math.atan2(p.pos.x - q.x, p.pos.z - q.z) + 0.7; ayam?.c.root.removeFromParent(); ayam = { c: new Critter('babon'), t: 0, arah }; ayam.c.root.position.set(q.x, 0.5, q.z); d.scene.add(ayam.c.root);
    bulu ??= new Taburan(d.scene, new THREE.PlaneGeometry(0.05, 0.1), 0xf3e6d0, 24, 2.4); bulu.lempar(q.x, 0.7, q.z, arah, 9, 1.4, 0); hewan('ayam_ribut', { x: q.x, y: 0.5, z: q.z }, 1, 5); sfx.guncang(0.4);
    p.vel.x += Math.sin(arah - 0.7) * 3.2; p.vel.z += Math.cos(arah - 0.7) * 3.2; hud.toast('Ternyata cuma ayam!', 2.4); // kaget, mundur selangkah
  };
  return {
    bebas: true, titik: null, // dicari sendiri lewat kaki, kain, dan bersinnya
    tombol: { get label() { return !p.riding && dilihat ? 'Intip' : p.riding ? (p.speed < 1.2 ? `Turun dari ${p.bike.jenis}` : null) : null; }, use() { if (p.riding) return p.naikTurun(); if (!dilihat || habis) return; if (dilihat !== sini) return lepas(dilihat); habis = true; kejaran.farel = { x: p.pos.x, z: p.pos.z }; usai(); } },
    update(dt) {
      if (habis) return; t += dt; dilihat = d.pelarian.aktif ? null : intipan(p.pos, sudah); /* selama ia masih berlari ke sana, belum ada yang bisa diintip */
      if (Math.hypot(p.pos.x - SPREI.x, p.pos.z - SPREI.z) > PERGI) { habis = true; return d.batal(); }
      if (!d.pelarian.aktif && (nanti -= dt) <= 0) { const b = bersin(t); nanti = b.jeda; sfx.bersin({ x: Y.x, y: 1.3, z: Y.z }, b.keras); hud.toast(t < 40 ? 'Hatsyi!' : 'HATSYIII!', 1.3); }
    },
    akhir(dt) {
      if (dia && yanto && !d.pelarian.aktif) { if (!dia.klip) dia.main(sini === 'sprei' ? 'jinjit' : 'jongkok'); dia.mood = 'kaget'; dia.update(dt, -1, (_, ke) => ke, true, yanto.c.root.position); }
      bulu?.update(dt); if (!ayam) return; ayam.t += dt; const { c, t: u, arah } = ayam, q = c.root.position, v = u < 0.5 ? 3 : 3.6 * Math.exp(-(u - 0.5) * 0.35);
      if (u > 6 || !c.near(Math.hypot(q.x - p.pos.x, q.z - p.pos.z))) { c.root.removeFromParent(); ayam = null; return; }
      q.x += Math.sin(arah) * v * dt; q.z += Math.cos(arah) * v * dt; if (resolveCircle(q, 0.22)) ayam.arah += dt * 5; q.y = Math.max(0, 0.5 + 1.6 * u - 6 * u * u); c.root.rotation.y = arah;
      const l = Math.sin(u * 22) * 0.7 * Math.min(1, v / 2); c.j.badan.set(0.12); c.j.kepala.set(Math.sin(u * 18) * 0.1); c.j.kakiL.set(l); c.j.kakiR.set(-l);
    },
    tutup() { ayam?.c.root.removeFromParent(); if (bulu) { bulu.mesh.removeFromParent(); bulu.mesh.geometry.dispose(); bulu.mesh.dispose(); } if (yanto) yanto.patuh = false; },
  };
};
