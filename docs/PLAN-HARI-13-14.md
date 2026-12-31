# Plan hari 13 dan 14: Pamitan dan Halte

**Status: plan disetujui, belum dikerjakan.** (31 Desember 2026)

Plan ini merinci misi 11 dan 12 di [CERITA.md](CERITA.md), yaitu penutup Chapter 1. Gaya cutscene, kontrol, dan aturannya sama dengan [PLAN-HARI-5-6.md](PLAN-HARI-5-6.md). Syarat ketiga ending tidak berubah.

## 1. Ringkasan

**Hari 13, Jumat 2 Januari 2004.** Mbah menyuruh Farel berpamitan. Ia bebas berkeliling tanpa penanda. Setiap orang menyambut atau menghindar sesuai perlakuannya selama dua minggu. Ia bisa meminta maaf kepada satu orang. Malamnya, kalau masih ada yang ia sembunyikan, Mbah ternyata sudah tahu.

**Hari 14, Sabtu 3 Januari 2004.** Farel mengemas koper dan berjalan ke halte bersama Mbah. Siapa yang datang mengantar mengikuti ending-nya. Dari jendela bus, ia melihat rombongan mobil proyek masuk ke desa.

**Perkiraan lama:** hari 13 sekitar 6 sampai 12 menit, menurut berapa orang yang didatangi. Hari 14 sekitar 6 menit, ditambah nama pembuat.

### Aturan yang dipegang

- **Kabar pagi** yang mengarahkan Farel ke titik mulai mengikuti [PLAN-MULAI-MISI.md](PLAN-MULAI-MISI.md).
- **Ending sudah ditentukan sejak hari 12.** Yang bisa berubah di hari 13 hanya hangat atau dinginnya perpisahan.
- **Tidak ada ending yang disebut buruk.** Tidak ada nilai, bintang, atau tulisan "gagal".
- **Pemain tidak diberi tahu ada ending lain** sampai nama pembuatnya selesai.
- **Tidak ada ceramah.** Akibatnya terlihat dari siapa yang datang dan bagaimana mereka berdiri.

---

## 2. Hari 13: Keliling sekali lagi

### Langkahnya

| No | Langkah | Tempat | Jam | Yang dilakukan pemain | Cutscene |
|---|---|---|---|---|---|
| 1 | Dikabari Mbah | Halaman rumah | 07.00 | Keluar rumah | **A. Pamitan dulu** |
| 2 | Berpamitan | Seluruh kampung | Sampai 17.30 | **Bebas:** menyapa siapa saja | Adegan pendek di setiap orang |
| 3 | Pulang | Rumah Mbah | 18.00 | Makan malam terakhir | **B. Mbah udah tahu**, atau makan malam biasa |
| 4 | Tidur | Kasur | | | |

- **Tidak ada jumlah yang wajib.** Pemain boleh langsung pulang, atau mendatangi semuanya.
- **Buku Tulis punya halaman "Pamitan",** berisi nama orang yang Farel kenal. Yang sudah didatangi dicoret dengan pulpen. Tidak ada angka dan tidak ada penanda di peta.
- **Orangnya ada di tempat biasanya** menurut jam. Yang belum ketemu pagi hari bisa ditemui sore hari.
- **Sepeda, warung, dan permainan tetap bisa dipakai,** jadi ini juga hari terakhir untuk bersenang-senang.

### A. Pamitan dulu (sekitar 8 detik)

Mbah melipat baju Farel yang kering di teras. **Mbah:** `mbah_11_02`

### Sambutan setiap orang

Farel membuka dengan `farel_11_01`, lalu:

| Orang | Kalau diperlakukan baik | Kalau disakiti |
|---|---|---|
| **Mas Yanto** | `mas_yanto_11_01`. Besok ia mengantar kopernya | `mas_yanto_11_02`. Ia menunduk membetulkan motornya |
| **Pak RT** | `pak_rt_11_01`. Ia menyalami Farel seperti orang dewasa | `pak_rt_11_02`. Kalau Farel menerima suapnya, ia ramah tetapi terburu-buru |
| **Bu Tejo** | `bu_tejo_11_01`. Untuk yang meminta kelonggaran maupun yang berbohong demi dia | `bu_tejo_11_02` |
| **Rangga** | Sedang duduk di dekat benteng atau di dermaga: `rangga_11_01` | Kalau Farel menyebut ibunya di markas, ia melihat Farel dan berbelok ke gang lain |
| **Rizky** | `rizky_11_01` | Kalau pernah dituduh dan Farel belum minta maaf, ia hanya mengangguk |
| **Nabila** | `nabila_11_01` | Sama, tetapi tanpa menoleh |
| **Dafa** | Bersembunyi di balik papan karena tidak mau terlihat sedih | Kalau Farel jujur di hari 10, ia berkata pelan, "Yang waktu itu... kamu bener, sih." (baru `dafa_11_01`) |
| **Mbah Karso** | `mbah_karso_11_01` | Tidak ada |
| **Warga lain** | Satu kalimat pendek menurut wataknya | |

