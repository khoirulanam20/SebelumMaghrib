// Memeriksa misi dan simpanan tanpa browser. Pakai: npm run cek-misi
import { build } from 'rolldown';
import assert from 'node:assert/strict';

const isi = new Map(); globalThis.localStorage = { getItem: (k) => isi.get(k) ?? null, setItem: (k, v) => void isi.set(k, v), removeItem: (k) => void isi.delete(k) };
const { output } = await build({ write: false, logLevel: 'silent', input: 'uji', platform: 'node', plugins: [{ name: 'uji', resolveId: (i) => (i === 'uji' ? '\0uji' : null), load: (i) => (i === '\0uji' ? `export * from ${JSON.stringify(process.cwd() + '/src/game/misi.ts')}; export * from ${JSON.stringify(process.cwd() + '/src/game/state.ts')}; export * from ${JSON.stringify(process.cwd() + '/src/core/simpan.ts')}; export * from ${JSON.stringify(process.cwd() + '/src/game/aku.ts')}; export * from ${JSON.stringify(process.cwd() + '/src/game/timbangan.ts')}; export * from ${JSON.stringify(process.cwd() + '/src/game/hari.ts')}; export * from ${JSON.stringify(process.cwd() + '/src/dev/contoh.ts')};` : null) }] });
const M = await import('data:text/javascript;base64,' + Buffer.from(output[0].code).toString('base64'));
const uji = (nama, fn) => { try { fn(); console.log('  ok    ' + nama); } catch (e) { console.error(`  GAGAL ${nama}\n        ${e.message}`); process.exitCode = 1; } };
const letak = { x: 0, z: 0, yaw: 0 };
const kaleng = (s) => ({ waktu: 1, lama: 1, pemain: letak, sepeda: letak, sepedaWarga: [letak, { ...letak, roboh: -1 }], pinjam: -1, naik: false, penanda: null, s });
/** Kerjakan satu langkah misi seperti pemain. */
function kerjakan(s, id) {
  const l = M.langkah(s, id), o = l.bicara && Object.values(l.bicara)[0];
  s.hour = Math.max(8, l.jam ?? 0); const t = M.tugasKini(s, id); assert.ok(t.tugas, 'tugas kosong'); assert.ok(t.di, 'tidak punya tujuan: ' + t.tugas);
  if (o) { o.efek?.(s); M.maju(s, id); }
  else if (l.selesai) { s.goals = 3; s.ikan = 2; s.kepiting = 3; if (id === 'mobilBalap') s.mainan = true; }
  else M.maju(s, id);
  M.segarkan(s);
}

console.log('Misi:');
for (const [id, m] of Object.entries({ ...M.MISI, ...M.CONTOH })) uji(`${id}: data lengkap`, () => {
  assert.ok(m.bab ? M.BAB[m.bab] || id in M.CONTOH : m.tawaran, 'perlu bab atau tawaran');
  for (const [n, l] of Object.entries(m.langkah)) {
    if (l.mundur) assert.ok(m.langkah[l.mundur.ke], `${n}: mundur ke langkah yang tidak ada`);
    for (const t of Object.keys({ ...l.bicara, ...l.ingat, ...l.letak })) assert.ok(M.TOKOH.includes(t), `${n}: tokoh ${t} tidak dikenal`);
    for (const o of Object.values(l.bicara ?? {})) if (o.pilih) {
      const q = Object.entries(o.pilih.opsi); assert.ok(q.some(([, x]) => !x.kalau), `${n}: semua opsinya bersyarat, pemain bisa macet`); assert.ok(q.length <= M.OPSI_MAKS, `${n}: opsinya lebih dari ${M.OPSI_MAKS}`);
      for (const [k, x] of q) assert.ok(!x.ke || x.ke === M.TAMAT || m.langkah[x.ke], `${n}.${k}: menuju langkah yang tidak ada`);
    }
  }
});
uji('cerita utama tamat berurutan', () => {
  const s = M.awalCerita(); let n = 0;
  while (M.babKini(s)) { assert.ok(n++ < 40, 'tidak pernah tamat: ' + JSON.stringify(s.misi)); kerjakan(s, M.berjalan(s)[0]); }
  assert.deepEqual(Object.keys(s.tamat), ['disuruhIbu', 'anakLapangan', 'masakMasakan', 'mobilBalap']); assert.equal(M.ringkas(s).judul, 'Hari Bebas');
});
uji('sampingan berjalan bersamaan dan bisa dilacak', () => {
  const s = M.awalCerita(); assert.equal(M.tawaran(s, 'Pak RT'), null);
  while (!s.tamat.disuruhIbu) kerjakan(s, 'disuruhIbu');
  assert.equal(M.tawaran(s, 'Pak RT'), 'undangan'); M.mulai(s, 'undangan'); assert.equal(M.berjalan(s).length, 2);
  assert.equal(M.berjalan(s)[0], 'anakLapangan'); s.lacak = 'undangan'; assert.equal(M.ringkas(s).judul, 'Undangan Kerja Bakti');
  kerjakan(s, 'undangan'); assert.equal(s.misi.anakLapangan, 'temuiUdin', 'misi lain ikut bergerak');
  // Udin dibutuhkan dua misi: yang dilacak didahulukan
  assert.equal(M.obrolan(s, 'Udin').id, 'undangan'); s.lacak = ''; assert.equal(M.obrolan(s, 'Udin').id, 'anakLapangan');
  s.lacak = 'undangan'; while (s.misi.undangan) kerjakan(s, 'undangan');
  assert.equal(s.lacak, ''); assert.equal(M.tawaran(s, 'Pak RT'), null);
});
uji('bahan masak dijual: kembali mencari', () => {
  const s = { ...M.newState(), misi: { masakMasakan: 'masak' }, tamat: { disuruhIbu: 1, anakLapangan: 1 } };
  assert.equal(M.segarkan(s)[0].jenis, 'mundur'); assert.equal(s.misi.masakMasakan, 'cariBahan');
});

