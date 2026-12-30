import * as THREE from 'three';
import { sfx } from '../../core/audio';
import { soft } from '../../core/materials';
import { PLACES, walkHeight } from '../../world/layout';
import { Taburan, bersihkan, sapuLidi } from './benda';
import type { Buat } from './jenis';

const BAWAH = new THREE.Vector3(0, -1, 0);
const TUMPUK = 6, DAUN = 14, PUSAT = PLACES.sapu, JADI = 0.75;
/** Menyapu halaman: daun didorong dari pojok ke tengah. Sapunya bergerak sendiri selama Farel berjalan. */
export const sapu: Buat = (d, usai) => {
  const n = TUMPUK * DAUN, bentuk = new THREE.CircleGeometry(0.075, 5).scale(1, 0.6, 1).rotateX(-Math.PI / 2);
  const m = new THREE.InstancedMesh(bentuk, soft({ side: THREE.DoubleSide }), n), o = new THREE.Object3D(), warna = [0xb5762f, 0xd29a3e, 0x8d5a2b, 0xa8a03f].map((w) => new THREE.Color(w));
  const daun = Array.from({ length: n }, (_, i) => {
    const t = Math.floor(i / DAUN), sisi = t % 2 ? 1 : -1, a = i * 2.4, r = Math.sqrt((i % DAUN) / DAUN) * 0.42; m.setColorAt(i, warna[i % 4]);
    return { x: PUSAT.x + sisi * (1.5 + Math.floor(t / 2) * 0.95) + Math.cos(a) * r, z: PUSAT.z + (t % 3 - 1) * 0.35 + Math.sin(a) * r * 0.7, r: i * 1.9 };
  });
  const cincin = new THREE.Mesh(new THREE.RingGeometry(JADI - 0.05, JADI, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xfff1c2, transparent: true, opacity: 0.55, depthWrite: false }));
  cincin.position.set(PUSAT.x, walkHeight(PUSAT.x, PUSAT.z) + 0.03, PUSAT.z); m.castShadow = false; m.receiveShadow = true; m.frustumCulled = false;
  const alat = sapuLidi(); d.scene.add(m, cincin, alat);
  const kiri = new THREE.Vector3(); let t = 0, bunyi = 0, selesai = 0; const p = d.player; if (p.riding) p.toggleBike();
  d.hud.gumam('Mbah', 'Nyapunya dari pojok ke tengah. Biar nggak kerja dua kali.', 4.5); d.hud.toast('Jalan ke arah daun, dorong ke dalam lingkaran', 4);
  return {
    bebas: true,
    update(dt) {
      const jalan = p.speed > 0.4 && !selesai, ux = Math.sin(p.yaw), uz = Math.cos(p.yaw), sx = p.pos.x + ux * 0.62, sz = p.pos.z + uz * 0.62; if (jalan) t += dt;
      if (jalan && (bunyi -= dt) < 0) { bunyi = 0.42; sfx.sapu(); }
      let masuk = 0;
      daun.forEach((q, i) => {
        const cx = PUSAT.x - q.x, cz = PUSAT.z - q.z, l = Math.hypot(cx, cz), dalam = l < JADI;
        if (dalam) masuk++;
        else if (jalan && Math.hypot(q.x - sx, q.z - sz) < 0.55) {
          // ikut arah sapu, dibelokkan sedikit ke tengah supaya tidak tercecer di pojok
          q.x += (ux * 0.75 + (cx / l) * 0.8) * p.speed * dt; q.z += (uz * 0.75 + (cz / l) * 0.8) * p.speed * dt; q.r += dt * 9;
        }
        o.position.set(q.x, walkHeight(q.x, q.z) + 0.015 + (i % 5) * 0.004, q.z); o.rotation.set(0, q.r, 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
      });
      m.instanceMatrix.needsUpdate = true; d.hud.ukur(masuk / n, 'Halaman bersih');
      if (!selesai && masuk >= n * 0.92) { selesai = 1; sfx.win(); d.hud.toast('Bersih! Kakimu yang sekarang penuh debu.', 2.6); }
      if (selesai && (selesai += dt) > 2.4) usai();
    },
    akhir() {
      const a = Math.sin(t * 7.5) * 0.35, k = p.char; k.bungkuk(0.32); k.lengan('L', -0.95 + a * 0.3, -0.05, -0.55, 0.85); k.lengan('R', -0.6 + a * 0.3, -0.05, -0.75, 0.85);
      // gagangnya di antara dua tangan, ujung lidinya menyentuh tanah di depan
      k.genggam('L'); k.genggam('R'); k.telapakTangan('L', kiri); k.telapakTangan('R', alat.position).lerp(kiri, 0.5); const h = alat.position.y - p.pos.y, maju = Math.sqrt(Math.max(0.04, 0.6 - h * h)), arah = p.yaw + a * 0.8;
      alat.quaternion.setFromUnitVectors(BAWAH, kiri.set(Math.sin(arah) * maju, -h, Math.cos(arah) * maju).normalize());
    },
    tutup() { d.hud.ukur(null); m.dispose(); (cincin.material as THREE.Material).dispose(); bersihkan(m, cincin, alat); },
  };
};

