import { sfx } from '../core/audio';
import { ditunjuk, isiRoda, jamDanUang, type IsiRoda, type Keadaan, type Pegang } from '../game/roda';
import { adaSenang } from '../game/senang';
import type { GameState } from '../game/state';
import { el } from './elemen';
import { IKON } from './hud';
import { gambar } from './tas';

// Tampilan Roda Mainan: delapan bagian, dan keterangannya di tengah. Dibuka selama tombolnya ditahan.
const DALAM = 88, LUAR = 188, SELA = 0.035;
const titik = (r: number, a: number) => `${(Math.sin(a) * r).toFixed(1)} ${(-Math.cos(a) * r).toFixed(1)}`;
const potong = (i: number, n: number) => { const l = (2 * Math.PI) / n, a = (i - 0.5) * l + SELA, b = (i + 0.5) * l - SELA, k = SELA * (LUAR / DALAM - 1); return `M${titik(DALAM, a + k)}A${DALAM} ${DALAM} 0 0 1 ${titik(DALAM, b - k)}L${titik(LUAR, b)}A${LUAR} ${LUAR} 0 0 0 ${titik(LUAR, a)}Z`; };

/** Gambar benda yang dipegang, juga untuk tombol di layar sentuh. */
export const gambarPegang = (n: Pegang) => { if (n !== 'kosong') return gambar(n === 'bekal' ? 'cilok' : n); const s = el('span', 'gambar'); s.innerHTML = '<svg viewBox="0 0 64 64" fill="none" aria-hidden="true"><path d="M20 34V17q0-4 3.500-4t3.500 4v-4q0-4 3.500-4t3.500 4v3q0-4 3.500-4t3.500 4v5q0-4 3.500-4t3.500 4v18q0 17-15 17-10 0-14-8L13 38q-2-4 1-5.500t6 1.500z" fill="#f1bd8c" stroke="#7a4a2a" stroke-width="2.500" stroke-linejoin="round"/><path d="M27 17v13M34 16v14M41 21v10" stroke="#7a4a2a" stroke-width="2.500" stroke-linecap="round"/></svg>'; return s; };

export class LayarRoda {
  private akar = el('div'); private isi: (IsiRoda | null)[] = []; private di = -1; private kini: Pegang = 'kosong'; private cari = -1; terbuka = false;
  constructor() { this.akar.id = 'roda'; this.akar.hidden = true; document.body.append(this.akar); }
  /** `cari` = mainan yang sedang diajarkan: bagiannya berkedip dan tulisan di tengahnya memberi tahu caranya. */
  buka(s: GameState, k: Keadaan, kini: Pegang, cari?: Pegang) {
    this.terbuka = true; this.kini = kini; this.di = -1; this.isi = isiRoda(s, k); this.cari = cari && cari !== kini ? this.isi.findIndex((q) => q?.id === cari && !q.alasan) : -1; const n = this.isi.length;
    const svg = `<svg viewBox="-200 -200 400 400" aria-hidden="true">${this.isi.map((q, i) => `<path d="${potong(i, n)}" class="${q ? (q.alasan ? 'redup' : 'ada') : 'kosong'}${q?.id === kini ? ' kini' : ''}${i === this.cari ? ' cari' : ''}"/>`).join('')}</svg>`;
    const piring = el('div', 'piring'); piring.innerHTML = svg;
    this.isi.forEach((q, i) => { if (!q) return; const a = (i / n) * 2 * Math.PI, b = el('div', `isi${q.alasan ? ' redup' : ''}`, gambarPegang(q.id), ...(q.jumlah ? [el('b', '', String(q.jumlah))] : [])); b.style.left = `${50 + Math.sin(a) * 34.5}%`; b.style.top = `${50 - Math.cos(a) * 34.5}%`; piring.append(b); });
    const badan = el('div', 'badan-roda', ...(['perut', 'tenaga', 'senang'] as const).filter((b) => b !== 'senang' || adaSenang(s)).map((b) => { const q = el('i'); q.innerHTML = IKON[b]; q.style.setProperty('--isi', `${Math.round(s[b] * 100)}%`); return q; }));
    const tengah = el('div', 'tengah', el('strong'), el('span'), badan, el('small', '', jamDanUang(s))); tengah.setAttribute('role', 'status'); piring.append(tengah);
    this.akar.replaceChildren(piring); this.akar.hidden = false; this.tulis(); sfx.blip();
  }
  /** Arah yang ditunjuk mouse atau jempol, dalam piksel dari tengah. */
  arah(x: number, y: number) { const i = ditunjuk(x, y); if (i === this.di || i < 0) return; this.di = i; if (this.isi[i]) sfx.blip(); this.tulis(); }
  private tulis() {
    const pilih = this.di < 0 ? this.isi.findIndex((q) => q?.id === this.kini) : this.di, q = this.isi[pilih] ?? null, [nama, ket] = this.akar.querySelectorAll('.tengah > strong, .tengah > span');
    this.akar.querySelectorAll('path').forEach((p) => p.classList.remove('tunjuk')); this.akar.querySelectorAll('.piring > svg:first-child path')[this.di < 0 && this.cari >= 0 ? -1 : pilih]?.classList.add('tunjuk');
    if (this.di < 0 && this.cari >= 0) { nama.textContent = `Arahkan ke ${this.isi[this.cari]!.nama.toLowerCase()}`; ket.textContent = 'lalu lepas'; return; }
    nama.textContent = q ? q.nama : 'Belum punya'; ket.textContent = q?.alasan ?? (q?.jumlah ? `${q.jumlah} ${q.id === 'jagung' ? 'genggam' : q.id === 'bekal' ? 'jajan' : 'butir'}` : '');
  }
  /** Tutup, dan kembalikan yang dipilih. null = tidak jadi, atau belum bisa dipakai. */
  tutup(): Pegang | null { if (!this.terbuka) return null; this.terbuka = false; this.akar.hidden = true; const q = this.isi[this.di]; return q && !q.alasan ? q.id : null; }
}
