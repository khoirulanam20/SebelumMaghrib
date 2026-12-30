import * as THREE from 'three';
import { Kid } from '../actors/kid';
import type { Aku } from '../game/aku';

/** Ruangan kecil tempat pemain berkaca. Digambar menggantikan dunia selama layar cermin terbuka. */
export class Panggung {
  readonly scene = new THREE.Scene(); readonly camera = new THREE.PerspectiveCamera(24, 1, 0.1, 30);
  putar = 0; private yaw = 0.25; private kid: Kid; private fokus = 0; private mauFokus = 0; private pose = 0;
  /** `bingkai` = elemen tempat bayangan di cermin tampil. */
  constructor(aku: Aku, private bingkai: HTMLElement) {
    const s = this.scene; s.background = new THREE.Color(0xe9dcc0);
    const sun = new THREE.DirectionalLight(0xfff1dd, 1.75); sun.position.set(-2.4, 4.2, 4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = 0.02; sun.shadow.bias = -0.0004;
    Object.assign(sun.shadow.camera, { left: -2.4, right: 2.4, top: 2.4, bottom: -2.4, near: 0.5, far: 12 }); sun.shadow.camera.layers.enable(1);
    s.add(sun, new THREE.HemisphereLight(0xffffff, 0xe2c9b8, 1.45));
    const kotak = (w: number, h: number, d: number, warna: number, x: number, y: number, z: number) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color: warna })); m.position.set(x, y, z); m.receiveShadow = m.castShadow = true; s.add(m); return m; };
    // dinding dua warna khas rumah lama, lantai tegel
    for (const b of [kotak(9, 3, 0.1, 0xefe4c8, 0, 2.35, -1.5), kotak(9, 0.9, 0.12, 0x8fb39a, 0, 0.45, -1.5), kotak(9, 0.05, 0.16, 0x6f8f7c, 0, 0.92, -1.5)]) b.receiveShadow = b.castShadow = false;
    for (let x = -8; x <= 8; x++) for (let z = -3; z <= 4; z++) kotak(0.395, 0.04, 0.395, (x + z) % 2 ? 0xb9583f : 0xc96a4c, x * 0.4, -0.02, z * 0.4).castShadow = false;
    this.kid = new Kid(aku); s.add(this.kid.root);
  }
  pakai(a: Aku) { this.kid.pakai(a); }
  /** 0 = seluruh badan, 1 = wajah. */
  dekat(v: number) { this.mauFokus = v; }
  geser(d: number) { this.yaw += d; }
  /** Bergaya sebentar supaya baju dan ekspresinya terlihat bergerak. */
  gaya() { this.pose = 1.2; this.kid.mood = 'senang'; }
  update(dt: number) {
    this.yaw += this.putar * dt * 2.6; this.fokus += (this.mauFokus - this.fokus) * Math.min(1, dt * 6);
    if (this.pose > 0 && (this.pose -= dt) <= 0) this.kid.mood = null;
    this.kid.root.rotation.y = this.yaw; this.kid.update(dt, 'diam');
    // tokoh berada di tengah bingkai, bukan di tengah layar
    const r = this.bingkai.getBoundingClientRect(), c = this.camera, W = innerWidth, H = innerHeight, L = THREE.MathUtils.lerp;
    const tinggi = L(1.84, 0.78, this.fokus), lebar = L(1.15, 0.8, this.fokus), pandang = Math.max(tinggi, (lebar * r.height) / Math.max(1, r.width));
    const y = L(0.58, 1.02, this.fokus), jauh = (pandang * H) / Math.max(1, r.height) / (2 * Math.tan((c.fov * Math.PI) / 360));
    c.aspect = W / H; c.position.set(0, y, jauh); c.lookAt(0, y, 0);
    c.setViewOffset(W, H, W / 2 - (r.left + r.width / 2), H / 2 - (r.top + r.height / 2), W, H); c.updateProjectionMatrix();
  }
  tutup() {
    this.kid.lepas(); this.kid.root.removeFromParent();
    this.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } if ((o as THREE.DirectionalLight).isDirectionalLight) (o as THREE.DirectionalLight).dispose(); });
  }
}
