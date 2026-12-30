import * as THREE from 'three';
import { sfx } from '../../core/audio';
import { wrap } from '../../actors/player';
import { LINGKARAN, PLACES, walkHeight } from '../../world/layout';
import { bersihkan } from './benda';
import type { Buat } from './jenis';

const R = 0.055, C = PLACES.kelereng, SASARAN = 7, GESEK = 1.15, KENCANG = 5.2;
interface Butir { x: number; z: number; vx: number; vz: number; m: THREE.Mesh; keluar: boolean; gacuk?: boolean }
const PEMAIN = ['Farel', 'Rizky', 'Nabila'] as const;
type Nama = (typeof PEMAIN)[number];
/** Kelereng lingkaran: yang mendorong kelereng keluar garis boleh menyimpannya. Bergiliran sampai habis. */
export const kelereng: Buat = (d, usai) => {
  const p = d.player, h = d.hud, y0 = walkHeight(C.x, C.z) + 0.03 + R; if (p.riding) p.toggleBike();
  const bola = new THREE.SphereGeometry(R, 18, 12), warna = [0x3f8fd8, 0xe2574c, 0x59b36a, 0xf0b93a, 0x9a63c4, 0x46b8b0, 0xf08a3c];
  const buat = (w: number, x: number, z: number, gacuk = false): Butir => { const m = new THREE.Mesh(bola, new THREE.MeshPhysicalMaterial({ color: w, roughness: 0.12, clearcoat: 1 })); m.castShadow = true; m.scale.setScalar(gacuk ? 1.25 : 1); d.scene.add(m); return { x, z, vx: 0, vz: 0, m, keluar: false, gacuk }; };
  const sasaran = Array.from({ length: SASARAN }, (_, i) => { const a = i * 1.05, r = i ? 0.3 : 0; return buat(warna[i], C.x + Math.cos(a) * r, C.z + Math.sin(a) * r); });
  const gacuk = buat(0xf4f1ea, C.x, C.z, true), semua = [...sasaran, gacuk], skor: Record<Nama, number> = { Farel: 0, Rizky: 0, Nabila: 0 };
  const garis = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 1).translate(0, 0.5, 0).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xfff1c2, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false })); d.scene.add(garis);
  let giliran = 0, sudut = Math.atan2(p.pos.x - C.x, p.pos.z - C.z), bidik = 0, tenaga = 0, tahan = 0, fase: 'bidik' | 'gulir' | 'jeda' | 'selesai' = 'bidik', t = 0, dapat = 0, putaran = 0, tambah = 0, rencana = { bidik: 0, tenaga: 0 };
  const siapa = () => PEMAIN[giliran], sisa = () => sasaran.filter((q) => !q.keluar);
  const pasang = () => { // gacuk di garis lingkaran, menghadap ke tengah
    gacuk.x = C.x + Math.sin(sudut) * LINGKARAN * 0.96; gacuk.z = C.z + Math.cos(sudut) * LINGKARAN * 0.96; gacuk.vx = gacuk.vz = 0; gacuk.keluar = false; gacuk.m.visible = true;
  };
  const siap = () => {
    fase = 'bidik'; t = 0; dapat = 0; tahan = 0; bidik = 0; if (giliran === 0) putaran++; pasang();
    if (giliran) { // lawan memilih sasaran terdekat; bidikannya tidak sempurna
      const n = d.orang(siapa())!; sudut = Math.atan2(n.x - C.x, n.z - C.z) + (Math.random() - 0.5) * 0.7; pasang();
      const q = sisa().sort((a, b) => Math.hypot(a.x - gacuk.x, a.z - gacuk.z) - Math.hypot(b.x - gacuk.x, b.z - gacuk.z))[Math.floor(Math.random() * 2)] ?? sisa()[0];
      rencana = { bidik: wrap(Math.atan2(q.x - gacuk.x, q.z - gacuk.z) - (sudut + Math.PI)) + (Math.random() - 0.5) * (giliran === 1 ? 0.42 : 0.3), tenaga: 0.3 + Math.random() * 0.4 };
    } else { sudut = Math.atan2(p.pos.x - C.x, p.pos.z - C.z); pasang(); h.toast(putaran === 1 ? 'Kiri-kanan membidik, maju-mundur pindah tempat' : 'Giliranmu', putaran === 1 ? 4 : 1.2); }
  };
  const sentil = (k: number) => { const a = sudut + Math.PI + bidik, v = 0.9 + k * KENCANG; gacuk.vx = Math.sin(a) * v; gacuk.vz = Math.cos(a) * v; sfx.kelereng(0.4); fase = 'gulir'; t = 0; };
  const fisika = (dt: number) => {
    for (const q of semua) if (!q.keluar || q.gacuk) { const v = Math.hypot(q.vx, q.vz), n = Math.max(0, v - GESEK * dt * (1 + v * 0.35)); if (v) { q.vx *= n / v; q.vz *= n / v; } q.x += q.vx * dt; q.z += q.vz * dt; }
    for (let i = 0; i < semua.length; i++) for (let j = i + 1; j < semua.length; j++) {
      const a = semua[i], b = semua[j]; if (a.keluar || (b.keluar && !b.gacuk)) continue; const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz), m = R * (b.gacuk ? 2.25 : 2); if (l >= m || !l) continue;
      const nx = dx / l, nz = dz / l, s = (m - l) / 2; a.x -= nx * s; a.z -= nz * s; b.x += nx * s; b.z += nz * s;
      const v = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz; if (v <= 0) continue; const k = v * 0.96; a.vx -= k * nx; a.vz -= k * nz; b.vx += k * nx; b.vz += k * nz; sfx.kelereng(v / 3);
    }
    for (const q of sasaran) if (!q.keluar && Math.hypot(q.x - C.x, q.z - C.z) > LINGKARAN + R) { q.keluar = true; dapat++; skor[siapa()]++; sfx.coin(); }
  };
  const papan = () => h.ukur(tahan > 0 && giliran === 0 ? tenaga : 0, PEMAIN.map((n) => `${n} ${skor[n]}`).join('  ·  '));
  h.gumam('Nabila', 'Jangan main curang. Aku lihat, lho.', 3.4); siap();
  return {
    bebas: false, terus: true,
    update(dt) {
      t += dt; if (fase === 'selesai') return;
      if (fase === 'bidik' && giliran === 0) {
        const a = d.input.axis(); bidik = Math.max(-1.1, Math.min(1.1, bidik - a.x * dt * (tahan ? 0.35 : 0.75))); if (!tahan && a.y) { sudut += a.y * dt * 0.9; pasang(); }
        if (d.input.held('interaksi') && t > 0.35) { tahan += dt; const k = (tahan * 0.85) % 2; tenaga = k > 1 ? 2 - k : k; } else if (tahan) { sentil(tenaga); tahan = 0; }
        h.prompt(fase === 'bidik' ? (tahan ? 'Lepas untuk menyentil' : 'Tahan untuk tenaga') : null);
      } else if (fase === 'bidik') { bidik += (rencana.bidik - bidik) * Math.min(1, dt * 3); if (t > 1.7) { bidik = rencana.bidik; sentil(rencana.tenaga); } }
      else if (fase === 'gulir') {
        for (let i = 0; i < 4; i++) fisika(dt / 4);
        if (t > 0.3 && semua.every((q) => Math.hypot(q.vx, q.vz) < 0.02 || (q.keluar && !q.gacuk))) {
          if (dapat) h.toast(giliran ? `${siapa()} dapat ${dapat}` : dapat > 1 ? `Dapat ${dapat} sekaligus!` : 'Dapat satu!', 1.5);
          if (!sisa().length || (putaran >= 5 && giliran === 2)) {
            fase = 'selesai'; h.prompt(null); const terbaik = Math.max(...Object.values(skor)), menang = skor.Farel === terbaik; menang ? sfx.win() : sfx.fail(); papan();
            return h.say(menang ? [['Rizky', 'Wah, Farel jago! Padahal baru pertama main di sini.'], ['Nabila', 'Hm. Boleh juga. Besok aku balas.']] : [['', `Kamu dapat ${skor.Farel}. Yang kalah harus ikhlas, dan kamu ternyata ikhlas.`], ['Nabila', 'Nggak nangis. Lulus.']], () => usai(menang ? 'menang' : 'kalah'));
          }
          // yang dapat main lagi; lawan paling banyak sekali, supaya Farel tidak lama menunggu
          if (!dapat || (giliran && tambah)) { giliran = (giliran + 1) % 3; tambah = 0; } else if (giliran) tambah++; else putaran--;
          fase = 'jeda'; t = 0;
        }
      } else if (t > 0.6) siap();
      papan();
    },
    akhir(dt) {
      for (const q of semua) { q.m.position.set(q.x, y0 + (q.gacuk ? R * 0.25 : 0), q.z); q.m.visible = !q.keluar || Math.hypot(q.vx, q.vz) > 0.05; const v = Math.hypot(q.vx, q.vz); if (v > 0.01) q.m.rotateOnWorldAxis(new THREE.Vector3(q.vz / v, 0, -q.vx / v), (v * dt) / R); }
      const a = sudut + Math.PI + bidik; garis.visible = fase === 'bidik'; garis.position.set(gacuk.x, y0 - R + 0.012, gacuk.z); garis.rotation.y = a; garis.scale.z = 0.5 + (tahan ? tenaga * 0.8 : 0.3);
      if (giliran === 0) { p.pos.set(C.x + Math.sin(sudut) * (LINGKARAN + 0.42), 0, C.z + Math.cos(sudut) * (LINGKARAN + 0.42)); p.pos.y = walkHeight(p.pos.x, p.pos.z); }
      p.yaw = giliran === 0 && fase === 'bidik' ? a : Math.atan2(C.x - p.pos.x, C.z - p.pos.z); p.char.root.position.copy(p.pos); p.char.root.rotation.set(0, p.yaw, 0); p.char.bungkuk(giliran === 0 ? 0.6 : 0.25); if (giliran === 0) p.char.lengan('R', -1 - tenaga * 0.2, 0, -0.25);
    },
    kamera(c, lihat, dt) {
      const k = Math.min(1, dt * 3.2), s = giliran === 0 ? sudut : Math.atan2(p.pos.x - C.x, p.pos.z - C.z); c.position.lerp(new THREE.Vector3(C.x + Math.sin(s + 0.62) * 2.2, y0 + 2.5, C.z + Math.cos(s + 0.62) * 2.2), k); lihat.lerp(new THREE.Vector3(C.x, y0, C.z), k); return true;
    },
    tutup() { h.ukur(null); h.prompt(null); (garis.material as THREE.Material).dispose(); bersihkan(garis); for (const q of semua) { q.m.removeFromParent(); (q.m.material as THREE.Material).dispose(); } bola.dispose(); },
  };
};
