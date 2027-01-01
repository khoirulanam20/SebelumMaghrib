import './warung.css';
import { setelan, tulisanTombol } from '../core/setelan';
import { sfx } from '../core/audio';
import { tampil } from '../core/ucapan';
import { rupiah, type GameState } from '../game/state';
import { BARANG, ISI, isiKeranjang, total, type Jual, type Keranjang } from '../game/warungAturan';
import { el, tombol } from './elemen';

// Tulisan dan tombol saat membeli di warung. Barangnya sendiri terangkat di raknya; yang menggerakkannya game/beliWarung.ts.

export interface TuanLapak { s: GameState; keranjang: Keranjang; dijual: Jual[]; halangan(n: Jual): string | null; pilih(n: Jual): void; /** Nomor barang yang ditunjuk di layar, atau -1. */ kena(x: number, y: number): number; tambah(n: Jual): void; kurang(n: Jual): void; bayar(): void; tutup(): void; /** Ditekan selagi Mbah menghitung. */ cepat(): void }
export class LayarLapak {
  private akar = el('section'); private ucap = el('p', 'ucap'); private ke = 0; private mulai: { x: number; y: number } | null = null; private membayar = false;
  constructor(private d: TuanLapak) {
    this.akar.id = 'lapak'; this.akar.setAttribute('role', 'dialog'); this.akar.setAttribute('aria-label', 'Jajan di warung'); this.ucap.setAttribute('role', 'status'); document.body.append(this.akar);
    addEventListener('keydown', this.tekan, true); this.akar.addEventListener('pointerdown', (e) => { this.mulai = (e.target as Element).closest('button') ? null : { x: e.clientX, y: e.clientY }; });
    this.akar.addEventListener('pointerup', (e) => { const m = this.mulai; this.mulai = null; if (!m) return; if (this.membayar) return this.d.cepat(); const dx = e.clientX - m.x; if (Math.abs(dx) > 40) return this.geser(dx < 0 ? 1 : -1); const n = this.d.kena(e.clientX, e.clientY); if (n >= 0 && n !== this.ke) { sfx.blip(); this.ke = n; this.segarkan(); } });
    this.segarkan();
  }
  buang() { removeEventListener('keydown', this.tekan, true); this.akar.remove(); }
  /** Yang sedang diucapkan. */
  kata(siapa: string, teks: string) { this.ucap.replaceChildren(...(teks ? [el('b', '', siapa), tampil(teks)] : [])); }
  bayar() { this.membayar = true; this.akar.classList.add('bayar'); this.segarkan(); }
  segarkan() {
    const { d } = this, n = d.dijual[this.ke], k = d.keranjang, isi = isiKeranjang(k), [banyak, satuan, kata] = ISI[n], alasan = d.halangan(n), T = tulisanTombol, kbd = (t: string) => { const q = el('kbd', '', t); q.setAttribute('aria-hidden', 'true'); return q; };
    const tomb = (t: string, huruf: string, fn: () => void, kelas = '', bisa = true) => { const q = tombol(t, fn, kelas); q.prepend(kbd(huruf)); if (!bisa) q.setAttribute('aria-disabled', 'true'); return q; }, panah = (t: string, label: string, ke: number) => { const q = tombol(t, () => this.geser(ke)); q.setAttribute('aria-label', label); return q; };
    const h = el('h2', '', `${BARANG[n].nama} `, el('span', '', rupiah(BARANG[n].harga))), ada = k[n] ?? 0, p = el('p', alasan ? 'alasan' : '', alasan ?? (ada ? `Kamu ambil ${ada * banyak} ${satuan}.` : kata)); p.setAttribute('role', 'status');
    this.akar.replaceChildren(
      el('div', 'atas', el('p', '', isi.length ? `Yang dibeli: ${isi.map(([b, j]) => `${BARANG[b].nama.toLowerCase()} ${j * ISI[b][0]}`).join(', ')}` : 'Belum ada yang diambil'), el('b', '', `Uangmu ${rupiah(d.s.money)}`)),
      el('div', 'bawah', this.ucap, el('div', 'pilih', panah('‹', 'Barang sebelumnya', -1), el('div', 'kata', h, p), panah('›', 'Barang berikutnya', 1)),
        el('div', 'aksi', tomb('Ambil', T('interaksi'), () => this.ambil(), isi.length ? '' : 'pokok', !alasan), ...(ada ? [tomb('Kembalikan', T('mundur'), () => this.kembali())] : []), ...(isi.length ? [tomb(`Bayar ${rupiah(total(k))}`, T('lompat'), () => this.d.bayar(), 'pokok')] : []), tomb('Tutup', T('tas'), () => this.d.tutup()))));
    d.pilih(n);
  }
  private ambil() { if (this.membayar) return; const n = this.d.dijual[this.ke]; if (this.d.halangan(n)) return sfx.fail(); this.d.tambah(n); this.segarkan(); }
  private kembali() { const n = this.d.dijual[this.ke]; if (this.membayar || !this.d.keranjang[n]) return; this.d.kurang(n); this.segarkan(); }
  private geser(dx: number) { if (this.membayar) return; const l = this.d.dijual.length; sfx.blip(); this.ke = (this.ke + dx + l) % l; this.segarkan(); }
  private tekan = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.code === 'Tab') return;
    const t = setelan.tombol, k = e.code === 'ShiftRight' ? 'ShiftLeft' : e.code, dx = +(k === t.kanan || k === 'ArrowRight') - +(k === t.kiri || k === 'ArrowLeft'), fokus = document.activeElement as HTMLElement | null;
    e.preventDefault(); e.stopPropagation(); if (e.repeat && !dx) return; if (this.membayar) return this.d.cepat();
    if (dx) this.geser(dx); else if (k === 'Enter' && fokus?.closest?.('#lapak button')) fokus.click(); else if (k === t.interaksi || k === 'Enter' || k === t.maju || k === 'ArrowUp') this.ambil(); else if (k === t.mundur || k === 'ArrowDown' || k === 'Backspace') this.kembali();
    else if (k === t.lompat) { if (total(this.d.keranjang)) this.d.bayar(); } else if (k === t.tas || k === 'Escape' || k === t.jeda) this.d.tutup();
  };
}
