import { setelan, tulisanTombol } from '../core/setelan';
import { sfx } from '../core/audio';
import { rupiah, type GameState } from '../game/state';
import { KELOMPOK, KOTAK, isiTas, terpakai, type Aksi, type Barang, type Gambar, type Kelompok } from '../game/tas';
import { el, tombol } from './elemen';

// Tampilan isi tas: deretan barang di bawah layar, digeser satu per satu. Badan Farel dan kameranya di game/bukaTas.ts.

const JAJAN_TUSUK = (isi: string) => `<path d="M14 54 52 12" stroke="#d8b27c" stroke-width="3"/>${isi}`;
const PLASTIK = (saus: string, bulat: string) => `<path d="M16 20h32l-5 32q-11 7-22 0z" fill="#eef6f6" fill-opacity=".45" stroke="#dfeaea" stroke-width="2"/><path d="M20 44h24l-1.5 8q-10 6-21 0z" fill="${saus}"/>${[[25, 40], [36, 41], [30, 32], [40, 31], [23, 29]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6" fill="${bulat}"/>`).join('')}<path d="M34 34 48 8" stroke="#d8b27c" stroke-width="3"/>`;
const GAMBAR: Record<Gambar, string> = {
  ikan: '<path d="M8 32q15-19 34-3l13-10-4 13 4 13-13-9q-19 15-34-4z" fill="#8fb4c4"/><path d="M12 36q14 11 30-1l-6 6q-13 6-24-5z" fill="#e6eef0"/><path d="M24 20q8-7 14 1z" fill="#6f95a8"/><circle cx="17" cy="30" r="2.500" fill="#221815"/>',
  yuyu: '<path d="M14 40 5 46M16 45 9 54M50 40l9 6M48 45l7 9" stroke="#8a4a2c" stroke-width="4"/><ellipse cx="32" cy="38" rx="18" ry="12" fill="#b9653a"/><path d="M17 30Q6 26 10 14q8 2 9 11M47 30q11-4 7-16-8 2-9 11" fill="#c97445"/><circle cx="26" cy="27" r="3" fill="#221815"/><circle cx="38" cy="27" r="3" fill="#221815"/>',
  kelereng: '<circle cx="22" cy="40" r="13" fill="#4d9fd0"/><path d="M13 40q9-9 18 0-9 6-18 0z" fill="#f7c93e"/><circle cx="43" cy="43" r="11" fill="#5fae62"/><path d="M36 43q7-7 14 0-7 5-14 0z" fill="#fff"/><circle cx="35" cy="20" r="11" fill="#d9584c"/><path d="M28 20q7-7 14 0-7 5-14 0z" fill="#fff0c0"/>',
  gimbot: '<rect x="15" y="5" width="34" height="54" rx="5" fill="#c9c6b8" stroke="#29242a" stroke-width="3"/><rect x="20" y="10" width="24" height="21" rx="2" fill="#5d5f73"/><rect x="23" y="13" width="18" height="15" fill="#a9bb4e"/><path d="M26 24h4v-4h4v4h4" stroke="#1e3320" stroke-width="3"/><path d="M26 37v12M20 43h12" stroke="#33333d" stroke-width="5"/><circle cx="43" cy="40" r="3.600" fill="#a42c4c"/><circle cx="36" cy="45" r="3.600" fill="#a42c4c"/>',
  mobil: '<path d="M6 40q2-10 14-11l8-8h13l6 9q10 1 11 10v4H6z" fill="#d9382e"/><path d="m27 29 4-5h8l4 6z" fill="#cfe6f2"/><path d="M48 24h11v4H48z" fill="#f7c93e"/><circle cx="18" cy="45" r="8" fill="#29242a"/><circle cx="47" cy="45" r="8" fill="#29242a"/><circle cx="18" cy="45" r="3" fill="#ddd"/><circle cx="47" cy="45" r="3" fill="#ddd"/>',
  garam: '<path d="M27 14h10l-2 9q14 9 12 30-15 6-30 0-2-21 12-30z" fill="#f4f6f6"/><path d="M27 22h10" stroke="#d9382e" stroke-width="4"/><path d="M22 40q10 5 20 0" stroke="#c9d3d6" stroke-width="2.500" fill="none"/>',
  jagung: '<path d="M20 22h24q8 14 5 32-17 8-34 0-3-18 5-32z" fill="#f0c33a"/><path d="M24 32h.1M32 30h.1M40 33h.1M22 41h.1M30 40h.1M38 42h.1M45 41h.1M25 49h.1M34 50h.1M42 49h.1" stroke="#c98a1c" stroke-width="5" stroke-linecap="round"/><path d="M20 22q12 5 24 0l5-12q-17 5-34 0z" fill="#eef3f4"/><path d="M20 22q12 5 24 0" stroke="#d9382e" stroke-width="3"/>',
  bukuKeping: '<path d="M16 10h32q4 0 4 4v38q0 4-4 4H16z" fill="#3f8a5a"/><path d="M12 10h6v46h-6q-2 0-2-2V12q0-2 2-2z" fill="#2b6340"/><circle cx="35" cy="33" r="12" fill="#f4f0e4"/><circle cx="35" cy="33" r="9" fill="#f7c93e"/><path d="m35 26 2 5h5l-4 3 2 5-5-3-5 3 2-5-4-3h5z" fill="#d8322c"/>',
  bukuUtang: '<path d="M16 10h32q4 0 4 4v38q0 4-4 4H16z" fill="#7c2f2c"/><path d="M12 10h6v46h-6q-2 0-2-2V12q0-2 2-2z" fill="#5f2220"/><path d="M24 18h20v12H24z" fill="#f3e4c0"/><path d="M27 22h14M27 26h9" stroke="#7a4a2a" stroke-width="2" stroke-linecap="round"/>',
  bel: '<path d="M12 40q0-24 20-24t20 24z" fill="#d9a33a"/><path d="M18 36q1-14 12-15" stroke="#ffe9a8" stroke-width="3" stroke-linecap="round"/><circle cx="32" cy="14" r="4" fill="#8a6420"/><path d="M10 40h44v5H10z" fill="#8a6420"/><path d="M26 45h12v9H26z" fill="#8d979c"/><path d="M44 47q10 1 12 9" stroke="#8d979c" stroke-width="4" stroke-linecap="round"/>',
  joran: '<path d="M10 56 50 8" stroke="#b98f4a" stroke-width="4" stroke-linecap="round"/><path d="M50 8q6 18 2 34" stroke="#eef3f4" stroke-width="2"/><path d="M52 42q1 8-5 8t-5-5" stroke="#9aa3a8" stroke-width="3" stroke-linecap="round"/><circle cx="53" cy="32" r="4" fill="#d9382e"/><path d="m10 56 9-11" stroke="#6b4a2c" stroke-width="7" stroke-linecap="round"/>',
  senter: '<path d="m34 24 10 10-24 24q-5 1-8-2t-2-8z" fill="#9aa3a8"/><path d="m30 20 8-10 20 20-10 8z" fill="#d9382e"/><path d="m38 10 4-4 20 20-4 4z" fill="#ffe9a8"/><path d="m25 38 5 5" stroke="#29242a" stroke-width="5" stroke-linecap="round"/>',
  permen: '<path d="M22 26 8 18l2 14-4 10 16-6zM42 38l14 8-2-14 4-10-16 6z" fill="#f3b6c4"/><ellipse cx="32" cy="32" rx="15" ry="12" fill="#7cc0e8"/><path d="m26 39 6-15 6 15M28.500 34h7" stroke="#fff" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/>',
  umpan: '<path d="M14 22h36v28q-18 8-36 0z" fill="#3f8f5a"/><ellipse cx="32" cy="22" rx="18" ry="7" fill="#cfd6d8"/><ellipse cx="32" cy="22" rx="14" ry="5" fill="#6b4a32"/><path d="M26 21h.1M33 23h.1M38 20h.1" stroke="#a9774a" stroke-width="5" stroke-linecap="round"/><path d="M20 39q8-8 16 0l5-4v8l-5-4q-8 8-16 0z" fill="#fff6df"/>',
  chiki: '<path d="M14 12h36v5l-2 2 2 26-2 2 2 5H14l2-5-2-2 2-26-2-2z" fill="#e2362c"/><path d="m32 19 4 6 7-2-1 7 6 4-6 4 1 7-7-2-4 6-4-6-7 2 1-7-6-4 6-4-1-7 7 2z" fill="#f7c93e"/><path d="M28 27v14M37 27l-8 7 8 7" stroke="#a5211a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M20 20h24M22 50h20" stroke="#fff" stroke-width="3"/>',
  kertas: '<g stroke="#2b2024" stroke-width="2"><rect x="12" y="10" width="11" height="44" rx="5" fill="#d8322c" transform="rotate(-10 17 32)"/><rect x="27" y="8" width="11" height="46" rx="5" fill="#f7c93e"/><rect x="41" y="10" width="11" height="44" rx="5" fill="#3f8fd0" transform="rotate(10 47 32)"/></g><path d="M10 36h44" stroke="#8a5a35" stroke-width="5"/>',
  gelasan: '<rect x="12" y="10" width="40" height="9" rx="3" fill="#f2e4c0"/><rect x="12" y="45" width="40" height="9" rx="3" fill="#f2e4c0"/><rect x="17" y="19" width="30" height="26" fill="#c23b6a"/><path d="m17 24 30 4m-30 3 30 4m-30 3 30 4" stroke="#f6b8cb" stroke-width="2"/><path d="M47 40q10 4 6 16" fill="none" stroke="#c23b6a" stroke-width="2"/>',
  lem: '<path d="m28 14 4-8 4 8z" fill="#d8322c"/><rect x="18" y="14" width="28" height="44" rx="5" fill="#f7f0d8"/><rect x="18" y="26" width="28" height="20" fill="#f7c93e"/><path d="M24 32h16M26 40h12" stroke="#1f4f8a" stroke-width="4"/>',
  bambu: '<g transform="rotate(28 32 32)"><rect x="22" y="4" width="9" height="56" rx="3" fill="#8fae4a"/><rect x="34" y="4" width="9" height="56" rx="3" fill="#6f9440"/><path d="M21 22h11M21 42h11M33 16h11M33 36h11" stroke="#d3da98" stroke-width="4"/></g>',
  layangan: '<path d="M32 6 52 26 32 48 12 26z" fill="#d8322c"/><path d="M32 6v42L12 26z" fill="#f7c93e"/><path d="M32 6v42M12 26q20-9 40 0" fill="none" stroke="#6b4a2c" stroke-width="2.500"/><path d="M32 48q8 5 0 9t2 6" fill="none" stroke="#f4efe6" stroke-width="3"/>',
  tazos: '<circle cx="24" cy="40" r="16" fill="#2f6fb0"/><circle cx="24" cy="40" r="12" fill="#8fd0e8"/><circle cx="38" cy="26" r="18" fill="#d8322c"/><circle cx="38" cy="26" r="14" fill="#fff6df"/><path d="m38 14 3 8 9 .5-7 5.500 2.500 8.500-7.500-5-7.500 5 2.500-8.500-7-5.500 9-.5z" fill="#f7c93e"/>',
  cilok: PLASTIK('#9a4a24', '#ead9bd'), siomay: PLASTIK('#7a4524', '#d9cf98'),
  telurGulung: JAJAN_TUSUK('<path d="M24 43 45 20" stroke="#f2c445" stroke-width="15" stroke-linecap="round"/><path d="m24 38 8 8m-1-15 8 8m-1-15 8 8" stroke="#c97a22" stroke-width="3"/>'),
  gulali: JAJAN_TUSUK('<path d="M30 40q-13-4-7-15 1-13 14-12 12-3 14 9 6 11-6 16-6 7-15 2z" fill="#f8a9c8"/><path d="M31 28q8-8 14 0m-13 7q8-6 14-1" stroke="#fff" stroke-opacity=".7" stroke-width="2.500" fill="none"/>'),
};
export const gambar = (n: Gambar) => { const s = el('span', 'gambar'); s.innerHTML = `<svg viewBox="0 0 64 64" fill="none" aria-hidden="true">${GAMBAR[n]}</svg>`; return s; };

export interface TuanTas { s: GameState; /** Jajanan yang sedang dipegang. */ tangan(): string | null; air: boolean; sepeda: boolean; pilih(b: Barang | null): void; aksi(a: Aksi, b: Barang): void; tutup(): void }
export class LayarTas {
  private akar = el('section'); private kelompok: Kelompok = 'semua'; private ke = 0; private daftar: Barang[] = []; private kunci = false;
  constructor(private d: TuanTas) {
    this.akar.id = 'tas'; this.akar.setAttribute('role', 'dialog'); this.akar.setAttribute('aria-label', 'Tas'); document.body.append(this.akar);
    addEventListener('keydown', this.tekan, true); this.segarkan();
  }
  buang() { removeEventListener('keydown', this.tekan, true); this.akar.remove(); }
  /** Tangannya sedang bekerja: tombolnya ditahan sebentar. */
  set sibuk(v: boolean) { this.kunci = v; this.akar.classList.toggle('sibuk', v); }
  tampak(v: boolean) { this.akar.classList.toggle('on', v); }
  get terpilih() { return this.daftar[this.ke] ?? null; }

  segarkan() {
    const semua = isiTas(this.d.s, this.d.tangan(), this.d.air, this.d.sepeda), ada = (Object.keys(KELOMPOK) as Kelompok[]).filter((k) => k === 'semua' || semua.some((b) => b.kelompok === k)), lama = this.terpilih?.id;
    if (!ada.includes(this.kelompok)) this.kelompok = 'semua';
    this.daftar = semua.filter((b) => this.kelompok === 'semua' || b.kelompok === this.kelompok); const i = this.daftar.findIndex((b) => b.id === lama); this.ke = i >= 0 ? i : Math.max(0, Math.min(this.ke, this.daftar.length - 1));
    const b = this.terpilih, T = tulisanTombol, kbd = (t: string) => { const k = el('kbd', 'hanya-tombol', t); k.setAttribute('aria-hidden', 'true'); return k; };
    const tab = el('div', 'tab-tas', ...ada.map((k) => { const q = tombol(KELOMPOK[k], () => this.ganti(k)); q.setAttribute('aria-pressed', String(k === this.kelompok)); return q; }));
    const deret = el('div', 'deret', ...this.daftar.map((q, n) => { const k = tombol(gambar(q.gambar), () => this.geserKe(n)); k.setAttribute('aria-label', `${q.nama}, ${q.jumlah}`); k.setAttribute('aria-pressed', String(n === this.ke)); if (q.jumlah > 1) k.append(el('b', '', String(q.jumlah))); return k; }));
    const kata = el('div', 'kata-tas', el('h2', '', b ? b.nama : 'Masih kosong'), el('p', '', b ? b.kata : 'Cuma ada buku PR. Biar saja di situ.')); kata.setAttribute('role', 'status');
    const tutup = tombol('Tutup', () => this.d.tutup()); tutup.prepend(kbd(T('tas')));
    const aksi = el('div', 'aksi-tas', ...(b?.aksi ?? []).map(([a, t], n) => { const q = tombol(t, () => this.lakukan(n), n ? '' : 'pokok'); q.prepend(kbd(T(n ? 'lompat' : 'interaksi'))); return q; }), tutup);
    this.akar.replaceChildren(el('p', 'muat-tas', el('span', '', `Isi ${terpakai(this.d.s)} dari ${KOTAK} kotak`), el('b', '', rupiah(this.d.s.money))), el('div', 'laci', tab, deret, kata, aksi));
    deret.children[this.ke]?.scrollIntoView({ block: 'nearest', inline: 'center' }); this.d.pilih(b);
  }
  private ganti(k: Kelompok) { if (this.kunci) return; this.kelompok = k; this.ke = 0; this.segarkan(); }
  private geserKe(n: number) { const l = this.daftar.length; if (this.kunci || !l) return; this.ke = (n + l) % l; this.segarkan(); }
  private lakukan(n: number) { const b = this.terpilih, a = b?.aksi[n]; if (b && a && !this.kunci) this.d.aksi(a[0], b); }
  private tekan = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.code === 'Tab') return;
    const t = setelan.tombol, k = e.code === 'ShiftRight' ? 'ShiftLeft' : e.code, dx = +(k === t.kanan || k === 'ArrowRight') - +(k === t.kiri || k === 'ArrowLeft'), dy = +(k === t.mundur || k === 'ArrowDown') - +(k === t.maju || k === 'ArrowUp');
    e.preventDefault(); e.stopPropagation(); if (e.repeat && !dx) return;
    if (dx) { sfx.blip(); this.geserKe(this.ke + dx); }
    else if (dy) { const ada = [...this.akar.querySelectorAll<HTMLButtonElement>('.tab-tas button')], i = ada.findIndex((q) => q.getAttribute('aria-pressed') === 'true'); ada[(i + dy + ada.length) % ada.length].click(); }
    else if (k === t.tas || k === 'Escape' || k === t.jeda) this.d.tutup();
    else if (k === 'Enter' && (document.activeElement as HTMLElement | null)?.closest?.('#tas button')) (document.activeElement as HTMLElement).click();
    else if (k === t.interaksi || k === 'Enter') this.lakukan(0); else if (k === t.lompat) this.lakukan(1);
  };
}
