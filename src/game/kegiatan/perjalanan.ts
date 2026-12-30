import * as THREE from 'three';
import { Loop, hewan, sfx } from '../../core/audio';
import { Critter } from '../../actors/critter';
import { wrap } from '../../actors/player';
import { YANTO, makeVehicle } from '../../actors/vehicles';
import { resolveCircle } from '../../world/collision';
import { DESA, HALTE, MELATI, PLACES, padaJalan, walkHeight, type P2 } from '../../world/layout';
import { dekatDi } from '../../world/jalur.ts';
import { Taburan, bersihkan, sandal } from './benda';
import type { Buat } from './jenis';

const jepit = THREE.MathUtils.clamp;
/** Dibonceng Mas Yanto dari halte sampai depan rumah Mbah. */
export const ojek: Buat = (d, usai) => {
  const titik: P2[] = [], dari = dekatDi(DESA, HALTE.x, HALTE.z).s, belok = dekatDi(DESA, MELATI.x[0], MELATI.z[0]).s, rumah = dekatDi(MELATI, PLACES.rumah.x, PLACES.rumah.z).s;
  // lajur kiri di jalan desa, lalu Gang Melati sampai jembatan rumah Mbah
  for (let s = dari; s < belok - 3; s += 1.5) titik.push(padaJalan(DESA, s, -1.3));
  for (let s = 3; s <= rumah; s += 1.5) titik.push(padaJalan(MELATI, s, -0.4));
  const jalur = new THREE.CatmullRomCurve3(titik.map((q) => new THREE.Vector3(q.x, 0, q.z)), false, 'centripetal'), panjang = jalur.getLength();
  const motor = makeVehicle('motor', 0x2b7a5c, YANTO), { g } = motor, mesin = new Loop('motor', { ref: 5 }); d.scene.add(g);
  const p = d.player, a = new THREE.Vector3(), b = new THREE.Vector3(); let u = 0, v = 0, y = 0, putar = 0, selesai = false, bicara = false, yaw = Math.atan2(titik[1].x - titik[0].x, titik[1].z - titik[0].z);
  if (p.riding) p.toggleBike();
  return {
    bebas: false, terus: true,
    update(dt) {
      // pelan sebelum tikungan: makin tajam belokan di depannya, makin rendah lajunya
      const sisa = panjang - u, arah = (s: number) => { jalur.getPointAt(jepit(s / panjang, 0, 0.998), a); jalur.getPointAt(jepit((s + 1.5) / panjang, 0.002, 1), b); return Math.atan2(b.x - a.x, b.z - a.z); }, tajam = Math.abs(wrap(arah(u + 5) - arah(u + 1))) / 4;
      const target = Math.min(6.8, Math.sqrt(4.2 / Math.max(tajam, 0.05)), Math.max(0, sisa * 1.4)); v += (target - v) * Math.min(1, dt * (target < v ? 2.4 : 1.3)); u = Math.min(panjang, u + v * dt);
      jalur.getPointAt(u / panjang, a); jalur.getPointAt(Math.min(1, (u + 1.2) / panjang), b); const yaw0 = yaw, y0 = y; if (sisa > 1.5) yaw += wrap(Math.atan2(b.x - a.x, b.z - a.z) - yaw) * Math.min(1, dt * 8); if (dt > 0) putar += ((yaw - yaw0) / dt - putar) * Math.min(1, dt * 8);
      y += (walkHeight(a.x, a.z) - y) * Math.min(1, dt * 14); g.position.set(a.x, y, a.z); g.rotation.set(0, yaw, 0); motor.maju(dt, v, { putar, naik: y - y0 }); for (const o of motor.orang) o.detail(1);
      mesin.atur(0.35 + 0.3 * (v / 6.8), 0.75 + 0.5 * (v / 6.8), g.position);
      if (!bicara && u > 9) { bicara = true; d.hud.say([['Farel', 'Mas, rumah Mbah masih jauh, ya?'], ['Mas Yanto', 'Anggap aja bayar utang. Eh... jangan bilang Mbah, ya.']]); }
      if (!selesai && sisa < 0.6 && !d.hud.pembicara) { selesai = true; d.hud.fade('', () => { usai(); p.teleport(PLACES.rumah.x, PLACES.rumah.z + 1.4); p.yaw = Math.PI; d.input.yaw = 0.35; }); }
    },
    akhir() { p.pos.set(a.x, y, a.z); p.yaw = yaw; motor.badan.updateWorldMatrix(true, false); motor.badan.localToWorld(p.char.root.position.set(0, 0.24, -0.52)); motor.badan.getWorldQuaternion(p.char.root.quaternion); p.char.dibonceng(); },
    kamera(c, lihat) {
      // mula-mula dari samping depan, lalu pelan-pelan ke belakang motor
      const t = Math.min(1, u / panjang), putaran = yaw + THREE.MathUtils.lerp(0.75, 2.75, THREE.MathUtils.smoothstep(t, 0.05, 0.6)), jauh = 3.9;
      c.position.set(a.x + Math.sin(putaran) * jauh, y + 1.75, a.z + Math.cos(putaran) * jauh); lihat.set(a.x, y + 0.95, a.z); return true;
    },
    tutup() { mesin.henti(); motor.buang(); },
  };
};

