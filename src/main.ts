import { modeUji } from './core/modeUji'; // paling awal: di halaman tes, penyimpanan ditutup sebelum modul lain berjalan
import '@fontsource/baloo-2/600.css';
import '@fontsource/baloo-2/800.css';
import * as THREE from 'three';
import { Game } from './game/game';
import { loadAssets } from './core/assets';
import { pavingTimbul } from './core/materials';
import { ikuti, layar, setelan } from './core/setelan';
import { Culling } from './render/culling';
import { Efek } from './render/efek';
import { Pantulan } from './render/air';
import { KUALITAS, Ketajaman, Penjaga, aturHemat, bacaTingkat, hemat, type Tingkat } from './render/kualitas';
import { siapkanShader } from './render/siapShader';
import { penghitungFps } from './ui/fps';
import { tingkatUji, ujiPerforma } from './ui/ujiPerforma';

const loading = document.getElementById('loading')!, bar = loading.querySelector('i')!;
const canvas = document.getElementById('game') as HTMLCanvasElement;
// papan nama digambar ke canvas, jadi font harus siap dulu
await Promise.all([loadAssets((t) => (bar.style.width = `${t * 100}%`)), ...['600 20px "Baloo 2"', '800 20px "Baloo 2"'].map((f) => document.fonts.load(f).catch(() => {}))]).catch((err) => {
  loading.querySelector('p')!.textContent = 'Gagal memuat game. Coba muat ulang halaman ini.';
  throw err;
});
const query = new URLSearchParams(location.search);
// ?multi=mati: untuk mengecek apakah gambar yang hilang di suatu HP berasal dari perintah gambar gabungan
if (import.meta.env.DEV && query.get('multi') === 'mati') { const asli = WebGL2RenderingContext.prototype.getExtension; WebGL2RenderingContext.prototype.getExtension = function (this: WebGL2RenderingContext, n: string) { return n === 'WEBGL_multi_draw' ? null : (asli as (n: string) => unknown).call(this, n); } as typeof asli; }
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', outputBufferType: THREE.HalfFloatType });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
const shaderGagal: string[] = [];
if (import.meta.env.DEV) renderer.debug.onShaderError = (gl, p, vs, fs) => { const s = [gl.getProgramInfoLog(p), gl.getShaderInfoLog(vs), gl.getShaderInfoLog(fs)].filter(Boolean).join(' | '); shaderGagal.push(s); console.error('Shader gagal:', s); };
if (import.meta.env.DEV && query.has('pratinjau')) {
  if (query.get('pratinjau') === 'peta') (await import('./dev/peta')).peta(); else if (query.get('pratinjau') === 'suara') (await import('./dev/suara')).suara(); else { const { preview } = await import('./dev/preview'); preview(renderer, query); }
  loading.remove(); document.getElementById('hud')!.hidden = true;
} else {
  if (import.meta.env.DEV && query.get('cerita') === 'contoh') (await import('./dev/contoh')).pasangContoh();
  await start();
}

