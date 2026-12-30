export interface Collider { x: number; z: number; hw: number; hd: number; rot: number; h: number; y0: number }
export const colliders: Collider[] = [];
let aktif = colliders;
/** Pakai tabrakan milik sebuah ruangan; null = kembali ke dunia luar. */
export const pakaiCollider = (daftar: Collider[] | null) => { aktif = daftar ?? colliders; };

function local(c: Collider, x: number, z: number) {
  const dx = x - c.x, dz = z - c.z, s = Math.sin(c.rot), k = Math.cos(c.rot);
  return { x: k * dx - s * dz, z: s * dx + k * dz };
}

/** Dorong lingkaran keluar dari semua balok. Mengubah p langsung. */
export function resolveCircle(p: { x: number; z: number }, r: number) {
  let hit = false;
  for (const c of aktif) {
    if (c.y0 > 1.2) continue;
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
    p.x = c.x + k * nx + s * nz; p.z = c.z - s * nx + k * nz;
    hit = true;
  }
  return hit;
}

export function pointBlocked(x: number, y: number, z: number, pad = 0.25) {
  for (const c of aktif) {
    if (y > c.h + pad || y < c.y0 - pad) continue;
    if (Math.min(c.hw, c.hd) < 0.3 && c.h < 4) continue; // pagar & tiang tidak menghalangi kamera
    const l = local(c, x, z);
    if (Math.abs(l.x) < c.hw + pad && Math.abs(l.z) < c.hd + pad) return true;
  }
  return false;
}
