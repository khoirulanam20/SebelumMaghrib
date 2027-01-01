import * as THREE from 'three';
import type { Pose } from './character';
import { Kid } from './kid';
import { GAYA, Sepeda } from './sepeda';
import { Becak, Motor, type Tunggangan } from './tunggangan';
import { SEPEDA_WARGA } from '../world/gang';
import { PARKIRAN } from '../world/pasar';
import { BOUNDS, HOUSES, PLACES, diSelokan, diTapak, permukaan, tengahSelokan, walkHeight } from '../world/layout';
import { pijakan, resolveCircle } from '../world/collision';
import type { Input } from '../core/input';
import type { Akibat } from './sopir.ts';
import { KASAR, PEMILIK_PASAR, SEPEDA_FAREL, SEPEDA_RUMAH, SEPEDA_TOKOH, diTanjakan, type DataSepeda } from '../game/spekSepeda';
import { BunyiSepeda, sfx, LAJU_JALAN, LAJU_LARI } from '../core/audio';

export const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export const rakitSepeda = (d: DataSepeda) => new Sepeda(GAYA[d.gaya], d);
interface Asal { x: number; z: number; yaw: number; pemilik: string; data?: DataSepeda; buat: () => Tunggangan }
/** Semua kendaraan orang, dengan pemilik dan tempat asalnya. Urutannya tersimpan di kaleng: tambahkan hanya di belakang. Dipanggil setelah kampung dibangun, karena SEPEDA_WARGA baru terisi saat itu. */
const milikOrang = (): Asal[] => {
  const punya = (q: { x: number; z: number; yaw: number }, d: DataSepeda): Asal => ({ x: q.x, z: q.z, yaw: q.yaw, pemilik: d.pemilik, data: d, buat: () => rakitSepeda(d) });
  return [
    ...SEPEDA_WARGA.map((q) => punya(q, SEPEDA_RUMAH[q.rumah] ?? SEPEDA_RUMAH.rental)),
    ...PARKIRAN.map((q, i): Asal => { const o = PEMILIK_PASAR[i]; return typeof o === 'object' ? punya(q, o) : { x: q.x, z: q.z, yaw: q.yaw, pemilik: o, buat: () => (q.jenis === 'becak' ? new Becak(q.ragam) : q.jenis === 'motor' ? new Motor(q.warna) : new Sepeda(GAYA[q.gaya])) }; }),
    ...SEPEDA_TOKOH.map((d) => punya({ ...diTapak(HOUSES[d.rumah], -4.3, 1.2), yaw: HOUSES[d.rumah].rot + 0.3 }, d)),
  ];
};

/** Laju (m/detik) tegak lurus ke benda padat yang membuat jatuh dari sepeda. Menyerempet atau pelan tidak apa-apa. */
const HANTAM = 7;
/** Jari-jari roda sepeda ukuran sedang. */
const RODA_BIASA = 0.215;
/** Miring sepeda yang bersandar di bibir selokan. */
const SANDAR = 0.66;
/** Jarak berdiri dari roda saat mulai mengangkat sepeda yang tergeletak. */
const JAUH = 0.9;

export class Player {
  pos = new THREE.Vector3(PLACES.rumah.x, 0, PLACES.rumah.z);
  vel = new THREE.Vector3();
  yaw = 0; speed = 0; riding = false; grounded = true; pose: Pose = 'diam';
  boost = 0; /** Laju tertinggi saat ini, misalnya sambil menyapu (m/detik). */ batasLaju = Infinity; /** Sisa waktu tidak bisa lari karena lututnya sakit (detik). */ pincang = 0;
  char = new Kid();
  /** Sepeda milik Farel, dan semua kendaraan orang lain dengan pemiliknya. */
  milik: Tunggangan = rakitSepeda(SEPEDA_FAREL); readonly asal = milikOrang(); warga = this.asal.map((q) => q.buat());
  /** Sepeda Farel sudah ada di dunia. Sebelum itu tidak digambar, tidak padat, dan tidak bisa dinaiki. */ adaMilik = false;
  /** Sepeda, becak, atau motor yang sedang, atau terakhir, dinaiki. */
  bike = this.milik;
  /** Sedang mendekati, menaiki, atau turun dari sepeda. Selama itu tombol gerak tidak berlaku. */
  aksi: { tahap: 'jatuh' | 'dekat' | 'angkat' | 'naik' | 'rem' | 'turun'; u: number; sisi: 1 | -1; dari: THREE.Vector3; lewat: THREE.Vector3; setir: number; berdiri: number; /** Menghadap ke sini sambil jatuh. */ hadap?: number; /** Terluka: tetap terduduk sampai `bangun` dipanggil. */ luka?: boolean; tarik?: { dari: THREE.Vector3; ke: THREE.Vector3 } } | null = null;
  /** Diisi game/mainan.ts selama Farel duduk, berayun, meluncur, atau memompa: gerak biasa berhenti dan letak badannya diatur dari sana. */
  /** Adegan di dalam warung: bangunannya satu balok padat, jadi tabrakannya dimatikan dulu. */ tembus = false;
  kendali: ((dt: number, input: Input | null) => void) | null = null;
  /** Sedang ditaruh kegiatan di satu titik (lihat `berdiri`): satu frame tidak didorong benda padat, jadi tidak dikira berlari. */
  terpaku = false;
  /** Tinggi dan laju tegak tiap roda (depan, belakang), serta pantulan badan di atas sadel. */
  private roda: { y: number; v: number }[] | null = null; private pantul = { o: 0, v: 0, laju: 0 };
  private wasDeep = false; private bunyi = new BunyiSepeda(); private jatuh = 0; private setir = 0; private miring = 0; private macet = 0; private dongak = 0; private kayuh = false; private belok = 0; private mundur = false;

