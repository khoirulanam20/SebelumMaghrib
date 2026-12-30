// Data peta murni (tanpa Three.js), supaya nanti bisa dipakai server multiplayer juga.
// Satuan meter. +x = timur (arah kota), +z = selatan.
import gang from './gang.json';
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

export type HouseKind = 'rumah' | 'rumah_a' | 'rumah_a2' | 'rumah_b' | 'rumah_b2' | 'rumah_c';
export interface HouseDef { x: number; z: number; rot: number; kind: HouseKind }
export const BUDI = { x: -22, z: -42.6 };
const row = (z: number, rot: number, list: [number, HouseKind][]): HouseDef[] => list.map(([x, kind]) => ({ x, z, rot, kind }));
export const HOUSES: HouseDef[] = [
  ...row(-12.5, 0, [[-76, 'rumah_b'], [-58, 'rumah_a2'], [28, 'rumah_c']]),
  ...row(-24.5, Math.PI, [[-76, 'rumah_a'], [-58, 'rumah_c'], [-22, 'rumah_b'], [-5, 'rumah_a2'], [28, 'rumah_b2']]),
  ...row(-42.6, 0, [[-76, 'rumah_b2'], [-58, 'rumah_a'], [BUDI.x, 'rumah'], [-5, 'rumah_c'], [28, 'rumah_a2'], [44, 'rumah_b']]),
];

/** Gang melintang (z = GANG_Z) dengan selokan di sisi utara. Ukurannya dipakai juga oleh tools/blender/kampung.py. */
export const GANG_Z = -34;
export const GANGS = gang.melintang.map((g) => ({ ...g, covers: [...g.jembatan.map((x) => [x, 1.2]), ...g.papan.map(([x, w]) => [x, w / 2])] }));
export const LANES = gang.membujur;
/** Kolom dan baris tanah yang dilubangi untuk selokan. */
export const inGutter = (x: number, z: number) => z > -37 && z < -36 && GANGS.some((g) => x > g.x0 && x < g.x1);
function gutterHeight(x: number, z: number) {
  if (z <= -37 || z >= -36) return null;
  const g = GANGS.find((q) => x > q.x0 && x < q.x1);
  if (!g) return null;
  if (g.covers.some(([c, w]) => Math.abs(x - c) < w)) return 0.14;
  return Math.abs(z + 36.5) < 0.3 ? -0.28 : 0.1;
}
/** Halaman tanah di depan warung, rental, pos ronda, dan musala. */
export const PUBLIC_YARDS = [{ x: -13.5, z: -8.4, hw: 13, hd: 4.2 }, { x: -28, z: 8, hw: 3.4, hd: 3 }, { x: -58, z: 9, hw: 5.5, hd: 4.5 }];
/** Halaman rumah: tanah bersih, tanpa rumput dan pohon acak. */
export const inYard = (x: number, z: number) => (x > -29.4 && x < -14.8 && z > -53 && z < -31)
  || HOUSES.some((h) => Math.abs(x - h.x) < 5.2 && Math.abs(z - h.z) < 5) || PUBLIC_YARDS.some((q) => Math.abs(x - q.x) < q.hw && Math.abs(z - q.z) < q.hd) || (z > -39 && z < -30.5 && x > -88 && x < 60);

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
  ...HOUSES.flatMap((q) => [{ x: q.x, z: q.z, hw: 3.6, hd: 3.25, h: 0.3 }, { x: q.x, z: q.z + Math.cos(q.rot) * 3.5, hw: 0.85, hd: 0.27, h: 0.15 }]),
  { x: -5, z: -11.85, hw: 3.2, hd: 2.75, h: 0.18 }, { x: -22, z: -12, hw: 3.5, hd: 3.2, h: 0.2 },
  { x: -92, z: 20, hw: 14, hd: 4.5, h: 0.25 }, { x: -58, z: 15, hw: 4.45, hd: 4.45, h: 0.4 }, { x: -58, z: 10.35, hw: 1.5, hd: 0.2, h: 0.26 }, { x: -58, z: 10, hw: 1.5, hd: 0.18, h: 0.13 },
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