async function start() {
  const game = new Game(canvas), culling = new Culling(game.scene, game.sky.sun, [game.player.char.root]);
  const pantulan = new Pantulan(renderer, game.scene, culling);
  let ubahUkuran = false; const efek = new Efek(renderer), uji = tingkatUji() ?? bacaTingkat(query.get('grafis')); let tingkat: Tingkat = 'sedang', penjaga: Penjaga | null = null, dipilih = '', tajamDipilih = '';
  const tajam = new Ketajaman(() => { ubahUkuran = true; });
  const resize = () => {
    // ukuran canvas yang sebenarnya: di iPhone innerHeight masih memakai angka lama sesaat setelah HP diputar
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, KUALITAS[tingkat].rasioPiksel) * (setelan.ketajaman !== 'otomatis' && (!uji || modeUji) ? setelan.ketajaman : uji ? 1 : Math.max(tingkat === 'irit' ? 0.85 : 0, tajam.nilai) /* irit sudah kecil dari awal */)); renderer.setSize(w, h, false);
    game.camera.aspect = w / h; game.camera.updateProjectionMatrix();
  };
  const grafis = (t: Tingkat) => { const k = KUALITAS[(tingkat = t)]; tajam.ulang(); efek.pasang(k.efek, k.pendar); game.sky.pendar = k.pendar > 0;
    renderer.toneMappingExposure = 1.1; game.sky.film = k.efek; pavingTimbul(k.efek); pantulan.atur(k.pantul, t === 'tinggi' ? 2 : 3); game.sky.bayangan(k.bayangan, k.luas); game.sky.bayanganLampu(k.lampu); aturHemat(t); game.sky.pandang(k.pandang); resize(); };
  // ukuran baru dipakai di awal frame berikutnya, karena mengganti ukuran mengosongkan gambar
  new ResizeObserver(() => { ubahUkuran = true; }).observe(canvas);
  // ?grafis= untuk pengujian menang atas setelan. Penjaga tidak mengubah setelan, jadi pilihan pemain tetap tersimpan.
  // HP mulai dari rendah: baterai dan panasnya lebih terjaga. Yang kuat bisa menaikkannya di Setelan.
  const awal: Tingkat = layar.sentuh ? 'rendah' : 'sedang';
  if (uji) grafis(uji);
  else ikuti((s) => {
    const t = `${s.ketajaman} ${s.targetFps}`; if (t !== tajamDipilih) { tajamDipilih = t; tajam.ulang(); ubahUkuran = true; }
    if (s.grafis === dipilih) return;
    dipilih = s.grafis; penjaga = s.grafis === 'otomatis' ? new Penjaga(grafis) : null; grafis(s.grafis === 'otomatis' ? awal : s.grafis);
  });
  await siapkanShader(renderer, game.scene, game.camera, game.ruang, [game.player.char.root, game['tokoh'].Mbah.c.root]).catch(() => {}); // gagal menyiapkan bukan masalah: dibuat saat dibutuhkan
  let last = performance.now(); const fps = penghitungFps();
  renderer.setAnimationLoop((now) => {
    const dt = (now - last) / 1000; last = now; if (ubahUkuran) { ubahUkuran = false; resize(); }
    game.step(Math.min(0.05, Math.max(0.001, dt))); fps(now); if (document.hasFocus() && !uji) { const oto = setelan.ketajaman === 'otomatis'; if (oto) tajam.catat(dt, setelan.targetFps); if (!oto || !tajam.longgar) penjaga?.catat(dt, tingkat); } // browser memperlambat jendela yang tidak aktif
    const c = game.cermin; hemat.mata.x = game.camera.position.x; hemat.mata.z = game.camera.position.z; efek.update(game.s.hour); if (!c && !game.ruang.aktif) { pantulan.gambar(game.camera, dt); culling.update(game.camera); } renderer.render((c ?? game).scene, (c ?? game).camera);
  });
  if (import.meta.env.DEV) {
    void import('./dev/lompat').then((m) => m.pasangLompat(game)); void import('./dev/cobaSepeda').then((m) => m.pasangCobaSepeda(game));
    Object.assign(window, { game, renderer, culling, efek, grafis, pantulan }); void Promise.all([import('./core/audio'), import('./world/layout')]).then(([audio, peta]) => Object.assign(window, { audio, peta })); culling.enabled = query.get('occlusion') !== 'mati';
    if (query.get('ukur') === 'hp') void import('./dev/ukurHp').then((m) => m.ukurHp(game, renderer, culling, grafis, shaderGagal));
    else if (query.has('ukur') || query.get('occlusion') === 'lihat') void import('./dev/ukur').then((m) => m.ukur(game, renderer, culling, query));
  }
  if (modeUji) ujiPerforma(game, renderer);
  loading.remove();
}
