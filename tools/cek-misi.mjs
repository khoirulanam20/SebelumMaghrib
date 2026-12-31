// Memeriksa misi dan simpanan tanpa browser. Pakai: npm run cek-misi
import { build } from 'rolldown';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const isi = new Map(); globalThis.localStorage = { getItem: (k) => isi.get(k) ?? null, setItem: (k, v) => void isi.set(k, v), removeItem: (k) => void isi.delete(k) };
const { output } = await build({ write: false, logLevel: 'silent', input: 'uji', platform: 'node', plugins: [{ name: 'uji', resolveId: (i) => (i === 'uji' ? '\0uji' : null), load: (i) => (i === '\0uji' ? `export * from ${JSON.stringify(process.cwd() + '/src/game/misi.ts')}; export { hasilMarkas } from ${JSON.stringify(process.cwd() + '/src/game/cerita.ts')}; export * from ${JSON.stringify(process.cwd() + '/src/game/state.ts')}; export { LAKON } from ${JSON.stringify(process.cwd() + '/src/game/lakon.ts')}; export { SEMUA_PEMBELI } from ${JSON.stringify(process.cwd() + '/src/game/lakonHari2.ts')}; export { depanToples, ketahuan, segenggam } from ${JSON.stringify(process.cwd() + '/src/game/lakonHari4.ts')}; export { SEMUA_MALAM } from ${JSON.stringify(process.cwd() + '/src/game/lakonMalam.ts')}; export { cariRute, lewatKering, terpotong } from ${JSON.stringify(process.cwd() + '/src/game/rute.ts')}; export { RUMAH, rutePindah } from ${JSON.stringify(process.cwd() + '/src/game/pindah.ts')}; export { LETAK, SEHARI_HARI } from ${JSON.stringify(process.cwd() + '/src/game/tokoh.ts')}; export { inGutter, tertutup, walkHeight } from ${JSON.stringify(process.cwd() + '/src/world/layout.ts')}; export * from ${JSON.stringify(process.cwd() + '/src/core/simpan.ts')}; export * from ${JSON.stringify(process.cwd() + '/src/game/aku.ts')}; export * from ${JSON.stringify(process.cwd() + '/src/game/timbangan.ts')}; export * from ${JSON.stringify(process.cwd() + '/src/game/kabar.ts')}; export { bagian, sampaiKe } from ${JSON.stringify(process.cwd() + '/src/dev/lompat.ts')}; export * from ${JSON.stringify(process.cwd() + '/src/game/hari.ts')}; export * from ${JSON.stringify(process.cwd() + '/src/dev/contoh.ts')};` : null) }] });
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
  assert.ok(m.bab ? M.BAB[m.bab] || id in M.CONTOH : m.tawaran, 'perlu bab atau tawaran');
  for (const [n, l] of Object.entries(m.langkah)) {
    assert.ok(l.bicara || l.tiba || l.kegiatan || l.selesai || l.lanjut, `${n}: tidak ada cara untuk maju`);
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
  while (M.babKini(s) || M.belumBeres(s).length || s.day < 5) {
    assert.ok(n++ < 80, 'tidak pernah tamat: ' + JSON.stringify([s.day, s.misi])); const id = M.berjalan(s)[0];
    if (!id) { const d = s.day; assert.ok(M.akhiriHari(s).maju); assert.equal(s.day, d + 1); assert.ok(s.buku[d], 'Buku Tulis kosong di hari ' + d); continue; }
    const hari = s.day; kerjakan(s, id, (k) => (k === 'jaga' ? uang : k === 'permen' ? permen : k === 'markas' ? (permen === 'tolak' ? 1 : 0) : 0)); if (id in s.tamat) jejak.push(`${hari}:${id}`);
  }
  return { s, jejak };
};
uji('hari 1 sampai 4 tamat berurutan, dengan Buku Tulis tiap malam', () => {
  const { s, jejak } = main('kembalikan', 'ambil');
  assert.deepEqual(jejak, ['1:turunBus', '1:anakKota', '2:pagiMbah', '3:temanPertama', '4:markas']); assert.equal(s.day, 5); assert.equal(new Set(Object.values(s.buku)).size, 4); assert.equal(M.ringkas(s).judul, 'Hari Bebas'); assert.equal(s.garam, false);
});
uji('tiga pilihan di markas berbeda akibatnya', () => {
  const h = ['ambil', 'bayar', 'tolak'].map((p) => main('kembalikan', p).s); assert.deepEqual(h.map(M.hasilMarkas), ['ambil', 'bayar', 'tolak']); for (const s of h) { s.day = 7; s.hour = 17; } assert.deepEqual(h.map((s) => M.sikap(s, 'Warga 1')), ['geng', 'seimbang', 'jujur']);
  for (const f of [(s) => M.catatan(s, 'markas'), (s) => s.buku[4]]) assert.equal(new Set(h.map(f)).size, 3);
});
uji('batal di warung sama dengan menolak', () => { const s = M.awalCerita(); s.tamat = { turunBus: 1, anakKota: 1, pagiMbah: 2, temanPertama: 3 }; s.day = 4; s.misi = { markas: 'permen' }; M.usai(s, 'markas', 'tolak'); assert.equal(M.hasilMarkas(s), 'tolak'); assert.equal(M.langkah(s, 'markas').tiba.adegan(s), 'setorTolak'); });
uji('dialog misi yang punya rekaman ditulis persis', () => {
  const semua = new Set(), kata = (k) => { if (Array.isArray(k)) for (const [, t] of k) semua.add(t); };
  for (const m of Object.values(M.MISI)) for (const l of Object.values(m.langkah)) for (const o of [l.tiba, ...Object.values(l.bicara ?? {})]) if (o) { for (const s of [main('kembalikan', 'ambil').s, main('simpan', 'bayar').s, main('simpan', 'tolak').s]) kata(M.ucap(o.kata, s)); if (o.pilih) { semua.add(o.pilih.tanya[1]); for (const q of Object.values(o.pilih.opsi)) kata(q.kata); } }
  const berkas = readdirSync('src/game', { recursive: true }).filter((f) => f.endsWith('.ts')).map((f) => readFileSync(`src/game/${f}`, 'utf8')).join('\n'), rekaman = JSON.parse(readFileSync('src/game/rekaman.json', 'utf8'));
  const perlu = Object.entries(rekaman).filter(([, k]) => /^[a-z_]+_0[1-5]_\d+$/.test(k) && !/_sq\d/.test(k)), nanti = ['mbah_03_06' /* diganti mbah_03_15 */, 'farel_04_04', 'rizky_04_07', 'rizky_04_08', 'rizky_04_09'] /* sudah direkam, dipakai mulai adegan hari 3 */, hilang = perlu.filter(([t, k]) => !nanti.includes(k) && !semua.has(t) && !berkas.includes(t)); assert.deepEqual(hilang.map(([, k]) => k), []);
});

