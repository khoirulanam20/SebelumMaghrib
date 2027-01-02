import './selingan.css';
import type { GameState } from '../game/state';
import { EMAS, TAZOS, punyaBuku, banyakDobel, jenisTazos, punyaTazos } from '../game/tazosAturan';
import { el } from './elemen';
import { gambarTazos } from './gambarTazos';

/** Halaman keping gambar di Buku Tulis, ada sesudah Farel punya buku koleksinya: yang sudah punya ditempel, yang belum tinggal bekas lingkarannya. */
export function halamanTazos(s: GameState): HTMLElement[] | null {
  if (!punyaBuku(s)) return null; const n = jenisTazos(s), d = banyakDobel(s);
  const keping = (id: string, nama: string, nomor: string) => { const b = punyaTazos(s, id); return el('figure', b ? '' : 'belum', b ? gambarTazos(id) : el('i', '', '?'), ...(b > 1 ? [el('b', '', `x${b}`)] : []), el('figcaption', '', b ? nama : nomor)); };
  const deret = Array.from({ length: 5 }, (_, i) => el('article', 'deret-tazos', ...TAZOS.slice(i * 4, i * 4 + 4).map((q, j) => keping(q.id, q.nama, `No. ${i * 4 + j + 1}`))));
  return [el('article', '', el('h3', '', `${n} dari ${TAZOS.length} gambar`), el('p', 'tangan', n === TAZOS.length ? 'Lengkap! Nggak ada yang percaya sebelum lihat sendiri.' : d ? `Dobelnya ${d}. Tukar atau adu sama Rizky, Nabila, Dafa.` : 'Kurang banyak. Kriuknya enak juga, sih.')), ...deret, ...(punyaTazos(s, EMAS.id) ? [el('article', 'deret-tazos', keping(EMAS.id, EMAS.nama, ''))] : [])];
}
