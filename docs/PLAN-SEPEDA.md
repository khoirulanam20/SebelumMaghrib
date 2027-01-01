# Plan: Sepeda

Permintaan (31 Desember 2026): sepeda diperlakukan seperti kuda di RDR2. Farel punya sepeda sendiri yang biasa saja, orang lain punya sepeda dengan sifat berbeda, dan sepeda Farel bisa ditingkatkan di bengkel dekat pasar.

**Status: tahap 1 (sifat, ukuran, pemilik, menabrak orang, bel) sudah dibuat, sisanya baru plan.** Angkanya usulan awal. Harga mengikuti patokan uang di [PLAN-EKONOMI.md](PLAN-EKONOMI.md).

## Yang sudah diputuskan pemilik

- **Yang menjadi milik Farel hanya sepedanya sendiri.** Sepedanya biasa saja di awal.
- **Mengambil sepeda orang dihitung mencuri,** seperti mencuri kuda di RDR2. Honor turun hanya kalau ketahuan, dan pemiliknya bisa mengambilnya kembali.
- **Sepeda curian bisa menjadi milik Farel** kalau dibawa ke bengkel dan diubah supaya tidak dikenali.
- **Setiap sepeda punya spek berbeda,** termasuk sepeda Rangga dan Nabila.
- **Tokoh cerita kadang jalan kaki, kadang naik sepeda.**
- **Sampai hari 4 belum ada naik sepeda.**
- **Ada satu misi utama yang memperkenalkan naik sepeda.**
- **Part dan sepeda baru dibeli di bengkel dekat pasar.** Farel harus datang ke sana.

## A. Keadaan sekarang

| Hal | Sekarang | Yang perlu diubah |
|---|---|---|
| Sepeda Farel | Ada di rumah Mbah sejak hari 1 dan langsung bisa dinaiki | Baru muncul di misi pengenalannya |
| Sepeda warga | Semua yang diparkir bisa dipinjam bebas | Masih bisa dinaiki, tetapi dihitung mencuri |
| Bentuk | Sudah ada empat: mini, jengki, BMX, gunung, dengan sembilan warna | Tinggal dibagikan ke pemiliknya |
| Rasa mengayuh | Semua sepeda sama persis: kecepatan, tarikan, dan beloknya | Dibedakan menurut speknya |
| Tokoh cerita | Selalu jalan kaki | Sebagian perjalanan naik sepeda |
| Bengkel | Ruko "BAN & BENGKEL" sudah berdiri di seberang pasar, tetapi hanya pajangan | Dibuka, dengan penjaga dan sepeda contoh |

## B. Spek sepeda

Lima sifat, ditampilkan sebagai batang di bengkel, tanpa angka:

| Sifat | Yang terasa saat dimainkan |
|---|---|
| **Kecepatan** | Laju paling tinggi di jalan lurus |
| **Tarikan** | Cepat atau lambatnya sampai ke laju itu, dan kuat tidaknya menanjak |
| **Handling** (di kode: kelincahan) | Tajamnya belokan, cengkeraman ban, dan cepatnya setang menurut |
| **Ketahanan** | Tidak mudah oleng di tanah, sawah, dan jalan berlubang |
| **Rem** | Pendek atau panjangnya jarak berhenti |

| Sepeda | Bentuk | Kecepatan | Tarikan | Handling | Ketahanan | Rem |
|---|---|---|---|---|---|---|
| **Farel** | Mini tua berkeranjang | ●●○○○ | ●●○○○ | ●●●○○ | ●●○○○ | ●○○○○ |
| **Rangga** | BMX merah | ●●●○○ | ●●●●○ | ●●●●● | ●●●○○ | ●●●○○ |
| **Nabila** | Mini tosca, terawat | ●●●○○ | ●●●○○ | ●●●●○ | ●●○○○ | ●●●○○ |
| **Rizky** | Jengki bapaknya, kebesaran | ●●●●○ | ●●○○○ | ●●○○○ | ●●●○○ | ●●○○○ |
| **Dafa** | Gunung kuning, remnya berdecit | ●●●●○ | ●●●○○ | ●●○○○ | ●●●●○ | ●●○○○ |
| **Pak RT** | Jengki hitam | ●●●○○ | ●●○○○ | ●●○○○ | ●●●●○ | ●●●○○ |

