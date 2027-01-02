# Sisa jalur cerita, gelombang 5

Cabang `worktree-agent-aa7a712916c95fd3a`. Belum digabung dan belum di-push.

## Sudah jadi

| Bagian | Commit | Keadaan |
|---|---|---|
| 1. Misi hari 2 Keping Gambar yang Hilang, buku koleksi, gaco besi | `3ccb645` | Selesai dan sudah dijalani di browser |
| 2. Aturan ending satu garis | `190bc02` | Selesai. Hanya aturan, jadi diuji lewat `cek-misi` |
| 3. Jaga Markas (jalur geng) | commit "Jaga Markas" | Selesai. Dua pilihan, terima dan tolak tawaran, dan muat simpanan di tiap langkah sudah dijalani |

## Belum

4. **Atap Bu Tejo** (jalur jujur): belum ada kodenya. Rancangannya di bawah.
5. Delapan pemeriksaan penuh untuk semua bagian. Yang sudah lolos sejauh ini: `tsc`, `cek-misi`, dan `dialog.mjs --cek`.

## Belum diuji

- Rekaman baru belum didengarkan satu per satu.
- Bagian 1: sapaan juara dari Rizky, dan naik sepeda selama langkah mencari.
- Bagian 3: datang ke markas naik sepeda, dan batas jam 16.45.

## Langkah berikutnya: Atap Bu Tejo

- **Syarat muncul:** sehari sesudah `utangBuTejo` tamat dan timbangan di atas 10. Pakai `JALUR` dan `SAMPINGAN_JALUR` di `src/game/jalurAturan.ts` (`1` = jalur jujur), lalu satu baris di `TEMUAN` (`src/game/sampingan.ts`).
- **Badan Bu Tejo:** ia hanya ada lewat `warga` milik langkah misi. Tambahkan `warga` pada `Temuan`, dan `wargaMisi` di `misi.ts` mengembalikannya selama tawarannya terbuka. Tempatnya di halaman rumah 15, sekitar `dt(-1.2, 5.6)`.
- **Tawaran:** Bu Tejo bertanya apakah Mbah punya ember lebih karena atapnya bocor. Farel menawarkan mencari orang.
- **Langkah:** ketuk rumah Pak Mulyono (14): pinggangnya sakit, tetapi punya genteng bekas dan tangga. Lalu Pak Bambang tukang kayu (5), yang bertanya atap siapa.
- **Pilihan:** ceritakan keadaannya (bobot kecil), atau jaga malunya dengan alasan genteng di gang geser (+5).
- **Adegan akhir:** tangga bersandar di atap, satu lompatan waktu, genteng terpasang. Kalau diceritakan, Bu Tejo malu. Kalau dijaga, ia berterima kasih pelan.
- **Kait ketuk pintu:** `dijawab` di `src/game/ketuk.ts` perlu jawaban khusus misi, dan rumahnya tidak boleh dianggap sepi.
- Contoh yang bisa ditiru: `lakonJalur.ts`, `tanggaLampu.ts` untuk tangga, dan tes "side quest jalur" di `tools/cek-misi.mjs`.

## Rekaman

Kredit terpakai sekitar 2.965 dari batas 6.000. Alurnya: tulis baris di `docs/DIALOG-DAFTAR.md`, rekam dengan `eleven_v4` berbahasa `id`, simpan di `dialog/potongan/<tokoh>` (warga di `tambahan`), lalu `npm run dialog`.

## Keputusan yang masih bisa diubah

- Batas muncul misi jalur: 10. Bobot Jaga Markas: −6 kalau meminta kelereng, +6 kalau membiarkan lewat.
- Jaga Markas tidak muncul kalau tantangan di markas ditolak.
- Posisi ending dikunci saat pilihan hari 12.
- Keping emas boleh disimpan diam-diam, dan gaco besi jadi hadiah koleksi lengkap.
