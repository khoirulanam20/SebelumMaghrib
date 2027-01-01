# Plan: Performa dan Setelan Grafis Lanjutan

Tujuan: game bisa dimainkan lancar di banyak perangkat, dan tenaga yang dipakai benar-benar terlihat di layar.

Status, 1 Januari 2027: **tahap 0, 1, 2, dan 3 selesai di PC, belum dicoba di HP.** Tahap 4 dan 5 masih usulan. Melanjutkan [PLAN-GRAFIS.md](PLAN-GRAFIS.md) dan [PLAN-OCCLUSION.md](PLAN-OCCLUSION.md).

## Kesimpulan

1. **PC kamu belum sampai 120 fps di tingkat mana pun saat berjalan di gang.** Untuk 120 fps, satu gambar harus selesai dalam 8,3 ms. Sedang butuh sekitar 14,7 ms, Rendah 9,6 ms.
2. **Karena itu fps-nya naik turun.** Waktu per gambar jatuh di antara 60 dan 120 fps, jadi layar 120 Hz berpindah-pindah di antara keduanya.
3. **Bebannya banyak dipakai untuk hal yang hampir tidak terlihat.** Contohnya pantulan di selokan, bayangan yang digambar ulang penuh tiap gambar, dan tokoh sangat jauh yang masih berupa model 3D.
4. **Pantulan air selokan yang kutambahkan kemarin ternyata mahal.** Itu seperempat dari seluruh beban di gang. Ini salahku, dan perbaikannya ada di tahap 1.
5. **Irit hampir tidak lebih cepat dari Rendah di PC.** Ada beban dasar sekitar 6 ms yang tidak ikut turun.
6. **Penjaga otomatis tidak menolong layar 120 Hz.** Ia baru menurunkan tingkat kalau di bawah 40 fps.

Perkiraan hasil kalau tahap 1 dan 3 dikerjakan: Sedang turun dari sekitar 14,7 ms ke 8 sampai 9 ms di PC kamu. Ini perkiraan, belum diukur.

## Hasil ukur

Diukur di commit `bc02888`, RTX 3050, ukuran gambar 1920 x 1080, pukul 10 pagi.

**Catatan keandalan.** Angka diambil dari versi pengembangan, saat game juga terbuka di tab lain, dan panel browsernya tersembunyi. Jadi angka mutlaknya kemungkinan lebih lambat dari yang kamu rasakan. Perbandingan antar baris tetap bisa dipegang. Langkah pertama rencana ini adalah alat ukur yang kamu jalankan sendiri di layarmu.

### Berlari sepanjang Gang Melati (420 gambar)

| Tingkat | Tengah | 10% terburuk | Terburuk | Setara fps |
|---|---|---|---|---|
| Tinggi | 18,0 ms | 22,1 ms | 176 ms | 55 |
| Sedang | 14,7 ms | 18,2 ms | 22,9 ms | 68 |
| Rendah | 9,6 ms | 13,3 ms | 26,1 ms | 104 |
| Sedang, malam | 15,0 ms | 17,9 ms | 35,7 ms | 67 |
| Tinggi, malam | 18,4 ms | 22,3 ms | 58,6 ms | 54 |

Batas 120 fps adalah 8,3 ms. Batas 60 fps adalah 16,7 ms.

### Ke mana 14,7 ms di Sedang pergi

| Bagian | Waktu | Porsi |
|---|---|---|
| Pantulan air (di gang: selokan) | 3,7 ms | 25% |
| Hitungan game (warga, cerita, fisika) | 2,2 ms | 15% |
| Bayangan matahari | 1,6 ms | 11% |
| Efek layar (olah warna dan pendar) | 1,6 ms | 11% |
| Gambar utama: rumah, tanaman, tokoh, tanah | 5,6 ms | 38% |

### Berdiri diam di sepuluh titik