console.log('Timbangan dan hari:');
uji('timbangan tidak pernah lewat batas', () => { const s = M.newState(); for (let i = 0; i < 30; i++) M.geser(s, 15); assert.equal(s.timbangan, 100); for (let i = 0; i < 60; i++) M.geser(s, -15); assert.equal(s.timbangan, -100); });
uji('condong baru setelah lewat 25', () => assert.deepEqual([25, 26, -25, -26, 0].map(M.arah), ['seimbang', 'jujur', 'seimbang', 'geng', 'seimbang']));
uji('tindakan kecil: sekali sehari dan paling banyak 3 per arah', () => {
  const s = M.newState(), semua = Object.keys(M.TINDAKAN), baik = semua.filter((t) => M.TINDAKAN[t] > 0), buruk = semua.filter((t) => M.TINDAKAN[t] < 0);
  assert.equal(M.tindakan(s, 'sapa'), 1); assert.equal(M.tindakan(s, 'sapa'), 0); for (const t of baik) M.tindakan(s, t); assert.equal(s.timbangan, 3);
  for (const t of buruk) M.tindakan(s, t); assert.equal(s.timbangan, 0); M.akhiriHari(s); assert.equal(s.day, 2); assert.equal(M.tindakan(s, 'sapa'), 1);
});
uji('ending sama dengan tabel di CERITA.md', () => {
  const J = 'jujur', T = 'seimbang', G = 'geng', nilai = { [J]: 50, [T]: 0, [G]: -50 };
  const tabel = [['bela', J, 'olehOleh'], ['bela', T, 'olehOleh'], ['damai', J, 'olehOleh'], ['damai', T, 'olehOleh'], ['bela', G, 'semuaOrang'], ['damai', G, 'semuaOrang'], ['ikut', G, 'letnan'], ['ikut', T, 'letnan'], ['ikut', J, 'semuaOrang'], ['netral', J, 'semuaOrang'], ['netral', T, 'semuaOrang'], ['netral', G, 'semuaOrang']];
  for (const [penentuan, c, hasil] of tabel) assert.equal(M.ending({ ...M.newState(), penentuan, timbanganPenentuan: nilai[c], timbangan: -nilai[c] }), hasil, `${penentuan} ${c}`);
  assert.equal(M.ending(M.newState()), null);
});
uji('jalan damai perlu kedua syaratnya', () => {
  const b = (pilih) => M.bolehDamai({ ...M.newState(), pilih }), { rahasia: r, benteng: g, mengaku: m } = M.KUNCI;
  assert.ok(b({ [r]: 'jaga', [g]: 'jujur' })); assert.ok(b({ [r]: 'jaga', [g]: 'diam', [m]: 'jujur' }));
  for (const p of [{}, { [r]: 'jaga' }, { [g]: 'jujur' }, { [r]: 'jaga', [g]: 'diam' }, { [r]: 'sebut', [g]: 'jujur', [m]: 'jujur' }]) assert.ok(!b(p), JSON.stringify(p));
});
uji('pulang malam: bobot, sekali per tanggal, dan izin', () => {
  const malam = (s, rumah, lain = () => {}) => { const k = []; for (let h = 17; h < 23.05; h += 0.05) { const dari = s.hour; s.hour = h; k.push(...M.lewatJam(s, dari, rumah)); if (k.at(-1) === 'dicari' && !lain.sudah) { lain.sudah = true; lain(s); } } return k; };
  let s = { ...M.newState(), hour: 16.9 }; assert.deepEqual(malam(s, true), ['tertidur']); assert.equal(s.timbangan, 1);
  s = { ...M.newState(), hour: 16.9 }; assert.deepEqual(malam(s, false, (q) => { M.sembunyi(q); M.sembunyi(q); }), ['dipanggil', 'khawatir', 'dicari', 'dijemput']); assert.equal(s.timbangan, -3); assert.equal(s.terlambat, 1);
  s.hour = 16.9; malam(s, false); assert.equal(s.timbangan, -3, 'terhitung dua kali di tanggal yang sama');
  s = { ...M.newState(), hour: 16.9, izin: true }; assert.deepEqual(malam(s, false), ['tertidur']); assert.equal(s.timbangan, 0); M.akhiriHari(s); assert.equal(s.izin, false);
});
uji('tokoh pulang saat magrib, dan tugasnya memberi tahu', () => {
  const s = M.awalCerita(); while (!s.tamat.disuruhIbu) kerjakan(s, 'disuruhIbu');
  s.hour = 12; assert.ok(M.letakTokoh(s, 'Udin')); assert.ok(M.ringkas(s).di); s.hour = 18; assert.equal(M.letakTokoh(s, 'Udin'), null); assert.equal(M.ringkas(s).di, null); assert.match(M.ringkas(s).tugas, /Udin sudah pulang/); assert.ok(M.letakTokoh(s, 'Ibu'));
});

