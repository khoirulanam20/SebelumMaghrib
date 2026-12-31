import { hasilBuTejo } from './bukuTejo';
import { hasilPakRt, hasilYanto } from './cerita';
import { rupiah, type GameState } from './state';

// Isi buku utang Mbah yang dibaca Farel dari Roda Mainan. Tanpa Three.js.
export interface BarisUtang { nama: string; jumlah: string; kata: string }
/** Nama yang belum disebut Mbah tidak ditulis di sini, supaya ceritanya tidak mendahului. */
export function isiBukuUtang(s: GameState): BarisUtang[] {
  const b: BarisUtang[] = [], rt = hasilPakRt(s), tejo = hasilBuTejo(s), dibayar = 'utangYanto' in s.tamat || hasilYanto(s) !== null;
  b.push({ nama: 'Mas Yanto', jumlah: rupiah(4000), kata: dibayar ? 'Lunas' : 'Belum ditagih' });
  if ('utangPakRt' in s.tamat || ('utangPakRt' in s.misi && s.misi.utangPakRt !== 'namaKedua')) b.push({ nama: 'Pak RT', jumlah: rupiah(10000), kata: rt === 'bongkar' ? 'Lunas' : rt === 'tolak' ? 'Dicicil' : rt === 'terima' ? 'Katanya lagi pergi' : 'Belum ditagih' });
  if ('utangBuTejo' in s.misi && s.misi.utangBuTejo !== 'bukuTerakhir') b.push({ nama: 'Bu Tejo', jumlah: rupiah(15000), kata: tejo === 'kelonggaran' ? 'Minta kelonggaran' : tejo === 'lunas' ? 'Lunas, tulisanku sendiri' : tejo === 'tagih' ? `Baru dibayar ${rupiah(7000)}` : 'Belum ditagih' });
  return b;
}
