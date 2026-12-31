import { DESA, JALUR, MELATI, padaJalan, type P2, inGutter, walkHeight } from '../world/layout';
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
/** Di lubang selokan yang terbuka, bukan di atas jembatan atau tutupnya. */
export const basah = (p: P2) => inGutter(p.x, p.z) && walkHeight(p.x, p.z) < -0.05;
const sepanjang = (a: P2, b: P2): P2[] => { const n = Math.max(1, Math.ceil(jarak(a, b) / 0.15)); return Array.from({ length: n + 1 }, (_, i) => ({ x: a.x + ((b.x - a.x) * i) / n, z: a.z + ((b.z - a.z) * i) / n })); };
/** Garis lurus dari `a` ke `b` melewati lubang selokan. */
export const terpotong = (a: P2, b: P2) => sepanjang(a, b).some(basah);
/** Di dalam lubang selokan atau di bibirnya. */
export const tepi = (p: P2) => basah(p) || [0.2, -0.2].some((d) => basah({ x: p.x + d, z: p.z }) || basah({ x: p.x, z: p.z + d }));
/** Bagian rute yang masuk selokan atau menembus benda padat diganti jalan memutar. */
export function lewatKering(r: P2[], padat: (p: P2) => boolean = () => false): P2[] {
  const n = r.length, putus = (i: number) => terpotong(r[i], r[i + 1]) || (i > 1 && i < r.length - 4 && (padat(r[i + 1]) || padat({ x: (r[i].x + r[i + 1].x) / 2, z: (r[i].z + r[i + 1].z) / 2 })));
  for (let kali = 0, dari = 0; kali < 12 && r.length < n * 3 + 40; kali++) {
    let i = dari; while (i < r.length - 1 && !putus(i)) i++; if (i >= r.length - 1) break;
    let akhir = i + 1; for (let k = i + 1; k < Math.min(r.length - 1, i + 9); k++) if (putus(k)) akhir = k + 1;
    let a = Math.max(0, i - 4), b = Math.min(r.length - 1, akhir + 4); const buruk = (p: P2) => tepi(p) || padat(p); while (a > 0 && buruk(r[a])) a--; while (b < r.length - 1 && buruk(r[b])) b++;
    const putar = sama([r[a], ...memutari(r[a], r[b], buruk)]); r = [...r.slice(0, a), ...putar, ...r.slice(b + 1)]; dari = a + putar.length - 1;
  }
  return r;
}
const jarak = (a: P2, b: P2) => Math.hypot(a.x - b.x, a.z - b.z);
/** Garis lurusnya bebas dari benda padat. */
export function bebas(a: P2, b: P2, padat: (p: P2) => boolean) { const n = Math.max(1, Math.ceil(jarak(a, b) / 0.12)); for (let i = 0; i <= n; i++) if (padat({ x: a.x + ((b.x - a.x) * i) / n, z: a.z + ((b.z - a.z) * i) / n })) return false; return true; }
const PETAK = 0.3;
/** Titik bebas terdekat dari `p`: yang duduk di bangku atau berdiri rapat di meja mulai dari sini. */
function lapang(p: P2, padat: (p: P2) => boolean, arah: P2): P2 { if (!padat(p)) return p; let t = p, m = Infinity; for (let r = 0.15; r <= 1.2 && m === Infinity; r += 0.15) for (let i = 0; i < 16; i++) { const q = { x: p.x + Math.sin(i / 2.546) * r, z: p.z + Math.cos(i / 2.546) * r }; if (!padat(q) && jarak(q, arah) < m) { m = jarak(q, arah); t = q; } } return t; }
/** Jalan lewat bukaan (gerbang, celah meja, sisi bangku) dari `a` ke `b` di petak halus, tanpa titik `a`. Null = memang tidak ada jalannya. */
export function lewatBukaan(a: P2, b: P2, padat: (p: P2) => boolean, lebih = 6): P2[] | null {
  if (bebas(a, b, padat)) return [{ ...b }]; const p = lapang(a, padat, b), q = lapang(b, padat, a), x0 = Math.min(p.x, q.x) - lebih, z0 = Math.min(p.z, q.z) - lebih, W = Math.ceil((Math.max(p.x, q.x) + lebih - x0) / PETAK) + 1, H = Math.ceil((Math.max(p.z, q.z) + lebih - z0) / PETAK) + 1;
  const di = (o: P2) => Math.round((o.x - x0) / PETAK) + Math.round((o.z - z0) / PETAK) * W, titik = (i: number): P2 => ({ x: x0 + (i % W) * PETAK, z: z0 + Math.floor(i / W) * PETAK }), dari = di(p), ke = di(q);
  const biaya = new Float32Array(W * H).fill(Infinity), asal = new Int32Array(W * H).fill(-1), keras = new Int8Array(W * H), selesai = new Uint8Array(W * H), T: number[] = [], N: number[] = [];
  const masuk = (t: number, n: number) => { let i = T.length; T.push(t); N.push(n); while (i) { const u = (i - 1) >> 1; if (T[u] <= t) break; T[i] = T[u]; N[i] = N[u]; i = u; } T[i] = t; N[i] = n; };
  const ambil = () => { const n = N[0], t = T.pop()!, m = N.pop()!, l = T.length; if (l) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= l) break; if (c + 1 < l && T[c + 1] < T[c]) c++; if (T[c] >= t) break; T[i] = T[c]; N[i] = N[c]; i = c; } T[i] = t; N[i] = m; } return n; };
  biaya[dari] = 0; masuk(0, dari);
  while (T.length) {
    const n = ambil(); if (n === ke) break; if (selesai[n]) continue; selesai[n] = 1; const x = n % W, z = Math.floor(n / W);
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const u = x + dx, v = z + dz, o = u + v * W; if ((!dx && !dz) || u < 0 || v < 0 || u >= W || v >= H || selesai[o]) continue; const c = biaya[n] + Math.hypot(dx, dz) * PETAK; if (c >= biaya[o]) continue;
      if (!keras[o]) keras[o] = o !== ke && padat(titik(o)) ? 2 : 1; if (keras[o] === 2 || !bebas(n === dari ? p : titik(n), o === ke ? q : titik(o), padat)) continue; biaya[o] = c; asal[o] = n; masuk(c + jarak(titik(o), q), o);
    }
  }
  if (asal[ke] < 0 && ke !== dari) return null;
  const r: P2[] = [q]; for (let n = asal[ke]; n >= 0 && n !== dari; n = asal[n]) r.unshift(titik(n)); r.unshift(p);
  const lurus: P2[] = [p]; for (let i = 0; i < r.length - 1; ) { let k = r.length - 1; while (k > i + 1 && !bebas(r[i], r[k], padat)) k--; lurus.push(r[k]); i = k; } // tali yang ditarik kencang
  if (p === a) lurus.shift(); if (q !== b) lurus.push({ ...b }); return lurus;
}
/** Bagian rute yang masih menembus benda padat, juga di dekat kedua ujungnya, diganti jalan lewat bukaannya. Jarak titiknya paling jauh 1 m. */
export function rapatkan(r: P2[], padat: (p: P2) => boolean): P2[] {
  const h: P2[] = [r[0]], akhir = r.length - 1; let i = 0;
  while (i < akhir) {
    if (bebas(r[i], r[i + 1], padat)) { h.push(r[++i]); continue; }
    let k = i + 1; while (k < akhir && (padat(r[k]) || !bebas(r[k], r[k + 1], padat))) k++; k = Math.min(akhir, k + 1); let a = i; while (a > 0 && (a > i - 2 || padat(r[a])) && h.length > 1) { a--; h.pop(); }
    const p = lewatBukaan(h[h.length - 1], r[k], padat); if (!p) h.push(...r.slice(a + 1, k + 1)); else for (const q of p) { const e = h[h.length - 1], n = Math.max(1, Math.ceil(jarak(e, q))); for (let m = 1; m <= n; m++) h.push({ x: e.x + ((q.x - e.x) * m) / n, z: e.z + ((q.z - e.z) * m) / n }); } i = k;
  }
  return h;
}

