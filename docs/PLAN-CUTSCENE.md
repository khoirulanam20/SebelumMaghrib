# Plan cutscene gaya RDR 2

**Status:** adegan contoh sandal terbang sudah jadi (30 Desember 2026). Rincian adegan lainnya ada di [PLAN-CUTSCENE-TAHAP2.md](PLAN-CUTSCENE-TAHAP2.md). Ceritanya tetap. Yang berubah hanya cara menampilkannya.

## Aturan untuk setiap adegan

1. **Orang datang dan pergi dengan berjalan.** Ia sudah terlihat di latar sebelum bicara.
2. **Barang berpindah lewat tangan,** dan selalu ada di satu tempat yang jelas.
3. **Badan tidak saling tembus** dan tidak terbenam di lantai. Orang yang tidak ikut adegan disingkirkan dari titiknya.
4. **Posisi akhir adegan sama dengan posisi awal permainan** sesudahnya.
5. **Diperiksa gambar demi gambar** sebelum masuk ke game utama.

Hasil pemeriksaan otomatis di misi hari 1 sampai 4 dan hari 6 (31 Desember 2026), belum diperbaiki:

| Misi | Yang ditemukan |
|---|---|
| Hari 1, naik ojek | Farel baru ada saat kamera berganti |
| Hari 2, bangun tidur | Farel bergeser 0,7 m dalam sekejap |
| Hari 2, jaga warung | Pembeli muncul di depan mata |
| Hari 3, sore sama Rizky | Farel pindah 4,6 m dan Rizky 2 m saat kamera berganti |

## Permintaan

- Cutscene mengalir sendiri. Pemain hanya memencet kalau mau melewati.
- Tokoh tidak kaku: Farel dan orang lain bergerak selama bicara.
- Ada bar hitam di atas dan bawah.
- Pilihan dijawab dengan tombol 1, 2, 3.

## Yang membuatnya kurang sekarang

| Sekarang | Akibatnya |
|---|---|
| Tiap kalimat menunggu tombol E | Adegan putus-putus |
| Hanya 3 adegan yang memakai cutscene: turun bus, sandal terbang, dan benteng. Sisanya kotak dialog | Momen besar seperti markas terasa seperti mengobrol biasa |
| Tokoh berdiri diam, hanya berkedip dan melirik | Kaku |
| Gerakan ditulis sebagai narasi, misalnya "Rangga menepuk bahumu" | Diceritakan, bukan diperlihatkan |
| Farel dipindah seketika ke posisinya | Ada lompatan saat adegan mulai |

## Hasil yang dituju

### 1. Mengalir tanpa tombol
- Kalimat berganti sendiri setelah rekamannya selesai, dengan jeda pendek yang bisa diatur per kalimat. Boleh juga saling memotong.
- Kalimat tanpa rekaman memakai lama baca menurut panjang teksnya.
- **E sekali:** lompat ke kalimat berikutnya. **Tahan E:** lewati seluruh adegan, langsung ke pilihan kalau ada, supaya pilihan tidak pernah terlewat.
- Esc tetap menjeda.

### 2. Masuk dan keluar tanpa putus
- Farel berjalan sendiri ke posisinya, orang lain menoleh, bar hitam turun, dan kamera meluncur dari belakang Farel.
- Selesai adegan, kamera kembali ke belakang Farel dan pemain langsung bisa jalan. Tidak ada layar gelap, kecuali saat waktunya memang melompat.

### 3. Tokoh yang hidup
- **Selalu:** bernapas, berpindah tumpuan kaki, serta kepala dan mata mengikuti yang sedang bicara.
- **Saat bicara:** mulut bergerak mengikuti suara rekaman, dan tangan ikut bergerak menurut nadanya.
- **Gerakan khusus:** menunjuk, melambai, mengangguk, menggeleng, menunduk, mengangkat bahu, tertawa, berkacak pinggang, melipat tangan, menepuk bahu, garuk kepala, jongkok, memungut, melempar, memberi, dan menerima barang.
- **Wajah:** biasa, senang, sedih, kesal, kaget, malu.
- **Berpindah tempat:** orang berjalan masuk, mendekat, duduk, atau pergi selama adegan.
- Semua gerakan disambung halus dan dibuat lewat kode, dengan rangka badan yang sudah ada.

### 4. Kamera
- Bar hitam, bidang pandang lebih sempit, dan latar sedikit buram kalau grafisnya kuat.
- Tiga jenis bidikan: lebar untuk tempat, dari balik bahu untuk obrolan, dan dekat untuk momen penting. Kamera bergerak pelan, tidak pernah diam total.
- Kamera pindah kalau pandangannya terhalang tembok atau orang.
- Teks di bar bawah, dengan nama yang bicara. Kotak dialog tidak dipakai di adegan.

### 5. Pilihan 1, 2, 3
- Pilihan muncul di bawah layar tanpa menghentikan adegan. Orang di depan Farel menunggu sambil bergerak dan menatapnya.
- Dijawab dengan 1, 2, 3 (atau 4 kalau pilihannya empat). Mouse tidak dilepas, jadi tidak ada kursor yang muncul.
- Tanpa batas waktu. Kalau lama tidak dijawab, lawan bicaranya menyela sekali, misalnya mendesah atau melirik temannya.

### 6. Tidak semuanya perlu cutscene
| Jenis | Tampilan |
|---|---|
| Momen cerita | Cutscene penuh dengan bar hitam |
| Obrolan kecil dan sapaan | Teks di bawah, Farel tetap bisa jalan |
| Belanja, angkot, dan tidur | Tetap memakai kotak pilihan |