/** Dikejar ayam jago galak di jalan menuju balai desa. */
export const dikejar: Buat = (d, usai) => {
  const c = new Critter('jago'), q = c.root.position, p = d.player, bulu = new Taburan(d.scene, new THREE.PlaneGeometry(0.05, 0.1), 0xf3e6d0, 40, 2.4), rumah = { x: 0, z: 0 };
  // muncul di samping depan, supaya terlihat datangnya
  const arah = p.yaw + 0.9; q.set(p.pos.x + Math.sin(arah) * 7, 0, p.pos.z + Math.cos(arah) * 7); resolveCircle(q, 0.25); Object.assign(rumah, { x: q.x, z: q.z }); d.scene.add(c.root);
  let t = 0, patuk = 0, jeda = 0.6, pulang = 0, yaw = arah + Math.PI;
  hewan('jago', q, 1, 9); d.hud.gumam('Farel', 'Eh, eh, ayamnya ngejar! MBAAAH!', 3.6); d.hud.toast('Lari!', 2);
  return {
    bebas: true,
    update(dt) {
      t += dt; jeda -= dt; bulu.update(dt);
      const ke = pulang ? rumah : p.pos, dx = ke.x - q.x, dz = ke.z - q.z, l = Math.hypot(dx, dz) || 1, laju = pulang ? 2.4 : jeda > 0 ? 0.6 : Math.min(5.2, 3.9 + t * 0.12);
      if (l > 0.45) { q.x += (dx / l) * laju * dt; q.z += (dz / l) * laju * dt; } resolveCircle(q, 0.2); q.y = walkHeight(q.x, q.z) + Math.abs(Math.sin(t * 17)) * 0.12;
      yaw += wrap(Math.atan2(dx, dz) - yaw) * Math.min(1, dt * 9); c.root.rotation.y = yaw; c.near(4);
      const ayun = Math.sin(t * 25) * 0.8; c.j.kakiL.set(ayun); c.j.kakiR.set(-ayun); c.j.badan.set(0.18); c.j.kepala.set(jeda > 0 ? 0.9 : 0.1);
      if (!pulang && jeda <= 0 && l < 0.7) {
        jeda = 1.5; patuk++; hewan('ayam_ribut', q, 1, 4); sfx.guncang(1.2); bulu.lempar(q.x, q.y + 0.5, q.z, yaw, 9, 1.6, walkHeight(q.x, q.z)); p.vel.x += (dx / l) * 4.5; p.vel.z += (dz / l) * 4.5;
        d.hud.toast(['Aduh! Dipatuk!', 'Lagi?!', 'Betismu merah semua!'][Math.min(patuk - 1, 2)], 1.4);
      }
      if (!pulang && (t > 11 || l > 15)) { pulang = t; d.hud.toast(patuk ? 'Ayamnya bosan sendiri. Bajumu penuh bulu.' : 'Ayamnya nyerah! Tapi bulunya nempel semua.', 3.2); }
      if (pulang && t > pulang + 2.4) usai();
    },
    tutup() { c.root.removeFromParent(); bulu.buang(); },
  };
};

/** Tendangan pertama Farel: bolanya pelan, sandalnya jauh. */
export const tendang: Buat = (d, usai) => {
  const m = sandal(), v = new THREE.Vector3(), putar = new THREE.Vector3(); let t = -1, mendarat = false;
  m.visible = false; d.scene.add(m); d.ball.taruh(PLACES.bola.x, PLACES.bola.z);
  d.ball.saatTendang = () => {
    if (t >= 0) return; t = 0; const p = d.player, y = p.yaw; d.ball.lemah();
    m.visible = true; m.position.set(p.pos.x + Math.sin(y) * 0.3, p.pos.y + 0.25, p.pos.z + Math.cos(y) * 0.3); v.set(Math.sin(y) * 2.6, 8.2, Math.cos(y) * 2.6); putar.set(11, 3, 5); p.char.sandalSebelah(true); p.char.mood = 'kaget';
  };
  return {
    bebas: true,
    update(dt) {
      if (t < 0) { // bola yang terlalu jauh digulirkan balik
        if (Math.hypot(d.ball.pos.x - PLACES.bola.x, d.ball.pos.z - PLACES.bola.z) > 1.5) d.ball.taruh(PLACES.bola.x, PLACES.bola.z); return;
      }
      t += dt; if (!mendarat) { v.y -= 9.8 * dt; m.position.addScaledVector(v, dt); m.rotation.x += putar.x * dt; m.rotation.y += putar.y * dt; m.rotation.z += putar.z * dt; }
      const g = walkHeight(m.position.x, m.position.z) + 0.02; if (!mendarat && m.position.y < g) { mendarat = true; m.position.y = g; m.rotation.set(0, 1.2, 0); sfx.guncang(0.8); }
      if (t > 1.05) usai(); // sandalnya masih di udara: jatuhnya dilanjutkan cutscene
    },
    kamera(c, lihat, dt) {
      if (t < 0) return false; const p = d.player; lihat.lerp(m.position, Math.min(1, dt * 9)); c.position.lerp(new THREE.Vector3(p.pos.x - Math.sin(p.yaw) * 4, p.pos.y + 1.1, p.pos.z - Math.cos(p.yaw) * 4), Math.min(1, dt * 5)); return true;
    },
    tutup() { d.ball.saatTendang = undefined; d.player.char.mood = null; bersihkan(m); },
  };
};
