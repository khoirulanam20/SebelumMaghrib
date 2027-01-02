// Memeriksa misi dan simpanan tanpa browser. Pakai: npm run cek-misi
import { build } from 'rolldown';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const isi = new Map(); globalThis.localStorage = { getItem: (k) => isi.get(k) ?? null, setItem: (k, v) => void isi.set(k, v), removeItem: (k) => void isi.delete(k) };
/** Model Blender tidak dimuat di sini, jadi bendanya diganti kotak. */
const tanpaModel = { name: 'tanpaModel', load: (i) => (i.replaceAll('\\', '/').endsWith('world/bendaHalus.ts') ? "import * as THREE from 'three'; export const bendaHalus = () => new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1)), uangHalus = bendaHalus, koinHalus = bendaHalus, koinMelati = bendaHalus, permenAksara = bendaHalus, bentuk = () => new THREE.BoxGeometry(0.1, 0.1, 0.1), joranHalus = bendaHalus, kelerengHalus = bendaHalus, kacaKelereng = () => new THREE.MeshBasicMaterial(), tasHalus = () => new THREE.Group(), KREM = new THREE.Color();" : null) };
const { output } = await build({ write: false, logLevel: 'silent', input: 'uji', platform: 'node', plugins: [tanpaModel, { name: 'uji', resolveId: (i) => (i === 'uji' ? '\0uji' : null), load: (i) => (i === '\0uji' ? `export * from ${JSON.stringify(process.cwd() + '/src/game/misi.ts')}; export * as Jalur from ${JSON.stringify(process.cwd() + '/src/game/jalurAturan.ts')}; export * as Mengajar from ${JSON.stringify(process.cwd() + '/src/game/mengajar.ts')}; export { belumLengkap } from ${JSON.stringify(process.cwd() + '/src/game/belumLengkap.ts')}; export * as Sampingan from ${JSON.stringify(process.cwd() + '/src/game/sampingan.ts')}; export * as SampinganAturan from ${JSON.stringify(process.cwd() + '/src/game/sampinganAturan.ts')}; export { siMbahDiDermaga } from ${JSON.stringify(process.cwd() + '/src/game/lakonSampingan.ts')}; export { sampaiSampingan } from ${JSON.stringify(process.cwd() + '/src/dev/lompat.ts')}; export { PERMEN_TOPLES, bukuDibawa, gudangTerkunci, hasilMarkas, hasilPakRt, hasilYanto, ojekLibur, suasanaNatal } from ${JSON.stringify(process.cwd() + '/src/game/cerita.ts')}; export * as Tejo from ${JSON.stringify(process.cwd() + '/src/game/tejoAturan.ts')}; export * from ${JSON.stringify(process.cwd() + '/src/game/bukuTejo.ts')}; export { malamBuTejo } from ${JSON.stringify(process.cwd() + '/src/game/malamHari7.ts')}; export * from ${JSON.stringify(process.cwd() + '/src/game/state.ts')}; export * from ${JSON.stringify(process.cwd() + '/src/game/tas.ts')}; export * from ${JSON.stringify(process.cwd() + '/src/game/tenaga.ts')}; export * from ${JSON.stringify(process.cwd() + '/src/game/roda.ts')}; export { LAKON } from ${JSON.stringify(process.cwd() + '/src/game/lakon.ts')}; export * as SepedaTua from ${JSON.stringify(process.cwd() + '/src/game/sepedaTuaAturan.ts')}; export * as Malam from ${JSON.stringify(process.cwd() + '/src/game/malamAturan.ts')}; export * as KamarMbah from ${JSON.stringify(process.cwd() + '/src/world/kamarMbahLetak.ts')}; export * as Gudang from ${JSON.stringify(process.cwd() + '/src/world/gudangLetak.ts')}; export * as Giliran from ${JSON.stringify(process.cwd() + '/src/game/giliranWarga.ts')}; export * as Jatah from ${JSON.stringify(process.cwd() + '/src/game/penjagaTempat.ts')}; export { keTapak, TEMPAT } from ${JSON.stringify(process.cwd() + '/src/world/layout.ts')}; export { SEMUA_PEMBELI } from ${JSON.stringify(process.cwd() + '/src/game/lakonHari2.ts')}; export { depanToples, ketahuan, segenggam } from ${JSON.stringify(process.cwd() + '/src/game/lakonHari4.ts')}; export { SEMUA_MALAM } from ${JSON.stringify(process.cwd() + '/src/game/lakonMalam.ts')}; export { cariRute, lewatKering, terpotong } from ${JSON.stringify(process.cwd() + '/src/game/rute.ts')}; export { RUMAH, rutePindah } from ${JSON.stringify(process.cwd() + '/src/game/pindah.ts')}; export { LETAK, SEHARI_HARI, SEMBUNYI, sembunyi as tempatSembunyi, aturSembunyi } from ${JSON.stringify(process.cwd() + '/src/game/tokoh.ts')}; export { inGutter, tertutup, walkHeight } from ${JSON.stringify(process.cwd() + '/src/world/layout.ts')}; export * from ${JSON.stringify(process.cwd() + '/src/core/simpan.ts')}; export * from ${JSON.stringify(process.cwd() + '/src/game/aku.ts')}; export * from ${JSON.stringify(process.cwd() + '/src/game/timbangan.ts')}; export * from ${JSON.stringify(process.cwd() + '/src/game/kabar.ts')}; export { awalMisi, bagian, sampaiKe } from ${JSON.stringify(process.cwd() + '/src/dev/lompat.ts')}; export * from ${JSON.stringify(process.cwd() + '/src/game/hari.ts')}; export * from ${JSON.stringify(process.cwd() + '/src/dev/contoh.ts')}; export * from ${JSON.stringify(process.cwd() + '/src/game/warga.ts')}; export * from ${JSON.stringify(process.cwd() + '/src/game/kenalan.ts')}; export { TETANGGA, depan } from ${JSON.stringify(process.cwd() + '/src/game/tetanggaTempat.ts')}; export { HOUSES, PLACES, RUMAH_PASAR, diTapak, diSelokan, tepiJalan, tertutup as terhalang } from ${JSON.stringify(process.cwd() + '/src/world/layout.ts')}; export * as Spek from ${JSON.stringify(process.cwd() + '/src/game/spekSepeda.ts')}; export * as Tabrak from ${JSON.stringify(process.cwd() + '/src/game/tabrakOrang.ts')}; export * as Warung from ${JSON.stringify(process.cwd() + '/src/game/warungAturan.ts')}; export * as Tazos from ${JSON.stringify(process.cwd() + '/src/game/tazosAturan.ts')}; export * as Keping from ${JSON.stringify(process.cwd() + '/src/game/kepingAturan.ts')}; export * as Gimbot from ${JSON.stringify(process.cwd() + '/src/game/gimbotAturan.ts')}; export * as Layang from ${JSON.stringify(process.cwd() + '/src/game/layangAturan.ts')}; export * from ${JSON.stringify(process.cwd() + '/src/game/watak.ts')}; export * from ${JSON.stringify(process.cwd() + '/src/game/penjagaTempat.ts')}; export * as Bola from ${JSON.stringify(process.cwd() + '/src/game/bolaAturan.ts')}; export * as Mancing from ${JSON.stringify(process.cwd() + '/src/game/mancingAturan.ts')}; export * as Sepi from ${JSON.stringify(process.cwd() + '/src/game/sepiAturan.ts')}; export { kalimatMalam } from ${JSON.stringify(process.cwd() + '/src/game/buku.ts')}; export { TUAN_RUMAH, TAMU, TamuNatal, terimaTamu } from ${JSON.stringify(process.cwd() + '/src/game/tamuNatal.ts')}; export * as Kejar from ${JSON.stringify(process.cwd() + '/src/game/pelarianAturan.ts')}; export * as Tangan from ${JSON.stringify(process.cwd() + '/src/actors/tangan.ts')}; export * as Imersi from ${JSON.stringify(process.cwd() + '/src/game/imersiAturan.ts')}; export * as Lanjut from ${JSON.stringify(process.cwd() + '/src/game/ketukLanjutAturan.ts')}; export * as Bagi from ${JSON.stringify(process.cwd() + '/src/game/berbagiAturan.ts')}; export * as Lewat from ${JSON.stringify(process.cwd() + '/src/game/obrolanAturan.ts')}; export { KLIP } from ${JSON.stringify(process.cwd() + '/src/actors/gerak.ts')}; export { aturHemat } from ${JSON.stringify(process.cwd() + '/src/render/kualitas.ts')}` : null) }] });
const M = await import('data:text/javascript;base64,' + Buffer.from(output[0].code).toString('base64'));
const uji = (nama, fn) => { try { fn(); console.log('  ok    ' + nama); } catch (e) { console.error(`  GAGAL ${nama}\n        ${e.message}`); process.exitCode = 1; } };
const letak = { x: 0, z: 0, yaw: 0 };
const kaleng = (s) => ({ waktu: 1, lama: 1, pemain: letak, sepeda: letak, sepedaWarga: [letak, { ...letak, roboh: -1 }], pinjam: -1, naik: false, penanda: null, s });
/** Kerjakan satu langkah misi seperti pemain. */
function kerjakan(s, id, jawab = () => 0) {
  const l = M.langkah(s, id), o = l.bicara && Object.values(l.bicara)[0];
  s.hour = Math.max(8, l.jam ?? 0); const t = M.tugasKini(s, id); assert.ok(t.tugas, 'tugas kosong'); assert.ok(t.di, 'tidak punya tujuan: ' + t.tugas);
  const ot = l.tiba, p = ot?.pilih; if (ot && !ot.adegan) assert.ok(M.ucap(ot.kata, s).length, `${id}: tiba tanpa kata`);
  if (p) { const q = M.opsiTerbuka(s, p), [n, x] = q[jawab(id) % q.length]; ot.efek?.(s); M.putuskan(s, id, n, x); } else if (l.kegiatan) M.usai(s, id, jawab(l.kegiatan.nama) || undefined); else if (ot) { ot.efek?.(s); M.maju(s, id); } else
  if (o) { o.efek?.(s); M.maju(s, id); } else M.maju(s, id);
  M.segarkan(s);
}

console.log('Misi:');
for (const [id, m] of Object.entries({ ...M.MISI, ...M.CONTOH })) uji(`${id}: data lengkap`, () => {
  assert.ok(m.bab ? M.BAB[m.bab] || id in M.CONTOH : m.tawaran || M.Sampingan.TEMUAN.some((t) => t.id === id), 'perlu bab, tawaran, atau cara menemukannya');
  for (const [n, l] of Object.entries(m.langkah)) {
    assert.ok(l.bicara || l.tiba || l.kegiatan || l.selesai || l.lanjut || n === 'bukuDitutup', `${n}: tidak ada cara untuk maju`);
    if (l.kegiatan) assert.ok(l.kegiatan.r > 0); if (l.tiba) assert.ok(l.tiba.r > 0);
    if (l.mundur) assert.ok(m.langkah[l.mundur.ke], `${n}: mundur ke langkah yang tidak ada`);
    for (const t of Object.keys({ ...l.bicara, ...l.ingat, ...l.letak })) assert.ok(M.TOKOH.includes(t), `${n}: tokoh ${t} tidak dikenal`);
    for (const o of Object.values(l.bicara ?? {})) if (o.pilih) {
      const q = Object.entries(o.pilih.opsi); assert.ok(q.some(([, x]) => !x.kalau), `${n}: semua opsinya bersyarat, pemain bisa macet`); assert.ok(q.length <= M.OPSI_MAKS, `${n}: opsinya lebih dari ${M.OPSI_MAKS}`);
      for (const [k, x] of q) assert.ok(!x.ke || x.ke === M.TAMAT || m.langkah[x.ke], `${n}.${k}: menuju langkah yang tidak ada`);
    }
  }
});
/** Main dari hari 1 sampai cerita habis. `permen` = yang dilakukan terhadap permen di warung Mbah. */
const main = (uang, permen) => {
  const s = M.awalCerita(), jejak = []; let n = 0;
  while (s.day < 5) { // hari 5 dan 6 diuji di blok terakhir
    assert.ok(n++ < 80, 'tidak pernah tamat: ' + JSON.stringify([s.day, s.misi])); const id = M.berjalan(s)[0];
    if (!id) { const d = s.day; assert.ok(M.akhiriHari(s).maju); assert.equal(s.day, d + 1); assert.ok(s.buku[d], 'Buku Tulis kosong di hari ' + d); continue; }
    const hari = s.day; kerjakan(s, id, (k) => (k === 'jaga' ? uang : k === 'permen' ? permen : k === 'markas' ? (permen === 'tolak' ? 1 : 0) : 0)); if (id in s.tamat) jejak.push(`${hari}:${id}`);
  }
  return { s, jejak };
};
uji('hari 1 sampai 4 tamat berurutan, dengan Buku Tulis tiap malam', () => {
  const { s, jejak } = main('kembalikan', 'ambil');
  assert.deepEqual(jejak, ['1:turunBus', '1:anakKota', '2:pagiMbah', '2:kepingHilang', '3:temanPertama', '4:markas']); assert.equal(s.day, 5); assert.equal(new Set(Object.values(s.buku)).size, 4); assert.equal(M.babKini(s), 'liburan'); assert.equal(s.garam, false);
});
uji('tiga pilihan di markas berbeda akibatnya', () => {
  const h = ['ambil', 'bayar', 'tolak'].map((p) => main('kembalikan', p).s); assert.deepEqual(h.map(M.hasilMarkas), ['ambil', 'bayar', 'tolak']); for (const s of h) { s.day = 7; s.hour = 17; } assert.deepEqual(h.map((s) => M.sikap(s, 'Warga 1')), ['geng', 'seimbang', 'jujur']);
  for (const f of [(s) => M.catatan(s, 'markas'), (s) => s.buku[4]]) assert.equal(new Set(h.map(f)).size, 3);
});
uji('batal di warung sama dengan menolak', () => { const s = M.awalCerita(); s.tamat = { turunBus: 1, anakKota: 1, pagiMbah: 2, kepingHilang: 2, temanPertama: 3 }; s.day = 4; s.misi = { markas: 'permen' }; M.usai(s, 'markas', 'tolak'); assert.equal(M.hasilMarkas(s), 'tolak'); assert.equal(M.langkah(s, 'markas').tiba.adegan(s), 'setorTolak'); });
uji('dialog misi yang punya rekaman ditulis persis', () => {
  const semua = new Set(), kata = (k) => { if (Array.isArray(k)) for (const [, t] of k) semua.add(t); };
  for (const m of Object.values(M.MISI)) for (const l of Object.values(m.langkah)) for (const o of [l.tiba, ...Object.values(l.bicara ?? {})]) if (o) { for (const s of [main('kembalikan', 'ambil').s, main('simpan', 'bayar').s, main('simpan', 'tolak').s]) kata(M.ucap(o.kata, s)); if (o.pilih) { semua.add(o.pilih.tanya[1]); for (const q of Object.values(o.pilih.opsi)) kata(q.kata); } }
  const berkas = readdirSync('src/game', { recursive: true }).filter((f) => f.endsWith('.ts')).map((f) => readFileSync(`src/game/${f}`, 'utf8')).join('\n'), rekaman = JSON.parse(readFileSync('src/game/rekaman.json', 'utf8'));
  const perlu = Object.entries(rekaman).filter(([, k]) => /^[a-z_]+_0[1-5]_\d+$/.test(k) && !/_sq\d/.test(k)), nanti = ['mbah_03_06' /* diganti mbah_03_15 */, 'farel_04_04', 'rizky_04_07', 'rizky_04_08', 'rizky_04_09'] /* sudah direkam, dipakai mulai adegan hari 3 */, hilang = perlu.filter(([t, k]) => !nanti.includes(k) && !semua.has(t) && !berkas.includes(t)); assert.deepEqual(hilang.map(([, k]) => k), []);
});

console.log('Timbangan dan hari:');
uji('tombol J: semua bagian misi bisa dicapai, di hari yang benar', () => {
  for (const [id, m] of Object.entries(M.MISI)) if (m.bab) { const a = M.awalMisi(id); assert.equal(a.misi[id], Object.keys(m.langkah)[0]); assert.equal(a.day, m.hari); assert.equal(a.hour === 6.5 && !a.hariIni.length, m.hari > 1, `${id} mulai pagi`); for (const [teks, l, h] of M.bagian(id)) { const s = M.sampaiKe(id, l, h); assert.equal(s.misi[id], l, teks); assert.equal(s.day, m.hari, teks); assert.equal(M.berjalan(s)[0], id, teks); } }
  assert.deepEqual(['ambil', 'bayar', 'tolak'].map((permen) => M.hasilMarkas(M.sampaiKe('markas', 'setor', { permen }))), ['ambil', 'bayar', 'tolak']); assert.equal(M.sampaiKe('pagiMbah', 'upah', { uang: 'simpan' }).pilih['pagiMbah.jaga'], 'simpan'); assert.equal(M.sampaiKe('temanPertama', 'sore', { kelereng: 'kalah' }).pilih['temanPertama.kelereng'], 'kalah');
});
const WARGA8 = [...Array(8).keys()].map((i) => `Warga ${i}`), tahuNya = (s) => WARGA8.filter((w) => M.sikap(s, w) === 'geng').length;
uji('permen tanpa saksi: hari itu biasa saja, besoknya sebagian tahu, lalu semua', () => {
  const s = { ...M.newState(), day: 4, hour: 14 }; M.catatKabar(s, 'markas', 'geng'); assert.equal(tahuNya(s), 0); s.hour = 21; assert.equal(tahuNya(s), 0);
  s.day = 5; s.hour = 7; assert.equal(tahuNya(s), 0); s.hour = 17; const n = tahuNya(s); assert.ok(n > 0 && n < 8, `${n} dari 8`); s.day = 6; s.hour = 17; assert.equal(tahuNya(s), 8);
});
uji('permen dengan saksi: saksinya langsung tahu, sisanya pelan-pelan', () => {
  const s = { ...M.newState(), day: 4, hour: 14 }; M.catatKabar(s, 'markas', 'geng', ['Warga 3']); assert.equal(M.sikap(s, 'Warga 3'), 'geng'); assert.equal(tahuNya(s), 1); s.day = 6; s.hour = 16; assert.equal(tahuNya(s), 8);
  s.day = 5; s.hour = 7; assert.equal(tahuNya(s), 8, 'yang sudah tahu lupa lagi'); M.catatKabar(s, 'markas', 'jujur'); assert.equal(s.kabar.length, 1);
});
uji('timbangan tidak pernah lewat batas', () => { const s = M.newState(); for (let i = 0; i < 30; i++) M.geser(s, 15); assert.equal(s.timbangan, 100); for (let i = 0; i < 60; i++) M.geser(s, -15); assert.equal(s.timbangan, -100); });
uji('condong baru setelah lewat 25', () => assert.deepEqual([25, 26, -25, -26, 0].map(M.arah), ['seimbang', 'jujur', 'seimbang', 'geng', 'seimbang']));
uji('tindakan kecil: sekali sehari dan paling banyak 3 per arah', () => {
  const s = M.newState(), semua = Object.keys(M.TINDAKAN), baik = semua.filter((t) => M.TINDAKAN[t] > 0), buruk = semua.filter((t) => M.TINDAKAN[t] < 0);
  assert.equal(M.tindakan(s, 'sapa'), 1); assert.equal(M.tindakan(s, 'sapa'), 0); for (const t of baik) M.tindakan(s, t); assert.equal(s.timbangan, 3);
  for (const t of buruk) M.tindakan(s, t); assert.equal(s.timbangan, 0); M.akhiriHari(s); assert.equal(s.day, 2); assert.equal(M.tindakan(s, 'sapa'), 1);
});
const di = (n, x = {}) => ({ ...M.newState(), timbangan: n, ...x }), DAMAI = { [M.KUNCI.rahasia]: 'jaga', [M.KUNCI.benteng]: 'jujur' }, PILIHAN = ['bela', 'ikut', 'netral', 'damai'], jadi = (n, p) => { const s = di(n, { pilih: DAMAI }); M.tentukan(s, p); return s; };
uji('ending satu garis: hanya posisi sesudah pilihan hari 12', () => {
  for (const [n, hasil] of [[100, 'olehOleh'], [26, 'olehOleh'], [25, 'semuaOrang'], [0, 'semuaOrang'], [-25, 'semuaOrang'], [-26, 'letnan'], [-100, 'letnan']]) for (const penentuan of PILIHAN) assert.equal(M.ending(di(-n, { penentuan, timbanganPenentuan: n })), hasil, `${penentuan} ${n}`);
  assert.equal(M.ending(M.newState()), null); assert.equal(M.ending(di(80)), null);
});
uji('hari 12 mendorong, tidak membatalkan', () => {
  assert.deepEqual([[10, 'bela'], [10, 'ikut'], [60, 'netral'], [-61, 'netral'], [10, 'damai'], [90, 'bela']].map(([n, p]) => jadi(n, p).timbanganPenentuan), [35, -15, 30, -30, 35, 100]);
  for (let n = -100; n <= 100; n++) { const s = di(n); assert.equal(M.bolehPilih(s, 'bela'), n >= -50); assert.equal(M.bolehPilih(s, 'ikut'), n <= 50); assert.ok(M.bolehPilih(s, 'netral')); assert.ok(!M.bolehPilih(s, 'damai')); assert.ok(M.bolehPilih({ ...s, pilih: DAMAI }, 'damai'));
    if (n >= -50) assert.notEqual(M.ending(jadi(n, 'bela')), 'letnan', `bela ${n}`); if (n <= 50) assert.notEqual(M.ending(jadi(n, 'ikut')), 'olehOleh', `ikut ${n}`); }
  const s = jadi(-50, 'bela'); M.geser(s, -40); assert.equal(M.ending(s), 'semuaOrang', 'tindakan sesudahnya tidak membalik endingnya');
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
  const s = { ...M.awalCerita(), day: 3, misi: { temanPertama: 'rizky' }, tamat: { turunBus: 1, anakKota: 1, pagiMbah: 2, kepingHilang: 2 } };
  s.hour = 12; assert.ok(M.letakTokoh(s, 'Rizky')); assert.ok(M.ringkas(s).di); s.hour = 18; assert.equal(M.letakTokoh(s, 'Rizky'), null); assert.equal(M.ringkas(s).di, null); assert.match(M.ringkas(s).tugas, /Rizky sudah pulang/); assert.ok(M.letakTokoh(s, 'Mbah'));
});

console.log('Adegan dan jalan bareng:');
const TOPLES = { depanToples: M.depanToples, ketahuan: M.ketahuan, segenggam: M.segenggam }, malam = new Set(M.SEMUA_MALAM().map(([n]) => n));
const semuaLangkah = Object.values(M.MISI).flatMap((m) => Object.values(m.langkah)), berekaman = JSON.parse(readFileSync('src/game/rekaman.json', 'utf8'));
// hari 5 dan 6 ditulis sebelum rekamannya dipasang; sesudah terpasang semuanya wajib punya
const BUKU_UTANG = ['utangYanto', 'utangPakRt'].flatMap((id) => Object.values(M.MISI[id].langkah)), sudahRekam = 'Ini sepeda bapakmu, waktu dia seumur kamu.' in berekaman, adeganBaru = new Set(BUKU_UTANG.flatMap((l) => [].concat(typeof l.tiba?.adegan === 'function' ? ['setorYanto', 'setorYantoMalu', 'laporCicil', 'laporPergi', 'laporLunas'] : l.tiba?.adegan ?? [])));
for (const [n, l] of [...Object.entries(M.LAKON), ...M.SEMUA_PEMBELI(), ...Object.entries(TOPLES), ...M.SEMUA_MALAM(), ['siMbahDiDermaga', M.siMbahDiDermaga({ x: 0, y: 0, z: 0 }, () => {})]]) uji(`${n}: tokoh, pilihan, dan rekamannya lengkap`, () => {
  const ada = new Set(['Farel', ...Object.keys(l.pemeran), ...Object.keys(l.tamu ?? {})]), babak = [...l.babak, ...Object.values(l.cabang ?? {}).flat()]; assert.ok(l.babak[0].kamera, 'bidikan pertama tanpa kamera');
  for (const i of [...(l.awal ?? []), ...babak.flatMap((b) => [...(b.isyarat ?? []), ...(b.tunggu ?? [])])]) for (const o of [i.siapa].flat()) assert.ok(ada.has(o), `${o} tidak ada di adegan`);
  for (const b of babak) { if (b.teks) { assert.ok(b.teks in berekaman || (!sudahRekam && adeganBaru.has(n)), `belum direkam: ${b.teks}`); assert.ok(b.mulut || ada.has(b.siapa), `${b.siapa} bicara tapi tidak ada`); } else assert.ok(b.lama || b.pilih || b.sampai, 'babak tanpa lama'); }
  if (n in TOPLES || malam.has(n)) return assert.deepEqual(Object.keys(l.cabang ?? {}).sort(), l.babak.at(-1).pilih ? ['ambil', 'bayar', 'tolak'] : []);
  const tawar = M.Sampingan.TEMUAN.find((t) => t.lakon === n), sampingan = tawar ? Object.keys(tawar.opsi) : n === 'kacamataKetemu' ? M.Sampingan.OPSI_KACAMATA.map(([q]) => q) : null; if (sampingan) { assert.equal(babak.filter((b) => b.pilih).length, 1); return assert.deepEqual(Object.keys(l.cabang).sort(), [...sampingan].sort()); }
  if (!(n in M.LAKON)) return assert.equal(l.babak.at(-1).pilih, true); const opsi = semuaLangkah.filter((q) => q.tiba?.adegan === n || (q === M.MISI.utangBuTejo.langkah.limaBelasRibu && n.startsWith('limaBelasRibu'))).flatMap((q) => Object.keys(q.tiba.pilih?.opsi ?? {})); assert.equal(l.babak.filter((b) => b.pilih).length, opsi.length ? 1 : 0); assert.deepEqual(Object.keys(l.cabang ?? {}).sort(), opsi.sort(), 'kelanjutan pilihan tidak cocok dengan misinya');
});
uji('yang memandu jalan punya rute yang aman dan suara', () => {
  for (const { pandu: p } of semuaLangkah) if (p) {
    const r = M.lewatKering(M.cariRute(p.dari, p.ke), (q) => M.tertutup(q.x, q.z, 0.3)); assert.ok(r.length > 10); for (let i = 1; i < r.length; i++) assert.ok(!M.terpotong(r[i - 1], r[i]), `masuk selokan di ${r[i].x.toFixed(1)}, ${r[i].z.toFixed(1)}`); for (const q of r.slice(3, -3)) assert.ok(!M.tertutup(q.x, q.z), `rutenya menabrak di ${q.x.toFixed(1)}, ${q.z.toFixed(1)}`);
    for (const [, , t] of [...p.kata, ...(p.kataLain?.({ pilih: { 'utangYanto.pangkalan': 'malu' } }) ?? [])]) assert.ok(t in berekaman || (!sudahRekam && BUKU_UTANG.some((q) => q.pandu === p)), `belum direkam: ${t}`);
  }
});

