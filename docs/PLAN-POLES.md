# Plan: poles grafis, ringan tapi detail

Disusun 31 Desember 2026. **Tahap 1 dan 2 selesai, tahap 4 sebagian.** Tahap lainnya masih usulan.

Tujuannya: gaya kartunnya tetap, tetapi badan, baju, dan gerak terlihat benar dari dekat, baik saat cutscene maupun saat main. Game sekaligus dibuat lebih ringan.

Plan ini menyatukan sisa pekerjaan di [PLAN-VISUAL.md](PLAN-VISUAL.md), [PLAN-GRAFIS.md](PLAN-GRAFIS.md), dan [PLAN-OCCLUSION.md](PLAN-OCCLUSION.md). Rinciannya tetap di sana. Yang ditulis di sini adalah urutannya dan temuan baru.

## Yang kutemukan

| Temuan | Buktinya |
|---|---|
| **Lengan baju tertarik seperti sayap** saat tangan diangkat, dan kain di bawah ketiak robek saat tangan maju | Dilihat dari depan dan belakang dengan tangan diangkat |
| **Penyebabnya:** kaus dan lengannya satu lembar kain. Kain di ketiak ikut badan dan lengan sekaligus | `bobot_kaus` di `tools/blender/anak.py` |
| **Tidak ada tulang bahu.** Kerangkanya 13 tulang, jadi mengangkat tangan hanya memutar pangkal lengan | `SENDI` di `anak.py` dan `dewasa.py` |
| **Farel memakai 81 ribu segitiga**, dekat maupun jauh. Ini lebih dari sepersepuluh isi layar di kebanyakan tempat | Dihitung di game, termasuk tas dan sandal |
| **Jari sudah ada bentuknya, tetapi pendek, menyatu, dan tanpa tulang.** Semuanya hanya bisa menekuk bersama saat menggenggam, dan jempolnya diam | `src/actors/tangan.ts` |
| Kain, tas, dan rambut kaku. Hanya badannya yang bergerak | Dilihat di game |

## Beban sekarang

Diukur 31 Desember 2026 di PC kamu (RTX 3050), grafis Sedang, saat dua pekerjaan lain sedang berjalan. Waktu per frame bisa sedikit lebih tinggi dari biasanya.

| Titik | Draw call | Segitiga (ribu) | Waktu per frame |
|---|---|---|---|
| Tengah gang | 229 | 865 | 6,4 ms |
| Depan warung | 225 | 746 | 5,8 ms |
| Jalan pasar | 169 | 735 | 7,3 ms |
| Sawah | 220 | 704 | 7,0 ms |
| Kali | 217 | 688 | 6,2 ms |
| Depan rumah | 193 | 660 | 7,5 ms |

PC masih longgar, karena batas 60 fps adalah 16,7 ms. **Yang berat adalah HP.** Itel S25 terakhir terukur 36 fps.

## Tahap 1: badan, baju, dan tangan

Ini yang paling kamu minta, dan paling sering terlihat di cutscene.

- **Lengan baju dibuat terpisah** sampai ke ketiak, dengan lubang lengan yang longgar. Kain badan tidak lagi ikut tertarik.
- **Tambah tulang bahu** di kiri dan kanan. Saat tangan diangkat, bahunya ikut naik, seperti orang sungguhan.
- **Ketiak dirapikan** supaya kulit dan kain bertemu tanpa lubang di semua arah tangan.
- **Tali tas** diberi jarak dari baju dan mengikuti bentuk bahu.
- **Celana saat duduk dan naik sepeda** tidak ditembus lutut.
- Berlaku untuk **anak, dewasa, dan semua jenis baju**: kaus, kemeja, blus, dan lengan panjang.

### Tangan berjari

Diminta pemilik 31 Desember 2026.

- **Bentuk:** jari terlihat terpisah dari dekat, tetap gemuk dan pendek supaya gaya kartunnya sama.
- **Tulang:** tiga per tangan, yaitu jempol, telunjuk, dan jari lainnya yang bergerak bersama. Telunjuk dipisah karena Farel sering menunjuk.
- **Bentuk tangan yang disiapkan:** terbuka santai, menggenggam, menunjuk, menjepit benda kecil (kelereng, uang, permen), melambai, dan mengepal.
- **Dipakai di:** memegang setang, sapu, dan joran, menghitung uang, menyentil kelereng, menunjuk, dan salaman.
- **Supaya tetap ringan:** jari lengkap hanya dipakai di cutscene dan saat kamera dekat. Dari jauh dan di grafis Irit, jarinya tidak digerakkan satu per satu.
- **Pengganti yang lama:** jari sekarang ditekuk dengan memindahkan titik modelnya satu per satu. Dengan tulang, cara itu tidak diperlukan lagi.

