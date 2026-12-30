import * as THREE from 'three';
import type { Game } from '../game/game';
import type { Culling } from '../render/culling';
import { benda, meshUji } from '../render/kumpulan';
import { occluders } from '../render/occlusion';
import type { NamaRuang } from '../world/layout';
import { DENAH, titikRuang } from '../world/ruang';
import { DESA, FIELD, LURUS, MELATI, PASAR, PLACES, padaJalan, riverX, type P2 } from '../world/layout';

type Titik = [P2, number, number, NamaRuang?];
/** Titik uji tetap: tempat pemain, arah kamera (yaw), kemiringannya, dan ruangannya kalau di dalam. */
const titik = (): Record<string, Titik> => {
  const j = padaJalan(MELATI, LURUS.dari - 12), m = padaJalan(MELATI, 10), d = padaJalan(DESA, DESA.panjang * 0.45);
  return {
    'depan rumah': [{ x: PLACES.rumah.x, z: PLACES.rumah.z + 2 }, 0, 0.25], 'tengah gang': [j, Math.PI / 2, 0.25], 'mulut gang': [m, Math.PI, 0.25],
    'depan warung': [PLACES.warung, 0.4, 0.25], 'jalan desa': [d, Math.PI / 2, 0.25], lapangan: [{ x: FIELD.x + 14, z: FIELD.z - 16 }, Math.PI, 0.3], kali: [{ x: riverX(26) - 7, z: 26 }, -Math.PI / 2, 0.25],
    sawah: [{ x: 90, z: 3 }, -Math.PI / 2, 0.25], 'depan pasar': [{ x: 244, z: -5 }, 0, 0.2], 'dalam pasar': [{ x: PASAR.x, z: -30.5 }, 0, 0.2], 'jalan pasar': [{ x: 215, z: 0 }, -Math.PI / 2, 0.2], ruko: [{ x: 230, z: 4 }, Math.PI, 0.2],
    'dalam rumah': [titikRuang('rumah', [0, -0.6]), DENAH.rumah.tapak.rot, 0.3, 'rumah'], 'dalam musala': [titikRuang('musala', [0, 0]), DENAH.musala.tapak.rot, 0.3, 'musala'],
  };
};
type Baris = Record<string, string | number>;

/**
 * Alat ukur, hanya saat pengembangan:
 * ?ukur            tabel beban di semua titik, dengan dan tanpa occlusion
 * ?ukur=cek        putar kamera 360 derajat di semua titik, pastikan gambarnya sama persis dengan dan tanpa occlusion
 * ?occlusion=mati  matikan occlusion
 * ?occlusion=lihat tampilkan peta kedalaman penutup dan jumlah benda yang dibuang
 */
export async function ukur(game: Game, renderer: THREE.WebGLRenderer, culling: Culling, q: URLSearchParams) {
  if (q.get('occlusion') === 'lihat') lihat(culling);
  if (!q.has('ukur')) return;
  const W = 1400, H = 800, gl = renderer.getContext(), { scene, camera } = game, sun = game.sky.sun, info = renderer.info, one = new Uint8Array(4);
  renderer.setAnimationLoop(null); renderer.setPixelRatio(1); renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); info.autoReset = false; game.hud.started = true; game.bisaJeda = false; document.getElementById('menu')!.hidden = true;
  const draw = (on: boolean) => { culling.enabled = on; culling.update(camera); info.reset(); renderer.render(scene, camera); return { c: info.render.calls, t: Math.round(info.render.triangles / 1e3) }; };
  const ke = ([p, yaw, pitch, ruang]: Titik) => { ruang ? game.ruang.masuk(ruang) : game.ruang.keluar(); game.player.teleport(p.x, p.z); game.input.yaw = yaw; game.input.pitch = pitch; for (let i = 0; i < 70; i++) game.step(0.03); game.input.yaw = yaw; game.input.pitch = pitch; game.step(1e-4); };
  const waktu = (on: boolean) => { const a: number[] = []; for (let i = 0; i < 31; i++) { const t = performance.now(); draw(on); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one); a.push(performance.now() - t); } return a.sort((x, y) => x - y)[15]; };
  const out: Baris[] = [], semua = titik();

  if (q.get('ukur') !== 'cek') for (const [nama, v] of Object.entries(semua)) {
    ke(v); draw(true); const mati = draw(false), msMati = waktu(false), hidup = draw(true), ms = waktu(true), cpu: number[] = [];
    for (let i = 0; i < 31; i++) { culling.update(camera); cpu.push(culling.stats.ms); }
    const dibuang = culling.stats.hidden; const bayang = sun.castShadow; sun.castShadow = false; draw(true); const utama = draw(true), utamaMati = draw(false); sun.castShadow = bayang;
    out.push({ titik: nama, 'draw call': `${mati.c} > ${hidup.c}`, 'kamera saja': `${utamaMati.c} > ${utama.c}`, 'segitiga (ribu)': `${mati.t} > ${hidup.t}`, 'segitiga kamera': `${utamaMati.t} > ${utama.t}`, 'bayangan (ribu)': hidup.t - utama.t, dibuang, 'frame (ms)': `${msMati.toFixed(1)} > ${ms.toFixed(1)}`, 'culling (ms)': cpu.sort((a, b) => a - b)[15].toFixed(2) });
  } else {
    const A = new Uint8Array(W * H * 4), B = new Uint8Array(W * H * 4), foto = (on: boolean, px: Uint8Array) => { draw(on); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px); };
    const beda = () => { let n = 0; for (let i = 0; i < A.length; i += 4) if (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) > 6) n++; return n; };
    for (const [nama, v] of Object.entries(semua)) {
      let salah = 0, piksel = 0, dibuang = 0; const siapa = new Set<string>();
      for (let k = 0; k < 24; k++) {
        ke([v[0], (k / 24) * Math.PI * 2, k % 3 ? v[2] : 0.6, v[3]]); foto(false, A); foto(true, B); dibuang += culling.stats.hidden;
        const n = beda(); if (!n) continue;
        salah++; piksel += n; if (salah > 1) continue;
        // cari pelakunya di arah pertama yang berbeda: tampilkan lagi satu per satu, lihat mana yang mengurangi perbedaan
        for (const u of culling.units.filter((o) => o.hidden && o.root.visible)) {
          culling.set(u, false);
          renderer.render(scene, camera); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, B);
          const s = n - beda(); if (s > 0) siapa.add(`${u.moves ? 'aktor' : u.root.name || 'mesh'}@${(u.moves ? u.root.position : u.box.getCenter(new THREE.Vector3())).toArray().map((a) => a.toFixed(1))} ${s}px`);
          culling.set(u, true);
        }
      }
      out.push({ titik: nama, 'arah diuji': 24, 'gambar berbeda': salah, 'piksel berbeda': piksel, 'rata-rata dibuang': Math.round(dibuang / 24), pelaku: [...siapa].join(' | ') });
      Object.assign(window, { hasilUkur: out }); await new Promise((r) => setTimeout(r));
    }
    out.push({ titik: 'dinding penutup', 'arah diuji': occluders.length, 'gambar berbeda': bocor().join(' | ') || 0 });
  }
  console.table(out); Object.assign(window, { hasilUkur: out }); tabel(out);
}

