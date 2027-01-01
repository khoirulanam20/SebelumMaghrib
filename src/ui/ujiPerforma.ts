import './ujiPerforma.css';
import type * as THREE from 'three';
import { modeUji, tutupUji, ulangAcak } from '../core/modeUji';
import { jedaDunia } from '../core/audio';
import { layar, setelan } from '../core/setelan';
import { pakaiRak } from '../core/simpan';
import type { Game } from '../game/game';
import { MISI } from '../game/misi';
import { newState } from '../game/state';
import { NAMA_TINGKAT, adaKhusus, bacaTingkat, hemat, sebutGrafis, type Tingkat } from '../render/kualitas';
import { buatJalur, dekatDi, titikPada, type Jalur } from '../world/jalur.ts';
import { DESA, MELATI, PLACES, padaJalan, walkHeight } from '../world/layout';
import { el, tombol } from './elemen';

// Uji performa: kamera mengikuti Farel yang berlari di jalur tetap, di game yang sebenarnya. Halamannya sekali pakai (core/modeUji.ts).
const JAM = 10, LAJU = 5.6;
/** Lama tiap tempat (detik): diam dulu sesudah berpindah, lalu diukur. Tempat pertama menunggu lebih lama karena suaranya baru dimuat. */
const TENANG = 1, UKUR = 14, AWAL = 4, TENANG_MAKS = 6;
/** Letak kamera: di belakang Farel, di atas tanah, dan tinggi titik yang dilihat (m). */
const BELAKANG = 4.8, TINGGI = 2, LIHAT = 1.3;
/** Batas sentakan: lebih lama dari ini (ms), dan sekian kali frame yang biasa. */
const SENTAK = 50, KALI = 2.5;
/** Jeda sepanjang ini (ms) bukan lambat, tapi browsernya berhenti menggambar: hasilnya tidak sah. */
const MACET = 5000;

/** Tingkat grafis selama tes: yang sedang dipakai saat tombolnya ditekan. null = bukan halaman tes. */
export const tingkatUji = (): Tingkat | null => (!modeUji ? null : bacaTingkat(new URLSearchParams(location.search).get('tingkat')) ?? (setelan.grafis !== 'otomatis' ? setelan.grafis : layar.sentuh ? 'rendah' : 'sedang'));

interface Rute { nama: string; j: Jalur; /** Tinggi tanah tiap meter, dihaluskan supaya kameranya tidak terguncang. */ y: number[] }
/** Jalur tiap tempat. Panjangnya paling sedikit BELAKANG + LAJU * UKUR. */
export function rute(): Rute[] {
  const pada = (j: Jalur, dari: number, sampai: number, sisi = 0) => { const n = Math.ceil(Math.abs(sampai - dari) / 4); return Array.from({ length: n + 1 }, (_, i) => { const p = padaJalan(j, dari + ((sampai - dari) * i) / n, sisi); return [p.x, p.z]; }); };
  const desa = (x: number) => dekatDi(DESA, x, 0).s, buat = (nama: string, titik: number[][]): Rute => {
    const j = buatJalur(nama, { lebar: 2, jenis: 'uji', titik }), h = Array.from({ length: Math.ceil(j.panjang) + 1 }, (_, i) => { const p = titikPada(j, i); return walkHeight(p.x, p.z); });
    return { nama, j, y: h.map((_, i) => { const a = h.slice(Math.max(0, i - 2), i + 3); return a.reduce((m, v) => m + v, 0) / a.length; }) };
  };
  return [
    buat('Gang', pada(MELATI, 56, 143)),
    buat('Warung', [...pada(DESA, desa(50), desa(18), -1.8), ...pada(MELATI, 6, 60)]),
    buat('Sawah', [...pada(DESA, desa(50), desa(76), 1.8), ...Array.from({ length: 17 }, (_, i) => [80 + i * 4, 1.8])]),
    buat('Pasar', [[220, -3.2], [232, -3.2], [244, -3.2], [254, -3.6], [260, -6.5], [262, -13], [262, -20], [262, -27], [258, -30.7], [250, -30.7], [238, -30.7]]),
  ];
}