| Tingkat | Perintah gambar | Segitiga | Waktu menggambar |
|---|---|---|---|
| Tinggi | 193 sampai 460 | 0,7 sampai 2,1 juta | 7,8 sampai 17,7 ms |
| Sedang | 174 sampai 504 | 0,6 sampai 2,1 juta | 7,4 sampai 11,6 ms |
| Rendah | 134 sampai 198 | 0,3 sampai 0,7 juta | 5,7 sampai 7,2 ms |
| Irit | 80 sampai 152 | 0,2 sampai 0,5 juta | 5,8 sampai 6,6 ms |

Hitungan game menambah sekitar 2 ms di semua tingkat.

### Pengaruh ukuran layar (Sedang, tengah gang)

| Ukuran | Waktu |
|---|---|
| 1280 x 720 | 8,5 ms |
| 1920 x 1080 | 11,6 ms |
| 2560 x 1440 | 14,0 ms |
| 3840 x 2160 | 23,9 ms |

Ukuran layar berpengaruh, tetapi bukan yang utama di PC. Di HP pengaruhnya jauh lebih besar.

### Angka lain

| Yang dihitung | Jumlah | Arti |
|---|---|---|
| Tokoh | 67 tokoh, sekitar 1,1 ms kalau semua disembunyikan | Warga sudah punya versi ringan sejak 12 m (sekitar seperempat segitiga). Belum ada versi 2D untuk yang sangat jauh. Farel dan teman-temannya belum kuperiksa |
| Segitiga pantulan | Sampai 790 ribu per gambar | Dunia digambar dua kali |
| Segitiga bayangan | Sekitar 290 ribu per gambar | Digambar ulang penuh tiap gambar |
| Jenis shader | 334 | Terlalu banyak. Tiap jenis baru membuat game tersendat sesaat |
| Ukuran model | 8,5 MB | Sudah kecil |
| Memilah benda yang terlihat | 0,3 sampai 0,5 ms | Sudah murah |

Sesekali ada satu gambar yang butuh 80 sampai 350 ms. Itu terjadi saat shader baru disiapkan, dan terasa sebagai sentakan.

## Penyebab, dari yang paling besar

| # | Penyebab | Kenapa boros |
|---|---|---|
| 1 | Pantulan air menggambar dunia sekali lagi | Selokan selebar 60 cm memakai pantulan yang sama mahalnya dengan kali |
| 2 | Tokoh sangat jauh masih model 3D bertulang | Tokoh 40 m jauhnya hanya belasan piksel, tetapi tulang dan ribuan segitiganya tetap dihitung |
| 3 | Bayangan digambar ulang penuh | Rumah tidak bergerak, dan matahari bergeser pelan sekali (1 jam game = 2 menit) |
| 4 | Efek layar memakai gambar berwarna 16 bit dengan penghalus tepi 4 kali | Berat di ukuran layar besar dan di HP |
| 5 | Hitungan game 2 ms | Semua warga dihitung walau tidak terlihat |
| 6 | Terlalu banyak jenis shader | Sumber sentakan saat berjalan ke tempat baru |
| 7 | Penjaga otomatis hanya mengenal batas 40 fps | Tidak ada target 60 atau 120, dan tidak ada ketajaman yang menyesuaikan sendiri |

## Cara game lain tetap ringan dan tetap bagus

Valorant dan game kartun sejenis tidak menggambar lebih banyak. Mereka menggambar lebih sedikit, lalu memakai sisanya untuk hal yang terlihat.