/** Penutup harus berada di dalam model: sinar lurus dari luar ke tiap sisi tegaknya harus mengenai sesuatu lebih dulu. Versi dekat dan jauh sama-sama diperiksa. */
function bocor() {
  const ray = new THREE.Raycaster(), hasil = new Map<string, number>();
  for (const o of occluders) for (const versi of ['jauh', 'dekat'] as const) {
    // yang diuji adalah versi pasangannya. Tanpa pasangan versi: cukup diperiksa lewat gambar
    const kena = benda.filter((b) => b.jauh.length && b.box.max.x > o.x && b.box.min.x < o.x && b.box.max.z > o.z && b.box.min.z < o.z), target = kena.flatMap((b) => meshUji(b, versi === 'jauh' ? 'dekat' : 'jauh')); if (!kena.length) continue;
    const s = Math.sin(o.rot), k = Math.cos(o.rot); let luput = 0, n = 0; const di = new Set<string>();
    for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let u = -0.95; u <= 0.96; u += 0.19) for (let v = 0.12; v < 1; v += 0.14) {
      const R = 2.6, lx = nx ? nx * (o.hw + R) : u * o.hw, lz = nz ? nz * (o.hd + R) : u * o.hd;
      ray.set(new THREE.Vector3(o.x + k * lx + s * lz, o.y0 + (o.h - o.y0) * v, o.z - s * lx + k * lz), new THREE.Vector3(-(k * nx + s * nz), 0, -(-s * nx + k * nz))); ray.near = 0; ray.far = R + 0.02;
      n++; if (!ray.intersectObjects(target, false).length) { luput++; di.add(`sisi ${nx},${nz} y ${(o.y0 + (o.h - o.y0) * v).toFixed(2)}`); }
    }
    if (luput) { const k = `tanpa ${versi}: ${luput}/${n} ${[...di].join(', ')}`; hasil.set(k, (hasil.get(k) ?? 0) + 1); }
  }
  return [...hasil].map(([k, n]) => `${n} penutup ${k}`);
}

function tabel(rows: Baris[]) {
  const kolom = Object.keys(rows[0]), el = document.createElement('div'), t = document.createElement('table');
  el.style.cssText = 'position:fixed;inset:12px;z-index:60;overflow:auto;background:#fffbf0;color:#2a1a12;font:600 14px/1.5 monospace;padding:16px;border-radius:8px'; t.cellPadding = '6';
  const baris = (isi: (string | number)[], tag: string) => { const r = t.insertRow(); for (const v of isi) { const c = document.createElement(tag); c.textContent = String(v ?? ''); c.style.cssText = 'text-align:left;border-bottom:1px solid #d9cdb0'; r.append(c); } };
  baris(kolom, 'th'); for (const r of rows) baris(kolom.map((k) => r[k]), 'td');
  el.append(t); document.body.append(el);
}

/** Peta kedalaman di pojok layar: makin terang makin dekat. */
function lihat(culling: Culling) {
  const { buffer: b } = culling, c = document.createElement('canvas'), g = c.getContext('2d')!, img = g.createImageData((c.width = b.w), (c.height = b.h)), p = document.createElement('p');
  c.style.cssText = 'position:fixed;left:12px;bottom:12px;width:384px;z-index:60;border:2px solid #fff'; p.style.cssText = 'position:fixed;left:16px;bottom:232px;z-index:60;margin:0;font:600 14px monospace;color:#fff;background:#000a;padding:2px 6px';
  document.body.append(c, p);
  setInterval(() => {
    for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) { const d = b.depth[y * b.w + x], i = ((b.h - 1 - y) * b.w + x) * 4; img.data[i] = img.data[i + 1] = img.data[i + 2] = d ? 50 + 205 * Math.min(1, Math.sqrt(d * 4)) : 0; img.data[i + 3] = 220; }
    g.putImageData(img, 0, 0); p.textContent = `dibuang ${culling.stats.hidden} dari ${culling.units.length}, ${b.drawn} penutup, ${culling.stats.ms.toFixed(2)} ms`;
  }, 100);
}
