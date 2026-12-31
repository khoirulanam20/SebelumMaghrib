# Plan main bola di lapangan (hari 1)

**Status:** tahap 1 selesai dibuat dan diuji (31 Desember 2026), dan rasanya sudah disetujui. Tahap 2 dan 3 selesai dibuat dan diuji di browser (31 Desember 2026), menunggu penilaian. Tahap 4 tinggal uji dengan tombol sentuh di HP asli. Dimainkan langsung setelah adegan "sandal terbang", sekaligus mengenalkan cara main bola.

## Hasil yang dituju

Farel baru saja dibela Rangga. Tanpa jeda, Rangga mengajaknya main, dan pemain belajar main bola dari ajakan teman, bukan dari daftar tombol. Lamanya sekitar 3 menit. Hari 1 jadi berakhir dengan senang: datang sendirian, ditertawakan, dibela, lalu ikut bikin gol.

Cara mainnya dipakai lagi di pertandingan hari 11, jadi di sini dibuat yang sederhana dulu.

## Alurnya

| No | Bagian | Yang terjadi | Yang dipelajari |
|---|---|---|---|
| 1 | **Diajak main** | Adegan sandal terbang tidak ditutup. Setelah "Aku Rangga", ia mengoper bola ke kaki Farel, kamera turun ke belakang Farel, dan pemain langsung pegang kendali | - |
| 2 | **Giring** | Rangga berlari ke arah gawang dan memanggil. Pemain membawa bola mengikutinya | Bola menempel di kaki saat jalan, lebih gampang lepas saat lari |
| 3 | **Oper** | Rangga minta bola, lalu mengembalikannya. Dua kali berhasil sudah cukup | Ketuk untuk mengoper |
| 4 | **Tendang** | Gawang masih kosong. Tendang sampai masuk sekali | Tahan untuk mengumpulkan tenaga, lepas untuk menendang |
| 5 | **Main beneran** | Farel dan Rangga melawan Dafa dan anak bola, ditambah kiper. Dua gol, selesai | Merebut bola: dekati lawan yang membawanya |
| 6 | **Bubar** | Gol terakhir dirayakan. Dafa mengaku kalah dengan gengsi, Rangga pamit, dan misinya selesai | - |

Rizky dan Nabila hanya menonton dari pinggir dan tidak bicara dengan Farel, karena mereka baru berkenalan di hari 3.

Tidak ada kalah. Kalau lawan mencetak gol, mainnya lanjut. Kalau pemain lama tidak mencetak gol, lawan dan kiper pelan-pelan jadi lebih lambat.

## Cara main

| Gerakan | PC | HP |
|---|---|---|
| Lari dan menggiring | W A S D, Shift | Joystick |
| Oper | Ketuk E atau klik kiri | Ketuk tombol aksi |
| Tendang | Tahan, lalu lepas | Tahan tombol aksi, lalu lepas |
| Merebut bola | Dekati lawan | Dekati lawan |

- **Satu tombol saja,** supaya sama gampangnya di HP.
- **Oper** mengarah ke teman yang paling searah dengan hadapan Farel, jadi tidak perlu membidik tepat.
- **Tendangan** mengikuti arah hadap Farel, dengan sedikit bantuan kalau gawangnya sudah di depan. Makin lama ditahan makin kencang. Terlalu lama, bolanya melambung.
- **Sandal ikut terbang** sesekali kalau tenaganya penuh. Lucu-lucuan saja: sandalnya kembali sendiri setelah beberapa detik.
- **Kamera** sedikit lebih tinggi dan jauh, dengan bola dan gawang terlihat.
- **Petunjuk tombol** muncul satu per satu, dan hilang begitu pemain melakukannya.

## Yang perlu dibenahi di lapangan

- **Bola** bisa digiring, dioper, dan ditendang (`src/game/bola.ts`). Saat naik sepeda dan di tendangan pertama cerita, bolanya masih langsung terpental seperti dulu. (Sudah)
- **Jaring gawang** menahan bola dan bergoyang. Setelah sekitar 2,5 detik bolanya digulirkan lagi ke lapangan. (Sudah)
- **Ukuran main:** lapangannya 54 × 38 m, terlalu luas untuk 2 lawan 2. Bagian ini memakai separuh sisi timur, di depan gawang yang ada kipernya. Lapangannya tidak diubah.
- **Bola keluar** dilempar masuk oleh anak terdekat, tidak hilang lalu muncul lagi. Kalau tidak ada anak di sekitar, bolanya menunggu diambil. (Sudah)
- **Teman dan lawan** perlu bisa mengejar bola, mencari tempat kosong, mengoper, dan menendang.

Setelah hari 1, bolanya tetap ada di lapangan dan bisa ditendang bebas. Main lagi bersama Rangga dan Dafa bisa menyusul sebagai kegiatan harian.

## Dialog

Sudah ada rekamannya: Rangga, "Oper! Oper sini!"

Kalimat baru, memakai suara tokoh yang sama. Semuanya sudah direkam.

| Bagian | Kalimat |
|---|---|
| 1 | **Rangga:** "Sekarang main beneran. Kamu satu tim sama aku." |
| 1 | **Farel:** "Tapi tendanganku jelek." |
| 1 | **Rangga:** "Makanya latihan. Bawa bolanya ke sini!" |
| 2 | **Rangga:** "Pelan aja. Kalau lari, bolanya gampang lepas." |
| 3 | **Rangga:** "Nah, gitu. Sekali lagi!" |
| 4 | **Rangga:** "Tuh, gawangnya kosong. Tendang yang kencang!" |
| 4 | **Rangga:** "Pegangin sandalmu!" |
| 5 | **Dafa:** "Dua gol, ya! Yang kalah beliin es!" |
| 5 | **Farel:** "Gol! Gol!" |
| 5 | **Rangga:** "Rebut, Rel! Jangan dilihatin doang!" |
| 6 | **Dafa:** "Aku ngalah. Dia kan anak baru." |
| 6 | **Rangga:** "Besok main lagi. Pakai sepatu, ya." |

