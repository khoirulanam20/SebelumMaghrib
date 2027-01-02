# Plan: prioritas dan yang bisa paralel

## Gelombang sebelum rilis (1 Januari 2027)

Pemilik ingin semua plan dikerjakan sebelum rilis, dibagi per gelombang supaya bisa paralel. **Status: gelombang 1 sampai 4 selesai dibuat dan diuji di PC. Gelombang 5: cerita (kecuali Atap Bu Tejo) dan warga selesai, grafis dan penghitung pemain belum. Keadaan terakhirnya di [SERAH-TERIMA](SERAH-TERIMA.md).** Kalau berbeda dengan bagian lama di bawah, yang dipakai bagian ini.

Paling banyak empat pekerjaan sekaligus, karena memori komputernya terbatas. Satu gelombang digabung dan diuji dulu, baru gelombang berikutnya mulai.

| Gelombang | Cerita | Warga | Dunia dan grafis | Tampilan dan kegiatan |
|---|---|---|---|---|
| **4** | Alasan menagih utang *(selesai)* | Ketuk rumah tahap 1 sampai 3 *(selesai)* | Sinematik tahap 1 dan 2: cahaya, kabut, daun, awan tipis *(selesai)* | Layar memuat dan jingle *(selesai)* |
| **5** | Misi keping gambar hari 2, aturan ending, Jaga Markas, Atap Bu Tejo | Ketuk rumah tahap 4 dan 5, berbagi jajan, obrolan antar tokoh | Sinematik tahap 4 dan 5: tekstur, rumput, daun gugur, ikatan bambu | Penghitung pemain. *(Menu utama, "Nama baik", info layar ringkas mulai hari 2, dan "Rumah Mbah Kakung" sudah selesai)* |
| **6** | Side quest ringan: Undangan Kerja Bakti, Kurang Satu Pemain, Mobil Balap | Warga ke musala | Lampu malam, kupu-kupu, burung, debu, rumah tidak kembar, dagangan pasar | Bengkel, pilihan sepeda, kesehatan sepeda, keranjang, boncengan |
| **7** | Hari 8 sampai 10 | Side quest sedang: Masak-masakan, Biji Karet, Uji Nyali | Sinematik tahap 3: sudut gelap dan latar buram cutscene | Tantangan Bocil dan koleksi lain |
| **8** | Hari 11 dan 12, misi jalur geng dan jalur jujur | Side quest berat: Mangga Pak RT, Lampu Petromaks | Nuansa prioritas 2: sumur, rental PS, kaset, wartel, warung kopi | Unsur nakal, nyolong saat tutup, mengambil sepeda orang |
| **9** | Hari 13 dan 14, adegan tiga ending | Wudu, salat, TPA sore | Mode Ultimate untuk PC, penghematan khusus HP | Adu panco dan balap sepeda |
| **Penutup** | Berurutan: main dari hari 1 sampai tamat, foto layar memuat diambil ulang, uji di iPhone dan Itel, lalu rilis | | | |

**Sebelum gelombang 5:** [Semua aset senada](PLAN-SENADA.md), mulai dari satu contoh.

**Mulai 2 Januari 2027:** [Detail benda, kamar mandi, dan adegan peralihan](PLAN-DETAIL-BENDA.md). Teksturnya menggantikan tahap 4 sinematik di gelombang 5. Sumur timba dan bilik mandinya dimajukan dari gelombang 8.

**Dua titik rilis yang mungkin**

| Pilihan | Rilis sesudah | Isinya |
|---|---|---|
| A | Gelombang 6 | Cerita sampai hari 7, dengan semua perbaikan tampilan, warga, dan sepeda |
| B | Gelombang 9 | Cerita lengkap 14 hari dengan tiga ending |

**Supaya tidak bertabrakan**

- Kolom Cerita memegang `cerita.ts` dan lakon. Side quest ditulis di berkasnya sendiri.
- Kolom Warga memegang `tetangga.ts`, `suaraOrang.ts`, dan `kalimat.ts`.
- Kolom Dunia memegang `src/render`, `src/world`, dan skrip Blender bangunan.
- Kolom Tampilan memegang `menu.ts`, `hud.ts`, dan `sepeda.ts`.
- `game.ts` dan rekaman suara baru digabung oleh satu orang di akhir gelombang.

