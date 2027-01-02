import { giliran, sikap } from './kabar';
import type { GameState } from './state';
import { ber, suaraAsli } from './suaraOrang';
import { orangDari } from './warga';

// Obrolan dua warga yang terdengar saat Farel lewat: siapa yang bicara dan isinya. Tanpa Three.js.
type Jenis = 'ibu' | 'bapak' | 'anak';
export interface ObrolanWarga { a: Jenis; b: Jenis; /** Ucapan `a`, lalu jawaban `b`. */ kata: [string, string]; /** Hanya untuk dua orang ini. */ siapa?: [string, string]; /** Hanya kalau mereka sudah mendengar kabar Farel yang ini. */ arah?: 'jujur' | 'geng' }
export const OBROLAN_WARGA: ObrolanWarga[] = [
  { a: 'ibu', b: 'ibu', kata: ['Cabai naik lagi, Bu.', 'Iya. Sambalku sekarang isinya tomat semua.'] },
  { a: 'ibu', b: 'ibu', kata: ['Jemuranku ketukar lagi.', 'Pantas. Suamiku pulang pakai celana kependekan.'] },
  { a: 'bapak', b: 'ibu', kata: ['Ayam saya hilang satu.', 'Tadi ada yang goreng ayam, Pak. Tapi jangan curiga dulu.'] },
  { a: 'ibu', b: 'bapak', kata: ['Pak, pagarnya kapan dibetulkan?', 'Besok. Besoknya juga boleh.'] },
  { a: 'bapak', b: 'bapak', kata: ['Semalam ronda, siapa yang ketiduran?', 'Bukan saya. Saya cuma merem lama.'] },
  { a: 'bapak', b: 'bapak', kata: ['Radio saya cuma dapat satu siaran.', 'Saya dapat dua. Tapi barengan.'] },
  { a: 'anak', b: 'anak', kata: ['Tadi itu gol!', 'Bukan! Itu kena ayam dulu!'] },
  { a: 'anak', b: 'anak', kata: ['Aku kemarin lihat ular segede pohon.', 'Paling tali jemuran.'] },
  { a: 'ibu', b: 'anak', kata: ['Kamu sudah mandi belum?', 'Sudah. Kemarin.'] },
  { a: 'bapak', b: 'anak', kata: ['Bolanya jangan kena jemuran, ya.', 'Bukan aku, Pak. Bolanya yang mau.'] },
  { a: 'ibu', b: 'ibu', siapa: ['Narti', 'Wati'], arah: 'jujur', kata: ['Cucunya Mbah itu sopan, lho.', 'Iya. Ayamku saja disapa.'] },
  { a: 'ibu', b: 'ibu', siapa: ['Narti', 'Wati'], arah: 'geng', kata: ['Cucunya Mbah sekarang mainnya sama anak markas.', 'Sst, orangnya lewat.'] },
];
/** Mulai terdengar sejauh ini, tulisannya tampil sampai sejauh ini, dan berhenti kalau Farel sudah sejauh ini (m). */
export const DENGAR = { mulai: 7, tulisan: 8, henti: 15, /** Jeda sebelum obrolan berikutnya (detik). */ jeda: 25 };
const tanda = (i: number) => `dengar.${i}`, nama = (kunci: string) => orangDari(kunci)?.nama ?? kunci;
/** Obrolan untuk dua orang ini: yang khusus mereka dulu, dan tiap obrolan sekali sehari. Suaranya harus suara orangnya sendiri, jadi anak perempuan yang belum punya rekaman hanya bergerak. */
export function pilihObrolanWarga(s: GameState, a: string, b: string): { i: number; balik: boolean } | null {
  const ada: { i: number; balik: boolean; khusus: boolean }[] = []; OBROLAN_WARGA.forEach((o, i) => {
    if (s.hariIni.includes(tanda(i)) || (o.arah && sikap(s, a) !== o.arah)) return;
    for (const balik of [false, true]) { const [p, q] = balik ? [b, a] : [a, b]; if (suaraAsli(p) === o.a && suaraAsli(q) === o.b && (!o.siapa || (o.siapa[0] === nama(p) && o.siapa[1] === nama(q)))) return void ada.push({ i, balik, khusus: !!o.siapa }); }
  });
  const q = ada.filter((o) => o.khusus), dari = q.length ? q : ada; return dari.length ? dari[Math.floor(giliran(`dengar ${s.day} ${s.hariIni.length} ${nama(a)}`) * dari.length)] : null;
}
export const sudahDengar = (s: GameState, i: number) => { if (!s.hariIni.includes(tanda(i))) s.hariIni.push(tanda(i)); };
export const kataObrolan = (i: number, giliran: 0 | 1) => { const o = OBROLAN_WARGA[i]; return ber(giliran ? o.b : o.a, o.kata[giliran]); };
export const SEMUA_OBROLAN = () => OBROLAN_WARGA.flatMap((_, i) => [kataObrolan(i, 0), kataObrolan(i, 1)]);