**Sepeda Farel sengaja lambat di awal** (ditegaskan pemilik 31 Desember 2026). Semuanya masih bawaan: gir, rantai, ban, rem, dan setang. Di jalan lurus ia tertinggal dari teman-temannya, dan baru bisa mengejar sesudah part-nya diganti di bengkel. Sekarang laju semua sepeda di game masih sama, jadi pelannya baru terasa sesudah tahap 1.

Seperti kuda di RDR2, sepedanya makin enak dipakai kalau sering dirawat. Ban kempis dan rantai kering membuatnya lebih berat, dan bisa dibetulkan sendiri di rumah.

### Ukuran

Permintaan pemilik (31 Desember 2026): ukuran sepeda dibuat beragam. Sekarang semua bentuk memakai roda dan rangka yang sama besar.

| Ukuran | Dipakai untuk | Yang terasa |
|---|---|---|
| **Kecil** (roda 16 inci) | Sepeda anak kecil di kampung | Tarikan dan handling naik satu, kecepatan turun satu. Lutut Farel terangkat tinggi |
| **Sedang** (20 inci) | Mini Farel dan Nabila, BMX Rangga | Patokan, tanpa tambahan |
| **Besar** (24 inci) | Gunung Dafa | Kecepatan naik satu, handling turun satu |
| **Dewasa** (26 inci) | Jengki Rizky dan Pak RT | Kecepatan dan ketahanan naik satu, tarikan dan handling turun satu. Farel berjinjit waktu berhenti |

- Batang spek di tabel atas **sudah termasuk** pengaruh ukurannya.
- Ukuran melekat pada rangka, jadi tidak bisa diganti di bengkel. Mau yang lebih besar berarti ganti sepeda.
- Dalam satu ukuran, tiap sepeda warga dibuat sedikit berbeda tinggi sadel dan setangnya, supaya tidak seragam.
- **Yang perlu dikerjakan:** kaki harus tetap sampai ke pedal dan tangan ke setang di setiap ukuran. Letak keduanya sekarang satu angka untuk semua sepeda.

### Boncengan

Permintaan pemilik (31 Desember 2026): sepeda yang punya boncengan bisa dipakai membonceng, duduk maupun berdiri.

| Cara | Sepedanya | Posisi yang dibonceng |
|---|---|---|
| **Duduk** | Mini dan jengki, atau gunung yang dipasangi boncengan | Duduk di belakang, tangan memegang baju atau sadel |
| **Berdiri** | BMX, atau gunung yang dipasangi jalu | Berdiri di jalu poros belakang, tangan di pundak yang mengayuh |

- **Membonceng teman:** berhenti di dekatnya, lalu muncul pilihan "Ajak bonceng". Ia naik sendiri. Berhenti lagi untuk menurunkannya.
- **Dibonceng:** Farel juga bisa ikut di belakang kalau temannya yang mengayuh. Pemain bebas melihat sekitar sambil mengobrol.
- **Yang terasa:** tarikan turun satu, jarak mengerem lebih panjang, dan tenaga lebih cepat habis. Kalau berdiri, belokan tajam lebih gampang oleng.
- **Hidup di jalan:** yang dibonceng ikut miring waktu berbelok, menunjuk jalan, bercanda, dan protes kalau lewat jalan berlubang.
- **Kalau jatuh atau menabrak,** keduanya jatuh.
- **Yang mau dibonceng:** Rangga, Nabila, Rizky, Dafa, dan anak kampung yang sudah kenal. Orang dewasa menolak dengan bercanda. Paling banyak satu orang.
- Teman yang sudah harus pulang bisa diantar sampai rumahnya.

### Keranjang

Permintaan pemilik (31 Desember 2026): sepeda yang punya keranjang bisa menyimpan barang, seperti tas pelana kuda di RDR2.

