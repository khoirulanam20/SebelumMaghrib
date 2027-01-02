import { punyaGaco } from './kepingAturan';
import type { Player } from '../actors/player';
import { FIELD, PLACES, type P2 } from '../world/layout';
import type { Ball } from './bola';
import type { Npc } from './game';
import { sikapPakRt } from './kabar';
import { hasilMarkas, hasilPakRt, hasilYanto } from './cerita';
import { kataAcak } from './pilihan';
import type { Giliran, Sapaan } from './sapaan';
import { JAM, berizin } from './hari';
import type { GameState } from './state';
import { sekaliSehari } from './timbangan';
import { LETAK, type Tokoh } from './tokoh';

// Orang-orang menanggapi yang sudah Farel lakukan, tanpa menunggu disapa. Masing-masing paling banyak sekali sehari.
interface DuniaTanggapan { s: GameState; farel: Player; ball: Ball; sapaan: Sapaan; orang(t: Tokoh): Npc; /** Warga perempuan yang belanja di warung hari 2. */ pembeli(): Npc | undefined; /** Boleh berhenti sebentar untuk menanggapi. */ bebas(t: Tokoh): boolean }
interface Reaksi { nama: string; siapa: Tokoh; r: number; /** `d` = jarak ke Farel. */ kalau: (s: GameState, n: Npc, d: number) => boolean; kata: (s: GameState, n: Npc) => Giliran[]; /** Farel tidak melambai: ia tidak sedang disapa. */ diam?: boolean }
const di = (n: P2, q: P2, r = 5) => Math.hypot(n.x - q.x, n.z - q.z) < r, sesudah = (s: GameState, id: string) => (s.tamat[id] ?? Infinity) < s.day;

/** Mas Yanto sesudah dipermalukan: tangan dilipat, muka dipalingkan. */
export const YANTO_KESAL: Giliran[] = [{ siapa: 'Mas Yanto', klip: 'lipatTangan', mood: 'kesal', paling: true }, { siapa: 'Mas Yanto', klip: 'lipatTangan', mood: 'kesal', paling: true }];
/** Farel mempermalukan orang kemarin: anak-anak geng menyorakinya. */
const kemarinMalu = (s: GameState) => (s.tamat.utangYanto === s.day - 1 && hasilYanto(s) === 'malu') || (s.tamat.utangPakRt === s.day - 1 && hasilPakRt(s) === 'bongkar');

const RIZKY_PAGI = 'Pagi, Rel! Aku udah nungguin dari tadi.';
/** Ucapan Rizky di luar misi, menurut tempat dan jamnya. */
export function kataRizky(s: GameState, n: P2): string[] {
  if (s.hour >= 17) return ['Udah magrib. Aku pulang dulu, ya.'];
  const punya = 'utangYanto' in s.tamat ? ['Sepedamu keren. Kapan-kapan boncengin aku, ya!'] : [];
  if (di(n, LETAK.depanRumah)) return [RIZKY_PAGI, ...punya];
  if (di(n, LETAK.mancing)) return ['Rel! Mancing, yuk!', 'Sst, pelan-pelan. Ikannya lagi deket.', 'Ikannya lagi males. Kayak aku kalau disuruh mandi.', ...punya];
  if (di(n, LETAK.benteng.Rizky)) return ['Bentengnya aman, Rel. Dari tadi aku yang jaga.', 'Nabila kalau main kelereng serius banget. Aku takut.', ...punya];
  return ['Rel! Mancing, yuk!', ...punya];
}
const REAKSI: Reaksi[] = [
  { nama: 'rtMenyapa', siapa: 'Pak RT', r: 5, kalau: (s) => sesudah(s, 'turunBus') && s.hour < 17.5 && sikapPakRt(s) !== 'geng', kata: (s) => [{ siapa: 'Pak RT', klip: hasilPakRt(s) === 'tolak' ? 'angguk' : undefined, teks: kataAcak(s, s.hour < 11 ? 'rtPagi' : 'rtSiang'), mood: 'senang' }] },
  // malam: di pos atau saat ronda, ia menyuruh Farel pulang
  { nama: 'rtMenegur', siapa: 'Pak RT', r: 7, diam: true, kalau: (s) => 'turunBus' in s.tamat && s.hour >= JAM.khawatir && !berizin(s), kata: () => [{ siapa: 'Pak RT', teks: 'Belum pulang juga? Mbahmu nyariin dari tadi.', klip: 'tunjuk' }, { siapa: 'Farel', klip: 'tunduk', mood: 'sedih' }] },
  { nama: 'rizkyMemanggil', siapa: 'Rizky', r: 5.5, kalau: (s, n) => sesudah(s, 'temanPertama') && s.hour < 15 && (di(n, LETAK.mancing) || di(n, LETAK.depanRumah)), kata: (_, n) => [{ siapa: 'Rizky', teks: di(n, LETAK.depanRumah) ? RIZKY_PAGI : 'Rel! Mancing, yuk!', mood: 'senang' }] },
  // sesudah hari 5 dan 6: orangnya sendiri mengingat cara Farel menagih
  // sesudah Dafa memberi gaco besi, yang lain ikut tahu
  { nama: 'rizkyJuara', siapa: 'Rizky', r: 5.8, kalau: (s) => punyaGaco(s) && s.hour < 17, kata: () => [{ siapa: 'Rizky', teks: 'Juara keping gambar lewat!', klip: 'sorak', mood: 'senang' }] },
  { nama: 'nabilaJuara', siapa: 'Nabila', r: 5.8, kalau: (s) => punyaGaco(s) && s.hour < 17, kata: () => [{ siapa: 'Nabila', teks: 'Itu yang koleksinya lengkap. Lawan aku, dong!', klip: 'tunjuk', mood: 'senang' }] },
  { nama: 'yantoMenyapa', siapa: 'Mas Yanto', r: 6, kalau: (s) => sesudah(s, 'utangYanto') && hasilYanto(s) === 'baik', kata: (s) => [{ siapa: 'Mas Yanto', teks: kataAcak(s, 'yanto'), klip: 'lambai', mood: 'senang' }] },
  { nama: 'yantoBuangMuka', siapa: 'Mas Yanto', r: 6, diam: true, kalau: (s) => sesudah(s, 'utangYanto') && hasilYanto(s) === 'malu', kata: () => YANTO_KESAL },
  { nama: 'dafaMenyoraki', siapa: 'Dafa', r: 5.8, kalau: kemarinMalu, kata: () => [{ siapa: 'Dafa', klip: 'sorak', mood: 'senang' }] },
  { nama: 'ranggaMengangguk', siapa: 'Rangga', r: 5.8, kalau: kemarinMalu, kata: () => [{ siapa: 'Rangga', klip: 'angguk', mood: 'senang' }] },
  // tidak ada yang bercerita, tapi Mbah menatap Farel sedikit lebih lama
  { nama: 'mbahMenatap', siapa: 'Mbah', r: 5, diam: true, kalau: (s, n) => sesudah(s, 'utangPakRt') && !('utangBuTejo' in s.tamat) && hasilPakRt(s) === 'terima' && s.day - s.tamat.utangPakRt < 3 && di(n, LETAK.warung), kata: () => [{ siapa: 'Mbah' }, { siapa: 'Mbah' }, { siapa: 'Mbah', klip: 'lesu', mood: 'sedih' }] },
  // hari-hari sesudah permen di warung
  { nama: 'mbahMelirik', siapa: 'Mbah', r: 5, diam: true, kalau: (s, n) => sesudah(s, 'markas') && hasilMarkas(s) === 'ambil' && di(n, LETAK.warung), kata: () => [{ siapa: 'Mbah', klip: 'geleng', mood: 'sedih' }] },
  { nama: 'mbahTersenyum', siapa: 'Mbah', r: 5, kalau: (s, n) => sesudah(s, 'markas') && hasilMarkas(s) !== 'ambil' && di(n, LETAK.warung), kata: () => [{ siapa: 'Mbah', klip: 'lambai', mood: 'senang' }] },
  { nama: 'ranggaMemperhatikan', siapa: 'Rangga', r: 5.8, diam: true, kalau: (s, n, d) => sesudah(s, 'markas') && hasilMarkas(s) === 'tolak' && d > 3.4 && di(n, PLACES.markas, 6), kata: () => [{ siapa: 'Rangga', klip: 'lipatTangan' }, { siapa: 'Rangga', klip: 'lipatTangan' }] },
];

