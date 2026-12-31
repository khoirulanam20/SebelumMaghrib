import * as THREE from 'three';
import { N, PANJANG } from '../actors/gerak';
import { walkHeight } from '../world/layout';
import { sapuLidi } from './kegiatan/benda';
import type { Npc } from './game';

// Warga dewasa menyapu halaman. Ayunannya sama dengan sapu Farel di kegiatan/halaman.ts, ditinggikan untuk badan dewasa.
const SERET = 0.56, LIDI = 0.76, BAWAH = new THREE.Vector3(0, -1, 0), tangan = new THREE.Vector3(), ujung = new THREE.Vector3(), batang = new THREE.Vector3(), pinggul = new THREE.Vector3(), badan = new Float32Array(PANJANG);
const halus = (t: number) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };
const arah = (f: number) => { const u = f - Math.floor(f); return u < SERET ? -0.78 + 1.42 * halus(u / SERET) : 0.64 - 1.42 * halus((u - SERET) / (1 - SERET)); };
export class SapuWarga {
  private alat: THREE.Object3D | null = null; private f = Math.random(); private kuat = 0;
  /** Sapunya masih di tangan, termasuk selagi gerakannya memudar. */ get dipegang() { return this.kuat > 0; }
  buang() { this.kuat = 0; this.alat?.removeFromParent(); this.alat = null; }
  simpan() { this.kuat = 0; if (this.alat) this.alat.visible = false; }
  /** Sesudah badannya digerakkan. `kerja` false = berhenti pelan-pelan; `lepas` = badannya dipakai obrolan, sapunya cukup ikut di tangan. */
  update(dt: number, n: Npc, kerja: boolean, lepas = false) {
    const k = n.c, r = k.root; if (!this.alat) { if (!r.parent) return; r.parent.add(this.alat = sapuLidi()); }
    this.kuat = lepas ? Math.max(this.kuat, 0.01) : Math.max(0, Math.min(1, this.kuat + (kerja ? dt : -dt) / 0.5)); this.alat.visible = this.kuat > 0; if (!this.kuat) return;
    if (lepas) { k.genggam('R'); k.telapakTangan('R', this.alat.position); this.alat.quaternion.setFromUnitVectors(BAWAH, batang.set(Math.sin(r.rotation.y) * 0.25, -1, Math.cos(r.rotation.y) * 0.25).normalize()); return; }
    this.f = (this.f + dt / 1.15) % 1; const w = halus(this.kuat), f = this.f, pinggang = arah(f + 0.07), lengan = arah(f + 0.03), lidi = arah(f + 0.98), naik = f < SERET ? 0 : Math.sin(((f - SERET) / (1 - SERET)) * Math.PI) ** 1.5 * 0.13, s = r.scale.x, a = r.rotation.y + lidi;
    badan.fill(0); badan[N.pinggul + 1] = pinggang * 0.12 * w; badan[N.dada] = 0.5 * w; badan[N.dada + 1] = pinggang * 0.3 * w; badan[N.leher] = -0.05 * w; badan[N.leher + 1] = -pinggang * 0.2 * w; badan[N.jongkok] = 0.14 * w; badan[N.geser] = pinggang * 0.03 * w; k.lakon(badan);
    r.updateMatrixWorld(true); r.localToWorld(tangan.set((-0.18 + lengan * 0.17), 0.58 + naik * 0.35, 0.36 - Math.abs(lengan) * 0.05));
    const tinggi = Math.min(LIDI * 0.95, tangan.y - walkHeight(tangan.x + Math.sin(a) * 0.5, tangan.z + Math.cos(a) * 0.5) - naik), maju = Math.sqrt(Math.max(0.04, LIDI ** 2 - tinggi ** 2));
    ujung.set(tangan.x + Math.sin(a) * maju, tangan.y - tinggi, tangan.z + Math.cos(a) * maju); batang.subVectors(ujung, tangan).normalize();
    k.genggam('R', w); k.raih('R', tangan, w, batang); k.raih('L', r.localToWorld(pinggul.set(0.2 * s, 0.62, -0.06)), w); // tangan kiri di punggung bawah
    k.telapakTangan('R', this.alat.position); this.alat.quaternion.setFromUnitVectors(BAWAH, batang.subVectors(ujung, this.alat.position).normalize());
  }
}
