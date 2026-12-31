# Rencana menyeberang jalan

Jalan raya jadi tempat yang perlu diperhatikan: Farel bisa diklakson, dimarahi sopir, diserempet, jatuh, dan terluka sampai dibawa ke puskesmas. Berlaku saat jalan kaki, naik sepeda, naik motor, dan naik becak. **Sudah dikerjakan**, termasuk rekaman suaranya.

## Kondisi sekarang

- Kendaraan mengerem kalau Farel ada kurang dari 9 meter di depannya, lalu menunggu tanpa batas.
- Yang terdengar hanya klakson. Sopirnya tidak pernah bicara.
- Farel tidak bisa tertabrak. Badannya hanya digeser ke samping (`Traffic.update` di `src/actors/vehicles.ts`).
- Gerakan jatuh dari kendaraan sudah ada (`src/actors/player.ts`), dan gedung puskesmas sudah berdiri tanpa isi.

## Aturan mainnya

Kendaraan tetap berusaha mengerem, tetapi butuh jarak. Sopir perlu sekitar 0,35 detik untuk bereaksi, jadi mobil dengan laju sekarang berhenti dalam 5 sampai 7 meter. Kecelakaan terjadi kalau Farel muncul lebih dekat dari itu.

| Laju saat menyentuh | Yang terjadi |
|---|---|
| Sudah berhenti | Tidak ada apa-apa. Farel tidak bisa menembus badan mobil |
| Pelan, di bawah 2 m/detik | Farel terdorong dan terhuyung. Sopirnya mengomel |
| Sedang, 2 sampai 5 m/detik | Farel jatuh, lalu bangun sendiri. Lututnya lecet |
| Kencang, di atas 5 m/detik | Farel jatuh dan tidak bisa bangun. Dibawa ke puskesmas |

Supaya terasa adil:

- Klakson selalu terdengar sebelum kendaraan sampai.
- Di zebra cross, kendaraan sudah melambat begitu Farel berdiri di tepinya. Menyeberang di sana selalu aman, kecuali Farel lari masuk mendadak.
- Kamera tidak pernah menunjukkan benturannya dari dekat. Tidak ada darah, hanya lecet dan plester.
- Farel tidak bisa meninggal, dan misi tidak pernah gagal karena kecelakaan.

## Naik kendaraan

| Kendaraan Farel | Bedanya |
|---|---|
| Sepeda | Jatuh ke samping bersama sepedanya. Sepeda tergeletak di tempat |
| Motor | Lajunya ikut dihitung, jadi lebih mudah terluka. Menabrak mobil berhenti dengan kencang juga menjatuhkan |
| Becak | Lebih berat: terguncang dan berhenti, jatuh hanya kalau ditabrak kencang |

- Yang dihitung adalah selisih laju kedua kendaraan. Diserempet searah lebih ringan daripada bertabrakan dari depan.
- Setelah dari puskesmas, kendaraannya sudah dipinggirkan warga di dekat tempat jatuh, jadi tidak hilang.
- Saat dibonceng Mas Yanto tidak ada kecelakaan, karena pemain tidak mengendalikan motornya.

## Menghalangi jalan

Sopir makin tidak sabar selama Farel berdiri di depan kendaraannya:

| Lama | Reaksi |
|---|---|
| Langsung | Klakson pendek |
| 2 detik | "Minggir, Dek!" |
| 5 detik | Klakson panjang, lalu kalimat kedua |
| 9 detik | Kalimat ketiga. Kendaraan memutar pelan lewat lajur sebelah kalau kosong |

Calon kalimatnya:

- **Sopir angkot:** "Minggir, Dek! Penumpang saya telat ini!" / "Mau ikut naik apa mau jadi polisi tidur?"
- **Pengendara motor:** "Awas, Dek! Minggir!" / "Ini jalan, bukan lapangan bola!"
- **Sopir mobil:** "Dek, minggir dulu, ya. Bahaya di situ." / "Rumahmu di mana? Nanti saya bilangin Mbahmu, lho."
- **Setelah nyaris tertabrak:** "Astaga! Kalau nyebrang lihat kanan kiri, Dek!"
- **Kalau Farel minggir:** "Nah, gitu. Makasih, Dek."

Sopirnya langsung bicara tanpa kotak dialog, sama seperti sapaan warga. Kalau Farel dikenal nakal atau dikenal baik, kalimatnya bisa berbeda. Sopir yang sama tidak mengulang kalimat yang sama berturut-turut.

## Adegan puskesmas

