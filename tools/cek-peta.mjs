// Memeriksa src/world/desa.json. Pakai: npm run cek-peta
import { readFileSync } from 'node:fs';
import { cekPeta, pandangan } from '../src/world/cekPeta.ts';
import { semuaJalur } from '../src/world/jalur.ts';

const desa = JSON.parse(readFileSync(new URL('../src/world/desa.json', import.meta.url), 'utf8'));
const h = cekPeta(desa), jalur = semuaJalur(desa.jalan);
console.log(`${desa.bangunan.length} bangunan, ${jalur.length} jalan (${jalur.reduce((a, j) => a + j.panjang, 0).toFixed(0)} m)\n`);
console.log('Pandangan lurus terpanjang per jalan:');
for (const j of jalur) console.log(`  ${j.nama.padEnd(9)} ${pandangan(j).toFixed(0).padStart(4)} m dari ${j.panjang.toFixed(0)} m`);
console.log('\nJarak lewat jalan dari rumah Budi (jalan kaki 3,3 m/detik):');
for (const q of h.jarak) console.log(`  ${q.ke.padEnd(13)} ${q.meter.toFixed(0).padStart(4)} m  ${(q.meter / 3.3).toFixed(0).padStart(3)} detik`);
if (h.peringatan.length) console.log(`\nPeringatan (${h.peringatan.length}):\n${h.peringatan.map((m) => '  - ' + m).join('\n')}`);
if (h.masalah.length) { console.error(`\nMASALAH (${h.masalah.length}):\n${h.masalah.map((m) => '  - ' + m).join('\n')}`); process.exitCode = 1; }
else console.log('\nPeta lolos pemeriksaan.');