export interface Angka { nama: string; fps: number; buruk: number; sentakan: number; frame: number }
/** Ringkasan dari lama tiap frame (ms). */
export function hitung(nama: string, ms: number[]): Angka {
  if (!ms.length) return { nama, fps: 0, buruk: 0, sentakan: 0, frame: 0 };
  const u = [...ms].sort((a, b) => b - a), n = Math.max(1, Math.round(u.length / 100)), jumlah = (a: number[]) => a.reduce((t, v) => t + v, 0), batas = Math.max(SENTAK, KALI * u[u.length >> 1]);
  return { nama, fps: (1000 * u.length) / jumlah(u), buruk: (1000 * n) / jumlah(u.slice(0, n)), sentakan: u.filter((v) => v > batas).length, frame: u.length };
}

/** Salin teks. Cadangannya untuk halaman tanpa https dan iPhone lama. */
async function salin(teks: string, di: HTMLElement) {
  try { await navigator.clipboard.writeText(teks); return true; } catch { /* pakai cara lama */ }
  const t = el('textarea'); t.value = teks; t.readOnly = true; t.className = 'salinan'; di.append(t);
  t.focus({ preventScroll: true }); t.select(); t.setSelectionRange(0, teks.length); // iPhone hanya menurut pada setSelectionRange
  let ok = false; try { ok = document.execCommand('copy'); } catch { /* ditampilkan saja */ } t.remove(); return ok;
}

