# Pujian sebelum azan Magrib

Menjelang magrib, toa musala memutar pujian. Lagunya berganti tiap hari. Semuanya rekaman orang sungguhan dari YouTube, bukan buatan AI.

## Aturan

| Hal | Isi |
|---|---|
| Mulai | Jam 17.02 |
| Selesai | Meredup 1,5 detik, lalu diam tepat sebelum azan jam 17.75 |
| Urutan | Hari 1 memakai nomor 1, hari 7 nomor 7, hari 8 kembali ke nomor 1 |
| Panjang | 73 sampai 86 detik. Jarak 17.02 ke azan sekitar 88 detik |
| Suara lain | Suara alam, radio warung, dan penjual keliling dikecilkan atau diam |
| Jeda | Pujian ikut berhenti sebentar, lalu lanjut |
| Jam diloncatkan | Kalau mendarat sebelum 17.32, pujian mulai. Kalau keluar dari waktunya, pujian berhenti |

Kodenya di `src/game/suara.ts` (`PUJIAN`, `pujianHari`). Potongannya diatur di `tools/suara.mjs` (`PUJIAN`).

## Daftar

Semuanya berlisensi Creative Commons Attribution di YouTube (CC BY 3.0), diperiksa 1 Januari 2027.

| No | Judul | Kanal | Tempat | Bahasa | Bagian |
|---|---|---|---|---|---|
| 1 | [Pujian Arti Jawa Sapujagad](https://www.youtube.com/watch?v=iHfkik95lso) | Rohmat Galaxy | TPQ Al Falah Al Hikmah, Banyupanas, Cisorah, Cipari (Cilacap), tertulis di videonya | Arab dan Jawa menurut judul | 1,8 sampai 75,5 |
| 2 | [Dikentongin di adzani ora teko](https://www.youtube.com/watch?v=EyRlUvH_AfE) | Fauzi odang | Tidak disebut | Jawa | 49 sampai 125,9 |
| 3 | [Puji-pujian Masjid Besar Nurul Huda](https://www.youtube.com/watch?v=m7gVzcSuR7I) | KULLU NAFSIN DZAIQOTUL MAUT TERBARU | Desa Janti, Waru, Sidoarjo, tertulis di judul | Belum pasti | 11 sampai 87,9 |
| 4 | [Eman eman temen wong sugih ora sembahyang](https://www.youtube.com/watch?v=D5syJk5hJiw) | Hilmy 14 | Tidak disebut | Jawa | 48,3 sampai 133,9 |
| 5 | [Astagfirullah Robbal Baroya](https://www.youtube.com/watch?v=4HMJGtgm0TA) | Amzar Abdillah | Tidak disebut, judulnya "Pujian Jawa Jaman Dulu" | Arab | 0,7 sampai 78,3 |
| 6 | [Sekarat pati](https://www.youtube.com/watch?v=mTAUwjSe0yw) | Maskin Channel | Tidak disebut | Jawa | 91,1 sampai 176,9 |
| 7 | [Ya Robbi Bil Musthofa](https://www.youtube.com/watch?v=ESSE5Eu1N8E) | Amzar Abdillah | Tidak disebut, judulnya "Pujian Jawa Jaman Dulu" | Arab | 0,3 sampai 73,1 |

## Isi syairnya

Diringkas dari teks otomatis YouTube atau dari tulisan di video. Teks otomatis sering salah untuk nyanyian, jadi perlu didengar orang Jawa.

| No | Isi | Dari |
|---|---|---|
| 1 | Doa sapu jagad | Judul dan keterangan video |
| 2 | Yang sudah dipanggil azan tapi tidak datang akan celaka. Nabi berpesan jangan meninggalkan salat | Teks otomatis |
| 3 | Belum diketahui | Videonya tidak punya teks |
| 4 | Sayang sekali orang kaya atau miskin yang tidak salat, padahal Nabi Sulaiman lebih kaya dan Nabi Ayub lebih miskin | Teks otomatis |
| 5 | Memohon ampun kepada Allah | Tulisan di video |
| 6 | Mengingat sakitnya mati, jadi hati-hati selama hidup, tekun salat, dan rajin membaca Al-Qur'an | Teks otomatis |
| 7 | Doa supaya tujuan tercapai lewat Nabi Muhammad | Tulisan di video |

## Yang perlu didengar sendiri

- Nomor 1 dan 3 dari awal sampai akhir, karena kata-katanya belum terbaca.
- Semua nomor: tidak ada musik, ucapan pembuka, atau ajakan subscribe. Ukuran suaranya menunjukkan tidak ada bas dan jeda antarbarisnya sepi, tapi itu bukan pengganti telinga.
- Nomor 6 temanya kematian. Kalau terasa terlalu berat, gantinya `2Vl3ODw7D_8` (Hilmy 14, Ilahi lastu lil firdausi, pujian sebelum Magrib).

Halaman dengar: `?pratinjau=suara`, bagian "Pujian sebelum azan".

## Lisensi

CC BY membolehkan dipakai dan dipotong asal pembuatnya disebut. Judul, kanal, lisensi, dan keterangan "dipotong dan disaring" ada di menu Kredit. Tautannya ada di `public/suara/SUMBER.md`.

Yang dipastikan hanya lisensi yang dipasang pengunggah. Kanal Hilmy 14, Amzar Abdillah, dan Maskin Channel tidak menyebut siapa penyanyinya, jadi belum pasti mereka yang merekam. Kalau ada keberatan, ganti barisnya di `tools/suara.mjs`.
