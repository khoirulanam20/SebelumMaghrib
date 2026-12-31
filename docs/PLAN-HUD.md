# Plan: HUD ala RDR2

Permintaan (31 Desember 2026): ikon perut dan tenaga, Roda Mainan, tas, dan Buku Tulis dibuka dengan rasa RDR2. Keempatnya dirinci bersama karena berbagi layar dan tombol yang sama.

**Status: keempat tahap sudah dibuat:** tas, Buku Tulis, perut dan tenaga (termasuk makan di rumah Mbah), dan Roda Mainan. **Yang belum dibuat: tampilan honor, ikon senang, dan pojok atas yang bersih** (tahap 5 sampai 7). Angka di sini usulan awal dan perlu diuji saat dimainkan.

Isi tas, jumlah kotak, dan harga barang ada di [PLAN-EKONOMI.md](PLAN-EKONOMI.md) bagian E. Plan ini mengatur cara menampilkan dan memakainya.

## A. Keadaan sekarang

| Hal | Sekarang |
|---|---|
| HUD | Dua pilihan di Setelan: Lengkap dan Minimal. **Bawaannya Lengkap,** jadi tugas, uang, jam, barang bawaan, dan peta selalu terlihat |
| Barang bawaan | Satu baris tulisan di pojok, misalnya "Ikan 3 · Kelereng 5" |
| Lari | Tidak ada batasnya. Jajan membuat lari 25% lebih cepat selama 30 sampai 90 detik |
| Lapar dan tenaga | Belum ada |
| Memilih mainan | Belum ada. Setiap mainan dipakai di tempatnya |
| Buku Tulis | Tombol B. Permainan berhenti dan menu buku muncul di layar |

## B. Tampilan utama

Prinsip RDR2: layarnya bersih, dan yang muncul hanya yang sedang dibutuhkan.

| Bagian | Letak | Kapan muncul |
|---|---|---|
| Peta kecil | Kiri bawah di komputer, kiri atas di HP | Selalu, bisa dimatikan |
| **Ikon perut dan tenaga** | Berjejer di atas peta kecil | Saat berubah, saat rendah, dan saat Roda Mainan dibuka |
| Tugas | Kiri atas | Saat berganti, lalu hilang sesudah 6 detik |
| Uang | Kanan atas | Saat bertambah atau berkurang, dan di depan penjual |
| Jam | Kanan atas | Mulai pukul 17.30, dan saat Roda Mainan dibuka |
| **Tanda honor** (belum dibuat) | Tengah bawah | Hanya saat honor naik atau turun, sekitar 3 detik |
| Petunjuk tombol | Dekat orang atau bendanya | Saat bisa dipakai, seperti sekarang |

- **Lihat semuanya sebentar:** ketuk tombol Roda Mainan, dan semua bagian muncul selama 4 detik.
- **HUD Minimal menjadi bawaan** untuk permainan baru. Setelan pemain lama tidak diubah.

### Pojok kiri atas dan kanan atas

Masukan pemilik (31 Desember 2026): kotak di kedua pojok atas mengganggu. Keduanya dikosongkan seperti di bawah ini, dan sudah disetujui.

Sekarang di HUD Lengkap, kotak tugas, jam, dan uang menutupi langit dan atap sepanjang waktu. Di RDR2 kedua pojok itu kosong, dan uang hanya muncul saat berubah.

| Bagian | Sekarang | Nanti |
|---|---|---|
| **Tugas** | Kotak krem tebal di kiri atas | Tulisan putih berbayang tanpa kotak, satu baris. Muncul 6 detik saat berganti, lalu hilang |
| **Uang** | Kotak kuning di kanan atas | Muncul 3 detik saat berubah, misalnya "+Rp500", dan selama di depan penjual |
| **Jam** | Kotak krem di kanan atas | Muncul mulai pukul 17.30, dan di tengah Roda Mainan. Hari ditulis di Buku Tulis |
| **Petunjuk tombol pertama** | Pita gelap lebar di bawah tugas | Pindah ke bawah tengah, di atas pilihan, supaya dekat dengan pandangan |

