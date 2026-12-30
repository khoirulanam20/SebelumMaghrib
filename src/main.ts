import '@fontsource/baloo-2/600.css';
import '@fontsource/baloo-2/800.css';
import * as THREE from 'three';
import { Game } from './game/game';
import { loadAssets } from './core/assets';
import { Culling } from './render/culling';
import { Efek } from './render/efek';
import { KUALITAS, Penjaga, bacaTingkat, type Tingkat } from './render/kualitas';

const loading = document.getElementById('loading')!, bar = loading.querySelector('i')!;
const canvas = document.getElementById('game') as HTMLCanvasElement;
// papan nama digambar ke canvas, jadi font harus siap dulu
await Promise.all([loadAssets((t) => (bar.style.width = `${t * 100}%`)), ...['600 20px "Baloo 2"', '800 20px "Baloo 2"'].map((f) => document.fonts.load(f).catch(() => {}))]).catch((err) => {
  loading.querySelector('p')!.textContent = 'Gagal memuat game. Coba muat ulang halaman ini.';
  throw err;
});
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', outputBufferType: THREE.HalfFloatType });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
const query = new URLSearchParams(location.search);
if (import.meta.env.DEV && query.has('pratinjau')) {
  if (query.get('pratinjau') === 'peta') (await import('./dev/peta')).peta(); else { const { preview } = await import('./dev/preview'); preview(renderer, query); }
  loading.remove(); document.getElementById('hud')!.hidden = true;
} else start();

function start() {
  const game = new Game(canvas), culling = new Culling(game.scene, game.sky.sun, [game.player.char.root, game.player.bike.root]);
  const efek = new Efek(renderer), pilihan = bacaTingkat(query.get('grafis')); let tingkat: Tingkat = pilihan ?? 'sedang';
  const resize = () => {
    renderer.setPixelRatio(Math.min(devicePixelRatio, KUALITAS[tingkat].rasioPiksel)); renderer.setSize(innerWidth, innerHeight, false);
    game.camera.aspect = innerWidth / innerHeight; game.camera.updateProjectionMatrix();
  };
  const grafis = (t: Tingkat) => { tingkat = t; efek.pasang(KUALITAS[t].efek, KUALITAS[t].pendar); game.sky.pendar = KUALITAS[t].pendar > 0; game.sky.ukuranBayangan(KUALITAS[t].bayangan); resize(); };
  addEventListener('resize', resize); grafis(tingkat);
  const penjaga = pilihan ? null : new Penjaga(grafis);
  let last = performance.now();
  renderer.setAnimationLoop((now) => {
    const dt = (now - last) / 1000; last = now;
    game.step(Math.min(0.05, Math.max(0.001, dt))); if (document.hasFocus()) penjaga?.catat(dt, tingkat); // browser memperlambat jendela yang tidak aktif
    efek.update(game.s.hour); culling.update(game.camera); renderer.render(game.scene, game.camera);
  });
  if (import.meta.env.DEV) {
    Object.assign(window, { game, renderer, culling, efek, grafis }); culling.enabled = query.get('occlusion') !== 'mati';
    if (query.has('ukur') || query.get('occlusion') === 'lihat') void import('./dev/ukur').then((m) => m.ukur(game, renderer, culling, query));
  }
  loading.remove();
}
