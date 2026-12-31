import * as THREE from 'three';
import { sfx } from '../../core/audio';
import { soft } from '../../core/materials';
import { bahanGerak } from '../../core/rakit';
import { wrap } from '../../actors/player';
import { GERAK_IKAN, GERAK_YUYU, bentukIkan, bentukYuyu } from '../../actors/satwa';
import { pointBlocked } from '../../world/collision';
import { walkHeight } from '../../world/layout';
import { Pemeran } from '../pemeran';
import type { Dunia, Kegiatan } from './jenis';

type V3 = [number, number, number];
const halus = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Waktu tiap langkah (detik): tergenggam, berdiri lagi, plastik keluar dari saku, dimasukkan, diangkat, masuk tas, selesai. */
const T = { genggam: 0.85, berdiri: 1.05, saku: 1.75, buka: 2.2, masuk: 2.95, angkat: 3.3, tas: 4.0, simpan: 4.6, selesai: 5 };
/** Letak tangan terhadap badan Farel: x = kiri, y = atas, z = depan. */
const PEGANG: V3 = [-0.13, 0.6, 0.27], SAKU: V3 = [0.19, 0.4, 0.03], WADAH: V3 = [0.1, 0.62, 0.27], LIHAT: V3 = [0.08, 0.7, 0.29], SAMPING: V3 = [0.33, 0.66, 0.08], TAS: V3 = [0.24, 0.62, -0.13];
/** Tinggi plastik, dan mulutnya di sebelah kanan tangan yang memegang bibirnya. */
const TINGGI = 0.25, MULUT = 0.08;

function plastik() {
  const garis = [[0.001, -TINGGI], [0.066, -TINGGI + 0.005], [0.09, -TINGGI + 0.035], [0.092, -0.12], [0.075, -0.045], [0.08, 0]].map(([x, y]) => new THREE.Vector2(x, y));
  const g = new THREE.Group(), kantong = new THREE.Mesh(new THREE.LatheGeometry(garis, 18), soft({ color: 0xeef7f8, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false })), bibir = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.0045, 6, 20).rotateX(Math.PI / 2), soft({ color: 0xffffff }));
  kantong.renderOrder = 2; for (const m of [kantong, bibir]) { m.position.x = -MULUT; g.add(m); } return g;
}

export type JenisTangkapan = 'yuyu' | 'ikan';
/** Tempat tangkapan ke-`k` di dalam plastik, dan miringnya. Yuyu bertumpuk dari dasar, ikan berdiri berjajar. */
function tempat(jenis: JenisTangkapan, k: number, di: THREE.Vector3, miring: THREE.Quaternion) {
  const e = new THREE.Euler();
  if (jenis === 'yuyu') { const a = Math.floor(k / 2) * 1.15 + (k % 2) * Math.PI; di.set(-MULUT + Math.cos(a) * 0.038, -TINGGI + 0.034 + Math.floor(k / 2) * 0.042, Math.sin(a) * 0.038); e.set(k % 3 ? 0.35 : -0.3, a + k, k % 2 ? 0.3 : -0.25, 'YXZ'); }
  else { const a = k * 2.51; di.set(-MULUT + Math.cos(a) * 0.036, -TINGGI * 0.52 + (k % 2) * 0.012, Math.sin(a) * 0.036); e.set(k % 2 ? 1.45 : -1.45, a, 0, 'YXZ'); }
  miring.setFromEuler(e);
}
/** Yuyu atau ikan yang bisa meronta. */
export function tangkapan(jenis: JenisTangkapan, ronta: number) {
  const yuyu = jenis === 'yuyu', geo = yuyu ? bentukYuyu() : bentukIkan('nila'), ragam = new Float32Array(geo.attributes.position.count * 2); for (let i = 1; i < ragam.length; i += 2) ragam[i] = ronta;
  geo.setAttribute('ragam', new THREE.BufferAttribute(ragam, 2)); geo.computeBoundingBox(); const m = new THREE.Mesh(geo, bahanGerak(yuyu ? GERAK_YUYU : GERAK_IKAN)); m.castShadow = true; return m;
}

/** Plastik berisi dua ekor ikan, dipegang di bibirnya. */
export function kantongBerisi() {
  const m = tangkapan('ikan', 0.5), n = new THREE.Mesh(m.geometry, m.material), kotak = m.geometry.boundingBox!, k = 0.2 / Math.max(...kotak.getSize(new THREE.Vector3()).toArray()), b = plastik(), wadah = new THREE.Mesh(new THREE.BufferGeometry()); // wadahnya kosong, isinya ikut sebagai anak
  [m, n].forEach((q, i) => { tempat('ikan', i, q.position, q.quaternion); q.scale.setScalar(k); q.position.sub(kotak.getCenter(new THREE.Vector3()).multiplyScalar(k).applyQuaternion(q.quaternion)); b.add(q); }); wadah.add(b); return wadah;
}

