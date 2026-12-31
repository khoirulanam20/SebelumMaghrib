import * as THREE from 'three';
import { pointBlocked } from '../world/collision';
import { BOUNDS, paddyCell, tepiJalan, tertutup, walkHeight, type P2 } from '../world/layout';
import type { Npc } from './game';
import { ARAH_ANGIN, BentukLayang } from './kegiatan/layang';
import { tempatJatuh, type Layangan } from './layangAturan';
import { terpotong, tepi } from './rute';

/** Lamanya melayang turun, jeda sebelum anak lain ikut lari, dan lama tergeletak sebelum hilang (detik). */
const TURUN = 4.5, SADAR = 1.2, TERGELETAK = 90, LARI = 3.5;
/** Tempat yang bisa didatangi: kering, di luar jalan dan bangunan, dan lurus dari Farel tanpa selokan. */
const bisa = (p: P2) => (q: P2) => q.x > BOUNDS.minX + 4 && q.x < BOUNDS.maxX - 4 && q.z > BOUNDS.minZ + 4 && q.z < BOUNDS.maxZ - 4 && !tepi(q) && !paddyCell(q.x, q.z) && tepiJalan(q.x, q.z) > 1 && !tertutup(q.x, q.z, 1) && ![0.3, 1].some((y) => pointBlocked(q.x, walkHeight(q.x, q.z) + y, q.z, 0.6)) && !terpotong(p, q);
/** Layangan putus: melayang turun ke tempat acak, lalu diperebutkan. */
export class LayangJatuh {
  readonly ke: P2; private bentuk: BentukLayang; private t = 0; private pos = new THREE.Vector3(); private panah: THREE.Mesh; private y: number; private asal: { laju?: number };
  constructor(scene: THREE.Scene, readonly l: Layangan, p: P2, private dari: THREE.Vector3, /** Anak yang ikut mengejar. */ private pengejar: Npc | null, private pulang: P2 | null) {
    this.ke = tempatJatuh(p, ARAH_ANGIN, bisa(p), Math.random); this.y = walkHeight(this.ke.x, this.ke.z); this.bentuk = new BentukLayang(scene, l); this.bentuk.g.scale.setScalar(1.15); this.asal = { laju: pengejar?.laju };
    this.panah = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.42, 4).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: 0xffd23a })); scene.add(this.panah); if (pengejar) Object.assign(pengejar, { patuh: true, dipegang: true, ke: undefined }); this.update(0);
  }
  get mendarat() { return this.t >= TURUN; }
  /** Mengembalikan 'hilang' kalau kelamaan, dan 'keduluan' kalau anak lain sampai lebih dulu. */
  update(dt: number): 'hilang' | 'keduluan' | null {
    this.t += dt; const k = Math.min(1, this.t / TURUN), a = 1 - k, g = this.bentuk.g, n = this.pengejar, sisa = Math.sin(this.t * 2.3) * 1.6 * a; this.pos.set(this.dari.x + (this.ke.x - this.dari.x) * (1 - a * a) + sisa, this.y + 0.5 + Math.max(0, this.dari.y - this.y - 0.5) * a ** 1.4, this.dari.z + (this.ke.z - this.dari.z) * (1 - a * a) - sisa * 0.6);
    // mendarat bersandar miring supaya gambarnya terlihat dari jauh
    g.position.copy(this.pos); g.rotation.set(k < 1 ? Math.sin(this.t * 3) * 0.6 : -0.5, ARAH_ANGIN + Math.PI + (k < 1 ? this.t * 1.4 : TURUN * 1.4), k < 1 ? Math.sin(this.t * 2) * 0.7 : 0.35, 'YXZ'); if (k < 1) this.bentuk.kibar(this.t, 1); this.panah.position.set(this.ke.x, this.y + 1.9 + Math.sin(this.t * 4) * 0.12, this.ke.z); this.panah.rotation.y = this.t * 2; this.panah.scale.setScalar(k < 1 ? 1.6 : 1);
    if (n && this.t > SADAR) { if (!n.ke) Object.assign(n, { ke: { x: this.ke.x, z: this.ke.z }, lari: true, laju: LARI }); if (this.mendarat && Math.hypot(n.x - this.ke.x, n.z - this.ke.z) < 0.7) return 'keduluan'; }
    return this.t > TURUN + TERGELETAK ? 'hilang' : null;
  }
  buang() { this.bentuk.buang(); this.panah.removeFromParent(); this.panah.geometry.dispose(); (this.panah.material as THREE.Material).dispose(); const n = this.pengejar; this.pengejar = null; if (n) Object.assign(n, { patuh: false, dipegang: false, lari: false, laju: this.asal.laju ?? 1.6, ke: this.pulang ? { ...this.pulang } : undefined }); }
}
