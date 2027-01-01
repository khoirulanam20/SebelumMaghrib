import * as THREE from 'three';
import { Rakit } from '../core/rakit';
import { soft } from '../core/materials';
import { mainkan } from '../core/audio';
import { diTapak, walkHeight, type P2 } from './layout';

// Orang-orangan sawah dengan tali kaleng. Talinya dari leher orang-orangan ke cagak di pematang; ujungnya ditarik dari situ (game/mainan.ts).
// Badan, tali, dan kalengnya satu mesh yang titiknya dihitung ulang hanya selama bergerak, jadi tiap orang-orangan cukup satu perintah gambar.

/** Letaknya, arah talinya, dan jarak ke tempat berdiri di tengah pematang. */
export const ORANG_SAWAH: { x: number; z: number; rot: number; jarak: number }[] = [{ x: 118, z: -30, rot: 0, jarak: 5.5 }, { x: 150, z: 40, rot: Math.PI / 2, jarak: 2.5 }, { x: 36, z: 50, rot: Math.PI / 2, jarak: 4.5 }];
/** Jarak cagak ke tempat berdiri, tinggi ujungnya, dan letak gagang talinya kalau tidak dipegang (dari ujung cagak). */
export const CAGAK = { mundur: 0.44, y: 0.74 }, GAGANG_DIAM = { y: -0.27, z: 0.035 };
const LEHER = new THREE.Vector3(0, 1.43, 0.085), RUAS = 26, EKOR = 7, SEGI = 5, R_TALI = 0.0075, DASAR = -0.3, JAUH = 170, GERAK = 32;
const KALENG = [[0.2, 1], [0.245, -1], [0.48, 1], [0.53, -1], [0.75, 1], [0.8, -1]] as const, WARNA = [0xc9402f, 0x3a78b0, 0xd9a93a, 0x4f9a5c, 0xb9bfc2, 0xcf7a34];