Tambahan segitiga dan waktu per frame diukur sebelum dan sesudahnya dengan `?ukur`.

**Selesai kalau:** jari tidak menembus benda yang dipegang, dan tidak ada celah atau kulit robek di keenam bentuk tangan itu, untuk anak dan dewasa.

### Lembar uji

Satu halaman yang menampilkan semua tokoh dalam enam bentuk tangan di atas dan 12 pose: tangan ke atas, ke depan, ke samping, bersedekap, jongkok, duduk, bersepeda, menendang, menyapu, makan, memeluk, dan tidur. Kamu menilai dari situ. Lembar yang sama dipakai lagi setiap ada baju baru.

**Selesai kalau:** tidak ada kain yang melebar, robek, atau tembus di semua pose itu, dilihat dari depan, samping, dan belakang.

## Tahap 2: gerak yang terasa berbobot

**Status: selesai 1 Januari 2027.** Tas, rambut, ujung baju, dan rok memakai pegas ringan (`src/actors/ayun.ts`), dan badan condong saat berbelok, mulai lari, dan mengerem. Mati untuk tokoh jauh dan pada Detail tokoh Irit. Yang belum: condong saat mengangkat barang berat.

Memakai pegas sederhana, bukan simulasi kain penuh, jadi biayanya kecil.

| Bagian | Geraknya |
|---|---|
| Tas | Naik turun sedikit saat lari, tertinggal saat berbelok |
| Ujung baju dan rok | Berayun mengikuti langkah dan angin saat bersepeda |
| Poni dan kuncir | Ikut goyang saat lari dan melompat |
| Kaki | Menapak mengikuti tinggi tanah di bahu jalan, tangga, dan tebing |
| Tangan | Berhenti di permukaan benda, tidak masuk ke dalamnya |
| Berat badan | Condong saat berbelok, mengerem, dan mengangkat barang berat |

**Selesai kalau:** lari, berbelok, dan berhenti terlihat berbobot, dan tidak ada bagian yang bergetar saat diam.

## Tahap 3: seragam di semua tempat

- **Garis dan ukuran:** tebal tepi, ukuran tangan, dan ukuran benda yang dipegang dibuat sama untuk semua tokoh.
- **Wajah:** rona pipi lebih tipis, dan mulut menutup saat mengunyah.
- **Motor dan mobil:** tepi pelindung kaki, lampu, kaca, dan sopir yang terlihat dari luar.
- **Suasana:** gunung lebih halus, tanah pasar dan lapangan tidak kosong, dan lampu pasar saat malam.
- **Kamera:** tiang tidak lagi menutupi Farel, dan putarannya lebih halus.

Rinciannya nomor 7 sampai 17 di [PLAN-VISUAL.md](PLAN-VISUAL.md).

**Hasil, 1 Januari 2027:** suasana (gunung, pasar, lapangan, lampu) dikerjakan terpisah dan tidak dicatat di sini.

| Pekerjaan | Keadaan | Hasil ukur |
|---|---|---|
| Benda kecil muncul tiba-tiba | Dibetulkan | Jemuran dulu muncul utuh, 1.596 piksel berubah sekaligus di Irit. Sekarang hanya berganti versi ringan, 364 piksel |
| Jendela balai desa (10) | Dibetulkan | Memakai bentuk jendela rumah, dan menyala saat malam |
| Tiang menutupi Farel (11) | Dibetulkan | Dari 192 arah pandang di balai dan pasar, yang tertutup tiang turun dari 21 menjadi 0 |
| Kamera sesudah ayam (12) | Dibetulkan | Kepala Farel di luar layar 13 sampai 16 gambar (sekitar setengah detik), sekarang 0 |
| Rona pipi (16) | Dibetulkan | Pekatnya turun sepertiga |
| Mulut saat makan (17) | Dibetulkan | Terbuka saat sendok sampai, menutup, lalu mengunyah. Farel, Mbah, dan saat jajan |
| Motor (7) dan mobil (8) | Sudah baik sebelumnya | Difoto dari dekat, tidak diubah |
| Ukuran tangan dan benda | Sudah baik sebelumnya | Tangan anak 11,5 cm, dewasa 13,1 cm, lalu mengikuti tinggi orangnya. Bendanya satu bentuk untuk semua tokoh |

- **Beban benda tetap:** Irit turun 62,5 menjadi 60,9 ribu segitiga, Rendah 78,2 menjadi 77,5 ribu. Sedang dan Tinggi naik sekitar seribu. Angka ini diukur sebelum jendela balai diganti.
- **Jendela balai dari dekat:** sekitar 700 segitiga lebih berat untuk dua jendela. Dari jauh lebih ringan.
- **Kamera menyamping sendiri** hanya kalau ada tiang tepat di depan Farel. Putaran dari pemain tetap langsung.
- **Belum dikerjakan:** warga dan pedagang masih muncul di jarak sekitar 60 m. Jendela SD dan KUD masih biru.
- **Di atas batas 1.500 segitiga:** petasan (1.648), senter (1.560), dan buku utang (1.848 tertutup, 2.084 terbuka).
- Belum dicoba di HP.