uji('tokoh yang ganti tempat bisa berjalan ke sana', () => {
  const L = M.LETAK, tamat = { turunBus: 1, anakKota: 1, pagiMbah: 2, kepingHilang: 2, temanPertama: 3, markas: 4, permen: 4 }; let n = 0;
  for (const kenal of [{}, tamat]) for (const [t, kebiasaan] of Object.entries(M.SEHARI_HARI)) {
    if (t === 'Mas Yanto') continue; const tempat = new Set(); for (let hour = 5; hour < 23; hour += 0.25) tempat.add(kebiasaan({ ...M.newState(), day: 6, hour, tamat: kenal })); if (L.mainBola[t]) tempat.add(L.mainBola[t]);
    const titik = [...tempat].map((q) => q ?? M.RUMAH[t]); assert.ok(titik.every(Boolean), `${t} tidak punya rumah`);
    for (const a of titik) for (const b of titik) if (a !== b) {
      const r = M.rutePindah(a, b, () => {}); n++; assert.ok(Math.hypot(r[0].x - a.x, r[0].z - a.z) < 0.01 && Math.hypot(r.at(-1).x - b.x, r.at(-1).z - b.z) < 0.01, `${t}: rutenya tidak sampai`);
      for (let i = 1; i < r.length; i++) { assert.ok(Math.hypot(r[i].x - r[i - 1].x, r[i].z - r[i - 1].z) < 5, `${t}: rutenya melompat`); for (let u = 0; u <= 1; u += 0.1) { const x = r[i - 1].x + (r[i].x - r[i - 1].x) * u, z = r[i - 1].z + (r[i].z - r[i - 1].z) * u; assert.ok(!(M.inGutter(x, z) && M.walkHeight(x, z) < -0.05), `${t}: masuk selokan di ${x.toFixed(1)}, ${z.toFixed(1)}`); } }
    }
  }
  assert.ok(n > 20);
  for (const l of [0, 0.1, 0.3, 0.9, 1.2, 1.6, 2.4]) { const a = { x: -17.8 + l, z: 31 }, r = M.rutePindah(a, { x: -17.8, z: 31 }, () => {}); assert.ok(r.length >= 2, `rute sependek ${l} m cuma satu titik`); }
});