| Hal | Aturannya |
|---|---|
| **Isi** | Empat kotak, terpisah dari enam kotak di tas. Keranjang besar enam kotak |
| **Membuka** | Berdiri di dekat keranjangnya atau berhenti di atas sepeda, lalu pilih "Buka keranjang" |
| **Memindahkan** | Layarnya sama dengan tas, dengan dua deret: tas di atas dan keranjang di bawah. Satu tombol memindahkan barang yang dipilih |
| **Barang besar** | Satu galon, ember, atau paket besar muat di keranjang dan memakai seluruh tempatnya. Tanpa keranjang, Farel harus membawanya jalan kaki |

- **Isinya terlihat:** ikan, plastik jajan, atau paketnya benar-benar tampak di keranjang.
- **Makin penuh, makin berat.** Keranjang penuh mengurangi handling satu.
- **Kalau jatuh,** sebagian isinya tercecer di jalan dan bisa dipungut lagi. Tidak ada yang hilang.
- **Barang penting** seperti senter dan titipan misi tetap di tas, supaya misi tidak macet waktu sepedanya ditinggal.
- **Berganti sepeda:** isi keranjang tetap di sepeda lamanya. Isinya bisa diambil di rumah Mbah.
- Keranjang sepeda orang lain tidak bisa diisi. Mengambil isinya dihitung mencuri, dengan aturan di bagian F.

### Menabrak orang

Permintaan pemilik (31 Desember 2026): kalau sepeda Farel menabrak orang, keduanya jatuh.

| Laju | Yang terjadi |
|---|---|
| Pelan | Orangnya terdorong dan menegur. Farel hanya berhenti |
| Sedang | Orangnya terhuyung, dan Farel oleng |
| Kencang | Keduanya jatuh, dan sepedanya roboh |

- **Belnya dulu.** Orang yang mendengar bel minggir, jadi menabrak selalu bisa dihindari.
- **Sesudah jatuh,** keduanya bangun sendiri. Muncul pilihan "Minta maaf" atau "Pergi". Reaksi orangnya mengikuti wataknya: yang pemarah mengomel, yang ramah malah menanyakan lutut Farel.
- **Honor** turun hanya kalau Farel pergi begitu saja, atau sengaja menabrak berulang kali. Minta maaf membuatnya tetap.
- **Yang tidak bisa jatuh:** anak kecil dan orang tua selalu sempat menghindar, dan tokoh cerita tidak bisa ditabrak selama misinya berjalan.
- Tidak ada darah, hanya debu dan lecet, sama seperti aturan di [PLAN-MENYEBERANG.md](PLAN-MENYEBERANG.md). Gerakan jatuh Farel dari sepeda sudah ada, jadi yang baru dibuat adalah gerakan jatuh warga.

## C. Tokoh yang bersepeda

- Jarak dekat ditempuh jalan kaki. Untuk jarak jauh, misalnya markas ke lapangan, tokoh yang punya sepeda memakainya.
- Sepedanya diparkir di tempat ia berada, jadi pemain bisa menebak siapa yang ada di dalam dari sepeda di depannya.
- Malam hari sepedanya ikut pulang dan diparkir di rumah pemiliknya.
- Kalau Farel dan temannya sama-sama bersepeda, mereka bisa berjalan beriringan sambil mengobrol, seperti menunggang kuda berdua di RDR2.

**Batasnya:** semua sepeda memakai gerakan mengayuh yang sudah ada di Farel, dan rutenya melewati jalan yang cukup lebar. Yang terlihat bersepeda sekaligus dibatasi sampai kecepatannya diukur di HP.

## D. Misi pengenalan

Disetujui pemilik: menjadi **pembuka misi 6, Buku Utang Mbah, di hari 5,** dengan sepeda lama bapak Farel sebagai sepeda pertamanya. Mas Yanto kabur naik motor saat ditagih, jadi Farel punya alasan kuat untuk membutuhkan sepeda, dan jumlah misi utama tetap satu per hari.

