import { MISI, belumBeres, langkah, maju, menungguHari, opsiTerbuka, putuskan, segarkan, usai } from '../game/misi';
import type { Game } from '../game/game';
import { LAKON } from '../game/lakon';
import type { GameState } from '../game/state';
import { geser } from '../game/timbangan';

// Tombol N: langsung ke pagi hari berikutnya. Hanya di mode pengembangan.
type Permen = 'ambil' | 'bayar' | 'tolak';
/** Hari terakhir yang sudah punya cerita. */
const TERAKHIR = Math.max(...Object.values(MISI).map((m) => (m.bab && m.hari) || 0));
const BOBOT: Record<Permen, number> = { ambil: -8, bayar: -4, tolak: 8 };

const JUDUL: Record<string, string> = { pembuka: 'Hari 1: turun dari bus', mangkal: 'Hari 1: Mas Yanto mangkal', bertemuMbah: 'Hari 1: bertemu Mbah', garam: 'Hari 1: garam untuk Pak RT', bolehIkut: 'Hari 1: boleh ikut main?', sandalTerbang: 'Hari 1: sandal terbang', bangunPagi: 'Hari 2: bangun pagi', bukuWarung: 'Hari 2: buku di warung', laporJujur: 'Hari 2: lapor ke Mbah, uang dikembalikan', laporSimpan: 'Hari 2: lapor ke Mbah, uang disimpan', dipanggil: 'Hari 4: dipanggil Rangga', tantangan: 'Hari 4: tantangan di markas' };
/** Tulisan pilihan dalam sebuah adegan, diambil dari misinya. */
const jawaban = (adegan: string) => Object.fromEntries(Object.values(MISI).flatMap((m) => Object.values(m.langkah)).filter((l) => l.tiba?.adegan === adegan && l.tiba.pilih).flatMap((l) => Object.entries(l.tiba!.pilih?.opsi ?? {}).map(([n, o]) => [n, o.teks])));
/** Selesaikan misi utama hari ini seolah sudah dimainkan. Warungnya selalu jujur, dan `permen` = jawaban di markas. */
export function tamatkan(s: GameState, permen: Permen = 'tolak') {
  for (let i = 0; i < 60; i++) {
    const id = belumBeres(s)[0]; if (!id) return;
    const l = langkah(s, id)!, o = l.tiba ?? Object.values(l.bicara ?? {})[0], uang = (n = 0) => void (s.money += n);
    if (o?.pilih) {
      const q = opsiTerbuka(s, o.pilih), [nama, x] = (permen === 'tolak' && q.find(([n]) => n === 'tolak')) || q[0];
      o.efek?.(s); uang((o.hadiah ?? 0) + (x.hadiah ?? 0)); putuskan(s, id, nama, x);
    } else if (l.kegiatan) {
      const n = l.kegiatan.nama; geser(s, n === 'permen' ? BOBOT[permen] : n === 'jaga' ? 2 : 0);
      usai(s, id, n === 'jaga' ? 'kembalikan' : n === 'permen' ? permen : undefined);
    } else { o?.efek?.(s); uang(o?.hadiah); maju(s, id); }
    segarkan(s);
  }
}

export function pasangLompat(g: Game) {
  const tidur = (permen?: Permen) => { tamatkan(g.s, permen); g.tidurDev(); };
  addEventListener('keydown', (e) => {
    if (e.code === 'KeyJ' && !e.repeat && g.aman && !g.ruang.aktif) return g.hud.ask('Developer', 'Tonton cutscene yang mana?', [ // tidak mengubah cerita
      ...Object.keys(LAKON).map((n) => ({ text: JUDUL[n] ?? n, run: () => g.putar(n, () => {}, Object.entries(jawaban(n))) })), { text: 'Batal' }]);
    if (e.code !== 'KeyN' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || !g.hud.started || g.dijeda || g.cermin) return;
    if (!g.aman) return g.hud.toast('Selesaikan dulu yang sedang berjalan, baru lompat hari');
    const s = g.s, sisa = belumBeres(s).filter((id) => !menungguHari(s, id));
    if (!sisa.length) { if (s.day >= TERAKHIR) g.hud.toast(`Cerita baru ada sampai hari ${TERAKHIR}`, 4); return tidur(); }
    const markas = sisa.includes('markas') && !('markas.permen' in s.pilih);
    g.hud.ask('Developer', `Cerita hari ${s.day} belum selesai. Anggap selesai, lalu lompat ke besok?`, [
      ...(markas ? [{ text: 'Ya, permennya diambil', run: () => tidur('ambil') }, { text: 'Ya, permennya dibayar', run: () => tidur('bayar') }, { text: 'Ya, Farel menolak', run: () => tidur('tolak') }] : [{ text: 'Ya, lompat', run: () => tidur() }]),
      { text: 'Batal' },
    ]);
  });
}
