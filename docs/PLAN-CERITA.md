# Plan: Menerapkan Cerita Chapter 1

Memindahkan [CERITA.md](CERITA.md) ke game: 12 misi utama, 10 misi sampingan, timbangan, dan 3 ending. Menggantikan Paket 3 di [PLAN-RDR2-LOKAL.md](PLAN-RDR2-LOKAL.md).

**Status:** Tahap 1 dan Tahap 2 selesai dibuat (30 Desember 2026). Tahap 2 menunggu penilaianmu. Setiap tahap dimulai setelah kamu setuju.

## Yang sudah bisa dipakai

| Bagian | Keadaan sekarang |
|---|---|
| Misi berbasis data (`misi.ts`) | Langkah lurus, misi sampingan, tugas, penanda, checkpoint |
| Dialog dan kamera dialog | Sudah ada. Pilihan bernomor sampai 4 muat untuk semua misi |
| Cutscene (`lakon.ts`), kartu bab, Buku Tulis | Sudah ada, tinggal diisi |
| Simpan di tiga kaleng | Versi 3 |
| Mancing, masak, tangkap yuyu, gol, pasar, angkot | Sudah ada |
| Pemeriksa `npm run cek-misi` | Lolos semua pada 30 Desember 2026 |

Kalau pemain pulang sekitar pukul 19.00, satu hari di game adalah 25 menit bermain. Empat belas hari penuh berarti sekitar 5 jam 50 menit, belum termasuk dialog dan minigame karena jamnya berhenti saat itu. Pemain bisa tidur lebih cepat, jadi target 5 jam masuk akal tanpa mengubah kecepatan waktu.

## Yang harus berubah

1. **Misi belum bisa bercabang.** Setiap langkah hanya punya satu lanjutan, dan dialog misi selalu sama.
2. **Simpanan menolak angka negatif.** `bacaState` menganggap nilai di bawah 0 sebagai data rusak, sedangkan timbangan bisa sampai −100. Kalau terlewat, kaleng pemain di jalur geng tidak bisa dibuka.
3. **Jam 19.00 pemain otomatis tidur.** Akibatnya tidak ada kehidupan malam, dan misi malam (petasan, tahun baru, Uji Nyali, Lampu Petromaks) tidak bisa berjalan.
4. **Tokoh diam di satu tempat selamanya.** Titik bicaranya juga tetap, padahal Rangga dan Rizky muncul di banyak lokasi.
5. **Daftar tokoh ditulis di tiga tempat:** `misi.ts`, `menu.ts`, dan `cek-misi.mjs`.
6. **Pertandingan bola belum ada lawannya.** Yang ada hanya bola, gol, dan satu kiper. Saya sebelumnya menyebut bola lebih cepat dibuat; itu masih benar, tetapi tim lawannya tetap harus dibuat.

## Aturan waktu

Jam tidak pernah berhenti dan pemain tidak dipaksa pulang saat magrib. Akibat pulang malam ada di bagian "Pulang malam" di [CERITA.md](CERITA.md).

- **Misi utama terbuka sesuai harinya** dan masih bisa diselesaikan setelah magrib, kecuali kalau tokohnya sudah pulang.
- **Kalau misi hari itu belum selesai saat Farel tidur,** tanggal cerita tidak maju. Besok paginya misi dilanjutkan dari langkah terakhir. Jadi cerita tidak bisa terlewat, dan malam tahun baru tetap jatuh di hari yang benar.
- **Batas tindakan kecil mengikuti tanggal cerita.** Menunda misi tidak bisa dipakai untuk mengumpulkan poin tanpa habis.
- **Pukul 23.00 hari pasti berakhir.** Farel mengantuk dan dijemput pulang.
- **Misi malam sudah mendapat izin Mbah,** jadi tidak dianggap pulang terlambat.
- **Hari 14 berakhir di ending.** Setelah tamat, pemain bisa kembali ke hari 13 untuk main bebas, atau mulai lagi di kaleng lain.

## Pembaruan tambahan

Permintaan di luar cerita yang dikerjakan sekalian. Daftar ini masih bisa bertambah.

### 1. Jalan dan suara langkah yang lebih natural

