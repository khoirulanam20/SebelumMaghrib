import './selingan.css';
import { layar, setelan, tulisanTombol } from '../core/setelan';
import { mainkan, sfx } from '../core/audio';
import type { GameState } from '../game/state';
import { ISI_KELERENG, TAZOS, bukaChiki, cariTazos, jenisTazos, punyaTazos, type Hadiah } from '../game/tazosAturan';
import { el, tombol } from './elemen';
import { kanvasTazos } from './gambarTazos';

// Menyobek chiki berhadiah: plastiknya disobek dengan geseran jari atau menahan tombol, lalu isinya keluar. Dunia berhenti selama itu.

type G = CanvasRenderingContext2D;
/** Layar yang menghentikan dunia. `update` mengembalikan false kalau sudah selesai. */
export interface LayarDunia { update(dt: number): boolean; buang(): void }

const MEREK = [['RASA BALADO', '#e2362c', '#7a1410', '#f7c93e'], ['RASA JAGUNG', '#2a62b8', '#142f60', '#fff0b0'], ['RASA KEJU', '#3f9a3c', '#1c4a1a', '#f6e6b0']] as const, TINTA = '#2b2024';
/** Setengah lebar dan tinggi bungkusnya, dan garis sobekannya. */
const LB = 112, TB = 145, SOBEK = -112;
const halus = (t: number) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };
function muka(g: G, m: (typeof MEREK)[number]) {
  const [rasa, dasar, tua, isi] = m, tepi = () => { g.beginPath(); g.moveTo(-LB, -TB); g.lineTo(LB, -TB); g.lineTo(LB, -TB + 22); g.quadraticCurveTo(LB - 9, 0, LB, TB - 22); g.lineTo(LB, TB); g.lineTo(-LB, TB); g.lineTo(-LB, TB - 22); g.quadraticCurveTo(-LB + 9, 0, -LB, -TB + 22); g.closePath(); }; tepi(); g.fillStyle = dasar; g.fill(); g.save(); g.clip();
  // jahitan plastik di ujung atas dan bawah, lalu kilapnya
  g.fillStyle = tua; for (const y of [-TB, TB - 20]) g.fillRect(-LB, y, LB * 2, 20); g.strokeStyle = '#ffffff50'; g.lineWidth = 3; g.beginPath(); for (let x = -LB + 6; x < LB; x += 9) for (const y of [-TB, TB - 20]) { g.moveTo(x, y + 3); g.lineTo(x, y + 17); } g.stroke();
  g.fillStyle = isi; g.beginPath(); g.arc(0, 14, 66, 0, 7); g.fill(); for (const [x, y, a] of [[-24, 0, 0.3], [20, -8, -0.4], [-4, 34, 0.1], [36, 28, 0.8], [-38, 32, -0.7]]) { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.ellipse(0, 0, 20, 13, 0, 0, 7); g.fillStyle = '#e88a2c'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#a85a14'; g.stroke(); g.beginPath(); g.ellipse(-5, -4, 7, 3.5, 0, 0, 7); g.fillStyle = '#ffd89a'; g.fill(); g.restore(); }
  g.fillStyle = '#ffffff38'; g.beginPath(); g.moveTo(-88, -118); g.lineTo(-62, -118); g.lineTo(-74, 118); g.lineTo(-94, 118); g.closePath(); g.fill();
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const tulis = (t: string, y: number, b: number, w: string) => { g.font = `800 ${b}px "Baloo 2", sans-serif`; g.lineWidth = 9; g.strokeStyle = tua; g.strokeText(t, 0, y); g.fillStyle = w; g.fillText(t, 0, y); }; g.save(); g.translate(0, -80); g.rotate(-0.07); tulis('KRIUK', 0, 52, '#ffffff'); g.restore(); tulis(rasa, -46, 17, '#ffe45a'); tulis('BERHADIAH', 92, 18, '#ffffff'); tulis('KEPING GAMBAR!', 112, 20, '#ffe45a'); g.restore();
  tepi(); g.lineWidth = 4; g.strokeStyle = TINTA; g.stroke();
}
/** Tepi sobekannya bergerigi. `x` dari -1 sampai 1. */
const gerigi = (g: G, a: number, b: number) => { const n = Math.max(1, Math.round((b - a) / 9)); for (let i = 0; i <= n; i++) g.lineTo(a + ((b - a) * i) / n, SOBEK + (i % 2 ? 4 : -4)); };
/** Bungkus yang tersobek sejauh `k` (0..1) dari kiri. `lepas` = sesudah putus, potongannya terbang (0..1). */
export function lukisBungkus(g: G, merek: number, k: number, lepas: number) {
  const m = MEREK[merek], x = -LB + 2 * LB * k; if (!k) return muka(g, m); g.save(); g.beginPath(); g.moveTo(-LB - 20, TB + 20); g.lineTo(-LB - 20, SOBEK); gerigi(g, -LB, LB); g.lineTo(LB + 20, SOBEK); g.lineTo(LB + 20, TB + 20); g.closePath(); g.clip(); muka(g, m); g.restore();
  { g.beginPath(); g.moveTo(-LB, SOBEK); g.quadraticCurveTo((-LB + x) / 2, SOBEK + 16 * k, x, SOBEK); g.quadraticCurveTo((-LB + x) / 2, SOBEK - 12 * k, -LB, SOBEK); g.closePath(); g.fillStyle = '#d9dee2'; g.fill(); g.lineWidth = 3; g.strokeStyle = TINTA; g.stroke(); }
  const potong = (a: number, b: number) => { g.beginPath(); g.moveTo(a, -TB - 20); g.lineTo(b, -TB - 20); g.lineTo(b, SOBEK); if (b > a) for (let i = 0, n = Math.max(1, Math.round((b - a) / 9)); i <= n; i++) g.lineTo(b - ((b - a) * i) / n, SOBEK + (i % 2 ? 4 : -4)); g.closePath(); g.clip(); };
  if (k < 1) { g.save(); g.beginPath(); g.rect(x, -TB - 20, LB + 20 - x, SOBEK + TB + 26); g.clip(); muka(g, m); g.restore(); }
  if (lepas < 1) { g.save(); if (k >= 1) { g.globalAlpha = 1 - lepas; g.translate(90 * lepas, -120 * lepas); } g.translate(x, SOBEK); g.rotate(0.1 + 0.55 * k + 2 * lepas); g.translate(-x, -SOBEK); potong(-LB - 20, x); muka(g, m); g.restore(); }
}
/** Isi bungkusnya di tengah (0, 0), garis tengahnya kira-kira 190. `putar` = sudut baliknya. */
export function lukisHadiah(g: G, h: Hadiah, putar: number) {
  const c = Math.cos(putar), depan = c >= 0; g.save(); g.scale(Math.max(0.03, Math.abs(c)), 1);
  if (h.jenis === 'tazos' || h.jenis === 'emas') g.drawImage(kanvasTazos(depan ? (h.jenis === 'tazos' ? h.id : 'emas') : 'belakang', 384), -96, -96, 192, 192);
  else if (h.jenis === 'kelereng') for (const [x, y, w, u] of [[-36, 8, '#4d9fd0', '#f7c93e'], [38, -6, '#d9584c', '#fff0c0']] as const) { g.beginPath(); g.arc(x, y, 42, 0, 7); g.fillStyle = w; g.fill(); g.lineWidth = 5; g.strokeStyle = TINTA; g.stroke(); g.beginPath(); g.moveTo(x - 30, y + 4); g.quadraticCurveTo(x, y - 34, x + 30, y + 4); g.quadraticCurveTo(x, y + 28, x - 30, y + 4); g.fillStyle = u; g.fill(); g.beginPath(); g.ellipse(x - 14, y - 22, 9, 6, -0.6, 0, 7); g.fillStyle = '#ffffffd0'; g.fill(); }
  else { g.fillStyle = '#fff6df'; g.strokeStyle = TINTA; g.lineWidth = 5; g.beginPath(); g.rect(-92, -52, 184, 104); g.fill(); g.stroke(); g.strokeStyle = '#d8322c'; g.lineWidth = 3; g.strokeRect(-82, -42, 164, 84); g.fillStyle = '#d8322c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 26px "Baloo 2", sans-serif'; g.fillText('SELAMAT!', 0, -20); g.font = '800 26px "Baloo 2", sans-serif'; g.fillText('DAPAT 1 LAGI', 0, 16); }
  g.restore();
}
/** Sinar yang berputar di belakang hadiah baru. */
export function lukisSinar(g: G, t: number, kuat: number, warna: string) { g.save(); g.globalAlpha = 0.4 * kuat; g.fillStyle = warna; for (let i = 0; i < 12; i++) { const a = t * 0.35 + (i * Math.PI) / 6; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 210, Math.sin(a) * 210); g.lineTo(Math.cos(a + 0.24) * 210, Math.sin(a + 0.24) * 210); g.closePath(); g.fill(); } g.restore(); }

