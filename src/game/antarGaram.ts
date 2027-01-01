import type { Hud } from '../ui/hud';
import { PLACES } from '../world/layout';
import type { GameState } from './state';

/** Timer longgar antar garam (hari 1): dua kali waktu jalan kaki ke Pak RT. Kalau habis, misinya tetap jalan dan Farel cuma ditegur. */
const LANGKAH = ['nyasar', 'ayam', 'antarGaram'], SISA = 'turunBus.sisa', TELAT = 'turunBus.telat';
/** Kecepatan jalan kaki santai (m/detik), dan berapa kali lebih panjang jalannya daripada garis lurus. */
const JALAN = 1.7, BELOK = 1.4;
export const waktuGaram = () => Math.round((2 * Math.hypot(PLACES.ibu.x - PLACES.balai.x, PLACES.ibu.z - PLACES.balai.z) * BELOK) / JALAN);
export const garamTelat = (s: GameState) => s.pilih[TELAT] === 'ya';

export class WaktuGaram {
  private sisa = -1; private tampil = false;
  /** `jalan` = Farel bebas bergerak. Selama dialog, adegan, dan layar lain waktunya berhenti. */
  update(dt: number, s: GameState, hud: Hud, jalan: boolean) {
    if (!LANGKAH.includes(s.misi.turunBus) || !s.garam || garamTelat(s)) { if (this.tampil) { hud.ukur(null); this.tampil = false; } this.sisa = -1; return; }
    // dibaca ulang kalau berbeda, misalnya sesudah simpanan dimuat
    const penuh = waktuGaram(), catatan = Math.min(penuh, +(s.pilih[SISA] ?? penuh)); if (Math.ceil(this.sisa) !== catatan) this.sisa = catatan; if (!jalan) return;
    this.sisa = Math.max(0, this.sisa - dt); const d = Math.ceil(this.sisa); s.pilih[SISA] = String(d); this.tampil = true;
    hud.ukur(this.sisa / penuh, `Bu RT menunggu garam\n${Math.floor(d / 60)}:${String(d % 60).padStart(2, '0')}`, 'jam');
    if (!d) { s.pilih[TELAT] = 'ya'; hud.toast('Bu RT pasti sudah nunggu garamnya. Buruan ke balai desa.', 4); }
  }
}
