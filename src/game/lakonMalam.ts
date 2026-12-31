import { pointBlocked } from '../world/collision';
import { walkHeight, type P2 } from '../world/layout';
import type { Babak, Kamera, Lakon, P3 } from './sutradara';

// Kejadian malam: dicari Mbah, pulang telat, dijemput Mas Yanto, dan pertanyaan soal toples. Tempatnya di mana saja, jadi kameranya dicarikan yang tidak terhalang.
const maju = (a: P2, sudut: number, r: number): P2 => ({ x: a.x + Math.sin(sudut) * r, z: a.z + Math.cos(sudut) * r }), arah = (a: P2, b: P2) => Math.atan2(b.x - a.x, b.z - a.z), jarak = (a: P2, b: P2) => Math.hypot(a.x - b.x, a.z - b.z);
const naik = (q: P2, h: number): P3 => [q.x, walkHeight(q.x, q.z) + h, q.z];
/** Pencari kamera di sekitar `o`. Sudut 0 = arah `ke`. */
const juru = (o: P2, ke: number) => {
  const bebas = (a: number, r: number, y: number) => [0.3, 0.55, 0.8, 1].every((t) => { const q = maju(o, ke + a, r * t); return !pointBlocked(q.x, walkHeight(o.x, o.z) + 0.8 + (y - 0.8) * t, q.z); });
  return (r: number, y: number, sudut: number[], k: Omit<Kamera, 'dari' | 'ke' | 'lama'> & { lama?: number }): Kamera => {
    const calon = sudut.flatMap((a) => [a, -a]), a = calon.find((a) => bebas(a, r, y)) ?? calon[0]; return { lama: 4, ...k, dari: naik(maju(o, ke + a, r), y), ke: naik(maju(o, ke + a * 0.94, r * 0.9), y * 0.98) };
  };
};
/** Farel dan Mbah berhadapan. Mbah mendekat dulu kalau masih jauh. */
function berhadapan(farel: P2, mbah: P2) {
  const ke = arah(farel, mbah), di = jarak(farel, mbah) > 1.05 ? maju(farel, ke, 0.95) : { x: mbah.x, z: mbah.z }, kam = juru(farel, ke), tengah = naik(maju(farel, ke, 0.45), 1.05);
  // selama Mbah mendekat, keduanya masuk gambar
  const d = jarak(farel, mbah), jalan = jarak(di, mbah), laju = Math.max(1.3, Math.min(2.3, jalan / 2)), lebar = kam(2.4 + d * 0.45, 1.5, [1.35, 1.7, 1, 2.1, 0.7, 2.5], { lihat: naik(maju(farel, ke, d * 0.45), 1), lihatKe: tengah, fov: 46, lama: 2.6 });
  return {
    datang: (lama: number): Babak => ({ lama: Math.max(lama, jalan / laju + 0.5), kamera: lebar, isyarat: [{ siapa: 'Mbah', ke: di, laju }, { t: jalan / laju + 0.1, siapa: 'Mbah', hadap: farel }] }),
    dasar: { farel: { hadap: mbah }, pemeran: { Mbah: { x: mbah.x, z: mbah.z, yaw: ke + Math.PI } }, tinggal: ['Mbah'], potong: true } satisfies Omit<Lakon, 'babak'>, di,
    berdua: (lama = 4): Kamera => kam(2.7, 1.35, [1.35, 1.7, 1, 2.1, 0.7, 2.5], { lihat: tengah, fov: 42, lama }), mbah: (): Kamera => kam(0.85, 1.38, [2.5, 2.2, 1.9], { lihat: 'Mbah', naik: -0.08, fov: 42 }), farel: (): Kamera => kam(1.75, 1.12, [0.6, 0.75, 0.95, 1.2], { lihat: 'Farel', naik: -0.06, fov: 38, fovKe: 35 }),
  };
}
const peluk: Babak['isyarat'] = [{ t: 0.3, siapa: 'Mbah', klip: 'merendah', sentuh: { siapa: 'Farel', di: 'kepala' } }];
const kataTelat = (q: ReturnType<typeof berhadapan>, lagi: boolean): Babak[] => [
  { siapa: 'Farel', teks: 'Maaf, Mbah. Tadi keasyikan main.', jeda: 0.3, kamera: q.farel(), isyarat: [{ siapa: 'Farel', klip: 'tunduk', mood: 'sedih', lihat: null }, { siapa: 'Mbah', klip: null }] },
  { siapa: 'Mbah', teks: 'Mbah nggak marah, Le. Mbah cuma takut.', jeda: 0.7, kamera: q.mbah(), isyarat: [...peluk, { siapa: 'Mbah', mood: 'sedih' }, { t: 1.4, siapa: 'Farel', klip: null, lihat: 'Mbah' }] },
  ...(lagi ? [{ siapa: 'Mbah', teks: 'Makanannya udah dingin. Mbah angetin dulu.', jeda: 0.4, kamera: q.berdua(), isyarat: [{ siapa: 'Mbah', sentuh: null, klip: null, mood: 'biasa' }, { t: 1.8, siapa: 'Farel', klip: 'angguk' }] } as Babak] : [{ lama: 1.4, kamera: q.berdua(2), isyarat: [{ siapa: 'Farel', klip: 'angguk', mood: 'malu' }, { t: 0.5, siapa: 'Mbah', sentuh: null, klip: null, mood: 'senang' }] } as Babak]),
];
/** Mbah menemukan Farel. Cahaya senternya menyilaukan. */
export function ketemuSenter(farel: P2, mbah: P2, lagi: boolean): Lakon {
  const q = berhadapan(farel, mbah);
  return { ...q.dasar, awal: [{ siapa: 'Farel', klip: 'silau', mood: 'kaget' }, { siapa: 'Mbah', mood: 'kaget', lihat: 'Farel' }], babak: [
    { lama: 1.2, kamera: q.farel() }, q.datang(1), { siapa: 'Mbah', teks: 'Ya Allah, Le... Mbah cariin ke mana-mana.', jeda: 0.3, kamera: q.berdua(), isyarat: [{ siapa: 'Mbah', bawaKiri: 'senter' }, { t: 0.4, siapa: 'Farel', klip: null, mood: 'sedih', lihat: 'Mbah' }, { t: 0.9, siapa: 'Mbah', mood: 'sedih', hadap: farel }] }, ...kataTelat(q, lagi),
  ] };
}
/** Pulang sendiri, tapi sudah malam. Mbah bangkit dari bangku teras. */
export function pulangTelat(farel: P2, mbah: P2, lagi: boolean): Lakon {
  const q = berhadapan(farel, mbah);
  return { ...q.dasar, awal: [{ siapa: 'Farel', mood: 'malu', lihat: 'Mbah' }, { siapa: 'Mbah', mood: 'kaget', lihat: 'Farel' }], babak: [q.datang(1.6), ...kataTelat(q, lagi)] };
}
/** Malam sesudah hari toples: Mbah memegang toplesnya dan bertanya. */
export function tanyaToples(farel: P2, mbah: P2, bayar: boolean): Lakon {
  const q = berhadapan(farel, mbah), jempol: Babak = { lama: 2.6, kamera: q.farel(), isyarat: [{ siapa: 'Mbah', klip: null }, { siapa: 'Farel', klip: bayar ? 'garuk' : 'tunduk', mood: 'malu', lihat: bayar ? 'Mbah' : null }, { t: 1.3, siapa: 'Farel', klip: 'tunduk', lihat: null }] };
  return { ...q.dasar, awal: [{ siapa: 'Mbah', bawa: 'toples', lihat: 'Farel' }, { siapa: 'Farel', lihat: 'Mbah' }], babak: [
    q.datang(1.3),
    bayar ? { siapa: 'Mbah', teks: 'Aneh, Le. Permennya berkurang, tapi ada uang lima ratus di bawah toples.', jeda: 0.3, kamera: q.mbah(), isyarat: [{ siapa: 'Mbah', klip: 'pamer', mood: 'biasa' }, { t: 3.6, siapa: 'Mbah', klip: 'tertawa', mood: 'senang' }] }
      : { siapa: 'Mbah', teks: 'Permennya kok tinggal sedikit, ya, Le?', jeda: 0.3, kamera: q.mbah(), isyarat: [{ siapa: 'Mbah', klip: 'pamer', mood: 'biasa' }] },
    jempol, { lama: 1.6, kamera: q.berdua(2), isyarat: [{ siapa: 'Mbah', bawa: null, klip: null, mood: 'senang' }, { t: 0.2, siapa: 'Mbah', sentuh: { siapa: 'Farel', di: 'kepala' } }] },
  ] };
}
export interface Jemput { dari: P2; ke: P2; yaw: number }
/** Jalan masuk motor yang kosong dan rata, berhenti di samping Farel. */
export function jalanJemput(farel: P2): Jemput {
  const pilihan: Jemput[] = []; for (let i = 0; i < 16; i++) for (const s of [1, -1]) { const yaw = (i * Math.PI) / 8, ke = maju(farel, yaw + (s * Math.PI) / 2, 1.25); pilihan.push({ yaw, ke, dari: maju(ke, yaw + Math.PI, 7) }); }
  const tinggi = walkHeight(farel.x, farel.z), sisa = (q: Jemput) => { let n = 0; for (let r = -1; r <= 7; r += 0.5) { const p = maju(q.ke, q.yaw + Math.PI, r); if (pointBlocked(p.x, tinggi + 0.5, p.z, 0.5) || Math.abs(walkHeight(p.x, p.z) - tinggi) > 0.35) n++; } return n; };
  return pilihan.map((q) => [sisa(q), q] as const).sort((a, b) => a[0] - b[0])[0][1];
}
/** Jam sebelas malam: Mas Yanto berhenti di samping Farel dan menepuk jok. */
export function dijemput(farel: P2, j: Jemput): Lakon {
  const ke = arah(farel, j.ke), kam = juru(farel, ke), muka = juru(farel, arah(farel, j.dari)), datang = naik(j.dari, 0.9);
  return { farel: { hadap: j.dari }, pemeran: { 'Mas Yanto': { ...j.dari, yaw: j.yaw } }, tinggal: ['Mas Yanto'], potong: true, awal: [{ siapa: 'Farel', lihat: datang, mood: 'kaget' }, { siapa: 'Mas Yanto', lihat: 'Farel' }], babak: [
    { lama: 1.5, kamera: muka(1.8, 1.1, [0.55, 0.8, 1.1, 1.5], { lihat: 'Farel', naik: -0.05, fov: 40 }), isyarat: [{ siapa: 'Farel', klip: 'silau' }] },
    { lama: 1.5, kamera: kam(4, 1.5, [2.5, 2.1, 1.7, 2.9], { lihat: naik(j.ke, 0.9), fov: 46 }), isyarat: [{ siapa: 'Farel', klip: null, hadap: j.ke, lihat: 'Mas Yanto' }] },
    { siapa: 'Mas Yanto', teks: 'Ayo naik. Udah jam sebelas, Rel. Mbahmu belum tidur.', jeda: 0.2, kamera: kam(1.1, 1.3, [2.5, 2.1, 1.7], { lihat: 'Mas Yanto', naik: -0.1, fov: 42 }), isyarat: [{ siapa: 'Mas Yanto', mood: 'biasa' }, { t: 0.2, siapa: 'Mas Yanto', klip: 'tepukJok' }] },
    { lama: 1.9, kamera: kam(2.6, 1.3, [1.4, 1.8, 1, 2.2], { lihat: naik(maju(farel, ke, 0.5), 0.95), fov: 42 }), isyarat: [{ siapa: 'Farel', klip: 'tunduk', mood: 'malu', lihat: null }, { t: 1, siapa: 'Farel', klip: null, ke: maju(farel, ke, 0.4), laju: 0.8 }] },
  ] };
}
/** Untuk tools/cek-misi.mjs. */
export const SEMUA_MALAM = (): [string, Lakon][] => { const f = { x: 0, z: -34 }, m = { x: 2.5, z: -34 }; return [true, false].flatMap((b): [string, Lakon][] => [[`ketemuSenter ${b}`, ketemuSenter(f, m, b)], [`pulangTelat ${b}`, pulangTelat(f, m, b)], [`tanyaToples ${b}`, tanyaToples(f, m, b)]]).concat([['dijemput', dijemput(f, jalanJemput(f))]]); };
