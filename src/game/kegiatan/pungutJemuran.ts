import * as THREE from 'three';
import { N, PANJANG } from '../../actors/gerak';
import { wrap } from '../../actors/player';
import type { Rig } from '../../actors/rig';
import { walkHeight, type P2 } from '../../world/layout';
import { BANTU, DALAM, EMBER, PERGI, TERAS, dt as di } from '../tejoAturan';
import type { Buat, Orang } from './jenis';

// Delapan jemuran diterbangkan angin. Farel memungutnya satu per satu ke pelukan, lalu menaruhnya di ember teras. Tidak bisa gagal: kalau lama, yang punya rumah keluar membantu.
const halus = (t: number) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };
const JANGKAU = 1.35, BUNGKUK = 0.45, TUTUP_MATA = 5;
type Pembantu = Orang & { gerak?: { pose: 'jalan' | 'diam'; laju: number } };

/** Memeluk tumpukan kain. `w` = seberapa jauh tangannya sudah naik, `b` = membungkuk. */
function peluk(c: Rig, badan: Float32Array, v: THREE.Vector3, a: THREE.Vector3, yaw: number, w: number, b: number, besar: number) {
  if (w < 0.01 && b < 0.01) return; badan.fill(0); badan[N.dada] = -0.08 * w + 0.7 * b; badan[N.leher] = -0.2 * b; badan[N.jongkok] = 0.5 * b; c.lakon(badan); if (w < 0.01) return;
  const s = Math.sin(yaw), z = Math.cos(yaw); for (const n of ['L', 'R'] as const) { const g = n === 'L' ? 1 : -1; c.genggam(n, 0.35); c.raih(n, a.set(v.x + z * g * 0.11 * besar, v.y - 0.02, v.z - s * g * 0.11 * besar), w); }
}

