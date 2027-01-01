/** Suasana warna menurut jam. Tanpa Three.js. 1 berarti tidak mengubah apa pun. */
export interface Warna { gelap: [number, number, number]; terang: [number, number, number]; kontras: number; saturasi: number; vignet: number; /** Seberapa kuat tone mapping film (ACES). Senja dan malam lebih sedikit, supaya jingganya tidak menjadi merah dan langitnya tidak biru pekat. */ film: number }

const NETRAL: Warna = { gelap: [1, 1, 1], terang: [1, 1, 1], kontras: 1, saturasi: 1, vignet: 0, film: 0 };
const MALAM: Warna = { gelap: [0.84, 0.93, 1.14], terang: [1.04, 1, 0.94], kontras: 1.06, saturasi: 0.88, vignet: 0.3, film: 0.3 };
const PAGI: Warna = { gelap: [0.92, 0.99, 1.1], terang: [1.05, 1.01, 0.97], kontras: 0.97, saturasi: 1.02, vignet: 0.12, film: 0.9 };
const FAJAR: Warna = { gelap: [0.95, 0.94, 1.13], terang: [1.08, 1, 0.9], kontras: 1.04, saturasi: 1.06, vignet: 0.2, film: 0.5 };
const SIANG: Warna = { gelap: [0.97, 1, 1.04], terang: [1.01, 1, 0.985], kontras: 1.04, saturasi: 1.07, vignet: 0.1, film: .85 };
const SORE: Warna = { gelap: [0.95, 0.97, 1.08], terang: [1.06, 1, 0.92], kontras: 1.04, saturasi: 1.06, vignet: 0.16, film: 0.65 };
const SENJA: Warna = { gelap: [0.96, 0.91, 1.14], terang: [1.07, 0.99, 0.91], kontras: 1.06, saturasi: 1.06, vignet: 0.22, film: 0.4 };
const JAM: [number, Warna][] = [[0, MALAM], [4.7, MALAM], [5.6, FAJAR], [6.4, FAJAR], [7.6, PAGI], [9, SIANG], [15, SIANG], [16.7, SORE], [17.5, SENJA], [18.2, SENJA], [19, MALAM], [24, MALAM]];

const campur = (a: number, b: number, t: number) => a + (b - a) * t;
const campur3 = (a: number[], b: number[], t: number) => a.map((v, i) => campur(v, b[i], t)) as [number, number, number];

export function warnaJam(jam: number): Warna {
  let i = 0; while (i < JAM.length - 2 && JAM[i + 1][0] <= jam) i++;
  const [h0, a] = JAM[i], [h1, b] = JAM[i + 1], t = Math.max(0, Math.min(1, (jam - h0) / (h1 - h0)));
  return { gelap: campur3(a.gelap, b.gelap, t), terang: campur3(a.terang, b.terang, t), kontras: campur(a.kontras, b.kontras, t), saturasi: campur(a.saturasi, b.saturasi, t), vignet: campur(a.vignet, b.vignet, t), film: campur(a.film, b.film, t) };
}
export const warnaNetral = () => NETRAL;
