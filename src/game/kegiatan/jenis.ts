import type * as THREE from 'three';
import type { Input } from '../../core/input';
import type { Look } from '../../actors/character';
import type { Player } from '../../actors/player';
import type { Villager } from '../../actors/villager';
import type { P2 } from '../../world/layout';
import type { Hud } from '../../ui/hud';
import type { Ball, Chickens } from '../activities';
import type { GameState } from '../state';

/** Warga yang ditaruh di dunia. `bebas` = letaknya diatur kegiatan, bukan oleh game. */
export interface Orang { c: Villager; x: number; z: number; yaw: number; pergi?: boolean; /** Arah hadapnya dipegang kegiatan: tidak menoleh sendiri ke pemain. */ patuh?: boolean; /** Berjalan ke titik ini, lalu diam. */ ke?: P2; /** `ke` ditempuh dengan melangkah mundur. */ mundur?: boolean }
/** Yang boleh dipakai sebuah kegiatan. */
export interface Dunia {
  scene: THREE.Scene; camera: THREE.PerspectiveCamera; s: GameState; hud: Hud; input: Input; player: Player; ball: Ball; chickens: Chickens;
  orang(nama: string): Orang | undefined;
  /** Tambah orang sementara, yang bisa disorot kamera saat berbicara. */
  tamu(nama: string, look: Look, di: P2, yaw: number): Orang;
  pamitkan(nama: string): void;
}
export interface Kegiatan {
  /** Pemain tetap bergerak sendiri dan jam terus berjalan. */
  bebas: boolean;
  /** Tetap berjalan selama ada dialog. */
  terus?: boolean;
  update(dt: number): void;
  /** Dipanggil setelah pemain dan warga digerakkan, untuk memasang pose dan benda di tangan. */
  akhir?(dt: number): void;
  /** Kamera sendiri. Mengembalikan false = pakai kamera biasa. */
  kamera?(c: THREE.PerspectiveCamera, lihat: THREE.Vector3, dt: number): boolean;
  /** Bersihkan semua yang ditambahkan ke dunia. */
  tutup(): void;
}
export type Buat = (d: Dunia, usai: (hasil?: string) => void) => Kegiatan;
