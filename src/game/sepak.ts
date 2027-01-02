import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { sfx } from '../core/audio';
import { soft } from '../core/materials';
import type { Bulat } from '../render/bulatan';
import { hemat } from '../render/kualitas';
import { resolveCircle } from '../world/collision';
import { HOUSES, diTapak, permukaan, walkHeight } from '../world/layout';
import { SEPAK, gulir, tersepak, type Sepakan } from './imersiAturan';
import { diJalanRaya } from './pindah';

/**
 * Kaleng, botol, dan bola plastik kecil yang tergeletak di kampung dan bisa tertendang (docs/PLAN-IMERSI.md butir 17).
 * Semuanya satu kali gambar: tiga bentuknya disatukan, dan tiap benda memilih bentuknya sendiri. Yang dihitung geraknya hanya yang dekat Farel atau masih menggelinding.
 * Tidak disimpan: letaknya kembali ke semula saat game dimuat ulang.
 */
const JENIS: Sepakan[] = ['kaleng', 'botol', 'bola'], URUT: Sepakan[] = ['kaleng', 'botol', 'kaleng', 'bola', 'botol'], RUPA: Record<Sepakan, number> = { kaleng: 0.033, botol: 0.033, bola: 0.06 }, LAPANGAN = { x: -34, z: 38 }, DEKAT = 9, TAMPAK = 42, V = new THREE.Vector3(), Q = new THREE.Quaternion(), R = new THREE.Quaternion(), M = new THREE.Matrix4(), SATU = new THREE.Vector3(1, 1, 1), ATAS = new THREE.Vector3(0, 1, 0), C = new THREE.Color();
const WARNA: Record<Sepakan, number[]> = { kaleng: [0xc9463c, 0x3f8f5a, 0xd9d6cf, 0xd8a53a], botol: [0x9fc9a6, 0xbfd9e6, 0xc9b27a], bola: [0xe8584a, 0x4a86d8, 0xf0c23e] };
interface Benda { jenis: Sepakan; x: number; z: number; vx: number; vz: number; /** Arah badannya dan putaran gulingnya. */ yaw: number; guling: number; warna: number; bunyi: number }

function bentuk() {
  const cat = (g: THREE.BufferGeometry, jenis: number, warna: (y: number, x: number) => number) => {
    const n = g.attributes.position.count, c = new Float32Array(n * 3), j = new Float32Array(n).fill(jenis), p = g.attributes.position;
    for (let i = 0; i < n; i++) C.set(warna(p.getY(i), p.getX(i))).toArray(c, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('jenis', new THREE.BufferAttribute(j, 1)); g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g;
  };
  // kaleng dan botol rebah: sumbunya di sumbu x. Putih = ikut warna bendanya, abu-abu = tutup dan dasarnya
  const kaleng = cat(new THREE.CylinderGeometry(0.033, 0.033, 0.105, 10).rotateZ(Math.PI / 2), 0, (_y, x) => (Math.abs(x) > 0.05 ? 0xb9bcc0 : 0xffffff));
  const botol = cat(new THREE.LatheGeometry([[0, -0.1], [0.03, -0.1], [0.033, -0.09], [0.033, 0.02], [0.014, 0.06], [0.014, 0.09], [0, 0.09]].map(([x, y]) => new THREE.Vector2(x, y)), 9).rotateZ(-Math.PI / 2), 1, (_y, x) => (x > 0.07 ? 0x3a6fb0 : 0xffffff));
  const bola = cat(new THREE.IcosahedronGeometry(0.06, 1), 2, (y) => (Math.abs(y) < 0.018 ? 0xf4f1e6 : 0xffffff));
  return mergeGeometries([kaleng, botol, bola])!;
}
/** Hanya bentuk pilihan tiap benda yang tersisa; dua lainnya dikecilkan jadi satu titik. */
const pilihBentuk = (m: THREE.Material, kunci: string) => {
  m.onBeforeCompile = (s) => { s.vertexShader = 'attribute float jenis;\nattribute float pilih;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  transformed *= 1. - step(0.5, abs(jenis - pilih));'); };
  m.customProgramCacheKey = () => kunci; return m;
};

