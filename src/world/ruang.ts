import * as THREE from 'three';
import { model } from '../core/assets';
import { KANVAS, kacaRuang, soft, softFrom } from '../core/materials';
import { pakaiCollider, type Collider } from './collision';
import { TEMPAT_DUDUK } from './benda';
import { GambarDinding } from './gambarDinding';
import { KamarMbah } from './kamarMbah';
import { dindingKamar } from './kamarMbahLetak';
import { RANJANG, UKURAN, rakitPuskesmas } from './puskesmas';
import { BUDI, PUSAT, TEMPAT, diTapak, keTapak, type NamaRuang, type P2 } from './layout';

/** Layer yang dilihat kamera selama di dalam ruangan, dan layer untuk bayangannya. Dunia luar ada di layer 0 dan 1 (render/bayangan.ts). */
export const LAYER_RUANG = 2, LAYER_BAYANGAN_RUANG = 3;
type Sisi = 'inti' | 'utara' | 'selatan' | 'barat' | 'timur' | 'sekat' | 'langit';
type Balok = [w: number, d: number, u: number, v: number, h: number, /** Tinggi dudukan bangku. */ atas?: number];
interface Denah {
  tapak: { x: number; z: number; rot: number };
  /** Batas ruang dalam koordinat bangunan: setengah lebar, dinding belakang, dinding depan, tinggi lantai dan langit-langit. */
  X: number; B: number; D: number; lantai: number; atas: number;
  /** Letak sekat di sumbu u. */
  sekat?: number;
  /** Tempat pemain muncul saat masuk dan saat keluar. */
  masuk: [number, number]; luar: [number, number];
  perabot: Balok[]; warnaLampu: number;
}
export const DENAH: Record<NamaRuang, Denah> = {
  rumah: {
    tapak: BUDI, X: 3.45, B: -3.05, D: 1.2, lantai: 0.3, atas: 3.1, sekat: -1.15, masuk: [0, 0.45], luar: [0, 1.95], warnaLampu: 0xffd9a0,
    perabot: [
      [0.12, 3.25, -1.15, -1.42, 2], // sekat
      [1, 2, -2.93, -2.05, 0.6], [0.56, 0.9, -3.17, 0.72, 2], [0.74, 0.44, -2.52, 0.97, 0.8], // kasur, lemari, meja belajar
      [1.07, 0.54, 0.1, -2.75, 1], [0.34, 0.34, -0.82, -2.75, 1.2], // TV, kipas
      [1.12, 0.7, 1.9, -2.65, 0.9], [0.3, 0.28, 1.65, -1.98, 0.5, 0.74], [0.3, 0.28, 2.2, -1.98, 0.5, 0.74], // meja makan dan bangku
      [0.54, 0.97, 3.18, -2.45, 0.9], [0.24, 0.3, 3.27, -1.72, 0.5], [0.4, 0.4, 3.22, -0.12, 0.9], [0.34, 0.88, 3.27, 0.68, 1.7], // dapur, jeriken, galon, rak piring
    ],
  },
  musala: {
    tapak: TEMPAT.musala, X: 3.7, B: -3.9, D: 1.9, lantai: 0.4, atas: 3.35, masuk: [0, 1.15], luar: [0, 2.6], warnaLampu: 0xfff0d2,
    perabot: [
      [0.95, 0.85, 1.35, -3.37, 1.2], [0.24, 0.24, -0.42, -3.55, 1.3], // mimbar, mikrofon
      [0.32, 0.82, -3.53, -1.85, 1.3], [0.36, 0.26, -2.75, -2.2, 0.4], [0.36, 0.26, -2.75, -1.5, 0.4], // rak Al-Qur'an, rehal
      [0.46, 0.4, 1.3, 1.6, 0.9], [2.56, 0.12, 2.4, -0.3, 1], // kotak amal, pembatas saf
    ],
  },
  puskesmas: {
    tapak: PUSAT.puskesmas, ...UKURAN, masuk: [0, 0.5], luar: [0, 2.35], warnaLampu: 0xf4f8ff,
    perabot: [[RANJANG.w, RANJANG.d, RANJANG.u, RANJANG.v, 0.8], [1.05, 0.36, 0.55, -2.62, 1.8], [0.64, 1.18, 2.78, -1.7, 0.9], [0.4, 0.46, 2.9, 0.55, 1.6], [1.5, 0.36, -1.9, 1.01, 0.45]],
  },
};
export const titikRuang = (n: NamaRuang, [u, v]: [number, number]): P2 => diTapak(DENAH[n].tapak, u, v);
/** Kasur Budi: tempat berdiri di sampingnya. */
export const KASUR = titikRuang('rumah', [-2.05, -1.75]);

