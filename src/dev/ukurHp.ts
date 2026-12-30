import type * as THREE from 'three';
import type { Game } from '../game/game';
import type { Culling } from '../render/culling';
import type { Tingkat } from '../render/kualitas';
import { MELATI, padaJalan } from '../world/layout';

/** ?ukur=hp: dibuka di HP, mencoba beberapa keadaan bergantian, lalu menampilkan mana yang membuat lambat. */
export async function ukurHp(game: Game, renderer: THREE.WebGLRenderer, culling: Culling, grafis: (t: Tingkat) => void, shaderGagal: string[]) {
  const { scene, camera } = game, kotak = document.createElement('pre'), gl = renderer.getContext(), sela = (ms: number) => new Promise((r) => setTimeout(r, ms));
  kotak.style.cssText = 'position:fixed;inset:0 auto auto 0;z-index:99;margin:0;padding:10px 14px 10px max(14px, env(safe-area-inset-left));background:#000d;color:#fff;font:13px/1.35 monospace;pointer-events:none;white-space:pre-wrap;max-width:62vw'; document.body.append(kotak);
  game.hud.started = true; game.bisaJeda = false; document.getElementById('menu')!.hidden = true; document.getElementById('hud')!.hidden = true;
  const p = padaJalan(MELATI, 10); game.player.teleport(p.x, p.z); game.input.yaw = Math.PI; game.input.pitch = 0.25;
  let gambar = true, dunia = true, js = 0, n = 0, awal = 0, akhir = 0;
  renderer.setAnimationLoop((now) => {
    if (!awal) awal = now; akhir = now; n++; const t = performance.now();
    if (dunia) game.step(1 / 60); if (gambar) { culling.update(camera); renderer.render(scene, camera); }
    js += performance.now() - t;
  });
  const info = gl.getExtension('WEBGL_debug_renderer_info'); let hilang = 0; renderer.domElement.addEventListener('webglcontextlost', () => { hilang++; });
  const hasil: string[] = [], tulis = (s = '') => { kotak.textContent = [`Layar ${innerWidth}x${innerHeight} @${devicePixelRatio}  multi_draw ${gl.getExtension('WEBGL_multi_draw') ? 'ada' : 'tidak'}`, String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '?').slice(0, 60), 'keadaan               fps   ms/gambar  ms JS', ...hasil, s].join('\n'); };
  const uji = async (nama: string, siap: () => void, pulih = () => {}) => {
    tulis(`mengukur: ${nama}...`); siap(); await sela(1500); js = n = awal = 0; await sela(3000);
    const ms = (akhir - awal) / Math.max(1, n - 1); hasil.push(`${nama.padEnd(20)} ${(1000 / ms).toFixed(0).padStart(4)}  ${ms.toFixed(1).padStart(9)}  ${(js / n).toFixed(1).padStart(5)}`); pulih();
  };
  const sembunyi = (pilih: (o: THREE.Object3D) => boolean) => { const a = scene.children.filter((o) => o.visible && pilih(o)); for (const o of a) o.visible = false; return () => { for (const o of a) o.visible = true; }; };
  let balik = () => {}; await sela(1000);
  await uji('layar saja', () => { gambar = dunia = false; }); gambar = dunia = true;
  await uji('tanpa gambar', () => { gambar = false; }); gambar = true;
  await uji('rendah', () => grafis('rendah')); await uji('irit', () => grafis('irit'));
  await uji('irit, resolusi 1/2', () => { renderer.setPixelRatio(0.5); renderer.setSize(innerWidth, innerHeight, false); }); grafis('irit');
  await uji('irit, tanpa rumah', () => { balik = sembunyi((o) => o.name === 'kumpulan'); }, () => balik());
  await uji('irit, tanpa rumput', () => { balik = sembunyi((o) => !!(o as THREE.InstancedMesh).isInstancedMesh); }, () => balik());
  await uji('irit, tanpa tokoh', () => { balik = sembunyi((o) => { let s = false; o.traverse((q) => { s ||= !!(q as THREE.SkinnedMesh).isSkinnedMesh; }); return s; }); }, () => balik());
  await uji('irit, tanpa dunia', () => { dunia = false; }); dunia = true;
  const galat = gl.getError(); grafis('rendah'); const hitam = teksturHitam(renderer, scene);
  tulis(`shader gagal ${shaderGagal.length}  galat ${galat}  gambar terputus ${hilang}\n${hitam}${shaderGagal.length ? `\n${shaderGagal[0].slice(0, 160)}` : ''}\nSelesai. Kirim tangkapan layar ini.`);
}

/** Tekstur yang hitam, di kanvas asalnya atau hanya di kartu grafis. Diperiksa di 64 titik. */
function teksturHitam(renderer: THREE.WebGLRenderer, scene: THREE.Scene) {
  const gl = renderer.getContext() as WebGL2RenderingContext, semua = new Map<THREE.Texture, string>(), px = new Uint8Array(4), kanvas: string[] = [], kartu: string[] = []; let gagal = 0;
  scene.traverse((o) => { for (const m of [(o as THREE.Mesh).material].flat()) for (const k of ['map', 'alphaMap'] as const) { const t = (m as THREE.MeshToonMaterial | undefined)?.[k]; if (t?.image && !semua.has(t)) semua.set(t, `${o.name || o.parent?.name || o.type}.${k}`); } });
  const lama = gl.getParameter(gl.FRAMEBUFFER_BINDING), fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  for (const [t, nama] of semua) {
    const { width: w, height: h } = t.image as HTMLCanvasElement, titik = Array.from({ length: 64 }, (_, i) => [Math.floor(((i % 8) + 0.5) * w / 8), Math.floor((Math.floor(i / 8) + 0.5) * h / 8)]), ukuran = `${nama} ${w}x${h}`;
    if (t.image instanceof HTMLCanvasElement) { const g = t.image.getContext('2d')!; if (titik.every(([x, y]) => { const d = g.getImageData(x, y, 1, 1).data; return d[0] + d[1] + d[2] < 12; })) kanvas.push(ukuran); }
    const id = (renderer.properties.get(t) as { __webglTexture?: WebGLTexture }).__webglTexture; if (!id) continue;
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, id, 0); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { gagal++; continue; }
    if (titik.every(([x, y]) => { gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return px[0] + px[1] + px[2] < 12; })) kartu.push(ukuran);
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, lama); gl.deleteFramebuffer(fb);
  return `tekstur ${semua.size}, tidak terbaca ${gagal}, hitam di kanvas ${kanvas.length} (wajarnya 2), hitam di kartu grafis ${kartu.length} (wajarnya 3)${[...kanvas, ...kartu].slice(0, 6).map((q) => `\n  ${q}`).join('')}`;
}