Dikerjakan sebelum Tahap 1, karena bisa mengubah kecepatan jalan. Jarak dan waktu misi disetel sesudahnya.

**Status: selesai, versi kedua sudah dicoba dan disetujui.** Versi pertama mengunci telapak di tanah, tapi kakinya terlihat melar dan tidak punya sendi, jadi diganti. Sekarang paha, lutut, dan telapak mengikuti pola langkah orang berjalan dan berlari, dan langkahnya disesuaikan dengan laju supaya geserannya jauh berkurang (tidak nol). Bunyi jatuh saat kaki menapak. Jalan biasa turun dari 3,3 ke 2,4 m/detik, lari tetap 6,2 m/detik. Pemeriksaannya `npm run cek-langkah`. Yang belum: bunyi yang mengikuti alas kaki (sepatu atau tanpa alas).

**Kenapa dulu terlihat menyeret.** Gerak kaki dan laju badan tidak dihitung dari ukuran yang sama:

| | Badan maju per langkah | Jangkauan ayunan kaki | Selisih |
|---|---|---|---|
| Jalan (3,3 m/detik) | 1,12 m | sekitar 0,4 m | hampir 3 kali |
| Lari (6,2 m/detik) | 1,36 m | sekitar 0,7 m | 2 kali |

Sisanya ditempuh dengan meluncur. Selain itu, suara langkah memakai penghitung sendiri, jadi bunyinya tidak selalu jatuh saat kaki menyentuh tanah.

**Cara jalan** (`rig.ts`, `player.ts`)

- Putaran langkah dihitung dari jarak yang benar-benar ditempuh dan panjang kaki, jadi kaki yang menapak diam di tanah.
- Jalan biasa diperlambat dan langkahnya dilebarkan. Dengan kecepatan sekarang, kaki sependek itu harus melangkah sekitar 8 kali per detik supaya tidak meluncur. Angka akhirnya dipilih sambil dicoba.
- Lari mendapat saat melayang di antara dua langkah, bukan jalan yang dipercepat.
- Tumit menapak dulu, lalu telapak, lalu ujung kaki mendorong. Lutut sedikit menekuk saat menahan badan.
- Pinggul naik turun dan bergeser ke kaki yang menumpu. Badan condong saat mulai jalan dan tertahan saat berhenti.
- Kaki mengikuti tinggi tanah di tanjakan dan undakan.
- Warga memakai sistem gerak yang sama, jadi ikut membaik. Orang dewasa memakai panjang kakinya sendiri.

**Suara langkah** (`audio.ts`, `tools/suara.mjs`)

- Bunyi dipicu oleh kaki yang menapak, bukan penghitung terpisah. Kiri dan kanan sedikit berbeda.
- Jalan dan lari memakai rekaman berbeda. (Sudah)
- Rekaman yang sama tidak diputar dua kali berturut-turut. (Sudah)
- Bunyinya mengikuti alas kaki: sandal jepit, sepatu, atau tanpa alas di dalam rumah.
- Rekaman baru untuk tujuh jenis permukaan: aspal, paving dan semen, keramik, tanah, rumput, lumpur, dan air. (Sudah. Aspal dan paving direkam ulang 31 Desember 2026 karena tepukan sandalnya terdengar becek)

**Sumber suara:** semua efek suara, termasuk langkah, sudah dibuat ulang di ElevenLabs. Hanya adzan yang tetap memakai rekaman CC0 dari Freesound. Aturan pemakaian untuk game masih perlu dicek sesuai paket akunmu sebelum game dirilis.

Asal setiap rekaman dicatat di `public/suara/SUMBER.md`.

**Selesai kalau:**

- kaki yang menapak bergeser paling banyak 3 cm per langkah, diukur otomatis saat jalan dan lari;
- bunyi langkah jatuh paling lambat satu frame setelah kaki menapak;
- jalan, lari, belok, berhenti, tanjakan, dan semua permukaan sudah dicoba di browser dan disetujui.

## Tahap 1: Sistem cerita

**Status: selesai dibuat.** Mencobanya: buka `http://localhost:5180/?cerita=contoh`. Misi contoh memakai kaleng terpisah, jadi kaleng pemain tidak tersentuh, dan tidak ikut ke versi rilis.

