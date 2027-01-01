# Plan: Aset Halus dan Fisika

Tujuan: benda yang sering terlihat dari dekat menjadi halus dan rapi, tidak ada yang tembus, dan game tetap ringan.

Status: **analisa dan usulan, 1 Januari 2027. Belum ada yang dikerjakan.** Berjalan bersama [PLAN-PERFORMA.md](PLAN-PERFORMA.md), [PLAN-VISUAL.md](PLAN-VISUAL.md), dan [PLAN-POLES.md](PLAN-POLES.md).

## Keputusan yang sudah ada (1 Januari 2027)

- Selokan cukup memantulkan langit. Air sawah dan kali **tidak diubah**, kamu sudah suka.
- Fps tidak dibatasi. Targetnya setinggi mungkin.
- Pohon jauh boleh jadi gambar 2D. Tokoh jauh tetap 3D yang disederhanakan.
- Tetap memakai Three.js. Blender menjadi tempat membuat aset.

## Kesimpulan

1. **Sekitar separuh aset sudah lewat Blender, tetapi dengan dua mutu yang berbeda.** Tokoh dan hewan dibuat dengan cara halus. Bangunan dan perabot dirakit dari kotak dan tabung, sama seperti yang dibuat lewat kode.
2. **Jadi "pindah ke Blender" saja tidak cukup.** Yang membuat halus adalah caranya: tepi dibulatkan, permukaan dihaluskan, dan bayangan lekuk dipanggang.
3. **Hampir semua benda kecil yang kamu sebut masih dari kode:** benda di tangan, mangkok, isi tas, sepeda, barang warung, yuyu, dan ikan.
4. **Kaki tembus karpet dan tangan tembus badan bukan soal model.** Itu soal tokoh yang belum tahu ada benda di dekatnya. Perbaikannya ada di bagian fisika.
5. Usulanku: mulai dari **satu paket contoh** berisi empat benda. Kamu menilai hasilnya dulu, baru dilanjutkan ke semua.

## Daftar aset sekarang

### Sudah lewat Blender, cara halus

| Aset | Isi | Catatan |
|---|---|---|
| Farel | Kepala, rambut, kaus, celana, kulit, sandal, tas, batok | 66 ribu segitiga. Bentuknya sudah halus. Masalahnya di sendi: ketiak, lengan, tali tas |
| Warga dan anak-anak | 26 bagian: badan, 7 rambut, baju, rok, sandal, peci, kerudung, topi | Sudah punya versi ringan sejak 12 m |
| Ayam babon, ayam jago, kucing | Badan bertulang | Sudah halus |

### Sudah lewat Blender, tetapi dirakit dari kotak dan tabung

| Aset | Isi |
|---|---|
| Rumah | 3 tipe dengan variasi, masing-masing punya versi jauh |
| Tempat | Warung, rental PS, musala, pos ronda |
| Isi ruangan | Rumah Mbah dan musala |
| Perabot gang | Pagar, tembok, 3 pot, tiang, toren, antena, pompa, telepon umum, gerobak, jemuran, ban, krat, sepeda parkir |
| Tanaman gang | Pohon, semak, semak bunga, rumput |

### Masih dibentuk lewat kode

| Kelompok | Isi | Seberapa sering terlihat dekat |
|---|---|---|
| **Benda di tangan** | Sandal terbang, gimbot, garam, uang, buku utang, pulpen, kresek, kelereng, tazos, layangan, joran, ikan, bel, kacamata, sapu | Tiap adegan |
| **Alat makan dan jajanan** | Mangkok, piring, gelas, sendok, bakso, es | Tiap hari di meja makan |
| **Isi tas** | Semua barang di layar tas | Tiap buka tas |
| **Sepeda** | Sepeda Farel dan teman, dengan rantai dan gaya | Sering, mulai hari 4 |
| **Kendaraan** | Mobil, motor, helm, becak | Sering |
| **Hewan kecil** | Yuyu, ikan | Saat menangkap |
| **Barang warung** | Lebih dari 30 jenis: mi, kecap, sabun, toples, chiki, radio | Tiap jaga warung |
| **Dagangan pasar** | Lebih dari 40 jenis: sayur, buah, ikan, karung | Di pasar |
| **Bangunan lain** | Pasar, balai desa, puskesmas, sekolah, halte, gubuk, pangkalan, gudang, gawang | Sedang |
| **Tanaman lain** | Kelapa, pisang, bambu, beringin, pohon besar, pohon luar batas | Sedang |
| **Kamar Mbah** | Dipan, lemari, sajadah | Malam |
| **Tangan berjari** | Jari dan genggaman | Tiap adegan |
| **Dunia** | Tanah, jalan, selokan, air, sawah, gunung, langit, awan, kain jemuran, hujan | Selalu |

