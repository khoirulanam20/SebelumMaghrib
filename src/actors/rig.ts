import * as THREE from 'three';
import type { Pose } from './character';
import type { Bibir } from './wardrobe';
import { N } from './gerak';
import { hemat } from '../render/kualitas';
import { walkHeight } from '../world/layout';
import { Ayun } from './ayun';
import { GENGGAMAN, Jari, PEGANG, jariKasar, tulangJari, type BentukTangan, type Pipih } from './tangan';

const e = new THREE.Euler(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3a = new THREE.Quaternion(), geser = new THREE.Vector3();
/** Bahu paling tinggi saat lengan lurus ke atas (radian). */
const NAIK_BAHU = 0.42;
/** Tulang dengan sumbu putar mengikuti badan tokoh (x = kiri, y = atas, z = depan), apa pun arah tulang di file. */
export class Joint {
  private a: THREE.Quaternion; private b: THREE.Quaternion; readonly rest: THREE.Vector3; /** Putaran terakhir yang dipasang, terhadap badan. */ readonly kini = new THREE.Quaternion();
  constructor(readonly bone: THREE.Object3D, top: THREE.Object3D) {
    const inv = top.getWorldQuaternion(new THREE.Quaternion()).invert(), parent = inv.multiply(bone.parent!.getWorldQuaternion(new THREE.Quaternion()));
    this.a = parent.clone().invert(); this.b = parent.multiply(bone.quaternion); this.rest = bone.position.clone();
  }
  set(x: number, y = 0, z = 0) { this.setQ(q.setFromEuler(e.set(x, y, z, 'YXZ'))); }
  setQ(r: THREE.Quaternion) { this.kini.copy(r); this.bone.quaternion.copy(this.a).multiply(r).multiply(this.b); if (this.bahu) this.angkat(r); }
  /** Tambahkan putaran di atas pose sekarang. */
  tambah(x: number, y = 0, z = 0) { if (x || y || z) this.setQ(q2.copy(this.kini).multiply(q.setFromEuler(e.set(x, y, z, 'YXZ')))); }
  /** Diisi sendi lengan: bahunya ikut naik saat lengan melewati bahu, dan pangkal lengannya ikut pindah. `lengan` = arahnya saat menggantung, `tuas` = dari poros bahu ke pangkal lengan. */
  bahu: { j: Joint; lengan: THREE.Vector3; tuas: THREE.Vector3; s: 1 | -1; a: number } | null = null;
  private angkat(r: THREE.Quaternion) {
    const b = this.bahu!, u = Math.min(1, Math.max(0, geser.copy(b.lengan).applyQuaternion(r).y / 0.95)), a = NAIK_BAHU * u * u * (3 - 2 * u); if (a === b.a) return;
    b.a = a; b.j.set(0, 0, a * b.s); b.j.bone.updateMatrix(); this.bone.position.copy(geser.copy(b.tuas).applyQuaternion(b.j.kini).sub(b.tuas).applyQuaternion(this.a)).add(this.rest);
  }
  /** Samakan bahunya sesudah tulangnya diputar langsung, bukan lewat `set`. */
  segar() { this.kini.copy(q3a.copy(this.a).invert().multiply(this.bone.quaternion).multiply(q2.copy(this.b).invert())); if (this.bahu) this.angkat(this.kini); }
  /** Geser pose sekarang ke arah sudut ini sebanyak `w`. */
  menuju(x: number, y: number, z: number, w: number) { this.setQ(q2.copy(this.kini).slerp(q.setFromEuler(e.set(x, y, z, 'YXZ')), w)); }
}

/** Kurva berulang satu putaran langkah dari titik [fase, nilai], dibuat halus lewat semua titiknya. */
function kurva(titik: [number, number][]) {
  const n = titik.length, di = (i: number): [number, number] => { const k = Math.floor(i / n), [x, y] = titik[i - k * n]; return [x + k, y]; };
  const miring = titik.map((_, i) => { const [a, b, c] = [di(i - 1), di(i), di(i + 1)], m = (b[1] - a[1]) / (b[0] - a[0]), k = (c[1] - b[1]) / (c[0] - b[0]); return m * k <= 0 ? 0 : (2 * m * k) / (m + k); });
  return (p: number) => {
    let i = n - 1; while (i >= 0 && titik[i][0] > p) i--;
    const [x0, y0] = di(i), [x1, y1] = di(i + 1), h = x1 - x0, u = (p - x0) / h, u2 = u * u, u3 = u2 * u;
    return y0 * (2 * u3 - 3 * u2 + 1) + miring[(i + n) % n] * h * (u3 - 2 * u2 + u) + y1 * (3 * u2 - 2 * u3) + miring[(i + 1) % n] * h * (u3 - u2);
  };
}
/** Pola sendi kaki (radian) dalam satu putaran; 0 = kaki itu mulai menapak. Paha ke depan, lutut menekuk, dan kemiringan telapak (positif = tumit terangkat). */
const JALAN = {
  paha: kurva([[0, 0.52], [0.12, 0.44], [0.5, -0.38], [0.6, -0.3], [0.86, 0.6]]),
  lutut: kurva([[0, 0.16], [0.12, 0.34], [0.36, 0.16], [0.5, 0.36], [0.7, 1.1], [0.92, 0.26]]),
  telapak: kurva([[0, -0.24], [0.1, 0], [0.32, 0], [0.52, 0.55], [0.64, 0.6], [0.88, -0.2]]),
};
const LARI = {
  paha: kurva([[0, 0.6], [0.3, -0.4], [0.4, -0.42], [0.8, 0.95]]),
  lutut: kurva([[0, 0.38], [0.12, 0.62], [0.3, 0.34], [0.58, 1.65], [0.72, 1.4], [0.93, 0.42]]),
  telapak: kurva([[0, -0.05], [0.06, 0], [0.16, 0], [0.32, 0.75], [0.56, 1.25], [0.86, 0.1]]),
};
const NAPAK_JALAN = 0.5, NAPAK_LARI = 0.28;
const frac = (v: number) => v - Math.floor(v), clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), campur = (a: number, b: number, t: number) => a + (b - a) * t;