| Langkah | Yang terjadi | Yang dipelajari |
|---|---|---|
| 1 | Mbah menyerahkan buku utang, lalu membuka gudang. Di dalamnya ada sepeda tua milik bapak Farel waktu kecil | Sepeda ini punya arti, bukan barang biasa |
| 2 | Bannya kempis dan rantainya lepas. Farel memompa dan memasangnya bersama Mbah | Merawat sepeda |
| 3 | Menuntun ke gang, naik, dan mengayuh pelan. Rizky menyemangati | Naik, belok, mengerem |
| 4 | Mengejar Mas Yanto lewat gang | Mengebut dan memilih jalan pintas |
| 5 | Ditagih seperti cerita sekarang | |

- Pilihan dan bobot misi 6 tidak berubah.
- Petunjuk "sepeda bapak" menyambung ke rahasia Bapak yang disimpan untuk Chapter 2.
- Di hari 1 sampai 4 gudangnya sudah ada dan terkunci. Mbah hanya bilang, "Itu isinya barang lama, Le."

## E. Bengkel di pasar

Ruko "BAN & BENGKEL" dibuka jam 08.00–16.00, dengan penjaga yang punya nama dan rumah seperti warga lain. Farel harus membawa sepedanya ke sana.

Permintaan pemilik (31 Desember 2026): kustomisasinya selengkap kuda di RDR2, dengan part, perlengkapan tempelan, dan sepeda jadi yang spek-nya sudah diatur.

### Cara memilihnya

- Sepedanya dinaikkan ke standar bengkel, dan kamera berputar mengelilinginya.
- Pilih bagian sepedanya, lalu geser pilihan part-nya. Part langsung terlihat terpasang, dan batang speknya menunjukkan naik atau turun sebelum dibayar.
- Part lama tidak hilang. Farel bisa memasangnya lagi tanpa bayar.
- **Sifat sepeda ditentukan part-nya** (diputuskan pemilik 31 Desember 2026). Tidak ada batas tambahan: makin mahal tingkatnya, makin besar naiknya, sampai batangnya penuh di lima.
- **Satu tempat hanya untuk satu part.** Ban halus dan ban kasar tidak bisa dipakai bersamaan, jadi pemain tetap harus memilih.

### Part yang memengaruhi spek

Setiap part punya tiga tingkat. Satu bulatan di batang spek terbagi dua, jadi naiknya bisa setengah.

| Tingkat | Naiknya | Terlihat dari |
|---|---|---|
| **Biasa** | Setengah | Bentuknya berganti, warnanya polos |
| **Bagus** | Satu | Warna dan detail lebih rapi |
| **Balap** | Satu setengah | Paling mengilap, dengan merek dan warna mencolok |

| Part | Jenis | Yang naik | Yang turun setengah | Biasa | Bagus | Balap |
|---|---|---|---|---|---|---|
| **Ban** | Halus | Kecepatan | Ketahanan | Rp800 | Rp1.800 | Rp3.500 |
| | Kasar | Ketahanan | Kecepatan | Rp800 | Rp1.800 | Rp3.500 |
| **Gir** | Besar | Kecepatan | Tarikan | Rp1.000 | Rp2.200 | Rp4.000 |
| | Kecil | Tarikan | Kecepatan | Rp1.000 | Rp2.200 | Rp4.000 |
| **Rantai** | | Tarikan | Tidak ada | Rp600 | Rp1.500 | Rp3.000 |
| **Pelek** | Ringan | Tarikan | Ketahanan | Rp1.200 | Rp2.500 | Rp4.500 |
| | Palang tiga | Ketahanan | Tarikan | Rp1.200 | Rp2.500 | Rp4.500 |
| **Rem** | | Rem | Tidak ada | Rp500 | Rp1.200 | Rp2.500 |
| **Setang** | BMX | Handling | Kecepatan | Rp1.000 | Rp2.000 | Rp4.000 |
| | Menunduk | Kecepatan | Handling | Rp1.000 | Rp2.000 | Rp4.000 |
| **Pedal** | | Handling | Tidak ada | Rp500 | Rp1.200 | Rp2.500 |
| **Sadel** | Empuk | Tenaga Farel lebih awet | Tidak ada | Rp500 | Rp1.200 | Rp2.500 |

