import * as THREE from 'three';
import { HOUSES, KEBUN_BAMBU, PADDY_WATER, RIVER_WATER, RUMAH_PASAR, dalamPoligon, diTapak, onBridge, paddyCell, riverX, walkHeight, type HouseDef } from '../world/layout';
import { BASAH, LANGIT, tanpaPantul } from './air';
import { hemat } from './kualitas';
import { LAMPU_JALAN } from './sorotLampu';

/**
 * Yang hidup di udara kampung (docs/PLAN-IMERSI.md kelompok B): asap dapur pagi dan menjelang Magrib, asap bakar sampah sore, kunang-kunang di sawah dan kebun bambu,
 * laron di lampu jalan sesudah hujan, capung di atas sawah, tetes air dari tepi atap, dan riak ikan di kali.
 * Semuanya hanya ada di sekitar Farel. Dua lembar saja, jadi paling banyak dua kali gambar, dan lembar yang kosong tidak digambar sama sekali. Irit: tidak ada. Rendah: separuhnya.
 * Kedua lembar memakai satu program dan satu peta kecil (256 x 64). Bahannya tidak ikut lampu dan bayangan: terang dan warnanya dihitung di sini dari warna langit. Semua angkanya di larik tetap, tidak ada yang dibuat baru tiap frame.
 */
const ASAP = 56, KUNANG = 36, LARON = 28, CAPUNG = 8, TETES = 20, RIAK = 6;
/** Banyaknya di tiap tingkat grafis: asap, kunang-kunang, laron, capung, tetes, riak, lalu rumah berasap, lampu berlaron, dan rumah yang atapnya menetes. */
const BANYAK = { irit: [0, 0, 0, 0, 0, 0, 0, 0, 0], rendah: [28, 16, 12, 4, 10, 3, 2, 1, 1], sedang: [ASAP, KUNANG, LARON, CAPUNG, TETES, RIAK, 3, 2, 2], tinggi: [ASAP, KUNANG, LARON, CAPUNG, TETES, RIAK, 3, 2, 2] } as const;
/** Tempat daun dan sampah kebun dibakar: tanah kosong di belakang rumah, jauh dari jalan. Tumpukannya selalu ada, apinya hanya sore. */
export const BAKAR: readonly (readonly [number, number])[] = [[-32.5, -58.5], [34.5, -56.5]];
/** Urutan di lembar biasa: capung (dua sisi), tetes, cincinnya di tanah, riak (dua cincin), tumpukan daun (abu dan tiga gundukan), lalu asap. */
const I_TETES = CAPUNG * 2, I_CINCIN = I_TETES + TETES, I_RIAK = I_CINCIN + TETES, I_BAKAR = I_RIAK + RIAK * 2, I_ASAP = I_BAKAR + BAKAR.length * 4;
const JAUH_ASAP = 46, JAUH_BAKAR = 55, JAUH_TERBANG = 40, JAUH_LAMPU = 38, JAUH_TETES = 24, JAUH_KALI = 36;
/** Tepi atap yang menetes: jarak dari dinding depan dan belakang, dan tingginya. Rumah_c bertingkat. Diukur dari bentuk rumahnya. */
const TEPI = { biasa: { depan: 0.56, yDepan: 2.61, belakang: 0.6, yBelakang: 2.72, dapur: 4.71 }, tingkat: { depan: 0.42, yDepan: 4.72, belakang: 0.52, yBelakang: 4.66, dapur: 6.37 } };
const RUMAH: HouseDef[] = [...HOUSES, ...RUMAH_PASAR];

const halus = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** 1 di antara jam `a` dan `b`, melandai selama `tepi` jam di kedua ujungnya. */
const jendela = (jam: number, a: number, b: number, tepi: number) => halus(a, a + tepi, jam) * (1 - halus(b - tepi, b, jam));
/** Angka tetap 0 sampai 1 dari sebuah nomor. */
const acak = (n: number) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

/** Empat gambar dalam satu lembar: bulatan lembut, cincin riak, capung dari atas (kepala di bawah), dan gumpalan asap. */
function petaUdara() {
  const S = 64, d = new Uint8Array(S * 4 * S * 4);
  for (let sel = 0; sel < 4; sel++) for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const u = ((i + 0.5) / S) * 2 - 1, v = ((j + 0.5) / S) * 2 - 1, r = Math.hypot(u, v), k = (j * S * 4 + sel * S + i) * 4; let a = 0, w = 255;
    if (sel === 0) a = halus(0, 1, 1 - r / 0.94);
    else if (sel === 1) a = halus(0.6, 0.78, r) * (1 - halus(0.84, 0.94, r));
    else if (sel === 2) {
      const lonjong = (cx: number, cy: number, rx: number, ry: number, miring: number) => { const x = u - cx, y = v - cy, c = Math.cos(miring), s = Math.sin(miring); return 1 - halus(0.75, 1, Math.hypot((x * c + y * s) / rx, (y * c - x * s) / ry)); };
      const sayap = Math.max(lonjong(0.48, -0.3, 0.44, 0.105, -0.1), lonjong(-0.48, -0.3, 0.44, 0.105, 0.1), lonjong(0.45, -0.06, 0.42, 0.125, 0.12), lonjong(-0.45, -0.06, 0.42, 0.125, -0.12));
      const badan = Math.max(lonjong(0, 0.28, 0.045, 0.6, 0), lonjong(0, -0.2, 0.085, 0.22, 0), lonjong(0, -0.47, 0.1, 0.09, 0));
      a = Math.max(badan, sayap * 0.34); w = 255 * (badan > sayap * 0.34 ? 0.55 : 1);
    } else { const sudut = Math.atan2(v, u); a = halus(0, 1, 1 - (r / 0.92) * (1 + 0.16 * Math.sin(3 * sudut + 1) + 0.09 * Math.sin(5 * sudut + 2.3))) ** 1.25; }
    d[k] = d[k + 1] = d[k + 2] = w; d[k + 3] = 255 * a;
  }
  const t = new THREE.DataTexture(d, S * 4, S); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

