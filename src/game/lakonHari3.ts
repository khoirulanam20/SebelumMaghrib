import { PLACES, TEMPAT, diTapak, walkHeight, type P2, DERMAGA } from '../world/layout';
import type { Babak, Lakon, P3 } from './sutradara';
import { LETAK } from './tokoh';

// Hari 3: Rizky di kali, pulang mancing, benteng, dan obrolan sore.

// ---------- kali ----------
// a ke arah kali (timur), b ke kiri orang yang menghadap kali (utara). Titik nolnya Rizky, dan tingginya dari tanah tempat ia berdiri.
const R = LETAK.dermaga, A = PLACES.mancing, YR = walkHeight(R.x, R.z), dr = (a: number, b: number): P2 => ({ x: R.x + a, z: R.z - b }), r3 = (a: number, y: number, b: number): P3 => [R.x + a, YR + y, R.z - b];
/** Rizky duduk di tepi dermaga, Farel berdiri di sebelah kirinya. */
const S = LETAK.mancing, F: P2 = { x: S.x - 0.3, z: S.z - 1.2 }, s3 = (a: number, y: number, b: number): P3 => [S.x + a, DERMAGA.h + y, S.z - b], PELAMPUNG = s3(2.7, -0.8, -0.35), KALI = { x: F.x + 5, z: F.z }, KAKI_FAREL: P3 = [F.x + 0.05, DERMAGA.h + 0.1, F.z];
/** Bidikan awal mancing, supaya permainannya mulai tanpa berganti gambar. */

// ---------- benteng ----------
const B = TEMPAT.benteng, db = (u: number, v: number) => diTapak(B, u, v), b3 = (u: number, y: number, v: number): P3 => { const p = db(u, v); return [p.x, walkHeight(p.x, p.z) + y, p.z]; };
const TENGAH = PLACES.kelereng, HURUF = b3(-0.98, 0.9, 1.24), NAB = LETAK.susunKelereng, RIZ = LETAK.benteng.Rizky, FAR = db(-0.4, 3.1), TIANG = db(-0.72, 1.86), /** Di luar dinding belakang benteng, menghadap papannya. */ PAPAN = { ...db(-0.9, -2.35), yaw: TEMPAT.benteng.rot };
/** Jarinya mengikuti goresan huruf R: naik di tiangnya, melengkung, lalu turun di kakinya. */
const GORES: [number, number][] = [[-0.12, -0.16], [-0.12, 0.16], [0.06, 0.13], [0.07, 0.03], [-0.1, 0], [0.1, -0.16]];
const raba = (t: number): P3 => { const k = Math.max(0, Math.min(GORES.length - 1.001, (t - 0.6) * 1.5)), i = Math.floor(k), u = k - i; return b3(-0.98 + GORES[i][0] + (GORES[i + 1][0] - GORES[i][0]) * u, 0.89 + GORES[i][1] + (GORES[i + 1][1] - GORES[i][1]) * u, 1.27); };
/** Tempat duduk sore hari: Rizky tepat di bawah huruf R. */
export const DUDUK_SORE = { Rizky: db(-0.98, 1.66), Farel: db(-0.36, 1.66), jam: 16.6 };
const DEPAN = db(-0.6, 6);