console.log('Misi contoh bercabang:');
M.pasangContoh();
/** Coba semua urutan pilihan sampai tamat, dengan simpan dan muat di setiap langkah. */
const akhir = [], jelajah = (s, jejak = []) => {
  assert.ok(jejak.length < 30, 'macet: ' + jejak);
  assert.ok(M.simpan(1, kaleng(s))); const muat = M.buka(1); assert.equal(muat.jenis, 'isi'); assert.deepEqual(muat.data.s, s, 'berubah setelah dimuat'); s = structuredClone(muat.data.s);
  assert.ok(Math.abs(s.timbangan) <= 100); const id = M.berjalan(s)[0]; if (!id) return void akhir.push({ s, jejak });
  if (M.menungguHari(s, id)) { const h = s.day; assert.ok(M.akhiriHari(s).maju); assert.equal(s.day, h + 1); return jelajah(s, [...jejak, 'tidur']); }
  // tidur sebelum selesai: tanggal tidak maju, dan misinya tetap di langkah yang sama
  const q = structuredClone(s); M.tindakan(q, 'sapa'); assert.ok(!M.akhiriHari(q).maju); assert.equal(q.day, s.day); assert.deepEqual(q.misi, s.misi); assert.equal(M.tindakan(q, 'sapa'), 0, 'jatah terulang');
  const l = M.langkah(s, id); s.hour = Math.max(8, l.jam ?? 0); if (l.jam) assert.equal(M.berizin(s), true);
  const [t, o] = Object.entries(l.bicara)[0]; assert.equal(M.obrolan(s, t)?.id, id); assert.ok(M.tugasKini(s, id).di); assert.ok(M.ucap(o.kata, s));
  if (!o.pilih) { M.maju(s, id); M.segarkan(s); if (!M.berjalan(s).length && s.day < 12) M.akhiriHari(s); return jelajah(s, [...jejak, s.misi[id]]); }
  for (const [n, x] of M.opsiTerbuka(s, o.pilih)) { const c = structuredClone(s); M.putuskan(c, id, n, x); M.segarkan(c); if (!M.berjalan(c).length && c.day < 12) M.akhiriHari(c); jelajah(c, [...jejak, n]); }
};
uji('semua cabang tamat dan bisa disimpan di setiap langkah', () => { jelajah(M.awalCerita()); assert.equal(akhir.length, 3 * 2 * 3 + 1); });
uji('ketiga ending bisa dicapai', () => assert.deepEqual([...new Set(akhir.map((a) => M.ending(a.s)))].sort(), ['letnan', 'olehOleh', 'semuaOrang']));
uji('jalan geng tersimpan dengan timbangan negatif', () => assert.ok(akhir.some((a) => a.s.timbangan < -25)));
uji('opsi damai hanya muncul lewat jalan jujur', () => { const d = akhir.filter((a) => a.s.penentuan === 'damai'); assert.equal(d.length, 1); assert.deepEqual(d[0].s.pilih, { 'permen.tantangan': 'tolak', 'permen.malam': 'jujur', 'penentuan.pilih': 'damai' }); });
uji('misi contoh tidak menyentuh kaleng pemain', () => assert.ok([...isi.keys()].every((k) => k.startsWith('bocil.contoh.')), [...isi.keys()].join()));
M.lepasContoh();

