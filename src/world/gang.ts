import * as THREE from 'three';
import type { Builder } from './builder';
import { BUDI, inGutter, HOUSES, JALUR, LURUS, MULUT, MELATI, POTONGAN, SELOKAN, TEMPAT, TUTUP, diTapak, padaJalan, tepiJalan, tertutup, type HouseDef } from './layout';
import { terdekat } from './jalur.ts';
import { pompa, tempatDuduk } from './benda';
import * as P from './props';
import { catRumah } from './ragam';
import { simpang } from './jalan';
import { TIANG, kabel } from './listrik';
import { bush, rumpun, tree } from './tumbuhan';
import { catatLampu } from '../render/sorotLampu';
import { tambahanMbah } from './kamarMbah';
import { TIANG_LISTRIK, posRonda } from './iklan';

/** Tempat parkir sepeda milik warga. Diisi saat kampung dibangun; sepedanya sendiri dibuat di actors/player.ts. */
export const SEPEDA_WARGA: { x: number; z: number; yaw: number; /** Kunci di SEPEDA_RUMAH (game/spekSepeda.ts). */ rumah: string }[] = [];

/** Deretan pagar dari satu titik ke titik lain, beserta tabrakannya. */
function fence(b: Builder, parts: string[], x0: number, z0: number, x1: number, z1: number) {
  const len = Math.hypot(x1 - x0, z1 - z0), n = Math.round(len / 2.4), rot = -Math.atan2(z1 - z0, x1 - x0);
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; b.prop(parts[i % parts.length], x0 + (x1 - x0) * t, 0, z0 + (z1 - z0) * t, rot); }
  b.at((x0 + x1) / 2, 0, (z0 + z1) / 2, rot, () => b.collide(len, 0.16, 0, 0, 1));
  liar(b, x0, z0, x1, z1, 0.16);
}
/** Rumput liar di pangkal pagar dan tembok, bergerombol dan tidak rata. Yang jatuh di jalan, selokan, atau depan pintu dilewati. */
function liar(b: Builder, x0: number, z0: number, x1: number, z1: number, tebal: number) {
  const len = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / len, uz = (z1 - z0) / len, n = Math.floor(len / 0.55);
  for (let i = 0; i < n; i++) {
    const k = Math.abs(Math.round(x0 * 13 + z0 * 7 + i * 5)), acak = Math.abs(Math.sin(k * 12.9898) * 43758.5453) % 1; if (acak < 0.52) continue;
    const t = (i + 0.2 + acak * 0.6) * 0.55, sisi = (k % 2 ? 1 : -1) * tebal, x = x0 + ux * t - uz * sisi, z = z0 + uz * t + ux * sisi;
    if (tepiJalan(x, z) < 0.12 || tertutup(x, z, 0.1)) continue; rumpun(b, x, z, k, 0.38 + acak * 0.3);
  }
}
const BAMBU = ['pagar', 'pagar2'];

