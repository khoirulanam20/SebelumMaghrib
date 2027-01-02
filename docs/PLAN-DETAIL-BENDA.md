# Plan: Detail Benda, Kamar Mandi, dan Adegan Peralihan

Status, 1 Januari 2027: **usulan, belum ada yang dikerjakan.** Permintaan pemilik untuk dikerjakan besok. Bagian teksturnya memperluas tahap 4 di [Sinematik](PLAN-SINEMATIK.md), jadi keduanya dikerjakan sekali jalan.

> Diperbarui 2 Januari 2027: cara menempel tekstur, batas beban, dan urutannya sekarang mengikuti [Semua aset senada](PLAN-SENADA.md). Gubuk sawah masuk daftar. Kamar mandi dan adegan peralihan tetap di sini.

## Kesimpulan

- **Sebabnya satu.** Rumah warga sudah bertekstur karena modelnya dari Blender. Benda yang kamu sebut dirakit dari kotak dan tabung di dalam kode, dan cara merakitnya hanya menyimpan warna, tanpa tekstur.
- **Jadi perbaikannya juga satu:** cara merakitnya diberi tekstur tempel. Sesudah itu semua benda di daftar ikut kebagian, tanpa dimodelkan ulang satu per satu.
- **Kamar mandi dicampur:** sebagian rumah punya sendiri, sebagian memakai kamar mandi bersama, dan mencuci di pinggir sungai.
- **Masuk rumah, keluar rumah, dan ganti hari** sekarang hanya layar gelap. Ketiganya dibuat jadi adegan pendek.

## A. Tekstur tempel

Teksturnya dibuat dengan AI lalu ditempel, sesuai permintaan. Gayanya dilukis seperti rumah warga, bukan foto, supaya tetap menyatu.

| Lembar tekstur | Dipakai untuk |
|---|---|
| Kayu papan tua | Meja, bangku, gerobak, pagar kayu, papan nama, pos ojek |
| Kayu dicat, mengelupas | Papan balai desa, papan penanda tempat, kusen, gerobak jualan |
| Besi dicat, berkarat di sambungan | Ayunan, perosotan, tiang halte, tiang lampu, tiang TK Melati |
| Semen dan beton kusam | Tiang listrik, tiang bangunan, lantai gudang, pot semen |
| Seng bergelombang berkarat | Atap gudang, atap pos ojek, atap halte |
| Tembok plester | Gudang, balai desa, warnet |
| Karet | Tumpukan ban |
| Tanah liat dan plastik | Pot tanaman |
| Anyaman bambu | Dinding gudang dan pos ojek |

### Daftar bendanya

| Benda | Tambahan selain tekstur |
|---|---|
| Gudang | Papan dinding renggang, engsel, gembok, sarang laba-laba di sudut, barang bekas di dalam |
| Pos ojek | Tiang bambu berikat tali, bangku aus di tengah, papan tarif |
| Pagar rumah | Paku dan papan yang tidak sama tinggi |
| Meja dan bangku | Tepi yang aus |
| Gerobak jualan | Roda berkarat, kaca berbingkai, tulisan dagangan yang pudar |
| Warnet | Poster gim, kabel, kipas angin |
| Halte | Bangku, coretan kecil, jadwal yang sobek |
| Tiang listrik dan lampu | Nomor tiang, bekas lem kertas, karat di dudukan lampu |
| Pot | Retak, lumut, tanah di bibirnya |
| Balai desa dan papannya | Cat mengelupas, papan kayu dengan huruf timbul |
| Perosotan dan ayunan | Bagian tengah perosotan mengilap karena sering dipakai, rantai ayunan |
| Tiang bangunan dan TK Melati | Cat warna-warni yang terkelupas di bagian bawah |
| Papan penanda tempat | Serat kayu, paku, tepi yang lapuk |
| Tumpukan ban | Alur ban, debu |

## B. Jalan dan gang yang sudah tua

| Tempat | Sekarang | Nanti |
|---|---|---|
| Gang paving | Rapi dan rata | Sebagian balok turun, miring, gompel, dan hilang. Ada lumut dan rumput di sela, serta bekas ban |
| Jalan desa | Lubang dan tambalannya sudah ada, tetapi permukaannya masih terasa mulus | Kerikil terlihat, retak lebih jelas, tepinya rompal |

Lubang dan gompel yang baru hanya dangkal. **Kecepatan sepeda Farel tidak berubah.**

## C. Kain jemuran

Jemuran di samping rumah adalah model diam, jadi terlihat kaku. Kain yang bergerak sudah ada di misi jemuran Bu Tejo, dan cara itu dipakai untuk semua jemuran:

- Kainnya melambai pelan, dan lebih kencang kalau berangin.
- Bentuknya beda: kaus, celana, sarung, seprai. Ada lipatan di tempat jepitannya.
- Yang jauh tetap memakai model diam supaya ringan.

## D. Pinggir sungai

Warna dan pantulan air sungai tetap, karena kamu sudah suka. Yang ditambah hanya garis tepinya:

- Riak kecil datang dan pergi di garis air.
- Garis tepinya berkelok, tidak lurus.
- Tanah di dekat air lebih gelap dan basah.
- Ada sedikit buih di tiang dermaga dan batu.

