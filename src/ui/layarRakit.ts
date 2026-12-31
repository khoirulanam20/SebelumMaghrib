import './selingan.css';
import { layar, setelan, tulisanTombol } from '../core/setelan';
import { mainkan, sfx } from '../core/audio';
import type { GameState } from '../game/state';
import { GAMBAR, IKAT, LEM, MOTIF, RAUT, TARIK_PAS, TARIK_PUTUS, WARNA, buatLayangan, catatanLayangan, jadikan, sebutan, type Hias, type Layangan, type Umur } from '../game/layangAturan';
import { el, tombol } from './elemen';
import { lukisLayangan, ujung } from './gambarLayang';
import type { LayarDunia } from './layarChiki';

// Membuat layangan: meraut bilah, mengikat rangka, memilih kertas, lalu mengelem. Dunia berhenti selama itu.

type G = CanvasRenderingContext2D;
export type Tahap = 'raut' | 'ikat' | 'hias' | 'lem' | 'jadi';
const TINTA = '#2b2024', PANJANG = 210, KULIT: Record<Umur, [string, string]> = { m: ['#a9cf62', '#7ea83e'], p: ['#7f9f3e', '#566f28'], t: ['#cdb560', '#94803a'] };
/** Letak tanda di belahan bilah untuk rautan ke-`i`, dan lebar melesetnya sampai penuh. */
export const tandaRaut = (i: number) => 0.5 + [0.12, -0.08, 0.2, 0.02, 0.26, -0.14][i % 6], LEBAR_RAUT = 0.3;
/** Letak olesan ke-`i` di keliling layangan, 0..1. */
export const tandaLem = (i: number) => (i + 0.5) / LEM;
const petak = (g: G, x: number, y: number, w: number, h: number, warna: string, tebal = 4) => { g.beginPath(); g.rect(x, y, w, h); g.fillStyle = warna; g.fill(); if (tebal) { g.lineWidth = tebal; g.strokeStyle = TINTA; g.stroke(); } };
/** Bilah yang diraut bergantian. `raut` = hasil sejauh ini, `pisau` = letak pisaunya 0..1. */
export function lukisRaut(g: G, u: Umur, raut: number[], pisau: number, serut: number) {
  const i = raut.length, kini = i < RAUT, sisi = i % 2 ? 1 : -1, tebal = [0, 1].map((s) => { const q = raut.filter((_, k) => k % 2 === s); return 26 - q.reduce((a, e) => a + 4 + e * 4, 0); }), miring = Math.max(-0.16, Math.min(0.16, (tebal[1] - tebal[0]) * 0.011)); g.save(); g.lineJoin = 'round';
  // jari yang menyangga di tengah: bilah yang berat sebelah langsung turun
  g.beginPath(); g.moveTo(-15, 96); g.lineTo(-13, 34); g.quadraticCurveTo(0, 20, 13, 34); g.lineTo(15, 96); g.closePath(); g.fillStyle = '#d99a6c'; g.fill(); g.lineWidth = 4; g.strokeStyle = TINTA; g.stroke(); g.rotate(miring);
  for (const s of [-1, 1]) { const t = tebal[s < 0 ? 0 : 1]; g.beginPath(); g.moveTo(0, -13); g.lineTo(s * PANJANG, -t / 2); g.lineTo(s * PANJANG, t / 2); g.lineTo(0, 13); g.closePath(); g.fillStyle = kini && s === sisi ? KULIT[u][0] : KULIT[u][1]; g.fill(); g.lineWidth = 4; g.strokeStyle = TINTA; g.stroke(); g.lineWidth = 3; g.strokeStyle = '#ffffff50'; g.beginPath(); g.moveTo(s * 14, -5); g.lineTo(s * (PANJANG - 14), -t / 4); g.stroke(); }
  g.lineWidth = 5; g.strokeStyle = KULIT[u][0]; for (const x of [-130, 0, 130]) { g.beginPath(); g.moveTo(x, -11); g.lineTo(x, 11); g.stroke(); }
  if (kini) {
    const x = sisi * PANJANG * tandaRaut(i), p = sisi * PANJANG * pisau; g.fillStyle = '#8ee05a'; g.fillRect(x - 11, -30, 22, 60); g.lineWidth = 3; g.strokeStyle = '#1c4a1a'; g.strokeRect(x - 11, -30, 22, 60); g.save(); g.translate(p, -12); g.scale(sisi, 1); g.rotate(-0.5);
    g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -50); g.quadraticCurveTo(26, -34, 20, 0); g.closePath(); g.fillStyle = '#dfe6e8'; g.fill(); g.lineWidth = 4; g.strokeStyle = TINTA; g.stroke(); petak(g, -1, -96, 17, 46, '#8a5a35'); g.restore();
  }
  if (serut < 1 && i) { const s = i % 2 ? -1 : 1, x = s * PANJANG * tandaRaut(i - 1); g.globalAlpha = 1 - serut; g.lineWidth = 7; g.strokeStyle = '#f0e2a4'; g.beginPath(); g.arc(x + s * 34 * serut, -34 - 80 * serut + 130 * serut * serut, 13, 0.5 + serut * 4, 5.2 + serut * 4); g.stroke(); }
  g.restore();
}
/** Ikatan ke-`ke`: dua bilah bersilang dan benang yang dikencangkan. `kencang` = 0 sampai putus. */
export function lukisIkat(g: G, u: Umur, ke: number, kencang: number, putus: boolean) {
  g.save(); g.lineJoin = 'round'; g.lineCap = 'round'; const [a, b] = KULIT[u]; g.save(); g.rotate(ke ? 0.04 : 0); petak(g, -17, -130, 34, 250, a); g.restore(); g.save(); g.rotate(ke ? -1.05 : Math.PI / 2 + 0.03); petak(g, -14, -150, 28, 300, b); g.restore();
  const n = 5, longgar = (1 - Math.min(1, kencang / TARIK_PAS)) * 13; for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const d = (i - 2) * 8; for (const [w, t] of [[TINTA, 7], ['#f4efe6', 4]] as const) { g.strokeStyle = w; g.lineWidth = t; g.beginPath(); g.moveTo(-27 - longgar + d * 0.4, s * (25 + longgar) + d * 0.5); g.quadraticCurveTo(d, s * -longgar, 27 + longgar + d * 0.4, -s * (25 + longgar) + d * 0.5); g.stroke(); } }
  g.strokeStyle = '#f4efe6'; g.lineWidth = 4; const y = -36 - kencang * 24; g.beginPath(); if (putus) { g.moveTo(30, -26); g.quadraticCurveTo(60, -10, 66, 16); g.moveTo(150, y - 30); g.quadraticCurveTo(170, y, 160, y + 20); } else { g.moveTo(30, -26); g.quadraticCurveTo(90, -26 + (1 - Math.min(1, kencang)) * 40, 160 + kencang * 26, y); } g.stroke();
  // pengukur: hijau = pas
  const X = -190, T = 200, h = (v: number) => T / 2 - (v / 1.15) * T; petak(g, X, -T / 2, 26, T, '#1b1430'); g.fillStyle = '#8ee05a'; g.fillRect(X + 2, h(TARIK_PAS + 0.09), 22, h(TARIK_PAS - 0.09) - h(TARIK_PAS + 0.09)); g.fillStyle = '#e2362c'; g.fillRect(X + 2, -T / 2 + 2, 22, h(TARIK_PUTUS) + T / 2 - 2); g.fillStyle = '#fff'; g.fillRect(X - 8, h(Math.min(1.15, kencang)) - 3, 42, 6); g.restore();
}
/** Letak di keliling layangan, `t` 0..1 searah jarum jam dari ujung atas. */
export function keliling(l: Layangan, t: number, R: number): [number, number] { const q = ujung(l), k = (((t % 1) + 1) % 1) * 4, i = Math.floor(k), a = q[i], b = q[(i + 1) % 4], f = k - i; return [(a[0] + (b[0] - a[0]) * f) * R, (a[1] + (b[1] - a[1]) * f) * R]; }
/** Mengelem pinggirnya. `kuas` = letak kuasnya di keliling. */
export function lukisLem(g: G, l: Layangan, lem: number[], kuas: number) {
  const R = 135; lukisLayangan(g, l, R); g.lineWidth = 4; g.strokeStyle = TINTA; for (let i = 0; i < LEM; i++) { const [x, y] = keliling(l, tandaLem(i), R), sudah = i < lem.length; g.beginPath(); g.arc(x, y, 15, 0, 7); g.fillStyle = !sudah ? (i === lem.length ? '#8ee05a' : '#ffffff60') : lem[i] < 0.35 ? '#fffbe6' : '#e8a13a'; g.fill(); g.stroke(); }
  if (lem.length < LEM) { const [x, y] = keliling(l, kuas, R); g.save(); g.translate(x, y); g.rotate(0.5); petak(g, -7, -84, 14, 56, '#c8452f'); petak(g, -9, -32, 18, 14, '#c9cfd0'); g.beginPath(); g.moveTo(-9, -18); g.lineTo(9, -18); g.lineTo(2, 4); g.lineTo(-5, 4); g.closePath(); g.fillStyle = '#fffbe6'; g.fill(); g.stroke(); g.restore(); }
}
/** Ekor kertas yang melambai di bawah layangan. */
export function lukisEkor(g: G, l: Layangan, R: number, t: number) { g.save(); g.translate(0, R); g.lineWidth = 3; g.strokeStyle = TINTA; g.beginPath(); g.moveTo(0, 0); for (let i = 1; i <= 8; i++) g.lineTo(Math.sin(t * 2.4 + i * 0.8) * i * 2.2, i * 9); g.stroke(); for (let i = 2; i <= 8; i += 2) { const x = Math.sin(t * 2.4 + i * 0.8) * i * 2.2, y = i * 9; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 13, y - 7); g.lineTo(x - 13, y + 7); g.lineTo(x + 13, y - 7); g.lineTo(x + 13, y + 7); g.closePath(); g.fillStyle = WARNA[i % 4 ? l.a : l.b]; g.fill(); g.stroke(); } g.restore(); }

