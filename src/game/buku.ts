import { hasilBuTejo } from './bukuTejo';
import { hasilMarkas, hasilPakRt, hasilYanto } from './cerita';
import type { GameState } from './state';
import { condong, type Condong } from './timbangan';

// Satu kalimat Buku Tulis setiap malam. Yang terjadi hari itu lebih dulu; kalau tidak ada, menurut timbangannya. Tanpa Three.js.
const BIASA: Record<Condong, string[]> = {
  jujur: ['Tadi Bu RT nyapa duluan. Aku jadi berasa punya kampung.', 'Hari ini nggak ngapa-ngapain, tapi hatiku enteng.', 'Mbah bilang aku makin mirip Bapak waktu kecil. Aku senyum sampai tidur.'],
  seimbang: ['Jangkriknya berisik banget. Tapi aku mulai hafal suaranya.', 'Aku belum tahu mau jadi anak yang kayak gimana.', 'Hari ini biasa aja. Ternyata biasa aja juga enak.'],
  geng: ['Anak-anak kecil minggir waktu aku lewat. Seru. Tapi kok sepi, ya.', 'Rangga ketawa sama leluconku. Itu yang paling penting hari ini. Kayaknya.', 'Mbah nanya aku dari mana. Aku jawab, tapi nggak semuanya.'],
};
/** Kalimat malam ini. Dipanggil sebelum tanggalnya maju. */
export function kalimatMalam(s: GameState): string {
  const hariIni = (id: string) => s.tamat[id] === s.day, h = hasilMarkas(s);
  if (hariIni('markas')) return { ambil: 'Permennya manis. Aku habiskan cepat-cepat supaya nggak kepikiran.', bayar: 'Aku bayar, tapi aku bilang nyuri. Bohongnya jadi kebalik.', tolak: 'Kata Rangga aku tamu. Padahal tadi aku pengin banget megang radionya.' }[h ?? 'tolak'];
  if (hariIni('utangBuTejo')) return s.pilih['utangBuTejo.bukuDitutup'] === 'ngaku' && hasilBuTejo(s) === 'lunas' ? 'Bohongnya cuma tahan sampai makan malam.' : { kelonggaran: 'Mbah cuma nulis satu kata di buku. Cicil. Tapi rasanya kayak nulis banyak.', lunas: 'Aku coret satu baris biar Bu Tejo senang. Kenapa pulpennya jadi berat?', tagih: 'Uangnya dilipat kecil banget. Aku nggak berani buka lipatannya.' }[hasilBuTejo(s) ?? 'kelonggaran'];
  if (hariIni('utangPakRt')) return { tolak: 'Pak RT salaman sama aku kayak sama orang gede. Tanganku sampai hangat.', terima: 'Dua ribu itu banyak. Tapi waktu Mbah bilang "oh, ya sudah", rasanya jadi sedikit.', bongkar: 'Semua orang dengar. Aku kira bakal lega. Ternyata itu uang belanja istrinya.' }[hasilPakRt(s) ?? 'tolak'];
  if (hariIni('utangYanto')) return { baik: 'Mas Yanto lari sampai ke jemuran. Aku capek ketawa, bukan capek ngejar.', malu: 'Uangnya langsung dikasih. Rangga ketawa. Mas Yanto nggak.' }[hasilYanto(s) ?? 'baik'];
  if (s.hariIni.includes('sembunyi')) return 'Senter Mbah lewat di depanku. Aku diam. Kenapa aku diam?';
  if (s.hariIni.includes('pulangTelat')) return s.terlambat > 1 ? 'Telat lagi. Nasinya diangetin lagi. Mbah nggak marah, itu yang bikin susah tidur.' : 'Mbah nyariin aku malam-malam. Kakinya pasti pegal.';
  if (hariIni('temanPertama')) return 'Aku punya teman. Dua! Kukuku masih ada tanahnya.';
  if (hariIni('pagiMbah')) return s.pilih['pagiMbah.jaga'] === 'kembalikan' ? 'Lima ratusnya kubalikin. Kata Mbah tidurku bakal nyenyak. Kita lihat aja.' : 'Lima ratusnya kutaruh di bawah bantal. Kok kayak ada batunya, ya.';
  if (hariIni('anakKota')) return 'Hari pertama. Aku dikejar ayam, sandalku terbang, dan ada yang bela aku.';
  const p = BIASA[condong(s)]; return p[s.day % p.length];
}
