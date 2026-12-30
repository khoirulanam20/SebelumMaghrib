# Plan: Occlusion Culling

Tujuan: benda yang tertutup bangunan tidak ikut digambar, supaya desa 39 rumah dan kota tetap ringan. Tampilan dan quest tidak berubah.

## Status (30 Desember 2026)

**Tahap 1, 2, dan 5 sudah jadi.** Occlusion (tahap 2) cara kerjanya benar, tapi hematnya kecil. Hemat besar datang dari bayangan (tahap 5) dan nanti dari tahap 4.

Perintah saat `npm run dev`:

| Alamat | Guna |
|---|---|
| `?ukur` | Tabel beban di 12 titik, tanpa dan dengan occlusion |
| `?ukur=cek` | Memutar kamera 360 derajat di 12 titik dan membandingkan gambarnya piksel demi piksel. Jalankan tiap ada bangunan baru |
| `?occlusion=mati` | Mematikan occlusion |
| `?occlusion=lihat` | Menampilkan peta kedalaman dan jumlah benda yang dibuang |

Hasil tahap 2 di peta baru, sebelum tahap 5, tanpa > dengan occlusion:

| Titik | Draw call | Segitiga (ribu) | Bagian bayangan (ribu) | Waktu per frame (ms) | Biaya culling (ms) |
|---|---|---|---|---|---|
| Depan rumah | 374 > 365 | 1.048 > 1.041 | 590 | 6,7 > 5,8 | 0,2 |
| Tengah gang | 514 > 472 | 1.241 > 1.189 | 608 | 4,8 > 4,8 | 0,3 |
| Mulut gang | 584 > 574 | 949 > 946 | 520 | 4,7 > 4,8 | 0,1 |
| Depan warung | 495 > 469 | 1.127 > 1.091 | 519 | 5,9 > 5,8 | 0,2 |
| Jalan desa | 346 > 335 | 909 > 893 | 520 | 4,7 > 4,4 | 0,1 |
| Lapangan | 331 > 330 | 625 > 625 | 380 | 4,1 > 3,7 | 0,0 |
| Kali | 301 > 289 | 706 > 706 | 305 | 3,4 > 3,8 | 0,2 |
| Sawah | 216 > 214 | 616 > 616 | 256 | 2,8 > 3,5 | 0,2 |
| Depan mall | 91 > 87 | 316 > 307 | 123 | 3,0 > 3,8 | 0,4 |
| Dalam mall | 71 > 70 | 284 > 284 | 120 | 2,8 > 3,9 | 0,2 |
| Jalan kota | 89 > 84 | 335 > 330 | 148 | 3,1 > 3,3 | 0,5 |
| Ruko | 72 > 60 | 336 > 292 | 141 | 2,5 > 2,8 | 0,5 |

Selisih waktu di bawah 1 ms masih dalam rentang goyangan antar-pengukuran.

Yang berbeda dari rencana di bawah:

- **Petak kota tetap 60 m.** Petak 20 m sudah dicoba: draw call depan mall naik dari 87 ke 152 dan ruko dari 60 ke 108, sedangkan segitiganya hanya turun 3 sampai 10%.
- **Warung tidak menjadi penutup.** Papan dindingnya bercelah, jadi Bu Tini sedikit terlihat dari belakang.
- **Benda didaftarkan otomatis** dari isi scene saat game mulai, jadi `game.ts`, `vehicles.ts`, `activities.ts`, dan `sky.ts` tidak perlu diubah. Benda yang ditambahkan setelah itu selalu digambar.
- **Pemeriksa membandingkan gambar jadi**, bukan warna unik, supaya bayangan ikut diperiksa.

### Tahap 5: bayangan (30 Desember 2026)

Segitiga untuk bayangan turun 56 sampai 73%, dan gambarnya praktis sama. Target "paling banyak sepertiga" tercapai di 9 dari 12 titik. Tiga sisanya 34 sampai 37%. Diukur dengan tata letak tahap F dan tumbuhan baru, occlusion menyala, sebelum > sesudah:

| Titik | Segitiga bayangan (ribu) | Total segitiga (ribu) | Draw call | Porsi bayangan |
|---|---|---|---|---|
| Depan rumah | 618 > 269 | 1.078 > 729 | 395 > 326 | 37% |
| Tengah gang | 631 > 272 | 1.229 > 873 | 481 > 392 | 31% |
| Mulut gang | 550 > 234 | 1.020 > 697 | 629 > 482 | 34% |
| Depan warung | 538 > 230 | 1.160 > 852 | 506 > 376 | 27% |
| Jalan desa | 529 > 216 | 933 > 620 | 395 > 304 | 35% |
| Lapangan | 392 > 150 | 695 > 453 | 377 > 221 | 33% |
| Kali | 321 > 103 | 902 > 684 | 341 > 278 | 15% |
| Sawah | 313 > 105 | 823 > 615 | 226 > 256 | 17% |
| Depan mall | 129 > 48 | 335 > 254 | 107 > 169 | 19% |
| Dalam mall | 120 > 46 | 285 > 211 | 84 > 136 | 22% |
| Jalan kota | 150 > 41 | 335 > 226 | 114 > 167 | 18% |
| Ruko | 139 > 43 | 332 > 236 | 87 > 145 | 18% |

- **Benda diam** punya mesh bayangan sendiri (`src/render/bayangan.ts`): hanya posisi, digabung per petak 16 m lintas bahan, dan disederhanakan. Mesh ini hanya ada di layer bayangan. Benda baru yang ditambahkan lewat `Builder` ikut otomatis.
- **Tumbuhan** (`tumbuhan.ts`): batang dan tajuk ikut disederhanakan. Helai daun berlubang tetap utuh karena bayangannya butuh tekstur, hanya digabung per petak.
- **Rumah** memakai model `_jauh` untuk bayangan, juga saat dekat.
- **Budi** memakai versi sederhana saat bayangan digambar: 66 ribu menjadi 2,4 ribu segitiga.
- **Benda bergerak setinggi 1,2 m atau kurang** (kepiting, ayam, kucing) tidak membuat bayangan kalau lebih dari 22 m dari kamera.
- **Kota menambah 50 sampai 60 draw call dan sawah 30**, karena petak bayangannya lebih kecil. Totalnya masih jauh di bawah 450.
- **Mulut gang masih 482 draw call**, di atas batas 450. Sebelumnya 629. Bagian bayangannya 165, sisanya dari kamera, jadi harus diturunkan di tahap 4. Setelah kepiting dibentuk ulang (`1e38e7f`) angkanya naik lagi menjadi 733: tiap kepiting terdiri dari 33 mesh terpisah, dan ada 16 ekor. Bagian yang tidak bergerak perlu digabung menjadi satu mesh.
- **Waktu muat bertambah sekitar 0,5 detik** untuk menyederhanakan mesh.
- **Bayangan tersimpan** (hanya diperbarui saat matahari atau pemain bergeser) belum dibuat, karena belum diperlukan.

## Kesimpulan

1. **Occlusion culling layak dibuat, tapi tidak cukup sendirian.** Efeknya besar untuk warga di balik bangunan dan untuk kota. Di gang kampung, efeknya ke bangunan kecil.
2. **Beban terbesar sekarang adalah warga dan bayangan.** Di titik terberat, warga, hewan, dan kendaraan memakai 762 dari 880 draw call. Bayangan memakai sekitar separuh segitiga.
3. **Teknik yang dipilih: occlusion di CPU dengan kotak penutup sederhana.** Purwarupanya sudah dicoba di game ini.

## Yang sudah ada

Three.js otomatis melewati benda di luar pandangan kamera (*frustum culling*), dan dunia sudah dipotong per petak 60 m. Yang belum ada adalah pengecekan "di dalam pandangan, tapi tertutup benda lain".

## Hasil pengukuran

