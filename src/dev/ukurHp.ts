import type * as THREE from 'three';
import type { Game } from '../game/game';
import type { Culling } from '../render/culling';
import type { Tingkat } from '../render/kualitas';
import { MELATI, padaJalan } from '../world/layout';

/** ?ukur=hp: dibuka di HP, mencoba beberapa keadaan bergantian, lalu menampilkan mana yang membuat lambat. */
export async function ukurHp(game: Game, renderer: THREE.WebGLRenderer, culling: Culling, grafis: (t: Tingkat) => void) {
  const { scene, camera } = game, kotak = document.createElement('pre'), gl = renderer.getContext(), sela = (ms: number) => new Promise((r) => setTimeout(r, ms));
  kotak.style.cssText = 'position:fixed;inset:0 auto auto 0;z-index:99;margin:0;padding:10px 14px 10px max(14px, env(safe-area-inset-left));background:#000d;color:#fff;font:13px/1.35 monospace;pointer-events:none;white-space:pre'; document.body.append(kotak);
  game.hud.started = true; game.bisaJeda = false; document.getElementById('menu')!.hidden = true; document.getElementById('hud')!.hidden = true;
  const p = padaJalan(MELATI, 10); game.player.teleport(p.x, p.z); game.input.yaw = Math.PI; game.input.pitch = 0.25;
  let gambar = true, dunia = true, js = 0, n = 0, awal = 0, akhir = 0;
  renderer.setAnimationLoop((now) => {
    if (!awal) awal = now; akhir = now; n++; const t = performance.now();
    if (dunia) game.step(1 / 60); if (gambar) { culling.update(camera); renderer.render(scene, camera); }
    js += performance.now() - t;
  });
  const hasil: string[] = [], tulis = (s = '') => { kotak.textContent = [`Layar ${innerWidth}x${innerHeight} @${devicePixelRatio}  multi_draw ${gl.getExtension('WEBGL_multi_draw') ? 'ada' : 'tidak'}`, 'keadaan               fps   ms/gambar  ms JS', ...hasil, s].join('\n'); };
  const uji = async (nama: string, siap: () => void, pulih = () => {}) => {
    tulis(`mengukur: ${nama}...`); siap(); await sela(1500); js = n = awal = 0; await sela(3000);
    const ms = (akhir - awal) / Math.max(1, n - 1); hasil.push(`${nama.padEnd(20)} ${(1000 / ms).toFixed(0).padStart(4)}  ${ms.toFixed(1).padStart(9)}  ${(js / n).toFixed(1).padStart(5)}`); pulih();
  };
  const sembunyi = (pilih: (o: THREE.Object3D) => boolean) => { const a = scene.children.filter((o) => o.visible && pilih(o)); for (const o of a) o.visible = false; return () => { for (const o of a) o.visible = true; }; };
  let balik = () => {}; await sela(1000);
  await uji('layar saja', () => { gambar = dunia = false; }); gambar = dunia = true;
  await uji('tanpa gambar', () => { gambar = false; }); gambar = true;
  await uji('sedang', () => grafis('sedang')); await uji('rendah', () => grafis('rendah')); await uji('irit', () => grafis('irit'));
  grafis('rendah');
  await uji('rendah, resolusi 1/2', () => { renderer.setPixelRatio(0.7); renderer.setSize(innerWidth, innerHeight, false); }); grafis('rendah');
  await uji('rendah, tanpa rumah', () => { balik = sembunyi((o) => o.name === 'kumpulan'); }, () => balik());
  await uji('rendah, tanpa rumput', () => { balik = sembunyi((o) => !!(o as THREE.InstancedMesh).isInstancedMesh); }, () => balik());
  await uji('rendah, tanpa dunia', () => { dunia = false; }); dunia = true;
  tulis('Selesai. Kirim tangkapan layar ini.');
}
