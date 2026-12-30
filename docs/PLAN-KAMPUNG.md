# Plan: Kampung di Sekitar Rumah Budi

Tujuan: area kecil di sekitar rumah tokoh utama terlihat seperti gambar di folder `design/`, dan quest yang sudah ada tetap bisa dimainkan di dalamnya.

## Batas area

Area inti sekitar 85 x 70 meter: Gang Melati, dari rumah tokoh utama sampai jalan besar.

| Masuk tahap ini | Tidak disentuh dulu |
|---|---|
| Rumah Budi dan rumah tetangga di gang | Kota dan Mall Ceria |
| Warung | Sawah dan kali (tahap 7) |
| Musala Al-Ikhlas | Sekolah, balai desa, puskesmas, warnet, koperasi (tahap 6) |
| Pos ronda dan rental PS | Interior rumah warga (rumah Budi dan musala sudah bisa dimasuki) |
| Gang, selokan, pagar, tiang listrik | Menu kustomisasi karakter |
| Tokoh utama dan warga di area ini | Quest baru dari `CERITA.md` |
| Lapangan dan pohon mangga (tahap terakhir) | Multiplayer |

Bagian di luar area tetap memakai model lama, jadi untuk sementara gayanya akan terlihat berbeda.

## Yang dibaca dari desain

| Hal | Di desain | Di game sekarang |
|---|---|---|
| Karakter | Bentuk halus, sekitar 2,5 kepala, rambut jabrik, mata besar, ekspresi jelas | Susunan bola dan kapsul, garis tepi hitam tebal, wajah hampir diam |
| Bangunan | Genteng bergelombang, plester kusam, kayu, anyaman bambu | Kotak berwarna polos tanpa tekstur |
| Suasana gang | Rapat dan teduh: selokan, pagar bambu, pot kaleng, kabel melintang | Rumput terbuka, jarak antarrumah lebar |
| Warna | Terakota, krem, hijau lumut, cokelat kayu | Hijau dan merah yang sangat terang |

Perbedaan paling besar ada di kepadatan gang dan tekstur. Model rumah yang bagus tetap akan terasa kosong kalau gangnya masih hamparan rumput.

### Acuan kalau gambarnya berbeda

- **Tokoh utama:** lembar "Character Sheet" (kaus raglan merah, mobil oranye, tas biru). Di lembar kustomisasi mobilnya biru dan tidak ada tas.
- **Rumah, warung, musala:** lembar turnaround masing-masing, karena ada tampak depan, samping, dan belakang.
- **Rumah tetangga:** lembar "Rumah Warga" Tipe A, B, dan C.
- **Gang:** lembar "Outdoor Village Zones" nomor 04. Jalannya paving abu-abu, bukan tanah seperti di gambar preview.
- **Properti kecil:** lembar "Asset Kit" nomor 01 sampai 17.
- **Garis tepi:** tidak dipakai. Lembar karakter dan turnaround warung tidak memakainya, dan bentuk halus lebih cocok tanpa garis.

## Cara membuatnya

**Model dibuat di Blender lewat skrip, lalu dimuat ke Three.js sebagai file GLB.** Blender 5.3.1 sudah terpasang di komputer ini, dan ekspor GLB tanpa membuka aplikasinya sudah dites berhasil.

- Skrip disimpan di `tools/blender/`, hasilnya di `public/models/`. Kalau ukuran atau warna perlu diubah, skripnya dijalankan ulang.
- Kalau nanti ada model buatan artis, file GLB-nya tinggal diganti selama nama bagiannya sama.
- Tekstur (genteng, kayu, plester, anyaman, paving, seng) dibuat sendiri, bukan dipotong dari gambar desain. Gambar itu sudah berisi bayangan dan sudut pandang.

**Karakter memakai satu kerangka dengan bagian yang bisa ditukar:** badan, rambut, wajah, baju, celana, alas kaki, aksesori. Menu kustomisasi nanti tinggal memilih bagian. Gerakan jalan, lari, dan bersepeda yang sekarang dipindahkan ke kerangka baru.

**Logika game tidak dibongkar.** Antarmuka `Look` dan `Pose` di `character.ts` dipertahankan dan hanya ditambah, jadi quest dan NPC tetap jalan.

### Gambar tambahan (30 Desember 2026)