/** Letak badan di atas sepeda, di koordinat sepeda. `root` tokoh harus sama dengan `root` sepedanya. */
export interface Dudukan {
  /** Titik tengah kedua sendi paha. */
  pinggul: THREE.Vector3; condong: number; /** Miring balik supaya badan tetap tegak. */ tegak: number; goyang: number; tengok: number;
  /** Titik di bawah pangkal jari kaki, sudut angkat tumit, dan putaran telapak supaya rata dengan tanah. */
  telapak: Record<'L' | 'R', THREE.Vector3>; jinjit: Record<'L' | 'R', number>; datar: Record<'L' | 'R', number>;
  pegang: Record<'L' | 'R', THREE.Vector3>;
  /** Seberapa rapat jarinya menggenggam: 0 = terbuka, 1 = mengepal. */ kepal?: number;
  /** Arah gagang kiri dari kelingking ke jempol; tangan kanan cerminnya. Kosong = tidak ada yang digenggam. */ gagang?: THREE.Vector3;
}
/** Dari mata kaki ke titik di bawah pangkal jari, saat berdiri. */
const JARI_Z = 0.06;
/** Paling jauh lengan bawah dipilin supaya genggamannya searah gagang; lebih dari ini kain di sikunya terlihat terperas. */
const PILIN = 1.35;
/** Adegan jatuh: [waktu, tinggi pinggul (1 = berdiri), condong badan, arah paha, tekuk lutut, telapak, arah lengan, lengan terbuka, siku]. Sudut paha dan lengan terhadap dunia. */
const JATUH = [
  [0, 1.15, 0.35, -0.9, 1.1, 0.2, -2.1, 0.5, -0.4], [0.2, 0.3, -0.25, -1.6, 0.7, 0.2, 0.2, 0.7, -0.3], [0.25, 0.22, -0.35, -1.75, 0.55, 0.25, 0.6, 0.35, -0.1],
  [0.62, 0.22, -0.3, -1.75, 0.6, 0.25, 0.6, 0.35, -0.1], [0.8, 0.5, 0.6, -1.7, 2.25, -0.55, -0.6, 0.25, -0.5], [1, 1, 0, 0, 0, 0, 0, 0.1, -0.12],
];
const q3 = new THREE.Vector3(), vec = () => new THREE.Vector3(), qua = () => new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0);
const basis = (d: THREE.Vector3, n: THREE.Vector3, out: THREE.Quaternion) => { const x = vec().copy(n).addScaledVector(d, -n.dot(d)).normalize(); return out.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, d, vec().crossVectors(x, d))); };

/** Bentuk sederhana kepala, dada, dan panggul, di koordinat sendinya, untuk menahan tangan di permukaannya. Diukur dari modelnya; `tegak` = setengah tinggi bagian yang lurus. */
const CONDONG = new THREE.Euler();
const PADAT: Record<'anak' | 'dewasa', { di: 'leher' | 'dada' | 'pinggul'; p: [number, number, number]; r: [number, number, number]; tegak: number }[]> = {
  anak: [{ di: 'leher', p: [0, 0.205, -0.008], r: [0.207, 0.235, 0.205], tegak: 0 }, { di: 'dada', p: [0, 0.03, 0], r: [0.145, 0.1, 0.112], tegak: 0.07 }, { di: 'pinggul', p: [0, 0, 0], r: [0.165, 0.1, 0.12], tegak: 0.03 }],
  dewasa: [{ di: 'leher', p: [0, 0.175, -0.004], r: [0.185, 0.22, 0.18], tegak: 0 }, { di: 'dada', p: [0, 0.07, 0], r: [0.16, 0.12, 0.12], tegak: 0.13 }, { di: 'pinggul', p: [0, 0, 0], r: [0.188, 0.12, 0.145], tegak: 0.05 }],
};
/** Titik di lengan bawah yang diperiksa: [jauhnya dari siku terhadap genggaman, tebalnya, geseran ke sisi jempol (m)]. */
const RABA: [number, number, number][] = [[0.4, 0.03, 0], [0.7, 0.03, 0], [1, 0.036, 0], [1.05, 0.024, 0.04], [1.25, 0.03, 0], [1.3, 0.02, 0.03], [1.5, 0.018, 0]];

