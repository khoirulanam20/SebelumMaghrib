import * as THREE from 'three';
import type { Rig } from '../actors/rig';
import type { Tunggangan } from '../actors/tunggangan';
import { MOTOR } from '../actors/bentukKendaraan';
import { HOUSES, paddyCell, permukaan, walkHeight, type Permukaan } from '../world/layout';
import { BASAH, tanpaPantul } from './air';
import { hemat } from './kualitas';

/**
 * Bekas yang ditinggalkan Farel dan kendaraan di tanah: jejak kaki, bekas ban, debu, dan cipratan.
 * Tiap jenis satu kali gambar dan tidak digambar sama sekali selagi kosong. Semua angkanya di larik tetap, jadi tidak ada yang dibuat baru tiap frame.
 * Tidak ikut disimpan: hilang sendiri, dan habis saat game dimuat ulang.
 */
const TAPAK = 80, PITA = 200, KEPUL = 32, PUDAR_TAPAK = 10, PUDAR_PITA = 24, JARAK_BAN = 0.3, NAIK = 0.012;
/** Banyaknya di tiap tingkat grafis. Irit: tidak ada sama sekali. */
const BATAS = { irit: [0, 0, 0], rendah: [40, 100, 16], sedang: [TAPAK, PITA, KEPUL], tinggi: [TAPAK, PITA, KEPUL] } as const;
/** Warna bekas di tanah (cokelat gelap, bukan hitam), debu tanah kering, air, dan air berlumpur. */
const BEKAS = [0.13, 0.085, 0.05] as const, BEKAS_BASAH = [0.07, 0.06, 0.055] as const, DEBU = [1, 0.9, 0.72] as const, AIR = [0.78, 0.86, 0.92] as const, KERUH = [0.68, 0.68, 0.58] as const;

interface Pelaku { pos: THREE.Vector3; riding: boolean; char: Rig; bike: Tunggangan }

/** Telapak sandal: tumit bulat, lengkung yang menyempit di sisi dalam, dan bagian depan yang lebar. Sisi dalam kaki kiri ada di u kecil. */
function petaTelapak() {
  const W = 32, H = 64, d = new Uint8Array(W * H * 4), halus = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const u = ((i + 0.5) / W) * 2 - 1, v = ((j + 0.5) / H) * 2 - 1, k = (j * W + i) * 4;
    const tumit = Math.hypot(u / 0.56, (v + 0.58) / 0.38), depan = Math.hypot((u - 0.04) / 0.8, (v - 0.4) / 0.56), tengah = Math.max(Math.abs(u - 0.08) / 0.62, Math.abs(v + 0.1) / 0.55);
    const a = Math.max(1 - halus(0.72, 1, tumit), 1 - halus(0.74, 1, depan), 1 - halus(0.7, 1, tengah)), bintik = 0.82 + 0.18 * Math.abs(Math.sin(i * 12.9898 + j * 78.233) * 43758.5453 % 1);
    d[k] = d[k + 1] = d[k + 2] = 255; d[k + 3] = 255 * a * bintik;
  }
  const t = new THREE.DataTexture(d, W, H); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