- **Kalau Farel mendatangi Rangga,** pertanyaannya tentang jam bus tidak dijelaskan. Farel menjawab, "Jam sembilan." (baru `farel_11_04`)

### Minta maaf

- **Hanya satu orang,** dan pemain memilih sendiri siapa. Pilihan "Minta maaf" muncul saat menyapa orang yang pernah disakiti.
- **Sebelum menekan,** tulisannya jelas: "Minta maaf (cuma sempat ke satu orang)".
- **Farel:** `farel_11_02`

| Orang | Kapan muncul | Jawabannya |
|---|---|---|
| **Bu Tejo** | Menagih paksa | `bu_tejo_11_03` |
| **Mas Yanto** | Dipermalukan | "Halah, udah. Aku juga yang salah, kabur-kaburan." (baru `mas_yanto_11_03`) |
| **Pak RT** | Utangnya dibongkar, atau namanya disebut di markas | "Ya sudah. Bapak juga belajar dari kamu." (baru `pak_rt_11_03`) |
| **Rizky** | Dituduh | Ia diam lama. "Aku udah nggak marah. Cuma masih kaget." (baru `rizky_11_02`) |
| **Rangga** | Ibunya disebut di markas | "Aku denger. Udah." Ia tidak pergi, dan itu cukup. (baru `rangga_11_02`) |

Ending dan honor tidak berubah. Yang berubah hanya kehadiran atau sikap orang itu besok pagi.

### B. Mbah udah tahu (malam, sekitar 40 detik)

**Muncul kalau** Farel masih menyimpan suap Pak RT atau kebohongan soal utang Bu Tejo dan tidak mengaku di malam hari 7, atau pernah mengambil permen diam-diam di hari 4. Kalau hanya soal permen, yang ditaruh Mbah di meja adalah toplesnya.

| Shot | Yang terjadi | Dialog |
|---|---|---|
| 1 | Selesai makan, Mbah menaruh buku utang di meja, terbuka di halaman yang dicoret Farel | |
| 2 | Farel berhenti mengunyah | |
| 3 | Mbah tidak marah. Ia menggeser gelas teh ke arah Farel | **Mbah:** `mbah_11_01` |
| 4 | Farel menangis | **Farel:** `farel_11_03` |
| 5 | Mbah mengusap kepalanya, dan buku itu ditutup | **Mbah:** "Biar kamu yang milih kapan." (baru `mbah_11_03`) |

**Kalau tidak ada yang disembunyikan,** makan malamnya biasa. Mbah memasak kesukaan Farel dan menaruh lauk terbesar di piringnya tanpa berkata apa-apa.

- **Buku Tulis malam ini:**
  - Tidak ada rahasia: "Aku pamitan ke semua orang yang ketemu. Ternyata banyak juga."
  - Mbah sudah tahu: "Mbah udah tahu dari lama. Yang nungguin ternyata bukan cuma waktu aku pulang malam."
  - Sudah meminta maaf: "Minta maaf itu cuma tiga detik. Yang lama itu jalan ke rumahnya."

---

## 3. Hari 14: Halte

### Langkahnya

| No | Langkah | Tempat | Jam | Yang dilakukan pemain | Cutscene |
|---|---|---|---|---|---|
| 1 | Kemasi koper | Kamar Farel | 07.30 | **Main:** memasukkan barang | **C. Koper** |
| 2 | Jalan ke halte | Rumah ke halte kampung | 08.15 | Berjalan bersama Mbah, sekitar 75 m | |
| 3 | Menunggu bus | Halte | 08.45 | | **D. Perpisahan**, tiga versi |
| 4 | Di dalam bus | Jalan desa | 09.00 | Boleh menoleh ke jendela | **E. Mobil proyek** |

- **Tidak ada batas jam.** Busnya datang saat Farel sampai.
- **Penutupnya tidak bisa terlewat tanpa sengaja.** Tahan E untuk melewati meminta konfirmasi satu kali di hari ini.

### C. Koper (sekitar 40 detik)

- **Caranya:** kopernya terbuka di atas kasur. Ambil barang di sekitar kamar dengan E atau tombol A, dan masukkan.
- **Barangnya sesuai perjalanan pemain,** paling banyak enam: baju, Game Boy, Buku Tulis, dan yang ia punya, misalnya ketapel dari Rangga, kelereng terbaik, tazos, atau mobil balap.
- **Setiap barang memunculkan satu kalimat pendek** di Buku Tulis atau gumaman. Misalnya Game Boy: "Baterainya habis dari hari pertama. Aku baru ingat sekarang." (baru `farel_12_05`)
- **Kopernya tidak mau menutup.** Mbah duduk di atasnya supaya bisa dikunci.

