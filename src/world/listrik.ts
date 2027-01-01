// Jaringan listrik kampung: tiang di jalan kecil, tiang pipa di atap, dan kabel yang menyambung semuanya.
// Tiang gang dibuat gang.ts dan tiang jalan raya dibuat world.ts; keduanya mendaftar ke TIANG supaya rumah bisa menyambung ke sana.
import * as THREE from 'three';
import type { Builder } from './builder';
import { colliders } from './collision';
import * as L from './layout';
import * as P from './props';
import { simpang } from './jalan';
import { TIANG_LISTRIK } from './iklan';

/** Letak isolator semua tiang, satu daftar per jalur kabel. */
export const TIANG: { gantungan: THREE.Vector3[] }[][] = [];
export type Tegak = { x: number; z: number; rot: number };

/** Kabel melendut di antara dua titik dunia. Ujungnya tepat di titik itu. */
export function kabel(b: Builder, a: THREE.Vector3, c: THREE.Vector3, sag: number, ruas = 16) {
  const mx = (a.x + c.x) / 2, mz = (a.z + c.z) / 2, pts = Array.from({ length: 13 }, (_, i) => { const t = i / 12, p = a.clone().lerp(c, t); p.x -= mx; p.z -= mz; p.y -= sag * 4 * t * (1 - t); return p; });
  b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), ruas, 0.014, 4), 0x34373c, mx, 0, mz); // letaknya di tengah kabel, supaya masuk potongan peta yang benar
}
/** Isolator tiang jalan raya di sisi `s` (-1 atau 1). */
const pasak = (t: Tegak, s: number) => { const r = t.rot + Math.PI / 2, u = s * P.KABEL.samping; return new THREE.Vector3(t.x + 0.14 * Math.cos(r) + u * Math.sin(r), P.KABEL.tinggi, t.z - 0.14 * Math.sin(r) + u * Math.cos(r)); };
/** Arah dari tiang ke tepi jalan yang terdekat. */
const hadapJalan = (q: Tegak) => { let a = q.rot + Math.PI / 2, dekat = Infinity; for (const k of [1, -1]) { const s = q.rot + (k * Math.PI) / 2, d = L.tepiJalan(q.x + Math.sin(s) * 1.5, q.z + Math.cos(s) * 1.5); if (d < dekat) { dekat = d; a = s; } } return a; };
/** Deretan tiang beton dengan dua kabel dari isolator ke isolator, jadi tetap menempel di lengan tiang waktu jalannya menikung. */
export function deretTiang(b: Builder, tiang: Tegak[]) {
  tiang.forEach((q, i) => {
    TIANG_LISTRIK.push({ x: q.x, z: q.z, hadap: hadapJalan(q), r: 0.14 }); b.at(q.x, 0, q.z, q.rot + Math.PI / 2, () => P.pole(b, 0, 0));
    const o = tiang[i - 1]; if (!o) return;
    const searah = Math.cos(q.rot - o.rot) < 0 ? -1 : 1; for (const s of [-1, 1]) kabel(b, pasak(o, s * searah), pasak(q, s), 0.5);
  });
  TIANG.push(tiang.map((q) => ({ gantungan: [pasak(q, -1), pasak(q, 1)] })));
}

/** Tinggi atap di tempat tiang pipanya: `u`, `v` dari tengah bangunan. */
const ATAP: Record<string, [number, number, number]> = { warung: [2.2, 2, 3.8], rental: [2.4, -0.7, 4.93], pos: [0, 0, 3.48], musala: [2.6, -2.6, 4.68], balai: [0, -0.9, 5.52], sd: [0, -0.9, 5.04], tk: [0, -0.9, 4.97], puskesmas: [0, -0.9, 4.97], kud: [0, -0.9, 5.27], warnet: [0, -0.9, 4.93], engkong: [0, -0.9, 5.31] };
interface Titik { t: L.Tapak; atap: number; u: number; v: number }
const bangunan = (): Titik[] => [
  ...[...L.HOUSES, ...L.RUMAH_PASAR].map((t) => ({ t, u: 2.6, v: -0.9, atap: t.kind === 'rumah_c' ? 6.88 : 5.19 })),
  ...[...Object.entries(L.TEMPAT), ...Object.entries(L.PUSAT)].filter(([n]) => ATAP[n]).map(([n, t]) => { const [u, v, atap] = ATAP[n]; return { t, u, v, atap }; }),
];
const lendut = (jarak: number) => 0.1 + jarak * 0.018;

