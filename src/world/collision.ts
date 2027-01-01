export interface Collider { x: number; z: number; hw: number; hd: number; rot: number; h: number; y0: number; /** Tinggi permukaan yang bisa dinaiki. */ atas?: number; /** Jaring gawang: menahan orang, tetapi bola punya aturannya sendiri di game/bola.ts. */ jaring?: boolean }
export const colliders: Collider[] = [];
let aktif = colliders;
/** Tiang yang tidak menahan orang, tetapi bisa menutupi Farel dari kamera (game/kameraMain.ts). */
export const tiangKamera: { x: number; z: number; r: number; h: number }[] = [];
/** Pakai tabrakan milik sebuah ruangan; null = kembali ke dunia luar. */
export const pakaiCollider = (daftar: Collider[] | null) => { aktif = daftar ?? colliders; };
/** Tabrakan yang sedang berlaku: dunia luar, atau ruangan yang dimasuki. */
export const colliderAktif = (): readonly Collider[] => aktif;

function local(c: Collider, x: number, z: number) {
  const dx = x - c.x, dz = z - c.z, s = Math.sin(c.rot), k = Math.cos(c.rot);
  return { x: k * dx - s * dz, z: s * dx + k * dz };
}

/** Selisih tinggi (m) yang masih dianggap berpijak di atas bangku. */
const PIJAK = 0.05;
/** Permukaan bangku di bawah kaki yang setinggi `kaki`; null = tidak ada. */
export function pijakan(x: number, z: number, kaki: number): number | null {
  let y: number | null = null;
  for (const c of aktif) { if (c.atas === undefined || kaki < c.atas - PIJAK || (y !== null && c.atas <= y)) continue; const l = local(c, x, z); if (Math.abs(l.x) < c.hw + 0.08 && Math.abs(l.z) < c.hd + 0.08) y = c.atas; }
  return y;
}
/** Dorong lingkaran keluar dari semua balok. Mengubah p langsung. `dasar` = sisi bawah lingkarannya: yang lebih rendah dari itu dilewati. `kaki` = tinggi telapak: bangku yang sudah di bawahnya tidak menghalangi. `maks` = dorongan terjauh dari bangku, supaya yang turun dari sana tidak terlempar. */
export function resolveCircle(p: { x: number; z: number }, r: number, kaki = -Infinity, maks = Infinity, dasar = -Infinity) {
  let hit = false;
  for (const c of aktif) {
    if (c.y0 > 1.2 || c.h < dasar || (c.jaring && dasar > -Infinity) || (c.atas !== undefined && kaki >= c.atas - PIJAK)) continue;
    const reach = c.hw + c.hd + r;
    if (Math.abs(p.x - c.x) > reach || Math.abs(p.z - c.z) > reach) continue;
    const l = local(c, p.x, p.z);
    const ox = c.hw + r - Math.abs(l.x), oz = c.hd + r - Math.abs(l.z);
    if (ox <= 0 || oz <= 0) continue;
    const cx = Math.max(-c.hw, Math.min(c.hw, l.x)), cz = Math.max(-c.hd, Math.min(c.hd, l.z));
    let nx = l.x, nz = l.z;
    const dx = l.x - cx, dz = l.z - cz, d = Math.hypot(dx, dz);
    if (d > 1e-5) {
      if (d >= r) continue;
      nx = cx + (dx / d) * r; nz = cz + (dz / d) * r;
    } else if (ox < oz) nx = Math.sign(l.x || 1) * (c.hw + r);
    else nz = Math.sign(l.z || 1) * (c.hd + r);
    const s = Math.sin(c.rot), k = Math.cos(c.rot);
    const kx = c.x + k * nx + s * nz - p.x, kz = c.z - s * nx + k * nz - p.z, q = c.atas === undefined ? 1 : Math.min(1, maks / (Math.hypot(kx, kz) || 1));
    p.x += kx * q; p.z += kz * q;
    hit = true;
  }
  return hit;
}

/** `lewatiTiang` = batang pohon dan tiang listrik juga tidak dihitung, karena kameranya menyamping sendiri. */
export function pointBlocked(x: number, y: number, z: number, pad = 0.25, lewatiTiang = false) {
  for (const c of aktif) {
    if (y > c.h + pad || y < c.y0 - pad) continue;
    if ((Math.min(c.hw, c.hd) < 0.3 && c.h < 4) || (lewatiTiang && Math.max(c.hw, c.hd) < 0.45)) continue; // pagar & tiang tidak menghalangi kamera
    const jauh = c.hw + c.hd + pad; if (Math.abs(x - c.x) > jauh || Math.abs(z - c.z) > jauh) continue;
    const l = local(c, x, z);
    if (Math.abs(l.x) < c.hw + pad && Math.abs(l.z) < c.hd + pad) return true;
  }
  return false;
}