### Jalan ke halte

Mbah berjalan di samping Farel dan membawa payung. Kopernya dibawa Farel, atau Mas Yanto kalau ia berjanji di hari 13.

- **Warga yang dilewati** menyapa atau mengecilkan suara menurut honor. Ini terakhir kalinya terlihat.
- **Kamera lebih tinggi dan lebih jauh dari biasanya,** supaya kampungnya terlihat.
- **Kalimat Mbah** hanya satu, di dekat warung: "Kalau kangen, telepon ke wartel. Nanti Mbah dipanggilin." (baru `mbah_12_05`)

### D1. Pulang Bawa Oleh-oleh (sekitar 60 detik)

| Yang datang | Yang terjadi | Dialog |
|---|---|---|
| **Bu Tejo** | Memberi bungkusan hangat | `bu_tejo_12_01` |
| **Rizky** | Membuka kalengnya dan memilih yang bening. Kalau Farel pernah menuduhnya dan belum meminta maaf, ia hanya berkata `rizky_12_03` | `rizky_12_01` |
| **Nabila** | Mengusap mata | `nabila_12_01` |
| **Warga** | Beberapa tetangga melambai dari seberang jalan | |
| **Farel** | Mencium tangan Mbah | `farel_12_01` |
| **Mbah** | Memegang pipinya | `mbah_12_01`, `mbah_12_04` |
| **Farel** | Dari pintu bus | `farel_12_02` |

**Versi terbaik, lewat jalan damai:** busnya sudah bergerak saat terdengar teriakan.

| Yang terjadi | Dialog |
|---|---|
| Rangga berlari dengan sandal beda warna, membawa potongan papan. Kernet memukul badan bus dua kali, dan busnya berhenti | **Rangga:** `rangga_12_01` |
| Ia menyodorkan papan itu lewat jendela. Papannya berukir huruf F dengan paku, di sebelah huruf R | **Rangga:** `rangga_12_02` |
| Bus berjalan lagi. Rangga berdiri di tengah jalan sampai tidak terlihat | |

Huruf F adalah tambahan yang sudah disetujui.

### D2. Letnan (sekitar 45 detik)

| Yang terjadi | Dialog |
|---|---|
| Geng berbaris dan memberi hormat, lalu bubar mengejar bola sebelum bus datang | **Rangga:** `rangga_12_03`. **Dafa:** `dafa_12_01` |
| Tinggal Mbah dan Farel di halte | **Mbah:** `mbah_12_02`. **Farel:** `farel_12_03` |
| Pamit | **Farel:** `farel_12_01`. **Mbah:** `mbah_12_04` |
| Dari jendela bus, Rizky main kelereng sendirian di pinggir gang | **Rizky:** `rizky_12_02` |

**Kalau Farel pernah menyebut Bu Tejo di markas** dan belum meminta maaf, Rangga tidak datang. Dafa memberi hormat sendirian, dan suaranya mengecil.

### D3. Teman Semua Orang (sekitar 45 detik)

| Yang terjadi | Dialog |
|---|---|
| Semua anak datang dan berdiri di seberang jalan, melambai dengan sopan. Tidak ada yang menyeberang | |
| Nabila memberi buku tamu perpisahan. Isinya penuh nama, tanpa satu pesan pun | **Nabila:** `nabila_12_02`. **Farel:** `farel_12_04` |
| Rizky mengangguk | **Rizky:** `rizky_12_03` |
| Mbah merapikan kerah Farel | **Mbah:** `mbah_12_03`, `mbah_12_04`. **Farel:** `farel_12_01` |

### E. Mobil proyek (semua ending, sekitar 35 detik)

| Shot | Yang terjadi | Dialog |
|---|---|---|
| 1 | Kernet berteriak, pintu bus menutup | **Kernet:** `warga_12_01` |
| 2 | Dari dalam bus. Sawah, kali, dan atap kampung lewat. Pemain boleh menoleh | |
| 3 | Busnya menepi. Tiga mobil proyek berpapasan, masuk ke arah desa | |
| 4 | Lewat kaca belakang, seorang petugas menancapkan patok merah di pinggir sawah | **Petugas:** `warga_12_02` |
| 5 | Farel menoleh, tetapi busnya sudah berbelok. Layar gelap | |
| 6 | "Bersambung ke Chapter 2" | |

Tidak ada penjelasan tentang proyeknya, dan tidak ada tokoh yang membahasnya.

### Sesudah tamat

1. **Halaman terakhir Buku Tulis.** Satu kalimat menurut ending:
   - Pulang Bawa Oleh-oleh: "Tasku lebih berat waktu pulang."
   - Letnan: "Semua orang hormat. Yang kucari malah yang nggak ada."
   - Teman Semua Orang: "Dua puluh nama di buku ini. Aku baca berkali-kali, siapa tahu ada yang kelewat."
