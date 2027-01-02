// Memeriksa bahwa semua yang diucapkan di game punya rekaman, dan semua rekaman benar-benar bisa keluar di game.
// Pakai: node tools/ucapan.mjs [daftar.json] (daftar tambahan berisi {kunci}, yaitu rekaman yang masih dikerjakan)
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'rolldown';

const AKAR = fileURLToPath(new URL('..', import.meta.url)).replace(/\\/g, '/');
const MODUL = { U: 'core/ucapan', P: 'game/pilihan', K: 'game/kalimat', W: 'game/warga', T: 'game/watak', B: 'game/tabrakOrang', J: 'game/kataJaga', A: 'game/warungAturan', N: 'game/bantuanAturan', O: 'game/suaraOrang', Q: 'game/ketukAturan', L: 'game/ketukLanjutAturan', G: 'game/berbagiAturan', D: 'game/obrolanAturan' };
async function muat() {
  const { output } = await build({ input: 'x', write: false, logLevel: 'silent', plugins: [{ name: 'x', resolveId: (i) => (i === 'x' ? '\0x' : null), load: (i) => (i === '\0x' ? Object.entries(MODUL).map(([n, f]) => `import * as ${n} from '${AKAR}src/${f}.ts';`).join('') + `export { ${Object.keys(MODUL)} };` : null) }], output: { format: 'esm' } });
  return import(`data:text/javascript;base64,${Buffer.from(output[0].code).toString('base64')}`);
}
/** Ucapan yang disusun dari tabel: kalimat ke tempat asalnya. */
function tersusun({ P, K, W, T, B, J, A, N, O, Q, L, G, D }) {
  const a = new Map(), isi = (dari, ...t) => { for (const q of t) if (q) a.set(q.split('‖')[0], a.get(q.split('‖')[0]) ?? dari); };
  isi('pilihan.ts', ...P.SEMUA_PILIHAN()); for (const [n, q] of Object.entries(K.SENDIRI)) isi(`SENDIRI ${n}`, ...Object.values(q));
  const orang = [...new Set([...W.SEMUA_WARGA.flatMap((o) => [o.nama, o.panggilan]), ...Object.values(T.PENJUAL), 'Mbah', 'Mbah Karso', 'Warga 0'])];
  for (const n of orang) {
    const w = W.watakDari(n) ?? 'tenang', s = O.suaraWarga(n), asli = O.suaraAsli(n), kata = (u, polos = []) => { for (const q of u) { const t = T.isiPanggilan(q, O.PANGGIL_FAREL[s]).teks; if (t) isi(`reaksi ${n}`, polos.includes(t) ? t : O.ber(asli, t)); } };
    for (const b of ['tabrak', 'bola', 'ganggu', 'jatuh']) kata(...T.tanggapanTokoh(n, w, b)); isi(`ditabrak ${n}`, ...Object.values(B.kataDitabrak(n))); if (n in K.SENDIRI) continue; // tokoh dan penjual tidak disapa lewat reaksiWarga.ts
    for (let k = 0; k < 24; k++) for (const c of ['jujur', 'seimbang', 'geng']) kata(T.jawabSapa(w, 'DASAR', k, c).filter((q) => q.teks !== 'DASAR')); kata([T.TERIMA_MAAF[w], { teks: T.KATA_DENGAR }]);
  }
  for (const s of ['ibu', 'bapak', 'anak', undefined]) isi('orang lewat', ...Object.values(B.kataDitabrak(null, s)));
  for (const p of A.PELANGGAN) { isi(`warung ${p.nama}`, ...J.SAAT_JAGA.map((q) => J.kataJaga(p.nama, q)), ...J.kataPesan(p.nama, false), ...J.kataPesan(p.nama, true)); }
  for (let benih = 1; benih < 40; benih++) for (const t of N.jadwal(benih, 40)) for (const n of t.siapa === 'KUD' ? N.PETUGAS_KUD : [t.siapa]) {
    isi(`bantuan ${n}`, ...['awal', 'lagi', 'boleh'].map((q) => N.kataBantuan(t, n, q)), N.kataPanggil(n, false), N.kataPanggil(n, true)); const q = t.kerja === 'kirim' ? N.kiriman(t) : null, u = q ? q.ke : n;
    isi(`bantuan ${u}`, N.kataBantuan(t, u, 'beres')); if (N.KATA[t.kerja].kurang && (!q || q.pecah)) isi(`bantuan ${u}`, N.kataBantuan(t, u, 'kurang'));
  }
  for (const h of W.HUNIAN) if (typeof h.no === 'number' && !h.kosong) isi('salah rumah', O.ber(O.suaraRumah(h.no), N.SALAH_RUMAH));
  for (const s of ['ibu', 'bapak', 'anak', 'putri', 'putrib', 'putric']) for (const m of N.MATA_ANGIN) isi('tanya jalan', N.kataArah(s, m, false), N.kataArah(s, m, true));
  isi('ketuk rumah', ...Q.SEMUA_KETUK());
  isi('ketuk lanjut', ...L.SEMUA_KETUK_LANJUT());
  isi('berbagi jajan', ...G.SEMUA_BERBAGI());
  isi('obrolan lewat', ...D.SEMUA_OBROLAN());
  return a;
}
// ---------- ucapan yang ditulis langsung ----------
const S = `'((?:[^'\\\\]|\\\\.)*)'`, DALAM = '(?:[^()]|\\((?:[^()]|\\([^()]*\\))*\\))*?';
const POLA = [`\\bteks: ${S}`, `\\bgumam\\(${DALAM}, ${S}`, `\\b(?:kata|bilang|aku|jawab)\\((?:[^,()']+, |'[^']*', )?${S}`, `\\bask\\((?:[A-Za-z.]+|'[^']+'), ${S}`, `\\[(?:'[A-Z][^']*'|O|nama|N), ${S}\\]`, `\\b(?:kata|tegur|maaf|tawar|minta|pas|salah|benar): ${S}`].map((p) => new RegExp(p, 'g'));
/** Hanya tulisan: layar, catatan barang, dan papan. */
const BUKAN = /^(dev\/|render\/|world\/iklan|game\/(tas|tazosAturan|ajar|peraga|lakon\w*|kegiatan\/(aduTazos|kelereng|layang|gendongAyam)|kalimat|watak|tabrakOrang|bantuan|bantuanAturan|kataJaga|ketukAturan|ketukLanjutAturan|berbagiAturan|obrolanAturan)\.ts$)/;
const TULISAN = new Set(['Katanya markas lagi kosong. Rangga nyari yang mau jaga.', 'Mengangguk pelan', 'Nggak mau', 'Tagih baik-baik', 'Baca keras-keras', 'Tolak uangnya', 'Terima uangnya', 'Bongkar di depan warga', 'Minta kelonggaran ke Mbah', 'Tulis sudah lunas', 'Harus dibayar sekarang', 'Diam saja', 'Mengaku', 'Tagihnya gimana, ya?', 'Uangnya diapain, ya?', 'Aku bilang apa, ya?', 'Mbah sudah ke warung. Habis sarapan nyusul, ya.', 'Rizky ngajak mancing. Katanya ada ikan gede.', 'Mbah Karso kehilangan kacamata.']);
function tertulis() {
  const a = new Map(), semua = new Set(); for (const f of readdirSync(`${AKAR}src`, { recursive: true }).map((q) => q.replace(/\\/g, '/')).filter((q) => q.endsWith('.ts'))) {
    const t = readFileSync(`${AKAR}src/${f}`, 'utf8'); if (!/^dev\//.test(f)) for (const m of t.matchAll(new RegExp(`${S}|"((?:[^"\\\\]|\\\\.)*)"`, 'g'))) semua.add((m[1] ?? m[2]).replace(/\\(['"])/g, '$1').split('‖')[0]);
    if (!/^dev\//.test(f)) for (const m of t.matchAll(/`([A-Z][^`$‖\n]+)‖/g)) a.set(m[1], f);
    if (!BUKAN.test(f)) for (const p of POLA) for (const m of t.matchAll(p)) if (/ |[.!?]$/.test(m[1]) && /[.!?]$/.test(m[1]) && !TULISAN.has(m[1])) a.set(m[1].split('‖')[0], f);
  } return { a, semua };
}
/** `bisu` = diucapkan di game tanpa rekaman, `mubazir` = direkam tetapi tidak pernah diucapkan. Rekaman cerita hari-hari yang belum dibuat tidak dihitung: kodenya bukan `_um_`. */
export async function periksaUcapan(rekaman = JSON.parse(readFileSync(`${AKAR}src/game/rekaman.json`, 'utf8')), tambahan = []) {
  const m = await muat(), susun = tersusun(m), { a, semua } = tertulis(), ada = new Set([...Object.keys(rekaman), ...tambahan]), lepas = (t) => t.replace(/^\{(\w+)\}/, '');
  /** Suara anak perempuan memakai kalimat anak: terpakai kalau kalimat anaknya terpakai, walau anak yang memakai suara itu belum tentu mengucapkannya. */
  const dariAnak = (t) => /^\{putri[bc]?\}/.test(t) && (susun.has(`{anak}${lepas(t)}`) || susun.has(lepas(t)) || semua.has(lepas(t)));
  const umum = (t) => /^\{(ibu|bapak|anak)\}/.test(t) && ada.has(lepas(t)), punya = (t) => ada.has(t) || umum(t) || !!m.U.kodeSuara(t), bisu = [...susun, ...a].filter(([t]) => !punya(t)).map(([t, dari]) => ({ teks: t, dari }));
  return { bisu, mubazir: [...ada].filter((t) => (!(t in rekaman) || rekaman[t].includes('_um_')) && !susun.has(t) && !dariAnak(t) && !a.has(t) && !semua.has(t) && !(!t.startsWith('{') && [...susun.keys()].some((q) => lepas(q) === t))), banyak: new Set([...susun.keys(), ...a.keys()]).size };
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const f = process.argv[2], { bisu, mubazir, banyak } = await periksaUcapan(undefined, f ? JSON.parse(readFileSync(f, 'utf8')).map((q) => q.kunci) : []);
  for (const q of bisu) console.log(`belum direkam (${q.dari}): ${q.teks}`); for (const t of mubazir) console.log(`tidak pernah diucapkan: ${t}`);
  console.log(`${banyak} ucapan, ${bisu.length} belum direkam, ${mubazir.length} tidak terpakai.`); process.exit(bisu.length ? 1 : 0);
}
