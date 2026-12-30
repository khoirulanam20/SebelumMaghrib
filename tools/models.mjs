// Membuat ulang model GLB dari skrip Blender. Pakai: npm run models [nama]
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const base = 'C:/Program Files/Blender Foundation';
const found = existsSync(base) ? readdirSync(base).sort().reverse().map((d) => join(base, d, 'blender.exe')).find(existsSync) : null;
const blender = process.env.BLENDER ?? found ?? 'blender';
const skip = new Set(['bentuk', 'bangunan', 'tempat', 'anak', 'dewasa', 'hemat']);
const names = process.argv[2] ? [process.argv[2]] : readdirSync('tools/blender').filter((f) => f.endsWith('.py')).map((f) => f.slice(0, -3)).filter((f) => !skip.has(f));
for (const n of names) {
  console.log(`> ${n}`);
  const out = execFileSync(blender, ['-b', '--factory-startup', '--python-exit-code', '1', '-P', resolve(`tools/blender/${n}.py`), '--', resolve(`public/models/${n}.glb`)], { encoding: 'utf8' });
  console.log(out.split('\n').filter((l) => /BENTUK|Error|Warning/.test(l)).join('\n'));
}
