import type { GameState } from './state';
import { geser, sekaliSehari } from './timbangan';
import { SENDIRI } from './kalimat';
import { ber, suaraDari, suaraWarga, type SuaraWarga } from './suaraOrang';
import { watakDari, type Orang, type Watak } from './warga';

// Sepeda Farel menabrak orang: seberapa keras, siapa yang sempat menghindar, dan akibatnya untuk nama baik. Tanpa Three.js.
/** `luput` = sempat menghindar. `dorong` = orangnya terdorong, Farel berhenti. `oleng` = terhuyung dan oleng. `jatuh` = keduanya jatuh. */
export type Benturan = 'luput' | 'dorong' | 'oleng' | 'jatuh';
/** Laju mendekat (m/detik) yang membuat oleng dan jatuh. Laju mengayuh biasa sepeda Farel belum membuat jatuh, mengebut membuat jatuh. */
export const KERAS = { oleng: 3, jatuh: 7 };
/** Umur anak kecil dan orang tua, yang selalu sempat menghindar. */
export const KECIL = 7, SEPUH = 60;
export interface Sasaran { /** null = tidak diketahui. */ umur: number | null; /** Tokoh cerita yang misinya sedang berjalan. */ bermisi: boolean; /** Sudah mendengar bel dan sempat minggir. */ dengar: boolean }
export const kebal = (o: Sasaran) => o.bermisi || (o.umur !== null && (o.umur <= KECIL || o.umur >= SEPUH));
export const benturan = (laju: number, o: Sasaran): Benturan => (kebal(o) || o.dengar ? 'luput' : laju >= KERAS.jatuh ? 'jatuh' : laju >= KERAS.oleng ? 'oleng' : 'dorong');

// ---------- bel ----------
/** Jauhnya bel terdengar, lebar jalur sepeda yang dikosongkan orang, dan lamanya ia ingat (m, m, detik). */
export const BEL = { jauh: 14, jalur: 1.15, ingat: 3.5 };
/** Orang di (dx, dz) dari sepeda yang melaju searah `yaw`: jarak di depan, dan jarak ke samping (kiri positif). */
export const diJalur = (dx: number, dz: number, yaw: number) => ({ maju: dx * Math.sin(yaw) + dz * Math.cos(yaw), samping: dx * Math.cos(yaw) - dz * Math.sin(yaw) });
export const dengarBel = (dx: number, dz: number, yaw: number) => { const { maju, samping } = diJalur(dx, dz, yaw); return maju > -0.5 && maju < BEL.jauh && Math.abs(samping) < BEL.jalur + maju * 0.12; };
/** Yang kebal menghindar sendiri kalau sepedanya akan sampai dalam waktu ini (detik). */
export const SEMPAT = 0.9;
export const akanKena = (dx: number, dz: number, yaw: number, laju: number) => { const { maju, samping } = diJalur(dx, dz, yaw); return maju > 0 && maju < 0.9 + laju * SEMPAT && Math.abs(samping) < 0.8; };

// ---------- nama baik ----------
/** Orang yang sama ditabrak sebanyak ini dalam sehari, atau siapa saja sebanyak `semua`, berarti sengaja. */
export const SENGAJA = { orang: 2, semua: 4 };
/** Paling banyak sekian kali sehari pergi begitu saja mengurangi nama baik. */
const JATAH_PERGI = 3;
const tanda = (kunci: string) => `tabrak:${kunci}`;
/** Catat tabrakan yang membuat orang terhuyung atau jatuh. Mengembalikan true kalau sudah terhitung sengaja. */
export function catatTabrak(s: GameState, kunci: string): boolean {
  s.hariIni.push(tanda(kunci)); const kena = s.hariIni.filter((q) => q.startsWith('tabrak:'));
  const sengaja = kena.filter((q) => q === tanda(kunci)).length >= SENGAJA.orang || kena.length >= SENGAJA.semua; if (sengaja) sekaliSehari(s, 'tabrakSengaja', -2); return sengaja;
}
/** Sesudah jatuh, Farel memilih. Minta maaf tidak mengubah apa-apa. */
export function sesudahJatuh(s: GameState, pilih: 'maaf' | 'pergi') { if (pilih === 'maaf') return; const n = s.hariIni.filter((q) => q === 'tabrakPergi').length; if (n < JATAH_PERGI) { s.hariIni.push('tabrakPergi'); geser(s, -1); } }

// ---------- kata-kata ----------
type Kata = { tegur: string; maaf: string; pergi: string };
const KATA: Record<Watak, Kata> = {
  pemarah: { tegur: 'Matamu ditaruh di mana?!', maaf: 'Maaf, maaf! Sakit, tahu! Lain kali pelan-pelan!', pergi: 'Heh! Malah kabur! Awas kamu, ya!' },
  tenang: { tegur: 'Pelan-pelan, ya. Untung nggak apa-apa.', maaf: 'Iya, nggak apa-apa. Yang penting hati-hati.', pergi: 'Lho, kok malah pergi?' },
  ramah: { tegur: 'Eh, hati-hati. Kamu nggak apa-apa?', maaf: 'Aku nggak apa-apa. Lututmu gimana? Lecet, nggak?', pergi: 'Hei, lututmu nggak apa-apa? Kok langsung pergi?' },
  cerewet: { tegur: 'Aduh! Bel dulu, dong! Kaget, kan!', maaf: 'Iya, dimaafkan. Tapi belnya dipakai, remnya juga dipakai!', pergi: 'Eh, eh! Main pergi saja! Nanti kuceritakan ke semua orang!' },
  pendiam: { tegur: 'Hm. Hati-hati.', maaf: 'Iya. Nggak apa-apa.', pergi: 'Hm.' },
  jahil: { tegur: 'Wah, mau balapan, ya?', maaf: 'Hehe, aman. Jatuhmu lebih lucu, kok!', pergi: 'Woi, pembalap! Finisnya bukan di sini!' },
  tegas: { tegur: 'Lihat ke depan kalau naik sepeda.', maaf: 'Ya sudah. Jangan diulangi, ya.', pergi: 'Berhenti dulu! Begitu caramu?' },
  penakut: { tegur: 'Aduh! Jantungku mau copot!', maaf: 'I-iya. Tapi jangan kencang-kencang lagi, ya.', pergi: 'Aduh... kok ditinggal?' },
};
export const kataTabrak = (w: Watak | null | undefined): Kata => KATA[w ?? 'tenang'];
/** Kata-kata orang ini dengan suaranya sendiri. `pergi` kosong = ia hanya menggeleng. */
export function kataDitabrak(kunci: string | null, sapa?: SuaraWarga): { aduh: string; tegur: string; maaf: string; pergi?: string } {
  const suara = suaraDari(kunci, sapa), umum = suaraWarga(kunci, sapa), q = kunci ? SENDIRI[kunci] : undefined, aduh = ber(q?.tegur ? suara : umum, 'Aduh!'); if (q) return { aduh, tegur: q.tegur ?? q.kena, maaf: q.maaf, pergi: q.pergi };
  const k = kataTabrak(kunci ? watakDari(kunci) : null); return { aduh, tegur: ber(umum, k.tegur), maaf: ber(umum, k.maaf), pergi: ber(umum, k.pergi) };
}
export const sasaran = (o: Orang | null, bermisi: boolean, dengar: boolean): Sasaran => ({ umur: o?.umur ?? null, bermisi, dengar });
