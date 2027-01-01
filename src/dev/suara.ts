import { BunyiSepeda, DAFTAR_LOOP, DAFTAR_PENDEK, Loop, adzan, mainkan, pendengar, pujian, sfx } from '../core/audio';
import { PLACES, riverX, type Permukaan } from '../world/layout';
import { PUJIAN, Suara, pujianHari } from '../game/suara';
import type { Player } from '../actors/player';

/** Halaman dengar: ?pratinjau=suara. Tiap suara bisa dibunyikan sendiri, juga mesin dan sepeda pada kecepatan berbeda. Hanya saat pengembangan. */
export function suara() {
  const kotak = document.createElement('main'); kotak.style.cssText = 'position:fixed;inset:0;overflow:auto;z-index:60;background:#f4ece6;color:#33261d;padding:24px;font:600 16px "Baloo 2",sans-serif'; document.body.append(kotak);
  const nol = { x: 0, y: 0, z: 0 }; let depan = nol;
  const judul = (t: string) => { const h = document.createElement('h2'); h.textContent = t; h.style.cssText = 'margin:20px 0 8px;font-size:20px'; kotak.append(h); const d = document.createElement('div'); d.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;align-items:center'; kotak.append(d); return d; };
  const tombol = (d: HTMLElement, t: string, fn: (b: HTMLButtonElement) => void) => { const b = document.createElement('button'); b.textContent = t; b.style.cssText = 'padding:8px 14px;border:2px solid #33261d;border-radius:10px;background:#fff;color:inherit;font:inherit;cursor:pointer'; b.onclick = () => fn(b); d.append(b); return b; };
  const nyala = (b: HTMLButtonElement, ya: boolean) => { b.style.background = ya ? '#f7c93e' : '#fff'; b.setAttribute('aria-pressed', String(ya)); };
  const geser = (d: HTMLElement, t: string, maks: number, v: number) => { const l = document.createElement('label'), i = document.createElement('input'), o = document.createElement('output'); i.type = 'range'; i.min = '0'; i.max = String(maks); i.step = '0.1'; i.value = String(v); const tulis = () => (o.textContent = ` ${i.value}`); i.oninput = tulis; tulis(); l.append(`${t} `, i, o); d.append(l); return () => Number(i.value); };
  pendengar(nol, 0);

  let d = judul('Adzan'); const ba = tombol(d, 'Putar / berhenti', () => { if (adzan.jalan) adzan.henti(1); else { pendengar(nol, 0); adzan.mulai(depan); } });
  const jauh = geser(d, 'Jarak dari musala (m)', 330, 20);
  d = judul('Pujian sebelum azan (urut hari 1 sampai 7)'); for (let n = 1; n <= PUJIAN.jumlah; n++) tombol(d, pujianHari(n), () => { if (pujian.jalan) pujian.henti(0.3); else { pendengar(nol, 0); pujian.mulai({ x: 0, y: 6.5, z: -20 }, pujianHari(n)); } });
  d = judul('Langkah (jalan, lalu lari, lalu mendarat)');
  for (const p of ['aspal', 'paving', 'beton', 'keramik', 'tanah', 'rumput', 'lumpur', 'air'] as Permukaan[]) tombol(d, p, () => { for (let i = 0; i < 4; i++) setTimeout(() => sfx.langkah(p, 2.4), i * 205); for (let i = 0; i < 6; i++) setTimeout(() => sfx.langkah(p, 6.2), 1700 + i * 185); setTimeout(() => sfx.langkah(p, 6, true), 3500); });
  d = judul('Suara pendek'); for (const n of DAFTAR_PENDEK) tombol(d, n, () => mainkan(n));
  d = judul('Suara berulang (klik untuk nyala dan mati)'); const laju = geser(d, 'Laju putar', 2, 1), loop = DAFTAR_LOOP.map((n) => ({ l: new Loop(n), ya: false }));
  loop.forEach((q) => tombol(d, q.l.nama, (b) => nyala(b, (q.ya = !q.ya))));
  d = judul('Kendaraan pada kecepatan tertentu'); const kecepatan = geser(d, 'Kecepatan (% penuh)', 100, 60), mesin = (['motor', 'angkot', 'mobil'] as const).map((n) => ({ l: new Loop(n), ya: false }));
  mesin.forEach((q) => tombol(d, q.l.nama, (b) => nyala(b, (q.ya = !q.ya))));
  d = judul('Sepeda'); const v = geser(d, 'Kecepatan (m/detik)', 12, 0), sepeda = new BunyiSepeda(), pilih = document.createElement('select'); let kayuh = true;
  pilih.append(...['aspal', 'paving', 'beton', 'tanah', 'rumput', 'lumpur', 'air'].map((n) => new Option(n))); pilih.style.font = 'inherit'; pilih.setAttribute('aria-label', 'Permukaan'); d.append(pilih); nyala(tombol(d, 'Mengayuh', (b) => nyala(b, (kayuh = !kayuh))), true);
  d = judul('Suasana menurut jam dan tempat (adzan ikut berbunyi saat jamnya terlewati)'); const latar = new Suara(), jam = geser(d, 'Jam', 24, 8), tempat = document.createElement('select'); let hidup = false;
  const letak: Record<string, [number, number]> = { rumah: [PLACES.rumah.x, PLACES.rumah.z], sawah: [100, 20], 'tepi kali': [riverX(26) - 7, 26] }; tempat.append(...Object.keys(letak).map((n) => new Option(n))); tempat.style.font = 'inherit'; tempat.setAttribute('aria-label', 'Tempat'); d.append(tempat);
  tombol(d, 'Suasana', (b) => { nyala(b, (hidup = !hidup)); if (hidup) return; latar.lupakanJam(); for (const l of Object.values(latar)) if (l instanceof Loop) l.henti(); pendengar(nol, 0); });
  setInterval(() => {
    if (hidup) { const [x, z] = letak[tempat.value]; latar.update(0.05, jam(), { pos: { x, y: 0, z }, riding: false, speed: 0 } as unknown as Player, 0); }
    depan = { x: 0, y: 6.5, z: -jauh() }; if (adzan.p && !hidup) adzan.p.positionZ.value = depan.z; nyala(ba, adzan.jalan);
    const g = kecepatan() / 100; for (const q of loop) q.l.atur(q.ya ? 0.8 : 0, laju()); for (const q of mesin) q.l.atur(q.ya ? 0.55 + 0.45 * g : 0, 0.75 + 0.5 * g);
    sepeda.update(0.05, v(), kayuh, () => pilih.value as Permukaan);
  }, 50);
}
