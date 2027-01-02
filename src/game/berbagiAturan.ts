import { giliran } from './kabar';
import type { Teman } from './ketukAturan';
import type { GameState } from './state';
import { ber, suaraAsli } from './suaraOrang';
import type { Bekal, JajanTas } from './tas';
import { watakDari } from './warga';
import type { NamaJajan } from '../world/gerobak';

// Berbagi jajan: siapa yang mau, seberapa banyak, dan apa katanya. Menambah keakraban, bukan nama baik. Tanpa Three.js.
export const TEMAN_BAGI: Teman[] = ['Rangga', 'Dafa', 'Rizky', 'Nabila'];
export const SUKA: Record<Teman, NamaJajan> = { Rangga: 'bakso', Dafa: 'telurGulung', Rizky: 'siomay', Nabila: 'gulali' };
/** Yang dibawanya saat gantian mentraktir. Bakso tidak bisa dibawa-bawa. */
export const TRAKTIR: Record<Teman, JajanTas> = { Rangga: 'cilok', Dafa: 'telurGulung', Rizky: 'siomay', Nabila: 'gulali' };
/** Sesudah seakrab ini ia menyapa duluan, dan kadang gantian mentraktir. */
export const AKRAB = { menyapa: 2, mentraktir: 3 };

// ---------- kalimat ----------
export const KATA_FAREL = { teman: 'Nih, mau? Bagi dua, ya.', dewasa: 'Mau? Aku masih banyak.' };
export const KATA_BAGI: Record<Teman, { mau: string; habis: string; tolak: string; traktir: string; sapa: string }> = {
  Rangga: { mau: '{rangga}Nggak lapar, sih. Eh, yang ini gede.', habis: '{rangga}Lumayan. Besok beli lagi, ya.', tolak: '{rangga}Udah, Rel. Nanti aku jadi kayak Dafa.', traktir: '{rangga}Nih. Kebanyakan beli. Jangan geer.', sapa: 'Woi, Rel! Sini!' },
  Dafa: { mau: '{dafa}Mau, mau! Sini!', habis: '{dafa}Ini setengah, kan? Setengah versi aku.', tolak: '{dafa}Aku kenyang. Tumben, ya? Aku juga kaget.', traktir: '{dafa}Nih, buat kamu! Baru aku jilat sedikit.', sapa: '{dafa}Woi, Rel! Sini, sini!' },
  Rizky: { mau: '{rizky}Wah, boleh, Rel!', habis: '{rizky}Makasih, Rel. Aku sisain dikit buat umpan.', tolak: '{rizky}Perutku udah penuh, Rel. Ikannya aja.', traktir: '{rizky}Nih, Rel. Hari ini aku yang jajan.', sapa: 'Rel! Mancing, yuk!' },
  Nabila: { mau: '{nabila}Sebentar, dihitung dulu. Kamu separuh, aku separuh.', habis: '{nabila}Pas. Nggak ada yang rugi.', tolak: '{nabila}Tadi sudah. Jangan curang sama diri sendiri.', traktir: '{nabila}Kemarin kamu yang bagi. Ini, biar imbang.', sapa: 'Rel, sini bentar.' },
};
const ANAK = { jahil: 'Enak! Lagi, dong, Bang!', biasa: 'Makasih, Bang!' }, DEWASA = { ibu: '{ibu}Kamu habiskan saja, Nak. Ibu sudah kenyang.', bapak: '{bapak}Kamu habiskan saja, Le. Bapak sudah kenyang.' };
/** Kata anak kampung sesudah makan. Yang pendiam cuma tersenyum. */
export const kataAnak = (kunci: string): string | null => { const w = watakDari(kunci); return w === 'pendiam' ? null : ber(suaraAsli(kunci), ANAK[w === 'jahil' ? 'jahil' : 'biasa']); };
export const kataDewasa = (suara: 'ibu' | 'bapak') => DEWASA[suara];
export const SEMUA_BERBAGI = () => [...Object.values(KATA_FAREL), ...Object.values(KATA_BAGI).flatMap((q) => Object.values(q)), ...Object.values(DEWASA), ...['anak', 'putri', 'putrib', 'putric'].flatMap((k) => Object.values(ANAK).map((t) => `{${k}}${t}`))];

