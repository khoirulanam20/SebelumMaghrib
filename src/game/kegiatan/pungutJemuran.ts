import * as THREE from 'three';
import { N, PANJANG } from '../../actors/gerak';
import { wrap } from '../../actors/player';
import type { Rig } from '../../actors/rig';
import { walkHeight, type P2 } from '../../world/layout';
import { sebutan } from '../kenalan';
import { BANTU, DALAM, EMBER, PENUH, PERGI, TALI, TARIK, TERAS, dt as di, embusanDatang, hasilJemuran, kataJemuran, majuCuaca, mutuKain, tahapCuaca, type Cuaca } from '../tejoAturan';
import type { Buat, Orang } from './jenis';

// Enam belas jemuran diterbangkan angin dalam empat embusan, ke sekitar rumahnya. Farel membawanya paling banyak tiga sekali jalan, lalu menaruhnya di ember teras.
// Pengganti timernya cuaca: angin, gerimis, lalu deras. Tidak bisa gagal: yang terlambat basah atau kotor, dan kalau lama, yang punya rumah keluar membantu.
const halus = (t: number) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };
const JANGKAU = 1.35, BUNGKUK = 0.6, TUTUP_MATA = 5, DEKAT_TALI = 4.5, TUNGGU_LIHAT = 6, KE_MUKA = 14, PENUTUP = 1.9;
const KATA = {
  mulai: 'Waduh, jemurannya terbang!', lagi: 'Lepas lagi! Anginnya makin kencang.', gerimis: 'Yah, gerimis. Cepetan, nanti basah semua!', deras: 'Deras banget! Tinggal sedikit lagi!', muka: 'Hmmph! Nggak kelihatan!', ayam: 'Eh, ayam! Balikin celananya!',
  penuh: 'Penuh. Taruh dulu di ember.', kering: 'Selamat semua! Nggak ada yang basah.', basah: 'Fiuh. Basah sedikit, yang penting lengkap.', ibu: 'Ya ampun, hujan! Sini, Nak, Ibu bantu.',
};
type Pembantu = Orang & { gerak?: { pose: 'jalan' | 'diam'; laju: number } };

/** Memeluk tumpukan kain. `w` = seberapa jauh tangannya sudah naik, `b` = membungkuk. */
function peluk(c: Rig, badan: Float32Array, v: THREE.Vector3, a: THREE.Vector3, yaw: number, w: number, b: number, besar: number) {
  if (w < 0.01 && b < 0.01) return; badan.fill(0); badan[N.dada] = -0.08 * w + 0.7 * b; badan[N.leher] = -0.2 * b; badan[N.jongkok] = 0.5 * b; c.lakon(badan); if (w < 0.01) return;
  const s = Math.sin(yaw), z = Math.cos(yaw); for (const n of ['L', 'R'] as const) { const g = n === 'L' ? 1 : -1; c.genggam(n, 0.35); c.raih(n, a.set(v.x + z * g * 0.11 * besar, v.y - 0.02, v.z - s * g * 0.11 * besar), w); }
}

