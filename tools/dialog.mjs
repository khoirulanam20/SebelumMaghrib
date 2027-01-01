// Menyiapkan rekaman dialog (dialog/potongan) untuk game: public/suara/dialog/<kode>.mp3 dan daftar teks -> kode di src/game/rekaman.json. Butuh ffmpeg.
// Teksnya dari docs/DIALOG-DAFTAR.md. Kalimat yang diucapkan beberapa orang membawa kunci suaranya: | `ibu_um_01` | {ibu}[tags] Teks. | Kapan |
// Pakai: npm run dialog (yang belum ada atau berubah), npm run dialog -- --semua (ulang semuanya), npm run dialog -- --cek (hanya memeriksa)
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { periksaUcapan } from './ucapan.mjs';

const A = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url)), ASAL = A('dialog/potongan/'), HASIL = A('public/suara/dialog/'), DAFTAR = A('src/game/rekaman.json'), BATAS_MB = 32;
const teks = {}, salah = [];
for (const [, kode, isi] of readFileSync(A('docs/DIALOG-DAFTAR.md'), 'utf8').matchAll(/^\| `([a-z0-9_]+)` \| (.+?) \| .*\|\s*$/gm)) {
  const t = isi.replace(/\[[^\]]*\]\s*/g, '').replace(/\s+/g, ' ').trim().replace(/^(\{\w+\}) /, '$1');
  if (teks[t]) salah.push(`"${t}" dipakai ${teks[t]} dan ${kode}`); else teks[t] = kode;
}
const berkas = new Map(readdirSync(ASAL).flatMap((d) => readdirSync(ASAL + d).filter((f) => f.endsWith('.mp3')).map((f) => [f.slice(0, -4), `${ASAL}${d}/${f}`])));
for (const k of Object.values(teks)) if (!berkas.has(k)) salah.push(`${k}: rekamannya tidak ada`);
const isiDaftar = JSON.stringify(teks, null, 1) + '\n', kode = Object.values(teks).filter((k) => berkas.has(k));

if (!process.argv.includes('--cek')) {
  mkdirSync(HASIL, { recursive: true });
  const antre = kode.filter((k) => process.argv.includes('--semua') || !existsSync(`${HASIL}${k}.mp3`) || statSync(`${HASIL}${k}.mp3`).mtimeMs < statSync(berkas.get(k)).mtimeMs);
  const ubah = (k) => new Promise((ok, gagal) => {
    const p = spawn('ffmpeg', ['-v', 'error', '-y', '-i', berkas.get(k), '-ac', '1', '-ar', '44100', '-af', 'loudnorm=I=-18:TP=-2:LRA=9', '-ar', '44100', '-b:a', '48k', `${HASIL}${k}.mp3`], { stdio: ['ignore', 'ignore', 'inherit'] });
    p.on('error', gagal); p.on('exit', (c) => (c ? gagal(new Error(`${k}: ffmpeg ${c}`)) : ok()));
  });
  let i = 0; await Promise.all(Array.from({ length: 4 }, async () => { while (i < antre.length) await ubah(antre[i++]); }));
  writeFileSync(DAFTAR, isiDaftar); console.log(`${antre.length} rekaman disiapkan.`);
}
let besar = 0; for (const k of kode) if (existsSync(`${HASIL}${k}.mp3`)) besar += statSync(`${HASIL}${k}.mp3`).size; else salah.push(`${k}: belum disiapkan, jalankan npm run dialog`);
if (!existsSync(DAFTAR) || readFileSync(DAFTAR, 'utf8').replace(/\r/g, '') !== isiDaftar) salah.push('src/game/rekaman.json tidak sesuai DIALOG-DAFTAR.md, jalankan npm run dialog');
if (besar > BATAS_MB * 1e6) salah.push(`ukurannya ${(besar / 1e6).toFixed(1)} MB, batasnya ${BATAS_MB} MB`);
const { bisu, mubazir } = await periksaUcapan(teks); for (const q of bisu) salah.push(`belum direkam (${q.dari}): ${q.teks}`);
if (mubazir.length) console.log(`Direkam tetapi tidak pernah diucapkan di game:\n${mubazir.map((t) => `  ${teks[t]}: ${t}`).join('\n')}`);
if (salah.length) { console.error(salah.join('\n')); process.exit(1); }
console.log(`Dialog lolos: ${kode.length} rekaman, ${(besar / 1e6).toFixed(1)} MB.`);
