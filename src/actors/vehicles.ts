import { hemat } from '../render/kualitas';
import * as THREE from 'three';
import { nightMat, soft } from '../core/materials';
import { Villager } from './villager';
import type { Look } from './character';
import type { Dudukan } from './rig';
import { PENGENDARA, WARGA, type Pengendara } from './warga';
import { Rakit, type Cat } from '../core/rakit';
import { ASPAL, DESA, JALAN_BARAT, JALAN_TIMUR, RAYA, type P2 } from '../world/layout';
import { dalamLubang } from '../world/rusak.ts';
import { dekatDi, titikPada, type Jalur } from '../world/jalur.ts';
import { Loop } from '../core/audio';
import { Sopir, sekitar, ujungJalan, type Akibat } from './sopir.ts';
import { MOBIL, MOTOR, bentukHelm, bentukMobil, bentukMotor, letakRoda, teksturKendaraan, type Bentuk, type Jenis, type V3 } from './bentukKendaraan';
import { KOKPIT, SETIR, sumbuSetir } from './isiMobil';
import { pasangKaca } from './kacaKendaraan';
import { PUTAR_SETIR, Pengemudi, SOPIR } from './pengemudi';

const jepit = THREE.MathUtils.clamp, putaran = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** Mendekat secara halus dengan laju `r` per detik, sama hasilnya di fps berapa pun. */
const dekati = (v: number, ke: number, r: number, dt: number) => v + (ke - v) * (1 - Math.exp(-dt * r));
let bahan: THREE.MeshToonMaterial | null = null, bahanParkir: THREE.MeshToonMaterial | null = null;
// dibuat saat pertama dipakai, karena tulisannya menunggu font. Yang diparkir tidak bertulang, jadi bahannya sendiri
const catKendaraan = () => (bahan ??= soft({ vertexColors: true, map: teksturKendaraan(), shadowSide: THREE.FrontSide })), catParkir = () => (bahanParkir ??= catKendaraan().clone());
/** Kendaraan yang sama bentuk dan warnanya memakai satu geometri. */
const simpanan = new Map<string, Bentuk>();
function bentuk(jenis: Jenis, warna: number, ragam: number) {
  const k = `${jenis},${warna},${ragam}`; let u = simpanan.get(k); if (u) return u;
  u = jenis === 'motor' ? bentukMotor(warna, { ragam }) : bentukMobil(jenis, warna);
  for (const g of [u.geo, u.kaca]) {
    const b = g.attributes.bagian, n = b.count, i4 = new Uint8Array(n * 4), w4 = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { i4[i * 4] = b.getX(i); w4[i * 4] = 255; }
    g.deleteAttribute('bagian'); g.setAttribute('skinIndex', new THREE.BufferAttribute(i4, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(w4, 4, true)); g.computeBoundingSphere();
  }
  simpanan.set(k, u); return u;
}

/** Bohlam lampu depan dan belakang yang ikut badan, dan sorotnya di aspal yang tetap rata. Hanya terlihat saat malam (nightMat). */
function sorot(kiri: number, y: number, z: number, [ex, ey, ez]: V3) {
  const r = new Rakit(), aspal = new Rakit(), jauh = z + 7.5, lampu: Cat = 0xffe2a0;
  for (const s of kiri ? [-1, 1] : [0]) {
    r.bola(0.11, s * kiri, y, z + 0.05, lampu, [1, 1, 0.4]); r.bola(kiri ? 0.09 : 0.06, s * ex, ey, ez - 0.04, 0xd01a10, [1, 1, 0.3]);
    const g = new THREE.CircleGeometry(1, 24, 0, 6.2832).rotateX(-Math.PI / 2), hangat = new THREE.Color(0xffd48a);
    // titik tengah terang, tepinya hitam (tidak menambah cahaya)
    aspal.tambah(g, (x, _y, w, c) => { const t = Math.hypot((x - s * kiri) / 1.3, (w - (z + jauh) / 2) / 3.7); c.copy(hangat).multiplyScalar(0.34 * Math.max(0, 1 - t)); }, [s * kiri, 0.02, (z + jauh) / 2], [0, 0, 0], [1.3, 1, 3.7]);
  }
  return [r, aspal].map((q) => new THREE.Mesh(q.jadi(), nightMat));
}
/** Tinggi titik ayun badan dari tanah. */
const AYUN = 0.35, SUMBU = new THREE.Vector3(0, Math.cos(MOTOR.garpu), -Math.sin(MOTOR.garpu)), LEHER = new THREE.Vector3(...MOTOR.leher), Q0 = new THREE.Quaternion(), V0 = new THREE.Vector3();

/** Pengendara motor: tangannya ikut setang, badannya mengimbangi tikungan dan rem, dan kepalanya menoleh. Helmnya menyatu dengan mesh warga, jadi tidak menambah perintah gambar. */
class Penunggang extends Villager {
  private d: Dudukan = { pinggul: new THREE.Vector3(), condong: 0.1, tegak: 0, goyang: 0, tengok: 0, telapak: { L: new THREE.Vector3(), R: new THREE.Vector3() }, jinjit: { L: 0, R: 0 }, datar: { L: 0, R: 0 }, pegang: { L: new THREE.Vector3(), R: new THREE.Vector3() }, kepal: 1 };
  private lirik = 0; private jeda = 1 + Math.random() * 3; private ukuran: number;
  constructor(look: Look, helm: number, private bonceng: boolean) { super(look); this.ukuran = look.size ?? 1; this.pasangHelm(helm); this.dudukan = this.d; if (bonceng) this.d.kepal = 0.45; else this.d.gagang = new THREE.Vector3(...MOTOR.arahGagang); }
  /** Titik helm ditambahkan ke mesh warga dan diikat ke tulang leher. Versi jauhnya tetap ada di belakang indeks yang sama. */
  private pasangHelm(warna: number) {
    const m = this.mesh, g = m.geometry; this.root.updateMatrixWorld(true); const p = this.root.worldToLocal(this.pusatKepala(new THREE.Vector3())).toArray() as V3, h = bentukHelm([p[0], p[1], p[2]], warna);
    (m.onBeforeShadow as () => void)(); const penuh = g.drawRange.start, ringkas = g.drawRange.count, n = g.attributes.position.count, nh = h.attributes.position.count, leher = m.skeleton.bones.findIndex((b) => b.name === 'leher');
    const gabung = (nama: string, isi: (i: number) => number[]) => { const a = g.attributes[nama] as THREE.BufferAttribute, l = a.itemSize, q = new (a.array.constructor as new (n: number) => THREE.TypedArray)((n + nh) * l); q.set(a.array); for (let i = 0; i < nh; i++) q.set(isi(i), (n + i) * l); g.setAttribute(nama, new THREE.BufferAttribute(q, l, a.normalized)); };
    const P = h.attributes.position, N = h.attributes.normal, C = h.attributes.color;
    gabung('position', (i) => [P.getX(i), P.getY(i), P.getZ(i)]); gabung('normal', (i) => [N.getX(i) * 127, N.getY(i) * 127, N.getZ(i) * 127, 0]); gabung('uv', () => [(600.5 / 1024) * 65535, (970.5 / 1024) * 65535]);
    gabung('color', (i) => [C.getX(i) * 65535, C.getY(i) * 65535, C.getZ(i) * 65535, 0]); gabung('skinIndex', () => [leher, 0, 0, 0]); gabung('skinWeight', () => [255, 0, 0, 0]);
    const lama = g.index!.array, hi = Array.from(h.index!.array, (i) => i + n), d = new Uint16Array(penuh + ringkas + hi.length * 2); d.set(lama.subarray(0, penuh)); d.set(hi, penuh); d.set(lama.subarray(penuh, penuh + ringkas), penuh + hi.length); d.set(hi, penuh + hi.length + ringkas); g.setIndex(new THREE.BufferAttribute(d, 1));
    const a = penuh + hi.length, b = ringkas + hi.length; m.onBeforeShadow = () => g.setDrawRange(a, b); m.onAfterShadow = m.onBeforeRender = () => (this['far'] ? g.setDrawRange(a, b) : g.setDrawRange(0, a));
  }
  /** `miring` = miring motor (kiri positif), `belok` = arah setang, `rem` = dorongan ke depan, `lihat` = arah yang menarik perhatian, atau null. */
  ikut(dt: number, k: { miring: number; belok: number; rem: number; naik: number; lihat: number | null; setang: THREE.Quaternion }) {
    const { d, bonceng } = this, u = 1 / this.ukuran, jok = bonceng ? MOTOR.jok.belakang : MOTOR.jok.depan, pijak = bonceng ? MOTOR.pijak.belakang : MOTOR.pijak.depan;
    if ((this.jeda -= dt) < 0) { this.jeda = 1.2 + Math.random() * 3.5; this.lirik = Math.random() < 0.45 ? 0 : (Math.random() - 0.5) * (bonceng ? 1.8 : 1.1); }
    d.tengok = dekati(d.tengok, jepit(k.lihat ?? this.lirik * 0.7 + k.belok * 1.6, -1, 1), 4.5, dt); d.condong = dekati(d.condong, (bonceng ? 0.06 : 0.13) + k.rem, bonceng ? 7 : 11, dt);
    // badan sedikit lebih tegak daripada motornya, dan pinggul bergeser ke dalam tikungan
    d.tegak = dekati(d.tegak, k.miring * (bonceng ? 0.3 : 0.42), bonceng ? 6 : 10, dt); d.pinggul.set(k.miring * 0.05, jok[1] + 0.075 + k.naik, jok[2]).multiplyScalar(u);
    for (const s of [1, -1]) {
      const n = s > 0 ? 'L' : 'R'; d.telapak[n].set(s * pijak[0], pijak[1], pijak[2] + 0.01).multiplyScalar(u);
      if (bonceng) d.pegang[n].set(s * 0.142, jok[1] + 0.17, MOTOR.jok.depan[2] + 0.02).multiplyScalar(u); else d.pegang[n].set(s * MOTOR.gagang[0], MOTOR.gagang[1], MOTOR.gagang[2]).sub(LEHER).applyQuaternion(k.setang).add(LEHER).multiplyScalar(u);
    }
    this.update(dt, 'duduk');
  }
}

/** Mas Yanto di motor ojeknya. Rambutnya dipendekkan supaya tidak menembus helm. */
export const YANTO: Pengendara = { look: { ...WARGA.yanto, style: 'cepak' }, helm: 0xd8483a };
/** Keadaan jalan pada satu frame. `putar` = laju belok (radian per detik, kiri positif), `lubang(x, z)` = dalamnya lubang di titik kendaraan, `naik` = perubahan tinggi tanah, `lihat` = arah yang dilirik pengendara. */
export interface Jalan { putar?: number; lubang?: (x: number, z: number) => number; naik?: number; lihat?: number | null; /** Pengendara tidak digerakkan karena terlalu jauh. */ jauh?: boolean; /** Sudut setang dari pemain; kosong = dihitung dari `putar`. */ setir?: number }
/** Pegas teredam untuk ayunan badan. */
class Pegas { x = 0; v = 0; constructor(private kaku: number, private redam: number) {} maju(dt: number, ke: number) { const n = Math.ceil(dt / 0.017), h = dt / n; for (let i = 0; i < n; i++) { this.v += (this.kaku * this.kaku * (ke - this.x) - 2 * this.redam * this.kaku * this.v) * h; this.x += this.v * h; } return this.x; } }

/** Satu kendaraan yang bisa bergerak: satu mesh bertulang (badan, setang, roda), ditambah lampu yang hanya digambar saat malam. Panggil `maju` tiap frame; letak dan arah `g` diatur pemakainya. */
export class Kendaraan {
  readonly g = new THREE.Group(); readonly orang: Penunggang[] = []; /** Sopir mobil. Hanya digambar dan digerakkan dari dekat. */ readonly pengemudi: Pengemudi | null = null;
  /** Ikut mengayun dan miring. Yang dipasang di sini memakai koordinat kendaraan. */
  readonly badan = new THREE.Group();
  private tulang: THREE.Bone[]; private rangka: THREE.Skeleton; private roda: V3[]; private motor: boolean; /** Putaran setang di sumbu garpunya. */ readonly setang = new THREE.Quaternion();
  private sumbu = new THREE.Vector3(); private angguk: Pegas; private oleng: Pegas; private lambung: Pegas; private laju: number | null = null; private gas = 0; private belok = 0; private miring = 0; private putar = 0; /** Jarak yang sudah ditempuh. */ private jejak = Math.random() * 90; private t = Math.random() * 9;
  /** `ke` = pengendaranya; null = tanpa pengendara, untuk motor yang dinaiki pemain. */
  constructor(readonly jenis: Jenis, warna: number, ke: number | Pengendara | null = 0) {
    const motor = (this.motor = jenis === 'motor'), ragam = typeof ke === 'number' ? ke : 0, rupa = bentuk(jenis, warna, motor ? ragam : 0), { geo } = rupa; this.roda = letakRoda(jenis);
    const T = (this.tulang = Array.from({ length: motor ? 5 : 7 }, () => new THREE.Bone())), [akar, badan] = T; this.g.add(akar); akar.add(badan); badan.position.y = AYUN; this.badan.position.y = -AYUN; badan.add(this.badan);
    if (motor) { badan.add(T[2]); T[2].position.set(LEHER.x, LEHER.y - AYUN, LEHER.z); T[2].add(T[3]); T[3].position.set(0, MOTOR.r, MOTOR.depan).sub(LEHER); akar.add(T[4]); T[4].position.set(...this.roda[1]); }
    else this.roda.forEach((p, i) => { akar.add(T[2 + i]); T[2 + i].position.set(...p); T[2 + i].rotation.order = 'YXZ'; });
    if (!motor) { badan.add(T[SETIR]); const [x, y, z] = KOKPIT[jenis as 'angkot'].setir; T[SETIR].position.set(x, y - AYUN, z); this.sumbu.set(...sumbuSetir(KOKPIT[jenis as 'angkot'])); if (ke !== null) this.badan.add((this.pengemudi = new Pengemudi(jenis as 'angkot')).g); }
    this.angguk = new Pegas(motor ? 9 : 8, 0.3); this.oleng = new Pegas(7.5, 0.28); this.lambung = new Pegas(motor ? 15 : 12, 0.25);
    this.g.updateMatrixWorld(true); this.rangka = new THREE.Skeleton(T); const m = new THREE.SkinnedMesh(geo, catKendaraan()); m.bind(this.rangka, new THREE.Matrix4()); m.castShadow = m.receiveShadow = true; m.boundingSphere = geo.boundingSphere!.clone(); m.boundingSphere.radius += 0.25; this.g.add(m);
    const o = this.pengemudi; pasangKaca(m, rupa, (d, dekat) => { if (o) { o.g.visible = dekat; o.v.detail(d); o.v.mesh.castShadow = false; } });
    if (motor) {
      const p = typeof ke === 'number' ? PENGENDARA[ke % PENGENDARA.length] : ke; if (p) for (const q of [p, p.bonceng]) if (q) { const v = new Penunggang(q.look, q.helm, q !== p); this.badan.add(v.root); this.orang.push(v); }
      const [bohlam, cahaya] = sorot(0, 0.95, 0.5, [0, 0.775, -0.91]); badan.add(bohlam); bohlam.position.y = -AYUN; this.g.add(cahaya);
    } else { const b = MOBIL[jenis], [bohlam, cahaya] = sorot(b.lampu[0], b.lampu[1], b.z[1] - 0.02, [b.ekor[0], b.ekor[1], b.z[0] - 0.03]); badan.add(bohlam); bohlam.position.y = -AYUN; this.g.add(cahaya); }
    this.maju(0, 0);
  }
  /** Lupakan gerakan sebelumnya, misalnya setelah dipindah jauh. */
  mulai() { this.laju = null; }
  maju(dt: number, laju: number, { putar = 0, lubang, naik = 0, lihat = null, jauh = false, setir }: Jalan = {}) {
    const T = this.tulang, motor = this.motor, [, badan] = T, r = this.roda[0][1]; this.t += dt;
    const a = dt > 0 && this.laju !== null ? jepit((laju - this.laju) / dt, -12, 7) : 0; this.laju = laju; this.jejak += laju * dt; this.gas = dekati(this.gas, a, 14, dt); this.putar = (this.putar + (laju * dt) / r) % (Math.PI * 2);
    // badannya mengikuti lubang di bawah tiap roda, dilebihkan sedikit supaya terlihat dari jauh, ditambah aspal yang bergelombang halus. Rodanya sendiri tetap menapak tepat di permukaan jalan
    const cepat = Math.min(1, laju / 5), dalam = this.roda.map(([x, , z]) => (lubang ? lubang(x, z) : 0)), d = this.roda.map(([x, , z], i) => dalam[i] * 1.5 + cepat * 0.0055 * (Math.sin(this.jejak * 1.13 + z * 1.13 + x) + Math.sin(this.jejak * 2.37 + z * 2.37 - x * 2))), depan = motor ? d[0] : (d[0] + d[1]) / 2, belakang = motor ? d[1] : (d[2] + d[3]) / 2, jarak = this.roda[0][2] - this.roda[this.roda.length - 1][2];
    const samping = laju * putar; if (naik) this.lambung.x -= naik * 0.65;
    const angguk = jepit(this.angguk.maju(dt, -this.gas * (motor ? 0.0085 : 0.0095) + (depan - belakang) / jarak), -0.14, 0.14), oleng = motor ? 0 : jepit(this.oleng.maju(dt, samping * 0.016 + (d[1] + d[3] - d[0] - d[2]) * -0.35), -0.09, 0.09), getar = motor ? 0.0016 : 0.0011;
    const lambung = jepit(this.lambung.maju(dt, -(depan + belakang) / 2 - (motor ? Math.max(0, -this.gas) * 0.001 : 0)), -0.055, 0.05) + Math.sin(this.t * 61) * getar * (1 - cepat * 0.6);
    // roda depan berbelok sesuai lingkarannya, dan motor rebah ke dalam tikungan
    this.belok = dekati(this.belok, laju > 0.4 ? jepit(Math.atan((jarak * putar) / Math.max(laju, 1.2)) * (motor ? 1.5 : 2), -0.55, 0.55) : this.belok, 9, dt); this.miring = dekati(this.miring, motor ? jepit(Math.atan(samping / 9.8) * 1.35, -0.46, 0.46) : 0, 7, dt);
    if (setir !== undefined) this.belok = setir;
    T[0].rotation.z = -this.miring; T[0].position.y = motor ? 0.046 * (1 - Math.cos(this.miring)) : 0; badan.position.y = AYUN + lambung; badan.rotation.set(angguk, 0, oleng);
    if (motor) {
      T[2].quaternion.copy(this.setang.setFromAxisAngle(SUMBU, this.belok));
      // roda depan tetap menapak walau badannya naik turun: garpunya memendek dan memanjang
      V0.set(0, MOTOR.r - dalam[0], MOTOR.depan); V0.y -= AYUN + lambung; V0.applyQuaternion(Q0.setFromEuler(badan.rotation).invert()); V0.y -= LEHER.y - AYUN; V0.z -= LEHER.z; T[3].position.copy(V0); T[3].rotation.x = this.putar; T[4].position.y = MOTOR.r - dalam[1]; T[4].rotation.x = this.putar;
      if (!jauh) for (const o of this.orang) o.ikut(dt, { miring: this.miring, belok: this.belok, rem: jepit(-this.gas * 0.022, -0.1, 0.2) + angguk * 0.5, naik: jepit(this.lambung.v * 0.018, -0.012, 0.02), lihat, setang: this.setang });
    } else this.roda.forEach(([, y], i) => { const q = T[2 + i]; q.position.y = y - dalam[i]; q.rotation.set(this.putar, i < 2 ? this.belok : 0, 0); });
    const o = this.pengemudi; if (!motor) { T[SETIR].quaternion.setFromAxisAngle(this.sumbu, this.belok * PUTAR_SETIR); if (o?.g.visible) o.maju(dt, this.belok, this.gas, putar, lihat); }
  }
  buang() { this.g.removeFromParent(); this.rangka.dispose(); this.pengemudi?.buang(); }
}
export const makeVehicle = (kind: Jenis, warna: number, ke: number | Pengendara = 0) => new Kendaraan(kind, warna, ke);

// ---------- kendaraan parkir ----------
/** Setang motor yang diparkir menengok ke kiri. */
const PARKIR = { setang: 0.42, mobil: 0.16 };
/** Kendaraan yang diparkir, tanpa pengendara: badan dan roda dalam satu mesh, ditambah kaca beningnya dari dekat. Motornya bertumpu di standar samping. `mat` = bahan sendiri, misalnya supaya bisa ditandai. */
export function kendaraanParkir(kind: Jenis, warna: number, ragam = 0, mat: THREE.Material = catParkir()) {
  const motor = kind === 'motor', rupa = motor ? bentukMotor(warna, { standar: true, ragam }) : bentukMobil(kind, warna, false), roda = letakRoda(kind), M = () => new THREE.Matrix4();
  const belok = motor ? M().makeTranslation(LEHER).multiply(M().makeRotationAxis(SUMBU, PARKIR.setang)).multiply(M().makeTranslation(LEHER.clone().negate())) : null, miring = M().makeRotationZ(motor ? -MOTOR.miring : 0);
  const per = [0, 1, 2, 3, 4, 5, 6].map((b) => { if (motor) return b === 2 || b === 3 ? miring.clone().multiply(belok!) : miring; if (b !== 2 && b !== 3) return M(); const p = new THREE.Vector3(...roda[b - 2]); return M().makeTranslation(p).multiply(M().makeRotationY(PARKIR.mobil)).multiply(M().makeTranslation(p.negate())); });
  for (const geo of [rupa.geo, rupa.kaca]) { const { position: P, normal: N, bagian: B } = geo.attributes, v = new THREE.Vector3(); for (let i = 0; i < P.count; i++) { const m = per[B.getX(i)]; v.fromBufferAttribute(P, i).applyMatrix4(m); P.setXYZ(i, v.x, v.y, v.z); v.fromBufferAttribute(N, i).transformDirection(m); N.setXYZ(i, v.x, v.y, v.z); } geo.deleteAttribute('bagian'); }
  return tiruParkir(rupa, mat);
}
/** Mesh lain dari kendaraan terparkir yang bentuknya sama. */
function tiruParkir(rupa: Bentuk, mat: THREE.Material) { const m = new THREE.Mesh(rupa.geo, mat); m.castShadow = m.receiveShadow = true; pasangKaca(m, rupa); return m; }
export const kembarParkir = (m: THREE.Mesh) => tiruParkir({ geo: m.geometry, kaca: (m.getObjectByName('kaca') as THREE.Mesh).geometry }, m.material as THREE.Material);
/**
 * Motor terparkir untuk tempat seseorang nongkrong, digambar sekali dan tidak bergerak. Asalnya di tanah di antara kedua roda, depan = +z.
 *
 * Duduk santai mengangkang, kaki kiri di tanah, tangan di paha:
 *   const m = motorParkir(0x2b7a5c), v = new Villager(WARGA.yanto); m.g.add(v.root); v.dudukan = m.santai; // tiap frame: v.update(dt, 'duduk')
 * Kepala dan badannya boleh digerakkan lewat m.santai.tengok, .condong, dan .goyang.
 *
 * Duduk menyamping menghadap ke kiri motor, kaki menggantung: m.menyamping.add(v.root), lalu tiap frame v.santai(dt).
 */
export function motorParkir(warna: number, ragam = 0) {
  const g = new THREE.Group(); g.add(kendaraanParkir('motor', warna, ragam));
  const di = ([x, y, z]: V3) => new THREE.Vector3(x, y, z).applyAxisAngle(new THREE.Vector3(0, 0, 1), -MOTOR.miring), jok = di(MOTOR.jok.depan), kanan = di([-MOTOR.pijak.depan[0], MOTOR.pijak.depan[1], MOTOR.pijak.depan[2]]);
  const santai: Dudukan = { pinggul: jok.clone().add(new THREE.Vector3(0, 0.075, 0)), condong: 0.12, tegak: 0, goyang: 0, tengok: 0, telapak: { L: new THREE.Vector3(0.36, 0, 0.1), R: kanan }, jinjit: { L: 0, R: 0 }, datar: { L: 0, R: 0 }, pegang: { L: new THREE.Vector3(jok.x + 0.17, jok.y + 0.13, 0.14), R: new THREE.Vector3(jok.x - 0.17, jok.y + 0.15, 0.12) } };
  const menyamping = new THREE.Group(); menyamping.position.set(jok.x + 0.03, jok.y - 0.72, jok.z - 0.12); menyamping.rotation.y = Math.PI / 2; g.add(menyamping);
  return { g, /** Titik di permukaan jok pengemudi. */ jok, santai, menyamping };
}

// Lintasan kendaraan: lengkung jalan desa, lalu lurus lewat jembatan dan pasar. Kedua ujungnya di luar batas peta, di balik rumpun bambu.
// s = 0 tetap di awal jalan desa, jadi bagian barat yang di luar peta bernilai negatif.
const LINTASAN: Jalur = (() => {
  const B = JALAN_BARAT, T = JALAN_TIMUR, balik = (a: number[], k = 1) => a.slice(1).reverse().map((v) => v * k);
  const x = [...balik(B.x), ...DESA.x], z = [...balik(B.z), ...DESA.z], s = [...balik(B.s, -1), ...DESA.s], ax = [...balik(B.ax, -1), ...DESA.ax], az = [...balik(B.az, -1), ...DESA.az];
  for (let q = Math.ceil(x[x.length - 1]) + 1; q <= T.x[0]; q++) { s.push(s[s.length - 1] + q - x[x.length - 1]); x.push(q); z.push(0); ax.push(1); az.push(0); }
  const s0 = s[s.length - 1]; for (let i = 1; i < T.x.length; i++) { x.push(T.x[i]); z.push(T.z[i]); s.push(s0 + T.s[i]); ax.push(T.ax[i]); az.push(T.az[i]); }
  return { nama: 'lintasan', lebar: DESA.lebar, jenis: 'aspal', x, z, s, ax, az, panjang: s[s.length - 1] };
})();
const LAJUR = 1.4, MULA = LINTASAN.s[0], /** s di pangkal RAYA. */ S_RAYA = dekatDi(LINTASAN, RAYA.x[0], 0).s;
/** Tinggi permukaan jalan: aspal desa, dek jembatan (x 60,5 sampai 83,5), lalu aspal di timur kali. Peralihannya landai. */
const tinggiJalan = (x: number) => { const m = THREE.MathUtils.smoothstep; return 0.075 + 0.015 * m(x, 59.5, 60.5) - 0.04 * m(x, 83.5, 84.5); };

/** Dalamnya lubang aspal di lintasan, `sisi` meter di kanan garis tengah. */
function lubangJalan(s: number, sisi: number) { return s < 0 || s > S_RAYA + ASPAL[1].sampai ? 0 : s < ASPAL[0].sampai ? dalamLubang(0, s, sisi, ASPAL[0].utuh) : dalamLubang(1, s - S_RAYA, sisi, ASPAL[1].utuh); }

/** Zebra cross dalam jarak dari awal lintasan. */
export const ZEBRA = [...ASPAL[0].zebra, ...ASPAL[1].zebra.map((q) => S_RAYA + q)];
/** Menunggu di tepi zebra selama ini tanpa melangkah (detik): kendaraan boleh lewat lagi, tapi pelan. */
const TUNGGU_ZEBRA = 4, KEBAL = 2.5;
/** Letak di jalan raya, `s` meter dari awal dan `x` meter ke samping. */
export const diJalanRaya = (s: number, x: number) => { const t = titikPada(LINTASAN, s); return { x: t.x - t.az * x, z: t.z + t.ax * x }; };

/** Tempat menaruh kendaraan yang dipinggirkan warga: di luar aspal, sejajar jalan. */
export function tepiJalan(x: number, z: number, kosong: (x: number, z: number) => boolean) {
  const { s } = dekatDi(LINTASAN, x, z); for (const j of [3.6, 4.2, 5]) for (const k of [0, 2, -2, 4, -4, 7, -7]) for (const n of [1, -1]) { const q = diJalanRaya(s + k, n * j), t = titikPada(LINTASAN, s + k); if (kosong(q.x, q.z)) return { ...q, yaw: Math.atan2(t.ax, t.az) }; }
  return null;
}
interface Mobilitas { k: Kendaraan; look: Look; jenis: Jenis; motor: boolean; dir: number; u: number; sopir: Sopir; max: number; mesin: Loop; nada: number; yaw: number | null; putar: number; fase: number; hilang?: boolean; antre: number | null }
/** Pemain menurut lalu lintas: letak, laju (m/detik), dan lingkaran badannya [dx, dz, jari-jari]. */
export interface Penyeberang { x: number; z: number; vx: number; vz: number; lingkar: [number, number, number][]; naik: boolean }
/** Yang terjadi di jalan pada satu frame. */
export interface Kejadian {
  klakson?: { pos: THREE.Vector3; motor: boolean; panjang: boolean };
  /** Sopirnya bicara. */ kata?: { jenis: Jenis; apa: 'omel1' | 'omel2' | 'omel3' | 'makasih' | 'nyaris' };
  /** Farel harus keluar dari badan kendaraan. */ dorong?: { x: number; z: number };
  tabrak?: { akibat: Akibat; /** Arah terlemparnya. */ arah: { x: number; z: number }; laju: number; jenis: Jenis; g: THREE.Group; look: Look; /** Yang terlihat menaikinya. */ orang: THREE.Object3D[] };
}
export class Traffic {
  /** Jalan dikosongkan selama adegan pembuka; kendaraannya muncul lagi setelah jauh dari pemain. */
  sepi = false; /** Warga yang sedang menyeberang: semua kendaraan berhenti di depannya. */ pejalan: P2[] = []; /** Hanya lajur ke arah ini yang dikosongkan. */ kosong: 1 | -1 | 0 = 0;
  /** Kendaraan yang menabrak berhenti sampai ini dimatikan. */ beku = false; private penabrak: Mobilitas | null = null;
  private cars: Mobilitas[] = []; private zebraT = 0; private diZebra = false; private kebal = 0;
  constructor(scene: THREE.Scene) {
    let motor = 0; const list: [Jenis, number, number, number][] = [['angkot', 0x2f9e6b, -60, 1], ['motor', 0xd8322c, -10, 1], ['keluarga', 0xe4e2da, 90, 1], ['angkot', 0x3f7fd0, 210, 1], ['motor', 0x2d5fb5, 290, 1], ['motor', 0x3b3e46, 20, -1], ['angkot', 0x2f9e6b, 130, -1], ['sedan', 0xa52f2a, 230, -1], ['motor', 0xe88b2c, 300, -1]];
    for (const [jenis, c, x, dir] of list) {
      const m = jenis === 'motor', look = m ? PENGENDARA[motor % PENGENDARA.length].look : SOPIR[jenis as 'angkot'], k = makeVehicle(jenis, c, m ? motor++ : 0), max = m ? 9 : jenis === 'angkot' ? 7 : 8, sopir = jenis === 'motor' ? new Sopir(0.95, 0.35, 1.7, max) : new Sopir(MOBIL[jenis].z[1], MOBIL[jenis].w + 0.02, LAJUR * 2, max); scene.add(k.g);
      this.cars.push({ k, look, jenis, motor: m, dir, u: dekatDi(LINTASAN, x, 0).s, antre: null, sopir, max, mesin: new Loop(m ? 'motor' : jenis === 'angkot' ? 'angkot' : 'mobil', { ref: m ? 5 : 6 }), nada: 0.95 + (this.cars.length % 4) * 0.035, yaw: null, putar: 0, fase: this.cars.length * 1.7 });
    }
    this.update(0, null);
  }
  /** Tidak ada kendaraan yang sudah terlalu dekat dari titik ini. `jalanKaki` = yang sudah berhenti di depannya sedang memberi jalan, jadi boleh menyeberang. */
  lengang(q: P2, jalanKaki = false) { const s = dekatDi(LINTASAN, q.x, q.z).s; return this.cars.every((c) => { const a = (s - c.u) * c.dir; return c.hilang || c.antre !== null || (jalanKaki && c.sopir.v < 0.15 && a > c.sopir.P + 0.3) || a < -4 || a > 6 + c.sopir.v * 2.2; }); }
  /** Ada kendaraan yang badannya sedang tepat di titik ini, misalnya berhenti karena Farel di jalan. */
  ditempati(q: P2) { const s = dekatDi(LINTASAN, q.x, q.z).s; return this.cars.some((c) => !c.hilang && c.antre === null && Math.abs(s - c.u) < c.sopir.P + 0.25); }
  /** Jarak ke kendaraan di depan `q` yang searah dengan `yaw`. */
  depan(q: P2, yaw: number) { const s = dekatDi(LINTASAN, q.x, q.z).s, t = titikPada(LINTASAN, s), dir = t.ax * Math.sin(yaw) + t.az * Math.cos(yaw) > 0 ? 1 : -1; let m = Infinity; for (const c of this.cars) { const a = (c.u - s) * dir; if (c.dir === dir && !c.hilang && c.antre === null && a > 0) m = Math.min(m, a); } return m; }
  /** Matikan suara mesin selama pemain di dalam ruangan, karena lalu lintasnya berhenti. */
  senyap() { for (const c of this.cars) c.mesin.henti(); }
  /** `p` null = pemain tidak ada di jalan. `kebal` = ada, tapi tidak bisa tertabrak. */
  update(dt: number, p: Penyeberang | null, kebal = false): Kejadian {
    const j: Kejadian = {}; this.kebal = kebal ? Math.max(this.kebal, 0.5) : this.kebal - dt; if (!this.beku) this.penabrak = null;
    // posisi pemain dilihat dari jalan: jarak sepanjang lintasan dan seberapa jauh ke kanannya
    const pp = dekatDi(LINTASAN, p?.x ?? 9999, p?.z ?? 9999), pt = titikPada(LINTASAN, pp.s), kanan = (x: number, z: number) => x * -pt.az + z * pt.ax, lurus = (x: number, z: number) => x * pt.ax + z * pt.az;
    const sisi = p ? kanan(p.x - pp.x, p.z - pp.z) : 99, dekat = !!p && pp.jarak < 8, vs = p ? lurus(p.vx, p.vz) : 0, vx = p ? kanan(p.vx, p.vz) : 0;
    // di zebra, semua menunggu begitu ada yang berdiri di tepinya
    const zebra = dekat && Math.abs(sisi) < DESA.lebar / 2 + 1.3 ? ZEBRA.find((z) => Math.abs(z - pp.s) < 1.8) : undefined, menyeberang = zebra !== undefined && Math.abs(sisi) < DESA.lebar / 2 + 0.1;
    if (menyeberang && !this.diZebra) this.zebraT = Math.min(this.zebraT, 1); this.diZebra = menyeberang; this.zebraT = zebra === undefined ? 0 : this.zebraT + dt * (menyeberang ? 0.25 : 1); // yang sedang menyeberang ditunggu lebih lama
    const warga = this.pejalan.map((q) => dekatDi(LINTASAN, q.x, q.z).s);
    for (const c of this.cars) {
      const { g } = c.k, S = c.sopir, asal = -c.dir * LAJUR, depan = (pp.s - c.u) * c.dir, diam = this.penabrak === c;
      ujungJalan(c, this.cars, LINTASAN.panjang, Math.random, MULA) && (c.yaw = null); if (c.antre !== null) { g.visible = false; c.mesin.atur(0, 1, g.position); continue; }
      const kosong = this.sepi || this.kosong === c.dir; if (kosong) c.hilang = true;
      const f = dekat && !c.hilang && Math.abs(depan) < 24 ? { depan, samping: sisi, maju: vs * c.dir, geser: vx, naik: p!.naik, lingkar: p!.lingkar.map(([x, z, r]): [number, number, number] => [lurus(x, z) * c.dir, kanan(x, z), r]) } : null;
      const { lega, muka: dekatnya } = sekitar(c, this.cars); let muka = dekatnya;
      for (const q of warga) { const sela = (q - c.u) * c.dir - S.P - 1.2; if (sela > -1 && sela < 24 && (!muka || sela < muka[0])) muka = [Math.max(0, sela), 0]; }
      const garis = zebra === undefined || c.hilang ? null : (zebra - c.u) * c.dir - 1.9 - S.P, sopan = this.zebraT < TUNGGU_ZEBRA;
      const r = S.maju(dt, { farel: f, lajur: asal, max: diam ? 0 : c.max, gas: c.motor ? 3.4 : 2.4, zebra: sopan && garis !== null && garis < 22 && garis > -S.v * S.v / 18 ? garis : null, pelan: !sopan && garis !== null && garis < 16 && garis > -6, muka, lega });
      if (r === 'klakson' || r === 'omel1' || r === 'omel2') j.klakson = { pos: g.position, motor: c.motor, panjang: r === 'omel2' }; if (r && r !== 'klakson') j.kata = { jenis: c.jenis, apa: r };
      c.u += S.v * c.dir * dt;
      if (c.u > LINTASAN.panjang || c.u < MULA) continue;
      // motor meliuk pelan di lajurnya, jadi ikut miring dan berbelok
      const liuk = c.motor ? 0.24 : 0.05, w = c.motor ? 0.11 : 0.05, x = asal + c.dir * S.geser + liuk * Math.sin(c.u * w + c.fase), serong = liuk * w * Math.cos(c.u * w + c.fase) + S.miring;
      const t = titikPada(LINTASAN, c.u), nx = -t.az, nz = t.ax, px = t.x + nx * x, pz = t.z + nz * x, jauh = p ? Math.hypot(px - p.x, pz - p.z) : 999, yaw = Math.atan2((t.ax + nx * serong) * c.dir, (t.az + nz * serong) * c.dir);
      if (c.yaw === null) { c.k.mulai(); c.putar = 0; } else if (dt > 0) c.putar = dekati(c.putar, jepit(putaran(yaw - c.yaw) / dt, -2, 2), 8, dt); c.yaw = yaw;
      g.position.set(px, tinggiJalan(t.x), pz); if (jauh > 80 && !kosong) c.hilang = false; g.visible = !c.hilang && (jauh < Math.min(420, hemat.pandang) || !p); g.rotation.y = yaw;
      if (g.visible) {
        const arah = p ? putaran(Math.atan2(p.x - px, p.z - pz) - yaw) : 9; for (const v of c.k.orang) v.detail(jauh);
        c.k.maju(dt, S.v, { putar: c.putar, lubang: jauh < 60 ? (lx, lz) => lubangJalan(c.u + lz * c.dir, x - lx * c.dir) : undefined, lihat: jauh < 11 && Math.abs(arah) < 1.6 ? jepit(arah, -0.9, 0.9) : null, jauh: jauh > 60 && dt > 0 });
      }
      // mesin terdengar di bawah 70 m; di luar itu sumbernya dilepas
      const gas = S.v / c.max; c.mesin.atur((c.hilang ? 0 : 1) * (c.motor ? 0.9 : 0.8) * (0.55 + 0.45 * gas) * Math.max(0, Math.min(1, (72 - jauh) / 15)), (0.75 + 0.5 * gas) * c.nada, g.position);
      // badan kendaraan itu padat, dan yang masih melaju bisa menjatuhkan
      const h = f && S.sentuh({ ...f, depan: (pp.s - c.u) * c.dir }, x); if (!h) continue;
      const keluar = (a: number, b: number) => ({ x: pt.ax * a * c.dir - pt.az * b, z: pt.az * a * c.dir + pt.ax * b }); j.dorong = keluar(h.maju, h.samping);
      if (!h.akibat || this.kebal > 0) continue; this.kebal = h.akibat === 'dorong' ? 1.2 : KEBAL;
      const tepi = Math.abs(sisi - x) > 0.3 ? Math.sign(sisi - x) : Math.sign(asal), melaju = S.v > 0.4; if (h.akibat === 'luka') this.penabrak = c;
      j.tabrak = { akibat: h.akibat, arah: melaju ? keluar(0.5, tepi * 0.87) : keluar(h.maju, h.samping), laju: h.laju, jenis: c.jenis, g, look: c.look, orang: c.k.pengemudi ? [c.k.pengemudi.v.root] : c.k.orang.map((o) => o.root) }; if (h.akibat !== 'luka') j.kata = { jenis: c.jenis, apa: 'nyaris' };
    }
    return j;
  }
}
