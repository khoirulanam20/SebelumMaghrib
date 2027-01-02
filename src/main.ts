import { modeUji } from './core/modeUji'; // paling awal: di halaman tes, penyimpanan ditutup sebelum modul lain berjalan
import '@fontsource/baloo-2/600.css';
import '@fontsource/baloo-2/800.css';
import * as THREE from 'three';
import { Game } from './game/game';
import { loadAssets } from './core/assets';
import { permukaan } from './core/materials';
import { ikuti, layar, setelan } from './core/setelan';
import { buang, gagalMemuat, maju, pamit, tergambar } from './core/memuat';
import { siapkanJingle } from './core/jingle';
import { Culling } from './render/culling';
import { Efek } from './render/efek';
import { Pantulan } from './render/air';
import { KUALITAS, Ketajaman, Penjaga, aturHemat, bacaTingkat, hemat, rakit, type Khusus, type Tingkat } from './render/kualitas';
import { siapkanShader } from './render/siapShader';
import { penghitungFps } from './ui/fps';
import { tingkatUji, ujiPerforma } from './ui/ujiPerforma';

const canvas = document.getElementById('game') as HTMLCanvasElement;
if (!modeUji && !(import.meta.env.DEV && new URLSearchParams(location.search).has('pratinjau'))) siapkanJingle();
// 80% garisnya untuk unduhan, sisanya untuk menyusun kampung
// papan nama digambar ke canvas, jadi font harus siap dulu
await Promise.all([loadAssets((t) => maju(t * 0.8)), ...['600 20px "Baloo 2"', '800 20px "Baloo 2"'].map((f) => document.fonts.load(f).catch(() => {}))]).catch((err) => {
  gagalMemuat('Gagal memuat game. Coba muat ulang halaman ini.');
  throw err;
});
const query = new URLSearchParams(location.search);
// ?multi=mati: untuk mengecek apakah gambar yang hilang di suatu HP berasal dari perintah gambar gabungan
if (import.meta.env.DEV && query.get('multi') === 'mati') { const asli = WebGL2RenderingContext.prototype.getExtension; WebGL2RenderingContext.prototype.getExtension = function (this: WebGL2RenderingContext, n: string) { return n === 'WEBGL_multi_draw' ? null : (asli as (n: string) => unknown).call(this, n); } as typeof asli; }
// tanpa efek layar, penghalus tepi milik browser dan hanya bisa dipilih di sini
const renderer = new THREE.WebGLRenderer({ canvas, antialias: setelan.khusus.halus !== 'mati', powerPreference: 'high-performance', outputBufferType: THREE.HalfFloatType });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
const shaderGagal: string[] = [];
if (import.meta.env.DEV) renderer.debug.onShaderError = (gl, p, vs, fs) => { const s = [gl.getProgramInfoLog(p), gl.getShaderInfoLog(vs), gl.getShaderInfoLog(fs)].filter(Boolean).join(' | '); shaderGagal.push(s); console.error('Shader gagal:', s); };
if (import.meta.env.DEV && query.has('pratinjau')) {
  if (query.get('pratinjau') === 'peta') (await import('./dev/peta')).peta(); else if (query.get('pratinjau') === 'suara') (await import('./dev/suara')).suara(); else { const { preview } = await import('./dev/preview'); preview(renderer, query); }
  buang(); document.getElementById('hud')!.hidden = true;
} else {
  if (import.meta.env.DEV && query.get('cerita') === 'contoh') (await import('./dev/contoh')).pasangContoh();
  await start();
}

