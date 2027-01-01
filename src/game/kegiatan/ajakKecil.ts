import * as THREE from 'three';
import { sfx } from '../../core/audio';
import { wrap } from '../../actors/player';
import type { NamaKlip } from '../../actors/gerak';
import { walkHeight, type P2 } from '../../world/layout';
import { MASAK, KALENG } from '../ketukAturan';
import { Pemeran, type Titik } from '../pemeran';
import type { Buat, Orang } from './jenis';

// Permainan kecil bersama teman yang diajak dari rumahnya: masak-masakan di halaman Nabila, dan mencari kaleng bersama Dafa.
const mata = (p: { char: { kepala(v: THREE.Vector3): THREE.Vector3 } }, n: Orang) => (q: Titik, v: THREE.Vector3) => (typeof q !== 'string' ? v.set(q[0], q[1], q[2]) : (q === 'Farel' ? p.char : n.c).kepala(v));

/** `di` = tungku mainannya, `farel` = tempat Farel jongkok di seberang Nabila. */
export const masakMasakan = (n: Orang, di: P2, farel: P2): Buat => (d, usai) => {
  const p = d.player, aku = new Pemeran('Farel', p.char, null), dia = new Pemeran('Nabila', n.c, n), titik = mata(p, n), lihat: Titik = [di.x, walkHeight(di.x, di.z) + 0.2, di.z]; let fase: 'jalan' | 'pilih' | 'main' = 'jalan', i = 0, t = 0, jawab = false;
  n.patuh = true; n.ke = undefined; n.yaw = Math.atan2(di.x - n.x, di.z - n.z); const KLIP: NamaKlip[] = ['pungut', 'jongkok', 'terimaRendah'];
  // dari arah Nabila ia memutar dulu, tidak menembus Nabila atau tungkunya
  const sx = farel.x - n.x, sz = farel.z - n.z, ls = Math.hypot(sx, sz) || 1, sisi = (p.pos.x - n.x) * -sz + (p.pos.z - n.z) * sx >= 0 ? 1 : -1, putar = [n, farel].map((q) => ({ x: q.x + ((-sz / ls) * sisi) * 0.85, z: q.z + ((sx / ls) * sisi) * 0.85 })); let lewat = (p.pos.x - farel.x) * sx + (p.pos.z - farel.z) * sz < -0.3 ? putar : [];
  p.kendali = (dt) => {
    if (lewat.length && Math.hypot(lewat[0].x - p.pos.x, lewat[0].z - p.pos.z) < 0.25) lewat = lewat.slice(1);
    const ke = lewat[0] ?? farel, dx = ke.x - p.pos.x, dz = ke.z - p.pos.z, l = Math.hypot(dx, dz), maju = fase === 'jalan' && l > 0.08, v = maju ? Math.min(1.7, 0.4 + l * 3) : 0; t += dt; if (fase === 'jalan' && ((l <= 0.08 && !lewat.length) || t > 9)) { fase = 'pilih'; t = 0; }
    if (maju) { p.pos.x += (dx / l) * Math.min(l, v * dt); p.pos.z += (dz / l) * Math.min(l, v * dt); } p.pos.y += (walkHeight(p.pos.x, p.pos.z) - p.pos.y) * Math.min(1, dt * 16); const hadap = maju ? Math.atan2(dx, dz) : Math.atan2(di.x - p.pos.x, di.z - p.pos.z);
    p.yaw += wrap(hadap - p.yaw) * Math.min(1, dt * 9); p.speed = v; p.pose = v > 0.5 ? 'jalan' : 'diam'; p.sync(dt);
  };
  return {
    bebas: false,
    update(dt) {
      if (fase === 'jalan') return; if (fase === 'pilih') { aku.main(null); d.hud.prompt(MASAK[i].label); if (!d.input.hit('interaksi')) return; d.hud.prompt(null); fase = 'main'; t = 0; jawab = false; aku.main(KLIP[i]); dia.main('jongkok'); dia.mood = 'senang'; sfx.blip(); d.hud.gumam('Nabila', MASAK[i].teman, 3); return; }
      const { farel: kata } = MASAK[i], akhir = kata ? 6 : 3.2; if (kata && !jawab && t > 3.2) { jawab = true; aku.main('angguk'); dia.main('tertawa'); d.hud.gumam('Farel', kata, 2.8); }
      if (t < akhir) return; dia.main(null); if (++i >= MASAK.length) return usai('selesai'); fase = 'pilih'; t = 0; void dt;
    },
    akhir(dt) { aku.lihat = fase === 'jalan' ? null : lihat; dia.lihat = fase === 'main' ? lihat : 'Farel'; aku.update(dt, -1, titik, true, p.pos, fase === 'jalan'); dia.update(dt, -1, titik, true, p.pos, false); },
    berhenti: () => usai(),
    tutup() { p.kendali = null; n.patuh = false; d.hud.prompt(null); p.char.usaiEkspresi(); n.c.usaiEkspresi(); },
  };
};