**Yang masih menunggu keputusan**

- Hajatan, layar tancap, dan pasar malam tetap disimpan untuk nanti, sesuai keputusan sebelumnya.
- Air sungai dan sawah tetap seperti sekarang, kecuali pemilik minta dicoba.
- Penghitung pemain butuh akun penyimpanan yang dibuat pemilik sendiri.

---

## Susunan lama

Disusun ulang 31 Desember 2026 dari semua plan. **Status: putaran 1 selesai dibuat dan diuji di PC. Putaran 2 (E, F, G, H) juga selesai dibuat dan diuji di PC. Grafis Irit dan Rendah masih perlu dicoba di Itel.**

**Menunggu persetujuan pemilik:** [misi gagal dan timer](PLAN-GAGAL.md), dan [quest serta durasi main](PLAN-DURASI.md).

Dua pekerjaan bisa berjalan bersamaan kalau tidak mengubah berkas yang sama dan tidak saling menunggu. Paling banyak empat sekaligus.

## Prioritas

| Prioritas | Isi | Alasannya |
|---|---|---|
| **1. Wajib sebelum rilis** | Hari 7, uji di Itel, batas wilayah, pengenalan mekanik, perbaikan kecil | Tanpa ini ceritanya terpotong, pemain bingung, atau gamenya tidak jalan di HP |
| **2. Membuat desa hidup, sebelum rilis** | Warga keluar rumah, dua side quest, pemandangan gunung dan awan | Membuat pemain betah sesudah misi. Kalau waktunya mepet, bagian inilah yang boleh menyusul |
| **3. Sesudah rilis** | Hari 8 sampai 14, side quest lainnya, bengkel, hubungan antarwarga, unsur nakal | Menambah isi ke game yang sudah jalan |
| **4. Paling akhir** | Efek grafis, mode Ultimate, wudu dan salat | Dipoles sekali saja sesudah isinya lengkap |

## Sebelum rilis pertama

### Putaran 1: empat sekaligus

| Pekerjaan | Plan | Berkas utamanya |
|---|---|---|
| **A. Hari 7.** Sesudahnya langsung main bebas, tanpa layar "bersambung" | [Hari 7 dan 8](PLAN-HARI-7-8.md), bagian hari 7 | `cerita.ts`, lakon hari 7, jemuran |
| **B. Side quest:** cara menemukannya, Mancing Bareng Rizky, Barang Hilang | [Mulai misi](PLAN-MULAI-MISI.md) tahap 2, [Side quest](PLAN-SIDE-QUEST.md) | `misi.ts`, `kali.ts`, berkas side quest sendiri |
| **C. Warga:** keluarga bergiliran, anak di lapangan, pedagang pulang | [Warga keluar](PLAN-WARGA-KELUAR.md) | `tetangga.ts`, `penjagaTempat.ts`, `bolaWarga.ts`, `jajan.ts` |
| **D. Batas wilayah dan pemandangan** | [Batas peta](PLAN-BATAS-PETA.md) | Langit, gunung, dan ujung peta di `src/world`, `player.ts` |

**Supaya tidak bertabrakan**

- Side quest ditulis di berkasnya sendiri, bukan di `cerita.ts`, karena berkas itu dipakai hari 7.
- Mbah Karso di teras diurus pekerja B. Pekerja C tidak memindahkannya.
- Selama hari 7, warga lain tidak lewat di depan rumah Bu Tejo.
- Perubahan di `game.ts` dan daftar rekaman suara digabung oleh satu orang.

**Bersamaan, oleh pemilik:** mencoba versi terbaru di Itel. Versi itu perlu di-push dulu. Kalau masih hitam, bisu, atau berat, perbaikannya didahulukan, dan C menunggu.

### Putaran 2: E, F, dan G sekaligus, lalu H

