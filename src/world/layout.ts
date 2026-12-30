// Data peta murni (tanpa Three.js), supaya nanti bisa dipakai server multiplayer juga.
// Satuan meter. +x = timur (arah kota), +z = selatan.
export interface P2 { x: number; z: number }
export interface Paddy { x0: number; z0: number; nx: number; nz: number }

export const BOUNDS = { minX: -112, maxX: 334, minZ: -110, maxZ: 110 };
export const TERRAIN = { minX: -130, maxX: 350, minZ: -130, maxZ: 130 };
export const CITY_X = 192;
export const ROAD_HALF = 3.5;
export const CELL = 14;
export const PADDY_FLOOR = -0.38;
export const PADDY_WATER = -0.2;
export const RIVER_BED = -1.35;
export const RIVER_WATER = -0.75;

export const PADDIES: Paddy[] = [
  { x0: 14, z0: 14, nx: 3, nz: 5 },
  { x0: 96, z0: 10, nx: 6, nz: 5 },
  { x0: 96, z0: -81, nx: 6, nz: 5 },
];
/** Petak kosong berair: tempat kepiting. */
export const isFallow = (i: number, j: number) => (i + j) % 3 === 0;

export interface Strip { x: number; z: number; w: number; d: number; kind: 'aspal' | 'gang' }
export const ROADS: Strip[] = [
  { x: -30, z: 0, w: 190, d: 7, kind: 'aspal' },
  { x: 214, z: 0, w: 272, d: 7, kind: 'aspal' },
  { x: 300, z: 0, w: 7, d: 240, kind: 'aspal' },
  { x: 198, z: 0, w: 7, d: 240, kind: 'aspal' },
  { x: -40, z: -33, w: 4, d: 60, kind: 'gang' },
  { x: 10, z: -33, w: 4, d: 60, kind: 'gang' },
  { x: -14, z: -34, w: 146, d: 4, kind: 'gang' },
  { x: -20, z: 16, w: 4, d: 26, kind: 'gang' },
];

export const FIELD = { x: -30, z: 49, hw: 27, hd: 19 };
export const MALL = { x: 262, z: -40, hw: 30, hd: 18 };

export const PLACES = {
  rumah: { x: -21.4, z: -38.1 },
  ibu: { x: -19.4, z: -38 },
  warung: { x: -5, z: -7 },
  rental: { x: -22, z: -6.8 },
  udin: { x: -15, z: 31 },
  siti: { x: -8, z: -59 },
  tungku: { x: -10, z: -58 },
  halteKampung: { x: -12, z: 5.4 },
  halteKota: { x: 244, z: -6 },
  tokoMainan: { x: 244, z: -44 },
  sepeda: { x: -26.6, z: -39.4 },
} satisfies Record<string, P2>;

export const riverX = (z: number) => 72 + 6 * Math.sin(z * 0.03);
export const FISHING: P2[] = [-62, -24, 26, 58].map((z) => ({ x: riverX(z) - 6.2, z }));

