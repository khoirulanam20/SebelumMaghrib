// Memotret ulang enam pemandangan layar memuat langsung dari gamenya, lalu menulis public/memuat. Jalankan lagi kalau tampilan gamenya berubah.
// Butuh Chrome, ffmpeg, dan game yang sedang dijalankan dengan `npm run dev`.
// Pakai: node tools/foto-memuat.mjs [alamat game] [nomor foto, misalnya 2,5]. Foto utuhnya ada di dist/foto-memuat: lihat satu per satu sebelum dipakai.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ALAMAT = process.argv[2] ?? 'http://localhost:5180/', PILIH = (process.argv[3] ?? '1,2,3,4,5,6').split(',').map(Number), PORT = 9340 + PILIH[0], BATAS = { besar: 420, hp: 80 };
const HASIL = fileURLToPath(new URL('../public/memuat/', import.meta.url)), UTUH = fileURLToPath(new URL('../dist/foto-memuat/', import.meta.url)); mkdirSync(HASIL, { recursive: true }); mkdirSync(UTUH, { recursive: true });

/** Dijalankan di dalam halaman game. Tiap adegan menyiapkan dunianya, lalu `potret([kamera], [yang dilihat], sudut)`. +x timur, +z selatan. Judul game menutup 42% kiri di bagian bawah, jadi isi utamanya ditaruh di kanan. */
async function diHalaman() {
  const tidur = (ms) => new Promise((r) => setTimeout(r, ms)), modul = (p) => import(performance.getEntriesByType('resource').find((r) => r.name.includes(p))?.name ?? p);
  for (let i = 0; i < 240 && !(window.game && window.renderer && window.peta && !document.getElementById('loading')); i++) await tidur(250);
  const { game, renderer, culling, efek, grafis, pantulan, peta } = window, { lompatKe } = await modul('/src/dev/lompat.ts'), { pilihVersi } = await modul('/src/render/kumpulan.ts'), { TEMPAT, ASPAL } = peta;
  const P = game.player, I = game.input, k = game.camera, sepeda = P.milik; renderer.setAnimationLoop(null); game.bisaJeda = false; grafis('tinggi'); game.mulai(3, null, { ...game.s.aku });
  const maju = async (n, tiap) => { for (let i = 0; i < n; i++) { tiap?.(i); game.step(1 / 30); if (i % 8 === 0) await tidur(1); } };
  const ke = async (misi, langkah) => { lompatKe(game, misi, langkah); await maju(60); for (let i = 0; i < 60 && game.hud.busyFade; i++) await maju(8); if (game.sutradara.aktif) game.sutradara.batal(); await maju(20); };
  const arah = (x, z) => (I.yaw = Math.atan2(x - P.pos.x, z - P.pos.z) + Math.PI), tekan = () => { I.ketukan.add('interaksi'); game.step(1 / 60); I.ketukan.delete('interaksi'); };
  const jam = (h) => { game.sky.mendung = 0; game.s.hour = h; for (let i = 0; i < 40; i++) game.sky.update(h, P.pos, game.s.day); };
  const warung = TEMPAT.warung, potret = (dari, lihat, sudut) => {
    renderer.setPixelRatio(1.5); renderer.setSize(2560, 1440, false); k.fov = sudut; k.aspect = 16 / 9; k.updateProjectionMatrix(); k.position.set(...dari); k.lookAt(...lihat); k.updateMatrixWorld();
    P.char.ekspresi('senang', '', 0, false); // jangan terpotret sedang berkedip
    efek.update(game.s.hour); efek.mata = k; pantulan.hitung = 0; pantulan.gambar(k, 9);
    for (let i = 0; i < 2; i++) { pilihVersi(k.position); culling.update(k); if (Math.hypot(dari[0] - warung.x, dari[2] - warung.z) < 16) game.isiWarung.g.visible = true; renderer.render(game.scene, k); }
    const o = document.createElement('canvas'); o.width = 2560; o.height = 1440; const g = o.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(renderer.domElement, 0, 0, 2560, 1440); return o.toDataURL('image/png').split(',')[1];
  };
  const diDesa = (x) => { const j = ASPAL[0].jalur; let i = 0; while (j.x[i + 1] < x) i++; return j.z[i] + ((j.z[i + 1] - j.z[i]) * (x - j.x[i])) / (j.x[i + 1] - j.x[i]); };
  return {
    /** 06.30: depan rumah Mbah, sepeda distandar di gang, Mbah di halaman. */
    async 1() {
      await ke('utangPakRt', 'keBalai'); game.s.hour = 6.5; game.aturTokoh(true); P.teleport(-10, -34); await maju(60); P.parkBike(-23, -34.95, -Math.PI / 2 + 0.06, sepeda); await maju(10);
      const sudut = () => game.chickens.list.map((a) => a.g.position).filter((q) => Math.hypot(q.x + 20.8, q.z + 31.6) < 25).map((q) => Math.atan2(q.x + 20.8, q.z + 31.6)), rapat = () => { const u = sudut(); return u.some((a, i) => u.some((c, j) => j < i && Math.abs(a - c) < 0.13)); }; for (let i = 0; i < 100 && rapat(); i++) await maju(10); // ayamnya jangan tampak menempel
      jam(6.5);
      return potret([-20.8, 1.25, -31.6], [-25.1, 1.25, -37.4], 55);
    },
    /** 16.00: main bola, Farel menggiring ke timur dan yang lain mengejar. */
    async 2() {
      await ke('anakKota', 'tanding'); let bawa = 0;
      for (let i = 0; i < 900 && bawa < 85; i++) { const b = game.ball.pos, punya = game.ball.dikuasai && Math.hypot(b.x - P.pos.x, b.z - P.pos.z) < 1.3; punya ? arah(P.pos.x + 5, P.pos.z - 0.5) : arah(b.x, b.z); I.down.add('KeyW'); I.down.add('ShiftLeft'); await maju(1); bawa = punya ? bawa + 1 : 0; }
      I.down.clear(); jam(16); return potret([P.pos.x + 4.3, 1.15, P.pos.z - 0.9], [P.pos.x - 0.6, 0.85, P.pos.z + 0.75], 45);
    },
    /** 15.00: Farel dan Rizky memancing dari dermaga. */
    async 3() {
      await ke('temanPertama', 'pancing');
      for (let i = 0; i < 1500; i++) { const t = document.body.innerText; if (/Tarik pancing/.test(t)) break; if (/Tahan untuk|Lepas untuk/.test(t)) i % 40 < 22 ? I.down.add('KeyE') : I.down.delete('KeyE'); else { I.down.delete('KeyE'); if (i % 10 === 0) tekan(); } await maju(1); }
      I.down.clear(); jam(15); return potret([69.2, 1.25, -28.4], [65.7, 0.75, -23.2], 42);
    },
    /** 10.00: warung Mbah buka, Farel melihat-lihat. */
    async 4() {
      await ke('temanPertama', 'rizky'); await maju(60); game.s.hour = 10; game.aturTokoh(true); game.aturWarung(true); P.teleport(6.3, -7.7); await maju(30); game.s.hour = 10; game.aturTokoh(true); game.aturWarung(true); P.teleport(6.3, -7.7); P.yaw = Math.atan2(warung.x - P.pos.x, warung.z - P.pos.z); await maju(3); jam(10); const mbah = game.tokoh.Mbah.c.root; mbah.visible = true; /* disembunyikan karena kamera mainnya menghadap ke arah lain */ const m = peta.diTapak(warung, -0.62, 0); mbah.position.x = m.x; mbah.position.z = m.z; // ke samping kotak uang supaya wajahnya terlihat
      return potret([9.9, 1.55, -4.1], [4.2, 1.3, -6], 48);
    },
    /** 17.00: bersepeda di jalan desa, sawah dan gunung di belakangnya. */
    async 5() {
      await ke('utangPakRt', 'keBalai'); Object.defineProperty(game.traffic, 'sepi', { get: () => true, set() {}, configurable: true }); /* jalannya dikosongkan: jangan sampai tertabrak, atau kameranya di dalam mobil */ game.s.hour = 17; await maju(30); const z = diDesa(26) + 1.2; P.teleport(26, z); P.parkBike(26, z, Math.PI / 2, sepeda); P.toggleBike(sepeda);
      await maju(108, () => { arah(P.pos.x + 4, diDesa(P.pos.x + 4) + 1.2); I.down.add('KeyW'); }); I.down.clear(); jam(17); const q = P.pos, f = potret([q.x + 3.7, 1.25, q.z - 2.9], [q.x + 0.1, 1.05, q.z + 1.1], 50); P.toggleBike(); delete game.traffic.sepi; game.traffic.sepi = false; return f;
    },
    /** 17.54: musala. Lampunya baru menyala sesudah pukul 17.45. */
    async 6() {
      await ke('temanPertama', 'rizky'); game.s.hour = 17.9; P.teleport(-58.5, -52.2); await maju(60); P.yaw = Math.atan2(-7, -4); await maju(10); jam(17.9);
      return potret([-53, 1.6, -50], [-65.4, 2.3, -54.4], 50);
    },
  };
}