export class Sepak {
  private list: Benda[] = []; private mesh: THREE.InstancedMesh | null = null; private pilih!: THREE.InstancedBufferAttribute; private segar = 0;
  constructor(private scene: THREE.Scene) {
    // di pinggir halaman beberapa rumah dan di tepi lapangan, bukan di tengah jalan orang; letak yang tidak lapang dilewati
    const calon: [number, number][] = []; HOUSES.forEach((h, i) => { if (i % 3 !== 1) return; const q = diTapak(h, (i % 2 ? 1 : -1) * (h.w / 2 + 0.5 + (i % 4) * 0.2), h.d / 2 + 1.1 + (i % 5) * 0.3); calon.push([q.x, q.z]); });
    for (const [u, v] of [[-13, 6], [9, -9], [14, 10]]) calon.push([LAPANGAN.x + u, LAPANGAN.z + v]);
    calon.forEach(([x, z], i) => {
      const q = { x, z }, y = walkHeight(x, z); if (this.list.length >= 10 || y < -0.02 || y > 0.25 || resolveCircle(q, 0.3) || diJalanRaya(q).di || permukaan(x, z) === 'air' || permukaan(x, z) === 'keramik') return;
      const jenis = URUT[this.list.length % URUT.length]; this.list.push({ jenis, x, z, vx: 0, vz: 0, yaw: i * 2.4, guling: i, warna: WARNA[jenis][i % WARNA[jenis].length], bunyi: 0 });
    });
  }
  private rakit() {
    const g = bentuk(), n = this.list.length; this.pilih = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); g.setAttribute('pilih', this.pilih);
    const m = (this.mesh = new THREE.InstancedMesh(g, pilihBentuk(soft({ vertexColors: true }), 'sepak'), n));
    m.frustumCulled = false; m.receiveShadow = true; m.name = 'sepakan'; this.scene.add(m);
  }
  /** Bayangan di bawah tiap benda yang tergambar. Benda sekecil ini tidak terbaca di bayangan matahari, jadi tanpa ini tampak melayang. */
  *tapak(mata: { x: number; z: number }): Generator<Bulat> {
    if (!this.mesh?.visible) return; for (const b of this.list) if (Math.abs(b.x - mata.x) < 16 && Math.abs(b.z - mata.z) < 16) { const bola = b.jenis === 'bola'; yield [b.x, walkHeight(b.x, b.z), b.z, bola ? 0.17 : 0.2, bola ? 0.17 : 0.13, b.yaw, 1]; }
  }
  /** `bebas` = Farel sedang digerakkan pemain. Di luar itu bendanya diam di tempat. */
  update(dt: number, p: { pos: THREE.Vector3; vel: THREE.Vector3 }, mata: THREE.Vector3, bebas: boolean, dalam: boolean, orang: readonly { x: number; z: number; pergi?: boolean }[]) {
    if (hemat.tingkat === 'irit' || dalam || !this.list.length) { if (this.mesh) this.mesh.visible = false; return; }
    let gerak = false;
    for (const b of this.list) {
      const rx = b.x - p.pos.x, rz = b.z - p.pos.z, a = SEPAK[b.jenis]; b.bunyi -= dt;
      if (bebas && Math.abs(rx) < 1 && Math.abs(rz) < 1 && Math.abs(p.pos.y - walkHeight(b.x, b.z)) < 0.4) {
        const v = tersepak(b.jenis, rx, rz, p.vel.x, p.vel.z);
        if (v) { b.vx = v.x; b.vz = v.z; if (b.bunyi <= 0) { b.bunyi = 0.25; const keras = Math.min(1, Math.hypot(v.x, v.z) / a.maks); V.set(b.x, 0.1, b.z); b.jenis === 'kaleng' ? sfx.roboh(V, 0.16 + 0.2 * keras) : sfx.giringBola(2 + 5 * keras); } }
      }
      // warga yang melangkah ke atasnya menyenggolnya ke samping, supaya tidak ada yang terinjak lalu tertembus
      if (Math.abs(rx) < DEKAT * 3 && Math.abs(rz) < DEKAT * 3) for (const n of orang) { const ox = b.x - n.x, oz = b.z - n.z; if (n.pergi || Math.abs(ox) > 0.3 || Math.abs(oz) > 0.3) continue; const d = Math.hypot(ox, oz); if (d < 0.26 + a.r && d > 1e-3 && Math.hypot(b.vx, b.vz) < 1.2) { b.vx = (ox / d) * 1.6; b.vz = (oz / d) * 1.6; } }
      const laju = Math.hypot(b.vx, b.vz); if (!laju) continue; if (Math.abs(rx) > DEKAT * 3 || Math.abs(rz) > DEKAT * 3) { b.vx = b.vz = 0; continue; } // sudah jauh dari Farel: berhenti saja
      gerak = true; const q = { x: b.x + b.vx * dt, z: b.z + b.vz * dt }, sx = q.x, sz = q.z, kena = resolveCircle(q, a.r + 0.02), jurang = walkHeight(q.x, q.z) < -0.12 || walkHeight(q.x, q.z) - walkHeight(b.x, b.z) > 0.16;
      if (jurang) { b.vx *= -a.lenting; b.vz *= -a.lenting; } // tepi selokan, air, atau undakan: memantul balik, tidak tercebur
      else {
        if (kena) { const nx = q.x - sx, nz = q.z - sz, l = Math.hypot(nx, nz); if (l > 1e-5) { const k = ((b.vx * nx + b.vz * nz) / l) * (1 + a.lenting); b.vx -= (nx / l) * k; b.vz -= (nz / l) * k; } }
        b.x = q.x; b.z = q.z;
      }
      const sisa = gulir(Math.hypot(b.vx, b.vz), dt, b.jenis), kini = Math.hypot(b.vx, b.vz) || 1; b.vx *= sisa / kini; b.vz *= sisa / kini;
      if (sisa > 0) { // sumbu kaleng dan botol berputar sampai melintang arah gulingnya, mana saja ujungnya yang lebih dekat
        const h = Math.atan2(b.vx, b.vz); if (b.jenis === 'bola') b.yaw = h; else { const beda = Math.atan2(Math.sin(h - b.yaw), Math.cos(h - b.yaw)); b.yaw += (Math.abs(beda) > Math.PI / 2 ? beda - Math.sign(beda) * Math.PI : beda) * Math.min(1, dt * 8); }
        b.guling += (Math.cos(b.yaw - h) < 0 ? -1 : 1) * ((sisa * dt) / RUPA[b.jenis]);
      }
    }
    // yang tergambar hanya yang dekat kamera, dirapatkan ke depan; tanpa satu pun, gambarnya dilewati
    if (!gerak && (this.segar -= dt) > 0) return; this.segar = 0.4; let n = 0;
    for (const b of this.list) {
      if (Math.abs(b.x - mata.x) > TAMPAK || Math.abs(b.z - mata.z) > TAMPAK) continue; if (!this.mesh) this.rakit();
      const y = walkHeight(b.x, b.z) + RUPA[b.jenis]; Q.setFromAxisAngle(ATAS, b.yaw).multiply(R.setFromAxisAngle(V.set(1, 0, 0), b.guling));
      this.mesh!.setMatrixAt(n, M.compose(V.set(b.x, y, b.z), Q, SATU)); this.mesh!.setColorAt(n, C.set(b.warna)); this.pilih.setX(n, JENIS.indexOf(b.jenis)); n++;
    }
    const m = this.mesh; if (!m) return; m.visible = n > 0; m.count = n; m.instanceMatrix.needsUpdate = this.pilih.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }
}
