# Plan: Menu Utama, Layar Memuat, Jingle, dan Jumlah Pemain

Tujuan: begitu game dibuka, pemain langsung merasa sedang di kampung. Tombolnya rapi, menunggunya enak dilihat, dan kamu tahu berapa orang yang main.

Status, 1 Januari 2027: **menu utama (bagian C), layar memuat, dan jingle sudah ada di game.** Yang belum: penghitung pemain (bagian F).

## Kesimpulan

1. **Latar menu sudah bagus: kampungnya hidup.** Yang kacau adalah teks dan tombol di atasnya.
2. **Ada kesalahan nyata.** Di jendela komputer yang pendek, tombol Setelan dan Kredit keluar dari layar dan tidak bisa dijangkau dengan mouse.
3. **Layar memuat diganti gambar kampung satu layar penuh** yang bergerak pelan dan berganti. Garis kemajuannya tetap ada, tetapi tipis di bawah.
4. **Jingle tidak bisa dijamin bunyi sejak detik pertama.** Browser menahan suara sampai pemain mengetuk layar. Jalan keluarnya ada di bagian D.
5. **Jumlah pemain: pakai penghitung kecil buatan sendiri di Vercel.** Fitur statistik bawaan Vercel tidak bisa menjawab "total semua pemain".

## A. Yang salah sekarang

Dilihat di tiga ukuran layar.

| Ukuran | Yang terlihat |
|---|---|
| Komputer, 1440 x 810 | Judul, paragraf, dan lima tombol menumpuk di kiri. Empat tombol putih bentuknya sama semua, jadi tidak ada yang menonjol selain Lanjutkan |
| Komputer, 1440 x 810 | Paragraf tiga baris dan tulisan "Kaleng 3 · Hari 1" kecil, putih, dan menimpa pohon kelapa. Sulit dibaca |
| Jendela pendek, 844 x 390 | Judul menempel di tepi atas. Setelan mulai di titik 407 dan Kredit di titik 457, padahal tinggi layarnya 390. Tidak bisa digulir |
| HP mendatar, 740 x 342 | Semua tombol muat, tetapi kotaknya selebar 300 titik dan menutup separuh kanan kampung |
| HP mendatar, 740 x 342 | "Kaleng 3 · Hari 1" putih di atas langit terang, hampir tidak terbaca |
| Layar memuat, semua ukuran | Biru polos, satu kalimat, satu garis. Hurufnya juga beda dari game, karena huruf gamenya belum dimuat |

Garis kemajuannya juga kurang jujur. Ia penuh begitu model selesai diunduh, padahal sesudah itu kampungnya masih disusun.

## B. Apa yang ditiru dari RDR2

Catatan: tidak kutemukan penjelasan resmi dari Rockstar tentang rancangan menunya. Baris bertanda * berasal dari komentar pemain dan halaman mod. Sisanya pengetahuan umumku tentang gamenya, jadi cocokkan dengan ingatanmu.

| Di RDR2 | Cocok di sini? | Jadinya |
|---|---|---|
| Gambar satu layar penuh, tulisannya sedikit | Ya | Kampung yang hidup tetap jadi latar. Paragraf dihapus |
| Pilihan berupa tulisan, bukan kotak besar | Ya | Tulisan besar tanpa kotak. Yang dipilih diberi sapuan kuning |
| Layar memuat berupa foto hitam putih * | Sebagian | Foto kampung, tetapi berwarna. Hitam putih cocok untuk koboi, bukan liburan anak |
| Fotonya muncul dari putih, pelan-pelan jadi jelas * | Ya | Seperti foto yang baru dicetak. Ini pas dengan tahun 2003 |
| Musik selama memuat | Ya | Jingle pendek |
| Layar memuat yang lama | Tidak | Jangan pernah ditahan supaya gambarnya sempat dilihat. Kalau sudah siap, langsung masuk |
| Pilihan Story dan Online | Tidak | Belum ada mode online |

## C. Menu utama yang baru

### Tulisan yang dihapus

- "Liburan sekolah, awal 2000-an. Uang jajan pas-pasan, kampung luas, dan magrib harus sudah di rumah."
- "Kaleng 3 · Hari 1 · Turun dari Bus" yang melayang di bawah tombol. Kata "Kaleng" membingungkan kalau berdiri sendiri. Diganti "Hari 1, Turun dari Bus" di dalam pilihan Lanjutkan.

### Letak di komputer