/** Satu lembar berisi `n` segi empat. `sel(i)` = gambar mana di peta untuk segi empat ke-i; itu tidak pernah berubah, jadi tiap frame hanya letak dan warnanya yang diisi. */
function lembar(n: number, bahan: THREE.Material, sel: (i: number) => number) {
  const g = new THREE.BufferGeometry(), uv = new Float32Array(n * 8), idx = new Uint16Array(n * 6), atas = new Float32Array(n * 12); for (let i = 1; i < atas.length; i += 3) atas[i] = 1;
  for (let i = 0; i < n; i++) { const u0 = sel(i) / 4 + 0.002, u1 = (sel(i) + 1) / 4 - 0.002; uv.set([u0, 0, u1, 0, u1, 1, u0, 1], i * 8); idx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6); }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 12), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(atas, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 16), 4).setUsage(THREE.DynamicDrawUsage)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  const m = new THREE.Mesh(g, bahan); m.frustumCulled = false; m.visible = false; m.matrixAutoUpdate = false; m.name = 'udara'; tanpaPantul.push(m); return m;
}
type Lembar = ReturnType<typeof lembar>;
const letak = (m: Lembar) => m.geometry.attributes.position.array as Float32Array, rona = (m: Lembar) => m.geometry.attributes.color.array as Float32Array;
/** Menghadap kamera. `e` = matriks kamera. */
function papan(p: Float32Array, i: number, x: number, y: number, z: number, sx: number, sy: number, e: ArrayLike<number>) {
  const o = i * 12, rx = e[0] * sx, ry = e[1] * sx, rz = e[2] * sx, ux = e[4] * sy, uy = e[5] * sy, uz = e[6] * sy;
  p[o] = x - rx - ux; p[o + 1] = y - ry - uy; p[o + 2] = z - rz - uz; p[o + 3] = x + rx - ux; p[o + 4] = y + ry - uy; p[o + 5] = z + rz - uz;
  p[o + 6] = x + rx + ux; p[o + 7] = y + ry + uy; p[o + 8] = z + rz + uz; p[o + 9] = x - rx + ux; p[o + 10] = y - ry + uy; p[o + 11] = z - rz + uz;
}
/** Rebah, menghadap ke atas (`balik` = ke bawah). (s, c) = sinus dan kosinus arah hadapnya, `rx` dan `rz` = setengah lebar dan setengah panjangnya. */
function datar(p: Float32Array, i: number, x: number, y: number, z: number, rx: number, rz: number, s: number, c: number, balik = false) {
  const o = i * 12, ax = c * rx * (balik ? -1 : 1), az = -s * rx * (balik ? -1 : 1), bx = s * rz, bz = c * rz;
  p[o] = x - ax + bx; p[o + 2] = z - az + bz; p[o + 3] = x + ax + bx; p[o + 5] = z + az + bz; p[o + 6] = x + ax - bx; p[o + 8] = z + az - bz; p[o + 9] = x - ax - bx; p[o + 11] = z - az - bz; p[o + 1] = p[o + 4] = p[o + 7] = p[o + 10] = y;
}
/** Tegak dari y0 ke y1, berputar di sumbu tegaknya supaya menghadap kamera: tetes yang jatuh. */
function tegak(p: Float32Array, i: number, x: number, y0: number, y1: number, z: number, w: number, e: ArrayLike<number>) {
  const o = i * 12, l = w / (Math.hypot(e[0], e[2]) || 1), rx = e[0] * l, rz = e[2] * l;
  p[o] = x - rx; p[o + 1] = y0; p[o + 2] = z - rz; p[o + 3] = x + rx; p[o + 4] = y0; p[o + 5] = z + rz; p[o + 6] = x + rx; p[o + 7] = y1; p[o + 8] = z + rz; p[o + 9] = x - rx; p[o + 10] = y1; p[o + 11] = z - rz;
}
const cat = (w: Float32Array, i: number, r: number, g: number, b: number, a: number) => { for (let o = i * 16, q = 0; q < 4; q++, o += 4) { w[o] = r; w[o + 1] = g; w[o + 2] = b; w[o + 3] = a; } };
/** Segi empat yang tidak dipakai: dilipat ke satu titik, jadi tidak ada satu piksel pun yang digambar. */
const lipat = (p: Float32Array, w: Float32Array, i: number) => { p.fill(0, i * 12, i * 12 + 12); w.fill(0, i * 16, i * 16 + 16); };