/** Gerakan bersama tokoh utama dan warga. Nama tulangnya sama untuk anak dan dewasa. */
export class Rig {
  root = new THREE.Group();
  /** Dipanggil pada frame sebuah kaki mulai menapak saat jalan atau lari. */
  tapak: ((laju: number) => void) | null = null;
  protected body = new THREE.Group(); protected j: Record<string, Joint> = {}; protected t = Math.random() * 9;
  /** Panjang langkah (rok panjang lebih pendek) dan jarak lengan dari badan. */
  /** Diisi saat naik sepeda: tangan dan kaki mengikuti setang dan pedal. */
  dudukan: Dudukan | null = null;
  protected dewasa = false; protected jari: Jari | null = null; /** Tokohnya jauh dari kamera. */ protected far = false; private mau = { L: { b: 'santai' as BentukTangan, k: 0 }, R: { b: 'santai' as BentukTangan, k: 0 } };
  /** Mulutnya selama makan atau jajan, diisi yang mengatur suapannya. null = tidak sedang makan. */ suapan: Bibir | null = null;
  /** Gerakan adegan dipasang di atas pose frame ini. */ protected dilakonkan = false;
  /** Ayunan tas, rambut, dan ujung kainnya. */ protected ayun = new Ayun();
  protected stride = 1; protected armOut = 0;
  /** Putaran langkah: 1 = dua langkah. */
  private phase = 0.2; private blend = 0; private lean = 0;
  /** Sudut kaki terakhir dan sisa selisihnya saat berganti gaya, supaya perpindahannya halus. */
  private sudut = { L: [0, 0, 0, 0], R: [0, 0, 0, 0] }; private sisa = { L: [0, 0, 0, 0], R: [0, 0, 0, 0] }; private gaya = '';
  /** Sambungan halus saat pindah antara berdiri dan sepeda: pose terakhir memudar ke pose baru. */
  private sambung = { w: 0, q: [] as THREE.Quaternion[], balik: [] as number[], p: new THREE.Vector3(), b: new THREE.Quaternion() }; private tadiSepeda: number | null = null; /** Minta sambungan halus pada frame berikutnya. 'sendi' = letak badannya sudah diatur pemanggilnya, cukup sendinya. */ sambungkan: boolean | 'sendi' = false; /** Lama sambungan itu (detik). */ lamaSambung = 0.22;
  private kiniSambung = 0.22;
  /** Kemajuan adegan jatuh (0..1) saat pose 'jatuh': terlempar, terduduk, lalu bangun. */
  jatuhT = 0;
  /** Panjang paha, betis, dan tinggi mata kaki. Diukur sekali dari modelnya. */
  protected ruas: [number, number, number] | null = null;
  /** Tinggi mata kaki di atas telapak saat berdiri (m). */
  tulangKaki(n: 'L' | 'R') { return this.j['kaki' + n]?.bone; }
  get mata() { return (this.ruas?.[2] ?? 0.08) * this.root.scale.x; }
  constructor() { this.root.add(this.body); }
  /** Kenali tulang tokoh. Bahu dan jari disimpan terpisah dari `j`, supaya pose lama tidak perlu mengenalnya. Panggil sekali, selagi tokohnya masih berdiri seperti di file. */
  protected kenali(bones: Iterable<THREE.Object3D>) {
    const { j } = this, bahu: Record<string, Joint> = {}, jari: Record<string, Joint> = {}, di = (o: THREE.Object3D) => this.root.worldToLocal(o.getWorldPosition(vec()));
    for (const b of bones) (b.name.startsWith('bahu') ? bahu : tulangJari(b.name) ? jari : j)[b.name] = new Joint(b, this.root);
    for (const [n, s] of [['L', 1], ['R', -1]] as const) { const b = bahu['bahu' + n], l = j['lengan' + n]; b.bone.matrixAutoUpdate = false; b.bone.updateMatrix(); const p = di(l.bone); l.bahu = { j: b, s, a: 0, lengan: di(j['siku' + n].bone).sub(p).normalize(), tuas: p.sub(di(b.bone)) }; }
    this.jari = new Jari(jari);
  }

  protected ukur(): [number, number, number] {
    const { pahaL: p, lututL: l, kakiL: k } = this.j, a = new THREE.Vector3(), b = new THREE.Vector3(), jarak = (x: Joint, y: Joint) => x.bone.getWorldPosition(a).distanceTo(y.bone.getWorldPosition(b)) / this.root.scale.x;
    this.root.updateMatrixWorld(true); return [jarak(p, l), jarak(l, k), this.root.worldToLocal(k.bone.getWorldPosition(a)).y];
  }
  /** Panjang satu putaran (m) pada laju tertentu. Kaki pendek melangkah lebih sering daripada kaki panjang. */
  private putaran(speed: number, run: number) { const l = this.ruas![0] + this.ruas![1]; return campur(0.88 * clamp(0.6 + 0.2 * speed, 0.55, 1.12) * (l / 0.357) ** 0.55 * (0.4 + 0.6 * this.stride), 2.15, run); }

