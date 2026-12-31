import { DESA, JALUR, MELATI, padaJalan, type P2 } from '../world/layout';
import type { Jalur } from '../world/jalur';

// Mencari jalan kaki dari satu tempat ke tempat lain lewat jalan kampung. Tanpa Three.js.
/** Dua jalan dianggap bertemu kalau titiknya sedekat ini (m). */
const TEMU = 3.2;
interface Simpul { j: Jalur; i: number; x: number; z: number; ke: [Simpul, number][] }
let jaringan: Simpul[] | null = null;
function bangun() {
  if (jaringan) return jaringan; const semua: Simpul[] = [], petak = new Map<string, Simpul[]>(), kunci = (x: number, z: number) => `${Math.floor(x / TEMU)},${Math.floor(z / TEMU)}`;
  for (const j of JALUR) j.x.forEach((x, i) => {
    const n: Simpul = { j, i, x, z: j.z[i], ke: [] }, lalu = semua[semua.length - 1]; if (i && lalu) { const l = Math.hypot(n.x - lalu.x, n.z - lalu.z); n.ke.push([lalu, l]); lalu.ke.push([n, l]); }
    semua.push(n); const k = kunci(n.x, n.z); petak.set(k, [...(petak.get(k) ?? []), n]);
  });
  for (const n of semua) for (const dx of [-1, 0, 1]) for (const dz of [-1, 0, 1]) for (const m of petak.get(kunci(n.x + dx * TEMU, n.z + dz * TEMU)) ?? []) {
    const l = Math.hypot(n.x - m.x, n.z - m.z); if (m.j !== n.j && l < TEMU) n.ke.push([m, l]);
  }
  return (jaringan = semua);
}
const jarak = (a: P2, b: P2) => Math.hypot(a.x - b.x, a.z - b.z);

/** Titik-titik berjarak sekitar 1 m dari `a` ke `b`. `rapikan` menggeser titik yang mengenai benda padat. */
export function cariRute(a: P2, b: P2, rapikan?: (p: P2) => void): P2[] {
  const S = bangun(), dekat = (p: P2) => S.reduce((m, n) => (jarak(n, p) < jarak(m, p) ? n : m)), dari = dekat(a), ke = dekat(b);
  const biaya = new Map<Simpul, number>([[dari, 0]]), asal = new Map<Simpul, Simpul>(), antre = new Set([dari]), selesai = new Set<Simpul>();
  while (antre.size) {
    let n: Simpul | null = null, c = Infinity; for (const q of antre) { const f = biaya.get(q)! + jarak(q, ke); if (f < c) { c = f; n = q; } }
    if (!n || n === ke) break; antre.delete(n); selesai.add(n);
    for (const [m, l] of n.ke) { const q = biaya.get(n)! + l; if (!selesai.has(m) && q < (biaya.get(m) ?? Infinity)) { biaya.set(m, q); asal.set(m, n); antre.add(m); } }
  }
  const lewat: Simpul[] = []; for (let n: Simpul | undefined = ke; n; n = asal.get(n)) lewat.unshift(n);
  // di jalan raya desa berjalan di tepi, di sisi tujuannya; di Gang Melati menjauhi selokan
  const sisiDesa = (() => { const k = [...lewat].reverse().find((n) => n.j === DESA); if (!k) return 1; const p = padaJalan(DESA, DESA.s[k.i], 1); return jarak(p, b) < jarak(k, b) ? 1 : -1; })();
  const titik: P2[] = [a, ...lewat.map((n) => { const p = padaJalan(n.j, n.j.s[n.i], n.j === DESA ? sisiDesa * (DESA.lebar / 2 - 0.2) : n.j === MELATI ? -0.5 : 0); return { x: p.x, z: p.z }; }), b];
  // jarak sama, lalu dihaluskan supaya tidak berbelok patah
  let r = sama(titik); for (let k = 0; k < 3; k++) r = r.map((p, i) => (i < 1 || i > r.length - 2 ? p : rata(r.slice(Math.max(0, i - 2), i + 3))));
  r = sama(r).map((p) => ({ ...p })); if (rapikan) for (const p of r.slice(1, -1)) rapikan(p); return r;
}
const rata = (q: P2[]): P2 => ({ x: q.reduce((s, p) => s + p.x, 0) / q.length, z: q.reduce((s, p) => s + p.z, 0) / q.length });
export function sama(q: P2[]): P2[] {
  const r: P2[] = [q[0]]; let sisa = 1;
  for (let i = 1; i < q.length; i++) { const l = jarak(q[i - 1], q[i]); let t = sisa; for (; t <= l; t += 1) r.push({ x: q[i - 1].x + ((q[i].x - q[i - 1].x) * t) / l, z: q[i - 1].z + ((q[i].z - q[i - 1].z) * t) / l }); sisa = t - l; }
  const akhir = q[q.length - 1]; if (jarak(r[r.length - 1], akhir) > 0.3) r.push(akhir); return r;
}
/** Letak sepanjang rute (m) yang terdekat dari `p`, dan jaraknya. */
export function diRute(r: P2[], p: P2, dari = 0, sampai = r.length - 1) {
  let s = dari, d = Infinity; for (let i = Math.max(0, Math.floor(dari)); i <= Math.min(r.length - 1, Math.ceil(sampai)); i++) { const l = jarak(r[i], p); if (l < d) { d = l; s = i; } } return { s, d };
}
export function titikRute(r: P2[], s: number): P2 { const i = Math.max(0, Math.min(r.length - 2, Math.floor(s))), t = Math.max(0, Math.min(1, s - i)); return { x: r[i].x + (r[i + 1].x - r[i].x) * t, z: r[i].z + (r[i + 1].z - r[i].z) * t }; }