/** Gelap lembut di kaki tembok depan dan di bawah bangku teras. Keduanya menyatu dengan model rumahnya. */
export function teduhTeras(b: Builder, c: boolean) { b.teduh(c ? 5.9 : 6.3, 3.8, 0, -0.705, 0.3, 3); if (!c) b.teduh(1.3, 0.42, -1.85, 1.62, 0.3, 0.5); }
function house(b: Builder, h: HouseDef, i: number) {
  b.prop(h.kind, h.x, 0, h.z, h.rot, 1, catRumah(i));
  b.at(h.x, 0, h.z, h.rot, () => {
    const c = h.kind === 'rumah_c', B = h.kind.startsWith('rumah_b');
    b.collide(c ? 6.3 : 6.9, 4.25, 0, -0.93, c ? 5.6 : 3.6); teduhTeras(b, c);
    b.occlude(c ? 6 : 6.7, 4.05, 0, -0.93, c ? 5 : 3.1); b.occlude(c ? 6 : 6.7, 1.7, 0, -0.87, c ? 5.8 : 4, c ? 4.9 : 3); // badan, lalu isi atap
    for (const s of [-1, 1]) b.collide(0.3, 0.3, s * 3.3, 2.98, 2.6);
    b.collide(c ? 7 : 8, c ? 2.2 : 2.7, 0, 2.4, c ? 5.2 : 3.4, 2.5); // atap teras atau balkon: hanya menghalangi kamera
    if (c) { b.collide(0.95, 4.6, 3.66, 0.2, 2.7); tempatDuduk(b, 1.3, 0.4, -1.6, 1.65, 0.765, { sandar: true, depan: 0.17 }); }
    else tempatDuduk(b, 1.35, 0.5, -1.85, 1.62, 0.753, { sandar: true, depan: 0.235, h: 0.85 });
    if (B) tempatDuduk(b, 1.3, 0.4, 1.85, 1.6, 0.765, { sandar: true, depan: 0.17 });
    if (B) b.collide(0.75, 0.3, 2.85, 3.48, 0.6); else b.collide(1.1, 0.3, -2.96, 3.48, 0.6);
    if (!c) b.collide(0.35, 0.75, 3.87, 0.55, 0.7);
    if (h.kind === 'rumah') return;
    // perabot halaman dilewati kalau jatuh di jalan atau di rumah tetangga
    const ok = (u: number, v: number) => { const q = diTapak(h, u, v); return tepiJalan(q.x, q.z) > 0.6 && !tertutup(q.x, q.z, 0.6, h); };
    // samping rumah: jemuran, pompa air, atau toren, berbeda-beda menurut urutan rumah
    if (ok(i % 2 ? 2.6 : -2.6, -3.6)) { b.prop('antena', i % 2 ? 2.6 : -2.6, 0, -3.6, i); b.collide(0.12, 0.12, i % 2 ? 2.6 : -2.6, -3.6, 5); }
    if (i % 2 === 0 && ok(-5.4, -2.3) && ok(-5.4, 0.3)) { b.prop('jemuran', -5.4, 0, -1, Math.PI / 2); for (const s of [-1.3, 1.3]) b.collide(0.2, 0.2, -5.4, -1 + s, 1.8); }
    if (i % 2 === 1 && ok(-5.2, -1.6)) pompa(b, -5.2, -1.6, 0.4);
    if (i % 4 === 2 && ok(5.3, -2.4)) { b.prop('toren', 5.3, 0, -2.4); b.collide(1.3, 1.3, 5.3, -2.4, 4.6); }
    if (i % 3 === 2 && ok(-4.3, 1.2)) SEPEDA_WARGA.push({ ...diTapak(h, -4.3, 1.2), yaw: h.rot + 0.3, rumah: `${i}` });
    if (ok(-4.4, 3.2)) bush(b, -4.4, 3.2, i * 4 + 1);
    if (ok(4.7, 2.9)) bush(b, 4.7, 2.9, i % 2 ? i * 4 : i * 4 + 2);
    if (ok(4.3, -2.6)) bush(b, 4.3, -2.6, i * 4 + 3);
  });
}

