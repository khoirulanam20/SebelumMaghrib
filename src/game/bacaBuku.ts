import * as THREE from 'three';
import type { Player } from '../actors/player';
import { KANVAS, soft } from '../core/materials';
import { garisCoretan } from '../ui/coretan';
import { halus, type DariTas } from './dariTas';
import { N } from '../actors/gerak';
import { kotak, rakit } from './kegiatan/benda';

// Buku Tulis di tangan Farel: dikeluarkan dari tas, dibuka, lalu dibaca. Halaman yang bisa dibaca ada di ui/bukuTulis.ts.
/** Ukuran satu halaman (m), dan kemiringan bukunya: 0 = rebah, besar = makin tegak menghadap Farel. */
const L = 0.112, T = 0.152, MIRING = 0.42;
const SAMPUL = 0x2b5f96, KERTAS = 0xfff6df;

export class BacaBuku implements DariTas {
  readonly lama: [number, number] = [0.9, 0.6]; readonly fov = 38;
  private g = new THREE.Group(); private kiri = new THREE.Group(); private kanan = new THREE.Group(); private gambar: Record<'kiri' | 'kanan', THREE.CanvasTexture>; private v = new THREE.Vector3(); private w = new THREE.Vector3();
  constructor(private p: Player, sampul = SAMPUL) {
    const muka = (h: THREE.Group, s: 1 | -1) => {
      const c = document.createElement('canvas'); c.width = 384; c.height = 512; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
      h.add(rakit([[kotak(L, T, 0.003, (s * L) / 2, 0, -0.0085), sampul], [kotak(L - 0.005, T - 0.008, 0.007, (s * (L - 0.005)) / 2, 0, -0.0036), KERTAS]]), new THREE.Mesh(new THREE.PlaneGeometry(L - 0.005, T - 0.008).translate((s * (L - 0.005)) / 2, 0, 0.0002), soft({ map: t }))); this.g.add(h); return t;
    };
    this.gambar = { kiri: muka(this.kiri, -1), kanan: muka(this.kanan, 1) }; this.g.visible = false; p.char.root.add(this.g);
  }
  /** Siapkan halamannya: coretan di kiri, judul dan tulisan di kanan. */
  siapkan(coretan: string, judul: string) {
    this.g.traverse((o) => { o.layers.mask = this.p.char.root.layers.mask; });
    for (const s of ['kiri', 'kanan'] as const) {
      const t = this.gambar[s], c = t.image as HTMLCanvasElement, k = c.getContext('2d', KANVAS)!; k.setTransform(1, 0, 0, 1, 0, 0); k.fillStyle = '#fff6df'; k.fillRect(0, 0, 384, 512);
      k.fillStyle = '#c9dbe6'; for (let y = 40; y < 512; y += 24) k.fillRect(0, y, 384, 2); k.strokeStyle = k.fillStyle = '#24408e'; k.lineCap = k.lineJoin = 'round';
      if (s === 'kiri') { k.translate(62, 126); k.scale(4.1, 4.1); k.lineWidth = 1.5; for (const d of garisCoretan(coretan)) k.stroke(new Path2D(d)); }
      else {
        k.fillStyle = '#e58a84'; k.fillRect(48, 0, 3, 512); k.fillStyle = '#b32a21'; k.font = '800 26px "Baloo 2", sans-serif'; k.fillText(judul, 64, 58, 300); k.lineWidth = 2.4;
        // tulisan yang belum terbaca dari jauh
        for (let y = 90, i = 0; y < 330; y += 24, i++) { k.beginPath(); const x1 = i % 4 === 3 ? 200 : 350 - ((i * 37) % 40); for (let x = 64; x < x1; x += 5) { if ((x * 7 + i * 31) % 61 < 9) k.moveTo(x, y); else k.lineTo(x, y - 6 + Math.sin(x * 1.9 + i) * 6); } k.stroke(); }
      }
      t.needsUpdate = true;
    }
  }
  /** Tengah buku saat dibaca: di depan dada, atau di pangkuan. */
  private pusat(duduk: THREE.Vector3 | null) { return duduk ? new THREE.Vector3(0, duduk.y + 0.17, duduk.z + 0.3) : new THREE.Vector3(0, 0.62, 0.31); }
  mata(duduk: THREE.Vector3 | null): [THREE.Vector3, THREE.Vector3] {
    const b = this.pusat(duduk), d = 0.222; return [b.clone().add(new THREE.Vector3(0, Math.cos(MIRING) * d, -Math.sin(MIRING) * d)), b];
  }
  pose(u: number, duduk: THREE.Vector3 | null, lakon: Float32Array) {
    const { char: c } = this.p, { g, v, w } = this, b = this.pusat(duduk), angkat = halus(0, 0.2, u), maju = halus(0.2, 0.52, u), buka = halus(0.44, 0.72, u);
    lakon[N.dada] = 0.1 * maju; lakon[N.dada + 1] = -0.3 * angkat * (1 - maju); lakon[N.leher] = 0.42 * halus(0.25, 0.6, u); c.lakon(lakon);
    // dari tas di punggung, lewat samping pinggang kanan, ke depan dada
    const tas = v.set(-0.2, b.y + 0.02, -0.14), samping = w.set(-0.36, b.y + 0.02, 0.16); g.position.copy(tas).multiplyScalar((1 - maju) ** 2).addScaledVector(samping, 2 * maju * (1 - maju)).addScaledVector(b, maju * maju);
    g.visible = u > 0.17; g.rotation.set(-Math.PI / 2 - MIRING * maju, 0, Math.PI, 'YXZ'); this.kiri.rotation.y = ((1 - buka) * Math.PI) / 2; this.kanan.rotation.y = (-(1 - buka) * Math.PI) / 2;
    c.root.updateMatrixWorld(true); const naik = new THREE.Vector3(0, 1, 0.2).transformDirection(g.matrixWorld);
    c.raih('R', this.kanan.localToWorld(v.set(L * 0.94, -T * 0.3, -0.012)), angkat, naik); c.genggam('R', 0.75 * angkat);
    const l = halus(0.34, 0.58, u); c.raih('L', this.kiri.localToWorld(w.set(-L * 0.94, -T * 0.3, -0.012)), l, naik); c.genggam('L', 0.75 * l);
  }
  usai() { this.g.visible = false; }
}
