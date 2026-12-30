import * as THREE from 'three';
import { barang } from './barang';
import type { Builder } from './builder';
import * as L from './layout';

// Gerobak jajanan: letak, papan nama, dan perabot di sekitarnya. Penjual dan cara membelinya ada di game/jajan.ts.
export type NamaJajan = 'cilok' | 'bakso' | 'telurGulung' | 'gulali' | 'esLilin' | 'siomay' | 'esKrim';
/** `rot` 0 = sisi jualannya menghadap selatan (+z). */
export interface Gerobak extends L.P2 {
  rot: number;
  /** Letak penjual (u, v) dilihat dari gerobaknya; v negatif = di belakang. */
  penjual: [number, number];
  /** Kotak yang ditutup terpal kalau sedang tidak berjualan: lebar, tinggi, tebal, alas, dan geseran x. */
  terpal: [number, number, number, number, number];
}
const E = L.PLACES.esKrim, hadapJalan = L.PUSAT.sd.rot;
export const GEROBAK: Record<NamaJajan, Gerobak> = {
  // kampung: samping Warung Mbah, rumput di depan SD, dan ujung jalan ke lapangan
  cilok: { x: 4.45, z: -0.85, rot: 0.2, penjual: [-0.1, -0.88], terpal: [1.72, 0.62, 1.04, 0.72, 0] },
  telurGulung: { x: -102.6, z: 16.6, rot: hadapJalan, penjual: [-0.25, -0.85], terpal: [1.42, 0.6, 0.84, 0.8, 0] },
  gulali: { x: -106, z: 16.15, rot: hadapJalan - 0.12, penjual: [-0.3, -0.8], terpal: [1.2, 1.48, 0.76, 0.79, 0] },
  esLilin: { x: -13.9, z: 27.6, rot: -Math.PI / 2 - 0.15, penjual: [-0.35, -0.8], terpal: [0.76, 0.6, 0.58, 0.9, -0.5] },
  // pasar: depan ruko Bakso Pak De, timur gerbang, dan pelataran tengah
  bakso: { x: 252.5, z: 6.9, rot: Math.PI, penjual: [0.35, -0.95], terpal: [1.9, 0.88, 0.98, 0.84, 0] },
  siomay: { x: 291.4, z: -9.6, rot: 0, penjual: [-0.1, -0.95], terpal: [1.72, 0.62, 1.04, 0.72, 0] },
  esKrim: { x: E.x, z: E.z - 1.55, rot: 0, penjual: [-0.8, -1.05], terpal: [1.8, 0.24, 1, 0.98, 0] },
};
/** Tempat pembeli berdiri. */
export const depanGerobak = (g: Gerobak) => L.diTapak(g, 0, 1.3);

/** Dipanggil paling akhir oleh world.ts: tabrakannya tidak boleh menggeser letak tumbuhan acak. */
export function gerobakJajan(b: Builder) {
  const G = GEROBAK, di = (g: Gerobak, w: number, d: number, h: number, fn: () => void) => b.at(g.x, 0, g.z, g.rot, () => { b.collide(w, d, 0, 0, h); fn(); });
  /** Papan nama berbingkai; y = tengahnya. */
  const papan = (teks: string, w: number, h: number, x: number, y: number, z: number, bg: string, fg: string, bingkai: number) => { b.box(w + 0.06, h + 0.06, 0.03, x, y - h / 2 - 0.03, z - 0.018, bingkai); b.sign(teks, w, h, x, y, z, bg, fg); };
  // cilok dan siomay memakai gerobak kayu dari kampung.glb, dicat berbeda
  const kayu = (warna?: [number, number, number]) => b.prop('gerobak', 0, 0.02, 0, -Math.PI / 2, 1, warna && { kayu: new THREE.Color(...warna) });
  di(G.cilok, 2, 1.1, 2.1, () => { kayu(); papan('CILOK', 1.15, 0.36, 0, 2.1, 0.5, '#c8382e', '#fff3d0', 0x6b4226); });
  di(G.siomay, 2, 1.1, 2.1, () => { kayu([0.4, 1.9, 2.4]); papan('SIOMAY BANDUNG', 1.7, 0.36, 0, 2.1, 0.5, '#2f6b4a', '#fff0b8', 0xf2e6c4); });
  di(G.bakso, 1.9, 0.95, 2.1, () => {
    barang(b, 'gerobak_bakso', 0, 0, 0); papan('BAKSO', 1.5, 0.34, 0, 2.27, 0.42, '#f2c23c', '#8a241c', 0xa52c24); b.sign('PAK DE', 0.8, 0.2, -0.32, 0.61, 0.402, '#2f6fb0', '#f4efe2');
    for (const [x, z] of [[-1.55, 0.5], [-1.75, -0.2]]) { barang(b, 'bangku_plastik', x, 0, z); b.collide(0.3, 0.3, x, z, 0.4); }
  });
  di(G.telurGulung, 1.4, 0.85, 1.2, () => { barang(b, 'gerobak_telur', 0, 0, 0); papan('TELUR GULUNG', 0.98, 0.26, 0.1, 0.66, 0.36, '#d8412f', '#fff3d0', 0xf4efe2); });
  di(G.gulali, 1.15, 0.8, 1.6, () => { barang(b, 'gerobak_gulali', 0, 0, 0); papan('GULALI', 0.72, 0.24, -0.08, 0.63, 0.33, '#fff7fa', '#d8397a', 0x58b3a4); });
  di(G.esLilin, 1.8, 0.6, 1.1, () => { b.prop('sepeda', 0, 0, 0, Math.PI / 2); barang(b, 'termos_es', -0.5, 0.74, 0); b.sign('ES LILIN', 0.5, 0.2, -0.5, 1.0, 0.226, '#f6f3ea', '#1f7f6c'); });
  di(G.esKrim, 1.8, 0.95, 1.3, () => { barang(b, 'gerobak_es', 0, 0, 0); b.sign('ES KRIM', 1.05, 0.36, 0.05, 0.78, 0.372, '#ffffff', '#d8397a'); });
}
