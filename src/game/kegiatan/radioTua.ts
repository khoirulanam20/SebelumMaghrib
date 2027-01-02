import type * as THREE from 'three';
import { sfx } from '../../core/audio';
import { wrap } from '../../actors/player';
import { walkHeight, type P2 } from '../../world/layout';
import { Pemeran, type Titik } from '../pemeran';
import type { Buat } from './jenis';

/** Farel berjongkok di depan radio tua: menepuknya, atau membuka tutup baterainya. Sesudahnya ia berdiri dan berbalik ke pemiliknya. */
const SAMPAI = 0.5, BALIK = 0.6, LAMA = { pukul: 1.6, buka: 2.8 } as const;
export const utakAtik = (radio: THREE.Object3D, cara: keyof typeof LAMA, siapa: P2 | null): Buat => (d, usai) => {
  const p = d.player, aku = new Pemeran('Farel', p.char, null), lihat: Titik = [radio.position.x, radio.position.y + 0.1, radio.position.z]; let t = -1, sabar = 0, bunyi = 0;
  p.kendali = (dt) => {
    const dx = radio.position.x - p.pos.x, dz = radio.position.z - p.pos.z, l = Math.hypot(dx, dz), v = t < 0 && l > SAMPAI + 0.02 && (sabar += dt) < 4 ? 1.4 : 0; if (v) { const q = Math.min(l - SAMPAI, v * dt); p.pos.x += (dx / l) * q; p.pos.z += (dz / l) * q; } else if (t < 0) { t = 0; aku.main(cara === 'pukul' ? 'jongkok' : 'pungut'); }
    p.pos.y += (walkHeight(p.pos.x, p.pos.z) - p.pos.y) * Math.min(1, dt * 16); const balik = t > LAMA[cara] && siapa; p.yaw += wrap((balik ? Math.atan2(balik.x - p.pos.x, balik.z - p.pos.z) : Math.atan2(dx, dz)) - p.yaw) * Math.min(1, dt * 10); p.speed = v; p.pose = v ? 'jalan' : 'diam'; p.sync(dt);
  };
  return {
    bebas: false,
    update(dt) { if (t < 0) return; t += dt; const saat = cara === 'pukul' ? [0.7, 1] : [0.8, 1.9]; while (bunyi < 2 && t >= saat[bunyi]) { cara === 'pukul' ? sfx.ketuk() : sfx.blip(); bunyi++; } if (t > LAMA[cara] && aku.klip) aku.main(null); if (t > LAMA[cara] + BALIK) usai('selesai'); },
    akhir(dt) { aku.lihat = lihat; aku.tuju = (v) => v.set(radio.position.x, radio.position.y + 0.2 + (cara === 'pukul' ? 0.1 * Math.abs(Math.sin(t * 10)) : 0), radio.position.z); aku.raihKe = t > 0.25 && t < LAMA[cara] - 0.3 ? 1 : 0; aku.update(dt, -1, (o, v) => (typeof o === 'string' ? p.char.kepala(v) : v.set(o[0], o[1], o[2])), true, p.pos, t < 0); },
    tutup() { p.kendali = null; p.char.usaiEkspresi(); },
  };
};
