// Jam malam Mbah di dalam rumah. Tanpa Three.js. Di luar rumah tetap menurut SEHARI_HARI di tokoh.ts.

export const MALAM_MBAH = { mulai: 19, dapur: 20.5, tidur: 21, bangun: 4.75, masak: 5.25, selesai: 6.5 };
export type LakuMbah = 'lipat' | 'tv' | 'dapur' | 'tidur' | 'salat' | 'masak';
/** Yang dikerjakan Mbah di dalam rumah selama Farel juga di rumah; null = Mbah di tempat biasanya di luar. */
export function mbahMalam(jam: number, hari: number, farelDiRumah: boolean): LakuMbah | null {
  const m = MALAM_MBAH, j = ((jam % 24) + 24) % 24; if (!farelDiRumah) return null;
  if (j >= m.tidur || j < m.bangun) return 'tidur'; if (j < m.masak) return 'salat'; if (j < m.selesai) return 'masak';
  return j < m.mulai ? null : j >= m.dapur ? 'dapur' : hari % 2 ? 'lipat' : 'tv';
}
/** Lampu teras dimatikan waktu Mbah membereskan dapur, dan tetap menyala selama Farel belum pulang. */
export const terasPadam = (jam: number, farelDiRumah: boolean) => farelDiRumah && (jam >= MALAM_MBAH.dapur || jam < MALAM_MBAH.bangun);
/** Farel tidur lebih dulu dari Mbah: ia diselimuti, tetapi hanya sekali tiga hari. */
export const diselimuti = (jam: number, hari: number) => jam >= MALAM_MBAH.mulai && jam < MALAM_MBAH.tidur && hari % 3 === 1;
/** Berisik di dekat Mbah yang tidur: berlari, atau berjalan sampai menyentuh benda. `benda` = jarak badan Farel ke tepi benda terdekat. */
export const berisik = (q: { jarak: number; berlari: boolean; laju: number; benda: number }) => q.jarak < 3 && (q.berlari || (q.laju > 0.8 && q.benda < 0.37));