const LEPAS = 0.45, KELUAR = 1.15;
export class LayarChiki implements LayarDunia {
  private akar = el('section'); private kanvas = el('canvas'); private kata = el('div', 'kata'); private aksi = el('div', 'aksi'); private g = this.kanvas.getContext('2d')!; private merek = Math.floor(Math.random() * 3); private k = 0; private t = 0; private hadiah: Hadiah | null = null; private tampil = false; private selesai = false; private tahan = false; private geser: { x: number; k: number } | null = null; private bunyi = 0;
  private remah: { x: number; y: number; vx: number; vy: number; r: number }[] = [];
  constructor(private s: GameState) {
    this.akar.id = 'chiki'; this.akar.className = 'selingan'; this.akar.setAttribute('role', 'dialog'); this.akar.setAttribute('aria-label', 'Membuka Kriuk'); this.kata.setAttribute('role', 'status'); this.akar.append(this.kanvas, el('div', 'bawah', this.kata, this.aksi)); document.body.append(this.akar);
    addEventListener('keydown', this.tekan, true); addEventListener('keyup', this.lepas, true); this.akar.addEventListener('pointerdown', (e) => { if (!(e.target as Element).closest('button')) { this.geser = { x: e.clientX, k: this.k }; this.akar.setPointerCapture(e.pointerId); } });
    this.akar.addEventListener('pointermove', (e) => { if (this.geser && !this.hadiah) this.maju(this.geser.k + (e.clientX - this.geser.x) / (2 * LB * this.skala) - this.k); }); for (const n of ['pointerup', 'pointercancel'] as const) this.akar.addEventListener(n, () => { this.geser = null; }); this.tulis();
  }
  buang() { removeEventListener('keydown', this.tekan, true); removeEventListener('keyup', this.lepas, true); this.akar.remove(); }
  private get skala() { return Math.min((innerHeight * 0.58) / (2 * TB), (innerWidth * 0.62) / (2 * LB)); }
  private tombolnya(t: string, huruf: string, fn: () => void, kelas = '') { const q = tombol(t, fn, kelas), k = el('kbd', '', huruf); k.setAttribute('aria-hidden', 'true'); q.prepend(k); return q; }
  private tulis() {
    const { s, hadiah: h } = this, T = tulisanTombol, tutup = this.tombolnya(h ? 'Simpan' : 'Nanti saja', T('tas'), () => this.tutup());
    if (!h) { this.kata.replaceChildren(el('h2', '', 'Sobek bungkusnya'), el('p', '', layar.sentuh ? 'Geser jari dari kiri ke kanan' : `Tahan ${T('interaksi')}, atau geser dengan mouse`)); this.aksi.replaceChildren(tutup); return; }
    if (!this.tampil) { this.kata.replaceChildren(); this.aksi.replaceChildren(); return; }
    const q = h.jenis === 'tazos' ? cariTazos(h.id)! : null, n = jenisTazos(s), judul = q ? q.nama : h.jenis === 'emas' ? 'Keping emas!' : h.jenis === 'kelereng' ? `${ISI_KELERENG} kelereng` : 'Dapat 1 lagi!';
    const isi = q ? (h.jenis === 'tazos' && h.baru ? (n === TAZOS.length ? 'Lengkap! Dua puluh gambar, semuanya punyaku.' : q.kata) : `Dobel, jadi punya ${punyaTazos(s, q.id)}. Bisa ditukar atau diadu.`) : h.jenis === 'emas' ? 'Langka banget. Yang ini nggak buat diadu.' : h.jenis === 'kelereng' ? 'Bukan keping gambar, tapi lumayan.' : 'Sebungkus lagi, gratis.';
    this.kata.replaceChildren(el('h2', '', judul, ...(h.jenis === 'tazos' && h.baru ? [el('span', '', ` Baru, ${n} dari ${TAZOS.length}`)] : [])), el('p', '', isi)); this.aksi.replaceChildren(...(s.chiki ? [this.tombolnya(`Buka lagi (${s.chiki})`, T('interaksi'), () => this.lagi(), 'pokok')] : []), tutup);
  }
  private lagi() { if (!this.tampil || !this.s.chiki) return; this.k = this.t = 0; this.hadiah = null; this.tampil = this.tahan = false; this.geser = null; this.remah = []; this.merek = (this.merek + 1) % MEREK.length; this.tulis(); }
  private tutup() { if (this.hadiah && !this.tampil) { this.t = LEPAS + KELUAR; return; } this.selesai = true; }
  private maju(d: number) {
    if (this.hadiah || d <= 0) return; this.k = Math.min(1, this.k + d); if ((this.bunyi += d) > 0.16) { this.bunyi = 0; sfx.kertas(); }
    if (this.k < 1) return; this.hadiah = bukaChiki(this.s, Math.random); if (!this.hadiah) { this.selesai = true; return; } this.t = 0; mainkan('klik', { menu: true, vol: 0.4, laju: 0.7 }); for (let i = 0; i < 16; i++) this.remah.push({ x: (Math.random() - 0.5) * 150, y: SOBEK, vx: (Math.random() - 0.5) * 260, vy: -140 - Math.random() * 260, r: 4 + Math.random() * 7 }); this.tulis();
  }
  update(dt: number): boolean {
    if (this.selesai) return false; if (this.tahan) this.maju(dt * 1.25); this.t += dt; const { hadiah: h, g, t } = this, dpr = Math.min(2, devicePixelRatio || 1), w = innerWidth, tinggi = innerHeight, S = this.skala;
    if (this.kanvas.width !== Math.round(w * dpr) || this.kanvas.height !== Math.round(tinggi * dpr)) { this.kanvas.width = Math.round(w * dpr); this.kanvas.height = Math.round(tinggi * dpr); }
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.kanvas.width, this.kanvas.height); g.setTransform(S * dpr, 0, 0, S * dpr, (w / 2) * dpr, tinggi * 0.36 * dpr); g.lineJoin = 'round';
    const naik = h ? halus((t - LEPAS * 0.7) / KELUAR) : 0, baru = !!h && (h.jenis !== 'tazos' || h.baru);
    if (h && baru && naik > 0.8) lukisSinar(g, t, (naik - 0.8) / 0.2, h.jenis === 'emas' ? '#ffd23a' : '#fff0b0');
    if (naik < 1) { g.save(); g.translate(0, 330 * halus((naik - 0.25) / 0.75)); g.rotate(h ? 0 : Math.sin(t * 2.2) * 0.02 + (this.tahan || this.geser ? Math.sin(t * 40) * 0.008 : 0)); lukisBungkus(g, this.merek, this.k, h ? Math.min(1, t / LEPAS) : 0); g.restore(); }
    for (const q of this.remah) { q.vy += 900 * dt; q.x += q.vx * dt; q.y += q.vy * dt; g.beginPath(); g.ellipse(q.x, q.y, q.r, q.r * 0.7, q.x, 0, 7); g.fillStyle = '#f0a83c'; g.fill(); }
    if (h && naik > 0) { g.save(); g.translate(0, SOBEK * (1 - naik) - Math.sin(naik * Math.PI) * 70); g.scale(0.35 + 0.85 * naik, 0.35 + 0.85 * naik); lukisHadiah(g, h, (1 - naik) * Math.PI * (h.jenis === 'tazos' || h.jenis === 'emas' ? 5 : 2)); g.restore(); }
    if (h && !this.tampil && naik >= 1) { this.tampil = true; baru ? sfx.win() : sfx.coin(); this.tulis(); }
    return true;
  }
  private lepas = (e: KeyboardEvent) => { if (e.code === setelan.tombol.interaksi || e.code === 'Enter' || e.code === 'Space' || e.code === 'ArrowRight') this.tahan = false; };
  private tekan = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.code === 'Tab') return; const t = setelan.tombol, k = e.code, fokus = document.activeElement as HTMLElement | null; e.preventDefault(); e.stopPropagation(); if (e.repeat) return;
    if (k === t.tas || k === 'Escape' || k === t.jeda) return this.tutup(); if (k === 'Enter' && fokus?.closest?.('#chiki button')) return fokus.click();
    if (k !== t.interaksi && k !== 'Enter' && k !== 'Space' && k !== 'ArrowRight') return; if (!this.hadiah) this.tahan = true; else if (!this.tampil) this.t = LEPAS + KELUAR; else if (k !== 'ArrowRight') this.s.chiki ? this.lagi() : this.tutup();
  };
}
