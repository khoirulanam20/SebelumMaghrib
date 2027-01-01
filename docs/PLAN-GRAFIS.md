# Plan: Grafis

Tujuan: game terlihat lebih hidup dan sinematik lewat enam teknik, **tanpa mengubah gaya kartun yang sudah disetujui** dan tanpa membuat game berat.

Status: disepakati 30 Desember 2026. Kecepatan waktu dan tahap 0 sampai 3 sudah dibuat. Tahap 4 dan 6 dibuat 1 Januari 2027, menunggu penilaian. Mode Ultimate untuk PC dicatat 31 Desember 2026 dan belum dikerjakan. **Empat tingkat yang benar-benar beda sudah dibuat dan diukur di PC (31 Desember 2026):** di depan rumah, segitiga yang digambar 835 ribu di Tinggi, 662 di Sedang, 453 di Rendah, dan 284 di Irit. Turunnya sekitar sepertiga dari Sedang ke Rendah dan dari Rendah ke Irit. Dari Tinggi ke Sedang hanya seperlima, sisanya dari ketajaman gambar dan bayangan. Irit dan Rendah belum dinilai di Itel, Sedang belum di iPhone.

**Optimasi menunggu chapter 1 selesai** (diputuskan 31 Desember 2026). PC sudah aman. HP Android kelas bawah sudah lumayan, tetapi grafisnya perlu disesuaikan. Yang dikerjakan nanti:

- Atur grafis khusus HP lemah: apa yang dikurangi dan apa yang harus tetap bagus, dinilai langsung di HP-nya.
- Sederhanakan rumah, pagar, dan tumbuhan yang jauh (tahap 4 `PLAN-OCCLUSION.md`). Occlusion culling sudah menyala, tetapi hematnya kecil di kampung.
- Pastikan benda hitam di Itel S25 sudah hilang. Terakhir terukur 36 fps di sana, dan perbaikannya belum dipastikan di HP itu.
- Ukur sebelum dan sesudahnya dengan `?ukur=hp`.

## Kesimpulan

| Teknik | Dipakai untuk | Keputusan | Tahap |
|---|---|---|---|
| Color grading | Suasana pagi, siang, senja, malam | Dibuat penuh. Paling murah, efeknya ke seluruh layar | 1 |
| Emissive bloom | Jendela, lampu, tungku, layar ding dong | Dibuat penuh, hanya untuk benda bercahaya | 2 |
| Procedural instancing | 39 rumah, pohon, semak, perabot | Dibuat penuh. Syarat sebelum desa ditambah | 3 |
| PBR texture | Paving, genteng, seng, ubin, kayu, semen | **Versi bergaya**: permukaan benda mati saja, tokoh tetap seperti sekarang | 4 |
| Planar reflection | Kali, sawah, lantai mall | Satu pantulan aktif pada satu waktu, resolusi kecil | 5 |
| Volumetric light | Kabut pagi, sinar di sela pohon dan teras, kerucut lampu | Versi murah dulu, versi penuh hanya di mode Tinggi | 6 |

Urutannya dari yang paling besar hasilnya per usaha. Tahap 3 boleh didahulukan kalau tahap D `PLAN-TATA-LETAK.md` mau segera dimulai.

## Kondisi sekarang

- Three.js 0.188 dengan `WebGLRenderer`. Gambar langsung ke layar: belum ada efek layar dan belum ada *tone mapping*.
- Hampir semua benda memakai `MeshToonMaterial` dengan gradasi lembut (`src/core/materials.ts`).
- Ada 13 tekstur kampung, semuanya hanya warna. Belum ada peta timbul (*normal*) atau kekasaran (*roughness*).
- Rumput dan padi sudah memakai instancing. Rumah, pohon, dan perabot digandakan lalu digabung per petak.
- Air hanya warna rata dengan bercak putih, tanpa pantulan.
- Cahaya jendela sudah menyala saat malam, tetapi tidak berpendar.

