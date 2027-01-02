# Serah terima: Sebelum Magrib

Ditulis 2 Januari 2027. Dibaca pertama kali oleh siapa pun (orang atau sesi Claude baru) yang melanjutkan. Isinya keadaan terakhir, langkah berikutnya, dan aturan yang sudah diputuskan pemilik.

Untuk memulai sesi baru, cukup tulis: **"Baca docs/SERAH-TERIMA.md, lalu lanjutkan dari langkah 1."**

## Keadaan sekarang

| Tempat | Isi | Keadaan |
|---|---|---|
| GitHub, Vercel, dan http://localhost:5180 (cabang `kampung-gang` di `D:\Work\Personal\Bocil Simulator`) | Semua yang sudah selesai, termasuk dokumen ini | Sama isinya |
| `.claude/worktrees/gabung`, cabang `gabung-gelombang-1` | Tempat menggabungkan dan menguji, di http://localhost:5181 | Sama dengan 5180 |
| `.claude/worktrees/agent-aa7a712916c95fd3a`, cabang `worktree-agent-aa7a712916c95fd3a` | Gelombang 5 cerita | Tinggal Atap Bu Tejo |
| `.claude/worktrees/agent-a2818e44f5e2aae6e`, cabang `worktree-agent-a2818e44f5e2aae6e` | Gelombang 5 warga | Selesai, sudah digabung semua |

Gelombang 5 yang sudah digabung: misi hari 2 "Keping Gambar yang Hilang", aturan ending, side quest Jaga Markas, ketuk rumah tahap 4 dan 5, berbagi jajan, obrolan warga saat Farel lewat, dan 116 rekaman barunya.

## Langkah berikutnya, berurutan

1. **Selesaikan Atap Bu Tejo** di salinan cerita. Rancangan dan langkahnya di `docs/SISA-CERITA.md`. Sebelum melanjutkan, samakan dulu cabangnya dengan `kampung-gang`.
2. **Cek sisa yang belum diuji** di `docs/SISA-CERITA.md` dan `docs/SISA-WARGA.md`, lalu dengarkan rekaman barunya. Semua dialog sekarang sekitar 37 MB dari batas 38 MB, jadi rekaman berikutnya perlu dikompres atau batasnya dinaikkan.
3. **Gabungkan satu per satu** ke `gabung-gelombang-1` dengan cherry-pick. Yang paling mungkin bentrok: `game.ts`, `misi.ts`, `DIALOG-DAFTAR.md`, `rekaman.json`. Sesudah tiap bagian, jalankan delapan pemeriksaan dan coba di game.
4. **Tanya pemilik**, lalu masukkan ke 5180. Push ke GitHub ditanyakan terpisah.
5. **Grafis gelombang 5:** tekstur sinematik, rumput, daun gugur, ikatan bambu (PLAN-SINEMATIK).
6. **Detail benda A sampai E** (PLAN-DETAIL-BENDA): tekstur tempel, jalan gompel, kain jemuran, pinggir sungai, kamar mandi. Buat satu contoh dulu. Bagian F sudah selesai.
7. **Sisa kecil:** jemuran melambai dan atap gedung umum (PLAN-SENADA), jendela rumah warga terbuka (PLAN-IMERSI nomor 20).
8. **Gelombang 6 sampai 9** menurut tabel di PLAN-URUTAN.

Bentrokan pada baris panjang bisa dibereskan dengan `python -I tools/gabungkata.py` selama cherry-pick.

Kalau kuotanya sedikit, kerjakan langkah 1 sampai 4 saja, satu per satu, tanpa pekerja paralel.

## Menunggu pemilik

- Titik rilis: sesudah gelombang 6 atau 9. Saran: 6.
- Penghitung pemain: akun Upstash dan sandi halaman statistiknya dibuat pemilik sendiri.
- Cek di iPad dan Android asli: karakter hilang, dan game kembali ke menu awal.

## Aturan dari pemilik

- Jawab dalam bahasa Indonesia yang sederhana dan singkat.
- Ide baru masuk plan dulu dan menunggu aba-aba. Kekurangan kecil yang dilaporkan langsung diperbaiki.
- Commit hanya berkas sendiri. Jangan `git add -A`. Push hanya sesudah disetujui, setiap kali.
- Jangan lebih berat dari sekarang. Ukur sebelum dan sesudah.
- Adegan harus urut dan mulus: tidak ada yang muncul, hilang, atau tembus tiba-tiba.
- Kecepatan lari dan sepeda Farel tidak boleh diturunkan.
- Side quest tidak diberi penunjuk di peta.
- Bunyi angin dan tonggeret tetap mati.
- Orang disebut "Warga" sampai Farel berkenalan.
- Gambar promosi dan layar memuat memakai foto asli game, bukan lukisan AI.
- Dialog yang kurang boleh dibuat di ElevenLabs dengan suara tokoh yang sama.
- Gaya gambarnya senada, tokohnya tetap kartun.

## Cara kerja

| Keperluan | Caranya |
|---|---|
| Menjalankan game | `npx vite --port 5180 --strictPort` di folder utama. Untuk menguji pakai 5181 di `gabung`, jangan di 5180 karena itu tempat pemilik bermain |
| Delapan pemeriksaan | `bash tools/cek8.sh gabung` dari Git Bash. Semua harus 0 |
| Memasukkan ke 5180 | `git merge --ff-only gabung-gelombang-1` di folder utama, lalu `npx tsc --noEmit` |
| Alat uji di browser | `tools/alat-uji/*.txt`, dijalankan di halaman 5181. Salin ke `dist/alat/` karena alamat itu yang dipakai. `terima.mjs` menyimpan foto ke `dist/foto-sinematik/` |
| Loncat ke misi | Tombol J di mode pengembangan |
| Suara efek | mp3 di `tools/suara-asli/`, daftar di `tools/suara.mjs`, lalu `npm run suara` |
| Dialog | `docs/DIALOG-DAFTAR.md`, rekaman di `dialog/potongan/`, lalu `npm run dialog` |

Hati-hati: `node_modules` di tiap worktree adalah tautan ke folder utama. Jangan dihapus beserta isinya. Folder `langkah-uji/` dan `suara-uji/` bukan bagian pekerjaan ini, jadi biarkan.