| Lembar baru | Dipakai di | Catatan |
|---|---|---|
| Rumah Warga Tipe A, B, C | Tahap 3 | A hampir sama dengan rumah Budi. B punya bangku kedua dan pagar kayu. C dua lantai dari kayu, dinding bawahnya bata terkelupas |
| Rental PS Jaya | Tahap 3 | Menggantikan rental yang sudah ada di (-22, -12) |
| Outdoor Village Zones | Tahap 2, 5, 7 | Gang di tahap 2, lapangan di tahap 5, sawah dan sungai di tahap 7 |
| Hewan Kampung dan Jajanan | Tahap 3, 4, 7 | Gerobak cilok dan isi warung di tahap 3, ayam dan kucing di tahap 4, kambing dan bebek di tahap 7 |
| SD Negeri, Balai Desa, Puskesmas, Warnet Buana, Kopdes | Tahap 6 | Balai desa, puskesmas, warnet, dan koperasi belum punya tempat di peta |
| Mainan Anak Awal 2000-an | Menyusul bersama quest | Kelereng untuk Bab 1. Tamiya untuk quest mobil balap yang sudah ada |

**Akibatnya untuk cara kerja:** tujuh bangunan bergenteng atau berseng memakai bagian yang sama: atap, kusen, daun jendela, pintu, tiang teras, alas semen, pot kaleng. Karena itu di tahap 2 bagian-bagian ini dibuat sebagai komponen dengan ukuran dan warna yang bisa diatur, bukan khusus untuk rumah Budi.

### Perintah yang dipakai

- Buat ulang semua model: `npm run models`. Satu model saja: `npm run models budi`. Satu file dari skrip yang membuat beberapa file: `npm run models kampung kampung_dalam`.
- Bagian dalam rumah Budi dan musala dibuat `tools/blender/dalam.py`, dipasang `src/world/ruang.ts`. Letaknya sama dengan bangunannya. Folder `design/` tidak punya lembar interior, jadi isinya diturunkan dari lembar rumah, musala, rental PS, mainan, dan jajanan.
- Lihat model dari empat sisi (server dev harus jalan): `http://localhost:5180/?pratinjau=budi`
- Lihat satu benda kampung: `http://localhost:5180/?pratinjau=kampung&benda=rumah` (nama lain ada di `tools/blender/kampung.py`)
- Lihat gerakan: tambahkan `&pose=jalan,lari,udara,sepeda,masak`
- Lihat ekspresi: tambahkan `&ekspresi=biasa,senang,kaget,kesal`

## Tata letak

Posisi rumah tokoh utama, gang, dan jalan besar tetap. Yang berubah:

1. **Musala pindah ke gang**, dari (-58, 15) di seberang jalan besar ke sekitar (-58, -43.5), menggantikan satu rumah. Kubah dan menaranya jadi terlihat dari depan rumah, seperti di gambar preview.
2. **Ukuran bangunan mengecil** mengikuti proporsi desain:

   | Bangunan | Sekarang | Rencana |
   |---|---|---|
   | Rumah | 9,6 x 8,8 m | sekitar 7,5 x 6,5 m |
   | Warung | 7 x 6,4 m | sekitar 4,6 x 3,8 m, digeser mendekati jalan |
   | Musala | 12 x 12 m | sekitar 8 x 8 m, di luar menara dan tempat wudu |

3. **Ruang kosong diisi** dengan pagar bambu, tembok rendah, halaman tanah, pot kaleng, jemuran, dan pohon.
4. **Selokan terbuka di tepi gang**, dengan jembatan semen di depan tiap rumah. Ini juga dibutuhkan misi "kelereng jatuh ke got" di Bab 1.

## Tahapan

Setiap tahap berakhir dengan game yang bisa dimainkan.

### 0. Fondasi (selesai 30 Desember 2026)
- Simpan kondisi sekarang dengan git. Proyek ini belum punya riwayat, jadi perubahan besar belum bisa dibatalkan.
- Pemuat GLB, layar loading, dan dukungan tekstur. `Builder` sekarang membuang data tekstur dari setiap bentuk.
- Mode pratinjau (hanya saat pengembangan): satu aset dilihat dari depan, samping, belakang, dan 3/4, sama seperti turnaround.
- Bahan dan cahaya baru yang lebih lembut, dengan palet dari desain.

**Selesai kalau:** satu kubus bertekstur dari Blender tampil di game dan di mode pratinjau.