function bentukBadan() {
  const r = new Rakit(), jerami = (x: number, y: number, z: number, n: number, p: number, arah: [number, number]) => { for (let i = 0; i < n; i++) { const a = i * 2.4, s = 0.35 + (i % 3) * 0.12; r.tambah(new THREE.ConeGeometry(0.011, p * (0.8 + (i % 4) * 0.12), 4).translate(0, p / 2, 0), i % 2 ? 0xe3c36a : 0xc9a44c, [x, y, z], [Math.cos(a) * s, 0, arah[0] + Math.sin(a) * s * 0.7]); } };
  r.tambah(new THREE.CylinderGeometry(0.045, 0.055, 1.95, 8), 0x8a5a35, [0, 0.675, 0]); r.tambah(new THREE.CylinderGeometry(0.032, 0.036, 1.42, 7), 0x94663c, [0, 1.24, 0.01], [0, 0, Math.PI / 2 + 0.03]);
  // baju merah kebesaran dengan tambalan, kancing, dan lengan yang menggantung
  const baju = new THREE.CylinderGeometry(0.2, 0.33, 0.72, 16, 5, false), p = baju.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), b = 0.36 - p.getY(i), k = 1 + Math.sin(a * 6) * 0.07 * b; p.setX(i, p.getX(i) * 1.12 * k); p.setZ(i, p.getZ(i) * 0.62 * k); if (p.getY(i) < -0.35) p.setY(i, p.getY(i) + Math.sin(a * 5 + 1) * 0.025); } baju.computeVertexNormals();
  r.tambah(baju, (_x, y, _z, c) => { c.set(Math.floor((y + 9) / 0.09) % 4 ? 0xd94a44 : 0xb83632); }, [0, 0.97, 0.01]);
  for (const s of [-1, 1]) { r.tambah(new THREE.CylinderGeometry(0.085, 0.125, 0.5, 10, 1, true), 0xcf423d, [s * 0.4, 1.215, 0.01], [0, 0, s * (Math.PI / 2 - 0.05)]); r.tambah(new THREE.CircleGeometry(0.083, 10), 0x6e1f1c, [s * 0.642, 1.205, 0.01], [0, s * Math.PI / 2, 0]); jerami(s * 0.63, 1.2, 0.01, 15, 0.25, [-s * Math.PI / 2, 0]); }
  jerami(0, 0.63, 0.01, 16, 0.2, [Math.PI, 0]); r.kotak(0.13, 0.12, 0.008, -0.1, 0.84, 0.185, 0x3f74a8, [-0.12, -0.3, 0.12]); r.kotak(0.1, 0.1, 0.008, 0.12, 1.08, 0.158, 0xe0b94a, [-0.1, 0.35, -0.16]); for (const y of [0.78, 0.95, 1.12]) r.bola(0.013, 0, y, 0.2 - (y - 0.78) * 0.16, 0xf4ecd6, [1, 1, 0.5]);
  // kepala karung: mata kancing, mulut jahitan, tali leher, lalu caping
  r.bola(0.2, 0, 1.64, 0.01, (x, y, _z, c) => { c.set(0xe9cf98).multiplyScalar(0.95 + 0.05 * Math.sin(x * 90) * Math.sin(y * 90)); }, [0.94, 1.06, 0.92]); r.tambah(new THREE.TorusGeometry(0.083, 0.014, 6, 16).rotateX(Math.PI / 2), 0xc9a860, [0, 1.435, 0.01]); r.tambah(new THREE.ConeGeometry(0.13, 0.12, 12, 1, true), 0xdcc088, [0, 1.395, 0.01]);
  for (const s of [-1, 1]) { r.tambah(new THREE.CylinderGeometry(0.026, 0.026, 0.01, 12).rotateX(Math.PI / 2), 0x2a2226, [s * 0.07, 1.67, 0.187], [0, s * 0.36, 0]); r.kotak(0.07, 0.01, 0.008, s * 0.07, 1.727, 0.175, 0x3a2a20, [-0.3, s * 0.36, s * -0.2]); } r.tambah(new THREE.ConeGeometry(0.02, 0.05, 6).rotateX(Math.PI / 2), 0xd98a4a, [0, 1.63, 0.215]);
  r.tambah(new THREE.TorusGeometry(0.075, 0.006, 4, 12, 2.2), 0x6a2420, [0, 1.625, 0.172], [0.22, 0, -2.67]); for (let i = -2; i < 3; i++) r.kotak(0.005, 0.028, 0.006, i * 0.028, 1.556 + i * i * 0.0028, 0.175, 0x6a2420, [0.25, i * 0.14, 0]);
  r.tambah(new THREE.ConeGeometry(0.43, 0.27, 22, 3, true), (_x, y, _z, c) => { c.set(Math.floor(y * 42) % 2 ? 0xd9b45c : 0xc79f48); }, [0, 1.9, 0.01], [0.06, 0, 0.05]); r.tambah(new THREE.ConeGeometry(0.43, 0.27, 22, 1, true).scale(-0.99, 0.985, 0.99), 0x9a7a38, [0, 1.898, 0.01], [0.06, 0, 0.05]); r.tambah(new THREE.TorusGeometry(0.43, 0.01, 5, 24).rotateX(Math.PI / 2), 0xb58c3c, [0, 1.766, 0.01], [0.06, 0, 0.05]); r.bola(0.02, 0.006, 2.035, 0.02, 0xa8823a); return r.jadi();
}
/** Kaleng bekas terbalik dengan paku di dalamnya. Lubang talinya di titik nol. */
function bentukKaleng(warna: number) {
  const r = new Rakit(), v = (x: number, y: number) => new THREE.Vector2(x, y); r.tambah(new THREE.CylinderGeometry(0.0035, 0.0035, 0.07, 4), 0xcdb98a, [0, -0.035, 0]);
  r.tambah(new THREE.LatheGeometry([v(0.041, -0.18), v(0.046, -0.185), v(0.0495, -0.18), v(0.047, -0.172), v(0.047, -0.166), v(0.047, -0.146), v(0.047, -0.143), v(0.047, -0.107), v(0.047, -0.104), v(0.047, -0.085), v(0.047, -0.078), v(0.0495, -0.074), v(0.046, -0.068), v(0.001, -0.071)], 16), (x, y, z, c) => { const a = Math.atan2(z, x); c.set(y < -0.168 || y > -0.081 ? 0xb6bbbb : Math.abs(y + 0.125) < 0.019 ? 0xf0e6cc : warna); if (Math.sin(a * 3 + y * 60) + Math.sin(a * 7 - y * 40) > 1.62) c.set(0x94562e); });
  r.tambah(new THREE.CylinderGeometry(0.044, 0.041, 0.1, 14, 1, true).scale(-1, 1, 1), 0x4a4642, [0, -0.126, 0]); r.tambah(new THREE.CylinderGeometry(0.006, 0.006, 0.1, 5), 0x6d5a4c, [0.008, -0.145, 0.004], [0.1, 0, 0.14]); return r.jadi();
}
const bentukCagak = (D: number, dasar: number) => { const r = new Rakit(), z = D - CAGAK.mundur, y = CAGAK.y; r.ruas([0, dasar - 0.12, z], [0, y - 0.1, z], 0.024, 0x94683e, 8); for (const s of [-1, 1]) r.ruas([0, y - 0.11, z], [s * 0.055, y + 0.045, z], 0.014, 0x8a5e36, 7); r.tambah(new THREE.TorusGeometry(0.025, 0.007, 5, 12).rotateX(Math.PI / 2), 0xcdb98a, [0, y - 0.13, z]); return r.jadi(); };
const bentukGagang = () => { const r = new Rakit(); r.tambah(new THREE.CapsuleGeometry(0.014, 0.1, 3, 9).rotateZ(Math.PI / 2), 0xa8794a); for (const x of [-0.008, 0, 0.008]) r.tambah(new THREE.TorusGeometry(0.0155, 0.004, 5, 10).rotateY(Math.PI / 2), 0xd9c69a, [x, 0, 0]); return r.jadi(); };

