import type { Buat } from './jenis';
import { kosong } from './kosong';

// Membetulkan sepeda Bapak, lalu belajar menaikinya. ISI SEMENTARA untuk pekerja A.

/** Langkah `betulkan`: memompa delapan kali lalu memasang rantai, di depan gudang bersama Mbah. Mulai di frame yang sama sesudah adegan `sepedaBapak`.
 *  Yang diharapkan game: panggil `usai()` (tanpa hasil) sesudah keduanya beres; adegan `punyaKamu` langsung menyambung. `bebas: false`, jadi pemain dan kameranya milik kegiatan ini. */
export const betulkan: Buat = kosong;
/** Langkah `belajar`: naik, mengayuh, mengerem di Gang Melati, ditemani Rizky di `LETAK.rizkyLatihan`. Mulai sendiri dalam 9 m dari `PLACES.belajar`.
 *  Yang diharapkan game: `bebas: true`, `ajar` berisi 'naik', 'kayuh', 'ngebut', atau 'rem' (ajar.ts sudah mengenalnya), jatuh tidak menghentikan apa pun, dan `usai()` sesudah pemain bisa; adegan `punyaSepeda` langsung menyambung. */
export const belajar: Buat = kosong;
