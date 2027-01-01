import { DESA, HOUSES, TEMPAT, diTapak, inGutter, walkHeight, type P2 } from '../world/layout';
import { dekatDi } from '../world/jalur.ts';
import { cariRute, lewatKering, rapatkan, sama, tepi } from './rute';
import type { Tempat, Tokoh } from './tokoh';

// Tokoh yang berganti tempat benar-benar berjalan ke sana lewat jalan kampung. Tanpa Three.js.
export interface Perjalanan { rute: P2[]; s: number; /** null = pulang, lalu masuk rumah. */ ke: Tempat | null; /** Lama menunggu di tepi jalan raya (detik). */ tunggu: number; laju: number; /** Baru pamit dari dalam rumah: tetap berjalan walau Farel belum keluar. */ pamit?: boolean }

const pintu = (nama: number): P2 => { const h = HOUSES[nama]; return diTapak(h, 0, h.d / 2 + 0.9); };
/** Nomor rumahnya di HOUSES. */
export const NOMOR: Partial<Record<Tokoh, number>> = { Rangga: 15, Dafa: 29, Rizky: 30, Nabila: 13, 'Pak RT': 12 };
/** Depan pintu rumah masing-masing. Yang tidak ada di sini tidak berjalan pulang: Mbah tinggal bersama Farel, dan Mas Yanto naik motornya. */
export const RUMAH: Partial<Record<Tokoh, P2>> = Object.fromEntries(Object.entries(NOMOR).map(([t, no]) => [t, pintu(no)]));
export const LAJU: Partial<Record<Tokoh, number>> = { Mbah: 1.3, 'Pak RT': 1.45 };

const jarak = (a: P2, b: P2) => Math.hypot(a.x - b.x, a.z - b.z), W = TEMPAT.warung;
const uvWarung = (p: P2) => { const dx = p.x - W.x, dz = p.z - W.z, s = Math.sin(W.rot), k = Math.cos(W.rot); return { u: dx * k - dz * s, v: dx * s + dz * k }; };
/** Di balik meja warung. Keluar masuknya hanya lewat bukaan di ujung kanan meja, tempat daun pintunya (world/rumahHidup.ts). */
export const diWarung = (p: P2) => { const { u, v } = uvWarung(p); return Math.abs(u) < 2.9 && v > -2.6 && v < 1.35; };
const CELAH: P2[] = [diTapak(W, 1.8, 0.35), diTapak(W, 1.8, 1.9)];
/** Di balik meja atau sedang di bukaannya. */
export const diBukaan = (p: P2) => { const { u, v } = uvWarung(p); return diWarung(p) || (Math.abs(u - 1.8) < 0.4 && v > 0 && v < 2); };
/** Titik bukaan yang harus dilalui dari `a` ke `b`; null = tidak keluar masuk warung. */
export function bukaanWarung(a: P2, b: P2): P2[] | null { const da = diWarung(a), db = diWarung(b); return da === db ? null : da ? [...CELAH] : [CELAH[1], CELAH[0]]; }
/** Selokan hanya dilangkahi di atas jembatannya: potongan rute yang jatuh ke dalam digeser ke samping sampai kena jembatan. */
const jatuh = (p: P2) => inGutter(p.x, p.z) && walkHeight(p.x, p.z) < -0.05;
function lewatJembatan(r: P2[]): P2[] {
  const U = [0, 0.2, 0.4, 0.6, 0.8, 1], di = (a: P2, b: P2, u: number): P2 => ({ x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u }), kering = (a: P2, b: P2) => !U.some((u) => jatuh(di(a, b, u)));
  for (let i = 1; i < r.length - 1; i++) {
    const basah = U.find((u) => jatuh(di(r[i], r[i + 1], u))); if (basah === undefined) continue;
    const q = di(r[i], r[i + 1], basah), a = r[i - 1], b = r[Math.min(r.length - 1, i + 2)], l = jarak(a, b) || 1, tx = (b.x - a.x) / l, tz = (b.z - a.z) / l;
    const tepi = (k: number, m: number): P2 => ({ x: q.x - tz * k + tx * m, z: q.z + tx * k + tz * m });
    for (let k = 0.3; k < 4; k += 0.3) {
      const s = [k, -k].find((v) => kering(tepi(v, -0.8), tepi(v, 0.8)) && kering(tepi(v, 0.8), r[Math.min(r.length - 1, i + 2)]) && kering(r[i - 1], tepi(v, -0.8))); if (s === undefined) continue;
      r.splice(i, i + 1 < r.length - 1 ? 2 : 1, tepi(s, -0.8), tepi(s, 0.8)); i += 2; break;
    }
  }
  return r;
}
/** Rute berjarak 1 m. `geser` mendorong satu titik keluar dari benda padat. */
export function rutePindah(a: P2, b: P2, geser: (p: P2) => unknown): P2[] {
  if (jarak(a, b) < 1.5 && !bukaanWarung(a, b)) return [{ x: a.x, z: a.z }, { x: b.x, z: b.z }]; // cuma selangkah: rutenya tetap harus punya dua titik
  const da = diWarung(a), db = diWarung(b); if (da && db) return sama([a, b]);
  const p = da ? CELAH[1] : a, q = db ? CELAH[1] : b, l = jarak(p, q), garis = sama([p, q]).map((t) => ({ ...t }));
  const lega = l < 30 && garis.every((t, i) => { if (!i || i === garis.length - 1) return true; const g = { ...t }; geser(g); return jarak(g, t) < 0.02 && !inGutter(t.x, t.z); });
  if (!lega && l < 9) for (const t of garis.slice(1, -1)) geser(t);
  const tengah = lega || l < 9 ? garis : cariRute(p, q);
  const r = sama([...(da ? [a, CELAH[0]] : []), ...tengah, ...(db ? [CELAH[0], b] : [])]).map((t) => ({ ...t })); r[r.length - 1] = { x: b.x, z: b.z }; const padat = (t: P2) => { if (diBukaan(t)) return false; const g = { ...t }; geser(g); return jarak(g, t) > 0.05; }; return rapatkan(lewatKering(lewatJembatan(r), (t) => padat(t)), (t) => padat(t) || tepi(t));
}
/** Sedang di badan jalan raya, bukan di tepinya. `s` = letaknya di sepanjang jalan. */
export function diJalanRaya(p: P2) { const d = dekatDi(DESA, p.x, p.z); return { s: d.s, di: d.jarak < DESA.lebar / 2 - 0.7 }; }