/** Bulatan putih yang memudar ke tepi: gumpalan debu, butir air, dan penampang bekas ban. */
function petaBulat() {
  const N = 32, d = new Uint8Array(N * N * 4);
  for (let i = 0; i < N * N; i++) { const a = Math.max(0, 1 - Math.hypot((i % N) - 15.5, Math.floor(i / N) - 15.5) / 15.5); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = 255; d[i * 4 + 3] = 255 * a * a * (3 - 2 * a); }
  const t = new THREE.DataTexture(d, N, N); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
/** Genangan di aspal basah: rumus yang sama dengan yang digambar world/aspal.ts. */
const genang = (x: number, z: number) => Math.sin(x * 0.62 + 1.9 * Math.sin(z * 0.47)) * Math.sin(z * 0.83 + 1.6 * Math.sin(x * 0.39 + 1)) + 0.42 * Math.sin(x * 2.3 + z * 1.1) * Math.sin(z * 2.9 - x * 0.7) > 0.56;
/** Di bawah atap rumah dan terasnya tidak kehujanan. Batasnya sama dengan world/hujan.ts. */
function beratap(x: number, z: number) {
  for (const h of HOUSES) { const dx = x - h.x, dz = z - h.z; if (Math.abs(dx) + Math.abs(dz) > 30) continue; const c = Math.cos(h.rot), s = Math.sin(h.rot); if (Math.abs(dx * c - dz * s) < h.w / 2 + 0.45 && Math.abs(dx * s + dz * c) < h.d / 2 + 0.55) return true; }
  return false;
}
/** Seberapa jelas bekas di permukaan ini (0 = tidak berbekas) dan berapa detik bertahan. Jalan keras hanya berbekas selagi basah. */
const HASIL = { kuat: 0, lama: 0, basah: 0 };
function bekasDi(di: Permukaan, x: number, z: number, ban: boolean) {
  const o = HASIL, b = (o.basah = BASAH.value > 0.04 && !beratap(x, z) ? BASAH.value : 0); o.kuat = 0; o.lama = 0;
  if (di === 'lumpur') { o.kuat = 0.45; o.lama = 60; } // dasar sawah, terlihat samar dari balik airnya
  else if (di === 'tanah' && !paddyCell(x, z)) { o.kuat = 0.34 + 0.26 * b; o.lama = 45 + 25 * b; } // pematang sawah berumput, jadi tidak berbekas
  else if ((di === 'aspal' || di === 'paving') && b > 0.3 && !(di === 'aspal' && genang(x, z))) { o.kuat = 0.3 * b; o.lama = 9; }
  if (ban) o.kuat *= 0.8; return o;
}

/**
 * Satu lembar berisi `n` segi empat yang titik-titiknya diisi belakangan. Yang menempel di tanah memakai bahan yang sama dengan bayangan sentuh, jadi tidak ada program baru di kartu grafis.
 * `timbul` = kepulan di udara: ikut cahaya dan bayangan seperti tanahnya, jadi redup sendiri di tempat teduh dan saat malam.
 */
function lembar(n: number, map: THREE.Texture, timbul: boolean) {
  const g = new THREE.BufferGeometry(), uv = new Float32Array(n * 8), idx = new Uint16Array(n * 6), atas = new Float32Array(n * 12); for (let i = 1; i < atas.length; i += 3) atas[i] = 1; g.setAttribute('normal', new THREE.BufferAttribute(atas, 3));
  for (let i = 0; i < n; i++) { uv.set([0, 0, 1, 0, 1, 1, 0, 1], i * 8); idx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6); }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 12), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 16), 4).setUsage(THREE.DynamicDrawUsage)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  const m = new THREE.Mesh(g, timbul ? new THREE.MeshLambertMaterial({ map, vertexColors: true, transparent: true, depthWrite: false }) : new THREE.MeshBasicMaterial({ map, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.receiveShadow = timbul;
  m.frustumCulled = false; m.visible = false; m.matrixAutoUpdate = false; tanpaPantul.push(m); return m;
}
type Lembar = ReturnType<typeof lembar>;
const titik = (m: Lembar, i: number, x: number, y: number, z: number) => { const p = m.geometry.attributes.position.array as Float32Array; p[i * 3] = x; p[i * 3 + 1] = y; p[i * 3 + 2] = z; };
const warna = (m: Lembar, i: number, c: readonly number[], a: number, k = 1) => { const w = m.geometry.attributes.color.array as Float32Array; w[i * 4] = c[0] * k; w[i * 4 + 1] = c[1] * k; w[i * 4 + 2] = c[2] * k; w[i * 4 + 3] = a; };
const alfa = (m: Lembar, kotak: number, a: number) => { const w = m.geometry.attributes.color.array as Float32Array; for (let i = 0; i < 4; i++) w[(kotak * 4 + i) * 4 + 3] = a; };

/** Motor yang sedang menempuh perjalanan (ojek hari pertama). Selama masih ada di dunia, motor inilah yang diikuti, bukan motor yang mangkal. */
export const motorLewat: { g: THREE.Object3D | null } = { g: null };
/** Satu roda yang diikuti: titik terakhirnya di tanah dan kedua tepi bekasnya di sana. */
interface Roda { ada: boolean; sambung: boolean; x: number; z: number; y: number; lx: number; lz: number; rx: number; rz: number; hitung: number; waktu: number }
const roda = (): Roda => ({ ada: false, sambung: false, x: 0, z: 0, y: 0, lx: 0, lz: 0, rx: 0, rz: 0, hitung: 0, waktu: 0 });

export class Jejak {
  private tapak: Lembar; private pita: Lembar; private kepul: Lembar; private t = 0; private segar = 0; private tingkat = hemat.tingkat; /** Beberapa gambar pertama kepulannya ikut digambar walau kosong, supaya programnya sudah siap sebelum debu pertama. */ private hangat = 20;
  /** Tiap jejak: saat dibuat, lamanya, dan kuatnya. `kepala` = yang berikutnya ditimpa, jadi juga yang paling lama. */
  private dTapak = new Float32Array(TAPAK * 3); private kTapak = 0; private nTapak = 0;
  private dPita = new Float32Array(PITA * 3); private kPita = 0; private nPita = 0;
  /** Tiap kepulan: letak (3), laju (3), umur, lama, ukuran awal dan akhir, warna (3), kuat, berat, lantai. */
  private dKepul = new Float32Array(KEPUL * 16); private kKepul = 0; private nKepul = 0;
  private kaki = { L: { angkat: false, x: 0, z: 0 }, R: { angkat: false, x: 0, z: 0 } }; private lalu = new THREE.Vector3(); private laju = 0;
  private roda = [roda(), roda(), roda(), roda()]; private lajuBan = [0, 0];
  /** `motor` = motor ojek Mas Yanto, yang juga lewat di jalan tanah. */
  constructor(scene: THREE.Scene, private motor: THREE.Object3D | null) {
    const bulat = petaBulat(); this.tapak = lembar(TAPAK, petaTelapak(), false); this.pita = lembar(PITA, bulat, false); this.kepul = lembar(KEPUL, bulat, true);
    const u = this.pita.geometry.attributes.uv.array as Float32Array; for (let i = 0; i < PITA; i++) u.set([0, 0.5, 1, 0.5, 1, 0.5, 0, 0.5], i * 8); // penampangnya saja: sepanjang bekasnya rata
    this.tapak.renderOrder = -0.4; this.pita.renderOrder = -0.45; this.kepul.renderOrder = 4; for (const m of [this.tapak, this.pita, this.kepul]) { m.name = 'jejak'; scene.add(m); }
  }
  private kosongkan() {
    for (const m of [this.tapak, this.pita, this.kepul]) { (m.geometry.attributes.position.array as Float32Array).fill(0); (m.geometry.attributes.color.array as Float32Array).fill(0); m.geometry.attributes.position.needsUpdate = m.geometry.attributes.color.needsUpdate = true; m.visible = false; }
    this.dTapak.fill(0); this.dPita.fill(0); this.dKepul.fill(0); this.kTapak = this.kPita = this.kKepul = this.nTapak = this.nPita = this.nKepul = 0; for (const r of this.roda) r.ada = r.sambung = false;
  }
  /** `dalam` = Farel sedang di dalam ruangan. Dipanggil sesudah bayangan kaki, jadi letak tulang kakinya sudah dihitung. */
  update(dt: number, p: Pelaku, kamera: THREE.Camera, dalam: boolean) {
    if (hemat.tingkat !== this.tingkat) { this.tingkat = hemat.tingkat; this.kosongkan(); this.hangat = 20; } const [nT, nP, nK] = BATAS[this.tingkat]; if (!nT) return;
    this.t += dt; const pindah = this.lalu.distanceTo(p.pos); this.laju = dt > 0 && pindah < 2 ? pindah / dt : 0; this.lalu.copy(p.pos);
    const c = p.char, r = c.root;
    if (!dalam && r.visible && r.parent?.type === 'Scene' && pindah < 2) for (const n of ['L', 'R'] as const) {
      const b = c.tulangKaki(n), k = this.kaki[n]; if (!b) continue; const e = b.matrixWorld.elements, yaw = r.rotation.y, x = e[12] + Math.sin(yaw) * 0.045, z = e[14] + Math.cos(yaw) * 0.045, h = walkHeight(x, z), naik = e[13] - h - c.mata;
      if (naik > 0.045) k.angkat = true; else if (naik < 0.016 && k.angkat) { k.angkat = false; if ((x - k.x) ** 2 + (z - k.z) ** 2 > 0.0144) { k.x = x; k.z = z; this.injak(n, x, z, h, yaw + (n === 'L' ? 0.1 : -0.1), nT, nK); } }
    } else this.kaki.L.angkat = this.kaki.R.angkat = false;
    // roda: sepeda yang sedang dipakai Farel, lalu motor ojek
    const s = p.bike, f = s.fisik; this.ban(0, dt, p.riding && s.root.visible ? s.root : null, f.depan, f.belakang, s.jenis === 'motor' ? 0.06 : 0.036, s.jenis === 'motor', p.pos, nP, nK);
    const m = motorLewat.g?.parent ? motorLewat.g : this.motor; this.ban(1, dt, m && m !== s.root && m.visible ? m : null, MOTOR.depan, MOTOR.belakang, 0.06, true, p.pos, nP, nK);
    if (this.nKepul) this.gerakKepul(dt, kamera);
    // yang paling lama memudar sedikit demi sedikit, beberapa kali sedetik saja
    if ((this.segar -= dt) <= 0) { this.segar = 0.25; if (this.nTapak) this.nTapak = this.pudarkan(this.tapak, this.dTapak, this.kTapak, nT, PUDAR_TAPAK); if (this.nPita) this.nPita = this.pudarkan(this.pita, this.dPita, this.kPita, nP, PUDAR_PITA); }
    this.tapak.visible = this.nTapak > 0; this.pita.visible = this.nPita > 0; this.kepul.visible = this.nKepul > 0 || (this.hangat > 0 && this.hangat-- > 0);
  }
  /** Kuatnya tiap bekas sekarang: memudar di akhir umurnya, dan lebih cepat kalau gilirannya ditimpa sudah dekat. Mengembalikan banyaknya yang masih terlihat. */
  private pudarkan(m: Lembar, d: Float32Array, kepala: number, n: number, jendela: number) {
    let ada = 0; for (let i = 0; i < n; i++) { const lama = d[i * 3 + 1]; if (!lama) continue; const umur = this.t - d[i * 3], sisa = (lama - umur) / (lama * 0.4), giliran = ((i - kepala + n) % n + 1) / jendela, a = umur >= lama ? 0 : d[i * 3 + 2] * Math.min(1, sisa, giliran); if (a <= 0) d[i * 3 + 1] = 0; else ada++; alfa(m, i, a); }
    m.geometry.attributes.color.needsUpdate = true; return ada;
  }
  /** Sebuah telapak mendarat di (x, z). */
  private injak(n: 'L' | 'R', x: number, z: number, h: number, yaw: number, nT: number, nK: number) {
    const di = permukaan(x, z), o = bekasDi(di, x, z, false), lari = this.laju > 3.1, s = Math.sin(yaw), c = Math.cos(yaw);
    if (di === 'air' || (di === 'aspal' && o.basah > 0.3 && genang(x, z))) { this.cipratan(x, h + 0.02, z, AIR, lari ? 6 : 4, lari ? 1.25 : 0.9, nK); return; }
    if (di === 'lumpur') this.cipratan(x, h + 0.02, z, KERUH, lari ? 4 : 2, lari ? 0.95 : 0.6, nK);
    else if (di === 'tanah' && o.kuat > 0 && o.basah < 0.12 && (lari || (this.laju > 0.7 && nK === KEPUL))) for (let i = lari ? 2 : 1; i--;) this.debu(x - s * 0.06, h + 0.04, z - c * 0.06, -s * 0.35, -c * 0.35, lari ? 0.1 : 0.06, lari ? 0.42 : 0.22, lari ? 0.5 : 0.24, lari ? 1.05 : 0.8, nK);
    if (!o.kuat) return;
    const i = this.kTapak, m = this.tapak, hw = 0.05, hl = 0.108, u = m.geometry.attributes.uv.array as Float32Array, kiri = n === 'L', warnaNya = o.basah > 0.3 && di !== 'tanah' ? BEKAS_BASAH : BEKAS; this.kTapak = (i + 1) % nT;
    // sudut: tumit kiri, tumit kanan, ujung kanan, ujung kiri; sisi dalam telapaknya yang melengkung
    for (let q = 0; q < 4; q++) { const a = (q === 0 || q === 3 ? hw : -hw), b = q < 2 ? -hl : hl, px = x + c * a + s * b, pz = z - s * a + c * b, ph = walkHeight(px, pz); titik(m, i * 4 + q, px, (Math.abs(ph - h) < 0.06 ? ph : h) + NAIK, pz); warna(m, i * 4 + q, warnaNya, o.kuat); u[(i * 4 + q) * 2] = (q === 0 || q === 3) === kiri ? 1 : 0; }
    this.dTapak[i * 3] = this.t; this.dTapak[i * 3 + 1] = o.lama; this.dTapak[i * 3 + 2] = o.kuat; this.nTapak++; m.geometry.attributes.position.needsUpdate = m.geometry.attributes.uv.needsUpdate = true;
    for (let q = 0; q < PUDAR_TAPAK; q++) { const j = (this.kTapak + q) % nT; if (this.dTapak[j * 3 + 1]) alfa(m, j, Math.min(this.dTapak[j * 3 + 2] * (q + 1) / PUDAR_TAPAK, (m.geometry.attributes.color.array as Float32Array)[j * 16 + 3])); } m.geometry.attributes.color.needsUpdate = true;
  }
  /** Ikuti kedua roda satu kendaraan. `ke` = 0 sepeda Farel, 1 motor ojek. */
  private ban(ke: number, dt: number, g: THREE.Object3D | null, depan: number, belakang: number, lebar: number, motor: boolean, dekat: THREE.Vector3, nP: number, nK: number) {
    const a = this.roda[ke * 2], b = this.roda[ke * 2 + 1];
    if (!g || g.parent?.type !== 'Scene' || Math.abs(g.rotation.z) > 0.5 || Math.abs(g.rotation.x) > 0.5 || (g.position.x - dekat.x) ** 2 + (g.position.z - dekat.z) ** 2 > 2500) { a.ada = b.ada = false; this.lajuBan[ke] = 0; return; }
    const s = Math.sin(g.rotation.y), c = Math.cos(g.rotation.y), x = g.position.x, z = g.position.z;
    // laju dan remnya dibaca dari roda belakang
    const lama = this.lajuBan[ke], maju = b.ada ? Math.hypot(x + s * belakang - b.x, z + c * belakang - b.z) : 0; let rem = false;
    b.waktu += dt; if (maju >= JARAK_BAN) { const w = Math.max(b.waktu, 1e-3), v = maju / w; rem = lama > 1.2 && (lama - v) / w > 2.4; this.lajuBan[ke] = v; b.waktu = 0; } else if (b.waktu > 0.5) this.lajuBan[ke] = 0;
    this.gelinding(a, x + s * depan, z + c * depan, g.position.y, lebar, nP, nK, 0, false, motor);
    this.gelinding(b, x + s * belakang, z + c * belakang, g.position.y, lebar, nP, nK, this.lajuBan[ke], rem, motor);
  }
  /** Roda sampai di (x, z): kalau sudah cukup jauh dari titik terakhirnya, sambung bekasnya. `laju` > 0 hanya untuk roda belakang, yang mengepulkan debu. */
  private gelinding(r: Roda, x: number, z: number, y: number, lebar: number, nP: number, nK: number, laju: number, rem: boolean, motor: boolean) {
    if (!r.ada) { r.ada = true; r.sambung = false; r.x = x; r.z = z; r.hitung = r.waktu = 0; return; }
    const dx = x - r.x, dz = z - r.z, j = Math.hypot(dx, dz); if (j < JARAK_BAN) return; if (j > 2) { r.ada = false; return; } // pindah tempat sekaligus: bukan menggelinding
    const h = walkHeight(x, z); if (Math.abs(h - y) > 0.25) { r.sambung = false; r.x = x; r.z = z; return; } // sedang di udara atau diangkat
    const di = permukaan(x, z), o = bekasDi(di, x, z, true), nx = (dz / j) * lebar, nz = (-dx / j) * lebar, lx = x + nx, lz = z + nz, rx = x - nx, rz = z - nz; r.hitung++;
    if (di === 'air' || (di === 'aspal' && o.basah > 0.3 && genang(x, z))) { if (laju > 1 || motor) this.cipratan(x, h + 0.02, z, AIR, 3, 0.9, nK); }
    else if (di === 'lumpur') { if (laju > 1.5) this.cipratan(x, h + 0.02, z, KERUH, 2, 0.7, nK); }
    else if (di === 'tanah' && o.kuat > 0 && o.basah < 0.12 && laju > 0) {
      // motor mengepul terus, sepeda hanya saat kencang; mengerem paling banyak
      const tiap = rem ? 1 : motor ? 2 : 4; if ((rem || (motor ? laju > 1.5 : laju > 3.6 && nK === KEPUL)) && r.hitung % tiap < 1) this.debu(x, h + 0.05, z, (-dx / j) * 0.5, (-dz / j) * 0.5, rem ? 0.12 : motor ? 0.13 : 0.07, rem ? 0.48 : motor ? 0.55 : 0.26, rem ? 0.42 : motor ? 0.36 : 0.18, rem ? 1.1 : motor ? 1.3 : 0.85, nK);
    }
    if (o.kuat) {
      const i = this.kPita, m = this.pita, y0 = r.sambung ? r.y : walkHeight(r.x, r.z) + NAIK, y1 = h + NAIK, w = o.basah > 0.3 && di !== 'tanah' ? BEKAS_BASAH : BEKAS; this.kPita = (i + 1) % nP;
      if (r.sambung) { titik(m, i * 4, r.lx, y0, r.lz); titik(m, i * 4 + 1, r.rx, y0, r.rz); } else { titik(m, i * 4, r.x + nx, y0, r.z + nz); titik(m, i * 4 + 1, r.x - nx, y0, r.z - nz); }
      titik(m, i * 4 + 2, rx, y1, rz); titik(m, i * 4 + 3, lx, y1, lz); for (let q = 0; q < 4; q++) warna(m, i * 4 + q, w, o.kuat);
      this.dPita[i * 3] = this.t; this.dPita[i * 3 + 1] = o.lama; this.dPita[i * 3 + 2] = o.kuat; this.nPita++; m.geometry.attributes.position.needsUpdate = true;
      for (let q = 0; q < PUDAR_PITA; q++) { const k = (this.kPita + q) % nP; if (this.dPita[k * 3 + 1]) alfa(m, k, Math.min(this.dPita[k * 3 + 2] * (q + 1) / PUDAR_PITA, (m.geometry.attributes.color.array as Float32Array)[k * 16 + 3])); } m.geometry.attributes.color.needsUpdate = true;
      r.sambung = true; r.y = y1; r.lx = lx; r.lz = lz; r.rx = rx; r.rz = rz;
    } else r.sambung = false;
    r.x = x; r.z = z;
  }
  /** Ambil satu kepulan dari kolam. Yang masih muda tidak ditimpa, supaya tidak ada yang hilang mendadak. */
  private ambil(nK: number) { const i = this.kKepul, d = this.dKepul, o = i * 16; if (d[o + 7] && d[o + 6] < d[o + 7] * 0.75) return -1; this.kKepul = (i + 1) % nK; if (!d[o + 7]) this.nKepul++; return o; }
  /** Debu tanah kering: gumpalan lembut yang membesar sambil menipis. (ax, az) = arah hanyutnya. */
  private debu(x: number, y: number, z: number, ax: number, az: number, kecil: number, besar: number, kuat: number, lama: number, nK: number) {
    const o = this.ambil(nK), d = this.dKepul, acak = Math.random; if (o < 0) return;
    d[o] = x + (acak() - 0.5) * 0.08; d[o + 1] = y; d[o + 2] = z + (acak() - 0.5) * 0.08; d[o + 3] = ax + (acak() - 0.5) * 0.3; d[o + 4] = 0.18 + acak() * 0.16; d[o + 5] = az + (acak() - 0.5) * 0.3; d[o + 6] = 0; d[o + 7] = lama * (0.8 + acak() * 0.4);
    d[o + 8] = kecil; d[o + 9] = besar * (0.8 + acak() * 0.4); const k = 0.9 + acak() * 0.2; d[o + 10] = DEBU[0] * k; d[o + 11] = DEBU[1] * k; d[o + 12] = DEBU[2] * k; d[o + 13] = kuat; d[o + 14] = 0; d[o + 15] = y - 1;
  }
  /** Butir-butir air yang meloncat dan jatuh lagi, ditambah satu semburan tipis. */
  private cipratan(x: number, y: number, z: number, w: readonly number[], butir: number, kuat: number, nK: number) {
    const d = this.dKepul, acak = Math.random; if (nK < KEPUL) butir = Math.ceil(butir / 2);
    for (let i = 0; i <= butir; i++) {
      const o = this.ambil(nK); if (o < 0) return; const semburan = i === butir, a = acak() * Math.PI * 2, v = semburan ? 0 : (0.5 + acak() * 0.7) * kuat;
      d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = Math.cos(a) * v; d[o + 4] = semburan ? 0.25 : (1.5 + acak() * 1.1) * kuat; d[o + 5] = Math.sin(a) * v; d[o + 6] = 0; d[o + 7] = semburan ? 0.4 : 0.7;
      d[o + 8] = semburan ? 0.07 : 0.022 + acak() * 0.014; d[o + 9] = semburan ? 0.26 * kuat : 0.016; d[o + 10] = w[0]; d[o + 11] = w[1]; d[o + 12] = w[2]; d[o + 13] = semburan ? 0.3 : 0.85; d[o + 14] = semburan ? 0 : 7.5; d[o + 15] = y - 0.03;
    }
  }
  /** Gerakkan kepulan yang masih hidup dan hadapkan ke kamera. */
  private gerakKepul(dt: number, kamera: THREE.Camera) {
    const d = this.dKepul, m = this.kepul, e = kamera.matrixWorld.elements, redam = Math.exp(-dt * 2.2); let ada = 0;
    for (let i = 0; i < KEPUL; i++) {
      const o = i * 16, lama = d[o + 7]; if (!lama) continue; const umur = (d[o + 6] += dt), berat = d[o + 14];
      if (umur >= lama || (berat && d[o + 1] < d[o + 15])) { d[o + 7] = 0; for (let q = 0; q < 4; q++) { titik(m, i * 4 + q, 0, 0, 0); warna(m, i * 4 + q, DEBU, 0); } continue; }
      ada++; if (berat) d[o + 4] -= berat * dt; else { d[o + 3] *= redam; d[o + 4] *= redam; d[o + 5] *= redam; } d[o] += d[o + 3] * dt; d[o + 1] += d[o + 4] * dt; d[o + 2] += d[o + 5] * dt;
      const u = umur / lama, s = berat ? d[o + 8] : d[o + 8] + (d[o + 9] - d[o + 8]) * (1 - (1 - u) * (1 - u)), a = d[o + 13] * Math.min(1, u * 9) * (berat ? 1 - u * u * u : (1 - u) * (1 - u)), x = d[o], y = d[o + 1], z = d[o + 2];
      for (let q = 0; q < 4; q++) { const kx = q === 0 || q === 3 ? -s : s, ky = q < 2 ? -s : s; titik(m, i * 4 + q, x + e[0] * kx + e[4] * ky, y + e[1] * kx + e[5] * ky, z + e[2] * kx + e[6] * ky); const w = m.geometry.attributes.color.array as Float32Array, k = (i * 4 + q) * 4; w[k] = d[o + 10]; w[k + 1] = d[o + 11]; w[k + 2] = d[o + 12]; w[k + 3] = a; }
    }
    this.nKepul = ada; m.geometry.attributes.position.needsUpdate = m.geometry.attributes.color.needsUpdate = true;
  }
}
