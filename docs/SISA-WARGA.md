# Sisa jalur warga (gelombang 5)

Cabang: `worktree-agent-a2818e44f5e2aae6e`. Belum digabung. (2 Januari 2027)

## Yang sudah jadi

| Bagian | Commit |
|---|---|
| Ketuk rumah tahap 4 dan 5 | `4597728` |
| Berbagi jajan | `d6680e8` |
| Obrolan warga yang terdengar saat lewat | `b449668` |
| Obrolan yang terpotong boleh terdengar lagi, status plan | `0aa98fb` |
| Rekaman 116 kalimat baru, kode `k5_` | `7d18d73` |

## Rekaman

Semua 116 kalimat sudah dibuat, diunduh, dan dipasang. Tidak ada yang perlu dibuat ulang. Biayanya 5.896 kredit. Ukuran semua dialog sekarang 36,7 MB dari batas 38 MB.

## Yang belum diuji

- Hasil rekaman belum didengarkan orang. Yang diperiksa hanya jumlah, suara tokohnya, dan lamanya.
- Bekal kalau Pak Teguh keburu pulang, dongeng yang bubar sesudah pukul 17, dan kunjungan teman yang terpotong adegan.
- Bermain di HP.

Delapan pemeriksaan lolos, dan semua ucapan sudah punya rekaman.

## Langkah berikutnya

1. Gabungkan. Kait di `src/game/game.ts`, `tools/cek-misi.mjs`, dan `tools/ucapan.mjs` paling mungkin bentrok dengan jalur cerita. Untuk `src/game/rekaman.json`, gabungkan DIALOG-DAFTAR.md lalu jalankan `npm run dialog`.
2. Sesudah digabung, periksa ukuran dialog. Sisanya tinggal 1,3 MB, jadi `BATAS_MB` di `tools/dialog.mjs` mungkin perlu dinaikkan.