- **Khusus sepeda gunung dan jengki:** gir bersusun yang bisa oper gigi, Rp5.000. Kecepatan dan tarikan naik satu, tanpa penurunan.
- **Khusus sepeda gunung:** per depan, Rp3.500. Ketahanan naik satu.
- **Boleh campur tingkat,** misalnya ban balap dengan rem biasa.
- **Tidak harus berurutan.** Kalau uangnya cukup, bisa langsung membeli tingkat balap.
- **Tingkat dibuka bertahap:** biasa sejak bengkel buka, bagus dan balap menyusul beberapa hari kemudian.
- Part yang sama bisa dipindah ke sepeda lain milik Farel, asal bentuknya cocok.

Contoh sepeda Farel, dengan bawaan kecepatan 2 dan ketahanan 2: ban halus balap dan gir besar balap membuat kecepatannya 5, tetapi ketahanannya tinggal 1,5 dan tarikannya 1,5. Biayanya Rp7.500. Ia bisa mengalahkan Rangga di jalan lurus, tetapi kalah di gang dan di tanah.

### Perlengkapan tempelan

Seperti pelana dan tas kuda di RDR2: tidak mengubah kecepatan, tetapi menambah kegunaan.

| Tempelan | Gunanya | Bisa dipasang di | Harga |
|---|---|---|---|
| **Keranjang depan** | Empat kotak tambahan untuk barang | Mini dan jengki | Rp1.500 |
| **Boncengan duduk** | Tempat teman membonceng duduk | Sudah ada di mini dan jengki. Bisa ditambahkan ke gunung | Rp1.500 |
| **Jalu** di poros belakang | Pijakan teman membonceng berdiri | Sudah ada di BMX. Bisa ditambahkan ke gunung | Rp1.000 |
| **Lampu dinamo** | Menerangi jalan malam. Mengayuh terasa sedikit lebih berat selama menyala | Semua | Rp1.500 |
| **Bel** atau **klakson pencet** | Orang dan ayam minggir. Bunyinya bisa dipilih | Semua | Rp300–600 |
| **Spakbor** | Baju tidak kotor waktu hujan | Semua | Rp800 |
| **Kaca spion** | Melihat yang mengejar dari belakang | Semua | Rp500 |
| **Botol minum** | Sekali minum di jalan, tenaga pulih sedikit | Semua | Rp700 |
| **Gembok rantai** | Sepedanya tidak dipindahkan orang | Semua | Rp1.000 |
| **Standar samping** | Sepeda berdiri waktu ditinggal. Tanpa ini harus disandarkan atau direbahkan | Semua | Rp500 |

Sepeda Farel sudah punya keranjang dan boncengan duduk sejak awal.

### Hiasan

Tidak memengaruhi spek. Harganya Rp100 sampai Rp800.

| Hiasan | Pilihan |
|---|---|
| **Cat rangka** | Dua belas warna, polos atau dua warna |
| **Warna bagian** | Pelek, ban bergaris putih, sadel, dan pegangan setang |
| **Stiker** | Nama Farel, nomor balap, petir, api, dan gambar tempel dari bengkel |
| **Setang** | Rumbai, pita, atau bendera kecil di belakang |
| **Jari-jari** | Manik-manik warna, atau gelas plastik yang berbunyi seperti motor |

Sebagian hiasan tidak dijual, tetapi menjadi hadiah balap dan side quest.

### Sepeda jadi

Dibeli langsung dengan part terpasang. Spek-nya sudah diatur penjual, dan part-nya tetap bisa diganti.