/** Riak yang diminta dari luar (batu yang dilempar ke kali, misalnya): x, z, dan kuatnya. Diambil di gambar berikutnya. */
const riakBaru: number[] = [];
export function riakDiKali(x: number, z: number, kuat = 1) { if (riakBaru.length < 12) riakBaru.push(x, z, kuat); }

interface Langit { /** 0 = siang, 1 = malam. */ malam: number; /** Di atas 1 = hujan. */ mendung: number }
interface Dapur { rumah: number; x: number; y: number; z: number; ux: number; uz: number; kuat: number; tabung: number }
/** Warna capung: merah, kuning kecokelatan, dan biru. */
const WARNA_CAPUNG = [[0.95, 0.1, 0.05], [0.9, 0.5, 0.06], [0.12, 0.34, 0.95]] as const;

export class Udara {
  /** Yang bercahaya sendiri: kunang-kunang, laron, lalu bara di tiap tempat bakar. */ private nyala: Lembar;
  /** Yang lain: capung, tetes, riak, tumpukan daun, dan asap. */ private biasa: Lembar;
  private t = 0; private tingkat = hemat.tingkat; private loncat = true; private jam = -1; private lalu = new THREE.Vector3(); private pilih = 0;
  /** Tiap kepulan: letak (3), laju (3), umur, lama, ukuran awal dan akhir, kuat, jenis (0 dapur, 1 sampah). */ private dAsap = new Float32Array(ASAP * 12); private kAsap = 0; private nAsap = 0;
  private dapur: Dapur[] = []; /** Seberapa menyala tiap tempat bakar, dan seberapa terlihat tumpukannya. */ private api = new Float32Array(BAKAR.length); private tumpuk = new Float32Array(BAKAR.length); private tabungApi = new Float32Array(BAKAR.length);
  /** Tiap kunang-kunang: letak (3), fase, laju kedip, terlihat (0 sampai 1), ada. */ private dKunang = new Float32Array(KUNANG * 7);
  /** Tiap kelompok laron: lampunya (-1 = belum) dan terlihatnya. Seberapa banyak laron yang keluar, 0 sampai 1. */ private lampu = [-1, -1]; private aLampu = [0, 0]; private dekatLampu: number[] = []; private laron = 0;
  /** Tiap capung: tempatnya (2), letak (3), tujuan (3), hadap, tunggu, terlihat, ada, warna, fase. */ private dCapung = new Float32Array(CAPUNG * 14);
  /** Tiap tetes: letak (3), laju jatuh, lantai, tahap (0 kosong, 1 jatuh, 2 cincin), umur. */ private dTetes = new Float32Array(TETES * 7); private kTetes = 0; private tabungTetes = 0; private menetes: number[] = [];
  /** Tiap riak: letak (2), umur (negatif = kosong), kuat. */ private dRiak = new Float32Array(RIAK * 4).fill(-1); private kRiak = 0; private ikan = 2;
  private angin = [0, 0]; private hari = -1;

  constructor(scene: THREE.Scene) {
    const map = petaUdara(), dasar = { map, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 };
    this.nyala = lembar(KUNANG + LARON + BAKAR.length, new THREE.MeshBasicMaterial({ ...dasar, blending: THREE.AdditiveBlending }), () => 0);
    this.biasa = lembar(I_ASAP + ASAP, new THREE.MeshBasicMaterial(dasar), (i) => (i < I_TETES ? 2 : i < I_CINCIN ? 0 : i < I_BAKAR ? 1 : i < I_ASAP ? ((i - I_BAKAR) % 4 ? 3 : 0) : 3));
    this.biasa.renderOrder = 4; this.nyala.renderOrder = 4.5; scene.add(this.nyala, this.biasa);
  }
  private kosongkan() {
    for (const m of [this.nyala, this.biasa]) { letak(m).fill(0); rona(m).fill(0); m.geometry.attributes.position.needsUpdate = m.geometry.attributes.color.needsUpdate = true; m.visible = false; }
    this.dAsap.fill(0); this.dKunang.fill(0); this.dCapung.fill(0); this.dTetes.fill(0); this.dRiak.fill(-1); this.kAsap = this.nAsap = this.kTetes = this.kRiak = 0; this.lampu.fill(-1); this.aLampu.fill(0); this.dapur.length = 0; this.tumpuk.fill(0); this.api.fill(0);
  }
  /** `dalam` = Farel sedang di dalam ruangan: tidak ada yang digambar, dan saat keluar semuanya sudah di tempatnya. */
  update(dt: number, p: THREE.Vector3, kamera: THREE.Camera, jam: number, hari: number, langit: Langit, dalam: boolean) {
    if (hemat.tingkat !== this.tingkat) { this.tingkat = hemat.tingkat; this.kosongkan(); this.loncat = true; }
    const n = BANYAK[this.tingkat]; if (!n[0] || dalam) { this.nyala.visible = this.biasa.visible = false; this.loncat = true; return; }
    dt = Math.min(dt, 0.1); this.t += dt; const beda = Math.abs(jam - this.jam); if (Math.min(beda, 24 - beda) > 0.15 || p.distanceToSquared(this.lalu) > 400) this.loncat = true; this.jam = jam; this.lalu.copy(p);
    if (hari !== this.hari) { this.hari = hari; const a = acak(hari * 3.7 + 1) * Math.PI * 2; this.angin[0] = Math.cos(a) * 0.38; this.angin[1] = Math.sin(a) * 0.38; }
    const hujan = Math.max(0, Math.min(1, (langit.mendung - 1) / 0.25)), malam = langit.malam, basah = BASAH.value, baru = this.loncat, e = kamera.matrixWorld.elements;
    // laron keluar kalau malamnya baru saja hujan, dan masih ada beberapa menit sesudah tanahnya kering
    const keluar = basah > 0.3 && hujan < 0.1 && malam > 0.5; this.laron = baru ? +keluar : Math.max(0, Math.min(1, this.laron + (keluar ? dt / 6 : -dt / 150)));
    if ((this.pilih -= dt) <= 0 || baru) { this.pilih = 0.6; this.pilihSumber(p, jam, hari, basah, hujan, n); }
    if (baru) {
      // waktu atau tempatnya meloncat (tidur, pindah adegan, keluar rumah): yang sedang jatuh dibuang, dan asapnya langsung setinggi yang seharusnya
      this.loncat = false; this.dAsap.fill(0); this.nAsap = 0; this.dTetes.fill(0); this.dRiak.fill(-1); for (let i = 0; i < 30; i++) this.majuAsap(0.3, n[0]);
    }
    this.majuAsap(dt, n[0]); const adaAsap = this.tulisAsap(e, malam);
    const adaNyala = this.tulisNyala(dt, p, e, halus(0.55, 0.9, malam) * (1 - hujan), malam, baru, n);
    const adaBiasa = this.tulisBiasa(dt, p, e, jendela(jam, 7.3, 16.8, 0.5) * (1 - Math.min(1, langit.mendung)) * (1 - malam), basah, malam, baru, n);
    for (const [m, ada] of [[this.nyala, adaNyala], [this.biasa, adaBiasa || adaAsap]] as const) { if (ada || m.visible) m.geometry.attributes.position.needsUpdate = m.geometry.attributes.color.needsUpdate = true; m.visible = ada; }
  }