## Mana yang sebaiknya dibuat ulang

| Prioritas | Aset | Kenapa |
|---|---|---|
| **A, paling terlihat** | Mangkok, piring, gelas, sendok | Bulat, jadi sudut kasarnya paling kelihatan |
| A | Tas, sandal, buku, uang, kresek, gimbot, kelereng, senter, joran | Dipegang di depan kamera |
| A | Sepeda Farel | Dipakai terus, banyak pipa dan lingkaran |
| A | Sendi Farel: ketiak, siku, pergelangan, tali tas | Sumber tangan dan baju yang tembus |
| **B, sering terlihat** | Yuyu dan ikan | Dilihat dekat saat ditangkap |
| B | Motor Mas Yanto, becak, helm, sepeda teman | Muncul di adegan |
| B | Barang warung di barisan depan: toples, botol, krat, radio | Dekat kamera saat jaga warung |
| B | Perabot gang yang bulat: pot, toren, drum, galon, ban | Tepinya kasar |
| **C, sesudah rilis** | Dagangan pasar, bangunan pasar dan balai, tanaman | Banyak, tetapi jarang dilihat dekat |
| **Tetap lewat kode** | Tanah, jalan, selokan, air, sawah, gunung, langit, kain jemuran, rumput, isi rumah 2D | Bentuknya mengikuti peta, atau sudah bagus |

Ayam dan kucing sudah halus. Yang perlu hanya diperiksa gerak dan tabrakannya.

## Resep satu aset halus

Tiap aset baru mengikuti resep yang sama, supaya halus dan tetap ringan:

| Langkah | Isinya |
|---|---|
| Bentuk | Tepi dibulatkan dan permukaan dihaluskan di Blender. Tidak ada bidang yang saling memotong |
| Cahaya lekuk | Gelap di lekukan dipanggang ke warna benda, jadi tidak dihitung saat main |
| Tiga versi | Dekat, sedang, dan jauh. Yang jauh boleh jadi papan 2D |
| Titik pegang | Tiap benda membawa titik untuk tangan kiri dan kanan, dan bentuk genggamannya |
| Bentuk tabrakan | Tiap benda membawa bentuk sederhana untuk tabrakan |
| Anggaran | Benda di tangan paling banyak 1.500 segitiga, perabot 3.000, tokoh utama 25.000 saat dekat |
| Ukuran berkas | Dimampatkan. Satu lembar tekstur bersama per kelompok |

## Fisika dan tembus

Tidak semuanya butuh mesin fisika. Dibagi menurut masalahnya:

| # | Masalah | Penyebab | Perbaikan |
|---|---|---|---|
| 1 | Kaki tembus karpet, tikar, sajadah | Alasnya punya tebal, tetapi kaki tetap menapak di lantai | Kaki mengikuti permukaan yang diinjak. Berlaku juga untuk tangga, teras, dan trotoar |
| 2 | Tangan dan lengan tembus badan, tas, atau benda | Lengan hanya tahu tujuannya, tidak tahu ada badan di jalan | Tiap tokoh dapat bentuk badan sederhana. Siku dan tangan menghindarinya |
| 3 | Benda di tangan melayang atau tembus jari | Letaknya dari titik tengah telapak | Titik pegang dari Blender, lalu jari menutup sampai menyentuh |
| 4 | Bola, kelereng, tazos, sandal, buah jatuh terasa kaku | Geraknya dihitung dengan rumus sederhana | Mesin fisika kecil (Rapier) **hanya untuk benda lepas** |
| 5 | Tas, rambut, dan baju kaku saat lari | Menempel mati ke badan | Ayunan pegas ringan. Sudah ada di [Poles](PLAN-POLES.md) tahap 2 |
| 6 | Adegan yang masih ada tembusnya | Belum semua diperiksa | Pemeriksa otomatis dijalankan ke semua adegan hari 1 sampai 7, lalu hasilnya dibetulkan |

Catatan nomor 4: mesin fisika menambah unduhan, perkiraanku beberapa ratus KB. Tokoh tetap memakai cara sekarang, karena tokoh yang digerakkan mesin fisika sulit dikendalikan di adegan.

## Trik yang dipakai

