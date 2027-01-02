// Memotong dan meratakan suara dari ElevenLabs (tools/suara-asli), adzan CC0 dari Freesound, dan pujian CC BY dari YouTube, lalu menulis public/suara dan SUMBER.md. Butuh ffmpeg.
// Pakai: npm run suara (semua), npm run suara -- motor klakson (sebagian), npm run suara -- --cek (hanya memeriksa hasil)
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HASIL = fileURLToPath(new URL('../public/suara/', import.meta.url)), ASLI = fileURLToPath(new URL('./suara-asli/', import.meta.url)), MENTAH = join(tmpdir(), 'bocil-suara', 'mentah'), HZ = 44100, BATAS_MB = 8;
/** Rekaman Freesound: [pembuat, judul]. Berlisensi CC0 1.0; diperiksa ulang tiap kali diunduh. */
const SUMBER = { 144431: ['3bagbrew', 'Call to Prayer'] };
/** Pujian sebelum azan Magrib dari YouTube, semuanya berlisensi CC BY 3.0: [id video, judul, kanal, detik mulai, detik selesai]. Potongannya ada di tools/suara-asli; alasan pilihannya di docs/PUJIAN.md. */
const PUJIAN = {
  pujian_1: ['iHfkik95lso', 'Pujian Arti Jawa Sapujagad di Pedesaan Yang sudah jarang bngt.Ingat kan waktu Kecil', 'Rohmat Galaxy', 1.8, 75.5],
  pujian_2: ['EyRlUvH_AfE', 'Puji pujian Jawa || DIKENTONGIN DI ADZANI ORA TEKO || puji pujian setelah adzan', 'Fauzi odang', 49, 125.9],
  pujian_3: ['m7gVzcSuR7I', 'SHOLAWAT ATAU PUJI-PUJIAN SETELAH ADZAN MASJID BESAR NURUL HUDA DS. JANTI KEC. WARU', 'KULLU NAFSIN DZAIQOTUL MAUT TERBARU', 11, 87.9],
  pujian_4: ['D5syJk5hJiw', 'EMAN EMAN TEMEN WONG SUGIH ORA SEMBAHYANG - PUJIAN JAWA SEBELUM SHOLAT', 'Hilmy 14', 48.3, 133.9],
  pujian_5: ['4HMJGtgm0TA', 'Astagfirullah Robbal Baroya Pujian Jawa Jaman Dulu Setelah Adzan', 'Amzar Abdillah', 0.7, 78.3],
  pujian_6: ['mTAUwjSe0yw', 'Sholawat pujian Jawa || Sekarat pati', 'Maskin Channel', 91.1, 176.9],
  pujian_7: ['ESSE5Eu1N8E', 'Ya Robbi Bil Musthofa Pujian Jawa Jaman Dulu Setelah Adzan', 'Amzar Abdillah', 0.3, 73.1],
};
/** Suara buatan ElevenLabs di tools/suara-asli: nama berkas -> { id, perintah }. */
const BUATAN = JSON.parse(readFileSync(join(ASLI, 'asal.json'), 'utf8'));
/** Sasaran kekerasan (dB): RMS rata-rata untuk loop, RMS 50 ms terkeras untuk suara pendek. */
const LOOP = -20, PENDEK = -14, LANGKAH = -20, PUNCAK = 10 ** (-4 / 20);
const loop = (id, dari, lama, saring, kbps = 80) => ({ id, dari, lama, saring, kbps, target: LOOP, rata: true });
const pendek = (id, dari, lama, saring = 'highpass=f=150') => ({ id, dari, lama, saring, kbps: 96, target: PENDEK, rata: false });
const deret = (nama, daftar, saring) => Object.fromEntries(daftar.map(([id, dari, lama], i) => [`${nama}_${i + 1}`, pendek(id, dari, lama, saring)]));
/** Potongan satu langkah dari satu rekaman: [detik mulai, lama]. */
const langkah = (nama, id, lama, mulai, saring) => Object.fromEntries(mulai.map((dari, i) => [`langkah_${nama}_${i + 1}`, { ...pendek(id, dari, lama, saring), target: LANGKAH }]));
const BERKAS = {
  // disaring supaya terdengar seperti dari toa, dan rekaman yang berbeda-beda terdengar dari pengeras yang sama
  ...Object.fromEntries(Object.entries(PUJIAN).map(([n, [, , , a, z]]) => [n, { id: n, dari: 0, lama: +(z - a).toFixed(2), saring: 'highpass=f=280,equalizer=f=1800:t=q:w=1:g=4,lowpass=f=5200', kbps: 48, target: -18, rata: true, ujung: [0.5, 2] }])),
  // adzan utuh 12 kalimat, bukan adzan Subuh; setelah detik 163 rekamannya berisi hal lain
  adzan: { id: 144431, dari: 5.6, lama: 157.4, saring: 'highpass=f=180,lowpass=f=7000', kbps: 64, target: -18, rata: true, ujung: [0.3, 1.5],
    hening: [[9.1, 12.1], [20.8, 24.6], [31, 35.4], [47.5, 51.6], [60.4, 64.6], [77.6, 81.5], [88, 91.8], [104.1, 107.9], [115.8, 120], [132.2, 136], [146.6, 149.6]] },
  motor: loop('motor_2', 0, 6, 'highpass=f=45', 128), angkot: loop('angkot_2', 0, 9, 'highpass=f=45', 96), mobil: loop('mobil_2', 0, 9, 'highpass=f=40', 96), klakson: pendek('klakson_2', 0.28, 0.55),
  ban: loop('ban_1', 0, 12, 'highpass=f=90'), rantai: loop('rantai_1', 0, 6, 'highpass=f=300', 96), roda_bebas: loop('roda_bebas_2', 0, 4, 'highpass=f=500', 128), bel: pendek('bel_1', 0, 1), pintu_buka: pendek('pintu_buka_1', 0, 0.64), pintu_tutup: pendek('pintu_tutup_1', 0.76, 0.6),
  angin: loop('angin_1', 0, 24, 'highpass=f=60'), kali: loop('kali_2', 0, 20, 'highpass=f=90', 96), burung: { ...loop('burung_2', 0, 28, 'highpass=f=1800,highpass=f=1800,agate=threshold=0.05:ratio=4:range=0.05:attack=8:release=300:knee=6'), target: -32 } /* rekamannya ikut menangkap angin; yang disisakan hanya kicaunya */, jangkrik: loop('jangkrik_2', 0, 24, 'highpass=f=900'), kodok: loop('kodok_1', 0, 24, 'highpass=f=250'),
  ...deret('jago', [['jago_1', 0.08, 2.5], ['jago_2', 0.16, 2.4], ['jago_3', 0.14, 2.55], ['jago_4', 0.25, 2.55]], 'highpass=f=250'), ...deret('babon', [['babon_1', 0.26, 2.7], ['babon_2', 0.29, 2.65], ['babon_3', 0.22, 2.55]], 'highpass=f=200'), ayam_ribut: pendek('ayam_ribut_2', 0.36, 1.5, 'highpass=f=250'),
  ...deret('kucing', [['kucing_1', 0.35, 1], ['kucing_2', 0.11, 1.36], ['kucing_3', 0.21, 0.98], ['kucing_4', 0.08, 1.28]], 'highpass=f=250'), kucing_geram: pendek('kucing_geram_1', 0, 2.48, 'highpass=f=100'),
  // dari dalam rumah warga, teredam dinding
  ...Object.fromEntries([['piring', 5], ['tv', 8], ['obrol', 8], ['bayi', 6]].map(([n, lama]) => [`rumah_${n}`, pendek(`rumah_${n}_1`, 0, lama, 'highpass=f=120,lowpass=f=2400')])),
  terengah: pendek('terengah_1', 0.42, 2.6, 'highpass=f=200'), perut: pendek('perut_1', 0.22, 2.5, 'highpass=f=60'), ...deret('sendok', [['sendok_1', 0.34, 0.5], ['sendok_1', 1.04, 0.6], ['sendok_1', 1.42, 0.7], ['sendok_1', 3.6, 0.62]], 'highpass=f=200'), plung: pendek('plung_1', 0.08, 0.35), tendang: pendek('tendang_1', 0, 0.5, 'highpass=f=50'), cebur: pendek('cebur_1', 0, 1.1, 'highpass=f=70'), koin: pendek('koin_1', 0.275, 0.65), menang: pendek('menang_1', 0.14, 1.75), gagal: pendek('gagal_1', 0, 1.35, 'highpass=f=100'), klik: pendek('klik_2', 0, 0.12),
  ...langkah('paving_jalan', 'paving_jalan_1', 0.3, [1.139, 1.898, 2.586, 4.078, 4.881, 6.502], 'highpass=f=80'), ...langkah('paving_lari', 'paving_lari_1', 0.24, [2.87, 3.17, 3.494, 3.803, 4.128, 4.472], 'highpass=f=80'),
  ...langkah('aspal_jalan', 'aspal_jalan_1', 0.32, [0.142, 0.73, 1.903, 3.719, 4.317, 6.093], 'highpass=f=80'), ...langkah('aspal_lari', 'aspal_lari_1', 0.26, [1.698, 2.357, 2.701, 3.04, 3.399, 3.743], 'highpass=f=80'),
  ...langkah('keramik_jalan', 'keramik_jalan_1', 0.4, [2.1, 3.01, 5.605, 6.345, 7.295], 'highpass=f=80'), ...langkah('keramik_lari', 'keramik_lari_1', 0.24, [1.125, 1.485, 1.865, 3, 4.57, 4.98], 'highpass=f=80'),
  ...langkah('tanah_jalan', 'tanah_jalan_1', 0.34, [1.085, 1.92, 2.65, 3.38, 4.16, 4.925], 'highpass=f=110'), ...langkah('tanah_lari', 'tanah_lari_1', 0.2, [1.57, 2.545, 3.245, 3.48, 4.39, 4.61], 'highpass=f=110'),
  ...langkah('rumput_jalan', 'rumput_jalan_1', 0.44, [1.205, 1.86, 2.755, 4.745, 5.72, 7.005], 'highpass=f=120'), ...langkah('rumput_lari', 'rumput_lari_1', 0.28, [2.235, 2.58, 2.955, 3.29, 4.285, 5.265], 'highpass=f=120'),
  ...langkah('lumpur_jalan', 'lumpur_jalan_2', 0.42, [0.505, 1.32, 2.01, 2.875, 3.585, 4.395], 'highpass=f=150'), ...langkah('lumpur_lari', 'lumpur_lari_2', 0.28, [1.3, 1.655, 2.435, 2.9, 3.265, 3.61], 'highpass=f=150'),
  ...langkah('air_jalan', 'air_jalan_2', 0.42, [0.975, 2.02, 2.905, 3.69, 4.77, 5.26], 'highpass=f=130'), ...langkah('air_lari', 'air_lari_1', 0.3, [2.48, 3.175, 3.52, 3.88, 4.25, 4.635], 'highpass=f=130'),
};