### Beban sekarang

Diukur 30 Desember 2026 di commit `3ca01db`, layar 1024 x 768, RTX 3050. Titiknya tidak sama persis dengan tabel di plan lain.

| Titik | Draw call | Segitiga | Tanpa bayangan | Waktu per frame |
|---|---|---|---|---|
| Depan rumah | 331 | 857 ribu | 121 / 401 ribu | 8,2 ms |
| Gang | 265 | 797 ribu | 85 / 353 ribu | 5,8 ms |
| Warung | 410 | 848 ribu | 173 / 398 ribu | 5,4 ms |
| Kali | 320 | 639 ribu | 222 / 395 ribu | 3,4 ms |
| Sawah | 334 | 644 ribu | 130 / 333 ribu | 3,7 ms |
| Lapangan | 237 | 535 ribu | 127 / 284 ribu | 3,3 ms |
| Dalam mall | 99 | 280 ribu | 40 / 160 ribu | 2,8 ms |

Draw call sudah di bawah target 450. Segitiga masih di atas target 750 ribu di tiga titik, dan **sekitar separuhnya dari bayangan**. Laptop biasa dan HP belum diuji.

## Keputusan (30 Desember 2026)

**1. Waktu memakai hitungan RDR 2.** Satu hari penuh 48 menit sungguhan, jadi satu jam di game sama dengan 2 menit. Sudah diterapkan di `game.ts`.

| Rentang di game | Sebelumnya | Sekarang |
|---|---|---|
| Satu hari main, 07.00 sampai 19.00 | 12 menit | 24 menit |
| Peringatan magrib sampai dipaksa pulang, 17.45 sampai 19.00 | 75 detik | 150 detik |

Beberapa sumber menyebut malam di RDR 2 berjalan lebih cepat daripada siang, tetapi angkanya tidak sama. Di sini kecepatannya dibuat rata. Ditinjau lagi saat malam dibuka di Bab 8 (Pasar Malam).

**2. Kilap tipis saja, disepakati.** Hanya di genteng, seng, ubin, kayu, semen, dan paving. Tokoh, tanaman, dan tanah tidak diubah. Rumah Budi dinilai dulu sebelum diterapkan ke semua.

## Tiga tingkat kualitas

| | Rendah | Sedang | Tinggi |
|---|---|---|---|
| Color grading | Tidak | Ya | Ya |
| Bloom | Tidak | 270 piksel | 540 piksel |
| Peta timbul dan kilap | Tidak | Ya | Ya |
| Pantulan | Warna langit saja | 384 px, tiap 2 frame | 768 px |
| Volumetric | Kabut rendah saja | Ditambah kerucut lampu | Ditambah sinar penuh |
| Bayangan | 1024 | 2048 | 2048 |

Awalnya dipilih lewat `?grafis=rendah|sedang|tinggi`, lalu masuk menu setelan. Kalau frame lambat terus selama beberapa detik, game turun satu tingkat sendiri.

## Empat tingkat yang benar-benar terasa beda (disetujui 31 Desember 2026, belum dikerjakan)

Pemilik ingin Irit, Rendah, Sedang, dan Tinggi di Setelan jelas bedanya. Sekarang belum:

- **Sedang dan Tinggi hampir sama.** Satu-satunya beda adalah kehalusan cahaya lampu.
- **Irit dan Rendah mirip di layar komputer biasa.** Bedanya jarak pandang, sedangkan beda ketajamannya hanya terlihat di layar yang rapat seperti HP.
- **Gunung digambar penuh di semua tingkat,** termasuk Irit.

Pembagiannya:

| Yang diatur | Irit | Rendah | Sedang | Tinggi |
|---|---|---|---|---|
| Untuk siapa | HP lemah | HP biasa | HP kuat dan PC biasa | PC dengan kartu grafis |
| Ketajaman gambar | Di bawah layar, sekitar 0,75 | 1, seperti layar biasa | Sampai 1,5 | Sampai 2 |
| Bayangan | Bulatan di bawah kaki | Bayangan matahari kasar, dekat saja | Bayangan sedang | Bayangan tajam dan lebih jauh |
| Jarak pandang | 90 m | 150 m | Penuh | Penuh |
| Gunung dan pohon luar | Gunung sederhana, tanpa pohon luar | Gunung sederhana, sedikit pohon | Penuh, yang jauh disederhanakan | Penuh |
| Rumput dan rumah detail | Dekat sekali | Dekat | Seperti sekarang | Lebih jauh |
| Cahaya lampu malam | Tanpa pendar | Tanpa pendar | Pendar biasa | Pendar halus |
| Warga yang jauh | Gerakannya paling jarang dihitung | Jarang | Agak jarang | Selalu |

Yang **tidak boleh berubah** di tingkat mana pun: jumlah warga, cerita, petunjuk misi, wajah tokoh saat bicara, dan jarak orang serta kendaraan mulai terlihat saat menyeberang.

**Di Setelan:**
- Di bawah pilihan Grafis ada satu kalimat yang menjelaskan tingkat itu, misalnya "Paling ringan. Pemandangan jauh tertutup kabut."
- Perubahannya langsung terlihat tanpa memuat ulang.
- "Otomatis" menulis tingkat yang sedang dipakai, misalnya "Otomatis (Rendah)".

**Syarat selesai:**
- Foto tempat yang sama di empat tingkat, siang dan malam, bisa dibedakan tanpa membaca tulisannya.
- Setiap turun satu tingkat, beban gambarnya turun paling sedikit seperempat, diukur di titik yang sama.
- Pergantian tingkat tidak membuat benda hilang atau muncul di dekat pemain.
- Irit dan Rendah dinilai di Itel, Sedang di iPhone.

**Hasil ukur 31 Desember 2026** (PC, 9 titik, sebelum dan sesudah putaran 1): menggambar 7,7 menjadi 8,3 ms di Sedang dan 5,1 menjadi 5,5 ms di Irit. Hitungan game 1,7 menjadi 2,2 ms. Tambahan terbesarnya pemandangan luar batas, sampai 81 ribu segitiga di sawah. Gunung sendiri 25 ribu di semua tingkat.

## Tahapan

Tiap tahap berakhir dengan game yang bisa dimainkan, dan tiap fitur bisa dimatikan sendiri untuk dibandingkan.

### 0. Pondasi (selesai 30 Desember 2026)
- `src/render/kualitas.ts` (baru): tiga tingkat di atas dan pengaturan otomatisnya.
- `src/render/efek.ts` (baru): urutan efek layar. Memakai `outputBufferType: HalfFloatType` dan `renderer.setEffects()` bawaan Three.js, jadi `EffectComposer` tidak diperlukan dan *antialias* tetap jalan.
- Mode Rendah tetap menggambar langsung ke layar seperti sekarang.
- Alat ukur: satu perintah untuk mencatat tujuh titik di tabel atas. Dipakai bersama tahap 1 `PLAN-OCCLUSION.md`.

**Selesai kalau:** tanpa efek apa pun, gambar mode Sedang sama dengan sekarang, dan biaya pondasinya tercatat.

**Catatan hasil:**
- Bawaannya mode Sedang. Sedang dan Tinggi masih sama persis; pembedanya menyusul di tahap 2, 5, dan 6. Mode Rendah menggambar langsung ke layar dengan bayangan 1024.
- Penurunan otomatis: kalau rata-rata di bawah 40 fps selama 5 detik, turun satu tingkat. Kalau tidak menjadi lebih cepat, tingkat semula dikembalikan. Tidak berlaku kalau tingkat dipilih lewat `?grafis=`. Baru diuji dengan simulasi, belum di komputer yang memang lambat.
- Selisih gambar tanpa pengolahan warna: rata-rata 0,1 sampai 0,4 dari 255 di rumah, gang, dan mall. Di kali 2,6, karena air tembus pandang sekarang dicampur dengan hitungan cahaya yang benar. Airnya sedikit lebih terang.
- Alat ukur memakai `?ukur` dari `PLAN-OCCLUSION.md`.