| Pekerjaan | Plan | Kenapa menunggu |
|---|---|---|
| **E. Pengenalan mekanik** hari 1 dan 2, dan halaman "Yang belum lengkap" di Buku Tulis | [Tutorial](PLAN-TUTORIAL.md) tahap 1 dan 2, [Koleksi](PLAN-KOLEKSI.md) | Mengubah `cerita.ts` dan Buku Tulis, sama dengan A dan B |
| **F. Perbaikan kecil:** kamera layangan, halaman Kredit, sekitar 130 kalimat tanpa suara (rencana barunya menunggu "mulai"), dan daftar temuan di bawah tabel | [Dialog](PLAN-DIALOG.md) | Tidak menunggu siapa pun. Boleh mulai lebih awal begitu ada tempat kosong |
| **G. Detail mobil dan motor:** kaca tembus pandang dengan setir, jok, dan sopir sungguhan; lampu, spidometer, kabel, dan celana pengendara motor | [Visual](PLAN-VISUAL.md) nomor 7 dan 8 | Berkasnya sendiri (`bentukKendaraan.ts`). Isi mobil hanya digambar saat dekat |
| **H. Empat tingkat grafis yang benar-benar beda** di Setelan, sekaligus meringankan pemandangan luar | [Grafis](PLAN-GRAFIS.md) | Sesudah G, karena detail mobil ikut diatur per tingkat. Selesai sebelum diuji di Itel |

**F dan tiga usul di bawah sudah dibuat (31 Desember 2026):** semua temuan, 43 rekaman baru, tombol berhenti main, petunjuk keadaan di dekat Pak RT, cara memegang benda, serta kaki dan benda yang menapak tanah. **G sudah dibuat:** kaca, sopir, setir, jok, dan lampu.

**Perbaikan tambahan (31 Desember 2026):** Mas Yanto dan kendaraan tidak lagi saling menunggu di jalan menuju pangkalan, dan ukuran kegiatan berupa lingkaran berikon di semua kegiatan.

Temuan yang masuk F (31 Desember 2026):

1. Pembeli menerima barangnya di dalam kresek, lalu tiba-tiba ia memegang gulanya tanpa kresek. Seharusnya kreseknya dibawa sampai ia pergi.
2. Mbah berjalan menembus galon. Seharusnya ia memutarinya.
3. Hari 3: kalau sampai di benteng sebelum jam 9, Nabila belum ada, lalu tiba-tiba berdiri di sana begitu adegannya mulai. Ia masih di halaman rumahnya. Seharusnya ia sudah di benteng sebelum Farel sampai.
4. Hari 6: Rangga tiba-tiba berdiri di depan warung waktu adegan "nama kedua" mulai, padahal sebelumnya ia di lapangan. Seharusnya ia datang berjalan.
5. Hari 5: sesudah adegan "sekarang punya kamu", Rizky yang berdiri di dekat Farel berpindah sekitar 14 meter dalam sekejap. Seharusnya ia berjalan ke tempat latihan.
6. Di luar misi, ucapan Rizky hampir selalu "Rel! Mancing, yuk!", juga waktu ia sedang di benteng. Perlu beberapa kalimat lain menurut tempat dan jamnya, dengan suara yang sama.

**Membatalkan kegiatan (disetujui dan sudah dibuat):** sebelumnya caranya berbeda-beda, dan sebagian tidak bisa dibatalkan.

| Kegiatan | Cara berhenti sebelumnya |
|---|---|
| Mancing biasa | Tekan tombol jalan. Tidak bisa waktu ikannya sudah tersambar |
| Main bola, latihan, tanding | Keluar jauh dari lapangan |
| Jaga warung di luar misi | Bilang "Sudah dulu, Mbah" ke Mbah |
| Layangan | Gulung benangnya sampai pendek, lalu sentak |
| Kelereng dan adu keping gambar | Tidak bisa, harus sampai selesai |

Usulnya satu cara untuk semua: tahan satu tombol "Berhenti main" sekitar satu detik, dan tombolnya selalu tertulis di layar. Farel berdiri dan pamit dulu, tidak langsung hilang. Berhenti di tengah taruhan kelereng atau keping gambar dihitung menyerah. Di dalam misi, langkahnya diulang dari awal kegiatan itu.

**Cara memegang benda (disetujui dan sudah dibuat):** sebelumnya, letak bendanya mengikuti telapak tangan, tetapi kemiringannya mengikuti badan. Jadi waktu tangannya berputar, bendanya tidak ikut.

