// Membuat ulang model GLB dari skrip Blender. Pakai: npm run models [skrip] [file]
import { execFile } from 'node:child_process';
import { copyFileSync, existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';

const base = 'C:/Program Files/Blender Foundation';
const found = existsSync(base) ? readdirSync(base).sort().reverse().map((d) => join(base, d, 'blender.exe')).find(existsSync) : null;
const blender = process.env.BLENDER ?? found ?? 'blender';
/** Skrip dan file GLB yang dihasilkannya. Semua file dari satu skrip dibuat bersamaan. */
const JOBS = { budi: ['budi'], krat: ['krat'], kampung: ['kampung', 'kampung_rumah', 'kampung_tempat', 'kampung_dalam', 'kampung_markas', 'kampung_desa'], warga: ['warga'], hewan: ['hewan'], benda: ['benda'] };
const run = promisify(execFile);
// ditulis ke folder sementara dulu: file di public/ bisa sedang dibaca server game
const tmp = mkdtempSync(join(tmpdir(), 'bocil-model-'));
async function place(from, to) {
  for (let i = 0; ; i++) {
    try { return copyFileSync(from, to); } catch (e) { if (i > 9) throw e; await new Promise((r) => setTimeout(r, 300)); }
  }
}
let failed = false;
for (const [script, files] of Object.entries(JOBS)) {
  if (process.argv[2] && process.argv[2] !== script) continue;
  console.log(`> ${script}`);
  await Promise.all(files.filter((n) => !process.argv[3] || process.argv[3] === n).map(async (n) => {
    const out = join(tmp, `${n}.glb`);
    try {
      const { stdout } = await run(blender, ['-b', '--factory-startup', '--python-exit-code', '1', '-P', resolve(`tools/blender/${script}.py`), '--', out], { encoding: 'utf8', maxBuffer: 1 << 26 });
      console.log(stdout.split('\n').filter((l) => /BENTUK|Error|Warning/.test(l)).join('\n'));
      await place(out, resolve(`public/models/${n}.glb`));
    } catch (e) {
      failed = true;
      console.error(`GAGAL ${n}\n${`${e.stdout ?? ''}\n${e.stderr ?? e.stack}`.split('\n').filter((l) => !/BENTUK|Draco/.test(l)).slice(-25).join('\n')}`);
    }
  }));
}
rmSync(tmp, { recursive: true, force: true });
if (failed) process.exitCode = 1;
