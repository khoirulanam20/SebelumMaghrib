import * as THREE from 'three';
import { Rakit } from '../core/rakit';

/** Yuyu: kepiting selokan. Cangkang cokelat tua yang licin dan lebar di depan, capit besar sebelah berujung jingga pucat. Menghadap +z. */
export function bentukYuyu() {
  const r = new Rakit(true), tua = new THREE.Color(0x3f2c1f), cokelat = new THREE.Color(0x7a5232), tepi = new THREE.Color(0xa9793f), perut = new THREE.Color(0xd8c29a);
  const kulit = new THREE.SphereGeometry(1, 22, 14), p = kulit.attributes.position;
  for (let i = 0; i < p.count; i++) {
    // lebar di depan, menyempit ke belakang, bawahnya rata
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), alur = y > 0.3 ? 0.07 * Math.exp(-((Math.abs(x) - 0.38) ** 2) * 60) * (1 - Math.abs(z)) : 0;
    p.setXYZ(i, x * (1 + 0.2 * z) * 0.205, (y > 0 ? y * 0.095 : y * 0.05) - alur * 0.12, z * 0.15);
  }
  kulit.computeVertexNormals();
  r.tambah(kulit, (x, y, z, c) => {
    if (y < 0.115) return void c.copy(perut);
    const t = Math.hypot(x / 0.21, z / 0.15); c.copy(tua).lerp(cokelat, THREE.MathUtils.smoothstep(t, 0.15, 0.8)).lerp(tepi, THREE.MathUtils.smoothstep(t, 0.82, 1.02) * 0.8);
  }, [0, 0.14, 0]);
  for (const s of [-1, 1]) {
    r.ruas([s * 0.075, 0.16, 0.125], [s * 0.085, 0.215, 0.14], 0.012, 0x5a3d28, 5); r.bola(0.021, s * 0.087, 0.232, 0.143, 0x120d0b);
    // capit kanan lebih besar, seperti yuyu jantan
    const k = s > 0 ? 1.25 : 0.9, sx = s * 0.235, sz = 0.2;
    r.ruas([s * 0.16, 0.12, 0.09], [s * 0.25, 0.115, 0.12], 0.032 * k, 0x6b472c); r.ruas([s * 0.25, 0.115, 0.12], [sx, 0.12, sz - 0.02], 0.034 * k, 0x7a5232);
    r.bola(0.062 * k, sx, 0.125, sz + 0.03, (_x, y, _z, c) => c.copy(cokelat).lerp(tepi, y > 0.125 ? 0.15 : 0.6), [0.8, 0.85, 1.25]);
    for (const [q, y] of [[1, 0.022], [-1, -0.024]]) {
      const ujung = (_x: number, _y: number, z: number, c: THREE.Color) => { c.copy(tepi).lerp(perut, THREE.MathUtils.smoothstep(z, sz + 0.08, sz + 0.2)); };
      r.ruas([sx, 0.125 + y * k, sz + 0.075 * k], [sx - s * 0.012, 0.125 + y * k * 1.5, sz + 0.125 * k], 0.018 * k, ujung, 6); r.tambah(new THREE.ConeGeometry(0.017 * k, 0.07 * k, 6), ujung, [sx - s * 0.024, 0.125 + y * k * 1.1, sz + 0.155 * k], [Math.PI / 2 + q * 0.35, 0, s * 0.2]);
    }
    // empat kaki beruas; ujungnya yang bergerak paling jauh
    for (let q = 0; q < 4; q++) {
      const a = (q - 1.3) * 0.36, ux = Math.cos(a) * s, uz = -Math.sin(a), z0 = 0.06 - q * 0.05, pangkal: [number, number, number] = [s * 0.15, 0.125, z0], jarak = q === 3 ? 0.85 : 1;
      const di = (d: number, y: number): [number, number, number] => [pangkal[0] + ux * d * jarak, y, z0 + uz * d * jarak], ayun = (x: number, _y: number, z: number): [number, number] => [q * 1.7 + (s > 0 ? 3.14 : 0), Math.min(1, Math.hypot(x - pangkal[0], z - z0) / 0.2)];
      r.ruas(pangkal, di(0.095, 0.185), 0.02, 0x7a5232, 6, ayun); r.ruas(di(0.095, 0.185), di(0.155, 0.1), 0.015, 0x6b472c, 6, ayun); r.ruas(di(0.155, 0.1), di(0.19, 0.012), 0.008, 0xa9793f, 5, ayun);
    }
  }
  return r.jadi();
}
export const GERAK_YUYU = `float ay = uT * 20. + gerak.x + ragam.x;
  transformed.x += sin(ay) * gerak.y * ragam.y * .035; transformed.y += max(0., cos(ay)) * gerak.y * ragam.y * .035;`;