console.log('Simpanan:');
uji('cerita lama tetap ada, tapi tidak dibuka', () => {
  for (const versi of [1, 2]) { const t = JSON.stringify({ versi, ...kaleng({ ...M.newState(), quest: 'masak' }) }); isi.set('bocil.kaleng.2', t); assert.equal(M.buka(2).jenis, 'lama'); assert.equal(M.terakhir()?.k === 2, false); assert.equal(isi.get('bocil.kaleng.2'), t); }
  M.hapus(2); assert.equal(M.buka(2).jenis, 'kosong');
});
uji('versi 3 pulang pergi', () => {
  const s = { ...M.newState(), misi: { anakLapangan: 'cetakGol', undangan: 'keUdin' }, tamat: { disuruhIbu: 2 }, goals: 2, lacak: 'undangan', bab: 'liburan', timbangan: -100, timbanganPenentuan: -40, penentuan: 'ikut', pilih: { 'a.b': 'c' }, hariIni: ['sapa'], izin: true, terlambat: 2 };
  assert.ok(M.simpan(1, kaleng(s))); assert.deepEqual(M.buka(1).data.s, s);
});
uji('angka di luar batas dianggap rusak', () => { for (const x of [{ timbangan: -101 }, { timbangan: 101 }, { money: -1 }, { izin: 1 }]) { M.simpan(1, kaleng({ ...M.newState(), ...x })); assert.equal(M.buka(1).jenis, 'rusak', JSON.stringify(x)); } });
uji('tokoh pemain: simpan, kaleng lama, dan isian ngawur', () => {
  const s = M.newState(); s.aku = { ...M.BAWAAN_AKU.perempuan, nama: 'Ratih', rambut: 'kribo', aksesori: 'kacamata' };
  assert.ok(M.simpan(1, kaleng(s))); assert.deepEqual(M.buka(1).data.s.aku, s.aku);
  const { aku, ...lama } = s; M.simpan(1, kaleng(lama)); assert.deepEqual(M.buka(1).data.s.aku, M.BAWAAN_AKU.laki);
  M.simpan(1, kaleng({ ...s, aku: { ...aku, rambut: 'constructor', baju: 7, nama: '  <b>  ' } })); const b = M.buka(1).data.s.aku;
  assert.equal(b.rambut, 'kuncir'); assert.equal(b.baju, 'bunga'); assert.equal(b.kulit, aku.kulit); assert.equal(b.aksesori, 'kacamata'); assert.equal(b.nama, 'b');
  for (const [n, h] of [['', 'Budi'], ['  ', 'Budi'], ['123', 'Budi'], ["Nur  'Aini", "Nur 'Aini"], ['Abcdefghijklmnop', 'Abcdefghijkl']]) assert.equal(M.rapikanNama(n, 'laki'), h);
  for (const [n, h] of [['Budi', 'BUDIII'], ['Agus', 'AGUUUS'], ['Siti Nur', 'SITIII'], ['Brr', 'BRR']]) assert.equal(M.teriak(n), h);
});
uji('langkah yang sudah dihapus mengulang misinya', () => { M.simpan(1, kaleng({ ...M.newState(), misi: { disuruhIbu: 'ngawur', hantu: 'x' } })); assert.deepEqual(M.buka(1).data.s.misi, { disuruhIbu: 'temuiIbu' }); });
uji('isi rusak dan versi masa depan ditandai', () => {
  for (const t of ['{', '{"versi":3}', JSON.stringify({ versi: 99 }), JSON.stringify({ versi: 3, ...kaleng({ ...M.newState(), misi: 5 }) })]) { isi.set('bocil.kaleng.1', t); assert.equal(M.buka(1).jenis, 'rusak', t); }
});
console.log(process.exitCode ? '\nAda yang gagal.' : '\nMisi dan simpanan lolos pemeriksaan.');
