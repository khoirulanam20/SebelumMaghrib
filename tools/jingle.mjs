// Memotong tiga jingle menu dari ElevenLabs (tools/jingle-asli) tepat di ketukannya supaya bisa diulang tanpa putus, lalu menulis public/jingle dan src/core/jingle.json. Butuh ffmpeg.
// Pakai: node tools/jingle.mjs, atau node tools/jingle.mjs --cek (hanya memeriksa hasil)
import { spawn } from 'node:child_process';
import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HASIL = fileURLToPath(new URL('../public/jingle/', import.meta.url)), ASLI = fileURLToPath(new URL('./jingle-asli/', import.meta.url)), ULANG = fileURLToPath(new URL('../src/core/jingle.json', import.meta.url)), HZ = 44100, LUFS = -18, LEBUR = 0.06, EKOR = 0.1, BATAS_KB = 900;
/** `ulang` = detik awal bagian yang diulang, `lama` = panjangnya (8 birama). Bagian sebelum `ulang` hanya terdengar sekali. Angkanya dihaluskan sendiri sampai gelombangnya bertemu. */
const JINGLE = {
  siul: { ulang: 3.83, lama: 17.775, rasa: 'Siulan dan pianika, ceria' },
  suling: { ulang: 4.52, lama: 21.815, rasa: 'Suling dan gitar, tenang' },
  tv: { ulang: 2.15, lama: 15.488, rasa: 'Seperti pembuka acara TV anak, ramai' },
};
const jalan = (a, masuk) => new Promise((ya, tidak) => { const p = spawn('ffmpeg', a), o = [], e = []; p.stdout.on('data', (d) => o.push(d)); p.stderr.on('data', (d) => e.push(d)); p.on('error', tidak); p.on('close', (k) => (k ? tidak(new Error(Buffer.concat(e).toString())) : ya([Buffer.concat(o), Buffer.concat(e).toString()]))); p.stdin.on('error', () => {}); p.stdin.end(masuk); });
const pcm = async (f) => { const [b] = await jalan(['-v', 'error', '-i', f, '-ac', '2', '-ar', String(HZ), '-f', 'f32le', '-']); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const keras = async (f) => { const [, e] = await jalan(['-hide_banner', '-i', f, '-af', 'ebur128=peak=true', '-f', 'null', '-']), r = e.slice(e.lastIndexOf('Summary:')); return { lufs: Number(/I:\s+(-?[\d.]+)/.exec(r)[1]), puncak: Number(/Peak:\s+(-?[\d.]+)/.exec(r)[1]) }; };
/** Jarak ulang terbaik (sampel) di sekitar `lag`: gelombang satu detik di kedua ujung dibandingkan. */
function paskan(x, s, lag) {
  const n = HZ, cari = Math.round(HZ * 0.03), m = (i) => x[i * 2] + x[i * 2 + 1]; let baik = -2, di = lag;
  const coba = (d, langkah) => { let ab = 0, a = 0, b = 0; for (let i = -n / 2; i < n / 2; i += langkah) { const p = m(s + i), q = m(s + i + d); ab += p * q; a += p * p; b += q * q; } return ab / Math.sqrt(a * b + 1e-9); };
  for (let d = lag - cari; d <= lag + cari; d += 2) { const c = coba(d, 5); if (c > baik) { baik = c; di = d; } }
  return [di, coba(di, 1)];
}
const data = {}, masalah = [];
if (!process.argv.includes('--cek')) {
  for (const [nama, j] of Object.entries(JINGLE)) {
    const asal = `${ASLI}${nama}.mp3`, x = await pcm(asal), { lufs } = await keras(asal), s = Math.round(j.ulang * HZ), [lag, mirip] = paskan(x, s, Math.round(j.lama * HZ)), e = s + lag, f = Math.round(LEBUR * HZ), ekor = Math.round(EKOR * HZ), y = new Float32Array((e + ekor) * 2), k = 10 ** ((LUFS - lufs) / 20);
    for (let i = 0; i < e + ekor; i++) for (let c = 0; c < 2; c++) {
      const t = Math.max(0, Math.min(1, (i - (e - f)) / f)); // menjelang ujung, suaranya melebur ke yang terdengar tepat sebelum awal ulangan
      y[i * 2 + c] = k * (t ? (t < 1 ? x[i * 2 + c] * Math.cos(t * Math.PI / 2) : 0) + x[(i - lag) * 2 + c] * Math.sin(t * Math.PI / 2) : x[i * 2 + c]);
    }
    await jalan(['-y', '-v', 'error', '-f', 'f32le', '-ar', String(HZ), '-ac', '2', '-i', '-', '-b:a', '96k', `${HASIL}${nama}.mp3`], Buffer.from(y.buffer));
    data[nama] = [Number((s / HZ).toFixed(5)), Number((lag / HZ).toFixed(5))]; console.log(nama, 'ulang', data[nama], 'mirip', mirip.toFixed(2));
  }
  writeFileSync(ULANG, JSON.stringify(data) + '\n');
  writeFileSync(`${HASIL}SUMBER.md`, `# Sumber jingle menu\n\nBerkas di sini dibuat oleh \`tools/jingle.mjs\`; ubah di sana, bukan di sini.\n\nDibuat dengan ElevenLabs Music, tanpa suara orang. Rekaman utuhnya di \`tools/jingle-asli\`.\n\n| Berkas | Rasa |\n|---|---|\n${Object.entries(JINGLE).map(([n, j]) => `| ${n}.mp3 | ${j.rasa} |`).join('\n')}\n`);
}
let total = 0; const ulang = JSON.parse(readFileSync(ULANG, 'utf8'));
for (const nama of Object.keys(JINGLE)) {
  const f = `${HASIL}${nama}.mp3`, u = await keras(f), x = await pcm(f), kb = statSync(f).size / 1024, [s, l] = ulang[nama]; total += kb;
  if (Math.abs(u.lufs - LUFS) > 1) masalah.push(`${nama} ${u.lufs} LUFS, sasarannya ${LUFS}`); if (u.puncak > -1) masalah.push(`${nama} pecah: ${u.puncak} dB`); if (x.length / 2 / HZ < s + l + 0.03) masalah.push(`${nama} kurang panjang untuk diulang`);
  // loncatan gelombang di sambungan tidak boleh lebih besar dari yang biasa ada di lagunya
  const a = Math.round((s + l) * HZ), b = Math.round(s * HZ); let d = 0, biasa = 0; for (let c = 0; c < 2; c++) { d = Math.max(d, Math.abs(x[a * 2 + c - 2] - x[b * 2 + c])); for (let i = b + 1; i < a; i++) biasa = Math.max(biasa, Math.abs(x[i * 2 + c] - x[i * 2 + c - 2])); } if (d > biasa * 0.5) masalah.push(`${nama} meloncat di sambungan`);
  console.log(`${nama.padEnd(8)} ${kb.toFixed(0).padStart(4)} KB  ${u.lufs} LUFS  puncak ${u.puncak}  ${(x.length / 2 / HZ).toFixed(1)} dtk  loncatan ${d.toFixed(3)} / ${biasa.toFixed(3)}`);
}
if (total > BATAS_KB) masalah.push(`Total ${total.toFixed(0)} KB, batasnya ${BATAS_KB} KB`);
if (masalah.length) { console.error('MASALAH:\n  - ' + masalah.join('\n  - ')); process.exitCode = 1; } else console.log('Jingle lolos pemeriksaan.');
