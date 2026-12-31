import type * as THREE from 'three';
import type { GameState } from '../game/state';
import type { Builder } from './builder';
import { TEMPAT } from './layout';

// Gudang kayu Mbah di belakang rumah, pintunya menghadap ke barat. ISI SEMENTARA untuk pekerja A.
const PAPAN = [0x9a744f, 0x8a6746, 0xa9805a, 0x7d5b3d];
/** Bagian yang diam, dipanggil sekali oleh world.ts. Yang diharapkan game: tapaknya tetap 3,2 x 2,6 m di `TEMPAT.gudang`, dan sejak hari 1 sudah berdiri dengan pintu tertutup. */
export function gudang(b: Builder) {
  const t = TEMPAT.gudang;
  b.at(t.x, 0, t.z, t.rot, () => {
    for (let i = 0; i < 12; i++) for (const s of [-1, 1]) if (s < 0 || Math.abs(i - 5.5) > 2) b.box(0.25, 2, 0.05, -1.43 + i * 0.26, 0.04, s * 1.2, PAPAN[(i * 3 + s + 1) % 4]);
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) b.box(0.05, 2, 0.26, s * 1.5, 0.04, -1.08 + i * 0.27, PAPAN[(i + s + 1) % 4]);
    for (let i = 0; i < 4; i++) b.box(0.25, 1.85, 0.05, -0.39 + i * 0.26, 0.06, 1.23, 0x6f523a); b.box(0.1, 0.12, 0.05, 0.36, 0.95, 1.28, 0xb8a04a); // pintu dan gemboknya
    for (let i = 0; i < 6; i++) b.box(0.58, 0.03, 2.95, -1.45 + i * 0.58, 2.1 + (i % 2) * 0.02, 0, [0x9aa0a0, 0xa7694a, 0x8d9596][i % 3], [0.08, 0, 0]);
    b.collide(3.05, 2.5, 0, 0, 2.2);
  });
}
/** Yang berubah menurut cerita: pintu, isi gudang, kain penutup, dan sepeda Bapak sebelum jadi milik Farel. `update` dipanggil tiap frame. */
export class IsiGudang {
  constructor(readonly scene: THREE.Scene) {}
  update(_dt: number, _s: GameState) {}
}