### 1. Color grading (selesai 30 Desember 2026, menunggu penilaianmu)
- Satu shader kecil: warna bayangan, warna terang, kontras, saturasi, dan vignette tipis.
- Nilainya ditambahkan ke tabel jam (`KEY`) di `sky.ts`, jadi berubah halus mengikuti waktu:

| Waktu | Arah warna |
|---|---|
| Pagi | Terang hangat pucat, bayangan kebiruan, kontras rendah |
| Siang | Netral dan cerah, hijau sedikit lebih segar |
| Senja | Terang oranye, bayangan ungu, saturasi naik |
| Malam | Biru, saturasi turun, lampu tetap hangat |
| Kilas balik (nanti) | Kekuningan seperti foto lama, untuk bingkai cerita di `CERITA.md` |

- *Tone mapping* Neutral dicoba di sini, supaya cahaya terang tidak langsung menjadi putih rata. Dipakai hanya kalau warna siang tidak bergeser.

**Selesai kalau:** tangkapan layar di empat waktu jelas berbeda suasananya, dan warna kulit serta baju Budi tetap sesuai desain.

**Catatan hasil:**
- Nilai warnanya ada di `src/render/warna.ts`, bukan di `sky.ts`, supaya mudah disetel. Warna kilas balik belum dibuat.
- **Tone mapping Neutral tidak dipakai.** Siang hari menjadi lebih gelap sekitar 8 sampai 12 dari 255 di semua titik uji.
- Biaya pondasi dan color grading bersama, 1400 x 800 di RTX 3050: rumah 5,6 menjadi 5,9 ms, gang 4,7 menjadi 5,2 ms, kali 4,1 menjadi 4,2 ms, mall 3,0 menjadi 3,5 ms. Masih dalam batas 0,5 ms.

### 2. Emissive bloom (selesai 30 Desember 2026, menunggu penilaianmu)
- Kecerahan `nightMat` dan `glowMat` dinaikkan melewati 1, lalu `UnrealBloomPass` memakai ambang di atas 1. Hanya benda bercahaya yang berpendar; dinding putih dan awan tidak.
- Bahan bercahaya dipisah menurut jenis: jendela, lampu jalan, api, layar. Sekarang satu bahan dipakai bersama, sehingga layar ding dong dan jendela gedung tidak bisa diatur terpisah.
- Api tungku berkedip pelan. Matahari dan bulan ditambahkan ke langit, karena sekarang belum ada wujudnya.
- Lampu yang menerangi sekitar tetap dibatasi lima seperti sekarang. Lampu lain cukup berpendar.
- Mode Rendah memakai kecerahan lama supaya warnanya tidak rusak.

**Selesai kalau:** pukul 18.40 jendela dan lampu berpendar hangat, dan pukul 12.00 dinding putih tidak ikut berpendar.

**Catatan hasil:**
- **`UnrealBloomPass` tidak dipakai.** Dengan ambang kecerahan, jendela harus dibuat hampir putih supaya berpendar. Gantinya, bahan bercahaya menandai kuat pendarnya sendiri lewat alpha di atas 1. Dinding dan awan tidak mungkin ikut, dan warna lampu tetap hangat.
- Jenis cahaya ada di `aturCahaya()` di `materials.ts`: jendela, jalan, lampu, api, layar. Kekuatan keseluruhannya `KUAT` di `efek.ts`.
- Lebar pendar tidak bergantung pada ukuran layar. Sedang memakai gambar setinggi 270 piksel, Tinggi 540; di tangkapan layar hampir tidak terlihat bedanya.
- Tambahan: tiang listrik di Gang Melati mendapat bola lampu, dan lampu warung dipindah ke posisi warung yang baru.
- Satu gunung di barat daya digeser supaya matahari terbenam di celahnya. Matahari yang terlihat sedikit lebih rendah dari sumber cahayanya, dengan arah mendatar yang sama.
- Bulan tidak searah dengan bayangan malam, supaya bisa terlihat dari kamera biasa.
- Biaya di RTX 3050, 1400 x 800: paling banyak 0,4 ms (kota, 3,1 menjadi 3,5 ms). Di titik lain 0 sampai 0,2 ms, setara dengan goyangan pengukurannya.

