import { kataHonor, letakHonor } from '../game/honor';
import type { GameState } from '../game/state';
import { el } from './elemen';

/** Garis honor yang digambar dengan pulpen di halaman warga, dan kalimat Farel tentang pandangan orang kepadanya. */
export function garisHonor(s: GameState): HTMLElement {
  const NS = 'http://www.w3.org/2000/svg', g = document.createElementNS(NS, 'svg'), x = (10 + letakHonor(s.timbangan) * 2.8).toFixed(1); g.setAttribute('viewBox', '0 0 300 32'); g.setAttribute('class', 'garis-honor'); g.setAttribute('aria-hidden', 'true');
  for (const [d, kelas] of [['M10 17 Q62 14 118 17 T206 16 T290 17', ''], ['M10 11 L11 23 M150 12 L149 21 M290 11 L289 23', ''], [`M${x} 7 l6 9 l-6 10 l-6 -9 z`, 'penanda-honor']]) { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); if (kelas) p.setAttribute('class', kelas); g.append(p); }
  const a = el('article', '', el('h3', '', 'Kata orang tentang aku')); a.append(g, el('p', 'tangan', kataHonor(s))); return a;
}
