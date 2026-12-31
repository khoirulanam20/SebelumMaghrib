# Plan: RDR 2 Rasa Kampung Indonesia

## Latar
Game sudah punya kampung, aktivitas dasar, dan cerita utama (`docs/CERITA.md`). Yang belum ada adalah kerangka game dan sistem yang membuat dunia RDR 2 terasa hidup. Plan ini mengambil **fungsi** sistem RDR 2, lalu mengganti bentuknya dengan hal yang dikenal anak Indonesia awal 2000-an.

Keputusan pemilik (30 Desember 2026):
- **Rasa:** Indonesia netral, tidak menunjuk satu daerah.
- **Reputasi:** memengaruhi dunia dan ending. Keputusan awalnya hanya dunia, lalu berubah bersama cerita baru: `CERITA.md` sekarang bercabang dengan 3 ending.
- **Dibangun duluan:** kerangka (simpan, menu, jeda, setelan).

**Persetujuan plan ini hanya untuk Paket 1.** Paket 2 sampai 6 adalah arah, dan masing-masing dimulai setelah kamu setuju.

## Aturan rasa lokal

1. **Panggilan umum:** Bu, Pak, Bang, Kak, Dek. Tidak ada nama provinsi.
2. **Pilih yang dikenal luas:** kelereng, layangan, congklak, gasing, bola bekel, es lilin, angkot, warung.
3. **Warga beragam** nama, logat, dan agama. Azan magrib tetap jadi penanda pulang sekampung.
4. **Tidak ada senjata, darah, atau judi uang.** Taruhannya kelereng dan gengsi. Hukuman orang tua lucu, tanpa kekerasan.
5. **Tidak memakai** nama, logo, musik, atau tampilan khas RDR 2, dan tidak memakai merek asli.

## Adaptasi

### Tokoh dan warga
| RDR 2 | Versi kita | Cara kerjanya |
|---|---|---|
| Honor | **Nama Baik**: Bocil Bandel sampai Anak Teladan | Naik karena salim, membantu, jujur. Turun karena jahil. Mengubah sapaan, julukan, harga, dan titipan yang ditawarkan |
| Saksi | **Gosip kampung** | **Sudah ada untuk permen di hari 4** (`kabar.ts`). Yang melihat langsung tahu dan ceritanya menyebar sejak hari itu. Tanpa saksi, kabarnya bocor esok pagi. Dua hari kemudian semua tahu. Kejahilan lain tinggal memakai `catatKabar` |
| Wanted dan bounty | **Dilaporin ke Ibu** | Saksi berjalan ke rumahmu. Kamu bisa minta maaf, membujuk, atau sembunyi. Kalau gagal: diomeli, jajan dipotong, atau sepeda disita sehari |
| Greet, antagonize | **Salim, sapa, ledek** | Tombol saat dekat warga. Warga mengingat perlakuan terakhir |
| Bank dan toko | **Warung dan buku utang** | Anak yang dipercaya boleh berutang dan membayar nanti |

### Badan dan barang
| RDR 2 | Versi kita | Cara kerjanya |
|---|---|---|
| Health dan stamina core | **Perut dan Tenaga** | Lapar hanya memperlambat pulihnya tenaga, tidak bisa mati. Pulih dengan jajan, makan di rumah, tidur siang |
| Dead Eye | **Jurus Fokus** | Waktu melambat sebentar saat membidik kelereng, ketapel, atau layangan |
| Kuda | **Sepeda** | Pompa ban, rawat, hias, boncengkan teman, pasang gelas plastik di jari-jari supaya berbunyi seperti motor |
| Satchel | **Tas sekolah** | Isi bergambar dengan keterangan lucu |
| Weapon wheel | **Roda Mainan** | Ketapel, kelereng, layangan, gasing, pistol air |
| Pakaian | **Lemari** | Seragam, baju bola, sarung, baju Lebaran. Memakai bagian di `wardrobe.ts` |

### Dunia
| RDR 2 | Versi kita | Cara kerjanya |
|---|---|---|
| Camp | **Markas geng** | Kas bersama, hiasan, dan masak-masakan (Bab 3) |
| Stranger mission | **Titipan warga** | Antar rantang, cari ayam hilang, jaga warung. Yang dibantu datang di Bab 9 |
| Perampokan | **Operasi Mangga** | Intai jadwal pemilik, bagi tugas geng, ambil mangga, kabur. Bisa juga minta baik-baik |
| Random encounter | **Kejadian kampung** | Layangan putus, mati listrik, tukang bakso lewat, mobil pengasapan nyamuk, hajatan, layar tancap, kerja bakti |
| Hunting dan hewan legendaris | **Tangkap-tangkapan** | Ikan, kepiting, capung, belalang. Satu "Lele Mbah" raksasa di pintu air, difoto lalu dilepas |
| Poker dan domino | **Permainan kampung** | Kelereng, congklak, gambaran, suit, main PS |
| Kereta dan fast travel | **Angkot** | Sudah ada, ditambah obrolan kenek dan pemandangan jalan |
| Kartu rokok | **Koleksi** | Kartu gambar, tutup botol, kelereng langka |
| Challenges | **Tantangan Bocil** | Sembilan jenjang untuk kategori bola, sepeda, kali, dan jajan |
| Cuaca | **Hujan** | Mandi hujan, jalan becek, disuruh angkat jemuran |

