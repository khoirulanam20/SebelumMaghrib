import * as THREE from 'three';
import { model } from '../core/assets';
import { softFrom } from '../core/materials';
import type { Builder } from './builder';
import type { NamaRuang } from './layout';

// Benda kampung yang bisa dipakai pemain. Daftarnya diisi saat dunia dibangun, lalu dipakai game/mainan.ts.

/** Tempat duduk. `x`, `z` = tengahnya; `atas` = tinggi dudukan; `depan` = jarak dari tengah ke tepi depannya. */
export interface TempatDuduk { x: number; z: number; rot: number; hw: number; hd: number; atas: number; depan: number; /** Punya sandaran atau menempel tembok, jadi hanya bisa menghadap ke depan. */ sandar: boolean; ruang: NamaRuang | null }
export const TEMPAT_DUDUK: TempatDuduk[] = [];
interface Letak { x: number; z: number; rot: number }
/** Titik di bawah tengah palang ayunan. */
export const AYUNAN: Letak[] = [];
/** Titik di bawah tengah menara perosotan. Papan luncurnya ke arah +z, tangganya di -z. */
export const PEROSOTAN: Letak[] = [];
export const POMPA: Letak[] = [];

/** Ayunan TK: tinggi palang, tinggi dudukan, dan letak kedua dudukannya. */
export const AYUN = { H: 2.15, atas: 0.505, x: [-0.55, 0.55], tali: 0.285 };
/** Perosotan TK: tinggi panggung, jumlah anak tangga, tinggi tiang di atas panggung. */
export const LUNCUR = { H: 1.3, anak: 6, tiang: 1.2, z0: 0.45, z1: 2.95 };
/** Papan luncur dari atas (f = 0) ke bawah (f = 1): [z, y]. */
export const lintasan = (f: number): [number, number] => [LUNCUR.z0 + f * (LUNCUR.z1 - LUNCUR.z0), 0.2 + (LUNCUR.H - 0.2) * Math.pow(1 - f, 1.7)];
/** Letak z tangga pada ketinggian `y`. */
export const tanggaZ = (y: number) => -1.05 + (0.63 * y) / (LUNCUR.H + 0.3);

/** Bangku yang bisa diduduki dan dinaiki. Tabrakannya ikut dibuat. */
export function tempatDuduk(b: Builder, w: number, d: number, x: number, z: number, atas: number, { sandar = false, depan = d / 2, h = atas + 0.1, naik = true } = {}) {
  b.collide(w, d, x, z, h, 0, naik ? atas : undefined);
  TEMPAT_DUDUK.push({ ...b.letak(x, z), hw: w / 2, hd: d / 2, atas, depan, sandar, ruang: null });
}

type Bagian = { geo: THREE.BufferGeometry; mat: THREE.Material };
/** Bagian pompa yang bergerak, dilepas dari modelnya di kampung.glb: tuas dan batang isap. Ember modelnya dibuang karena letaknya tidak di bawah pancuran. */
let lepas: Record<'tuas' | 'isap', Bagian> | null = null;
export function bagianPompa() {
  if (lepas) return lepas;
  const hasil: Partial<Record<'tuas' | 'isap', Bagian>> = {};
  model('kampung', 'pompa').traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh || (m.material as THREE.Material).name !== 'polos') return;
    // titik yang selokasi disatukan, lalu tiap bentuk yang tidak tersambung dikenali dari letaknya
    const g = m.geometry, p = g.attributes.position, idx = g.index!, satu = new Map<string, number>(), induk = Array.from({ length: p.count }, (_, i) => i);
    const akar = (i: number) => { while (induk[i] !== i) i = induk[i] = induk[induk[i]]; return i; };
    for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v * 2000)).join(), a = satu.get(k); if (a === undefined) satu.set(k, i); else induk[akar(i)] = akar(a); }
    for (let i = 0; i < idx.count; i += 3) for (const k of [1, 2]) induk[akar(idx.getX(i + k))] = akar(idx.getX(i));
    const kotak = new Map<number, THREE.Box3>(), v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { const a = akar(i); if (!kotak.has(a)) kotak.set(a, new THREE.Box3()); kotak.get(a)!.expandByPoint(v.fromBufferAttribute(p, i)); }
    const pilah: Record<'tetap' | 'ember' | 'tuas' | 'isap', number[]> = { tetap: [], ember: [], tuas: [], isap: [] };
    for (let i = 0; i < idx.count; i += 3) { const q = kotak.get(akar(idx.getX(i)))!, ke = q.min.x > 0.1 ? 'ember' : q.min.z < -0.5 ? 'tuas' : q.max.y > 1.25 && q.max.x < 0.05 ? 'isap' : 'tetap'; pilah[ke].push(idx.getX(i), idx.getX(i + 1), idx.getX(i + 2)); }
    const mat = softFrom(m.material as THREE.MeshStandardMaterial, !!g.attributes.color);
    for (const k of ['tuas', 'isap'] as const) { const q = g.clone(); q.setIndex(pilah[k]); hasil[k] = { geo: q.toNonIndexed(), mat }; }
    g.setIndex(pilah.tetap); g.boundingBox = g.boundingSphere = null;
  });
  return (lepas = hasil as Record<'tuas' | 'isap', Bagian>);
}
/** Engsel tuas pompa, dan titik pegangnya di ujung tuas. */
export const ENGSEL = { y: 1.385, z: -0.3 }, PEGANGAN = { y: 0.87, z: -0.652 };
export function pompa(b: Builder, x: number, z: number, rot: number) {
  bagianPompa(); b.prop('pompa', x, 0, z, rot); POMPA.push({ ...b.letak(x, z), rot: b.letak(x, z).rot + rot });
  b.at(x, 0, z, rot, () => {
    b.collide(1.3, 1.3, 0, 0, 0.9);
    // penyangga engsel tuas di kepala pompa
    for (const s of [-1, 1]) b.box(0.014, 0.4, 0.045, s * 0.036, 1.02, -0.262, 0x3d7f55, [-0.2, 0, 0]);
    b.cyl(0.014, 0.014, 0.1, 0, ENGSEL.y - 0.05, ENGSEL.z, 0x9aa3a6, 8, [0, 0, Math.PI / 2]);
  });
}
