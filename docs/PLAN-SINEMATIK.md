# Plan: tampilan lebih sinematik

Dari permintaan pemilik, 1 Januari 2027. Gamenya dibuat mendekati suasana lukisan contoh, tetapi tetap 3D dan tokohnya tidak diubah. Layar memuat memakai foto asli dari game, supaya gambarnya sama dengan isinya.

Status: **baru contoh foto.** Belum ada kode game yang diubah. Menunggu aba-aba.

## Yang membuat lukisannya terasa sinematik

| Di lukisan | Di game sekarang | Dicoba di contoh |
|---|---|---|
| Matahari sore kuat, sisi teduhnya lebih dingin | Terang dan teduhnya mirip | Matahari dikuatkan, sisi teduh diturunkan |
| Yang jauh tenggelam di udara keemasan | Kabutnya baru terasa di gunung | Kabut mulai dekat, lebih hangat ke arah matahari |
| Awan tipis kena cahaya | Awan bulat seperti kapas | Awan tipis di langit |
| Daun menyala | Pohon gelap dan rata | Daun diterangkan, agak kuning |
| Bagian terang berpendar lembut | Hanya lampu dan matahari yang berpendar | Semua yang terang berpendar sedikit |
| Sudut dan kolong gelap lembut | Ada di kaki dan benda saja | Di semua sudut |
| Mata tertuju ke tokohnya | Latar sama tajamnya dengan tokoh | Latar buram, khusus cutscene jarak dekat |

Foto contoh ada di `dist/foto-sinematik/`, skripnya `dist/alat/sinemaku.txt`.

## Beratnya

Diukur di PC (RTX 3050, 1920 x 1080, tingkat Tinggi), sambil pekerjaan lain berjalan, jadi angkanya kasar.

| | Satu gambar |
|---|---|
| Sekarang | sekitar 10 milidetik |
| Contoh | sekitar 16,5 milidetik |
| Contoh dengan latar buram | sekitar 26 milidetik |

Contohnya belum dihemat dan belum layak masuk apa adanya.

| Bagian | Cara menghematnya |
|---|---|
| Cahaya, warna, daun | Hanya mengganti angka, hampir gratis. Bisa untuk semua tingkat, termasuk HP |
| Kabut keemasan | Menumpang kabut yang sudah ada di semua bahan |
| Awan | Dilukis sekali ke gambar langit, diperbarui pelan |
| Sudut gelap | Digambar setengah ukuran, hanya di Tinggi |
| Pendar lembut | Digabung dengan pendar yang sudah ada |
| Latar buram | Setengah ukuran, hanya di cutscene, hanya di Sedang dan Tinggi |

## Tahapan

| Tahap | Isi |
|---|---|
| 1 | Cahaya, warna, kabut keemasan, dan daun, untuk semua jam. Dicek pagi, siang, sore, senja, malam, mendung, dan di dalam rumah |
| 2 | Awan tipis dan pendar lembut |
| 3 | Sudut gelap, dan latar buram saat cutscene jarak dekat |
| 4 | Ambil ulang enam foto layar memuat |

Tahap 1 memberi perubahan paling besar dengan beban paling kecil. Hujan, malam, dan dalam rumah belum dicoba di contoh.

## Penjagaan

- Bentuk tokoh, air sawah, dan air sungai tidak diubah.
- Waktu menggambar di Tinggi naik paling banyak 1,5 milidetik di luar cutscene.
- Irit dan Rendah tidak menjadi lebih berat.
- Farel dan warga tetap jelas di tempat teduh.
- Semua efek baru bisa dimatikan di Setelan.

## Yang perlu diputuskan

1. Suasananya cocok, atau terlalu kuning?
2. Awannya diganti yang tipis, atau tetap yang bulat?
3. Dikerjakan sebelum rilis?