- Aturannya ada di `timbangan.ts`, `hari.ts`, `tokoh.ts`, dan `misi.ts`; misi contohnya di `dev/contoh.ts`.

Tanpa cerita baru dulu. Semua aturan ditulis sebagai data dan fungsi murni tanpa Three.js, supaya bisa diperiksa tanpa browser dan nanti dipakai multiplayer.

- **State baru:** `timbangan` (−100 sampai +100), `pilih` (misi ke pilihan yang diambil), dan catatan tindakan kecil hari itu.
- **Langkah pilihan:** pertanyaan, 2 sampai 4 opsi, bobot, dialog lanjutan, dan syarat supaya opsi muncul. Syarat dipakai jalan damai.
- **Dialog bervariasi:** ucapan bisa bergantung pada pilihan sebelumnya atau timbangan.
- **Tindakan kecil:** satu fungsi yang menjaga aturan sekali sehari per tindakan dan batas 3 poin per arah.
- **Ending:** satu fungsi yang menerima state dan mengembalikan salah satu dari tiga ending.
- **Hari dan jam:** misi terikat hari, panggilan sebelum azan, pulang malam, dan izin untuk misi malam.
- **Letak tokoh:** daftar tempat tokoh menurut hari dan langkah misi. Titik bicara mengikuti tokohnya.
- **Simpanan versi 3.** Kaleng versi 1 dan 2 berisi cerita lama yang tidak bisa disambung. Kaleng itu tetap terlihat dengan keterangan "cerita lama", dan hanya terhapus kalau pemain sendiri yang menghapusnya.

**File:** `state.ts`, `misi.ts`, `simpan.ts`, `game.ts`, `menu.ts`, `cek-misi.mjs`.

**Selesai kalau:** misi contoh bercabang bisa dimainkan, disimpan, dan dilanjutkan dengan timbangan negatif, dan `cek-misi` lolos.

## Tahap 2: Hari 1 sampai 4

**Status: selesai dibuat, menunggu penilaianmu.** Mencobanya: mulai permainan baru di `http://localhost:5180/`.

- Ceritanya ada di `cerita.ts`, kegiatannya di folder `game/kegiatan/`, cutscene di `lakon.ts` dan `lakonHari2.ts` sampai `lakonHari4.ts`, dan kalimat Buku Tulis di `buku.ts`.
- 296 rekaman dialog dipasang lewat `rekaman.json`. Kalau naskah berubah, `npm run dialog -- --cek` memberi tahu.
- Nama tokoh tetap Farel, jadi isian nama di Cermin dilepas.

Misi 1 sampai 5, dari turun bus sampai Markas Kebun Bambu. **Ini ujian terpenting:** apakah Rangga terasa seru dan menolaknya terasa sulit.

- **Tokoh:** Mbah, Rangga, Rizky, Nabila, Dafa, Mas Yanto. Memakai sistem warga yang ada, dengan sandal beda warna untuk Rangga.
- **Tempat:** benteng kayu di belakang rumah Mbah dan markas geng di kebun bambu dekat pintu air. Warung Bu Tini menjadi Warung Mbah.
- **Kegiatan baru:** menyapu, memberi makan ayam, menjaga warung, dan main kelereng.
- **Tindakan kecil pertama:** menyapa warga dan uang kembalian.
- **Pulang malam:** Mbah memanggil, mencari dengan senter, dan menunggu di depan pintu. Warga dan warung ikut tutup saat malam.
- **Buku Tulis:** satu kalimat setiap malam, mengikuti timbangan.
- **Quest prototipe:** cerita Ibu, Udin, dan Siti dilepas dari jalur utama.

**Selesai kalau:** hari 1 sampai 4 tamat dalam satu kali main, dan ketiga pilihan di markas punya akibat yang terlihat keesokan harinya.

## Tahap 3: Hari 5 sampai 8

Misi 6 dan 7: Buku Utang Mbah dan Rahasia Rangga.

- **Tokoh:** Bu Tejo, dan peran baru untuk Pak RT.
- **Tempat:** rumah Bu Tejo (memakai rumah warga yang ada) dan pangkalan ojek.
- **Kegiatan baru:** mengejar Mas Yanto yang kabur dan bersembunyi.
- **Sikap warga:** sapaan berubah sesuai cara Farel menagih.

