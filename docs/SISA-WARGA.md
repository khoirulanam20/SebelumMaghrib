# Sisa jalur warga (gelombang 5)

Cabang: `worktree-agent-a2818e44f5e2aae6e`. Belum digabung. (2 Januari 2027)

## Yang sudah jadi

| Bagian | Commit |
|---|---|
| Ketuk rumah tahap 4 dan 5 | `4597728` |
| Berbagi jajan | `d6680e8` |
| Obrolan warga yang terdengar saat lewat | `b449668` |
| Rekaman 116 kalimat baru, kode `k5_` | commit sesudahnya |

## Rekaman

Semua 116 kalimat sudah dibuat, diunduh, dan dipasang. Tidak ada yang perlu dibuat ulang. Biayanya 5.896 kredit. Ukuran semua dialog sekarang 36,7 MB dari batas 38 MB.

## Yang belum diuji

- Obrolan lewat dengan suara sungguhan dari awal sampai jawabannya. Uji di browser mempercepat waktu, jadi baru ucapan pertama yang terlihat berbunyi.
- Berbagi dengan Rizky dari tangan. Percobaan terakhir tidak memunculkan tombol "Bagi", sebabnya belum diketahui.
- Hasil rekaman belum didengarkan orang. Yang diperiksa hanya jumlah, suara tokohnya, dan lamanya.
- Bekal kalau Pak Teguh keburu pulang, dongeng yang bubar sesudah pukul 17, dan kunjungan teman yang terpotong adegan.

## Langkah berikutnya

1. Periksa tombol "Bagi" untuk Rizky.
2. Jalankan delapan pemeriksaan.
3. Ubah status di PLAN-KETUK-RUMAH.md dan PLAN-WARGA.md.
4. Gabungkan. Kait di `src/game/game.ts`, `tools/cek-misi.mjs`, dan `tools/ucapan.mjs` paling mungkin bentrok dengan jalur cerita.