```text
+----------------------------------------------------------+
|                                                          |
|  Sebelum                                                 |
|  Magrib                       (kampung yang hidup,       |
|                                tidak tertutup apa pun)   |
|                                                          |
|  Lanjutkan                                               |
|  Hari 1, Turun dari Bus                                  |
|  Main Baru                                               |
|  Muat Cerita                                             |
|  Setelan                                                 |
|                                                          |
|  Kredit                             Enter pilih          |
+----------------------------------------------------------+
```

| Bagian | Letak dan bentuk |
|---|---|
| Judul | Kiri atas, sedikit lebih kecil dari sekarang. Tingginya paling banyak seperempat layar |
| Lanjutkan | Kiri bawah, tulisan paling besar. Hari dan nama misinya di bawahnya, menempel jadi satu pilihan |
| Main Baru, Muat Cerita, Setelan | Di bawahnya, satu ukuran lebih kecil, jarak antar pilihan sama |
| Kredit | Pojok kiri bawah, kecil, karena jarang dibuka |
| Petunjuk tombol | Pojok kanan bawah, kecil |
| Yang sedang dipilih | Sapuan kuas kuning di belakang tulisan, dan tulisannya bergeser sedikit ke kanan |
| Latar | Bayangan gelap lembut hanya di sisi kiri, supaya tulisan terbaca di pagi maupun malam |
| Belum punya simpanan | Lanjutkan dan Muat Cerita tidak tampil. Main Baru jadi yang terbesar |

"Pilih Kaleng" diganti "Muat Cerita" karena lebih mudah dimengerti. Kaleng biskuitnya tetap ada di halaman berikutnya.

### Letak di HP mendatar

```text
+--------------------------------------------+
|  Sebelum                                   |
|  Magrib                                    |
|                                            |
|                       Lanjutkan            |
|                       Hari 1, Turun dari.. |
|                       Main Baru            |
|  Kredit               Muat Cerita  Setelan |
+--------------------------------------------+
```

| Aturan | Isi |
|---|---|
| Ukuran sentuh | Tiap pilihan setinggi 48 titik, walau kotaknya tidak digambar |
| Jempol | Pilihan di kanan bawah, dekat jempol kanan |
| Lebar | Paling banyak 40% layar, supaya kampungnya kelihatan |
| Tepi layar | Menjauhi lubang kamera dan garis bawah iPhone |
| Layar pendek | Judul dan jaraknya mengecil dulu. Kalau tetap tidak muat, daftarnya bisa digulir. Tidak boleh ada tombol yang hilang |
| Petunjuk pasang di iPhone | Tetap ada, pindah ke bawah judul, hanya di Safari |

## D. Layar memuat

### Yang dilihat pemain

1. **Detik nol:** warna langit sore dan judul game. Ini tertulis langsung di halaman, jadi tampil sebelum apa pun diunduh.
2. **Sesudah gambar pertama tiba:** foto kampung muncul pelan dari putih, satu layar penuh.
3. **Selama menunggu:** tiap foto bergerak pelan, seperti kamera mendekat. Tiap 5 detik berganti dengan saling memudar.
4. **Di bawah:** garis kemajuan tipis.
5. **Selesai:** foto terakhir memudar ke kampung yang sudah hidup, lalu menunya muncul.

### Gambarnya

Diambil dari gamenya sendiri, jadi tidak ada janji yang beda dari isinya. Tulisan dan HUD disembunyikan waktu difoto.

Pilihan kedua: foto game tadi dijadikan acuan untuk lukisan di ElevenLabs, memakai kredit gambar yang kamu punya. Aturannya supaya gayanya tetap sama:

| Aturan | Alasan |
|---|---|
| Tiap lukisan selalu mulai dari foto game, bukan dari tulisan saja | Bentuk rumah, warna, dan letak benda ikut aslinya |
| Satu foto muka Farel dan temannya ikut dikirim sebagai acuan | Wajah dan baju tidak berubah tiap gambar |
| Satu model dan satu kalimat gaya untuk semua gambar | Keenamnya terlihat dari tangan yang sama |
| Buat satu dulu, kamu setujui, baru lima sisanya | Tidak membuang kredit |
| Kalau hasilnya melenceng, pakai foto gamenya | Foto game selalu cocok dengan isinya |

| No | Foto | Jam |
|---|---|---|
| 1 | Gang di depan rumah Mbah, sepeda bersandar | 06.30 |
| 2 | Anak-anak main bola di lapangan | 16.00 |
| 3 | Farel dan Rizky memancing di kali | 15.00 |
| 4 | Warung Mbah dari depan, toples berjejer | 10.00 |
| 5 | Farel bersepeda di jalan sawah | 17.00 |
| 6 | Musala dengan lampu menyala, langit jingga | 17.40 |