- **Pojok atas kosong hampir sepanjang waktu.** Semua yang hilang bisa dilihat dengan mengetuk Tab, atau tombol mainan di HP.
- **Di HP,** peta kecil tetap di kiri atas, serta ikon tas dan jeda di kanan atas, karena bawahnya dipakai jempol.
- **Pilihan Lengkap tetap ada** di Setelan untuk yang suka semuanya terlihat, dengan tulisan tanpa kotak yang sama.
- **Pemain lama** dipindahkan ke tampilan bersih satu kali, dan bisa mengembalikannya.

## C. Perut dan Tenaga

Dua ikon kecil dengan lingkaran di sekelilingnya. Lingkarannya berkurang, dan warnanya berubah saat hampir habis.

| | Perut (nasi bungkus) | Tenaga (sandal) |
|---|---|---|
| Berkurang karena | Waktu. Dari penuh sampai habis sekitar satu hari penuh di game | Lari, mengebut naik sepeda, berjalan di air |
| Terisi oleh | Jajan, makan di rumah Mbah | Berhenti atau berjalan. Duduk mengisinya dua kali lebih cepat |
| Kalau habis | Tenaga pulih separuh lebih lambat, dan perutnya berbunyi | Tidak bisa lari sampai terisi seperempat, dan Farel terengah |

**Aturannya**
- **Farel tidak pernah pingsan atau mati karena lapar.** Akibatnya hanya lebih lambat.
- **Lari dari penuh cukup sekitar 25 detik,** lalu pulih dalam sekitar 12 detik. Jarak itu cukup dari rumah Mbah sampai lapangan.
- **Tidak mengganggu cerita.** Tenaga tidak berkurang selama cutscene dan saat mengikuti orang. Di kejar-kejaran misi, tenaganya tidak bisa sampai habis.
- **Tidur mengisi keduanya.** Makan di rumah Mbah gratis, jadi pemain tanpa uang tidak terjebak.
- **Haus tidak punya meter sendiri,** supaya pemain tidak sibuk mengurus angka. Minum mengisi tenaga, makan mengisi perut.
- **Siang yang panas** (pukul 11.00 sampai 14.00) membuat tenaga berkurang seperempat lebih cepat kalau Farel belum minum. Es atau minuman menghilangkannya sampai sore, dan berteduh di dalam rumah tidak terkena. Tandanya Farel mengusap keringat, bukan tulisan peringatan.
- **Jajan jadi punya guna yang jelas.** Yang berat seperti bakso mengisi perut, yang manis dan dingin seperti es lilin langsung mengisi tenaga. Efek lari lebih cepat tetap ada.

| Jajanan | Perut | Tenaga |
|---|---|---|
| Bakso | Banyak | Sedikit |
| Siomay, telur gulung | Sedang | Sedikit |
| Cilok | Sedikit | Sedikit |
| Es lilin, es krim | Tidak ada | Banyak |
| Gulali | Tidak ada | Sedang |

### Makan di rumah Mbah

Farel bisa makan di meja makan rumah Mbah, **hanya di jam makan**. Di luar jam itu mejanya kosong dan tombolnya tidak muncul.

| Waktu | Jam | Lauknya | Suasananya |
|---|---|---|---|
| Sarapan | 06.30 sampai 08.00 | Nasi goreng atau nasi uduk, bergantian | Sebelum pukul 07.00 makan bersama Mbah. Sesudah itu Mbah sudah di warung |
| Makan siang | 11.30 sampai 13.30 | Sayur asem, tempe, sambal | Mbah di warung, makanannya di bawah tudung saji. Farel makan sendiri |
| Makan malam | 18.00 sampai 20.00 | Nasi hangat, ikan asin, sayur | Selalu bersama Mbah, sambil mengobrol sebentar |

