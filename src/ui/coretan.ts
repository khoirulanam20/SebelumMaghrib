/** Coretan pulpen untuk Buku Tulis. Satu garis per bagian, digambar dalam kotak 64 x 64. */
const GAMBAR: Record<string, string[]> = {
  garam: ['M20 22 Q18 40 21 56 L45 55 Q47 38 44 21 Z', 'M20 22 Q32 28 44 21', 'M23 20 L27 9 L38 10 L42 20', 'M26 38 L40 37 M27 44 L38 44', 'M12 57 l1 0 M9 52 l1 0 M52 56 l1 0'],
  bola: ['M32 9 Q55 10 55 32 Q54 55 32 55 Q9 54 9 32 Q10 9 32 9', 'M32 23 L41 30 L37 41 L27 41 L23 30 Z', 'M32 23 L32 10 M41 30 L54 27 M37 41 L44 52 M27 41 L20 52 M23 30 L10 27'],
  wajan: ['M10 32 Q12 50 30 51 Q47 50 49 32 Z', 'M49 34 L61 27', 'M20 25 Q16 20 20 15 M30 25 Q26 19 31 13 M40 25 Q37 20 41 15', 'M18 58 L42 56 M20 55 L40 60'],
  mobil: ['M6 42 L9 32 L24 29 L32 21 L45 22 L50 31 L58 34 L58 43 Z', 'M28 29 L34 24 L42 25 L45 31 Z', 'M17 38 Q24 39 23 45 Q21 51 15 49 Q10 46 12 41 Q14 38 17 38 M47 38 Q54 39 53 45 Q51 51 45 49 Q40 46 42 41 Q44 38 47 38', 'M2 28 L8 28 M1 35 L5 35'],
  surat: ['M8 18 L56 16 L57 48 L9 50 Z', 'M8 18 L33 36 L56 16', 'M9 50 L26 32 M57 48 L40 31'],
};
export function coretan(nama: string) {
  const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 64 64'); s.setAttribute('class', 'coretan'); s.setAttribute('aria-hidden', 'true');
  for (const d of GAMBAR[nama] ?? []) { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); s.append(p); }
  return s;
}