| Hal | Angka |
|---|---|
| Ukuran foto komputer, 1600 x 900 | 70 sampai 130 KB tiap foto |
| Ukuran foto HP, 1280 x 720 | 40 sampai 75 KB tiap foto |
| Enam foto di HP | sekitar 0,4 MB |
| Pembanding: semua model 3D | 9,4 MB |

Ukuran foto diukur dari pemandangan menu di pagi, sore, dan malam. Foto yang ramai bisa lebih besar.

### Aturannya

| Aturan | Alasan |
|---|---|
| Unduh satu foto dulu. Foto berikutnya baru diambil kalau memang masih menunggu | Foto tidak boleh membuat gamenya lebih lama dibuka |
| Foto pertama dipilih acak setiap dibuka | Tidak bosan |
| Foto yang belum selesai diunduh dilewati | Tidak ada gambar setengah jadi |
| Fotonya baru memudar sesudah satu gambar game benar-benar selesai digambar | Tidak ada layar kosong atau loncat |
| Gerakan foto berhenti kalau HP diatur untuk mengurangi gerakan | Sebagian orang pusing |
| Garis kemajuan dibagi: 80% unduhan, 20% menyusun kampung | Garis tidak berhenti lama di ujung |

Satu batas: waktu kampung disusun, browser sibuk dan hitungan di halaman berhenti sebentar. Gerakan foto dibuat dengan cara yang tetap jalan di saat itu, tetapi harus dicek di HP.

## E. Jingle

### Kapan bunyi

| Keadaan | Yang terjadi |
|---|---|
| Browser mengizinkan suara | Jingle bunyi sejak foto pertama |
| Browser menahan suara, ini yang paling umum | Ada tulisan kecil "Ketuk untuk menyalakan musik". Satu ketukan di mana saja menyalakannya |
| Pemain tidak mengetuk sampai menu tampil | Ketukan pertama di menu menyalakannya |
| Masih di menu | Jingle diulang dengan volume sedikit lebih pelan |
| Main Baru atau Lanjutkan ditekan | Memudar dalam 1,5 detik, lalu suara kampung masuk |
| iPhone dengan saklar senyap | Mengikuti cara yang sudah dipakai game untuk suara lain |

Ditambah satu baris di Setelan: **Musik menu**, dengan volume sendiri.

Yang tidak kusarankan: layar "Ketuk untuk mulai" sebelum memuat. Itu menjamin musik bunyi, tetapi menambah satu langkah untuk semua orang setiap kali membuka game.

### Tiga contoh

Semua tanpa suara orang, buatan ElevenLabs.

| Berkas | Panjang | Rasa |
|---|---|---|
| `1_siul_pianika.mp3` | 26 detik | Siulan dijawab pianika, ukulele, tepuk tangan. Ceria |
| `2_suling_sore.mp3` | 28 detik | Suling dan gitar, pelan. Rasa sore hari dan kangen |
| `3_acara_tv_anak.mp3` | 24 detik | Seperti pembuka acara anak di TV. Paling ramai |

| Pemeriksaan | 1 | 2 | 3 |
|---|---|---|---|
| Kerasnya | -14,6 LUFS | -15,7 LUFS | -12,6 LUFS |
| Ujungnya | Meredup lalu senyap 0,5 detik | Terpotong selagi masih bunyi | Ditutup, lalu meredup |
| Bisa langsung diulang | Belum | Belum | Belum |

Yang dipilih nanti kupotong tepat di hitungan lagunya supaya ulangannya tidak terasa, dan kerasnya disamakan dengan suara lain di game. Besarnya sekitar 0,2 sampai 0,3 MB.

## F. Menghitung pemain

### Tiga angka yang kamu minta

| Angka | Artinya |
|---|---|
| Total pemain | Berapa perangkat yang pernah main, sejak penghitungnya dipasang |
| Aktif hari ini, minggu ini, bulan ini | Berapa perangkat yang main dalam waktu itu |
| Sedang main sekarang | Berapa yang memberi tanda dalam 3 menit terakhir |

Yang dihitung adalah browser, bukan orang. Satu orang dengan HP dan laptop dihitung dua. Orang yang menghapus data browsernya dihitung baru lagi.

### Pilihannya