function colliderRuang(n: NamaRuang): Collider[] {
  const { tapak, X, B, D, perabot } = DENAH[n], tebal = 1, m = (B + D) / 2, d = D - B;
  const dinding: Balok[] = [[2 * X + 2, tebal, 0, B - tebal / 2, 6], [2 * X + 2, tebal, 0, D + tebal / 2, 6], [tebal, d + 2, -X - tebal / 2, m, 6], [tebal, d + 2, X + tebal / 2, m, 6]];
  if (n === 'rumah') dinding.splice(0, 1, ...dindingKamar(X)); // dinding belakangnya berpintu ke kamar Mbah
  return [...dinding, ...perabot].map(([w, q, u, v, h, atas]) => ({ ...diTapak(tapak, u, v), hw: w / 2, hd: q / 2, rot: tapak.rot, h, y0: 0, atas }));
}

/** Papan tulisan kecil. */
function label(teks: string, w: number, h: number, bg: string, fg: string) {
  const c = document.createElement('canvas'), g = c.getContext('2d', KANVAS)!; c.height = 64; c.width = Math.round((64 * w) / h);
  g.fillStyle = bg; g.fillRect(0, 0, c.width, 64); g.fillStyle = fg; g.font = '800 44px "Baloo 2", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(teks, c.width / 2, 35, c.width - 16);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, color: 0xd8d8d8 }));
}

const TUDUNG = { u: 1.65, v: -2.65, r: 0.33, y: 1.0245, h: 0.25 };
interface Bagian { root: THREE.Group; sisi: Sisi; isi: boolean }
const LATAR = new THREE.Color(0x2a1c14), SIANG = new THREE.Color(0xfff4de), LANGIT_SIANG = new THREE.Color(0xfffaf0), LANTAI = new THREE.Color(0xc9ab84), LANGIT_MALAM = new THREE.Color(0xffd3a0), LANTAI_MALAM = new THREE.Color(0x8a6a4c);

/**
 * Bagian dalam bangunan. Letaknya sama dengan bangunan aslinya, tetapi digambar di layer sendiri:
 * selama di dalam, kamera hanya melihat layer ruangan, jadi dunia luar beserta matahari dan bayangannya tidak ikut dihitung.
 */
export class Ruang {
  aktif: NamaRuang | null = null; /** Perabot tidak disembunyikan walau kameranya dekat, untuk adegan di meja makan. */ utuh = false;
  /** Tudung saji di meja makan rumah Mbah, dengan titik nol di tengah alasnya. */ tudung: THREE.Mesh | null = null;
  /** Kamar di belakang ruang tengah rumah Mbah. */ kamarMbah: KamarMbah; /** Kalender dan poster di ruang tengah. */ readonly dinding: GambarDinding;
  readonly akar = new THREE.Group(); private hemi = new THREE.HemisphereLight(0xffffff, 0xc9ab84, 1.6); private lampu = new THREE.DirectionalLight(0xffffff, 1.5);
  private bagian: Record<NamaRuang, Bagian[]>; private collider: Record<NamaRuang, Collider[]>; private latar: THREE.Scene['background'] = null; private sandal: THREE.Object3D | undefined;

  constructor(private scene: THREE.Scene, private camera: THREE.Camera, pemain: THREE.Object3D) {
    this.collider = { rumah: colliderRuang('rumah'), musala: colliderRuang('musala'), puskesmas: colliderRuang('puskesmas') };
    for (const n of ['rumah', 'musala'] as const) for (const { atas, ...c } of this.collider[n]) if (atas !== undefined) TEMPAT_DUDUK.push({ x: c.x, z: c.z, rot: c.rot, hw: c.hw, hd: c.hd, atas, depan: c.hd, sandar: false, ruang: n });
    this.bagian = { rumah: this.susun('rumah', ['inti', 'utara', 'selatan', 'barat', 'timur', 'sekat', 'langit']), musala: this.susun('musala', ['inti', 'utara', 'selatan', 'barat', 'timur', 'langit']), puskesmas: this.susun('puskesmas', ['inti', 'utara', 'selatan', 'barat', 'timur', 'langit']) };
    this.kamarMbah = new KamarMbah(this.akar, this.bagian.rumah.find((b) => b.sisi === 'utara' && !b.isi)!.root); this.dinding = new GambarDinding(this.bagian.rumah.find((b) => b.sisi === 'utara' && !b.isi)!.root, this.bagian.rumah.find((b) => b.sisi === 'sekat')!.root, LAYER_RUANG); this.tudung = this.pisah('rumah', 'utara', TUDUNG); const l = this.lampu, k = l.shadow; l.castShadow = true; k.mapSize.set(1024, 1024); k.bias = -0.0008; k.normalBias = 0.03; k.radius = 3;
    Object.assign(k.camera, { left: -5.5, right: 5.5, top: 5.5, bottom: -5.5, near: 0.5, far: 20 }); k.camera.layers.set(LAYER_BAYANGAN_RUANG);
    for (const o of [this.akar, this.hemi, l, l.target]) o.layers.set(LAYER_RUANG);
    this.akar.add(this.hemi, l, l.target); this.akar.visible = false; scene.add(this.akar);
    this.sandal = pemain.getObjectByName('sandal');
    pemain.traverse((o) => { o.layers.enable(LAYER_RUANG); o.layers.enable(LAYER_BAYANGAN_RUANG); });
  }

