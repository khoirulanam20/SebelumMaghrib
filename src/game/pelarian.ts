import type * as THREE from 'three';
import type { P2 } from '../world/layout';
import type { Orang } from './kegiatan/jenis';

export interface AlatPelarian { scene: THREE.Scene; /** Motor Mas Yanto. */ motor: THREE.Object3D; yanto(): Orang; jarakFarel(q: P2): number; terlihat(q: P2): boolean; /** Kendaraan berhenti untuk titik ini. */ pejalan(q: P2): void; lengang(q: P2): boolean }
/** ISI SEMENTARA untuk pekerja B. Mas Yanto kabur naik motor: saat adegan `dadah` (acara `yantoKabur`), dan selama kegiatan `kejar` lewat `Dunia.pelarian`.
 *  Yang diharapkan game: `kabur` memulai laju dari pangkalan, dan sesudah adegannya Mas Yanto tidak terlihat lagi (langkah berikutnya menaruhnya di `null`); `update` dipanggil tiap frame dan murah selama tidak aktif; `batal` membereskan semuanya seketika. Selama `aktif`, game tidak memindahkan Mas Yanto. */
export class Pelarian {
  aktif = false;
  constructor(readonly d: AlatPelarian) {}
  /** `langsung` = adegannya dilewati, jadi ia sudah jauh. */
  kabur(_langsung: boolean) {}
  update(_dt: number) {}
  batal() { this.aktif = false; }
}
