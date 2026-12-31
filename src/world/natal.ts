import type * as THREE from 'three';

/** ISI SEMENTARA untuk pekerja C. Suasana Natal di Warga 36 dan sekitarnya.
 *  Yang diharapkan game: `atur` dipanggil tiap frame dengan `suasanaNatal(s)` dari cerita.ts, jadi hanya bekerja kalau nilainya berubah, dan hiasannya baru dibuat saat pertama kali dibutuhkan. Tanpa lampu sungguhan. */
export class Natal {
  private ada = false;
  constructor(readonly scene: THREE.Scene) {}
  atur(ada: boolean) { if (ada === this.ada) return; this.ada = ada; }
}
