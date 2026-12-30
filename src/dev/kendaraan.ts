import * as THREE from 'three';
import { Kid } from '../actors/kid';
import { Villager } from '../actors/villager';
import { WARGA } from '../actors/warga';
import { kendaraanParkir, makeVehicle, motorParkir, type Jalan, type Kendaraan } from '../actors/vehicles';

/** Lembar kendaraan: ?pratinjau=kendaraan&jenis=motor,angkot,keluarga,sedan&sudut=35&naik=12&jauh=9&parkir (atau &santai). `window.lihat({ sudut, naik, jauh, x, y, z })` memindah kamera, `window.gerak(detik, v0, v1, { putar })` menjalankannya. */
export function kendaraan(renderer: THREE.WebGLRenderer, q: URLSearchParams) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0xcfe3ea);
  const sun = new THREE.DirectionalLight(0xfff1dd, 1.75); sun.position.set(-5, 9, 7); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = 0.02; sun.shadow.bias = -0.0004;
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9 }); scene.add(sun, new THREE.HemisphereLight(0xffffff, 0xe2c9b8, 1.45));
  const lantai = new THREE.Mesh(new THREE.PlaneGeometry(80, 80).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x9a978f })); lantai.receiveShadow = true; scene.add(lantai);
  const warna: Record<string, number> = { motor: 0xd8322c, angkot: 0x2f9e6b, keluarga: 0xe4e2da, sedan: 0xa52f2a }, jenis = (q.get('jenis') ?? 'motor,angkot,keluarga,sedan').split(',') as ('motor' | 'angkot' | 'keluarga' | 'sedan')[];
  const jalan: Kendaraan[] = [];
  jenis.forEach((k, i) => {
    let g: THREE.Object3D;
    if (q.has('santai')) { // orang duduk di motor terparkir: mengangkang dan menyamping
      const m = motorParkir(0x2b7a5c), v = new Villager(WARGA.yanto); if (i % 2) { m.menyamping.add(v.root); v.santai(0.5); } else { m.g.add(v.root); v.dudukan = m.santai; v.update(0.5, 'duduk'); } m.g.position.x = (i - (jenis.length - 1) / 2) * 2.6; scene.add(m.g); return;
    }
    if (q.has('parkir')) { const p = kendaraanParkir(k, warna[k]); g = new THREE.Mesh(p.geo, p.mat); g.castShadow = g.receiveShadow = true; }
    else { const v = makeVehicle(k, warna[k], Number(q.get('ke') ?? 1)); g = v.g; jalan.push(v); }
    g.position.x = (i - (jenis.length - 1) / 2) * 2.6; scene.add(g);
  });
  const farel = new Kid(); farel.update(0.02, 'diam', 0); farel.root.position.set((jenis.length / 2) * 2.6 - 0.2, 0, 1.2); scene.add(farel.root);
  const cam = new THREE.PerspectiveCamera(35, 1, 0.1, 200), s = { sudut: Number(q.get('sudut') ?? 35), naik: Number(q.get('naik') ?? 12), jauh: Number(q.get('jauh') ?? 9), x: Number(q.get('x') ?? 0), y: Number(q.get('y') ?? 0.8), z: Number(q.get('z') ?? 0) };
  const gambar = () => {
    renderer.setSize(innerWidth, innerHeight, false); const a = (s.sudut * Math.PI) / 180, n = (s.naik * Math.PI) / 180;
    cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); cam.position.set(s.x + Math.sin(a) * Math.cos(n) * s.jauh, s.y + Math.sin(n) * s.jauh, s.z + Math.cos(a) * Math.cos(n) * s.jauh); cam.lookAt(s.x, s.y, s.z); renderer.render(scene, cam);
  };
  /** Jalankan `detik` dengan laju v0 ke v1 (m/detik), lalu gambar. */
  const gerak = (detik: number, v0: number, v1: number, o: Jalan = {}) => { const n = Math.round(detik * 60); for (let i = 1; i <= n; i++) for (const k of jalan) k.maju(1 / 60, v0 + ((v1 - v0) * i) / n, o); gambar(); };
  Object.assign(window, { gerak, lihat: (o: Partial<typeof s>) => { Object.assign(s, o); gambar(); return renderer.info.render; } }); addEventListener('resize', gambar); gambar();
}
