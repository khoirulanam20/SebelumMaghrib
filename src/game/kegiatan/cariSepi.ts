import type { Buat } from './jenis';
import { kosong } from './kosong';

/** ISI SEMENTARA untuk pekerja C. Langkah `cariSepi`: menunggu Pak RT sendirian, dengan tombol "Tagih pelan-pelan" yang redup selama ada warga dalam 8 m. Mulai di frame yang sama sesudah adegan `adaUrusan`, atau dalam 26 m dari `PLACES.balai`.
 *  Yang diharapkan game: `bebas: true`, Pak RT digerakkan kegiatan ini (`d.orang('Pak RT')`, `patuh`), dan `usai()` saat ditagih di tempat sepi; adegan `sst` langsung menyambung di samping balai. Warga di halaman: `d.orang('Warga Balai 1')` sampai `3`. */
export const cariSepi: Buat = kosong;
