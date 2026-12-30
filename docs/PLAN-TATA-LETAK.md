# Plan: Tata Letak Desa

Tujuan: desa terasa tumbuh sendiri selama puluhan tahun, bukan digambar dengan penggaris. Quest yang ada tetap bisa dimainkan.

![Peta desa baru](peta-desa.png)

Garis krem di tiap bangunan adalah sisi depannya. Koordinat lengkap ada di [desa.json](../src/world/desa.json). Pohon dan garis petak sawah di gambar hanya ilustrasi, tidak ada di JSON.

## Kenapa yang sekarang terasa kaku

| Penyebab | Di game sekarang | Di desa sungguhan |
|---|---|---|
| Jalan | Semua lurus dan bertemu 90 derajat. Gang utama lurus 146 m, jadi ujungnya langsung terlihat | Melengkung, bercabang tiga, lebarnya berbeda-beda |
| Rumah | 14 rumah di 3 baris, hanya menghadap 0 atau 180 derajat | Mengikuti satu arah umum, tapi masing-masing miring sedikit |
| Kepadatan | Rumah terdekat berjarak 12 sampai 18 m, merata | Rapat di gang, kosong di kebun |
| Tepi desa | Rumput kosong di utara, barat, dan selatan | Rumah, kebun, lalu langsung sawah |
| Sawah | Kotak 14 x 14 m | Petak tak beraturan mengikuti air |
| Pusat desa | Sekolah, musala, dan lapangan terpisah-pisah | Balai desa, sekolah, dan lapangan berdekatan |

## Yang dipelajari

**Data peta nyata.** Aku mengukur bangunan dan jalan OpenStreetMap dalam radius 450 m di tiga tempat: Sleman, Purworejo, dan sekitar Candi Pawon di Magelang.

| Ukuran | Tiga tempat itu | Peta baru |
|---|---|---|
| Jarak ke rumah terdekat (median, antar titik tengah) | 9,6 / 13,4 / 10,0 m | 12,8 m |
| Rumah yang miring paling banyak 20 derajat dari arah umum | 98 / 89 / 90% | 87% |
| Kemiringan median | 6 / 8 / 7 derajat | 9 derajat |
| Lebar gang | 2 sampai 3 m (Sleman, 16 dari 17 jalan yang punya data lebar) | 1,8 sampai 3,2 m |

Pelajaran terpenting: **rumah jangan diputar acak.** Desa asli tetap punya arah umum. Kesan alaminya datang dari jalan yang melengkung, jarak yang tidak rata, dan kemiringan kecil.