## Tahap 4: lebih ringan

Dikerjakan sebelum menambah efek baru, supaya ada ruang.

| Pekerjaan | Perkiraan hasil |
|---|---|
| **Farel punya tiga versi:** dekat untuk cutscene, sedang untuk main, dan ringan untuk bayangan | 81 ribu menjadi sekitar 25 ribu saat main |
| Rambut dan sandal yang tidak terlihat dari jauh disederhanakan | Termasuk angka di atas |
| Rumah, pagar, dan tumbuhan jauh disederhanakan | Paling terasa di gang dan sawah |
| Isi warung hanya digambar lengkap saat Farel di dekatnya | Sekitar 27 ribu lebih sedikit dari jauh |
| Benda diam di pasar dan gang digabung lagi | Draw call turun, membantu HP |

**Hasil, 1 Januari 2027: dikerjakan, targetnya tercapai sebagian.** Tabel lengkapnya di [PLAN-PERFORMA.md](PLAN-PERFORMA.md) tahap 3.

| Pekerjaan | Hasil ukur |
|---|---|
| Farel | 63 ribu di adegan, 14 ribu saat main, 7 ribu di bayangan |
| Semua titik | Segitiga turun 29 sampai 46% |
| Isi warung | 45 ribu di depan meja, lalu berkurang mulai 6,5 m |
| Gabung benda diam lagi | Tidak dikerjakan. Draw call hanya turun 4 sampai 9% |

- **600 ribu segitiga:** tercapai di jalan pasar, dalam pasar, lapangan, dan depan rumah. Gang 633 ribu dan warung 618 ribu. Yang terberat 1,14 juta, di jalan raya saat pantulan air digambar.
- **200 draw call:** tercapai di empat titik yang sama. Yang terberat 532.
- Itel dan iPhone belum dicoba.

**Target:**
- Paling banyak 600 ribu segitiga dan 200 draw call di semua titik, pada grafis Sedang.
- Itel S25: 40 fps atau lebih di grafis Rendah.
- iPhone 15 Pro: 60 fps di grafis Sedang.

## Tahap 5: detail permukaan dan cahaya

Sesudah tahap 4 memberi ruang. Urutannya mengikuti [PLAN-GRAFIS.md](PLAN-GRAFIS.md):

1. Kilap tipis di genteng, seng, ubin, kayu, semen, dan paving.
2. Pantulan air di kali dan sawah.
3. Kabut pagi dan sinar sore.
4. Mode Ultimate untuk PC.

## Kapan dikerjakan

**Saranku: tahap 1 bersamaan dengan putaran 2, sisanya sesudah putaran 3.**

| Waktu | Tahap | Alasannya |
|---|---|---|
| **Bersama putaran 2** | 1 | Mengubah model dan kerangka, hampir tidak menyentuh berkas cerita. Cutscene baru di putaran 2 langsung memakai badan yang benar, jadi tidak perlu diperiksa dua kali |
| **Sesudah putaran 3** | 2 dan 3 | Semua gerak dan tokoh Chapter 1 sudah ada, jadi dipoles sekali saja |
| **Sesudah itu** | 4 | Bebannya baru pasti kalau semua isi sudah masuk |
| **Terakhir** | 5 | Memakai ruang yang didapat dari tahap 4 |

Ini sedikit berbeda dari keputusan awal, yaitu semua grafis di akhir. Bedanya hanya tahap 1 yang dimajukan. Kalau kamu tetap mau semuanya di akhir, itu juga bisa, tetapi cutscene putaran 2 dan 3 perlu diperiksa ulang.

## Risiko

| Risiko | Penanganan |
|---|---|
| Tulang baru merusak gerak yang sudah kamu setujui, seperti jalan dan lari | Tulang bahu hanya bergerak saat tangan naik melewati bahu. Jalan dan lari dibandingkan sebelum dan sesudahnya |
| Bentuk Farel berubah | Tampilan saat berdiri diam harus sama dengan sekarang |
| Versi ringan terlihat berganti | Versi lengkap dipakai di semua cutscene dan saat kamera dekat |
| Pegas membuat HP lambat | Dimatikan untuk tokoh yang jauh dan di grafis Irit |

## Yang perlu kamu putuskan

1. ✅ **Tahap 1 bersama putaran 2.** Diputuskan 31 Desember 2026.
2. **Target HP terendah tetap Itel S25?** Saranku ya.