| Trik | Isinya | Cocok di sini? |
|---|---|---|
| **Papan 2D (impostor)** | Benda jauh diganti satu gambar datar yang menghadap kamera | Ya. Isi rumah sudah begitu. Berikutnya: tokoh jauh, pohon jauh, pohon di luar batas |
| **Versi ringan bertingkat** | Tiap benda punya 2 atau 3 versi menurut jarak | Sebagian sudah: rumah, tanaman, dan warga. Yang belum: tingkat ketiga untuk yang sangat jauh |
| **Cahaya dipanggang** | Bayangan benda diam dihitung sekali, bukan tiap gambar | Sebagian. Waktu di game berjalan, jadi bayangan disimpan lalu diperbarui tiap beberapa detik |
| **Pantulan palsu** | Air hanya memantulkan langit dan kilau, tanpa menggambar dunia lagi | Ya, untuk selokan dan untuk tingkat Rendah ke bawah |
| **Ketajaman menyesuaikan** | Ukuran gambar turun sedikit saat berat, lalu ditajamkan | Ya. Ini yang menjaga fps tetap rata |
| **Shader disiapkan saat memuat** | Semua shader dibuat di layar muat | Ya. Menghilangkan sentakan |
| **Tekstur dimampatkan untuk HP** | Tekstur tetap kecil di memori kartu grafis | Ya, untuk Itel dan HP lemah |
| **Kabut menutup batas** | Benda hilang di balik kabut, bukan tiba-tiba | Sudah dipakai di Irit dan Rendah |
| **Pindah ke WebGPU** | Mesin gambar baru | Tidak sekarang. Semua shader harus ditulis ulang |

Valorant sendiri memakai cahaya yang hampir semuanya dipanggang, bentuk yang bersih, dan sedikit efek layar. Itu sebabnya ia kencang di komputer lemah.

## Setelan grafis lanjutan

Di Valorant, tiap hal diatur sendiri: kualitas bahan, tekstur, detail, bayangan, penghalus tepi, pendar, penajaman, dan batas fps. Usulan untuk game ini:

Empat tingkat yang sekarang tetap ada sebagai **paket cepat**. Di bawahnya ada tombol **Lanjutan**. Begitu satu setelan diubah, paketnya tertulis "Khusus".

### Tampilan

| Setelan | Pilihan | Catatan |
|---|---|---|
| Ketajaman gambar | 50% sampai 100%, atau Otomatis | Otomatis menjaga target fps |
| Target fps | 30, 60, 120, Mengikuti layar | Browser tidak bisa melebihi kecepatan layar |
| Hemat baterai | Nyala, mati | Batas 30 fps dan ketajaman turun. Untuk HP |
| Penghalus tepi | Mati, ringan, 2 kali, 4 kali | Mungkin perlu muat ulang halaman |
| Penajaman gambar | Nyala, mati | Membantu saat ketajaman di bawah 100% |

### Dunia

| Setelan | Pilihan |
|---|---|
| Jarak pandang | Dekat (90 m), sedang (150 m), penuh |
| Detail benda | Rendah, sedang, tinggi (jarak ganti ke versi ringan) |
| Detail tokoh | Rendah, sedang, tinggi |
| Rumput dan tanaman kecil | Sedikit, sedang, penuh |
| Pemandangan luar batas | Gunung saja, sebagian, penuh |
| Permukaan benda | Rata, timbul |

### Cahaya dan efek

| Setelan | Pilihan |
|---|---|
| Bayangan | Bulatan, rendah, sedang, tinggi |
| Bayangan lampu malam | Nyala, mati |
| Pantulan air | Langit saja, rendah, tinggi |
| Pendar cahaya | Nyala, mati |
| Olah warna | Nyala, mati |
| Kabut dan berkas cahaya | Mati, kabut dan lampu, dengan sinar matahari |
| Tepi gelap layar | Nyala, mati |

Hampir semua tombol ini sudah ada di kode sebagai isi empat tingkat. Pekerjaannya sebagian besar di layar Setelan, ditambah ketajaman otomatis dan target fps.

**Yang tidak bisa diatur, sesuai keputusan lama:** jumlah warga, cerita, petunjuk misi, dan wajah tokoh saat bicara.

## Target per perangkat

| Perangkat | Paket | Target |
|---|---|---|
| PC kamu (RTX 3050, 1080p) | Sedang | 120 fps rata |
| PC kamu | Tinggi | 60 fps rata, tanpa sentakan |
| Laptop tanpa kartu grafis | Rendah | 60 fps |
| iPhone 15 Pro | Sedang | 60 fps |
| Itel S25 | Irit | 30 fps rata, naik ke 45 kalau bisa |