/** Memberi makan ayam: tiga genggam jagung, ayam di sekitar berdatangan. */
export const ayam: Buat = (d, usai) => {
  const jagung = new Taburan(d.scene, new THREE.IcosahedronGeometry(0.022), 0xf0c33a, 90), p = d.player, A = PLACES.ayam;
  let genggam = 0, jeda = 0.2, ayun = 1, akhir = 0; if (p.riding) p.toggleBike();
  return {
    bebas: false,
    update(dt) {
      jeda -= dt; ayun = Math.min(1, ayun + dt * 2.2); jagung.update(dt); p.yaw = Math.atan2(A.x - 1.6 - p.pos.x, A.z - p.pos.z);
      if (genggam < 3) d.hud.prompt(`Tebar jagung (${3 - genggam} genggam lagi)`);
      if (genggam < 3 && jeda <= 0 && d.input.hit('interaksi')) {
        genggam++; jeda = 0.9; ayun = 0; sfx.tabur(); const x = p.pos.x + Math.sin(p.yaw) * 0.4, z = p.pos.z + Math.cos(p.yaw) * 0.4;
        jagung.lempar(x, p.pos.y + 0.9, z, p.yaw, 28, 1.9, walkHeight(x, z)); d.chickens.umpan = { x: p.pos.x + Math.sin(p.yaw) * 1.5, z: p.pos.z + Math.cos(p.yaw) * 1.5 };
        if (genggam === 3) { d.hud.prompt(null); d.hud.toast('Ayamnya rebutan. Yang kemarin ngejar kamu pura-pura nggak kenal.', 3.4); }
      }
      if (genggam === 3 && (akhir += dt) > 4) usai();
    },
    akhir() { const k = p.char, a = Math.sin(Math.min(1, ayun) * Math.PI); k.lengan('L', -0.7, 0.05, -1.3, 0.5); k.lengan('R', -0.5 - a * 1.1, 0.1 + a * 0.3, -0.9 + a * 0.7); },
    kamera(c, lihat, dt) {
      const k = Math.min(1, dt * 3), sx = Math.cos(p.yaw), sz = -Math.sin(p.yaw); lihat.lerp(new THREE.Vector3(p.pos.x + Math.sin(p.yaw), p.pos.y + 0.45, p.pos.z + Math.cos(p.yaw)), k);
      c.position.lerp(new THREE.Vector3(p.pos.x - Math.sin(p.yaw) * 1.9 + sx * 1.5, p.pos.y + 1.75, p.pos.z - Math.cos(p.yaw) * 1.9 + sz * 1.5), k); return true;
    },
    tutup() { d.hud.prompt(null); d.chickens.umpan = null; jagung.buang(); },
  };
};
