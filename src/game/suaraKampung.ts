import { adzan, pujian, suaraDialog } from '../core/audio';
import { RadioWarung, diamkan, ketukBakso, ketukMik, kentonganJauh, lonceng, sayur, toa } from '../core/bunyiKampung';
import type { Hud } from '../ui/hud';
import type { NamaJajan } from '../world/gerobak';
import { TEMPAT, diTapak, walkHeight, type P2 } from '../world/layout';
import type { GameState } from './state';
import { TOA } from './suara';
import { sekaliSehari } from './timbangan';
import { KENTONGAN, LETAK, RONDA, SEHARI_HARI, diToa } from './tokoh';

// Kapan bunyi kampung terdengar: radio warung, penjual keliling, kentongan ronda, dan pengumuman toa. Bunyinya sendiri di core/bunyiKampung.ts.
export interface DuniaSuara { s: GameState; hud: Hud; farel: P2; warungBuka(): boolean; penjual(n: NamaJajan): P2 | null; tukangSayur(): P2 | null; pakRt(): P2 & { pergi?: boolean }; /** Pukulannya sudah dibunyikan dari gerakan Pak RT. */ diKentongan(): boolean }
const RADIO = { ...diTapak(TEMPAT.warung, -1.52, 0.93), y: 1.05 }, JAUH_RADIO = 42, SAYUR = ['Sayuuur, sayur! Bayam, kangkung, tempe, Bu!', 'Yur, sayuuur! Masih seger, Bu, baru dipetik!'];
const PENGUMUMAN = ['Perhatian, perhatian. Bapak-bapak, Ibu-ibu, ini Pak RT.', 'Musim hujan sudah datang. Mari kita bersihkan selokan di depan rumah masing-masing.', 'Sampahnya jangan dibuang ke kali, ya. Sekian, terima kasih.'];
/** Penjual yang berbunyi: jarak terjauh (m), dan jedanya (detik). */
const PENJUAL: { n: NamaJajan | 'sayur'; jauh: number; jeda: [number, number]; bunyi?: (q: P2 & { y: number }) => void }[] = [
  { n: 'esLilin', jauh: 60, jeda: [35, 80], bunyi: (q) => lonceng(q) }, { n: 'esKrim', jauh: 50, jeda: [40, 90], bunyi: (q) => lonceng(q, 0.8) }, { n: 'bakso', jauh: 60, jeda: [30, 75], bunyi: ketukBakso }, { n: 'sayur', jauh: 65, jeda: [22, 50] },
];
const jarak = (a: P2, b: P2) => Math.hypot(a.x - b.x, a.z - b.z), acak = ([a, b]: [number, number]) => a + Math.random() * (b - a);

export class SuaraKampung {
  readonly radio = new RadioWarung(RADIO); private nanti = PENJUAL.map(() => 4 + Math.random() * 12); private sela = 0; private kata = 0; private tenang = 0; private baris = 0; private ronda = '';
  constructor(private d: DuniaSuara) {}
  /** `bebas` = tidak ada adegan, kotak dialog, obrolan, atau layar gelap. `dalam` = Farel di dalam ruangan. */
  update(dt: number, bebas: boolean, adegan: boolean, dalam: boolean) {
    const { d } = this, { s, farel: f } = d, bicara = suaraDialog.jalan, sepi = bebas && !bicara && !adzan.jalan && !pujian.jalan, redam = dalam ? 0.4 : 1, r = jarak(RADIO, f); this.sela -= dt; this.tenang = sepi ? this.tenang + dt : 0;
    this.radio.atur(d.warungBuka() && r < JAUH_RADIO ? 0.42 * Math.min(1, (JAUH_RADIO - r) / 14) * redam * (adzan.jalan || pujian.jalan ? 0.08 : adegan ? 0.25 : bicara || toa.jalan ? 0.4 : 1) : 0, dalam ? 700 : 2400);
    if (adegan) { diamkan(); sayur.henti(); toa.henti(); }
    this.penjual(dt, sepi && !dalam && s.hour >= 6 && s.hour < 17.2 && !toa.jalan); const q = sayur.jalan && d.tukangSayur(); if (sayur.jalan && !q) sayur.henti(); else if (q) sayur.atur(bicara ? 0.35 : 1, { ...q, x: q.x, z: q.z, y: 1.3 });
    toa.atur(redam * (bicara ? 0.3 : 0.9)); this.umumkan(dalam); this.kentongan(sepi, dalam);
  }
  /** Paling banyak satu penjual berbunyi dalam beberapa detik. */
  private penjual(dt: number, boleh: boolean) {
    if (!boleh) return; PENJUAL.forEach((p, i) => {
      const o = p.n === 'sayur' ? this.d.tukangSayur() : this.d.penjual(p.n), l = o ? jarak(o, this.d.farel) : 999; if (!o || l > p.jauh || (this.nanti[i] -= dt) > 0 || this.sela > 0) return; this.nanti[i] = acak(p.jeda); this.sela = 9; const q = { x: o.x, z: o.z, y: walkHeight(o.x, o.z) + 1.1 };
      if (p.bunyi) return p.bunyi(q); const teks = SAYUR[this.kata++ % SAYUR.length]; sayur.ucap(teks, q); if (l < 14) this.d.hud.gumam('Tukang sayur', teks, 4.5, true);
    });
  }
  /** Pagi di hari tertentu, sekali saja, selagi tidak ada yang bicara. Kalimat yang terpotong adegan diulang sesudahnya. */
  private umumkan(dalam: boolean) {
    const { s, farel, hud } = this.d; if (!diToa(s) || s.hour < 6.8) { this.baris = 0; return; } const sudah = s.hariIni.includes('toaPagi'), n = this.d.pakRt(); if (toa.jalan || this.tenang < (this.baris ? 0.5 : 5) || (sudah && !this.baris) || jarak(TOA, farel) > 190 || (!dalam && (n.pergi || jarak(n, LETAK.toa) > 1))) return;
    if (!sudah) { sekaliSehari(s, 'toaPagi', 0); ketukMik(TOA, dalam); this.baris = 1; this.tenang = -0.4; return; } const teks = PENGUMUMAN[this.baris - 1]; this.tenang = 0;
    toa.ucap(teks, TOA, () => { this.baris = (this.baris + 1) % (PENGUMUMAN.length + 1); }); hud.gumam('Pak RT, lewat toa', teks, 6, true);
  }
  /** Sekali tiap Pak RT ke kentongan. Di dekatnya ia sendiri yang memukul (keseharianLaku.ts); ini untuk yang jauh atau di dalam rumah. */
  private kentongan(sepi: boolean, dalam: boolean) {
    const { s, farel, pakRt, diKentongan } = this.d; if (s.hour < RONDA || SEHARI_HARI['Pak RT'](s) !== LETAK.kentongan) return; const kunci = `${s.day}.${s.hour < RONDA + 1}`; if (!dalam && diKentongan()) { this.ronda = kunci; return; }
    if (this.ronda === kunci || !sepi || this.tenang < 2 || jarak(KENTONGAN, farel) > 170 || (!dalam && (jarak(KENTONGAN, farel) < 50 || pakRt().pergi || jarak(pakRt(), LETAK.kentongan) > 0.6))) return; this.ronda = kunci; kentonganJauh(KENTONGAN, dalam);
  }
}