Angka terakhir yang ada: iPhone di Rendah 40 sampai 50 fps, Itel 36 fps.

## Tahapan

Tiap tahap berakhir dengan game yang bisa dimainkan, dan diukur sebelum serta sesudahnya.

### 0. Alat ukur yang kamu jalankan sendiri
- Tombol "Uji performa" di Setelan. Kamera mengikuti rute tetap selama 60 detik: gang, warung, sawah, pasar.
- Hasilnya: fps rata-rata, fps 1% terburuk, dan jumlah sentakan, untuk tingkat yang sedang dipakai.
- Hasil bisa disalin, jadi bisa dikirim dari HP.

**Selesai kalau:** kamu menjalankannya di PC, iPhone, dan Itel, dan angka awalnya tercatat di dokumen ini.

**Keadaan, 1 Januari 2027:** tombolnya jadi, angka awal dari perangkatmu belum ada. Percobaan di PC dengan panel browser tersembunyi (Sedang, 1920 x 1080, sesudah tahap 1), hanya sebagai gambaran:

| Tempat | Rata-rata fps | 1% terburuk | Sentakan |
|---|---|---|---|
| Gang | 97 | 34 | 0 |
| Warung | 96 | 35 | 0 |
| Sawah | 101 | 39 | 0 |
| Pasar | 102 | 38 | 0 |

**Hasil di layar sungguhan, 1 Januari 2027.** PC RTX 3050, tingkat **Tinggi**, 1920 x 991, Chrome, jam 10 pagi di game:

| Tempat | Rata-rata fps | 1% terburuk | Sentakan |
|---|---|---|---|
| Gang | 119,9 | 105,7 | 0 |
| Warung | 119,5 | 84,2 | 0 |
| Sawah | 119,8 | 100,5 | 0 |
| Pasar | 120,0 | 118,1 | 0 |
| Total | 119,8 | 100,3 | 0 |

Angkanya berhenti di 120 karena mengikuti layar. Target PC tercapai, bahkan di Tinggi. Sisanya: iPhone dan Itel.

### 1. Perbaikan murah yang hasilnya besar

| Pekerjaan | Perkiraan hemat di Sedang |
|---|---|
| Selokan memantulkan langit saja. Pantulan penuh hanya untuk kali dan sawah | 3 sampai 3,7 ms di gang |
| Pantulan kali dan sawah digambar tiap 3 gambar, bergantian dengan bayangan | 1 sampai 2 ms di dekat air |
| Bayangan benda diam disimpan. Tiap gambar hanya tokoh dan kendaraan yang digambar ulang | Sekitar 1 ms |
| Semua shader disiapkan di layar muat | Sentakan hilang |
| Ketajaman otomatis dan target fps | fps rata |

**Selesai kalau:** berlari di gang pada Sedang di bawah 10 ms di alat ukur, dan foto sebelum serta sesudahnya tidak bisa dibedakan kecuali di selokan.

**Hasil, 1 Januari 2027 (RTX 3050, Sedang, 1920 x 1080):**

| Pekerjaan | Hasil |
|---|---|
| Selokan memantulkan langit saja | Selesai. Ini penghemat terbesar |
| Pantulan kali dan sawah lebih jarang | Selesai. Tiap 3 gambar di Sedang, tiap 2 di Tinggi |
| Bayangan benda diam disimpan | **Dibuang.** Sudah dibuat dan diukur, hematnya hanya sekitar 0,1 ms, tidak sebanding dengan kerumitannya |
| Shader disiapkan di layar muat | Selesai. Shader baru saat berkeliling turun dari 10 menjadi 4, belum nol. Layar muat bertambah sekitar 1 detik |
| Ketajaman otomatis dan target fps | Selesai. Otomatis bergerak antara 100% dan 70%. Baru diuji lewat simulasi, belum di HP |