/** Kaveling tiap rumah: pagar depan yang mengikuti lengkung jalannya dan berbeda tiap rumah, serta kebun di belakang. */
function kaveling(b: Builder) {
  const kosong = (x: number, z: number, m: number) => tepiJalan(x, z) > m && !tertutup(x, z, m);
  // jalan di depan tiap rumah, letak pintunya di sepanjang jalan itu, dan di sisi mana
  const depan = HOUSES.map((q, i) => { const d = diTapak(q, 0, q.d / 2 + 1), m = terdekat(JALUR, d.x, d.z), p = padaJalan(m.jalur, m.s); return { i, j: m.jalur, s: m.s, kanan: (d.x - p.x) * p.nx + (d.z - p.z) * p.nz > 0, dekat: m.jarak < 13 && m.jalur.jenis !== 'aspal' }; }).filter((q) => q.dekat);
  for (const r of depan) {
    const j = r.j, h = j.lebar / 2, gang = j === MELATI;
    // rumah Budi dan dua rumah di seberangnya sudah punya pagar sendiri (yardBudi)
    if (r.i === 0 || (gang && !r.kanan && r.s > LURUS.dari - 3 && r.s < LURUS.sampai + 3)) continue;
    const tetangga = depan.filter((o) => o !== r && o.j === j && o.kanan === r.kanan), batas = (arah: number) => Math.min(6.6, arah > 0 ? j.panjang - r.s - 1 : r.s - 1, ...tetangga.filter((o) => (o.s - r.s) * arah > 0).map((o) => Math.abs(o.s - r.s) / 2));
    // di gang tanah tidak ada tembok: pagarnya bambu, kayu, atau tanaman
    const sisi = gang && r.kanan ? SELOKAN.luar + 0.35 : (r.kanan ? 1 : -1) * (h + 0.65), jenis = gang ? r.i % 5 : [0, 3, 2, 4, 3][r.i % 5], L = jenis === 1 ? 3 : 2.4, ke = r.kanan ? 1 : -1;
    for (const arah of [-1, 1]) {
      // dua ruas pagar, masing-masing mulai dari tepi pintu pagar
      const n = jenis === 4 ? 0 : Math.floor((batas(arah) - 1.4) / L);
      let ujung: ReturnType<typeof padaJalan> | null = null;
      for (let k = 0; k < n; k++) {
        const a = padaJalan(j, r.s + arah * (1.4 + k * L), sisi), c = padaJalan(j, r.s + arah * (1.4 + (k + 1) * L), sisi), x = (a.x + c.x) / 2, z = (a.z + c.z) / 2;
        if (simpang(j, x, z, 1) || simpang(j, c.x, c.z, 0.6) || tertutup(x, z, 0.5) || tertutup(c.x, c.z, 0.3) || [a, c, { x, z }].some((q) => inGutter(q.x, q.z, -0.3))) break; // selokannya membelok memotong garis pagar
        if (jenis === 1) {
          const rot = -Math.atan2(c.z - a.z, c.x - a.x);
          b.prop(k % 2 ? 'tembok2' : 'tembok', x, 0, z, rot); b.at(x, 0, z, rot, () => b.collide(L, 0.26, 0, 0, 1.05)); liar(b, a.x, a.z, c.x, c.z, 0.22); ujung = c;
        } else if (jenis === 3) for (const t of [0.25, 0.75]) bush(b, a.x + (c.x - a.x) * t, a.z + (c.z - a.z) * t, k % 2 ? k * 4 + 1 : k * 4);
        else fence(b, jenis === 0 ? BAMBU : ['pagar_kayu'], a.x, a.z, c.x, c.z);
      }
      if (ujung) b.prop('tembok_ujung', ujung.x, 0, ujung.z);
      const pot = padaJalan(j, r.s + arah * 1.75, sisi + ke * 0.45);
      if (kosong(pot.x, pot.z, 0.3)) b.prop(['pot1', 'pot2', 'pot3'][(r.i + (arah > 0 ? 1 : 0)) % 3], pot.x, 0.02, pot.z, r.i * 1.7, 1.05);
    }
  }
  // kebun belakang: pisang dan kelapa
  HOUSES.forEach((q, i) => {
    if (q === BUDI) return;
    const titik: [number, number, typeof P.banana][] = [[-2.6, -6.4, P.banana], [2.4, -7.2, i % 3 ? P.banana : P.palm], [-0.4, -9.4, i % 2 ? P.palm : P.banana]];
    titik.forEach(([u, v, fn], k) => { const p = diTapak(q, u, v); if (kosong(p.x, p.z, 1.8) && tepiJalan(p.x, p.z) > 2.6) fn(b, p.x, p.z, i * 7 + k); });
  });
  // penanda di belokan: pohon besar di sisi luar tikungan
  for (const [s, o] of [[30, -1], [84, 1], [103, -1], [122, 1], [141, -1]]) {
    const p = padaJalan(MELATI, s, o * (MELATI.lebar / 2 + 3.4)); if (!kosong(p.x, p.z, 1.6)) continue;
    tree(b, p.x, p.z, Math.round(s) * 4 + (Math.round(s) % 2), 1.5);
  }
}