// ---------- aturan ----------
const ada = (s: GameState, q: string) => s.hariIni.includes(q), catat = (s: GameState, q: string) => { if (!ada(s, q)) s.hariIni.push(q); };
export const sudahBagi = (s: GameState, nama: string) => ada(s, `bagi.${nama}`);
/** Kedua kalinya di hari yang sama ia menolak dengan bercanda, sekali. Sesudah itu tidak ditawari lagi. */
export const sudahMenolak = (s: GameState, nama: string) => ada(s, `tolak.${nama}`);
export const menolak = (s: GameState, nama: string) => catat(s, `tolak.${nama}`);
/** Jajan di tas: Farel sudah bilang mau disimpan saja. */
export const disimpanSaja = (s: GameState, nama: string) => ada(s, `simpan.${nama}`);
export const simpanSaja = (s: GameState, nama: string) => catat(s, `simpan.${nama}`);
/** Jajan di tas yang dibagi: kesukaannya dulu, asal masih cukup untuk berdua. */
export function dariTas(bekal: Bekal[], t: Teman): number { const bisa = bekal.map((q, i) => ({ q, i })).filter(({ q }) => q.sisa > 0.55); return (bisa.find(({ q }) => q.n === SUKA[t]) ?? bisa[0])?.i ?? -1; }
/** Banyaknya gigitan untuk temannya, dari `sisa` yang ada. Selalu menyisakan paling sedikit satu untuk Farel. */
export const porsi = (siapa: string, sisa: number) => Math.max(1, Math.min(sisa - 1, siapa === 'Dafa' ? sisa - 1 : siapa === 'Rangga' ? Math.ceil(sisa / 2) : siapa === 'Nabila' ? Math.round(sisa / 2) : Math.floor(sisa / 2)));
/** Keakraban bertambah sekali sehari, dan dua kali lipat kalau jajannya kesukaannya. */
export function berbagi(s: GameState, nama: string, n: NamaJajan) { if (sudahBagi(s, nama)) return; catat(s, `bagi.${nama}`); s.akrab[nama] = (s.akrab[nama] ?? 0) + (SUKA[nama as Teman] === n ? 2 : 1); if (nama === 'Nabila') s.pilih['balas.Nabila'] = `${s.day}`; }
/** Ia membawakan jajan hari ini. Nabila selalu gantian sesudah dibagi, yang lain kadang-kadang kalau sudah akrab. */
export function mentraktir(s: GameState, t: Teman): JajanTas | null {
  if (sudahMentraktir(s, t)) return null; if (t === 'Nabila') { const h = +(s.pilih['balas.Nabila'] ?? NaN); return h < s.day ? TRAKTIR[t] : null; }
  return (s.akrab[t] ?? 0) >= AKRAB.mentraktir && !sudahBagi(s, t) && giliran(`traktir ${t} ${s.day}`) < 0.35 ? TRAKTIR[t] : null;
}
/** Yang baru memberi tidak ditawari balik di hari yang sama. */
export const sudahMentraktir = (s: GameState, t: Teman) => ada(s, `traktir.${t}`);
export function ditraktir(s: GameState, t: Teman) { catat(s, `traktir.${t}`); delete s.pilih[`balas.${t}`]; }
/** Sekali sehari teman yang akrab menyapa lebih dulu. */
export const menyapaDuluan = (s: GameState, t: Teman) => (s.akrab[t] ?? 0) >= AKRAB.menyapa && !ada(s, `sapa.${t}`);
export const sudahMenyapa = (s: GameState, t: Teman) => catat(s, `sapa.${t}`);