console.log('Timbangan dan hari:');
uji('tombol J: semua bagian misi bisa dicapai, di hari yang benar', () => {
  for (const [id, m] of Object.entries(M.MISI)) if (m.bab) for (const [teks, l, h] of M.bagian(id)) { const s = M.sampaiKe(id, l, h); assert.equal(s.misi[id], l, teks); assert.equal(s.day, m.hari, teks); assert.equal(M.berjalan(s)[0], id, teks); }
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
  const s = { ...M.awalCerita(), day: 3, misi: { temanPertama: 'rizky' }, tamat: { turunBus: 1, anakKota: 1, pagiMbah: 2 } };
  s.hour = 12; assert.ok(M.letakTokoh(s, 'Rizky')); assert.ok(M.ringkas(s).di); s.hour = 18; assert.equal(M.letakTokoh(s, 'Rizky'), null); assert.equal(M.ringkas(s).di, null); assert.match(M.ringkas(s).tugas, /Rizky sudah pulang/); assert.ok(M.letakTokoh(s, 'Mbah'));
});

console.log('Adegan dan jalan bareng:');
const TOPLES = { depanToples: M.depanToples, ketahuan: M.ketahuan, segenggam: M.segenggam }, malam = new Set(M.SEMUA_MALAM().map(([n]) => n));
const semuaLangkah = Object.values(M.MISI).flatMap((m) => Object.values(m.langkah)), berekaman = JSON.parse(readFileSync('src/game/rekaman.json', 'utf8'));
for (const [n, l] of [...Object.entries(M.LAKON), ...M.SEMUA_PEMBELI(), ...Object.entries(TOPLES), ...M.SEMUA_MALAM()]) uji(`${n}: tokoh, pilihan, dan rekamannya lengkap`, () => {
  const ada = new Set(['Farel', ...Object.keys(l.pemeran), ...Object.keys(l.tamu ?? {})]), babak = [...l.babak, ...Object.values(l.cabang ?? {}).flat()]; assert.ok(l.babak[0].kamera, 'bidikan pertama tanpa kamera');
  for (const i of [...(l.awal ?? []), ...babak.flatMap((b) => [...(b.isyarat ?? []), ...(b.tunggu ?? [])])]) for (const o of [i.siapa].flat()) assert.ok(ada.has(o), `${o} tidak ada di adegan`);
  for (const b of babak) { if (b.teks) { assert.ok(b.teks in berekaman, `belum direkam: ${b.teks}`); assert.ok(b.mulut || ada.has(b.siapa), `${b.siapa} bicara tapi tidak ada`); } else assert.ok(b.lama || b.pilih, 'babak tanpa lama'); }
  if (n in TOPLES || malam.has(n)) return assert.deepEqual(Object.keys(l.cabang ?? {}).sort(), l.babak.at(-1).pilih ? ['ambil', 'bayar', 'tolak'] : []);
  if (!(n in M.LAKON)) return assert.equal(l.babak.at(-1).pilih, true); const opsi = semuaLangkah.filter((q) => q.tiba?.adegan === n).flatMap((q) => Object.keys(q.tiba.pilih?.opsi ?? {})); assert.equal(l.babak.filter((b) => b.pilih).length, opsi.length ? 1 : 0); assert.deepEqual(Object.keys(l.cabang ?? {}).sort(), opsi.sort(), 'kelanjutan pilihan tidak cocok dengan misinya');
});
uji('yang memandu jalan punya rute yang aman dan suara', () => {
  for (const { pandu: p } of semuaLangkah) if (p) {
    const r = M.lewatKering(M.cariRute(p.dari, p.ke), (q) => M.tertutup(q.x, q.z, 0.3)); assert.ok(r.length > 10); for (let i = 1; i < r.length; i++) assert.ok(!M.terpotong(r[i - 1], r[i]), `masuk selokan di ${r[i].x.toFixed(1)}, ${r[i].z.toFixed(1)}`); for (const q of r.slice(3, -3)) assert.ok(!M.tertutup(q.x, q.z), `rutenya menabrak di ${q.x.toFixed(1)}, ${q.z.toFixed(1)}`);
    for (const [, , t] of p.kata) assert.ok(t in berekaman, `belum direkam: ${t}`);
  }
});

uji('tokoh yang ganti tempat bisa berjalan ke sana', () => {
  const L = M.LETAK, tamat = { turunBus: 1, anakKota: 1, pagiMbah: 2, temanPertama: 3, markas: 4, permen: 4 }; let n = 0;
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
console.log(process.exitCode ? '\nAda yang gagal.' : '\nMisi dan simpanan lolos pemeriksaan.');