**Studi dan bacaan:**
- Permukiman mengelompok di tengah sawah dan dibatasi olehnya. Rumpun bambu menjadi batas tanah sekaligus penahan angin. Rumah anak dibangun di samping atau di belakang rumah orang tua. Halaman dipakai menjemur panen. ([Studi Desa Puhti, Ngawi](https://ojs.uajy.ac.id/index.php/komposisi/article/view/2776/1625))
- Pekarangan punya bagian: depan untuk tanaman hias, tempat main, dan berkumpul; samping untuk sumur; belakang untuk kelapa, pohon buah, dan kandang. Contohnya dari kebun Sunda. ([Pekarangan, Wikipedia](https://en.wikipedia.org/wiki/Pekarangan))

**Batas risetnya:** contohnya hanya dari Jawa Tengah, Yogyakarta, dan Jawa Timur, sesuai latar game. Data peta itu kondisi sekarang, bukan 2003. Letak musala, makam, dan pos ronda memakai pengetahuan umum, tidak kutemukan di sumber di atas.

## Aturan tata letak

1. **Jalan bertingkat.** Jalan desa aspal 5,5 m, Gang Melati paving 3,2 m, gang tanah 2 sampai 2,6 m, jalan setapak 1,4 sampai 1,8 m.
2. **Pandangan di gang selalu tertutup belokan.** Paling jauh 59 m, dan di Gang Melati 49 m. Di tiap belokan ada penanda: musala, pohon besar, atau warung.
3. **Pertigaan, bukan perempatan.**
4. **Rumah menghadap gang** dengan mundur yang berbeda-beda. Sebagian berkelompok dan berbagi halaman.
5. **Satu kaveling punya tiga bagian:** halaman tanah di depan, sumur dan jemuran di samping, kebun pisang, kelapa, atau kandang di belakang.
6. **Pagar tidak seragam.** Sebagian bambu, tembok, atau tanaman; sebagian tanpa pagar, jadi anak-anak bisa memotong lewat pekarangan.
7. **Musala menghadap kiblat** (sekitar barat-barat laut), jadi miring terhadap gang.
8. **Air punya alur.** Pintu air di kali, saluran irigasi melingkari desa, lalu ke sawah.
9. **Rumah, kebun, bambu, sawah.** Tidak ada hamparan rumput kosong di antaranya.

## Peta baru

Kali, jembatan, lapangan, kota, dan rumah Budi **tetap di tempatnya**. Potongan Gang Melati di depan rumah Budi juga tetap lurus, karena gayanya sudah kamu setujui.

| Bagian | Isi | Perubahan |
|---|---|---|
| Jalan desa | Rental PS, pos ronda, warnet, puskesmas, KUD, halte | Melengkung di dalam desa, lurus lagi sebelum jembatan |
| Gang Melati | Rumah Budi, 13 rumah, warung di mulut gang, musala di tikungan | Dari garis lurus menjadi lengkung yang kembali ke jalan desa |
| Gang tembus | 3 rumah | Baru. Jalan pintas sempit |
| Gang Kebon | 8 rumah, kebun Siti | Baru. Melingkar di belakang rumah Budi |
| Jalan ke kali | 4 rumah, tempat memancing | Baru |
| Dusun Kidul | 10 rumah: 8 di jalan melingkar, 2 di jalan lapangan | Baru. Mengelilingi lapangan |
| Pusat desa | Balai desa, SD, TK, beringin, lapangan | Dikumpulkan di barat lapangan |
| Pinggiran | Makam, kebun bambu (Bab 3), pintu air (Bab 7), rumah Engkong (Bab 4) | Baru, mengikuti `CERITA.md` |

Totalnya 39 rumah termasuk rumah Budi, dari 14 sekarang.

**Sudah diuji di data peta:** tidak ada bangunan yang menabrak bangunan lain, jalan, saluran, sawah, lapangan, makam, atau kebun bambu. Semua tujuan quest tersambung jalan. Ukuran warung, rental, pos ronda, dan musala mengikuti model yang sudah jadi. **Belum diuji di dalam game.**

| Dari rumah Budi ke | Lewat jalan | Berjalan (3,3 m/detik) |
|---|---|---|
| Musala | 54 m | 16 detik |
| Warung | 58 m | 18 detik |
| Kebun Siti | 65 m | 20 detik |
| Sawah kepiting | 86 m | 26 detik |
| Kali | 102 m | 31 detik |
| Udin di lapangan | 109 m | 33 detik |
| SD | 126 m | 38 detik |
| Rumah Engkong | 278 m | 84 detik |

## Yang berubah di kode

Masalah dasarnya: `layout.ts` hanya mengenal persegi yang sejajar sumbu. Memutar rumah saja tidak cukup, karena lantai, selokan, halaman, dan minimap ikut salah.

| Berkas | Sekarang | Menjadi |
|---|---|---|
| `src/world/desa.json` (baru) | Data tersebar di `layout.ts`, `gang.json`, `gang.ts` | Satu sumber data, berawal dari `peta-desa.json`. Dibaca game dan Blender |
| `src/world/jalur.ts` (baru) | Tidak ada | Kurva jalan: titik terdekat, jarak ke tepi, arah. Tanpa Three.js |
| `layout.ts` | `ROADS`, `FLOORS`, `inYard`, `inGutter`, `paddyCell` berbentuk kotak | Jalan dari kurva, lantai bisa berputar, sawah dari poligon. Nama fungsi tetap: `walkHeight`, `terrainHeight` |
| `gang.ts` | Pagar, pohon, tiang ditulis di z tetap | Mengikuti tepi kurva dan kaveling |
| `world.ts` | Aspal kotak, air sawah kotak | Pita jalan mengikuti kurva, petak dari poligon |
| `vehicles.ts` | Kendaraan berjalan di garis z tetap | Mengikuti kurva jalan desa, termasuk pengereman dan dorongan ke pemain |
| `game.ts`, `state.ts` | Rute NPC, Pak RT, `CRAB_AT`, dan tempat tidur ditulis sebagai angka | Diambil dari `PLACES` atau titik jalan |
| `activities.ts` | Kepiting dibatasi kotak 10 x 10 m | Dibatasi poligon petak |
| `hud.ts` | Minimap digambar dari kotak | Digambar dari data yang sama |
| `tools/blender/kampung.py` | Gang sebagai potongan lurus 40 m | Hanya potongan depan rumah Budi yang dipertahankan. Sisanya dibentuk di game dengan tekstur yang sama |

`collision.ts` sudah mendukung bangunan yang berputar, jadi tidak perlu diubah.

## Tahapan

Tiap tahap berakhir dengan game yang bisa dimainkan.

### A. Data dan pemeriksa (selesai 30 Desember 2026)
- Buat `desa.json`, `jalur.ts`, dan `npm run cek-peta` yang memeriksa tabrakan, sambungan jalan, dan jarak quest.
- Mode pratinjau peta dari atas: `?pratinjau=peta`.

**Selesai kalau:** pemeriksa lolos dan peta di pratinjau sama dengan gambar di atas. Dunia game belum berubah.

### B. Jalan dan tanah (selesai 30 Desember 2026)
- Pita jalan melengkung, bahu tanah, selokan yang mengikuti Gang Melati, pertigaan yang rapi.
- `walkHeight`, minimap, dan kendaraan memakai kurva.

**Selesai kalau:** pemain bisa jalan dan bersepeda di semua gang tanpa tersangkut, dan angkot melewati lengkungan tanpa keluar jalur.

**Catatan hasil:**
- Gang Melati dibuat 4 m di seluruh panjangnya (plan: 3,2 m), supaya sama lebar dengan potongan lurus di depan rumah Budi.
- Jalan baru menabrak rumah lama, jadi 13 rumah yang sudah ada, warung, rental, pos ronda, dan musala langsung dipindah ke tapaknya di `desa.json`. Pagar dan isi kaveling belum ditata (tahap C). Kaveling lain dan SD masih kosong atau di tempat lama (tahap D dan F).
- Sawah, saluran, dan kepiting belum mengikuti peta baru (tahap E).

### C. Rumah di Gang Melati
- Rumah, warung, rental, pos ronda, dan musala pindah ke posisi baru. Titik quest dan rute NPC ikut pindah.

**Selesai kalau:** quest "Disuruh Ibu" selesai dari awal sampai akhir. **Di sini kamu menilai rasanya sebelum dilanjutkan.**

**Catatan hasil (30 Desember 2026):** bangunan sudah pindah di tahap B. Di tahap ini tiap rumah Gang Melati mendapat pagar depan yang mengikuti lengkung gang (bambu, tembok, kayu, tanaman, atau tanpa pagar), kebun pisang dan kelapa di belakang, dan pohon besar di belokan. Quest tidak diuji ulang karena ceritanya akan diubah. Menunggu penilaianmu.

### D. Kaveling dan dusun lain
- Halaman, pagar, sumur, jemuran, kebun, dan kandang per kaveling.
- Gang Kebon, jalan ke kali, Dusun Kidul.

**Selesai kalau:** tidak ada hamparan rumput kosong di antara rumah, dan target performa tercapai.

**Catatan hasil (30 Desember 2026):** 39 rumah berdiri, masing-masing dengan pagar depan mengikuti jalannya dan kebun belakang. Kandang belum ada modelnya. **Target performa belum tercapai:** draw call 223 sampai 615 (target 450), segitiga 0,74 sampai 1,56 juta (target 750 ribu). Kendaraan sudah dilebur jadi satu bentuk. Yang masih berat: warga dan hewan (318 ribu segitiga), tanah (249 ribu), dan rumah versi jauh (4.500 segitiga dan sekitar 3 draw call per rumah).

### E. Sawah dan air
- Petak tak beraturan, pematang yang bisa dilewati, saluran irigasi, pintu air.
- Gorong-gorong di tempat saluran memotong jalan desa.

**Selesai kalau:** quest ikan dan kepiting bisa diselesaikan.

**Catatan hasil (30 Desember 2026):** enam hamparan sawah di sisi kampung berbentuk poligon dengan petak berkelok dan pematang yang bisa dilewati. Saluran irigasi berpangkal di pintu air dan masuk gorong-gorong di bawah jalan desa. Kepiting tinggal di 8 petak berair dan tidak keluar dari petaknya. Sawah kotak di seberang kali tidak diubah. Quest tidak diuji karena ceritanya akan diganti; yang diuji hanya kepiting bisa ditangkap.

### F. Pusat desa dan tempat cerita
- Balai desa, SD, TK, puskesmas, KUD, warnet, beringin, makam, kebun bambu, rumah Engkong.

**Selesai kalau:** semua tempat bisa didatangi dan seluruh quest prototipe selesai dalam satu kali main.

**Catatan hasil (30 Desember 2026):** balai desa, SD (pindah ke tapak baru), TK, puskesmas, KUD, warnet, rumah Engkong, rumah jaga pintu air, beringin, makam, dan kebun bambu berdiri di `src/world/pusat.ts`. Bangunannya disusun di game dari bahan bertekstur yang sama dengan rumah warga, bukan model Blender. Semua pintunya bisa didatangi dan tidak ada yang menghalangi jalan. Quest tidak diuji karena ceritanya akan diganti. Sekalian dikerjakan: tumbuhan dirancang ulang (`src/world/tumbuhan.ts`), tanah diberi sapuan kuas dan peralihan warna yang halus, riak air diganti, dan mulut saluran di tepi kali diperbaiki.

## Risiko

| Risiko | Penanganan |
|---|---|
| **Terlalu berat.** Satu rumah 18 sampai 19 ribu segitiga. 39 rumah berarti sekitar 750 ribu, sama dengan target seluruh layar | Versi ringan (paling banyak 2 ribu segitiga) untuk rumah yang jauh, dan rumah sejenis digambar sekaligus. Wajib selesai sebelum tahap D |
| Kamera terhalang di gang sempit | Diuji di tahap C. Kalau mengganggu, gang dilebarkan sampai 0,5 m |
| Pemain tersesat | Minimap, penanda di tiap belokan, dan jalan pintas |
| Selokan melengkung sulit dilubangi di tanah berpetak 1 m | Tanah di sekitar jalan dibuat lebih rapat, tepinya ditutup dinding selokan |

## Hubungan dengan PLAN-KAMPUNG.md

- Plan ini menggantikan bagian "Tata letak" di sana, serta menentukan posisi bangunan untuk tahap 5, 6, dan 7. Gaya dan model tidak berubah.
- Saat plan ini ditulis (30 Desember 2026), sesi lain sedang mengerjakan tahap 3 dengan gang lurus di `layout.ts`, `gang.ts`, dan `kampung.py`. Model rumah, warung, musala, dan propertinya terpakai semua. **Potongan `gang_barat`, `gang_timur`, dan `jalan` tidak terpakai**, jadi sebaiknya tidak dipoles lagi.
- Tahap B dan seterusnya mengubah berkas yang sama. Mulai setelah tahap 3 selesai dan disimpan di git.