### 1. Tokoh utama (selesai 30 Desember 2026)
- Budi lengkap: rambut jabrik, kaus raglan, celana kargo, sandal jepit, tas.
- Ekspresi awal: biasa, senang, kaget, kesal, plus kedipan.
- Semua gerakan lama: diam, jalan, lari, lompat, sepeda, di air, masak.

**Selesai kalau:** tampilannya cocok dengan empat sudut di Character Sheet, dan semua gerakan jalan tanpa bagian tubuh yang tembus parah.

### 2. Rumah Budi dan potongan gang di depannya (selesai 30 Desember 2026, gaya disetujui)
- Rumah sesuai turnaround, termasuk pintu belakang, sangkar burung, meteran listrik, bangku, dan jemuran.
- Komponen bangunan yang bisa dipakai ulang: genteng, seng, kusen, pintu, tiang, plester dengan cat bawah.
- Sekitar 25 meter gang: paving, selokan berair, jembatan, pagar bambu, tembok bata terkelupas, pot, tiang, kabel.

**Selesai kalau:** tangkapan layar dari depan rumah terasa satu gaya dengan "In-Game Environment Preview". **Di sini kamu menilai gayanya sebelum dilanjutkan ke seluruh gang**, karena mengubahnya masih murah.

### 3. Seluruh gang (dibuat 30 Desember 2026)
- Rumah tetangga: Tipe A, B, dan C dari komponen tahap 2, dengan warna cat dan isi teras berbeda. Tangga Tipe C hanya hiasan dulu.
- Warung, rental PS, pos ronda, dan musala.
- Properti: gerobak cilok, telepon umum, pompa air, tangki dan antena, tempat sampah ban, sepeda.

**Selesai kalau:** pemain bisa berkeliling dari rumah ke warung, pos ronda, dan musala tanpa tersangkut.

### 4. Warga (selesai 30 Desember 2026)
- Udin, Siti, Ibu, penjaga warung, Pak RT, dan pejalan kaki memakai kerangka baru.
- Usulan dari lembar "Friends / NPC": **Udin** = anak bertopi terbalik, **Siti** = anak berbando kuning, **Raka** = anak berkacamata (dipakai nanti).
- Ayam dan kucing kampung menggantikan ayam yang sekarang.
- Orang dewasa belum ada di desain. Aku turunkan dari gaya yang sama kecuali kamu menambah gambarnya.

**Selesai kalau:** quest "Disuruh Ibu" bisa dimainkan dari awal sampai akhir dengan semua model baru.

### 5. Lapangan dan pemolesan (dibuat 30 Desember 2026, target segitiga belum tercapai)
- Lapangan tanah, gawang bambu, pohon mangga dengan ayunan ban, area kelereng.
- Cahaya pagi, sore, dan malam disetel ulang.
- Performa dirapikan.

**Selesai kalau:** quest bola dan masak-masakan tetap bisa diselesaikan, dan target performa tercapai.

Hasil:

- Lapangan (`src/world/lapangan.ts`): tanah gundul di tengah dan depan gawang, garis kapur pudar, gawang bambu berjaring, pohon mangga dengan ayunan ban, dan area kelereng. Ukuran gawang tidak berubah.
- Yuyu (nama lama: kepiting) dan ikan digambar per kawanan: satu perintah gambar untuk semua yuyu dan satu per jenis ikan. Kunci simpanan tetap `kepiting`.
- Angkot, mobil keluarga, sedan, dan motor bebek dibentuk ulang. Pengendara motor memakai perakit warga (`villager.ts`). Lampu kendaraan menyala saat malam.
- Beban di lima titik (jendela 1024 x 768): 187 sampai 296 draw call, target 450 tercapai. Segitiga: lapangan 616 ribu, sawah 613 ribu, pusat 714 ribu, gang 775 ribu, kali 903 ribu. Gang dan kali masih di atas target 750 ribu.
- Uji: bola masuk gawang tercatat gol dan yuyu bisa ditangkap. Quest masak-masakan belum dimainkan sampai selesai.
- Cahaya pagi, sore, dan malam hanya dilihat, tidak disetel ulang.

### 6. Fasilitas desa
- SD Negeri menggantikan sekolah lama di (-92, 20).
- Balai desa, puskesmas, warnet, dan koperasi di sepanjang jalan besar. Posisi pastinya ditentukan setelah gang selesai.

**Selesai kalau:** semua bangunan bisa didatangi dan tidak menghalangi angkot atau rute quest.

### 7. Sawah dan sungai
- Petak sawah berair dengan pematang, gubuk jerami, orang-orangan sawah.
- Sungai berbatu, jembatan bambu, rumpun bambu dan pisang, kambing dan bebek.