console.log('Misi contoh bercabang:');
M.pasangContoh();
uji('sampingan berjalan bersamaan dan bisa dilacak', () => {
  const s = M.awalCerita(); assert.equal(M.tawaran(s, 'Mas Yanto'), 'antar'); M.mulai(s, 'antar'); assert.equal(M.berjalan(s).length, 2); assert.equal(M.berjalan(s)[0], 'permen');
  s.lacak = 'antar'; assert.equal(M.ringkas(s).judul, 'Contoh: Titipan'); kerjakan(s, 'antar'); assert.equal(s.misi.permen, 'tantangan', 'misi lain ikut bergerak'); assert.equal(s.lacak, ''); assert.equal(M.tawaran(s, 'Mas Yanto'), null);
});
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
  const s = { ...M.newState(), misi: { anakKota: 'tendang' }, tamat: { turunBus: 1 }, goals: 2, lacak: 'anakKota', buku: { 1: 'Capek.' }, bab: 'liburan', timbangan: -100, timbanganPenentuan: -40, penentuan: 'ikut', pilih: { 'a.b': 'c' }, hariIni: ['sapa'], izin: true, terlambat: 2, kabar: [{ apa: 'markas', arah: 'geng', hari: 4, jam: 15, saksi: true, tahu: ['Warga 2'] }], ajar: { jalan: 1, 'e:Sapa': 2 } };
  assert.ok(M.simpan(1, kaleng(s))); assert.deepEqual(M.buka(1).data.s, s);
});
uji('ikan dari kaleng lama jadi ikan sedang, dan isi tas yang ngawur dibuang', () => {
  M.simpan(1, kaleng({ ...M.newState(), ikan: 3 })); assert.equal(M.buka(1).data.s.ikan, 'sss');
  M.simpan(1, kaleng({ ...M.newState(), ikan: 'kXB', bekal: [{ n: 'bakso', sisa: 1 }, { n: 'cilok', sisa: 0.5 }, null] })); const s = M.buka(1).data.s; assert.equal(s.ikan, 'kB'); assert.deepEqual(s.bekal, [{ n: 'cilok', sisa: 0.5 }]);
});
uji('tas: enam kotak, dan barang titipan tidak ikut dihitung', () => {
  const s = M.newState(); assert.equal(M.terpakai(s), 0); s.garam = true; assert.equal(M.terpakai(s), 0);
  for (let i = 0; i < 30; i++) { assert.ok(M.muat(s, 'ikan')); s.ikan += 's'; } assert.equal(M.terpakai(s), 6); assert.ok(!M.muat(s, 'ikan')); assert.ok(!M.muat(s, 'yuyu')); assert.ok(!M.muat(s, 'bekal'));
  s.ikan = s.ikan.slice(1); assert.ok(M.muat(s, 'ikan')); assert.ok(!M.muat(s, 'yuyu'));
});
uji('jagung dan senter: tersimpan, jagung sepuluh genggam sekotak, dan kaleng lama tetap terbuka', () => {
  const s = { ...M.newState(), jagung: 10, senter: true }; assert.equal(M.terpakai(s), 1); s.ikan = 's'.repeat(25); assert.ok(!M.muat(s, 'jagung')); s.jagung = 9; assert.ok(M.muat(s, 'jagung'));
  M.keluarkan(s, M.isiTas(s, null, false).find((b) => b.id === 'jagung')); assert.equal(s.jagung, 8); assert.ok(M.isiTas(s, null, false).some((b) => b.id === 'senter'));
  M.simpan(1, kaleng(s)); assert.equal(M.buka(1).data.s.jagung, 8); assert.equal(M.buka(1).data.s.senter, true); const { jagung, senter, ...lama } = s; M.simpan(1, kaleng(lama)); const b = M.buka(1).data.s; assert.equal(b.jagung, 0); assert.equal(b.senter, false);
});
uji('hari 2: sarapan, jagung dari Mbah, menebar, lalu sisanya milik Farel', () => {
  const J = M.Mengajar, s = M.sampaiKe('pagiMbah', 'sarapan'); assert.ok(s.perut <= 0.35); assert.ok(J.sarapanPertama(s)); s.hour = 7.2; assert.equal(M.letakTokoh(s, 'Mbah'), M.LETAK.halaman); M.segarkan(s); assert.equal(s.misi.pagiMbah, 'sarapan'); s.makan += 'sa'; assert.ok(J.perluPeriksa(s)); M.segarkan(s); assert.equal(s.misi.pagiMbah, 'sapu');
  const l = M.sampaiKe('pagiMbah', 'sarapan'); l.hour = 8.1; M.segarkan(l); assert.equal(l.misi.pagiMbah, 'sapu', 'tidak macet kalau tidak sarapan');
  M.usai(s, 'pagiMbah'); assert.equal(s.misi.pagiMbah, 'jagung'); const t = M.langkah(s, 'pagiMbah').tiba; assert.equal(t.adegan(s), 'kasihJagung'); t.efek(s); M.maju(s, 'pagiMbah'); assert.equal(s.jagung, 6); M.segarkan(s); assert.equal(s.misi.pagiMbah, 'ayam');
  J.tebar(s, true); s.jagung = 0; assert.ok(J.perluPeriksa(s)); M.segarkan(s); assert.equal(s.misi.pagiMbah, 'jagung', 'jagungnya dibuang: minta lagi'); assert.equal(t.adegan(s), 'jagungLagi'); t.efek(s); M.maju(s, 'pagiMbah'); J.tebar(s, true); J.tebar(s, true); assert.equal(J.tertebar(s), 3); assert.equal(s.jagung, 4); M.segarkan(s); assert.equal(s.misi.pagiMbah, 'ayam');
  const lama = M.sampaiKe('pagiMbah', 'ayam'); lama.jagung = 0; lama.pilih = {}; M.segarkan(lama); assert.equal(lama.misi.pagiMbah, 'jagung', 'simpanan lama di langkah ayam tetap dapat jagung');
});
uji('senter: dari Mbah sore hari 2, atau titipan kalau tidak bertemu', () => {
  const J = M.Mengajar, s = { ...M.newState(), day: 2, hour: 17.2, tamat: { turunBus: 1, anakKota: 1, pagiMbah: 2 } }, H = M.LETAK.halaman; assert.ok(J.saatnyaSenter(s, H)); assert.ok(!J.saatnyaSenter(s, M.LETAK.warung)); assert.ok(!J.saatnyaSenter({ ...s, hour: 16 }, H)); assert.ok(!J.senterTitipan(s)); assert.ok(J.senterTitipan({ ...s, hour: 19.2 })); assert.ok(J.senterTitipan({ ...s, day: 3, hour: 18 }));
  J.terimaSenter(s); assert.ok(s.senter && J.senterBaru(s) && !J.saatnyaSenter(s, H) && !J.senterTitipan(s)); s.hariIni = []; assert.ok(!J.senterBaru(s));
});
uji('yang belum lengkap: tidak membocorkan cerita, dan tidak kosong sesudah hari 1', () => {
  assert.deepEqual(M.belumLengkap(M.awalCerita()), []);
  for (const id of Object.keys(M.MISI).filter((q) => M.MISI[q].bab)) for (const ke of Object.keys(M.MISI[id].langkah)) { const s = M.sampaiKe(id, ke), t = JSON.stringify(M.belumLengkap(s)); for (const [q, m] of Object.entries(M.MISI)) if (!(q in s.misi) && !(q in s.tamat)) assert.ok(!t.includes(m.judul), `${id}.${ke} membocorkan ${m.judul}`); assert.ok(!/undefined|NaN/.test(t)); }
});
uji('Roda Mainan: yang belum dimiliki kosong, yang tidak cocok ada alasannya, dan arahnya tetap', () => {
  const luar = { dalam: false, sepeda: false, makan: false }, s = M.newState(); s.hour = 12; assert.deepEqual(M.isiRoda(s, luar).map((q) => q?.id ?? null), ['kosong', null, null, null, null, null, null, null, null, 'gimbot', null]); assert.ok(!M.adaMainan(s)); assert.match(M.alasan(s, 'gimbot', luar), /Baterai/); assert.equal(M.alasan({ ...s, tamat: { turunBus: 1 } }, 'gimbot', luar), null);
  s.kelereng = 5; assert.ok(!M.punya(s, 'kelereng')); s.tamat.temanPertama = 3; s.jagung = 2; s.senter = true; assert.ok(M.adaMainan(s)); const isi = M.isiRoda(s, luar); assert.deepEqual(isi.map((q) => q?.id ?? null).slice(0, 5), ['kosong', 'kelereng', 'jagung', 'senter', null]);
  assert.equal(isi[1].alasan, null); assert.equal(isi[2].jumlah, 2); assert.ok(isi[3].alasan); s.hour = 19; assert.equal(M.alasan(s, 'senter', luar), null); assert.ok(M.alasan(s, 'jagung', { ...luar, dalam: true })); for (const n of ['kelereng', 'jagung', 'senter']) assert.ok(M.alasan(s, n, { ...luar, sepeda: true }));
  assert.equal(M.ditunjuk(3, 3), -1); assert.deepEqual([[0, -60], [40, -60], [0, 60], [-40, -60]].map(([x, y]) => M.ditunjuk(x, y)), [0, 1, 6, 10]);
});
function undian(b) { return () => (b = (b * 16807) % 2147483647) / 2147483647; }
uji('gimbot: balok menumpuk, baris penuh hilang, dan permainannya berakhir', () => {
  const { SusunBalok, KOSONG, LEBAR, TINGGI } = M.Gimbot, acak = undian(5), q = new SusunBalok(acak), isi = () => q.papan.flat().filter(Boolean).length; for (let i = 0; i < 400 && !q.kalah; i++) q.langkah(0.5, KOSONG); assert.ok(!isi() || isi() % 4 === 0); for (let i = 0; i < 9000 && !q.kalah; i++) q.langkah(0.05, { ...KOSONG, bawah: i % 3 > 0 }); assert.ok(q.kalah, 'menumpuk di tengah harus berakhir');
  const r = new SusunBalok(acak); r.papan[TINGGI - 1] = Array(LEBAR).fill(1); r.papan[TINGGI - 1][4] = r.papan[TINGGI - 1][5] = 0; r.papan[TINGGI - 2] = [...r.papan[TINGGI - 1]]; r.kini = { b: 1, putar: 0, x: 4, y: TINGGI - 3 }; for (let i = 0; i < 40 && !r.baris; i++) r.langkah(0.05, KOSONG); assert.equal(r.baris, 2); assert.equal(r.nilai, 100); for (let i = 0; i < 12; i++) r.langkah(0.05, KOSONG); assert.equal(r.papan.flat().filter(Boolean).length, 0);
  for (let b = 0; b < 7; b++) for (let x = -2; x < LEBAR; x++) { const t = new SusunBalok(acak); t.kini = { b, putar: 1, x, y: 5 }; if (!t.kotak().every(([u]) => u >= 0 && u < LEBAR)) continue; for (let i = 0; i < 8; i++) { t.langkah(0.001, { ...KOSONG, a: i % 2 === 0 }); assert.ok(t.kotak().every(([u, v]) => u >= 0 && u < LEBAR && v < TINGGI), 'balok keluar dari papan'); } }
});
uji('gimbot: pesawat bisa dihabiskan, makin cepat, dan yang diam akhirnya kalah', () => {
  const { PerangAngkasa, KOSONG } = M.Gimbot, a = new PerangAngkasa(undian(3)); for (let i = 0; i < 60 * 300 && !a.kalah; i++) a.langkah(1 / 60, KOSONG); assert.ok(a.kalah && a.nilai === 0);
  let paling = 0; for (let n = 0; n < 4; n++) { const b = new PerangAngkasa(undian(11 + n)); for (let i = 0; i < 60 * 240 && !b.kalah; i++) { const m = b.musuh.reduce((p, q) => (q.y > p.y || (q.y === p.y && Math.abs(q.x - b.x) < Math.abs(p.x - b.x)) ? q : p), b.musuh[0]), awas = b.bom.find((k) => Math.abs(k.x - b.x) < 11 && k.y > 84), ke = awas ? (awas.x > b.x ? -1 : 1) : m ? Math.sign(Math.round((m.x - b.x) / 3)) : 0; b.langkah(1 / 60, { ...KOSONG, kiri: ke < 0, kanan: ke > 0, a: true }); } paling = Math.max(paling, b.gelombang); } assert.ok(paling >= 2, `gelombang ${paling}`);
});
uji('ikan: lima ekor pertama harga penuh, yang bermalam separuh, dan lapaknya mulai lagi besoknya', () => {
  const s = M.newState(); s.ikan = 'ksbsb'; assert.equal(M.hargaIkan(s).total, 1300); s.ikan += 'k'; assert.equal(M.hargaIkan(s).total, 1250 + 100); assert.ok(M.hargaIkan(s).penuh);
  assert.equal(M.jualIkan(s), 1350); assert.equal(s.ikan, ''); s.ikan = 'b'; assert.equal(M.hargaIkan(s).total, 50); M.bermalam(s); assert.equal(s.ikan, 'B'); assert.equal(M.hargaIkan(s).total, 200); assert.ok(M.hargaIkan(s).basi);
});
uji('permen dari toples ada di tas dan di roda sampai diserahkan', () => { const s = M.newState(), k = { dalam: false, sepeda: false, makan: false }, ada = () => [M.isiTas(s, null, false).some((b) => b.id === 'permenToples'), M.punya(s, 'permen')]; assert.deepEqual(ada(), [false, false]); s.misi.markas = 'setor'; s.pilih['markas.permen'] = 'ambil'; assert.deepEqual(ada(), [true, true]); assert.equal(M.isiRoda(s, k)[5].jumlah, M.PERMEN_TOPLES); s.pilih['markas.permen'] = 'tolak'; assert.deepEqual(ada(), [false, false]); s.pilih['markas.permen'] = 'ambil'; delete s.misi.markas; assert.deepEqual(ada(), [false, false]); });
uji('bel kuno, buku utang, mobil balap, dan jajanan ada di tas dan di roda', () => {
  const s = M.newState(), k = { dalam: false, sepeda: false, makan: false }, tas = (n) => M.isiTas(s, null, false).some((b) => b.id.startsWith(n)), roda = () => M.isiRoda(s, k).map((q) => q?.id).filter(Boolean);
  s.mainan = true; assert.ok(tas('mobil') && roda().includes('mobil')); M.Sampingan.tandai(s, 'belKuno'); assert.ok(tas('bel') && roda().includes('bel')); assert.ok(!M.isiTas(s, null, false).find((b) => b.id === 'bel').aksi.some(([a]) => a === 'pasang')); assert.ok(M.isiTas(s, null, false, true).find((b) => b.id === 'bel').aksi.some(([a]) => a === 'pasang'));
  M.Sampingan.tandai(s, 'belPasang'); assert.ok(tas('bel')); assert.ok(!roda().includes('bel') && roda().includes('mobil')); s.bekal.push({ n: 'cilok', sisa: 1 }); assert.ok(tas('bekal') && roda().includes('bekal')); s.misi.utangYanto = 'kejar'; assert.ok(tas('bukuUtang') && roda().includes('bukuUtang'));
});
uji('hari 7: mengetuk pintu Bu Tejo sebelum jam 7 tidak mengulang adegannya, tetapi besoknya mengulang', () => {
  const s = M.sampaiKe('utangBuTejo', 'rumahBuTejo'); s.hour = 6.6; const l = M.langkah(s, 'utangBuTejo'); l.tiba.efek?.(s); M.maju(s, 'utangBuTejo'); M.segarkan(s); assert.equal(s.misi.utangBuTejo, 'jemuran'); assert.ok(!M.akhiriHari(s).maju); assert.equal(s.misi.utangBuTejo, 'rumahBuTejo');
});
uji('mengeluarkan ikan mendahulukan yang sudah bermalam', () => { const s = { ...M.newState(), ikan: 'sBk' }; M.keluarkan(s, M.isiTas(s, null, false).find((b) => b.id === 'ikan')); assert.equal(s.ikan, 'sk'); });
uji('angka di luar batas dianggap rusak', () => { for (const x of [{ timbangan: -101 }, { timbangan: 101 }, { money: -1 }, { izin: 1 }]) { M.simpan(1, kaleng({ ...M.newState(), ...x })); assert.equal(M.buka(1).jenis, 'rusak', JSON.stringify(x)); } });
uji('tokoh pemain: simpan, kaleng lama, dan isian ngawur', () => {
  const s = M.newState(); s.aku = { ...M.BAWAAN_AKU.perempuan, rambut: 'kribo', aksesori: 'kacamata' };
  assert.ok(M.simpan(1, kaleng(s))); assert.deepEqual(M.buka(1).data.s.aku, s.aku);
  const { aku, ...lama } = s; M.simpan(1, kaleng(lama)); assert.deepEqual(M.buka(1).data.s.aku, M.BAWAAN_AKU.laki);
  M.simpan(1, kaleng({ ...s, aku: { ...aku, rambut: 'constructor', baju: 7, nama: '  <b>  ' } })); const b = M.buka(1).data.s.aku;
  assert.equal(b.rambut, 'kuncir'); assert.equal(b.baju, 'bunga'); assert.equal(b.kulit, aku.kulit); assert.equal(b.aksesori, 'kacamata'); assert.equal(b.nama, 'Farel');
  for (const [n, h] of [['Budi', 'BUDIII'], ['Agus', 'AGUUUS'], ['Siti Nur', 'SITIII'], ['Brr', 'BRR']]) assert.equal(M.teriak(n), h);
});
uji('langkah yang sudah dihapus mengulang misinya', () => { M.simpan(1, kaleng({ ...M.newState(), misi: { turunBus: 'ngawur', hantu: 'x' } })); assert.deepEqual(M.buka(1).data.s.misi, { turunBus: 'ojek' }); });
uji('isi rusak dan versi masa depan ditandai', () => {
  for (const t of ['{', '{"versi":3}', JSON.stringify({ versi: 99 }), JSON.stringify({ versi: 3, ...kaleng({ ...M.newState(), misi: 5 }) })]) { isi.set('bocil.kaleng.1', t); assert.equal(M.buka(1).jenis, 'rusak', t); }
});
console.log('Perut dan tenaga:');
const gerak = (o = {}) => ({ lari: false, sepeda: false, air: false, jalan: false, duduk: false, teduh: false, aman: false, misi: false, ...o });
const detik = (s, g, sampai, batas = 90) => { let t = 0; while (!sampai(s) && t < batas) { M.pakaiTenaga(s, 0.05, g); t += 0.05; } return t; }, dekatDgn = (a, b, e = 0.3) => assert.ok(Math.abs(a - b) < e, `${a} bukan ${b}`);
uji('lari 25 detik, pulih 12 detik, duduk dua kali lebih cepat', () => {
  const s = M.newState(); dekatDgn(detik(s, gerak({ lari: true }), (q) => q.lelah), 25); dekatDgn(detik(s, gerak(), (q) => !q.lelah), 3); assert.ok(s.tenaga >= M.BOLEH_LARI); s.tenaga = 0; dekatDgn(detik(s, gerak({ jalan: true }), (q) => q.tenaga >= 1), 12);
  s.tenaga = 0; dekatDgn(detik(s, gerak({ duduk: true }), (q) => q.tenaga >= 1), 6); s.tenaga = 0; s.perut = 0; dekatDgn(detik(s, gerak(), (q) => q.tenaga >= 1), 24);
  Object.assign(s, M.newState(), { hour: 12 }); dekatDgn(detik(s, gerak({ lari: true }), (q) => q.lelah), 20); Object.assign(s, M.newState(), { hour: 12 }); M.telan(s, 'esLilin', 1); dekatDgn(detik(s, gerak({ lari: true }), (q) => q.lelah), 25); assert.ok(!M.kepanasan({ hour: 12, minum: false }, true));
});
uji('cutscene tidak memakai tenaga, dan permainan misi tidak bisa menghabiskannya', () => {
  const s = M.newState(); detik(s, gerak({ lari: true, aman: true }), () => false, 40); assert.equal(s.tenaga, 1); detik(s, gerak({ lari: true, misi: true }), () => false, 60); assert.equal(s.lelah, false); assert.ok(s.tenaga >= M.LANTAI);
  s.tenaga = 0; s.lelah = true; M.pakaiTenaga(s, 0.05, gerak({ lari: true, misi: true })); assert.equal(s.lelah, false);
});
uji('perut habis dalam satu hari bermain, dan tidur mengisinya lagi', () => {
  const s = M.newState(); let n = 0; for (let i = 0; i < 40 && s.perut > 0; i++) { n += +M.lapar(s, 0.5); } assert.equal(n, 1); assert.equal(M.lapar(s, 1), false); assert.equal(s.perut, 0);
  Object.assign(s, { tenaga: 0, lelah: true, minum: true, makan: 'sasima', tamat: { turunBus: 1 }, misi: {} }); assert.ok(M.akhiriHari(s).maju); assert.deepEqual([s.perut, s.tenaga, s.lelah, s.minum, s.makan], [1, 1, false, false, '']);
});
uji('makan hanya di jamnya, dan sekali setiap waktu makan', () => {
  const s = M.newState(), pada = (h) => { s.hour = h; return M.waktuMakan(s); }; assert.deepEqual([6.4, 6.5, 7.9, 8, 11.4, 11.5, 13.4, 13.5, 17.9, 18, 19.9, 20].map(pada), [null, 'sarapan', 'sarapan', null, null, 'siang', 'siang', null, null, 'malam', 'malam', null]);
  s.hariIni.push('pulangTelat'); assert.equal(pada(20.9), 'malam'); assert.equal(pada(21), null); s.perut = s.tenaga = 0.1; M.habiskan(s, 'malam'); assert.equal(pada(19), null); assert.deepEqual([s.perut, s.tenaga], [1, 1]); assert.equal(pada(12), 'siang');
  s.hour = 6.6; assert.ok(M.bersamaMbah(s, 'sarapan')); s.hour = 7.2; assert.ok(!M.bersamaMbah(s, 'sarapan')); assert.ok(!M.bersamaMbah(s, 'siang')); assert.ok(M.bersamaMbah(s, 'malam'));
});
uji('perut dan tenaga ikut tersimpan, dan simpanan lama mulai penuh', () => {
  const s = { ...M.newState(), perut: 0.4, tenaga: 0.3, lelah: true, minum: true, makan: 'sa' }; M.simpan(1, kaleng(s)); const b = M.buka(1).data.s; assert.deepEqual([b.perut, b.tenaga, b.lelah, b.minum, b.makan], [0.4, 0.3, true, true, 'sa']);
  const { perut, tenaga, lelah, minum, makan, ...lama } = M.newState(); M.simpan(1, kaleng(lama)); const c = M.buka(1).data.s; assert.deepEqual([c.perut, c.tenaga, c.lelah], [1, 1, false]);
});
// ---------- honor, senang, dan pindah ke HUD bersih ----------
const muat = async (...berkas) => { const { output: [q] } = await build({ write: false, logLevel: 'silent', input: 'uji', platform: 'node', plugins: [tanpaModel, { name: 'uji', resolveId: (i) => (i === 'uji' ? '\0uji' : null), load: (i) => (i === '\0uji' ? berkas.map((b) => `export * from ${JSON.stringify(`${process.cwd()}/src/${b}.ts`)};`).join('') : null) }] }); return import('data:text/javascript;base64,' + Buffer.from(q.code).toString('base64')); };
const H = await muat('game/honor', 'game/senang', 'core/setelan');
uji('tanda honor: arahnya benar, selalu terlihat, dan tidak keluar garis', () => {
  assert.deepEqual([-100, -25, 0, 25, 100].map(H.letakHonor), [0, 25, 50, 75, 100]);
  for (let a = -100; a <= 100; a++) for (const n of [-16, -8, -2, -1, 1, 2, 8, 16]) { const b = Math.max(-100, Math.min(100, a + n)); if (a === b) continue; const [x, y] = H.geseran(a, b); assert.equal(Math.sign(y - x), Math.sign(n)); assert.ok(Math.abs(y - x) > 6.9 && Math.min(x, y) >= 0 && Math.max(x, y) <= 100, `${a} ke ${b}`); }
  const lebar = (a, b) => Math.abs(H.geseran(a, b)[1] - H.geseran(a, b)[0]); assert.ok(lebar(0, 8) > lebar(0, 2)); assert.ok(lebar(0, 2) > lebar(0, 1));
});
uji('tanda honor: menunggu adegan, digabung, dan tidak muncul saat dimuat', () => {
  const j = new H.JejakHonor(), jalan = (n, detik, boleh = true) => { const k = []; for (let t = 0; t < detik; t += 0.05) { const q = j.periksa(0.05, n, boleh); if (q) k.push(q); } return k; };
  assert.equal(jalan(-30, 2).length, 0); assert.equal(jalan(-22, 9, false).length, 0); const [q, ...lagi] = jalan(-22, 3); assert.deepEqual(q, H.geseran(-30, -22)); assert.equal(lagi.length, 0);
  assert.equal(jalan(-21, 0.3).length, 0); assert.equal(jalan(-19, 2).length, 1); assert.equal(jalan(-20, 0.3).length + jalan(-19, 2).length, 0, 'naik lalu turun lagi'); j.lupakan(); assert.equal(jalan(60, 2).length, 0);
});
uji('kalimat honor tidak memuat angka atau ending', () => { const k = new Set([-90, -40, 0, 40, 90].map((timbangan) => H.kataHonor({ timbangan }))); assert.equal(k.size, 5); for (const t of k) assert.doesNotMatch(t, /\d|ending|tamat|honor/i); });
const riang = (o = {}) => ({ ...M.newState(), tamat: { anakKota: 1 }, ...o }), saat = (o = {}) => ({ dt: 0.05, jam: 0, orang: true, berayun: false, jatuh: false, ...o });
uji('senang mulai sesudah Anak Kota, dan tidak pernah keluar batas', () => {
  const r = new H.Perasaan(), s = M.newState(); assert.equal(r.catat(s, 'menang'), false); assert.equal(s.senang, 0.5); assert.equal(H.suasana({ ...s, senang: 0 }), null); const t = riang(); for (let i = 0; i < 9; i++) r.catat(t, 'menang'); assert.equal(t.senang, 1); for (let i = 0; i < 20; i++) r.catat(t, 'dimarahi'); assert.equal(t.senang, 0);
  for (const [p, n] of Object.entries(H.NILAI)) assert.equal(n < 0, ['kalah', 'dimarahi', 'jatuh'].includes(p), p);
});
uji('senang: kejadian, jeda, dan catatan hari ini', () => {
  const r = new H.Perasaan(), s = riang({ hour: 9, hariIni: ['disambut'] }), dekat2 = (n) => assert.ok(Math.abs(s.senang - n) < 1e-9, `${s.senang} bukan ${n}`); r.langkah(s, saat()); dekat2(0.5); s.hariIni.push('sapa', 'rtMenegur'); r.langkah(s, saat()); r.langkah(s, saat()); dekat2(0.35);
  for (let i = 0; i < 30; i++) r.langkah(s, saat({ jatuh: true })); dekat2(0.29); for (let i = 0; i < 400; i++) r.langkah(s, saat({ berayun: true })); dekat2(0.41); assert.ok(r.catat(s, 'beriAyam')); assert.ok(!r.catat(s, 'beriAyam')); s.hour = 10.1; assert.ok(r.catat(s, 'beriAyam')); dekat2(0.61);
  assert.deepEqual([['kelereng', 'menang', false], ['kelereng', 'kalah', false], ['kelereng', 'kalah', true], ['pancing', undefined, false], ['jaga', 'simpan', true], ['tanding', undefined, true]].map(([n, h, c]) => H.sesudahGiat(n, h, c, false)), ['menang', 'kalah', 'mainBareng', null, null, 'mainBareng']);
});
uji('senang habis dalam dua hari sendirian, dan tidur mengembalikannya sampai separuh', () => {
  const r = new H.Perasaan(), s = riang({ senang: 1 }); let jam = 0; while (s.senang > 0 && jam < 99) { r.langkah(s, saat({ jam: 0.05, orang: false })); jam += 0.05; } assert.ok(jam > 31 && jam < 35, `${jam} jam`); s.senang = 0.9; r.langkah(s, saat({ jam: 5 })); assert.equal(s.senang, 0.9);
  s.senang = 0; M.akhiriHari(s); assert.equal(s.senang, 0.5); s.senang = 0.8; M.akhiriHari(s); assert.equal(s.senang, 0.8);
  const pulih = (senang) => { const q = riang({ senang, tenaga: 0 }); return detik(q, gerak(), (z) => z.tenaga >= 1); }; dekatDgn(pulih(1), 9.6); dekatDgn(pulih(0.5), 12); dekatDgn(pulih(0), 14.1);
});
uji('senang ikut tersimpan, dan simpanan lama mulai separuh', () => { M.simpan(1, kaleng(riang({ senang: 0.7 }))); assert.equal(M.buka(1).data.s.senang, 0.7); const { senang, ...lama } = M.newState(); M.simpan(1, kaleng(lama)); assert.equal(M.buka(1).data.s.senang, 0.5); });
uji('pemain lama pindah ke HUD bersih satu kali, dan bisa mengembalikannya', () => {
  const K = 'bocil.setelan', semula = new Map(isi), baca = () => { const s = H.bacaSetelan(); return [s.hud, s.petaKecil, H.dipindahkan.ya]; };
  isi.clear(); assert.deepEqual(baca(), ['bertahap', true, false]); isi.clear(); isi.set('bocil.kaleng.2', '{}'); assert.deepEqual(baca(), ['bertahap', true, true]);
  isi.set(K, JSON.stringify({ hud: 'lengkap', teks: 1.3, petaKecil: false })); assert.deepEqual(baca(), ['bertahap', false, true]); assert.equal(JSON.parse(isi.get(K)).teks, 1.3); assert.deepEqual(baca(), ['bertahap', false, false]);
  isi.set(K, JSON.stringify({ ...JSON.parse(isi.get(K)), hud: 'lengkap' })); assert.deepEqual(baca(), ['lengkap', false, false]); isi.set(K, JSON.stringify({ hud: 'lengkap', tampilan: 2 })); assert.deepEqual(baca(), ['lengkap', true, false]); assert.deepEqual(baca(), ['lengkap', true, false]); isi.set(K, JSON.stringify({ hud: 'minimal' })); assert.deepEqual(baca(), ['bertahap', false, false]); isi.set(K, JSON.stringify({ ...JSON.parse(isi.get(K)), hud: 'minimal' })); assert.deepEqual(baca(), ['minimal', false, false]); for (const [h, hari, m] of [['bertahap', 1, false], ['bertahap', 2, true], ['lengkap', 5, false], ['minimal', 1, true]]) assert.equal(H.hudMinimal({ hud: h }, hari), m); isi.clear(); for (const [k, v] of semula) isi.set(k, v);
});
console.log('Warga:');
uji('setiap rumah di peta punya pemilik atau ditandai kosong', () => {
  assert.deepEqual(M.HUNIAN.map((h) => h.no), [...M.HOUSES.keys(), ...M.RUMAH_PASAR.map((_, i) => `K${i + 1}`)]); assert.deepEqual(M.HUNIAN.filter((h) => h.kosong).map((h) => h.no), [21]);
  for (const h of M.HUNIAN) { assert.equal(!h.isi.length, !!h.kosong, `rumah ${h.no}`); assert.ok(h.letak && !/\d/.test(h.letak), `rumah ${h.no}: letaknya memakai nomor`); }
});
uji('tidak ada nama atau panggilan yang sama', () => { for (const k of ['nama', 'panggilan']) { const n = M.SEMUA_WARGA.map((o) => o[k]); assert.deepEqual(n.filter((q, i) => n.indexOf(q) !== i), []); } });
uji('setiap penjaga dan pedagang punya rumah dan jam', () => {
  const luar = new Set(M.LUAR_PETA.map((o) => o.nama)); for (const p of M.PENJAGA) { assert.equal(p.siapa.length > 0, p.jam.length > 0, p.tempat); for (const [a, b] of p.jam) assert.ok(a < b, p.tempat); for (const n of p.siapa) { assert.equal(M.orangDari(n)?.nama, n, `${p.tempat}: ${n} tidak dikenal`); assert.ok(M.rumahDari(n) || luar.has(n), `${n} tidak punya rumah`); } }
  const penjual = [...readFileSync('src/game/jajan.ts', 'utf8').matchAll(/penjual: '([^']+)'/g)].map((q) => q[1]); assert.equal(penjual.length, 7); for (const n of [...penjual, 'Mas Penjual']) assert.ok(M.PENJAGA.some((p) => p.siapa.includes(M.orangDari(n)?.nama)), `${n} tidak menjaga apa pun`);
});
uji('rumah tujuh warga lama dan tokoh cerita cocok', () => {
  assert.deepEqual(M.TETANGGA.map((t) => t.nama), M.TETANGGA_LAMA.map(([k]) => k)); M.TETANGGA.forEach((t, i) => { assert.equal(M.rumahDari(`Warga ${i}`).no, t.rumah, t.nama); assert.equal(M.orangDari(`Warga ${i}`).nama, M.TETANGGA_LAMA[i][1]); assert.equal(t.sapa, M.orangDari(`Warga ${i}`).peran); });
  for (const [t, p] of Object.entries(M.RUMAH)) assert.deepEqual(M.depan(M.rumahDari(t).no), p, t); for (const t of M.TOKOH) assert.equal(M.orangDari(t)?.panggilan, t); assert.equal(M.rumahDari('Mbah').no, 0); assert.equal(M.rumahDari('Mas Yanto').no, 38);
});
uji('watak: semua punya, keluarga tidak seragam, pemarah paling banyak seperlima', () => {
  for (const o of M.SEMUA_WARGA) { assert.ok(M.WATAK.includes(o.watak) && o.ciri, o.nama); assert.equal(M.watakDari(o.nama), o.watak); if (o.umur < 4) assert.ok(['pendiam', 'ramah'].includes(o.watak), o.nama); }
  for (const h of M.HUNIAN) if (h.isi.length > 2) assert.ok(new Set(h.isi.map((o) => o.watak)).size > 1, `rumah ${h.no} seragam`); assert.ok(M.SEMUA_WARGA.filter((o) => o.watak === 'pemarah').length <= M.SEMUA_WARGA.length / 5); assert.equal(new Set(M.SEMUA_WARGA.map((o) => o.watak)).size, M.WATAK.length);
  assert.equal(M.watakDari('Warga 2'), 'ramah'); assert.notEqual(M.watakDari('Bu Tejo'), M.watakDari('Rangga'));
});
uji('orang tua Rangga tidak bocor sebelum misinya', () => {
  const s = main('kembalikan', 'ambil').s; s.celaka = 1; s.kenal = M.SEMUA_WARGA.map((o) => o.nama); M.kenalan(s, 'Bu Tejo'); // semua orang sudah disapa pun, keduanya tetap tersembunyi
  const lihat = () => JSON.stringify([M.wargaDikenal(s), M.HUNIAN.map((h) => M.penghuni(s, h.no)), ...['Tejo', 'Bu Tejo'].map((n) => [M.cariWarga(s, n), M.kenal(s, n), M.sebutan(s, n === 'Tejo' ? 'Pak Tejo' : n)])]);
  const awal = lihat().replaceAll('"Pak Tejo"', ''); assert.equal(M.sebutan(s, 'Tejo'), 'Warga'); assert.equal(M.sebutan(s, 'Bu Tejo'), 'Ibu tukang cuci'); assert.equal(M.labelSapa(s, 'Bu Tejo'), 'Sapa'); assert.doesNotMatch(awal, /Tejo|Kalimantan/); assert.doesNotMatch(M.orangDari('Bu Tejo').ciri + M.orangDari('Bu Tejo').kerja + M.orangDari('Bu Tejo').samaran, /Rangga|anak|merantau/);
  assert.deepEqual(M.penghuni(s, 15).map((q) => q.nama), ['belum tahu', 'belum tahu', 'Rangga']); const rangga = () => M.wargaDikenal(s).find((q) => q.id === 'Rangga').keluarga.map((q) => [q.hubungan, q.nama]);
  assert.deepEqual(rangga(), [['Bapak', 'belum tahu'], ['Ibu', 'belum tahu']]); s.tamat[M.PEMBUKA.buTejo] = 7; assert.deepEqual(rangga(), [['Bapak', 'belum tahu'], ['Ibu', 'Bu Tejo']]); s.tamat[M.PEMBUKA.tejo] = 8; assert.deepEqual(rangga()[0], ['Bapak', 'Pak Tejo']);
});
uji('kenalan: tombol dan nama berubah sesudah disapa, atau lewat cerita', () => {
  const s = M.awalCerita(), nama = () => M.wargaDikenal(s).map((q) => q.nama); assert.deepEqual(nama(), ['Mbah']); assert.deepEqual(M.TETANGGA.map((_, i) => M.labelSapa(s, `Warga ${i}`)), Array(7).fill('Sapa')); assert.equal(M.sebutan(s, 'Warga 2'), 'Warga'); assert.equal(M.sebutan(s, 'Mas Penjual'), 'Mas Penjual'); assert.equal(M.sebutan(s, 'Pak De'), 'Pak De');
  for (const k of ['Warga 1', 'Warga 1', 'Warga 0', 'Pak De', 'Mas Penjual']) M.kenalan(s, k); assert.deepEqual(s.kenal, ['Slamet', 'Aldi', 'Parman', 'Jaya']); assert.deepEqual(['Warga 0', 'Warga 1', 'Warga 2'].map((k) => M.labelSapa(s, k)), ['Sapa Aldi', 'Sapa Pak Slamet', 'Sapa']); assert.equal(M.sebutan(s, 'Pak De'), 'Pak De Parman'); assert.equal(M.sebutan(s, 'Mas Penjual'), 'Mas Jaya');
  assert.deepEqual(M.wargaDikenal(s).find((q) => q.id === 'Slamet').keluarga, [{ hubungan: 'Istri', nama: 'belum tahu', kenal: false }, { hubungan: 'Anak', nama: 'belum tahu', kenal: false }]);
  assert.ok(M.simpan(1, kaleng(s))); assert.deepEqual(M.buka(1).data.s.kenal, s.kenal); const { kenal, ...lama } = main('kembalikan', 'ambil').s; M.simpan(1, kaleng(lama)); const b = M.buka(1).data.s; assert.deepEqual(b.kenal, []); assert.equal(M.labelSapa(b, 'Warga 2'), 'Sapa Bu Narti'); assert.equal(M.labelSapa(b, 'Warga 5'), 'Sapa');
  for (const q of M.wargaDikenal({ ...b, kenal: M.SEMUA_WARGA.map((o) => o.nama) })) { assert.ok(q.rumah && /^[^.]+[^]*\.$/.test(q.catatan), q.nama); for (const k of q.keluarga) assert.notEqual(k.hubungan, 'Keluarga', `${q.nama}: ${k.nama}`); }
});
uji('watak: tingkah dan reaksinya lengkap, dan tidak ada dua yang sama', () => {
  assert.deepEqual(Object.keys(M.TINGKAH).sort(), [...M.WATAK].sort()); assert.deepEqual(Object.keys(M.REAKSI).sort(), [...M.WATAK].sort()); assert.equal(new Set(Object.values(M.TINGKAH).map((t) => JSON.stringify([t.laju, t.dada, t.leher, t.klip]))).size, M.WATAK.length);
  const klip = new Set([...readFileSync('src/actors/gerak.ts', 'utf8').matchAll(/^ {2}(\w+): \{ lama:/gm)].map((q) => q[1])), kata = (u, di) => { assert.ok(u.teks || u.klip, di); if (u.klip) assert.ok(klip.has(u.klip), `${di}: gerak ${u.klip}`); if (u.teks) assert.doesNotMatch(M.isiPanggilan(u, 'Le').teks, /[{}\u2013\u2014]/, di); };
  for (const w of M.WATAK) { for (const s of ['tabrak', 'bola', 'ganggu', 'jatuh']) { assert.ok(M.REAKSI[w][s].length, `${w} ${s}`); M.REAKSI[w][s].forEach((u) => kata(u, `${w} ${s}`)); } kata(M.TERIMA_MAAF[w], w); for (let k = 0; k < 4; k++) for (const c of ['jujur', 'seimbang', 'geng']) { const q = M.jawabSapa(w, 'Mari, Le.', k, c); assert.ok(q.length, w); q.forEach((u) => kata(u, w)); } M.TINGKAH[w].klip.forEach((k) => kata({ klip: k }, w)); }
  const jajan = readFileSync('src/game/jajan.ts', 'utf8'), isi = [...jajan.matchAll(/penjual: '([^']+)', look: WARGA\.(\w+)/g)].map((q) => [q[2], q[1]]); assert.equal(isi.length, 7); assert.deepEqual(M.PENJUAL, Object.fromEntries(isi));
});
uji('watak: lama marahnya, dan kapan memaafkan', () => {
  const s = { ...M.newState(), day: 4, hour: 10 }, marah = (k, d = 0, h = 0) => M.masihMarah({ ...s, day: s.day + d, hour: s.hour + h }, k), orang = (w) => M.SEMUA_WARGA.find((o) => o.watak === w).nama;
  const p = orang('pemarah'); M.catatMarah(s, p); assert.ok(marah(p, 0, 3)); assert.ok(!marah(p, 0, 5)); M.catatMarah(s, p); assert.ok(marah(p, 0, 12)); M.catatMarah(s, p); assert.ok(marah(p, 2)); assert.ok(!marah(p, 3)); assert.equal(M.mintaMaaf(s, p), false); assert.ok(marah(p, 0, 3)); assert.ok(!marah(p, 0, 4.5));
  const t = orang('tegas'); M.catatMarah(s, t); assert.ok(marah(t, 1)); assert.equal(M.mintaMaaf(s, t), true); assert.ok(!marah(t));
  for (const w of ['tenang', 'ramah', 'jahil']) { const n = orang(w); M.catatMarah(s, n); M.catatMarah(s, n); assert.ok(!marah(n), w); M.catatMarah(s, n); assert.ok(marah(n), w); assert.ok(!marah(n, 1), w); }
  M.catatMarah(s, 'Warga 1'); assert.ok(M.masihMarah(s, 'Slamet')); assert.ok(M.simpan(1, kaleng(s))); assert.deepEqual(M.buka(1).data.s.marah, s.marah); const { marah: _, ...lama } = M.newState(); M.simpan(1, kaleng(lama)); assert.deepEqual(M.buka(1).data.s.marah, {});
});
uji('watak: cerewet bercerita ke dua orang, pendiam tidak pernah', () => {
  const s = { ...M.newState(), day: 3, hour: 9 }, semua = M.TETANGGA.map((_, i) => `Warga ${i}`), cerewet = semua.find((k) => M.watakDari(k) === 'cerewet'), ramah = semua.find((k) => M.watakDari(k) === 'ramah'); assert.deepEqual(M.sebaran(['Edi'], semua, 3), []); assert.deepEqual(M.sebaran([], semua, 3), []); assert.deepEqual(M.sebaran([ramah], semua, 3), [ramah]);
  const q = M.sebaran([cerewet], semua, 3); assert.equal(q.length, 3); assert.equal(new Set(q).size, 3); assert.deepEqual(M.ceritakan(s, ramah, semua), []); const d = M.ceritakan(s, cerewet, semua); assert.equal(d.length, 2); assert.ok(!d.includes(cerewet)); assert.ok(!M.masihMarah(s, d[0])); assert.ok(M.tegurKabar(s, d[0])); assert.ok(!M.tegurKabar(s, d[0]));
});
uji('penjaga: setiap tempat ada orangnya di jam buka, tanpa terlalu ramai', () => {
  const ada = new Set(M.PENJAGA_TEMPAT.map((d) => d.tempat)); assert.deepEqual([...ada].sort(), ['balai', 'kud', 'musala', 'puskesmas', 'rental', 'warnet']);
  for (let hari = 1; hari <= 12; hari++) for (let jam = 0; jam < 24; jam += 0.25) {
    const q = M.jatah(hari, jam), di = (t) => M.PENJAGA_TEMPAT.filter((d) => d.tempat === t && q.has(d.kunci)).length; assert.ok(q.size <= M.BATAS_LUAR, `hari ${hari} jam ${jam}: ${q.size}`); if (jam >= 23 || jam < 4.75) assert.equal(q.size, 0, `jam ${jam}`);
    for (const [t, a, b] of [['puskesmas', 8, 14], ['rental', 8, 21], ['kud', 8, 15], ['warnet', 9, 21], ['musala', 4.75, 5.5], ['musala', 11.75, 12.25], ['musala', 17.5, 19.25]]) if (jam >= a && jam < b) assert.ok(di(t), `${t} kosong, hari ${hari} jam ${jam}`);
    M.TETANGGA.forEach((t) => { if (['anakBola', 'kiperKecil'].includes(t.nama) && jam >= t.keluar && jam < t.pulang) assert.ok(q.has(t.nama), `${t.nama} jam ${jam}`); });
  }
});
uji('penjaga: rumah, rute pulang, dan namanya cocok', () => {
  const s = M.newState(); for (const d of M.PENJAGA_TEMPAT) {
    assert.equal(M.rumahDari(d.kunci).no, d.rumah, d.kunci); assert.equal(d.sapa, M.orangDari(d.kunci).peran === 'ibu' ? 'ibu' : 'bapak'); assert.equal(M.sebutan(s, d.kunci), 'Warga', `${d.kunci}: namanya bocor`); assert.equal(M.labelSapa(s, d.kunci), 'Sapa'); assert.ok(d.tujuan.length > 1 && d.tujuan.every((t) => t.kerja && t.pasti), d.kunci);
    for (const [a] of d.sesi) assert.ok(M.berangkat(d, a) >= 4.75 && (a < 5 || M.berangkat(d, a) + M.lamaJalan(d) <= a), `${d.kunci} telat`); for (const t of d.tujuan) { const r = M.rutePindah(t.di, M.depan(d.rumah), () => {}), z = r[r.length - 1]; assert.ok(Math.hypot(z.x - M.depan(d.rumah).x, z.z - M.depan(d.rumah).z) < 0.1); assert.ok(r.every((p) => !M.inGutter(p.x, p.z) || M.walkHeight(p.x, p.z) > -0.05), `${d.kunci}: rutenya masuk selokan`); }
  }
  for (const d of M.PENJAGA_TEMPAT) for (let hari = 1; hari <= 6; hari++) if (M.peranHari(hari, d.kunci)) for (let jam = 0; jam < 24; jam += 0.1) assert.equal(M.jatah(hari, jam).has(d.kunci), M.bertugas(d, jam), `${d.kunci} pulang di tengah tugasnya, hari ${hari} jam ${jam}`);
  M.kenalan(s, 'Herlina'); assert.notEqual(M.sebutan(s, 'Herlina'), 'Warga'); assert.ok(!M.PENJAGA_TEMPAT.some((d) => /Tejo/.test(d.kunci)));
});
// ---------- sepeda ----------
uji('spek sepeda: enam sepeda di plan, ukuran, dan part sampai setengah bulatan', () => {
  const { Spek: S } = M, angka = (s) => S.SIFAT.map((k) => s[k]).join(), milik = (n) => [...S.SEPEDA_TOKOH, ...Object.values(S.SEPEDA_RUMAH)].find((q) => q.pemilik === n), f = S.SEPEDA_FAREL;
  assert.deepEqual([f, ...['Rangga', 'Nabila', 'Rizky', 'Dafa', 'Suroso'].map(milik)].map((q) => `${q.bentuk} ${q.ukuran} ${angka(q.spek)}`), ['mini sedang 2,2,3,2,1', 'bmx sedang 3,4,5,3,3', 'mini sedang 3,3,4,2,3', 'jengki dewasa 4,2,2,3,2', 'gunung besar 4,3,2,4,2', 'jengki dewasa 3,2,2,4,3']);
  assert.ok(['Rangga', 'Nabila', 'Rizky', 'Dafa'].every((n) => milik(n).tetap)); assert.equal(angka(S.spekBiasa('mini', 'kecil')), '1,4,4,2,2'); assert.equal(angka(S.spekBiasa('bmx', 'kecil')), '2,5,5,3,3'); assert.equal(angka(S.spekBiasa('mini', 'dewasa')), '3,2,2,3,2');
  assert.equal(angka(S.denganPart(f.spek, { ban: { part: 'banHalus', tingkat: 'balap' }, gir: { part: 'girBesar', tingkat: 'balap' } })), '5,1.5,3,1.5,1'); assert.equal(angka(S.denganPart(f.spek, { ban: { part: 'banKasar', tingkat: 'biasa' } })), '1.5,2,3,2.5,1');
  assert.equal(angka(S.denganPart(f.spek, {})), angka(f.spek)); assert.equal(S.denganPart(f.spek, { rem: { part: 'rem', tingkat: 'bagus' } }).rem, 2); assert.equal(angka(S.denganPart(milik('Dafa').spek, { girSusun: { part: 'girSusun' }, per: { part: 'perDepan' } })), '5,4,2,5,2');
  assert.ok(S.cocok('girSusun', 'jengki') && !S.cocok('girSusun', 'mini') && !S.cocok('perDepan', 'jengki') && S.cocok('rem', 'mini')); for (const p of Object.values(S.PART)) if (typeof p.harga !== 'number') assert.ok(p.harga.biasa < p.harga.bagus && p.harga.bagus < p.harga.balap);
});
uji('rasa sepeda: tiap bulatan terasa, dan sepeda Farel paling lambat di antara temannya', () => {
  const { Spek: S } = M, datar = (n) => ({ kecepatan: n, tarikan: n, kelincahan: n, ketahanan: n, rem: n }), r = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5].map((n) => S.rasa(datar(n)));
  for (let i = 1; i < r.length; i++) { const a = r[i - 1], b = r[i]; for (const k of ['gas', 'setir', 'genggam', 'sigap', 'rem']) assert.ok(b[k] > a[k], `${k} ${i}`); for (const k of ['tanjak', 'goyah', 'hentak']) assert.ok(b[k] < a[k] && b[k] >= 0, `${k} ${i}`); assert.ok(b.laju[0] > a.laju[0] && b.laju[1] > a.laju[1] && b.laju[1] > b.laju[0]); }
  assert.equal(S.nilai([1, 2, 3, 4, 5], 2.5), 2.5); const f = S.rasa(S.SEPEDA_FAREL.spek), teman = S.SEPEDA_TOKOH.map((q) => S.rasa(q.spek)); for (const t of teman) assert.ok(t.laju[0] > f.laju[0] && t.rem > f.rem); assert.ok(f.laju[0] > 6.2, 'tetap lebih cepat daripada berlari'); assert.ok(r.at(-1).laju[1] < 14.5, 'tidak lebih cepat daripada motor');
  assert.ok(S.jarakBerhenti(S.SEPEDA_FAREL.spek, 6) > 2 * S.jarakBerhenti(datar(3), 6)); assert.equal(S.diTanjakan(5, 0), 1); assert.equal(S.diTanjakan(5, -0.2), 1); assert.ok(S.diTanjakan(f.tanjak, 0.15) < S.diTanjakan(teman[0].tanjak, 0.15));
});
uji('pemilik sepeda: semuanya warga sungguhan, dan serumah dengan tempat parkirnya', () => {
  const { Spek: S } = M; for (const [no, q] of Object.entries(S.SEPEDA_RUMAH)) { assert.equal(M.orangDari(q.pemilik)?.nama, q.pemilik); if (no !== 'rental') assert.equal(M.rumahDari(q.pemilik).no, +no, q.pemilik); }
  for (const q of S.SEPEDA_TOKOH) { const h = M.HOUSES[q.rumah], di = M.diTapak(h, -4.3, 1.2); assert.equal(M.rumahDari(q.pemilik).no, q.rumah, q.pemilik); assert.ok(M.tepiJalan(di.x, di.z) > 0.6 && !M.terhalang(di.x, di.z, 0.6, h) && !M.diSelokan(di.x, di.z), `parkiran ${q.pemilik} terhalang`); } for (const q of S.PEMILIK_PASAR) assert.ok(M.orangDari(typeof q === 'string' ? q : q.pemilik)); assert.equal(S.PEMILIK_PASAR.length, 11);
  const semua = [...Object.values(S.SEPEDA_RUMAH), ...S.SEPEDA_TOKOH, ...S.PEMILIK_PASAR.filter((q) => typeof q !== 'string')]; assert.equal(new Set(semua.map((q) => q.pemilik)).size, semua.length); for (const q of semua) { if (q.ukuran === 'kecil') assert.ok(M.orangDari(q.pemilik).umur <= 9, q.pemilik); if (q.ukuran === 'dewasa' && q.pemilik !== 'Rizky') assert.ok(M.orangDari(q.pemilik).umur >= 18, q.pemilik); }
});
uji('sepeda Farel terkunci sampai misi gudang, dan milik orang tidak bisa dinaiki, juga dari kaleng lama', () => {
  const { Spek: S } = M, s = M.newState(); for (const [hari, misi, tamat, ada] of [[1, {}, {}, false], [9, {}, { markas: 4 }, false], [9, { utangYanto: 'betulkan' }, {}, false], [5, { utangYanto: 'punyaKamu' }, {}, true], [5, { utangYanto: 'setor' }, {}, true], [6, {}, { utangYanto: 5 }, true]]) { Object.assign(s, { day: hari, misi, tamat }); assert.equal(S.sepedaFarelAda(s), ada); assert.equal(S.bolehNaik(s, true), ada); assert.equal(S.bolehNaik(s, false), false); }
  const asal = [0, 10, 20, 30, 40].map((x) => ({ x, z: 0, yaw: 0 })), q = (x, z = 0) => ({ x, z, yaw: 1 }), lama = [q(0.4), q(50, 9), q(20.2), { ...q(31), roboh: 1 }];
  assert.deepEqual(S.letakMuat(lama, asal, 2), [lama[0], null, null, lama[3], null]); assert.deepEqual(S.letakMuat([], asal, -1), Array(5).fill(null)); // tersenggol tetap, ditinggal jauh dan sedang dinaiki kembali, yang belum ada di kaleng lama di tempat asalnya
});
uji('menabrak orang: laju, bel, yang kebal, dan nama baik', () => {
  const { Tabrak: T } = M, o = (umur, bermisi = false, dengar = false) => ({ umur, bermisi, dengar }), s = M.newState(); assert.deepEqual([1, 2.9, 3, 6.7, 7, 12].map((v) => T.benturan(v, o(30))), ['dorong', 'dorong', 'oleng', 'oleng', 'jatuh', 'jatuh']);
  assert.ok(M.Spek.rasa(M.Spek.SEPEDA_FAREL.spek).laju[0] < T.KERAS.jatuh && M.Spek.rasa(M.Spek.SEPEDA_FAREL.spek).laju[1] > T.KERAS.jatuh); for (const q of [o(5), o(7), o(68), o(10, true), o(30, false, true)]) assert.equal(T.benturan(12, q), 'luput'); assert.equal(T.benturan(12, o(null)), 'jatuh'); assert.equal(T.kebal(T.sasaran(M.orangDari('Mbah'), false, false)), true);
  // yaw 0 = ke +z, dan kiri = +x
  assert.ok(T.dengarBel(0.3, 9, 0) && T.dengarBel(9, 0.3, Math.PI / 2) && !T.dengarBel(0, -3, 0) && !T.dengarBel(4, 4, 0) && !T.dengarBel(0, 20, 0)); assert.ok(T.diJalur(1, 0, 0).samping > 0); assert.ok(T.akanKena(0.2, 6, 0, 7) && !T.akanKena(0.2, 9, 0, 7) && !T.akanKena(1.5, 3, 0, 7));
  const n = s.timbangan; T.sesudahJatuh(s, 'maaf'); assert.equal(s.timbangan, n); assert.equal(T.catatTabrak(s, 'Warga 1'), false); assert.equal(T.catatTabrak(s, 'Warga 2'), false); assert.equal(s.timbangan, n); for (let i = 0; i < 5; i++) T.sesudahJatuh(s, 'pergi'); assert.equal(s.timbangan, n - 3);
  assert.equal(T.catatTabrak(s, 'Warga 1'), true); assert.equal(s.timbangan, n - 5); T.catatTabrak(s, 'Warga 1'); assert.equal(s.timbangan, n - 5); assert.ok(M.simpan(1, kaleng(s))); assert.deepEqual(M.buka(1).data.s.hariIni, s.hariIni);
  for (const w of M.WATAK) for (const k of Object.values(T.kataTabrak(w))) assert.ok(k.length < 75 && !k.includes('\u2014'), k); assert.equal(T.kataTabrak(null), T.kataTabrak('tenang'));
});
// ---------- warung ----------
const T = M.Warung, sesudah = (...id) => ({ ...M.newState(), hour: 9, money: 5000, tamat: Object.fromEntries(id.map((k) => [k, 2])) });
uji('warung: barang terbuka sesudah gunanya diketahui, dan yang belum berguna tidak dijual', () => {
  const ada = (s) => T.DIJUAL.filter((n) => T.terbuka(s, n)); assert.deepEqual(ada(sesudah()), ['chiki', 'esLilin', 'permen']); assert.deepEqual(ada(sesudah('pagiMbah')), ['jagung', 'chiki', 'esLilin', 'permen']); assert.deepEqual(ada(sesudah('pagiMbah', 'temanPertama')), ['jagung', 'kelereng', 'kertas', 'gelasan', 'chiki', 'lem', 'esLilin', 'umpan', 'permen', 'layangan']);
  assert.deepEqual(T.DIJUAL.map((n) => T.BARANG[n].harga), [100, 200, 100, 300, 200, 100, 200, 100, 50, 500]); for (const n of T.NAMA_BARANG) assert.equal(T.BARANG[n].harga % 50, 0, n);
});
uji('warung: beberapa barang dibayar sekali, dan tidak bisa dibayar dengan uang kurang', () => {
  const s = sesudah('pagiMbah', 'temanPertama'), k = { kelereng: 1, permen: 3, umpan: 1, jagung: 2, esLilin: 1 }; assert.equal(T.total(k), 850); assert.ok(T.bayar(s, k)); assert.deepEqual([s.money, s.kelereng, s.permen, s.umpan, s.jagung], [4150, 5, 3, 5, 2]);
  s.money = 40; const lama = JSON.stringify(s); assert.ok(!T.bayar(s, { permen: 1 })); assert.ok(!T.bayar(s, {})); assert.equal(JSON.stringify(s), lama);
});
uji('warung: tidak bisa mengambil lebih dari uang, tas, dan isi rak', () => {
  const s = sesudah('pagiMbah', 'temanPertama'), h = (k, n, makan = false) => T.halangan(s, k, n, makan); assert.equal(h({}, 'esLilin'), null); assert.ok(h({ esLilin: 1 }, 'esLilin')); assert.ok(h({}, 'esLilin', true)); assert.equal(h({}, 'permen', true), null);
  s.money = 250; assert.equal(h({ kelereng: 1 }, 'permen'), null); assert.ok(h({ kelereng: 1, permen: 1 }, 'permen')); s.money = 9000; s.jagung = 50; assert.ok(M.terpakai(s) >= 5); s.kelereng = 20; assert.ok(h({}, 'kelereng')); assert.ok(h({}, 'jagung')); assert.equal(h({}, 'esLilin'), null);
  s.jagung = s.kelereng = 0; T.terjual(s, 'kelereng', 40); assert.equal(T.stok(s, 'kelereng'), 0); assert.ok(h({}, 'kelereng'));
});
uji('warung: raknya menyusut sampai sore, tidak pernah habis sendiri, dan penuh lagi besoknya', () => {
  for (const n of T.NAMA_BARANG) { const s = sesudah(), pagi = T.stok({ ...s, hour: 7 }, n), sore = T.stok({ ...s, hour: 17 }, n); assert.equal(pagi, T.BARANG[n].stok, n); assert.ok(sore > 0 && sore <= pagi, n); }
  const s = sesudah('pagiMbah'); T.bayar(s, { jagung: 5 }); assert.equal(T.stok(s, 'jagung'), 15); s.hariIni = []; assert.equal(T.stok(s, 'jagung'), 20);
});
uji('permen dan umpan masuk tas, dan simpanan lama tetap terbuka', () => {
  const s = { ...M.newState(), permen: 21, umpan: 10 }; assert.equal(M.terpakai(s), 3); const b = M.isiTas(s, null, false); assert.deepEqual(b.map((q) => q.id).filter((q) => q === 'permen' || q === 'umpan').sort(), ['permen', 'umpan']); M.keluarkan(s, b.find((q) => q.id === 'permen')); assert.equal(s.permen, 20);
  const { permen, umpan, jaga, ...lama } = main('kembalikan', 'ambil').s; assert.ok(M.simpan(1, kaleng(lama))); const d = M.buka(1).data.s; assert.deepEqual([d.permen, d.umpan, d.jaga], [0, 0, 0]);
});
uji('umpan pelet memperbesar ikan, tetap di dalam batasnya', () => { for (const t of [0, 0.5, 1]) for (const r of [0, 0.3, 0.7, 1]) { const a = T.besarIkan(t, r, false), b = T.besarIkan(t, r, true); assert.ok(b >= a && a >= 0.4 && b <= 0.74); } assert.ok(T.besarIkan(0.5, 0.4, true) > T.besarIkan(0.5, 0.4, false) + 0.05); });
uji('terbilang', () => { for (const [n, t] of [[50, 'lima puluh'], [100, 'seratus'], [150, 'seratus lima puluh'], [250, 'dua ratus lima puluh'], [1000, 'seribu'], [1250, 'seribu dua ratus lima puluh'], [2500, 'dua ribu lima ratus'], [12000, 'dua belas ribu']]) assert.equal(T.terbilang(n), t); });

