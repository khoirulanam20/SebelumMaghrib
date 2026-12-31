import type { NamaKegiatan } from '../misi';
import { ayam, sapu } from './halaman';
import type { Buat } from './jenis';
import { pancing } from './kali';
import { kelereng } from './kelereng';
import { latihan } from './latihan';
import { dikejar, ojek, tendang } from './perjalanan';
import { tanding } from './tanding';
import { jaga, jagaRutin } from './jagaWarung';
import { permen } from './warung';

export const KEGIATAN: Record<NamaKegiatan, Buat> = { ojek, dikejar, tendang, latihan, tanding, sapu, ayam, jaga, jagaRutin, pancing, kelereng, permen };
export type { Dunia, Kegiatan, Orang } from './jenis';
