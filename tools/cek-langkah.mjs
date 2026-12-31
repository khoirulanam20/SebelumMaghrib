// Memeriksa gerak kaki tanpa browser: lutut selalu punya tekukan, telapak tidak menembus atau melayang, badan tidak ambles, dan bunyi jatuh saat kaki menapak. Pakai: npm run cek-langkah
import { build } from 'rolldown';
import assert from 'node:assert/strict';
const { output } = await build({ write: false, logLevel: 'silent', input: 'uji', platform: 'node', plugins: [{ name: 'uji', resolveId: (i) => (i === 'uji' ? '\0uji' : null), load: (i) => (i === '\0uji' ? `export * from ${JSON.stringify(process.cwd().replaceAll('\\', '/') + '/src/actors/rig.ts')}; export { GAYA, Sepeda } from ${JSON.stringify(process.cwd().replaceAll('\\', '/') + '/src/actors/sepeda.ts')}; export * as Spek from ${JSON.stringify(process.cwd().replaceAll('\\', '/') + '/src/game/spekSepeda.ts')}; export * as THREE from ${JSON.stringify(process.cwd().replaceAll('\\', '/') + '/node_modules/three/build/three.module.js')}` : null) }] });
const { Rig, Joint, THREE, GAYA, Sepeda, Spek } = await import('data:text/javascript;base64,' + Buffer.from(output[0].code).toString('base64'));
/** Letak sendi, diukur dari budi.glb dan warga.glb. */
const ANAK = { pinggul: [0, 0.45, 0], dada: [0, 0.55, 0], leher: [0, 0.82, -0.02], paha: [0.088, 0.43, 0], lutut: [0.104, 0.235, 0], kaki: [0.112, 0.075, -0.012], lengan: [0.125, 0.728, -0.005], siku: [0.212, 0.565, -0.012] };
const DEWASA = { pinggul: [0, 0.747, 0], dada: [0, 0.873, 0], leher: [0, 1.237, -0.019], paha: [0.087, 0.718, 0], lutut: [0.097, 0.398, 0], kaki: [0.103, 0.087, -0.014], lengan: [0.151, 1.13, -0.01], siku: [0.217, 0.902, -0.017] };
const INDUK = { pinggul: null, dada: 'pinggul', leher: 'dada', paha: 'pinggul', lutut: 'paha', kaki: 'lutut', lengan: 'dada', siku: 'lengan' };
class Boneka extends Rig {
  constructor(ukuran, stride = 1) {
    super(); this.stride = stride; const tulang = {};
    for (const [n, induk] of Object.entries(INDUK)) for (const s of ukuran[n][0] ? ['L', 'R'] : ['']) {
      const b = (tulang[n + s] = new THREE.Object3D()), p = induk && (tulang[induk + s] ?? tulang[induk]), di = (m) => new THREE.Vector3(ukuran[m][0] * (s === 'R' ? -1 : 1), ukuran[m][1], ukuran[m][2]);
      b.position.copy(di(n)); if (p) b.position.sub(di(induk)); (p ?? this.body).add(b);
    }
    this.root.updateMatrixWorld(true); for (const [n, b] of Object.entries(tulang)) this.j[n] = new Joint(b, this.root);
  }
}
const uji = (nama, r, pose, laju, fps = 60) => {
  const L = r.j.kakiL.bone, R = r.j.kakiR.bone, titik = (b, z, t) => new THREE.Vector3(0, -t, z * t).applyMatrix4(b.matrixWorld); let bunyi = 0, saat = false; r.tapak = () => { bunyi++; saat = true; };
  let tembus = 0, telat = 0, melayang = 0, rendah = 9, tinggi = -9, lutut = 0, lurus = 0, maks = 0, maju = 0, diam = 0, loncat = 0, n = 0, dulu = null; const t = L.getWorldPosition(new THREE.Vector3()).y;
  for (let i = 0; i < fps * 6; i++) {
    saat = false; r.move(1 / fps, pose, laju); r.root.updateMatrixWorld(true); if (i < fps) { dulu = null; continue; }
    const kaki = [L, R].map((b) => ({ y: Math.min(titik(b, 0.95, t).y, titik(b, -0.7, t).y), z: titik(b, 0, t).z })), y = r.body.position.y, dasar = Math.min(kaki[0].y, kaki[1].y);
    tembus = Math.max(tembus, -dasar); if (dasar > 0.012) melayang++; rendah = Math.min(rendah, y); tinggi = Math.max(tinggi, y); n++;
    for (const s of ['L', 'R']) { const k = r.sudut[s][1]; lutut = Math.max(lutut, k); if (k < 0.08) lurus++; }
    if (saat) telat = Math.max(telat, Math.max(kaki[0].y, kaki[1].y) > 9 ? 1 : kaki[r.phase % 1 < 0.5 ? 0 : 1].y);
    if (dulu) kaki.forEach((k, i) => { const v = -(k.z - dulu[i].z) * fps; if (k.y < 0.012 && v > 0) { maju += v; diam++; } }); if (dulu) loncat = Math.max(loncat, Math.abs(y - dulu.y)); dulu = Object.assign(kaki, { y });
  }
  const cocok = maju / diam / laju, gagal = [tembus > 0.01 && 'telapak menembus tanah', lurus && 'lutut lurus kaku', lutut < 0.6 && 'lutut kurang menekuk', rendah < -0.3 * (r.ruas[0] + r.ruas[1]) && 'badan ambles', telat > 0.045 && 'bunyi sebelum kaki sampai'].filter(Boolean);
  console.log(`  ${gagal.length ? 'GAGAL' : 'ok   '} ${nama.padEnd(20)} ${(bunyi / 6).toFixed(1)} langkah/detik  kaki mengikuti tanah ${(cocok * 100).toFixed(0).padStart(3)}%  lutut sampai ${((lutut * 180) / Math.PI).toFixed(0).padStart(3)} derajat  badan ${(rendah * 100).toFixed(1)}..${(tinggi * 100).toFixed(1)} cm  saat bunyi ${(telat * 100).toFixed(1)} cm dari tanah  melayang ${((melayang / n) * 100).toFixed(0)}%${gagal.length ? '  <- ' + gagal.join(', ') : ''}`);
  if (gagal.length) process.exitCode = 1;
};
console.log('Gerak kaki:');
uji('Farel jalan', new Boneka(ANAK), 'jalan', 2.4); uji('Farel lari', new Boneka(ANAK), 'lari', 6.2); uji('Farel lari, 30 fps', new Boneka(ANAK), 'lari', 6.2, 30); uji('Farel di air', new Boneka(ANAK), 'air', 1.5); uji('Farel pakai rok', new Boneka(ANAK, 0.85), 'jalan', 2.4);
uji('orang dewasa', new Boneka(DEWASA), 'jalan', 1.4); uji('dewasa pakai rok', new Boneka(DEWASA, 0.62), 'jalan', 1.4);