  /** Rumah mana yang dapurnya berasap, tempat bakar mana yang menyala, lampu mana yang dikerubungi, dan atap mana yang menetes. Cukup beberapa kali sedetik. */
  private pilihSumber(p: THREE.Vector3, jam: number, hari: number, basah: number, hujan: number, n: readonly number[]) {
    const terbaik: [number, number, number][] = [], tetes: [number, number][] = [];
    for (let i = 0; i < RUMAH.length; i++) {
      const h = RUMAH[i], j = Math.hypot(h.x - p.x, h.z - p.z); if (j < JAUH_TETES) tetes.push([j, i]); if (j > JAUH_ASAP) continue;
      // tidak semua rumah memasak tiap pagi dan tiap sore, dan mulainya tidak serentak
      const pagi = acak(i * 7.3 + hari * 3.1) < 0.7 ? jendela(jam + (acak(i * 1.9 + hari) - 0.5) * 0.6, 4.9, 7.4, 0.35) : 0, sore = acak(i * 4.1 + hari * 5.3) < 0.75 ? jendela(jam + (acak(i * 2.3 + hari) - 0.5) * 0.5, 16.1, 17.95, 0.35) : 0;
      const kuat = Math.max(pagi, sore) * (1 - halus(JAUH_ASAP - 13, JAUH_ASAP, j)) * (1 - 0.5 * hujan); if (kuat > 0.02) terbaik.push([j, i, kuat]);
    }
    terbaik.sort((a, b) => a[0] - b[0]); terbaik.length = Math.min(terbaik.length, n[6]); const lama = this.dapur; this.dapur = terbaik.map(([, i, kuat]) => {
      const ada = lama.find((q) => q.rumah === i); if (ada) { ada.kuat = kuat; return ada; }
      const h = RUMAH[i], t = h.kind === 'rumah_c' ? TEPI.tingkat : TEPI.biasa, q = diTapak(h, (acak(i * 9.1) - 0.5) * 0.5 * h.w, -0.24 * h.d); return { rumah: i, x: q.x, y: t.dapur + 0.05, z: q.z, ux: Math.cos(h.rot), uz: -Math.sin(h.rot), kuat, tabung: acak(i) };
    });
    tetes.sort((a, b) => a[0] - b[0]); this.menetes = tetes.slice(0, n[8]).map((q) => q[1]);
    for (let k = 0; k < BAKAR.length; k++) {
      const j = Math.hypot(BAKAR[k][0] - p.x, BAKAR[k][1] - p.z); this.tumpuk[k] = 1 - halus(JAUH_BAKAR - 15, JAUH_BAKAR, j);
      // daun basah tidak dibakar, dan tidak tiap hari ada yang membakar
      this.api[k] = this.tumpuk[k] * (acak(hari * 2.7 + k * 5.9) < 0.75 ? jendela(jam, 15.3, 17.5, 0.3) : 0) * (1 - halus(0.1, 0.3, basah)) * (1 - hujan);
    }
    const lampu: [number, number][] = []; if (this.laron > 0) LAMPU_JALAN.forEach((l, i) => { const j = Math.hypot(l.x - p.x, l.z - p.z); if (l.kerucut && !l.warung && l.y > 4 && j < JAUH_LAMPU) lampu.push([j, i]); });
    lampu.sort((a, b) => a[0] - b[0]); this.dekatLampu = lampu.slice(0, n[7]).map((q) => q[1]);
  }

