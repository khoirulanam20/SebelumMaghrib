import * as THREE from 'three';
import { KLIP, N, PANJANG, ambil, type Klip, type Sikap } from '../actors/gerak';
import type { Dudukan } from '../actors/rig';
import type { Kid } from '../actors/kid';
import { GAYA, Sepeda } from '../actors/sepeda';
import { BENTUK, type BentukTangan } from '../actors/tangan';
import type { Villager } from '../actors/villager';

// Isi lembar uji badan: 12 pose dan enam bentuk tangan. Dipakai pratinjau (?pratinjau=lembar) dan tools/cek-badan.mjs, supaya yang dihitung sama dengan yang dilihat.
export type Badan = Kid | Villager;
type Uji = (k: Badan) => THREE.Object3D | void;
const larik = new Float32Array(PANJANG), V = new THREE.Vector3(), W = new THREE.Vector3();
/** Satu bingkai dari klip, dipasang di atas pose berdiri. */
const klip = (c: Klip, t = 0): Uji => (k) => { k.update(0.02, 'diam'); ambil(c, t, larik); k.lakon(larik); };
const sikap = (s: Sikap) => klip({ lama: 1, kunci: [[0, s], [1, s]] });
const dewasa = (k: Badan) => k.bahu('L', V).y / k.root.scale.y > 0.95;
/** Duduk di bangku setinggi lututnya. */
function bangku(k: Badan): Dudukan {
  const b = dewasa(k), h = b ? 0.5 : 0.33, m = b ? 0.42 : 0.21, d: Dudukan = { pinggul: V.clone().set(0, h, 0), condong: 0.05, tegak: 0, goyang: 0, tengok: 0, telapak: { L: V.clone(), R: V.clone() }, jinjit: { L: 0, R: 0 }, datar: { L: 0, R: 0 }, pegang: { L: V.clone(), R: V.clone() } };
  for (const [n, s] of [['L', 1], ['R', -1]] as const) { d.telapak[n].set(s * 0.1, 0, m); d.pegang[n].set(s * 0.1, h + 0.1, m * 0.6); }
  return d;
}
const duduk: Uji = (k) => { k.dudukan = bangku(k); k.update(0.02, 'duduk'); };
const batang = () => new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.012, 0.8, 10, 40).translate(0, -0.3, 0), new THREE.MeshBasicMaterial({ color: 0x7a4a2a }));

export const POSE_UJI: Record<string, Uji> = {
  'ke atas': sikap({ L: [-2.75, 0, 0.45, -0.2, 0], R: [-2.75, 0, 0.45, -0.2, 0] }),
  'ke depan': sikap({ L: [-1.5, 0, 0.05, -0.1, 0], R: [-1.5, 0, 0.05, -0.1, 0] }),
  'ke samping': sikap({ L: [0, 0, 1.5, -0.1, 0], R: [0, 0, 1.5, -0.1, 0] }),
  bersedekap: klip(KLIP.lipatTangan), jongkok: klip(KLIP.jongkok), duduk,
  bersepeda: (k) => {
    const s = new Sepeda(dewasa(k) ? GAYA.jengki : GAYA.farel, { ukuran: dewasa(k) ? 'besar' : 'sedang' }), o = new THREE.Group(); s.naik(); k.dudukan = s.dudukan;
    for (let i = 0; i < 40; i++) { s.update(1 / 60, { laju: 4, kayuh: true, ngebut: false, setir: 0, miring: 0, berhenti: false, tanahKiri: 0 }); k.update(1 / 60, 'sepeda', 4); }
    o.add(k.root, s.root); return o;
  },
  menendang: klip(KLIP.tendang, 0.13),
  menyapu: (k) => {
    k.update(0.02, 'diam'); larik.fill(0); larik[N.dada] = 0.5; larik[N.dada + 1] = -0.25; larik[N.jongkok] = 0.14; k.lakon(larik); k.root.updateMatrixWorld(true); const o = new THREE.Group(), b = batang(), t = dewasa(k) ? 1 : 0.76;
    const tangan = k.root.localToWorld(new THREE.Vector3(-0.2, 0.58 * t, 0.43 * t)), arah = new THREE.Vector3(-0.35, -0.85, 0.5).normalize(); k.genggam('R'); k.raih('R', tangan, 1, arah); k.raih('L', k.root.localToWorld(W.set(0.27 * (t < 1 ? 0.85 : 1), 0.66 * t, -0.04)), 1);
    k.telapakTangan('R', b.position); b.quaternion.setFromUnitVectors(V.set(0, -1, 0), arah); k.root.updateMatrixWorld(true); o.add(k.root, b); return o;
  },
  makan: (k) => { duduk(k); k.genggam('R'); k.raih('R', k.mulut(V).add(W.set(-0.04, -0.03, 0.05)), 1); },
  memeluk: sikap({ L: [-1.3, 0, 0.3, -0.5, -0.75], R: [-1.35, 0, 0.3, -0.5, -0.75], dada: [0.1, 0, 0] }),
  tidur: (k) => { sikap({ L: [-0.3, 0, 0.1, -1.6, -0.7], R: [-2.6, 0, 0.7, -1.6, -0.2], kakiL: [-0.5, 0.9] })(k); const o = new THREE.Group(); k.root.rotation.x = -Math.PI / 2; k.root.position.y = 0.15; k.root.position.z = 0.6; o.add(k.root); return o; },
};
/** Lengan ditekuk supaya telapaknya terlihat, dengan jari menurut bentuknya. Yang menggenggam memegang batang. */
export const tanganUji = (b: BentukTangan): Uji => (k) => {
  const g = b === 'genggam'; sikap({ L: [-0.9, 0, 0.35, -1.2, 0.1], R: [-0.9, 0, 0.35, -1.2, 0.1] })(k); k.bentuk('L', b); k.bentuk('R', b); k.jariLangsung(); if (!g) return;
  k.root.updateMatrixWorld(true); const o = new THREE.Group(), t = batang(); k.telapakTangan('L', t.position); k.arahGenggam('L', V); t.quaternion.setFromUnitVectors(W.set(0, 1, 0), V); t.scale.y = 0.4; o.add(k.root, t); return o;
};
export const BENTUK_UJI = Object.keys(BENTUK) as BentukTangan[];
