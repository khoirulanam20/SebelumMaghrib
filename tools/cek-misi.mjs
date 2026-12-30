// Memeriksa misi dan simpanan tanpa browser. Pakai: npm run cek-misi
import { build } from 'rolldown';
import assert from 'node:assert/strict';

const isi = new Map(); globalThis.localStorage = { getItem: (k) => isi.get(k) ?? null, setItem: (k, v) => void isi.set(k, v), removeItem: (k) => void isi.delete(k) };
const { output } = await build({ write: false, logLevel: 'silent', input: 'uji', platform: 'node', plugins: [{ name: 'uji', resolveId: (i) => (i === 'uji' ? '\0uji' : null), load: (i) => (i === '\0uji' ? `export * from ${JSON.stringify(process.cwd() + '/src/game/misi.ts')}; export * from ${JSON.stringify(process.cwd() + '/src/game/state.ts')}; export * from ${JSON.stringify(process.cwd() + '/src/core/simpan.ts')}; export * from ${JSON.stringify(process.cwd() + '/src/game/aku.ts')};` : null) }] });
const M = await import('data:text/javascript;base64,' + Buffer.from(output[0].code).toString('base64'));
const uji = (nama, fn) => { try { fn(); console.log('  ok    ' + nama); } catch (e) { console.error(`  GAGAL ${nama}\n        ${e.message}`); process.exitCode = 1; } };
const TOKOH = ['Ibu', 'Udin', 'Siti', 'Bu Tini', 'Pak RT'], letak = { x: 0, z: 0, yaw: 0 };
const kaleng = (s) => ({ waktu: 1, lama: 1, pemain: letak, sepeda: letak, sepedaWarga: [letak, { ...letak, roboh: -1 }], pinjam: -1, naik: false, penanda: null, s });
/** Kerjakan satu langkah misi seperti pemain. */
function kerjakan(s, id) {
  const l = M.langkah(s, id), o = l.bicara && Object.values(l.bicara)[0];
  assert.ok(l.tugas(s), 'tugas kosong'); assert.ok(l.di(s), 'tidak punya tujuan');
  if (o) { o.efek?.(s); M.maju(s, id); }
  else if (l.selesai) { s.goals = 3; s.ikan = 2; s.kepiting = 3; if (id === 'mobilBalap') s.mainan = true; }
  else M.maju(s, id);
  M.segarkan(s);
}

console.log('Misi:');
for (const [id, m] of Object.entries(M.MISI)) uji(`${id}: data lengkap`, () => {
  assert.ok(m.bab ? M.BAB[m.bab] : m.tawaran, 'perlu bab atau tawaran');
  for (const [n, l] of Object.entries(m.langkah)) {
    if (l.mundur) assert.ok(m.langkah[l.mundur.ke], `${n}: mundur ke langkah yang tidak ada`);
    for (const t of Object.keys({ ...l.bicara, ...l.ingat })) assert.ok(TOKOH.includes(t), `${n}: tokoh ${t} tidak dikenal`);
  }
});
uji('cerita utama tamat berurutan', () => {
  const s = M.newState(); let n = 0;
  while (M.babKini(s)) { assert.ok(n++ < 40, 'tidak pernah tamat: ' + JSON.stringify(s.misi)); kerjakan(s, M.berjalan(s)[0]); }
  assert.deepEqual(Object.keys(s.tamat), ['disuruhIbu', 'anakLapangan', 'masakMasakan', 'mobilBalap']); assert.equal(M.ringkas(s).judul, 'Hari Bebas');
});
uji('sampingan berjalan bersamaan dan bisa dilacak', () => {
  const s = M.newState(); assert.equal(M.tawaran(s, 'Pak RT'), null);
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

console.log('Simpanan:');
const LAMA = ['temuiIbu', 'beliGaram', 'antarGaram', 'temuiUdin', 'cetakGol', 'laporUdin', 'temuiSiti', 'cariBahan', 'masak', 'beliMainan', 'pamer', 'selesai'];
LAMA.forEach((quest, i) => uji(`versi 1 di ${quest}`, () => {
  const s = { hour: 9.5, day: 3, money: 1234, ikan: quest === 'masak' ? 2 : 0, kepiting: quest === 'masak' ? 3 : 0, garam: quest === 'antarGaram', mainan: i > 9, goals: 1, quest };
  isi.set('bocil.kaleng.1', JSON.stringify({ versi: 1, ...kaleng(s) }));
  const b = M.buka(1); assert.equal(b.jenis, 'isi', b.sebab); const d = b.data.s;
  assert.equal(Object.values(d.misi)[0], quest === 'selesai' ? undefined : quest); assert.equal(Object.keys(d.tamat).length, [0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 4][i]);
  assert.deepEqual([d.day, d.money, d.hour, d.goals], [3, 1234, 9.5, 1]); assert.equal(d.bab, M.babKini(d) ?? '');
}));
uji('versi 2 pulang pergi', () => {
  const s = { ...M.newState(), misi: { anakLapangan: 'cetakGol', undangan: 'keUdin' }, tamat: { disuruhIbu: 2 }, goals: 2, lacak: 'undangan', bab: 'liburan' };
  assert.ok(M.simpan(1, kaleng(s))); assert.deepEqual(M.buka(1).data.s, s);
});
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
  for (const t of ['{', '{"versi":2}', JSON.stringify({ versi: 99 }), JSON.stringify({ versi: 2, ...kaleng({ ...M.newState(), misi: 5 }) }), JSON.stringify({ versi: 1, ...kaleng({ quest: 'ngawur' }) })]) { isi.set('bocil.kaleng.1', t); assert.equal(M.buka(1).jenis, 'rusak', t); }
});
console.log(process.exitCode ? '\nAda yang gagal.' : '\nMisi dan simpanan lolos pemeriksaan.');
