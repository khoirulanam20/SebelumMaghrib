import type { GameState } from '../game/state';
import { wargaDikenal } from '../game/kenalan';
import { el } from './elemen';
import { garisHonor } from './garisHonor';

/** Halaman Warga di Buku Tulis: orang yang sudah dikenal Farel, rumahnya, dan keluarganya. */
export function halamanWarga(s: GameState): HTMLElement[] | null {
  const semua = wargaDikenal(s); if (!semua.length) return null;
  return [garisHonor(s), ...semua.map((w) => {
    const keluarga = w.keluarga.map((q) => `${q.hubungan}: ${q.nama}`).join(' · ');
    return el('article', '', el('h3', '', w.nama), el('small', '', w.rumah), el('p', 'tangan', w.catatan), ...(keluarga ? [el('p', 'bisik', keluarga)] : []));
  })];
}