/** Sesudah kelerengnya habis. Yang dikatakan mereka mengikuti hasilnya, lalu harinya berlanjut ke sore. */
function sore(menang: boolean): Lakon {
  const rz = db(-1.1, 3.7), nb = db(1.75, 3.7), farel = db(0.45, 6.15);
  const hasil: Babak[] = menang ? [
    { siapa: 'Rizky', teks: 'Wah, Farel jago! Padahal baru pertama main di sini.', jeda: 0.1, kamera: { dari: b3(0.35, 1.05, 5.3), ke: b3(0.2, 1.03, 5.05), lihat: 'Rizky', naik: -0.12, fov: 40, lama: 3.6 }, isyarat: [{ siapa: 'Rizky', klip: 'sorak', mood: 'senang' }, { siapa: 'Farel', mood: 'senang' }] },
    { siapa: 'Nabila', teks: 'Hm. Boleh juga. Besok aku balas.', jeda: 0.5, kamera: { dari: b3(0.5, 1.02, 5.2), ke: b3(0.65, 1.0, 5.0), lihat: 'Nabila', naik: -0.1, fov: 38, fovKe: 35, lama: 3.4 }, isyarat: [{ siapa: 'Nabila', klip: 'lipatTangan', lihat: 'Farel' }, { t: 1.6, siapa: 'Nabila', mood: 'senang' }] },
  ] : [
    { lama: 2.1, kamera: { dari: b3(0.05, 1.0, 4.3), ke: b3(0.1, 0.98, 4.45), lihat: 'Farel', naik: -0.08, fov: 40, lama: 2.4 }, isyarat: [{ siapa: 'Farel', mood: 'malu', klip: 'garuk' }, { t: 1.1, siapa: 'Farel', klip: 'angkatBahu', mood: 'senang' }] },
    { siapa: 'Nabila', teks: 'Nggak nangis. Lulus.', jeda: 0.7, kamera: { dari: b3(0.5, 1.02, 5.2), ke: b3(0.65, 1.0, 5.0), lihat: 'Nabila', naik: -0.1, fov: 38, fovKe: 35, lama: 3 }, isyarat: [{ siapa: 'Nabila', klip: 'lipatTangan', lihat: 'Farel' }, { t: 1.2, siapa: 'Nabila', mood: 'senang' }, { siapa: 'Rizky', klip: 'tertawa', mood: 'senang' }] },
  ];
  return {
    farel: { di: farel, hadap: TENGAH }, pemeran: { Rizky: { ...rz, yaw: Math.atan2(farel.x - rz.x, farel.z - rz.z) }, Nabila: { ...nb, yaw: Math.atan2(farel.x - nb.x, farel.z - nb.z) } }, awal: [{ siapa: ['Rizky', 'Nabila'], lihat: 'Farel' }, { siapa: 'Farel', lihat: 'Rizky' }],
    babak: [...hasil,
      // layarnya gelap sebentar, lalu hari sudah sore: keduanya duduk bersandar di papan benteng, dan Nabila memunguti kelerengnya
      { lama: 1.7, gelap: true, acara: [[0.55, 'sore']],
        isyarat: [{ t: 0.6, siapa: ['Rizky', 'Farel'], klip: 'dudukTanah', hadap: DEPAN, mood: 'biasa' }, { t: 0.61, siapa: 'Rizky', lihat: b3(-1.2, 0.15, 3.1) }, { t: 0.61, siapa: 'Farel', lihat: b3(0.8, 0.8, 6) }, { t: 0.6, siapa: 'Nabila', klip: 'pungut', hadap: TENGAH, lihat: b3(0.4, 0.1, 4.6), mood: 'biasa' }] },
      { lama: 3.1, kamera: { dari: b3(3.6, 1.0, 7.4), ke: b3(2.9, 0.9, 6.7), lihat: b3(-0.6, 1.25, 1.2), fov: 44, lama: 3.3 } },
      { siapa: 'Rizky', teks: 'Kemarin aku mau belain. Tapi mulutku nggak mau kebuka.', jeda: 0.7, kamera: { dari: b3(-1.75, 0.75, 3.35), ke: b3(-1.55, 0.72, 3.1), lihat: b3(-0.82, 0.6, 1.66), fov: 40, fovKe: 37, lama: 5 }, isyarat: [{ siapa: 'Rizky', klip: 'dudukTunduk', mood: 'malu' }, { t: 1.4, siapa: 'Farel', lihat: 'Rizky' }] },
      { siapa: 'Farel', teks: 'Nggak apa-apa, Riz. Aku juga pasti takut.', jeda: 0.2, kamera: { dari: b3(0.55, 0.75, 3.1), ke: b3(0.42, 0.73, 2.95), lihat: b3(-0.5, 0.62, 1.66), fov: 38, lama: 4 }, isyarat: [{ t: 0.6, siapa: 'Farel', mood: 'senang' }, { t: 1.6, siapa: 'Farel', lihat: b3(0.2, 0.6, 5) }] },
      { lama: 3.4, kamera: { dari: b3(-0.62, 0.85, 3.7), ke: b3(-0.62, 1.1, 4.7), lihat: b3(-0.67, 0.62, 1.6), fov: 38, lama: 3.6 }, isyarat: [{ t: 0.2, siapa: 'Farel', klip: 'senggol', mood: 'senang' }, { t: 0.62, siapa: 'Rizky', klip: 'tersenggol', lihat: 'Farel' }, { t: 1.2, siapa: 'Rizky', mood: 'senang' }] },
    ],
  };
}