- **Caranya:** mendekati meja, muncul "Makan", lalu Farel duduk di bangku, membuka tudung saji, dan menyuap. Kameranya mendekat pelan seperti saat membuka tas. Bisa dilewati.
- **Gunanya:** perut langsung penuh dan tenaga terisi. Setiap waktu makan hanya sekali, jadi paling banyak tiga kali sehari.
- **Kalau terlewat,** makanannya dibereskan dan harus menunggu jam makan berikutnya atau jajan. Tidak ada hukuman.
- **Kalau pulang telat,** nasinya sudah dihangatkan lagi oleh Mbah, jadi makan malam masih bisa sampai pukul 21.00. Ini cocok dengan cutscene pulang telat.
- **Makan malam bersama Mbah** menambah timbangan sedikit, paling banyak sekali sehari.
- **Kalau misi sedang memakai rumah Mbah,** makannya menunggu sampai adegannya selesai.
- Mejanya dan bangkunya sudah ada di dalam rumah. Yang baru dibuat adalah piring, lauk, tudung saji, dan sekitar 6 kalimat Mbah.

### Senang

Disetujui pemilik (31 Desember 2026): ikon ketiga di sebelah perut dan tenaga, bergambar layang-layang.

| | Senang (layang-layang) |
|---|---|
| Naik karena | Main bersama teman, menang kelereng atau bola, makan bareng, memberi makan ayam, naik ayunan |
| Turun karena | Dimarahi, kalah taruhan, jatuh, dan terlalu lama tanpa bertemu siapa pun |
| Kalau penuh | Tenaga pulih seperempat lebih cepat. Farel bersiul dan melompat kecil saat berjalan |
| Kalau habis | Tenaga pulih sedikit lebih lambat. Farel menunduk dan menendang kerikil |

- **Tidak pernah menghukum.** Tidak ada misi yang tertutup karena Farel sedang tidak senang.
- **Turunnya pelan,** sekitar dua hari dari penuh sampai habis, jadi bukan tugas yang harus diurus.
- **Tidur** mengembalikannya sampai separuh.
- **Tidak berhubungan dengan honor.** Main dengan geng maupun membantu warga sama-sama bisa membuatnya senang.
- **Tidak berubah selama cutscene,** dan mulai muncul di hari 1 sesudah misi Anak Kota.

### Honor

Disetujui pemilik (31 Desember 2026): honor tidak tampil terus. Ia muncul saat bertambah atau berkurang, dan bisa dilihat di Buku Tulis.

| Tempat | Yang terlihat |
|---|---|
| **Di layar** | Garis kecil dengan penanda yang bergeser ke kanan saat naik dan ke kiri saat turun, lalu hilang. Bunyinya pendek dan berbeda untuk naik dan turun |
| **Di Buku Tulis** | Garis yang sama, digambar dengan pulpen di halaman warga yang dikenal, dengan satu kalimat Farel tentang pandangan orang kepadanya |

- **Angkanya tidak pernah ditampilkan.** Perubahan besar hanya membuat penandanya bergeser lebih jauh.
- **Kenakalan yang tidak ketahuan tidak memunculkan tanda,** karena honornya memang tidak berubah.
- **Pilihan cerita** memunculkan tandanya sesudah adegannya selesai, supaya tidak menutupi wajah dan dialog.
- **Beberapa perubahan sekaligus** digabung menjadi satu tanda.
- **Tidak menyebut ending.** Buku Tulis hanya menggambarkan keadaan sekarang.
- Tetap muncul di HUD Minimal, dan tidak ikut muncul saat pemain melihat HUD sebentar.

## D. Roda Mainan

Tahan tombolnya, roda muncul, arahkan ke mainan yang dipilih, lalu lepas. Selama terbuka, dunia melambat dan tidak berhenti.

| Isi roda | Dipakai untuk | Mulai ada |
|---|---|---|
| Tangan kosong | Keadaan biasa | Awal |
| Kelereng | Main dan taruhan | Sesudah misi hari 3, kalau punya |
| Joran | Mancing di tepi air mana pun yang ada ikannya | Kalau punya joran sendiri |
| Jagung | Memberi makan dan memancing ayam | Kalau punya |
| Senter | Menerangi jalan malam | Diberi Mbah |
| Ketapel | Membidik kaleng dan buah, tidak bisa ke orang atau hewan | Pemberian Rangga di hari 8, menurut pilihan pemain |
| Layang-layang | Diterbangkan di tempat terbuka saat ada angin | Kalau punya |