export const pungutJemuran: Buat = (d, usai) => {
  const { player: p, hud, tejo: r } = d, badan = new Float32Array(PANJANG), v = new THREE.Vector3(), a = new THREE.Vector3(), E = di(EMBER.u, EMBER.v), Y = di(1, 8);
  let t = 0, w = 0, bungkuk = 0, ambil = 0, gelap = 0, muka = -1, habis = false, dekat: ReturnType<typeof r.dekat> = null, diEmber = false;
  /** Yang punya rumah: jalurnya, dan yang sedang dituju. */ let bu: { o: Pembantu; jalur: P2[]; tahap: 'keluar' | 'cari' | 'ember' | 'naik' | 'tunggu'; w: number; b: number; t: number } | null = null;
  hud.toast('Jemurannya terbang! Kumpulkan ke ember di teras', 3.6);
  const selesai = () => { if (habis) return; habis = true; usai(bu ? 'dibantu' : 'sendiri'); };
  const ambilSatu = (h: NonNullable<typeof dekat>) => { r.ambil(h, 'farel'); bungkuk = BUNGKUK; ambil++; const satu = r.diTali; if (ambil === 2 && satu) { muka = 0; r.keKepala(satu); } };
  const singkir = () => { const h = r.helai.find((q) => q.st === 'kepala'); muka = -1; if (h) { r.ambil(h, 'farel'); ambil++; } };
  /** Berjalan sepanjang jalurnya. true = sudah sampai. */
  const jalan = (q: NonNullable<typeof bu>, dt: number, laju: number) => {
    const { o, jalur } = q, k = jalur[0]; if (!k) { o.gerak = { pose: 'diam', laju: 1.4 }; return true; } const x = k.x - o.x, z = k.z - o.z, l = Math.hypot(x, z); if (l < 0.08) { jalur.shift(); return !jalur.length; }
    const s = Math.min(l, laju * dt); o.x += (x / l) * s; o.z += (z / l) * s; o.yaw += wrap(Math.atan2(x, z) - o.yaw) * Math.min(1, dt * 8); o.gerak = { pose: 'jalan', laju }; return false;
  };
  const membantu = (dt: number) => {
    if (!bu) { if (t < BANTU) return; const o = d.orang('Bu Tejo') as Pembantu | undefined; if (!o) return; r.buka(true); o.patuh = o.dipegang = true; Object.assign(o, { x: DALAM.x, z: DALAM.z, yaw: DALAM.yaw }); bu = { o, jalur: [], tahap: 'keluar', w: 0, b: 0, t: 0 }; hud.toast('Yang punya rumah keluar membantu', 3); return; }
    const q = bu, { o } = q; q.t += dt; q.b = Math.max(0, q.b - dt); q.w += (+(r.dibawa('bu') > 0) - q.w) * Math.min(1, dt * 7);
    if (q.tahap === 'keluar') { if (q.t < 0.9) return; if (q.t - dt < 0.9) q.jalur = [di(-0.08, 2.1), di(0.1, 3.3), di(0.1, 4.7)]; if (jalan(q, dt, 1.7)) q.tahap = 'cari'; return; }
    if (q.tahap === 'cari') {
      const h = r.dekat(o, 60); if (!h || h.st === 'ayam') { const satu = r.diTali; if (satu) return r.jatuhkan(satu); if (r.dibawa('bu')) { q.tahap = 'ember'; q.jalur = [di(0.1, 4.7), di(0.1, 3.3), di(0.72, 2.75)]; } else if (r.tersisa === 0) { q.tahap = 'naik'; q.jalur = [di(0.1, 4.7), di(0.1, 3.3), { x: TERAS.x, z: TERAS.z }]; } else o.gerak = { pose: 'diam', laju: 1.4 }; return; }
      if (q.b > 0) return void (o.gerak = { pose: 'diam', laju: 1.4 }); const k = h.k.mesh.position, l = Math.hypot(k.x - o.x, k.z - o.z) || 1; if (l < 0.6) { if (h.st === 'jatuh') { r.ambil(h, 'bu'); q.b = 0.55; } return; } q.jalur = [{ x: k.x - ((k.x - o.x) / l) * 0.45, z: k.z - ((k.z - o.z) / l) * 0.45 }]; jalan(q, dt, 1.9); return;
    }
    if (q.tahap === 'ember') { if (!jalan(q, dt, 1.7)) return; o.yaw += wrap(Math.atan2(E.x - o.x, E.z - o.z) - o.yaw) * Math.min(1, dt * 8); if (q.w > 0.9 && r.dibawa('bu')) { r.masukEmber('bu'); q.b = 0.55; q.t = 0; } else if (q.t > 0.8) { q.tahap = r.tersisa ? 'cari' : 'naik'; q.jalur = q.tahap === 'naik' ? [{ x: TERAS.x, z: TERAS.z }] : [di(0.1, 3.3), di(0.1, 4.7)]; } return; }
    if (jalan(q, dt, 1.5)) { q.tahap = 'tunggu'; o.yaw += wrap(TERAS.yaw - o.yaw) * Math.min(1, dt * 6); }
  };
  return {
    bebas: true,
    get titik() { return r.dibawa('farel') && !r.tersisa ? E : dekat || muka >= 0 ? null : r.tersisa ? r.dekat(p.pos, 40)?.k.mesh.position ?? Y : null; },
    tombol: {
      get label() { return habis ? null : p.riding ? (p.speed < 1.2 ? `Turun dari ${p.bike.jenis}` : null) : muka >= 0.9 ? 'Singkirkan dari muka' : muka >= 0 ? null : diEmber && r.dibawa('farel') ? 'Taruh di ember' : dekat ? 'Ambil' : null; },
      use() { if (habis) return; if (p.riding) return p.naikTurun(); if (muka >= 0) return singkir(); if (diEmber && r.dibawa('farel')) { r.masukEmber('farel'); bungkuk = BUNGKUK; const n = r.dibawa('ember'); return hud.toast(n < r.helai.length ? `${n} dari ${r.helai.length} sudah di ember` : 'Semua jemurannya selamat!', 2); } if (dekat) ambilSatu(dekat); },
    },
    update(dt) {
      if (habis) return; t += dt; bungkuk = Math.max(0, bungkuk - dt); if (Math.hypot(p.pos.x - Y.x, p.pos.z - Y.z) > PERGI) { habis = true; return d.batal(); }
      if (muka >= 0) { muka += dt; if (muka > TUTUP_MATA) singkir(); } const g = muka > 0.95 ? 0.6 : 0; if (gelap !== g) { gelap += Math.sign(g - gelap) * Math.min(Math.abs(g - gelap), dt * 3); hud.redup(gelap || null); } p.batasLaju = muka > 0.95 ? 1.1 : Infinity;
      diEmber = Math.hypot(p.pos.x - E.x, p.pos.z - E.z) < JANGKAU; dekat = muka < 0 && !p.riding ? r.dekat(p.pos) : null; membantu(dt);
      if (r.helai.length && r.dibawa('ember') === r.helai.length && bungkuk <= 0 && r.helai.every((h) => h.u >= 1) && (!bu || bu.tahap === 'tunggu')) selesai();
    },
    akhir(dt) {
      const n = r.dibawa('farel'), s = Math.sin(p.yaw), z = Math.cos(p.yaw); w += (+(n > 0) - w) * Math.min(1, dt * 9); v.set(p.pos.x + s * 0.25, p.pos.y + 0.5 + Math.sin(t * 9) * 0.008 * Math.min(1, p.speed), p.pos.z + z * 0.25);
      if (muka > 0.95) { badan.fill(0); badan[N.leher] = 0.12; badan[N.L] = badan[N.R] = -1.5 + Math.sin(t * 5) * 0.25; badan[N.L + 3] = badan[N.R + 3] = -0.5; badan[N.dada + 1] = Math.sin(t * 3) * 0.2; p.char.lakon(badan); } else peluk(p.char, badan, v, a, p.yaw, w, Math.sin((Math.PI * bungkuk) / BUNGKUK), 1);
      r.tumpuk('farel', v, p.yaw); if (!bu) return; const { o } = bu, y = o.c.root.rotation.y; v.set(o.x + Math.sin(y) * 0.29, walkHeight(o.x, o.z) + 0.8, o.z + Math.cos(y) * 0.29); peluk(o.c, badan, v, a, y, halus(bu.w), Math.sin((Math.PI * bu.b) / 0.55), 1.2); r.tumpuk('bu', v, y);
    },
    tutup() { p.batasLaju = Infinity; p.char.usaiEkspresi(); if (gelap) hud.redup(null); if (bu) { bu.o.patuh = bu.o.dipegang = false; bu.o.gerak = undefined; bu.o.c.usaiEkspresi(); } if (!habis || r.dibawa('ember') < r.helai.length) { r.kembalikan(); r.buka(false); } },
  };
};
