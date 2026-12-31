import type { NamaKegiatan } from '../misi';
import { ayam, sapu } from './halaman';
import { cariSepi } from './cariSepi';
import { jemuran } from './jemuran';
import type { Buat } from './jenis';
import { kejar } from './kejar';
import { belajar, betulkan } from './sepedaTua';
import { pancing } from './kali';
import { kelereng } from './kelereng';
import { latihan } from './latihan';
import { mainBola } from './mainBola';
import { dikejar, ojek, tendang } from './perjalanan';
import { tanding } from './tanding';
import { jaga, jagaRutin } from './jagaWarung';
import { permen } from './warung';
import { pungutJemuran } from './pungutJemuran';

export const KEGIATAN: Record<NamaKegiatan | 'mainBola', Buat> = { mainBola, ojek, dikejar, tendang, latihan, tanding, sapu, ayam, jaga, jagaRutin, pancing, kelereng, permen, betulkan, belajar, kejar, jemuran, cariSepi, pungutJemuran };
export type { Dunia, Kegiatan, Orang } from './jenis';
