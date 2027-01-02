import { ber, suaraAsli, suaraDari, suaraWarga } from './suaraOrang';
import { rupiah } from './state';

// Kalimat pembeli waktu Farel menjaga warung. Nama barang dan harganya hanya tertulis (sesudah `‖`), jadi satu rekaman cukup untuk semua pesanan.
const DEWASA = {
  lagi: 'Sudah, itu saja.', rusak: 'Lho, ini ada yang rusak. Tolong ganti, ya.', lain: 'Saya nggak pesan yang ini.', kurang: 'Ini masih kurang.', lebih: 'Ini kebanyakan.', pas: 'Ini, uangnya pas, ya.', uang: 'Ini uangnya.',
  utang: 'Uangnya ketinggalan. Boleh utang dulu? Besok dibayar.', dicatat: 'Iya, catat saja. Makasih, ya.', digratiskan: 'Wah, enak ini. Makasih, ya.', ditolak: 'Ya sudah. Nanti balik lagi.', jujur: 'Eh, iya. Makasih, ya. Jujur kamu.', makasih: 'Makasih, ya.', hitung: 'Kok kurang kembaliannya? Coba hitung lagi.', lama: 'Kelamaan. Besok saja, ya.', tutup: 'Ya sudah, besok saja.',
};
type Saat = keyof typeof DEWASA;
const ANAK: Record<Saat, string> = {
  lagi: 'Gitu, Bang.', rusak: 'Lho, ini ada yang rusak, Bang.', lain: 'Aku nggak pesan yang ini.', kurang: 'Ini masih kurang, Bang.', lebih: 'Ini kebanyakan, Bang.', pas: 'Ini uangnya, Bang.', uang: 'Ini uangnya, Bang.', utang: 'Uangku cuma segini, Bang. Kurang...', dicatat: 'Makasih, Bang! Abang baik banget.', digratiskan: 'Beneran? Makasih, Bang!',
  ditolak: 'Yah... ya sudah, Bang.', jujur: 'Eh, iya. Makasih, Bang. Abang jujur.', makasih: 'Makasih, Bang!', hitung: 'Kurang, Bang. Hitung lagi, deh.', lama: 'Lama banget, Bang. Nggak jadi, deh.', tutup: 'Ya sudah, besok aja.',
};
const MINTA: Record<string, string[]> = { ibu: ['Ibu mau ini, ya, Nak.', 'Tolong ambilkan ini, ya, Nak.'], bapak: ['Tolong ambilkan ini, Le.', 'Bapak beli ini, ya, Le.'], anak: ['Bang, beli ini, ya!', 'Aku mau ini, Bang!'], pak_rt: ['Tolong ambilkan ini, Le.'] };
const suara = (nama: string) => (nama === 'Suroso' ? suaraDari(nama) : suaraWarga(nama));
const tertulis = (rincian: string | number) => (rincian === '' ? '' : `‖ (${typeof rincian === 'number' ? rupiah(rincian) : rincian})`);
/** `nama` = nama pembelinya di warga.ts, `rincian` = barang atau rupiahnya. */
export const kataJaga = (nama: string, saat: Saat, rincian: string | number = '') => ber(nama === 'Suroso' ? suara(nama) : suaraAsli(nama), (suara(nama) === 'anak' ? ANAK : DEWASA)[saat]) + tertulis(rincian);
/** Cara memesannya, untuk dipilih bergantian. Kopi Pak RT selalu buat di pos. */
export const kataPesan = (nama: string, kopi: boolean): string[] => (nama === 'Suroso' && kopi ? ['Biasa, Le. Buat di pos.'] : MINTA[suara(nama)]).map((t) => ber(nama === 'Suroso' ? suara(nama) : suaraAsli(nama), t));
export const denganRincian = (teks: string, rincian: string | number) => teks + tertulis(rincian);
export const SAAT_JAGA = Object.keys(DEWASA) as Saat[];