// Farel di atas sepeda: telapaknya sampai ke pedal dan tanah, tangannya sampai ke setang, dan rodanya menapak, di setiap bentuk dan ukuran.
const naikSepeda = (gaya, pilihan) => {
  const s = new Sepeda(gaya, pilihan), r = new Boneka(ANAK), v = () => new THREE.Vector3(), jauh = { pedal: 0, setang: 0, tanah: 0, naikKaki: 0, naikTangan: 0, angkat: 0 }, { ukur, fisik } = s, tanah = () => 0;
  const luput = (kaki, tangan) => {
    s.root.updateMatrixWorld(true); r.root.quaternion.copy(s.root.quaternion); r.t = 0; r.dudukan = s.dudukan; r.naikSepeda(s.dudukan); r.root.updateMatrixWorld(true);
    for (const n of ['L', 'R']) { const di = (q) => q.clone().applyMatrix4(r.root.matrixWorld); jauh[kaki] = Math.max(jauh[kaki], v().set(0, -0.075, 0.06).applyMatrix4(r.j['kaki' + n].bone.matrixWorld).distanceTo(di(s.dudukan.telapak[n]))); jauh[tangan] = Math.max(jauh[tangan], r.telapakTangan(n, v()).distanceTo(di(s.dudukan.pegang[n]))); }
  };
  s.naik(); const maks = fisik.setir; for (const setir of [0, maks / 2, -maks / 2, maks, -maks]) for (let i = 0; i < 90; i++) { s.update(1 / 30, { laju: 4, kayuh: true, ngebut: i > 50, setir, miring: 0, berhenti: false, tanahKiri: 0 }); if (i > 20) luput('pedal', 'setang'); }
  for (const setir of [0, maks, -maks]) for (let i = 0; i < 60; i++) { s.update(1 / 30, { laju: 0, kayuh: false, ngebut: false, setir, miring: 0, berhenti: true, tanahKiri: 0 }); if (i > 50) luput('tanah', 'setang'); }
  for (const sisi of [1, -1]) for (let u = 0; u <= 1.001; u += 0.05) {
    s.parkir(); s.lompat(u, sisi, 0, tanah); luput('naikKaki', 'naikTangan'); s.parkir(); s.jatuhkan(sisi, undefined, 0, true); s.berdirikan(u, 0.9, tanah); const z = s.root.rotation.z; s.root.rotation.z = 0; luput('angkat', 'angkat'); s.root.rotation.z = z;
  }
  s.parkir(); s.root.updateMatrixWorld(true); const bawah = new THREE.Box3().setFromObject(s.diam, true).min.y; s.jatuhkan(1, undefined, 0, true); s.root.updateMatrixWorld(true); const rebah = new THREE.Box3().setFromObject(s.diam, true).min.y;
  assert.ok(Math.abs(bawah) < 0.008, `roda parkir ${(bawah * 1000).toFixed(0)} mm dari tanah`); assert.ok(rebah > -0.15, /* ujung standarnya memang masuk tanah */ `tergeletak menembus tanah ${(rebah * 1000).toFixed(0)} mm`); assert.equal(fisik.jari, ukur.roda);
  const batas = { pedal: 0.002, setang: 0.008, tanah: 0.008, naikKaki: 0.035, naikTangan: 0.02, angkat: 0.03 }; for (const [k, b] of Object.entries(batas)) assert.ok(jauh[k] <= b, `${k} tidak sampai ${(jauh[k] * 1000).toFixed(0)} mm`); return jauh;
};
console.log('\nJangkauan di sepeda:');
const periksa = (nama, fn) => { try { console.log(`  ok    ${nama.padEnd(16)} ${fn()}`); } catch (e) { console.error(`  GAGAL ${nama}  ${e.message}`); process.exitCode = 1; } }, mm = (j) => Object.entries(j).map(([k, n]) => `${k} ${(n * 1000).toFixed(0)}`).join('  ') + ' mm';
const lincah = { kecepatan: 5, tarikan: 5, kelincahan: 5, ketahanan: 5, rem: 5 };
for (const [bentuk, gaya] of Object.entries({ mini: GAYA.farel, jengki: GAYA.jengki, bmx: GAYA.bmxMerah, gunung: GAYA.gunungKuning })) for (const ukuran of ['kecil', 'sedang', 'besar', 'dewasa']) periksa(`${bentuk} ${ukuran}`, () => mm(naikSepeda(gaya, { ukuran, spek: lincah })));
periksa('milik semua orang', () => { const semua = [Spek.SEPEDA_FAREL, ...Object.values(Spek.SEPEDA_RUMAH), ...Spek.SEPEDA_TOKOH, ...Spek.PEMILIK_PASAR.filter((q) => typeof q !== 'string')]; for (const q of semua) try { assert.equal(GAYA[q.gaya].bentuk, q.bentuk); naikSepeda(GAYA[q.gaya], q); } catch (e) { throw Error(`${q.pemilik}: ${e.message}`); } return `${semua.length} sepeda`; });