Diukur 30 Desember 2026, layar 1400 x 800, RTX 3050. Dunia saat itu berisi tahap 3 yang masih dikerjakan, jadi angkanya akan bergeser.

### Beban sekarang

| Titik | Draw call | Tanpa warga, hewan, kendaraan | Segitiga | Bagian bayangan | Waktu per frame |
|---|---|---|---|---|---|
| Depan rumah | 587 | 96 | 1.204 ribu | 686 ribu | 7,6 ms |
| Tengah gang | 709 | 139 | 1.583 ribu | 679 ribu | 6,0 ms |
| Gang ke jalan besar | 898 | 132 | 1.496 ribu | 722 ribu | 6,0 ms |
| Depan warung | 880 | 118 | 1.490 ribu | 728 ribu | 7,1 ms |
| Lapangan | 545 | 76 | 880 ribu | 668 ribu | 4,8 ms |
| Sawah | 232 | 129 | 720 ribu | 375 ribu | 3,8 ms |
| Kota | 303 | 55 | 345 ribu | 138 ribu | 3,6 ms |

Di komputer ini game masih di bawah 16,7 ms (batas 60 fps). Tetapi target di `PLAN-KAMPUNG.md` (450 draw call, 750 ribu segitiga) sudah terlewati sekitar dua kali lipat di gang. Laptop biasa dan HP belum diuji.

### Yang bisa dihemat occlusion

"Purwarupa" adalah kotak penutup di CPU. "Batas atas" adalah semua yang tidak menyumbang satu piksel pun, jadi tidak ada teknik yang bisa lebih baik dari itu. Dunia dipotong per 20 m, tanpa bayangan dan tanpa tanah.

| Titik | Segitiga dunia dalam pandangan | Dibuang purwarupa | Batas atas |
|---|---|---|---|
| Depan rumah | 234 ribu | 1 ribu | 13 ribu |
| Tengah gang | 556 ribu | 8 ribu | 98 ribu |
| Gang ke jalan besar | 230 ribu | 2 ribu | 57 ribu |
| Depan warung | 409 ribu | 10 ribu | 39 ribu |
| Lapangan | 36 ribu | 0 | 4 ribu |
| Sawah | 110 ribu | 4 ribu | 17 ribu |
| Kota, depan mall | 34 ribu | 7 ribu | 16 ribu |
| Kota, menghadap ruko | 34 ribu | **30 ribu** | 33 ribu |

- **Warga:** di depan warung, 10 dari 16 warga, hewan, dan kendaraan tertutup, yaitu 266 dari 396 mesh. Di titik lain paling banyak satu yang terbuang.
- **Ketepatan:** tidak ada satu pun petak dunia yang salah dibuang. Ada satu warga yang salah dibuang di sekitar warung (lihat Risiko).
- **Biaya:** sekitar 0,3 sampai 1,4 ms per frame, sekali tercatat 2,3 ms. Kodenya belum dioptimalkan.

**Kenapa kecil di kampung:** tembok gang hanya 1 m, rumahnya satu lantai, dan pohon menyembul di atas atap. Model yang berat justru yang dekat dan memang terlihat. Peta baru (`PLAN-TATA-LETAK.md`) mungkin lebih menguntungkan karena gangnya berbelok dan rumahnya lebih banyak, tapi ini belum diukur.

### Ukuran petak lebih berpengaruh

Memotong dunia dari 60 m menjadi 20 m membuat frustum culling bawaan jauh lebih efektif:

| Titik | Segitiga dalam pandangan, petak 60 m | Petak 20 m | Jumlah potongan |
|---|---|---|---|
| Depan rumah | 436 ribu | 234 ribu | 32 menjadi 93 |
| Tengah gang | 733 ribu | 556 ribu | 103 menjadi 292 |
| Gang ke jalan besar | 552 ribu | 230 ribu | 77 menjadi 201 |
| Depan warung | 570 ribu | 409 ribu | 69 menjadi 188 |

