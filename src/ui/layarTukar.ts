import './selingan.css';
import { setelan, tulisanTombol } from '../core/setelan';
import { sfx } from '../core/audio';
import type { GameState } from '../game/state';
import { bawaan, dobel, punyaTazos, tukar, type Tazos, type TemanTazos } from '../game/tazosAturan';
import { el, tombol } from './elemen';
import { gambarTazos } from './gambarTazos';
import type { LayarDunia } from './layarChiki';

/** Bertukar tazos: satu yang dobel dengan satu yang dibawa temannya. Dunia berhenti selama itu. */
export class LayarTukar implements LayarDunia {
  private akar = el('section'); private isi: [Tazos[], Tazos[]]; private ke: [number, number] = [0, 0]; private baris = 0; private selesai = false;
  constructor(private s: GameState, private teman: TemanTazos, private usai: (dapat: Tazos | null) => void) {
    this.isi = [dobel(s).map(([q]) => q), bawaan(s, teman)]; const baru = this.isi[1].findIndex((q) => !punyaTazos(s, q.id)); if (baru > 0) this.ke[1] = baru;
    this.akar.id = 'tukar'; this.akar.className = 'selingan'; this.akar.setAttribute('role', 'dialog'); this.akar.setAttribute('aria-label', `Tukar keping gambar sama ${teman}`); document.body.append(this.akar); addEventListener('keydown', this.tekan, true); this.segarkan();
  }
  buang() { removeEventListener('keydown', this.tekan, true); this.akar.remove(); }
  update() { return !this.selesai; }
  private segarkan() {
    const { s, isi, ke } = this, T = tulisanTombol, kbd = (t: string) => { const k = el('kbd', '', t); k.setAttribute('aria-hidden', 'true'); return k; }, beri = isi[0][ke[0]], minta = isi[1][ke[1]], sama = beri.id === minta.id;
    const deret = (b: 0 | 1, judul: string) => el('div', `baris${this.baris === b ? ' kini' : ''}`, el('h3', '', judul), el('div', 'keping', ...isi[b].map((q, i) => { const n = punyaTazos(s, q.id), k = tombol(gambarTazos(q.id), () => { this.baris = b; this.ke[b] = i; this.segarkan(); }); k.setAttribute('aria-label', q.nama); k.setAttribute('aria-pressed', String(i === ke[b])); if (b === 0) k.append(el('b', '', String(n))); else if (!n) k.append(el('b', 'baru', 'Baru')); return k; })));
    const oke = tombol('Tukar', () => this.jadi(), 'pokok'), tutup = tombol('Nggak jadi', () => { this.usai(null); this.selesai = true; }); oke.prepend(kbd(T('interaksi'))); tutup.prepend(kbd(T('tas'))); if (sama) oke.setAttribute('aria-disabled', 'true');
    const kata = el('p', 'kata', sama ? 'Gambarnya sama. Pilih yang lain.' : `${beri.nama} ditukar ${minta.nama}`); kata.setAttribute('role', 'status'); this.akar.replaceChildren(el('div', 'papan', deret(0, 'Punyamu yang dobel'), deret(1, `Punya ${this.teman}`)), el('div', 'bawah', kata, el('div', 'aksi', oke, tutup)));
    for (const q of this.akar.querySelectorAll('[aria-pressed=true]')) q.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  private jadi() { const beri = this.isi[0][this.ke[0]], minta = this.isi[1][this.ke[1]]; if (this.selesai) return; if (!tukar(this.s, this.teman, beri.id, minta.id)) return sfx.fail(); sfx.coin(); this.usai(minta); this.selesai = true; }
  private tekan = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.code === 'Tab') return; const t = setelan.tombol, k = e.code, dx = +(k === t.kanan || k === 'ArrowRight') - +(k === t.kiri || k === 'ArrowLeft'), dy = +(k === t.mundur || k === 'ArrowDown') - +(k === t.maju || k === 'ArrowUp'), fokus = document.activeElement as HTMLElement | null; e.preventDefault(); e.stopPropagation(); if (e.repeat && !dx) return;
    if (dx) { const n = this.isi[this.baris].length; this.ke[this.baris] = (this.ke[this.baris] + dx + n) % n; sfx.blip(); this.segarkan(); } else if (dy) { this.baris = 1 - this.baris; sfx.blip(); this.segarkan(); } else if (k === t.tas || k === 'Escape' || k === t.jeda) { this.usai(null); this.selesai = true; } else if (k === 'Enter' && fokus?.closest?.('#tukar .aksi button')) fokus.click(); else if (k === t.interaksi || k === 'Enter') this.jadi();
  };
}