const ff = (args, input) => new Promise((ok, gagal) => {
  const p = spawn('ffmpeg', ['-v', 'error', ...args]), out = [], err = [];
  p.stdout.on('data', (d) => out.push(d)); p.stderr.on('data', (d) => err.push(d)); p.on('error', gagal); p.on('close', (k) => (k ? gagal(new Error(Buffer.concat(err).toString())) : ok(Buffer.concat(out))));
  p.stdin.on('error', () => {}); p.stdin.end(input);
});
const angka = (b) => new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
const pcm = async (berkas, tambahan = []) => angka(await ff([...tambahan, '-i', berkas, '-ac', '1', '-ar', String(HZ), '-f', 'f32le', '-']));
const saringPcm = async (x, saring) => angka(await ff(['-f', 'f32le', '-ar', String(HZ), '-ac', '1', '-i', '-', '-af', saring, '-f', 'f32le', '-'], Buffer.from(x.buffer)));
/** Kerjakan daftar dengan empat pekerja sekaligus, hasilnya tetap berurutan. */
async function bersama(list, fn) { const hasil = []; let i = 0; await Promise.all(Array.from({ length: 4 }, async () => { while (i < list.length) { const k = i++; hasil[k] = await fn(list[k]); } })); return hasil; }
const dB = (v) => 20 * Math.log10(v + 1e-9);
function ukur(x) {
  let puncak = 0, jumlah = 0, keras = 0; const n = Math.round(HZ * 0.05);
  for (let i = 0; i < x.length; i += n) { let s = 0; const u = Math.min(n, x.length - i); for (let k = 0; k < u; k++) { const v = x[i + k]; s += v * v; puncak = Math.max(puncak, Math.abs(v)); } jumlah += s; if (u > n / 2) keras = Math.max(keras, s / u); }
  return { puncak: dB(puncak), rata: dB(Math.sqrt(jumlah / x.length)), keras: dB(Math.sqrt(keras)) };
}
async function unduh(id) {
  if (id in BUATAN || id in PUJIAN) return join(ASLI, `${id}.mp3`);
  const tujuan = join(MENTAH, `${id}.mp3`); if (existsSync(tujuan)) return tujuan;
  const h = await (await fetch(`https://freesound.org/s/${id}/`)).text();
  if (!h.includes('creativecommons.org/publicdomain/zero/')) throw new Error(`${id} bukan CC0`);
  const url = h.match(new RegExp(`https://cdn\\.freesound\\.org/previews/\\d+/${id}_\\d+-[lh]q\\.mp3`))?.[0].replace('-lq', '-hq'); if (!url) throw new Error(`Pratinjau ${id} tidak ditemukan`);
  writeFileSync(tujuan, Buffer.from(await (await fetch(url)).arrayBuffer())); return tujuan;
}
/** Memendekkan jeda hening di antara kalimat menjadi 2 detik, supaya adzan Magrib selesai sebelum hari berakhir. Lafalnya tidak disentuh. */
function pendekkan(x, b) {
  if (!b.hening) return x;
  const f = Math.round(HZ * 0.1), bagian = []; let awal = 0;
  for (const [a, z] of b.hening) { bagian.push([awal, Math.round((a - b.dari + 1.4) * HZ)]); awal = Math.round((z - b.dari - 0.6) * HZ); }
  bagian.push([awal, x.length]);
  const y = new Float32Array(bagian.reduce((n, [a, z]) => n + z - a, 0) - f * b.hening.length); let o = 0;
  bagian.forEach(([a, z], k) => { for (let i = a; i < z; i++) { const m = k ? Math.min(1, (i - a) / f) : 1, t = k < bagian.length - 1 ? Math.min(1, (z - i) / f) : 1; y[o + i - a] += x[i] * m * t; } o += z - a - f; });
  return y;
}
async function olah(nama, b) {
  const x = await pcm(await unduh(b.id), ['-ss', String(b.dari), '-t', String(b.lama)]), y = pendekkan(await saringPcm(x, b.saring), b);
  // ujung dihaluskan supaya tidak berbunyi klik; loop dibiarkan utuh karena ujungnya dicampur di game
  if (b.ujung || !b.rata) { const [a, z] = (b.ujung ?? [0.004, Math.min(0.12, b.lama * 0.25)]).map((d) => d * HZ); for (let i = 0; i < a; i++) y[i] *= i / a; for (let i = 0; i < z; i++) y[y.length - 1 - i] *= i / z; }
  const u = ukur(y), k = 10 ** ((b.target - (b.rata ? u.rata : u.keras)) / 20);
  // puncak yang lewat batas ditekuk halus, bukan dipotong. MP3 kadang menaikkan puncaknya lagi, jadi hasilnya diukur dan batasnya diturunkan bila perlu
  const tujuan = join(HASIL, `${nama}.mp3`);
  for (let batas = PUNCAK, n = 0; n < 6; n++, batas *= 0.8) {
    const w = y.map((q) => { const v = q * k, a = Math.abs(v), t = batas * 0.6; return a <= t ? v : Math.sign(v) * (t + (batas - t) * Math.tanh((a - t) / (batas - t))); });
    await ff(['-y', '-f', 'f32le', '-ar', String(HZ), '-ac', '1', '-i', '-', '-b:a', `${b.kbps}k`, tujuan], Buffer.from(w.buffer));
    if (ukur(await pcm(tujuan)).puncak < -1.5) break;
  }
}
const arg = process.argv.slice(2), cek = arg.includes('--cek'), pilih = arg.filter((a) => !a.startsWith('--'));
for (const p of pilih) if (!BERKAS[p]) throw new Error(`Tidak ada suara bernama ${p}`);
mkdirSync(HASIL, { recursive: true }); mkdirSync(MENTAH, { recursive: true });
if (!cek) {
  const kerja = Object.entries(BERKAS).filter(([nama]) => !pilih.length || pilih.includes(nama));
  await bersama([...new Set(kerja.map(([, b]) => b.id))], unduh); await bersama(kerja, ([nama, b]) => olah(nama, b));
  const pakai = (id) => Object.entries(BERKAS).filter(([, b]) => String(b.id) === id).map(([n]) => n).join(', ');
  writeFileSync(join(HASIL, 'SUMBER.md'), `# Sumber suara\n\nBerkas di sini dibuat oleh \`tools/suara.mjs\`; ubah di sana, bukan di sini.\n\n## Rekaman\n\nDari Freesound, dengan lisensi [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).\n\n| Berkas | ID | Judul | Pembuat |\n|---|---|---|---|\n${Object.entries(SUMBER).map(([id, [siapa, judul]]) => `| ${pakai(id)} | [${id}](https://freesound.org/people/${siapa}/sounds/${id}/) | ${judul} | ${siapa.replace('+', ' ')} |`).join('\n')}\n\n## Pujian sebelum azan\n\nDari YouTube, dengan lisensi [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Semuanya dipotong, disaring seperti suara toa, dan diratakan kerasnya.\n\n| Berkas | Judul | Kanal | Lisensi | Bagian yang dipakai (detik) |\n|---|---|---|---|---|\n${Object.entries(PUJIAN).map(([n, [id, judul, kanal, a, z]]) => `| ${n} | [${judul.replaceAll('|', '\\|')}](https://www.youtube.com/watch?v=${id}) | ${kanal} | CC BY 3.0 | ${a} sampai ${z} |`).join('\n')}\n\n## Buatan ElevenLabs\n\nDibuat dengan model Sound Effects v3 pada 30 Desember 2026, memakai akun pemilik proyek dan tunduk pada ketentuan ElevenLabs, bukan CC0. Aslinya ada di \`tools/suara-asli\`.\n\n| Berkas | Asli | ID | Perintah |\n|---|---|---|---|\n${Object.entries(BUATAN).map(([n, a]) => `| ${pakai(n)} | ${n} | ${a.id} | ${a.perintah} |`).join('\n')}\n`);
}
// pemeriksaan
const masalah = [], daftar = readdirSync(HASIL).filter((f) => f.endsWith('.mp3')), catatan = readFileSync(join(HASIL, 'SUMBER.md'), 'utf8'); let total = 0;
const ukuran = await bersama(daftar, async (f) => ukur(await pcm(join(HASIL, f))));
for (const [k, f] of daftar.entries()) {
  const nama = f.slice(0, -4), b = BERKAS[nama], u = ukuran[k], byte = statSync(join(HASIL, f)).size; total += byte;
  if (!b) { masalah.push(`${f} tidak ada di daftar`); continue; }
  const v = b.rata ? u.rata : u.keras; console.log(`${nama.padEnd(18)} ${(byte / 1024).toFixed(0).padStart(5)} KB  puncak ${u.puncak.toFixed(1).padStart(6)}  kekerasan ${v.toFixed(1).padStart(6)}`);
  if (u.puncak > -1) masalah.push(`${nama} pecah: puncak ${u.puncak.toFixed(1)} dB`); if (Math.abs(v - b.target) > 3) masalah.push(`${nama} meleset dari sasaran: ${v.toFixed(1)} dB, seharusnya ${b.target}`);
  if (!new RegExp(`\\b${nama}\\b`).test(catatan)) masalah.push(`${nama} belum tercatat di SUMBER.md`);
}
for (const n of Object.keys(BERKAS)) if (!daftar.includes(`${n}.mp3`)) masalah.push(`${n}.mp3 belum dibuat`);
if (total > BATAS_MB * 1048576) masalah.push(`Total ${(total / 1048576).toFixed(1)} MB, batasnya ${BATAS_MB} MB`);
console.log(`\n${daftar.length} berkas, ${(total / 1048576).toFixed(2)} MB`);
if (masalah.length) { console.error(`\nMASALAH:\n${masalah.map((m) => '  - ' + m).join('\n')}`); process.exitCode = 1; } else console.log('Suara lolos pemeriksaan.');