### 3. Procedural instancing (dibuat 30 Desember 2026, menunggu penilaianmu)
- Rumah, warung, dan perabot memakai `BatchedMesh`: satu per bahan. Tiap bentuk disimpan sekali, lalu digambar di banyak posisi. Benda di luar pandangan dilewati satu per satu, bukan per petak 60 m.
- Pohon, semak, pisang, dan bambu: 3 sampai 4 bentuk per jenis yang digandakan dengan putaran, ukuran, dan warna berbeda. Sekarang 125 pohon dan 420 semak masing-masing punya bentuk sendiri di memori.
- **Bagian proseduralnya:** `src/world/ragam.ts` (baru) menentukan isi tiap kaveling dari nomor rumahnya: warna cat, umur genteng, jenis pagar, jumlah pot, jemuran, sepeda. Hasilnya selalu sama setiap kali dimuat, jadi aman untuk multiplayer. Pilihan khusus tetap bisa ditulis di `desa.json`.
- Versi `_jauh` dipilih per rumah, dan jarak gantinya dibuat berbeda saat mendekat dan menjauh.

**Batasnya:** instancing menghemat memori dan draw call, **bukan segitiga**. Penghematan segitiga datang dari versi jauh dan bayangan yang lebih ringan. Karena itu tahap ini dikerjakan bersama tahap 4 dan 5 `PLAN-OCCLUSION.md`, bukan dibuat dua kali.

**Selesai kalau:** dengan 39 rumah terpasang, semua titik ukur di bawah 450 draw call dan 750 ribu segitiga termasuk bayangan, dan tidak ada dua rumah bersebelahan yang tampak kembar.

**Catatan hasil:** target tercapai di 12 titik ukur saat selesai dibuat: paling banyak 418 draw call dan 700 ribu segitiga. Setelah kepiting dibentuk ulang (`1e38e7f`), mulut gang naik menjadi 683 draw call: 17 ekor, masing-masing sekitar 33 mesh, memakai 450 di antaranya. Sebelas titik lain tetap di bawah batas. Angka "sebelum" sudah termasuk bayangan ringan dari tahap 5 `PLAN-OCCLUSION.md`.

| Titik | Draw call | Segitiga (ribu) |
|---|---|---|
| Depan rumah | 276 > 220 | 806 > 586 |
| Tengah gang | 333 > 246 | 937 > 700 |
| Mulut gang | 458 > 418 | 791 > 527 |
| Depan warung | 333 > 237 | 930 > 656 |
| Jalan desa | 264 > 208 | 691 > 477 |
| Kali | 246 > 235 | 775 > 475 |
| Sawah | 216 > 184 | 704 > 429 |

- **Memori JavaScript** turun dari 434 ke sekitar 200 MB.
- **Waktu per frame** hanya turun 0,1 sampai 0,4 ms di RTX 3050, 1400 x 800, kamera diam. Belum diukur di komputer lemah.
- `src/render/kumpulan.ts` menyimpan tiap bentuk sekali dan menggambarnya lewat `BatchedMesh`, satu per bahan. Pemeriksaan bawaan `BatchedMesh` dimatikan karena menambah 0,3 sampai 0,9 ms di CPU; gantinya `saring()`, sekali per frame.
- **Tumbuhan** punya 3 sampai 60 pola per jenis, dibedakan oleh putaran dan ukuran. Tiap pola punya versi ringan untuk jarak jauh dan bayangan. Tanaman baru di `tumbuhan.ts` dibungkus `berpola(...)`.
- **Rumput dan padi** memakai satu segitiga per helai kalau petaknya lebih dari 18 m dari kamera.
- **Cat rumah** ada di `src/world/ragam.ts`: 8 warna tembok dan 3 umur genteng, dan rumah dalam jarak 28 m dibuat tidak sewarna. Pagar, pot, dan jemuran masih diatur di `gang.ts`. Pilihan khusus lewat `desa.json` belum dibuat.
- `?ukur=cek`: 288 arah kamera, tidak ada gambar yang berbeda.

