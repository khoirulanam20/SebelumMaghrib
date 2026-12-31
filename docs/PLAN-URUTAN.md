# Plan: urutan dan yang bisa paralel

Disusun 31 Desember 2026 dari semua plan yang belum dikerjakan. **Disetujui. Gelombang 1 selesai, dan sisanya dikerjakan dalam tiga putaran di bawah.**

Dua pekerjaan bisa berjalan bersamaan kalau tidak mengubah berkas yang sama dan tidak saling menunggu. Berkas yang paling sering berebut adalah `game.ts` dan `cerita.ts`, jadi perubahan di sana digabung oleh satu orang.

## Gelombang 1: bisa mulai sekarang, empat sekaligus

| Pekerjaan | Plan | Berkas utamanya |
|---|---|---|
| **A. Sisa HUD:** pojok atas, senang, honor | [HUD](PLAN-HUD.md) tahap 5 sampai 7 | `ui/hud.ts`, `style.css`, `tenaga.ts`, `buku.ts` |
| **B. Warung:** isi rak, membeli dengan menunjuk, jaga warung | [Warung](PLAN-WARUNG.md) tahap 1 sampai 3 | Bangunan warung dan kegiatan jaga |
| **C. Warga:** watak dan penjaga tempat | [Warga](PLAN-WARGA.md) tahap 2B dan 3 | `villager.ts`, `warga.ts`, `sapaan.ts` |
| **D. Sepeda:** lima sifat, ukuran, pemilik, menabrak orang | [Sepeda](PLAN-SEPEDA.md) tahap 1 | `player.ts`, `sepeda.ts`, `tunggangan.ts` |

- Menabrak orang memerlukan gerak jatuh warga, yang bersinggungan dengan C. Bagian itu dipasang terakhir, sesudah C dan D digabung.

## Tiga putaran (disetujui 31 Desember 2026)

Isi gelombang 2 dan 3 dibagi ulang supaya tidak ada yang menunggu. Setiap putaran digabung, diuji, lalu berhenti sampai pemilik bilang lanjut. **Putaran 1 selesai. Putaran 2: gudang dan kamar Mbah, Mas Yanto, Pak RT, dan perbaikan badan selesai; ayam dan kerja kecil masih dikerjakan.**

| Putaran | Dikerjakan bersamaan |
|---|---|
| **1 (selesai)** | Fondasi hari 5 dan 6, rekaman suaranya, main bola kapan saja, serta chiki, tazos, dan layangan |
| **2 (sedang jalan)** | Gudang, belajar sepeda, dan kamar Mbah; Mas Yanto; Pak RT; ayam dan kerja kecil; badan, ketiak, baju, dan tangan berjari ([PLAN-POLES.md](PLAN-POLES.md) tahap 1) |
| **3** | Keranjang, boncengan, dan bengkel; sisa warga; cara menemukan side quest; tutorial hari 1 dan 2 |

## Gelombang 2: cerita hari 5 dan 6

Menunggu D, karena misinya memakai sepeda.

| Urutan | Pekerjaan |
|---|---|
| **1. Sendirian** | Fondasi misi hari 5 dan 6, termasuk kabar pagi dari [PLAN-MULAI-MISI.md](PLAN-MULAI-MISI.md) |
| **2. Empat sekaligus** | Gudang dan belajar sepeda, Mas Yanto, Pak RT, dan rekaman suara |
| **Bersamaan dengan nomor 2** | Kamar Mbah dan jam tidurnya ([rincian](PLAN-WARGA.md)), oleh pekerja gudang, karena letaknya berdekatan |
| **3. Sendirian** | Digabung, lalu dimainkan dari hari 1 sampai 6 |

Rinciannya di [PLAN-HARI-5-6.md](PLAN-HARI-5-6.md).

## Gelombang 3: isi kampung

| Pekerjaan | Menunggu |
|---|---|
| **E. Warga:** pedagang pulang, keluarga bergiliran, [main bola kapan saja](PLAN-BOLA.md), berbagi jajan, rahasia | C |
| **F. Sepeda:** keranjang, boncengan, dan bengkel | D |
| **G. Cara menemukan side quest** ([rincian](PLAN-MULAI-MISI.md)), **ayam, dan pekerjaan:** menangkap ayam, kirim barang, nyapu, galon, cuci motor | C |
| **H. Chiki, tazos, dan layangan** | B |
| **I. Tutorial di hari 1 dan 2** | A, dan gelombang 2 karena sama-sama mengubah `cerita.ts` |

Paling banyak empat berjalan bersamaan. Yang kelima mulai begitu ada yang selesai.

## Gelombang 4: sesudah warga selesai

| Pekerjaan | Menunggu |
|---|---|
| **J. Batas peta dan gunung** | E |
| **K. Tokoh bersepeda, lalu mengambil sepeda orang** | E dan F |
| **L. Nakal, nyolong saat tutup, dan Kaleng Mbah** | B, E, dan G |
| **M. Adu panco dan balap sepeda** | F |

## Paling akhir

- Cerita hari 7 sampai 14, direncanakan per dua hari. Hari 7 dan 8 sudah disetujui di [PLAN-HARI-7-8.md](PLAN-HARI-7-8.md), hari 9 sampai 12 di [PLAN-HARI-9-10.md](PLAN-HARI-9-10.md) dan [PLAN-HARI-11-12.md](PLAN-HARI-11-12.md). Hari 13 dan 14 sudah ditulis di [PLAN-HARI-13-14.md](PLAN-HARI-13-14.md).
- **Melengkapi dialog:** obrolan yang masih berupa kartu, dan kalimat yang belum punya suara. Dikerjakan sesudah semua putaran selesai, atau saat Chapter 1 ditinjau ulang. Daftarnya di [PLAN-DIALOG.md](PLAN-DIALOG.md).
- Bug grafis, hujan, dan optimasi HP. Urutannya diusulkan di [PLAN-POLES.md](PLAN-POLES.md), menunggu persetujuan.
- Wudu dan salat, sesudah Chapter 1 selesai.

## Aturannya

- **Semua yang sudah jadi di-commit dulu** sebelum gelombang 1. Setiap pekerja bekerja di salinannya sendiri, dan salinan itu hanya berisi yang sudah di-commit.
- **Uji di browser bergantian,** karena memori komputernya hanya cukup untuk satu game tambahan.
- **Satu gelombang digabung dan diuji** sebelum gelombang berikutnya dimulai.