export type JenisIkan = 'nila' | 'mas' | 'wader';
const IKAN: Record<JenisIkan, { s: [number, number, number]; atas: number; bawah: number; sirip: number }> = {
  nila: { s: [0.052, 0.118, 0.23], atas: 0x55604f, bawah: 0xc9cbb4, sirip: 0x7d6f60 },
  mas: { s: [0.068, 0.105, 0.25], atas: 0xd8641f, bawah: 0xf7c27a, sirip: 0xe88a3a },
  wader: { s: [0.032, 0.056, 0.17], atas: 0x66756c, bawah: 0xe6ebe8, sirip: 0xc7b36a },
};
/** Ikan kali: badan meruncing ke ekor, sirip punggung, dada, dan perut, ekor bercabang. Menghadap +z. */
export function bentukIkan(jenis: JenisIkan) {
  const { s: [sx, sy, sz], atas, bawah, sirip } = IKAN[jenis], r = new Rakit(true), A = new THREE.Color(atas), B = new THREE.Color(bawah), S = new THREE.Color(sirip), P = new THREE.Color(0xf6ead8);
  const kibas = (_x: number, _y: number, z: number): [number, number] => { const t = Math.max(0, (sz * 0.35 - z) / (sz * 1.9)); return [0, t * t]; };
  const badan = new THREE.SphereGeometry(1, 16, 12), p = badan.attributes.position;
  for (let i = 0; i < p.count; i++) { const z = p.getZ(i), t = Math.max(0, -z) ** 1.6, m = Math.max(0, z) ** 3; p.setXYZ(i, p.getX(i) * sx * (1 - 0.6 * t), p.getY(i) * sy * (1 + 0.55 * t - 0.25 * m) + (jenis === 'nila' ? 0.012 * (1 - z * z) : 0), z * sz); }
  badan.computeVertexNormals();
  r.tambah(badan, (x, y, z, c) => {
    c.copy(B).lerp(A, THREE.MathUtils.smoothstep(y, -sy * 0.35, sy * 0.55));
    if (jenis === 'nila') c.multiplyScalar(0.82 + 0.18 * Math.sign(Math.sin(z * 62)));
    if (jenis === 'mas' && Math.sin(z * 19 + 1) + Math.sin(x * 40 + y * 23) * 0.5 > 0.95) c.copy(P);
    if (Math.abs(z - sz * 0.52) < 0.006) c.multiplyScalar(0.7); // tutup insang
  }, undefined, undefined, undefined, kibas);
  const warnaSirip = (_x: number, y: number, z: number, c: THREE.Color) => { c.copy(S).multiplyScalar(0.85 + 0.25 * Math.sin(y * 160 + z * 90)); }, e = -sz * 0.9, t = sy * 1.05;
  r.papan([[e + 0.02, 0.018], [e - sz * 0.42, t], [e - sz * 0.3, 0.012], [e - sz * 0.3, -0.012], [e - sz * 0.42, -t * 0.95], [e + 0.02, -0.018]], 0.007, warnaSirip, { gerak: kibas });
  r.papan([[sz * 0.3, sy * 0.8], [sz * 0.12, sy * 1.45], [-sz * 0.35, sy * 1.3], [-sz * 0.6, sy * 0.95], [-sz * 0.55, sy * 0.45]], 0.007, warnaSirip, { gerak: kibas });
  r.papan([[-sz * 0.2, -sy * 0.75], [-sz * 0.5, -sy * 1.25], [-sz * 0.55, -sy * 0.4]], 0.007, warnaSirip, { gerak: kibas });
  for (const q of [-1, 1]) {
    r.tambah(new THREE.SphereGeometry(1, 8, 6), sirip, [q * sx * 1.15, -sy * 0.28, sz * 0.28], [0, q * 0.6, q * 0.5], [0.006, sy * 0.28, sz * 0.2]);
    r.bola(sy * 0.15, q * sx * 0.66, sy * 0.2, sz * 0.7, 0xf2ead2, [0.5, 1, 1]); r.bola(sy * 0.09, q * sx * 0.74, sy * 0.2, sz * 0.71, 0x15110f, [0.6, 1, 1]);
  }
  return r.jadi();
}
export const GERAK_IKAN = 'transformed.x += sin(uT * 8. + ragam.x + position.z * 8.) * gerak.y * ragam.y * .13;';
