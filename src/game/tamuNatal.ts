import { WARGA } from '../actors/warga';
import type { Look } from '../actors/character';
import { diTapak, type P2 } from '../world/layout';
import { RUMAH_NATAL } from '../world/natal';
import { kenalan } from './kenalan';
import type { Lawan, Sapaan } from './sapaan';
import type { GameState } from './state';
import { sekaliSehari } from './timbangan';
import { hadap } from './tokoh';

// Keluarga Yohanes (Warga 36) menerima tamu di terasnya selama suasana Natal.
const dr = (u: number, v: number) => diTapak(RUMAH_NATAL, u, v), JALAN = dr(0.4, 7);
/** Yang berdiri di teras. */
export const TUAN_RUMAH: Record<string, { look: Look; di: P2 }> = {
  Yohanes: { look: { ...WARGA.arif, shirt: 0xf1ece0, pants: 0x3c4260 }, di: dr(-0.55, 2.45) }, Maria: { look: { ...WARGA.ibuKota, shirt: 0xb8433c, pants: 0x3f6b4c }, di: dr(0.45, 2.7) }, Angel: { look: { ...WARGA.nabila, shirt: 0xf4efe6, pants: 0xc0483f }, di: dr(1.45, 2.5) },
};
/** Farel mengucapkan selamat dari anak tangga. */
export const TAMU = dr(0.45, 3.9);
/** Jam mereka di teras. Lewat jamnya, mereka masuk begitu tidak terlihat. */
const BUKA = 8, TUTUP = 20.5, DEKAT = 60, KUE = 0.3;
export const terimaTamu = (natal: boolean, jam: number) => natal && jam >= BUKA && jam < TUTUP;
interface DuniaNatal { s: GameState; farel: { pos: P2 }; sapaan: Sapaan; orang(nama: string): Lawan | undefined; tamu(nama: string, look: Look, di: P2, yaw: number): Lawan & { kunci?: string }; pamitkan(nama: string): void; terlihat(q: P2): boolean; toast(t: string, d: number): void }

export class TamuNatal {
  private t = 0;
  constructor(private d: DuniaNatal) {}
  update(dt: number, natal: boolean) {
    if ((this.t -= dt) > 0) return; this.t = 0.4; const { d } = this, f = d.farel.pos, mau = terimaTamu(natal, d.s.hour) && Math.hypot(f.x - RUMAH_NATAL.x, f.z - RUMAH_NATAL.z) < DEKAT;
    for (const [nama, { look, di }] of Object.entries(TUAN_RUMAH)) { const n = d.orang(nama); if (!!n === mau || d.terlihat(di) || (n && d.sapaan.punya(n))) continue; if (n) d.pamitkan(nama); else d.tamu(nama, look, di, hadap(di, JALAN).yaw).kunci = nama; }
  }
  /** Tulisan tombolnya, atau null kalau mereka tidak di teras. */
  label(): string | null { const n = this.d.orang('Maria'); return !n || this.d.sapaan.punya(n) ? null : this.d.s.hariIni.includes('natal') ? 'Lambaikan tangan' : 'Ucapkan selamat Natal'; }
  ucapkan() {
    const { s, sapaan } = this.d, orang = Object.fromEntries(Object.keys(TUAN_RUMAH).flatMap((n) => { const o = this.d.orang(n); return o ? [[n, o]] : []; })); if (!orang.Maria) return;
    if (!sekaliSehari(s, 'natal', 0)) return sapaan.mulai(orang, [{ siapa: 'Maria', klip: 'lambai', mood: 'senang' }]);
    kenalan(s, 'Maria');
    sapaan.mulai(orang, [{ siapa: 'Farel', teks: 'Selamat Natal, Bu!', klip: 'lambai', mood: 'senang' }, { siapa: 'Maria', teks: 'Makasih, Le! Nih, kuenya bawa buat Mbah juga.', klip: 'beri', mood: 'senang', saat: () => { s.perut = Math.min(1, s.perut + KUE); this.d.toast('Dapat kue. Perut jadi lebih kenyang.', 3); } }, { siapa: 'Angel', klip: 'lambai', mood: 'senang' }]);
  }
}