function yardBudi(b: Builder) {
  tambahanMbah(b);
  fence(b, BAMBU, -28.6, -37.3, -23.8, -37.3); fence(b, BAMBU, -20.2, -37.3, -15.4, -37.3);
  fence(b, BAMBU, -28.7, -44.5, -28.7, -37.3); fence(b, BAMBU, -15.3, -37.3, -15.3, -44.5);
  // tembok seberang gang, terbuka di depan pintu dua rumah di sana
  for (const x of [-34, -31, -24.9, -21.9, -13.8]) {
    b.prop(Math.round(x) % 2 ? 'tembok' : 'tembok2', x, 0, -31.35);
    b.at(x, 0, -31.35, 0, () => b.collide(3, 0.26, 0, 0, 1.05)); liar(b, x - 1.45, -31.35, x + 1.45, -31.35, 0.22);
  }
  for (const x of [-29.5, -20.4, -12.3]) b.prop('tembok_ujung', x, 0, -31.35);
  // semuanya di tanah: tidak di atas kanstin (z -31,72) maupun bibir selokan (z -36,9), yang lebih tinggi dari tanahnya
  const pots: [string, number, number, number][] = [
    ['pot1', -30.4, -31.03, 1], ['pot2', -30.0, -31.0, 1], ['pot3', -26.88, -31.3, 1], ['pot2', -26.2, -30.98, 1.05], ['pot1', -15.62, -31.3, 1],
    ['pot2', -15.15, -30.98, 0.9], ['pot3', -13.5, -30.98, 0.95], ['pot2', -24.0, -37.62, 1], ['pot3', -19.95, -37.62, 0.9], ['pot1', -33.7, -30.98, 1.1],
  ];
  pots.forEach(([n, x, z, s], i) => b.prop(n, x, 0.02, z, i * 1.7, s));
  b.prop('jemuran', -16.9, 0, -42.4, Math.PI / 2); b.at(-16.9, 0, -42.4, 0, () => { b.collide(0.2, 0.2, 0, -1.3, 1.8); b.collide(0.2, 0.2, 0, 1.3, 1.8); });
  const plants: [number, number, number][] = [[-28.2, -38, 1], [-27.7, -37.7, 0.8], [-16, -37.9, 1], [-28.2, -41.5, 1.2], [-28.1, -44, 1], [-15.9, -45, 1.1], [-34.8, -37.6, 1.1], [-33.6, -37.8, 0.9], [-31.2, -37.7, 1], [-13.4, -37.7, 1], [-24.4, -30.7, 0.9], [-19.7, -30.6, 1], [-33, -30.4, 1.1], [-14.6, -30.5, 1]];
  plants.forEach(([x, z], i) => bush(b, x, z, i % 3 === 1 ? i * 4 : i * 4 + 1));
}