const jalan = (p, a) => new Promise((ya, tidak) => spawn(p, a, { stdio: ['ignore', 'ignore', 'inherit'] }).on('error', tidak).on('close', (c) => (c ? tidak(new Error(`${p} berhenti dengan kode ${c}`)) : ya()))), tidur = (ms) => new Promise((r) => setTimeout(r, ms));
const chrome = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome'].find((p) => p && existsSync(p)); if (!chrome) throw new Error('Chrome tidak ditemukan. Isi alamatnya di variabel CHROME.');
const profil = mkdtempSync(join(tmpdir(), 'foto-memuat-')), proses = spawn(chrome, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profil}`, '--no-first-run', '--mute-audio', '--window-size=1600,900', 'about:blank'], { stdio: 'ignore' });
try {
  let tab; for (let i = 0; i < 60 && !tab; i++) { await tidur(250); try { tab = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find((t) => t.type === 'page'); } catch { /* Chrome belum siap */ } } if (!tab) throw new Error('Chrome tidak menjawab');
  const ws = new WebSocket(tab.webSocketDebuggerUrl), tunggu = new Map(); let nomor = 0; await new Promise((r) => (ws.onopen = r)); ws.onmessage = (m) => { const d = JSON.parse(m.data); tunggu.get(d.id)?.(d); tunggu.delete(d.id); };
  const kirim = (method, params = {}) => new Promise((r) => { const id = ++nomor; tunggu.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
  const jalankan = async (expression) => { const { result: r, error } = await kirim('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (error || r.exceptionDetails) throw new Error(error?.message ?? r.exceptionDetails.exception?.description); return r.result.value; };
  await kirim('Page.navigate', { url: ALAMAT }); await tidur(1500); await jalankan(`(${diHalaman})().then((a) => { window.adeganFoto = a; })`);
  for (const n of PILIH) {
    const utuh = `${UTUH}${n}.png`; const panjang = await jalankan(`adeganFoto[${n}]().then((h) => (window.hasilFoto = h).length)`); let isi = ''; for (let i = 0; i < panjang; i += 1e6) isi += await jalankan(`hasilFoto.slice(${i}, ${i + 1e6})`); /* sekaligus terlalu besar untuk sambungannya */ writeFileSync(utuh, Buffer.from(isi, 'base64')); const ket = [];
    for (const [nama, saring] of [['besar', 'null'], ['hp', 'scale=1280:720:flags=lanczos']]) {
      const f = `${HASIL}${n}-${nama}.webp`; let mutu = nama === 'besar' ? 90 : 80, kb; do { mutu -= 4; await jalan('ffmpeg', ['-y', '-v', 'error', '-i', utuh, '-vf', saring, '-c:v', 'libwebp', '-quality', String(mutu), '-compression_level', '6', f]); kb = statSync(f).size / 1024; } while (kb > BATAS[nama] && mutu > 50); ket.push(`${nama} ${kb.toFixed(0)} KB (mutu ${mutu})`);
    }
    console.log(`foto ${n}: ${ket.join(', ')}`);
  }
  await kirim('Browser.close').catch(() => {});
} finally { await tidur(500); proses.kill(); await tidur(300); try { rmSync(profil, { recursive: true, force: true }); } catch { /* dibersihkan sistem */ } }
process.exit();
