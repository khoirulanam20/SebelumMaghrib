# Plan: gaya visual yang menyatu

Dari breakdown pemilik, 31 Desember 2026. Acuannya *Shin-chan: Me and the Professor on Summer Vacation*, *Natsu-Mon*, dan *Animal Crossing*: hangat, seperti dibuat tangan, dan semua benda terasa ada di dunia yang sama.

Status: **tahap 1 sampai 3 sudah jadi.** Belum dicek di iPhone dan Itel.

## Perbandingan dengan game sekarang

| # | Yang diminta | Keadaan sekarang | Yang dikerjakan |
|---|---|---|---|
| 1 | sRGB, bayangan menyala | Sudah | Tidak ada |
| 1 | `PCFSoftShadowMap` | Sudah dihapus dari Three.js versi kita. Penggantinya, `PCFShadowMap`, sudah dipakai dan sudah lembut | Tidak ada |
| 1 | ACES, exposure 0,95 sampai 1,1 | Belum ada tone mapping | Dipasang di Sedang dan Tinggi, menyatu dengan pengolah warna yang sudah ada. Dikurangi waktu senja dan malam, supaya jingganya tidak jadi merah dan langitnya tidak biru pekat. Di Irit dan Rendah tidak, karena menambah satu kali gambar satu layar penuh di HP |
| 2 | Tanpa `AmbientLight` | Memang tidak dipakai | Tidak ada |
| 2 | Matahari 35 sampai 45 derajat, 2,2 sampai 2,8 | Hampir di atas kepala (68 derajat), 2,15 | Dimiringkan dan dikuatkan |
| 2 | Langit biru, pantulan tanah hangat, 0,7 sampai 0,9 | Putih dan hijau, 1,5. Ini sebab utama gambarnya datar | Warnanya diganti, kuatnya diturunkan. Bahan kartun kita menyerap lebih banyak, jadi 0,8 membuat pohon hampir hitam. Angkanya dicari dari foto |
| 2 | Bayangan mengikuti pemain, 2048 | Sudah: 1024, 2048, atau 4096 menurut tingkat grafis | Tidak ada |
| 3 | Bayangan di bawah kaki | Sudah, juga untuk warga, roda, dan hewan | Warnanya diganti dari hitam ke cokelat gelap |
| 3 | Gelap di pangkal tembok dan pagar | Sudah untuk benda | Warnanya ikut diganti |
| 4 | Semua permukaan matte | Sudah. Bahan kartun kita tidak punya kilap. Yang mengilap hanya kaca, plastik, dan kelereng, dan itu disengaja | Tidak ada |
| 4 | Paving lebih halus, timbul, berdebu | Kontrasnya tinggi dan rata | Dikerjakan |
| 4 | Bata terkelupas lebih menyatu | Tepinya tajam seperti stiker | Dikerjakan |
| 4 | Warna diredam 10 sampai 15 persen | Malah dinaikkan 7 persen di siang hari | Dikerjakan |
| 4 | Cahaya tepi hangat di tokoh | Belum ada | Dikerjakan, tipis |
| 5 | Kabut jauh | Ada, tetapi baru mulai 110 m | Dimajukan, warnanya tetap mengikuti langit supaya cocok dari pagi sampai malam |
| 5 | Gunung lebih pudar | Sudah memudar | Dicek lagi sesudah cahayanya berubah |
| 6 | Kabel listrik melengkung | Sudah, semua kabel | Tidak ada |
| 6 | Rumput di pangkal tembok dan pagar | Baru di tepi gang | Ditambah |
| 6 | HUD tajam | Ikon sudah vektor, peta kecil buram di layar HP | Peta kecil digambar serapat layarnya |

## Tahapan

| Tahap | Isi | Berkas |
|---|---|---|
| 1 | Tone mapping, matahari, langit, warna | `src/main.ts`, `src/game/sky.ts`, `src/render/warna.ts`, `src/render/efek.ts` |
| 2 | Kabut, bayangan kaki | `src/game/sky.ts`, `src/render/tapakBenda.ts`, `src/render/bulatan.ts` |
| 3 | Paving, tembok, cahaya tepi tokoh, rumput | `src/core/materials.ts`, `src/world/jalan.ts`, `src/world/gang.ts`, `src/actors/`, `src/ui/hud.ts` |

Beda dengan [Tampilan](PLAN-VISUAL.md): air, lampu malam, hewan kecil, dan debu tetap di sana, sesudah rilis.

## Penjagaan

- Tidak ada efek layar baru selain tone mapping.
- Waktu menggambar tidak naik lebih dari 5 persen di tiap tingkat.
- Dicek di pagi, siang, sore, senja, malam, mendung, dan di dalam rumah. Farel dan warga harus tetap jelas di tempat teduh.
- Foto sebelum dan sesudah diambil di tempat dan jam yang sama.

## Hasil

Waktu menggambar satu gambar di PC (rata-rata 4 tempat, 1400 x 800, dalam milidetik). Angkanya naik turun sekitar 10 persen tiap kali diukur, jadi yang di bawah ini berarti sama.

| Tingkat | Sebelum | Sesudah |
|---|---|---|
| Irit | 3,7 | 3,6 |
| Rendah | 4,5 | 4,5 |
| Sedang | 5,2 | 5,1 |
| Tinggi | 5,3 | 5,4 |