export const pungutJemuran: Buat = (d, usai) => {
  const { player: p, hud, tejo: r } = d, badan = new Float32Array(PANJANG), v = new THREE.Vector3(), a = new THREE.Vector3(), E = di(EMBER.u, EMBER.v), Y = di(1, 8), T = di((TALI.u0 + TALI.u1) / 2, TALI.v), B = r.badai;
  let t = 0, w = 0, bungkuk = 0, gelap = 0, muka = -1, habis = false, dekat: ReturnType<typeof r.dekat> = null, diEmber = false, penuh = false, cuaca: Cuaca = tahapCuaca(B.w), belumLihat = 0, keMuka = -1, beres = 0, sela = 0, hitung = -1, tarik = 0;
  const sudah = new Set<string>(), antre: [string, string][] = [];
  /** Sekali saja, bergantian kalau berdekatan. */ const ucap = (k: keyof typeof KATA, siapa = 'Farel') => { if (sudah.has(k)) return; sudah.add(k); antre.push([siapa, KATA[k]]); };
  /** Yang punya rumah: jalurnya, dan yang sedang dituju. */ let bu: { o: Pembantu; jalur: P2[]; tahap: 'keluar' | 'cari' | 'ember' | 'naik' | 'tunggu'; w: number; b: number; t: number } | null = null;
  B.jalan = true; if (!B.t) ucap('mulai'); hud.toast('Kumpulkan jemurannya ke ember di teras', 3.6);
  const selesai = () => { if (habis) return; habis = true; usai(hasilJemuran(!!bu)); };
  /** Embusan berikutnya: ditunggu sebentar sampai talinya terlihat, supaya kainnya tampak terbang. */
  const badai = (dt: number) => {
    B.t += dt; B.w += dt; B.sejak += dt; const diLuar = r.dibawa('jatuh') + r.dibawa('terbang') + r.dibawa('ayam');
    if (embusanDatang(B.gel, B.sejak, diLuar, Math.hypot(p.pos.x - T.x, p.pos.z - T.z) < DEKAT_TALI) && muka < 0) { belumLihat += dt; if (d.terlihat(T) || belumLihat > TUNGGU_LIHAT) { belumLihat = 0; B.gel++; B.sejak = 0; B.w = majuCuaca(B.w, B.gel); r.lepaskan(B.gel); if (B.gel === 1) ucap('lagi'); if (r.untukMuka?.k.d.gel === B.gel) keMuka = 1.6; } }
    if (keMuka > 0 && (keMuka -= dt) <= 0) { const h = r.untukMuka; if (h && !p.riding && Math.hypot(p.pos.x - T.x, p.pos.z - T.z) < KE_MUKA) { muka = 0; r.keKepala(h); } else if (h) r.jatuhkan(h); }
    const c = tahapCuaca(B.w); if (c !== cuaca) { cuaca = c; if (c !== 'angin') ucap(c); }
    if (r.dibawa('ayam')) ucap('ayam'); if (muka > 0.95) ucap('muka');
  };
  const ambilSatu = (h: NonNullable<typeof dekat>) => { tarik = 0; r.ambil(h, 'farel'); bungkuk = BUNGKUK; if (r.dibawa('farel') >= PENUH && r.tersisa) ucap('penuh'); };
  const singkir = () => { const h = r.helai.find((q) => q.st === 'kepala'); muka = -1; if (h) r.ambil(h, 'farel'); };
  /** Berjalan sepanjang jalurnya. true = sudah sampai. */
  const jalan = (q: NonNullable<typeof bu>, dt: number, laju: number) => {
    const { o, jalur } = q, k = jalur[0]; if (!k) { o.gerak = { pose: 'diam', laju: 1.4 }; return true; } const x = k.x - o.x, z = k.z - o.z, l = Math.hypot(x, z); if (l < 0.08) { jalur.shift(); return !jalur.length; }
    const s = Math.min(l, laju * dt); o.x += (x / l) * s; o.z += (z / l) * s; o.yaw += wrap(Math.atan2(x, z) - o.yaw) * Math.min(1, dt * 8); o.gerak = { pose: 'jalan', laju }; return false;
  };
  const membantu = (dt: number) => {
    if (!bu) { if (B.t < BANTU || r.dibawa('ember') === r.helai.length) return; const o = d.orang('Bu Tejo') as Pembantu | undefined; if (!o) return; r.buka(true); o.patuh = o.dipegang = true; Object.assign(o, { x: DALAM.x, z: DALAM.z, yaw: DALAM.yaw }); bu = { o, jalur: [], tahap: 'keluar', w: 0, b: 0, t: 0 }; ucap('ibu', sebutan(d.s, 'Bu Tejo')); return; }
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
    get titik() { if (beres || muka >= 0) return null; if (penuh) return diEmber ? null : E; if (dekat) return null; const h = r.dekat(p.pos, 45); return h ? h.k.mesh.position : r.dibawa('farel') ? E : r.tersisa ? Y : null; },
    tombol: {
      get label() { return habis || beres ? null : p.riding ? (p.speed < 1.2 ? `Turun dari ${p.bike.jenis}` : null) : muka >= 0.9 ? 'Singkirkan dari muka' : muka >= 0 ? null : diEmber && r.dibawa('farel') ? 'Taruh di ember' : dekat ? (dekat.k.d.y ? 'Tahan untuk menarik' : 'Ambil') : null; },
      use() { if (habis || beres) return; if (p.riding) return p.naikTurun(); if (muka >= 0) return singkir(); if (diEmber && r.dibawa('farel')) { r.masukEmber('farel'); bungkuk = BUNGKUK; return; } if (dekat && !dekat.k.d.y) ambilSatu(dekat); },
    },
    update(dt) {
      if (habis) return; t += dt; badai(dt); sela -= dt; if (sela <= 0 && antre.length) { const [siapa, teks] = antre.shift()!; hud.gumam(siapa, teks, 3); sela = 3.2; } bungkuk = Math.max(0, bungkuk - dt); if (Math.hypot(p.pos.x - Y.x, p.pos.z - Y.z) > PERGI && !beres) { habis = true; return d.batal(); }
      if (muka >= 0) { muka += dt; if (muka > TUTUP_MATA) singkir(); } const g = muka > 0.95 ? 0.6 : 0; if (gelap !== g) { gelap += Math.sign(g - gelap) * Math.min(Math.abs(g - gelap), dt * 3); hud.redup(gelap || null); } p.batasLaju = muka > 0.95 ? 1.1 : Infinity;
      diEmber = Math.hypot(p.pos.x - E.x, p.pos.z - E.z) < JANGKAU; penuh = r.dibawa('farel') >= PENUH; dekat = muka < 0 && !p.riding && !penuh ? r.dekat(p.pos) : null; membantu(dt); if (dekat?.k.d.y && !(diEmber && r.dibawa('farel')) && d.input.held('interaksi')) { tarik += dt / TARIK; const q = dekat.k.mesh.position; if (p.speed < 0.3) p.yaw += wrap(Math.atan2(q.x - p.pos.x, q.z - p.pos.z) - p.yaw) * Math.min(1, dt * 8); if (tarik >= 1) ambilSatu(dekat); } else tarik = Math.max(0, tarik - dt * 3);
      const n = r.dibawa('ember'); if (tarik > 0) { hitung = -1; hud.ukur(tarik, 'Tersangkut', 'baju'); } else if (n !== hitung) { hitung = n; hud.ukur(n / Math.max(1, r.helai.length), `${n} dari ${r.helai.length}`, 'baju'); }
      if (beres) { if ((beres -= dt) <= 0) selesai(); return; }
      if (r.helai.length && n === r.helai.length && bungkuk <= 0 && r.helai.every((h) => h.u >= 1) && (!bu || bu.tahap === 'tunggu')) { const m = r.helai.map((h) => mutuKain(h.basah, h.kotor)); beres = PENUTUP; antre.length = 0; sela = 0; hud.toast(kataJemuran(m), 3); if (!bu) ucap(m.every((q) => q === 'bersih') ? 'kering' : 'basah'); }
    },
    akhir(dt) {
      const n = r.dibawa('farel'), s = Math.sin(p.yaw), z = Math.cos(p.yaw); w += (+(n > 0) - w) * Math.min(1, dt * 9); v.set(p.pos.x + s * 0.25, p.pos.y + 0.5 + Math.sin(t * 9) * 0.008 * Math.min(1, p.speed), p.pos.z + z * 0.25);
      if (muka > 0.95) { badan.fill(0); badan[N.leher] = 0.12; badan[N.L] = badan[N.R] = -1.5 + Math.sin(t * 5) * 0.25; badan[N.L + 3] = badan[N.R + 3] = -0.5; badan[N.dada + 1] = Math.sin(t * 3) * 0.2; p.char.lakon(badan); } else peluk(p.char, badan, v, a, p.yaw, w, Math.max(Math.sin((Math.PI * bungkuk) / BUNGKUK), halus(tarik * 4) * 0.55), 1);
      if (tarik > 0 && dekat && !n) { const q = dekat.k.mesh.position, x = halus(tarik * 5); for (const g of ['L', 'R'] as const) { const b = g === 'L' ? 0.1 : -0.1; p.char.genggam(g, 0.7); p.char.raih(g, a.set(q.x - s * 0.22 + z * b, q.y + 0.06 + 0.03 * Math.sin(t * 14), q.z - z * 0.22 - s * b), x); } }
      r.goyang(tarik > 0 ? dekat : null, tarik, t);
      r.tumpuk('farel', v, p.yaw); if (!bu) return; const { o } = bu, y = o.c.root.rotation.y; v.set(o.x + Math.sin(y) * 0.29, walkHeight(o.x, o.z) + 0.8, o.z + Math.cos(y) * 0.29); peluk(o.c, badan, v, a, y, halus(bu.w), Math.sin((Math.PI * bu.b) / 0.55), 1.2); r.tumpuk('bu', v, y);
    },
    tutup() { B.jalan = false; hud.ukur(null); p.batasLaju = Infinity; p.char.usaiEkspresi(); if (gelap) hud.redup(null); if (bu) { bu.o.patuh = bu.o.dipegang = false; bu.o.gerak = undefined; bu.o.c.usaiEkspresi(); } if (!habis || r.dibawa('ember') < r.helai.length) { r.kembalikan(); r.buka(false); } },
  };
};
