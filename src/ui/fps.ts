import { ikuti } from '../core/setelan';

const JEDA = 500;

/** Penghitung FPS. Panggil hasilnya sekali tiap frame dengan waktu dari browser (ms). */
export function penghitungFps() {
  const e = document.createElement('div'); e.id = 'fps'; e.setAttribute('aria-hidden', 'true'); document.body.append(e);
  let mulai = 0, lalu = 0, n = 0;
  ikuti((s) => { e.hidden = !s.fps; });
  return (now: number) => {
    // tab baru dibuka lagi: hitung dari awal supaya jeda panjang tidak terbaca sebagai FPS rendah
    if (now - lalu > 1000) { mulai = now; n = 0; } else n++;
    lalu = now;
    if (now - mulai < JEDA) return;
    e.textContent = `${Math.round((n * 1000) / (now - mulai))} FPS`; mulai = now; n = 0;
  };
}
