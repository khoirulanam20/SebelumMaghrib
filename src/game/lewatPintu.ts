import * as THREE from 'three';
import type { Player } from '../actors/player';
import { mainkan } from '../core/audio';
import { walkHeight, type P2 } from '../world/layout';
import { DENAH, LAYER_BAYANGAN_RUANG, LAYER_RUANG, type Ruang } from '../world/ruang';
import { PINTU, petik, type RumahHidup } from '../world/rumahHidup';
import { diTapak, keTapak } from '../world/layout';

// Masuk dan keluar rumah Mbah tanpa layar gelap. Bagian luar dan dalam rumah digambar bergantian, tidak pernah bersamaan, jadi di lubang pintunya dipasang
// satu potret ruangan seberang yang diambil dari titik pergantian kamera. Saat kamera sampai di titik itu lubangnya sudah memenuhi layar, lalu dunianya ditukar: gambarnya sama persis.
const Q = DENAH.rumah, ROT = Q.tapak.rot, MUKA = Q.D, LANTAI = Q.lantai;
/** Lubang pintu: setengah lebar dan tinggi. */
const A = PINTU.a, TINGGI = 2.05;
/** Saat (detik): sampai di depan gagang, mulai membuka, terbuka, mulai lewat, dunianya ditukar, dan selesai. */
export const WAKTU = { sampai: 0.5, buka: 0.66, terbuka: 1.24, lewat: 0.98, tukar: 1.84, selesai: 2.5 };
const FOV = 42, MATA = LANTAI + 1.16;
const halus = (t: number) => { const u = Math.max(0, Math.min(1, t)); return u * u * (3 - 2 * u); }, antara = (a: number, b: number, t: number) => halus((t - a) / (b - a)), campur = (a: number, b: number, t: number) => a + (b - a) * t;
const V = new THREE.Vector3(), M = new THREE.Matrix4();
type UV = [u: number, v: number];
const titik = ([u, v]: UV): P2 => diTapak(Q.tapak, u, v);
/** Titik di sepanjang lintasan, `s` 0..1 menurut jaraknya, dan arahnya. */
export function susuri(jalur: UV[], s: number): { di: UV; arah: number } {
  const l = jalur.slice(1).map((q, i) => Math.hypot(q[0] - jalur[i][0], q[1] - jalur[i][1])), n = l.reduce((a, b) => a + b, 0); let sisa = Math.max(0, Math.min(1, s)) * n;
  for (let i = 0; i < l.length; i++) { if (sisa <= l[i] || i === l.length - 1) { const k = l[i] ? sisa / l[i] : 1, a = jalur[i], b = jalur[i + 1]; return { di: [campur(a[0], b[0], k), campur(a[1], b[1], k)], arah: Math.atan2(b[0] - a[0], b[1] - a[1]) }; } sisa -= l[i]; }
  return { di: jalur[0], arah: 0 };
}
/** Jarak kamera dari pintu supaya lubangnya memenuhi layar, dengan sedikit sisa. */
export const jarakTukar = (aspek: number) => Math.min(0.95, (A - 0.05) / (Math.tan((FOV * Math.PI) / 360) * aspek));

interface Alat {
  scene: THREE.Scene; camera: THREE.PerspectiveCamera; farel: Player; ruang: Ruang; rumah: RumahHidup;
  /** Gambar dunia sekali ke `ke` dari kamera permainan. Diisi main.ts. */ potret(ke: THREE.WebGLRenderTarget): void;
  /** Dunianya baru saja ditukar. */ tukar(masuk: boolean): void; usai(masuk: boolean): void;
  /** Tahan gambar terakhir di layar, dan pudarkan. */ larut: { tahan(siap: () => void): void; lepas(lama: number): void };
}