**Selesai kalau:** sikap Rangga di hari 8 berbeda untuk ketiga cara memperlakukan Bu Tejo.

## Tahap 4: Hari 9 sampai 14 dan ending

Misi 8 sampai 12.

- **Benteng:** punya tiga keadaan, yaitu utuh, roboh, dan dibangun lagi.
- **Malam petasan dan malam tahun baru:** cutscene dengan suara dan kembang api.
- **Pertandingan bola:** tim kecil dengan lawan sederhana, 3 gol menang. Dasar permainannya dibuat lebih dulu untuk hari 1, lihat [PLAN-BOLA.md](PLAN-BOLA.md).
  - Tempatnya tetap di lapangan yang sekarang, tidak dipindah.
  - Kontrol: lari, oper, dan tendang. Tombol tendang ditahan lebih lama, tendangannya makin kencang.
  - Kalau menendang terlalu keras, sesekali sandalnya ikut terbang.
  - Aturan kampung: bola yang masuk got diambil yang menendang, dan pertandingan bubar saat azan magrib.
  - Jaring gawang yang masih bolong dibetulkan, supaya bola tertahan di dalamnya.
- **Perang lumpur:** ketapel, berlindung, dan rebut bendera di sawah kosong. Ini bagian terbesar dari seluruh plan.
- **Tiga ending,** versi jalan damai, dan adegan mobil proyek.

Pertandingan bola dibuat lebih dulu supaya cerita bisa tamat. Perang lumpur menyusul sebagai pilihan kedua.

**Selesai kalau:** ketiga ending dan jalan damai bisa dicapai dari permainan baru.

## Tahap 5: Misi sampingan dan sentuhan akhir

- **Sepuluh misi sampingan.** Undangan, gol, masak, dan mobil balap menyesuaikan yang sudah ada. Enam lainnya baru.
- **Tindakan kecil sisanya,** termasuk mencoret tembok dan memecahkan pot.
- **Dunia bereaksi:** pintu terbuka atau tertutup, uang jajan, dan penjaga markas.
- **Kustomisasi kosmetik:** baju, rambut, dan warna. Nama tetap Farel.
- **Penyetelan bobot** setelah dimainkan utuh.

**Selesai kalau:** satu permainan sampai tamat memakan waktu sekitar 5 jam.

## Pemeriksaan

`npm run cek-misi` diperluas di Tahap 1, lalu mencakup misi baru di setiap tahap:

- semua kombinasi pilihan utama dijalankan sampai tamat, tanpa ada yang macet;
- setiap ending bisa dicapai, dan hasilnya sama dengan tabel di `CERITA.md`;
- jalan damai hanya muncul kalau kedua syaratnya terpenuhi;
- tidur sebelum misi selesai tidak memajukan tanggal dan tidak mengulang batas poin;
- timbangan tidak pernah keluar dari −100 sampai +100;
- simpanan di tengah cabang bisa dibuka lagi dengan isi yang sama.

`npm run cek-peta` dijalankan setiap kali ada tempat baru. Setiap tahap juga dimainkan di browser sebelum dianggap selesai.

## Risiko

| Risiko | Penanganan |
|---|---|
| Interior rumah dan musala belum di-commit, dan menyentuh `game.ts` serta `simpan.ts` | Pekerjaan itu di-commit lebih dulu oleh sesi pemiliknya |
| Plan tata letak juga mengubah `desa.json` | Tempat baru ditambahkan setelah tata letak selesai, satu sesi pada satu waktu |
| `game.ts` makin besar | Logika cerita masuk ke `misi.ts` dan file baru, `game.ts` hanya memanggil |
| Dialog terasa menggurui | Dinilai setelah Tahap 2, sebelum menulis sisanya |

Nama `BUDI` di kode dan `desa.json` dibiarkan karena dipakai peta dan model Blender. Yang diganti hanya tulisan yang terlihat pemain.

## Di luar plan ini

Hujan, gosip dengan saksi, lapar dan tenaga, multiplayer, dan Chapter 2.
