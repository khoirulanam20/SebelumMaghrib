import { newState, type GameState } from '../game/state';
import { BATAS } from '../game/timbangan';
import { bacaAku } from '../game/aku';
import { bisaDisimpan } from '../game/tas';
import { rapikanBantuan } from '../game/bantuanAturan';
import { BATANG_AWAL, MAKS_BAMBU, MAKS_LAYANGAN, rapikanLayangan } from '../game/layangAturan';
import { cariTazos } from '../game/tazosAturan';
import { MISI, segarkan } from '../game/misi';
import { rapikanUcap } from '../game/pilihan';
import { rapikanSampingan } from '../game/sampingan';
import { NAMA_RUANG, type NamaRuang } from '../world/layout';

// Tiga "kaleng biskuit" tempat progres disimpan. Tanpa Three.js.
export const KALENG = [1, 2, 3] as const;
export type Kaleng = (typeof KALENG)[number];
export interface Letak { x: number; z: number; yaw: number }
/** `roboh`: 1 = tergeletak ke kiri, -1 = ke kanan. */
export interface LetakSepeda extends Letak { roboh?: 1 | -1 }
export interface Simpanan {
  /** Kapan disimpan (ms) dan berapa detik sudah dimainkan. */
  waktu: number; lama: number;
  s: GameState; pemain: Letak; sepeda: LetakSepeda; naik: boolean;
  /** Letak sepeda warga, dan nomor yang sedang dinaiki (-1 = sepeda sendiri). Kosong di simpanan lama. */
  sepedaWarga: LetakSepeda[]; pinjam: number;
  /** Ruangan tempat pemain berada; null = di luar. */
  ruang: NamaRuang | null;
  /** Penanda buatan pemain di peta. */
  penanda: { x: number; z: number } | null;
}
export type Isi = { jenis: 'kosong' } | { jenis: 'isi'; data: Simpanan } | { jenis: 'rusak'; sebab: string }
  /** Dari sebelum cerita Chapter 1. Tidak bisa dilanjutkan, dan hanya hilang kalau pemain sendiri yang menghapus atau menimpanya. */
  | { jenis: 'lama'; sebab: string };

const VERSI = 3;
let rak = 'bocil.kaleng';
/** Pindah ke rak lain, supaya misi contoh tidak pernah menyentuh kaleng pemain. */
export const pakaiRak = (nama: string) => void (rak = nama);
const kunci = (k: Kaleng) => `${rak}.${k}`;
export function simpan(k: Kaleng, d: Simpanan): boolean {
  try { localStorage.setItem(kunci(k), JSON.stringify({ versi: VERSI, ...d })); return true; } catch { return false; }
}
export function hapus(k: Kaleng) { try { localStorage.removeItem(kunci(k)); } catch { /* penyimpanan diblokir: memang tidak ada isinya */ } }

export function buka(k: Kaleng): Isi {
  let teks: string | null = null;
  try { teks = localStorage.getItem(kunci(k)); } catch { /* penyimpanan diblokir */ }
  if (teks === null) return { jenis: 'kosong' };
  try {
    const d = JSON.parse(teks);
    if (typeof d.versi !== 'number') throw 0;
    if (d.versi > VERSI) return { jenis: 'rusak', sebab: 'Dibuat oleh versi game yang lebih baru' };
    if (d.versi < VERSI) return { jenis: 'lama', sebab: 'Cerita lama, tidak bisa dilanjutkan' };
    return { jenis: 'isi', data: { waktu: angka(d.waktu), lama: angka(d.lama), s: bacaState(d.s), pemain: letak(d.pemain), sepeda: letakSepeda(d.sepeda), naik: d.naik === true, sepedaWarga: Array.isArray(d.sepedaWarga) ? d.sepedaWarga.map(letakSepeda) : [], pinjam: Number.isInteger(d.pinjam) ? d.pinjam : -1, ruang: NAMA_RUANG.find((n) => n === d.ruang) ?? null, penanda: d.penanda ? { x: angka(d.penanda.x), z: angka(d.penanda.z) } : null } };
  } catch { return { jenis: 'rusak', sebab: 'Isinya rusak dan tidak bisa dibaca' }; }
}
/** Kaleng yang terakhir dimainkan. */
export function terakhir(): { k: Kaleng; data: Simpanan } | null {
  let t: { k: Kaleng; data: Simpanan } | null = null;
  for (const k of KALENG) { const i = buka(k); if (i.jenis === 'isi' && (!t || i.data.waktu > t.data.waktu)) t = { k, data: i.data }; }
  return t;
}

