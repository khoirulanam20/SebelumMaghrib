// Menguji sopir terhadap penyeberang tanpa membuka game. Pakai: npm run cek-seberang
import { Sopir, SABAR, sekitar, ujungJalan } from '../src/actors/sopir.ts';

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
// lalu lintas ramai: sembilan kendaraan seperti di game, dari yang sudah renggang maupun yang sengaja ditumpuk
function ramai(lama, { tumpuk = false, orang = null } = {}) {
  const L = 420, isi = [['angkot', 30, 1], ['motor', 80, 1], ['mobil', 180, 1], ['angkot', 300, 1], ['motor', 380, 1], ['motor', 110, -1], ['angkot', 220, -1], ['mobil', 320, -1], ['motor', 390, -1]];
  const C = isi.map(([j, u, dir], i) => ({ j, dir, u: tumpuk ? 200 + (i % 3) : u, antre: null, sopir: new Sopir(...JENIS[j].slice(0, 4)) })); let tindih = 0, lewat = 0, macet = 0, putaran = 0;
  for (let t = 0; t < lama; t += DT) {
    const f = orang?.(t); let gerak = false;
    for (const c of C) {
      if (ujungJalan(c, C, L, acak)) putaran++; if (c.antre !== null) continue; const [, , , max, gas] = JENIS[c.j], { muka, lega } = sekitar(c, C), x = -c.dir * 1.4, dulu = c.sopir.lewat;
      c.sopir.maju(DT, { farel: f ? { depan: (f.u - c.u) * c.dir, samping: f.x, maju: 0, geser: 0, lingkar: [[0, 0, 0.3]], naik: false } : null, lajur: x, max, gas, zebra: null, pelan: false, muka, lega }); c.u += c.sopir.v * c.dir * DT; if (c.sopir.v > 0.3) gerak = true; if (c.sopir.lewat && !dulu) lewat++;
    }
    macet = gerak ? 0 : macet + DT; if (macet > 40) return { tindih, lewat, macet, putaran };
    if (t > (tumpuk ? 12 : 0)) C.forEach((a, i) => C.slice(i + 1).forEach((b) => { if (a.antre !== null || b.antre !== null) return; const y = (c) => c.dir * (c.sopir.geser - 1.4); if (Math.abs(a.u - b.u) < a.sopir.P + b.sopir.P && Math.abs(y(a) - y(b)) < a.sopir.L + b.sopir.L) tindih += DT; }));
  }
  return { tindih, lewat, macet: 0, putaran };
}
console.log('\nlalu lintas');
for (const [nama, lama, k] of [['30 menit tanpa gangguan', 1800, {}], ['berawal bertumpuk: terurai dalam 12 detik', 600, { tumpuk: true }], ['ada yang berdiri di lajur, 30 menit', 1800, { orang: (t) => (t % 90 < 60 ? { u: 150 + (Math.floor(t / 90) % 5) * 30, x: Math.floor(t / 90) % 2 ? 1.4 : -1.4 } : null) }]]) {
  const h = ramai(lama, k); uji(nama, h.tindih === 0 && !h.macet && h.putaran > 5, `bertumpuk ${h.tindih.toFixed(1)} detik, memutar ${h.lewat} kali, ${h.putaran} kali sampai ujung${h.macet ? ', MACET' : ''}`);
}
// menyeberang sembarangan, sekadar gambaran
let n = [0, 0, 0, 0]; for (let i = 0; i < 300; i++) { const v = i % 2 ? 1.7 : 6.2; n[jalan('mobil', -acak() * 30, { s: 0, x: 3.4 }, (_t, q) => { q.vx = q.x > -3.4 ? -v : 0; }, 8).berat]++; }
console.log(`\nMenyeberang tanpa melihat, 300 kali: ${n.map((v, i) => `${AKIBAT[i]} ${v}`).join(', ')}`); console.log(`Sabar: ${SABAR.join(', ')} detik`);
if (salah.length) { console.error(`\n${salah.length} pemeriksaan gagal.`); process.exitCode = 1; } else console.log('\nPenyeberangan lolos pemeriksaan.');
