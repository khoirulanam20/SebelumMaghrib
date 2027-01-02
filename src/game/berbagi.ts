import type { NamaKlip } from '../actors/gerak';
import type { Player } from '../actors/player';
import type { Hud } from '../ui/hud';
import type { P2 } from '../world/layout';
import { orangDari } from './warga';
import { KATA_BAGI, KATA_FAREL, TEMAN_BAGI, berbagi, dariTas, disimpanSaja, ditraktir, kataAnak, kataDewasa, mentraktir, menolak, menyapaDuluan, porsi, simpanSaja, sudahBagi, sudahMenolak, sudahMentraktir, sudahMenyapa } from './berbagiAturan';
import type { Npc } from './game';
import { buatSantapan, namaJajan, type Penjaja } from './jajan';
import { bagiJajan, type IsiBagi } from './kegiatan/bagiJajan';
import type { Buat } from './kegiatan/jenis';
import { kenalan, sebutan } from './kenalan';
import type { Teman } from './ketukAturan';
import type { Sapaan } from './sapaan';
import type { GameState } from './state';
import type { Tetangga } from './tetangga';
import type { NamaJajan } from '../world/gerobak';

// Membagi jajan dengan teman dan warga yang di dekat Farel, teman akrab yang menyapa duluan, dan teman yang gantian mentraktir.
export interface DuniaBerbagi {
  s: GameState; hud: Hud; player: Player; sapaan: Sapaan; jajan: Penjaja; tetangga: Tetangga; /** Temannya, kalau sedang leluasa dan tidak dibutuhkan cerita. */ teman(t: Teman): Npc | null;
  main(k: Buat, usai: (hasil?: string) => void): void; nanti(fn: () => void): void; senang(): void; periksa(): void; titik(q: { x: number; z: number; r: number; misi: () => boolean; label: () => string | null; use: () => void }): void;
}
const DEKAT = 2, MENYAPA = [2.4, 5.5] as const, jarak = (a: P2, b: P2) => Math.hypot(a.x - b.x, a.z - b.z), JAUH = 1e6;
type Calon = { n: Npc; kunci: string; teman: Teman | null; jajan: NamaJajan; cara: 'tangan' | 'tas' | 'traktir' };