Berjalan di gang: sekitar 13,5 ms sebelumnya, 8 ms sesudahnya. Pengukuran ulang saat ada tes lain yang ikut berjalan memberi 9,4 sampai 10,9 ms, jadi angka pastinya menunggu kamu menjalankan Uji performa di layarmu.

### 2. Setelan lanjutan
- Layar Setelan seperti tabel di atas, dengan paket cepat dan tulisan "Khusus".
- Tiap perubahan langsung terlihat.

**Selesai kalau:** tiap tombol mengubah gambar atau fps secara terukur. Tombol yang tidak terasa dibuang.

**Hasil, 1 Januari 2027:** selesai di PC. Ada di Setelan, Tampilan, Grafis lanjutan. Gambar keempat tingkat bawaan dibandingkan dengan versi sebelumnya di enam tempat, dan tidak berubah.

| Baris | Pilihan |
|---|---|
| Jarak pandang | Dekat, Sedang, Penuh |
| Luar kampung | Gunung saja, Sebagian, Penuh |
| Detail benda, Detail tokoh | Irit, Rendah, Sedang, Tinggi |
| Rumput (padi tidak ikut) | Sedikit, Sedang, Penuh |
| Bayangan | Bulatan, Rendah, Sedang, Tinggi |
| Cahaya lampu malam | Mati, Nyala, Dengan bayangan |
| Pantulan air | Langit saja, Rendah, Tinggi |
| Pendar cahaya | Mati, Rendah, Tinggi |
| Olah warna, Tepi gelap layar | Mati, Nyala |
| Penghalus tepi | Mati, 2 kali, 4 kali |

- Ketajaman mendapat pilihan 50%, dan target FPS mendapat pilihan 30. Keduanya tetap di luar paket, jadi tidak membuatnya "Khusus".
- Penghalus tepi langsung berganti selama ada efek layar. Di Irit dan Rendah baru berganti sesudah game dibuka lagi, dan itu tertulis di layarnya.
- Belum dibuat karena sistemnya belum ada: penajaman gambar, hemat baterai, penghalus tepi ringan, dan target "Mengikuti layar".
- Jumlah garis hujan dan batas ketajaman layar tetap mengikuti tingkat asalnya.

### 3. Tokoh dan pohon yang jauh
- Periksa dulu Farel dan teman-temannya: kalau belum punya versi ringan seperti warga, dibuatkan di Blender.
- Tokoh yang sangat jauh memakai model 3D yang lebih sederhana lagi.
- Pohon jauh dan pohon di luar batas menjadi dua papan bersilang.
- Bayangan memakai versi ringan.
- Warga yang jauh atau tidak terlihat dihitung lebih jarang. Gerak dan jadwalnya tetap sama saat didekati.

**Selesai kalau:** pergantian versi tidak terlihat saat berjalan biasa, dan segitiga per gambar turun paling sedikit sepertiga.

**Hasil, 1 Januari 2027:** segitiga turun 29 sampai 46%. Gang, sawah, kali, dan dalam pasar sudah lewat sepertiga. Warung, jalan pasar, depan rumah, dan lapangan baru 29 sampai 31%. Batas 600 ribu belum tercapai di semua titik.

Diukur di grafis Sedang, 1920 x 1080, pukul 10, kamera diam. Angkanya ribu segitiga. Di sawah dan kali, pantulan air digambar tiap tiga gambar, jadi ada rata-rata dan puncak.

| Titik | Sebelum | Sesudah | Turun | Draw call |
|---|---|---|---|---|
| Tengah gang | 960 | 633 | 34% | 242 ke 236 |
| Depan warung | 881 | 618 | 30% | 237 ke 228 |
| Jalan pasar | 752 | 526 | 30% | 181 ke 172 |
| Sawah, rata-rata | 1.182 | 702 | 41% | |
| Sawah, puncak | 1.664 | 945 | 43% | 412 ke 377 |
| Kali, rata-rata | 1.161 | 649 | 44% | |
| Kali, puncak | 1.638 | 880 | 46% | 408 ke 371 |
| Depan rumah | 753 | 535 | 29% | 214 ke 200 |
| Dalam pasar | 646 | 410 | 37% | 174 ke 166 |
| Lapangan | 568 | 393 | 31% | 183 ke 173 |
| Pasar, menghadap kampung (terberat tanpa air) | 1.636 | 959 | 41% | 439 ke 414 |
| Jalan raya, menghadap kampung (terberat dengan air) | 1.892 | 1.140 | 40% | 559 ke 532 |

