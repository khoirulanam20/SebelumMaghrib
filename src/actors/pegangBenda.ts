import * as THREE from 'three';
import type { Rig } from './rig';
import type { Pipih } from './tangan';

/**
 * Cara benda duduk di tangan. Satu aturan untuk adegan, jajanan, dan kegiatan warga:
 * bendanya ikut berputar bersama tangannya, tidak lagi menghadap arah tetap.
 */
export interface Cara {
  /** Tegak terhadap bumi (1) atau searah genggaman, dari kelingking ke jempol (0). */ tegak: number;
  /** Seberapa rapat jarinya: 1 untuk yang tipis, sekitar 0.5 untuk yang tebal. */ jari: number;
  /** Dijepit di antara jempol dan jari, menempel kaku di tangannya. */ pipih?: Pipih;
  /** Titik yang digenggam, di koordinat bendanya. */ di?: [x: number, y: number, z: number];
  /** Menggantung di bawah tangan dan berayun sedikit (radian). */ ayun?: number;
  /** Diputar menurut sumbu tegaknya supaya sisi pipihnya masuk di antara jempol dan telapak. */ putar?: number;
}
const PIPIH = Math.PI / 2, GANTUNG = (y: number, ayun = 0.07): Cara => ({ tegak: 1, jari: 1, di: [0, y, 0], ayun });
export const CARA: Record<string, Cara> = {
  // tipis: uang, bungkus kecil
  uang: { tegak: 0, jari: 1, pipih: 'uang' }, tujuhRibu: { tegak: 0.3, jari: 1, putar: PIPIH }, permen: { tegak: 0.4, jari: 0.9 }, kopi: { tegak: 0.4, jari: 0.95, putar: PIPIH }, kunci: { tegak: 0.2, jari: 1, putar: PIPIH },
  obatNyamuk: { tegak: 0.55, jari: 0.75, putar: PIPIH }, kerupuk: { tegak: 0.4, jari: 0.75, putar: PIPIH }, teh: { tegak: 0.55, jari: 0.5, putar: PIPIH }, tepung: { tegak: 0.75, jari: 0.45, putar: PIPIH }, toples: { tegak: 0.95, jari: 0.35 },
  // batangan: searah genggaman
  petasan: { tegak: 0.35, jari: 0.7 }, senter: { tegak: 0, jari: 0.85 }, pulpen: { tegak: 0, jari: 1 }, bulu: { tegak: 0.35, jari: 1 }, belKuno: { tegak: 0.6, jari: 0.8 },
  // menggantung dari lehernya atau pegangannya
  kresekGula: GANTUNG(0.29, 0.05), garam: GANTUNG(0.105), gula: GANTUNG(0.105), kantongIkan: GANTUNG(0), jeriken: GANTUNG(0, 0.03), pompa: GANTUNG(0, 0.03), kain: GANTUNG(0.02, 0.05), kaleng: { tegak: 0.8, jari: 0.4 }, gelas: { tegak: 0.9, jari: 0.6 }, telur: { tegak: 0.5, jari: 0.75 }, beras: GANTUNG(0, 0.04),
};
for (const k of ['seribu', 'duaRibu', 'tigaRibu', 'empatRibu']) CARA[k] = CARA.uang;
const BIASA: Cara = { tegak: 0.6, jari: 0.8 };

const A = new THREE.Vector3(), B = new THREE.Vector3(), G = new THREE.Vector3(), Q = new THREE.Quaternion(), P = new THREE.Quaternion(), ATAS = new THREE.Vector3(0, 1, 0), DEPAN = new THREE.Vector3(0, 0, 1);
/** Putaran tercepat benda di tangan terhadap badannya (radian per detik), supaya tidak pernah membalik dalam satu gambar. */
const PUTAR = 9;
const lalu = new WeakMap<THREE.Object3D, { q: THREE.Quaternion; r: Rig; sisi: 'L' | 'R' }>();
/** Belum pernah dipegang tangan ini: langsung ke arah yang benar, tidak berputar dari arah lama. */
export const lupakan = (m: THREE.Object3D) => { lalu.delete(m); };