export class Berbagi {
  private kini: Calon | null = null; private jeda = 0; /** Baru saja dibagi: tidak langsung ditawari lagi. */ private baru = 0;
  constructor(private d: DuniaBerbagi) {
    const aku = this; d.titik({ get x() { return aku.kini?.n.x ?? JAUH; }, get z() { return aku.kini?.n.z ?? JAUH; }, r: DEKAT, misi: () => !!aku.kini, label: () => (aku.kini ? `${aku.kini.cara === 'traktir' ? 'Terima' : 'Bagi'} ${namaJajan(aku.kini.jajan)}` : null), use: () => aku.pakai() });
  }
  /** Warga dicatat dengan nama aslinya, siapa pun kunci badannya. */
  private cari(): Calon | null {
    const { s, player: p, jajan, tetangga } = this.d, tangan = jajan.sedangMakan, n = jajan.bisaBagi; let a: Calon | null = null, l = DEKAT;
    for (const t of TEMAN_BAGI) {
      const q = this.d.teman(t); if (!q || jarak(q, p.pos) >= l || sudahMentraktir(s, t)) continue; const hadiah = tangan ? null : mentraktir(s, t), tas = tangan || sudahBagi(s, t) || disimpanSaja(s, t) ? -1 : dariTas(s.bekal, t);
      const c: [NamaJajan, Calon['cara']] | null = hadiah ? [hadiah, 'traktir'] : n && !sudahMenolak(s, t) && !(this.baru > 0 && sudahBagi(s, t)) ? [n, 'tangan'] : tas >= 0 ? [s.bekal[tas].n, 'tas'] : null; if (c) { l = jarak(q, p.pos); a = { n: q, kunci: t, teman: t, jajan: c[0], cara: c[1] }; }
    }
    if (!n) return a; const q = tetangga.dekat(p.pos, l), w = q && { n: q.n, kunci: orangDari(q.kunci)?.nama ?? q.kunci }; return w && !sudahBagi(s, w.kunci) ? { ...w, teman: null, jajan: n, cara: 'tangan' } : a;
  }
  update(dt: number, bebas: boolean) {
    const { d } = this, { s } = d; this.baru -= dt; this.kini = bebas && !d.player.riding && !d.sapaan.aktif ? this.cari() : null; if ((this.jeda -= dt) > 0 || !bebas || d.sapaan.aktif || d.player.riding) return; this.jeda = 0.4;
    for (const t of TEMAN_BAGI) { if (!menyapaDuluan(s, t)) continue; const n = d.teman(t), l = n ? jarak(n, d.player.pos) : 99; if (!n || l < MENYAPA[0] || l > MENYAPA[1]) continue; sudahMenyapa(s, t); d.sapaan.mulai({ [t]: n }, [{ siapa: t, teks: KATA_BAGI[t].sapa, klip: 'lambai', mood: 'senang' }], false); return; }
  }
  private pakai() {
    const { d } = this, { s } = d, c = this.kini; if (!c) return; const { n, teman: t, kunci } = c; this.kini = null;
    if (c.cara === 'traktir' && t) { ditraktir(s, t); return this.bagi(c, { m: buatSantapan(c.jajan), dari: 'dia', kata: { farel: null, mau: KATA_BAGI[t].traktir, habis: null } }); }
    if (c.cara === 'tas' && t) return d.nanti(() => d.hud.ask('', `Bagi ${namaJajan(c.jajan)} sama ${t}?`, [{ text: 'Bagi dua', run: () => d.nanti(() => { const i = dariTas(s.bekal, t); if (i < 0) return; const [q] = s.bekal.splice(i, 1); this.bagi({ ...c, jajan: q.n }, { m: buatSantapan(q.n, q.sisa), dari: 'tas', kata: this.kata(c) }); }) }, { text: 'Simpan aja', run: () => simpanSaja(s, t) }]));
    if (t && sudahBagi(s, t)) { menolak(s, t); return d.sapaan.mulai({ [t]: n }, [{ siapa: 'Farel', teks: KATA_FAREL.teman, mood: 'senang' }, { siapa: t, teks: KATA_BAGI[t].tolak, klip: 'geleng', mood: 'senang' }], false); } // Farel tetap makan
    const sapa = t ? 'anak' : n.sapa ?? 'anak'; if (sapa !== 'anak') { s.hariIni.push(`bagi.${kunci}`); return d.sapaan.mulai({ [kunci]: n }, [{ siapa: 'Farel', teks: KATA_FAREL.dewasa, mood: 'senang' }, { siapa: kunci, teks: kataDewasa(sapa), klip: 'geleng', mood: 'senang' }], false); }
    const m = d.jajan.ambilAlih(); if (m) this.bagi(c, { m, dari: 'tangan', kata: this.kata(c) });
  }
  private kata({ teman: t, kunci }: Calon): IsiBagi['kata'] { return t ? { farel: KATA_FAREL.teman, mau: KATA_BAGI[t].mau, habis: KATA_BAGI[t].habis } : { farel: KATA_FAREL.teman, mau: null, habis: kataAnak(kunci) }; }
  private bagi({ n, kunci, teman: t, jajan }: Calon, isi: Pick<IsiBagi, 'm' | 'dari' | 'kata'>) {
    const { d } = this, { s } = d, nama = t ?? sebutan(s, kunci), klip: Record<string, { mau?: NamaKlip; habis?: NamaKlip }> = { Dafa: { mau: 'sorak' } };
    d.main(bagiJajan({ ...isi, orang: n, nama, klip: klip[kunci], porsi: (q) => porsi(kunci, q), tahan: (m, dt) => d.jajan.tahan(m, dt), lanjut: (m) => d.jajan.lanjut(m, isi.dari !== 'tangan'), dimakan: () => { this.baru = 20; berbagi(s, kunci, jajan); if (!t) kenalan(s, kunci); d.senang(); } }), () => { if (isi.dari === 'dia') d.senang(); d.periksa(); });
  }
  batal() { this.kini = null; }
}
