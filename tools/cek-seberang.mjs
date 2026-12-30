// Menguji sopir terhadap penyeberang tanpa membuka game. Pakai: npm run cek-seberang
import { Sopir, SABAR } from '../src/actors/sopir.ts';

const DT = 1 / 40, LAJUR = -1.4, salah = [], uji = (nama, ok, isi) => { console.log(`  ${ok ? 'ok   ' : 'SALAH'} ${nama.padEnd(52)} ${isi}`); if (!ok) salah.push(nama); };
const acak = (() => { let s = 7; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();
const JENIS = { motor: [0.95, 0.35, 1.7, 9, 3.4], angkot: [2.1, 0.85, 2.8, 7, 2.4], mobil: [2.1, 0.85, 2.8, 8, 2.4] };
/** Satu kendaraan dari `u0`, dan orang di (`s`, `x`) yang bergerak menurut `gerak(t, orang)`. Mengembalikan benturan terparah dan catatan. */
function jalan(jenis, u0, orang, gerak, lama, { zebra = null, lega = true, naik = false } = {}) {
  const [P, L, pindah, max, gas] = JENIS[jenis], k = new Sopir(P, L, pindah, max); let u = u0, berat = 0, laju = 0; const kejadian = [], q = { s: orang.s, x: orang.x, vs: 0, vx: 0 }; let klakson = null, kena = null;
  for (let t = 0; t < lama; t += DT) {
    gerak(t, q); q.s += q.vs * DT; q.x += q.vx * DT; const x = LAJUR + k.geser;
    const f = { depan: q.s - u, samping: q.x, maju: q.vs, geser: q.vx, lingkar: naik ? [[0.4, 0, 0.12], [0, 0, 0.22], [-0.4, 0, 0.12]] : [[0, 0, 0.3]], naik };
    const diZebra = zebra !== null && Math.abs(q.s - zebra) < 1.8 && Math.abs(q.x) < 4.2, r = k.maju(DT, { farel: f, lajur: LAJUR, max, gas, zebra: diZebra ? zebra - 1.9 - u - P : null, pelan: false, muka: null, lega });
    if (r) kejadian.push([r, +t.toFixed(2)]); if (r === 'klakson') klakson ??= t; u += k.v * DT;
    const h = k.sentuh({ ...f, depan: q.s - u }, x); if (h) { kena ??= t; if (h.akibat) { const n = { dorong: 1, jatuh: 2, luka: 3 }[h.akibat]; if (n > berat) { berat = n; laju = h.laju; } if (n > 1) break; } q.s += h.maju; q.x += h.samping; }
  }
  return { berat, laju, kejadian, u, q, klakson, kena, k };
}
const AKIBAT = ['aman', 'terdorong', 'jatuh', 'terluka'];

for (const jenis of Object.keys(JENIS)) {
  console.log(`\n${jenis}`);
  // zebra: berdiri di tepi, lalu menyeberang jalan atau lari
  let kena = 0; for (let i = 0; i < 200; i++) { const dari = i % 2 ? -3.4 : 3.4, v = i % 3 ? 1.7 : 6.2, tunggu = 1 + acak() * 3; const h = jalan(jenis, -60 * acak() - 3, { s: 0, x: dari }, (t, q) => { q.vx = t > tunggu && Math.abs(q.x - -dari) > 0.1 && Math.sign(q.x + dari) === Math.sign(dari) ? -Math.sign(dari) * v : 0; }, 14, { zebra: 0 }); if (h.berat > 0) kena++; }
  uji('200 kali menyeberang di zebra', kena === 0, `${kena} kali tersentuh`);
  // muncul mendadak di depan bemper
  const P = JENIS[jenis][0], tiba = (j) => jalan(jenis, 0, { s: P + 0.3 + j, x: LAJUR }, () => {}, 4);
  for (const j of [2, 3, 5, 8]) { const h = tiba(j), mau = { 2: [3], 3: [3], 5: [0, 1, 2, 3], 8: [0] }[j]; uji(`muncul ${j} m di depannya`, mau.includes(h.berat), `${AKIBAT[h.berat]} ${h.laju.toFixed(1)} m/detik`); if (h.kena) uji('klakson sebelum tersentuh', h.klakson !== null && h.klakson < h.kena, `${h.klakson?.toFixed(2)} lalu ${h.kena.toFixed(2)}`); }
  // berdiri menghalangi: berhenti tanpa menyentuh, mengomel tiga kali, lalu memutar
  const h = jalan(jenis, -30, { s: 0, x: LAJUR }, () => {}, 40), urut = h.kejadian.map(([n]) => n).join(' ');
  uji('dihalangi: mengomel lalu memutar tanpa menyentuh', h.berat === 0 && h.u > 15 && /omel1.*omel2.*omel3/.test(urut), `${urut}, sampai ${h.u.toFixed(0)} m`);
  const penuh = jalan(jenis, -30, { s: 0, x: LAJUR }, () => {}, 25, { lega: false }); uji('lajur sebelah ramai: tetap menunggu', penuh.u < 0 && penuh.berat === 0, `berhenti ${(-penuh.u - P - 0.3).toFixed(1)} m di depannya`);
  const minggir = jalan(jenis, -30, { s: 0, x: LAJUR }, (t, q) => { q.vx = t > 9 && q.x > -4 ? -1.7 : 0; }, 20); uji('minggir setelah diomeli: makasih, lalu jalan', minggir.kejadian.at(-1)?.[0] === 'makasih' && minggir.u > 10, minggir.kejadian.map(([n]) => n).join(' '));
  // di trotoar, dan bersepeda searah di depannya
  const trotoar = jalan(jenis, -30, { s: 0, x: -3.3 }, () => {}, 12); uji('berdiri di tepi jalan: lewat saja', trotoar.berat === 0 && trotoar.u > 40, `sampai ${trotoar.u.toFixed(0)} m`);
  const seiring = jalan(jenis, -20, { s: 0, x: LAJUR }, (_t, q) => { q.vs = 5; }, 15, { naik: true }); uji('sepeda searah di depannya: mengikuti', seiring.berat === 0, AKIBAT[seiring.berat]);
  const adu = jalan(jenis, 0, { s: 30, x: LAJUR }, (_t, q) => { q.vs = -10; }, 6, { naik: true }); uji('sepeda melawan arus kencang: jatuh atau terluka', adu.berat >= 2, `${AKIBAT[adu.berat]} ${adu.laju.toFixed(1)} m/detik`);
}
// menyeberang sembarangan, sekadar gambaran
let n = [0, 0, 0, 0]; for (let i = 0; i < 300; i++) { const v = i % 2 ? 1.7 : 6.2; n[jalan('mobil', -acak() * 30, { s: 0, x: 3.4 }, (_t, q) => { q.vx = q.x > -3.4 ? -v : 0; }, 8).berat]++; }
console.log(`\nMenyeberang tanpa melihat, 300 kali: ${n.map((v, i) => `${AKIBAT[i]} ${v}`).join(', ')}`); console.log(`Sabar: ${SABAR.join(', ')} detik`);
if (salah.length) { console.error(`\n${salah.length} pemeriksaan gagal.`); process.exitCode = 1; } else console.log('\nPenyeberangan lolos pemeriksaan.');