2. **Nama pembuat,** dengan gambar pulpen dari kejadian yang pemain alami.
3. **Ringkasan perjalanan:** lima pilihan penting dan apa yang dipilih. Pilihan lain ditulis "…", tanpa isinya.
4. **Menu:** "Main bebas di kampung" atau "Cerita baru".

**Main bebas** membawa pemain kembali ke sore hari 13, dengan barang, uang, sepeda, dan hubungan yang sama. Hari berjalan terus tanpa cerita utama, jadi side quest dan koleksi masih bisa diselesaikan. Kaleng yang sudah tamat diberi tanda kecil.

---

## 4. Benda, gerakan, dan tempat

| Hal | Keadaan |
|---|---|
| Bus, kernet, dan halte | Ada dari hari 1 |
| Duduk di dalam bus dan melihat keluar | Ada dari adegan pembuka. **Perlu diubah** arahnya |
| Koper dan mengemas barang | **Baru** |
| Menuntun koper, mencium tangan, memberi hormat, melambai | Melambai ada. Lainnya baru |
| Buku tamu, bungkusan nasi, papan berukir | **Baru** |
| Mobil proyek dan patok merah | Truk sudah ada di jalan. **Baru:** warna proyek, patok, petugas |
| Halaman "Pamitan" di Buku Tulis | **Baru** |
| Nama pembuat dan ringkasan perjalanan | **Baru** |

---

## 5. Dialog

**Rekaman yang sudah ada dan dipakai semua:** 36 kalimat.

**Kalimat baru, 9 buah,** dengan suara yang sama:

| Kode | Tokoh | Teks | Perlu |
|---|---|---|---|
| `farel_11_04` | Farel | [quietly] Jam sembilan. | 1 |
| `dafa_11_01` | Dafa | [mumbling] Yang waktu itu... kamu bener, sih. | 1 |
| `mas_yanto_11_03` | Mas Yanto | [chuckles] Halah, udah. Aku juga yang salah, kabur-kaburan. | 1 |
| `pak_rt_11_03` | Pak RT | [sighs, warm] Ya sudah. Bapak juga belajar dari kamu. | 1 |
| `rizky_11_02` | Rizky | [softly] Aku udah nggak marah. Cuma masih kaget. | 1 |
| `rangga_11_02` | Rangga | [quietly] Aku denger. Udah. | 1 |
| `mbah_11_03` | Mbah | [gentle] Biar kamu yang milih kapan. | 1 |
| `farel_12_05` | Farel | [softly] Baterainya habis dari hari pertama. Aku baru ingat sekarang. | 1 |
| `mbah_12_05` | Mbah | [warm] Kalau kangen, telepon ke wartel. Nanti Mbah dipanggilin. | 1 |

---

## 6. Tahap pengerjaan

Dikerjakan sesudah hari 11 dan 12 selesai.

| Tahap | Siapa | Isi | Selesai kalau |
|---|---|---|---|
| **1. Fondasi** | Satu orang | Dua misi, sambutan menurut pilihan, minta maaf sekali, tamat, main bebas, pemeriksaan otomatis | Semua gabungan pilihan sampai ke ending yang benar |
| **2A. Hari 13** | Pekerja A | Sambutan, halaman Pamitan, cutscene A dan B | Setiap orang bersikap sesuai perlakuan Farel |
| **2B. Koper dan halte** | Pekerja B | Cutscene C sampai D, tiga ending dan versi terbaiknya | Semuanya bisa diputar lewat menu uji |
| **2C. Penutup** | Pekerja C | Bus, mobil proyek, nama pembuat, ringkasan, main bebas | Menutup game di tengah nama pembuat tidak merusak simpanan |
| **3. Suara dan main penuh** | Satu orang | 9 rekaman, lalu tamat dari hari 1 untuk ketiga ending dan versi terbaik | Semua di bawah terpenuhi |

- Hasil ending sama dengan tabel di `CERITA.md` untuk semua gabungan pilihan dan honor.
- Minta maaf hanya bisa satu kali, dan tidak mengubah honor maupun ending.
- Cutscene B hanya muncul kalau memang ada yang disembunyikan.
- Main bebas tidak pernah memunculkan misi utama lagi.

---

## 7. Keputusan

Semua disetujui pemilik pada 31 Desember 2026.

1. **Papan dari Rangga berukir huruf F di sebelah R** di ending terbaik.
2. **Main bebas sesudah tamat,** kembali ke sore hari 13.
3. **Ringkasan pilihan sesudah tamat,** tanpa membocorkan pilihan lain.
4. **Permen hari 4** yang diambil diam-diam ikut dibuka Mbah di malam hari 13, kalau Farel tidak pernah mengaku.
