import * as THREE from 'three';
import { sfx } from '../../core/audio';
import { wrap } from '../../actors/player';
import { walkHeight, type P2 } from '../../world/layout';
import { Pemeran, type Titik } from '../pemeran';
import type { Buat } from './jenis';

/** Farel berjalan ke depan pintu, mengetuk tiga kali, lalu mundur supaya pintunya bisa dibuka. */
export interface Ketukan { dekat: P2; mundur: P2; /** Menghadap pintu. */ yaw: number; kata: string | null }
/** Kapan buku jarinya mengenai pintu di gerakan `ketuk` (detik). */
const BUNYI = [0.42, 0.7, 0.98], LAMA = 1.5;
export const ketukPintu = (q: Ketukan): Buat => (d, usai) => {
  const p = d.player, aku = new Pemeran('Farel', p.char, null), lihat: Titik = [q.dekat.x + Math.sin(q.yaw) * 2, walkHeight(q.dekat.x, q.dekat.z) + 1.25, q.dekat.z + Math.cos(q.yaw) * 2]; let fase: 'maju' | 'ketuk' | 'mundur' = 'maju', t = 0, bunyi = 0;
  const jalan = (ke: P2, mundur: boolean, lalu: () => void) => { let k = 0; p.kendali = (dt) => {
    const dx = ke.x - p.pos.x, dz = ke.z - p.pos.z, l = Math.hypot(dx, dz), v = Math.min(mundur ? 1.1 : 1.6, 0.4 + l * 4); k += dt;
    if (l < 0.06 || k > 4) { p.kendali = null; p.speed = 0; p.pose = 'diam'; p.sync(dt); return lalu(); }
    p.pos.x += (dx / l) * Math.min(l, v * dt); p.pos.z += (dz / l) * Math.min(l, v * dt); p.pos.y += (walkHeight(p.pos.x, p.pos.z) - p.pos.y) * Math.min(1, dt * 16);
    p.yaw += wrap((mundur || l < 0.15 ? q.yaw : Math.atan2(dx, dz)) - p.yaw) * Math.min(1, dt * 10); p.speed = v; p.pose = v > 0.5 ? 'jalan' : 'diam'; p.sync(dt);
  }; };
  const berdiri = () => { p.kendali = (dt) => { p.yaw += wrap(q.yaw - p.yaw) * Math.min(1, dt * 10); p.speed = 0; p.pose = 'diam'; p.sync(dt); }; };
  jalan(q.dekat, false, () => { fase = 'ketuk'; t = 0; berdiri(); aku.main('ketuk'); });
  return {
    bebas: false,
    update(dt) {
      t += dt; if (fase !== 'ketuk') return; while (bunyi < BUNYI.length && t >= BUNYI[bunyi]) { sfx.ketuk(); bunyi++; }
      if (t > LAMA) { fase = 'mundur'; if (q.kata) d.hud.gumam('Farel', q.kata, 2.4); jalan(q.mundur, true, () => usai('sudah')); }
    },
    akhir(dt) { if (fase === 'maju') return; aku.lihat = lihat; aku.update(dt, -1, (o, v: THREE.Vector3) => (typeof o === 'string' ? p.char.kepala(v) : v.set(o[0], o[1], o[2])), true, p.pos, fase === 'mundur'); },
    tutup() { p.kendali = null; p.char.usaiEkspresi(); },
  };
};