/** Dipanggil main.ts di halaman ?uji=performa, sesudah dunianya jadi. */
export function ujiPerforma(game: Game, renderer: THREE.WebGLRenderer) {
  pakaiRak('bocil.uji'); // lapis kedua: kaleng pemain tidak pernah menjadi tujuan simpanan
  const akar = el('div'), gl = renderer.getContext(), semua = rute(), tingkat = hemat.tingkat, khusus = setelan.grafis === tingkat ? setelan.khusus : {}; akar.id = 'uji'; document.body.append(akar);
  // kontrol sentuh menahan geseran dan menu salin di seluruh halaman; di panel ini keduanya dibutuhkan
  for (const n of ['touchmove', 'contextmenu', 'dblclick']) akar.addEventListener(n, (e) => e.stopPropagation());
  let tahap: 'siap' | 'jalan' | 'selesai' = 'siap', ke = 0, kini = 0, lalu = 0, masuk = 0, ukur = 0, lancar = 0, tulis = '', sebab = '', fokus = true, ukuran = '', tampak = '';
  const ms: number[][] = semua.map(() => []), catatan = new Set<string>(), kabar = el('span'), ukuranKini = () => `${gl.drawingBufferWidth}x${gl.drawingBufferHeight}`, layarKini = () => `${innerWidth}x${innerHeight}, rasio ${+devicePixelRatio.toFixed(2)}`;

  const panel = (judul: string, ...isi: (Node | string)[]) => { const h = el('section', 'panel', el('h2', '', judul), ...isi); h.setAttribute('role', 'dialog'); h.setAttribute('aria-label', judul); akar.className = 'terbuka'; akar.replaceChildren(h); h.querySelector<HTMLElement>('.pokok')?.focus(); };
  const kaki = (...b: HTMLElement[]) => el('div', 'kaki', ...b);
  panel('Uji performa', el('p', '', `Kamera berkeliling kampung selama satu menit dengan grafis ${adaKhusus(khusus) ? `Khusus dari ${NAMA_TINGKAT[tingkat][0]}` : NAMA_TINGKAT[tingkat][0]}. Jangan pindah ke aplikasi lain sampai selesai.`), el('p', '', 'Progres ceritamu tidak berubah.'), kaki(tombol('Batal', tutupUji), tombol('Mulai', mulai, 'pokok')));

  function mulai() {
    const s = newState(); Object.assign(s, { day: 8, hour: JAM, senter: true, tamat: Object.fromEntries(Object.entries(MISI).map(([id, m]) => [id, m.hari ?? 7])) }); // ceritanya sudah tamat: tidak ada adegan yang menyela
    const p = titikPada(semua[0].j, BELAKANG), { sepeda } = PLACES; ulangAcak();
    game.mulai(1, { waktu: 0, lama: 0, s, pemain: { x: p.x, z: p.z, yaw: 0 }, sepeda: { x: sepeda.x, z: sepeda.z, yaw: 0 }, naik: false, sepedaWarga: [], pinjam: -1, ruang: null, penanda: null });
    game.bisaJeda = false; game.input.aktif = false;
    const langkah = game.step.bind(game); game.step = (dt) => { const { s } = game; s.hour = JAM; s.perut = s.tenaga = 1; s.lelah = false; langkah(dt); if (tahap === 'jalan') kamera(); };
    akar.className = ''; akar.replaceChildren(el('div', 'jalan', kabar, tombol('Batal', tutupUji)));
    tahap = 'jalan'; kini = lalu = masuk = performance.now(); pergi(0); requestAnimationFrame(catat);
    if (document.hidden) akhiri('halamannya tidak terlihat');
  }
  /** Jarak Farel di jalurnya: diam selama menunggu tenang, lalu berlari menurut waktu sungguhan, jadi HP lambat pun menempuh jalur yang sama. */
  const jarak = () => BELAKANG + (ukur ? LAJU * Math.min(UKUR, Math.max(0, kini - ukur) / 1000) : 0);
  const tinggi = (r: Rute, s: number) => { const i = Math.min(r.y.length - 2, Math.max(0, Math.floor(s))); return r.y[i] + (r.y[i + 1] - r.y[i]) * Math.min(1, s - i); };
  function pergi(n: number) {
    ke = n; masuk = kini; ukur = lancar = 0; const p = game.player, r = semua[n], a = titikPada(r.j, BELAKANG); p.teleport(a.x, a.z);
    p.kendali = (dt) => {
      const s = jarak(), q = titikPada(r.j, s); p.pos.set(q.x, walkHeight(q.x, q.z), q.z); p.yaw = Math.atan2(q.ax, q.az); game.input.yaw = p.yaw + Math.PI;
      p.speed = ukur ? LAJU : 0; p.pose = ukur ? 'lari' : 'diam'; p.sync(dt);
    };
  }
  function kamera() {
    const c = game.camera, r = semua[ke], s = jarak(), a = titikPada(r.j, s - BELAKANG), b = titikPada(r.j, s);
    c.position.set(a.x, tinggi(r, s - BELAKANG) + TINGGI, a.z); c.lookAt(b.x, tinggi(r, s) + LIHAT, b.z);
  }
  /** Sekali tiap frame, dengan waktu dari browser. */
  function catat(now: number) {
    if (tahap !== 'jalan') return; requestAnimationFrame(catat);
    const d = now - lalu, t = (now - masuk) / 1000; kini = lalu = now; if (d <= 0) return;
    if (layar.sentuh && innerHeight > innerWidth) return akhiri('HP-nya diputar tegak');
    if (document.hasFocus() !== fokus) { fokus = !fokus; if (!fokus) catatan.add('jendelanya sempat tidak aktif, browser bisa memperlambatnya'); }
    if (!ukur) {
      // dua frame pertama masih membuat bahan gambar di tempat baru
      lancar = d < 250 ? lancar + 1 : 0; if ((t >= (ke ? TENANG : AWAL) && lancar >= 3) || t > TENANG_MAKS + (ke ? 0 : AWAL)) { ukur = now; ukuran ||= ukuranKini(); tampak ||= layarKini(); }
    } else {
      if (d > MACET) return akhiri('gambarnya sempat berhenti'); ms[ke].push(d); if (ukuranKini() !== ukuran) { ukuran = ukuranKini(); catatan.add('ukuran layarnya berubah di tengah tes'); }
      if (now - ukur >= UKUR * 1000) { if (ke === semua.length - 1) return akhiri(); pergi(ke + 1); }
    }
    const sisa = Math.ceil((semua.length - ke) * UKUR - (ukur ? (now - ukur) / 1000 : 0)), teks = `${ke || ukur ? semua[ke].nama : 'Bersiap'} · ${sisa} detik lagi`; if (teks !== tulis) kabar.textContent = tulis = teks;
  }
  function akhiri(salah = '') {
    if (tahap !== 'jalan') return; tahap = 'selesai'; sebab = salah || (hemat.tingkat !== tingkat ? 'tingkat grafisnya berubah' : '');
    renderer.setAnimationLoop(null); jedaDunia(true); document.documentElement.classList.add('uji-selesai'); hasil(); // gambarnya berhenti, supaya HP-nya tidak terus panas
  }

  function hasil() {
    const baris = [...semua.map((r, i) => hitung(r.nama, ms[i])), hitung('Total', ms.flat())], total = baris[semua.length]; total.sentakan = baris.slice(0, -1).reduce((n, b) => n + b.sentakan, 0);
    const info = gl.getExtension('WEBGL_debug_renderer_info'), gpu = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || 'tidak diketahui'), desimal = (v: number) => (v ? v.toFixed(1).replace('.', ',') : '-');
    const rincian: [string, string][] = [['Grafis', sebutGrafis(tingkat, khusus) + (setelan.grafis === 'otomatis' ? ' (dari Otomatis)' : '')], ['Layar', tampak || layarKini()], ['Ukuran gambar', ukuran || ukuranKini()], ['Kartu grafis', gpu]];
    const peringatan = [...(sebab ? [`Hasil tidak sah: ${sebab}. Ulangi tesnya.`] : []), ...[...catatan].map((c) => `Catatan: ${c}.`)];
    const teks = ['Uji performa Sebelum Magrib', new Date().toLocaleString('id'), ...peringatan, ...rincian.map(([a, b]) => `${a}: ${b}`), '', ...baris.map((b) => `${b.nama}: rata-rata ${desimal(b.fps)} fps, 1% terburuk ${desimal(b.buruk)} fps, ${b.sentakan} sentakan (${b.frame} frame)`), '', `Browser: ${navigator.userAgent}`].join('\n');
    const tabel = el('table', '', el('thead', '', el('tr', '', ...['Tempat', 'Rata-rata fps', 'Fps 1% terburuk', 'Sentakan'].map((t) => el('th', '', t)))), el('tbody', '', ...baris.map((b) => el('tr', '', el('th', '', b.nama), ...[desimal(b.fps), desimal(b.buruk), b.frame ? String(b.sentakan) : '-'].map((t) => el('td', '', t))))));
    const status = el('p', 'status'), isi = el('div', 'isi', ...peringatan.map((t) => el('p', 'awas', t)), tabel, el('dl', '', ...rincian.flatMap(([a, b]) => [el('dt', '', a), el('dd', '', b)]))); status.setAttribute('role', 'status');
    const menyalin = async () => {
      if (await salin(teks, akar)) { status.textContent = 'Hasilnya sudah disalin.'; return; }
      const t = el('textarea'); t.value = teks; t.readOnly = true; isi.querySelector('textarea')?.remove(); isi.append(t); t.focus(); t.setSelectionRange(0, teks.length); status.textContent = 'Browser menolak menyalin. Tekan lama tulisan di bawah tabel, lalu salin sendiri.';
    };
    panel('Hasil uji performa', isi, status, kaki(tombol('Tutup', tutupUji), tombol('Ulangi', () => location.reload()), tombol('Salin hasil', () => void menyalin(), 'pokok')));
  }

  addEventListener('visibilitychange', () => { if (document.hidden) akhiri('halamannya sempat tidak terlihat'); });
  // selama tes tidak ada tombol yang sampai ke permainan
  addEventListener('keydown', (e) => { if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); if (!e.repeat) tutupUji(); } else if (tahap === 'jalan') e.stopPropagation(); }, true);
}
