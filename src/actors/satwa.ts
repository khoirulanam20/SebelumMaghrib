import * as THREE from 'three';
import { bentuk } from '../world/bendaHalus';

// Bentuknya dari tools/blender/benda.py. Di sini hanya ditambah `gerak` = [fase, bobot] per titik untuk bahanGerak().

/** Yuyu: kepiting selokan. Cangkang cokelat tua yang licin dan lebar di depan, capit besar sebelah berujung pucat. Menghadap +z. Fase dan bobot kakinya dititipkan di uv. */
export function bentukYuyu() {
  const g = bentuk('yuyu').clone(), u = g.attributes.uv, m = new Float32Array(u.count * 2); for (let i = 0; i < u.count; i++) { m[i * 2] = u.getX(i) * 10; m[i * 2 + 1] = u.getY(i); }
  g.setAttribute('gerak', new THREE.BufferAttribute(m, 2)); g.deleteAttribute('uv'); return g;
}
export const GERAK_YUYU = `float ay = uT * 20. + gerak.x + ragam.x;
  transformed.x += sin(ay) * gerak.y * ragam.y * .035; transformed.y += max(0., cos(ay)) * gerak.y * ragam.y * .035;`;

export type JenisIkan = 'nila' | 'mas' | 'wader';
/** Setengah panjang badannya. */
const PANJANG: Record<JenisIkan, number> = { nila: 0.23, mas: 0.25, wader: 0.17 };
/** Ikan kali: badan meruncing ke ekor, sirip punggung, dada, dan perut, ekor bercabang. Menghadap +z. Makin ke ekor makin kuat kibasnya. */
export function bentukIkan(jenis: JenisIkan) {
  const g = bentuk(`ikan_${jenis}`).clone(), p = g.attributes.position, sz = PANJANG[jenis], m = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) m[i * 2 + 1] = Math.max(0, (sz * 0.35 - p.getZ(i)) / (sz * 1.9)) ** 2;
  g.setAttribute('gerak', new THREE.BufferAttribute(m, 2)); g.deleteAttribute('uv'); return g;
}
export const GERAK_IKAN = 'transformed.x += sin(uT * 8. + ragam.x + position.z * 8.) * gerak.y * ragam.y * .13;';