/** Rumput liar, pohon, tiang listrik, dan perabot di sepanjang Gang Melati. */
function street(b: Builder) {
  const j = MELATI, h = j.lebar / 2, pintu = HOUSES.map((q) => diTapak(q, 0, q.d / 2 + 1.5));
  for (let i = 0; i < 300; i++) {
    const s = 5 + ((i * 7.31) % (j.panjang - 10)), sisi = [-h - 0.92, -h - 0.38, h + 1.12, h + 1.5][i % 4] + Math.sin(i * 3.7) * 0.06, q = padaJalan(j, s, sisi);
    if (simpang(j, q.x, q.z, 1) || pintu.some((d) => Math.hypot(d.x - q.x, d.z - q.z) < 2.4) || (sisi > 0 && TUTUP.some(([t, w]) => Math.abs(t - s) < w + 0.4))) continue;
    rumpun(b, q.x, q.z, i, 0.75 + (i % 4) * 0.18);
  }
  const kosong = (x: number, z: number, m: number) => tepiJalan(x, z) > m && !tertutup(x, z, m);
  const trees: [number, number, number][] = [[-28.2, -29.6, 1], [-16.2, -39.3, 0.85], [-31.6, -40.2, 1.05], [-67, -39.5, 1.05], [-49, -29, 1], [-84, -28.5, 0.95], [2.6, -28.6, 0.95], [-12.6, -40.6, 0.8], [18, -39.8, 1.05], [36, -39.6, 0.95], [20, -28.4, 0.9], [52, -29, 1.05], [-33.5, -14, 1], [3.8, -16.5, 0.9]];
  trees.forEach(([x, z, s], i) => { if (!kosong(x, z, 1.2)) return; tree(b, x, z, i * 4 + (i % 2), s); });

  // tiang listrik di sisi tanpa selokan, kabelnya mengikuti lengkung gang
  const poles: ReturnType<typeof padaJalan>[] = [];
  for (let s = LURUS.dari + 1.4 - 22.2 * 2; s < j.panjang - 6; s += 22.2) {
    let q = padaJalan(j, s, -h - 0.15); if (simpang(j, q.x, q.z, 1.2)) q = padaJalan(j, s + 4, -h - 0.15);
    // di mulut gang kanstinnya melengkung keluar, jadi tiangnya mundur ke belakang lengkungan
    for (const m of MULUT) { const { sa } = m.sudut[0]; if ((s - sa) * m.arah < 0.8) q = padaJalan(j, sa + m.arah * 0.8, -h - 0.5); }
    poles.push(q); TIANG_LISTRIK.push({ x: q.x, z: q.z, hadap: Math.atan2(q.nx, q.nz), r: 0.15 }); b.prop('tiang', q.x, 0, q.z, Math.atan2(q.nx, q.nz)); b.at(q.x, 0, q.z, Math.atan2(q.nx, q.nz), () => b.add(new THREE.SphereGeometry(0.13, 10, 6), 0xffe2a8, 0, 5.29, -1.12, undefined, undefined, 'jalan')); { const a = Math.atan2(q.nx, q.nz); catatLampu(q.x - Math.sin(a) * 1.12, 5.2, q.z - Math.cos(a) * 1.12, 4.2); } b.at(q.x, 0, q.z, 0, () => b.collide(0.3, 0.3, 0, 0, 3));
  }
  const at = (q: (typeof poles)[number], o: number) => new THREE.Vector3(q.x + q.nx * o, 6.78, q.z + q.nz * o);
  for (let i = 1; i < poles.length; i++) for (const o of [-0.65, -0.3, 0.3, 0.65]) kabel(b, at(poles[i - 1], o), at(poles[i], o), 0.45 + Math.abs(o) * 0.35);
  TIANG.push(poles.map((q) => ({ gantungan: [at(q, -0.65), at(q, 0.65)] })));

  const thing = (part: string, q: { x: number; z: number }, rot: number, w: number, d: number, h: number) => { if (!kosong(q.x, q.z, 0.5)) return; b.prop(part, q.x, 0.02, q.z, rot); b.at(q.x, 0, q.z, rot, () => b.collide(w, d, 0, 0, h)); };
  const R = TEMPAT.rental;
  thing('telepon', diTapak(R, 5.2, 2.6), R.rot, 0.7, 0.55, 1.95);
  for (const q of [diTapak(R, -4.6, 2.4), { x: -43, z: -30.8 }, { x: 13.2, z: -37.8 }]) thing('ban', q, 0, 0.8, 0.8, 0.6);
  const parkir = diTapak(R, 4.2, 3.6); if (kosong(parkir.x, parkir.z, 0.5)) SEPEDA_WARGA.push({ ...parkir, yaw: R.rot + 0.5, rumah: 'rental' });
}