interface Ayun { a: number; v: number; b: number; w: number }
const V = () => new THREE.Vector3(), A = V(), B = V(), C = V(), T = V(), N1 = V(), N2 = V(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
export class OrangSawah {
  readonly g = new THREE.Group(); private mesh: THREE.Mesh; private bagian: { awal: number; n: number; p: Float32Array; q: Float32Array }[] = []; private tali: number; private lagi = 2; private t = Math.random() * 9; private diam = 0;
  private condong: Ayun = { a: 0, v: 0, b: 0, w: 0 }; private kaleng: Ayun[] = KALENG.map(() => ({ a: 0, v: 0, b: 0, w: 0 })); private bunyi = 0; /** 0 = talinya kendur, 1 = tegang. */ tarik = 0; private tarikLalu = 0;
  /** Gagang talinya di koordinat orang-orangannya, atau null kalau tergantung di cagak. */ gagang: THREE.Vector3 | null = null; private ujung = V(); dipakai = false; readonly berdiri: P2; readonly D: number; private titik = Array.from({ length: RUAS + EKOR }, V);
  constructor(scene: THREE.Scene, readonly di: (typeof ORANG_SAWAH)[number]) {
    this.D = di.jarak; this.berdiri = diTapak(di, 0, di.jarak); this.g.position.set(di.x, 0, di.z); this.g.rotation.y = di.rot; scene.add(this.g); const f = diTapak(di, 0, di.jarak - CAGAK.mundur);
    const isi = [bentukBadan(), ...WARNA.map(bentukKaleng), bentukGagang(), bentukCagak(this.D, walkHeight(f.x, f.z))], pos: number[] = [], nor: number[] = [], col: number[] = [], idx: number[] = [];
    for (const g of isi) { const awal = pos.length / 3, a = g.attributes; this.bagian.push({ awal, n: a.position.count, p: a.position.array as Float32Array, q: a.normal.array as Float32Array }); for (const [k, x] of [[a.position, pos], [a.normal, nor], [a.color, col]] as const) for (const v of k.array) x.push(v); for (const i of g.index!.array) idx.push(awal + i); g.dispose(); }
    this.tali = pos.length / 3; const n = RUAS + EKOR, w = new THREE.Color(0xd2bd8c); for (let i = 0; i < n; i++) for (let s = 0; s < SEGI; s++) { pos.push(0, 0, 0); nor.push(0, 1, 0); col.push(w.r, w.g, w.b); if (i < n - 1) { const a = this.tali + i * SEGI + s, b = this.tali + i * SEGI + ((s + 1) % SEGI); idx.push(a, b, a + SEGI, b, b + SEGI, a + SEGI); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, this.D / 2), this.D / 2 + 1.6); g.boundingBox = new THREE.Box3(new THREE.Vector3(-1, DASAR, -0.9), new THREE.Vector3(1, 2.3, this.D + 0.8));
    this.mesh = new THREE.Mesh(g, soft({ vertexColors: true })); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.name = 'orangSawah'; this.g.add(this.mesh); this.tulis();
  }
  /** Titik di koordinat orang-orangan ke dunia. */
  keDunia(v: THREE.Vector3) { return v.applyAxisAngle(THREE.Object3D.DEFAULT_UP, this.di.rot).add(this.g.position); }
  update(dt: number, mata: THREE.Vector3) {
    const d = Math.hypot(this.di.x - mata.x, this.di.z - mata.z); this.g.visible = d < JAUH; if (!this.g.visible || (d > GERAK && !this.dipakai && this.diam > 6)) return; this.t += dt; const h = Math.min(dt, 0.05), laju = (this.tarik - this.tarikLalu) / Math.max(h, 1e-3); this.tarikLalu = this.tarik;
    const angin = Math.sin(this.t * 0.9) * 0.5 + Math.sin(this.t * 1.7 + 1) * 0.5, c = this.condong, pegas = (o: Ayun, k: number, r: number, ka: number, kb: number) => { o.v += (-(o.a - ka) * k - o.v * r) * h; o.a += o.v * h; o.w += (-(o.b - kb) * k - o.w * r) * h; o.b += o.w * h; };
    for (let i = 0; i < 2; i++) pegas(c, 95, 2.3, this.tarik * 0.15 + angin * 0.006, Math.sin(this.t * 23) * 0.05 * Math.min(1, Math.abs(laju) * 0.3) + angin * 0.008);
    let ribut = 0; this.kaleng.forEach((k, i) => { const s = KALENG[i][1]; k.v += (laju * (1.9 + (i % 3) * 0.5) * (i % 2 ? 1 : 0.7) - c.v * 1.6) * h * 9; k.w += s * Math.abs(laju) * h * 11; pegas(k, 62 + i * 5, 1.5, angin * 0.03 * (1 + (i % 3) * 0.4), 0); k.a = Math.max(-1.25, Math.min(1.25, k.a)); ribut += Math.abs(k.v) + Math.abs(k.w); });
    // dua kaleng yang berdampingan saling membentur, tidak saling tembus
    for (let i = 0; i < KALENG.length; i += 2) { const a = this.kaleng[i], b = this.kaleng[i + 1], dekat = b.a - a.a + 0.05; const sela = (KALENG[i + 1][0] - KALENG[i][0]) * (this.D - CAGAK.mundur); if (dekat > (sela + 0.02) / 0.13 || Math.abs(a.v - b.v) > 3.2) { if (dekat > (sela + 0.02) / 0.13) { const u = (dekat - (sela + 0.02) / 0.13) / 2; a.a += u; b.a -= u; [a.v, b.v] = [b.v * 0.6, a.v * 0.6]; } this.klontang(Math.min(1, Math.abs(a.v - b.v) / 7), i); } }
    this.bunyi -= dt; this.diam = this.dipakai || ribut > 0.9 ? 0 : this.diam + dt; if (this.diam > 1.5 && d > 14 && (this.lagi = (this.lagi + 1) % 3)) return; this.tulis();
  }
  private klontang(keras: number, i: number) {
    if (this.bunyi > 0 || keras < 0.12) return; this.bunyi = 0.055 + Math.random() * 0.06; const pos = { x: this.g.position.x + Math.sin(this.di.rot) * this.D * 0.5, y: 0.8, z: this.g.position.z + Math.cos(this.di.rot) * this.D * 0.5 }, a = Math.random() * 0.16;
    mainkan('koin', { pos, ref: 4, vol: 0.5 * keras, laju: 0.42 + i * 0.05 + a }); mainkan('klik', { pos, ref: 4, vol: 0.55 * keras, laju: 0.62 + i * 0.06 + a });
  }
  private taruh(k: number, m: THREE.Matrix4) {
    const { awal, n, p, q } = this.bagian[k], P = this.mesh.geometry.attributes.position.array as Float32Array, N = this.mesh.geometry.attributes.normal.array as Float32Array, e = m.elements;
    for (let i = 0; i < n * 3; i += 3) { const x = p[i], y = p[i + 1], z = p[i + 2], a = q[i], b = q[i + 1], c = q[i + 2], j = awal * 3 + i; P[j] = e[0] * x + e[4] * y + e[8] * z + e[12]; P[j + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; P[j + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; N[j] = e[0] * a + e[4] * b + e[8] * c; N[j + 1] = e[1] * a + e[5] * b + e[9] * c; N[j + 2] = e[2] * a + e[6] * b + e[10] * c; }
  }
  private tulis() {
    const c = this.condong, zc = this.D - CAGAK.mundur, atas = A.set(0, CAGAK.y - 0.055, zc), leher = B.copy(LEHER); Q.setFromEuler(E.set(c.a, c.b * 0.6, c.b * 0.5)); M.makeRotationFromQuaternion(Q).setPosition(C.set(0, DASAR, 0).applyQuaternion(Q).negate().add(T.set(0, DASAR, 0))); leher.applyMatrix4(M); this.taruh(0, M);
    // bentangnya melendut kalau kendur, lurus kalau ditarik. Sesudah cagak: menggantung, atau lurus ke tangan
    const p = this.titik, turun = (0.2 - 0.17 * Math.min(1, this.tarik)) * Math.min(1, zc / 3.4); for (let i = 0; i < RUAS; i++) { const u = i / (RUAS - 1); p[i].lerpVectors(leher, atas, u); p[i].y -= turun * 4 * u * (1 - u); }
    const h = this.gagang ? this.ujung.copy(this.gagang) : this.ujung.set(0, CAGAK.y + GAGANG_DIAM.y, zc + GAGANG_DIAM.z), luwes = Math.min(0.06, Math.max(0, 0.36 - h.distanceTo(atas)) * 0.5); for (let i = 0; i < EKOR; i++) { const u = (i + 1) / EKOR; p[RUAS + i].lerpVectors(atas, h, u); p[RUAS + i].z += Math.sin(u * Math.PI) * (this.gagang ? 0 : 0.03); p[RUAS + i].y -= Math.sin(u * Math.PI) * luwes * (this.gagang ? 1 : 0); }
    KALENG.forEach(([u], i) => { const k = this.kaleng[i], f = u * (RUAS - 1), j = Math.floor(f); C.lerpVectors(p[j], p[j + 1], f - j); Q.setFromEuler(E.set(-k.a, i * 1.7, k.b, 'ZXY')); this.taruh(1 + i, M.makeRotationFromQuaternion(Q).setPosition(C)); });
    this.taruh(1 + KALENG.length, M.makeTranslation(h.x, h.y, h.z)); const P = this.mesh.geometry.attributes.position, N = this.mesh.geometry.attributes.normal, n = p.length;
    for (let i = 0; i < n; i++) { T.subVectors(p[Math.min(n - 1, i + 1)], p[Math.max(0, i - 1)]).normalize(); N1.set(1, 0, 0).addScaledVector(T, -T.x).normalize(); N2.crossVectors(T, N1); for (let s = 0; s < SEGI; s++) { const a = (s / SEGI) * 6.2832, x = Math.cos(a), y = Math.sin(a); C.set(0, 0, 0).addScaledVector(N1, x).addScaledVector(N2, y); N.setXYZ(this.tali + i * SEGI + s, C.x, C.y, C.z); P.setXYZ(this.tali + i * SEGI + s, p[i].x + C.x * R_TALI, p[i].y + C.y * R_TALI, p[i].z + C.z * R_TALI); } }
    P.needsUpdate = N.needsUpdate = true;
  }
}