/** Menangkap dengan tangan: jongkok, genggam, keluarkan plastik dari saku, masukkan, lalu plastiknya masuk tas. `dapat` dipanggil saat tergenggam, jadi tangkapannya tetap terhitung walau sisanya dilewati. */
export function tangkap(d: Dunia, usai: () => void, apa: { jenis: JenisTangkapan; di: THREE.Vector3; besar: number; /** Yang sudah ada di plastik sebelumnya. */ isi: number; /** Sudah menggantung di kail, jadi tidak perlu jongkok. */ kail?: boolean; dapat(): void }): Kegiatan {
  const p = d.player, aku = new Pemeran('Farel', p.char, null), yuyu = apa.jenis === 'yuyu', m = tangkapan(apa.jenis, 1.6), kantong = plastik();
  const kotak = m.geometry.boundingBox!, tengah = kotak.getCenter(new THREE.Vector3()), kecil = (yuyu ? 0.125 : 0.2) / Math.max(...kotak.getSize(new THREE.Vector3()).toArray()), slot = new THREE.Vector3(), miring = new THREE.Quaternion(); // di dalam plastik ia meringkuk sampai muat
  for (let k = 0; k < apa.isi; k++) { const n = new THREE.Mesh(m.geometry, m.material); tempat(apa.jenis, k, n.position, n.quaternion); n.scale.setScalar(kecil); n.position.sub(tengah.clone().multiplyScalar(kecil).applyQuaternion(n.quaternion)); kantong.add(n); }
  tempat(apa.jenis, apa.isi, slot, miring);
  m.scale.setScalar(apa.besar); m.position.copy(apa.di); m.visible = yuyu || !!apa.kail; kantong.visible = false; d.scene.add(m, kantong); // ikannya baru terlihat saat terangkat
  const dx = apa.di.x - p.pos.x, dz = apa.di.z - p.pos.z, l = Math.hypot(dx, dz) || 1, arah = l > 0.05 ? Math.atan2(dx, dz) : p.yaw, dari = p.pos.clone(), ke = apa.kail ? dari.clone() : new THREE.Vector3(apa.di.x - Math.sin(arah) * 0.4, 0, apa.di.z - Math.cos(arah) * 0.4), awal = apa.kail ? T.genggam - 0.3 : 0;
  let t = awal, dapat = false, dalam = false, simpan = false; const Y = new THREE.Vector3(0, 1, 0), a = new THREE.Vector3(), b = new THREE.Vector3(), tujuan = new THREE.Vector3(), lepas = new THREE.Vector3(), jatuh = new THREE.Quaternion(), q = new THREE.Quaternion();
  const badan = (v: THREE.Vector3, [x, y, z]: V3) => v.set(x, y, z).applyAxisAngle(Y, p.yaw).add(p.pos);
  const campur = (v: THREE.Vector3, titik: [number, V3][]) => { badan(v, titik[0][1]); for (let i = 1; i < titik.length; i++) v.lerp(badan(b, titik[i][1]), halus(titik[i - 1][0], titik[i][0], t)); return v; };
  const mulut = (v: THREE.Vector3) => v.set(-MULUT, 0, 0).applyQuaternion(kantong.quaternion).add(kantong.position);
  if (!apa.kail) aku.main('pungut'); aku.lihat = 'tangkapan'; aku.raihKe = 1;
  // tangan kanan: ke tangkapannya, diangkat ke depan dada, lalu ke atas mulut plastik dan turun
  aku.tuju = (v) => {
    if (t < T.genggam) return v.copy(apa.di); badan(v, PEGANG); v.lerpVectors(apa.di, v, halus(T.genggam, T.berdiri + 0.5, t)); if (t < T.buka) return v;
    mulut(b); b.y += 0.15 - 0.12 * halus(T.buka + 0.4, T.masuk, t); return v.lerp(b, halus(T.buka, T.buka + 0.4, t));
  };
  const kiri = (v: THREE.Vector3) => campur(v, [[T.berdiri + 0.25, SAKU], [T.saku, SAKU], [T.buka, WADAH], [T.masuk, WADAH], [T.angkat + 0.15, LIHAT], [T.tas - 0.1, LIHAT], [T.tas + 0.25, SAMPING], [T.simpan, TAS]]);
  // kamera berputar ke depan Farel, di sisi yang tidak terhalang
  const c0 = d.camera.position.clone(), s0 = Math.atan2(c0.x - p.pos.x, c0.z - p.pos.z), l0 = Math.min(7, Math.hypot(c0.x - p.pos.x, c0.z - p.pos.z)), h0 = c0.y - p.pos.y, JAUH = 1.95, TINGGI_KAMERA = 1.05, lihat0 = d.camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(l0).add(c0);
  const terhalang = (s: number) => { let n = 0; for (let r = 0.4; r <= JAUH + 0.2; r += 0.2) if (pointBlocked(ke.x + Math.sin(arah + s) * r, p.pos.y + TINGGI_KAMERA * 0.9, ke.z + Math.cos(arah + s) * r)) n++; return n; }, sudut = arah + [0.75, -0.75, 1.5, -1.5].sort((x, y) => terhalang(x) - terhalang(y))[0], putar = wrap(sudut - s0), geser = () => halus(awal, awal + 0.85, t);
  return {
    bebas: false,
    update(dt) {
      t += dt; const u = halus(awal, awal + 0.6, t); p.yaw += wrap(arah - p.yaw) * Math.min(1, dt * 11); p.pos.x = dari.x + (ke.x - dari.x) * u; p.pos.z = dari.z + (ke.z - dari.z) * u; p.pos.y += (walkHeight(p.pos.x, p.pos.z) - p.pos.y) * Math.min(1, dt * 14); p.terpaku = true;
      if (t >= T.genggam && !dapat) { dapat = true; m.visible = true; if (!apa.kail) sfx.splash(); apa.dapat(); }
      if (t >= T.berdiri && aku.klip === 'pungut') aku.main(null);
      if (t >= T.masuk && !dalam) { dalam = true; lepas.copy(m.position); jatuh.copy(m.quaternion); aku.raihKe = 0; }
      if (t >= T.simpan && !simpan) { simpan = true; aku.tujuKiri = null; aku.lihat = null; }
      if (t >= T.selesai || (dapat && t > T.berdiri && d.input.hit('interaksi'))) usai();
    },
    akhir(dt) {
      if (t >= T.berdiri + 0.1 && !simpan) aku.tujuKiri = kiri; aku.mood = dapat ? 'senang' : 'biasa';
      aku.update(dt, -1, (_, v) => v.copy(dalam ? kantong.position : m.position), t < T.simpan, apa.di);
      if (dapat && !dalam) p.char.genggam('R', 0.8); if (t > T.saku - 0.1 && !simpan) p.char.genggam('L');
      const ronta = Math.sin(t * 19) * 0.12;
      // plastiknya mekar saat ditarik dari saku, menggantung dari tangan kiri, dan mengecil masuk ke tas
      kantong.visible = t > T.saku && t < T.simpan; p.char.telapakTangan('L', kantong.position); kantong.rotation.set(Math.sin(t * 3.1) * 0.06, p.yaw, Math.sin(t * 2.3) * 0.05 + (dalam ? ronta * 0.4 : 0), 'YXZ'); const mekar = halus(T.saku, T.buka, t) * (1 - halus(T.tas + 0.3, T.simpan, t)); kantong.scale.set(0.25 + 0.75 * mekar, 0.15 + 0.85 * mekar, 0.25 + 0.75 * mekar); kantong.updateMatrixWorld();
      if (!dapat) return;
      if (dalam) { // jatuh ke dasar plastik, lalu ikut plastiknya
        const u = halus(T.masuk, T.masuk + 0.22, t), b1 = (apa.besar + (kecil - apa.besar) * u) * mekar; m.visible = kantong.visible; m.scale.setScalar(b1); m.quaternion.copy(jatuh).slerp(q.copy(kantong.quaternion).multiply(miring), u);
        a.copy(slot).applyMatrix4(kantong.matrixWorld); m.position.lerpVectors(lepas, a.sub(b.copy(tengah).multiplyScalar(b1).applyQuaternion(m.quaternion)), u); return;
      }
      p.char.telapakTangan('R', m.position).add(a.set(0.01, yuyu ? -0.035 : -0.03, 0.035).applyAxisAngle(Y, p.yaw));
      m.rotation.set(yuyu ? 0.35 : -1.35 + ronta, p.yaw + (yuyu ? ronta : 0.6), ronta, 'YXZ');
    },
    kamera(c, lihat) {
      const u = geser(), s = s0 + putar * u, r = l0 + (JAUH - l0) * u; c.position.set(p.pos.x + Math.sin(s) * r, p.pos.y + h0 + (TINGGI_KAMERA - h0) * u, p.pos.z + Math.cos(s) * r);
      tujuan.lerpVectors(lihat0, badan(a, [0, 0.42 + 0.16 * halus(T.berdiri, T.berdiri + 0.6, t), 0.12]), u); lihat.copy(tujuan); return true;
    },
    get fov() { return 50 - 8 * geser(); },
    tutup() { p.char.usaiEkspresi(); for (const o of [m, ...kantong.children as THREE.Mesh[]]) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } m.removeFromParent(); kantong.removeFromParent(); d.luncur(); },
  };
}