**Selesai kalau:** quest cari ikan dan kepiting tetap bisa diselesaikan.

## Performa

Angka sekarang diukur di dua titik dalam game, layar 1024 x 768:

| Titik | Draw call | Segitiga |
|---|---|---|
| Depan rumah | 565 | 541 ribu |
| Tengah gang, menghadap jalan besar | 790 | 604 ribu |

Setelah tahap 2 (layar 1400 x 800): depan rumah 430 draw call dan 632 ribu segitiga, tengah gang 749 dan 656 ribu. Draw call di gang turun lagi saat warga diganti di tahap 4.

Setelah tahap 3 (1400 x 800, RTX 3050), **target belum tercapai**. Bangunan jauh sudah memakai versi ringan (`_jauh`) dan perabot kecil disembunyikan dari jauh.

| Titik | Draw call | Segitiga | Waktu per frame |
|---|---|---|---|
| Depan rumah | 532 | 761 ribu | 6,8 ms |
| Tengah gang, menghadap jalan besar | 819 | 871 ribu | 7,8 ms |
| Gang dekat rumah Tipe C | 757 | 1.020 ribu | 8,1 ms |
| Gang barat (terberat) | 1.075 | 1.177 ribu | 8,0 ms |

Setelah tahap 3 dan 4 digabung (1400 x 800, titik ukur bisa sedikit berbeda dari tabel di atas): draw call di depan rumah sudah memenuhi target, sisanya belum. Lanjutannya ada di `PLAN-OCCLUSION.md`.

| Titik | Draw call | Segitiga |
|---|---|---|
| Depan rumah | 291 | 775 ribu |
| Tengah gang (-14, -34), menghadap jalan besar | 556 | 925 ribu |
| Gang (-10, -34), ke timur | 553 | 1.125 ribu |
| Gang barat (-80, -34), ke timur | 773 | 1.239 ribu |

Target di titik yang sama: **paling banyak 450 draw call dan 750 ribu segitiga**. Draw call bisa turun karena satu karakter sekarang terdiri dari puluhan potongan terpisah. Total unduhan model dan tekstur area ini ditargetkan di bawah 15 MB.

## Risiko

| Risiko | Penanganan |
|---|---|
| Karakter buatan skrip kurang luwes dibanding gambar | Dikerjakan paling awal. Kalau hasilnya kurang, model diganti buatan artis tanpa mengubah kode game |
| Pindah posisi merusak quest dan tabrakan | Lantai, titik interaksi, rute NPC, dan minimap diperbarui bersama. Quest dites ulang tiap tahap |
| Selokan membuat pemain tersangkut | Selokan dangkal, bisa dilompati, dan selalu ada jembatan di depan pintu |
| Gang rapat membuat kamera terhalang | Pagar dan properti kecil diabaikan kamera. Jarak kamera dites di gang |

## Yang perlu kamu putuskan

Kalau tidak ada jawaban, aku pakai usulannya.

1. **Nama warung.** Desain menulis "Warung Bu Siti", cerita menulis "Warung Bu Tini". Usulan: **Bu Tini**, karena Siti sudah jadi nama teman satu geng.
2. **Tokoh utama.** Desain: Budi, 8 tahun, Semarang. Cerita: sekitar 10 tahun, nama dipilih pemain, kampung Sukamaju. Usulan: **Budi jadi nama dan tampilan bawaan**, umur dan lokasi mengikuti cerita.
3. **Tabung gas hijau 3 kg.** Tabung ini baru dibagikan mulai 2007, sedangkan cerita berlatar 2003. Usulan: ganti dengan **jeriken dan drum minyak tanah**.
4. **Judul.** Desain memakai "Si Bocil: Kampung Kecil, Seribu Cerita", game memakai "Bocil Simulator". Tidak menghambat tahap mana pun, jadi judul lama dibiarkan sampai kamu memilih.
5. **Koperasi.** Kopdes Merah Putih baru ada tahun 2025, sedangkan permainan berlangsung tahun 2003. Usulan: di tahun 2003 papannya **"KUD Sukamaju"**, lalu berganti jadi "Kopdes Merah Putih" di bingkai cerita 2026.
6. **Merek asli.** Chiki, Anak Mas, dan Tamiya adalah merek yang masih ada. Usulan: pakai **nama plesetan** di dalam game supaya aman kalau dirilis.