  constructor(scene: THREE.Scene) {
    this.milik.root.visible = false; scene.add(this.char.root, this.milik.root, ...this.warga.map((b) => b.root)); this.char.tapak = (laju) => sfx.langkah(permukaan(this.pos.x, this.pos.z), laju);
    this.parkBike(PLACES.sepeda.x, PLACES.sepeda.z, 1.2); this.kembalikan();
  }
  get sepeda() { return this.adaMilik ? this.semua : this.warga; }
  private semua = [this.milik, ...this.warga];
  /** Munculkan atau sembunyikan sepeda Farel. Yang baru muncul berdiri di halaman Mbah. */
  aturMilik(ada: boolean) {
    if (ada === this.adaMilik) return; this.adaMilik = ada;
    if (ada) return this.parkBike(PLACES.sepeda.x, PLACES.sepeda.z, 1.2);
    if (this.riding && this.bike === this.milik) this.toggleBike(); this.milik.root.visible = false;
  }
  /** Pinjaman kembali ke tempat parkirnya: semuanya, atau hanya becak dan motor. */
  kembalikan(hanyaBerat = false) { this.warga.forEach((b, i) => { const q = this.asal[i]; if ((b.fisik.berat || !hanyaBerat) && (!this.riding || b !== this.bike)) this.parkBike(q.x, q.z, q.yaw, b); }); }
  /** Sepeda terdekat dari pemain, dengan jaraknya. */
  sepedaDekat(boleh: (b: Tunggangan) => boolean = () => true) { let b = this.warga[0], d = Infinity; for (const q of this.sepeda) {
    if (!boleh(q)) continue; const e = this.jarak(q); if (e < d) { d = e; b = q; } } return { b, d }; }
  /** Jarak dari pemain; untuk becak dan motor yang panjang dihitung dari sisi badannya. */
  private jarak(b: Tunggangan) {
    const { x, z } = this.diBadan(b, this.pos.x, this.pos.z), k = b.fisik.kotak; if (!k.length) return Math.hypot(x, z);
    return Math.min(...k.map(([hw, z0, z1]) => Math.hypot(Math.max(0, Math.abs(x) - hw), z - Math.max(z0, Math.min(z1, z))))) + 0.3;
  }
  private diBadan(b: Tunggangan, px: number, pz: number) { const o = b.root.position, c = Math.cos(b.root.rotation.y), s = Math.sin(b.root.rotation.y), x = px - o.x, z = pz - o.z; return { x: c * x - s * z, z: s * x + c * z }; }
  parkBike(x: number, z: number, yaw: number, b = this.milik) {
    b.root.position.set(x, walkHeight(x, z), z); b.root.rotation.y = yaw; b.parkir();
    const { y, miring } = this.tapakParkir(b); b.root.position.y = y; b.root.rotation.x = miring;
  }
  /** Sepeda yang dituntun berpindah ke sini sesudah bergulir `d` meter. `standar` 1 = standarnya diturunkan. */
  tuntunBike(dt: number, x: number, z: number, yaw: number, d: number, standar = 0) { const b = this.milik as Sepeda; b.root.position.set(x, walkHeight(x, z), z); b.root.rotation.y = yaw; const { y, miring } = this.tapakParkir(b); b.root.position.y = y; b.root.rotation.x = miring; b.dituntun(dt, d, standar); }
  /** Tinggi dan miring kendaraan yang diam, supaya kedua rodanya menapak di tanah yang tidak rata. */
  private tapakParkir(b: Tunggangan) {
    const { depan, belakang, jari: r = 0.2 } = b.fisik;
    // roda di dekat undakan bertumpu di bibirnya, bukan menembusnya
    const roda = (z: number) => Math.max(...[-0.85, -0.5, 0, 0.5, 0.85].map((q) => this.samping(b, 0, z + q * r).y - r * (1 - Math.sqrt(1 - q * q))));
    const d = roda(depan), k = roda(belakang); return { y: k + ((d - k) * -belakang) / (depan - belakang), miring: -Math.atan2(d - k, depan - belakang) };
  }
  /** Tempat berdiri di samping sepeda; `x` positif = sisi kiri. */
  private samping(b: Tunggangan, x: number, z = b.fisik.zNaik) { const p = b.root.position, y = b.root.rotation.y, q = new THREE.Vector3(p.x + Math.cos(y) * x + Math.sin(y) * z, 0, p.z - Math.sin(y) * x + Math.cos(y) * z); q.y = walkHeight(q.x, q.z); return q; }
  private lega(b: Tunggangan, sisi: number) { const q = this.samping(b, sisi * (b.fisik.berdiri + 0.06)); return !diSelokan(q.x, q.z) && !resolveCircle(q, 0.22); }
  /** Naik atau turun dengan animasi. */
  naikTurun(b = this.bike) {
    if (this.aksi) return; b.tegakkan?.();
    const a = { u: 0, sisi: 1 as 1 | -1, dari: this.pos.clone(), lewat: this.pos.clone(), setir: 0, berdiri: b.fisik.berdiri };
    if (this.riding) { this.aksi = { ...a, tahap: 'rem' }; return; }
    this.bike = b; const p = b.root.position, y = b.root.rotation.y, dx = this.pos.x - p.x, dz = this.pos.z - p.z, x = Math.cos(y) * dx - Math.sin(y) * dz, z = Math.sin(y) * dx + Math.cos(y) * dz, s = x < 0 ? -1 : 1;
    a.sisi = this.lega(b, s) || !this.lega(b, -s) ? s : s > 0 ? -1 : 1; 
    if (this.perluDiangkat(b)) { a.sisi = b.roboh || 1; a.berdiri = JAUH; while (a.berdiri > 0.5 && resolveCircle(this.samping(b, a.sisi * a.berdiri), 0.2)) a.berdiri -= 0.08; } // diangkat dari sisi setangnya
    // memutar di samping, atau lewat depan atau belakang kalau harus menyeberang
    a.lewat = a.sisi === s ? this.samping(b, a.sisi * Math.max(a.berdiri, b.fisik.berat ? 0.95 : 0.55, Math.abs(x)), z * 0.6) : this.samping(b, a.sisi * 0.3, (z < 0 ? -1.7 : 1.7) * (b.fisik.berat ? 1.6 : 1));
    this.vel.set(0, 0, 0); this.dihalangi = false; this.tertahan = this.buntu = 0; this.aksi = { ...a, tahap: 'dekat' };
  }
  /** Sudut roboh terjauh ke sisi `s` sebelum setangnya menyentuh tembok. */
  private ruangRoboh(b: Tunggangan, s: number) { const { rebah = 1.12, tinggi = 0.77 } = b.fisik; for (let f = 0.2; f < rebah; f += 0.08) if (resolveCircle(this.samping(b, s * (tinggi * Math.sin(f) + 0.19 * Math.cos(f)), 0.1), 0.05) || (diSelokan(b.root.position.x, b.root.position.z) && f > SANDAR)) return f - 0.08; return rebah; }
  robohkan(b: Tunggangan, s: 1 | -1, dorong = 1.5, langsung = false) {
    let f = this.ruangRoboh(b, s); if (f < 0.7) { const g = this.ruangRoboh(b, -s); if (g > f) { f = g; s = s > 0 ? -1 : 1; } }
    b.jatuhkan(s, Math.max(0.2, f), dorong, langsung);
  }
  /** Sepeda yang tidak dipakai itu padat. Ditabrak kencang, atau didorong terus, dia roboh; yang sudah roboh bergeser pelan. */
  private tabrak(dt: number) {
    const badan = this.riding ? this.bike.fisik.badan : [[0, 0.22]], sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
    for (const b of this.sepeda) {
      const o = b.root.position; if ((this.riding && b === this.bike) || (o.x - this.pos.x) ** 2 + (o.z - this.pos.z) ** 2 > (b.fisik.berat || this.bike.fisik.berat ? 16 : 4)) continue;
      if (b.fisik.berat) { this.sandung(b, badan, dt); continue; }
      const tidur = b.tidur; if (this.pos.y > o.y + (b.fisik.tinggi ?? 0.77) - 0.02 - 0.45 * tidur) continue; // dilompati
      const s = Math.sin(b.root.rotation.y), c = Math.cos(b.root.rotation.y), xc = b.roboh * 0.4 * tidur, tebal = 0.1 + 0.18 * tidur;
      for (const [maju, r] of badan) {
        const wx = this.pos.x + sy * maju - o.x, wz = this.pos.z + cy * maju - o.z, x = c * wx - s * wz, z = s * wx + c * wz, dx = x - xc, dz = z - Math.max(b.fisik.belakang - 0.02, Math.min(b.fisik.depan + 0.02, z)), d = Math.hypot(dx, dz), masuk = r + tebal - d;
        if (masuk <= 0) continue;
        const nx = d > 1e-4 ? dx / d : 1, nz = d > 1e-4 ? dz / d : 0, X = c * nx + s * nz, Z = -s * nx + c * nz, v = Math.max(0, -(this.vel.x * X + this.vel.z * Z)), keluar = Math.min(masuk, Math.max(1.2, v * 1.3) * dt);
        this.pos.x += X * keluar; this.pos.z += Z * keluar;
        if (!b.roboh) {
          if (v > 0.25) b.goyah += dt * 1.6;
          if (v > (this.riding ? 1.5 : 3.2) || b.goyah > 0.4) { this.robohkan(b, dx > 0.02 ? -1 : 1, 1 + Math.min(2.5, v * 0.4)); b.geser.set(-X, 0, -Z).multiplyScalar(Math.min(1.8, v * 0.3)); }
        } else { const g = Math.min(1, v * 0.5); if (b.geser.length() < g) b.geser.set(-X, 0, -Z).multiplyScalar(g); }
        const redam = v * (this.riding ? 0.5 : 0.9); this.vel.x += X * redam; this.vel.z += Z * redam;
      }
    }
  }
  /** Becak dan motor yang diparkir itu padat dan tidak bisa digeser: yang menabrak didorong keluar. */
  private sandung(b: Tunggangan, badan: number[][], dt: number) {
    if (this.pos.y > b.root.position.y + 1.2) return; const s = Math.sin(b.root.rotation.y), c = Math.cos(b.root.rotation.y);
    for (const [maju, r] of badan) for (const [hw, z0, z1] of b.fisik.kotak) {
      const { x, z } = this.diBadan(b, this.pos.x + Math.sin(this.yaw) * maju, this.pos.z + Math.cos(this.yaw) * maju), dx = x - Math.max(-hw, Math.min(hw, x)), dz = z - Math.max(z0, Math.min(z1, z)), d = Math.hypot(dx, dz);
      let nx = 0, nz = 0, masuk = r - d;
      if (d > 1e-4) { nx = dx / d; nz = dz / d; } else { const sisi = hw - Math.abs(x), ujung = Math.min(z1 - z, z - z0); if (sisi < ujung) nx = x < 0 ? -1 : 1; else nz = z1 - z < z - z0 ? 1 : -1; masuk = r + Math.min(sisi, ujung); }
      if (masuk <= 0) continue;
      const X = c * nx + s * nz, Z = -s * nx + c * nz, v = Math.max(0, -(this.vel.x * X + this.vel.z * Z)), keluar = Math.min(masuk, Math.max(1.2, v * 1.3) * dt);
      this.pos.x += X * keluar; this.pos.z += Z * keluar; this.vel.x += X * v; this.vel.z += Z * v; if (this.riding && v > 2.5) sfx.guncang(Math.min(1, v / 9));
    }
  }
  /** Badan becak atau motor muat di letaknya sekarang: tidak menembus dinding, dan rodanya tidak di selokan atau air. */
  private muat() {
    const { badan, depan, belakang, sela } = this.bike.fisik, s = Math.sin(this.yaw), c = Math.cos(this.yaw), di = (x: number, z: number) => ({ x: this.pos.x + s * z + c * x, z: this.pos.z + c * z - s * x });
    return !badan.some(([m, r]) => resolveCircle(di(0, m), r - 0.05)) && ![di(sela, depan), di(-sela, depan), di(0, belakang)].some((q) => diSelokan(q.x, q.z) || walkHeight(q.x, q.z) < -0.2);
  }
  /** Gerak becak dan motor. Langkah yang berakhir di tempat tidak muat dibatalkan, jadi selalu bisa mundur lewat jalan masuknya dan tidak pernah tersangkut. */
  private geserBerat(dt: number, yaw0: number) {
    const ke = wrap(this.yaw - yaw0), n = Math.ceil(Math.max(Math.hypot(this.vel.x, this.vel.z) * dt, Math.abs(ke)) / 0.15) || 1; let keras = 0; this.yaw = yaw0; let aman = this.muat();
    for (let i = 0; i < n; i++) {
      const { x, z } = this.pos, yaw = this.yaw; this.yaw = wrap(yaw0 + (ke * (i + 1)) / n); this.pos.x += (this.vel.x * dt) / n; this.pos.z += (this.vel.z * dt) / n; const mx = this.pos.x, mz = this.pos.z, sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
      for (let k = 0, kena = true; kena && k < 3; k++) { kena = false; for (const [m, r] of this.bike.fisik.badan) { const q = { x: this.pos.x + sy * m, z: this.pos.z + cy * m }; if (resolveCircle(q, r)) { kena = true; this.pos.x = q.x - sy * m; this.pos.z = q.z - cy * m; } } }
      const tx = this.pos.x - mx, tz = this.pos.z - mz, tl = Math.hypot(tx, tz); if (tl > 1e-5) keras = Math.max(keras, -(this.vel.x * tx + this.vel.z * tz) / tl);
      const muat = this.muat(); if (aman && !muat) { this.pos.x = x; this.pos.z = z; this.yaw = yaw; keras = Math.max(keras, this.vel.length()); this.vel.set(0, 0, 0); break; } aman = muat;
    }
    if (keras > 2.5) { sfx.guncang(Math.min(1, keras / 9)); this.vel.x *= 0.2; this.vel.z *= 0.2; }
  }
  private sepedaDiam(dt: number) {
    for (const b of this.sepeda) {
      if (b === this.bike && (this.riding || this.aksi?.tahap === 'angkat')) continue;
      const o = b.root.position, bentur = b.diamkan(dt); if (bentur > 0.1) sfx.roboh(o, bentur);
      if (!b.roboh) continue;
      if (b.cemplung) { const c = b.cemplung, k = 1 - Math.exp(-dt * 9); o.x += (c.x - o.x) * k; o.z += (c.z - o.z) * k; b.root.rotation.y = wrap(b.root.rotation.y + wrap(c.yaw - b.root.rotation.y) * k); if (Math.hypot(c.x - o.x, c.z - o.z) < 0.004 && Math.abs(wrap(c.yaw - b.root.rotation.y)) < 0.01) b.cemplung = null; }
      const dasar = diSelokan(o.x, o.z), lx = o.x, lz = o.z;
      if (b.geser.lengthSq() > 1e-4 && !dasar) { o.x += b.geser.x * dt; o.z += b.geser.z * dt; b.geser.multiplyScalar(Math.exp(-dt * 5)); resolveCircle(o, 0.2); const q = this.samping(b, b.roboh * 0.6), x = q.x, z = q.z; if (resolveCircle(q, 0.12)) { o.x += q.x - x; o.z += q.z - z; } }
      if (!dasar && !b.cemplung && diSelokan(o.x, o.z)) { o.x = lx; o.z = lz; b.geser.set(0, 0, 0); } // tidak terdorong masuk selokan
      // sepeda yang tergeletak mengikuti miring tanah; saat nyemplung dia turun lewat gravitasi, bukan meloncat
      const { depan, belakang } = b.fisik, d = this.samping(b, 0, depan).y, k = this.samping(b, 0, belakang).y, y = (d + k) / 2 + 0.03 * b.tidur, e = 1 - Math.exp(-dt * 14); o.y += (y - o.y) * (o.y - y > 0.02 ? e : 1); b.root.rotation.x += (-Math.atan2(d - k, depan - belakang) - b.root.rotation.x) * e;
    }
  }
  private perluDiangkat(b: Tunggangan) { return !!b.roboh && (b.batas > 0.7 || diSelokan(b.root.position.x, b.root.position.z)); }
  /** Farel terlempar ke tempat kosong terdekat di arah lajunya. Di selokan sepedanya nyemplung; menabrak benda padat (`bentur`) sepedanya roboh di tempat. */
  private terlempar(bentur = false) {
    const b = this.bike, r = b.root, v = this.maju(), arah = this.yaw + (v < 0 ? Math.PI : 0), roda = r.position.clone(), z = v < 0 ? b.fisik.belakang : b.fisik.depan;
    const q = bentur ? null : tengahSelokan(this.pos.x + Math.sin(this.yaw) * z, this.pos.z + Math.cos(this.yaw) * z), yaw = !q ? this.yaw : wrap(q.yaw + (Math.cos(q.yaw - this.yaw) < 0 ? Math.PI : 0));
    let ke = this.pos.clone(); const jauh = 0.95 + (bentur ? 0 : Math.min(0.7, Math.abs(v) * 0.08));
    cari: for (const j of [jauh, 1.3, 0.9]) for (const d of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.7, -1.7, 2.3, -2.3, Math.PI]) {
      const di = (t: number) => new THREE.Vector3(this.pos.x + Math.sin(arah + d) * j * t, 0, this.pos.z + Math.cos(arah + d) * j * t), u = di(1);
      if (diSelokan(u.x, u.z) || diSelokan(u.x + Math.sin(this.yaw) * 0.3, u.z + Math.cos(this.yaw) * 0.3) || walkHeight(u.x, u.z) < -0.05 || (q ? [-0.4, 0, 0.4].some((k) => Math.hypot(u.x - q.x - Math.sin(yaw) * k, u.z - q.z - Math.cos(yaw) * k) < 0.75) : Math.abs(d) < 0.7) || [0.4, 0.7, 1].some((t) => resolveCircle(di(t), 0.25))) continue;
      ke = u; break cari;
    }
    ke.y = walkHeight(ke.x, ke.z); this.riding = false; this.roda = null; b.parkir(); r.position.copy(roda); r.rotation.y = this.yaw;
    // roboh ke arah jalan, bersandar di bibir selokan, jadi bisa ditarik dari jalan
    const kiri = (x: number, z: number): 1 | -1 => (Math.cos(yaw) * x - Math.sin(yaw) * z > 0 ? 1 : -1); let s: 1 | -1;
    if (q) { s = kiri(q.nx, q.nz); b.cemplung = { x: q.x, z: q.z, yaw }; b.jatuhkan(s, SANDAR, 2); }
    else { s = kiri(this.pos.x - ke.x, this.pos.z - ke.z); this.robohkan(b, s, 2.5); b.geser.set(-Math.sin(arah), 0, -Math.cos(arah)).multiplyScalar(1.6); } // terpental mundur, roboh menjauhi Farel
    this.vel.set(0, 0, 0); this.setir = this.miring = 0; this.aksi = { tahap: 'jatuh', u: 0, sisi: s, dari: this.pos.clone(), lewat: ke, setir: 0, berdiri: 0 }; sfx.guncang(1);
  }
  /** Lingkaran badan untuk lalu lintas: [dx, dz, jari-jari]. */
  get lingkar(): [number, number, number][] { return this.riding ? this.bike.fisik.badan.map(([m, r]) => [Math.sin(this.yaw) * m, Math.cos(this.yaw) * m, r]) : [[0, 0, 0.28]]; }
  /** Disentuh kendaraan. `arah` = arah terlemparnya. Mengembalikan akibat yang sungguh terjadi, karena becak lebih sulit jatuh. */
  tertabrak(akibat: Akibat, arah: { x: number; z: number }): Akibat {
    const b = this.bike, naik = this.riding, l = Math.hypot(arah.x, arah.z) || 1, x = arah.x / l, z = arah.z / l; if (naik && b.jenis === 'becak' && akibat !== 'dorong') akibat = akibat === 'luka' ? 'jatuh' : 'dorong';
    if (akibat === 'dorong') { sfx.guncang(0.7); if (naik) { this.vel.multiplyScalar(0.3); return akibat; } this.vel.x += x * 5; this.vel.z += z * 5; return akibat; }
    // terlempar ke tempat kosong terdekat di arah itu
    let ke = this.pos.clone(); const jauh = akibat === 'luka' ? 1.9 : 1.4;
    cari: for (const j of [jauh, jauh * 0.75, 0.8]) for (const d of [0, 0.5, -0.5, 1, -1]) { const c = Math.cos(d), s = Math.sin(d), di = (t: number) => new THREE.Vector3(this.pos.x + (x * c + z * s) * j * t, 0, this.pos.z + (z * c - x * s) * j * t), u = di(1); if (diSelokan(u.x, u.z) || walkHeight(u.x, u.z) < -0.05 || [0.5, 1].some((t) => resolveCircle(di(t), 0.25))) continue; ke = u; break cari; }
    ke.y = walkHeight(ke.x, ke.z);
    if (naik) { this.riding = false; this.roda = null; b.parkir(); b.root.position.copy(this.pos); b.root.rotation.y = this.yaw; const s: 1 | -1 = Math.cos(this.yaw) * x - Math.sin(this.yaw) * z > 0 ? -1 : 1; if (b.fisik.berat) b.jatuhkan(s); else { this.robohkan(b, s, 2.5); b.geser.set(x, 0, z).multiplyScalar(0.8); } this.char.root.rotation.set(0, this.yaw, 0); }
    this.kendali = null; this.char.sambungkan = true; this.vel.set(0, 0, 0); this.setir = this.miring = 0; this.aksi = { tahap: 'jatuh', u: 0, sisi: 1, dari: this.pos.clone(), lewat: ke, setir: 0, berdiri: 0, hadap: Math.atan2(-x, -z), luka: akibat === 'luka' }; sfx.guncang(1); return akibat;
  }
  /** Masih terduduk karena terluka, dan sudah berhenti bergerak. */
  get terduduk() { return !!this.aksi?.luka && this.aksi.u >= 0.58; }
  /** `langsung` = sudah berdiri lagi, tanpa gerakan bangun. */
  bangun(langsung = false) { if (!this.aksi?.luka) return; if (langsung) { this.aksi = null; this.char.sambungkan = true; this.pose = 'diam'; } else this.aksi.luka = false; }
  /** Ada orang di depannya selagi berjalan ke sepeda: Farel berhenti dulu. Diisi game.ts tiap langkah. */ dihalangi = false; private tertahan = 0; /** Lama langkahnya ke sepeda tidak maju karena terdorong benda (detik). */ private buntu = 0;
  /** Titik yang sedang didatangi untuk naik sepeda, atau null. */
  get tujuanNaik() { const a = this.aksi; return a?.tahap === 'dekat' ? this.samping(this.bike, a.sisi * a.berdiri) : null; }
  private jalankan(dt: number) {
    const a = this.aksi!, b = this.bike, r = b.root; this.kayuh = false; this.bunyi.update(dt, 0, false, () => permukaan(this.pos.x, this.pos.z)); this.vel.set(0, 0, 0); this.grounded = true;
    if (a.tahap === 'jatuh') {
      const lama = a.u; a.u = Math.min(a.luka ? 0.6 : 1, a.u + dt / 2.1); if (a.hadap !== undefined) this.yaw = wrap(this.yaw + wrap(a.hadap - this.yaw) * Math.min(1, dt * 14)); const t = Math.min(1, a.u / 0.2), c = this.char;
      this.pos.lerpVectors(a.dari, a.lewat, t); this.pos.y += 0.35 * 4 * t * (1 - t) * 0.6; this.speed = 0; this.pose = 'jatuh'; c.jatuhT = a.u;
      if (lama < 0.2 && a.u >= 0.2) sfx.langkah(permukaan(this.pos.x, this.pos.z), 6, true);
      this.sync(dt); if (a.u >= 1) this.aksi = null;
      return;
    }
    if (a.tahap === 'dekat') {
      if (this.dihalangi) { // menunggu orangnya minggir; kalau tetap buntu, naiknya batal dan Farel bisa digerakkan lagi
        this.dihalangi = false; this.tertahan += dt; this.speed = 0; this.pose = 'diam'; this.sync(dt); if (this.tertahan > 2.5) { this.tertahan = 0; this.aksi = null; } return;
      }
      const ke = this.samping(b, a.sisi * a.berdiri), v = Math.min(2.4, 0.5 + 6 * this.pos.distanceTo(ke)); // melambat menjelang sampai
      const di = (k: 'x' | 'z') => a.dari[k] * (1 - t) ** 2 + a.lewat[k] * 2 * t * (1 - t) + ke[k] * t * t, bx = this.pos.x, bz = this.pos.z; let t = a.u, bawah = a.u, atas = Math.min(1, a.u + 0.25);
      // sejauh mungkin di lengkungnya, tapi tidak lebih dari satu langkah: tidak pernah melompat
      for (let i = 0; i < 12; i++) { t = i ? (bawah + atas) / 2 : atas; if (Math.hypot(di('x') - bx, di('z') - bz) <= v * dt) { bawah = t; if (!i) break; } else atas = t; }
      // pot atau pagar mendorongnya balik terus: yang sudah di samping sepedanya langsung naik, yang masih jauh batal dan bisa digerakkan lagi
      this.buntu = bawah - a.u < 1e-4 && a.u < 1 ? this.buntu + dt : 0; t = a.u = bawah; if (this.buntu > 0.35) { this.buntu = 0; if (this.pos.distanceTo(ke) > 0.4) { this.aksi = null; this.speed = 0; this.pose = 'diam'; this.sync(dt); return; } t = a.u = 1; }
      this.pos.x = di('x'); this.pos.z = di('z'); this.pos.y = walkHeight(this.pos.x, this.pos.z); this.speed = Math.hypot(this.pos.x - bx, this.pos.z - bz) / Math.max(dt, 1e-4);
      const sisa = this.pos.distanceTo(ke), mau = sisa > 0.3 && this.speed > 0.4 ? Math.atan2(this.pos.x - bx, this.pos.z - bz) : r.rotation.y, beda = wrap(mau - this.yaw); this.yaw = wrap(this.yaw + Math.max(-11 * dt, Math.min(11 * dt, beda)));
      this.pose = this.speed > 0.4 ? 'jalan' : 'diam'; this.sync(dt);
      if (t >= 1 && Math.abs(wrap(r.rotation.y - this.yaw)) < 0.1 && this.perluDiangkat(b)) {
        a.tahap = 'angkat'; a.u = 0;
        if (diSelokan(r.position.x, r.position.z)) a.tarik = { dari: r.position.clone(), ke: this.samping(b, a.sisi * (a.berdiri - 0.24), 0) }; // ditarik keluar dari selokan ke arah Farel
      }
      else if (t >= 1 && Math.abs(wrap(r.rotation.y - this.yaw)) < 0.1) { this.char.sambungkan = true; this.riding = true; this.setir = this.miring = this.macet = this.dongak = 0; this.roda = null; this.pantul = { o: 0, v: 0, laju: 0 }; b.naik(); a.tahap = 'naik'; a.u = 0; }
      return;
    }
    if (a.tahap === 'angkat') {
      a.u = Math.min(1, a.u + dt / (a.tarik ? 1.6 : 1.25)); const c = this.char; let tarik: number | undefined;
      if (a.tarik) { const k = Math.max(0, Math.min(1, (a.u - 0.18) / 0.72)), w = k * k * (3 - 2 * k), naik = Math.min(1, w * 1.7); r.position.lerpVectors(a.tarik.dari, a.tarik.ke, w); r.position.y = a.tarik.dari.y + (a.tarik.ke.y + 0.06 * Math.sin(Math.PI * w) - a.tarik.dari.y) * naik; tarik = w * (a.berdiri - 0.24); }
      r.rotation.x *= Math.exp(-dt * 8); const x = b.berdirikan(a.u, a.berdiri, (x, z) => this.samping(b, x, z).y - r.position.y, tarik);
      this.pos.copy(this.samping(b, a.sisi * x)); this.yaw = r.rotation.y; this.speed = 0; this.pose = 'sepeda'; c.dudukan = b.dudukan; c.root.position.copy(r.position); c.root.rotation.set(0, this.yaw, 0); c.update(dt, this.pose, 0);
      if (a.u >= 1) { b.parkir(); c.sambungkan = true; this.riding = true; this.setir = this.miring = this.macet = this.dongak = 0; this.roda = null; this.pantul = { o: 0, v: 0, laju: 0 }; b.naik(); a.tahap = 'naik'; a.u = 0; a.berdiri = 0.24; }
      return;
    }
    const naik = a.tahap === 'naik'; a.u = Math.max(0, Math.min(1, a.u + (naik ? dt / 0.95 : -dt / 0.85)));
    if (!naik) { const k = Math.exp(-dt * 8), { y, miring } = this.tapakParkir(b); this.dongak = miring + (this.dongak - miring) * k; r.position.y = y + (r.position.y - y) * k; r.rotation.x = this.dongak; }
    b.lompat(a.u, a.sisi, a.setir, (x, z) => this.samping(b, x, z).y - r.position.y, dt);
    const t = a.u * a.u * (3 - 2 * a.u); this.pos.lerpVectors(this.samping(b, a.sisi * b.fisik.berdiri), r.position, t); this.yaw = r.rotation.y; this.speed = 0; this.pose = 'sepeda';
    const c = this.char; c.dudukan = b.dudukan; this.tempel(); c.update(dt, this.pose, 0);
    if (naik && a.u >= 1) { this.pos.copy(r.position); this.aksi = null; if (b.jenis !== 'motor') sfx.bell(); }
    else if (!naik && a.u <= 0) { this.parkBike(r.position.x, r.position.z, this.yaw, b); this.riding = false; this.aksi = null; }
  }
  /** Naik atau turun seketika, misalnya saat permainan dimuat atau hari berganti. */
  toggleBike(b = this.bike) {
    this.aksi = this.kendali = null;
    this.riding = !this.riding;
    if (this.riding) {
      this.bike = b;
      this.yaw = this.bike.root.rotation.y; this.pos.copy(this.bike.root.position); this.vel.set(0, 0, 0); this.setir = this.miring = this.macet = 0; this.roda = null; this.bike.naik(); if (b.jenis !== 'motor') sfx.bell();
    } else {
      this.parkBike(this.pos.x, this.pos.z, this.yaw, this.bike);
      const { berat, turunSeketika } = this.bike.fisik, k = turunSeketika * (berat && !this.lega(this.bike, 1) && this.lega(this.bike, -1) ? -1 : 1); this.pos.x += Math.cos(this.yaw) * k; this.pos.z -= Math.sin(this.yaw) * k; this.vel.multiplyScalar(0.2);
      resolveCircle(this.pos, 0.32);
    }
  }
  teleport(x: number, z: number) { this.roda = this.kendali = null; if (!this.riding) this.aksi = null; this.pos.set(x, walkHeight(x, z), z); this.vel.set(0, 0, 0); }

  /** Tenaganya habis, jadi tidak bisa lari. Diisi game.ts. */ lelah = false; /** Sedang berlari atau mengebut naik sepeda. */ berlari = false;
  update(dt: number, input: Input | null, camYaw: number) {
    this.sepedaDiam(dt); this.berlari = false;
    if (this.kendali) { this.vel.set(0, 0, 0); this.grounded = true; this.jatuh = 0; this.bunyi.update(dt, 0, false, () => 'tanah'); return this.kendali(dt, input); }
    if (this.terpaku) { this.terpaku = false; this.vel.set(0, 0, 0); this.speed = 0; this.grounded = true; this.jatuh = 0; this.kayuh = false; this.bunyi.update(dt, 0, false, () => 'tanah'); this.pose = this.riding ? 'sepeda' : 'diam'; return this.sync(dt); }
    if (this.aksi) {
      input = null; const a = this.aksi;
      if (a.tahap === 'rem' && this.speed < 0.35 && this.bike.turun > 0.97) { a.tahap = 'turun'; a.u = 1; a.setir = this.setir; a.sisi = this.lega(this.bike, 1) || !this.lega(this.bike, -1) ? 1 : -1; }
      if (a.tahap !== 'rem') return this.jalankan(dt);
    }
    const a = input ? input.axis() : { x: 0, y: 0 }, { fisik } = this.bike, berat = this.riding && fisik.berat, yaw0 = this.yaw;
    const h0 = walkHeight(this.pos.x, this.pos.z), wet = h0 < -0.3 && this.pos.y < -0.15;
    if (this.pincang > 0) this.pincang -= dt; const run = !!input?.held('lari') && (this.riding || this.pincang <= 0) && (!this.lelah || (this.riding && this.bike.jenis === 'motor'));
    let max = this.riding ? fisik.laju[+run] : run ? 6.2 : LAJU_JALAN;
    if (this.boost > 0) { this.boost -= dt; max *= 1.25; } max = Math.min(max, this.batasLaju);
    if (wet) max *= this.riding ? 0.25 : h0 < -0.8 ? 0.5 : 0.62;
    this.mundur = this.riding && a.y < 0; const has = !this.mundur && (a.x !== 0 || a.y !== 0); this.berlari = run && has && !(this.riding && this.bike.jenis === 'motor');
    // arah gerak relatif kamera; kamera melihat ke -(sin yaw, cos yaw)
    const dx = -Math.sin(camYaw) * a.y + Math.cos(camYaw) * a.x, dz = -Math.cos(camYaw) * a.y - Math.sin(camYaw) * a.x;
    if (this.mundur) this.mundurkan(dt, a.x * (Math.cos(this.yaw - camYaw) > 0 ? 1 : -1), Math.min(1.1, max));
    else if (this.riding) this.gowes(dt, has, Math.atan2(dx, dz), max);
    else {
      if (has) { const diff = wrap(Math.atan2(dx, dz) - this.yaw); this.yaw += Math.max(-13 * dt, Math.min(13 * dt, diff)); }
      const k = Math.min(1, dt * (this.grounded ? 12 : 3)); this.vel.x += ((has ? dx * max : 0) - this.vel.x) * k; this.vel.z += ((has ? dz * max : 0) - this.vel.z) * k;
    }
    if (this.grounded && !this.riding && input?.hit('lompat')) { this.vel.y = wet ? 4 : 5.4; this.grounded = false; }
    this.vel.y -= 15 * dt;

    // langkah kecil agar tidak menembus dinding tipis saat ngebut
    const n = Math.ceil((Math.hypot(this.vel.x, this.vel.z) * dt) / 0.2) || 1;
    const bx = this.pos.x, bz = this.pos.z; let hantam = 0;
    if (berat) this.geserBerat(dt, yaw0);
    else for (let i = 0; i < n; i++) {
      this.pos.x += (this.vel.x * dt) / n; this.pos.z += (this.vel.z * dt) / n; const mx = this.pos.x, mz = this.pos.z;
      if (this.riding) resolveCircle(this.pos, 0.45); else if (!this.tembus) resolveCircle(this.pos, 0.32, this.pos.y, ((Math.hypot(this.vel.x, this.vel.z) + 1.5) * dt) / n);
      if (this.riding) { const { depan, belakang, jari = RODA_BIASA } = fisik, k = this.maju() < -0.05 ? belakang - jari + 0.235 : depan + jari - 0.255, ux = Math.sin(this.yaw) * k, uz = Math.cos(this.yaw) * k, q = { x: this.pos.x + ux, z: this.pos.z + uz }; if (resolveCircle(q, 0.26)) { this.pos.x = q.x - ux; this.pos.z = q.z - uz; } } // roda yang di muka arah gerak tidak menembus tembok
      const tx = this.pos.x - mx, tz = this.pos.z - mz, tl = Math.hypot(tx, tz); if (tl > 1e-5) hantam = Math.max(hantam, -(this.vel.x * tx + this.vel.z * tz) / tl);
    }
    if (this.riding && hantam > HANTAM) { this.terlempar(true); return this.jalankan(dt); }
    this.tabrak(dt);
    this.pos.x = Math.max(BOUNDS.minX, Math.min(BOUNDS.maxX, this.pos.x)); this.pos.z = Math.max(BOUNDS.minZ, Math.min(BOUNDS.maxZ, this.pos.z));
    this.speed = Math.hypot(this.pos.x - bx, this.pos.z - bz) / Math.max(dt, 1e-4);
    if (this.riding && this.speed < Math.hypot(this.vel.x, this.vel.z) * 0.6) { this.vel.x *= 0.8; this.vel.z *= 0.8; }

    if (this.riding) {
      this.vel.y = 0; this.grounded = true; this.jatuh = 0;
      if (this.gelinding(dt, bx, bz) && !berat) { this.terlempar(); return this.jalankan(dt); }
    } else {
    const g = Math.max(walkHeight(this.pos.x, this.pos.z), (this.vel.y <= 0 ? pijakan(this.pos.x, this.pos.z, this.pos.y) : null) ?? -9), diUdara = !this.grounded; if (diUdara) this.jatuh = Math.min(this.jatuh, this.vel.y);
    this.pos.y += this.vel.y * dt;
    if (this.pos.y <= g || (this.grounded && this.vel.y <= 0 && this.pos.y - g < 0.35)) {
      this.pos.y = g < this.pos.y ? g : this.pos.y + (g - this.pos.y) * Math.min(1, dt * 18);
      if (g - this.pos.y > 0.5) this.pos.y = g - 0.5;
      this.vel.y = 0; this.grounded = true;
    } else this.grounded = false;

    if (this.grounded) { if (diUdara && this.jatuh < -2) sfx.langkah(permukaan(this.pos.x, this.pos.z), 6, true); this.jatuh = 0; }
    }
    if (wet && !this.wasDeep) sfx.splash();
    this.wasDeep = wet;
    this.kayuh = has; this.bunyi.update(dt, this.riding && this.bike.jenis !== 'motor' ? this.speed : 0, has, () => permukaan(this.pos.x, this.pos.z));

    this.pose = this.riding ? 'sepeda' : !this.grounded ? 'udara' : this.speed > 0.4 ? (wet ? 'air' : this.speed > LAJU_LARI ? 'lari' : 'jalan') : 'diam';
    this.sync(dt);
  }
  /** Tiap roda menapak, terpental di gundukan, dan jatuh sendiri-sendiri. Mengembalikan true kalau ada yang masuk selokan. */
  private gelinding(dt: number, bx: number, bz: number) {
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw), L = Math.hypot(this.pos.x - bx, this.pos.z - bz), n = Math.ceil(L / 0.04) || 1, baru = !this.roda, letak = [this.bike.fisik.depan, this.bike.fisik.belakang]; let cebur = false, hentak = 0;
    this.roda ??= letak.map((z) => ({ y: walkHeight(this.pos.x + s * z, this.pos.z + c * z), v: 0 }));
    letak.forEach((z, i) => {
      const w = this.roda![i]; let g = -9, ujung = walkHeight(bx + s * z, bz + c * z), terjal = false;
      for (let k = 1; k <= n; k++) { const x = bx + ((this.pos.x - bx) * k) / n + s * z, q = bz + ((this.pos.z - bz) * k) / n + c * z; const lalu = ujung; ujung = walkHeight(x, q); g = Math.max(g, ujung); terjal ||= ujung - lalu > 0.006 + (L / n) * 0.5; if (diSelokan(x, q) && w.y < 0.16) cebur = true; }
      const naik = g - w.y, diam = w.v === 0; w.v -= 15 * dt; const y = w.y + w.v * dt;
      if (y <= g) {
        if (w.v < -0.9) hentak = Math.max(hentak, -w.v / 2);
        if (naik > 0.012 && terjal) { // gundukan atau tepi jalan: rodanya terpental, makin kencang makin tinggi
          w.v = Math.min(0.24 * this.speed, Math.sqrt(30 * naik)); w.y += Math.min(naik, Math.max(0.05, 3.5 * dt)); if (naik > 0.04) { hentak = Math.max(hentak, Math.min(1, this.speed / 8)); const { hentak: hilang = 0.05, goyah = 0 } = this.bike.fisik; this.vel.x *= 1 - hilang; this.vel.z *= 1 - hilang; this.oleng = Math.max(this.oleng, goyah * 1.6 * Math.min(1, this.speed / 8)); }
        } else { w.y = g; w.v = Math.max(0, w.v); } // yang baru terpental tidak ditahan lagi
      } else if (diam && w.y - ujung < 0.015 + L * 0.5) { w.y = ujung; w.v = 0; }
      else w.y = y;
    });
    if (hentak > 0.25 && !baru) sfx.guncang(Math.min(1, hentak));
    const y = this.roda[1].y + ((this.roda[0].y - this.roda[1].y) * -letak[1]) / (letak[0] - letak[1]), p = this.pantul, v = baru ? 0 : (y - this.pos.y) / Math.max(dt, 1e-4); this.pos.y = y;
    // badan tertinggal saat sepedanya terangkat, lalu terangkat dari sadel saat sepedanya turun
    p.v += Math.max(-2, Math.min(2, p.laju - v)) * 0.5 - (260 * p.o + 18 * p.v) * dt; p.laju = v; p.o = Math.max(-0.035, Math.min(0.045, p.o + p.v * dt));
    return cebur;
  }
  /** Laju searah hadap; negatif = mundur. */
  private maju() { return this.vel.x * Math.sin(this.yaw) + this.vel.z * Math.cos(this.yaw); }
  /** Mengerem, lalu mundur pelan didorong kaki kiri. `kiri` = 1 membelokkan setang ke kiri. */
  private mundurkan(dt: number, kiri: number, max: number) {
    const { depan, belakang, setir, genggam } = this.bike.fisik, J = depan - belakang; let v = this.maju(); v = v > 0.05 ? Math.max(0, v - (this.bike.fisik.rem ?? 9) * dt) : v + (-max - v) * (1 - Math.exp(-dt * 4));
    const batas = Math.min(0.5, setir, Math.atan((genggam * J) / Math.max(v * v, 0.5))); this.setir += (kiri * batas - this.setir) * (1 - Math.exp(-dt * 7)); this.miring *= Math.exp(-dt * 7);
    this.yaw = wrap(this.yaw + (this.belok = (v * Math.tan(this.setir)) / J) * dt); this.vel.x = Math.sin(this.yaw) * v; this.vel.z = Math.cos(this.yaw) * v;
  }
  /** Setang yang bergoyang (radian): di tanah kasar, sesudah terpental di lubang, dan sesudah menyenggol orang. Sepeda yang tahan hampir tidak goyang. */
  private goyangan(dt: number, v: number) {
    const f = this.bike.fisik; this.oleng *= Math.exp(-dt * 2.2); if (this.oleng < 0.004) this.oleng = 0; if (!f.goyah) return 0; this.goyangT += dt;
    const kasar = (KASAR[permukaan(this.pos.x, this.pos.z)] ?? 0) * f.goyah * Math.min(1, Math.max(0, v - 1) / 5); this.kasar += (kasar - this.kasar) * (1 - Math.exp(-dt * 5));
    return (this.kasar + this.oleng) * (0.65 * Math.sin(this.goyangT * 6.3) + 0.35 * Math.sin(this.goyangT * 10.7 + 1));
  }
  private goyangT = 0; private kasar = 0; private oleng = 0;
  /** Sepeda mengenai orang. `dorong` = berhenti, `oleng` = tertahan lalu goyang, `jatuh` = Farel terlempar dan sepedanya roboh. */
  menabrakOrang(akibat: 'dorong' | 'oleng' | 'jatuh') {
    if (akibat === 'jatuh' && !this.bike.fisik.berat) return this.terlempar(true);
    sfx.guncang(akibat === 'dorong' ? 0.4 : 0.7); this.vel.multiplyScalar(akibat === 'dorong' ? 0 : 0.45); if (akibat !== 'dorong') this.oleng = 0.34;
  }
  /** Sepeda berbelok lewat setang: makin kencang makin lebar beloknya, dan badannya miring ke dalam tikungan. */
  private gowes(dt: number, has: boolean, want: number, max: number) {
    const f = this.bike.fisik, J = f.depan - f.belakang, diff = has ? wrap(want - this.yaw) : 0; let v = this.maju(); if (f.tanjak) max *= diTanjakan(f.tanjak, Math.tan(-this.dongak));
    max *= 1 - Math.min(0.68, Math.abs(diff) * 0.34); v += ((has ? max : 0) - v) * Math.min(1, dt * (has ? (max < v ? f.gas[1] : f.gas[0]) : this.aksi ? 5 : f.gas[2]));
    const batas = Math.min(f.setir, Math.atan((f.genggam * J) / Math.max(v * v, 0.5))), mau = Math.max(-batas, Math.min(batas, Math.atan((4 * diff * J) / Math.max(v, 0.6))));
    this.setir += (mau - this.setir) * (1 - Math.exp(-dt * (f.sigap ?? 6))); const goyang = this.goyangan(dt, v); let belok = (Math.max(0, v) * Math.tan(this.setir + goyang)) / J;
    if (Math.abs(diff) > 0.4 && v < 1.4) belok += Math.sign(diff) * f.geser * (1 - v / 1.4); // hampir berhenti: sepedanya digeser dengan kaki, supaya tidak terjebak di depan tembok
    this.belok = belok; this.yaw = wrap(this.yaw + belok * dt); this.vel.x = Math.sin(this.yaw) * v; this.vel.z = Math.cos(this.yaw) * v;
    this.miring += (-Math.max(-0.42, Math.min(0.42, Math.atan((v * belok) / 9.8) * f.miring)) - this.miring) * (1 - Math.exp(-dt * 7));
  }
  /** Badan Farel ditempelkan ke tunggangannya, termasuk ayunan suspensinya. */
  private tempel() { const { acuan } = this.bike, r = this.char.root; acuan.updateWorldMatrix(true, false); acuan.getWorldPosition(r.position); acuan.getWorldQuaternion(r.quaternion); }
  sync(dt: number) {
    for (const b of this.sepeda) b.root.visible = (b === this.bike && this.riding) || b.root.position.distanceToSquared(this.pos) < 90 * 90;
    const r = this.char.root; this.char.dudukan = this.riding ? this.bike.dudukan : null;
    if (this.riding) {
      const b = this.bike.root, sx = Math.sin(this.yaw), cz = Math.cos(this.yaw), h = (x: number, z: number) => Math.max(-0.16, Math.min(0.16, walkHeight(this.pos.x + sx * z + cz * x, this.pos.z + cz * z - sx * x) - this.pos.y));
      // kedua roda mengikuti tinggi tanah masing-masing
      if (this.roda) this.dongak += (-Math.atan2(this.roda[0].y - this.roda[1].y, this.bike.fisik.depan - this.bike.fisik.belakang) - this.dongak) * (1 - Math.exp(-dt * 25));
      this.macet = this.kayuh && this.speed < 0.25 ? this.macet + dt : 0;
      b.position.copy(this.pos); b.rotation.y = this.yaw; b.rotation.x = this.dongak;
      this.bike.update(dt, { laju: this.maju() < 0 ? -this.speed : this.speed, kayuh: this.kayuh, ngebut: this.speed > this.bike.fisik.laju[0] + 0.5, setir: this.setir + (this.kasar + this.oleng) * Math.sin(this.goyangT * 6.3), miring: this.miring, berhenti: this.kayuh ? this.macet > 0.35 : this.maju() < 0.9, tanahKiri: h(0.23, 0.05), guncang: this.pantul.o, belok: this.belok });
      this.tempel();
    } else { r.position.copy(this.pos); r.rotation.set(0, this.yaw, 0); }
    this.char.update(dt, this.pose, this.speed);
  }
}
