import * as THREE from 'three';

type V3 = [number, number, number];
/** Dari siku ke tengah genggaman saat lengan menggantung (sisi kiri), menurut ukuran di tools/blender/anak.py dan dewasa.py. */
export const GENGGAMAN: Record<'anak' | 'dewasa', V3> = { anak: [0.03, -0.175, 0.026], dewasa: [0.019, -0.254, 0.032] };
/** Pergelangan orang dewasa dan anak, dan besar tangan dewasa terhadap tangan anak. */
const PERGELANGAN: Record<'anak' | 'dewasa', V3> = { anak: [0.25, 0.448, 0.012], dewasa: [0.252, 0.742, 0.012] }, BESAR = 1.14;
/** Buku jari dan ruas tengah di ukuran tangan anak: [x, y]. */
const BUKU = [0.25, 0.388], RUAS = [0.253, 0.365], TEKUK = [1.25, 1.5];
const halus = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Jari yang bisa menekuk. Modelnya tidak punya tulang jari, jadi titik jarinya sendiri yang dipindahkan, dan hanya saat genggamannya berubah. */
export class Jari {
  private sisi: Record<'L' | 'R', { i: number[]; pos: Float32Array; nor: Float32Array; k: number }>;
  private p: THREE.BufferAttribute; private n: THREE.BufferAttribute; private skala: number; private asal: V3;
  constructor(mesh: THREE.SkinnedMesh, dewasa: boolean) {
    const a = mesh.geometry.attributes, bones = mesh.skeleton.bones; this.p = a.position as THREE.BufferAttribute; this.n = a.normal as THREE.BufferAttribute;
    this.skala = dewasa ? BESAR : 1; this.asal = PERGELANGAN[dewasa ? 'dewasa' : 'anak'];
    const cari = (s: 'L' | 'R') => {
      const siku = bones.findIndex((b) => b.name === 'siku' + s), i: number[] = [];
      for (let v = 0; v < this.p.count; v++) {
        let w = 0; for (let q = 0; q < 4; q++) if (a.skinIndex.getComponent(v, q) === siku) w += a.skinWeight.getComponent(v, q);
        if (w < 0.5) continue; const [x, y, z] = this.anak(this.p.getX(v), this.p.getY(v), this.p.getZ(v));
        if (y < 0.4 && z < 0.057 && !(z > 0.047 && x < 0.238)) i.push(v); // selain jempol
      }
      return { i, pos: new Float32Array(i.flatMap((v) => [this.p.getX(v), this.p.getY(v), this.p.getZ(v)])), nor: new Float32Array(i.flatMap((v) => [this.n.getX(v), this.n.getY(v), this.n.getZ(v)])), k: 0 };
    };
    this.sisi = { L: cari('L'), R: cari('R') };
  }
  /** Titik di ukuran tangan kiri anak. */
  private anak(x: number, y: number, z: number): V3 { const o = this.asal, w = PERGELANGAN.anak, s = this.skala; return [(Math.abs(x) - o[0]) / s + w[0], (y - o[1]) / s + w[1], (z - o[2]) / s + w[2]]; }
  /** 0 = tangan terbuka, 1 = mengepal. */
  atur(n: 'L' | 'R', k: number) {
    const q = this.sisi[n]; if (Math.abs(k - q.k) < 1e-3 || !q.i.length) return; q.k = k; const s = n === 'L' ? 1 : -1, o = this.asal, w = PERGELANGAN.anak;
    q.i.forEach((v, i) => {
      let [x, y] = this.anak(q.pos[i * 3], q.pos[i * 3 + 1], 0); const asli = y;
      const putar = (c: number[], a: number) => { const C = Math.cos(a), S = Math.sin(a), dx = x - c[0], dy = y - c[1]; x = c[0] + dx * C + dy * S; y = c[1] - dx * S + dy * C; };
      const a1 = TEKUK[0] * k * halus(0.4, 0.378, asli), a2 = TEKUK[1] * k * halus(0.374, 0.354, asli); putar(RUAS, a2); putar(BUKU, a1);
      this.p.setXYZ(v, s * ((x - w[0]) * this.skala + o[0]), (y - w[1]) * this.skala + o[1], q.pos[i * 3 + 2]);
      const C = Math.cos(a1 + a2), S = Math.sin(a1 + a2), nx = q.nor[i * 3] * s, ny = q.nor[i * 3 + 1]; this.n.setXYZ(v, s * (nx * C + ny * S), -nx * S + ny * C, q.nor[i * 3 + 2]);
    });
    this.p.needsUpdate = this.n.needsUpdate = true;
  }
}