function angka(v: unknown): number { if (typeof v !== 'number' || !Number.isFinite(v)) throw 0; return v; }
const letak = (v: Letak): Letak => ({ x: angka(v.x), z: angka(v.z), yaw: angka(v.yaw) });
const letakSepeda = (v: LetakSepeda): LetakSepeda => (v.roboh === 1 || v.roboh === -1 ? { ...letak(v), roboh: v.roboh } : letak(v));
/** Isian yang bentuknya bukan angka, tulisan, atau ya/tidak: dibaca satu per satu. */
const KHUSUS = new Set(['aku', 'misi', 'tamat', 'pilih', 'hariIni', 'penentuan', 'buku', 'kabar', 'ajar', 'kenal', 'akrab', 'marah', 'ikan', 'bekal', 'tazos', 'bambu', 'bambuTebang', 'layangan', 'bantuan', 'sampingan']);
const PENENTUAN = ['', 'bela', 'ikut', 'netral', 'damai'] as const;
/** Isian yang belum ada di simpanan lama memakai nilai awal; isian yang salah jenis dianggap rusak. */
function bacaState(d: Record<string, unknown>): GameState {
  const awal = newState(), s = awal as unknown as Record<string, unknown>;
  for (const k of Object.keys(s)) {
    if (KHUSUS.has(k) || !(k in d)) continue;
    if (typeof d[k] !== typeof s[k]) throw 0;
    if (typeof d[k] === 'number') { const n = angka(d[k]), t = k.startsWith('timbangan'); if (n < (t ? -BATAS : 0) || (t && n > BATAS)) throw 0; } // hanya timbangan yang boleh negatif
    s[k] = d[k];
  }
  awal.aku = bacaAku(d.aku); // kaleng dari sebelum ada cermin: penampilan bawaan
  awal.misi = {};
  const isi = (v: unknown) => { if (!v || typeof v !== 'object' || Array.isArray(v)) throw 0; return Object.entries(v); };
  for (const [id, hari] of isi(d.tamat)) if (Object.hasOwn(MISI, id)) awal.tamat[id] = angka(hari);
  for (const [di, opsi] of isi(d.pilih ?? {})) if (typeof opsi === 'string') awal.pilih[di] = opsi;
  for (const [hari, kalimat] of isi(d.buku ?? {})) if (typeof kalimat === 'string') awal.buku[hari] = kalimat;
  for (const [n, kali] of isi(d.ajar ?? {})) if (typeof kali === 'number') awal.ajar[n] = angka(kali);
  if (Array.isArray(d.hariIni)) awal.hariIni = d.hariIni.filter((q) => typeof q === 'string');
  if (Array.isArray(d.kenal)) awal.kenal = d.kenal.filter((q) => typeof q === 'string'); // kosong di simpanan lama
  if (d.akrab && typeof d.akrab === 'object') for (const [n, v] of Object.entries(d.akrab)) if (typeof v === 'number' && v >= 0) awal.akrab[n] = angka(v); // belum ada di simpanan lama
  for (const [n, m] of Object.entries((d.marah ?? {}) as GameState['marah'])) if (m && typeof m === 'object' && !Array.isArray(d.marah)) awal.marah[n] = { kali: angka(m.kali), hari: angka(m.hari), sampai: angka(m.sampai), ...(m.dengar === true && { dengar: true }) };
  // ikan dulu hanya jumlah: dianggap berukuran sedang dan masih segar
  if (typeof d.ikan === 'number') awal.ikan = 's'.repeat(Math.max(0, Math.min(99, Math.floor(angka(d.ikan))))); else if (typeof d.ikan === 'string') awal.ikan = d.ikan.replace(/[^ksbKSB]/g, '');
  for (const [id, n] of isi(d.tazos ?? {})) if (cariTazos(id) && typeof n === 'number' && n >= 1) awal.tazos[id] = Math.floor(angka(n));
  if (typeof d.bambu === 'string') awal.bambu = d.bambu.replace(/[^mpt]/g, '').slice(0, MAKS_BAMBU);
  for (const [i, h] of isi(d.bambuTebang ?? {})) if (/^\d+$/.test(i) && +i < BATANG_AWAL.length && typeof h === 'number') awal.bambuTebang[i] = angka(h);
  if (Array.isArray(d.layangan)) awal.layangan = d.layangan.map(rapikanLayangan).filter((q) => q !== null).slice(0, MAKS_LAYANGAN);
  if (Array.isArray(d.bekal)) for (const b of d.bekal) if (b && bisaDisimpan(b.n)) awal.bekal.push({ n: b.n, sisa: Math.max(0.05, Math.min(1, angka(b.sisa))) });
  if (Array.isArray(d.kabar)) for (const k of d.kabar) if (k && typeof k.apa === 'string' && (k.arah === 'jujur' || k.arah === 'geng') && Array.isArray(k.tahu)) awal.kabar.push({ apa: k.apa, arah: k.arah, hari: angka(k.hari), jam: angka(k.jam), saksi: k.saksi === true, tahu: k.tahu.filter((q: unknown) => typeof q === 'string') });
  if (!('kelereng' in d) && awal.pilih['temanPertama.kelereng'] === 'menang') awal.kelereng = 3; // simpanan dari sebelum kelereng dihitung
  awal.bantuan = rapikanBantuan(d.bantuan); awal.sampingan = rapikanSampingan(d.sampingan); awal.ucap = rapikanUcap(d.ucap);
  awal.perut = Math.min(1, awal.perut); awal.tenaga = Math.min(1, awal.tenaga); awal.senang = Math.min(1, awal.senang);
  awal.penentuan = PENENTUAN.find((q) => q === d.penentuan) ?? '';
  if ((d.misi as Record<string, unknown> | undefined)?.utangYanto === 'yantoLewat') d.misi = { ...(d.misi as object), utangYanto: 'kejar' }; // adegan itu sudah menjadi awal kejarannya
  // dari sebelum ada misi keping gambar: yang sudah lewat hari 2 langsung punya bukunya
  { const m = (d.misi ?? {}) as Record<string, unknown>; if (!('kepingHilang' in awal.tamat) && !('kepingHilang' in m) && ('temanPertama' in awal.tamat || 'temanPertama' in m || ('pagiMbah' in awal.tamat && awal.day > awal.tamat.pagiMbah))) awal.tamat.kepingHilang = awal.tamat.pagiMbah ?? 2; }
  // langkah yang sudah tidak ada: ulangi misinya dari awal, daripada kalengnya tidak bisa dibuka
  for (const [id, l] of isi(d.misi)) if (Object.hasOwn(MISI, id) && !(id in awal.tamat)) awal.misi[id] = typeof l === 'string' && Object.hasOwn(MISI[id].langkah, l) ? l : Object.keys(MISI[id].langkah)[0];
  segarkan(awal);
  return awal;
}