  /** Ambil satu kepulan dari kolam. Yang masih muda tidak ditimpa, supaya tidak ada yang hilang mendadak. */
  private kepul(nA: number, x: number, y: number, z: number, naik: number, kecil: number, besar: number, kuat: number, lama: number, jenis: number) {
    const i = this.kAsap, d = this.dAsap, o = i * 12; if (d[o + 7] && d[o + 6] < d[o + 7] * 0.8) return; this.kAsap = (i + 1) % nA; const a = Math.random;
    d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = (a() - 0.5) * 0.16; d[o + 4] = naik * (0.85 + a() * 0.3); d[o + 5] = (a() - 0.5) * 0.16; d[o + 6] = 0; d[o + 7] = lama * (0.85 + a() * 0.3); d[o + 8] = kecil; d[o + 9] = besar * (0.8 + a() * 0.4); d[o + 10] = kuat; d[o + 11] = jenis;
  }
  /** Keluarkan kepulan baru dari tiap sumber, lalu gerakkan semuanya: naik, melambat, dan hanyut terbawa angin. */
  private majuAsap(dt: number, nA: number) {
    const a = Math.random, d = this.dAsap;
    for (const s of this.dapur) { s.tabung += dt * 2.1; while (s.tabung >= 1) { s.tabung -= 1; const g = (a() - 0.5) * 0.8; this.kepul(nA, s.x + s.ux * g, s.y, s.z + s.uz * g, 0.62, 0.22, 1.15, 0.5 * s.kuat, 7.5, 0); } }
    for (let k = 0; k < BAKAR.length; k++) { if (this.api[k] < 0.02) continue; this.tabungApi[k] += dt * 2.6; while (this.tabungApi[k] >= 1) { this.tabungApi[k] -= 1; this.kepul(nA, BAKAR[k][0] + (a() - 0.5) * 0.3, walkHeight(BAKAR[k][0], BAKAR[k][1]) + 0.28, BAKAR[k][1] + (a() - 0.5) * 0.3, 0.8, 0.16, 1.4, 0.6 * this.api[k], 8.5, 1); } }
    let ada = 0; const tarik = Math.min(1, dt * 0.45), lambat = Math.min(1, dt * 0.5);
    for (let i = 0; i < ASAP; i++) {
      const o = i * 12, lama = d[o + 7]; if (!lama) continue; if ((d[o + 6] += dt) >= lama) { d[o + 7] = 0; continue; } ada++;
      d[o + 3] += (this.angin[0] - d[o + 3]) * tarik; d[o + 5] += (this.angin[1] - d[o + 5]) * tarik; d[o + 4] += (0.3 - d[o + 4]) * lambat; d[o] += d[o + 3] * dt; d[o + 1] += d[o + 4] * dt; d[o + 2] += d[o + 5] * dt;
    }
    this.nAsap = ada;
  }
  /** Asap dan tumpukan daunnya. Terangnya dari langit: hangat saat matahari rendah, gelap saat malam. Mengembalikan apakah ada yang terlihat. */
  private tulisAsap(e: ArrayLike<number>, malam: number) {
    const d = this.dAsap, p = letak(this.biasa), w = rona(this.biasa), bot = LANGIT.bot.value, su = LANGIT.surya.value, siang = 1 - malam; let ada = this.nAsap > 0;
    // separuh dari warna langit dan matahari, separuh netral: asap tetap kelabu, hanya tepinya yang ikut hangat
    const netral = 0.07 + 0.43 * siang, cr = netral + 0.5 * Math.min(1.05, bot.r * 0.55 + su.r * 0.5 * siang), cg = netral + 0.5 * Math.min(1.05, bot.g * 0.55 + su.g * 0.5 * siang), cb = netral + 0.5 * Math.min(1.05, bot.b * 0.55 + su.b * 0.5 * siang);
    for (let i = 0; i < ASAP; i++) {
      const o = i * 12, k = I_ASAP + i, lama = d[o + 7]; if (!lama) { if (w[k * 16 + 3]) lipat(p, w, k); continue; }
      const u = d[o + 6] / lama, s = d[o + 8] + (d[o + 9] - d[o + 8]) * (1 - (1 - u) * (1 - u)), a = d[o + 10] * Math.min(1, u * 7) * (1 - u) ** 1.6, c = d[o + 11] ? 0.8 : 0.82;
      papan(p, k, d[o], d[o + 1], d[o + 2], s, s, e); cat(w, k, c * cr, (c + 0.02) * cg, (c + (d[o + 11] ? -0.03 : 0.09)) * cb, Math.max(a, 0.001));
    }
    for (let k = 0; k < BAKAR.length; k++) {
      const i = I_BAKAR + k * 4, a = this.tumpuk[k]; if (a <= 0) { if (w[i * 16 + 3]) for (let q = 0; q < 4; q++) lipat(p, w, i + q); continue; } ada = true;
      const x = BAKAR[k][0], z = BAKAR[k][1], y = walkHeight(x, z), gosong = 1 - 0.6 * this.api[k], tr = cr * gosong, tg = cg * gosong, tb = cb * gosong;
      datar(p, i, x, y + 0.014, z, 0.78, 0.7, 0, 1); cat(w, i, 0.3 * cr, 0.28 * cg, 0.26 * cb, 0.85 * a);
      papan(p, i + 1, x - 0.17, y + 0.1, z + 0.04, 0.3, 0.15, e); cat(w, i + 1, 0.5 * tr, 0.37 * tg, 0.18 * tb, a);
      papan(p, i + 2, x + 0.16, y + 0.09, z - 0.05, 0.27, 0.14, e); cat(w, i + 2, 0.42 * tr, 0.32 * tg, 0.16 * tb, a);
      papan(p, i + 3, x, y + 0.17, z, 0.28, 0.17, e); cat(w, i + 3, 0.56 * tr, 0.43 * tg, 0.22 * tb, a);
    }
    return ada;
  }