  protected move(dt: number, pose: Pose, speed: number) {
    this.ruas ??= this.ukur(); this.t += dt;
    this.gerakJari(dt);
    const { j, t } = this, [l1, l2, tinggi] = this.ruas, l = l1 + l2, moving = pose === 'jalan' || pose === 'lari' || pose === 'air', bike = (pose === 'sepeda' || pose === 'duduk' || pose === 'main') && !!this.dudukan;
    const mode = bike ? 1 : pose === 'jatuh' ? 2 : 0;
    if (this.tadiSepeda !== null && (this.tadiSepeda !== mode || this.sambungkan)) {
      // letak badan di dunia tidak berubah walaupun acuannya pindah dari sepeda ke tanah atau sebaliknya
      const lama = this.body.matrixWorld.clone(); this.root.updateWorldMatrix(true, false); this.root.matrixWorld.clone().invert().multiply(lama).decompose(this.sambung.p, this.sambung.b, vec()); if (this.sambungkan === 'sendi') { this.sambung.p.copy(this.body.position); this.sambung.b.copy(this.body.quaternion); }
      this.sambung.w = 1; this.sambung.balik = []; this.sambung.q = Object.values(j).map((k) => k.bone.quaternion.clone());
    }
    this.tadiSepeda = mode; if (this.sambungkan) this.kiniSambung = this.lamaSambung; else if (this.sambung.w === 1) this.kiniSambung = 0.22; this.sambungkan = false; this.body.quaternion.identity();
    const ease = (v: number, to: number, r: number) => v + (to - v) * (1 - Math.exp(-dt * r));
    this.blend = ease(this.blend, moving ? 1 : 0, 11); this.lean = ease(this.lean, pose === 'lari' ? 1 : 0, 9);
    const run = this.lean, B = this.blend, napak = campur(NAPAK_JALAN, NAPAK_LARI, run);
    if (moving) {
      const lama = this.phase; this.phase += Math.min(0.24, (speed * dt) / this.root.scale.x / this.putaran(speed, run));
      if (Math.floor(this.phase * 2) !== Math.floor(lama * 2)) this.tapak?.(speed);
    }
    // s = 1 saat kaki kiri paling belakang; `tumpu` = 1 saat badan tepat di atas kaki kiri yang menapak
    const w = this.phase * Math.PI * 2, s = -Math.cos(w), tumpu = Math.cos(w - napak * Math.PI), amp = (0.5 + run * 0.42) * B, breathe = Math.sin(t * 2.2);
    const tekuk = 1 / Math.sqrt(this.stride), kuat = B * this.stride * campur(clamp(0.55 + (0.36 * speed) / Math.sqrt(9.8 * l), 0.6, 1), 1, run), gaya = moving || pose === 'diam' || pose === 'masak' ? 'kaki' : pose;
    j.pinggul.set(run * 0.07 * B, s * 0.13 * B, tumpu * 0.035 * B); const tegak = gaya === 'kaki' && !bike && mode === 0 && this.root.parent?.type === 'Scene'; j.dada.set(run * 0.1 + breathe * 0.008 + (tegak ? this.ayun.condong.maju * 1.3 : 0), -s * 0.25 * B, -tumpu * 0.045 * B);
    j.leher.set(-run * 0.16 - breathe * 0.008, moving ? s * 0.09 : Math.sin(t * 0.6) * 0.18, breathe * 0.012);
    let lantai = -9; // tinggi panggul supaya telapak terendah pas di tanah
    for (const side of [1, -1]) {
      const n = side > 0 ? 'L' : 'R', k = side, p = frac(this.phase + (side > 0 ? 0 : 0.5));
      const arm = (x: number, z: number, elbow: number, inward = 0) => { j['lengan' + n].set(x, 0, z * side); j['siku' + n].set(elbow, 0, inward * side); };
      const pola = (g: keyof typeof JALAN) => campur(JALAN[g](p), LARI[g](p), run) * kuat;
      let mau = [-pola('paha'), pola('lutut') * tekuk, 0, 0]; mau[2] = pola('telapak') - mau[0] - mau[1];
      arm(-s * k * amp * 0.95, this.armOut - 0.05 * B + breathe * 0.012, -0.12 - (0.18 + run * 1.05) * B, -run * 0.25);
      if (pose === 'udara') { mau = [-0.5 * k - 0.15, 0.8, 0.35, 0]; arm(-0.35, 1.05, -0.35); }
      else if (pose === 'masak') arm(-0.85 + Math.sin(t * 7 + k * 1.5) * 0.16, -0.2, -0.75, -0.25);
      const lalu = this.sudut[n], sisa = this.sisa[n];
      if (this.gaya && gaya !== this.gaya) for (let i = 0; i < 4; i++) sisa[i] = lalu[i] - mau[i];
      for (let i = 0; i < 4; i++) { sisa[i] *= Math.exp(-dt * 16); lalu[i] = mau[i] + sisa[i]; }
      const [x, lutut, kaki, z] = lalu; j['paha' + n].set(x, 0, z); j['lutut' + n].set(lutut); j['kaki' + n].set(kaki);
      const miring = x + lutut + kaki, turun = (g: number) => l1 * Math.cos(x) + l2 * Math.cos(x + lutut) + tinggi * Math.cos(miring) + g * tinggi * Math.sin(miring), dasar = Math.max(turun(0.95), turun(-0.7)) - l - tinggi;
      lantai = Math.max(lantai, dasar);
    }
    this.gaya = gaya;
    // jalan: badan naik turun mengikuti kaki yang menumpu. Lari: badan terendah saat menumpu dan melayang di antaranya
    const lompat = l * (-0.13 - 0.1 * Math.cos(2 * (w - napak * Math.PI)));
    this.body.position.y = gaya === 'kaki' ? campur(lantai, Math.max(lantai, lompat * B), run) : ease(this.body.position.y, 0, 16); this.body.position.x = tumpu * 0.035 * l * B * (1 - run * 0.5);
    this.body.position.z = 0; if (tegak) { const c = this.ayun.condong.kiri; this.body.quaternion.setFromEuler(CONDONG.set(0, 0, -c)); this.body.position.y += Math.abs(c) * 0.07; } this.injak(dt, gaya === 'kaki' && !bike && mode === 0);
    if (pose === 'masak') { j.dada.set(0.14); j.leher.set(0.2, 0, 0); }
    if (bike) this.naikSepeda(this.dudukan!); else if (mode === 2) this.terjatuh(this.jatuhT);
    if (this.sambung.w > 0) {
      const a = this.sambung, k = (a.w = Math.max(0, a.w - dt / this.kiniSambung)), w = k * k * (3 - 2 * k);
      Object.values(j).forEach((o, i) => { const q = o.bone.quaternion, s = (a.balik[i] ??= q.dot(a.q[i]) < 0 ? -1 : 1), d = a.q[i]; /* arah putarnya tetap sama sampai selesai */ q.set(q.x * s * (1 - w) + d.x * w, q.y * s * (1 - w) + d.y * w, q.z * s * (1 - w) + d.z * w, q.w * s * (1 - w) + d.w * w).normalize(); o.segar(); }); this.body.position.lerp(a.p, w); this.body.quaternion.slerp(a.b, w);
    }
    if (this.far || hemat.dekat < 0.7) this.ayun.diam(); else this.ayun.maju(dt, this.root, this.body.position.y);
  }

