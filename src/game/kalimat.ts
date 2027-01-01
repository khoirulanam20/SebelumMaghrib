// Kalimat yang dipilih bergantian (lihat pilihan.ts). Semuanya punya rekaman; teksnya sama persis dengan docs/DIALOG-DAFTAR.md.

export const SITUASI = {
 sarapanBuka: [
  "Duduk, duduk. Mumpung nasinya masih ngebul.",
  "Nah, udah bangun. Cuci tangan dulu, belum?",
  "Hari ini nasinya agak keras. Anggap aja olahraga."
 ],
 siang: [
  "Di rumah aku nggak suka sayur. Di sini kok habis, ya?",
  "Mbah lagi jaga warung. Berarti sambalnya aman kuambil sedikit.",
  "Hmm, tempe lagi. Tapi tempenya Mbah beda, sih. Garing."
 ],
 malamBuka: [
  "Ayo sini, makan. Mbah udah nungguin dari tadi.",
  "Tangannya dicuci dulu. Itu lumpur apa kulit?",
  "Malam ini lauknya seadanya. Tapi sambalnya, hmm, juara."
 ],
 mbahPagi: [
  "Pagi-pagi udah rapi. Mau main apa mau kondangan?"
 ],
 mbahSiang: [
  "Mau ke mana lagi? Sandalnya dipakai yang bener, jangan diseret.",
  "Main ya main. Tapi kalau haus, pulang. Jangan minum air kali.",
  "Kalau ketemu ayam Mbah di jalan, bilangin suruh pulang.",
  "Main boleh, Le. Asal magrib udah di rumah."
 ],
 mbahSore: [
  "Sebentar lagi magrib. Mainnya dihemat, ya."
 ],
 mbahIzin: [
  "Mainnya jangan jauh-jauh, ya. Hati-hati kalau gelap."
 ],
 mbahMalam: [
  "Nah, udah di rumah. Makan dulu, terus tidur."
 ],
 mbahTegur: [
  "Kok belum tidur, Le?",
  "Hayo, siapa itu jalan malam-malam? Tidur.",
  "Hmm... Itu kamu apa tikus?"
 ],
 warungSambut: [
  "Nah, pembeli paling rajin datang lagi.",
  "Pilih yang bener. Yang manis-manis jangan semua, ya."
 ],
 warungHitung: [
  "Sebentar, Mbah hitung dulu."
 ],
 warungJumlah: [
  "Jadi semuanya segini, ya."
 ],
 warungPas: [
  "Pas banget. Udah cocok jadi juragan.",
  "Uangnya pas, anaknya juga pas. Makasih, ya.",
  "Cucu sendiri kok bayar. Ya sudah, Mbah terima."
 ],
 batas: [
  "Jauh juga, ya. Balik, deh. Nanti Mbah nyariin.",
  "Habis ini udah bukan kampung lagi. Balik aja, deh.",
  "Kalau kesasar di sini, siapa yang mau nyari? Balik, ah."
 ],
 maafTabrak: [
  "Aduh, maaf, maaf! Remnya telat!",
  "Maaf, ya! Aku nggak sengaja.",
  "Ya ampun, maaf! Sakit, nggak?",
  "Maaf banget! Aku tadi meleng."
 ],
 maafWarga: [
  "Maaf, Pak. Aku nggak sengaja.",
  "Maaf, Bu. Aku nggak sengaja.",
  "Maaf. Aku nggak sengaja."
 ],
 ketindihan: [
  "Aduh, ketindihan!"
 ],
 jagaBaru: [
  "Itu ada pembeli. Layani yang ramah, ya."
 ],
 jagaSelisih: [
  "Uangnya selisih, Le. Lain kali dihitung pelan-pelan."
 ],
 dafaAwal: [
  "Di kota ada lapangan begini, nggak?",
  "Kamu larinya cepat juga. Buat anak kota.",
  "Kalau dengar bunyi dar, itu bukan aku. Serius."
 ],
 dafaTolak: [
  "Hati-hati, ada anak baik lewat! Minggir, minggir!",
  "Tanya Mbahmu dulu, boleh main sama aku, nggak?",
  "Bercanda, Rel. Kamu seru juga, kok. Dikit."
 ],
 dafaMarkas: [
  "Ssst. Aku nemu kaleng gede. Bayangin bunyinya.",
  "Rangga nyuruh aku jaga markas. Aku jaga dari sini aja.",
  "Kuping kananku masih bunyi ngiiing dari kemarin."
 ],
 nabilaSiang: [
  "Kamu nggak pakai sandal yang bener, ya? Pantas copot terus.",
  "Aku lagi hitung kelereng. Kalau salah hitung, salahmu.",
  "Katanya kamu kenal semua orang sekarang. Cepat juga."
 ],
 nabilaSore: [
  "Ibuku udah manggil dua kali. Yang ketiga biasanya pakai nama lengkap.",
  "Langitnya udah oranye. Itu tandanya pulang, bukan tandanya main lagi.",
  "Besok lagi. Kelerengnya nggak ke mana-mana."
 ],
 ranggaAwal: [
  "Latihan sana sama tembok. Tembok nggak bakal ngetawain.",
  "Kalau bolanya masuk kali, kamu yang ambil, ya."
 ],
 ranggaMalam: [
  "Jam segini lapangan punya kita.",
  "Kalau ada senter Pak RT, tiarap. Ngerti?",
  "Kamu belum dicari Mbahmu? Hebat."
 ],
 ranggaMarkas: [
  "Anak markas kok jalan sendirian. Kurang keren.",
  "Kalau ada yang ganggu kamu, bilang aku."
 ],
 yanto: [
  "Naik ojek, Rel? Buat kamu, bannya kupompa dulu.",
  "Jalannya becek, motornya ngambek, yang ganteng tetap aku.",
  "Eh, Rel. Kalau Mbahmu tanya, aku lagi narik, ya."
 ],
 rtPagi: [
  "Pagi-pagi sudah keluar. Bagus, bagus. Hati-hati di jalan."
 ],
 rtSiang: [
  "Kalau lihat lampu jalan mati, lapor ke Bapak, ya.",
  "Jangan lupa, jam sepuluh malam itu wajib di rumah."
 ]
} satisfies Record<string, string[]>;
/** Percakapan pendek: tiap isinya satu rangkaian utuh. */
export const OBROLAN: Record<string, [siapa: string, teks: string][][]> = {
 sarapan: [
  [
   [
    "Mbah",
    "Semalam kamu ngigau, lho. Teriak gol."
   ],
   [
    "Farel",
    "Hah? Masa? Masuk, nggak?"
   ],
   [
    "Mbah",
    "Ya nggak tahu. Mbah lanjut tidur."
   ]
  ],
  [
   [
    "Farel",
    "Lho, kok telurnya dua, Mbah?"
   ],
   [
    "Mbah",
    "Ayamnya lagi baik hati. Jangan ditanya, nanti dia sadar."
   ]
  ],
  [
   [
    "Farel",
    "Mbah bangun jam berapa, sih? Kok masakannya udah jadi semua?"
   ],
   [
    "Mbah",
    "Sebelum ayamnya. Biar dia yang malu."
   ]
  ],
  [
   [
    "Mbah",
    "Pelan-pelan makannya. Piringnya nggak ke mana-mana."
   ],
   [
    "Farel",
    "Lapar, Mbah. Di sini gampang banget lapar."
   ],
   [
    "Mbah",
    "Itu namanya udara kampung. Gratis, tapi berasnya yang bayar."
   ]
  ],
  [
   [
    "Farel",
    "Di rumah biasanya aku cuma sarapan roti. Itu juga sambil lari."
   ],
   [
    "Mbah",
    "Roti? Itu bukan sarapan. Itu salam perkenalan."
   ]
  ],
  [
   [
    "Mbah",
    "Bapakmu dulu kalau sarapan, timunnya disembunyiin di bawah piring."
   ],
   [
    "Farel",
    "Hehe... Mbah kok bisa tahu?"
   ],
   [
    "Mbah",
    "Ya tahu. Wong yang nyuci piring Mbah."
   ]
  ]
 ],
 malam: [
  [
   [
    "Mbah",
    "Itu lutut... kenapa?"
   ],
   [
    "Farel",
    "Nggak... nggak kenapa-kenapa."
   ],
   [
    "Mbah",
    "Hmm. Bapakmu dulu jawabnya juga gitu. Terus nggak bisa jalan dua hari."
   ]
  ],
  [
   [
    "Farel",
    "Mbah, kok di sini malamnya gelap banget? Bintangnya jadi banyak."
   ],
   [
    "Mbah",
    "Bintangnya dari dulu segitu. Di kota aja lampunya yang berisik."
   ],
   [
    "Farel",
    "Lampu kok berisik, sih, Mbah."
   ]
  ],
  [
   [
    "Mbah",
    "Betah di sini?"
   ],
   [
    "Farel",
    "Betah. Cuma nyamuknya itu, lho, Mbah. Kenal aku semua."
   ],
   [
    "Mbah",
    "Darah baru. Mereka lagi syukuran."
   ]
  ],
  [
   [
    "Farel",
    "Mbah dulu waktu kecil mainnya apa?"
   ],
   [
    "Mbah",
    "Sama kayak kamu. Bedanya, bola Mbah dari jerami, dan pulangnya disambut sapu."
   ],
   [
    "Farel",
    "Sapunya buat nyapu, kan, Mbah?"
   ],
   [
    "Mbah",
    "Ya... itu juga."
   ]
  ],
  [
   [
    "Mbah",
    "Ambil lagi. Malu sama siapa? Di sini cuma ada Mbah sama cicak."
   ],
   [
    "Farel",
    "Cicaknya dari tadi ngelihatin tempeku, Mbah."
   ]
  ],
  [
   [
    "Mbah",
    "Bapakmu dulu pernah pulang bawa kodok. Ditaruh di panci Mbah."
   ],
   [
    "Farel",
    "Terus kodoknya gimana?"
   ],
   [
    "Mbah",
    "Kodoknya baik-baik aja. Bapakmu yang nggak."
   ]
  ]
 ],
 malamIkan: [
  [
   [
    "Mbah",
    "Wah, bawa ikan? Dapat sendiri, apa dikasih Rizky?"
   ],
   [
    "Farel",
    "Dapat sendiri! Ya... Rizky yang megangin embernya."
   ]
  ]
 ],
 malamLuka: [
  [
   [
    "Mbah",
    "Masih perih lukanya?"
   ],
   [
    "Farel",
    "Udah nggak. Cuma perih kalau diingat."
   ]
  ]
 ],
 malamBola: [
  [
   [
    "Mbah",
    "Kata orang lewat, kamu main bola sampai teriak-teriak."
   ],
   [
    "Farel",
    "Seru banget, Mbah! Sandalku aja sampai ikut nendang."
   ]
  ]
 ],
 "jajan:cilok": [
  [
   [
    "Mang Ujang",
    "Eh, langganan datang! Ciloknya masih empuk, Dek."
   ],
   [
    "Farel",
    "Campur, Mang! Yang isi sama yang kosong."
   ],
   [
    "Mang Ujang",
    "Siap! Sausnya jangan sampai kena baju, nanti Mbahmu marah ke Mang."
   ]
  ],
  [
   [
    "Mang Ujang",
    "Tinggal yang bagus-bagus, nih. Mau sebungkus?"
   ],
   [
    "Farel",
    "Satu, Mang. Sambalnya dikit aja, aku kapok."
   ],
   [
    "Mang Ujang",
    "Hahaha! Nih, yang ini dijamin nggak bikin nangis."
   ]
  ]
 ],
 "jajan:bakso": [
  [
   [
    "Pak De",
    "Mangkuknya baru dicuci, baksonya baru matang. Mau, Le?"
   ],
   [
    "Farel",
    "Mau, Pak De! Mi-nya banyakin, sayurnya umpetin."
   ],
   [
    "Pak De",
    "Sayurnya di bawah. Nanti juga ketemu sendiri."
   ]
  ],
  [
   [
    "Pak De",
    "Duduk dulu, Le. Bakso itu nggak boleh dimakan sambil lari."
   ],
   [
    "Farel",
    "Iya, Pak De. Satu mangkuk, ya. Yang bulat semua!"
   ],
   [
    "Pak De",
    "Bakso ya bulat semua, Le. Nih, awas panas."
   ]
  ]
 ],
 "jajan:telurGulung": [
  [
   [
    "Teh Euis",
    "Sini, Dek, lihat! Gulungannya panjang, kan?"
   ],
   [
    "Farel",
    "Wah, kok bisa nempel gitu, Teh? Mau satu!"
   ],
   [
    "Teh Euis",
    "Rahasia Teteh, dong! Nih, buat kamu."
   ]
  ],
  [
   [
    "Teh Euis",
    "Telurnya baru mekar, Dek. Telat sedikit, gosong!"
   ],
   [
    "Farel",
    "Jangan sampai gosong, Teh! Buat aku aja!"
   ],
   [
    "Teh Euis",
    "Aman! Nih, tiup dulu, minyaknya masih panas."
   ]
  ]
 ],
 "jajan:gulali": [
  [
   [
    "Pak Karta",
    "Dari dulu resepnya sama, Cu. Gula, dan sabar."
   ],
   [
    "Farel",
    "Aku beli yang ada gulanya aja, Pak. Sabarnya nanti."
   ],
   [
    "Pak Karta",
    "Hahaha. Nih, pelan-pelan, jangan digigit."
   ]
  ],
  [
   [
    "Pak Karta",
    "Sini, Cu. Buat yang rajin senyum, Bapak pilihkan yang besar."
   ],
   [
    "Farel",
    "Hehe. Yang paling besar, ya, Pak!"
   ],
   [
    "Pak Karta",
    "Ini dia. Jangan sampai nempel di rambut, ya."
   ]
  ]
 ],
 "jajan:esLilin": [
  [
   [
    "Kang Asep",
    "Tinggal sedikit, Dek! Keburu diborong anak lapangan."
   ],
   [
    "Farel",
    "Sisain satu buat aku, Kang!"
   ],
   [
    "Kang Asep",
    "Aman, ini yang paling beku."
   ]
  ],
  [
   [
    "Kang Asep",
    "Kelihatan capek, Dek. Habis dikejar ayam?"
   ],
   [
    "Farel",
    "Kok tahu, Kang? Es lilinnya satu!"
   ],
   [
    "Kang Asep",
    "Hahaha! Nih, obatnya."
   ]
  ]
 ],
 "jajan:siomay": [
  [
   [
    "Mang Dadang",
    "Kukusannya baru dibuka, Dek. Cium, tuh, wanginya!"
   ],
   [
    "Farel",
    "Wah, perutku langsung bunyi, Mang. Satu porsi!"
   ],
   [
    "Mang Dadang",
    "Kedengaran sampai sini! Nih, Mang tambahin kentang."
   ]
  ],
  [
   [
    "Mang Dadang",
    "Siomaynya ikan asli, Dek. Bukan ikan-ikanan."
   ],
   [
    "Farel",
    "Emang ada ikan bohongan, Mang? Satu, deh!"
   ],
   [
    "Mang Dadang",
    "Ada, di bungkus kerupuk. Nih, dimakan hangat-hangat."
   ]
  ]
 ],
 "jajan:esKrim": [
  [
   [
    "Mas Bagus",
    "Panas-panas begini, es krimnya udah nungguin, Dek."
   ],
   [
    "Farel",
    "Aku juga udah nungguin, Mas! Satu!"
   ],
   [
    "Mas Bagus",
    "Pas, dong! Nih, jilat dari pinggir dulu."
   ]
  ],
  [
   [
    "Mas Bagus",
    "Mau yang tinggi? Mas punya rekor lima tingkat."
   ],
   [
    "Farel",
    "Dua aja, Mas. Nanti jatuh, nangisnya di aku."
   ],
   [
    "Mas Bagus",
    "Bijak juga kamu! Nih, pegang yang tegak."
   ]
  ]
 ],
 malamWarung: [
  [
   [
    "Mbah",
    "Tadi yang jaga warung siapa? Kok permennya masih utuh."
   ],
   [
    "Farel",
    "Ih, Mbah! Aku jujur, tahu."
   ]
  ]
 ]
};
/** Kalimat tokoh waktu ditabrak atau kena bola, supaya tidak memakai kalimat warga. */
export const SENDIRI: Record<string, { kena: string; bola?: string; tegur?: string; maaf: string; pergi?: string }> = {
 Rangga: {
  kena: "Woi! Mata dipakai, Rel!",
  bola: "Heh! Nendang ke gawang, bukan ke aku!",
  tegur: "Aduh, Rel! Ini kaki, bukan polisi tidur!",
  maaf: "Ya udah. Tapi kamu utang satu gol sama aku.",
  pergi: "Woi! Jangan kabur!"
 },
 Rizky: {
  kena: "Aduh, Rel! Pelan-pelan, dong!",
  bola: "Eh, bolanya nyasar ke aku!",
  tegur: "Aduh... untung umpanku nggak tumpah.",
  maaf: "Santai aja, Rel. Beneran.",
  pergi: "Lho, Rel? Kok ditinggal?"
 },
 Nabila: {
  kena: "Jalannya lebar, Rel. Kenapa harus ke aku?",
  bola: "Satu kali lagi, bolanya aku sita.",
  tegur: "Itu yang di setang namanya rem.",
  maaf: "Ya sudah. Aku catat, ya. Baru sekali.",
  pergi: "Hebat. Nabrak, terus kabur."
 },
 Dafa: {
  kena: "Aduh, tulangku! Eh, masih lengkap.",
  bola: "Gol! Eh, kok sakit?",
  tegur: "Wah, ditabrak juara dunia!",
  maaf: "Santai! Besok gantian aku yang nabrak.",
  pergi: "Woi! Tanda tangan dulu!"
 },
 "Mas Yanto": {
  kena: "Waduh, Rel! Ojek aja kalah kencang!",
  bola: "Lho, bola dari mana ini?",
  tegur: "Woi, Rel! Rem, rem!",
  maaf: "Aman, Rel. Untung bukan motorku yang kena.",
  pergi: "Hei! Kok malah ngebut?"
 },
 "Pak RT": {
  kena: "Farel, pelan-pelan. Ini jalan umum.",
  bola: "Bolanya dijaga, ya. Hampir kena kopi Bapak.",
  tegur: "Astaga, Farel! Sepedanya direm, dong!",
  maaf: "Ya, Bapak maafkan. Lain kali belnya dibunyikan.",
  pergi: "Farel! Kembali dulu ke sini!"
 },
 "Bu Tejo": {
  kena: "Hati-hati, Nak.",
  bola: "Ini bolanya, Nak.",
  tegur: "Aduh. Pelan-pelan, Nak.",
  maaf: "Nggak apa-apa, Nak. Ibu juga melamun.",
  pergi: "Anak itu..."
 },
 "Mang Ujang": {
  kena: "Eh, eh! Awas gerobaknya, Dek!",
  maaf: "Iya, Dek. Ciloknya selamat, kok."
 },
 "Pak De": {
  kena: "Hati-hati, Le, kuahnya panas!",
  maaf: "Nggak apa-apa, Le. Pelan-pelan, ya."
 },
 "Teh Euis": {
  kena: "Aduh, Dek! Minyaknya panas, lho!",
  maaf: "Iya, Teteh maafin. Jangan diulang, ya."
 },
 "Pak Karta": {
  kena: "Pelan, Cu. Bapak sudah tua.",
  maaf: "Iya, Cu. Bapak maafkan."
 },
 "Kang Asep": {
  kena: "Waduh, Dek! Esnya hampir jatuh!",
  maaf: "Santai, Dek. Esnya aman."
 },
 "Mang Dadang": {
  kena: "Awas, Dek! Siomaynya bisa gelinding!",
  maaf: "Iya, Dek. Siomaynya juga nggak marah."
 },
 "Mas Bagus": {
  kena: "Wah, Dek! Kerucutnya nyaris patah!",
  maaf: "Aman, Dek. Lain kali pelan-pelan, ya."
 }
};