Yang dikerjakan:
- Farel, teman, warga, hewan, sepeda, becak, motor, dan mobil punya beberapa versi. Farel 63 ribu segitiga di adegan, 14 ribu saat main, 7 ribu di bayangan.
- Versinya dibuat saat game dimuat, bukan di Blender. Titik, tulang, dan warnanya sama persis, jadi bentuknya tidak bergeser dan unduhan tidak bertambah.
- Selama adegan, semua yang kurang dari 20 m dari kamera memakai versi lengkap.
- Rumah, perabot, tanah, dan tumbuhan makin ringan makin jauh. Jarak gantinya beda saat mendekat dan menjauh.
- Isi warung lengkap hanya dalam 6,5 m.
- Bayangan dan pantulan air memakai versi ringan.

Yang dibuang atau tidak dikerjakan:
- **Warga tak terlihat dihitung lebih jarang:** semua warga hanya memakan 0,1 ms per gambar. Hematnya tidak berarti.
- **Gunung lebih sederhana:** hemat 18 ribu, tetapi lipatan dan puncaknya berubah. Dikembalikan.
- **Papan 2D untuk pohon:** tidak dibutuhkan. Pohon jauh kini 3D dengan daun lebih sedikit tapi lebih lebar.
- **Draw call:** hanya turun sedikit. Sisanya petak padi, tanah, dan bayangan. Padi sengaja tidak disentuh.

Catatan:
- Waktu per gambar di PC hampir sama, sekitar 6 ms sebelum dan sesudah. Manfaatnya diharapkan di HP, dan itu belum diukur.
- Memuat game bertambah 1 sampai 2 detik di PC, dari sekitar 6 detik. Sisanya dicicil beberapa detik sesudah game terbuka.

### 4. Khusus HP
- Tekstur dimampatkan.
- Penghalus tepi mati dan efek layar memakai warna 8 bit di Irit dan Rendah.
- Hemat baterai.
- Dinilai langsung di Itel dan iPhone.

**Selesai kalau:** target di tabel perangkat tercapai di alat ukur.

### 5. Tenaga sisa dipakai untuk yang terlihat
Kamu bilang grafisnya belum begitu bagus. Sesudah tahap 1 sampai 3 ada tenaga sisa di PC. Usulan pemakaiannya, dari yang paling terasa, dinilai satu per satu:

| # | Usulan | Beban | Untuk tingkat |
|---|---|---|---|
| 1 | Bayangan halus di tempat benda menyentuh tanah (perabot, pot, tembok), dipanggang | Murah | Semua |
| 2 | Cahaya tepi dan garis tepi tipis pada tokoh, supaya bentuknya tegas dan menonjol saat senja | Murah | Semua |
| 3 | Kabut pagi dan berkas sinar matahari di sela pohon ([PLAN-GRAFIS.md](PLAN-GRAFIS.md) tahap 6) | Sedang | Sedang dan Tinggi |
| 4 | Permukaan genteng, kayu, tembok, dan jalan yang beda bahannya saat kena cahaya, dan lebih tajam di dekat kamera (PLAN-GRAFIS tahap 4) | Sedang | Sedang dan Tinggi |

Tahap ini menyambung ke [PLAN-GAYA-VISUAL.md](PLAN-GAYA-VISUAL.md).

