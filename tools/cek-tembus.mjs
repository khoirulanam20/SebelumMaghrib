// Seberapa dalam tangan dan lengan masuk ke badan, kepala, atau tas sendiri, di semua gerakan cutscene (KLIP) dan pose uji.
// Pakai: node tools/cek-tembus.mjs [--rinci] [--siapa Farel,Mbah] [--hanya silau,bisik]   Angkanya milimeter; sampai BATAS dianggap menempel.
import { M, THREE, TOKOH, bagian } from './tokoh-uji.mjs';

const h0 = process.argv.indexOf('--hanya'), HANYA = h0 < 0 ? null : process.argv[h0 + 1].split(','), BATAS = 12, RINCI = process.argv.includes('--rinci'), pilih = process.argv.indexOf('--siapa'), SIAPA = pilih < 0 ? ['Farel', 'Rangga', 'Nabila', 'Yanto', 'Mbah'] : process.argv[pilih + 1].split(','), larik = new Float32Array(M.PANJANG);
/** --toleh: kepalanya juga menoleh sejauh yang bisa terjadi di adegan. */
const TOLEH = process.argv.includes('--toleh') ? [-1.35, 1.35] : [0]; for (const s of SIAPA) TOKOH[s] ??= () => new M.Villager(M.WARGA[s]);
const LENGAN = /^(siku|jempol|telunjuk|jari)[LR]$/, BADAN = /^(dada|pinggul|leher)$/, SEL = 0.04, kunci = (x, y, z) => ((x / SEL + 99) | 0) * 1e6 + ((y / SEL + 99) | 0) * 1e3 + ((z / SEL + 99) | 0);
/** Titik permukaan badan beserta arah luarnya, disimpan per kotak kecil. */
function kulitLuar(b) {
  const peta = new Map();
  for (const q of b) {
    if (!q.tulang || /bayang|garis/.test(q.nama)) continue; const n = new Float32Array(q.p.length), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
    for (let t = 0; t < q.i.length; t += 3) { const [a, c, d] = [q.i[t], q.i[t + 1], q.i[t + 2]]; A.fromArray(q.p, a * 3); B.fromArray(q.p, c * 3).sub(A); C.fromArray(q.p, d * 3).sub(A); B.cross(C); for (const v of [a, c, d]) { n[v * 3] += B.x; n[v * 3 + 1] += B.y; n[v * 3 + 2] += B.z; } }
    for (let v = 0; v < q.p.length / 3; v++) { if (!BADAN.test(q.tulang[v])) continue; const l = Math.hypot(n[v * 3], n[v * 3 + 1], n[v * 3 + 2]); if (l < 1e-12) continue; const e = [q.p[v * 3], q.p[v * 3 + 1], q.p[v * 3 + 2], n[v * 3] / l, n[v * 3 + 1] / l, n[v * 3 + 2] / l, q.nama], k = kunci(e[0], e[1], e[2]); (peta.get(k) ?? peta.set(k, []).get(k)).push(e); }
  }
  return peta;
}
/** Berapa kali permukaan badan membungkus titik ini: 0 = di luar, sekitar 1 = di dalam. Rambut dan kain yang terbuka tidak menipunya. */
function bungkus(b, x, y, z) {
  let s = 0; for (const q of b) { if (!q.tulang) continue; const { p, i } = q; for (let t = 0; t < i.length; t += 3) {
    const a = i[t], c = i[t + 1], d = i[t + 2]; if (!BADAN.test(q.tulang[a])) continue; const ax = p[a * 3] - x, ay = p[a * 3 + 1] - y, az = p[a * 3 + 2] - z, bx = p[c * 3] - x, by = p[c * 3 + 1] - y, bz = p[c * 3 + 2] - z, cx = p[d * 3] - x, cy = p[d * 3 + 1] - y, cz = p[d * 3 + 2] - z;
    const A = Math.hypot(ax, ay, az), B = Math.hypot(bx, by, bz), C = Math.hypot(cx, cy, cz), v = ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx); s += 2 * Math.atan2(v, A * B * C + (ax * bx + ay * by + az * bz) * C + (bx * cx + by * cy + bz * cz) * A + (cx * ax + cy * ay + cz * az) * B);
  } }
  return Math.abs(s) / (4 * Math.PI);
}
function tembus(b) {
  const peta = kulitLuar(b); let dalam = 0, di = '', jumlah = 0; const calon = [];
  for (const q of b) if (q.tulang) for (let v = 0; v < q.p.length / 3; v++) {
    if (!LENGAN.test(q.tulang[v])) continue; const [x, y, z] = [q.p[v * 3], q.p[v * 3 + 1], q.p[v * 3 + 2]]; let d = 1, e = null;
    for (let i = -2; i < 3; i++) for (let j = -2; j < 3; j++) for (let k = -2; k < 3; k++) for (const c of peta.get(kunci(x + i * SEL, y + j * SEL, z + k * SEL)) ?? []) { const r = Math.hypot(x - c[0], y - c[1], z - c[2]); if (r < d) { d = r; e = c; } }
    if (!e) continue; const s = -((x - e[0]) * e[3] + (y - e[1]) * e[4] + (z - e[2]) * e[5]) * 1000; if (s > BATAS) calon.push([s, x, y, z, `${q.tulang[v]} ke ${e[6]}`]);
  }
  const loncat = Math.max(1, Math.ceil(calon.length / 24)); calon.sort((a, c) => c[0] - a[0]); for (let k = 0; k < calon.length; k += loncat) if (bungkus(b, calon[k][1], calon[k][2], calon[k][3]) > 0.6) { jumlah += loncat; if (calon[k][0] > dalam) { dalam = calon[k][0]; di = calon[k][4]; } }
  return { dalam, di, jumlah };
}
const hasil = [];
for (const siapa of SIAPA) {
  for (const [nama, k] of Object.entries(M.KLIP)) for (const toleh of TOLEH) { if (HANYA && !HANYA.includes(nama)) continue;
    let paling = { dalam: 0, di: '', jumlah: 0 }, t0 = 0; const n = k.kunci.length < 3 ? 1 : 8;
    for (let i = 0; i < n; i++) { const o = TOKOH[siapa](), t = (k.lama * (i + 0.5)) / n; o.t = 0.5; o.update(0.02, 'diam'); larik.fill(0); M.ambil(k, t, larik); larik[M.N.leher + 1] += toleh * 0.62; larik[M.N.dada + 1] += toleh * 0.22; o.lakon(larik); const r = tembus(bagian(o.root)); if (r.dalam > paling.dalam) { paling = r; t0 = t; } }
    hasil.push({ siapa, nama: toleh ? `${nama} menoleh ${toleh}` : nama, ...paling, t: t0 });
  }
  if (!HANYA) for (const [nama, f] of Object.entries(M.POSE_UJI)) { const o = TOKOH[siapa](); o.t = 0.5; const r = f(o) ?? o.root; hasil.push({ siapa, nama: 'pose ' + nama, ...tembus(bagian(r)), t: 0 }); }
}
for (const s of SIAPA) { const h = hasil.filter((x) => x.siapa === s), buruk = h.filter((x) => x.dalam > BATAS).sort((a, b) => b.dalam - a.dalam); console.log(`${s}: ${buruk.length} dari ${h.length} gerakan masuk lebih dari ${BATAS} mm, terdalam ${Math.max(...h.map((x) => x.dalam)).toFixed(0)} mm`); if (RINCI) for (const x of buruk) console.log(`  ${x.nama.padEnd(18)} ${x.dalam.toFixed(0).padStart(3)} mm  ${String(x.jumlah).padStart(4)} titik  ${x.di}  (detik ${x.t.toFixed(2)})`); }