export function listrik(b: Builder) {
  // tiang di jalan kecil yang belum punya listrik
  const kena = (x: number, z: number, m: number) => colliders.some((c) => { const dx = x - c.x, dz = z - c.z, s = Math.sin(c.rot), k = Math.cos(c.rot); return Math.abs(dx * k - dz * s) < c.hw + m && Math.abs(dx * s + dz * k) < c.hd + m; });
  for (const nama of ['kebon', 'kidul', 'engkong']) {
    const j = L.JALUR.find((q) => q.nama === nama)!, deret: Tegak[] = [];
    for (let s = 12; s < j.panjang - 1; s += 25) {
      // digeser sedikit demi sedikit sampai ketemu tempat kosong di tepi jalan
      const calon = [0, 2, -2, 4, -4, 6, -6, 8, -8].flatMap((d) => [1, -1].map((o) => L.padaJalan(j, Math.max(1, Math.min(j.panjang - 1, s + d)), o * (j.lebar / 2 + 0.6))));
      const q = calon.find((c) => !kena(c.x, c.z, 0.5) && !L.tertutup(c.x, c.z, 0.8) && !simpang(j, c.x, c.z, 0.6) && !L.paddyCell(c.x, c.z) && L.keSaluran(c.x, c.z) > 1.6);
      if (q) deret.push(q);
    }
    deretTiang(b, deret);
  }

  const semua = bangunan();
  /** Kabel dari a ke c tidak boleh menembus atap bangunan di bawahnya. */
  const bebas = (a: THREE.Vector3, c: THREE.Vector3, kecuali: (Titik | undefined)[]) => {
    const sag = lendut(a.distanceTo(c));
    for (let i = 1; i < 24; i++) { const t = i / 24, p = a.clone().lerp(c, t), y = p.y - sag * 4 * t * (1 - t); for (const o of semua) if (!kecuali.includes(o) && y < o.atap + 0.4) { const q = L.keTapak(o.t, p.x, p.z); if (Math.abs(q.u) < o.t.w / 2 + 0.6 && Math.abs(q.v) < o.t.d / 2 + 0.6) return false; } }
    return true;
  };
  type Ujung = { p: THREE.Vector3; dari?: Titik };
  const sambung = (a: Ujung, c: Ujung) => kabel(b, a.p, c.p, lendut(a.p.distanceTo(c.p)), 10);
  // jalur-jalur tiang disambung satu sama lain di tiang yang paling dekat
  const tersambung: Ujung[] = TIANG[0].flatMap((t) => t.gantungan.map((p) => ({ p }))), sisa = TIANG.slice(1);
  const terdekat = (calon: Ujung[], batas: number) => {
    let best: [Ujung, Ujung] | null = null, d0 = batas;
    for (const c of calon) for (const a of tersambung) { const d = a.p.distanceTo(c.p); if (d < d0 && bebas(a.p, c.p, [a.dari, c.dari])) { d0 = d; best = [a, c]; } }
    return best as [Ujung, Ujung] | null;
  };
  while (sisa.length) {
    const pilihan = sisa.map((j, i) => ({ i, k: terdekat(j.flatMap((t) => t.gantungan.map((p) => ({ p }))), 60) })).filter((q) => q.k).sort((x, y) => x.k![0].p.distanceTo(x.k![1].p) - y.k![0].p.distanceTo(y.k![1].p))[0];
    if (!pilihan) { console.warn('Jalur tiang listrik tidak tersambung'); break; }
    sambung(...pilihan.k!); tersambung.push(...sisa.splice(pilihan.i, 1)[0].flatMap((t) => t.gantungan.map((p) => ({ p }))));
  }
  // tiap bangunan menyambung ke tiang atau ke rumah tetangga yang sudah menyala, mulai dari yang paling dekat
  const belum = new Set(semua);
  while (belum.size) {
    const calon: Ujung[] = [...belum].flatMap((q) => (q.u ? [-1, 1] : [1]).map((s) => { const p = L.diTapak(q.t, q.u * s, q.v); return { p: new THREE.Vector3(p.x, q.atap + 0.95, p.z), dari: q }; }));
    const k = terdekat(calon, 45); if (!k) { console.warn('Bangunan tanpa listrik', [...belum].map((q) => [q.t.x, q.t.z])); break; }
    const [a, c] = k, q = c.dari!; belum.delete(q); tersambung.push(c); sambung(a, c);
    // tiang pipa di atap: pipa, lengan pendek, dan isolator tempat kabelnya diikat
    b.at(c.p.x, 0, c.p.z, q.t.rot, () => { b.cyl(0.03, 0.03, 1.3, 0, q.atap - 0.4, 0, 0x8d9299, 7); b.box(0.24, 0.035, 0.035, 0, q.atap + 0.78, 0, 0x6f747b); b.cyl(0.05, 0.03, 0.09, 0, q.atap + 0.89, 0, 0x7a4630, 8); });
  }
}
