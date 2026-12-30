// Memeriksa gerak kaki tanpa browser: lutut selalu punya tekukan, telapak tidak menembus atau melayang, badan tidak ambles, dan bunyi jatuh saat kaki menapak. Pakai: npm run cek-langkah
import { build } from 'rolldown';
const { output } = await build({ write: false, logLevel: 'silent', input: 'uji', platform: 'node', plugins: [{ name: 'uji', resolveId: (i) => (i === 'uji' ? '\0uji' : null), load: (i) => (i === '\0uji' ? `export * from ${JSON.stringify(process.cwd().replaceAll('\\', '/') + '/src/actors/rig.ts')}; export * as THREE from ${JSON.stringify(process.cwd().replaceAll('\\', '/') + '/node_modules/three/build/three.module.js')}` : null) }] });
const { Rig, Joint, THREE } = await import('data:text/javascript;base64,' + Buffer.from(output[0].code).toString('base64'));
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