| Sepeda | Bentuk dan ukuran | Kecepatan | Tarikan | Handling | Ketahanan | Rem | Sudah terpasang | Harga |
|---|---|---|---|---|---|---|---|---|
| **Jengki bekas** | Jengki, dewasa | ●●●●○ | ●○○○○ | ●●○○○ | ●●●○○ | ●●○○○ | Boncengan duduk | Rp6.000 |
| **BMX bekas** | BMX, sedang | ●●○○○ | ●●●●○ | ●●●●○ | ●●○○○ | ●●○○○ | Jalu | Rp8.000 |
| **Gunung bekas** | Gunung, besar | ●●●○○ | ●●○○○ | ●●○○○ | ●●●●○ | ●●○○○ | Ban kasar tingkat biasa | Rp10.000 |
| **Mini belanja** | Mini, sedang | ●●○○○ | ●●●○○ | ●●●○○ | ●●●○○ | ●●●○○ | Keranjang besar, boncengan duduk, bel | Rp11.000 |
| **BMX jalanan** | BMX, sedang | ●●●○○ | ●●●●○ | ●●●●● | ●●●○○ | ●●●○○ | Setang BMX dan pelek palang tiga, tingkat balap. Jalu | Rp15.000 |
| **Jengki balap** | Jengki, dewasa | ●●●●● | ●●●○○ | ●○○○○ | ●●○○○ | ●●●○○ | Setang menunduk dan ban halus, tingkat balap. Gir bersusun | Rp16.000 |
| **Gunung baru** | Gunung, besar | ●●●●○ | ●●●●○ | ●●○○○ | ●●●●● | ●●●●○ | Per depan, ban kasar tingkat balap, gir bersusun | Rp20.000 |

- Tidak ada satu sepeda pun yang unggul di semua sifat.
- Membeli sepeda jadi lebih murah daripada membeli sepeda bekas lalu part-nya satu per satu, tetapi susunannya sudah dipilihkan. Rangkanya juga lebih baru, jadi bawaannya sedikit lebih baik daripada yang bekas.
- Pajangannya tiga sepeda, dan berganti setiap beberapa hari. Yang sudah terjual ke warga bisa terlihat dipakai di kampung.
- Yang bekas setara tabungan satu sampai dua minggu, jadi bersaing dengan mobil balap. Yang jadi sengaja menjadi tujuan jangka panjang.
- Sepeda yang tidak dipakai disimpan di rumah Mbah, paling banyak tiga. Bisa dijual lagi dengan separuh harga, kecuali sepeda tua milik bapak.

## F. Mengambil sepeda orang

Tulisan tombolnya berubah dari "Pinjam" menjadi **"Ambil sepeda Rangga"**, supaya pemain tahu ini mencuri sebelum menekannya.

### Ketahuan atau tidak

| Keadaan | Yang terjadi | Honor |
|---|---|---|
| Tidak ada yang melihat | Pemiliknya nanti bingung mencari sepedanya | Tetap |
| Dilihat warga saat mengambil | Warga menegur. Kalau tidak dikembalikan, ia memberi tahu pemiliknya | −3 |
| Dilihat pemiliknya, saat itu atau kapan pun Farel memakainya | Pemiliknya mengejar dan mengambil sepedanya kembali | −5 |
| Dikembalikan sebelum ketahuan | Tidak terjadi apa-apa | Tetap |
| Dikembalikan sambil mengaku | Pemiliknya kesal, lalu memaafkan | +2 |

- **Melihat** berarti orangnya cukup dekat, menghadap ke arah Farel, dan tidak terhalang rumah. Malam hari jarak pandangnya lebih pendek.
- **Honor turun satu kali untuk setiap pencurian,** bukan setiap kali ada yang melihat.
- Sesudah ketahuan, pemiliknya lebih waspada: sepedanya digembok beberapa hari. Yang berulang kali ketahuan dilaporkan ke Mbah.

### Selama belum dimodifikasi

- Sepeda curian tetap dikenali. Pemiliknya mencari di sekitar tempat hilangnya, dan bertanya kepada warga.
- Kalau ditinggal dan pemiliknya menemukannya, sepedanya diambil tanpa Farel tahu. Honor tetap, karena pelakunya tidak ketahuan.
- Hanya bisa membawa satu sepeda curian.