**Yang sudah dibuat**

| Isi | Cara mendapat | Kalau dipakai |
|---|---|---|
| Kelereng | Sesudah misi hari 3, seperti sebelumnya | Dilambungkan lalu ditangkap. Di gelanggang dekat Rizky atau Nabila, langsung mulai main |
| Jagung | Dibeli di warung Mbah, Rp100 segenggam, sesudah misi memberi makan ayam | Ditebar, lalu ayam di sekitar datang mematuk. Tidak bisa ditebar kalau tidak ada ayam |
| Senter | Ada di tas mulai sore hari 2, pukul 17.30 | Menyala dan padam. Siang hari tidak bisa dipilih |

- Joran, ketapel, dan layang-layang masih bagian kosong. Ketiganya dibuat bersama permainannya.
- Bendanya disimpan sebentar saat naik sepeda, mengobrol, makan, masuk rumah, dan cutscene, lalu keluar lagi sendiri. Kelereng tetap bisa dipegang di dalam rumah.
- Senter hanya menerangi tanah di depan Farel dengan cahaya gambar, bukan lampu sungguhan, supaya HP tidak berat.

- **Paling banyak delapan bagian.** Yang belum dimiliki tampil sebagai bayangan kosong tanpa nama.
- **Tengah roda** menampilkan nama, jumlah, perut, tenaga, uang, dan jam.
- **Tempat yang tidak cocok:** pilihannya redup dengan alasan pendek, misalnya "Nggak ada angin".
- **Benda yang dipilih terlihat di tangan Farel,** dan otomatis disimpan saat ia naik sepeda, mengobrol, atau masuk cutscene.
- **Gasing dan pistol air** menunggu sampai permainannya dibuat.

## E. Tas

| Langkah | Yang terlihat |
|---|---|
| **1. Membuka** | Farel berhenti, menarik tas ke depan, dan menunduk melihat isinya. Kamera mendekat ke samping bahunya |
| **2. Memilih** | Satu deret barang di bawah layar. Geser kiri dan kanan untuk barang, atas dan bawah untuk kelompok |
| **3. Melihat** | Barang yang dipilih tampil besar dengan nama, jumlah, dan satu kalimat lucu dari Farel |
| **4. Memakai** | Dimakan, dilepas, atau dikeluarkan. Farel benar-benar melakukannya |
| **5. Menutup** | Tas kembali ke punggung dan kamera mundur ke belakang Farel |

- **Kelompoknya:** semua, makanan, tangkapan, mainan, barang penting.
- **Dunia berhenti** selama tas terbuka, berbeda dari Roda Mainan.
- **Isi tas terlihat dari luar.** Tasnya menggembung kalau hampir penuh.
- **Tidak bisa dibuka** saat bersepeda, di dalam air, mengobrol, dan cutscene.

- **Di atas sepeda,** tasnya hanya bisa dibuka saat berhenti. Farel tetap duduk memegang setang, dan yang tampil hanya isi tasnya.

## F. Buku Tulis

- **Tidak ada gulir ke bawah.** Kalau isinya melebihi satu halaman, lanjutannya ada di halaman berikutnya.

| Langkah | Yang terlihat |
|---|---|
| **1. Membuka** | Farel mengeluarkan buku dari tas dan memegangnya. Kamera turun dari bahunya sampai halamannya memenuhi layar |
| **2. Membaca** | Dua halaman terbuka. Kiri coretan pulpen, kanan tulisan tangan Farel |
| **3. Membalik** | Halamannya dibalik dengan gerakan kertas dan bunyinya |
| **4. Menutup** | Buku masuk tas, dan kamera kembali |

**Urutan halamannya:** tugas sekarang, catatan per hari, warga yang dikenal, koleksi, lalu hasil terbaik.