export interface HouseDef { x: number; z: number; rot: number; wall: number; roof: number; seed: number; budi?: boolean }
const W = [0xf6e3a8, 0xa9dcc3, 0xf4b6a6, 0xb7d3f0, 0xf7f0dc, 0xd9c2ec, 0xf9cf8e];
const R = [0xc4552f, 0xb14a35, 0xa85a3a, 0xcc6a3c];
export const BUDI = { x: -22, z: -42.6 };
export const HOUSES: HouseDef[] = [];
{
  let n = 0;
  const put = (x: number, z: number, rot: number) => {
    HOUSES.push({ x, z, rot, wall: W[(n * 3) % W.length], roof: R[n % R.length], seed: n++ });
  };
  for (const x of [-76, -58, 28]) put(x, -12.5, 0);
  for (const x of [-76, -58, -22, -5, 28]) put(x, -24.5, Math.PI);
  for (const x of [-76, -58, -22, -5, 28, 44]) put(x, -43.5, 0);
  const h = HOUSES.find((q) => q.x === -22 && q.z === -43.5)!; h.z = BUDI.z; h.budi = true;
}
/** Potongan gang bergaya baru di depan rumah Budi, dengan selokan di sisi utara. */
export const GANG = { x: -23, z: -34, hw: 13, hd: 2 };
/** Papan semen di atas selokan: [x, setengah lebar]. */
const COVERS: [number, number][] = [[-22, 1.2], [-30, 0.45], [-29, 0.45], [-15, 0.45], [-11.4, 0.6]];
/** Kolom dan baris tanah yang dilubangi untuk selokan. */
export const inGutter = (x: number, z: number) => Math.abs(x - GANG.x) < GANG.hw && z > -37 && z < -36;
function gutterHeight(x: number, z: number) {
  if (!inGutter(x, z)) return null;
  if (COVERS.some(([c, w]) => Math.abs(x - c) < w)) return 0.14;
  return Math.abs(z + 36.5) < 0.3 ? -0.28 : 0.1;
}
/** Halaman rumah Budi: tanah bersih, tanpa rumput dan pohon acak. */
export const inYard = (x: number, z: number) => x > -29.4 && x < -14.8 && z > -53 && z < -31;

export function paddyCell(x: number, z: number) {
  for (const p of PADDIES) {
    const u = x - p.x0, v = z - p.z0;
    if (u >= 0 && v >= 0 && u <= p.nx * CELL + 1 && v <= p.nz * CELL + 1) {
      const cu = u % CELL, cv = v % CELL;
      const du = cu <= 1 ? 0 : Math.min(cu - 1, CELL - cu);
      const dv = cv <= 1 ? 0 : Math.min(cv - 1, CELL - cv);
      return { depth: Math.min(du, dv, 1), i: Math.floor(u / CELL), j: Math.floor(v / CELL) };
    }
  }
  return null;
}

/** Tinggi tanah asli (tanpa jembatan). */
export function terrainHeight(x: number, z: number) {
  const d = Math.abs(x - riverX(z));
  if (d < 9) {
    const t = Math.min(1, (9 - d) / 4);
    return RIVER_BED * t * t * (3 - 2 * t);
  }
  const c = paddyCell(x, z);
  return c ? PADDY_FLOOR * c.depth : 0;
}
export const onBridge = (x: number, z: number) => Math.abs(z) < 4.6 && Math.abs(x - 72) < 13;
/** Lantai yang lebih tinggi dari tanah: teras, jalan, mall. */
const FLOORS: { x: number; z: number; hw: number; hd: number; h: number }[] = [
  { x: BUDI.x, z: BUDI.z, hw: 3.6, hd: 3.25, h: 0.3 }, { x: BUDI.x, z: BUDI.z + 3.5, hw: 0.85, hd: 0.27, h: 0.15 },
  ...HOUSES.filter((q) => !q.budi).map((q) => ({ x: q.x, z: q.z, hw: 4.8, hd: 4.4, h: 0.21 })),
  { x: -5, z: -12, hw: 3.5, hd: 3.2, h: 0.18 }, { x: -22, z: -12, hw: 4, hd: 3.5, h: 0.18 },
  { x: -92, z: 20, hw: 14, hd: 4.5, h: 0.25 }, { x: -58, z: 15, hw: 6, hd: 6, h: 0.4 },
  { ...MALL, h: 0.1 },
  ...ROADS.map((q) => ({ x: q.x, z: q.z, hw: q.w / 2, hd: q.d / 2, h: 0.06 })),
];
/** Tinggi pijakan pemain. */
export function walkHeight(x: number, z: number) {
  if (onBridge(x, z)) return 0.08;
  const g = gutterHeight(x, z); if (g !== null) return g;
  for (const f of FLOORS) if (Math.abs(x - f.x) < f.hw && Math.abs(z - f.z) < f.hd) return f.h;
  return terrainHeight(x, z);
}