export class LewatPintu {
  aktif = false; private masuk = true; private t = 0; private ditukar = false;
  private awal: UV = [0, 0]; private depan: UV = [0, 0]; private mundur: UV = [0, 0]; private jalur: UV[] = [];
  private kam = { pos: new THREE.Vector3(), q: new THREE.Quaternion(), fov: 50 }; private d = 0.7; private hilir = 0; private akhirPos = new THREE.Vector3(); private akhirQ = new THREE.Quaternion(); private akhirFov = 50;
  private layar: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; private gambar: THREE.WebGLRenderTarget[] = []; /** Gambar terakhir sebelum ditukar sudah disalin. */ private salin: 'belum' | 'minta' | 'sudah' = 'belum'; private daun: THREE.Group | null = null;
  /** Pintunya masih terbuka, menunggu kamera lewat. */ private nanti = false; private sudahBuka = false;
  /** Sandal yang ditinggal di teras, selama Farel di dalam. */ private sandal: THREE.Group | null = null; private urutan = new Map<THREE.Object3D, number>(); private near = 0.1;

  constructor(private a: Alat) {
    const m = new THREE.ShaderMaterial({
      uniforms: { t: { value: null }, P: { value: new THREE.Matrix4() }, t2: { value: null }, P2: { value: new THREE.Matrix4() }, jauh: { value: 0 } }, fog: false, side: THREE.DoubleSide,
      vertexShader: 'uniform mat4 P, P2; varying vec4 vP, vP2; varying vec3 vD; void main() { vec4 w = modelMatrix * vec4(position, 1.); vD = w.xyz - cameraPosition; vP = P * w; vP2 = P2 * w; gl_Position = projectionMatrix * viewMatrix * w; }',
      // `jauh`: kedalamannya ditaruh di lantai ruangan itu (atau di ujung), supaya badan Farel yang sudah melewati ambang tetap terlihat di depannya, dan bayangan tanah di bawah rumah tetap tertutup
      // dua potret dari titik yang sama: yang tajam untuk yang memenuhi layar nanti, yang lebar untuk lubang pintunya seutuhnya
      fragmentShader: 'uniform sampler2D t, t2; uniform float jauh; uniform mat4 projectionMatrix; varying vec4 vP, vP2; varying vec3 vD; float dasar() { if (vD.y > -.001) return .99999; float z = (viewMatrix * vec4(vD, 0.)).z * (' + (LANTAI - 0.02).toFixed(3) + ' - cameraPosition.y) / vD.y; return min(.99999, .5 - .5 * (projectionMatrix[2][2] * z + projectionMatrix[3][2]) / z); } void main() { vec2 a = vP.xy / vP.w, b = vP2.xy / vP2.w; vec2 q = smoothstep(vec2(1.), vec2(.94), abs(a)); gl_FragColor = vec4(mix(texture2D(t2, b * .5 + .5).rgb, texture2D(t, a * .5 + .5).rgb, q.x * q.y), 1.); gl_FragDepth = jauh > .5 ? dasar() : gl_FragCoord.z;\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
    });
    this.layar = new THREE.Mesh(new THREE.PlaneGeometry(2 * A - 0.006, 1).translate(0, 0.5, 0), m); this.layar.frustumCulled = false; this.layar.visible = false; this.layar.renderOrder = 1; this.layar.layers.enable(LAYER_RUANG); this.layar.rotation.y = ROT; a.scene.add(this.layar);
  }