/** Titik-titik berjarak sekitar 1 m dari `a` ke `b`. `rapikan` menggeser titik yang mengenai benda padat. */
export function cariRute(a: P2, b: P2, rapikan?: (p: P2) => void, bahu = DESA.lebar / 2 - 0.2): P2[] {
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
  const titik: P2[] = [a, ...lewat.map((n) => { const p = padaJalan(n.j, n.j.s[n.i], n.j === DESA ? sisiDesa * bahu : n.j === MELATI ? -0.5 : 0); return { x: p.x, z: p.z }; }), b];
  // jarak sama, lalu dihaluskan supaya tidak berbelok patah
  let r = sama(titik); for (let k = 0; k < 3; k++) r = r.map((p, i) => (i < 1 || i > r.length - 2 ? p : rata(r.slice(Math.max(0, i - 2), i + 3))));
  r = sama(r).map((p) => ({ ...p })); for (const p of r.slice(3, -3)) keluarSelokan(p); if (rapikan) for (const p of r.slice(1, -1)) rapikan(p); return r;
}
/** Tikungan yang dihaluskan kadang memotong selokan: geser ke tepinya. */
function keluarSelokan(p: P2) { if (inGutter(p.x, p.z)) for (const r of [0.3, 0.5, 0.7, 0.9, 1.1]) for (let i = 0; i < 12; i++) { const x = p.x + Math.sin(i / 1.91) * r, z = p.z + Math.cos(i / 1.91) * r; if (!inGutter(x, z)) { p.x = x; p.z = z; return; } } }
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
/** Jalan memutari bangunan dari `a` ke `b`, di petak 1 m. Dipakai kalau tujuannya bisa di mana saja. */
export function memutari(a: P2, b: P2, terhalang: (p: P2) => boolean, lebih = 14): P2[] {
  const x0 = Math.floor(Math.min(a.x, b.x)) - lebih, z0 = Math.floor(Math.min(a.z, b.z)) - lebih, W = Math.ceil(Math.max(a.x, b.x)) + lebih - x0 + 1, H = Math.ceil(Math.max(a.z, b.z)) + lebih - z0 + 1;
  const di = (p: P2) => Math.round(p.x - x0) + Math.round(p.z - z0) * W, titik = (i: number): P2 => ({ x: x0 + (i % W), z: z0 + Math.floor(i / W) }), dari = di(a), ke = di(b);
  const biaya = new Float32Array(W * H).fill(Infinity), asal = new Int32Array(W * H).fill(-1), padat = new Int8Array(W * H), selesai = new Uint8Array(W * H), antre: [number, number][] = [[0, dari]]; biaya[dari] = 0;
  while (antre.length) {
    let m = 0; for (let i = 1; i < antre.length; i++) if (antre[i][0] < antre[m][0]) m = i;
    const n = antre[m][1]; antre[m] = antre[antre.length - 1]; antre.pop(); if (n === ke) break; if (selesai[n]) continue; selesai[n] = 1; const x = n % W, z = Math.floor(n / W);
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const u = x + dx, v = z + dz, q = u + v * W; if ((!dx && !dz) || u < 0 || v < 0 || u >= W || v >= H || selesai[q]) continue;
      if (!padat[q]) padat[q] = q !== ke && terhalang(titik(q)) ? 2 : 1; if (padat[q] === 2 || biaya[n] + 1 >= biaya[q]) continue;
      const s = titik(n), e = titik(q); if (q !== ke && [0.33, 0.66].some((t) => terhalang({ x: s.x + (e.x - s.x) * t, z: s.z + (e.z - s.z) * t }))) continue; // pagar tipis di antara dua petak
      const c = biaya[n] + Math.hypot(dx, dz) * (inGutter(x0 + u, z0 + v) ? 4 : 1); if (c < biaya[q]) { biaya[q] = c; asal[q] = n; antre.push([c + jarak(titik(q), b), q]); }
    }
  }
  let ujung = ke; if (ke !== dari && asal[ke] < 0) { let m = Infinity; for (let i = 0; i < selesai.length; i++) if (selesai[i] && jarak(titik(i), b) < m) { m = jarak(titik(i), b); ujung = i; } } // terkurung: sedekat mungkin
  const r: P2[] = [ujung === ke ? { x: b.x, z: b.z } : titik(ujung)]; for (let n = asal[ujung]; n >= 0 && n !== dari; n = asal[n]) r.unshift(titik(n)); return r;
}