  /** Cari tempat baru di sekitar Farel untuk yang terbang. `mana` = 0 sawah dan kebun bambu (kunang-kunang), 1 sawah saja (capung). */
  private tempat(p: THREE.Vector3, mana: number, hasil: number[]) {
    const a = Math.random() * Math.PI * 2, r = 7 + Math.random() * 30, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r;
    if (!paddyCell(x, z) && (mana || !dalamPoligon(KEBUN_BAMBU, x, z))) return false; hasil[0] = x; hasil[1] = z; return true;
  }
  private hasil = [0, 0];
  /** Kunang-kunang, laron, dan bara. `gelap` = seberapa pantas kunang-kunang keluar. */
  private tulisNyala(dt: number, pos: THREE.Vector3, e: ArrayLike<number>, gelap: number, malam: number, baru: boolean, n: readonly number[]) {
    const p = letak(this.nyala), w = rona(this.nyala), t = this.t, d = this.dKunang, h = this.hasil; let ada = false, coba = baru ? 200 : 2;
    for (let i = 0; i < KUNANG; i++) {
      const o = i * 7, dx = d[o] - pos.x, dz = d[o + 2] - pos.z, j = Math.hypot(dx, dz), boleh = i < n[1] && gelap > 0;
      if (d[o + 5] <= 0 && boleh && (!d[o + 6] || j > JAUH_TERBANG) && coba > 0) {
        // pindah hanya selagi padam, jadi tidak ada yang meloncat di depan mata
        d[o + 6] = 0; for (let k = baru ? 6 : 1; k-- && coba-- > 0;) if (this.tempat(pos, 0, h)) { d[o] = h[0]; d[o + 2] = h[1]; d[o + 1] = Math.max(walkHeight(h[0], h[1]), PADDY_WATER) + 0.45 + Math.random() * (paddyCell(h[0], h[1]) ? 1.1 : 2.2); d[o + 3] = Math.random() * 40; d[o + 4] = 1.5 + Math.random() * 1.1; d[o + 6] = 1; break; }
      }
      const tuju = boleh && d[o + 6] && j < JAUH_TERBANG ? 1 : 0; d[o + 5] = baru ? tuju : Math.max(0, Math.min(1, d[o + 5] + (tuju ? dt * 0.7 : -dt * 0.7)));
      if (d[o + 5] <= 0) { if (w[i * 16 + 3]) lipat(p, w, i); continue; } ada = true;
      // melayang pelan, dan menyala sebentar lalu padam agak lama
      const f = d[o + 3], kedip = Math.max(0, Math.sin(t * d[o + 4] + f)) ** 3, x = d[o] + Math.sin(t * 0.31 + f) * 1.1 + Math.sin(t * 0.83 + f * 2) * 0.3, y = d[o + 1] + Math.sin(t * 0.47 + f * 1.7) * 0.32, z = d[o + 2] + Math.cos(t * 0.27 + f * 1.3) * 1.1;
      const a = kedip * d[o + 5] * gelap * (1 - halus(JAUH_TERBANG - 10, JAUH_TERBANG, j)), s = 0.045 + 0.04 * kedip; papan(p, i, x, y, z, s, s, e); cat(w, i, 1.25 * a, 1.6 * a, 0.45 * a, 1);
    }
    // laron: tiap kelompok mengerubungi satu lampu, dan baru pindah lampu sesudah habis
    const per = Math.floor(n[2] / Math.max(1, n[7])), kuat = halus(0.05, 0.5, this.laron) * halus(0.5, 0.85, malam);
    for (let g = 0; g < 2; g++) {
      const punya = this.lampu[g] >= 0 && this.dekatLampu.includes(this.lampu[g]), tuju = g < n[7] && punya && kuat > 0 ? 1 : 0; this.aLampu[g] = baru ? tuju : Math.max(0, Math.min(1, this.aLampu[g] + (tuju ? dt * 0.5 : -dt * 0.5)));
      if (this.aLampu[g] <= 0 && !punya) { this.lampu[g] = this.dekatLampu.find((l) => !this.lampu.includes(l)) ?? -1; if (baru && this.lampu[g] >= 0 && g < n[7] && kuat > 0) this.aLampu[g] = 1; }
      const l = LAMPU_JALAN[this.lampu[g]], a0 = this.aLampu[g] * kuat;
      for (let k = 0; k < LARON / 2; k++) {
        const i = KUNANG + g * (LARON / 2) + k; if (!l || a0 <= 0 || k >= per) { if (w[i * 16 + 3]) lipat(p, w, i); continue; } ada = true;
        const f = k * 2.399 + g * 1.3, putar = t * (2.2 + 2.4 * acak(k + 3)) * (k % 2 ? 1 : -1) + f + 0.9 * Math.sin(t * 1.7 + f), r = 0.16 + 0.55 * Math.abs(Math.sin(t * (0.5 + 0.4 * acak(k + 9)) + f * 3));
        const a = a0 * (0.5 + 0.5 * Math.sin(t * 34 + f * 5)) * (k < per * this.laron + 1 ? 1 : 0.35); papan(p, i, l.x + Math.cos(putar) * r, l.y - 0.28 + 0.3 * Math.sin(t * (1.1 + acak(k + 5)) + f * 2), l.z + Math.sin(putar) * r, 0.022, 0.022, e); cat(w, i, a, 0.88 * a, 0.62 * a, 1);
      }
    }
    for (let k = 0; k < BAKAR.length; k++) {
      const i = KUNANG + LARON + k, a = this.api[k]; if (a < 0.02) { if (w[i * 16 + 3]) lipat(p, w, i); continue; } ada = true;
      const kelip = 0.75 + 0.25 * Math.sin(t * 9 + k) * Math.sin(t * 5.3 + k * 2), x = BAKAR[k][0], z = BAKAR[k][1]; papan(p, i, x, walkHeight(x, z) + 0.1, z, 0.19, 0.09, e); cat(w, i, 0.55 * a * kelip, 0.2 * a * kelip, 0.04 * a * kelip, 1);
    }
    return ada;
  }