  /** Kepala, dan sedikit dadanya, diputar `a` rad ke kiri dan ditundukkan `x` rad di atas pose frame ini. Panggil setelah `update`. */
  toleh(a: number, x = 0) { this.j.leher.tambah(x, a * 0.62, 0); this.j.dada.tambah(0, a * 0.22, 0); }
  /** Gerakan cutscene (lihat gerak.ts) di atas pose terakhir. Panggil setelah `update`. */
  lakon(a: Float32Array) {
    this.dilakonkan = true; const { j } = this, [l1, l2, tinggi] = (this.ruas ??= this.ukur()), k = clamp(a[N.jongkok], 0, 1.05), [px, py, pz] = [a[N.pinggul], a[N.pinggul + 1], a[N.pinggul + 2]], g = a[N.geser];
    j.pinggul.tambah(px, py, pz); j.dada.tambah(a[N.dada], a[N.dada + 1], a[N.dada + 2]); j.leher.tambah(a[N.leher], a[N.leher + 1], a[N.leher + 2]);
    // jongkok: lutut menekuk di atas telapak, tumit sedikit terangkat
    const d = clamp(a[N.duduk], 0, 1.03), pantat = 0.095, arahPaha = -1.95, tekuk = Math.acos(clamp((pantat - l1 * Math.cos(arahPaha) - tinggi) / l2, -1, 1));
    const paha = -1.75 * k, lutut = 2.45 * k, kaki = -0.45 * k, miring = paha + lutut + kaki, turun = l1 * Math.cos(paha) + l2 * Math.cos(paha + lutut) + tinggi * (Math.cos(miring) + 0.95 * Math.sin(Math.max(0, miring))) - l1 - l2 - tinggi;
    for (const [n, s, i] of [['L', 1, N.kakiL], ['R', -1, N.kakiR]] as const) {
      // pinggul bergeser dan berputar, telapaknya tetap di tempat
      j['paha' + n].tambah(paha - px + a[i], -py + s * 0.18 * k, -pz - (g / (l1 + l2 + tinggi)) * (1 - d)); j['lutut' + n].tambah(lutut + a[i + 1]); j['kaki' + n].tambah(kaki);
      if (d > 0.004) { j['paha' + n].menuju(arahPaha - px, s * 0.1, s * 0.1, d); j['lutut' + n].menuju(-arahPaha - tekuk, 0, 0, d); j['kaki' + n].menuju(tekuk, 0, 0, d); }
      const p = n === 'L' ? N.L : N.R, w = clamp(a[n === 'L' ? N.bL : N.bR], 0, 1);
      if (w > 0.004) { j['lengan' + n].menuju(a[p], a[p + 1] * s, a[p + 2] * s, w); j['siku' + n].menuju(a[p + 3], 0, a[p + 4] * s, w); }
    }
    this.body.position.x += g; this.body.position.y += turun + a[N.naik] + (pantat - l1 - l2 - tinggi - this.turunUndak) * d; this.body.position.z -= 0.09 * k;
    if (!this.far) for (const n of ['L', 'R'] as const) { const w = clamp((a[n === 'L' ? N.bL : N.bR] - 0.02) / 0.3, 0, 1); if (!w) continue; const q = [j['lengan' + n], j['siku' + n]], asal = q.map((o) => o.kini.clone()); this.tahanDiBadan(n); if (w < 1) q.forEach((o, i) => o.setQ(asal[i].slerp(o.kini, w))); }
  }
  /** Tangan berhenti di permukaan kepala dan badannya sendiri, tidak masuk ke dalamnya. Sikunya lebih dulu membuka, lalu lengannya. */
  private tahanDiBadan(n: 'L' | 'R', /** Waktu meraih benda yang dijaga cukup kepalanya: barangnya boleh menempel di badan. */ kepalaSaja = false) { if (this.far) return;
    const { j, root } = this, dada = qua().copy(j.pinggul.kini).multiply(j.dada.kini), arah = { pinggul: j.pinggul.kini, dada, leher: qua().copy(dada).multiply(j.leher.kini) }, lengan = j['lengan' + n], siku = j['siku' + n], rok = this.stride < 1 ? 1.16 : 1;
    root.updateMatrixWorld(true); const padat = PADAT[this.dewasa ? 'dewasa' : 'anak'].filter((b) => !kepalaSaja || b.di === 'leher').map((b) => ({ ...b, q: qua().copy(arah[b.di]).invert(), o: root.worldToLocal(j[b.di].bone.getWorldPosition(vec())) }));
    for (let i = 0; i < 8; i++) {
      const E = root.worldToLocal(siku.bone.getWorldPosition(vec())), g = this.genggaman(n), G = qua().copy(dada).multiply(lengan.kini).multiply(siku.kini); let dalam = 1e-3, titik: THREE.Vector3 | null = null, ke: THREE.Vector3 | null = null;
      for (const [t, tebal, sisi] of RABA) { const p = vec().copy(g).multiplyScalar(t); p.z += sisi; p.applyQuaternion(G).add(E);
        for (const b of padat) { const m = b.di === 'pinggul' ? rok : 1, rx = b.r[0] * m + tebal, ry = b.r[1] + tebal, rz = b.r[2] * m + tebal, v = vec().copy(p).sub(b.o).applyQuaternion(b.q), y = v.y - b.p[1], inti = clamp(y, -b.tegak, b.tegak), x = (v.x - b.p[0]) / rx, h = (y - inti) / ry, z = (v.z - b.p[2]) / rz, d = Math.hypot(x, h, z); if (d >= 1) continue; /* yang sudah dalam keluar lewat depan, jadi tangan yang turun melintasi badan tidak terlempar ke punggung */ const z2 = z + (b.di === 'leher' ? 0 : (1 - d) * 0.8), d2 = Math.hypot(x, h, z2); if (d2 < 0.05) continue;
          const u = vec().set((x / d2 - x) * rx, (h / d2 - h) * ry, (z2 / d2 - z) * rz), l = u.length(); if (l > dalam) { dalam = l; titik = p; ke = u.applyQuaternion(qua().copy(b.q).invert()).add(p); } } }
      if (!titik || !ke) return; const S = root.worldToLocal(lengan.bone.getWorldPosition(vec())), P = i % 2 ? lengan : siku, poros = i % 2 ? S : E, induk = i % 2 ? dada : qua().copy(dada).multiply(lengan.kini);
      const R = qua().setFromUnitVectors(vec().copy(titik).sub(poros).normalize(), vec().copy(ke).sub(poros).normalize()); P.setQ(qua().copy(induk).invert().multiply(R).multiply(induk).multiply(P.kini)); root.updateMatrixWorld(true);
    }
  }
  /** Dari siku ke tengah genggaman. */
  private genggaman(n: 'L' | 'R') { const [x, y, z] = GENGGAMAN[this.dewasa ? 'dewasa' : 'anak']; return vec().set(n === 'L' ? x : -x, y, z); }
  /** Jarinya menggenggam sampai frame berikutnya. Panggil tiap frame selama memegang sesuatu. */
  genggam(n: 'L' | 'R', k = 1) { const m = this.mau[n]; if ((m.b === 'jepit' && k < 1) || m.b in PEGANG) return; /* benda kecil dan pipih tetap dijepit */ if (m.b === 'genggam') m.k = Math.max(m.k, k); else if (k > 0) this.bentuk(n, 'genggam', k); }
  /** Bentuk tangan sampai frame berikutnya. Panggil tiap frame selama dipakai. */
  bentuk(n: 'L' | 'R', b: BentukTangan, k = 1) { this.mau[n].b = b; this.mau[n].k = k; }
  /** Langsung ke bentuk yang diminta, tanpa menunggu jarinya bergerak. */
  jariLangsung() { this.gerakJari(9); }
  private gerakJari(dt: number) { const kasar = jariKasar(this.far); for (const n of ['L', 'R'] as const) { const m = this.mau[n]; this.jari?.atur(n, m.b, m.k, dt, kasar, this.dewasa); m.b = 'santai'; m.k = 0; } }
  /** Pose satu lengan, dipanggil setelah `update`. */
  lengan(n: 'L' | 'R', x: number, z: number, siku: number, dalam = 0) { const s = n === 'L' ? 1 : -1; this.j['lengan' + n].set(x, 0, z * s); this.j['siku' + n].set(siku, 0, dalam * s); }
  /** Arahkan genggaman satu tangan ke titik di dunia sebanyak `w` (0..1). `gagang` = arah bendanya di dunia, dari kelingking ke jempol. Panggil paling akhir. */
  raih(n: 'L' | 'R', titik: THREE.Vector3, w: number, gagang?: THREE.Vector3 | null) {
    if (w <= 0.004) return; const { j } = this, u = (this.acuan ??= this.ukurSendi()), s = n === 'L' ? 1 : -1, atas = j['lengan' + n], bawah = j['siku' + n], lama = [atas.kini.clone(), bawah.kini.clone()];
    this.root.updateMatrixWorld(true); const ke = this.root.worldToLocal(titik.clone()), arah = gagang && vec().copy(gagang).applyQuaternion(this.root.getWorldQuaternion(qua()).invert());
    const induk = j.pinggul.kini.clone().multiply(j.dada.kini), r1 = vec().set(u.lengan.x * s, u.lengan.y, u.lengan.z), baku = vec().set(s * 0.75, -1, -0.35); if (w >= 0.999) { this.capai(n, induk, ke, r1, arah, baku); return this.tahanDiBadan(n, true); }
    // yang dicampur letak tangan dan arah sikunya, bukan putaran sendinya, supaya tangannya tidak memutar lewat belakang badan
    const g1 = induk.clone().multiply(lama[0]), g2 = g1.clone().multiply(lama[1]), S = this.root.worldToLocal(atas.bone.getWorldPosition(vec())), P = this.root.worldToLocal(this.telapakTangan(n, vec())), a = vec().subVectors(P, S), b = vec().subVectors(ke, S), la = a.length(), lb = b.length(), kutub = vec().set(1, 0, 0).applyQuaternion(g1).cross(a).normalize();
    this.capai(n, induk, P, r1, null, kutub); const pilin = [atas, bawah].map((q, i) => { const g = i ? induk.clone().multiply(atas.kini).multiply(q.kini) : induk.clone().multiply(q.kini); return g.invert().multiply(i ? g2 : g1); });
    // tujuan yang hampir berlawanan arah dicapai lewat depan badan, bukan lewat punggung
    a.normalize(); b.normalize(); const jauh = clamp(0.55 - a.dot(b) * 0.9, 0, 1.4), m = vec().addVectors(a, b).addScaledVector(vec().set(s * 0.35, 0, 1), jauh).normalize(), t1 = qua().slerp(qua().setFromUnitVectors(a, m), w), t2 = qua().slerp(qua().setFromUnitVectors(m, b), w), p = a.clone().applyQuaternion(t1), t3 = qua().slerp(qua().setFromUnitVectors(p, m.applyQuaternion(t2)), w), di = p.applyQuaternion(t3).multiplyScalar(la + (lb - la) * w).add(S); kutub.applyQuaternion(t1).applyQuaternion(t3).lerp(baku.normalize(), w);
    let ujung: THREE.Quaternion | null = null; if (arah) { this.capai(n, induk, di, r1, arah, kutub); ujung = induk.clone().multiply(atas.kini).multiply(bawah.kini); }
    this.capai(n, induk, di, r1, null, kutub); const h1 = induk.clone().multiply(atas.kini), h2 = h1.clone().multiply(bawah.kini), nol = qua(); h1.multiply(pilin[0].slerp(nol, w)); h2.multiply(pilin[1].slerp(nol, w)); if (ujung) h2.slerp(ujung, w);
    atas.setQ(induk.clone().invert().multiply(h1)); bawah.setQ(h1.invert().multiply(h2)); this.tahanDiBadan(n, true);
  }
  /** Lengan menuju `ke` di koordinat tokoh. Kalau bahunya ikut naik, dihitung ulang dari pangkal lengan yang baru. */
  private capai(n: 'L' | 'R', induk: THREE.Quaternion, ke: THREE.Vector3, r1: THREE.Vector3, gagang: THREE.Vector3 | null | undefined, kutub: THREE.Vector3) {
    const o = this.j['lengan' + n];
    for (let i = 0; i < 4; i++) { const a = o.bahu?.a; this.dua('lengan' + n, 'siku' + n, induk, this.root.worldToLocal(o.bone.getWorldPosition(vec())), ke, r1.clone(), this.genggaman(n), kutub, -1, gagang); if (Math.abs((o.bahu?.a ?? 0) - (a ?? 0)) < 1e-3) break; }
  }
  /** Tinggi tanah di bawah tiap telapak terhadap badannya (m), dan sejauh apa badannya ikut turun. */
  private undak = { L: 0, R: 0 }; private turunUndak = 0; private panggul = 0;
  /** Satu kaki di undakan, satu di bawahnya: lututnya menekuk supaya telapaknya pas di lantainya, tidak masuk ke tepinya. */
  private injak(dt: number, aktif: boolean) {
    const { j, root } = this, [l1, l2] = this.ruas!, S = root.scale.x, y = root.position.y, sy = Math.sin(root.rotation.y), cy = Math.cos(root.rotation.y), k = 1 - Math.exp(-dt * 20); this.turunUndak = 0;
    if (!this.panggul) this.panggul = Math.abs(root.worldToLocal(j.pahaL.bone.getWorldPosition(vec())).x) || 0.07;
    if (this.far || root.parent?.type !== 'Scene' || Math.abs(walkHeight(root.position.x, root.position.z) - y) > 0.2) aktif = false; if (!aktif && Math.abs(this.undak.L) + Math.abs(this.undak.R) < 0.004) { this.undak.L = this.undak.R = 0; return; }
    for (const [n, s] of [['L', 1], ['R', -1]] as const) {
      let h = 0; if (aktif) { const [x, lutut] = this.sudut[n], z = -(l1 * Math.sin(x) + l2 * Math.sin(x + lutut)); h = -9; for (const m of [-0.03, 0.05, 0.13]) { const a = s * this.panggul * S, b = (z + m) * S; h = Math.max(h, walkHeight(root.position.x + cy * a + sy * b, root.position.z - sy * a + cy * b) - y); } if (h > 0.34 || h < -0.24 || Math.abs(h) < 0.006) h = 0; }
      this.undak[n] += (h - this.undak[n]) * k;
    }
    const dasar = Math.min(this.undak.L, this.undak.R) / S; this.turunUndak = dasar; this.body.position.y += dasar;
    for (const n of ['L', 'R'] as const) {
      const naik = this.undak[n] / S - dasar; if (naik < 0.004) continue; const [x, lutut, kaki, z] = this.sudut[n], a = l1 * Math.sin(x) + l2 * Math.sin(x + lutut), b = l1 * Math.cos(x) + l2 * Math.cos(x + lutut) - naik, d = clamp(Math.hypot(a, b), 0.35 * (l1 + l2), l1 + l2 - 1e-4);
      const t = Math.acos(clamp((d * d - l1 * l1 - l2 * l2) / (2 * l1 * l2), -1, 1)), p = Math.atan2(a, b) - Math.atan2(l2 * Math.sin(t), l1 + l2 * Math.cos(t)); j['paha' + n].set(p, 0, z); j['lutut' + n].set(t); j['kaki' + n].set(x + lutut + kaki - p - t);
    }
  }
  /** Kembalikan satu tangan ke setangnya, sesudah gerakan bicara menggesernya. */
  tahanSetang(n: 'L' | 'R', w = 1) { const d = this.dudukan; if (d) this.raih(n, this.root.localToWorld(vec().copy(d.pegang[n])), w, d.gagang && vec().set(d.gagang.x * (n === 'L' ? 1 : -1), d.gagang.y, d.gagang.z).applyQuaternion(this.root.getWorldQuaternion(qua()))); }
  /** Letak tengah genggaman di dunia, sesudah semua sendi diatur. */
  telapakTangan(n: 'L' | 'R', v: THREE.Vector3) { const b = this.j['siku' + n].bone; b.updateWorldMatrix(true, false); return v.copy(this.genggaman(n)).applyMatrix4(b.matrixWorld); }
  /** Benda pipih di antara jempol dan jari: titik tengah, arah tegak, dan arah mukanya (ke sisi jempol) di dunia. */
  jepitan(n: 'L' | 'R', apa: Pipih, di: THREE.Vector3, tegak: THREE.Vector3, muka: THREE.Vector3) {
    const { di: p, putar: [z, y, x] } = PEGANG[apa][this.dewasa ? 'dewasa' : 'anak'], s = n === 'L' ? 1 : -1, b = this.j['siku' + n].bone, r = qua().setFromEuler(new THREE.Euler(x, y, z, 'ZYX')); b.updateWorldMatrix(true, false);
    di.set(p[0] * s, p[1], p[2]).applyMatrix4(b.matrixWorld); for (const [v, t, d] of [[tegak, 0, 1], [muka, 1, 0]] as const) { v.set(0, t, d).applyQuaternion(r); v.x *= s; v.transformDirection(b.matrixWorld); }
  }
  /** Arah benda yang digenggam, dari kelingking ke jempol, di dunia. */
  arahGenggam(n: 'L' | 'R', v: THREE.Vector3) { const b = this.j['siku' + n].bone; b.updateWorldMatrix(true, false); return v.set(0, 0, 1).transformDirection(b.matrixWorld); }
  /** Arah lengan bawah, dari siku ke telapak, di dunia. */
  arahLengan(n: 'L' | 'R', v: THREE.Vector3) { const b = this.j['siku' + n].bone; b.updateWorldMatrix(true, false); return v.set(0, -1, 0).transformDirection(b.matrixWorld); }
  /** Dari pangkal lengan ke tengah genggaman saat lurus, dan jarak tengah genggaman ke tengah telapak saat berjabat (m). */
  get panjangLengan() { const u = (this.acuan ??= this.ukurSendi()); return (u.lengan.length() + this.genggaman('L').length()) * this.root.scale.x; }
  get majuJabat() { return this.dewasa ? 0.016 : 0.002; }
  /** Letak pangkal lengan di dunia. */
  bahu(n: 'L' | 'R', v: THREE.Vector3) { return this.j['lengan' + n].bone.getWorldPosition(v); }
  /** Letak kepala di dunia. */
  /** Ujung bibir di dunia, mengikuti tunduk kepalanya. */
  mulut(v: THREE.Vector3) { const b = this.j.leher.bone; b.updateWorldMatrix(true, false); return (this.dewasa ? v.set(0, 0.062, 0.168) : v.set(0, 0.066, 0.186)).applyMatrix4(b.matrixWorld); }
  kepala(v: THREE.Vector3) { return this.j.leher.bone.getWorldPosition(v).add(q3.set(0, 0.16 * this.root.scale.x, 0)); }