export class Tanggapan {
  private jeda = 2;
  constructor(private d: DuniaTanggapan) {}
  /** `boleh` = pemain sedang bebas dan tidak ada adegan, obrolan, atau kegiatan. */
  update(dt: number, boleh: boolean) {
    if (!boleh || this.d.sapaan.aktif) { this.jeda = Math.max(this.jeda, 1.2); return; }
    if ((this.jeda -= dt) > 0) return; this.jeda = 0.25; const { s, farel, sapaan } = this.d, f = farel.pos;
    for (const q of REAKSI) {
      const n = this.d.orang(q.siapa), d = Math.hypot(n.x - f.x, n.z - f.z); if (n.pergi || d > q.r || !q.kalau(s, n, d) || s.hariIni.includes(q.nama) || !this.d.bebas(q.siapa)) continue;
      sekaliSehari(s, q.nama, 0); this.jeda = 8; return sapaan.mulai({ [q.siapa]: n }, q.kata(s, n), !q.diam);
    }
    this.pembeli(f) || this.oper(f);
  }
  /** Ibu yang uangnya kelebihan di hari 2 ingat apa yang Farel lakukan. */
  private pembeli(f: P2) {
    const { s, sapaan } = this.d, n = this.d.pembeli(); if (!n || n.pergi || n.patuh || !sesudah(s, 'pagiMbah') || Math.hypot(n.x - f.x, n.z - f.z) > 4.5 || !sekaliSehari(s, 'pembeliIngat', 0)) return false;
    const jujur = s.pilih['pagiMbah.jaga'] === 'kembalikan'; this.jeda = 8;
    sapaan.mulai({ Warga: n }, jujur ? [{ siapa: 'Warga', teks: 'Eh, Farel! Mampir, Nak!', mood: 'senang' }] : [{ siapa: 'Warga', klip: 'hitungUang' }, { siapa: 'Warga', klip: 'hitungUang' }], jujur); return true;
  }
  /** Farel masuk lapangan: Rangga mengoper bolanya. */
  private oper(f: P2) {
    const { s, ball, sapaan } = this.d, n = this.d.orang('Rangga'), d = Math.hypot(n.x - f.x, n.z - f.z);
    if (!sesudah(s, 'anakKota') || n.pergi || d < 4 || d > 13 || Math.abs(f.x - FIELD.x) > FIELD.hw || Math.abs(f.z - FIELD.z) > FIELD.hd || this.d.farel.riding || !ball.lepas || ball.diluar || Math.hypot(ball.pos.x - n.x, ball.pos.z - n.z) > 2.6 || s.hariIni.includes('ranggaMengoper') || !this.d.bebas('Rangga')) return;
    sekaliSehari(s, 'ranggaMengoper', 0); this.jeda = 8; n.yaw = Math.atan2(f.x - n.x, f.z - n.z); ball.sodor(f, 3.2 + d * 0.62); if (d < 6) sapaan.mulai({ Rangga: n }, [{ siapa: 'Rangga', teks: 'Woi, Rel! Sini!', mood: 'senang' }]);
  }
}