| Trik | Dipakai untuk |
|---|---|
| Papan 2D | Isi rumah (sudah), pohon jauh, pohon luar batas, barang rak belakang warung, dagangan pasar dari jauh |
| Versi bertingkat | Semua aset baru |
| Cahaya dipanggang | Lekuk benda, bayangan di bawah perabot diam |
| Satu lembar tekstur | Barang warung dan dagangan pasar, supaya digambar sekaligus |
| Benda kembar digandakan | Toples, botol, krat, sayur |
| Stiker di lantai | Noda, jejak, dan alas yang sangat tipis |

## Tahapan

Tiap tahap berakhir dengan foto sebelum dan sesudah untuk kamu nilai.

### 0. Paket contoh
- Empat benda dibuat ulang dengan resep di atas: **mangkok, tas Farel, sandal, buku utang**.
- Difoto dari dekat, di tangan, dan dari jauh, lalu diukur bebannya.

**Selesai kalau:** kamu bilang gayanya cocok. Kalau tidak, resepnya diubah sebelum dipakai ke yang lain.

### 1. Prioritas A
- Alat makan, semua benda di tangan, sepeda Farel.
- Sendi Farel: ketiak, siku, pergelangan, tali tas. Ini nomor 4 dan 5 di [PLAN-VISUAL.md](PLAN-VISUAL.md).

### 2. Fisika dasar

**Status: selesai 1 Januari 2027.** Kaki menapak di atas tikar, keset, sajadah, dan karpet musala. Lengan berhenti di permukaan kepala dan badan sendiri: dari 46 gerakan yang tembus lebih dari 12 mm tinggal 16, yang terdalam dari 66 mm menjadi 26 mm. Semua 48 adegan hari 1 sampai 7 diputar otomatis: tidak ada orang yang menembus benda atau orang lain. Pemeriksanya `tools/cek-tembus.mjs`.

- Nomor 1, 2, 3, dan 6 di tabel fisika: kaki mengikuti permukaan, lengan menghindari badan, pegangan dari titik pegang, dan pemeriksaan semua adegan.

### 2b. Tangan di cutscene (gelombang 2)

**Status: selesai 1 Januari 2027.** Temuan pemilik saat memainkan cutscene, lalu semua 48 adegan hari 1 sampai 7 diputar ulang dan difoto.

| # | Temuan | Penyebab yang ditemukan | Perbaikan |
|---|---|---|---|
| 1 | Uang tembus tangan | Jari menutup menurut genggaman umum | Uang dijepit jempol dan empat jari. Ada ukuran untuk tangan anak dan tangan dewasa |
| 2 | Buku di samping tangan | Titik pegang bukunya di luar telapak | Jempol di satu sampul, jari di sampul lain. Saat lengan turun atau terangkat tinggi, bukunya menjulur dari ujung tangan |
| 3 | Salaman tidak bertemu | Sudut lengannya tetap, tidak mengejar tangan lawan | Pak RT mendekat dan merendah, kedua telapak menuju satu titik, lalu naik turun bersama |
| 4 | Pak RT mengangkat tangan | Tiga sebab: tangan yang ditarik masih mengejar titik lama, putaran sendinya bisa berbalik arah, dan lengannya kembali ke pose dasar satu gambar saat pertama kali menjulur | Letak tangan dan arah siku yang dicampur, tujuan lama ikut badannya, dan pose dasarnya tidak bocor lagi |

Yang ikut ketemu dan diperbaiki:

- Farel tersentak 30 cm di depan balai karena tujuannya menempel tiang bendera.
- Mas Yanto berganti pose mendadak saat turun dari motor, melompat, dan berbaring. Farel juga saat turun dari kasur.
- Orang berbalik terlalu cepat di awal langkahnya.
- Buku yang diangkat tinggi masuk ke rambut Farel.
- Tangan kiri warga yang menyapu masuk ke rok. Alat ujinya dulu mengukur pose yang salah.

Loncatan tangan terbesar turun dari 77 cm menjadi 37 cm per gambar. Sisanya orang berlari dan naik kendaraan. Letak benda di tangan dihitung dengan `tools/cari-pegangan.mjs`.

**Selesai kalau:** difoto dari dekat, benda terjepit jari tanpa tembus, telapak yang bersalaman bersentuhan, dan tangan tidak meloncat saat diangkat.

### 3. Prioritas B
- Yuyu, ikan, motor, becak, helm, sepeda teman, barang warung barisan depan, perabot bulat.