### Tampilan dan penyajian
| RDR 2 | Versi kita |
|---|---|
| Menu utama | Kampung bergerak di latar (sudah ada), menu seperti sampul buku tulis |
| Save slot | **Kaleng Biskuit**: tiga kaleng, terhubung dengan prolog cerita |
| Journal | **Buku Tulis**: gambar dan catatan tangan yang terisi sendiri |
| Peta | Peta gambaran krayon yang bertambah saat tempat baru ditemukan |
| Core di HUD | Ikon nasi bungkus dan sandal, muncul saat berubah |
| Cutscene | Bar hitam, kamera berpindah, dan bisa dilewati |
| Koran | Mading balai desa dan obrolan warung yang menanggapi perbuatanmu |
| Photo mode | **Tukang Foto Keliling** dengan bingkai dan tanggal cetak foto 2003 |
| Musik | Gitar kopong, seruling, pianika, kentongan. Sepi saat jelajah, naik saat misi |

## Paket 1: Kerangka (selesai 30 Desember 2026)

Simpan progres di tiga kaleng, menu utama, menu jeda, dan setelan (suara, grafis, kamera, ukuran teks, HUD, tombol).

**Selesai kalau:** pemain bisa mulai, menutup browser, lalu melanjutkan dengan quest, uang, hari, dan posisi yang sama, dan semua setelan bertahan setelah muat ulang.

## Paket 2: Alat cerita (dibuat 30 Desember 2026, menunggu penilaianmu)

- **Misi** adalah data di `src/game/misi.ts`. Awal tiap langkah adalah checkpoint, dan misi sampingan berjalan bersamaan dengan cerita utama. Kalau satu tokoh dibutuhkan dua misi, yang sedang dilacak didahulukan.
- **Cutscene** adalah daftar babak di `src/game/lakon.ts`, diputar `sutradara.ts`. Tahan tombol interaksi untuk melewati.
- **Kamera dialog** pindah ke samping Budi dan lawan bicaranya. Kalau tempatnya sempit, kamera biasa dipakai.
- **Kartu bab** muncul saat misi utama masuk bab baru. Dua bab sekarang ("Bocil Kampung", "Pergi ke Kota") hanya sementara sampai Paket 3.
- **Buku Tulis** (tombol B): tugas berjalan yang bisa dilacak, dan catatan yang terisi sendiri setelah misi tamat.
- **Quest prototipe** sudah pindah semua, ditambah satu misi sampingan dari Pak RT: "Undangan Kerja Bakti".
- **Simpanan** naik ke versi 2. Simpanan versi 1 dipindahkan otomatis, tetapi kaleng versi 2 tidak bisa dibuka lagi oleh game versi lama.
- **Pemeriksa:** `npm run cek-misi`.

## Paket 3 (berjalan)

- **Kustomisasi karakter, selesai:** layar cermin saat Main Baru dan di menu jeda. Wajah, rambut, pakaian, aksesori. Pilihan perempuan dan kerudung disembunyikan dulu (31 Desember 2026), bersama rok, bando, kuncir kuda, dan cepol: tandanya `nanti` di `aku.ts`. Pilihannya ada di `src/game/aku.ts`, gambarnya di `src/actors/wardrobe.ts`. Budi tetap bawaan, dan kaleng lama terbuka sebagai Budi. Bentuk hidung dan badan di lembar desain belum ada.
- **Belum:** prolog 2026, Bab 1, akhir bab.

## Paket berikutnya

| Paket | Isi | Selesai kalau |
|---|---|---|
| 3. Cerita Chapter 1 | Diganti oleh [PLAN-CERITA.md](PLAN-CERITA.md) | Lihat plan itu |
| 4. Kampung hidup | Jadwal warga ([PLAN-DESA-HIDUP.md](PLAN-DESA-HIDUP.md)), salim dan ledek, Nama Baik, gosip, lapor Ibu, utang warung | Kejahilan yang dilihat saksi punya akibat esok harinya, yang tidak dilihat tidak |
| 5. Badan, barang, suasana | Perut dan Tenaga, tas, Roda Mainan ([PLAN-HUD.md](PLAN-HUD.md)), sepeda ([PLAN-SEPEDA.md](PLAN-SEPEDA.md)), hujan, musik, peta krayon (peta dasar dengan tombol M sudah ada) | Satu hari penuh terasa beda antara cerah dan hujan |
| 6. Isi dunia | Kejadian kampung, titipan dan kerja kecil ([PLAN-EKONOMI.md](PLAN-EKONOMI.md)), permainan, koleksi, tantangan, markas, mode foto | Ada kegiatan untuk bermain bebas setelah tamat |

### Dicatat untuk nanti: kasih makan ayam kapan saja (Paket 6)

Permintaan: memberi makan ayam tidak hanya di misi hari 2, tapi bisa dilakukan kapan saja asal Farel punya jagung.

- Jagung menjadi barang bawaan yang jumlahnya berkurang setiap ditebar. Tanpa jagung, tombolnya tidak muncul.
- Berlaku di dekat ayam mana pun, tidak hanya di seberang gang. Ayam di sekitarnya mendatangi jagungnya.
- Gerakan menebar dan ayam yang berebut sudah ada di `src/game/kegiatan/halaman.ts` (`ayam`) dan `src/game/activities.ts` (`umpan`), tinggal dilepas dari misinya. Misi hari 2 tetap seperti sekarang.
- Belum diputuskan: jagungnya didapat dari mana (usul: diberi Mbah atau dibeli di pasar), berapa genggam yang bisa dibawa, dan apa hasilnya untuk Farel.

Tata letak tahap B dan C harus selesai **sebelum Paket 2**, karena keduanya mengubah `game.ts`, `state.ts`, dan `hud.ts`. Multiplayer menyusul setelah Paket 6, jadi state tetap dipisah dari tampilan.