### 4. PBR bergaya
- `tools/blender/bangunan.py` sudah membuat tekstur dari rumus. Dari rumus yang sama dibuat juga peta tinggi, lalu diubah menjadi peta timbul dan kekasaran. Jadi celah paving di warna dan di timbulannya pas, dan tidak perlu mengunduh aset.
- Enam bahan pertama: paving, genteng, seng, ubin, kayu, semen. Tembok menyusul kalau hasilnya bagus.
- `softFrom()` di `materials.ts` membuat bahan baru untuk enam nama itu: perhitungan kilap dari `MeshStandardMaterial`, tetapi gradasi terang-gelapnya tetap memakai gradasi sekarang. Bahan lain tidak berubah.
- Pantulan langit di permukaan memakai peta langit kecil yang dibuat ulang tiap beberapa menit waktu game, bukan tiap frame.
- Tambahan unduhan ditargetkan paling banyak 2 MB. Model dan tekstur sekarang sekitar 7,8 MB.

**Selesai kalau:** rumah Budi dan potongan gang di depannya selesai dulu. **Di sini kamu menilai gayanya sebelum dilanjutkan.**

**Dibuat 1 Januari 2027, menunggu penilaianmu.** Caranya lebih sederhana dari rencana di atas:
- Timbulnya dihitung dari terang-gelap gambar yang sudah ada. Tidak ada tekstur baru, jadi unduhannya tidak bertambah.
- Tiap bahan punya empat angka di tabel `KULIT` (`src/core/materials.ts`): timbul, kilap, ketajaman kilap, dan pantulan langit. Semua memakai shader yang sama.
- Seng dan ubin paling berkilap. Karat di seng tidak ikut berkilap. Genteng, kayu, dan semen hanya sedikit. Tembok ikut timbul tipis.
- Pantulan langitnya satu warna dari cahaya langit, bukan peta langit kecil.
- Gradasi kartunnya tetap. Menyala di Sedang dan Tinggi.
- Paling terasa di atap seng pasar sore hari. Di kayu dan tembok bedanya halus.

### 5. Planar reflection (kali dan sawah sudah, lihat [Air](PLAN-AIR.md); lantai mall belum)
- Pantulan berarti menggambar dunia sekali lagi dari bawah air. Di kali itu bisa menambah sampai 222 draw call dan 395 ribu segitiga, jadi harus dibatasi:
  - Hanya satu pantulan aktif: yang terdekat dan terlihat di layar.
  - Yang dipantulkan hanya langit, gunung, awan, bangunan versi jauh, pohon, dan tokoh. Rumput, perabot kecil, dan bayangan baru tidak ikut.
- Tiga tempat: **kali**, **sawah** (semua petak sama tinggi, jadi cukup satu pantulan), dan **lantai mall** (samar, sekitar 15%).
- Memakai `Reflector` bawaan sebagai dasar, dengan hasil pantulannya dimasukkan ke shader air yang sekarang. Pantulan bergoyang mengikuti riak, dan lebih kuat saat dilihat mendatar. Riak putih kartunnya dipertahankan.
- Nanti: genangan sesudah hujan untuk Bab 7, memakai sistem yang sama.

**Selesai kalau:** jembatan dan langit senja terpantul di kali, tambahan bebannya paling banyak 100 draw call, dan tidak ada benda yang muncul mendadak di pantulan.

