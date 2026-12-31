import * as THREE from 'three';
import { Kid } from '../actors/kid';
import { Villager } from '../actors/villager';
import { WARGA, type WargaName } from '../actors/warga';
import { BAWAAN_AKU } from '../game/aku';
import { BENTUK_UJI, POSE_UJI, tanganUji, type Badan } from './lembarUji';

const SUDUT = [[0, 'depan'], [90, 'samping'], [180, 'belakang']] as const, PETAK = 200;
/** Lembar uji badan: ?pratinjau=lembar. Per tokoh: enam bentuk tangan dari dekat di atas, lalu 12 pose dari depan, samping, dan belakang. &tokoh=farel,rok,eko untuk memilih (nama di warga.ts; rok = Farel memakai rok), &petak=320 untuk gambar lebih besar. */
export function lembar(renderer: THREE.WebGLRenderer, q: URLSearchParams) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0xf4ece6);
  const sun = new THREE.DirectionalLight(0xfff1dd, 1.75); sun.position.set(-3, 6, 5); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.normalBias = 0.02; sun.shadow.bias = -0.0004; Object.assign(sun.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2 });
  scene.add(sun, new THREE.HemisphereLight(0xffffff, 0xe2c9b8, 1.45));
  const n = Number(q.get('petak') ?? PETAK), cam = new THREE.OrthographicCamera(), putar = new THREE.Group(), titik = new THREE.Vector3(); scene.add(putar); renderer.setPixelRatio(1); renderer.setSize(n, n, false); renderer.domElement.style.display = 'none';
  const halaman = document.createElement('div'); halaman.style.cssText = 'position:fixed;inset:0;overflow:auto;background:#f4ece6;color:#3a2a22;font:13px sans-serif;z-index:99;padding:12px'; document.body.append(halaman);
  const buat = (nama: string): Badan => (nama === 'farel' ? new Kid() : nama === 'rok' ? new Kid({ ...BAWAAN_AKU.perempuan }) : new Villager(WARGA[nama as WargaName]));
  /** Satu petak: kamera menghadap `c` selebar `w` meter. */
  const gambar = (k: CanvasRenderingContext2D, x: number, y: number, sudut: number, c: THREE.Vector3, w: number) => {
    putar.rotation.y = (sudut * Math.PI) / 180; const p = c.clone().applyAxisAngle(THREE.Object3D.DEFAULT_UP, putar.rotation.y); Object.assign(cam, { left: -w / 2, right: w / 2, top: w / 2, bottom: -w / 2, near: 0, far: 20 }); cam.updateProjectionMatrix(); cam.position.set(p.x, p.y, p.z + 10); renderer.render(scene, cam); k.drawImage(renderer.domElement, x, y);
  };
  const satu = (nama: string) => {
    const judul = document.createElement('h3'), kanvas = document.createElement('canvas'), k = kanvas.getContext('2d')!, pose = Object.entries(POSE_UJI); judul.textContent = nama; kanvas.width = pose.length * n; kanvas.height = 5 * n + 40; halaman.append(judul, kanvas); k.font = '13px sans-serif'; k.fillStyle = '#3a2a22';
    const pasang = (f: (b: Badan) => THREE.Object3D | void, lihat: (b: Badan) => void) => { const b = buat(nama); Object.assign(b, { t: 0.5 }); const o = f(b) ?? b.root; putar.add(o); putar.rotation.y = 0; o.updateMatrixWorld(true); lihat(b); putar.remove(o); if (b instanceof Villager) b.buang(); };
    BENTUK_UJI.forEach((bentuk, i) => pasang(tanganUji(bentuk), (b) => { b.telapakTangan('L', titik); const c = titik.clone(), w = 0.3 * b.root.scale.x; k.fillText(bentuk, i * 2 * n + 4, 14); [0, 300, 60, 180].forEach((s, m) => gambar(k, (i * 2 + (m % 2)) * n, 20 + (m >> 1) * n, s, c, w)); }));
    pose.forEach(([p, f], i) => pasang(f, () => { const w = nama === 'farel' || nama === 'rok' || !(WARGA[nama as WargaName] as { adult?: boolean }).adult ? 1.5 : 1.95; k.fillText(p, i * n + 4, 2 * n + 34); SUDUT.forEach(([s], m) => gambar(k, i * n, (2 + m) * n + 40, s, titik.set(0, w * 0.46, 0), w)); }));
  };
  const daftar = (q.get('tokoh')?.split(',') ?? ['farel', 'rok', ...Object.keys(WARGA)]).filter((t) => t === 'farel' || t === 'rok' || t in WARGA);
  const lanjut = () => { const t = daftar.shift(); if (!t) return; satu(t); requestAnimationFrame(lanjut); }; lanjut(); // satu tokoh per frame supaya halamannya tetap bisa digulir
}
