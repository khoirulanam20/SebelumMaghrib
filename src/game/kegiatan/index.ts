import type { NamaKegiatan } from '../misi';
import { ayam, sapu } from './halaman';
import type { Buat } from './jenis';
import { pancing } from './kali';
import { kelereng } from './kelereng';
import { dikejar, ojek, tendang } from './perjalanan';
import { jaga, permen } from './warung';

export const KEGIATAN: Record<NamaKegiatan, Buat> = { ojek, dikejar, tendang, sapu, ayam, jaga, pancing, kelereng, permen };
export type { Dunia, Kegiatan, Orang } from './jenis';
