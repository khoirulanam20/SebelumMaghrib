# Rencana kontrol mobile

Tujuannya: game yang sama bisa dimainkan di HP lewat browser, dengan kontrol yang langsung dimengerti tanpa membaca petunjuk. Cerita dan misinya tidak berubah. Tahap 1 dan 2 sudah jadi dan lolos di simulasi, tetapi belum dicoba di iPhone sungguhan. Berikutnya tahap 3.

## Kondisi sebelum dikerjakan

- Gerak, interaksi, dan menu hanya membaca keyboard. Kamera hanya membaca mouse (`src/core/input.ts`).
- Tulisan di layar menyebut nama tombol keyboard, misalnya "E" dan "1 2 3".
- Peta kecil ada di kiri bawah, tepat di tempat jempol kiri. Tulisan tombol ada di kanan bawah, tepat di tempat jempol kanan.
- Tingkat grafis "rendah" sudah ada, dan game bisa turun tingkat sendiri kalau lambat.
- Isi folder `public` 23 MB. Di jaringan seluler ini terasa lama.

## Tata letak layar

Main dalam posisi HP mendatar. Kalau HP tegak, muncul gambar HP yang diputar dan game berhenti sebentar.

| Bagian layar | Isi |
|---|---|
| Kiri bawah | Joystick. Muncul di mana pun jempol kiri menyentuh, jadi tidak perlu mencari letaknya |
| Kanan, area kosong | Geser untuk memutar kamera |
| Kanan bawah | Dua tombol bulat seperti gamepad: A untuk interaksi (tulisannya di samping), B untuk lompat |
| Kiri atas | Tugas sekarang, lalu peta kecil di bawahnya. Ketuk peta untuk membukanya penuh |
| Kanan atas | Jam, uang, dan tombol jeda |

Aturan supaya terasa mudah:

1. **Tombol interaksi hanya ada saat bisa dipakai.** Isinya langsung kata kerjanya: "Sapa", "Tangkap", "Beli cilok Rp200". Selain itu layarnya bersih, seperti petunjuk ala RDR yang sekarang.
2. **Lari tanpa tombol.** Dorong joystick sedikit untuk jalan, dorong sampai tepi untuk lari.
3. **Kamera membantu.** Kalau pemain jalan dan tidak menyentuh kamera selama 1,5 detik, kamera pelan-pelan kembali ke belakang Farel.
4. **Tombol cukup besar.** Paling kecil 52 piksel, jarak antar tombol paling sedikit 12 piksel, dan menjauh dari poni serta tepi layar yang melengkung.
5. **Getaran pendek** saat menangkap yuyu, menarik pancing, atau jatuh. Bisa dimatikan. iPhone tidak mendukung ini, jadi hanya tambahan.

## Kontrol per kegiatan

| Kegiatan | Di HP |
|---|---|
| Pilihan 1, 2, 3 | Ketuk tulisan pilihannya |
| Lewati dialog atau adegan | Tahan layar, dengan lingkaran yang terisi |
| Kelereng | Tarik mundur dari kelereng untuk arah dan tenaga, lepas untuk menyentil |
| Mancing | Tombol besar "Tarik", muncul bersama getaran |
| Sepeda dan motor | Joystick kiri untuk belok, tombol gas dan rem di kanan |
| Becak | Sama dengan sepeda |
| Menyapu, jaga warung, bola | Joystick dan satu tombol. Diuji satu per satu |
| Cermin dan peta | Geser untuk memutar atau memindahkan, cubit untuk memperbesar |

## Cara membuatnya

- Sentuhan dimasukkan ke `Input` yang sudah ada, sebagai aksi yang sama (`maju`, `lari`, `interaksi`). Dengan begitu misi dan kegiatan tidak perlu ditulis ulang.
- `axis()` mendapat nilai pelan dan kencang dari joystick. Sekarang nilainya selalu penuh.
- File baru `src/ui/sentuh.ts` menggambar joystick dan tombol. Memakai Pointer Events, dan tiap jari dicatat sendiri supaya jalan, memutar kamera, dan menekan tombol bisa bersamaan.
- Mode sentuh menyala saat layar disentuh pertama kali, dan mati lagi begitu keyboard atau mouse dipakai. Tidak menebak dari nama perangkat.
- Semua tulisan tombol diambil dari satu tempat, supaya "E" berubah jadi "Ketuk" di semua layar.
- Pointer lock tidak dipanggil di mode sentuh.

## Performa di HP

Sasaran: 30 gambar per detik di HP kelas menengah berumur sekitar 3 tahun, selama 15 menit tanpa melambat karena panas.

