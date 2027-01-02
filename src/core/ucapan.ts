import REKAMAN from '../game/rekaman.json';

// Satu kalimat boleh diucapkan beberapa orang dan membawa bagian yang hanya tertulis: `{ibu}Ini uangnya.‖ (Rp5.000)`. Kunci suaranya di depan, yang tidak diucapkan sesudah `‖`.
export const SUARA_KUNCI = ['ibu', 'bapak', 'anak', 'putri', 'putrib', 'putric', 'mbah', 'pak_rt', 'mas_yanto', 'bu_tejo', 'rangga', 'rizky', 'nabila', 'dafa', 'ujang', 'euis', 'dadang', 'parman', 'asep'] as const;
export type SuaraKunci = (typeof SUARA_KUNCI)[number];
const KUNCI = new RegExp(`^\\{(${SUARA_KUNCI.join('|')})\\}`), R = REKAMAN as Record<string, string>, UMUM = ['ibu', 'bapak', 'anak'];
/** Yang dibaca pemain. */
export const tampil = (teks: string) => teks.replace(KUNCI, '').replace('‖', '');
/** Yang diucapkan, dengan kunci suaranya. */
export const lisan = (teks: string) => teks.split('‖')[0];
/** Kode rekamannya. Tanpa rekaman berkunci, rekaman lama dipakai, asal bukan suara tokoh lain. */
export function kodeSuara(teks: string): string | undefined {
  const t = lisan(teks), m = t.match(KUNCI); if (!m || R[t]) return R[t]; /* kalimat anak yang belum direkam suara anak perempuan memakai rekaman anak */ if (m[1].startsWith('putri')) return kodeSuara(`{anak}${t.slice(m[0].length)}`); const lama = R[t.slice(m[0].length)];
  return lama && (UMUM.includes(m[1]) || lama.startsWith('warga_') || lama.startsWith(`${m[1]}_`)) ? lama : undefined;
}