/** Jarak kaleng dari badan waktu jongkok (m), dan lamanya mengambil satu (detik). */
const RAIH = 0.36, LAMA = 1.7;
/** Tiga kaleng bekas di sekitar tempat itu. Farel berkeliling sendiri, Dafa menunggu sambil menunjuk. */
export const cariKaleng = (n: Orang, kaleng: THREE.Object3D[]): Buat => (d, usai) => {
  const p = d.player, aku = new Pemeran('Farel', p.char, null), dia = new Pemeran('Dafa', n.c, n), titik = mata(p, n), sisa = [...kaleng]; let ambil: THREE.Object3D | null = null, t = 0, dapat = 0, akhir = 0, besar = 1, sabar = 0;
  /** Melangkah sampai kalengnya terjangkau tangan; t < 0 selama melangkah. */
  const maju = (dt: number) => { const k = ambil!, dx = k.position.x - p.pos.x, dz = k.position.z - p.pos.z, l = Math.hypot(dx, dz), v = t < 0 && l > RAIH + 0.01 && (sabar += dt) < 2.5 ? 1.3 : 0; if (v) { const q = Math.min(l - RAIH, v * dt); p.pos.x += (dx / l) * q; p.pos.z += (dz / l) * q; } else if (t < 0) { t = 0; aku.main('pungut'); } p.pos.y += (walkHeight(p.pos.x, p.pos.z) - p.pos.y) * Math.min(1, dt * 16); if (t < 0.5) p.yaw += wrap(Math.atan2(dx, dz) - p.yaw) * Math.min(1, dt * 10); p.speed = v; p.pose = v ? 'jalan' : 'diam'; p.sync(dt); };
  n.patuh = true; n.ke = undefined; d.hud.toast('Ada tiga kaleng bekas di sekitar sini.', 3); const dekat = () => sisa.find((k) => Math.hypot(k.position.x - p.pos.x, k.position.z - p.pos.z) < 1.3);
  return {
    bebas: true, titik: null,
    get tombol() { return { label: !ambil && !akhir && !p.riding && dekat() ? 'Ambil kaleng' : null, use: () => { const k = dekat(); if (!k || p.aksi || ambil) return; ambil = k; t = -1; sabar = 0; besar = k.scale.x; p.kendali = maju; } }; },
    update(dt) {
      n.yaw = Math.atan2(p.pos.x - n.x, p.pos.z - n.z); if (akhir) { if ((akhir -= dt) <= 0) usai('selesai'); return; } if (Math.hypot(n.x - p.pos.x, n.z - p.pos.z) > 32) return usai();
      if (!ambil || t < 0) return; const lalu = t; t += dt; if (lalu < 0.75 && t >= 0.75) aku.main('pamer'); if (t < LAMA) return;
      ambil.visible = false; ambil.scale.setScalar(besar); sisa.splice(sisa.indexOf(ambil), 1); ambil = null; p.kendali = null; aku.main(null); sfx.coin(); dia.mood = 'senang'; dia.main(dapat === KALENG.length - 1 ? 'sorak' : 'tunjuk'); d.hud.gumam('Dafa', KALENG[dapat++], 3.4); if (!sisa.length) akhir = 3.6;
    },
    akhir(dt) { dia.lihat = 'Farel'; dia.update(dt, -1, titik, true, p.pos, false); if (!ambil) return; aku.lihat = [ambil.position.x, ambil.position.y, ambil.position.z]; aku.update(dt, -1, titik, true, p.pos, t < 0);
      // terangkat bersama tangannya, lalu masuk tas
      if (t > 0.5) { p.char.telapakTangan('R', ambil.position); ambil.position.y -= 0.03; ambil.scale.setScalar(besar * Math.min(1, Math.max(0.05, (LAMA - t) / 0.25))); } },
    berhenti: () => usai(),
    tutup() { p.kendali = null; if (ambil) { ambil.visible = false; ambil.scale.setScalar(besar); } n.patuh = false; p.char.usaiEkspresi(); n.c.usaiEkspresi(); },
  };
};
