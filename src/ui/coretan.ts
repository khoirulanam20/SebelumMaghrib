/** Coretan pulpen untuk Buku Tulis. Satu garis per bagian, digambar dalam kotak 64 x 64. */
const GAMBAR: Record<string, string[]> = {
  garam: ['M20 22 Q18 40 21 56 L45 55 Q47 38 44 21 Z', 'M20 22 Q32 28 44 21', 'M23 20 L27 9 L38 10 L42 20', 'M26 38 L40 37 M27 44 L38 44', 'M12 57 l1 0 M9 52 l1 0 M52 56 l1 0'],
  bola: ['M32 9 Q55 10 55 32 Q54 55 32 55 Q9 54 9 32 Q10 9 32 9', 'M32 23 L41 30 L37 41 L27 41 L23 30 Z', 'M32 23 L32 10 M41 30 L54 27 M37 41 L44 52 M27 41 L20 52 M23 30 L10 27'],
  wajan: ['M10 32 Q12 50 30 51 Q47 50 49 32 Z', 'M49 34 L61 27', 'M20 25 Q16 20 20 15 M30 25 Q26 19 31 13 M40 25 Q37 20 41 15', 'M18 58 L42 56 M20 55 L40 60'],
  mobil: ['M6 42 L9 32 L24 29 L32 21 L45 22 L50 31 L58 34 L58 43 Z', 'M28 29 L34 24 L42 25 L45 31 Z', 'M17 38 Q24 39 23 45 Q21 51 15 49 Q10 46 12 41 Q14 38 17 38 M47 38 Q54 39 53 45 Q51 51 45 49 Q40 46 42 41 Q44 38 47 38', 'M2 28 L8 28 M1 35 L5 35'],
  sapu: ['M44 8 L33 30', 'M30 28 L38 32 L36 56 L14 48 Z', 'M31 32 L20 49 M34 33 L27 52 M36 33 L33 55', 'M8 57 l2 0 M44 56 l2 0 M50 50 l2 0'],
  kelereng: ['M8 40 Q10 24 32 22 Q55 24 56 40 Q53 56 32 57 Q10 56 8 40', 'M24 34 Q31 34 31 41 Q30 47 24 47 Q17 46 17 40 Q18 34 24 34', 'M42 38 Q47 38 47 43 Q46 48 41 48 Q36 47 37 42 Q38 38 42 38', 'M21 38 Q24 40 22 44', 'M34 6 Q40 6 40 12 Q39 17 34 17 Q28 16 28 11 Q29 6 34 6', 'M34 19 L33 28'],
  permen: ['M22 25 Q32 17 43 25 Q50 34 42 43 Q32 50 22 42 Q15 34 22 25', 'M20 28 L6 20 L9 33 L5 45 L20 40', 'M45 28 L58 20 L56 33 L60 45 L44 40', 'M26 27 Q35 33 28 44 M36 23 Q44 32 38 45'],
  rumah: ['M10 30 L32 11 L55 31', 'M15 27 L16 54 L50 54 L49 27', 'M27 54 L27 38 L38 38 L38 54', 'M20 33 L25 33 L25 39 L20 39 Z', 'M42 20 L42 12 L47 12 L47 24', 'M6 57 L12 55 M53 56 l5 1'],
  malam: ['M36 10 Q17 14 18 33 Q20 53 42 52 Q50 51 54 44 Q38 45 33 32 Q30 19 36 10', 'M48 14 L50 20 L56 21 L51 25 L52 31 L47 27 L42 30 L44 24 L40 20 L46 20 Z', 'M10 16 l4 0 M12 14 l0 4 M8 46 l4 0 M10 44 l0 4'],
  pensil: ['M14 50 L18 38 L45 11 L53 19 L26 46 Z', 'M18 38 L26 46 M40 16 L48 24', 'M14 50 l3 -3', 'M12 57 Q22 53 31 57 Q41 60 52 55'],
  simbah: ['M8 33 Q16 17 33 19 Q46 21 51 32 Q44 46 30 46 Q15 46 8 33', 'M50 32 L59 21 Q57 33 60 44 L50 34', 'M25 20 Q31 10 41 22', 'M15 30 l1 1', 'M22 25 Q26 33 21 42', 'M8 35 Q5 38 6 42 M10 37 Q8 41 10 44', 'M29 27 q3 3 0 6 M36 27 q3 3 0 6 M32 35 q3 3 0 6 M40 33 q3 3 0 5', 'M10 55 Q18 51 26 55 Q34 59 42 55 Q49 51 56 55'],
  bel: ['M14 42 Q13 19 32 17 Q51 19 50 42 Z', 'M10 43 L54 42 L53 48 L12 49 Z', 'M29 17 Q29 11 33 11 Q37 12 35 17', 'M50 46 L59 40 M59 40 q3 -2 2 -4', 'M22 37 Q22 27 30 24', 'M8 22 L4 18 M12 15 L9 10 M53 17 L57 12'],
  surat: ['M8 18 L56 16 L57 48 L9 50 Z', 'M8 18 L33 36 L56 16', 'M9 50 L26 32 M57 48 L40 31'],
};
/** Garis-garis satu coretan, untuk digambar di canvas. */
export const garisCoretan = (nama: string) => GAMBAR[nama] ?? [];
export function coretan(nama: string) {
  const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 64 64'); s.setAttribute('class', 'coretan'); s.setAttribute('aria-hidden', 'true');
  for (const d of garisCoretan(nama)) { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); s.append(p); }
  return s;
}