- **Selesai:** HP mulai dari grafis "rendah" dan bisa turun sendiri ke "irit". Di komputer tetap mulai dari "sedang". Yang HP-nya kuat bisa menaikkannya di Setelan.
- **Selesai:** di kedua tingkat itu jarak pandang dipendekkan dengan kabut, benda jauh lebih cepat disederhanakan, lampu malam tidak menerangi sekitarnya, dan bayangan diganti bulatan di bawah tokoh.
- **Alat ukur:** buka game dengan `?ukur=hp` di HP. Sekitar 45 detik kemudian muncul tabel yang menunjukkan bagian mana yang membuat lambat.
- Suara dialog dimuat per hari, bukan semuanya di awal.
- Saat pindah aplikasi, game dijeda dan disimpan.

## Batas dari HP sendiri

- **iPhone:** Safari tidak bisa layar penuh dari halaman web. Jalan keluarnya, pemain menambahkan game ke layar utama; ajakannya muncul di menu utama. Simpanan di ikon itu terpisah dari simpanan di Safari. Suara baru bisa keluar setelah ketukan pertama, jadi tombol "Mulai" dipakai untuk itu.
- **Android:** layar penuh dan kunci posisi mendatar bisa langsung dari tombol "Mulai".

## Urutan kerja

1. **Bisa jalan-jalan (selesai).** Joystick, kamera, tombol interaksi, lompat, HP tegak, dan tata letak baru. Setelah tahap ini hari 1 sudah bisa dimainkan.
2. **Dialog dan menu (selesai).** Pilihan, lewati, jeda, setelan, peta, cermin.
3. **Kegiatan.** Kendaraan, kelereng, mancing, lalu sisanya.
4. **Performa dan ukuran unduhan.**
5. **Pasang ke layar utama** dan uji hari 1 sampai 4 penuh.

Cek di tiap tahap: Safari di iPhone 15 Pro sungguhan. Simulasi di komputer tidak cukup untuk mengukur kelancaran dan rasa joystick.

## Keputusan

1. **Posisi HP:** mendatar saja. Kalau dipegang tegak, muncul gambar putar HP dan game berhenti.
2. **HP untuk uji:** iPhone 15 Pro dengan Safari. Layar mendatarnya sekitar 852 x 393 titik, dengan Dynamic Island di sisi pendek. Bilah Safari bisa mengurangi tingginya, jadi tata letak juga diuji di 852 x 340. Belum ada HP Android untuk uji.

## Catatan dari tahap 1 dan 2

- Keadaan cara main ada di `layar.sentuh` (`src/core/setelan.ts`). Di CSS, tata letak HP ada di bawah kelas `.sentuh`.
- Layar yang hanya bisa disentuh langsung memakai mode sentuh sejak awal, supaya menu pertamanya sudah pas. Yang dibaca adalah kemampuan layarnya, bukan nama perangkatnya.
- Ketuk tulisan tugas untuk membuka Buku Tulis.
- Selama naik sepeda, tombol "Turun" selalu tampil di HP. Di komputer tulisannya tetap hilang setelah 5 detik.
- Untuk tahap 3: di sepeda, mendorong joystick sedikit ke bawah sudah berarti mundur, dan jauhnya dorongan belum mengatur laju.

## Hasil di HP sungguhan

- **iPhone 15 Pro:** 60 fps setelah grafis diringankan.
- **Itel S25 (Unisoc T620, Mali-G57 satu inti):** 36 fps, dan ada gambar yang tidak muncul. Sesudah laporan ini segitiga dan kerja CPU dikurangi lagi, tetapi belum dicoba ulang di HP-nya. Penyebab gambar hilang belum diketahui. Cara mencarinya: tangkapan layar tempat yang hilang, tabel `?ukur=hp` (memuat jumlah shader yang gagal), lalu bandingkan dengan `?multi=mati`.
- **Itel, laporan kedua:** warga, jalan raya, mobil, dan semak jadi hitam. Dugaan: isi kanvas kartu grafis hilang sebelum disalin ke tekstur. Semua kanvas tekstur sekarang dilukis di memori biasa (`KANVAS` di `src/core/materials.ts`). Belum terbukti di HP-nya; tabel `?ukur=hp` sekarang menyebut tekstur yang hitam, di kanvas atau hanya di kartu grafis.
- **Itel, laporan ketiga:** suara dialog tidak keluar, efek suara keluar. Penyebabnya belum diketahui: berkas di server lengkap dan di PC berbunyi. Yang perlu dilihat di HP: penggeser "Suara dialog" di Setelan, lalu tombol "Putar suara Mbah" yang menyebut alasannya. Kalau rekaman gagal dimuat, alasannya juga muncul sebagai pesan di layar.
- **Dialog tanpa suara di Android:** rekaman baru diminta saat kalimatnya muncul, di belakang antrean sekitar 100 bunyi lain. Sekarang dimuat sebelum gilirannya, dan bunyi lain hanya tiga sekaligus.