  /** Terlempar, mendarat terduduk, geleng-geleng, lalu bangun. */
  private terjatuh(t: number) {
    const { j } = this, u = (this.acuan ??= this.ukurSendi()), [l1, l2, tinggi] = this.ruas!, paha = u.pinggul.y + u.paha.y;
    let i = 0; while (i < JATUH.length - 2 && t > JATUH[i + 1][0]) i++;
    const a = JATUH[i], b = JATUH[i + 1], k = clamp((t - a[0]) / (b[0] - a[0]), 0, 1), w = k * k * (3 - 2 * k), [, h, badan, p, l, kaki, lengan, buka, siku] = a.map((v, n) => campur(v, b[n], w));
    const pusing = clamp((t - 0.26) / 0.06, 0, 1) * clamp((0.62 - t) / 0.1, 0, 1), miring = p + l + kaki;
    j.pinggul.set(badan * 0.6); j.dada.set(badan * 0.4); j.leher.set(-badan * 0.5 + pusing * 0.1, Math.sin(t * 62) * 0.38 * pusing, Math.cos(t * 62) * 0.1 * pusing);
    for (const s of [1, -1]) { const n = s > 0 ? 'L' : 'R'; j['paha' + n].set(p - badan * 0.6, 0, s * 0.12 * clamp(-p, 0, 1)); j['lutut' + n].set(l); j['kaki' + n].set(kaki); j['lengan' + n].set(lengan - badan, 0, s * buka); j['siku' + n].set(siku); }
    // telapak atau tumitnya tidak menembus tanah
    const perlu = l1 * Math.cos(p) + l2 * Math.cos(p + l) + Math.max(...[0.95, -0.7].map((g) => tinggi * (Math.cos(miring) + g * Math.sin(miring))));
    this.body.position.set(0, Math.max(h * (l1 + l2 + tinggi), t < 0.2 ? 0 : perlu) - paha, 0);
  }
  /** Duduk di sadel, dengan telapak di pedal atau di tanah dan tangan di setang. */
  private naikSepeda(d: Dudukan) {
    const { j } = this, u = (this.acuan ??= this.ukurSendi()), breathe = Math.sin(this.t * 2.2) * 0.008;
    const pin = qua().setFromEuler(new THREE.Euler(d.condong * 0.45, 0, d.tegak * 0.4 + d.goyang, 'YXZ')), dad = qua().setFromEuler(new THREE.Euler(d.condong * 0.55 + breathe, d.tengok * 0.8, d.tegak * 0.6 - d.goyang, 'YXZ')), badan = pin.clone().multiply(dad);
    j.pinggul.setQ(pin); j.dada.setQ(dad); j.leher.set(-d.condong * 0.85, d.tengok * 0.6, d.tegak * 0.25);
    this.body.position.copy(d.pinggul).sub(u.pinggul).sub(vec().copy(u.paha).setX(0).applyQuaternion(pin)); this.root.updateMatrixWorld(true);
    for (const n of ['L', 'R'] as const) {
      const s = n === 'L' ? 1 : -1, cermin = (v: THREE.Vector3) => vec().set(v.x * s, v.y, v.z), pangkal = (b: string) => this.root.worldToLocal(j[b + n].bone.getWorldPosition(vec()));
      const telapak = qua().setFromEuler(new THREE.Euler(d.jinjit[n], 0, d.datar[n], 'ZYX')), mata = vec().set(0, u.tinggi, -JARI_Z).applyQuaternion(telapak).add(d.telapak[n]);
      const betis = this.dua('paha' + n, 'lutut' + n, pin, pangkal('paha'), mata, cermin(u.atas), cermin(u.betis), vec().set(s * 0.14, 0.25, 1), 1);
      j['kaki' + n].setQ(betis.invert().multiply(telapak));
      this.capai(n, badan, d.pegang[n], cermin(u.lengan), d.gagang && cermin(d.gagang), vec().set(s * 0.75, -1, -0.35));
      if (d.kepal) this.genggam(n, d.kepal);
    }
  }
  /** Dua ruas (paha dan betis, atau lengan atas dan bawah) menuju `ke`, menekuk ke arah `kutub`. Mengembalikan putaran ruas bawah. */
  private dua(atas: string, bawah: string, induk: THREE.Quaternion, dari: THREE.Vector3, ke: THREE.Vector3, r1: THREE.Vector3, r2: THREE.Vector3, kutub: THREE.Vector3, tanda: 1 | -1, gagang?: THREE.Vector3 | null) {
    const l1 = r1.length(), l2 = r2.length(), t = vec().subVectors(ke, dari), D = clamp(t.length(), Math.abs(l1 - l2) + 0.01, l1 + l2 - 0.002); t.normalize();
    const n = vec().crossVectors(kutub, t).normalize().multiplyScalar(tanda), tekuk = vec().copy(kutub).addScaledVector(t, -kutub.dot(t)).normalize(), c = clamp((l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), -1, 1);
    const a = vec().copy(t).multiplyScalar(c).addScaledVector(tekuk, Math.sqrt(1 - c * c)), b = vec().copy(t).multiplyScalar(D).addScaledVector(a, -l1).normalize();
    const g1 = basis(a, n, qua()).multiply(basis(r1.normalize(), X, qua()).invert()), g2 = basis(b, n, qua()).multiply(basis(r2.normalize(), X, qua()).invert());
    if (gagang) { // pilin lengan bawah di sumbunya sendiri; jempol ada di sisi +z tangan
      const p = vec().set(0, 0, 1).applyQuaternion(g2), m = vec().copy(gagang).addScaledVector(b, -gagang.dot(b)), kuat = m.length() / gagang.length(); p.addScaledVector(b, -p.dot(b)).normalize(); m.normalize();
      const a = Math.atan2(vec().crossVectors(p, m).dot(b), p.dot(m)); g2.premultiply(qua().setFromAxisAngle(b, clamp(a, -PILIN, PILIN) * clamp((kuat - 0.15) / 0.35, 0, 1)));
    }
    this.j[atas].setQ(induk.clone().invert().multiply(g1)); this.j[bawah].setQ(g1.clone().invert().multiply(g2)); return g2;
  }
  private acuan: { pinggul: THREE.Vector3; paha: THREE.Vector3; atas: THREE.Vector3; betis: THREE.Vector3; lengan: THREE.Vector3; tinggi: number } | null = null;
  /** Jarak antar sendi saat berdiri, di koordinat badan (sisi kiri). */
  private ukurSendi() {
    const simpan = Object.values(this.j).map((k) => k.bone.quaternion.clone()), p = this.body.position.clone(); this.body.position.set(0, 0, 0); for (const k of Object.values(this.j)) k.set(0); this.root.updateMatrixWorld(true);
    const di = (n: string) => this.root.worldToLocal(this.j[n].bone.getWorldPosition(vec())), pinggul = di('pinggul'), paha = di('pahaL'), lutut = di('lututL'), kaki = di('kakiL');
    const hasil = { pinggul, paha: vec().subVectors(paha, pinggul), atas: vec().subVectors(lutut, paha), betis: vec().subVectors(kaki, lutut), lengan: di('sikuL').sub(di('lenganL')), tinggi: kaki.y };
    Object.values(this.j).forEach((k, i) => { k.bone.quaternion.copy(simpan[i]); k.segar(); }); this.body.position.copy(p); return hasil;
  }
}