| Benda | Yang terjadi | Usul |
|---|---|---|
| Buku utang | Satu-satunya yang mencoba mengikuti tangan, tetapi hitungannya bisa berbalik arah. Sampai 173 derajat dalam satu gambar | Arahnya dikunci ke telapak, tidak dihitung ulang dari nol tiap gambar |
| Sandal, uang, kaleng, bulu, pulpen | Tetap tegak sementara tangannya berputar, melenceng 70 sampai 120 derajat | Ikut telapak, dengan pegangan sendiri untuk tiap benda |
| Jajan | Kemiringannya memakai angka tetap, bukan arah tangan | Ikut telapak, dan ujungnya diarahkan ke mulut waktu digigit |
| Garam, gula, kantong ikan, jeriken | Memang menggantung, jadi tetap tegak itu benar | Cukup jarinya dirapatkan ke pegangannya |

### Putaran 3: berurutan, tidak bisa paralel

1. Semuanya digabung, lalu dimainkan dari hari 1 sampai 7.
2. Diuji di iPhone dan Itel. Kalau aman, warga di luar rumah naik dari 10 ke 12.
3. Rilis, sesudah pemilik menyetujui.

## Sesudah rilis

Setiap putaran satu paket cerita, ditemani isi kampung yang tidak memakai berkas yang sama.

| Putaran | Cerita | Isi kampung | Kendaraan dan lainnya |
|---|---|---|---|
| **4** | [Hari 8](PLAN-HARI-7-8.md) | Side quest ringan: Undangan Kerja Bakti, Kurang Satu Pemain, Mobil Balap | Keranjang, boncengan, dan bengkel ([Sepeda](PLAN-SEPEDA.md)) |
| **5** | [Hari 9 dan 10](PLAN-HARI-9-10.md) | Side quest sedang: Masak-masakan, Biji Karet, Uji Nyali | Tokoh bersepeda, lalu mengambil sepeda orang |
| **6** | [Hari 11 dan 12](PLAN-HARI-11-12.md) | Berbagi jajan dan hubungan antarwarga ([Warga](PLAN-WARGA.md) tahap 2C dan 6) | Adu panco dan balap sepeda ([Ekonomi](PLAN-EKONOMI.md)) |
| **7** | [Hari 13 dan 14](PLAN-HARI-13-14.md) | Side quest berat: Mangga Pak RT, Lampu Petromaks | Nakal, nyolong saat tutup, dan Kaleng Mbah ([Warung](PLAN-WARUNG.md) tahap 4) |

**Rilis kecil boleh sesudah setiap putaran,** jadi pemain mendapat hari baru sedikit demi sedikit.

## Paling akhir

1. Gerak berbobot dan tampilan seragam ([Poles](PLAN-POLES.md) tahap 2 dan 3).
2. Meringankan game (tahap 4). Ini dimajukan kalau hasil uji di Itel jelek.
3. Efek grafis, hujan, dan mode Ultimate untuk PC (tahap 5 dan [Grafis](PLAN-GRAFIS.md)).
4. Wudu dan salat ([Salat](PLAN-SALAT.md)), sesudah Chapter 1 selesai.

## Yang sudah selesai

- **Cerita** hari 1 sampai 6, cutscene, dan kejaran Mas Yanto.
- **HUD, tas, Buku Tulis,** warung, chiki, keping gambar, layangan, dan main bola kapan saja.
- **Warga:** nama, rumah, watak, penjaga tempat, dan kamar Mbah.
- **Ayam dan kerja kecil,** belajar sepeda, serta badan, baju, dan tangan berjari.

## Aturannya

- **Semua yang sudah jadi di-commit dulu.** Setiap pekerja bekerja di salinannya sendiri, dan salinan itu hanya berisi yang sudah di-commit.
- **Uji di browser bergantian,** karena memori komputernya hanya cukup untuk satu game tambahan.
- **Satu putaran digabung dan diuji** sebelum putaran berikutnya dimulai, lalu berhenti sampai pemilik bilang lanjut.

## Keputusan pemilik (31 Desember 2026)

- Prioritas dan pembagian di atas disetujui, dan putaran 1 dimulai.
- Warga: 24 orang dulu. Gerobak ditinggal dengan terpal, kecuali sepeda es yang dibawa pulang.
- Hari 7, tiga kalimat diganti: alasan cucian sepi bukan karena hujan, "uang berasnya", dan "Duduk dulu, Nak".
- Suara Pak Supri memakai Asad. Barang Hilang terbuka sesudah Farel punya sepeda.
- **Detail mobil dan motor masuk putaran 2.**