### Becak dan motor di pasar

- Tulisan tombolnya "Ambil becak" dan "Ambil motor". Pemiliknya Sarip untuk becak, dan pedagang pasar untuk motor.
- Honor dan saksi mengikuti tabel di atas. Pemiliknya lebih cepat sadar, karena kendaraannya dipakai bekerja.
- Tidak bisa diklaim di bengkel. Kalau ditinggalkan, pemiliknya mengambilnya kembali.
- Menumpang dengan membayar tetap boleh dan tidak dianggap mencuri.

### Mengklaimnya di bengkel

| Langkah | Yang terjadi |
|---|---|
| **1. Membawa** | Dari kampung ke pasar lewat jalan raya, tanpa berpapasan dengan pemiliknya |
| **2. Mengubah** | Ganti cat dan minimal satu part, Rp1.500. Tukangnya curiga, tetapi tidak bertanya banyak |
| **3. Menjadi milik Farel** | Tidak lagi dikenali, disimpan di rumah Mbah, dan bisa ditingkatkan seperti biasa |

- **Masih ada risikonya:** kalau pemiliknya melihat dari dekat, ada kemungkinan kecil ia mengenali lecet atau stikernya. Peluangnya berkurang setiap kali diubah.
- **Pemiliknya mendapat pengganti:** beberapa hari kemudian ia memakai sepeda bekas yang lebih jelek, jadi akibat perbuatannya tetap terlihat walau tidak ada yang tahu.

### Yang harus dijaga

- **Sepeda Rangga, Nabila, Rizky, dan Dafa** boleh diambil, tetapi tidak bisa diklaim. Mereka teman dekat dan selalu mengenali sepedanya, dan cerita membutuhkannya. Yang bisa diklaim adalah sepeda warga lain.
- Selama misi yang memakai sepeda itu berjalan, sepedanya tidak bisa diambil.
- Saksi memakai aturan yang sama dengan unsur nakal di [PLAN-EKONOMI.md](PLAN-EKONOMI.md), bukan sistem kedua.

## G. Tahap pengerjaan

| Tahap | Isi | Selesai kalau |
|---|---|---|
| **1. Spek dan kepemilikan** | Lima sifat di setiap sepeda, ukuran yang beragam, sepeda punya pemilik, sepeda Farel terkunci sampai hari 5, menabrak orang | Empat bentuk sepeda terasa berbeda saat dicoba bergantian |
| **2. Misi pengenalan** | Gudang, memompa, belajar, mengejar Mas Yanto | Pemain baru bisa bersepeda tanpa membaca petunjuk panjang |
| **3. Keranjang dan boncengan** | Menyimpan dan memindahkan barang, membonceng duduk dan berdiri, dibonceng teman | Barang tetap ada sesudah disimpan dan dibuka lagi, dan yang dibonceng tidak menembus sepeda di setiap bentuk |
| **4. Tokoh bersepeda** | Rangga, Nabila, Rizky, Dafa, Pak RT, parkir, dan pulang | Tidak menabrak orang, selokan, atau kendaraan selama satu hari penuh |
| **5. Bengkel** | Penjaga, part, tempelan, hiasan, sepeda jadi, dan **kesehatan sepeda** (bagian I) | Setiap part terasa bedanya, bukan hanya angkanya |
| **6. Mengambil sepeda orang** | Saksi, pemilik yang mengejar dan mengambil kembali, mengklaim di bengkel | Pemain bisa menebak sendiri kenapa ia ketahuan |

Tahap 1 dan 2 sebaiknya dikerjakan bersama hari 5. Tahap 4 memakai jadwal dari [PLAN-DESA-HIDUP.md](PLAN-DESA-HIDUP.md), yang sudah ada di game.

**Yang harus dijaga:** simpanan lama mencatat sepeda warga yang sedang dipinjam. Sampai tahap 6 selesai, sepeda warga tidak bisa dinaiki. Saat kaleng lama dibuka, Farel diturunkan dan sepedanya dikembalikan ke pemiliknya.

