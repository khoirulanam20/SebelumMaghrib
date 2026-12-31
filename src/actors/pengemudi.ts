import * as THREE from 'three';
import type { Look } from './character';
import { KOKPIT, sumbuSetir, type Kokpit } from './isiMobil';
import type { Dudukan } from './rig';
import { Villager } from './villager';
import { WARGA } from './warga';
import type { Jenis } from './bentukKendaraan';

// Sopir di balik kemudi: tangannya ikut setir, badannya mengimbangi rem dan tikungan, dan kepalanya menoleh.
/** Rupa sopir tiap jenis mobil. Orang yang sama turun dari mobilnya kalau terjadi kecelakaan. */
export const SOPIR: Record<Exclude<Jenis, 'motor'>, Look> = { angkot: WARGA.toko, keluarga: { ...WARGA.bapak, shirt: 0xd7c7a2, printColor: 0x9a7b4c }, sedan: { ...WARGA.bapak, shirt: 0xd7c7a2, printColor: 0x9a7b4c } };
/** Setir berputar sekian kali sudut roda depannya. */
export const PUTAR_SETIR = 1.8;
const dekati = (v: number, ke: number, r: number, dt: number) => v + (ke - v) * (1 - Math.exp(-dt * r)), jepit = THREE.MathUtils.clamp;
/** Sopir yang sudah dibuat dan sedang tidak dipakai. Semua yang rupanya sama berbagi bentuk dan gambarnya. */
const contoh = new Map<string, Villager>(), bebas = new Map<string, Villager[]>();
function orang(kunci: string, look: Look) {
  const sisa = bebas.get(kunci)?.pop(); if (sisa) return sisa; const asli = contoh.get(kunci); if (asli) return new Villager(look, asli);
  const v = new Villager(look); contoh.set(kunci, v); return v;
}
export class Pengemudi {
  /** Tampak hanya dari dekat. */ readonly g = new THREE.Group(); readonly look: Look; readonly v: Villager;
  private kunci: string; private K: Kokpit; private sumbu: THREE.Vector3; private pegang: [THREE.Vector3, THREE.Vector3]; private q = new THREE.Quaternion(); private jeda = 1 + Math.random() * 3; private lirik = 0;
  private d: Dudukan = { pinggul: new THREE.Vector3(), condong: 0, tegak: 0, goyang: 0, tengok: 0, telapak: { L: new THREE.Vector3(), R: new THREE.Vector3() }, jinjit: { L: -0.5, R: -0.5 }, datar: { L: 0, R: 0 }, pegang: { L: new THREE.Vector3(), R: new THREE.Vector3() }, kepal: 1 };
  constructor(jenis: Exclude<Jenis, 'motor'>) {
    const K = (this.K = KOKPIT[jenis]), u = 1 / K.ukuran, d = this.d; this.look = SOPIR[jenis]; this.kunci = jenis === 'angkot' ? 'angkot' : 'mobil'; this.v = orang(this.kunci, this.look);
    const { root, mesh } = this.v; root.position.set(K.pinggul[0], 0, 0); root.rotation.set(0, 0, 0); root.scale.setScalar(K.ukuran); root.visible = true; mesh.castShadow = false; this.v.dudukan = d; this.g.add(root); this.g.visible = false;
    this.sumbu = new THREE.Vector3(...sumbuSetir(K)); const c = Math.cos(K.rebah), s = Math.sin(K.rebah); this.pegang = [1, -1].map((q) => new THREE.Vector3(q * K.R * Math.cos(0.28), K.R * Math.sin(0.28) * c, K.R * Math.sin(0.28) * s)) as [THREE.Vector3, THREE.Vector3];
    d.pinggul.set(0, K.pinggul[1], K.pinggul[2]).multiplyScalar(u); for (const n of ['L', 'R'] as const) d.telapak[n].set(n === 'L' ? 0.1 : -0.1, K.lantai + 0.05, K.pinggul[2] + 0.5).multiplyScalar(u); d.gagang = new THREE.Vector3(-0.35, c, s); this.maju(0, 0, 0, 0, null); this.maju(0, 0, 0, 0, null);
  }
  /** Tiap frame selagi terlihat. `belok` = sudut roda depan, `gas` = percepatan (m/detik²), `putar` = laju belok, `lihat` = arah yang menarik perhatiannya. */
  maju(dt: number, belok: number, gas: number, putar: number, lihat: number | null) {
    const { d, K } = this, u = 1 / K.ukuran; if ((this.jeda -= dt) < 0) { this.jeda = 1.4 + Math.random() * 3.6; this.lirik = Math.random() < 0.5 ? 0 : (Math.random() - 0.5) * 0.9; }
    d.tengok = dekati(d.tengok, jepit(lihat ?? this.lirik + belok, -0.7, 0.7), 4.5, dt); d.condong = dekati(d.condong, K.condong + jepit(-gas * 0.014, -0.05, 0.13), 8, dt); d.tegak = dekati(d.tegak, jepit(putar * 0.09, -0.08, 0.08), 6, dt);
    this.q.setFromAxisAngle(this.sumbu, jepit(belok * PUTAR_SETIR, -0.95, 0.95)); (['L', 'R'] as const).forEach((n, i) => d.pegang[n].copy(this.pegang[i]).applyQuaternion(this.q).add(V.set(0, K.setir[1], K.setir[2])).multiplyScalar(u)); this.v.update(dt, 'duduk');
  }
  buang() { this.g.removeFromParent(); this.v.root.removeFromParent(); let q = bebas.get(this.kunci); if (!q) bebas.set(this.kunci, (q = [])); q.push(this.v); }
}
const V = new THREE.Vector3();