/** Batu di tangan kanannya dipakai memukul paku. */
const palu = (t: number): P3 => b3(-0.72, 1.12 + Math.max(0, Math.sin(t * 9)) * 0.05, -1.9 - Math.max(0, Math.sin(t * 9)) * 0.16);
export const HARI3: Record<string, Lakon> = {
  rizkyDiKali: {
    farel: { di: F, hadap: KALI }, potong: true, pemeran: { Rizky: S }, awal: [{ siapa: 'Rizky', lihat: PELAMPUNG }, { siapa: 'Farel', lihat: 'Rizky' }],
    babak: [
      // pura-pura sibuk, padahal melirik
      { lama: 3.1, kamera: { dari: s3(2.3, 0.95, 2.5), ke: s3(2.1, 0.88, 2.2), lihat: s3(-0.1, 0.5, 0.55), fov: 44, lama: 3.4 }, isyarat: [{ t: 1.2, siapa: 'Rizky', lihat: 'Farel' }, { t: 2.0, siapa: 'Rizky', lihat: PELAMPUNG }] },
      { lama: 1.5, kamera: { dari: s3(1.0, 0.38, 1.0), ke: s3(0.92, 0.34, 1.0), lihat: KAKI_FAREL, fov: 36, lama: 1.8 }, isyarat: [{ siapa: 'Rizky', lihat: KAKI_FAREL }, { t: 0.7, siapa: 'Farel', klip: 'pakaiSandal', lihat: KAKI_FAREL }] },
      { siapa: 'Rizky', teks: 'Kamu yang sandalnya terbang, kan? Aku Rizky.', jeda: 0.1, kamera: { dari: s3(1.35, 0.72, 0.95), ke: s3(1.25, 0.7, 0.85), lihat: 'Rizky', naik: -0.1, fov: 40, lama: 4 }, isyarat: [{ siapa: 'Rizky', mood: 'malu' }, { t: 0.7, siapa: 'Rizky', lihat: 'Farel' }, { t: 1.9, siapa: 'Rizky', mood: 'senang' }] },
      { lama: 1.7, kamera: { dari: s3(1.05, 0.95, 0.65), ke: s3(0.98, 0.94, 0.75), lihat: 'Farel', naik: -0.07, fov: 40, lama: 2 }, isyarat: [{ siapa: 'Farel', mood: 'malu', klip: 'garuk', lihat: 'Rizky' }, { t: 0.9, siapa: 'Farel', mood: 'senang' }] },
      { siapa: 'Rizky', teks: 'Kalau umpannya goyang, jangan langsung ditarik. Tunggu dulu.', jeda: 0.3, kamera: { dari: s3(2.4, 1.05, 2.2), ke: s3(2.2, 1.0, 1.95), lihat: s3(-0.1, 0.5, 0.6), fov: 42, lama: 5 }, isyarat: [{ siapa: 'Rizky', lihat: PELAMPUNG }, { siapa: 'Farel', klip: null, lihat: PELAMPUNG }, { t: 2.4, siapa: 'Rizky', lihat: 'Farel' }, { t: 2.8, siapa: 'Farel', lihat: 'Rizky' }] },
    ],
  },
  dapatIkan: {
    farel: { di: A, hadap: { x: A.x + 2, z: A.z + 1.2 } }, pemeran: { Rizky: R }, tinggal: ['Rizky'], awal: [{ siapa: 'Farel', lihat: 'Rizky', mood: 'senang' }, { siapa: 'Rizky', lihat: 'Farel', mood: 'senang' }],
    babak: [
      // dua ikan di plastiknya, yang besar tadi lepas
      { lama: 3, kamera: { dari: r3(1.45, 1.1, 1.2), ke: r3(1.3, 1.06, 1.25), lihat: [A.x + 0.1, YR + 0.72, A.z], fov: 46, lama: 3.2 }, isyarat: [{ siapa: 'Farel', klip: 'amati', lihat: null }, { t: 0.45, siapa: 'Farel', bawaKiri: 'kantongIkan', bunyi: 'tabur' }, { t: 0.7, siapa: 'Farel', klip: 'pamerKantong' }] },
      { lama: 2.2, kamera: { dari: r3(2.2, 0.9, 0.9), ke: r3(2.05, 0.9, 0.75), lihat: r3(0, 0.85, 0.15), fov: 42, lama: 2.4 }, isyarat: [{ siapa: 'Rizky', lihat: r3(6, -0.6, 0.5), mood: 'biasa' }, { t: 1.1, siapa: 'Rizky', lihat: 'Farel', mood: 'senang' }] },
      { siapa: 'Rizky', teks: 'Ayo ikut. Ada yang harus kamu lihat.', jeda: 0, kamera: { dari: r3(-1.55, 1.4, 2.5), ke: r3(-1.7, 1.45, 2.6), lihat: r3(-0.45, 0.8, 0.5), fov: 54, lama: 3.4 }, isyarat: [{ siapa: 'Farel', lihat: 'Rizky', hadap: R }, { siapa: 'Rizky', hadap: A, lihat: 'Farel', klip: 'lambai' }, { t: 1.2, siapa: 'Rizky', klip: null }, { t: 1.5, siapa: 'Rizky', ke: dr(-1.7, 0.3), laju: 1.6 }, { t: 1.9, siapa: 'Farel', hadap: dr(-3, 0.6), bawaKiri: null }] },
    ],
  },
  benteng: {
    farel: { di: FAR, hadap: NAB }, potong: true, pemeran: { Rizky: RIZ, Nabila: NAB, Rangga: PAPAN }, tinggal: ['Rizky', 'Nabila'], awal: [{ siapa: 'Rangga', raih: palu, raihKiri: () => b3(-1.12, 1.12, -1.86), lihat: b3(-0.95, 1.15, -1.9) }, { siapa: 'Nabila', klip: 'pungut', lihat: b3(0.75, 0.05, 4.4) }, { siapa: ['Farel', 'Rizky'], lihat: b3(0, 1.6, 1) }, { siapa: 'Rizky', mood: 'senang' }],
    babak: [
      // di belakang benteng Rangga membetulkan papan, lalu pergi begitu mendengar suara mereka
      { lama: 3.6, kamera: { dari: b3(-3.1, 1.3, -3.7), ke: b3(-2.9, 1.28, -3.6), lihat: b3(-0.6, 0.95, -2.2), lihatKe: b3(0.4, 0.9, -3.9), fov: 44, lama: 3.8 }, isyarat: [{ t: 1.3, siapa: 'Rangga', raih: null, raihKiri: null, lihat: b3(1.5, 1, 4) }, { t: 1.9, siapa: 'Rangga', ke: db(3.2, -6.5), laju: 2.6, lihat: null }] },
      { lama: 3.3, kamera: { dari: b3(3.7, 2.2, 7.4), ke: b3(2.7, 1.55, 6.6), lihat: b3(-0.1, 0.95, 1.7), fov: 46, lama: 3.4 }, isyarat: [{ t: 2.1, siapa: 'Nabila', lihat: 'Farel' }] },
      { siapa: 'Nabila', teks: 'Kamu yang dibelain Rangga, ya? Hm.', jeda: 0.3, kamera: { dari: b3(-0.35, 0.95, 4.15), ke: b3(-0.2, 0.98, 4.05), lihat: 'Nabila', naik: -0.1, fov: 40, lama: 3.6 }, isyarat: [{ siapa: 'Nabila', klip: null, hadap: FAR, lihat: 'Farel' }, { t: 0.7, siapa: 'Nabila', klip: 'lipatTangan', mood: 'kesal' }, { siapa: 'Farel', lihat: 'Nabila', mood: 'malu' }] },
      { siapa: 'Farel', teks: 'Wah... ini benteng siapa yang bikin?', lama: 4.4, jeda: 0.3, kamera: { dari: b3(0.75, 1.15, 2.75), ke: b3(0.45, 1.08, 2.5), lihat: b3(-0.85, 0.85, 1.5), fov: 44, lama: 4.4 }, isyarat: [{ siapa: 'Farel', ke: TIANG, laju: 1.3, lihat: b3(-0.5, 1.7, 1.1), mood: 'senang' }, { t: 1.1, siapa: 'Farel', hadap: db(-0.98, 1.2), lihat: HURUF }, { t: 1.4, siapa: 'Farel', raih: raba }, { siapa: 'Rizky', ke: db(-1.75, 2.05), laju: 1.2, lihat: 'Farel' }] },
      { siapa: 'Rizky', teks: 'Ada huruf R-nya, lho. Kayak namaku. Kebetulan banget, ya?', jeda: 0.2, kamera: { dari: b3(-0.35, 1.05, 2.75), ke: b3(-0.45, 1.02, 2.65), lihat: 'Rizky', naik: -0.12, fov: 42, lama: 4.6 }, isyarat: [{ siapa: 'Rizky', hadap: TIANG, klip: 'tunjuk', lihat: HURUF, mood: 'senang' }, { t: 1.6, siapa: 'Rizky', klip: 'tunjukDada', lihat: 'Farel' }, { t: 1.2, siapa: 'Farel', lihat: 'Rizky' }] },
      { siapa: 'Rizky', teks: 'Papannya udah bener lagi. Siapa yang benerin, ya?', jeda: 0.2, kamera: { dari: b3(0.75, 1.15, 2.95), ke: b3(0.6, 1.12, 2.85), lihat: b3(-1.5, 0.95, 1.6), fov: 46, lama: 4 }, isyarat: [{ siapa: 'Rizky', klip: 'garuk', lihat: b3(-1.5, 1.2, 0.6) }, { t: 0.4, siapa: 'Farel', lihat: b3(-1.3, 1.2, 0.6) }, { t: 2, siapa: 'Rizky', klip: null, lihat: 'Nabila' }] },
      // Nabila menatap huruf itu sedikit terlalu lama
      { lama: 2.6, kamera: { dari: b3(0.05, 1.0, 2.9), ke: b3(0.2, 0.99, 2.98), lihat: 'Nabila', naik: -0.06, fov: 36, fovKe: 31, lama: 2.8 }, isyarat: [{ siapa: 'Nabila', klip: null, lihat: HURUF, mood: 'biasa' }, { t: 0.9, siapa: 'Nabila', mood: 'sedih' }, { t: 2.0, siapa: 'Nabila', lihat: b3(0.6, 0.1, 4.6), mood: 'biasa' }] },
      { siapa: 'Nabila', teks: 'Ini tempat kita. Peraturannya satu: kelereng yang kalah harus ikhlas.', jeda: 0.2, kamera: { dari: b3(-1.7, 1.3, 5.4), ke: b3(-1.45, 1.25, 5.3), lihat: b3(0.75, 0.75, 3.7), fov: 44, lama: 5.4 }, isyarat: [{ siapa: 'Nabila', klip: 'telunjuk', lihat: 'Farel' }, { siapa: 'Farel', raih: null, lihat: 'Nabila', hadap: NAB }, { t: 1, siapa: 'Farel', ke: db(-0.65, 3.35), laju: 1.5 }, { t: 1.5, siapa: 'Rizky', ke: db(-1.35, 3.95), laju: 1.4, lihat: 'Nabila' }, { t: 2.8, siapa: 'Nabila', klip: 'tunjuk', hadap: TENGAH, lihat: b3(0.4, 0.05, 4.6), mood: 'senang' }, { t: 2.9, siapa: ['Farel', 'Rizky'], hadap: TENGAH, lihat: b3(0.4, 0.05, 4.6) }] },
    ],
  },
  soreMenang: sore(true), soreKalah: sore(false),
};
