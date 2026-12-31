import * as THREE from 'three';
import { Loop, mainkan, sfx } from '../../core/audio';
import { layar, tulisanTombol } from '../../core/setelan';
import { soft } from '../../core/materials';
import { kanvasLayangan } from '../../ui/gambarLayang';
import { walkHeight, type P2 } from '../../world/layout';
import { AduLayang, LawanLayang, Terbang, WARNA, angin, batasTegang, kataAngin, type LAWAN, type Kendali, type Layangan } from '../layangAturan';
import { Pemeran, type P3, type Titik } from '../pemeran';
import { rakit, silinder } from './benda';
import type { Buat, Orang } from './jenis';

/** Tempat berdiri di tepi sawah barat daya, dekat Dusun Kidul, dan arah anginnya: layangannya terbang di atas sawah, ke arah gunung. */
export const TITIK_LAYANG: P2 = { x: -87.6, z: 68 }, ARAH_ANGIN = Math.atan2(-360 + 87.6, 430 - 68);
/** Tempat berdiri lawannya, di samping Farel dan masih di tanah kering. */
export const TITIK_LAWAN: P2 = { x: TITIK_LAYANG.x - Math.cos(ARAH_ANGIN) * 2.2, z: TITIK_LAYANG.z + Math.sin(ARAH_ANGIN) * 2.2 };
const EKOR = 6, M = new THREE.Matrix4(), O = new THREE.Object3D(), C = new THREE.Color();
/** Layangan di dunia: kertasnya sedikit melengkung, dan ekornya melambai. Tingginya satu satuan, gambarnya menghadap +z. */
export class BentukLayang {
  readonly g = new THREE.Group(); private muka: THREE.Mesh; private ekor: THREE.InstancedMesh;
  constructor(scene: THREE.Scene, l: Layangan) {
    const t = new THREE.CanvasTexture(kanvasLayangan(l)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const p = new THREE.PlaneGeometry(1.04, 1.04, 6, 1), a = p.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, -0.32 * a.getX(i) ** 2); p.computeVertexNormals();
    this.muka = new THREE.Mesh(p, soft({ map: t, alphaTest: 0.5, side: THREE.DoubleSide })); const pita = new THREE.BufferGeometry(); pita.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, -0.07, 0.035, 0, -0.07, -0.035, 0, 0, 0, 0, 0.07, -0.035, 0, 0.07, 0.035, 0], 3)); pita.computeVertexNormals();
    this.ekor = new THREE.InstancedMesh(pita, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), EKOR); for (let i = 0; i < EKOR; i++) this.ekor.setColorAt(i, C.set(WARNA[i % 2 ? l.a : l.b])); this.ekor.frustumCulled = false; this.muka.castShadow = true; this.g.add(this.muka, this.ekor); scene.add(this.g); this.kibar(0, 0);
  }
  /** `geser` = laju ke samping, membuat ekornya tertinggal. */
  kibar(t: number, geser: number) { for (let i = 0; i < EKOR; i++) { const k = i + 1; O.position.set(Math.sin(t * 5 - i * 0.8) * 0.022 * k - geser * 0.03 * k * k * 0.3, -0.5 - 0.1 * k, 0.01 * k); O.rotation.set(0, 0, Math.sin(t * 7 - i) * 0.5); O.updateMatrix(); this.ekor.setMatrixAt(i, M.copy(O.matrix)); } this.ekor.instanceMatrix.needsUpdate = true; }
  buang() { this.g.removeFromParent(); this.muka.geometry.dispose(); const m = this.muka.material as THREE.MeshToonMaterial; m.map?.dispose(); m.dispose(); this.ekor.geometry.dispose(); (this.ekor.material as THREE.Material).dispose(); this.ekor.dispose(); }
}
const RUAS = 14;
/** Benang dari tangan ke layangannya, melendut kalau kendur. */
class Benang {
  readonly m: THREE.Line; private a = new THREE.BufferAttribute(new Float32Array((RUAS + 1) * 3), 3);
  constructor(scene: THREE.Scene, warna: number) { const g = new THREE.BufferGeometry(); g.setAttribute('position', this.a); this.m = new THREE.Line(g, new THREE.LineBasicMaterial({ color: warna, transparent: true, opacity: 0.85 })); this.m.frustumCulled = false; scene.add(this.m); }
  tarik(a: THREE.Vector3, b: THREE.Vector3, kendur: number) { const turun = a.distanceTo(b) * 0.16 * kendur; for (let i = 0; i <= RUAS; i++) { const k = i / RUAS; this.a.setXYZ(i, a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k - 4 * k * (1 - k) * turun, a.z + (b.z - a.z) * k); } this.a.needsUpdate = true; }
  buang() { this.m.removeFromParent(); this.m.geometry.dispose(); (this.m.material as THREE.Material).dispose(); }
}
export type HasilTerbang = 'turun' | 'jatuh' | 'putus' | 'menang' | 'kalah';
/** Menerbangkan layangan, sendiri atau mengadu. `akhir` diisi letak layangan yang putus, supaya jatuhnya bersambung. */
export const terbang = (l: Layangan, lawan: { nama: string; o: Orang; data: (typeof LAWAN)[string] } | null, akhir: THREE.Vector3): Buat => (d, usai) => {
  const p = d.player, h = d.hud, { x, z } = TITIK_LAYANG, T = tulisanTombol, kencang = angin(d.s.day, d.s.hour), y0 = walkHeight(x, z), aku = new Terbang(l, kencang, Math.random() * 40), o = lawan?.o, dia = lawan && new Terbang(lawan.data.l, kencang, Math.random() * 40), adu = dia && new AduLayang(aku, dia), otak = lawan && new LawanLayang(lawan.data.lihai, Math.random); if (p.riding) p.toggleBike();
  if (dia) { dia.panjang = 20; dia.naik = 0.7; dia.sisi = 0.35; } const maju = { x: Math.sin(ARAH_ANGIN), z: Math.cos(ARAH_ANGIN) }, S = TITIK_LAWAN; if (o) Object.assign(o, { x: S.x, z: S.z, yaw: ARAH_ANGIN, ke: undefined, patuh: true, dipegang: true });
  const satu = new BentukLayang(d.scene, l), dua = lawan && new BentukLayang(d.scene, lawan.data.l), tali = new Benang(d.scene, 0xffffff), tali2 = dua && new Benang(d.scene, 0xffe08a), suara = new Loop('angin'), farel = new Pemeran('Farel', p.char, null), teman = lawan && new Pemeran(lawan.nama, lawan.o.c, lawan.o);
  const A = new THREE.Vector3(), B = new THREE.Vector3(), V = new THREE.Vector3(), W = new THREE.Vector3(), K1 = new THREE.Vector3(), K2 = new THREE.Vector3(), lihat1: P3 = [0, 0, 0], lihat2: P3 = [0, 0, 0]; let t = 0, fase: 'main' | 'usai' = 'main', usaiT = 0, hasil: HasilTerbang = 'turun', ulur = 0, tarikT = 0, peringatan = 0, gesekT = 0, tunjuk = false, kaliGesek = 0, k: Kendali = { tarik: 0, belok: 0 };
  /** Letaknya di dunia. Sudutnya direndahkan supaya Farel dan layangannya muat di satu layar, dan ukurannya membesar supaya tetap terbaca dari jauh. */
  const letak = (q: Terbang, v: THREE.Vector3) => { const e = q.naik * 0.66, a = ARAH_ANGIN - q.sisi, r = q.panjang * Math.cos(e); return v.set(x + Math.sin(a) * r, y0 + 0.9 + Math.sin(e) * q.panjang, z + Math.cos(a) * r); }, skala = (q: Terbang) => 0.55 + q.panjang * 0.045;
  const pasang = (b: BentukLayang, q: Terbang, v: THREE.Vector3) => { b.g.position.copy(v); b.g.scale.setScalar(skala(q)); b.g.rotation.set(0.35, ARAH_ANGIN + Math.PI - q.sisi, 0, 'YXZ'); b.g.rotateZ(-q.vSisi * 0.7 - q.l.miring * 0.25 + Math.sin(t * 9) * 0.03 * (1 - q.l.rapi)); b.kibar(t, q.vSisi); };
  const petunjuk = (ya: boolean) => { if (ya === tunjuk) return; tunjuk = ya; h.ajar(ya ? (layar.sentuh ? [['Jempol kiri', 'atas mengulur, bawah menarik, samping membelok'], ['Tombol kanan', 'menyentak']] : [[T('maju'), 'mengulur benang'], [T('mundur'), 'menarik'], [`${T('kiri')} ${T('kanan')}`, 'membelok'], [`${T('interaksi')} / klik`, 'menyentak']]) : null); };
  const tamat = (q: HasilTerbang) => {
    fase = 'usai'; hasil = q; usaiT = q === 'turun' ? 0.1 : 2; h.prompt(null); petunjuk(false); h.ukur(null); const siapa = lawan?.data.sebut; const ucapnya = (i: 1 | 2) => lawan!.data.kata[i]; akhir.copy(q === 'menang' ? K2 : K1); if (q === 'turun') return; if (q === 'jatuh') { sfx.fail(); farel.main('garuk'); return h.toast('Nyungsep. Untung nggak sobek.', 2.6); }
    mainkan('klik', { vol: 0.9, laju: 2.2 }); if (q === 'menang') { sfx.win(); farel.main('jingkrak'); teman?.main('kaget'); h.toast(`Punya ${siapa} putus!`, 2.4); if (siapa) h.gumam(siapa, ucapnya(1), 2.4); } else { sfx.fail(); farel.main('kaget'); teman?.main('jingkrak'); h.toast(siapa && q === 'kalah' ? `Benangmu putus digesek ${siapa}` : 'Benangnya putus! Ketarik terlalu kencang', 2.6); if (siapa) h.gumam(siapa, ucapnya(2), 2.4); }
  };
  h.toast(kataAngin(kencang), 2.4);
  return {
    bebas: false, terus: true, fov: 62, get berhenti() { return fase === 'usai' ? null : () => tamat('turun'); },
    update(dt) {
      t += dt; if (h.blocking && !h.busyFade) return; if (fase === 'usai') { if (usaiT > 0 && (usaiT -= dt) <= 0) usai(hasil); return; }
      const s = d.input.axis(), sentak = t > 0.6 && (d.input.hit('interaksi') || d.input.klik.baru), pendek = aku.panjang < 5 && t > 3; if (pendek && sentak) return tamat('turun'); k = { tarik: -s.y, belok: s.x, sentak }; if (sentak) sfx.sapu();
      aku.update(dt, k); if (s.y > 0.4) ulur += dt; if (s.y < -0.4) tarikT += dt; petunjuk(t < 40 && (ulur < 1.2 || tarikT < 0.8)); h.prompt(pendek ? 'Gulung benangnya' : null);
      if (adu && dia && otak) { dia.update(dt, otak.kendali(dt, dia, aku)); adu.update(dt); if (adu.gesek) { if ((gesekT -= dt) <= 0) { gesekT = 0.22; mainkan('langkah_rumput_jalan', { vol: 0.5, laju: 1.9 + Math.random() * 0.4 }); } if (!kaliGesek++) h.toast('Benangnya bergesekan! Ulur atau tarik yang cepat', 3); } }
      const batas = batasTegang(l); if (aku.tegang > batas && (peringatan -= dt) <= 0) { peringatan = 2.4; h.toast(aku.aus > 0.5 ? 'Mau putus! Ulur!' : 'Kekencangan, ulur dikit', 1.6); } else if (aku.naik < 0.2 && (peringatan -= dt) <= 0) { peringatan = 2.4; h.toast(aku.panjang > 5 ? 'Turun! Tarik!' : 'Tunggu angin', 1.6); }
      const utuh = (a: Terbang, i: 0 | 1) => Math.max(0, Math.round(100 * (1 - Math.max(a.aus, adu!.kikis[i])))); h.ukur(Math.min(1, aku.tegang / batas), adu && dia ? `Benangmu ${utuh(aku, 0)}%  ·  ${lawan!.data.sebut} ${utuh(dia, 1)}%  ·  ${Math.round(aku.panjang)} m` : `Benang ${Math.round(aku.panjang)} m  ·  tegangan`, 'layang');
      const q = adu ? adu.selesai : null; if (q === 'menang') tamat('menang'); else if (aku.keadaan === 'jatuh') tamat('jatuh'); else if (aku.keadaan === 'putus') tamat('putus'); else if (q === 'kalah') tamat('kalah');
    },
    akhir(dt) {
      const w = aku.angin; suara.atur(0.1 + 0.22 * w, 0.85 + 0.35 * w); p.pos.set(x, y0, z); p.yaw = ARAH_ANGIN - (fase === 'main' ? aku.sisi * 0.5 : 0); p.char.root.position.copy(p.pos); p.char.root.rotation.set(0, p.yaw, 0);
      const lepas1 = fase === 'usai' && (hasil === 'putus' || hasil === 'kalah'), lepas2 = fase === 'usai' && hasil === 'menang', hanyut = (v: THREE.Vector3) => { v.x += maju.x * dt * 5 + Math.sin(t * 3) * dt * 2; v.z += maju.z * dt * 5; v.y -= dt * 1.4; akhir.copy(v); };
      if (lepas1) hanyut(K1); else letak(aku, K1); pasang(satu, aku, K1); if (hasil === 'jatuh' && fase === 'usai') { K1.y = Math.max(y0 + 0.3, K1.y - (2 - usaiT) * 6); satu.g.position.copy(K1); } if (dua && dia) { if (lepas2) hanyut(K2); else letak(dia, K2); pasang(dua, dia, K2); }
      // dua tangan: yang kanan menarik benang, yang kiri memegang gulungannya
      const tangan = (r: Pemeran, yaw: number, di: P2, laju: number, q: Terbang) => { const f = { x: Math.sin(yaw), z: Math.cos(yaw) }, tarik = Math.sin(t * (laju < -0.3 ? 9 : 4)) * Math.min(1, Math.abs(laju) / 2) * 0.09 + q.tegang * 0.03; r.raihKe = 1; r.tuju = (v) => v.set(di.x + f.x * (0.27 - tarik) + f.z * -0.06, y0 + 0.78 + tarik * 0.6, di.z + f.z * (0.27 - tarik) + f.x * 0.06); r.tujuKiri = (v) => v.set(di.x + f.x * 0.2 + f.z * 0.1, y0 + 0.6, di.z + f.z * 0.2 - f.x * 0.1); };
      const main = fase === 'main'; lihat1[0] = K1.x; lihat1[1] = K1.y; lihat1[2] = K1.z; lihat2[0] = K2.x; lihat2[1] = K2.y; lihat2[2] = K2.z; const titik = (q: Titik, v: THREE.Vector3) => (typeof q === 'string' ? p.char.kepala(v) : v.set(...q));
      if (main) tangan(farel, p.yaw, p.pos, aku.laju, aku); else { farel.raihKe = 0; farel.tujuKiri = null; } farel.lihat = lepas2 ? lihat2 : lihat1; farel.update(dt, -1, titik, true, V); p.char.genggam('R'); p.char.genggam('L'); p.char.telapakTangan('R', A); tali.m.visible = !lepas1; tali.tarik(A, K1, Math.max(0, 1 - aku.tegang * 2.2));
      if (o && teman && dia && tali2) { if (main) tangan(teman, o.yaw, S, dia.laju, dia); else { teman.raihKe = 0; teman.tujuKiri = null; } teman.lihat = lepas1 ? lihat1 : lihat2; teman.update(dt, -1, titik, true, V); o.c.genggam('R'); o.c.telapakTangan('R', B); tali2.m.visible = !lepas2; tali2.tarik(B, K2, Math.max(0, 1 - dia.tegang * 2.2)); }
    },
    kamera(c, lihat, dt) {
      const u = t < 0.1 ? 1 : Math.min(1, dt * 3), a = ARAH_ANGIN - aku.sisi * 0.45, r = 3.7, e = Math.min(0.5, aku.naik * 0.36), pd = innerHeight < 480 ? 0.03 : 0; c.position.lerp((V.set(x - Math.sin(a) * r + Math.cos(a) * -0.5, 0, z - Math.cos(a) * r + Math.sin(a) * 0.5), V.y = Math.max(y0 + 0.5, walkHeight(V.x, V.z) + 0.3), V), u); lihat.lerp(W.set(c.position.x + Math.sin(a) * 10, c.position.y + Math.tan(e + pd) * 10, c.position.z + Math.cos(a) * 10), u); return true;
    },
    tutup() {
      suara.henti(); h.ukur(null); h.prompt(null); petunjuk(false); p.char.usaiEkspresi(); o?.c.usaiEkspresi(); if (o) Object.assign(o, { patuh: false, dipegang: false }); satu.buang(); dua?.buang(); tali.buang(); tali2?.buang(); p.teleport(x, z); p.yaw = ARAH_ANGIN; d.input.yaw = ARAH_ANGIN + Math.PI; d.luncur();
    },
  };
};
/** Tiang bambu berkain di tepi sawah: penanda tempatnya, dan kainnya menunjukkan kencangnya angin. */
export class PenandaAngin {
  private g = new THREE.Group(); private kain: THREE.Mesh; private t = 0;
  constructor(scene: THREE.Scene) {
    const x = TITIK_LAYANG.x + Math.cos(ARAH_ANGIN) * 1.5, z = TITIK_LAYANG.z - Math.sin(ARAH_ANGIN) * 1.5, k = new THREE.PlaneGeometry(0.62, 0.3, 6, 1).translate(0.31, 0, 0); this.kain = new THREE.Mesh(k, soft({ color: 0xe2482f, side: THREE.DoubleSide })); this.kain.position.y = 2.35; this.kain.rotation.y = ARAH_ANGIN - Math.PI / 2;
    this.g.add(rakit([[silinder(0.03, 0.022, 2.55, 0, 1.27, 0, 7), 0x9fae5a], ...[0.5, 1.1, 1.7].map((y): [THREE.BufferGeometry, number] => [silinder(0.032, 0.032, 0.03, 0, y, 0, 7), 0xd3da98])]), this.kain); this.g.position.set(x, walkHeight(x, z), z); scene.add(this.g);
  }
  update(dt: number, mata: P2, w: number) {
    this.g.visible = Math.hypot(mata.x - this.g.position.x, mata.z - this.g.position.z) < 70; if (!this.g.visible) return; this.t += dt * (2 + w * 9); const a = this.kain.geometry.attributes.position as THREE.BufferAttribute;
    // tanpa angin kainnya menggantung
    for (let i = 0; i < a.count; i++) { const kolom = i % 7, u = kolom / 6, atas = i < 7 ? 0.15 : -0.15, turun = Math.max(0, 1 - w * 1.7) * 1.3; a.setXYZ(i, 0.62 * u * Math.cos(turun), atas - 0.62 * u * Math.sin(turun), Math.sin(this.t - u * 5) * 0.09 * u * Math.min(1, w * 2)); } a.needsUpdate = true;
  }
}
