import * as THREE from 'three';
import { rng, type Warna } from './builder';
import { HOUSES } from './layout';

/** Cat tembok, dikalikan dengan tekstur tembok aslinya: polos, kuning gading, hijau toska, biru muda, merah jambu, jingga pudar, abu, hijau daun. */
const CAT = [0xffffff, 0xffe9b0, 0xc2ead8, 0xc6dcf6, 0xf8cfcb, 0xffd2a4, 0xd9d8d2, 0xd8ebb4];
/** Umur genteng: baru, sedang, tua. */
const GENTENG = [0xffffff, 0xe9dcd4, 0xcdc3bb];
const TETANGGA = 28;

// Dihitung sekali dari urutan rumah, jadi hasilnya selalu sama di semua komputer.
const pilih: { cat: number; genteng: number }[] = [];
HOUSES.forEach((h, i) => {
  const r = rng(i * 97 + 11), dekat = HOUSES.slice(0, i).map((q, k) => ({ q, k })).filter(({ q }) => Math.hypot(q.x - h.x, q.z - h.z) < TETANGGA);
  const bebas = CAT.map((_, c) => c).filter((c) => !dekat.some(({ k }) => pilih[k].cat === c));
  pilih.push(i ? { cat: bebas.length ? bebas[Math.floor(r() * bebas.length)] : Math.floor(r() * CAT.length), genteng: Math.floor(r() * GENTENG.length) } : { cat: 0, genteng: 0 });
});

/** Warna untuk rumah ke-`i` di HOUSES. Rumah Budi (0) memakai warna aslinya, dan rumah yang berdekatan tidak pernah sewarna. */
export function catRumah(i: number): Warna | undefined {
  if (!i) return undefined;
  const cat = new THREE.Color(CAT[pilih[i].cat]);
  return { tembok: cat, tembok_biru: cat, tembok_merah: cat, tembok_bata: cat, genteng: new THREE.Color(GENTENG[pilih[i].genteng]) };
}
