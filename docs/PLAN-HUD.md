# Plan: HUD ala RDR2

Permintaan (31 Desember 2026): ikon perut dan tenaga, Roda Mainan, tas, dan Buku Tulis dibuka dengan rasa RDR2. Keempatnya dirinci bersama karena berbagi layar dan tombol yang sama.

**Status: baru plan, belum dikerjakan.** Angka di sini usulan awal dan perlu diuji saat dimainkan.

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
| Petunjuk tombol | Dekat orang atau bendanya | Saat bisa dipakai, seperti sekarang |

- **Lihat semuanya sebentar:** ketuk tombol Roda Mainan, dan semua bagian muncul selama 4 detik.
- **HUD Minimal menjadi bawaan** untuk permainan baru. Setelan pemain lama tidak diubah.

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
- **Tidur mengisi keduanya.** Sarapan dari Mbah tersedia tiap pagi tanpa bayar, jadi pemain tanpa uang tidak terjebak.
- **Jajan jadi punya guna yang jelas.** Yang berat seperti bakso mengisi perut, yang manis dan dingin seperti es lilin langsung mengisi tenaga. Efek lari lebih cepat tetap ada.

| Jajanan | Perut | Tenaga |
|---|---|---|
| Bakso | Banyak | Sedikit |
| Siomay, telur gulung | Sedang | Sedikit |
| Cilok | Sedikit | Sedikit |
| Es lilin, es krim | Tidak ada | Banyak |
| Gulali | Tidak ada | Sedang |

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

## F. Buku Tulis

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
| Lihat HUD sebentar | Ketuk Tab | Ketuk tombol mainan |
| Pakai yang di tangan | Klik kiri | Tombol mainan berubah menjadi gambar bendanya |
| Tas | T | Ikon tas di pojok kanan atas |
| Buku Tulis | B, seperti sekarang | Ketuk tugas, seperti sekarang |
| Geser di tas dan buku | A dan D, panah, atau roda mouse | Geser jari |

- Tab dan T belum dipakai di game. Semua tombolnya bisa diganti di Setelan.
- Klik kiri juga dipakai untuk menendang bola. Bola di kaki selalu didahulukan.
- **Di HP hanya bertambah dua tombol,** dan keduanya di luar jangkauan jempol yang sedang memutar kamera.
- **Petunjuknya** muncul sekali waktu pertama dibutuhkan, memakai sistem pengenalan tombol yang sudah ada.

## H. Tahap pengerjaan

| Tahap | Isi | Selesai kalau |
|---|---|---|
| **1. Tas** | Barang yang ada sekarang masuk tas, tombol T, gerakan membuka, memakai, mengeluarkan | Semua barang bisa dilihat dan dipakai di komputer dan HP, dan kaleng lama tetap bisa dibuka |
| **2. Buku Tulis** | Gerakan membuka, membalik, halaman baru | Halamannya terbaca di layar HP, dan semua fungsi buku lama masih ada |
| **3. Perut dan Tenaga** | Dua ikon, lari berbatas, jajan dan makan, HUD Minimal menjadi bawaan | Hari 1 sampai 4 bisa ditamatkan tanpa pernah menunggu tenaga |
| **4. Roda Mainan** | Roda, dunia melambat, benda di tangan, tangan kosong, kelereng, jagung, senter | Memilih mainan kurang dari satu detik di komputer dan HP |

- **Tahap 1 sama dengan tahap 1 di plan ekonomi,** jadi keduanya dikerjakan sekaligus.
- **Bisa paralel:** Buku Tulis dan Perut dan Tenaga tidak menyentuh bagian yang sama. Roda Mainan menunggu tas.
- **Beban di HP kecil,** karena sebagian besar gambar layar biasa. Kamera dekat ke tas dan buku mengurangi yang digambar.
- **Tanpa suara dialog baru.**

## I. Keputusan pemilik

Semuanya disetujui (31 Desember 2026):

1. **Farel bisa capek,** dengan batas yang longgar. Kalau terasa mengganggu saat diuji, tenaga hanya membatasi mengebut, bukan lari biasa.
2. **Dunia melambat** saat Roda Mainan terbuka, seperti RDR2.
3. **HUD Minimal menjadi bawaan** untuk permainan baru.