| Pilihan | Total | Hari ini | Sekarang | Biaya | Catatan |
|---|---|---|---|---|---|
| Vercel Web Analytics | Tidak | Ya | Tidak tercantum | Gratis sampai 50.000 kejadian sebulan | Paling mudah, tanpa cookie. Tandanya diganti tiap hari, jadi orang yang sama di hari lain tidak dikenali |
| **Penghitung sendiri di Vercel, dengan Upstash Redis** | Ya | Ya | Ya | Gratis sampai 500.000 perintah sebulan | Perlu dibuat. Isinya kita tentukan sendiri |
| Google Analytics | Ya | Ya | Ya | Gratis | Data pemain ikut ke Google, dan perlu izin cookie. Kurang cocok untuk game yang mungkin dimainkan anak |

**Saran: penghitung sendiri.** Hanya itu yang menjawab ketiganya tanpa mengirim data ke pihak iklan.

Hitungan kasarnya: satu kali main 20 menit memakai sekitar 15 perintah. Jadi jatah gratisnya cukup untuk sekitar 33.000 kali main sebulan. Kalau jatahnya habis, angkanya berhenti dan gamenya tetap jalan.

### Yang disimpan

| Disimpan | Tidak disimpan |
|---|---|
| Nomor acak buatan browser, tidak terkait nama | Nama, email, atau akun |
| Tanggal terakhir main | Lokasi dan alamat IP |
| Jumlah per hari | Isi simpanan, pilihan cerita, atau uang |

- Nomornya hanya untuk menghitung. Angka totalnya perkiraan, selisihnya sekitar 1%.
- Vercel sendiri tetap mencatat alamat IP di catatan servernya, sama seperti semua situs.
- Di halaman Kredit ditulis satu kalimat: game ini menghitung jumlah pemain tanpa nama.
- Di Setelan ada pilihan untuk tidak ikut dihitung.
- Permainanmu di localhost tidak dihitung.
- Gagal mengirim tidak boleh terasa: tidak ada pesan, tidak ada tunggu.

Angkanya dilihat di halaman tersendiri yang memakai kata sandi, bukan tampil di game.

### Yang harus kamu lakukan sendiri

1. Di Vercel, buka proyeknya, lalu tambahkan Upstash Redis dari Marketplace. Pilih paket gratis.
2. Tambahkan satu kata sandi untuk halaman angka, di pengaturan Environment Variables. Jangan kirim kata sandinya ke aku.
3. Bilang kalau sudah. Kodenya bisa kutulis lebih dulu.

Batas gratis Vercel dan Upstash bisa berubah. Cek angkanya waktu mendaftar.

## G. Urutan kerja

| Tahap | Isi | Bergantung pada |
|---|---|---|
| 1 | Tata letak menu baru, termasuk perbaikan tombol yang keluar layar | Tidak ada |
| 2 | Enam foto, layar memuat, dan peralihan ke game | Tidak ada |
| 3 | Jingle, setelan Musik menu, dan kredit | Jingle yang kamu pilih, tahap 2 |
| 4 | Penghitung pemain dan halaman angkanya | Langkahmu di Vercel |

Tahap 1 dan 2 bisa jalan bersamaan. Tahap 4 paling berguna kalau dipasang sebelum rilis, karena pemain yang datang sebelum itu tidak terhitung.

Cara mengujinya: tiga ukuran layar di bagian A, tulisan "Sangat besar", belum punya simpanan, internet lambat, simpanan malam hari, dan iPhone serta Itel sungguhan.

## H. Yang perlu kamu putuskan

| No | Pertanyaan | Saranku |
|---|---|---|
| 1 | Pilihan menu berupa tulisan saja, tanpa kotak? | Ya |
| 2 | "Pilih Kaleng" jadi "Muat Cerita"? | Ya |
| 3 | Jingle nomor berapa? | **Diputuskan:** ketiganya dipakai bergantian |
| 4 | Penghitung sendiri dengan Upstash? | Ya |
| 5 | Mulai tahap 1 dan 2? | Ya, sebelum rilis |

## Sumber

- [Vercel Web Analytics: batas dan harga](https://vercel.com/docs/analytics/limits-and-pricing)
- [Vercel Web Analytics: privasi](https://vercel.com/docs/analytics/privacy-policy)
- [Upstash Redis: harga](https://upstash.com/pricing/redis)
- [Komentar pemain tentang layar memuat RDR2](https://www.nexusmods.com/reddeadredemption2/mods/4177?tab=posts)