**Keempatnya dibuat 1 Januari 2027, menunggu penilaianmu.**
- **Nomor 1.** Gelap lembut di kaki benda dilebarkan keluar. Dulu sebagian besar tertutup bendanya sendiri. Benda di atas teras juga kebagian: pot, bangku, dan kaki tembok depan.
- **Nomor 2.** Tokoh mendapat cahaya tepi dari langit, yang menguat saat senja dan malam. Garis tepinya gelap dan tipis, sekitar 1 sampai 2 piksel. Dihitung di shader tokoh, jadi tidak menambah draw call. Garisnya hilang pelan antara 9 dan 22 meter.
- **Nomor 3 dan 4.** Lihat tahap 6 dan 4 di PLAN-GRAFIS. Di Setelan Lanjutan ada dua baris baru: "Kabut dan berkas cahaya" dan "Permukaan benda".
- **Tambahan.** Kaki gunung larut ke kabut dan warnanya lebih halus. Tebing tegak di kawah gunung kecil hilang. Lampu jalan menyala di jalan raya dekat pasar dan di halte. Tanah pasar dan lapangan punya jejak roda, tapak kaki, dan kerikil (Sedang dan Tinggi). Tepi pasar ditumbuhi sedikit rumput di semua tingkat.

Hasil ukur di PC, 1920 x 1080, rata-rata enam tempat dan empat jam. Angkanya dari dua kali ukur bergantian, diambil yang paling cepat:

| Tingkat | Sebelum | Sesudah | Draw call | Segitiga (ribu) |
|---|---|---|---|---|
| Irit | 5,0 ms | 4,5 ms | 118 jadi 119 | 301 jadi 302 |
| Rendah | 6,0 ms | 5,3 ms | 173 jadi 174 | 481 jadi 479 |
| Sedang | 6,9 ms | 6,9 ms | 283 jadi 287 | 829 jadi 832 |
| Tinggi | 7,4 ms | 8,9 ms | 315 jadi 318 | 1016 jadi 1002 |

Angka ini goyang sekitar 2 ms karena program lain ikut jalan, jadi turunnya Irit dan Rendah bukan penghematan sungguhan. Saat efeknya dinyalakan dan dimatikan bergantian di tempat yang sama, tambahannya di Tinggi 0,3 ms di gang sore dan 1,1 ms di sawah pagi. Fps saat bermain dan beban di HP belum diukur lagi.

## Urutan dan paralel

| Urutan | Tahap | Bisa paralel dengan |
|---|---|---|
| 1 | 0, alat ukur | Semua |
| 2 | 1, perbaikan murah | 2 |
| 2 | 2, setelan lanjutan | 1 |
| 3 | 3, tokoh dan pohon jauh | 4 |
| 3 | 4, khusus HP | 3 |
| 4 | 5, tenaga sisa | Sesudah semuanya |

Saran, 1 Januari 2027, sesudah PC terbukti 120 fps di Tinggi: uji HP dulu, lalu penghematan (tahap 3 dan 4), baru grafisnya dinaikkan (tahap 5). Tahap 2 dan 3 sudah selesai. Sisanya menunggu aba-aba.

## Risiko

| Risiko | Penanganan |
|---|---|
| Pergantian ke papan 2D terlihat | Jarak gantinya dibuat jauh, dan beda saat mendekat dan menjauh |
| Bayangan tersimpan tertinggal dari matahari | Diperbarui tiap beberapa detik, dan langsung saat waktu dilompati |
| Ketajaman otomatis membuat gambar buram | Batas bawahnya 70%, ditambah penajaman |
| Terlalu banyak tombol membingungkan | Paket cepat tetap di atas. Lanjutan tersembunyi sampai dibuka |
| Angka di dokumen ini meleset | Tahap 0 mengukur ulang di layarmu sebelum apa pun diubah |

## Yang perlu kamu putuskan

Sudah diputuskan:
- Selokan cukup memantulkan langit.
- Fps tidak dibatasi, setinggi mungkin.
- Tokoh jauh tetap 3D yang disederhanakan. Pohon jauh boleh 2D.
- Tahap 0 dan 1 dikerjakan sekarang.

Belum diputuskan: kapan tahap 4 dimulai.
