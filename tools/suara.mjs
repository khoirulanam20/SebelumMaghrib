// Mengunduh rekaman CC0 dari Freesound, memotong dan meratakannya, lalu menulis public/suara dan SUMBER.md. Butuh ffmpeg.
// Pakai: npm run suara (semua), npm run suara -- motor klakson (sebagian), npm run suara -- --cek (hanya memeriksa hasil)
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HASIL = fileURLToPath(new URL('../public/suara/', import.meta.url)), MENTAH = join(tmpdir(), 'bocil-suara', 'mentah'), HZ = 44100, BATAS_MB = 6;
/** Rekaman: [pembuat, judul]. Semua berlisensi CC0 1.0; diperiksa ulang tiap kali diunduh. */
const SUMBER = {
  144431: ['3bagbrew', 'Call to Prayer'],
  773004: ['jonatantevaniemi', 'honda-monkey-sound-9'], 481719: ['craigsmith', 'R04-47-Old Car Engine.wav'], 522225: ['Nox_Sound', 'Vehicle_Car_Peugeot_308_Idle_Exterior_Loop_Mono_02.wav'], 329612: ['LOVEBURD', 'car horn.aif'],
  218301: ['SpliceSound', 'Bike tire on dirt road.wav'], 751077: ['IENBA', 'Bicycle Spokes And Chain'], 274481: ['yurkobb', 'bike-wheel-free-looped.flac'],
  623796: ['nomadas', 'Rooster crows in a farm'], 582624: ['arelitron', 'Rooster crow'], 719773: ['JoMungus', 'Morning rooster crow'], 823065: ['Filmscore', 'Chicken Clucking'], 607245: ['D4XX', 'Chicken'],
  756236: ['Vrymaa', 'Animal - Cat Meow'], 679954: ['dinoroki', 'Cat Growling and Hissing'], 853279: ['el_boss', 'Fishing Lure Plop Water - Game SFX (2 or 2)'],
  432797: ['lohmann333', 'MediumRapidsWithSoftWaterGurgling.wav'], 817192: ['craigsmith', 'Wind Through Leaves'], 591621: ['orlandorizo', 'Day in Dry Tropical Forest.wav'], 552157: ['Brett+Butter', 'EXT Siquenza, Spain NIGHT: Mountain sounds, crickets, very minimal industrial noise.wav'], 826445: ['RealSquink', 'Wetlands Night - Frogs, toads, bird whistles'],
  536739: ['egomassive', 'WalkC.ogg'], 260120: ['SpliceSound', '01-20 Footsteps, Tile, Slippers, Slow Pace.wav'], 352870: ['PotatokingXII', 'Footsteps Dirt Gravel'], 813621: ['SecureSubset', 'Footsteps - Dirt, Grass, Ground, Nature'], 488069: ['BenDrain', 'Footsteps_Mud_02.wav'], 488068: ['BenDrain', 'Footsteps_Mud_01.wav'], 553863: ['bruno.auzet', 'deep water footsteps.wav'],
};
/** Sasaran kekerasan (dB): RMS rata-rata untuk loop, RMS 50 ms terkeras untuk suara pendek. */
const LOOP = -20, PENDEK = -14, LANGKAH = -20, PUNCAK = 10 ** (-4 / 20);
const loop = (id, dari, lama, saring, kbps = 80) => ({ id, dari, lama, saring, kbps, target: LOOP, rata: true });
const pendek = (id, dari, lama, saring = 'highpass=f=150') => ({ id, dari, lama, saring, kbps: 96, target: PENDEK, rata: false });
const deret = (nama, daftar, saring) => Object.fromEntries(daftar.map(([id, dari, lama], i) => [`${nama}_${i + 1}`, { ...pendek(id, dari, lama, saring), target: nama.startsWith('langkah') ? LANGKAH : PENDEK }]));
const BERKAS = {
  // adzan utuh 12 kalimat, bukan adzan Subuh; setelah detik 163 rekamannya berisi hal lain
  adzan: { id: 144431, dari: 5.6, lama: 157.4, saring: 'highpass=f=180,lowpass=f=7000', kbps: 64, target: -18, rata: true,
    hening: [[9.1, 12.1], [20.8, 24.6], [31, 35.4], [47.5, 51.6], [60.4, 64.6], [77.6, 81.5], [88, 91.8], [104.1, 107.9], [115.8, 120], [132.2, 136], [146.6, 149.6]] },
  motor: loop(773004, 0.4, 4.6, 'highpass=f=45', 128), angkot: loop(481719, 1.5, 8.5, 'highpass=f=45', 96), mobil: loop(522225, 1, 9, 'highpass=f=40', 96), klakson: pendek(329612, 3.46, 0.95),
  ban: loop(218301, 4, 14, 'highpass=f=90', 80), rantai: loop(751077, 7.4, 5.4, 'highpass=f=300', 96), roda_bebas: loop(274481, 0, 2.02, 'highpass=f=500', 128),
  ...deret('jago', [[623796, 0.3, 2.1], [582624, 0.5, 1.75], [719773, 0.26, 2]], 'highpass=f=250'), ...deret('babon', [[823065, 0, 2.5], [823065, 5.18, 2.6]], 'highpass=f=250'), ayam_ribut: pendek(607245, 0, 1.6, 'highpass=f=250'),
  ...deret('kucing', [[756236, 0.1, 1.25], [756236, 1.72, 0.62], [756236, 2.9, 0.9], [756236, 5.54, 0.95]], 'highpass=f=250'), kucing_geram: pendek(679954, 0.05, 2.2, 'highpass=f=120'), plung: pendek(853279, 0, 0.3),
  angin: loop(817192, 4, 44, 'highpass=f=60'), kali: loop(432797, 1, 31, 'highpass=f=90', 96), burung: { ...loop(591621, 5, 44, 'highpass=f=350'), target: -24 }, jangkrik: loop(552157, 2, 36, 'highpass=f=900'), kodok: loop(826445, 4, 34, 'highpass=f=500'),
  ...deret('langkah_keras', [[536739, 0.03, 0.3], [536739, 0.59, 0.34], [536739, 1.21, 0.3], [536739, 1.8, 0.28]], 'highpass=f=90'),
  ...deret('langkah_keramik', [[260120, 0.18, 0.4], [260120, 0.81, 0.4], [260120, 1.43, 0.4], [260120, 2.06, 0.4], [260120, 3.35, 0.4]], 'highpass=f=130'),
  ...deret('langkah_tanah', [[352870, 0.28, 0.4], [352870, 4.94, 0.32], [352870, 5.61, 0.42], [352870, 7.38, 0.34], [352870, 8.96, 0.34], [352870, 16.02, 0.4]], 'highpass=f=140'),
  ...deret('langkah_rumput', [[813621, 0, 0.44], [813621, 0.68, 0.44], [813621, 1.43, 0.44], [813621, 2.21, 0.44], [813621, 2.95, 0.44]], 'highpass=f=140'),
  ...deret('langkah_lumpur', [[488069, 0.95, 0.4], [488069, 1.71, 0.4], [488069, 3.4, 0.38], [488069, 4.15, 0.36], [488068, 3.45, 0.42], [488068, 4.15, 0.4]], 'highpass=f=260'),
  ...deret('langkah_air', [[553863, 0.87, 0.5], [553863, 3.26, 0.6], [553863, 5.71, 0.7], [553863, 8.2, 0.7], [553863, 9.7, 0.6], [553863, 14.73, 0.75]], 'highpass=f=150'),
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
  if (!(b.rata && nama !== 'adzan')) { const a = HZ * (nama === 'adzan' ? 0.3 : 0.004), z = HZ * (nama === 'adzan' ? 1.5 : Math.min(0.12, b.lama * 0.25)); for (let i = 0; i < a; i++) y[i] *= i / a; for (let i = 0; i < z; i++) y[y.length - 1 - i] *= i / z; }
  const u = ukur(y), k = 10 ** ((b.target - (b.rata ? u.rata : u.keras)) / 20);
  // puncak yang lewat batas ditekuk halus, bukan dipotong
  for (let i = 0; i < y.length; i++) { const v = y[i] * k, a = Math.abs(v), t = PUNCAK * 0.6; y[i] = a <= t ? v : Math.sign(v) * (t + (PUNCAK - t) * Math.tanh((a - t) / (PUNCAK - t))); }
  await ff(['-y', '-f', 'f32le', '-ar', String(HZ), '-ac', '1', '-i', '-', '-b:a', `${b.kbps}k`, join(HASIL, `${nama}.mp3`)], Buffer.from(y.buffer));
}
const arg = process.argv.slice(2), cek = arg.includes('--cek'), pilih = arg.filter((a) => !a.startsWith('--'));
for (const p of pilih) if (!BERKAS[p]) throw new Error(`Tidak ada suara bernama ${p}`);
mkdirSync(HASIL, { recursive: true }); mkdirSync(MENTAH, { recursive: true });
if (!cek) {
  const kerja = Object.entries(BERKAS).filter(([nama]) => !pilih.length || pilih.includes(nama));
  await bersama([...new Set(kerja.map(([, b]) => b.id))], unduh); await bersama(kerja, ([nama, b]) => olah(nama, b));
  const pakai = (id) => Object.entries(BERKAS).filter(([, b]) => b.id === Number(id)).map(([n]) => n).join(', ');
  writeFileSync(join(HASIL, 'SUMBER.md'), `# Sumber suara\n\nSemua rekaman berasal dari Freesound dengan lisensi [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Dibuat oleh \`tools/suara.mjs\`; ubah di sana, bukan di sini.\n\n| Berkas | ID | Judul | Pembuat |\n|---|---|---|---|\n${Object.entries(SUMBER).map(([id, [siapa, judul]]) => `| ${pakai(id)} | [${id}](https://freesound.org/people/${siapa}/sounds/${id}/) | ${judul} | ${siapa.replace('+', ' ')} |`).join('\n')}\n`);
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