uji('jaga warung: giliran selalu bisa dilayani dan makin sulit', () => {
  const barang = (q) => q.reduce((a, p) => a + Object.keys(p.isi).length, 0), rata = []; const jenis = new Set();
  for (const kali of [0, 1, 3, 8]) { let jumlah = 0; for (let b = 1; b <= 200; b++) {
    const acak = undian(b * 7919 + kali), q = T.susunGiliran(kali, acak); assert.ok(q.length >= 3 && q.length <= 5); assert.equal(new Set(q.map((p) => p.siapa.nama)).size, q.length); jumlah += barang(q); assert.equal(q.some((p) => p.bareng), kali >= 3); assert.ok(q.filter((p) => p.kejadian).length <= (kali ? 1 : 0));
    const rak = Object.fromEntries(T.NAMA_BARANG.map((n) => [n, T.stok({ ...M.newState(), hour: 16.5 }, n)]));
    for (const p0 of q) {
      const p = T.sesuaikan(p0, (n) => rak[n]), n = Object.keys(p.isi).length; assert.ok(n >= 1 && n <= 4); assert.equal(p.harga, T.hargaIsi(p.isi)); for (const [k, j] of Object.entries(p.isi)) { rak[k] -= j; assert.ok(rak[k] >= 0, k); } if (p.siapa.nama === 'Suroso' && p0.isi === p.isi) assert.ok(p.isi.kopi);
      if (p.kejadian) jenis.add(p.kejadian); if (!p.kejadian || p.kejadian === 'lebih') { assert.ok(p.uang >= p.harga); assert.equal(T.pecah(p.uang - p.harga).reduce((a, c) => a + c, 0), p.uang - p.harga); } if (p.kejadian === 'kurang') assert.ok(p.uang > 0 && p.uang < p.harga);
    }
  } rata.push(jumlah); }
  assert.ok(rata[0] < rata[1] && rata[1] < rata[2] && rata[2] < rata[3], String(rata)); assert.deepEqual([...jenis].sort(), ['kurang', 'lebih', 'utang']); for (const p of T.PELANGGAN) { assert.ok(M.orangDari(p.nama), p.nama); assert.ok(!M.orangDari(p.nama).rahasia); }
  assert.equal(T.susunGiliran(0, undian(3))[0].siapa.nama, 'Suroso');
});
uji('jaga warung: barang berat memecahkan telur di bawahnya, dan pembeli mengecek isinya', () => {
  const isi = (...n) => n.reduce((a, k) => T.masukkan(a, k), []), cek = (p, ...n) => T.periksaKresek(p, isi(...n)); assert.deepEqual(cek({ telur: 1, beras: 1 }, 'telur', 'beras').rusak, ['telur']); assert.ok(cek({ telur: 1, beras: 1 }, 'beras', 'telur').pas); assert.ok(cek({ telur: 2 }, 'telur', 'telur').pas);
  assert.deepEqual(cek({ kopi: 2 }, 'kopi').kurang, { kopi: 1 }); assert.deepEqual(cek({ kopi: 1 }, 'kopi', 'teh').lebih, { teh: 1 }); assert.equal(T.ucapan({ kopi: 2, telur: 3, garam: 1 }), 'kopi dua, garam satu, sama telur tiga'); assert.equal(T.ucapan({ mi: 1 }), 'mi satu');
});
uji('jaga warung: upah, kembalian kelebihan, dan bonusnya', () => {
  const c = (dilayani, benar, rugi) => T.upahJaga({ dijadwalkan: 4, dilayani, benar, rugi }); assert.deepEqual([c(4, 4, 0), c(4, 3, 0), c(4, 3, 200), c(4, 4, 900), c(2, 2, 0), c(0, 0, 0)], [{ upah: 500, bonus: true }, { upah: 500, bonus: false }, { upah: 300, bonus: false }, { upah: 0, bonus: false }, { upah: 250, bonus: false }, { upah: 0, bonus: false }]);
  assert.equal(T.selisih(1000, 600, 400), 0); assert.ok(T.selisih(1000, 600, 300) < 0); assert.equal(T.selisih(1000, 600, 500), 100);
});
uji('jaga warung: sekali sehari, sesudah misi hari 2, selama warungnya buka', () => {
  assert.ok(!T.bisaJaga(sesudah())); const s = sesudah('pagiMbah'); for (const hour of [6, 17, 20]) assert.ok(!T.bisaJaga({ ...s, hour })); assert.ok(T.mulaiJaga(s)); assert.ok(!T.mulaiJaga(s)); s.hariIni = []; assert.ok(T.bisaJaga(s));
  s.money = 0; assert.deepEqual(T.selesaiJaga(s, { dijadwalkan: 3, dilayani: 3, benar: 3, rugi: 0 }), { upah: 500, bonus: true }); assert.deepEqual([s.money, s.permen, s.jaga], [500, 3, 1]);
});
// ---------- hari 5 dan 6: buku utang ----------
console.log('Buku utang (hari 5 dan 6) dan kabar pagi:');
{
  const LAHIR = () => M.sampaiKe('utangYanto', 'pagiGudang'), BOBOT = { baik: 3, malu: -5, tolak: 5, terima: -3, bongkar: -5 }, putar = (s) => { assert.ok(M.simpan(1, kaleng(s))); const m = M.buka(1); assert.equal(m.jenis, 'isi'); assert.deepEqual(m.data.s, s, 'berubah setelah dimuat'); return structuredClone(m.data.s); };
  /** Main sampai kedua misinya tamat, dengan simpan dan muat di setiap langkah. */
  const mainkan = (s, yanto, rt) => {
    const urut = []; for (let n = 0; !('utangPakRt' in s.tamat); n++) {
      assert.ok(n < 40, `macet di ${JSON.stringify([s.day, s.hour, s.misi])}`); s = putar(s); const id = M.berjalan(s)[0]; if (!id) { const d = s.day; assert.ok(M.akhiriHari(s).maju); assert.equal(s.day, d + 1); continue; }
      const l = M.langkah(s, id), p = l.tiba?.pilih; urut.push(`${s.day}:${s.misi[id]}`); s.hour = Math.max(9, l.jam ?? 0); const t = M.tugasKini(s, id); assert.ok(t.tugas && t.di, `${s.misi[id]} tanpa tujuan`); if (typeof l.tiba?.adegan === 'function') assert.ok(l.tiba.adegan(s) in M.LAKON); else if (l.tiba) assert.ok(l.tiba.adegan in M.LAKON, l.tiba.adegan);
      if (p) { const nama = id === 'utangYanto' ? yanto : rt, o = p.opsi[nama], [b, u] = [s.timbangan, s.money]; assert.equal(M.opsiTerbuka(s, p).length, Object.keys(p.opsi).length); M.putuskan(s, id, nama, o); s.money += o.hadiah ?? 0; assert.equal(s.timbangan - b, BOBOT[nama], nama); assert.equal(s.money - u, nama === 'terima' ? 2000 : 0, nama); } else if (l.kegiatan) M.usai(s, id); else M.maju(s, id);
      M.segarkan(s);
    } return { s, urut };
  };
  const semua = ['baik', 'malu'].flatMap((y) => ['tolak', 'terima', 'bongkar'].map((r) => [y, r]));
  uji('enam gabungan pilihan tamat, dengan bobot dan uang yang tepat', () => {
    for (const [y, r] of semua) {
      const a = LAHIR(), [b, u] = [a.timbangan, a.money], { s, urut } = mainkan(a, y, r); assert.equal(s.timbangan - b, BOBOT[y] + BOBOT[r], `${y} ${r}`); assert.equal(s.money - u, r === 'terima' ? 2000 : 0); assert.deepEqual([s.tamat.utangYanto, s.tamat.utangPakRt], [5, 6]); assert.deepEqual([M.hasilYanto(s), M.hasilPakRt(s)], [y, r]);
      assert.deepEqual(urut.map((t) => t.split(':')[1]), BUKU_UTANG.map((l) => Object.entries({ ...M.MISI.utangYanto.langkah, ...M.MISI.utangPakRt.langkah }).find(([, q]) => q === l)[0])); assert.equal(M.babKini(s), null); assert.ok(M.akhiriHari(s).maju); assert.equal(s.day, 7);
    }
  });
  uji('melewati lewat tombol J sama hasilnya dengan memainkannya', () => {
    for (const [yanto, rt] of semua) {
      const { s } = mainkan(LAHIR(), yanto, rt), j = M.sampaiKe('utangPakRt', 'lapor', { yanto, rt }); M.maju(j, 'utangPakRt'); assert.deepEqual([j.timbangan, j.money, j.tamat, j.pilih, j.misi], [s.timbangan, s.money, s.tamat, s.pilih, s.misi]);
    }
  });
  uji('simpanan hari 4 dan simpanan lama masuk ke cerita baru, dan tetap mendapat sepedanya', () => {
    const { s: tamat4 } = main('kembalikan', 'tolak'), lama = structuredClone(tamat4); delete lama.misi.utangYanto;
    for (const day of [4, 5, 9]) {
      const s = structuredClone(lama); s.day = day; s.hour = 12; assert.ok(M.simpan(1, kaleng(s))); const m = M.buka(1).data.s; if (day === 4) { assert.equal(m.misi.utangYanto, undefined); M.akhiriHari(m); M.segarkan(m); }
      assert.equal(m.misi.utangYanto, 'pagiGudang', `hari ${day}`); assert.ok(!M.Spek.sepedaFarelAda(m)); assert.ok(m.day === 5 || !M.ringkas(m).tugas.includes('Sarapan')); const hari = m.day, { s: q } = mainkan(m, 'baik', 'tolak'); assert.ok(M.Spek.sepedaFarelAda(q)); assert.deepEqual([q.tamat.utangYanto, q.tamat.utangPakRt], [hari, hari + 1], 'kedua misinya harus di hari yang berbeda');
    }
  });
  uji('lewat jamnya dilanjutkan besok dari langkah yang sama', () => {
    for (const id of ['utangYanto', 'utangPakRt']) for (const [n, l] of Object.entries(M.MISI[id].langkah)) if (l.sampai) {
      const s = M.sampaiKe(id, n), d = s.day; s.hour = l.sampai[0]; assert.match(M.tugasKini(s, id).tugas, /Lanjut besok/, n); assert.equal(M.kini(s, l.kegiatan ? 'kegiatan' : 'tiba'), null, n); assert.ok(!M.akhiriHari(s).maju); assert.equal(s.day, d); assert.equal(s.misi[id], n); s.hour = Math.max(8, l.jam ?? 0); assert.ok(M.tugasKini(s, id).di, n);
    } else assert.equal(l.tiba.r, Infinity, `${n}: langkah tanpa batas jam harus menyambung sendiri`);
  });
  uji('ojek libur, gudang terkunci, dan suasana Natal mengikuti misinya', () => {
    const di = (n, id = 'utangYanto') => M.sampaiKe(id, n); for (const n of Object.keys(M.MISI.utangYanto.langkah)) { const s = di(n); assert.equal(M.ojekLibur(s), n !== 'setor', n); assert.equal(M.gudangTerkunci(s), ['rakKosong', 'dadah', 'kalah'].includes(n), n); assert.ok(M.suasanaNatal(s)); assert.ok(!M.bolehMotor(s)); if (n !== 'setor') assert.notEqual(M.letakTokoh(s, 'Mas Yanto'), M.LETAK.ojek, n); }
    assert.ok(!M.suasanaNatal(M.sampaiKe('markas', 'dipanggil'))); assert.ok(M.gudangTerkunci(M.sampaiKe('markas', 'dipanggil'))); const s = di('lapor', 'utangPakRt'); assert.ok(M.suasanaNatal(s) && M.bolehMotor(s) && !M.ojekLibur(s)); M.maju(s, 'utangPakRt'); assert.ok(M.suasanaNatal(s)); M.akhiriHari(s); assert.ok(!M.suasanaNatal(s));
  });
  uji('tempat berdiri di hari 5 dan 6 tidak di dalam bangunan atau selokan', () => {
    const L = M.LETAK, titik = [L.mangkal, L.depanGudang, L.rizkyLatihan, L.rizkyBelajar, L.yantoJemuran, ...Object.values(L.pangkalan), ...L.bapakPangkalan, L.tiangWarung, ...Object.values(L.pagarBalai), L.sampingBalai, ...L.wargaBalai, M.Sepi.IBU.rumah, ...M.Sepi.ANAK.dekat, ...['gudang', 'belajar', 'jemuran', 'sampingBalai'].map((n) => M.PLACES[n])];
    for (const [i, q] of titik.entries()) assert.ok(!M.tertutup(q.x, q.z, 0.25) && !M.diSelokan(q.x, q.z), `titik ${i}: ${q.x.toFixed(1)}, ${q.z.toFixed(1)}`); for (const l of BUKU_UTANG) for (const [n, w] of Object.entries(l.warga ?? {})) assert.ok(!M.TOKOH.includes(n) && w.look && titik.includes(w.di), n);
  });
  const P = M.Sepi, jauh = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), BALAI = M.LETAK.wargaBalai;
  uji('cari sepi: perhentian Pak RT dan orang-orangnya di tempat terbuka', () => {
    for (const [i, q] of [...P.HENTI.map((h) => h.di), P.IBU.rumah, P.IBU.temu, ...P.ANAK.dekat, ...P.ANAK.jauh].entries()) assert.ok(!M.tertutup(q.x, q.z, 0.3) && !M.diSelokan(q.x, q.z), `titik ${i}: ${q.x.toFixed(1)}, ${q.z.toFixed(1)}`); for (const h of P.HENTI) assert.ok(jauh(h.di, M.PLACES.balai) < P.PERGI - 15, h.nama);
  });
  uji('cari sepi: ramai dan sepinya sesuai tempat', () => {
    const [hal, ber, sd, sam] = P.HENTI.map((h) => h.di), { IBU, ANAK } = P;
    assert.ok(!P.sepi(hal, BALAI)); assert.ok(P.sepi(ber, [...BALAI, IBU.rumah, ...ANAK.dekat])); assert.ok(!P.sepi(ber, [IBU.temu])); assert.ok(!P.sepi(sd, ANAK.dekat)); assert.ok(P.sepi(sd, [...BALAI, IBU.rumah, ...ANAK.jauh])); assert.ok(P.sepi(sam, [...BALAI, IBU.rumah, ...ANAK.dekat]));
    assert.ok(!P.anakJauh(2, true, 0) && P.anakJauh(2, true, 10) && !P.anakJauh(2, true, 20) && !P.anakJauh(1, true, 10) && !P.anakJauh(2, false, 10)); assert.ok(P.BOLA_JAUH[1] < P.HENTI[2].lama);
  });
  uji('cari sepi: berkeliling terus, lalu menetap di samping balai', () => {
    for (const tagih of [false, true]) { // tagih = pemain asal menekan tombol di tempat ramai
      const K = new P.Keliling(), urut = []; let t = 0, jalan = 0;
      while (!K.menetap) { assert.ok(t < 600, 'tidak pernah menetap'); t += 0.1; jalan = K.jalan ? jalan + 0.1 : 0; const lalu = K.jalan; K.langkah(0.1, jalan > 9, true); if (lalu && !K.jalan) { urut.push(K.h); if (tagih && K.h !== P.SAMPING) K.berangkat(); } }
      assert.deepEqual(urut, [1, 2, 3, 0, 1, 2, 3]); for (let i = 0; i < 9999; i++) assert.ok(!K.langkah(0.1, true, true)); K.berangkat(); assert.equal(K.h, P.SAMPING);
    }
    const K = new P.Keliling(); K.langkah(0.1, true, false); for (let i = 0; i < 9999; i++) K.langkah(0.1, true, false); assert.equal(K.h, 1, 'harus menunggu Farel yang tertinggal');
  });
  /** Dua hari sesudah kedua misinya, siang, dengan nama yang masih seimbang. */
  const nanti = (y, r, hari = 2) => { const s = M.sampaiKe('utangPakRt', 'lapor', { yanto: y, rt: r }); s.hour = 11; M.maju(s, 'utangPakRt'); s.timbangan = 0; s.kabar = []; delete s.tamat.markas; s.day += hari; s.hour = 12; s.hariIni = []; return s; };
  uji('kabar dari buku utang: arahnya benar, dan dua ribu dari Pak RT tidak pernah jadi kabar', () => {
    for (const [y, r] of semua) { const s = nanti(y, r); M.sikap(s, 'Warga 0'); assert.deepEqual(s.kabar.map((k) => [k.apa, k.arah]), [['utangYanto', y === 'malu' ? 'geng' : 'jujur'], ...(r === 'terima' ? [] : [['utangPakRt', r === 'bongkar' ? 'geng' : 'jujur']])], `${y} ${r}`); const n = s.kabar.length; M.sikap(s, 'Warga 1'); assert.equal(s.kabar.length, n); }
    const s = M.sampaiKe('utangYanto', 'rakKosong'); M.sikap(s, 'Warga 0'); assert.ok(!s.kabar.some((k) => k.apa.startsWith('utang')));
  });
  uji('kata warga tentang cara menagih: sekali per orang, lalu basi', () => {
    const kata = (y, r, sapa) => { const s = nanti(y, r), a = M.kataKabar(s, 'Bapak 1', sapa) ?? (s.day++, M.kataKabar(s, 'Bapak 1', sapa)); return [s, a]; };
    for (const [y, r, sapa, teks] of [['baik', 'terima', 'ibu', 'Mas Yanto sampai ngumpet di jemuran, ya? Kocak!'], ['malu', 'terima', 'bapak', 'Nagih itu nggak perlu teriak-teriak, Le.'], ['baik', 'tolak', 'ibu', 'Pak RT muji-muji kamu, lho. Katanya sopan.'], ['baik', 'bongkar', 'bapak', 'Kasihan Pak RT. Nggak usah begitu, Le.'], ['baik', 'terima', 'bapak', null], ['malu', 'terima', 'ibu', null]]) {
      const [s, a] = kata(y, r, sapa); assert.equal(a, teks, `${y} ${r} ${sapa}`); if (!teks) continue; if (sudahRekam) assert.ok(teks in berekaman, teks); const b = M.kataKabar(s, 'Bapak 1', sapa); assert.notEqual(b, teks); const m = structuredClone(s); m.day += 9; assert.equal(M.kataKabar(m, 'Bapak 2', sapa), null);
    }
  });
  uji('Pak RT mengingat perlakuan Farel, bukan nama umumnya', () => { for (const [r, c] of [['tolak', 'jujur'], ['bongkar', 'geng']]) for (const t of [-60, 0, 60]) { const s = nanti('baik', r); s.timbangan = t; assert.equal(M.sikapPakRt(s), c); } });
  uji('Buku Tulis malam hari 5 dan 6 menurut pilihannya', () => {
    const malam = semua.map(([y, r]) => { const s = nanti(y, r, 0), b = M.kalimatMalam(s); s.day = s.tamat.utangYanto; return [M.kalimatMalam(s), b]; }); assert.equal(new Set(malam.map(([a]) => a)).size, 2); assert.equal(new Set(malam.map(([, b]) => b)).size, 3); for (const [a, b] of malam) for (const q of [a, b]) assert.ok(q && !q.includes('\u2014'));
  });
  uji('tamu Natal: hanya selama suasananya, sekali sehari, dan tidak mengubah misi atau uang', () => {
    assert.ok(M.terimaTamu(true, 10) && !M.terimaTamu(false, 10) && !M.terimaTamu(true, 6) && !M.terimaTamu(true, 21)); assert.ok(!M.diSelokan(M.TAMU.x, M.TAMU.z));
    const s = M.sampaiKe('utangPakRt', 'cariSepi'), ada = {}, bicara = []; s.hour = 10; s.perut = 0.2; let lihat = false;
    const n = new M.TamuNatal({ s, farel: { pos: M.TAMU }, sapaan: { punya: () => false, mulai: (_, g) => { bicara.push(g); for (const q of g) q.saat?.(); } }, orang: (k) => ada[k], tamu: (k) => (ada[k] = {}), pamitkan: (k) => void delete ada[k], terlihat: () => lihat, toast() {} });
    assert.equal(n.label(), null); lihat = true; n.update(1, true); assert.deepEqual(Object.keys(ada), []); lihat = false; n.update(1, true); assert.deepEqual(Object.keys(ada), Object.keys(M.TUAN_RUMAH)); const [m, u, t] = [JSON.stringify(s.misi), s.money, s.timbangan];
    assert.ok(n.label()); n.ucapkan(); n.ucapkan(); assert.equal(s.perut, 0.5); assert.deepEqual([JSON.stringify(s.misi), s.money, s.timbangan], [m, u, t]); assert.ok(M.kenal(s, 'Maria')); if (sudahRekam) for (const g of bicara) for (const q of g) if (q.teks) assert.ok(q.teks in berekaman, q.teks); lihat = true; n.update(1, false); assert.ok(ada.Maria); lihat = false; n.update(1, false); assert.ok(!ada.Maria);
  });
  uji('setiap misi utama punya kabar pagi', () => { for (const [id, m] of Object.entries(M.MISI)) if (m.bab) { assert.ok(m.kabar?.dari, id); assert.equal(!!m.kabar.kata, !!m.kabar.saat, id); if (sudahRekam && m.kabar.kata && m.kabar.saat !== 'catatan') assert.ok(m.kabar.kata in berekaman, `belum direkam: ${m.kabar.kata}`); } });
  uji('tugas menunggu kabarnya, lalu tampil sesudah didengar, dilewatkan, atau kesiangan', () => {
    for (const [id, n] of [['temanPertama', 'rizky'], ['utangYanto', 'pagiGudang'], ['utangPakRt', 'namaKedua']]) {
      const s = M.sampaiKe(id, n); s.hariIni = []; s.hour = 6.5; assert.equal(M.kabarPagi(s), id); assert.equal(M.ringkas(s).di, null); const tugas = M.tugasKini(s, id).tugas; assert.notEqual(M.ringkas(s).tugas, tugas);
      const a = structuredClone(s); a.hariIni.push(M.tandaTahu(id)); assert.equal(M.ringkas(a).tugas, tugas); assert.equal(M.kabarPagi(a), id, 'kabarnya masih bisa didengar'); a.hariIni.push(M.tandaDengar(id)); assert.equal(M.kabarPagi(a), null); assert.ok(!M.perluDiingatkan(a)); const b = structuredClone(s); b.hour = 9; assert.equal(M.ringkas(b).tugas, M.tugasKini(b, id).tugas); assert.equal(M.perluDiingatkan(b), id === 'utangPakRt'); // hanya yang Mbahnya memang menunggu di warung
    } for (const [id, n] of [['turunBus', 'ojek'], ['pagiMbah', 'bangun'], ['markas', 'dipanggil']]) { const s = M.sampaiKe(id, n); s.hour = 6.5; assert.equal(M.kabarPagi(s), null, id); }
  });
}
// ---------- hari 7: Bu Tejo ----------
console.log('Bu Tejo (hari 7):');
{
  const ID = 'utangBuTejo', L = M.MISI[ID].langkah, putar = (s) => { assert.ok(M.simpan(1, kaleng(s))); const m = M.buka(1); assert.equal(m.jenis, 'isi'); assert.deepEqual(m.data.s, s, 'berubah setelah dimuat'); return structuredClone(m.data.s); };
  const BOBOT = { kelonggaran: 7, lunas: 0, tagih: -5 }, jalur = Object.keys(BOBOT).flatMap((tejo) => ['tolak', 'terima', 'bongkar'].flatMap((rt) => (rt === 'terima' || tejo === 'lunas' ? ['ngaku', 'diam'] : [undefined]).map((malam) => ({ tejo, rt, malam }))));
  /** Main hari 7 dari pagi sampai bukunya ditutup, dengan simpan dan muat di setiap langkah. */
  const main7 = ({ tejo, rt, malam }, uang, jemuran = 'sendiri') => {
    let s = M.sampaiKe(ID, 'bukuTerakhir', { rt }); assert.equal(s.day, 7); if (uang !== undefined) s.money = uang; const urut = [];
    for (let n = 0; ID in s.misi; n++) {
      assert.ok(n < 20, 'macet'); s = putar(s); const l = s.misi[ID], q = L[l]; urut.push(l); s.hour = Math.max(9, s.hour, q.jam ?? 0); assert.equal(M.letakTokoh(s, 'Rangga'), null, `Rangga kelihatan di ${l}`); assert.ok(M.tugasKini(s, ID).tugas);
      if (l === 'tungguMalam') { assert.deepEqual(M.segarkan(s), []); assert.ok(M.ringkas(s).tugas.includes('Main dulu')); s.hour = 18; }
      else if (l === 'bukuDitutup') { assert.equal(M.waktuMakan(s), 'malam'); const d = M.disembunyikan(s); assert.equal(M.malamBuTejo(s).opsi.length, d.suap || d.bohong ? 2 : 0); M.tutupBuku(s, malam); }
      else if (q.tiba) { const a = q.tiba.adegan; assert.ok((typeof a === 'function' ? a(s) : a) in M.LAKON); q.tiba.pilih ? M.putuskan(s, ID, tejo, q.tiba.pilih.opsi[tejo]) : M.maju(s, ID); } else M.usai(s, ID, jemuran);
      M.segarkan(s);
    } return { s, urut };
  };
  uji('semua jalur hari 7 tamat, dengan bobot dan uang yang tepat, lalu hari 8 bebas', () => {
    assert.equal(jalur.length, 14); for (const j of jalur) for (const jemuran of ['sendiri', 'dibantu']) {
      const a = M.sampaiKe(ID, 'bukuTerakhir', { rt: j.rt }), { s, urut } = main7(j, 5000, jemuran), nama = JSON.stringify(j); assert.deepEqual(urut, Object.keys(L)); assert.equal(s.timbangan - a.timbangan, BOBOT[j.tejo] + (j.malam === 'ngaku' ? 3 : 0), nama); assert.equal(s.money, j.rt === 'terima' && j.malam === 'ngaku' ? 3000 : 5000, nama);
      assert.equal(s.tamat[ID], 7); assert.equal(M.babKini(s), null); assert.equal(M.hasilBuTejo(s), j.tejo); assert.doesNotMatch(M.ringkas(s).tugas, /cerita|besok ada|menyusul/i); const malam = M.kalimatMalam(s); assert.ok(malam && !malam.includes('\u2014')); assert.ok(M.akhiriHari(s).maju); assert.equal(s.day, 8); assert.deepEqual(s.misi, {}); assert.equal(M.kabarPagi(s), null);
      s.hour = 10; assert.equal(M.ringkas(s).judul, 'Hari Bebas'); assert.equal(M.ringkas(s).tugas, 'Main sepuasnya.'); assert.ok(M.letakTokoh(s, 'Rangga') && M.letakTokoh(s, 'Mbah') && M.letakTokoh(s, 'Dafa'), 'keseharian belum kembali'); for (let n = 0; n < 5; n++) { M.akhiriHari(s); assert.deepEqual(s.misi, {}); assert.equal(s.day, 9 + n); } putar(s);
    }
  });
  uji('uang Pak RT yang sudah dibelanjakan: sisanya diserahkan, kurangnya dipotong dari uang jajan', () => {
    const j = { tejo: 'kelonggaran', rt: 'terima', malam: 'ngaku' }; for (const [uang, kurang] of [[2000, 0], [5000, 0], [700, 1300], [0, 2000]]) { const { s } = main7(j, uang); assert.equal(s.money, Math.max(0, uang - 2000)); let sisa = kurang; while (sisa) { const p = M.potongSaku(s, 500); assert.equal(p, Math.min(500, sisa)); sisa -= p; } assert.equal(M.potongSaku(s, 500), 0); putar(s); }
    const { s } = main7({ ...j, malam: 'diam' }, 0); assert.equal(M.potongSaku(s, 500), 0);
  });
  uji('Buku Tulis malam hari 7 menurut pilihannya', () => {
    const k = (j) => M.kalimatMalam(main7(j).s); assert.match(k({ tejo: 'kelonggaran', rt: 'tolak' }), /Cicil/); assert.match(k({ tejo: 'lunas', rt: 'tolak', malam: 'diam' }), /pulpennya/); assert.match(k({ tejo: 'lunas', rt: 'terima', malam: 'ngaku' }), /sampai makan malam/); assert.match(k({ tejo: 'tagih', rt: 'terima', malam: 'ngaku' }), /dilipat/);
  });
  uji('hujan penyelamatan jemuran: tahapnya urut dan naik perlahan', () => {
    const T = M.Tejo, tahap = [], detik = Array.from({ length: 1600 }, (_, i) => i / 10); for (const w of detik) { const c = T.tahapCuaca(w); if (tahap.at(-1) !== c) tahap.push(c); } assert.deepEqual(tahap, ['angin', 'gerimis', 'deras']);
    for (const f of [T.derasnya, T.anginnya]) for (let i = 1; i < detik.length; i++) { const b = f(detik[i]) - f(detik[i - 1]); assert.ok(b >= 0 && b < 0.02, `${detik[i]}: ${b}`); } assert.equal(T.derasnya(T.GERIMIS), 0); assert.ok(T.derasnya(T.DERAS) < 0.4); assert.equal(T.derasnya(T.DERAS + 9), 1);
    for (let g = 0; g < 3; g++) for (const w of [0, 20, 60, 200]) assert.ok(T.majuCuaca(w, g + 1) >= T.majuCuaca(w, g) && T.majuCuaca(w, g) >= w); assert.ok(T.majuCuaca(0, 1) < T.GERIMIS && T.majuCuaca(0, 3) < T.DERAS, 'embusan tidak langsung membuatnya hujan'); assert.ok(T.BANTU > T.DERAS + 9 && T.BANTU > T.EMBUSAN.paling * 3);
  });
  uji('urutan kain: empat embusan, tidak ada yang tertinggal di tali, dan semuanya terjangkau', () => {
    const T = M.Tejo, G = T.EMBUSAN, per = [0, 1, 2, 3].map((g) => T.KAIN.filter((k) => k.gel === g).length); assert.deepEqual(per, [4, 4, 4, 4]); assert.ok(per[0] > T.PENUH, 'sekali angkut tidak cukup, jadi pemain memilih'); assert.deepEqual(T.KAIN.filter((k) => k.kepala).map((k) => k.gel), [2]); assert.equal(T.KAIN.filter((k) => k.ayam).length, 1);
    assert.equal(T.embusanDatang(0, G.cepat - 1, 0, true), false); assert.equal(T.embusanDatang(0, G.cepat, 0, false), true); assert.equal(T.embusanDatang(0, G.cepat, 2, true), true); assert.equal(T.embusanDatang(1, G.cepat, 2, false), false); assert.equal(T.embusanDatang(1, G.paling, 3, false), true, 'yang diam saja pun tidak macet'); assert.equal(T.embusanDatang(G.akhir, 999, 0, true), false);
    for (const k of T.KAIN) for (const [u, v] of [k.ke, ...(k.lagi ?? [])]) { const p = T.dt(u, v), q = T.dt(1, 8); assert.ok(Math.hypot(p.x - q.x, p.z - q.z) < T.PERGI - 8, k.n); assert.ok(u > -4.5, `${k.n} jatuh di jalan`); }
  });
  uji('hasil jemuran: tidak bisa gagal, yang terlambat basah atau kotor', () => {
    const T = M.Tejo; let b = 0, p = 0, e = 0, k = 0; for (let w = 0; w < 130; w += 0.1) { const h = T.derasnya(w); b = T.basahi(b, 0.1, h, 'luar'); p = T.basahi(p, 0.1, h, 'peluk'); e = T.basahi(e, 0.1, h, 'ember'); k = T.kotori(k, 0.1, h); } assert.equal(e, 0); assert.ok(p < b && b <= 1 && k <= 1); assert.equal(T.mutuKain(b, 0), 'basah'); assert.equal(T.mutuKain(b, T.KOTOR_JATUH * 2 + k), 'kotor'); assert.equal(T.mutuKain(0, T.KOTOR_JATUH), 'bersih');
    assert.equal(T.kataJemuran(Array(8).fill('bersih')), 'Semua jemurannya selamat!'); assert.equal(T.kataJemuran(['basah', 'kotor', 'basah', ...Array(5).fill('bersih')]), '8 potong lengkap. 2 basah, 1 kotor.');
    for (const [bantu, adegan] of [[false, 'limaBelasRibu'], [true, 'limaBelasRibuDibantu']]) { const s = M.sampaiKe(ID, 'jemuran'); M.usai(s, ID, T.hasilJemuran(bantu)); assert.equal(s.misi[ID], 'limaBelasRibu'); assert.equal(L.limaBelasRibu.tiba.adegan(s), adegan); }
  });
  uji('nama dan rahasianya tidak bocor sebelum waktunya', () => {
    const s = M.sampaiKe(ID, 'bukuTerakhir'); s.hariIni = [M.tandaTahu(ID)]; for (const t of [M.MISI[ID].judul, M.ringkas(s).tugas, M.ringkas(s).judul]) assert.doesNotMatch(t, /Tejo/); for (const l of Object.values(L)) assert.doesNotMatch(l.tugas(s) + (l.sampai?.[1] ?? ''), /ibu(nya)? Rangga|Rangga/);
    assert.equal(M.bukuDibawa(s), false); for (const n of Object.keys(L).slice(1)) assert.ok(M.bukuDibawa(M.sampaiKe(ID, n)), n);
  });
  uji('lewat jamnya dilanjutkan besok, dan jemuran yang ditinggal digantung lagi', () => {
    for (const [n, l] of Object.entries(L)) { const s = M.sampaiKe(ID, n); if (!l.sampai) { assert.ok(l.tiba?.r === Infinity || l.selesai, n); continue; } s.hour = l.sampai[0]; assert.match(M.tugasKini(s, ID).tugas, /Lanjut besok/, n); assert.equal(M.kini(s, 'tiba') ?? M.kini(s, 'kegiatan'), null); assert.ok(!M.akhiriHari(s).maju); assert.equal(s.misi[ID], n === 'jemuran' ? 'rumahBuTejo' : n); assert.equal(s.day, 7); }
    const s = M.sampaiKe(ID, 'tungguMalam'); assert.ok(!M.akhiriHari(s).maju); assert.equal(s.misi[ID], 'tungguMalam'); s.hour = 18.2; M.segarkan(s); assert.equal(s.misi[ID], 'bukuDitutup'); s.hour = 20.5; assert.equal(M.waktuMakan(s), 'malam', 'makan malamnya ditunggu sampai jam 9');
  });
  uji('melewati lewat tombol J sama hasilnya dengan memainkannya', () => { for (const j of jalur) { const { s } = main7(j, undefined, undefined), k = M.sampaiKe(ID, 'bukuDitutup', j); assert.equal(k.pilih['utangBuTejo.limaBelasRibu'], j.tejo); M.tutupBuku(k, j.malam); delete s.pilih['utangBuTejo.jemuran']; assert.deepEqual([k.timbangan, k.money, k.tamat, k.pilih, k.misi], [s.timbangan, s.money, s.tamat, s.pilih, s.misi]); } });
  uji('simpanan yang sudah lewat hari 7 tetap mendapat ceritanya', () => { const s = M.sampaiKe('utangPakRt', 'lapor', { rt: 'tolak' }); M.maju(s, 'utangPakRt'); s.day = 11; s.hour = 12; assert.ok(M.simpan(1, kaleng(s))); const m = M.buka(1).data.s; M.segarkan(m); assert.equal(m.misi[ID], 'bukuTerakhir'); });
  uji('makan malam: tokoh, pilihan, dan rekamannya lengkap', () => {
    const kosong = () => ({ dari: [0, 0, 0], lihat: 'Mbah', lama: 1 }), b = { meja: { tambah: (m) => m }, k3: (...p) => p, suap: [], depan: kosong, berdua: kosong, mbah: kosong };
    for (const j of jalur) { const s = M.sampaiKe(ID, 'bukuDitutup', j), { inti, opsi } = M.malamBuTejo(s), l = inti(b), semua = [...l.babak, ...Object.values(l.cabang ?? {}).flat()]; assert.equal(l.babak.filter((q) => q.pilih).length, j.malam ? 1 : 0); assert.deepEqual(Object.keys(l.cabang ?? {}), opsi.map(([n]) => n)); for (const q of semua) { assert.ok(q.teks || q.lama || q.pilih); if (q.teks) assert.ok(q.teks in berekaman, q.teks); for (const i of q.isyarat ?? []) for (const o of [i.siapa].flat()) assert.ok(['Farel', 'Mbah'].includes(o)); } }
  });
  uji('jemuran: enam belas helai, semuanya jatuh di tempat yang bisa didatangi dan tidak terlalu jauh', () => {
    const { KAIN, EMBER, DEPAN_TEJO, dt, uv } = M.Tejo; assert.equal(KAIN.length, 16); for (const k of KAIN) for (const [u, v] of [k.ke, ...(k.lagi ?? [])]) { const q = dt(u, v), b = uv(q); assert.ok(Math.hypot(b.u - u, b.v - v) < 1e-6); assert.ok(!M.tertutup(q.x, q.z, 0.3) && !M.diSelokan(q.x, q.z), k.n); assert.ok(Math.hypot(u - EMBER.u, v - EMBER.v) < 17, k.n); } assert.ok(!M.tertutup(DEPAN_TEJO.x, DEPAN_TEJO.z, 0.3));
  });
  uji('jemuran yang dipungut jadi kabar baik, utangnya tidak', () => { const { s } = main7({ tejo: 'tagih', rt: 'terima', malam: 'diam' }); s.day += 3; s.hour = 12; M.sikap(s, 'Warga 0'); const k = s.kabar.filter((q) => q.apa === ID); assert.deepEqual(k.map((q) => q.arah), ['jujur']); });
}
uji('main bola: bentuk dan pembagian tim menurut jumlah anak', () => {
  const B = M.Bola; assert.deepEqual([0, 1, 2, 3, 6].map(B.bentukMain), [null, 'adu', 'rebutan', 'tim', 'tim']);
  for (let n = 2; n <= 6; n++) for (let k = 0; k < 40; k++) {
    const lain = ['zaki', 'b', 'c', 'd', 'e', 'f'].slice(0, n), t = B.bagiTim('davin', lain, (q) => q === 'zaki'), semua = [t.kita, ...t.mereka, t.timur, t.sandal, ...t.nonton].filter(Boolean); assert.deepEqual([...semua].sort(), [...lain, 'davin'].sort(), `${n} anak`);
    assert.equal(t.timur, n > 2 ? 'davin' : null); assert.equal(t.sandal, n > 3 ? 'zaki' : null);
  }
  assert.deepEqual([[2, 1], [0, 2], [1, 1]].map(([a, b]) => B.hasilSkor(a, b)), ['menang', 'kalah', 'seri']);
});
uji('main bola: hanya sesudah misi hari 1, sebelum bubar, dan selama lapangannya tidak dipakai misi', () => {
  const B = M.Bola, s = M.awalCerita(); s.hour = 10; assert.ok(!B.bolehMain(s, 3)); s.tamat.anakKota = 1; s.misi = {}; assert.ok(B.bolehMain(s, 1)); assert.ok(!B.bolehMain(s, 0)); for (const [hour, ya] of [[5, false], [6, true], [17.39, true], [17.41, false], [20, false]]) assert.equal(B.bolehMain({ ...s, hour }, 2), ya, `jam ${hour}`);
  const t = M.awalCerita(); t.hour = 15; t.misi = { anakKota: 'tanding' }; assert.ok(B.lapanganDipakai(t));
  assert.deepEqual([H.sesudahGiat('mainBola', 'menang', false, true), H.sesudahGiat('mainBola', 'kalah', false, true)], ['menang', 'mainBareng']);
  for (const [a, b] of [[1, 0.65], [0.2, 0.12], [0.05, 0.05]]) { s.tenaga = a; B.capekMain(s); assert.ok(Math.abs(s.tenaga - b) < 1e-9); }
});
uji('main bola: ajakan jarang, dan tidak lagi sesudah main', () => {
  const B = M.Bola, s = { hariIni: [] }; assert.ok(!B.bolehAjak(s, 20)); for (let i = 0; i < B.AJAK_SEHARI; i++) assert.ok(B.bolehAjak(s, 999)); assert.ok(!B.bolehAjak(s, 999)); assert.ok(!B.bolehAjak({ hariIni: ['mainBola'] }, 999));
});
uji('main bola: selalu ada anak yang jadwalnya ke lapangan', () => {
  for (const jam of [8.5, 10, 12, 14, 15.7, 16.5]) { const n = M.TETANGGA.filter((t) => t.sapa === 'anak' && jam >= t.keluar && jam < t.pulang && t.tujuan.some((q) => q.nama.endsWith('lapangan') && (!q.jam || (jam >= q.jam[0] && jam < q.jam[1])))).length; assert.ok(n >= (jam > 15.6 || jam < 10.4 ? 3 : 2), `jam ${jam}: ${n}`); }
  for (const t of M.TETANGGA) for (const q of t.tujuan) if (q.nama.endsWith('lapangan')) assert.ok(M.Bola.luarLapangan(q.di) < 0, t.nama);
});
// ---------- misi keping gambar ----------
uji('buku koleksi: dua pilihan memberi empat keping, dan hanya yang dikembalikan utuh dapat yang langka', () => {
  const K = M.Keping, h = [true, false].map((utuh) => { const s = M.newState(); K.terimaBuku(s, utuh); return Object.keys(s.tazos).sort(); }); assert.deepEqual(h, [['dafa', 'kucing', 'kunang', 'kuthuk'], ['dafa', 'emas', 'kucing', 'kuthuk']]);
});
uji('buku koleksi: belum ada sebelum misinya sampai di warung, lalu tetap ada', () => {
  const ada = (langkah) => M.Tazos.punyaBuku({ ...M.newState(), misi: { kepingHilang: langkah } }); assert.deepEqual(['panik', 'satu', 'selokan', 'ayam', 'keLapangan', 'keWarung', 'adu'].map(ada), [false, false, false, false, false, true, true]);
  assert.ok(M.Tazos.punyaBuku({ ...M.newState(), tamat: { kepingHilang: 2 } })); assert.ok(!M.Tazos.punyaBuku(M.newState()));
});
uji('keping emas: ditanyakan sekali mulai besoknya, dan mengaku mengembalikannya', () => {
  const K = M.Keping, awal = () => { const s = M.newState(); s.tamat.kepingHilang = 2; s.day = 3; s.pilih[K.DI_BUKU] = 'simpan'; K.terimaBuku(s, false); return s; };
  let s = awal(); s.day = 2; assert.ok(!K.perluTanyaEmas(s)); s.day = 3; assert.ok(K.perluTanyaEmas(s)); const t = s.timbangan; K.jawabEmas(s, 'mengaku'); assert.ok(!('emas' in s.tazos)); assert.equal(s.timbangan, t + 2); assert.ok(!K.perluTanyaEmas(s));
  s = awal(); K.jawabEmas(s, 'diam'); assert.equal(s.tazos.emas, 1); assert.equal(s.timbangan, t); assert.ok(!K.perluTanyaEmas(s)); s = awal(); s.pilih[K.DI_BUKU] = 'kembalikan'; assert.ok(!K.perluTanyaEmas(s));
});
uji('gaco besi: sekali, sesudah dua puluh gambar lengkap, dan tepukannya lebih sering membalik', () => {
  const K = M.Keping, s = M.newState(); s.tamat.kepingHilang = 2; for (const q of M.Tazos.TAZOS.slice(1)) s.tazos[q.id] = 1; assert.ok(!K.perluGaco(s)); s.tazos[M.Tazos.TAZOS[0].id] = 1; assert.ok(K.perluGaco(s)); K.beriGaco(s); assert.ok(K.punyaGaco(s) && !K.perluGaco(s));
  const balik = (gaco) => { const acak = undian(77); let n = 0; for (let i = 0; i < 4000; i++) n += new M.Tazos.AduTepuk({ farel: ['rizky', 'bebek'], lawan: ['mujair', 'yuyu'] }, 0, gaco).pukul(0.4, 0.6, acak).filter(Boolean).length; return n; }; const r = balik(M.Tazos.BERAT_GACO) / balik(1); assert.ok(r > 1.1 && r < 1.4, 'perbandingannya ' + r.toFixed(2));
});
uji('simpanan lama: yang sudah lewat hari 2 punya bukunya, yang masih di hari 2 mendapat misinya', () => {
  const buka = (x) => { const s = M.newState(); delete s.misi.kepingHilang; Object.assign(s, x); M.simpan(1, kaleng(s)); const b = M.buka(1); M.hapus(1); assert.equal(b.jenis, 'isi'); return b.data.s; };
  let s = buka({ day: 9, misi: {}, tamat: { turunBus: 1, anakKota: 1, pagiMbah: 2, temanPertama: 3, markas: 4 } }); assert.equal(s.tamat.kepingHilang, 2); assert.ok(M.Tazos.punyaBuku(s)); assert.ok(!('kepingHilang' in s.misi));
  s = buka({ day: 3, misi: { temanPertama: 'rizky' }, tamat: { turunBus: 1, anakKota: 1, pagiMbah: 2 } }); assert.ok('kepingHilang' in s.tamat && s.misi.temanPertama === 'rizky');
  s = buka({ day: 2, hour: 11, misi: {}, tamat: { turunBus: 1, anakKota: 1, pagiMbah: 2 } }); assert.ok('kepingHilang' in s.misi && !('kepingHilang' in s.tamat));
});
// ---------- tazos ----------
const Z = M.Tazos;
uji('tazos: dua puluh gambar yang berbeda, dan kalimatnya pendek', () => { assert.equal(Z.TAZOS.length, 20); for (const k of ['id', 'nama', 'kata']) assert.equal(new Set(Z.TAZOS.map((q) => q[k])).size, 20, k); for (const q of [...Z.TAZOS, Z.EMAS]) assert.ok(q.kata.length < 50 && !q.kata.includes('\u2014'), q.id); });
uji('chiki: koleksi lengkap tanpa membeli berlebihan, dan menukar mempercepatnya', () => {
  const beli = [], bertukar = []; for (let b = 1; b <= 1500; b++) for (const [tukar, ke] of [[false, beli], [true, bertukar]]) {
    const acak = undian(b * 7919), s = { ...M.newState(), chiki: 0 }; let n = 0, sial = 0; while (Z.jenisTazos(s) < 20) {
      if (!s.chiki) { n++; s.chiki = 1; if (tukar && n % 3 === 0) { s.day++; s.hariIni = []; for (const t of Z.TEMAN_TAZOS) { const d = Z.dobel(s)[0], q = Z.bawaan(s, t).find((o) => !Z.punyaTazos(s, o.id)); if (d && q) assert.ok(Z.tukar(s, t, d[0].id, q.id)); } } }
      if (Z.jenisTazos(s) === 20) break; const h = Z.bukaChiki(s, acak); if (h.jenis === 'tazos') { sial = h.baru ? 0 : sial + 1; assert.ok(sial <= Z.SIAL); } assert.ok(n < 80);
    } ke.push(n);
  }
  const rata = (a) => a.reduce((x, y) => x + y, 0) / a.length; assert.ok(rata(beli) < 36, `rata-rata ${rata(beli)}`); assert.ok(Math.max(...beli) <= 55, `paling banyak ${Math.max(...beli)}`); assert.ok(rata(bertukar) < rata(beli) - 8, `dengan tukar ${rata(bertukar)}`);
});
uji('chiki: isinya beragam, yang pertama selalu tazos, dan tas penuh tidak menghilangkan hadiah', () => {
  const acak = undian(4242), s = { ...M.newState(), chiki: 1 }; assert.equal(Z.bukaChiki(s, () => 0.05).jenis, 'tazos'); assert.equal(Z.bukaChiki(s, acak), null); const hitung = {}; for (let i = 0; i < 20000; i++) { s.chiki = 1; s.kelereng = 0; const h = Z.bukaChiki(s, acak); hitung[h.jenis] = (hitung[h.jenis] ?? 0) + 1; assert.equal(s.chiki, h.jenis === 'lagi' ? 1 : 0); assert.equal(s.kelereng, h.jenis === 'kelereng' ? Z.ISI_KELERENG : 0); }
  assert.ok(hitung.tazos > 17000 && hitung.kelereng > 1000 && hitung.lagi > 700 && hitung.emas === 1, JSON.stringify(hitung)); s.chiki = 1; s.kelereng = 20; s.jagung = 50; assert.equal(Z.bukaChiki(s, () => 0.1).jenis, 'tazos');
});
uji('tukar tazos: hanya yang dobel, sekali sehari untuk tiap teman, dan selalu ada yang baru', () => {
  const s = { ...M.newState(), tazos: { mbah: 1, rizky: 3 } }; assert.ok(!Z.tukar(s, 'Rizky', 'mbah', Z.bawaan(s, 'Rizky')[0].id)); for (let hari = 1; hari < 40; hari++) for (const t of Z.TEMAN_TAZOS) { const b = Z.bawaan({ ...s, day: hari }, t); assert.equal(new Set(b.map((q) => q.id)).size, 3); assert.ok(b.some((q) => !s.tazos[q.id])); assert.deepEqual(b, Z.bawaan({ ...s, day: hari }, t)); }
  const q = Z.bawaan(s, 'Dafa').find((o) => !s.tazos[o.id]); assert.ok(Z.tukar(s, 'Dafa', 'rizky', q.id)); assert.deepEqual([s.tazos.rizky, s.tazos[q.id]], [2, 1]); assert.ok(!Z.tukar(s, 'Dafa', 'rizky', Z.bawaan(s, 'Dafa')[0].id)); assert.ok(!Z.sudahTukar(s, 'Nabila'));
});
uji('adu tazos: adil, taruhannya tidak hilang atau berlipat, dan yang asal pukul lebih sering kalah', () => {
  const main = (t, gaya, b) => { const a = undian(b), h = [0, 0, 0]; for (let i = 0; i < 3000; i++) { const m = new Z.AduTepuk({ farel: ['a', 'b'], lawan: ['c', 'd'] }, a() < 0.6 ? 0 : 1); while (!m.selesai) { const q = m.giliran ? Z.tepukanLawan(t, a) : gaya(a); m.pukul(q.meleset, q.tenaga, a); } assert.equal(m.dapat[0].length + m.dapat[1].length + m.tumpuk.length, 4); const u = m.pulang.length - 2; h[u > 0 ? 0 : u < 0 ? 2 : 1] += 1 / 3000; } return h; };
  for (const t of Z.TEMAN_TAZOS) { const jago = main(t, (a) => ({ meleset: a() * 0.3, tenaga: Z.PAS + (a() - 0.5) * 0.12 }), 7), biasa = main(t, (a) => ({ meleset: a() * 0.7, tenaga: Z.PAS + (a() - 0.55) * 0.4 }), 11), asal = main(t, (a) => ({ meleset: a(), tenaga: a() }), 13); assert.ok(jago[0] > jago[2] * 1.5 && jago[2] > 0.08, `${t} jago ${jago}`); assert.ok(biasa[0] > 0.2 && biasa[2] < 0.5, `${t} biasa ${biasa}`); assert.ok(asal[2] > asal[0] * 2, `${t} asal ${asal}`); }
  const s = { ...M.newState(), tazos: { mbah: 3, kucing: 1 } }, q = Z.pasangAdu(s, 'Rizky', undian(5)); assert.deepEqual([q.farel, s.tazos.mbah, q.lawan.length], [['mbah', 'mbah'], 1, 2]); assert.ok(!Z.bisaAdu(s, 'Rizky')); Z.terima(s, ...q.farel); assert.deepEqual(s.tazos, { mbah: 3, kucing: 1 });
});
uji('tazos dan chiki tersimpan, simpanan lama tetap terbuka, dan isian rusak dibuang', () => {
  const s = { ...main('kembalikan', 'ambil').s, chiki: 5, tazos: { mbah: 2, emas: 1 }, tazosSial: 1 }; assert.ok(M.simpan(1, kaleng(s))); const d = M.buka(1).data.s; assert.deepEqual([d.chiki, d.tazos, d.tazosSial], [5, { mbah: 2, emas: 1 }, 1]); assert.equal(M.terpakai({ ...M.newState(), chiki: 5 }), 2);
  assert.ok(M.simpan(1, kaleng({ ...s, tazos: { ngawur: 3, kucing: -2, bebek: 'x', cicak: 1 } }))); assert.deepEqual(M.buka(1).data.s.tazos, { cicak: 1 }); const { chiki, tazos, tazosSial, ...lama } = s; assert.ok(M.simpan(1, kaleng(lama))); const e = M.buka(1).data.s; assert.deepEqual([e.chiki, e.tazos, e.tazosSial], [0, {}, 0]);
});
// ---------- layang-layang ----------
const Y = M.Layang, HIAS = { a: 0, b: 1, motif: 1, gambar: 0 };
uji('bambu: ditebang sekali sehari, tumbuh lagi, dan hanya sesudah kenal', () => {
  assert.ok(Y.halanganTebang({ ...M.newState(), hour: 10 })); const s = { ...sesudah('temanPertama'), hour: 10 }; assert.equal(Y.halanganTebang(s), null); for (const hour of [6, 17, 21]) assert.ok(Y.halanganTebang({ ...s, hour })); assert.equal(Y.tebang(s, 1), 'p'); assert.equal(s.bambu, 'p'); assert.equal(Y.umurBatang(s, 1), null); assert.equal(Y.tebang(s, 0), null);
  const umur = []; for (let i = 0; i < 12; i++) { umur.push(Y.umurBatang(s, 1) ?? '-'); s.day++; } assert.equal(umur.join(''), '---mmppppttt'); s.hariIni = []; assert.equal(Y.tebang(s, 0), 'm'); s.hariIni = []; assert.ok(Y.halanganTebang(s)); assert.deepEqual(new Set(Y.BATANG_AWAL), new Set(['m', 'p', 't']));
});
uji('layangan: yang dibeli sedang-sedang saja, buatan sendiri bisa jauh lebih bagus atau lebih buruk', () => {
  const beli = Y.mutu(Y.layanganWarung(0)), bikin = (u, e, t, k) => Y.buatLayangan(u, [e, -e, e, -e, e, -e], [t, t], [k, k, k, k], HIAS), jago = bikin('p', 0.03, Y.TARIK_PAS, 0.05), asal = bikin('t', 0.7, 1.1, 0.9); assert.ok(beli > 0.55 && beli < 0.72, String(beli)); assert.ok(Y.mutu(jago) > beli + 0.2 && Y.mutu(asal) < beli - 0.3); assert.equal(Y.sebutan(jago), 'Jempolan'); assert.equal(Y.sebutan(asal), 'Oleng');
  assert.ok(bikin('m', 0, Y.TARIK_PAS, 0).kuat < 0.6 && bikin('t', 0, Y.TARIK_PAS, 0).berat > 0.65 && bikin('p', 0, Y.TARIK_PAS, 0).berat < 0.3); assert.ok(Y.buatLayangan('p', [0.8, 0, 0.8, 0, 0.8, 0], [0.8, 0.8], [0], HIAS).miring < -0.4 && Y.buatLayangan('p', [0, 0.8, 0, 0.8, 0, 0.8], [0.8, 0.8], [0], HIAS).miring > 0.4);
  const a = undian(77); for (let i = 0; i < 3000; i++) { const l = Y.buatLayangan('mpt'[i % 3], Array.from({ length: 6 }, () => a() * 2 - 1), [a() * 1.1, a() * 1.1], Array.from({ length: 4 }, a), HIAS); for (const k of ['berat', 'kuat', 'rapi']) assert.ok(l[k] >= 0 && l[k] <= 1); assert.ok(Math.abs(l.miring) <= 1); }
});
uji('membuat layangan: bahannya terpakai sekali, dan yang kurang disebut', () => {
  const s = { ...sesudah('temanPertama'), bambu: 'pm', kertas: 1, lem: 0 }, l = Y.layanganWarung(0); assert.ok(Y.kurangBahan(s).includes('lem')); assert.ok(!Y.jadikan(s, l)); s.lem = 1; assert.equal(Y.kurangBahan(s), null); assert.ok(Y.jadikan(s, l)); assert.deepEqual([s.bambu, s.kertas, s.lem, s.layangan.length], ['m', 0, 0, 1]); assert.ok(Y.kurangBahan(s).includes('kertas sama lem'));
});
uji('warung: perlengkapan layangan masuk tas, paling banyak tiga layangan, dan tidak pernah dipesan pembeli', () => {
  const s = { ...sesudah('temanPertama'), money: 5000, hour: 8 }; assert.ok(T.bayar(s, { kertas: 2, gelasan: 1, lem: 1, layangan: 1 })); assert.deepEqual([s.kertas, s.gelasan, s.lem, s.layangan.length, s.money], [2, 1, 1, 1, 3900]); assert.equal(M.terpakai(s), 1); assert.equal(T.halangan(s, { layangan: 1 }, 'layangan', false), 'Habis. Besok Mbah belanja lagi'); s.layangan.push(Y.layanganWarung(1)); assert.equal(T.halangan(s, { layangan: 1 }, 'layangan', false), 'Layanganmu sudah tiga');
  const n = s.layangan.length; T.halangan(s, {}, 'layangan', false); assert.equal(s.layangan.length, n); for (const k of ['kertas', 'gelasan', 'lem', 'layangan', 'chiki']) { assert.ok(!T.DILAYANI.includes(k)); assert.ok(T.PELANGGAN.every((p) => ![...p.biasa, ...p.kadang].includes(k))); }
});
uji('layangan dan bahannya tersimpan, simpanan lama tetap terbuka, dan isian rusak dibuang', () => {
  const l = Y.layanganWarung(0), s = { ...main('kembalikan', 'ambil').s, kertas: 2, gelasan: 1, lem: 3, bambu: 'pt', bambuTebang: { 1: 2 }, layangan: [l], layangTahu: true }; assert.ok(M.simpan(1, kaleng(s))); const d = M.buka(1).data.s; for (const k of ['kertas', 'gelasan', 'lem', 'bambu', 'bambuTebang', 'layangan', 'layangTahu']) assert.deepEqual(d[k], s[k], k);
  assert.ok(M.simpan(1, kaleng({ ...s, bambu: 'pxqz', bambuTebang: { 1: 'x', 99: 2, 3: 4 }, layangan: [null, { a: 1 }, { ...l, berat: 9, a: 99 }, 3] }))); const e = M.buka(1).data.s; assert.deepEqual([e.bambu, e.bambuTebang, e.layangan], ['p', { 3: 4 }, [{ ...l, berat: 1, a: 0 }]]);
  const { kertas, gelasan, lem, bambu, bambuTebang, layangan, layangTahu, ...lama } = s; assert.ok(M.simpan(1, kaleng(lama))); const f = M.buka(1).data.s; assert.deepEqual([f.kertas, f.gelasan, f.lem, f.bambu, f.bambuTebang, f.layangan, f.layangTahu], [0, 0, 0, '', {}, [], false]);
});
uji('angin: pagi diam, siang sampai sore selalu ada, dan malam berhenti', () => { for (let d = 1; d <= 60; d++) { assert.ok(Y.angin(d, 7) < Y.CUKUP && Y.angin(d, 19) < Y.CUKUP); for (let j = 11; j <= 16; j++) assert.ok(Y.angin(d, j) >= Y.CUKUP && Y.angin(d, j) <= 1, `${d} ${j}`); } });
uji('menerbangkan: tarikan, uluran, dan belokan terasa, dan mutu layangan kelihatan', () => {
  const jago = Y.buatLayangan('p', [0, 0, 0, 0, 0, 0], [0.78, 0.78], [0.05], HIAS), oleng = Y.buatLayangan('t', [0.7, -0.6, 0.5, -0.7, 0.6, -0.5], [0.3, 1.1], [0.8], HIAS), main = (l, w, k, lama = 20) => { const q = new Y.Terbang(l, w, 3); for (let t = 0; t < lama && q.keadaan === 'terbang'; t += 1 / 60) q.update(1 / 60, k(q)); return q; };
  const diam = main(jago, 0.6, () => ({ tarik: 0, belok: 0 }), 4), ulur = main(jago, 0.6, () => ({ tarik: -1, belok: 0 }), 4), kanan = main(jago, 0.6, () => ({ tarik: 0, belok: 1 }), 4), kiri = main(jago, 0.6, () => ({ tarik: 0, belok: -1 }), 4); assert.ok(ulur.panjang > diam.panjang + 8 && ulur.tegang < diam.tegang); assert.ok(kanan.sisi > 0.4 && kiri.sisi < -0.4); const tinggi = (w) => { let n = 0; main(jago, w, (q) => ((n += q.naik), { tarik: 0, belok: 0 })); return n / 1200; }; assert.ok(tinggi(0.9) > tinggi(0.36) + 0.2);
  { const q = new Y.Terbang(jago, 0.6, 3); q.panjang = 30; q.update(1 / 60, { tarik: 0, belok: 0 }); for (let t = 0; t < 1.5; t += 1 / 60) q.update(1 / 60, { tarik: 1, belok: 0 }); assert.ok(q.panjang < 28 && q.tegang > diam.tegang + 0.2); }
  assert.ok(Math.abs(main(oleng, 0.6, () => ({ tarik: 0, belok: 0 })).sisi) > 0.3 && Math.abs(main(jago, 0.6, () => ({ tarik: 0, belok: 0 })).sisi) < 0.1); { const q = new Y.Terbang(oleng, 0.85, 3); q.panjang = 40; for (let t = 0; t < 12 && q.keadaan === 'terbang'; t += 1 / 60) q.update(1 / 60, { tarik: 1, belok: 0 }); assert.equal(q.keadaan, 'putus'); } for (let i = 0; i < 20; i++) { const q = new Y.Terbang(jago, 0.4 + i * 0.025, i * 2.7); for (let t = 0; t < 60; t += 1 / 60) q.update(1 / 60, { tarik: q.tegang > 0.85 ? -1 : q.naik < 0.5 ? 1 : -0.3, belok: -q.sisi * 2 }); assert.equal(q.keadaan, 'terbang'); }
});
uji('mengadu layangan: adil, yang paham lebih sering menang, dan layangan bagus membantu', () => {
  const jago = Y.buatLayangan('p', [0, 0, 0, 0, 0, 0], [0.78, 0.78], [0.05], HIAS), warung = Y.layanganWarung(0), J = (v) => Math.max(-1, Math.min(1, v));
  const pandai = (m) => { const q = m.aku, d = m.dia, dekat = Y.jarakBenang(q, d) < Y.GESEK * 1.2; return { tarik: q.tegang > Y.batasTegang(q.l) - 0.05 ? -1 : q.naik < 0.4 ? 1 : dekat ? (q.panjang < 55 ? -1 : 1) : q.panjang > 28 ? 0.6 : -0.4, belok: J((d.sisi - q.sisi) * 3 - q.vSisi * 1.2) }; };
  const biasa = (m, a, k) => { if (a() < 0.03 || !k) { const q = m.aku, d = m.dia, dekat = Y.jarakBenang(q, d) < Y.GESEK * 1.2, u = a(); return { tarik: q.tegang > Y.batasTegang(q.l) ? -1 : q.naik < 0.35 ? 1 : dekat ? (u < 0.65 ? -1 : u < 0.82 ? 1 : 0) : q.panjang > 30 ? 0.5 : -0.5, belok: Math.abs(d.sisi - q.sisi) < 0.08 ? 0 : Math.sign(d.sisi - q.sisi) }; } return k; }, asal = (m, a, k) => (a() < 0.02 || !k ? { tarik: Math.floor(a() * 3) - 1, belok: Math.floor(a() * 3) - 1 } : k);
  const persen = (siapa, l, gaya) => { let menang = 0; const n = 160; for (let i = 0; i < n; i++) { const a = undian(i * 7919 + 13), w = 0.36 + a() * 0.5, m = new Y.AduLayang(new Y.Terbang(l, w, a() * 50), new Y.Terbang(Y.LAWAN[siapa].l, w, a() * 50)), o = new Y.LawanLayang(Y.LAWAN[siapa].lihai, a); m.dia.panjang = 20; m.dia.naik = 0.7; m.dia.sisi = 0.35; let k = null; while (!m.selesai && m.lama < 90) { k = gaya(m, a, k); m.aku.update(1 / 40, k); m.dia.update(1 / 40, o.kendali(1 / 40, m.dia, m.aku)); m.update(1 / 40); } menang += m.selesai === 'menang'; } return menang / n; };
  for (const k of Object.keys(Y.LAWAN)) { const a = persen(k, jago, pandai), b = persen(k, warung, pandai), c = persen(k, warung, biasa), e = persen(k, warung, asal); if (process.env.RINCI) console.log(k, a, b, c, e); assert.ok(a > 0.85 && a < 1, `${k} jago ${a}`); assert.ok(b > 0.5 && b <= a, `${k} warung ${b}`); assert.ok(c > 0.2 && c < 0.7, `${k} biasa ${c}`); assert.ok(e < 0.2, `${k} asal ${e}`); }
});
uji('layangan putus: jatuh di tempat yang bisa didatangi, tidak selalu sama, dan tidak berlipat', () => {
  const a = undian(9), bisa = (q) => q.x > 0 && q.z > -10, titik = Array.from({ length: 200 }, () => Y.tempatJatuh({ x: 2, z: 0 }, -1.57, bisa, a)); assert.ok(titik.every(bisa)); assert.ok(new Set(titik.map((q) => Math.round(q.x))).size > 8); assert.deepEqual(Y.tempatJatuh({ x: 1, z: 2 }, 0, () => false, a), { x: 1, z: 2 });
  const l = Y.layanganWarung(0), s = { ...M.newState(), gelasan: 1, layangan: [l] }; Y.lepas(s, l); assert.deepEqual([s.gelasan, s.layangan.length], [0, 0]); assert.ok(Y.pungut(s, l) && Y.pungut(s, Y.layanganWarung(1)) && Y.pungut(s, Y.layanganWarung(2))); assert.ok(!Y.pungut(s, l)); assert.equal(s.layangan.length, 3); Y.catatAdu(s, 'Rizky'); assert.ok(Y.sudahAdu(s, 'Rizky') && !Y.sudahAdu(s, 'Dafa'));
});
// ---------- hari 5: Mas Yanto kabur ----------
uji('jalur kabur Mas Yanto bersambung, di luar selokan dan bangunan, dan berakhir di depan pos ronda', () => {
  const { JALUR_KABUR: j, MOGOK, D_BELAJAR, PINTAS, LARI } = M.Kejar, aman = (q, r, apa) => { assert.ok(!M.diSelokan(q.x, q.z), `${apa}: selokan di ${q.x.toFixed(1)}, ${q.z.toFixed(1)}`); assert.ok(!M.tertutup(q.x, q.z, r), `${apa}: bangunan di ${q.x.toFixed(1)}, ${q.z.toFixed(1)}`); };
  for (let i = 0; i < j.p.length; i++) { const q = j.p[i]; for (const m of [-0.6, 0, 0.6]) aman({ x: q.x + Math.sin(q.yaw) * m, z: q.z + Math.cos(q.yaw) * m }, 0.1, 'motor'); if (i) assert.ok(Math.hypot(q.x - j.p[i - 1].x, q.z - j.p[i - 1].z) < 0.6, 'jalurnya terputus'); }
  const akhir = j.di(j.panjang); assert.ok(Math.hypot(akhir.x - MOGOK.x, akhir.z - MOGOK.z) < 1); assert.ok(D_BELAJAR > 20, 'harus datang dari ujung gang dulu'); assert.ok(PINTAS[0] < PINTAS[1] * 0.6, 'gang tembus harus lebih dekat');
  for (const [n, t] of Object.entries(M.SEMBUNYI)) { const p = LARI[n].p; p.forEach((q, i) => { aman(q, 0.15, `lari ke ${n}`); if (i) assert.ok(Math.hypot(q.x - p[i - 1].x, q.z - p[i - 1].z) < 0.6); }); const l = p.at(-1); assert.ok(Math.hypot(l.x - t.di.x, l.z - t.di.z) < 1.2, `larinya harus berakhir di ${n}`); }
});
uji('motor yang dikejar: bisa dipepet dengan mengebut, tidak bisa disalip begitu saja, dan selalu sampai', () => {
  const { JALUR_KABUR: j, D_BELAJAR, ZONA, DEKAT_TAGIH, BATAS_LOLOS, SISA_BATUK, babakUlang, lajuKabur } = M.Kejar, lurus = { tajam: 0, sisa: 90, selisih: 12 };
  for (let m = 0; m < 60; m++) assert.ok(lajuKabur({ ...lurus, selisih: m + 1 }) <= lajuKabur({ ...lurus, selisih: m }), 'makin jauh harus makin pelan'); assert.ok(lajuKabur({ ...lurus, selisih: 2 }) < 9, 'yang mengebut harus bisa memepet'); assert.ok(lajuKabur({ ...lurus, selisih: 40 }) < 6.7, 'yang mengayuh biasa harus bisa menyusul sedikit'); assert.ok(lajuKabur({ ...lurus, tajam: 0.4 }) < 5);
  assert.ok(D_BELAJAR < ZONA[0] && ZONA[0] < ZONA[1] - 60 && ZONA[1] < ZONA[2] - 60 && ZONA[2] < j.panjang - SISA_BATUK); assert.deepEqual([ZONA[0], ZONA[1] + 5, ZONA[2] - 1].map(babakUlang), [ZONA[0], ZONA[1], ZONA[1]]);
  /** Mengejar dengan laju `biasa`, mengebut `ngebut` detik dari tiap 12 detik. */
  const kejar = (biasa, ngebut) => { let d = ZONA[0], f = d - 10, t = 0, v = 3, n = 0, gas = 0, jauh = 0; while (d < j.panjang - 0.3 && t < 400) { const l = d - f, batuk = j.panjang - d < SISA_BATUK; if (n < 3 && d >= ZONA[n] && l < DEKAT_TAGIH && !gas) { n++; gas = 3.4; } const ke = lajuKabur({ gas: gas > 0, batuk, tajam: j.tajam(d, 3 + v * 0.6), sisa: j.panjang - d, selisih: l }); v += Math.max(-6 * 0.05, Math.min(3.4 * 0.05, ke - v)); d += v * 0.05; f = Math.min(d - 1.2, f + (t % 12 < ngebut ? 9 : biasa) * 0.05); gas = Math.max(0, gas - 0.05); jauh = Math.max(jauh, l); t += 0.05; } return { n, t, jauh }; };
  const cepat = kejar(6.7, 8), santai = kejar(6.7, 0), diam = kejar(0, 0), sekali = kejar(6.7, 4), kaki = kejar(6.2, 0); if (process.env.RINCI) console.log({ cepat, sekali, santai, diam, kaki });
  assert.equal(cepat.n, 3, 'yang mengebut harus bisa menagih tiga kali'); assert.ok(santai.n < 3 && santai.jauh < BATAS_LOLOS, 'yang mengayuh biasa tidak boleh kehilangan'); assert.ok(diam.jauh > BATAS_LOLOS, 'yang diam harus kehilangan'); assert.ok(diam.t < 400, 'motornya tidak sampai');
});
uji('rintangan kejaran tidak di selokan, tidak menembus bangunan, dan tidak menghalangi motornya', () => {
  for (const q of [...M.Kejar.RINTANGAN, ...M.Kejar.AYAM_LEWAT.flatMap((a) => [a.dari, a.ke])]) { assert.ok(!M.diSelokan(q.x, q.z)); assert.ok(!M.tertutup(q.x, q.z, 0.15)); } for (const q of M.Kejar.RINTANGAN) assert.ok(M.Kejar.JALUR_KABUR.dekat(q).jarak > 0.95, `${q.apa} di jalur motornya`);
});
uji('Mas Yanto mengambil motornya di pos ronda dan memundurkannya persis ke tempat mangkal', () => {
  const p = M.MISI.utangYanto.langkah.pangkalan.pandu, [a, b, c] = p.singgah, di = (q) => ({ x: q.di.x - Math.cos(q.yaw) * 0.6, z: q.di.z + Math.sin(q.yaw) * 0.6 }), jauh = (q, r) => Math.hypot(q.x - r.x, q.z - r.z); assert.ok(jauh(di(a), M.Kejar.MOGOK) < 0.01); assert.ok(jauh(di(c), M.LETAK.mangkal) < 0.01); assert.ok(c.mundur && Math.abs(b.yaw - c.yaw) < 0.01); for (const q of [a, b, c]) { assert.ok(!M.tertutup(q.di.x, q.di.z, 0.2)); assert.ok(!M.tertutup(di(q).x, di(q).z, 0.2)); }
});
uji('tempat mengintip di jemuran bisa didatangi, berjauhan, dan bersinnya makin keras', () => {
  const { INTIP, intipan, bersin, JAUH_INTIP, SPREI } = M.Kejar, n = Object.keys(INTIP); for (const k of n) { const q = INTIP[k]; assert.ok(M.tepiJalan(q.x, q.z) > 0.8, `${k} di jalan`); assert.ok(!M.diSelokan(q.x, q.z), k); assert.equal(intipan(q, new Set()), k); assert.equal(intipan(q, new Set([k])), null); }
  for (const a of n) for (const b of n) if (a < b) assert.ok(Math.hypot(INTIP[a].x - INTIP[b].x, INTIP[a].z - INTIP[b].z) > JAUH_INTIP * 1.8, `${a} dan ${b} terlalu dekat`);
  assert.ok(bersin(41).keras > bersin(10).keras && bersin(41).jeda < bersin(10).jeda); const Y = M.SEMBUNYI.sprei.di; assert.ok(Math.hypot(Y.x - SPREI.x, Y.z - SPREI.z) < 1, 'ia harus tepat di balik spreinya');
  for (const [k, t] of Object.entries(M.SEMBUNYI)) { assert.ok(!M.tertutup(t.di.x, t.di.z, 0.2), k); assert.ok(!M.tertutup(t.keluar.x, t.keluar.z, 0.3), `${k}: keluar`); assert.ok(Math.hypot(INTIP[k].x - t.di.x, INTIP[k].z - t.di.z) < JAUH_INTIP, `${k}: mengintipnya terlalu jauh`); }
});
uji('tempat sembunyi Mas Yanto berganti-ganti, tersimpan, dan adegannya mengikuti tempatnya', () => {
  const ada = new Set(); for (let i = 0; i < 40; i++) { const s = M.sampaiKe('utangYanto', 'lagiTidur'); ada.add(M.tempatSembunyi(s)); const q = M.letakTokoh({ ...s, misi: { ...s.misi, utangYanto: 'jemuran' } }, 'Mas Yanto'), t = M.SEMBUNYI[M.tempatSembunyi(s)]; assert.deepEqual([q.x, q.z], [t.di.x, t.di.z]); assert.deepEqual([M.MISI.utangYanto.langkah.pangkalan.pandu.dari.x, M.MISI.utangYanto.langkah.pangkalan.pandu.dari.z], [t.keluar.x, t.keluar.z]); } assert.equal(ada.size, Object.keys(M.SEMBUNYI).length);
  for (const n of Object.keys(M.SEMBUNYI)) { const s = { ...M.newState(), pilih: { 'utangYanto.sembunyi': n } }; M.aturSembunyi(s); assert.ok(M.MISI.utangYanto.langkah.ketahuan.tiba.adegan(s) in M.LAKON); assert.ok(M.LAKON.cumaKucing.babak.every((b) => b.kamera)); } M.aturSembunyi(M.newState());
});
uji('di adegan Mas Yanto tidak ada yang berdiri di titik yang sama, dari mana pun Farel mendekat', () => {
  const jauh = (a, b) => Math.hypot(a.x - b.x, a.z - b.z); { const O = M.Kejar.MOGOK; for (let a = 0; a < 6.28; a += 0.5) { M.Kejar.kejaran.farel = { x: O.x + Math.sin(a) * 3, z: O.z + Math.cos(a) * 3 }; M.Kejar.kejaran.sepeda = { x: O.x + Math.sin(a) * 3.6, z: O.z + Math.cos(a) * 3.6, yaw: O.yaw }; const l = { ...M.LAKON.lagiTidur }; assert.ok(l.babak.every((b) => b.kamera)); for (const q of l.babak.flatMap((b) => b.isyarat ?? [])) if (q.siapa === 'Farel' && q.ke) assert.ok(jauh(q.ke, O) > 0.9, 'Farel menembus motornya'); } M.Kejar.kejaran.farel = M.Kejar.kejaran.sepeda = null;
    for (const nama of ['lagiTidur', 'cumaJemuran', 'empatRibu', 'setorYanto', 'setorYantoMalu']) { const l = M.LAKON[nama], q = [l.farel.di, ...Object.values(l.pemeran)]; for (const a of q) for (const b of q) if (a !== b) assert.ok(jauh(a, b) >= 0.6, `${nama}: ${jauh(a, b).toFixed(2)} m`); } }
  assert.ok(jauh(M.LAKON.lagiTidur.farel.di, M.PLACES.pakRt) > 1); for (const k of ['kejar', 'lagiTidur', 'jemuran', 'ketahuan']) assert.equal(M.MISI.utangYanto.langkah[k].letak['Pak RT'], null, `Pak RT masih di pos pada langkah ${k}`);
  assert.ok(M.LAKON.lagiTidur.babak.some((b) => b.acara?.some(([, n]) => n === 'yantoHilang')));
});
uji('memompa: menahan, menekan pelan, atau menekan cepat semuanya selesai', () => {
  const { Pompa } = M.SepedaTua, main = (tahan, maks) => { const p = new Pompa(); let t = 0; while (!p.penuh && t < maks) { p.langkah(1 / 60, tahan(t)); t += 1 / 60; } return p.penuh ? t : Infinity; };
  assert.ok(main((t) => t % 1.2 < 0.7, 40) < 20, 'irama biasa'); assert.ok(main((t) => t % 0.3 < 0.15, 120) < 120, 'menekan cepat'); assert.ok(main((t) => t % 3 < 2.5, 60) < 60, 'menahan lama');
  const p = new Pompa(); for (let i = 0; i < 600; i++) p.langkah(1 / 60, false); assert.equal(p.isi, 0, 'tanpa ditekan tidak terisi');
});
uji('rantai: diputar pelan selalu terpasang, terlalu cepat lepas lagi, dan menahan terus tetap selesai', () => {
  const { Rantai, TERLALU_CEPAT } = M.SepedaTua, main = (tombol, geser) => { const r = new Rantai(); let lepas = 0, t = 0; while (!r.terpasang && t < 90) { if (r.langkah(1 / 60, tombol(t), geser(t))) lepas++; t += 1 / 60; } return { t, lepas, jadi: r.terpasang }; };
  const pelan = main(() => 0.6, () => 0), mouse = main(() => 0, () => 2.5), tahan = main(() => 1, () => 0), ngebut = main(() => 0, () => TERLALU_CEPAT * 2);
  assert.ok(pelan.jadi && !pelan.lepas); assert.ok(mouse.jadi && !mouse.lepas); assert.ok(tahan.jadi, 'menahan tombol terus'); assert.ok(ngebut.lepas > 0, 'terlalu cepat harus lepas');
});
uji('belajar naik: urut naik, lurus, putar balik, mengerem, dan sesudah tiga kali jatuh cukup di dekat Rizky', () => {
  const S = M.SepedaTua, r = { x: S.KAPUR.garis.x - 9, z: S.KAPUR.garis.z1 }, q = (o) => ({ x: S.KAPUR.mulai.x, z: S.KAPUR.mulai.z, yaw: Math.PI / 2, laju: 2, naik: true, ...o }), ke = (b, o, j = 0) => S.lanjutBelajar(b, q(o), j, r);
  assert.equal(ke('naik', { naik: false }), 'naik'); assert.equal(ke('naik', {}), 'kayuh'); assert.equal(ke('kayuh', {}), 'kayuh'); assert.equal(ke('kayuh', { x: S.KAPUR.garis.x + 0.5 }), 'belok'); assert.equal(ke('belok', { x: S.KAPUR.garis.x }), 'belok'); assert.equal(ke('belok', { x: S.KAPUR.garis.x, yaw: -Math.PI / 2 }), 'rem');
  const k = S.KAPUR.kotak, di = { x: (k.x0 + k.x1) / 2, z: (k.z0 + k.z1) / 2 }; assert.equal(ke('rem', di), 'rem', 'masih melaju'); assert.equal(ke('rem', { ...di, laju: 0 }), 'bisa'); const luar = { x: r.x + 1, z: r.z - 1, laju: 0 }; if (!(luar.x > k.x0 - 0.25 && luar.x < k.x1 + 0.25)) assert.equal(ke('rem', luar, 0), 'rem'); assert.equal(ke('rem', luar, S.JATUH_CUKUP), 'bisa');
});
uji('sepeda Bapak dituntun lewat celah pintu gudang, dan berhenti persis di tempat dibetulkan', () => {
  const G = M.Gudang, T = M.TEMPAT.gudang, L = G.KELUAR.lama; let lalu = null;
  for (let t = 0; t <= L + 0.01; t += 0.05) {
    const q = G.dituntun(t), b = M.keTapak(T, q.x, q.z), m = M.keTapak(T, q.mbah.x, q.mbah.z); if (lalu) assert.ok(Math.hypot(b.u - lalu.u, b.v - lalu.v) < 0.13, `meloncat di ${t.toFixed(2)}`); lalu = b;
    if (Math.abs(b.v - G.PINTU.v) < 0.15) assert.ok(Math.abs(b.u) < 0.35, `sepeda ${b.u}`); if (Math.abs(m.v - G.PINTU.v) < 0.15) assert.ok(Math.abs(m.u) < 0.35, `Mbah ${m.u}`);
  }
  const a = G.dituntun(L); assert.ok(Math.hypot(a.x - G.SEPEDA_LUAR.x, a.z - G.SEPEDA_LUAR.z) < 0.02); assert.ok(Math.abs(a.yaw - T.rot - Math.PI / 2) < 0.02); const o = G.dituntun(0); assert.ok(Math.hypot(o.x - G.SEPEDA_DALAM.x, o.z - G.SEPEDA_DALAM.z) < 0.02);
});
uji('malam Mbah: jadwalnya di rumah, dan tidak tidur selama Farel belum pulang', () => {
  const { mbahMalam: m, terasPadam, diselimuti, berisik } = M.Malam; for (let j = 0; j < 24; j += 0.25) assert.equal(m(j, 3, false), null, `di luar jam ${j}`);
  for (const [j, l] of [[12, null], [18.9, null], [19, 'lipat'], [20.4, 'lipat'], [20.5, 'dapur'], [20.9, 'dapur'], [21, 'tidur'], [23.9, 'tidur'], [0, 'tidur'], [4.7, 'tidur'], [4.8, 'salat'], [5.5, 'masak'], [6.5, null]]) assert.equal(m(j, 3, true), l, `jam ${j}`); assert.equal(m(19.5, 4, true), 'tv');
  assert.ok(terasPadam(20.5, true) && !terasPadam(20.4, true) && !terasPadam(22, false)); const h = [1, 2, 3, 4, 5, 6].filter((d) => diselimuti(20, d)); assert.equal(h.length, 2); assert.ok(!diselimuti(21.5, 1) && !diselimuti(18, 1));
  assert.ok(berisik({ jarak: 1, berlari: true, laju: 3, benda: 2 }) && berisik({ jarak: 1, berlari: false, laju: 1.4, benda: 0.33 }) && !berisik({ jarak: 1, berlari: false, laju: 1.4, benda: 0.8 }) && !berisik({ jarak: 6, berlari: true, laju: 3, benda: 0 }));
});
uji('kamar Mbah: celah pintunya muat, tidak tertutup perabot, dan tidak menabrak gudang', () => {
  const K = M.KamarMbah, X = 3.45, d = K.dindingKamar(X), bentur = (u, v, r) => d.some(([w, q, x, z]) => Math.abs(u - x) < w / 2 + r - 1e-6 && Math.abs(v - z) < q / 2 + r - 1e-6);
  for (let v = -2.6; v > -4.2; v -= 0.05) assert.ok(!bentur(K.PINTU_KAMAR.u, v, 0.3), `macet di v ${v.toFixed(2)}`); for (const u of [-3, -1.6, 0, 1.6, 3]) assert.ok(bentur(u, -3.1, 0.05), `bocor di u ${u}`);
  for (const [w, q, x, z] of K.BENDA_KAMAR) assert.ok(Math.abs(K.PINTU_KAMAR.u - x) > w / 2 + 0.3 || Math.abs(-3.6 - z) > q / 2 + 0.3); assert.ok(M.HOUSES[0].z - 5.9 > M.TEMPAT.gudang.z + 3);
});
uji('tangan: tiap bentuk punya tiga jari, dan bentuk per klip menunjuk klip yang ada', () => {
  const T = M.Tangan; assert.deepEqual(Object.keys(T.BENTUK), ['santai', 'genggam', 'tunjuk', 'jepit', 'lambai', 'kepal', 'salam', 'uang', 'buku', 'bukuGantung']); for (const [n, b] of Object.entries(T.BENTUK)) assert.deepEqual(b.map((v) => v.length), [3, 3, 3], n); assert.deepEqual(T.BENTUK.santai.flat().filter(Boolean), []);
  for (const [n, b] of Object.entries(T.TANGAN_KLIP)) { assert.ok(n in M.KLIP, `klip ${n} tidak ada`); for (const v of Object.values(b)) assert.ok(v in T.BENTUK, `${n}: ${v}`); }
});
uji('tangan: jari digerakkan satu-satu hanya dari dekat dan di luar grafis Irit', () => {
  const j = M.Tangan.jariKasar; assert.ok(!j(false)); assert.ok(j(true)); M.aturHemat('irit'); assert.ok(j(false)); M.aturHemat('rendah'); assert.ok(!j(false)); M.aturHemat('tinggi'); assert.ok(!j(false));
});
uji('model: tulang lama tetap di depan dengan urutan yang sama, tulang bahu dan jari di belakang', () => {
  const lama = ['pinggul', 'dada', 'leher', 'lengan', 'siku', 'paha', 'lutut', 'kaki'], baru = ['bahu', 'jempol', 'telunjuk', 'jari'];
  for (const f of ['budi', 'warga']) { const d = readFileSync(`public/models/${f}.glb`), g = JSON.parse(d.subarray(20, 20 + d.readUInt32LE(12))); for (const k of g.skins) { const n = k.joints.map((i) => g.nodes[i].name.replace(/[LR]?2?$/, '')); assert.equal(n.length, 21, f); assert.ok(n.slice(0, 13).every((x) => lama.includes(x)) && n.slice(13).every((x) => baru.includes(x)), `${f}: ${n}`); } }
});
// ---------- ayam ----------
const A = await muat('game/ayamAturan');
uji('ayam: tetap delapan, dua di tiap tempat', () => { assert.equal(A.JUMLAH_AYAM, 8); assert.equal(new Set(A.TEMPAT_AYAM.map(String)).size, 4); });
uji('ayam: dari belakang bisa didekati, dari depan sulit, dan lari selalu membuatnya kabur', () => {
  /** Mendekat dari 3,5 m dengan pola mematuk dan menengok. Mengembalikan jarak saat kabur, atau 0 kalau sampai. */
  const dekati = (depan, laju, lapar = false, sabar = false) => { let w = 0, jarak = 3.5, t = 0; while (jarak > 1 && t < 30) { const menunduk = t % (A.PATUK + A.TENGOK) < A.PATUK, v = sabar && !menunduk ? 0 : laju; w = A.curiga(w, 0.05, { jarak, laju: v, depan, menunduk, lapar }); if (w >= 1) return jarak; jarak -= v * 0.05; t += 0.05; } return 0; };
  assert.equal(dekati(-1, 2.4), 0); assert.equal(dekati(-1, 1.2, false, true), 0); assert.ok(dekati(1, 1.2) > 1.1, 'dari depan'); assert.ok(dekati(-1, 4.6) > 2.5); assert.ok(dekati(-1, 6.2) > 2.5); assert.equal(dekati(1, 2.4, true), 0, 'jagung');
});
uji('ayam: hanya tertangkap saat mematuk atau makan jagung', () => { const q = { jarak: 1, menunduk: true, lapar: false }; assert.ok(A.kenaTangkap(q)); assert.ok(!A.kenaTangkap({ ...q, menunduk: false })); assert.ok(A.kenaTangkap({ ...q, menunduk: false, lapar: true })); assert.ok(!A.kenaTangkap({ ...q, jarak: 2 })); });
uji('ayam: menyingkir ke samping dari lintasan lari dan sepeda, tidak dari orang berjalan atau yang tidak menuju ke sana', () => {
  const lari = 6.2, sepeda = 9; assert.equal(A.menyingkir(0.3, 5, 0, 2.4), null, 'berjalan'); assert.equal(A.menyingkir(0.3, -3, 0, lari), null, 'sudah lewat'); assert.equal(A.menyingkir(4, 5, 0, lari), null, 'di luar lintasan'); assert.equal(A.menyingkir(0.3, 30, 0, sepeda), null, 'masih jauh');
  assert.ok(!A.menyingkir(0, 6.5, 0, lari, 1, 6) && A.menyingkir(0, 5.5, 0, lari, 1, 6), 'kucing baru menyingkir dari dekat'); assert.ok(A.menyingkir(0, 8.5, 0, sepeda) && !A.menyingkir(0, 8.5, 0, lari), 'sepeda terlihat dari lebih jauh daripada lari'); assert.ok(A.jangkauDatang(lari) > 6 && A.jangkauDatang(20) <= A.JAUH_DATANG);
  // dari segala arah datang: ia menjauh dari garis lintasan, ke sisi tempatnya sudah berada, dan sampai di luar lintasan sebelum Farel tiba
  for (let k = 0; k < 16; k++) for (const v of [lari, sepeda]) for (const sisi of [-0.9, -0.2, 0, 0.2, 0.9]) {
    const a = k * 0.3927, ax = Math.sin(a), az = Math.cos(a), px = az, pz = -ax, maju = A.jangkauDatang(v) - 0.1, q = { x: ax * maju + px * sisi, z: az * maju + pz * sisi }, f = { x: 0, z: 0 }; let s0 = null, t = 0, geser = 0;
    for (; t < 4; t += 1 / 60) { const s = A.menyingkir(q.x - f.x, q.z - f.z, ax * v, az * v, 1); s0 ??= s; if (s) { const l = A.lajuSisih(s.genting); q.x += Math.sin(s.arah) * l / 60; q.z += Math.cos(s.arah) * l / 60; geser += l / 60; } f.x += ax * v / 60; f.z += az * v / 60; const rx = q.x - f.x, rz = q.z - f.z; assert.ok(Math.hypot(rx, rz) > 0.9, `tertabrak: arah ${k} laju ${v} sisi ${sisi}`); if (rx * ax + rz * az < -0.5) break; }
    assert.ok(s0, 'tidak menyingkir'); const samping = (q.x - f.x) * px + (q.z - f.z) * pz; assert.ok(Math.abs(samping) > 1.2 && (sisi === 0 || Math.sign(samping) === Math.sign(sisi)), `samping ${samping}`); assert.ok(geser < 4.5, `terlalu jauh ${geser}`);
    assert.ok(Math.abs(Math.sin(s0.arah) * ax + Math.cos(s0.arah) * az) < 0.35, 'arahnya ke samping'); assert.ok(Math.abs(Math.sin(s0.balik) * px + Math.cos(s0.balik) * pz + (Math.sin(s0.arah) * px + Math.cos(s0.arah) * pz)) < 1e-9, 'sisi sebaliknya');
  }
});
uji('ayam: ribut hanya sesekali, dan lajunya menyingkir tidak melebihi laju kabur', () => {
  assert.ok(!A.ributKah(0.5, A.JEDA_RIBUT - 1, 0), 'beruntun'); assert.ok(A.ributKah(1, A.JEDA_RIBUT, 0.99), 'nyaris tertabrak'); assert.ok(!A.ributKah(4, 99, 0.5)); let n = 0; for (let i = 0; i < 1000; i++) if (A.ributKah(4, 99, i / 1000)) n++; assert.ok(n > 200 && n < 400, String(n));
  for (const g of [0, 0.5, 1]) assert.ok(A.lajuSisih(g) > 2 && A.lajuSisih(g) <= A.LAJU_KABUR);
});
// ---------- bunyi langkah dan serangga ----------
const BU = await muat('core/bunyiAturan');
uji('bunyi dari dalam rumah: piring hanya saat makan, TV sejak sore, bayi di rumah yang tetap, larut malam sepi', () => {
  for (let no = 1; no < 40; no++) { assert.deepEqual(BU.bunyiRumah(no, 22), []); assert.deepEqual(BU.bunyiRumah(no, 5), []); assert.ok(!BU.bunyiRumah(no, 10).includes('rumah_piring') && !BU.bunyiRumah(no, 10).includes('rumah_tv')); assert.ok(BU.bunyiRumah(no, 12).includes('rumah_piring')); for (const j of [7.5, 12, 20]) assert.equal(BU.bunyiRumah(no, j).includes('rumah_bayi'), no % 8 === 3); }
});
uji('langkah: tanah dan jalan yang basah berkecipak, rumput kering lebih nyaring, lantai rumah tidak berubah', () => {
  for (const di of Object.keys(BU.PIJAK)) for (const b of [0, 0.2, 0.5, 1]) { const p = BU.pijakan(di, b); assert.ok(p.vol > 0.3 && p.vol <= 1 && p.nada > 0.8 && p.nada < 1.25 && p.cipak >= 0 && p.cipak <= 0.3, `${di} ${b}`); if (b <= 0.3) assert.equal(p.cipak, 0); }
  for (const di of ['keramik', 'lumpur', 'air']) assert.deepEqual(BU.pijakan(di, 1), BU.pijakan(di, 0));
  for (const di of ['aspal', 'paving', 'beton', 'tanah', 'rumput']) assert.ok(BU.pijakan(di, 1).cipak > 0.15, di);
  assert.equal(BU.pijakan('tanah', 1).alas, 'lumpur'); assert.equal(BU.pijakan('tanah', 0).alas, 'tanah'); assert.ok(BU.pijakan('rumput', 0).nada > BU.pijakan('rumput', 1).nada + 0.15, 'rumput kering lebih nyaring');
});
uji('serangga: malam sesudah hujan dan di dekat air lebih ramai, tidak ada tonggeret di siang hari, semuanya tetap pelan', () => {
  const q = { malam: 1, lembap: 0, air: 0 }, s = BU.serangga, siang = { malam: 0, lembap: 0, air: 0 };
  assert.ok(s({ ...q, lembap: 1 }).jangkrik > s(q).jangkrik && s({ ...q, air: 1 }).jangkrik > s(q).jangkrik); assert.equal(s(q).kodok, 0); assert.ok(s({ ...q, lembap: 1 }).kodok > 0.1 && s({ ...q, lembap: 1, air: 1 }).kodok > s({ ...q, air: 1 }).kodok);
  assert.ok(!('tonggeret' in s(siang))); assert.equal(s(siang).kodok, 0); assert.equal(s(siang).jangkrik, 0); assert.ok(s({ ...siang, lembap: 1, air: 1 }).kodok > 0.1, 'kodok siang sesudah hujan di sawah');
  for (const malam of [0, 0.5, 1]) for (const lembap of [0, 0.5, 1]) for (const air of [0, 1]) { const v = s({ malam, lembap, air }); assert.ok(v.jangkrik <= 0.52 && v.kodok <= 0.6 && v.laju >= 1 && v.laju < 1.1); }
  assert.equal(BU.terik(8), 0); assert.equal(BU.terik(12), 1); assert.equal(BU.terik(17), 0);
});
// ---------- pekerjaan kecil dari warga ----------
const B = await muat('game/bantuanAturan', 'game/misi', 'world/gerobak', 'game/penjagaTempat', 'world/layout'), jauhnya = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), BENIH = Array.from({ length: 200 }, (_, i) => i * 7919 + 1);
uji('bantuan: tiap pekerjaan 2 sampai 3 kali dalam 14 hari, paling banyak dua sehari, dan ada hari kosong', () => {
  for (const b of BENIH) {
    const a = B.jadwal(b, 14), kerja = Object.fromEntries(B.KERJA.map((k) => [k, a.filter((t) => t.kerja === k)])), perHari = Array.from({ length: 12 }, (_, i) => a.filter((t) => t.hari === i + B.MULAI).length);
    for (const [k, t] of Object.entries(kerja)) { assert.ok(t.length >= 2 && t.length <= 3, `${b} ${k} ${t.length}`); t.forEach((q, i) => i && assert.ok(q.hari - t[i - 1].hari >= B.JEDA_KERJA)); }
    assert.ok(Math.max(...perHari) <= 2 && perHari.includes(0)); assert.equal(new Set(a.map((t) => t.id)).size, a.length);
    for (const o of new Set(a.map((t) => t.siapa))) { const h = a.filter((t) => t.siapa === o).map((t) => t.hari); h.forEach((q, i) => i && assert.ok(q - h[i - 1] >= B.JEDA_ORANG, `${o} ${h}`)); }
    for (const t of a) { assert.ok(B.PEMBERI[t.kerja].includes(t.siapa)); if (t.siapa === 'Hadi') assert.ok(B.peranHari(t.hari, 'Hadi')); if (t.siapa === 'KUD') assert.equal(B.peranHari(t.hari, B.pemberi(t)), 'jaga'); }
    assert.deepEqual(B.jadwal(b, 9), a.filter((t) => t.hari <= 9), 'hari yang lewat tidak berubah');
  }
});
uji('bantuan: tiga kaleng baru mendapat warga dan tempat yang berbeda', () => { const isi = [11, 222, 3333].map((b) => B.jadwal(b, 14).map((t) => `${t.hari}${t.kerja}${t.siapa}`).join()); assert.equal(new Set(isi).size, 3); assert.ok(new Set(BENIH.map((b) => B.jadwal(b, 14).map((t) => t.siapa).join())).size > 190); });
uji('bantuan: orang, rumah, kiriman, dan tempat ayamnya ada', () => {
  for (const [k, p] of Object.entries(B.LAPAK)) assert.ok(jauhnya(p, B.GEROBAK[{ Ujang: 'cilok', Euis: 'telurGulung', Asep: 'esLilin', Parman: 'bakso', Dadang: 'siomay' }[k]]) < 0.1, k);
  for (const kerja of B.KERJA) for (const siapa of B.PEMBERI[kerja]) for (let i = 0; i < 50; i++) {
    const t = { id: 'x', kerja, siapa, hari: 3, acak: i / 50 }, a = B.asal(t); assert.ok(Number.isFinite(a.x + a.z), siapa); assert.ok(B.kataMinta({ ...M.newState() }, t)); const u = B.upah(t); assert.ok(u >= 200 && u <= 500);
    if (kerja === 'kirim') { const q = B.kiriman(t); assert.ok(q.ke === 'Basuki' || jauhnya(q.di, a) >= B.BUKAN_TETANGGA, `${siapa} ke ${q.ke}`); assert.ok(B.upah(t, 9) >= 100); if (jauhnya(q.di, a) >= 110) assert.equal(u, 500); }
    if (kerja === 'ayam') { const q = B.tempatAyam(t), l = jauhnya(q, a); assert.ok(l > 24 && l < 75 && q.x < 60, siapa); }
  }
  for (const o of B.PEMBERI.ayam) assert.ok(new Set(Array.from({ length: 50 }, (_, i) => B.tempatAyam({ kerja: 'ayam', siapa: o, acak: i / 50 }).x)).size >= 3, o);
});
const berbantu = (day, benih = 11) => { const s = { ...M.awalCerita(), day, hour: 10 }; s.bantuan.benih = benih; return s; }, adaTampak = () => { for (const b of BENIH) for (let h = 3; h < 15; h++) { const s = berbantu(h, b); if (B.tampak(s).length) return s; } };
uji('bantuan: tidak ada tugas atau penanda sebelum disetujui, dan sesudah tamat hilang lagi', () => {
  for (const b of BENIH.slice(0, 40)) for (let h = 1; h < 15; h++) { const s = berbantu(h, b), tanpa = { ...s, bantuan: M.newState().bantuan }; assert.deepEqual(B.ringkas(s), B.ringkas(tanpa)); assert.ok(B.tampak(s).length <= 2); if (h < B.MULAI) assert.equal(B.tampak(s).length, 0); }
  const s = adaTampak(), awal = B.ringkas(s), t = B.tampak(s)[0]; B.terima(s, t); assert.equal(B.ringkas(s).judul, B.judulKerja(t.kerja)); assert.ok(!B.tampak(s).some((q) => q.id === t.id)); const { upah, kali } = B.selesai(s); assert.ok(upah > 0); assert.equal(kali, 1); assert.deepEqual(B.ringkas(s), awal); assert.ok(!B.tampak(s).some((q) => q.id === t.id)); assert.equal(B.selesai(s), null);
});
uji('bantuan: penerima kiriman dan ayam hilang tidak pernah ditandai', () => { for (const kerja of ['kirim', 'ayam']) for (const siapa of B.PEMBERI[kerja]) { const s = berbantu(5); B.terima(s, { id: 'x', kerja, siapa, hari: 5, acak: 0.3 }); assert.equal(B.ringkas(s).di, null); assert.doesNotMatch(B.ringkas(s).tugas, /\bnull|undefined/); } });
uji('bantuan: ditolak muncul lagi dua hari kemudian, dan yang dihentikan tidak hangus', () => {
  const s = adaTampak(), t = B.tampak(s)[0], ada = () => B.tampak(s).some((q) => q.id === t.id); B.tolak(s, t); assert.ok(!ada()); s.day++; assert.ok(!ada()); s.day++; assert.ok(B.jadwal(s.bantuan.benih, s.day).some((q) => q.id === t.id) && (ada() || B.tampak(s).length === 2)); assert.equal(s.timbangan, 0);
  const q = adaTampak(), w = B.tampak(q)[0]; B.terima(q, w); B.lepaskan(q); assert.equal(q.lacak, ''); assert.ok(B.tampak(q).some((x) => x.id === w.id));
});
uji('bantuan: paling banyak dua yang dikerjakan sehari', () => { for (const b of BENIH) for (let h = 3; h < 15; h++) { const s = berbantu(h, b); let n = 0; while (B.tampak(s).length) { B.terima(s, B.tampak(s)[0]); B.selesai(s); n++; } assert.ok(n <= 2); } });
uji('bantuan: cuci motor menunggu urusan utang Mas Yanto', () => { let ada = 0; for (const b of BENIH) for (let h = 3; h < 15; h++) { const s = berbantu(h, b); if (B.tampak(s).some((t) => t.kerja === 'motor')) ada++; s.misi.utangYanto = 'rakKosong'; assert.ok(!B.tampak(s).some((t) => t.kerja === 'motor')); } assert.ok(ada > 50); });
uji('bantuan: tersimpan di kaleng, simpanan lama tetap terbuka, dan isian rusak dibuang', () => {
  const s = adaTampak(), t = B.tampak(s)[0]; B.terima(s, t); Object.assign(s.bantuan.kini, { langkah: 1, salah: 2, barang: { x: 1, z: 2 } }); s.bantuan.kali = { Sukesi: 2 }; M.simpan(1, kaleng(s)); const b = M.buka(1).data.s.bantuan; assert.deepEqual(b, { ...s.bantuan, kini: { ...s.bantuan.kini, langkah: 0 } });
  const { bantuan, ...lama } = M.newState(); M.simpan(1, kaleng(lama)); assert.deepEqual(M.buka(1).data.s.bantuan, M.newState().bantuan);
  for (const rusak of [5, 'x', [], { benih: -1, kini: 3 }, { kini: { ...s.bantuan.kini, kerja: 'curi' } }, { kini: { ...s.bantuan.kini, siapa: 'Rangga' } }, { beres: { a: 'b' }, tunda: 4 }]) { M.simpan(1, kaleng({ ...M.newState(), bantuan: rusak })); assert.deepEqual(M.buka(1).data.s.bantuan, M.newState().bantuan); }
});
uji('bantuan: galon tidak tumpah kalau tenang, dan tumpah kalau dibawa lari', () => { const bawa = (detik, q) => { let v = 0; for (let t = 0; t < detik; t += 0.05) v = B.goyang(v, 0.05, q); return v; }; assert.ok(bawa(12, { laju: 2.4, belok: 0, lari: false }) < 0.7); assert.equal(bawa(4, { laju: 2.8, belok: 0, lari: true }), 1); assert.equal(B.goyang(0.5, 1, { laju: 0, belok: 0, lari: false }), 0); assert.equal(B.upah({ kerja: 'galon' }, 1), 250); assert.equal(B.upah({ kerja: 'galon' }, 9), 150); });
uji('side quest: tidak ada tugas atau penanda sebelum diterima, dan yang lama tetap terbuka', () => {
  const S = M.Sampingan, A = M.SampinganAturan; for (const t of S.TEMUAN) { const s = M.sampaiSampingan(t.id); assert.ok(A.bolehTawar(s, t), t.id); assert.ok(!(t.id in s.misi)); const lain = structuredClone(s); lain.sampingan = S.sampinganKosong(); A.catatDengar(s, t.id, 1); assert.deepEqual(M.ringkas(s), M.ringkas(lain)); assert.ok(M.tawaran(s, 'Rizky') !== t.id); assert.ok(S.terdengar(s).includes(t.dengar[0]));
    s.sampingan.tanda = ['belKuno']; M.simpan(1, kaleng(s)); assert.deepEqual(M.buka(1).data.s.sampingan, s.sampingan); }
  const { sampingan, ...lama } = M.newState(); M.simpan(1, kaleng(lama)); assert.deepEqual(M.buka(1).data.s.sampingan, S.sampinganKosong());
  for (const rusak of [5, 'x', [], { tunda: 3, tanda: 'a', dengar: { mancingRizky: 9, hantu: 1 }, panggil: { hari: 'x' } }]) { M.simpan(1, kaleng({ ...M.newState(), sampingan: rusak })); assert.deepEqual(M.buka(1).data.s.sampingan, S.sampinganKosong()); }
});
uji('side quest: Barang Hilang menunggu Farel punya sepeda', () => { const { buka } = M.Sampingan.SAMPINGAN.barangHilang, s = M.newState(); s.day = 5; assert.ok(!buka(s)); s.misi.utangYanto = 'setor'; assert.ok(!buka(s)); s.misi = {}; s.tamat.utangYanto = 5; assert.ok(!buka(s)); s.day = 6; assert.ok(buka(s)); assert.ok(M.Spek.sepedaFarelAda(M.sampaiSampingan('barangHilang'))); });
uji('side quest: ditolak muncul lagi dua hari kemudian, dan panggilannya berjarak', () => {
  const S = M.Sampingan, A = M.SampinganAturan; for (const t of S.TEMUAN) { const s = M.sampaiSampingan(t.id), honor = JSON.stringify(s.timbangan); A.tolakTemuan(s, t); assert.equal(JSON.stringify(s.timbangan), honor); assert.ok(!S.terbukaTemuan(s, t)); s.day++; assert.ok(!S.terbukaTemuan(s, t)); s.day++; assert.ok(S.terbukaTemuan(s, t)); assert.ok(S.terdengar(s).includes(t.dengar[1])); }
  const s = M.sampaiSampingan('mancingRizky'); s.hour = 8; let n = 0; for (; s.hour < 13; s.hour += 0.1) if (A.bolehPanggil(s)) { A.catatPanggil(s); n++; } assert.equal(n, 2); s.day++; assert.ok(A.bolehPanggil(s));
});
uji('side quest: lama tidak ditemukan, orangnya pindah ke tempat yang lebih ramai', () => { const S = M.Sampingan, A = M.SampinganAturan, t = S.temuan('mancingRizky'), s = M.sampaiSampingan(t.id); A.harianSampingan(s); assert.equal(S.tempatTemuan(s, t), t.tempat[0]); s.day += 3; A.harianSampingan(s); assert.equal(S.tempatTemuan(s, t), t.tempat[1]); A.terimaTemuan(s, t); assert.equal(s.misi.mancingRizky, 'jalanDua'); });
uji('side quest: menunggu misi utama yang membutuhkan orangnya atau sedang di dekatnya', () => { const S = M.Sampingan, A = M.SampinganAturan, t = S.temuan('mancingRizky'), s = M.sampaiSampingan(t.id); s.day = 3; s.misi = { temanPertama: 'rizky' }; delete s.tamat.temanPertama; assert.ok(!A.bolehTawar(s, t)); });
uji('side quest: yang sedang diikuti menahan cerita, dan melacak ceritanya lagi melepasnya', () => {
  const A = M.SampinganAturan, t = M.Sampingan.temuan('mancingRizky'), s = M.sampaiKe('utangPakRt', 'namaKedua'); s.hour = 9; s.hariIni = [M.tandaTahu('utangPakRt'), M.tandaDengar('utangPakRt')]; assert.equal(M.kini(s, 'tiba')?.id, 'utangPakRt');
  A.terimaTemuan(s, t); s.lacak = t.id; assert.equal(M.menahan(s), t.id); assert.equal(M.kini(s, 'pandu')?.id, t.id); assert.notEqual(M.kini(s, 'tiba')?.id, 'utangPakRt'); const q = M.tugasKini(s, 'utangPakRt'); assert.equal(q.di, null); assert.ok(q.tugas.startsWith('Selesaikan dulu: ')); assert.ok(M.ringkas(s).di, 'side questnya tetap punya tujuan');
  s.lacak = 'utangPakRt'; assert.equal(M.menahan(s), null); assert.notEqual(M.kini(s, 'pandu')?.id, t.id); assert.equal(M.kini(s, 'tiba')?.id, 'utangPakRt'); assert.ok(M.tugasKini(s, 'utangPakRt').di);
});
uji('side quest: tidak ditawarkan di tengah cerita, tetapi boleh saat sedang disuruh main', () => {
  const A = M.SampinganAturan, t = M.Sampingan.temuan('mancingRizky'), coba = (n, h) => { const s = M.sampaiKe('utangBuTejo', n); s.hour = h; s.sampingan = M.sampaiSampingan(t.id).sampingan; return A.mendesak(s, { x: 1000, z: 1000 }); };
  assert.ok(coba('rumahBuTejo', 10)); assert.ok(!coba('tungguMalam', 14));
});
uji('bantuan: kiriman punya waktu yang cukup, dan mengulang memotong upah', () => {
  const A = B; let ada = 0; for (let b = 1; b < 60; b++) for (const k of A.jadwal(b, 14)) { if (k.kerja !== 'kirim') continue; ada++; const w = A.waktuKirim(k); assert.ok(w >= 50 && w < 260, `${w}`); assert.ok(A.upah(k, 1) <= A.upah(k, 0)); assert.ok(A.upah(k, 9) >= 100); } assert.ok(ada > 0, 'tidak ada kiriman yang diuji');
});
uji('side quest: tamat di semua jalur, lalu tidak muncul lagi', () => {
  const S = M.Sampingan, A = M.SampinganAturan; for (const [id, langkah, akhir] of [['mancingRizky', 'mancing', ['lepas', 'bawa']], ['barangHilang', 'cari', ['tunjuk', 'meja']], ['jagaMarkas', 'lewat', ['minta', 'biarkan']]]) for (const jawab of akhir) for (const ke of S.temuan(id).tempat.keys()) {
    const t = S.temuan(id), s = M.sampaiSampingan(id); s.sampingan.ke[id] = ke; A.terimaTemuan(s, t); s.lacak = id; assert.ok(M.tugasKini(s, id).tugas); assert.ok(M.tugasKini(s, id).di);
    if (id === 'mancingRizky') { M.maju(s, id); assert.equal(s.misi[id], 'mancing'); assert.ok(M.tugasKini(s, id).di); M.usai(s, id, jawab); if (jawab === 'bawa') { assert.equal(s.misi[id], 'pulang'); assert.ok(M.tugasKini(s, id).di); A.serahkanIkan(s); } } else if (id in M.Jalur.JALUR) { for (let i = 0; i < 9 && s.misi[id] !== langkah; i++) { assert.ok(M.tugasKini(s, id).tugas); M.maju(s, id); } const q = M.MISI[id].langkah[langkah].tiba.pilih.opsi[jawab], dulu = s.timbangan; M.putuskan(s, id, jawab, q); assert.equal(Math.sign(s.timbangan - dulu), Math.sign(q.bobot ?? 0)); } else s.pilih[`${id}.${langkah}`] = jawab;
    M.segarkan(s); assert.ok(id in s.tamat, `${id} ${jawab}: ${s.misi[id]}`); assert.ok(!(id in s.misi)); s.day += 5; assert.ok(!S.terbukaTemuan(s, t)); assert.equal(S.terdengar(s).filter((k) => t.dengar.includes(k)).length, 0); assert.ok(typeof M.MISI[id].catatan(s) === 'string');
  }
});
uji('side quest jalur: hanya ditawarkan di jalurnya, dan yang sudah diambil tetap jalan', () => {
  const S = M.Sampingan, A = M.SampinganAturan, { JALUR, AMBANG_JALUR } = M.Jalur; for (const id in JALUR) { const t = S.temuan(id), s = M.sampaiSampingan(id), arah = JALUR[id];
    for (const [v, ada] of [[arah * (AMBANG_JALUR + 1), true], [arah * AMBANG_JALUR, false], [0, false], [-arah * 60, false]]) { s.timbangan = v; assert.equal(S.terbukaTemuan(s, t), ada, `${id} ${v}`); A.catatDengar(s, id, 1); assert.equal(S.terdengar(s).includes(t.dengar[0]), ada); }
    s.timbangan = arah * 30; A.terimaTemuan(s, t); s.lacak = id; s.timbangan = -arah * 30; const l = s.misi[id]; M.segarkan(s); assert.equal(s.misi[id], l); M.simpan(1, kaleng(s)); assert.equal(M.buka(1).data.s.misi[id], l); }
  const s = M.sampaiSampingan('jagaMarkas'); s.pilih['markas.tantangan'] = 'tolak'; assert.ok(!S.terbukaTemuan(s, S.temuan('jagaMarkas')));
});
uji('side quest: kalimat pemeriksaan dan panggilan punya rekaman', () => { for (const k of [...Object.values(M.Sampingan.PERIKSA).map((q) => q.kata), ...M.Sampingan.TEMUAN.map((t) => t.panggil).filter(Boolean), 'Terakhir dipakai buat apa, Mbah?', 'Walah, gede banget, Le! Mbah goreng, ya.', 'Kamu anaknya siapa, ya? Oh iya, cucunya Mbah.']) assert.ok(k in berekaman, k); });
// Warga yang keluar bergiliran (game/giliranWarga.ts)
const G = { ...M.Giliran, ...M.Jatah };
uji('giliran warga: tidak pernah lebih dari batas, semuanya kebagian, dan anak di lapangan tiga sampai lima', () => {
  const kali = {}; for (let h = 1; h <= 14; h++) { for (const q of G.rencana(h)) { kali[q.kunci] = (kali[q.kunci] ?? 0) + 1; assert.ok(q.b > q.a, q.kunci); assert.ok(q.tujuan.length, q.kunci + ' tanpa tujuan'); } for (let j = 5; j < 21; j += 0.1) assert.ok(G.jatah(h, j).size <= G.BATAS_LUAR, `hari ${h} jam ${j.toFixed(1)}: ${G.jatah(h, j).size}`); }
  for (const d of G.GILIRAN) assert.ok(kali[d.kunci] >= 2, d.kunci + ' hampir tidak pernah keluar');
  for (let h = 1; h <= 14; h++) { const n = 2 + G.rencana(h).filter((q) => q.a >= 14 && q.a < 17 && q.tujuan.some((t) => t.nama.endsWith('lapangan'))).length; assert.ok(n >= 3 && n <= 5, `hari ${h}: ${n} anak`); }
  assert.ok(!G.GILIRAN.some((d) => d.kunci === 'Karso' || d.rumah === 15 || d.rumah === 21), 'rumah yang tidak boleh dipakai');
});
console.log('Mancing pertama:');
/** Pemain tiruan yang baru sadar sesudah `telat` detik. `cara`: biasa, menahan terus, atau diam saja. */
const mancing = (i, cara, benih, telat = 0.35) => { const A = M.Mancing, k = A.tarikanBaru(), lihat = [], n = { sentak: 0, lari: 0 }; let b = benih; const acak = (p, q) => { b = (b * 16807) % 2147483647; return p + (b / 2147483647) * (q - p); }; for (let t = 0; t < 400; t += 1 / 30) { lihat.push(k.melawan); const tekan = cara === 'tahan' || (cara === 'biasa' && !lihat[Math.max(0, lihat.length - 1 - Math.round(telat * 30))]), q = A.tarikUlur(k, A.TARIK[i], 1 / 30, tekan, acak); assert.ok(k.maju >= 0.03 && k.tegang >= 0 && k.tegang <= 1); if (q in n) n[q]++; if (q === 'dapat') return { t, ...n }; } return { t: Infinity, ...n }; };
uji('tarik ulur: selesai dalam waktu yang pas, tidak pernah gagal atau buntu', () => {
  for (const [i, dari, sampai] of [[0, 11, 26], [1, 11, 28], [2, 30, 62]]) for (let b = 1; b <= 40; b++) {
    const q = mancing(i, 'biasa', b * 7919); assert.ok(q.t >= dari && q.t <= sampai, `bagian ${i}: ${q.t.toFixed(0)} detik`); assert.equal(q.sentak, 0, `bagian ${i}: senarnya tersentak padahal dilepas`); assert.equal(q.lari, i === 2 ? 1 : 0);
    assert.ok(mancing(i, 'tahan', b * 7919).t < 120, `bagian ${i}: ditahan terus tidak pernah selesai`); assert.equal(mancing(i, 'diam', b).t, Infinity);
  }
});
uji('berhenti di tengah: dilanjutkan dari ikan berikutnya, simpanan lama mulai dari awal', () => {
  const A = M.Mancing, s = M.awalMisi('temanPertama'); s.misi = { temanPertama: 'pancing' }; const tugas = () => M.tugasKini(s, 'temanPertama').tugas; assert.deepEqual([A.bagianMancing(s), tugas()], [0, A.TUGAS_MANCING[0]]);
  for (const n of [1, 2]) { s.pilih[A.KUNCI_IKAN] = String(n); assert.deepEqual([A.bagianMancing(s), tugas()], [n, A.TUGAS_MANCING[n]]); }
  M.usai(s, 'temanPertama'); assert.equal(s.misi.temanPertama, 'dapat');
});
uji('imersi: lumpur menempel di sawah, luntur di air, baju basah lalu kering', () => {
  const I = M.Imersi, kering = { di: 'tanah', laju: 2, dalam: 0, hujan: 0, teduh: false, terik: 0, lembap: 0 }; let n = { kotor: 0, bawah: 0, atas: 0 };
  for (let i = 0; i < 20; i++) n = I.nodai(n, 0.2, { ...kering, di: 'lumpur', dalam: 0.3 }); assert.equal(n.kotor, 1); assert.equal(n.atas, 0, 'air sawah tidak sampai kaus'); assert.equal(n.bawah, 0, 'air sawah tidak sampai celana');
  for (let i = 0; i < 50; i++) n = I.nodai(n, 0.2, kering); assert.equal(n.kotor, 1, 'lumpur tidak hilang sendiri di tanah kering');
  for (let i = 0; i < 15; i++) n = I.nodai(n, 0.2, { ...kering, di: 'air', dalam: 1 }); assert.equal(n.kotor, 0); assert.equal(n.atas, 1); assert.equal(n.bawah, 1);
  const awal = n.atas; for (let i = 0; i < 100; i++) n = I.nodai(n, 0.2, kering); assert.ok(n.atas < awal && n.atas > 0.5, 'mengering pelan');
  for (let i = 0; i < 1500; i++) n = I.nodai(n, 0.2, kering); assert.equal(n.atas, 0); assert.equal(n.bawah, 0);
  for (let i = 0; i < 100; i++) n = I.nodai(n, 0.2, { ...kering, hujan: 1 }); assert.ok(n.atas > 0.9, 'kehujanan membasahi kaus'); const b = n.atas; n = I.nodai(n, 5, { ...kering, hujan: 1, teduh: true }); assert.ok(n.atas <= b, 'di bawah atap tidak bertambah basah');
  assert.equal(I.kadarLumpur(0.02, 1), 1); assert.equal(I.kadarLumpur(0.4, 1), 0, 'lumpur hanya di kaki'); assert.equal(I.kadarLumpur(0.02, 0), 0); assert.ok(I.kaliBasah(1) < 1 && I.kaliBasah(1) >= 0.65 && I.kaliBasah(0) === 1);
});
uji('imersi: rumput rebah, kucing tidur, benda tersepak, dan angin', () => {
  const I = M.Imersi; assert.equal(I.rebah(5, false), 0); assert.ok(I.rebah(0, true) > 0 && I.rebah(5, true) === 1);
  assert.ok(I.kucingTidur(12) && I.kucingTidur(22) && I.kucingTidur(2) && !I.kucingTidur(8) && !I.kucingTidur(17));
  assert.equal(I.tersepak('kaleng', 2, 0, 3, 0), null, 'terlalu jauh'); assert.equal(I.tersepak('kaleng', 0.1, 0, 0, 0), null, 'Farel diam');
  const t = I.tersepak('bola', 0.15, 0, 4, 0); assert.ok(t && t.x > 0 && Math.hypot(t.x, t.z) <= I.SEPAK.bola.maks + 1e-9, 'terdorong searah lari, tidak melebihi batas');
  for (const j of ['kaleng', 'botol', 'bola']) { let v = I.SEPAK[j].maks, s = 0, d = 0; while (v > 0 && s < 30) { v = I.gulir(v, 0.05, j); d += v * 0.05; s += 0.05; } assert.ok(v === 0 && d < 9, j + ' berhenti sendiri dalam beberapa meter: ' + d.toFixed(1)); }
  assert.deepEqual(I.kibar(0), { laju: 1, lebar: 1 }); assert.ok(I.kibar(1).lebar > I.kibar(0.4).lebar && I.kibar(9).lebar === I.kibar(1).lebar);
});
uji('imersi: menoleh, silau, pintu pagi, mengipas, dan berteduh', () => {
  const I = M.Imersi; assert.ok(I.dengarDariJauh(5, 5) && !I.dengarDariJauh(20, 0));
  assert.equal(I.putarKepala(0, 1, 0), 0); assert.ok(Math.abs(I.putarKepala(-1, -0.01, 0)) <= I.TOLEH_BEL.maks + 1e-9, 'leher tidak berputar ke belakang');
  const calon = [{ x: 0, z: 3, orang: false }, { x: 1, z: 3.5, orang: true }, { x: 0, z: -2, orang: true }, { x: 30, z: 0, orang: true }];
  assert.equal(I.pilihTatap(calon, 0, 0, 0), 1, 'orang lebih menarik daripada ayam'); assert.equal(I.pilihTatap(calon.slice(2), 0, 0, 0), -1, 'yang di belakang punggung dan yang jauh tidak ditoleh'); assert.equal(I.pilihTatap(calon, 0, 0, 0, 0), 0, 'yang sedang ditatap dipertahankan');
  assert.ok(I.silau(6.5, 1, 1.2, 0) && !I.silau(6.5, 1, 1.2, 0.8) && !I.silau(12, 1, 1.2, 0) && !I.silau(6.5, -2, 1.2, 0));
  assert.ok(!I.pintuPagi(5, 0.5) && !I.pintuPagi(12, 0.9) && [0, 0.3, 0.7, 1].every((b) => [6, 6.5, 7, 7.5, 8, 8.5].some((j) => I.pintuPagi(j, b))), 'tiap rumah membuka pintu sekali di pagi hari');
  assert.ok(I.mengipas(12.5, 3) && !I.mengipas(12.5, 4) && !I.mengipas(7, 3)); assert.ok(I.hangat(12) && !I.hangat(7) && !I.hangat(18));
  assert.ok(I.berteduh(0.8, 20) && !I.berteduh(0, 20) && !I.berteduh(0.8, 200));
});
uji('ketuk rumah tahap 5: tiap rumah punya cerita khas, sekali saja, dan yang punya cerita membuka pintu lebih dulu', () => {
  const L = M.Lanjut, s = M.newState(); for (const r of L.RUMAH_KHAS) assert.ok(r.siapa.length === 1, `rumah ${r.no} punya ${r.siapa.length} cerita`);
  assert.ok(L.adaKhas(s, 'Lastri')); const t = L.kataKhas(s, 'Lastri'); assert.ok(t.startsWith('{ibu}')); assert.equal(L.kataKhas(s, 'Lastri'), null, 'hanya sekali'); assert.ok(L.kataKhas(s, 'Tasya').startsWith('{putri'), 'anak perempuan memakai suaranya sendiri'); assert.equal(L.kataKhas(s, 'Rizky'), null);
  assert.equal(new Set(Object.values(L.KHAS)).size, Object.keys(L.KHAS).length);
});
uji('ketuk rumah tahap 5: teman datang paling banyak sekali sehari, menurut jalannya Farel dan keakrabannya', () => {
  const L = M.Lanjut, s = { ...M.awalCerita(), day: 9, hour: 10, kenal: ['Rizky', 'Nabila', 'Dafa', 'Rangga'] }, siapa = (timbangan, akrab = {}) => { const h = {}; for (let day = 9; day < 209; day++) { const t = L.pilihTamu({ ...s, day, timbangan, akrab }, () => true); h[t] = (h[t] ?? 0) + 1; } return h; };
  assert.deepEqual(Object.keys(siapa(40)).sort(), ['Nabila', 'Rizky']); assert.ok(!('Rizky' in siapa(-40)) && 'Dafa' in siapa(-40)); assert.ok(siapa(40, { Nabila: 6 }).Nabila > siapa(40).Nabila, 'yang akrab lebih sering'); assert.equal(L.pilihTamu(s, () => false), null);
  let hari = 0; for (let day = 3; day < 203; day++) hari += +L.hariTamu({ ...s, day, hariIni: [] }); assert.ok(hari > 90 && hari < 150, 'kira-kira tiga hari dari lima: ' + hari); assert.ok(!L.hariTamu({ ...s, day: 2, hariIni: [] }) && !L.hariTamu({ ...s, hariIni: ['tamu'] })); assert.ok(L.jamTamu(10) && !L.jamTamu(5.5) && !L.jamTamu(18));
});
uji('ketuk rumah tahap 5: pekerjaan kecil ditawarkan pada jamnya dan hanya sampai selesai, simpanan lama tetap terbuka', () => {
  const L = M.Lanjut, s = { ...M.newState(), day: 4, hour: 14 }; assert.ok(L.bolehTawar(s, 'fahri') && L.bolehTawar(s, 'radio')); assert.ok(!L.bolehTawar({ ...s, hour: 9 }, 'fahri')); assert.ok(!L.bolehTawar({ ...s, day: 2 }, 'radio')); L.bereskan(s, 'fahri'); assert.ok(L.sudahBeres(s, 'fahri') && !L.bolehTawar(s, 'fahri'));
  const lama = JSON.parse(JSON.stringify(M.newState())), baca = (q) => { M.simpan(1, kaleng(q)); const b = M.buka(1); assert.equal(b.jenis, 'isi'); return b.data.s.akrab; }; delete lama.akrab; assert.deepEqual(baca(lama), {}); assert.deepEqual(baca({ ...lama, akrab: { Rizky: 3, x: 'y' } }), { Rizky: 3 });
});
uji('berbagi jajan: sekali sehari tiap orang, menambah keakraban dan bukan nama baik', () => {
  const B = M.Bagi, s = { ...M.newState(), day: 4, hour: 10, hariIni: [], akrab: {}, pilih: {} }, baik = s.timbangan; B.berbagi(s, 'Rizky', 'cilok'); B.berbagi(s, 'Rizky', 'cilok'); assert.equal(s.akrab.Rizky, 1); B.berbagi(s, 'Dafa', 'telurGulung'); assert.equal(s.akrab.Dafa, 2, 'kesukaannya dihitung dua'); assert.equal(s.timbangan, baik);
  for (const t of B.TEMAN_BAGI) for (let sisa = 2; sisa <= 5; sisa++) { const p = B.porsi(t, sisa); assert.ok(p >= 1 && p < sisa, `${t} ${sisa}`); } assert.equal(B.porsi('Dafa', 5), 4); assert.equal(B.porsi('Rangga', 5), 3); assert.equal(B.porsi('Ilham', 5), 2);
  assert.equal(B.dariTas([{ n: 'cilok', sisa: 1 }, { n: 'siomay', sisa: 1 }], 'Rizky'), 1); assert.equal(B.dariTas([{ n: 'cilok', sisa: 0.4 }], 'Rizky'), -1); assert.equal(B.dariTas([], 'Dafa'), -1);
});
uji('berbagi jajan: Nabila selalu gantian besoknya, yang akrab menyapa duluan sekali sehari', () => {
  const B = M.Bagi, s = { ...M.newState(), day: 4, hour: 10, hariIni: [], akrab: {}, pilih: {} }; B.berbagi(s, 'Nabila', 'cilok'); assert.equal(B.mentraktir(s, 'Nabila'), null); s.day = 5; s.hariIni = []; assert.equal(B.mentraktir(s, 'Nabila'), 'gulali'); B.ditraktir(s, 'Nabila'); assert.equal(B.mentraktir(s, 'Nabila'), null); s.day = 6; s.hariIni = []; assert.equal(B.mentraktir(s, 'Nabila'), null, 'hanya sekali');
  assert.ok(!B.menyapaDuluan(s, 'Rangga')); s.akrab.Rangga = 2; assert.ok(B.menyapaDuluan(s, 'Rangga')); B.sudahMenyapa(s, 'Rangga'); assert.ok(!B.menyapaDuluan(s, 'Rangga')); s.akrab.Rangga = 3; let n = 0; for (let day = 1; day <= 200; day++) n += +!!B.mentraktir({ ...s, day, hariIni: [] }, 'Rangga'); assert.ok(n > 40 && n < 100, 'kadang-kadang: ' + n);
  assert.equal(B.kataAnak('Ilham'), '{anak}Makasih, Bang!'); for (const t of B.SEMUA_BERBAGI()) assert.ok(!t.includes('—'));
});
uji('obrolan yang terdengar saat lewat: suaranya cocok dengan orangnya, sekali sehari, dan kabar Farel menurut jalannya', () => {
  const O = M.Lewat, s = { ...M.newState(), day: 4, hour: 15.2, hariIni: [] }, jenis = (k, a, b) => { const q = O.OBROLAN_WARGA[k.i]; return k.balik ? [q.b, q.a] : [q.a, q.b]; };
  for (let n = 0; n < 2; n++) { const k = O.pilihObrolanWarga(s, 'Slamet', 'Warno'); assert.deepEqual(jenis(k), ['bapak', 'bapak']); O.sudahDengar(s, k.i); } assert.equal(O.pilihObrolanWarga(s, 'Slamet', 'Warno'), null, 'habis untuk hari ini');
  for (const [a, b, mau] of [['Slamet', 'Ilham', ['bapak', 'anak']], ['Ilham', 'Slamet', ['anak', 'bapak']]]) assert.deepEqual(jenis(O.pilihObrolanWarga(s, a, b)), mau); assert.equal(O.pilihObrolanWarga(s, 'Tasya', 'Ilham'), null, 'anak perempuan tidak memakai suara anak laki-laki');
  const jujur = { ...s, timbangan: 60 }, geng = { ...s, timbangan: -60 }, biasa = { ...s, timbangan: 0, kabar: [] }; for (const [q, arah] of [[jujur, 'jujur'], [geng, 'geng']]) for (const [a, b] of [['Narti', 'Wati'], ['Wati', 'Narti']]) assert.equal(O.OBROLAN_WARGA[O.pilihObrolanWarga(q, a, b).i].arah, arah); assert.ok(!O.OBROLAN_WARGA[O.pilihObrolanWarga(biasa, 'Narti', 'Wati').i].arah); assert.ok(!O.OBROLAN_WARGA[O.pilihObrolanWarga(jujur, 'Lastri', 'Wartini').i].siapa);
});
console.log(process.exitCode ? '\nAda yang gagal.' : '\nMisi dan simpanan lolos pemeriksaan.');
