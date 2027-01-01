// Lembar uji badan tanpa browser: memasang tiap pose di src/dev/lembarUji.ts ke tokoh yang sebenarnya, lalu mengukur regangan kain dan kulitnya.
// Pakai: node tools/cek-badan.mjs [--tulis folder] [--src folder src] [--model folder glb]
// Hasil --tulis dibaca tools/blender/lembar.py (gambar dan bagian yang tembus).
import { mkdirSync, writeFileSync } from 'node:fs';
import { M, TOKOH, arg, bagian } from './tokoh-uji.mjs';

const TULIS = arg('tulis', null);
const baru = 'tanganUji' in M && 'bentuk' in M.Kid.prototype, POSE = { diam: (k) => k.update(0.02, 'diam'), ...M.POSE_UJI, ...(baru ? Object.fromEntries(M.BENTUK_UJI.map((b) => ['tangan ' + b, M.tanganUji(b)])) : {}) };
const jarak = (p, a, b) => Math.hypot(p[a * 3] - p[b * 3], p[a * 3 + 1] - p[b * 3 + 1], p[a * 3 + 2] - p[b * 3 + 2]);
/** Jarak terdekat jari tangan kiri ke permukaan batang yang digenggam (mm). Negatif = tembus. */
function jariKeBatang(b) {
  const q = b.find((x) => x.nama === 'benda').p, tengah = [0, 40].map((r) => [0, 1, 2].map((s) => { let j = 0; for (let k = 0; k < 10; k++) j += q[(r * 11 + k) * 3 + s]; return j / 10; })), [u, v] = tengah, d = v.map((x, s) => x - u[s]), dd = d.reduce((x, y) => x + y * y, 0), jari = [0, 40].map((r, i) => Math.hypot(...tengah[i].map((x, s) => x - q[r * 33 + s]))), out = {};
  for (const x of b) if (x.tulang) x.tulang.forEach((n, k) => { if (!/^(jempol|telunjuk|jari)L$/.test(n)) return; const p = [0, 1, 2].map((s) => x.p[k * 3 + s]), t = d.reduce((a, y, s) => a + y * (p[s] - u[s]), 0) / dd; if (t < 0 || t > 1) return; const j = Math.hypot(...p.map((y, s) => y - u[s] - d[s] * t)) - jari[0] - (jari[1] - jari[0]) * t; out[n] = Math.min(out[n] ?? 9, j); });
  return Object.entries(out).map(([n, j]) => `${n} ${(j * 1000).toFixed(1)} mm`).join(', ');
}
const KAIN = /kaus|kemeja|blus|lengan_panjang|kerudung|celana|rok/, daftar = [], kepala = [], buf = []; let letak = 0;
for (const [siapa, buat] of Object.entries(TOKOH)) {
  let acu = null; const baris = [];
  for (const [nama, f] of Object.entries(POSE)) {
    const k = buat(); k.t = 0.5; const o = f(k) ?? k.root, b = bagian(o); if (nama === 'diam') acu = b; if (nama === 'tangan genggam') kepala.push(`${siapa}: jarak jari ke batang ${jariKeBatang(b)}`);
    if (nama === 'diam') { const s = b.reduce((a, q) => a + q.i.length / 3, 0); kepala.push(`${siapa}: ${s} segitiga, ${[...new Set(b.flatMap((q) => q.tulang ?? []))].length ? k.root.getObjectsByProperty('isBone', true).length : 0} tulang`); }
    else for (const [jenis, saring] of [['kain', (q) => KAIN.test(q.nama)], ['kulit', (q) => /kulit|dewasa_lengan/.test(q.nama)]]) {
      let maks = 0, luas = 0, di = ''; for (const q of b.filter((x) => x.tulang && saring(x))) { const r = acu.find((x) => x.nama === q.nama)?.p; if (!r) continue; for (let t = 0; t < q.i.length; t += 3) { let besar = 0; for (const [x, y] of [[0, 1], [1, 2], [2, 0]]) { const l0 = jarak(r, q.i[t + x], q.i[t + y]); if (l0 > 1e-3) besar = Math.max(besar, (jarak(q.p, q.i[t + x], q.i[t + y]) - l0) / Math.max(l0, 0.006)); } if (besar > maks) { maks = besar; di = q.nama + '/' + q.tulang[q.i[t]]; } if (besar > 1) luas++; } }
      baris.push({ pose: nama, jenis, maks, luas, di });
    }
    if (TULIS) for (const q of b) { const d = [q.p, q.i]; kepala.isi ??= []; kepala.isi.push({ siapa, pose: nama, nama: q.nama, warna: q.warna, titik: q.p.length / 3, segitiga: q.i.length / 3, di: letak, tulang: q.tulang }); for (const x of d) { buf.push(Buffer.from(x.buffer, x.byteOffset, x.byteLength)); letak += x.byteLength; } }
  }
  daftar.push([siapa, baris]);
}
console.log(kepala.join('\n'));
for (const [siapa, baris] of daftar) { console.log(`\n${siapa}`); for (const p of new Set(baris.map((b) => b.pose))) console.log('  ' + p.padEnd(16) + baris.filter((b) => b.pose === p).map((b) => `${b.jenis} ${(1 + b.maks).toFixed(2)}x, ${String(b.luas).padStart(3)} segitiga lebih dari 2x (${b.di})`.padEnd(66)).join('')); }
if (TULIS) { mkdirSync(TULIS, { recursive: true }); writeFileSync(`${TULIS}/lembar.json`, JSON.stringify(kepala.isi)); writeFileSync(`${TULIS}/lembar.bin`, Buffer.concat(buf)); }