async function start() {
  maju(0.94, 3); await tergambar(); // menyusun kampung menghentikan halaman sebentar, jadi garisnya digerakkan dulu
  const game = new Game(canvas), culling = new Culling(game.scene, game.sky.sun, [game.player.char.root]);
  const pantulan = new Pantulan(renderer, game.scene, culling);
  let ubahUkuran = false, susul = 0; const efek = new Efek(renderer), uji = tingkatUji() ?? bacaTingkat(query.get('grafis')); let tingkat: Tingkat = 'sedang', penjaga: Penjaga | null = null, dipilih = '', tajamDipilih = '';
  const tajam = new Ketajaman(() => { ubahUkuran = true; });
  const resize = () => {
    // ukuran canvas yang sebenarnya: di iPhone innerHeight masih memakai angka lama sesaat setelah HP diputar
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, KUALITAS[tingkat].rasioPiksel) * (setelan.ketajaman !== 'otomatis' && (!uji || modeUji) ? setelan.ketajaman : uji ? 1 : Math.max(tingkat === 'irit' ? 0.85 : 0, tajam.nilai) /* irit sudah kecil dari awal */)); renderer.setSize(w, h, false);
    game.camera.aspect = w / h; game.camera.updateProjectionMatrix();
  };
  const grafis = (t: Tingkat, khusus: Khusus = {}) => { const k = rakit((tingkat = t), khusus); tajam.ulang(); efek.pasang(k.efek, k.tepi, k.pendar, k.halus, k.udara > 1); game.sky.pendar = k.pendar > 0;
    renderer.toneMappingExposure = 1.1; game.sky.film = k.efek; permukaan(k.permukaan); pantulan.atur(k.pantul, k.selang); game.sky.bayangan(k.bayangan, k.luas); game.sky.bayanganLampu(k.lampu); aturHemat(t, k); game.sky.pandang(k.pandang); for (const l of game.sky['lamps']) l.visible = k.sinar; susul = 1.5; resize(); };
  /** Selama dijeda dunianya berhenti, jadi sesudah grafisnya diubah langit, rumput, dan bayangan bulatnya disusulkan sebentar tanpa memajukan waktu. */
  const susulkan = (dt: number) => { susul -= dt; if (!game.dijeda || game.ruang.aktif) return; game['world'].update(0, game.camera.position); game.sky.update(game.s.hour, game.player.pos, game.s.day); game['bulatan'].atur(game['kaki']()); };
  // ukuran baru dipakai di awal frame berikutnya, karena mengganti ukuran mengosongkan gambar
  new ResizeObserver(() => { ubahUkuran = true; }).observe(canvas);
  // ?grafis= untuk pengujian menang atas setelan. Penjaga tidak mengubah setelan, jadi pilihan pemain tetap tersimpan.
  // HP mulai dari rendah: baterai dan panasnya lebih terjaga. Yang kuat bisa menaikkannya di Setelan.
  const awal: Tingkat = layar.sentuh ? 'rendah' : 'sedang';
  if (uji) grafis(uji, modeUji && setelan.grafis === uji ? setelan.khusus : {});
  else ikuti((s) => {
    const t = `${s.ketajaman} ${s.targetFps}`; if (t !== tajamDipilih) { tajamDipilih = t; tajam.ulang(); ubahUkuran = true; }
    const g = JSON.stringify([s.grafis, s.khusus]); if (g === dipilih) return;
    dipilih = g; penjaga = s.grafis === 'otomatis' ? new Penjaga(grafis) : null; grafis(s.grafis === 'otomatis' ? awal : s.grafis, s.khusus);
  });
  await siapkanShader(renderer, game.scene, game.camera, game.ruang, [game.player.char.root, game['tokoh'].Mbah.c.root]).catch(() => {}); // gagal menyiapkan bukan masalah: dibuat saat dibutuhkan
  maju(0.98); let last = performance.now(), tergambarKali = 0; const fps = penghitungFps();
  renderer.setAnimationLoop((now) => {
    const dt = (now - last) / 1000; last = now; if (ubahUkuran) { ubahUkuran = false; resize(); }
    game.step(Math.min(0.05, Math.max(0.001, dt))); if (susul > 0) susulkan(dt); fps(now); if (document.hasFocus() && !uji) { const oto = setelan.ketajaman === 'otomatis'; if (oto) tajam.catat(dt, setelan.targetFps); if (!oto || !tajam.longgar) penjaga?.catat(dt, tingkat); } // browser memperlambat jendela yang tidak aktif
    const c = game.cermin; hemat.mata.x = game.camera.position.x; hemat.mata.z = game.camera.position.z; hemat.adegan = game['sutradara'].aktif; efek.update(game.jamLangit); efek.mata = c || game.ruang.aktif ? null : game.camera; if (!c && !game.ruang.aktif) { pantulan.gambar(game.camera, dt); culling.update(game.camera); } renderer.render((c ?? game).scene, (c ?? game).camera); game.larut.tergambar(canvas); if (tergambarKali < 4 && ++tergambarKali === 4) pamit();
  });
  game.potret = (ke) => { if (!game.ruang.aktif) culling.update(game.camera); const lama = renderer.getRenderTarget(); renderer.setRenderTarget(ke); renderer.render(game.scene, game.camera); renderer.setRenderTarget(lama); };
  if (import.meta.env.DEV) {
    void import('./dev/lompat').then((m) => m.pasangLompat(game)); void import('./dev/cobaSepeda').then((m) => m.pasangCobaSepeda(game));
    Object.assign(window, { game, renderer, culling, efek, grafis, pantulan }); void Promise.all([import('./core/audio'), import('./world/layout')]).then(([audio, peta]) => Object.assign(window, { audio, peta })); culling.enabled = query.get('occlusion') !== 'mati';
    if (query.get('ukur') === 'hp') void import('./dev/ukurHp').then((m) => m.ukurHp(game, renderer, culling, grafis, shaderGagal));
    else if (query.has('ukur') || query.get('occlusion') === 'lihat') void import('./dev/ukur').then((m) => m.ukur(game, renderer, culling, query));
  }
  if (modeUji) ujiPerforma(game, renderer);
  // biasanya ditutup sesudah kampungnya tergambar beberapa kali. Tes performa dan tab tersembunyi tidak menunggu itu
  if (modeUji || document.hidden) buang(); else setTimeout(pamit, 4000);
}