const HIAS = ['a', 'b', 'motif', 'gambar'] as const, BANYAK = { a: WARNA.length, b: WARNA.length, motif: MOTIF.length, gambar: GAMBAR.length }, NAMA = { a: 'Kertas 1', b: 'Kertas 2', motif: 'Pola', gambar: 'Gambar' };
export class LayarRakit implements LayarDunia {
  private akar = el('section'); private kanvas = el('canvas'); private kata = el('div', 'kata'); private aksi = el('div', 'aksi'); private g = this.kanvas.getContext('2d')!; private t = 0; private tahap: Tahap = 'raut'; private selesai = false;
  private raut: number[] = []; private ikat: number[] = []; private lem: number[] = []; private hias: Hias = { a: Math.floor(Math.random() * 4), b: 4, motif: 1, gambar: 0 }; private baris = 0; private pisau = 0; private serut = 1; private tahan = false; private kencang = 0; private jeda = 0; private putus = false; private u: Umur; private jadi: Layangan | null = null;
  /** `usai` dipanggil dengan layangannya, atau null kalau berhenti di tengah. */
  constructor(private s: GameState, private usai: (l: Layangan | null) => void) {
    this.u = s.bambu[0] as Umur; this.akar.id = 'rakit'; this.akar.className = 'selingan'; this.akar.setAttribute('role', 'dialog'); this.akar.setAttribute('aria-label', 'Membuat layangan'); this.kata.setAttribute('role', 'status'); this.akar.append(this.kanvas, el('div', 'bawah', this.kata, this.aksi)); document.body.append(this.akar);
    addEventListener('keydown', this.tekan, true); addEventListener('keyup', this.lepas, true); this.akar.addEventListener('pointerdown', (e) => { if ((e.target as Element).closest('button')) return; this.akar.setPointerCapture(e.pointerId); this.pencet(); }); for (const n of ['pointerup', 'pointercancel'] as const) this.akar.addEventListener(n, () => this.angkat()); this.tulis();
  }
  buang() { removeEventListener('keydown', this.tekan, true); removeEventListener('keyup', this.lepas, true); this.akar.remove(); this.usai(this.jadi); }
  private get bakal() { return buatLayangan(this.u, this.raut, this.ikat, this.tahap === 'hias' ? [0] : this.lem.length ? this.lem : [0], this.hias); }
  private tombolnya(t: string, huruf: string, fn: () => void, kelas = '') { const q = tombol(t, fn, kelas); if (huruf) { const k = el('kbd', '', huruf); k.setAttribute('aria-hidden', 'true'); q.prepend(k); } return q; }
  private tulis() {
    const T = tulisanTombol, ketuk = layar.sentuh ? 'Ketuk layar' : `Tekan ${T('interaksi')} atau klik`, batal = this.tombolnya('Nanti saja', T('tas'), () => (this.selesai = true)), l = this.jadi;
    const [judul, isi] = this.tahap === 'raut' ? [`Raut bilahnya, ${this.raut.length % 2 ? 'kanan' : 'kiri'} (${Math.min(RAUT, this.raut.length + 1)} dari ${RAUT})`, `${ketuk} waktu pisaunya di garis hijau. Kiri kanan harus sama berat.`] : this.tahap === 'ikat' ? [`Ikat rangkanya (${Math.min(IKAT, this.ikat.length + 1)} dari ${IKAT})`, this.putus ? 'Putus! Disambung lagi, tapi jadi kendor.' : `${layar.sentuh ? 'Tahan jarimu' : `Tahan ${T('interaksi')} atau klik`}, lepas waktu benangnya di hijau.`]
      : this.tahap === 'hias' ? ['Pilih kertasnya', layar.sentuh ? 'Ketuk tulisannya untuk mengganti' : `${T('kiri')} ${T('kanan')} mengganti, ${T('maju')} ${T('mundur')} pindah baris`] : this.tahap === 'lem' ? [`Lem pinggirnya (${Math.min(LEM, this.lem.length + 1)} dari ${LEM})`, `${ketuk} waktu kuasnya di bulatan hijau.`] : [`Jadi! Layangan ${sebutan(l!).toLowerCase()}`, catatanLayangan(l!)];
    this.kata.replaceChildren(el('h2', '', judul), el('p', '', isi)); if (this.tahap === 'jadi') return void this.aksi.replaceChildren(this.tombolnya('Bawa', T('interaksi'), () => (this.selesai = true), 'pokok')); if (this.tahap !== 'hias') return void this.aksi.replaceChildren(batal);
    this.aksi.replaceChildren(...HIAS.map((h, i) => { const q = this.tombolnya(`${NAMA[h]}${h === 'motif' ? `: ${MOTIF[this.hias.motif]}` : h === 'gambar' ? `: ${GAMBAR[this.hias.gambar]}` : ''}`, '', () => { this.baris = i; this.ganti(1); }, 'pilih'); if (h === 'a' || h === 'b') { const w = el('i'); w.style.background = WARNA[this.hias[h]]; q.append(w); } q.setAttribute('aria-pressed', String(i === this.baris)); return q; }), this.tombolnya('Tempel', T('interaksi'), () => this.lanjut('lem'), 'pokok'), batal);
  }
  private ganti(d: number) { const h = HIAS[this.baris]; this.hias = { ...this.hias, [h]: (this.hias[h] + d + BANYAK[h]) % BANYAK[h] }; sfx.kertas(); this.tulis(); }
  private lanjut(t: Tahap) { this.tahap = t; this.pisau = this.kencang = 0; this.jeda = 0.35; this.tahan = false; if (t === 'jadi') { const l = this.bakal; if (jadikan(this.s, l)) this.jadi = l; else { this.selesai = true; return; } l.kuat + l.rapi > 1.4 && Math.abs(l.miring) < 0.3 ? sfx.win() : sfx.coin(); } this.tulis(); }
  private pencet() {
    if (this.jeda > 0) return;
    if (this.tahap === 'raut') { this.catatRaut((this.pisau - tandaRaut(this.raut.length)) / LEBAR_RAUT); } else if (this.tahap === 'ikat') { this.tahan = true; this.kencang = 0; this.putus = false; this.tulis(); }
    else if (this.tahap === 'lem') { const d = this.pisau - tandaLem(this.lem.length); if (d > -0.11) this.catatLem(Math.min(1, Math.abs(d) / 0.075)); } else if (this.tahap === 'jadi') this.selesai = true;
  }
  private angkat() { if (!this.tahan) return; this.tahan = false; if (this.tahap === 'ikat' && this.kencang > 0.12) this.catatIkat(); }
  private catatRaut(e: number) { this.raut.push(Math.max(-1, Math.min(1, e))); this.serut = this.pisau = 0; this.jeda = 0.3; mainkan('langkah_rumput_jalan', { menu: true, vol: 0.6, laju: 1.3 + Math.random() * 0.3 }); this.raut.length === RAUT ? this.lanjut('ikat') : this.tulis(); }
  private catatIkat() { this.ikat.push(this.kencang); this.putus = this.kencang >= TARIK_PUTUS; this.putus ? sfx.fail() : mainkan('klik', { menu: true, vol: 0.4, laju: 0.8 }); this.jeda = this.putus ? 0.9 : 0.45; this.tahan = false; this.tulis(); }
  private catatLem(m: number) { this.lem.push(m); sfx.kertas(); this.lem.length === LEM ? this.lanjut('jadi') : this.tulis(); }
  update(dt: number): boolean {
    if (this.selesai) return false; this.t += dt; this.jeda = Math.max(0, this.jeda - dt); this.serut = Math.min(1, this.serut + dt * 1.8); const { g, t } = this, w = innerWidth, h = innerHeight, dpr = Math.min(2, devicePixelRatio || 1), S = Math.min((h * 0.6) / 330, (w * 0.9) / 520);
    if (this.tahap === 'raut' && !this.jeda) { this.pisau += dt * (0.55 + this.raut.length * 0.06); if (this.pisau >= 1) this.catatRaut(1); }
    if (this.tahap === 'ikat') { if (this.tahan) { this.kencang += dt * (0.55 + this.ikat.length * 0.15); if (this.kencang >= TARIK_PUTUS) this.catatIkat(); } else if (!this.jeda) { if (this.ikat.length === IKAT) this.lanjut('hias'); else this.kencang = Math.max(0, this.kencang - dt * 2); } }
    if (this.tahap === 'lem' && !this.jeda) { this.pisau += dt * 0.2; if (this.pisau > tandaLem(this.lem.length) + 0.1) this.catatLem(1); }
    if (this.kanvas.width !== Math.round(w * dpr) || this.kanvas.height !== Math.round(h * dpr)) { this.kanvas.width = Math.round(w * dpr); this.kanvas.height = Math.round(h * dpr); }
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.kanvas.width, this.kanvas.height); g.setTransform(S * dpr, 0, 0, S * dpr, (w / 2) * dpr, h * 0.35 * dpr);
    if (this.tahap === 'raut') lukisRaut(g, this.u, this.raut, this.pisau, this.serut); else if (this.tahap === 'ikat') lukisIkat(g, this.u, Math.min(1, this.jeda && !this.tahan ? this.ikat.length - 1 : this.ikat.length), this.kencang, this.putus); else if (this.tahap === 'lem') lukisLem(g, this.bakal, this.lem, this.pisau);
    else { const l = this.jadi ?? this.bakal; g.save(); g.rotate(Math.sin(t * 1.6) * 0.04 + l.miring * 0.12); lukisEkor(g, l, 118, t); lukisLayangan(g, l, 118); g.restore(); }
    return true;
  }
  private lepas = (e: KeyboardEvent) => { if (e.code === setelan.tombol.interaksi || e.code === 'Enter' || e.code === 'Space') this.angkat(); };
  private tekan = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.code === 'Tab') return; const t = setelan.tombol, k = e.code, fokus = document.activeElement as HTMLElement | null; e.preventDefault(); e.stopPropagation(); if (e.repeat) return;
    if (k === t.tas || k === 'Escape' || k === t.jeda) { this.selesai = true; return; } if (k === 'Enter' && fokus?.closest?.('#rakit button')) return fokus.click();
    if (this.tahap === 'hias') { const d = k === t.kiri || k === 'ArrowLeft' ? -1 : k === t.kanan || k === 'ArrowRight' ? 1 : 0, b = k === t.maju || k === 'ArrowUp' ? -1 : k === t.mundur || k === 'ArrowDown' ? 1 : 0; if (d) return this.ganti(d); if (b) { this.baris = (this.baris + b + HIAS.length) % HIAS.length; return this.tulis(); } if ((k === t.interaksi || k === 'Enter' || k === 'Space') && !this.jeda) this.lanjut('lem'); return; }
    if (k === t.interaksi || k === 'Enter' || k === 'Space') this.pencet();
  };
}