## Adegan hari 1 sampai 4

| Hari | Adegan | Yang diperlihatkan |
|---|---|---|
| 1 | Turun dari bus | Angkot datang, Farel turun membawa tas, melihat mainannya mati, dan angkot pergi |
| 1 | Mas Yanto mangkal | Mas Yanto duduk santai di motornya di dekat halte, menoleh saat Farel datang, lalu menyalakan mesin dan membonceng Farel |
| 1 | Bertemu Mbah | Farel berlari ke Mbah, Mbah memegang pipinya |
| 1 | Sandal terbang | Tendangan, sandal melayang, semua tertawa, lalu Rangga maju, memungut sandal, dan melemparnya |
| 2 | Pagi dan warung | Mbah menutup buku dan menyelipkannya di bawah kaleng kerupuk |
| 3 | Rizky di kali | Rizky menunduk pura-pura sibuk, lalu bergeser memberi tempat |
| 3 | Benteng | Nabila menyusun kelereng dan melirik, Farel meraba huruf R di tiang |
| 4 | Markas dan pilihan permen | Radio menyala, Dafa memamerkan petasan, Rangga menepuk bahu. Pilihan 1, 2, 3 di sini |
| 4 | Kembali ke markas | Reaksi berbeda untuk ambil, bayar, dan menolak |
| 4 | Mbah di teras | Mbah bertanya, Farel menatap jempol kakinya |

Ada 13 kalimat narasi di hari 1 sampai 4. Sebagian besar diganti gerakan. Yang isinya perasaan Farel, seperti "Kamu ingin cerita, tapi tidak jadi", diperlihatkan lewat wajah dan jeda.

## Mas Yanto mangkal ojek

Sekarang Mas Yanto berdiri menunggu di dekat halte tanpa motor. Motornya baru muncul saat Farel dibonceng.

- Motornya selalu terparkir di tempat mangkal dekat halte, distandar, dengan helm di setang.
- Sambil menunggu, Mas Yanto duduk di atas motornya seperti tukang ojek mangkal: badan santai, sesekali melihat jalan, menguap, atau mengelap spion.
- Saat Farel bicara, ia menoleh dari atas motor. Setelah setuju, ia memakai helm, menyalakan mesin, dan Farel naik ke boncengan motor yang sama.
- Selesai mengantar, ia dan motornya kembali mangkal. Di hari-hari lain ia juga ada di sana, kecuali saat ceritanya memindahkannya.
- Motornya padat, jadi Farel dan sepeda tidak bisa menembusnya.
- Memakai model motor dan pose duduk di motor yang sudah ada.

## Suara
- Rekaman yang ada tetap dipakai, tidak perlu membuat ulang: 296 kalimat, rata-rata 2,9 detik.
- Musik latar belum ada di game, jadi di luar plan ini.

## Urutan kerja

1. **Satu adegan contoh: sandal terbang.** Di sini dibuat pemutar adegannya, gerakan dasar, mulut, kamera, dan bar hitam. **Berhenti di sini untuk kamu nilai.**
2. **Pilihan 1, 2, 3 dan markas,** adegan terpenting di hari 4.
3. **Adegan lain** di tabel, termasuk Mas Yanto mangkal, lalu obrolan kecil tanpa kotak dialog.
4. **Pemeriksaan otomatis dan main dari hari 1 sampai 4.**

Tahap 3 sampai 5 cerita langsung memakai sistem ini.

## Letak kodenya
- `game/adegan.ts`: tiap adegan menjadi urutan waktu berisi kalimat, gerakan, perpindahan, dan bidikan.
- `actors/gerak.ts` (baru): gerakan badan, dipakai Farel dan warga.
- `game/sutradara.ts` (baru): memutar adegan dan mengatur kamera, supaya `game.ts` tidak bertambah besar.
- `ui/hud.ts`: teks dan pilihan di bar hitam. `core/audio.ts`: memberi tahu saat rekaman selesai dan seberapa keras suaranya, untuk gerak mulut.
- Wajah warga perlu gambar tambahan untuk mulut terbuka dan ekspresi baru.

## Selesai kalau
- Semua adegan hari 1 sampai 4 berjalan sampai habis tanpa satu tombol pun, kecuali pilihan.
- Tidak ada orang yang diam membeku lebih dari sekejap, dan tidak ada tangan yang menembus badan atau barang.
- Melewati adegan di titik mana pun menghasilkan cerita, letak orang, dan simpanan yang sama dengan menontonnya.
- `npm run cek-misi` ikut memeriksa bahwa setiap adegan punya akhir dan setiap kalimatnya punya rekaman atau lama baca.

## Risiko

| Risiko | Penanganan |
|---|---|
| Gerakan lewat kode tidak sehalus rekaman gerak manusia di RDR 2 | Dinilai di adegan contoh dulu. Gayanya kartun, jadi gerakan yang jelas dan sedikit berlebihan lebih cocok |
| Tangan tidak pas saat menepuk atau memberi barang, karena tinggi orang berbeda | Tangan diarahkan ke titik sasaran, seperti saat memegang setang sepeda |
| Ada orang atau sepeda menghalangi adegan | Orang lain disingkirkan dari area adegan sebelum mulai |
| Adegan berat di laptop lemah | Buram latar hanya di grafis tinggi |