  private susun(n: NamaRuang, sisi: Sisi[]): Bagian[] {
    const { tapak, D } = DENAH[n], out: Bagian[] = [];
    const tambah = (s: Sisi, isi: boolean) => {
      const g = new THREE.Group(), rakitan = n === 'puskesmas' && s !== 'sekat' ? rakitPuskesmas(s, isi) : null; if (n === 'puskesmas' && !rakitan) return;
      g.add(rakitan ? new THREE.Mesh(rakitan, soft({ vertexColors: true })) : model('kampung_dalam', `dalam_${n}_${s}${isi ? '_isi' : ''}`)); g.position.set(tapak.x, 0, tapak.z); g.rotation.y = tapak.rot;
      if (n === 'musala' && s === 'utara' && !isi) { const p = label('JADWAL SALAT', 0.62, 0.11, '#2f6b45', '#f3e7c6'); p.position.set(-1.3, 0.4 + 2.27, DENAH.musala.B + 0.046); g.add(p); }
      if (n === 'musala' && s === 'selatan' && isi) { const p = label('KOTAK AMAL', 0.36, 0.09, '#2f6b45', '#f3e7c6'); p.position.set(1.3, 0.4 + 0.77, D - 0.3 - 0.173); p.rotation.y = Math.PI; g.add(p); }
      g.traverse((o) => {
        o.layers.set(LAYER_RUANG); const m = o as THREE.Mesh; if (!m.isMesh || (m.material as THREE.Material).type === 'MeshBasicMaterial') return;
        const mat = rakitan ? (m.material as THREE.Material) : (m.material = softFrom(m.material as THREE.MeshStandardMaterial, !!m.geometry.attributes.color)); m.receiveShadow = true;
        // dinding dan langit-langit tidak membuat bayangan, karena cahayanya datang dari luar ruangan
        if ((isi || s === 'inti') && !mat.transparent) { m.castShadow = true; m.layers.enable(LAYER_BAYANGAN_RUANG); }
      });
      this.akar.add(g); out.push({ root: g, sisi: s, isi });
    };
    for (const s of sisi) { tambah(s, false); if (s !== 'inti' && s !== 'sekat' && s !== 'langit') tambah(s, true); }
    return out;
  }

  /** Pisahkan benda yang menyatu dengan perabot: segitiga di dalam tabung `t` menjadi mesh sendiri. */
  private pisah(n: NamaRuang, sisi: Sisi, t: typeof TUDUNG): THREE.Mesh | null {
    const g = this.bagian[n].find((b) => b.sisi === sisi && b.isi)?.root; if (!g) return null; g.updateMatrixWorld(true); const balik = g.matrixWorld.clone().invert(), daftar: THREE.Mesh[] = []; g.traverse((o) => { if ((o as THREE.Mesh).isMesh) daftar.push(o as THREE.Mesh); });
    for (const m of daftar) {
      const a = m.geometry.attributes, M = balik.clone().multiply(m.matrixWorld), v = new THREE.Vector3(), i = m.geometry.index?.array ?? Array.from({ length: a.position.count }, (_, q) => q), diam: number[] = [], ikut: number[] = [];
      const dalam = (q: number) => { v.fromBufferAttribute(a.position, q).applyMatrix4(M); return v.y > t.y && v.y < t.y + t.h && Math.hypot(v.x - t.u, v.z - t.v) < t.r; };
      for (let q = 0; q < i.length; q += 3) (dalam(i[q]) && dalam(i[q + 1]) && dalam(i[q + 2]) ? ikut : diam).push(i[q], i[q + 1], i[q + 2]); if (!ikut.length) continue;
      const sisa = new THREE.BufferGeometry(), baru = new THREE.BufferGeometry(); for (const k of Object.keys(a)) { sisa.setAttribute(k, a[k]); const w = a[k], isi = new Float32Array(ikut.length * w.itemSize); ikut.forEach((q, j) => { for (let c = 0; c < w.itemSize; c++) isi[j * w.itemSize + c] = w.getComponent(q, c); }); baru.setAttribute(k, new THREE.BufferAttribute(isi, w.itemSize)); }
      sisa.setIndex(diam); m.geometry = sisa; baru.applyMatrix4(M).translate(-t.u, -t.y, -t.v); const o = new THREE.Mesh(baru, m.material); o.position.set(t.u, t.y, t.v).applyMatrix4(g.matrixWorld); o.rotation.y = DENAH[n].tapak.rot; o.castShadow = o.receiveShadow = true; o.layers.set(LAYER_RUANG); o.layers.enable(LAYER_BAYANGAN_RUANG); this.akar.add(o); return o;
    }
    return null;
  }

