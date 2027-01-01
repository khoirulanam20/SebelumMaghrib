import { TEMPAT, diTapak } from './layout';

// Letak di sekitar gudang Mbah. Sumbu u ke arah rumah, sumbu v ke luar pintu.
const G = TEMPAT.gudang, dg = (u: number, v: number) => diTapak(G, u, v), halus = (t: number) => { const u = Math.max(0, Math.min(1, t)); return u * u * (3 - 2 * u); }, mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** Engsel pintunya di sisi yang dekat rumah; daunnya terbuka ke luar sampai menempel dinding. */
export const PINTU = { u: 0.52, v: 1.23, w: 1.04, h: 1.87, buka: 2.8, lama: 2.4 };
/** Sepeda Bapak: di dalam di bawah kain, dan di depan pintu waktu dibetulkan. Rantainya menghadap ke luar. */
export const DALAM_V = -0.42, LUAR_V = 2.3, SEPEDA_DALAM = dg(0, DALAM_V), SEPEDA_LUAR = dg(0, LUAR_V);
/** Di depan rumah: jalan Farel menuntun dari samping rumah sampai ke gang, dan tempat sepedanya sesudah itu. */
export const TUNTUN = { dari: { x: -25.4, z: -38.6 }, lewat: [{ x: -22.3, z: -37.5 }, { x: -21.2, z: -35.1 }], ke: { x: -19.9, z: -34.1 }, parkir: { x: -19.9, z: -34.43 }, /** Menghadap ke timur, arah mulai latihannya. */ yaw: Math.PI / 2 };
/** Tempat Farel memompa dan memasang rantai, dan tempat Mbah memegangi sepedanya. */
export const LETAK_BETULKAN = { farel: dg(-1.24, LUAR_V + 0.03), mbah: dg(0.16, LUAR_V - 0.45), rantai: dg(0.18, LUAR_V + 0.45) };

/** Sepeda dituntun Mbah keluar: diputar dulu di dalam sampai menghadap pintu, lalu didorong keluar dan membelok ke arah rumah. */
export const KELUAR = { putar: 1.5, lama: 5.4 };
const JALUR = [[0, DALAM_V + 0.1], [1, 1.5], [-0.9, LUAR_V], [0, LUAR_V]], SAMPING = 0.4;
const ARAH = Math.atan2(JALUR[1][0], JALUR[1][1] - JALUR[0][1]);
/** Letak sepeda `t` detik sesudah mulai dituntun. `a` = arahnya, 0 ke luar pintu dan +π/2 ke rumah. */
function jalur(t: number) {
  if (t < KELUAR.putar) { const e = halus(t / KELUAR.putar); return { u: 0, v: mix(DALAM_V, JALUR[0][1], e), a: mix(Math.PI / 2, ARAH, e) }; }
  const s = Math.min(1, (t - KELUAR.putar) / (KELUAR.lama - KELUAR.putar)), k = mix(s, halus(s), 0.6), q = 1 - k, titik = (i: 0 | 1) => q ** 3 * JALUR[0][i] + 3 * q * q * k * JALUR[1][i] + 3 * q * k * k * JALUR[2][i] + k ** 3 * JALUR[3][i];
  const arah = (i: 0 | 1) => q * q * (JALUR[1][i] - JALUR[0][i]) + 2 * q * k * (JALUR[2][i] - JALUR[1][i]) + k * k * (JALUR[3][i] - JALUR[2][i]); return { u: titik(0), v: titik(1), a: Math.atan2(arah(0), arah(1)) };
}
/** Letak dan arah sepeda di dunia, serta tempat Mbah berjalan di sisi kanannya: sisi itu yang menghadap pintu, jadi rodanya tidak pernah menyapu Mbah. */
export function dituntun(t: number) {
  const { u, v, a } = jalur(t), c = Math.cos(a), s = Math.sin(a);
  return { ...dg(u, v), yaw: G.rot + a, mbah: dg(u - c * SAMPING - s * 0.02, v + s * SAMPING - c * 0.02) };
}
/** Gagang setang yang dipegang Mbah, `x` meter ke kiri dari tengah sepeda (negatif = kanan). */
export function setangDituntun(t: number, x: number): [number, number, number] { const q = dituntun(t), c = Math.cos(q.yaw), s = Math.sin(q.yaw); return [q.x + c * x + s * 0.1, 0.79, q.z - s * x + c * 0.1]; }
export const AWAL_TUNTUN = dituntun(0).mbah;
