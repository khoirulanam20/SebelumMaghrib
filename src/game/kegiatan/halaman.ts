import * as THREE from 'three';
import { N, PANJANG } from '../../actors/gerak';
import { sfx } from '../../core/audio';
import { soft } from '../../core/materials';
import { PLACES, diTapak, walkHeight } from '../../world/layout';
import { resolveCircle } from '../../world/collision';
import { Taburan, bersihkan, sapuLidi } from './benda';
import type { Buat } from './jenis';

const BAWAH = new THREE.Vector3(0, -1, 0);
const TUMPUK = 6, DAUN = 14, JADI = 0.75;
/** Satu ayunan (detik), bagian yang menyapu tanah, panjang sapu, dan laju jalan sambil menyapu. */
const AYUN = 1, SERET = 0.56, PANJANG_SAPU = 0.76, LAJU_SAPU = 1.5;
const halus = (t: number) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };
/** Arah sapu pada saat `f` (0..1): dari kanan (-) menyapu ke kiri (+), lalu diangkat kembali ke kanan. */
const arahSapu = (f: number) => { const u = f - Math.floor(f); return u < SERET ? -0.78 + 1.42 * halus(u / SERET) : 0.64 - 1.42 * halus((u - SERET) / (1 - SERET)); };
const angkatSapu = (f: number) => { const u = f - Math.floor(f); return u < SERET ? 0 : Math.sin(((u - SERET) / (1 - SERET)) * Math.PI) ** 1.5 * 0.13; };
/** Tengah halamannya, arah rumahnya, dan `acak` 0..1 yang menggeser tumpukan daunnya. */
export interface Halaman { x: number; z: number; rot: number; acak: number }
function letakDaun(h: Halaman) {
  return Array.from({ length: TUMPUK * DAUN }, (_, i) => {
    const t = Math.floor(i / DAUN), sisi = t % 2 ? 1 : -1, a = i * 2.4, r = Math.sqrt((i % DAUN) / DAUN) * 0.42, geser = h.acak ? Math.sin(h.acak * 40 + t * 2.3) * 0.4 : 0;
    return { ...diTapak(h, sisi * (1.5 + Math.floor(t / 2) * 0.95 + geser * 0.5) + Math.cos(a) * r, (t % 3 - 1) * 0.35 + geser + Math.sin(a) * r * 0.7), r: i * 1.9, vx: 0, vz: 0, y: 0, vy: 0, beda: 0.8 + ((i * 0.618) % 1) * 0.45 };
  });
}
function meshDaun() {
  const m = new THREE.InstancedMesh(new THREE.CircleGeometry(0.075, 5).scale(1, 0.6, 1).rotateX(-Math.PI / 2), soft({ side: THREE.DoubleSide }), TUMPUK * DAUN), warna = [0xb5762f, 0xd29a3e, 0x8d5a2b, 0xa8a03f].map((w) => new THREE.Color(w));
  for (let i = 0; i < m.count; i++) m.setColorAt(i, warna[i % 4]); m.castShadow = false; m.receiveShadow = true; m.frustumCulled = false; return m;
}
/** Daun yang berserakan sebelum ada yang menyapu, di tempat yang sama dengan awal kegiatannya. */
export function daunBerserakan(h: Halaman) {
  const m = meshDaun(), o = new THREE.Object3D(); letakDaun(h).forEach((q, i) => { o.position.set(q.x, walkHeight(q.x, q.z) + 0.015 + (i % 5) * 0.004, q.z); o.rotation.set(0, q.r, 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); return m;
}
/** Menyapu halaman: daun didorong dari pojok ke tengah. Farel mengayun sapunya sendiri selama berjalan, dan daunnya terlempar lalu melambat. */
export const sapu: Buat = (d, usai) => { const k = sapuDi({ ...PLACES.sapu, rot: 0, acak: 0 }, 'Bersih! Kakimu yang sekarang penuh debu.')(d, usai); d.hud.gumam('Mbah', 'Nyapunya dari pojok ke tengah. Biar nggak kerja dua kali.', 4.5); return k; };
/** Sama, di halaman mana pun. `pergi` = selesai dengan 'tinggal' kalau Farel menjauh sejauh ini (m). */
export const sapuDi = (PUSAT: Halaman, beres: string, pergi = Infinity): Buat => (d, usai) => {
  const n = TUMPUK * DAUN, m = meshDaun(), o = new THREE.Object3D(), daun = letakDaun(PUSAT);
  const cincin = new THREE.Mesh(new THREE.RingGeometry(JADI - 0.05, JADI, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xfff1c2, transparent: true, opacity: 0.55, depthWrite: false }));
  cincin.position.set(PUSAT.x, walkHeight(PUSAT.x, PUSAT.z) + 0.03, PUSAT.z);
  const alat = sapuLidi(); d.scene.add(m, cincin, alat);
  const p = d.player, badan = new Float32Array(PANJANG), tangan = new THREE.Vector3(), ujung = new THREE.Vector3(), pinggul = new THREE.Vector3(), batang = new THREE.Vector3(); let fase = 0.7, kuat = 0, selesai = 0; if (p.riding) p.toggleBike(); p.batasLaju = LAJU_SAPU;
  d.hud.toast('Jalan ke arah daun, dorong ke dalam lingkaran', 4);
  return {
    bebas: true,
    update(dt) {
      if (Math.hypot(p.pos.x - PUSAT.x, p.pos.z - PUSAT.z) > pergi) return usai('tinggal');
      // berhenti berjalan: ayunan yang sedang menyapu diselesaikan dulu, dan mulai lagi dari ancang-ancang
      const jalan = p.speed > 0.4 && !selesai, seret = fase < SERET; if (jalan && kuat < 0.03) fase = 0.7;
      kuat += ((jalan || (seret && kuat > 0.4) ? 1 : 0) - kuat) * (1 - Math.exp(-dt * (jalan ? 7 : 5)));
      if (kuat > 0.02) { const lama = fase; fase = (fase + dt / AYUN) % 1; if (fase < lama) sfx.sapu(); }
      const ux = Math.sin(p.yaw), uz = Math.cos(p.yaw), kena = seret && fase > 0.06 && kuat > 0.35;
      let masuk = 0;
      daun.forEach((q, i) => {
        const cx = PUSAT.x - q.x, cz = PUSAT.z - q.z, l = Math.hypot(cx, cz) || 1, dalam = l < JADI;
        if (dalam) masuk++;
        if (kena && l > JADI * 0.75 && Math.hypot(q.x - ujung.x, q.z - ujung.z) < 0.48) {
          // ikut arah sapu, dibelokkan ke tengah. Disapu dari arah yang salah pun daunnya tidak menjauh
          const k = 1 - Math.exp(-dt * 16), v = (1.5 + p.speed * 0.75) * q.beda, tarik = 0.9 - 0.6 * Math.min(0, (ux * cx + uz * cz) / l); q.vx += ((ux * 0.6 + (cx / l) * tarik) * v - q.vx) * k; q.vz += ((uz * 0.6 + (cz / l) * tarik) * v - q.vz) * k; if (q.y < 0.01) q.vy = 0.55 * q.beda;
        }
        const laju = Math.hypot(q.vx, q.vz); if (laju > 0.01) { const h = Math.exp(-dt * (dalam ? 6 : 3)); const x = q.x + q.vx * dt, z = q.z + q.vz * dt; if (walkHeight(x, z) < 0.08) { q.x = x; q.z = z; } else q.vx = q.vz = 0; q.vx *= h; q.vz *= h; q.r += dt * laju * 5 * (i % 2 ? 1 : -1); }
        q.vy -= dt * 5; q.y = Math.max(0, q.y + q.vy * dt); if (!q.y) q.vy = 0;
        // di tengah lingkaran daunnya bertumpuk jadi gundukan kecil
        o.position.set(q.x, walkHeight(q.x, q.z) + 0.015 + (i % 5) * 0.004 + q.y + Math.max(0, 1 - l / JADI) * 0.12 * ((i * 0.37) % 1), q.z); o.rotation.set(Math.min(1, q.y * 9) * Math.sin(q.r * 2), q.r, 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
      });
      m.instanceMatrix.needsUpdate = true; d.hud.ukur(masuk / (n * 0.88), 'Halaman bersih');
      if (!selesai && masuk >= n * 0.88) { selesai = 1; sfx.win(); d.hud.toast(beres, 2.6); }
      if (selesai && (selesai += dt) > 2.4) usai();
    },
    akhir() {
      // badan mendahului tangan, tangan mendahului ujung lidi
      const k = p.char, w = kuat, diam = -0.3, di = (geser: number) => diam + (arahSapu(fase + geser) - diam) * w, pinggang = di(0.07), lengan = di(0.03), lidi = di(-0.02), naik = angkatSapu(fase) * w;
      badan.fill(0); badan[N.pinggul + 1] = pinggang * 0.12; badan[N.dada] = 0.3 + 0.12 * w; badan[N.dada + 1] = pinggang * 0.32; badan[N.dada + 2] = -pinggang * 0.06; badan[N.leher] = -0.05; badan[N.leher + 1] = -pinggang * 0.2; badan[N.jongkok] = 0.1 + 0.06 * w; badan[N.geser] = pinggang * 0.03 * w; k.lakon(badan);
      k.root.updateMatrixWorld(true); k.root.localToWorld(tangan.set(-0.15 + lengan * 0.15, 0.4 + naik * 0.35, 0.27 - Math.abs(lengan) * 0.05));
      const a = p.yaw + lidi, tinggi = tangan.y - walkHeight(tangan.x + Math.sin(a) * 0.6, tangan.z + Math.cos(a) * 0.6) - naik, maju = Math.sqrt(Math.max(0.04, PANJANG_SAPU ** 2 - tinggi ** 2));
      ujung.set(tangan.x + Math.sin(a) * maju, tangan.y - tinggi, tangan.z + Math.cos(a) * maju); batang.subVectors(ujung, tangan).normalize();
      k.genggam('R'); k.raih('R', tangan, 1, batang); k.genggam('L', 0.35); k.raih('L', k.root.localToWorld(pinggul.set(0.19 + pinggang * 0.02, 0.47, 0.03)), 1); // di pinggang: punggungnya tertutup tas
      k.telapakTangan('R', alat.position); alat.quaternion.setFromUnitVectors(BAWAH, batang.subVectors(ujung, alat.position).normalize());
    },
    tutup() { p.batasLaju = Infinity; d.hud.ukur(null); m.dispose(); (cincin.material as THREE.Material).dispose(); bersihkan(m, cincin, alat); },
  };
};

/** Memberi makan ayam: tiga genggam jagung, ayam di sekitar berdatangan. */
export const ayam: Buat = (d, usai) => {
  const jagung = new Taburan(d.scene, new THREE.IcosahedronGeometry(0.022), 0xf0c33a, 90), p = d.player, A = PLACES.ayam;
  let genggam = 0, jeda = 0.2, ayun = 1, akhir = 0, tunggu = 0; if (p.riding) p.toggleBike();
  return {
    bebas: false,
    update(dt) {
      jeda -= dt; ayun = Math.min(1, ayun + dt * 2.2); jagung.update(dt); p.yaw = Math.atan2(A.x - 1.6 - p.pos.x, A.z - p.pos.z);
      if (genggam < 3) d.hud.prompt(`Tebar jagung (${3 - genggam} genggam lagi)`);
      if (genggam < 3 && jeda <= 0 && d.input.hit('interaksi')) {
        genggam++; jeda = 0.9; ayun = 0; sfx.tabur(); const x = p.pos.x + Math.sin(p.yaw) * 0.4, z = p.pos.z + Math.cos(p.yaw) * 0.4;
        jagung.lempar(x, p.pos.y + 0.9, z, p.yaw, 28, 1.9, walkHeight(x, z)); d.chickens.umpan = { x: p.pos.x + Math.sin(p.yaw) * 1.5, z: p.pos.z + Math.cos(p.yaw) * 1.5 };
        if (genggam === 3) d.hud.prompt(null);
      }
      const u = d.chickens.umpan; if (u) d.chickens.undang(u); tunggu += genggam === 3 ? dt : 0; if (!u || genggam < 3) return;
      // ceritanya baru lanjut sesudah ayamnya benar-benar datang
      if (!akhir && !d.chickens.letak.some((q) => Math.hypot(q.x - u.x, q.z - u.z) < 1.2) && tunggu < 14) return;
      if (!akhir) d.hud.toast('Ayamnya rebutan. Yang kemarin ngejar kamu pura-pura nggak kenal.', 3.4); if ((akhir += dt) > 4) usai();
    },
    akhir() { const k = p.char, a = Math.sin(Math.min(1, ayun) * Math.PI); k.lengan('L', -0.7, 0.05, -1.3, 0.5); k.lengan('R', -0.5 - a * 1.1, 0.1 + a * 0.3, -0.9 + a * 0.7); },
    kamera(c, lihat, dt) {
      const k = Math.min(1, dt * 3), sx = Math.cos(p.yaw), sz = -Math.sin(p.yaw); lihat.lerp(new THREE.Vector3(p.pos.x + Math.sin(p.yaw), p.pos.y + 0.45, p.pos.z + Math.cos(p.yaw)), k);
      // dekat pagar kameranya maju, supaya tidak berdiri di balik tembok
      const di = (m: number) => ({ x: p.pos.x + (sx * 1.5 - Math.sin(p.yaw) * 1.9) * m, z: p.pos.z + (sz * 1.5 - Math.cos(p.yaw) * 1.9) * m }), lapang = (m: number) => { for (let i = 0.25; i <= m; i += 0.08) { const a = di(i), b = { ...a }; resolveCircle(b, 0.2); if (Math.hypot(a.x - b.x, a.z - b.z) > 0.02) return false; } return true; }, m = [1, 0.85, 0.7, 0.55, 0.45].find(lapang) ?? 0.4, q = di(m);
      c.position.lerp(new THREE.Vector3(q.x, p.pos.y + 1.75 + (1 - m) * 0.5, q.z), k); return true;
    },
    tutup() { d.hud.prompt(null); d.chickens.umpan = null; jagung.buang(); },
  };
};