## Urutan kerja

1. **Bola dan gawang:** giring, oper, tendang, jaring, dan bola keluar. Bisa dicoba sendirian di lapangan. *Kamu nilai rasanya dulu di sini.*
2. **Belajar bersama Rangga:** bagian 1 sampai 4, menyambung dari adegan sandal terbang. *Selesai dibuat.* Kodenya di `src/game/kegiatan/latihan.ts`. Gol pertama Farel menutup latihannya, lalu langsung menyambung ke 2 lawan 2.
   - Kiper gawang timur mengambil bola yang keluar di belakang gawangnya: lari memutari jaring, memungut, membawa balik ke depan gawang, lalu melempar ke Farel. Kalau tidak ada anak lain yang dekat, dia juga mengambil bola yang keluar di sisi lain.
   - Jaring gawang sekarang padat untuk orang, bukan hanya untuk bola.
3. **2 lawan 2:** lawan, kiper, perayaan gol, dan bagian 6. *Selesai dibuat.* Kodenya di `src/game/kegiatan/tanding.ts`.
   - Farel dan Rangga menyerang gawang timur yang ada kipernya. Gawang mereka sendiri dua pasang sandal di garis tengah, dijaga anak kecil dari pinggir lapangan, jadi kedua tim sama-sama punya kiper. Lebarnya sama dengan gawang bambu, dan kedua kiper menahan bola dengan cara yang sama.
   - Lawan paling banyak mencetak satu gol. Sesudah itu tendangannya selalu melebar, jadi tidak ada kalah.
   - Bola lebih gampang direbut kalau Farel sedang lari. Lawan dan kiper melambat setelah 15 detik tanpa gol.
   - Setelah 75 detik tanpa gol, pertandingannya bisa dilewati dengan menahan tombol aksi.
   - Skornya tersimpan, jadi yang pergi di tengah main melanjutkan dari skor terakhir.
4. **Suara dan HP:** rekam kalimatnya, lalu uji dengan tombol sentuh.

## Selesai kalau

- Dari sandal terbang sampai mulai menggiring tidak ada layar gelap atau kotak dialog.
- Pemain yang belum pernah main bisa mencetak gol tanpa membaca daftar tombol.
- Bagian belajar bisa dilewati dengan menahan E, dan hasilnya sama dengan memainkannya.
- Meninggalkan lapangan atau menutup game di tengah main tidak merusak misinya: Rangga menunggu dan pemain bisa mulai lagi dari bagian terakhir.
- Kalau hari sudah menjelang magrib, mainnya dipersingkat dan anak-anak bubar. Misi tetap selesai.
- Simpanan lama yang sudah menamatkan hari 1 tetap aman dan tidak disuruh mengulang.
- Bola tidak menembus jaring, tiang, atau orang.
- Pemeriksaan otomatis lolos, dan di HP kelancarannya tidak turun dibanding jalan-jalan di lapangan.

## Tambahan: main bola kapan saja

**Status:** sudah dibuat dan dicoba di browser (31 Desember 2026), menunggu penilaian kesulitannya.

**Status: disetujui, belum dikerjakan.** (31 Desember 2026)

Main bola jadi kegiatan bebas, sama seperti mancing dan main kelereng. Sesudah misi hari 1 selesai, Farel bisa main **kapan saja, asal ada anak di lapangan.** Tidak ada batas berapa kali sehari.

| Aturan | Isi |
|---|---|
| **Cara mulai** | Datang ke lapangan, lalu tekan "Main bola". Kalau Farel lewat, anak di sana kadang memanggil atau mengoper bola kepadanya |
| **Kapan** | Selama ada anak di lapangan, dari pagi sampai pukul 17.24, waktu mereka bubar |
| **Kalau kosong** | Tombolnya tidak ada. Bolanya tetap bisa ditendang sendirian |
| **Berhenti** | Berjalan keluar lapangan, kapan saja, tanpa hukuman |
| **Hasil** | Rasa senang naik dan tenaga berkurang. Tidak ada uang |
| **Waktu ada misi** | Kalau lapangan atau anaknya sedang dipakai misi, tidak bisa dulu |

Bentuk mainnya mengikuti jumlah anak yang ada:

| Anak di lapangan | Mainnya |
|---|---|
| **Satu** | Adu tendang: bergantian menendang dan jadi kiper, masing-masing tiga kali |
| **Dua** | Farel dan satu anak rebutan bola, satu lagi jadi kiper. Dua gol, selesai |
| **Tiga atau lebih** | 2 lawan 2 seperti hari 1, dengan kiper kalau orangnya cukup |

- **Timnya tidak selalu sama.** Rangga dan Dafa ikut kalau sedang di lapangan. Selain itu lawannya Ilham, Zaki, dan anak lain yang bergiliran datang ([PLAN-WARGA.md](PLAN-WARGA.md)).
- **Bisa kalah,** tidak seperti di misi hari 1. Kesulitannya tetap seperti sekarang, karena pemilik bilang sudah pas.
- **Dikerjakan di gelombang 3** bersama anak-anak yang bermain di lapangan.