- **Kalau sedang duduk,** Farel membukanya di pangkuan.
- **Tugas tetap bisa dilacak** dari halaman pertama, seperti sekarang.
- **Tulisannya tetap terbaca.** Hurufnya mengikuti setelan ukuran teks, dan ada tombol untuk menampilkan teks biasa.
- **Jalan cepatnya:** dari menu jeda, buku langsung terbuka tanpa gerakan, supaya yang buru-buru tidak menunggu.

## G. Tombol

| Fungsi | Komputer | HP |
|---|---|---|
| Roda Mainan | Tahan Tab, arahkan mouse, lepas | Tahan tombol mainan di kanan, geser jempol, lepas |
| Lihat HUD sebentar | Ketuk Tab | Ketuk tombol mainan saat tangan kosong |
| Pakai yang di tangan | Klik kiri | Ketuk tombol mainan, yang berubah menjadi gambar bendanya |
| Tas | T | Ikon tas di pojok kanan atas |
| Buku Tulis | B, seperti sekarang | Ketuk tugas, seperti sekarang |
| Geser di tas dan buku | A dan D, panah, atau roda mouse | Geser jari |

- Semua tombolnya bisa diganti di Setelan.
- Klik kiri juga dipakai untuk menendang bola. Bola di kaki selalu didahulukan.
- **Di HP hanya bertambah dua tombol,** dan keduanya di luar jangkauan jempol yang sedang memutar kamera.
- **Petunjuknya** muncul sekali waktu pertama dibutuhkan, memakai sistem pengenalan tombol yang sudah ada. Nantinya diajarkan lewat misi, rinciannya di [PLAN-TUTORIAL.md](PLAN-TUTORIAL.md).

## H. Tahap pengerjaan

| Tahap | Isi | Selesai kalau |
|---|---|---|
| **1. Tas** | Barang yang ada sekarang masuk tas, tombol T, gerakan membuka, memakai, mengeluarkan | Semua barang bisa dilihat dan dipakai di komputer dan HP, dan kaleng lama tetap bisa dibuka |
| **2. Buku Tulis** | Gerakan membuka, membalik, halaman baru | Halamannya terbaca di layar HP, dan semua fungsi buku lama masih ada |
| **3. Perut dan Tenaga** | Dua ikon, lari berbatas, jajan, makan di rumah Mbah di jam makan, HUD Minimal menjadi bawaan | Hari 1 sampai 4 bisa ditamatkan tanpa pernah menunggu tenaga |
| **4. Roda Mainan** | Roda, dunia melambat, benda di tangan, tangan kosong, kelereng, jagung, senter | Memilih mainan kurang dari satu detik di komputer dan HP |
| **5. Honor** | Tanda naik dan turun di layar, dan garisnya di Buku Tulis | Pemain tahu perbuatan mana yang mengubah honornya tanpa melihat angka |
| **6. Senang** | Ikon ketiga, naik dan turunnya, serta gerak Farel | Pemain bisa menebak keadaan Farel dari cara jalannya |
| **7. Pojok atas** | Tugas, uang, jam, dan petunjuk tanpa kotak, muncul saat perlu | Tidak ada tugas atau uang yang terlewat di komputer dan HP |

- **Tahap 1 sama dengan tahap 1 di plan ekonomi,** jadi keduanya dikerjakan sekaligus.
- **Bisa paralel:** Buku Tulis dan Perut dan Tenaga tidak menyentuh bagian yang sama. Roda Mainan menunggu tas.
- **Beban di HP kecil,** karena sebagian besar gambar layar biasa. Kamera dekat ke tas dan buku mengurangi yang digambar.
- **Tanpa suara dialog baru.**

## I. Keputusan pemilik

Semuanya disetujui (31 Desember 2026):

1. **Farel bisa capek,** dengan batas yang longgar. Kalau terasa mengganggu saat diuji, tenaga hanya membatasi mengebut, bukan lari biasa.
2. **Dunia melambat** saat Roda Mainan terbuka, seperti RDR2.
3. **HUD Minimal menjadi bawaan** untuk permainan baru.
4. **Honor** muncul saat berubah saja, dan bisa dilihat di Buku Tulis.
5. **Ikon ketiga adalah senang.**
6. **Pojok kiri atas dan kanan atas dikosongkan** seperti di bagian B.