Satu rangkaian tanpa potongan kasar, sekitar 25 detik, dan bisa dilewati:

1. Farel terduduk di tepi jalan memegangi lutut. Kendaraannya berhenti dan sopirnya turun: "Ya ampun, Dek! Bisa berdiri nggak?"
2. Warga terdekat ikut datang, lalu Farel diantar. Layar gelap sebentar dengan suara mesin.
3. Di puskesmas, Farel duduk di ranjang. Bu Bidan menempelkan plester: "Lecet aja. Tapi nyebrangnya lihat kanan kiri, ya."
4. Mbah datang tergopoh-gopoh. Kalimatnya berbeda di kejadian pertama, kedua, dan seterusnya.
5. Pemain lanjut dari depan puskesmas.

Kejadian kedua dan seterusnya di hari yang sama memakai versi pendek: langsung ke langkah 3.

## Akibatnya

- Jam maju 1 jam. Kalau sudah lewat magrib, Farel langsung pulang bersama Mbah.
- Plester di lutut dan siku terlihat sampai besok.
- Farel tidak bisa lari kencang selama 2 menit setelah keluar.
- Puskesmas pembantu gratis untuk anak-anak, jadi uang jajan tidak berkurang.
- Nama baik Farel tidak turun karena kecelakaan, tetapi turun sedikit kalau ia sengaja menghalangi jalan sampai kalimat ketiga.

## Kapan dimatikan

Selama adegan cerita, kegiatan yang mengatur gerak Farel sendiri, dan saat dibonceng. Kalau sedang mengikuti orang lewat jalan raya, yang diikuti berhenti dulu di tepi dan bilang "Lihat kanan kiri dulu." Bagian ini belum dibuat karena sekarang belum ada orang yang rutenya menyeberang.

## Urutan kerja

1. **Sopir bicara dan memutar.** Klakson bertahap, kalimat, dan lewat lajur sebelah. Sudah berguna walau tahap lain belum ada.
2. **Terserempet dan jatuh saat jalan kaki**, termasuk aturan zebra cross.
3. **Sepeda, motor, dan becak.**
4. **Puskesmas:** ruangan, Bu Bidan, adegan, dan plester.
5. **Rekaman suara** dan pengaturan akhir.

Cek otomatis yang perlu dibuat: berdiri di zebra lalu menyeberang 200 kali tidak pernah tertabrak, muncul mendadak 3 meter di depan mobil selalu menjatuhkan, dan kendaraan tidak pernah saling menabrak saat memutar.

## Yang dipilih

1. **Seberapa galak lalu lintasnya.** Saran: seperti di atas, luka hanya terjadi kalau menyeberang sembarangan.
2. **Suara.** Tokoh barunya sopir angkot, pengendara motor, sopir mobil, dan Bu Bidan. Suara Eleven v4 yang dipakai: Redy, Josan, Razaq, dan Herna. Gantinya kalau kurang cocok: Rizud (angkot), Naufal (motor), Rony (mobil), Ibu Iis (Bu Bidan).

## Kendaraan warga tidak lagi bertumpuk (sudah dikerjakan)

Simulasi 15 menit membuktikan dugaannya: kendaraan yang sampai di ujung jalan muncul lagi tanpa melihat ada siapa di sana, lalu yang bertumpuk jalan terus bersama.

- `ujungJalan` di `src/actors/sopir.ts`: yang sampai ujung menunggu tak terlihat, dan baru masuk lagi setelah kendaraan terdekat searahnya 25 sampai 70 m di depan.
- `sekitar`: makin kencang makin jauh jaraknya. Yang kedekatan melambat sampai renggang. Yang memutar diberi ruang oleh arah lawan, dan kendaraan yang sedang tersembunyi ikut dihitung sebelum memutar.
- `tools/cek-seberang.mjs` mengecek lalu lintas 30 menit tanpa tumpukan dan tanpa macet, juga saat ada yang berdiri di lajur.

## Warga memutari benda di jalan (sudah dikerjakan)

- `src/game/sisih.ts`: yang berjalan bergeser ke samping untuk memutari sepeda, becak, motor, ayam, kucing, bola, dan orang lain. Farel yang menghalangi ditunggu 2,5 detik dulu, lalu diputari.
- `lewatKering` di `src/game/rute.ts`: rute yang masuk selokan diganti jalan lewat jembatan terdekat. Berlaku untuk pindah tempat, mengantar Farel, kembali sesudah adegan, dan mencari Farel malam hari.
