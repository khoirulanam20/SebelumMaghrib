import { walkHeight, type P2 } from '../world/layout';
import type { Acara, Babak, Isyarat, Lakon, P3 } from './sutradara';

// Adegan sementara: kalimatnya lengkap, kameranya satu dan diam. Hapus berkas ini sesudah semua adegan hari 5 dan 6 disutradarai.
type Baris = [siapa: string, teks: string, /** Kamera untuk baris ini saja. */ dari?: P2];
export interface Rangka {
  farel: { di: P2; hadap: P2 }; pemeran: Lakon['pemeran']; /** Tempat kamera, setinggi 1,7 m. */ kamera: P2; kata: Baris[];
  /** Kelanjutan tiap pilihan. Nama opsinya sama dengan di cerita.ts. */ cabang?: Record<string, Baris[]>; /** Dilakukan kalau pemain lama tidak menjawab. */ tunggu?: Isyarat[];
  tembus?: boolean; sepi?: boolean; /** Kejadian di dunia pada babak terakhir. */ akhir?: Acara;
}
export function rangka(r: Rangka): Lakon {
  const titik = (p: P2): P3 => [p.x, walkHeight(p.x, p.z) + 1.7, p.z], babak = ([siapa, teks, dari]: Baris): Babak => ({ siapa, teks, jeda: 0.3, kamera: { dari: titik(dari ?? r.kamera), lihat: siapa, fov: 42, lama: 5 } });
  const semua = r.kata.map(babak); if (r.akhir) semua[semua.length - 1].acara = [[0.2, r.akhir]];
  if (r.cabang) semua.push({ pilih: true, kamera: { dari: titik(r.kamera), lihat: 'Farel', fov: 42, lama: 5 }, tunggu: r.tunggu ?? [] });
  return { farel: r.farel, langsung: true, potong: true, tembus: r.tembus, sepi: r.sepi, pemeran: r.pemeran, babak: semua, ...(r.cabang && { cabang: Object.fromEntries(Object.entries(r.cabang).map(([n, k]) => [n, k.map(babak)])) }) };
}
