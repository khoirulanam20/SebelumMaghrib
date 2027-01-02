import { hemat } from '../render/kualitas';
import type { Joint } from './rig';

type V3 = [number, number, number];
type Sisi = 'L' | 'R';
/** Dari siku ke tengah genggaman saat lengan menggantung (sisi kiri), menurut ukuran di tools/blender/anak.py dan dewasa.py. */
export const GENGGAMAN: Record<'anak' | 'dewasa', V3> = { anak: [0.02, -0.173, 0.026], dewasa: [0.0075, -0.252, 0.032] };

export type BentukTangan = 'santai' | 'genggam' | 'tunjuk' | 'jepit' | 'lambai' | 'kepal' | 'salam' | 'uang' | 'buku' | 'bukuGantung';
/** Putaran tulang jempol, telunjuk, dan tiga jari lainnya dari tangan santai (radian, sisi kiri). z negatif = menekuk ke telapak. Diukur dengan tools/cek-badan.mjs. */
type Jari3 = [jempol: V3, telunjuk: V3, jari: V3];
export const BENTUK: Record<BentukTangan, Jari3> = {
  santai: [[0, 0, 0], [0, 0, 0], [0, 0, 0]],
  genggam: [[-0.63, -1.05, -0.02], [0, 0, -0.55], [0, 0, -0.55]],
  tunjuk: [[0.16, 0, 0.11], [0, 0, 0.7], [0, 0, -1.15]],
  jepit: [[0.18, -0.01, 0.04], [0, 0, -0.4], [0, 0, 0]],
  lambai: [[-0.35, 0, 0.2], [0, 0, 0.75], [0, 0, 0.75]],
  kepal: [[0.16, 0, 0.11], [0, 0, -1.15], [0, 0, -1.15]],
  // telapaknya rata, jempolnya melewati punggung tangan lawannya
  salam: [[0, 0.1, 0.1], [0, 0, 0.3], [0, 0, 0.3]],
  // jempol di satu muka, empat jari di muka lainnya. Pasangan letak bendanya ada di PEGANG
  uang: [[0.24, -0.03, -0.07], [0, 0, -0.35], [0, 0, -0.37]],
  buku: [[-0.46, -0.09, 0.05], [0, 0, -0.02], [0, 0, 0.07]],
  bukuGantung: [[-0.62, -0.7, 0.05], [0, 0, 0.08], [0, 0, 0.11]],
};
/** Tangan dewasa lebih panjang, jadi jarinya menutup lebih jauh. */
const DEWASA: Partial<Record<BentukTangan, Jari3>> = {
  uang: [[0.18, 0, -0.01], [0, 0, -0.22], [0, 0, -0.27]], buku: [[-0.28, 0.47, 0.34], [0, 0, -1.17], [0, 0, -1.07]], bukuGantung: [[-1.04, -0.22, -0.53], [0, 0, -0.53], [0, 0, -0.39]],
};
/** Letak benda pipih yang dijepit: titik tengahnya dari siku (sisi kiri), lalu putarannya (z, y, x) dari tegak lurus lengan. Dihitung bersama sudut jarinya dengan tools/cari-pegangan.mjs, supaya jarinya menyentuh tanpa tembus. */
export type Pipih = 'uang' | 'buku' | 'bukuGantung';
export const PEGANG: Record<Pipih, Record<'anak' | 'dewasa', { di: V3; putar: V3 }>> = {
  uang: { anak: { di: [-0.0369, -0.2043, 0.0784], putar: [0.15, 0.45, 0] }, dewasa: { di: [-0.0334, -0.2799, 0.0666], putar: [-0.08, 0.45, 0] } },
  buku: { anak: { di: [-0.033, -0.1978, 0.044], putar: [0, 0, 0] }, dewasa: { di: [-0.0489, -0.2028, 0.0545], putar: [-0.57, 0, -0.1] } },
  bukuGantung: { anak: { di: [-0.0133, -0.2249, 0.055], putar: [1.26, 0, 0] }, dewasa: { di: [-0.0349, -0.2638, 0.055], putar: [1.25, 0, -0.01] } },
};
const TULANG = ['jempol', 'telunjuk', 'jari'] as const;
/** Nama tulang jari di file model. */
export const tulangJari = (nama: string) => /^(jempol|telunjuk|jari)[LR]$/.test(nama);

/** Tiga tulang jari di tiap tangan. Sudutnya hanya dihitung selagi bentuk tangannya berubah. */
export class Jari {
  private kini: Record<Sisi, number[]> = { L: Array(9).fill(0), R: Array(9).fill(0) }; private diam: Record<Sisi, string> = { L: 'santai1', R: 'santai1' };
  constructor(private j: Record<string, Joint>) { for (const k of Object.values(j)) { k.bone.matrixAutoUpdate = false; k.bone.updateMatrix(); } }
  /** Gerakkan ke bentuk `b` sebanyak `k` (0 = santai, 1 = penuh). `kasar` = semua jari bersama dan langsung, untuk tokoh jauh dan grafis Irit. */
  atur(n: Sisi, b: BentukTangan, k: number, dt: number, kasar: boolean, dewasa = false) {
    if (kasar) { k = BENTUK[b][2][2] * k < -0.25 ? 1 : 0; b = k ? 'genggam' : 'santai'; }
    const tanda = b + (k || b === 'santai' ? k : 0) + kasar; if (this.diam[n] === tanda) return;
    const sudut = (dewasa && DEWASA[b]) || BENTUK[b], a = this.kini[n], s = n === 'L' ? 1 : -1, w = kasar ? 1 : 1 - Math.exp(-dt * 14); let sisa = 0;
    for (let i = 0; i < 9; i++) { const ke = sudut[(i / 3) | 0][i % 3] * k; a[i] += (ke - a[i]) * w; if (Math.abs(ke - a[i]) < 0.02) a[i] = ke; else sisa++; }
    TULANG.forEach((t, i) => { const q = this.j[t + n]; q.set(a[i * 3], a[i * 3 + 1] * s, a[i * 3 + 2] * s); q.bone.updateMatrix(); });
    this.diam[n] = sisa ? '' : tanda;
  }
}
/** Jari tokoh ini digerakkan bersama saja. */
export const jariKasar = (jauh: boolean) => jauh || hemat.pandang < 100;
/** Bentuk tangan selama sebuah klip diputar; yang tidak disebut tetap santai. Benda yang digenggam selalu menang. */
export const TANGAN_KLIP: Record<string, { L?: BentukTangan; R?: BentukTangan }> = {
  tunjuk: { R: 'tunjuk' }, telunjuk: { R: 'tunjuk' }, tunjukDada: { R: 'tunjuk' }, tunjukBelakang: { R: 'kepal' }, lambai: { R: 'lambai' }, rentang: { L: 'lambai', R: 'lambai' }, sorak: { L: 'kepal', R: 'kepal' },
  hitungUang: { L: 'jepit', R: 'jepit' }, menulis: { R: 'jepit' }, siul: { R: 'jepit' }, salaman: { R: 'salam' }, salamanRendah: { R: 'salam' }, memompa: { L: 'genggam', R: 'genggam' }, taliTas: { L: 'genggam', R: 'genggam' }, pinggang: { L: 'kepal', R: 'kepal' }, kecut: { L: 'lambai', R: 'lambai' }, ketuk: { R: 'kepal' }, jinjing: { L: 'genggam' }, kipasTangan: { R: 'lambai' },
};