Potongan lebih kecil berarti draw call bertambah. Karena itu jumlah mesh warga harus turun lebih dulu.

## Teknik yang dibandingkan

| Teknik | Kelebihan | Kekurangan | Keputusan |
|---|---|---|---|
| **Kotak penutup di CPU** | Hasil di frame yang sama, tidak menunggu GPU, bisa dites | Penutup harus didaftarkan | **Dipakai** |
| Occlusion query di GPU | Tidak perlu daftar penutup | Hasil terlambat minimal satu frame, jadi benda bisa muncul mendadak saat kamera berputar. `occlusionTest` milik Three.js hanya ada di `WebGPURenderer`, sedangkan game ini memakai `WebGLRenderer` | Tidak |
| Daftar terlihat yang dihitung sebelumnya (PVS) | Paling murah saat bermain | Harus dihitung ulang tiap peta berubah, dan peta masih sering berubah | Tidak sekarang |
| Ruangan dan pintu (*portal*) | Sangat efektif di dalam bangunan | Tidak cocok untuk area terbuka | Tidak dipakai. Interior rumah Budi dan musala digambar di layer sendiri, jadi dunia luar tidak ikut digambar (`src/world/ruang.ts`) |

## Cara kerjanya

Setiap frame, setelah kamera bergerak dan sebelum menggambar:

1. Badan bangunan digambar sebagai kotak ke peta kedalaman kecil, 256 x 144, di CPU.
2. Setiap benda diwakili kotak pembungkusnya. Kalau seluruh kotak itu ada di belakang penutup, benda dilewati.
3. Semua pembulatan condong ke "terlihat". Kalau ragu, benda tetap digambar.

**Bayangan harus tetap ada.** `visible = false` ikut menghapus bayangan, sehingga bayangan rumah di belakang kamera atau di balik tembok akan hilang mendadak. Solusinya memakai *layer*: layer 0 untuk kamera, layer 1 untuk bayangan. Benda tertutup hanya dilepas dari layer 0. Ini sudah dicoba di Three.js 0.188: 8 mesh Budi hilang dari kamera, bayangannya tetap tergambar.

### Perubahan kode

| Berkas | Perubahan |
|---|---|
| `src/render/occlusion.ts` (baru) | Peta kedalaman, penggambar kotak, dan tes kotak pembungkus. Tanpa Three.js, supaya bisa dites sendiri |
| `src/render/culling.ts` (baru) | Daftar benda yang dites, pengaturan layer, dan angka statistik |
| `src/world/builder.ts` | Fungsi `occlude(...)` di samping `collide(...)`, dan ukuran petak baru |
| `gang.ts`, `props.ts` | Mendaftarkan penutup untuk rumah, warung, rental, musala, sekolah, ruko, gedung, dan mall |
| `game.ts`, `vehicles.ts`, `activities.ts` | Mendaftarkan warga, kendaraan, dan hewan dengan kotak pembungkus tetap |
| `sky.ts` | Layer 1 aktif di kamera bayangan |
| `main.ts` | Memanggil culling sebelum `renderer.render` |

Penutup **tidak diambil dari `colliders`**. Collider warung dan pos ronda dianggap padat, padahal bagian depannya terbuka.

## Tahapan

Tiap tahap berakhir dengan game yang bisa dimainkan.

### 1. Alat ukur
- Panel khusus pengembangan: draw call, segitiga, bagian bayangan, waktu, dan jumlah benda yang dibuang.
- Titik uji tetap: sembilan titik dari pengukuran ini.
- Pemeriksa kebenaran: setiap benda digambar dengan warna unik, lalu dicocokkan dengan keputusan culling.

**Selesai kalau:** satu perintah menampilkan tabel "Beban sekarang" untuk semua titik.

### 2. Occlusion untuk warga dan kota
- `occlusion.ts`, `culling.ts`, dan layer bayangan.
- Penutup untuk semua bangunan padat. Petak kota diperkecil menjadi 20 m.
- `?occlusion=mati` untuk membandingkan, dan tampilan peta kedalaman untuk mencari kesalahan.