## H. Keputusan pemilik

Disetujui 31 Desember 2026:

1. **Becak dan motor di pasar dianggap mencuri kalau dibawa,** dengan aturan ketahuan yang sama seperti sepeda di bagian F. Motor baru bisa dinaiki sesudah misi hari 5 selesai.
2. **Sepeda Rangga, Nabila, Rizky, dan Dafa** boleh diambil, tetapi tidak bisa menjadi milik Farel.
3. **Sifat sepeda ditentukan part-nya,** yang bertingkat menurut harga dan bisa dipilih satu per satu.
4. **Ukuran sepeda tidak bisa diganti** di bengkel.
5. **Harga sepeda jadi sampai Rp20.000** dicoba dulu, lalu disesuaikan dengan pendapatan pemain.

## I. Kesehatan sepeda

Permintaan pemilik (1 Januari 2027). Baru rencana, dikerjakan bersama varian sepeda dan bengkel. Angkanya usulan.

Handling sudah ada di statistik sejak tahap 1 dengan nama "kelincahan". Di layar namanya menjadi **Handling**. Kesehatan ditambahkan sebagai batang sendiri, terpisah dari lima sifat, karena naik turun selama dipakai.

### Yang mengurangi

Kesehatan penuh bernilai 100.

| Kejadian | Berkurang |
|---|---|
| Menabrak pelan (tembok, pagar, orang) | 3 |
| Menabrak kencang | 8 |
| Jatuh dari sepeda | 12 |
| Masuk selokan atau sungai | 15 |
| Terpental di lubang | 1 |
| Ditabrak kendaraan | 30 |

- Sepeda dengan **ketahanan** tinggi berkurang lebih sedikit: dari 1,3 kali di satu bulatan sampai 0,6 kali di lima bulatan.
- Mengayuh biasa tidak mengurangi apa pun. Pemain tidak dihukum karena bermain.
- Satu tabrakan dihitung sekali, walaupun sepedanya masih menempel di tembok.

### Yang terasa

| Kesehatan | Keadaan | Pengaruh |
|---|---|---|
| 100 sampai 60 | Sehat | Tidak ada |
| 60 sampai 30 | Mulai rusak | Handling turun setengah bulatan, rantai berbunyi |
| 30 sampai 1 | Rusak | Handling turun satu setengah bulatan, rem turun setengah, roda depan oleng dan berdecit |
| 0 | Mogok | Tidak bisa dinaiki. Hanya bisa dituntun |

Kecepatan tidak ikut turun, sesuai keputusan pemilik bahwa laju sepeda harus konsisten.

### Membetulkannya

- **Hanya di bengkel pasar**, dengan sepedanya dibawa. Kalau mogok, dituntun sampai ke sana.
- Ongkosnya menurut kerusakan: Rp100 untuk tiap 10 angka, paling mahal Rp1.000 dari nol.
- Kalau uangnya kurang, Bang Togar mencatatnya sebagai utang, satu kali. Jadi pemain tidak pernah buntu.
- Kalau mogok saat bengkel tutup, sepeda bisa dituntun pulang dan dibawa besoknya.
- Ban kempis dan rantai kering tetap bisa dibetulkan sendiri di rumah, seperti di bagian B. Itu perawatan, bukan kerusakan.

### Yang harus dijaga

- Misi yang memakai sepeda (mengejar Mas Yanto, nganter garam) tidak boleh buntu. Selama misinya berjalan, kesehatan berhenti di 10.
- Sepeda teman yang dirusak dikembalikan dalam keadaan rusak: pemiliknya kesal dan honor turun sedikit.
- Batangnya muncul di layar hanya saat naik sepeda, di dekat tenaga Farel, dan berkedip di bawah 30.
- Simpanan lama dimulai dengan kesehatan penuh.

### Yang perlu diputuskan pemilik

1. Ongkos bengkel paling mahal Rp1.000, dan boleh utang satu kali. Setuju?
2. Selama misi utama sepedanya tidak bisa mogok. Setuju?