  masuk(n: NamaRuang) {
    if (!this.aktif) this.latar = this.scene.background;
    this.aktif = n; pakaiCollider(this.collider[n]); this.camera.layers.set(LAYER_RUANG); this.scene.background = LATAR; this.akar.visible = true; if (this.sandal) this.sandal.visible = false; // sandal dilepas di depan pintu
    for (const k of Object.keys(this.bagian) as NamaRuang[]) { for (const b of this.bagian[k]) b.root.visible = k === n; } this.kamarMbah.akar.visible = n === 'rumah';
    // cahaya masuk miring dari jendela depan
    const { tapak, B, D } = DENAH[n], m = (B + D) / 2, a = diTapak(tapak, 2.6, m + 4.2), t = diTapak(tapak, 0, m);
    this.lampu.position.set(a.x, 8, a.z); this.lampu.target.position.set(t.x, 0, t.z);
  }
  keluar() {
    if (!this.aktif) return;
    this.aktif = null; pakaiCollider(null); this.camera.layers.set(0); this.scene.background = this.latar; this.akar.visible = false; if (this.sandal) this.sandal.visible = true;
  }

  private kini: [number, THREE.Color, boolean] = [0, new THREE.Color(0xffffff), true];
  /** Sisi dan cahayanya disesuaikan lagi dengan letak kamera sekarang, untuk potret dari luar pintu (game/lewatPintu.ts). */
  segarkan(pemain: THREE.Vector3) { this.update(this.kini[0], this.kini[1], pemain, this.kini[2]); }
  /** Dinding yang berpintu depan. */
  dindingDepan(n: NamaRuang) { return this.bagian[n].find((b) => b.sisi === 'selatan' && !b.isi)?.root; }
  /** `malam` 0 sampai 1, `langit` = warna langit di dekat cakrawala. Panggil setelah kamera bergerak. */
  update(malam: number, langit: THREE.Color, pemain: THREE.Vector3, bayangan: boolean) {
    this.kini[0] = malam; this.kini[1].copy(langit); this.kini[2] = bayangan; const n = this.aktif; if (!n) return;
    const q = DENAH[n], k = keTapak(q.tapak, this.camera.position.x, this.camera.position.z), p = keTapak(q.tapak, pemain.x, pemain.z), y = this.camera.position.y;
    this.lampu.castShadow = bayangan;
    this.lampu.color.copy(SIANG).lerp(new THREE.Color(q.warnaLampu), malam); this.lampu.intensity = 1.55 - malam * 0.35;
    this.hemi.color.copy(LANGIT_SIANG).lerp(LANGIT_MALAM, malam); this.hemi.groundColor.copy(LANTAI).lerp(LANTAI_MALAM, malam); this.hemi.intensity = 1.6 - malam * 0.45;
    kacaRuang.color.copy(langit).lerp(new THREE.Color(0xffffff), 0.35 * (1 - malam));
    /** Seberapa jauh kamera di dalam sisi itu; negatif berarti di baliknya. */
    const jarak: Record<Sisi, number> = { inti: 9, utara: n === 'rumah' && p.v < q.B ? -1 : k.v - q.B, selatan: q.D - k.v, barat: k.u + q.X, timur: q.X - k.u, langit: q.atas - y, sekat: q.sekat === undefined ? 9 : (k.u - q.sekat) * Math.sign(p.u - q.sekat || 1) };
    if (n === 'rumah') this.kamarMbah.tampil(k, p, y);
    // perabot menonjol dari dindingnya, jadi disembunyikan sebelum kamera masuk ke dalamnya
    for (const b of this.bagian[n]) b.root.visible = jarak[b.sisi] > (b.isi && !this.utuh ? 0.65 : this.utuh ? 0.02 : 0.15);
  }
}
