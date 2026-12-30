import { DESA, HALTE, PLACES, TEMPAT, diTapak, padaJalan, walkHeight, type P2 } from '../world/layout';
import { dekatDi } from '../world/jalur.ts';
import type { Ucapan } from './misi';
import { LETAK } from './tokoh';

// Cutscene sebagai data: tiap bidikan bergerak dari `dari` ke `ke` sambil melihat ke `lihat`.
export type P3 = [x: number, y: number, z: number];
export interface Bidikan {
  dari: P3; ke?: P3; lihat: P3; lihatKe?: P3;
  /** Lama gerakan kamera (detik). Kalau ada `kata`, bidikan menunggu sampai semuanya dibaca. */
  lama: number; kata?: Ucapan;
}
export interface Adegan { bidikan: Bidikan[]; /** Tempat Farel berdiri selama adegan, dan yang dilihatnya. */ farel?: { di: P2; hadap: P2 }; /** Sandal kirinya masih entah di mana. */ sandal?: boolean }

const p3 = (q: P2, y: number): P3 => [q.x, walkHeight(q.x, q.z) + y, q.z];
/** Bidikan ke wajah seseorang: dari depannya sejauh `jauh`, bergeser `samping` meter. */
const muka = (n: P2 & { yaw: number }, jauh: number, samping: number, kata: Ucapan, lama = 2.4, y = 1.12): Bidikan => {
  const f = (j: number, s: number): P2 => ({ x: n.x + Math.sin(n.yaw) * j + Math.cos(n.yaw) * s, z: n.z + Math.cos(n.yaw) * j - Math.sin(n.yaw) * s });
  return { dari: p3(f(jauh, samping), y + 0.15), ke: p3(f(jauh * 0.86, samping * 0.8), y + 0.08), lihat: p3(n, y - 0.05), lama, kata };
};
const H = PLACES.halteKampung, halte = dekatDi(DESA, HALTE.x, HALTE.z).s, seberang = padaJalan(DESA, halte - 5, -3.4);
const L = PLACES.lapangan, F: P2 = { x: L.x, z: L.z + 0.5 }, bola = LETAK.mainBola, farel = (di: P2, ke: P2) => ({ ...di, yaw: Math.atan2(ke.x - di.x, ke.z - di.z) });
const B = TEMPAT.benteng, depan = PLACES.benteng, tiang = diTapak(B, -0.98, 1.22), dekatTiang = diTapak(B, -0.75, 2.5), jauhB = diTapak(B, 3.4, 7.2);
const NABILA = farel(LETAK.benteng.Nabila, depan); // selama adegan ia menghadap Farel
export const ADEGAN: Record<string, Adegan> = {
  pembuka: {
    farel: { di: H, hadap: seberang },
    bidikan: [
      { dari: [-70, 34, 62], ke: [-46, 20, 40], lihat: [-14, 2, -6], lama: 4.5 },
      { dari: p3(seberang, 1.9), ke: p3(padaJalan(DESA, halte - 3.4, -3.1), 1.6), lihat: p3(HALTE, 1.1), lama: 2.6, kata: [['Kernet', 'Sukamaju! Sukamaju! Yang turun, yang turun!']] },
      muka(farel(H, seberang), 2.2, -1.1, [['Farel', 'Akhirnya sampai juga. Yah... baterainya habis.']], 3),
    ],
  },
  sandalTerbang: {
    farel: { di: F, hadap: bola.Rangga }, sandal: true,
    bidikan: [
      muka(farel(F, bola.Rangga), 2.1, -0.8, [['Farel', 'Aduh... sandalku!']], 2),
      muka(bola.Dafa, 1.8, 0.7, [['Dafa', 'Sandalnya terbang! Anak kota nendangnya pakai sandal!'], ['Anak-anak', 'Anak kota! Anak kota!']], 2, 0.98),
      muka({ x: (bola.Rizky.x + bola.Nabila.x) / 2, z: (bola.Rizky.z + bola.Nabila.z) / 2, yaw: bola.Rizky.yaw }, 2.3, -0.5, [['Rizky', 'Kasihan... tapi nanti kita ikut kena.'], ['Nabila', 'Udah, diam aja. Nanti kita dibales.']], 2, 1),
      // sandal Rangga beda warna: dilihat dekat dulu, baru wajahnya
      { dari: p3({ x: bola.Rangga.x + 0.75, z: bola.Rangga.z + 1.05 }, 0.42), ke: p3({ x: bola.Rangga.x + 0.55, z: bola.Rangga.z + 0.95 }, 0.36), lihat: p3(bola.Rangga, 0.06), lama: 2.6 },
      muka(bola.Rangga, 1.9, 0.6, [['Rangga', 'Yang ketawa lagi, lawan aku. Dia bareng aku.'], ['', 'Tidak ada yang tertawa lagi. Rangga memungut sandalmu dan melemparnya pelan ke kakimu.'], ['Rangga', 'Tendanganmu jelek. Tapi sandalmu jago terbang.']], 2.4, 1.2),
      muka(farel(F, bola.Rangga), 2, 0.7, [['Farel', 'Makasih, ya. Namaku Farel.']], 2),
      muka(bola.Rangga, 1.7, -0.5, [['Rangga', 'Aku Rangga. Kalau ada yang ganggu, bilang aja namaku.']], 2.4, 1.2),
    ],
  },
  benteng: {
    farel: { di: depan, hadap: LETAK.benteng.Nabila },
    bidikan: [
      { dari: p3(jauhB, 2.4), ke: p3(diTapak(B, 2.4, 6), 1.7), lihat: p3(B, 1.1), lama: 3.2 },
      muka(NABILA, 1.7, 0.75, [['Nabila', 'Kamu yang dibelain Rangga, ya? Hm.']], 2),
      { dari: p3(dekatTiang, 1.05), ke: p3(diTapak(B, -0.9, 2.05), 0.98), lihat: p3(tiang, 0.92), lama: 3, kata: [['Farel', 'Wah... ini benteng siapa yang bikin?'], ['Rizky', 'Ada huruf R-nya, lho. Kayak namaku. Kebetulan banget, ya?']] },
      muka(NABILA, 1.6, 0.6, [['Nabila', 'Ini tempat kita. Peraturannya satu: kelereng yang kalah harus ikhlas.']], 2.4),
    ],
  },
};