  /** `masuk` = dari teras ke dalam. */
  mulai(masuk: boolean) {
    const { farel: p, camera: c } = this.a, q = keTapak(Q.tapak, p.pos.x, p.pos.z); this.pasangDaun();
    Object.assign(this, { sudahBuka: this.nanti, nanti: false, aktif: true, masuk, t: 0, ditukar: false, salin: 'belum', awal: [q.u, q.v] }); this.near = c.near;
    // gagangnya di kiri kalau dilihat dari luar, dan daunnya membuka ke luar
    this.depan = masuk ? [-0.4, MUKA + 0.5] : [-0.3, MUKA - 0.48]; this.mundur = masuk ? [-0.56, MUKA + 0.78] : [-0.16, MUKA - 0.36];
    this.jalur = masuk ? [this.mundur, [-0.16, MUKA + 0.42], [0, MUKA], [0, MUKA - 1.15]] : [this.mundur, [0, MUKA], [0, MUKA + 0.6], [0, MUKA + 1.45]];
    this.kam.pos.copy(c.position); this.kam.q.copy(c.quaternion); this.kam.fov = c.fov; this.d = jarakTukar(c.aspect); this.hilir = 0;
    p.kendali = (dt) => this.gerak(dt); p.pose = 'diam'; this.ambilPotret();
    p.char.root.traverse((o) => { this.urutan.set(o, o.renderOrder); o.renderOrder = 2; }); for (const o of this.daun?.children ?? []) o.renderOrder = 2;
  }
  /** Kamera di titik pergantian: lurus ke pintu. */
  private titikTukar(pos: THREE.Vector3, q: THREE.Quaternion) {
    const s = this.masuk ? 1 : -1, k = titik([0, MUKA + s * this.d]), l = titik([0, MUKA - s]); pos.set(k.x, MATA, k.z); M.lookAt(pos, V.set(l.x, MATA, l.z), THREE.Object3D.DEFAULT_UP); q.setFromRotationMatrix(M);
  }
  /** Potret ruangan seberang dari titik pergantian. Farel tidak ikut. */
  private ambilPotret() {
    const { camera: c, ruang, farel: p, rumah } = this.a, { masuk } = this, h = Math.min(900, Math.round(innerHeight * Math.min(2, devicePixelRatio))), r = p.char.root, aspek = c.aspect, pos = c.position.clone(), q = c.quaternion.clone(), fov = c.fov, sandal = this.sandal?.visible;
    const lebar = (Math.atan((A + 0.02) / this.d) * 360) / Math.PI, atas = (Math.atan(Math.max(MATA - LANTAI, LANTAI + TINGGI - MATA) / this.d) * 360) / Math.PI, aspek2 = Math.tan((lebar * Math.PI) / 360) / Math.tan((atas * Math.PI) / 360); r.visible = false; this.layar.visible = false;
    if (masuk) ruang.masuk('rumah'); else { ruang.keluar(); rumah.atur(0, 1); c.near = this.d + 0.12; /* dindingnya di antara kamera dan halaman: dipotong */ }
    this.titikTukar(c.position, c.quaternion); const u = this.layar.material.uniforms, near = c.near; u.jauh.value = 0;
    for (const [fov, asp, tinggi, t, P] of [[FOV, aspek, h, 't', 'P'], [atas, aspek2, Math.round(h * 1.1), 't2', 'P2']] as const) {
      const g = new THREE.WebGLRenderTarget(Math.round(tinggi * asp), tinggi, { type: THREE.HalfFloatType, samples: 4 }); this.gambar.push(g); c.fov = fov; c.aspect = asp; c.near = near; c.updateProjectionMatrix(); c.updateMatrixWorld(true); if (masuk) ruang.segarkan(r.position);
      this.a.potret(g); c.near = this.near; c.updateProjectionMatrix(); u[P].value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); u[t].value = g.texture;
    }
    c.aspect = aspek;
    if (masuk) { ruang.keluar(); rumah.atur(0, 0); } else { rumah.atur(0, null); ruang.masuk('rumah'); } r.visible = true; if (this.sandal) this.sandal.visible = !!sandal;
    c.position.copy(pos); c.quaternion.copy(q); c.fov = fov; c.updateProjectionMatrix(); c.updateMatrixWorld(true);
  }
  /** Daun pintu sisi dalam dilepas dari dindingnya, sekali saja. Dibalik kiri kanan, supaya gagangnya di tepi yang sama dengan sisi luarnya. */
  private pasangDaun() {
    if (this.daun) return; const g = this.a.ruang.dindingDepan('rumah'); if (!g) return; g.updateMatrixWorld(true); const balik = g.matrixWorld.clone().invert(), daftar: THREE.Mesh[] = []; g.traverse((o) => { if ((o as THREE.Mesh).isMesh && (o as THREE.Mesh).geometry.index) daftar.push(o as THREE.Mesh); });
    const grup = (this.daun = new THREE.Group()); grup.matrixAutoUpdate = false; g.add(grup);
    for (const m of daftar) {
      const p = m.geometry.attributes.position, i = m.geometry.index!, L = balik.clone().multiply(m.matrixWorld), ada = new Uint8Array(p.count), ikut: number[] = [], diam: number[] = [];
      for (let n = 0; n < p.count; n++) { V.fromBufferAttribute(p, n).applyMatrix4(L); ada[n] = +(Math.abs(V.x) < A + 0.003 && V.y - LANTAI > 0.03 && V.y - LANTAI < TINGGI + 0.004 && V.z < MUKA - 0.006 && V.z > MUKA - 0.14); }
      for (let n = 0; n < i.count; n += 3) ada[i.getX(n)] && ada[i.getX(n + 1)] && ada[i.getX(n + 2)] ? ikut.push(n) : diam.push(i.getX(n), i.getX(n + 1), i.getX(n + 2)); if (!ikut.length) continue;
      const d = petik(m.geometry, ikut).applyMatrix4(L).scale(-1, 1, 1), x = d.index!; for (let n = 0; n < x.count; n += 3) { const s = x.getX(n + 1); x.setX(n + 1, x.getX(n + 2)); x.setX(n + 2, s); }
      m.geometry.setIndex(diam); const o = new THREE.Mesh(d, m.material); o.receiveShadow = true; o.layers.set(LAYER_RUANG); o.layers.enable(LAYER_BAYANGAN_RUANG); grup.add(o);
    }
  }
  /** Gagangnya di dunia, menurut bukaan `k`. */
  private gagang(k: number) { const s = this.masuk ? 1 : -1; M.makeRotationY(halus(k) * PINTU.sudut); V.set(-0.36 - ENGSEL.x, 0, MUKA + 0.11 * s - ENGSEL.z).applyMatrix4(M); const q = titik([V.x + ENGSEL.x, V.z + ENGSEL.z]); return V.set(q.x, LANTAI + 1.03, q.z); }
  private bukaan() { return this.sudahBuka ? 1 : Math.max(0, Math.min(1, (this.t - WAKTU.buka) / (WAKTU.terbuka - WAKTU.buka))); }
  private aturDaun(k: number) { if (this.ditukar === this.masuk) { const o = this.daun; if (o) { o.matrix.makeTranslation(ENGSEL.x, 0, ENGSEL.z).multiply(M.makeRotationY(halus(k) * PINTU.sudut)).multiply(M2.makeTranslation(-ENGSEL.x, 0, -ENGSEL.z)); o.matrixWorldNeedsUpdate = true; } } else this.a.rumah.atur(0, k); }

  private gerak(dt: number) {
    const W = WAKTU, { masuk, a } = this, p = a.farel, lalu = this.t, t = (this.t += dt), k = this.bukaan(), ke = ROT + (masuk ? Math.PI : 0); let uv: UV, yaw = ke, laju = 0;
    if (t < W.sampai) { const e = antara(0, W.sampai, t), jauh = Math.hypot(this.depan[0] - this.awal[0], this.depan[1] - this.awal[1]); uv = [campur(this.awal[0], this.depan[0], e), campur(this.awal[1], this.depan[1], e)]; laju = jauh > 0.12 ? Math.min(3, jauh / W.sampai) : 0; }
    else if (t < W.lewat) { const e = antara(W.buka + 0.05, W.lewat, t); uv = [campur(this.depan[0], this.mundur[0], e), campur(this.depan[1], this.mundur[1], e)]; laju = e > 0.02 && e < 0.98 ? 0.8 : 0; }
    else { const u = (t - W.lewat) / (W.selesai - W.lewat), s = susuri(this.jalur, u * (1.18 - 0.18 * u)); uv = s.di; yaw = ROT + s.arah; laju = u < 0.94 ? 1.5 : 0; }
    if (lalu < W.buka && t >= W.buka && !this.sudahBuka) mainkan('pintu_buka', { vol: 0.42 }); if (lalu < W.lewat && t >= W.lewat && masuk) this.lepasSandal();
    const q = titik(uv), b = yaw - p.yaw; p.pos.set(q.x, walkHeight(q.x, q.z), q.z); p.yaw += Math.atan2(Math.sin(b), Math.cos(b)) * Math.min(1, dt * 11); p.speed = laju; p.pose = laju ? 'jalan' : 'diam'; p.sync(dt);
    if (!masuk && this.sandal?.visible && this.ditukar && uv[1] > MUKA + 0.5) this.sandal.visible = false;
    // tangan kanannya menuju gagang, ikut mengayun sebentar, lalu lepas
    const w = this.sudahBuka ? 0 : antara(W.sampai - 0.24, W.buka - 0.03, t) * (1 - antara(0.45, 0.72, k)); if (w > 0.01) p.char.raih('R', this.gagang(k), w);
    this.layar.visible = k > 0 && !this.ditukar; if (this.layar.visible) { const o = titik([0, MUKA + (masuk ? 0.0055 : -0.0055)]), g = this.layar.material; this.layar.position.set(o.x, LANTAI + 0.06, o.z); this.layar.scale.y = TINGGI - 0.055; const jauh = !masuk || k > 0.8; /* dari dalam daunnya menjauh, jadi tidak pernah di depan lubangnya */ g.uniforms.jauh.value = +jauh; g.depthFunc = jauh ? THREE.AlwaysDepth : THREE.LessEqualDepth; }
    this.aturDaun(k); if (!this.ditukar && t >= W.tukar - 0.02) { if (this.salin === 'belum') { this.salin = 'minta'; this.a.larut.tahan(() => { this.salin = 'sudah'; }); } else if (this.salin === 'sudah' || t > W.tukar + 0.15) this.tukar(); } if (t >= W.selesai) this.selesai();
  }
  /** Sepasang sandal tertinggal persis di tempat kakinya. */
  private lepasSandal() {
    const c = this.a.farel.char, r = c.root; this.sandal?.removeFromParent(); this.sandal = null; if (c.outfit.shoes) return;
    const g = new THREE.Group(), geo = c.bentukSandal(), m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), kiri = new THREE.Mesh(geo, m), kanan = new THREE.Mesh(geo.clone().scale(-1, 1, 1), m);
    const a = kanan.geometry.attributes; for (const n of ['position', 'normal', 'color'] as const) for (let i = 0; i < a[n].count; i += 3) for (let j = 0; j < 3; j++) { const s = a[n].getComponent(i + 1, j); a[n].setComponent(i + 1, j, a[n].getComponent(i + 2, j)); a[n].setComponent(i + 2, j, s); }
    kiri.position.set(0.085, 0.02, 0.03); kanan.position.set(-0.085, 0.02, 0.01); kanan.rotation.y = 0.12; kiri.rotation.y = -0.05; for (const o of [kiri, kanan]) { o.castShadow = o.receiveShadow = true; g.add(o); }
    g.position.copy(r.position); g.rotation.y = r.rotation.y; g.scale.copy(r.scale); this.a.scene.add(g); this.sandal = g;
  }
  /** Sandalnya sedang di teras atau Farel sudah di dalam, jadi kakinya telanjang. */
  get telanjang() { return this.aktif && (this.masuk ? this.t >= WAKTU.lewat : !!this.sandal?.visible || !this.ditukar); }
  /** Farel keluar lewat jalan lain: sandalnya sudah dipakai. */
  bereskan() { if (this.sandal) this.sandal.visible = false; }
  private tukar() {
    const { ruang, rumah } = this.a, { masuk } = this; this.ditukar = true; this.a.larut.lepas(0.22); this.layar.visible = false; this.kembalikanUrutan();
    if (masuk) { ruang.masuk('rumah'); rumah.atur(0, null); this.aturDaun(1); } else { this.tutupDaun(); ruang.keluar(); rumah.atur(0, 1); } this.a.tukar(masuk);
  }
  private tutupDaun() { if (this.daun) { this.daun.matrix.identity(); this.daun.matrixWorldNeedsUpdate = true; } }
  private kembalikanUrutan() { for (const [o, n] of this.urutan) o.renderOrder = n; this.urutan.clear(); for (const o of this.daun?.children ?? []) o.renderOrder = 0; }
  private selesai() {
    const { farel: p, rumah, camera: c } = this.a, { masuk } = this, ke = titik(this.jalur[this.jalur.length - 1]); if (!this.ditukar) this.tukar(); this.aktif = false; c.near = this.near; c.updateProjectionMatrix();
    this.tutupDaun(); if (!masuk) { this.nanti = true; rumah.atur(0, 1); this.bereskan(); } else mainkan('pintu_tutup', { vol: 0.34 });
    p.kendali = null; p.teleport(ke.x, ke.z); p.yaw = ROT + (masuk ? Math.PI : 0); p.speed = 0; p.pose = 'diam'; const u = this.layar.material.uniforms; u.t.value = u.t2.value = null; for (const g of this.gambar) g.dispose(); this.gambar = []; this.a.usai(masuk);
  }
  /** Tombol ditekan: langsung sampai. */
  lewati() { if (this.aktif && this.t > 0.25) { this.t = WAKTU.selesai; this.selesai(); } }

  /** Dipanggil sesudah kamera biasa diatur, supaya akhirnya menyambung ke sana. */
  kamera(lihat: THREE.Vector3, dt: number) {
    const c = this.a.camera, W = WAKTU;
    if (this.nanti && !this.aktif && this.hilir <= 0) { const q = keTapak(Q.tapak, c.position.x, c.position.z); if (q.v > MUKA + 1.05 || Math.abs(q.u) > 1.3) { this.nanti = false; this.a.rumah.tutup(0); mainkan('pintu_tutup', { vol: 0.3 }); } }
    if (!this.aktif && this.hilir <= 0) return;
    this.akhirPos.copy(c.position); this.akhirQ.copy(c.quaternion); this.akhirFov = c.fov; const { masuk, t } = this, s = masuk ? 1 : -1;
    if (this.aktif && !this.ditukar) {
      // mundur sedikit supaya pintunya terlihat utuh, lalu maju menyusul Farel
      const a = halus(t / 0.75), b = antara(0.8, W.tukar, t), k = titik([0.16, MUKA + s * 2.5]), l = titik([-0.08, MUKA]); c.position.copy(this.kam.pos).lerp(V.set(k.x, LANTAI + 1.5, k.z), a); M.lookAt(V, TUJU.set(l.x, LANTAI + 1.02, l.z), THREE.Object3D.DEFAULT_UP); c.quaternion.copy(this.kam.q).slerp(Q1.setFromRotationMatrix(M), a);
      this.titikTukar(POS, Q1); c.position.lerp(POS, b); c.quaternion.slerp(Q1, b); c.fov = campur(campur(this.kam.fov, 50, a), FOV, b); this.hilir = 1;
    } else {
      if (this.aktif) { this.titikTukar(POS, Q1); this.hilir = 1 - antara(W.tukar + 0.08, W.selesai + 0.35, t); } else this.hilir = Math.max(0, this.hilir - dt / 0.35);
      // keluar: kamera lewat pintunya dulu, baru berbelok ke tempat biasanya
      const k = 1 - this.hilir; if (!masuk) { const q = titik([0, campur(MUKA - this.d, MUKA + 0.5, antara(0, 0.6, k))]); POS.set(q.x, MATA, q.z); } const e = masuk ? halus(k) : antara(0.45, 1, k);
      c.position.copy(POS).lerp(this.akhirPos, e); c.quaternion.copy(Q1).slerp(this.akhirQ, e); c.fov = campur(FOV, this.akhirFov, e); lihat.copy(this.a.farel.pos).setY(this.a.farel.pos.y + 1.15);
      // dinding depan rumah masih di antara kamera dan halaman
      const v = keTapak(Q.tapak, c.position.x, c.position.z).v; c.near = !masuk && v < MUKA + 0.14 ? Math.max(this.near, MUKA + 0.14 - v) : this.near;
    }
    c.updateProjectionMatrix();
  }
}
const ENGSEL = { x: PINTU.a - 0.008, z: PINTU.z + 0.068 }, M2 = new THREE.Matrix4(), Q1 = new THREE.Quaternion(), POS = new THREE.Vector3(), TUJU = new THREE.Vector3();
