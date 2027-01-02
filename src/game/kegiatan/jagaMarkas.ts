import { wrap } from '../../actors/player';
import { sfx } from '../../core/audio';
import type { P2 } from '../../world/layout';
import { LAYANGAN, mk } from '../jalurAturan';
import type { Buat, Orang } from './jenis';

// Menjaga markas: ada yang mengendap-endap dari balik bambu. Farel menghampirinya lalu mencegatnya. Yang terlambat diberi tahu Dafa.
type Endap = Orang & { gerak?: { pose: 'jalan' | 'lari' | 'diam'; laju: number } };
/** Detik sebelum daunnya bunyi, lama mengintip, jarak mencegat (m), dan sejauh ini Farel dianggap pergi. */
const SEPI = 3.2, INTIP = 3.5, CEGAT = 2.4, PERGI = 32, MENGENDAP = 1.05;

export const jagaMarkas: Buat = (d, usai) => {
  const { player: p, hud } = d, o = d.orang('Anak kecil') as Endap | undefined; let fase: 'sepi' | 'endap' | 'intip' | 'beku' | 'cegat' | 'habis' = 'sepi', t = 0, ke = 0, daun = 0, sebut = 0; if (o) o.patuh = o.dipegang = true;
  const jauh = () => (o ? Math.hypot(o.x - p.pos.x, o.z - p.pos.z) : 99), hadap = (k: P2, dt: number) => { o!.yaw += wrap(Math.atan2(k.x - o!.x, k.z - o!.z) - o!.yaw) * Math.min(1, dt * 7); }, diam = () => { if (o) o.gerak = { pose: 'diam', laju: 1 }; };
  const bisa = () => fase !== 'sepi' && fase !== 'cegat' && fase !== 'habis' && jauh() < CEGAT;
  return {
    bebas: true,
    tombol: { get label() { return bisa() ? (p.riding ? (p.speed < 1.2 ? `Turun dari ${p.bike.jenis}` : null) : 'Cegat') : null; }, use() { if (!bisa()) return; if (p.riding) return p.naikTurun(); fase = 'cegat'; t = 0; diam(); p.kendali = (dt) => { p.yaw += wrap(Math.atan2(o!.x - p.pos.x, o!.z - p.pos.z) - p.yaw) * Math.min(1, dt * 9); p.speed = 0; p.pose = 'diam'; p.sync(dt); }; } },
    update(dt) {
      if (fase === 'habis') return; t += dt; const pusat = mk(0, 3); if (Math.hypot(p.pos.x - pusat.x, p.pos.z - pusat.z) > PERGI) { fase = 'habis'; return d.batal(); } if (!o) { if (t > 1) { fase = 'habis'; usai(); } return; }
      if (fase === 'sepi') { if (t > SEPI) { fase = 'endap'; t = 0; hud.gumam('Dafa', 'Sst. Ada yang bunyi di bambu.', 3.2); } return; }
      if (fase === 'endap') {
        if ((daun -= dt) <= 0) { daun = 1.5; if (jauh() < 16) sfx.sapu(); } const k = LAYANGAN.jalur[ke], x = k.x - o.x, z = k.z - o.z, l = Math.hypot(x, z), v = Math.min(l, MENGENDAP * dt);
        if (l < 0.08) { diam(); if (ke === LAYANGAN.jalur.length - 1) { fase = 'beku'; t = 0; } else { if (ke === LAYANGAN.intip) { fase = 'intip'; t = 0; } ke++; } return; } o.x += (x / l) * v; o.z += (z / l) * v; hadap(k, dt); o.gerak = { pose: 'jalan', laju: MENGENDAP }; return;
      }
      if (fase === 'intip') { hadap(p.pos, dt); if (t > INTIP) { fase = 'endap'; t = 0; } return; }
      if (fase === 'beku') { hadap(p.pos, dt); if (t > 0.6 && !sebut) { sebut = 1; hud.gumam('Dafa', 'Rel! Itu, dekat papan!', 3.2); } if (t > 16 && sebut === 1) { sebut = 2; hud.gumam('Dafa', 'Rel! Itu, dekat papan!', 3.2); } return; }
      if (fase === 'cegat') { hadap(p.pos, dt); if (t > 0.45) { fase = 'habis'; usai(); } }
    },
    tutup() { p.kendali = null; if (o) { o.patuh = o.dipegang = false; o.gerak = undefined; } },
  };
};