## E. Kamar mandi dan tempat mencuci

| Tempat | Siapa yang pakai | Isi |
|---|---|---|
| Kamar mandi sendiri | Rumah Mbah, Pak RT, dan beberapa rumah yang lebih mampu | Bilik kecil di belakang rumah, bak, gayung, ember, pintu seng |
| Sumur timba | Di belakang rumah Mbah | Kerekan, ember, gentong |
| Kamar mandi bersama | Warga di gang lain | Dua bilik, satu keran, tempat cuci, papan jadwal piket |
| Tempat cuci di sungai | Bu Tejo dan dua atau tiga ibu, pagi hari | Batu datar, papan cuci, ember, sabun colek |

- Warga berjalan ke sana pada jamnya, masuk bilik, pintunya ditutup, lalu keluar lagi. Yang terlihat hanya bilik dari luar.
- Ibu-ibu di sungai mengobrol sambil mencuci. Kalimatnya dipakai dari yang sudah direkam kalau ada yang cocok.
- Farel bisa cuci muka dan mencuci baju yang berlumpur.
- Sumur timba dan bilik mandi ini tadinya nuansa prioritas 2 di gelombang 8. Keduanya dimajukan ke sini.

## F. Adegan peralihan

**Selesai 2 Januari 2027.** Yang berbeda dari rencana: malamnya diperlihatkan dari luar rumah, bukan dari jendela, karena dari dalam pemandangan luarnya tidak terlihat. Malamnya sekitar 7 detik. Ruangan lain (musala, puskesmas) masih memakai layar gelap sebentar. Bagian A sampai E menyusul.

### Masuk dan keluar rumah

Sekarang: layar gelap, lalu Farel sudah berdiri di dalam.

| Urutan | Masuk | Keluar |
|---|---|---|
| 1 | Farel berjalan ke pintu, kamera di belakangnya | Farel berjalan ke pintu dari dalam |
| 2 | Tangannya memegang gagang, pintu terbuka | Pintu terbuka, cahaya luar masuk |
| 3 | Sandal dilepas di teras | Sandal dipakai lagi |
| 4 | Ia melewati pintu, kamera menyusul, dan ruangannya sudah terlihat | Ia keluar, kamera menyusul dari dalam |
| 5 | Pintu ditutup, langsung bisa jalan | Pintu ditutup, langsung bisa jalan |

Lamanya sekitar 2 detik dan bisa dilewati, karena pemain keluar masuk rumah berkali-kali. Layarnya tidak gelap. Pergantian luar dan dalam terjadi saat badan Farel menutupi pintu.

### Ganti hari

Sekarang: layar gelap bertuliskan "Zzz..." dan kalimat Buku Tulis.

1. Farel naik ke kasur, menarik sarung, dan lampu dimatikan.
2. Dari jendela terlihat bulan bergerak dan suara jangkrik.
3. Kalimat Buku Tulis muncul seperti sedang ditulis tangan.
4. Langit berubah terang, ayam berkokok, dan cahaya masuk lewat jendela.
5. Judul hari baru muncul kecil di sudut: "Hari 3".
6. Farel bangun dan duduk di kasur, lalu langsung bisa jalan.

Lamanya sekitar 10 detik dan bisa dilewati. Malam yang punya cerita sendiri, seperti malam hari 4, tetap memakai adegannya.

## Beratnya

- Semua tekstur tempel disatukan di satu lembar, jadi jumlah yang digambar tidak bertambah.
- Ukuran unduhannya ditargetkan paling banyak 1,5 MB. HP memakai lembar setengah ukuran.
- Waktu menggambar di semua tingkat grafis diukur sebelum dan sesudah, dan tidak boleh lebih berat.

## Urutan kerja

| Pekerja | Isi | Berkas utamanya |
|---|---|---|
| 1. Tekstur | Bagian A. Dibuat satu contoh dulu: gudang, pos ojek, dan halte | `builder.ts`, `props.ts`, `pusat.ts`, `pasar.ts` |
| 2. Jalan, kain, sungai | Bagian B, C, D | `jalan.ts`, `aspal.ts`, `kain.ts`, `air.ts` |
| 3. Kamar mandi | Bagian E, memakai tekstur dari pekerja 1 | Berkas baru, `tetangga.ts` |
| 4. Peralihan | Bagian F | Berkas baru, `ruang.ts` |

Pekerja 1, 2, dan 4 bisa jalan bersamaan. Pekerja 3 mulai sesudah contoh tekstur disetujui. `game.ts` digabung di akhir.

## Yang perlu diputuskan

| # | Pertanyaan | Saranku |
|---|---|---|
| 1 | Kamar mandi bersama di mana? | Dekat Gang Kebon, yang rumahnya lebih sederhana |
| 2 | Farel bisa mandi? | Bisa, di rumah Mbah. Yang terlihat hanya pintu tertutup dan suara air, lalu ia keluar dengan rambut basah |
| 3 | Adegan pintu selalu diputar? | Ya, 2 detik, dan bisa dilewati |
| 4 | Dikerjakan sebelum sisa gelombang 5? | Ya, bagian teksturnya memang milik gelombang 5 |