**Status 1 Januari 2027: sebagian besar selesai, menunggu dinilai.**
- Dibuat ulang: yuyu, nila, ikan mas, wader, botol kecap dan minyak, kaleng umpan, kerupuk, stoples di meja, radio, krat botol, drum, galon, pot (juga di teras rumah), toren.
- Dirapikan: motor (garpu, lencana, dan karet gagang tidak lagi menembus; lekukannya gelap) dan helm.
- Versi jauh baru: pot, toren, ban. Yuyu dan ikan tidak punya, karena sudah hilang di 16 dan 30 m.
- Tidak diubah: becak, sepeda teman, dan ban dari dekat, karena sudah halus. Bak plastik di rak dan plastik gula masih bentuk lama.

### 4. Fisika benda lepas
- Nomor 4 dan 5: bola, kelereng, tazos, dan ayunan tas serta rambut.

**Status nomor 4: selesai 1 Januari 2027, menunggu dinilai.** Modulnya `src/game/fisika.ts`.

| Benda | Yang menentukan geraknya | Alasan |
|---|---|---|
| Sandal yang ikut terbang | Rapier | Memantul, berguling, kadang jatuh terbalik. Farel meluruskannya saat memungut |
| Kelereng di dalam garis | Rumus lama | Harus sama dengan garis bidikan |
| Kelereng yang sudah keluar garis | Rapier | Hasilnya sudah pasti. Dulu langsung beku sambil berputar di tempat |
| Tazos | Aturan lama untuk hasilnya, Rapier untuk geraknya | Siapa yang terbalik tetap menurut aturan. Geraknya dihitung dulu, lalu diputar |
| Barang mati yang dibuang dari tas, kerikil yang ditendang | Rapier kalau sudah dimuat | Terlalu kecil untuk alasan mengunduh |
| Bola | Rumus lama. Putarannya baru: di udara terus berputar, di tanah menggelinding | Operan, gol, dan kiper tidak boleh berubah |
| Yuyu dan ikan yang dilepas, butir jagung, layangan, semua benda di cutscene | Cara lama | Hidup, sangat banyak, atau berskrip |
| Buah jatuh | Belum ada di game | Mesinnya sudah dicoba dengan bola 4 cm dari 3 m |

- Unduhan tambahan 1,67 MB (terkompres), terpisah dari muat awal. Diambil saat Farel pertama kali menguasai bola, atau mulai main kelereng atau tazos.
- Kalau gagal diunduh atau mesinnya berhenti, gerak lama dipakai.
- Bola: 150 tendangan dibandingkan dengan versi lama, letak akhir dan golnya sama persis. Kelereng: tiga permainan dengan acakan yang sama, skornya sama.
- Sandal yang jatuh di atas benda lebar setinggi 1,2 m kadang tertinggal di atasnya.

### 5. Prioritas C
- Pasar, balai, dagangan, tanaman. Sesudah rilis.

## Urutan bersama rencana performa

| Urutan | Pekerjaan | Bisa paralel dengan |
|---|---|---|
| 1 | Performa tahap 0 dan 1 (alat ukur, selokan, bayangan) | Aset tahap 0 |
| 1 | Aset tahap 0, paket contoh | Performa tahap 0 dan 1 |
| 2 | Aset tahap 1 | Fisika dasar |
| 2 | Fisika dasar | Aset tahap 1 |
| 3 | Aset tahap 3, setelan lanjutan | Satu sama lain |
| 4 | Aset tahap 2b (tangan di cutscene) | Performa tahap 3 dan 4 |
| 4 | Fisika benda lepas, performa tahap 3 dan 4 | Satu sama lain |
| 5 | Aset tahap 5 | Sesudah rilis |

Aset dan performa tidak menyentuh berkas yang sama, jadi aman dikerjakan bersamaan.

## Risiko

| Risiko | Penanganan |
|---|---|
| Gaya benda baru tidak menyatu dengan yang lama | Paket contoh dinilai dulu |
| Aset halus menambah beban | Anggaran segitiga per jenis, dan tiap paket diukur |
| Unduhan membesar | Dimampatkan, dan tekstur dipakai bersama. Sekarang semua model 8,5 MB |
| Lengan yang menghindari badan jadi terlihat kaku | Dicoba dulu di tiga adegan: makan, memberi uang, naik sepeda |
| Adegan lama rusak karena titik pegang berubah | Pemeriksa adegan dijalankan tiap paket |

## Yang perlu kamu putuskan

1. Mulai dari paket contoh empat benda dulu?
2. Mesin fisika kecil untuk bola, kelereng, dan benda jatuh boleh ditambahkan?
3. Sebelum rilis cukup sampai tahap 2 (prioritas A dan fisika dasar)?