  /** Capung, tetes dari tepi atap, dan riak di kali. `siang` = seberapa pantas capung terbang. */
  private tulisBiasa(dt: number, pos: THREE.Vector3, e: ArrayLike<number>, siang: number, basah: number, malam: number, baru: boolean, n: readonly number[]) {
    const p = letak(this.biasa), w = rona(this.biasa), t = this.t, h = this.hasil, a = Math.random; let ada = false;
    const d = this.dCapung, terang = 1 - 0.7 * malam; let coba = baru ? 60 : 1;
    for (let i = 0; i < CAPUNG; i++) {
      const o = i * 14, j = Math.hypot(d[o + 2] - pos.x, d[o + 4] - pos.z), boleh = i < n[3] && siang > 0;
      if (d[o + 10] <= 0 && boleh && (!d[o + 11] || j > JAUH_TERBANG) && coba > 0) {
        d[o + 11] = 0; for (let k = baru ? 6 : 1; k-- && coba-- > 0;) if (this.tempat(pos, 1, h)) { d[o] = d[o + 2] = d[o + 5] = h[0]; d[o + 1] = d[o + 4] = d[o + 7] = h[1]; d[o + 3] = d[o + 6] = PADDY_WATER + 0.7 + a() * 0.9; d[o + 8] = a() * 6.28; d[o + 9] = a() * 2; d[o + 11] = 1; d[o + 12] = Math.floor(a() * 3); d[o + 13] = a() * 40; break; }
      }
      const tuju = boleh && d[o + 11] && j < JAUH_TERBANG ? 1 : 0; d[o + 10] = baru ? tuju : Math.max(0, Math.min(1, d[o + 10] + (tuju ? dt * 0.8 : -dt * 0.8)));
      if (d[o + 10] <= 0) { if (w[i * 32 + 3]) { lipat(p, w, i * 2); lipat(p, w, i * 2 + 1); } continue; } ada = true;
      // diam melayang, lalu melesat ke titik lain di dekat tempatnya
      if (d[o + 9] > 0) { if ((d[o + 9] -= dt) <= 0) { const arah = a() * 6.28, r = 1.5 + a() * 3.5; d[o + 5] = d[o] + Math.cos(arah) * r; d[o + 7] = d[o + 1] + Math.sin(arah) * r; d[o + 6] = PADDY_WATER + 0.55 + a() * 1.1; d[o + 8] = Math.atan2(d[o + 5] - d[o + 2], d[o + 7] - d[o + 4]); } }
      else { const dx = d[o + 5] - d[o + 2], dy = d[o + 6] - d[o + 3], dz = d[o + 7] - d[o + 4], l = Math.hypot(dx, dy, dz), maju = 5.5 * dt; if (l <= maju) { d[o + 2] = d[o + 5]; d[o + 3] = d[o + 6]; d[o + 4] = d[o + 7]; d[o + 9] = 0.5 + a() * 2.3; } else { d[o + 2] += (dx / l) * maju; d[o + 3] += (dy / l) * maju; d[o + 4] += (dz / l) * maju; } }
      const c = WARNA_CAPUNG[d[o + 12]], al = d[o + 10] * siang * (1 - halus(JAUH_TERBANG - 10, JAUH_TERBANG, j)), y = d[o + 3] + 0.025 * Math.sin(t * 7 + d[o + 13]), s = Math.sin(d[o + 8]), k = Math.cos(d[o + 8]), kepak = 0.105 * (0.9 + 0.1 * Math.sin(t * 70 + d[o + 13]));
      datar(p, i * 2, d[o + 2], y, d[o + 4], kepak, 0.105, s, k); datar(p, i * 2 + 1, d[o + 2], y, d[o + 4], kepak, 0.105, s, k, true); cat(w, i * 2, c[0] * terang, c[1] * terang, c[2] * terang, al); cat(w, i * 2 + 1, c[0] * terang, c[1] * terang, c[2] * terang, al);
    }
    // tetes: dari titik-titik yang sama di tepi atap, makin jarang sampai atapnya kering
    const T = this.dTetes, J0 = I_TETES, C0 = I_CINCIN, rumah = this.menetes, redup = 1 - 0.55 * malam;
    if (basah > 0.04 && rumah.length) {
      this.tabungTetes += dt * 6.5 * basah ** 1.5 * rumah.length;
      while (this.tabungTetes >= 1) {
        this.tabungTetes -= 1; const i = this.kTetes, o = i * 7; this.kTetes = (i + 1) % n[4]; if (T[o + 5]) continue;
        const ri = rumah[Math.floor(a() * rumah.length)], r = RUMAH[ri], tp = r.kind === 'rumah_c' ? TEPI.tingkat : TEPI.biasa, depan = a() < 0.5, ke = Math.floor(a() * 9), q = diTapak(r, (acak(ri * 31 + ke * 17 + +depan) * 2 - 1) * (r.w / 2 - 0.15), depan ? r.d / 2 + tp.depan : -(r.d / 2 + tp.belakang));
        if (Math.hypot(q.x - pos.x, q.z - pos.z) > JAUH_TETES) continue; T[o] = q.x; T[o + 1] = (depan ? tp.yDepan : tp.yBelakang) - 0.03; T[o + 2] = q.z; T[o + 3] = 0; T[o + 4] = walkHeight(q.x, q.z); T[o + 5] = 1; T[o + 6] = 0;
      }
    } else this.tabungTetes = 0;
    for (let i = 0; i < TETES; i++) {
      const o = i * 7, tahap = T[o + 5]; if (!tahap) { if (w[(J0 + i) * 16 + 3]) lipat(p, w, J0 + i); if (w[(C0 + i) * 16 + 3]) lipat(p, w, C0 + i); continue; } ada = true;
      const pudar = 1 - halus(JAUH_TETES - 7, JAUH_TETES, Math.hypot(T[o] - pos.x, T[o + 2] - pos.z));
      if (tahap === 1) {
        T[o + 3] += 9.8 * dt; T[o + 1] -= T[o + 3] * dt;
        if (T[o + 1] <= T[o + 4]) { T[o + 5] = 2; T[o + 6] = 0; lipat(p, w, J0 + i); } else { tegak(p, J0 + i, T[o], T[o + 1], Math.min(T[o + 1] + Math.max(0.035, T[o + 3] * 0.03), T[o + 1] + 0.16), T[o + 2], 0.016, e); cat(w, J0 + i, 0.8 * redup, 0.87 * redup, 0.93 * redup, 0.75 * pudar); }
      } else {
        const u = (T[o + 6] += dt) / 0.34; if (u >= 1) { T[o + 5] = 0; lipat(p, w, C0 + i); } else { const r = 0.025 + 0.085 * u; datar(p, C0 + i, T[o], T[o + 4] + 0.016, T[o + 2], r, r, 0, 1); cat(w, C0 + i, 0.8 * redup, 0.87 * redup, 0.93 * redup, 0.5 * (1 - u) * pudar); }
      }
    }
    // riak: sesekali ikan menyambar di permukaan kali, di sekitar Farel saja
    const R = this.dRiak, R0 = I_RIAK, dekatKali = Math.abs(pos.x - riverX(pos.z)) < JAUH_KALI;
    if (dekatKali && (this.ikan -= dt) <= 0) { this.ikan = (1.2 + a() * 3.6) * (n[5] < RIAK ? 2 : 1); const z = pos.z + (a() - 0.5) * 50, x = riverX(z) + (a() - 0.5) * 9; if (Math.abs(z) < 106 && !onBridge(x, z) && Math.hypot(x - pos.x, z - pos.z) < JAUH_KALI) riakBaru.push(x, z, 0.7 + a() * 0.5); }
    while (riakBaru.length) { const kuat = riakBaru.pop()!, z = riakBaru.pop()!, x = riakBaru.pop()!, o = this.kRiak * 4; if (R[o + 2] >= 0 && R[o + 2] < 1.2) continue; this.kRiak = (this.kRiak + 1) % n[5]; R[o] = x; R[o + 1] = z; R[o + 2] = 0; R[o + 3] = kuat; }
    for (let i = 0; i < RIAK; i++) {
      const o = i * 4; if (R[o + 2] < 0) { if (w[(R0 + i * 2) * 16 + 3] || w[(R0 + i * 2 + 1) * 16 + 3]) { lipat(p, w, R0 + i * 2); lipat(p, w, R0 + i * 2 + 1); } continue; }
      const umur = (R[o + 2] += dt); if (umur >= 2.1) { R[o + 2] = -1; lipat(p, w, R0 + i * 2); lipat(p, w, R0 + i * 2 + 1); continue; } ada = true;
      for (let q = 0; q < 2; q++) { const u = (umur - q * 0.32) / 1.75, k = R0 + i * 2 + q; if (u <= 0 || u >= 1) { lipat(p, w, k); continue; } const r = (0.07 + 0.75 * u) * R[o + 3]; datar(p, k, R[o], RIVER_WATER + 0.012, R[o + 1], r, r, 0, 1); cat(w, k, 0.86 * terang, 0.93 * terang, 0.97 * terang, (q ? 0.32 : 0.5) * (1 - u) ** 1.5 * Math.min(1, u * 12)); }
    }
    return ada;
  }
}