function places(b: Builder) {
  const W = TEMPAT.warung, R = TEMPAT.rental, P = TEMPAT.pos, M = TEMPAT.musala;
  b.prop('warung', W.x, 0, W.z, W.rot); { const q = diTapak(W, 0, 2.5); catatLampu(q.x, 2.6, q.z, 3.6, { warung: true }); } // cahaya yang keluar dari bukaan warung
  b.at(W.x, 0, W.z, W.rot, () => {
    b.collide(5.6, 3.6, 0, -0.65, 3.6); b.collide(5.9, 1.7, 0, 1.95, 3.4, 2.5); b.collide(0.4, 0.3, -0.16, 1.52, 0.7); b.collide(0.42, 0.42, -2.4, 1.56, 0.66); /* termos es dan karung jagung dari isiWarung.ts */
    tempatDuduk(b, 1.8, 0.4, -1.4, 2.2, 0.674, { sandar: true }); b.collide(0.56, 0.56, 2.56, 2.43, 0.9); b.collide(0.5, 2.2, 3.05, -0.25, 0.9); /* drum; krat dan galon di samping */
    // tanpa b.occlude: papan dindingnya bercelah, penjaganya sedikit terlihat dari belakang
    b.sign('WARUNG MBAH', 2.8, 0.54, 0, 3.08, 1.19, '#f3e4c0', '#6b3f22');
  });
  b.prop('rental', R.x, 0, R.z, R.rot);
  b.at(R.x, 0, R.z, R.rot, () => {
    b.collide(6.4, 0.3, 0, -2.75, 4.2); for (const s of [-1, 1]) { b.collide(1.1, 4.4, s * 2.65, -0.7, 4.2); }
    b.collide(5, 0.9, 0, -2.3, 1.3); b.collide(7.1, 5.8, 0, -0.55, 4.6, 3);
    tempatDuduk(b, 1.7, 0.4, -2, 2.5, 0.665, { depan: 0.17 }); b.collide(0.7, 0.4, 2.45, 2.45, 1); b.at(3.55, 0, 0.3, Math.PI / 2, () => tempatDuduk(b, 1.7, 0.4, 0, 0, 0.465, { sandar: true, depan: 0.17 }));
    b.occlude(6.2, 0.04, 0, -2.87, 3); for (const s of [-1, 1]) b.occlude(0.04, 4.2, s * 3.17, -0.7, 3);
    b.sign('RENTAL GIM JAYA', 4.3, 0.78, 0, 3.95, 2.08, '#f6edd2', '#24548a');
    b.at(2.45, 0.2, 2.45, -0.25, () => b.sign('GIM 1000/JAM', 0.5, 0.2, 0, 0.7, 0.03, '#33413a', '#f4ecd2'));
  });
  b.prop('pos_ronda', P.x, 0, P.z, P.rot);
  b.at(P.x, 0, P.z, P.rot, () => { b.collide(3.2, 2.5, 0, 0, 1.2); b.collide(4, 3.5, 0, 0, 3.4, 2.4); b.sign('POS RONDA', 1.5, 0.34, 0, 2.36, 1.24, '#f3e4c0', '#6b3f22'); posRonda(b); });
  b.prop('musala', M.x, 0, M.z, M.rot);
  b.at(M.x, 0, M.z, M.rot, () => {
    b.collide(7.4, 5.8, 0, -1, 5); b.collide(9.8, 9.8, 0, 0, 4.6, 3.1); b.collide(4, 4, 0, 0, 8, 4.6);
    for (const x of [-4.1, -1.45, 1.45, 4.1]) b.collide(0.3, 0.3, x, 4.1, 3);
    for (const s of [-1, 1]) { b.collide(2.5, 0.16, s * 2.78, 4.1, 1.2); b.collide(0.16, 2.2, s * 4.1, 3, 1.2); }
    b.collide(1.8, 1.8, 5.35, -3.3, 8); b.collide(1, 3.5, -5, -0.9, 1.5); b.collide(1.1, 0.35, -2.7, 4.75, 0.6); b.collide(1.3, 1.6, 3.1, 5.15, 2);
    b.occlude(7.2, 5.6, 0, -1, 3.6); b.occlude(3.2, 3.2, 0, 0, 5.4, 3.5);
    b.sign('MUSALA AL-IKHLAS', 2.5, 0.34, 0, 3.12, 4.22, '#f3e4c0', '#2f6b45');
  });
}

export function kampung(b: Builder) {
  b.prop(POTONGAN.nama, (POTONGAN.x0 + POTONGAN.x1) / 2, 0, POTONGAN.z);
  HOUSES.forEach((h, i) => house(b, h, i));
  yardBudi(b); kaveling(b); street(b); places(b);
}