**Selesai kalau:** di sembilan titik dan saat kamera diputar 360 derajat tidak ada benda terlihat yang dibuang, bayangan tidak berubah, dan biayanya di bawah 1 ms.

### 3. Warga lebih ringan
- Dikerjakan bersama tahap 4 `PLAN-KAMPUNG.md`. Satu warga sekarang 44 sampai 64 mesh, targetnya paling banyak 8.
- **Wajib ada versi ringan.** Model Budi 66 ribu segitiga, sedangkan warga sekarang 11 sampai 14 ribu. Kalau 12 warga langsung memakai model Budi, totalnya sekitar 790 ribu segitiga sebelum bayangan. Usulan: paling banyak 10 ribu untuk warga dekat dan 2 ribu untuk yang jauh.
- Bagian kendaraan dan hewan yang tidak bergerak digabung.

**Selesai kalau:** depan warung paling banyak 450 draw call.

### 4. Kampung dipotong per kaveling
- Satu rumah beserta halamannya menjadi satu unit yang bisa dibuang, bukan petak kotak.
- Rumah jauh memakai versi ringan (paling banyak 2 ribu segitiga), sesuai `PLAN-TATA-LETAK.md`.
- Rumah sejenis tetap digambar sekaligus. Isi daftarnya diperbarui tiap frame dari rumah yang lolos culling, dengan daftar terpisah untuk bayangan.
- Pagar, pot, dan rumput tidak digambar lagi di jarak jauh.

**Selesai kalau:** seluruh titik uji di bawah 750 ribu segitiga termasuk bayangan, dengan 39 rumah terpasang.

### 5. Bayangan
- Bayangan memakai versi ringan, dan benda kecil yang jauh tidak membuat bayangan.
- Kalau masih berat: bayangan bangunan disimpan dan hanya diperbarui saat matahari atau pemain bergeser cukup jauh.

**Selesai kalau:** bayangan paling banyak sepertiga dari total segitiga.

## Urutan terhadap plan lain

- **Tahap 1 dan 2 bisa dimulai lebih dulu.** Hampir semuanya berkas baru. Yang bersinggungan dengan pekerjaan tahap 3 kampung hanya `builder.ts`, `gang.ts`, `props.ts`, dan `sky.ts`, jadi mulai setelah perubahan itu disimpan di git.
- **Tahap 3** menyatu dengan tahap 4 kampung.
- **Tahap 4** dikerjakan setelah tahap C tata letak dan **sebelum tahap D**, karena tahap D menambah rumah sampai 39.

## Risiko

| Risiko | Penanganan |
|---|---|
| Benda terlihat ikut dibuang. Sudah terjadi sekali di purwarupa, kemungkinan karena penjaga warung berdiri di dalam kotak collider warung | Penutup didaftarkan sendiri, selalu lebih kecil dari dinding aslinya, dan bangunan terbuka tidak didaftarkan. Pemeriksa di tahap 1 dijalankan tiap ada bangunan baru |
| Biaya CPU lebih besar dari hematnya, terutama di HP | Hanya 20 sampai 30 penutup yang terlihat paling besar yang dipakai. Tahap 2 diukur dengan dan tanpa occlusion |
| Penutup lupa diperbarui saat bangunan pindah | Penutup ditulis dalam koordinat bangunan, jadi ikut berpindah dan berputar |
| Rumah versi ringan berganti secara mencolok | Jarak ganti dibuat berbeda saat mendekat dan menjauh |

## Batas analisis ini

- Baru diukur di satu komputer dengan kartu grafis terpisah.
- Posisi warga berubah-ubah, jadi draw call di titik yang sama bisa berbeda beberapa puluh.
- Memuat dan melepas area kota saat pemain jauh (*streaming*) belum dibahas. Itu menghemat memori dan waktu muat, masalah yang berbeda dari occlusion.