/** Haluskan putaran benda terhadap badan pemegangnya. `ke` di koordinat dunia. */
export function putarHalus(m: THREE.Object3D, r: Rig, sisi: 'L' | 'R', ke: THREE.Quaternion, dt: number) {
  const badan = r.root.quaternion, l = lalu.get(m); P.copy(badan).invert().multiply(ke);
  if (l && l.r === r && l.sisi === sisi) l.q.rotateTowards(P, PUTAR * Math.max(dt, 1e-3)); else lalu.set(m, { q: P.clone(), r, sisi });
  m.quaternion.copy(badan).multiply(lalu.get(m)!.q);
}
/** Arah tangan: sumbu tegak bendanya searah jempol, dan depannya searah lengan bawah. */
export function arahTangan(r: Rig, sisi: 'L' | 'R', q: THREE.Quaternion) { const b = r.arahGenggam(sisi, A), l = r.arahLengan(sisi, B), x = G.crossVectors(b, l).normalize(); M.makeBasis(x, b, l); return q.setFromRotationMatrix(M); }
const M = new THREE.Matrix4();
/** Titik tengah tiap benda pipih di koordinatnya sendiri. */
const TENGAH: Record<Pipih, [number, number, number]> = { uang: [0, 0.034, -0.0013], buku: [0, 0.064, 0], bukuGantung: [0, 0.064, 0] };
/** Letak dan putaran benda yang dijepit. Uangnya selalu menjulur ke luar dari ujung jari; sampul buku menghadap ke luar, bukan ke pemegangnya. */
export function letakPipih(r: Rig, sisi: 'L' | 'R', apa: Pipih, di: THREE.Vector3, q: THREE.Quaternion) {
  r.jepitan(sisi, apa, di, B, G); if (apa === 'uang' ? sisi === 'R' : true) G.negate(); q.setFromRotationMatrix(M.makeBasis(A.crossVectors(B, G), B, G)); di.sub(A.set(...TENGAH[apa]).applyQuaternion(q));
}
/** Taruh benda di tangan untuk gambar ini. Panggil sesudah semua sendinya diatur. */
export function pegangBenda(m: THREE.Object3D, r: Rig, sisi: 'L' | 'R', apa: string | Cara, t: number, dt: number) {
  const c = typeof apa === 'string' ? CARA[apa] ?? BIASA : apa; if (c.pipih) { r.bentuk(sisi, c.pipih); return letakPipih(r, sisi, c.pipih, m.position, m.quaternion); } arahTangan(r, sisi, Q);
  if (c.tegak > 0) { const a = A.set(0, 1, 0).applyQuaternion(Q), s = Math.acos(THREE.MathUtils.clamp(a.y, -1, 1)); if (s > 1e-3) Q.premultiply(P.setFromAxisAngle(sumbu(a), s * c.tegak)); }
  if (c.putar) Q.multiply(P.setFromAxisAngle(ATAS, sisi === 'L' ? -c.putar : c.putar));
  putarHalus(m, r, sisi, Q, dt);
  if (c.ayun) { m.quaternion.multiply(P.setFromAxisAngle(DEPAN, Math.sin(t * 1.7) * c.ayun)); }
  r.genggam(sisi, c.jari); r.telapakTangan(sisi, m.position); if (c.di) m.position.sub(A.set(...c.di).multiply(m.scale).applyQuaternion(m.quaternion));
}
/** Sumbu putar tersingkat dari `a` ke atas. */
const S = new THREE.Vector3(), sumbu = (a: THREE.Vector3) => (S.crossVectors(a, ATAS).lengthSq() < 1e-8 ? S.set(1, 0, 0) : S.normalize());
