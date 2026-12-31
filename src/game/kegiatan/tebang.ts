import * as THREE from 'three';
import { mainkan, sfx } from '../../core/audio';
import { SUPRI } from '../../actors/warga';
import { terrainHeight, walkHeight } from '../../world/layout';
import { BATANG, bentukBatang, potongan } from '../kebunBambu';
import { HASIL, tebang, umurBatang } from '../layangAturan';
import { Pemeran, type Titik } from '../pemeran';
import { bersihkan, rakit, silinder } from './benda';
import type { Buat, Orang } from './jenis';

/** Lima ayunan arit, lalu batangnya roboh menjauhi Farel. */
const MULAI = 1.9, AYUN = 0.72, KALI = 5, ROBOH = MULAI + AYUN * KALI, LAMA = 1.5, SELESAI = ROBOH + LAMA + 3.6;
/** Arit Pak Supri. Gagangnya di titik nol, mata pisaunya melengkung ke +z. */
const arit = () => rakit([[silinder(0.017, 0.015, 0.2, 0, 0, 0, 8), 0x7a4a2a], [new THREE.TorusGeometry(0.13, 0.011, 4, 12, 2.7).scale(1, 1, 0.5).rotateY(-Math.PI / 2).translate(0, 0.2, 0.11), 0xc9d2d6]]);
/** Pak Supri yang menebang. Farel menunggu di jarak aman, dan Rizky berdiri di sebelahnya kalau sedang ikut. */
export const tebangBambu = (i: number, rizky: Orang | null, tersembunyi: (ya: boolean) => void): Buat => (d, usai) => {
  const p = d.player, h = d.hud, { x, z, aman } = BATANG[i], u = umurBatang(d.s, i)!, y0 = terrainHeight(x, z), l = Math.hypot(aman.x - x, aman.z - z), ax = (aman.x - x) / l, az = (aman.z - z) / l; if (p.riding) p.toggleBike(); tersembunyi(true);
  // berdiri di samping batangnya, tidak di arah robohnya dan tidak di antara Farel dan batang
  const S = { x: x + ax * 0.28 + az * 0.62, z: z + az * 0.28 - ax * 0.62 }, supri = d.tamu('Pak Supri', SUPRI, S, Math.atan2(x - S.x, z - S.z)); Object.assign(supri, { patuh: true, dipegang: true });
  const aku = new Pemeran('Farel', p.char, null), dia = new Pemeran('Pak Supri', supri.c, supri), teman = rizky && new Pemeran('Rizky', rizky.c, rizky), yaw = Math.atan2(-ax, -az), batang = bentukBatang(u), alat = arit(), bawa = potongan(u); batang.position.set(x, y0, z); batang.rotation.y = i * 1.7; const tegak = batang.quaternion.clone(); d.scene.add(batang, alat, bawa); bawa.visible = false;
  if (rizky) Object.assign(rizky, { x: aman.x - az * 0.8, z: aman.z + ax * 0.8, yaw, ke: undefined, patuh: true, dipegang: true });
  const sumbu = new THREE.Vector3(-az, 0, ax), putar = new THREE.Quaternion(), V = new THREE.Vector3(), W = new THREE.Vector3(), kena: Titik = [x, y0 + 0.45, z], ujung: [number, number, number] = [x, y0 + 1.4, z]; let t = 0, pukul = 0, getar = 0, jatuh = false, hasil = false, selesai = false;
  const kepala = (q: Titik, v: THREE.Vector3) => (typeof q !== 'string' ? v.set(...q) : (q === 'Farel' ? p.char : q === 'Rizky' && rizky ? rizky.c : supri.c).kepala(v)); aku.lihat = ujung; dia.lihat = 'Farel'; if (teman) teman.lihat = ujung; h.gumam('Pak Supri', 'Berdiri di situ saja, Le. Jangan maju-maju.', 2.6); dia.main('tunjuk');
  return {
    bebas: false, terus: true, fov: 46,
    update(dt) {
      t += dt; getar = Math.max(0, getar - dt * 3); const k = Math.floor((t - MULAI) / AYUN + 0.42); if (t > MULAI && k > pukul && pukul < KALI) { pukul++; getar = 1; mainkan('klik', { vol: 0.8, laju: 0.42 + Math.random() * 0.08 }); sfx.sapu(); }
      if (t > ROBOH && !jatuh) { jatuh = true; h.gumam('Pak Supri', 'Awas, roboh!', 1.6); mainkan('langkah_rumput_lari', { vol: 1, laju: 0.5 }); aku.main('kaget'); }
      if (t > ROBOH + LAMA && !hasil) { hasil = true; tebang(d.s, i); sfx.guncang(0.8); mainkan('langkah_rumput_lari', { vol: 1, laju: 0.7 }); h.gumam('Pak Supri', HASIL[u], 3.2); dia.main('angguk'); aku.main(u === 'p' ? 'jingkrak' : 'angguk'); dia.lihat = 'Farel'; aku.lihat = 'Pak Supri'; if (teman) teman.lihat = 'Farel'; }
      if (t > SELESAI && !selesai) { selesai = true; h.fade('Bambunya dibawa pulang', () => usai(u), 0.6); }
    },
    akhir(dt) {
      p.pos.set(aman.x, walkHeight(aman.x, aman.z), aman.z); p.yaw = yaw; p.char.root.position.copy(p.pos); p.char.root.rotation.set(0, yaw, 0);
      const f = Math.min(1, Math.max(0, (t - ROBOH) / LAMA)), sudut = f < 1 ? f ** 2.6 * 1.52 : 1.52 - Math.abs(Math.sin((t - ROBOH - LAMA) * 9)) * 0.03 * Math.max(0, 1 - (t - ROBOH - LAMA) * 2); putar.setFromAxisAngle(sumbu, sudut + Math.sin(t * 38) * 0.006 * getar); batang.quaternion.copy(putar).multiply(tegak); batang.visible = !hasil || t < ROBOH + LAMA + 1.4; ujung[0] = x - ax * Math.sin(sudut) * 3; ujung[1] = y0 + 0.4 + Math.cos(sudut) * 1.6; ujung[2] = z - az * Math.sin(sudut) * 3;
      // tangan kanannya mengayun arit ke pangkal batang
      const a = t > MULAI - 0.5 && t < ROBOH ? 1 : 0, fase = ((t - MULAI) / AYUN + 0.42) % 1, maju = fase < 0.42 ? (fase / 0.42) ** 2 : 1 - (fase - 0.42) / 0.58; if (a && !dia.klip) dia.main('merendah'); else if (!a && dia.klip === 'merendah') dia.main(null); if (a) dia.lihat = kena;
      dia.raihKe = a; dia.tuju = (v) => v.set(S.x + (x - S.x) * (0.35 + 0.4 * maju) + ax * 0.34 * (1 - maju), y0 + 0.5 + 0.55 * (1 - maju), S.z + (z - S.z) * (0.35 + 0.4 * maju) + az * 0.34 * (1 - maju));
      dia.update(dt, -1, kepala, true, V); supri.c.genggam('R'); supri.c.telapakTangan('R', alat.position); alat.rotation.set(a ? 0.5 + 0.9 * maju : 0.2, supri.yaw, 0, 'YXZ'); if (teman) teman.update(dt, -1, kepala, true, V);
      aku.raihKe = 0; aku.update(dt, -1, kepala, true, V); bawa.visible = hasil && t > ROBOH + LAMA + 1.4; if (bawa.visible) { bawa.position.set(S.x + ax * 0.5, y0 + 0.55, S.z + az * 0.5); bawa.rotation.set(0, 0, 0.25); }
    },
    kamera(c, lihat, dt) { const k = t < 0.1 ? 1 : Math.min(1, dt * 2.5), n = Math.min(1, Math.max(0, (t - ROBOH - LAMA) * 0.8)); c.position.lerp(V.set(aman.x + ax * 1.7 - az * (1.5 - n), y0 + 1.75, aman.z + az * 1.7 + ax * (1.5 - n)), k); lihat.lerp(W.set(x + ax * 1.4, y0 + 1.15 + (jatuh ? 0 : 0.5), z + az * 1.4), k); return true; },
    tutup() {
      tersembunyi(false); h.gumam(null); h.prompt(null); p.char.usaiEkspresi(); d.pamitkan('Pak Supri'); rizky?.c.usaiEkspresi(); bersihkan(batang, alat, bawa); p.teleport(aman.x, aman.z); p.yaw = yaw; d.input.yaw = yaw + Math.PI; d.luncur();
    },
  };
};