### 6. Volumetric light
Dikerjakan dari yang paling murah:
1. **Kabut rendah.** Lebih tebal di sawah dan kali pada pukul 5 sampai 8, menipis sesudahnya. Hanya menambah hitungan kecil di kabut yang sudah ada.
2. **Kerucut cahaya.** Bentuk tembus pandang di bawah lampu jalan, pintu warung, dan lampu mall. Memudar kalau kamera mendekat.
3. **Sinar penuh, hanya mode Tinggi.** Shader menelusuri udara di depan kamera dan memeriksa peta bayangan yang sudah ada, sehingga sinar muncul di sela daun dan tiang teras. Seperempat resolusi, lalu dihaluskan. Aktif pagi dan sore saja.

**Kenapa bukan *god rays* biasa:** cara itu butuh matahari terlihat di layar. Di game ini matahari paling rendah sekitar 17 derajat, sedangkan kamera bawaan hanya melihat sampai sekitar 10 derajat di atas cakrawala. Sinarnya hampir tidak pernah muncul.

**Selesai kalau:** kabut pagi di sawah dan sinar sore di teras rumah Budi terlihat jelas, tanpa kotak-kotak atau kedipan saat kamera bergerak.

**Dibuat 1 Januari 2027, menunggu penilaianmu:**
- **Kabut rendah** (`src/render/kabut.ts`), Sedang dan Tinggi. Tebal di sawah dan kali, tipis di kampung dan pasar. Mulai pukul setengah lima, paling tebal pukul 5 sampai setengah 7, habis lewat pukul 8. Menumpang kabut jauh, jadi tidak menambah draw call. Airnya sendiri tidak diubah, tetapi ikut tertutup kabut saat pagi.
- **Kerucut lampu** (`src/render/sorotLampu.ts`), Sedang dan Tinggi. Ada di lampu gang, lampu jalan raya dekat pasar, halte kampung, dan warung Mbah. Di tanah ada lingkaran terang. Kios, los, dan atap halte hanya punya lingkarannya. Warung ikut padam saat tutup. Lampu mall belum.
- **Sinar matahari** (`src/render/sinar.ts`), hanya Tinggi, pagi dan sore. Yang paling terlihat cahaya hangat ke arah matahari yang terpotong rumah dan pohon. Garis sinar yang tajam di sela daun tipis, karena daunnya rapat dan dibuat supaya gambarnya tidak pucat.
- Saat kamera digeser pelan, kedipannya sama dengan tanpa sinar.

### 7. Mode Ultimate untuk PC (belum dikerjakan)
Permintaanmu: di PC grafisnya penuh, tanpa dihemat. Dikerjakan nanti, sesudah tahap 4 sampai 6, karena sebagian besar isinya dari sana.

**Kondisi sekarang:** PC mulai dari mode Sedang. Bedanya dengan Tinggi hanya ketajaman pendar cahaya (270 dan 540 piksel), jadi memilih Tinggi hampir tidak mengubah gambar.

| | Tinggi sekarang | Ultimate (usulan) |
|---|---|---|
| Ketajaman gambar | Paling banyak 1,75 kali | Mengikuti layar, paling banyak 2 kali |
| Bayangan | 2048 | 4096, tepinya lebih halus |
| Pendar cahaya | 540 piksel | 1080 piksel |
| Benda jauh | Cepat diganti versi sederhana | Versi lengkap sampai jarak lebih jauh |
| Rumput dan padi | Disederhanakan sesudah 18 m | Lengkap sampai jarak lebih jauh |
| Lampu malam yang menerangi sekitar | Lima | Lebih banyak, jumlahnya menurut hasil ukur |
| Permukaan, pantulan air, sinar matahari | Belum ada | Versi penuh dari tahap 4, 5, dan 6 |

