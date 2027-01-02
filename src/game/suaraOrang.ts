import type { SuaraKunci } from '../core/ucapan';
import { HUNIAN, orangDari } from './warga';

// Suara siapa yang dipakai seseorang. Tokoh dan penjual punya suaranya sendiri, warga memakai suara ibu, bapak, atau anak.
export type SuaraWarga = 'ibu' | 'bapak' | 'anak';
/** Menurut namanya di warga.ts. */
const TOKOH: Record<string, SuaraKunci> = { Mbah: 'mbah', Suroso: 'pak_rt', Yanto: 'mas_yanto', 'Bu Tejo': 'bu_tejo', Rangga: 'rangga', Rizky: 'rizky', Nabila: 'nabila', Dafa: 'dafa', Ujang: 'ujang', Euis: 'euis', Dadang: 'dadang', Parman: 'parman', Asep: 'asep' };
/** Cara tiap suara warga memanggil Farel. Tetap, karena ikut terekam. */
export const PANGGIL_FAREL: Record<SuaraWarga, string> = { ibu: 'Nak', bapak: 'Le', anak: 'Bang' };
/** Di bawah umur ini badannya masih badan anak (rupaPenghuni), jadi suaranya juga suara anak. Sepuh perempuan memakai suara ibu. */
const REMAJA = 17, NENEK = new Set(['Sarmi']);
export function suaraWarga(kunci: string | null, sapa?: SuaraWarga): SuaraWarga {
  if (sapa) return sapa; const o = kunci ? orangDari(kunci) : null; if (!o) return 'bapak'; return o.umur < REMAJA ? 'anak' : o.peran === 'ibu' || NENEK.has(o.nama) || /^(Bu|Mbak|Teh|Ibu) /.test(o.panggilan) ? 'ibu' : 'bapak';
}
export const suaraTokoh = (kunci: string | null): SuaraKunci | undefined => TOKOH[(kunci && orangDari(kunci)?.nama) ?? ''];
export const suaraDari = (kunci: string | null, sapa?: SuaraWarga): SuaraKunci => suaraTokoh(kunci) ?? suaraWarga(kunci, sapa);
export const ber = (suara: SuaraKunci, teks: string) => `{${suara}}${teks}`;
/** Yang membukakan pintu rumah ke-`no`. */
export const suaraRumah = (no: number): SuaraWarga => { const isi = HUNIAN.find((h) => h.no === no)?.isi ?? [], ada = (['ibu', 'bapak'] as const).filter((p) => isi.some((o) => o.peran === p)); return ada.length ? ada[no % ada.length] : 'ibu'; };