- **Pilihan baru "Ultimate" di Setelan.** Di PC, "Otomatis" mulai dari Ultimate dan turun sendiri kalau lambat. HP tetap mulai dari Rendah dan tidak pernah naik ke Ultimate sendiri.
- Isi dan cerita game sama di semua mode. Gaya kartunnya juga tetap.
- Batasnya 60 fps di PC kamu (RTX 3050), bukan 12 ms seperti mode lain. Yang membuatnya di bawah itu dikurangi.

**Selesai kalau:** gambar Ultimate dan Sedang jelas berbeda saat disandingkan di gang, warung, kali, dan pasar malam. PC kamu tetap 60 fps di semua titik ukur, dan angka di HP tidak berubah.

## Batas biaya

Target tambahan waktu per frame di RTX 3050, 1400 x 800. Angka ini **target, belum diukur**. Tahap yang melewati batas disederhanakan atau dipindah ke mode Tinggi.

| Bagian | Batas |
|---|---|
| Pondasi dan color grading | 0,5 ms |
| Bloom | 0,8 ms |
| PBR bergaya | 0,7 ms |
| Pantulan | 1,5 ms, hanya saat air terlihat |
| Volumetric, versi murah | 0,3 ms |
| Volumetric, sinar penuh | 1,5 ms |

Semua mode di RTX 3050 harus tetap di bawah 12 ms, supaya ada sisa sebelum batas 16,7 ms (60 fps). Mode Rendah wajib diuji di laptop tanpa kartu grafis terpisah sebelum tahap 4.

## Berkas yang berubah

| Berkas | Perubahan | Tahap |
|---|---|---|
| `src/main.ts` | Pengaturan renderer dan pemasangan efek | 0 |
| `src/render/` | `kualitas.ts`, `efek.ts`, `warna.ts`, `pantulan.ts`, `sinar.ts` | 0, 1, 2, 5, 6 |
| `src/game/sky.ts` | Warna per jam, matahari dan bulan, kabut rendah | 1, 2, 6 |
| `src/core/materials.ts` | Bahan bercahaya per jenis, PBR bergaya | 2, 4 |
| `src/world/builder.ts`, `props.ts`, `gang.ts` | Instancing, jenis cahaya | 2, 3 |
| `src/world/ragam.ts` (baru) | Aturan variasi kaveling | 3 |
| `src/world/world.ts` | Tanaman instancing, shader air | 3, 5 |
| `tools/blender/bangunan.py` | Peta timbul dan kekasaran | 4 |
| `src/game/game.ts` | Kecepatan waktu seperti RDR 2 | Selesai |

## Risiko

| Risiko | Penanganan |
|---|---|
| Gaya kartun hilang | Tokoh tidak memakai PBR. Ada titik penilaian di tahap 4 |
| Warna siang yang sudah disetujui bergeser | Tahap 0 membandingkan gambar sebelum dan sesudah. Tone mapping dibatalkan kalau menggeser warna |
| Terlalu berat di HP dan laptop biasa | Mode Rendah tidak memakai efek layar sama sekali |
| `BatchedMesh` lambat di browser tanpa dukungan *multi-draw* | Diperiksa saat mulai. Kalau tidak ada, dipakai penggabungan per petak yang sekarang |
| Bertabrakan dengan sesi lain di `builder.ts`, `gang.ts`, `world.ts` | Tahap 0 sampai 2 hampir tidak menyentuh berkas itu. Tahap 3 dimulai setelah pekerjaan tata letak disimpan di git |

## Yang sengaja tidak dipakai

- **Pindah ke WebGPU.** Shader yang sudah ada harus ditulis ulang, dan keenam teknik ini bisa dibuat di WebGL.
- **`Water.js` bawaan Three.js.** Tampilannya air laut realistis, tidak cocok dengan gaya game.
- **Pantulan dari gambar layar (SSR).** Lebih berat dan bocor di tepi layar.
- **Tekstur foto dari internet.** Bertentangan dengan gaya dan aturan di `PLAN-KAMPUNG.md`.
