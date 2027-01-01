import './selingan.css';
import { layar, setelan, tulisanTombol } from '../core/setelan';
import { sfx } from '../core/audio';
import type { GameState } from '../game/state';
import { BENTUK, KAPAL_Y, KOSONG, PerangAngkasa, SusunBalok, type Bunyi, type Pencet } from '../game/gimbotAturan';
import { el, tombol } from './elemen';
import type { LayarDunia } from './layarChiki';

// Main gimbot: alatnya di depan mata, layarnya hijau empat warna seperti aslinya. Dunia berhenti selama itu.

type G = CanvasRenderingContext2D; type Tekan = keyof Pencet;
const W = 160, H = 144, TERANG = '#c6d264', MUDA = '#93a83e', TUA = '#4d6b33', GELAP = '#1e3320', TINTA = '#2b2024';
/** Huruf tiga kali lima titik, satu angka oktal per baris. */
const HURUF: Record<string, string> = { A: '25755', B: '65656', C: '34443', D: '65556', E: '74647', F: '74644', G: '34553', H: '55755', I: '72227', J: '11152', K: '55655', L: '44447', M: '57755', N: '65555', O: '25552', P: '65644', Q: '25563', R: '65655', S: '34216', T: '72222', U: '55557', V: '55552', W: '55775', X: '55255', Y: '55222', Z: '71247', 0: '75557', 1: '26227', 2: '71747', 3: '71717', 4: '55711', 5: '74717', 6: '74757', 7: '71111', 8: '75757', 9: '75717', '.': '00002', '-': '00700', '!': '22202', '>': '42124' };
const tulis = (g: G, t: string, x: number, y: number, w = GELAP, b = 1, tengah = false) => { g.fillStyle = w; if (tengah) x = Math.round(x - (t.length * 4 - 1) * b * 0.5); [...t].forEach((c, i) => [...(HURUF[c] ?? '')].forEach((d, r) => { for (let k = 0; k < 3; k++) if (+d & (4 >> k)) g.fillRect(x + (i * 4 + k) * b, y + r * b, b, b); })); };
/** Gambar delapan kali delapan titik, satu byte per baris. */
const cap = (g: G, p: number[], x: number, y: number, w = GELAP) => { g.fillStyle = w; p.forEach((r, j) => { for (let i = 0; i < 8; i++) if (r & (128 >> i)) g.fillRect(Math.round(x) - 4 + i, Math.round(y) - 4 + j, 1, 1); }); };
const MUSUH = [[[0x18, 0x3c, 0x7e, 0xdb, 0xff, 0x24, 0x5a, 0xa5], [0x18, 0x3c, 0x7e, 0xdb, 0xff, 0x5a, 0x81, 0x42]], [[0x42, 0x24, 0x7e, 0xdb, 0xff, 0xbd, 0xa5, 0x18], [0x42, 0xa5, 0xbd, 0xdb, 0xff, 0x7e, 0x24, 0x42]], [[0x3c, 0x7e, 0xff, 0x99, 0xff, 0x66, 0x5a, 0xc3], [0x3c, 0x7e, 0xff, 0x99, 0xff, 0x24, 0x5a, 0x66]]];
const KAPAL = [0x10, 0x10, 0x38, 0x38, 0x7c, 0xfe, 0xfe, 0xd6], LEDAK = [0x91, 0x52, 0x00, 0xc3, 0x00, 0x4a, 0x91, 0x10], BONUS = [0x00, 0x3c, 0x7e, 0xdb, 0xff, 0x66, 0x00, 0x00];
/** Satu kotak balok: tiap bentuk punya isi sendiri, supaya terbaca tanpa warna. */
const kotak = (g: G, b: number, x: number, y: number) => { g.fillStyle = GELAP; g.fillRect(x, y, 8, 8); g.fillStyle = [TUA, TERANG, MUDA, TUA, MUDA, TERANG, TUA][b]; g.fillRect(x + 1, y + 1, 6, 6); g.fillStyle = [TERANG, GELAP, GELAP, MUDA, TUA, MUDA, GELAP][b]; if (b % 2) g.fillRect(x + 3, y + 3, 2, 2); else { g.fillRect(x + 2, y + 2, 4, 1); g.fillRect(x + 2, y + 2, 1, 4); } };
export function lukisBalok(g: G, q: SusunBalok, t: number) {
  g.fillStyle = MUDA; g.fillRect(0, 0, W, H); g.fillStyle = TUA; for (const x of [10, 98]) { g.fillRect(x, 0, 6, H); g.fillStyle = MUDA; for (let y = -2; y < H; y += 8) g.fillRect(x, y, 6, 1); g.fillStyle = TUA; } g.fillStyle = TERANG; g.fillRect(17, 0, 80, H);
  q.papan.forEach((r, y) => r.forEach((b, x) => { if (b && !(q.penuh.includes(y) && Math.floor(t * 12) % 2)) kotak(g, b - 1, 17 + x * 8, y * 8); })); if (!q.penuh.length) for (const [x, y] of q.kotak()) if (y >= 0) kotak(g, q.kini.b, 17 + x * 8, y * 8);
  const isi = (n: string, v: number, y: number) => { g.fillStyle = TERANG; g.fillRect(107, y, 50, 20); g.fillStyle = GELAP; g.fillRect(107, y, 50, 1); g.fillRect(107, y + 19, 50, 1); tulis(g, n, 110, y + 4, TUA); const a = String(v); tulis(g, a, 155 - a.length * 4, y + 12); }; isi('NILAI', q.nilai, 6); isi('LEVEL', q.level, 32); isi('BARIS', q.baris, 58);
  g.fillStyle = TERANG; g.fillRect(107, 86, 50, 50); g.strokeStyle = GELAP; g.strokeRect(107.5, 86.5, 49, 49); tulis(g, 'LANJUT', 132, 90, TUA, 1, true); const { n, isi: k } = BENTUK[q.lanjut]; for (const [x, y] of k) kotak(g, q.lanjut, 132 - n * 4 + x * 8, (n === 4 ? 102 : 106) + y * 8);
}
const BINTANG = Array.from({ length: 26 }, (_, i) => [(i * 67) % W, 14 + ((i * 41) % 112)]);
export function lukisAngkasa(g: G, q: PerangAngkasa, t: number) {
  g.fillStyle = TERANG; g.fillRect(0, 0, W, H); g.fillStyle = MUDA; for (const [x, y] of BINTANG) if ((x + Math.floor(t * 2)) % 7) g.fillRect(x, y, 1, 1);
  tulis(g, String(q.nilai).padStart(5, '0'), 4, 3); tulis(g, `GELOMBANG ${q.gelombang}`, 80, 3, TUA, 1, true); for (let i = 0; i < q.nyawa; i++) cap(g, KAPAL, 153 - i * 10, 5); g.fillStyle = TUA; g.fillRect(0, 11, W, 1); g.fillRect(0, 138, W, 1);
  for (const m of q.musuh) cap(g, MUSUH[m.jenis][q.kaki], m.x, m.y, m.jenis === 1 ? TUA : GELAP); if (q.bonus) cap(g, BONUS, q.bonus.x, 17); g.fillStyle = TUA; for (const b of q.benteng) b.petak.forEach((ada, i) => { if (ada) g.fillRect(b.x + (i % 7) * 2, b.y + Math.floor(i / 7) * 2, 2, 2); });
  g.fillStyle = GELAP; for (const p of q.peluru) g.fillRect(Math.round(p.x), Math.round(p.y) - 2, 1, 5); for (const p of q.bom) { const z = Math.floor(p.y / 3) % 2; g.fillRect(Math.round(p.x) + z, Math.round(p.y) - 2, 1, 2); g.fillRect(Math.round(p.x) + 1 - z, Math.round(p.y), 1, 2); } for (const l of q.ledakan) cap(g, LEDAK, l.x, l.y);
  if (!q.kalah && !(q.kebal && Math.floor(t * 10) % 2)) cap(g, KAPAL, q.x, KAPAL_Y);
}
const NADA: Record<Bunyi, [number[], number]> = { geser: [[330], 0.025], putar: [[440, 520], 0.025], jatuh: [[150, 110], 0.035], baris: [[520, 660, 780], 0.055], empat: [[520, 660, 780, 1040, 1320], 0.065], tembak: [[1100, 800, 560], 0.022], kena: [[300, 180], 0.035], meledak: [[240, 180, 130, 90], 0.06], naik: [[660, 880, 1100], 0.08], kalah: [[440, 370, 311, 262, 196], 0.13] };

interface Letak { S: number; cx: number; cy: number; w: number; h: number; lx: number; ly: number; ls: number; dx: number; dy: number; ax: number; ay: number; bx: number; by: number; r: number }
export class LayarGimbot implements LayarDunia {
  private akar = el('section'); private kanvas = el('canvas'); private aksi = el('div', 'aksi'); private g = this.kanvas.getContext('2d')!; private lcd = el('canvas'); private l = this.lcd.getContext('2d')!; private selesai = false; private t = 0; private nyala = 0; private pilih = 0; private main: SusunBalok | PerangAngkasa | null = null; private henti = false; private rekorBaru = false; private usai = 0;
  private kunci = new Set<string>(); private jari = new Map<number, Tekan[]>(); private ketuk = new Set<Tekan>(); private lalu: Pencet = KOSONG;
  constructor(private s: GameState) {
    this.lcd.width = W; this.lcd.height = H; this.akar.id = 'gimbot'; this.akar.className = 'selingan'; this.akar.setAttribute('role', 'dialog'); this.akar.setAttribute('aria-label', 'Main gimbot: Susun Balok dan Perang Angkasa'); this.akar.append(this.kanvas, el('div', 'bawah', this.aksi)); document.body.append(this.akar);
    addEventListener('keydown', this.tekan, true); addEventListener('keyup', this.lepas, true); const sentuh = (e: PointerEvent) => { const k = this.kena(e.clientX, e.clientY); this.jari.set(e.pointerId, k); return k; };
    this.akar.addEventListener('pointerdown', (e) => { if ((e.target as Element).closest('button')) return; this.akar.setPointerCapture(e.pointerId); for (const k of sentuh(e)) this.ketuk.add(k); }); this.akar.addEventListener('pointermove', (e) => { if (this.jari.has(e.pointerId)) sentuh(e); }); for (const n of ['pointerup', 'pointercancel'] as const) this.akar.addEventListener(n, (e) => void this.jari.delete(e.pointerId)); this.tombolBawah();
  }
  buang() { removeEventListener('keydown', this.tekan, true); removeEventListener('keyup', this.lepas, true); this.akar.remove(); }
  private tombolnya(t: string, huruf: string, fn: () => void) { const q = tombol(t, fn), k = el('kbd', '', huruf); k.setAttribute('aria-hidden', 'true'); q.prepend(k); return q; }
  private tombolBawah() {
    const T = tulisanTombol, simpan = this.tombolnya('Simpan gimbot', T('berhenti'), () => (this.selesai = true)), jeda = this.main && !this.main.kalah ? [this.tombolnya(this.henti ? 'Lanjut' : 'Jeda', T('jeda'), () => this.jeda()), this.tombolnya('Ganti game', T('tas'), () => this.keMenu())] : this.main ? [this.tombolnya('Ganti game', T('tas'), () => this.keMenu())] : [];
    const cara = layar.sentuh ? [] : [el('p', '', !this.main ? `${T('maju')} ${T('mundur')} memilih, ${T('interaksi')} mulai` : this.main instanceof SusunBalok ? `${T('kiri')} ${T('kanan')} geser, ${T('mundur')} turun cepat, ${T('interaksi')} putar` : `${T('kiri')} ${T('kanan')} bergerak, ${T('interaksi')} atau ${T('lompat')} menembak`)]; this.aksi.replaceChildren(...cara, ...jeda, simpan);
  }
  private jeda() { if (!this.main || this.main.kalah) return; this.henti = !this.henti; this.tombolBawah(); }
  private keMenu() { this.catat(); this.main = null; this.henti = false; sfx.gimbot([520, 390], 0.05); this.tombolBawah(); }
  private mulai() { this.main = this.pilih ? new PerangAngkasa() : new SusunBalok(); this.henti = this.rekorBaru = false; this.usai = 0; sfx.gimbot([523, 659, 784, 1047], 0.07); this.tombolBawah(); }
  /** Nilai tertingginya ikut tersimpan, juga kalau berhenti di tengah. */
  private catat() { const m = this.main; if (!m) return; const k = m instanceof SusunBalok ? 'rekorBalok' : 'rekorAngkasa'; if (m.nilai > this.s[k]) { this.s[k] = m.nilai; this.rekorBaru = true; } }
  /** Alatnya tegak di layar biasa, dan melebar di HP yang dipegang mendatar. Ukuran dalam titik LCD. */
  private get letak(): Letak {
    const lebar = layar.sentuh && innerWidth > innerHeight, w = lebar ? 384 : 216, h = lebar ? 184 : 330, bawah = layar.sentuh ? 52 : 92, S = Math.min((innerHeight - bawah - 12) / h, (innerWidth - 16) / w, 4), cx = innerWidth / 2, cy = (innerHeight - bawah) / 2 + 4;
    return lebar ? { S, cx, cy, w, h, lx: -80, ly: -74, ls: 1, dx: -138, dy: 6, ax: 156, ay: -12, bx: 122, by: 22, r: 19 } : { S, cx, cy, w, h, lx: -80, ly: -138, ls: 1, dx: -60, dy: 72, ax: 74, ay: 56, bx: 36, by: 78, r: 15 };
  }
  private kena(x: number, y: number): Tekan[] {
    const q = this.letak, u = (x - q.cx) / q.S, v = (y - q.cy) / q.S, dx = u - q.dx, dy = v - q.dy, l = Math.hypot(dx, dy), a = Math.hypot(u - q.ax, v - q.ay), b = Math.hypot(u - q.bx, v - q.by); if (Math.min(a, b) < q.r * 1.7) return [a < b ? 'a' : 'b']; if (l > 50) return []; if (l < 7) return [];
    return Math.abs(dx) > Math.abs(dy) ? [dx > 0 ? 'kanan' : 'kiri'] : [dy > 0 ? 'bawah' : 'atas'];
  }
  private get pencet(): Pencet {
    const t = setelan.tombol, k = this.kunci, ada = (n: Tekan, ...c: string[]) => c.some((q) => k.has(q)) || this.ketuk.has(n) || [...this.jari.values()].some((j) => j.includes(n));
    return { kiri: ada('kiri', t.kiri, 'ArrowLeft'), kanan: ada('kanan', t.kanan, 'ArrowRight'), atas: ada('atas', t.maju, 'ArrowUp'), bawah: ada('bawah', t.mundur, 'ArrowDown'), a: ada('a', t.interaksi, t.lompat, 'Enter'), b: ada('b', t.putarKiri, 'Backspace') };
  }
  update(dt: number): boolean {
    if (this.selesai) { this.catat(); return false; } this.t += dt; this.nyala += dt; const p = this.pencet, baru = (k: Tekan) => p[k] && !this.lalu[k], m = this.main; this.ketuk.clear();
    if (!m) { if (this.nyala > 0.9) { if (baru('atas') || baru('bawah')) { this.pilih ^= 1; sfx.gimbot([440], 0.04); } if (baru('a')) this.mulai(); } }
    else if (this.henti) { if (baru('a')) this.jeda(); }
    else if (m.kalah) { this.usai += dt; if (this.usai > 0.8 && baru('a')) this.mulai(); }
    else { for (let sisa = Math.min(dt, 0.1); sisa > 1e-4; sisa -= 1 / 60) m.langkah(Math.min(sisa, 1 / 60), p); const b = m.bunyi.splice(0), n = b[b.length - 1]; if (n) sfx.gimbot(...NADA[n]); if (m.kalah) { this.catat(); this.tombolBawah(); } }
    this.lalu = p; this.lukis(p); return true;
  }
  private lukisLcd() {
    const g = this.l, m = this.main, s = this.s; if (m instanceof SusunBalok) lukisBalok(g, m, this.t); else if (m) lukisAngkasa(g, m, this.t);
    else {
      g.fillStyle = TERANG; g.fillRect(0, 0, W, H); const y = Math.min(0, -60 + this.nyala * 90); tulis(g, 'GIMBOT', 80, 20 + y, GELAP, 4, true); g.fillStyle = TUA; g.fillRect(34, 46 + y, 92, 2);
      if (this.nyala > 0.75) { [['SUSUN BALOK', s.rekorBalok], ['PERANG ANGKASA', s.rekorAngkasa]].forEach(([n, r], i) => { const ya = i === this.pilih, v = 66 + i * 32; if (ya) { g.fillStyle = MUDA; g.fillRect(14, v - 6, 132, 26); } tulis(g, String(n), 28, v, GELAP, 2); tulis(g, `REKOR ${r}`, 28, v + 13, TUA); if (ya && Math.floor(this.t * 3) % 2) tulis(g, '>', 18, v, GELAP, 2); }); }
      return;
    }
    const papan = (...k: [string, number][]) => { const h = k.reduce((a, [, b]) => a + b * 5 + 6, 8); let y = Math.round((H - h) / 2); g.fillStyle = GELAP; g.fillRect(24, y, 112, h); g.fillStyle = TERANG; g.fillRect(26, y + 2, 108, h - 4); y += 7; for (const [t, b] of k) { tulis(g, t, 80, y, GELAP, b, true); y += b * 5 + 6; } };
    if (this.henti) papan(['JEDA', 3]); else if (m.kalah && this.usai > 0.5) papan(['SELESAI', 3], [`NILAI ${m.nilai}`, 2], [this.rekorBaru ? 'REKOR BARU!' : 'A UNTUK MAIN LAGI', 1]);
  }
  private lukis(p: Pencet) {
    this.lukisLcd(); const { g } = this, q = this.letak, dpr = Math.min(2, devicePixelRatio || 1), w = Math.round(innerWidth * dpr), h = Math.round(innerHeight * dpr), S = q.S * dpr, masuk = 1 - (1 - Math.min(1, this.t / 0.3)) ** 3; if (this.kanvas.width !== w || this.kanvas.height !== h) { this.kanvas.width = w; this.kanvas.height = h; }
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.setTransform(S, 0, 0, S, q.cx * dpr, (q.cy + (1 - masuk) * innerHeight) * dpr); const bulat = (x: number, y: number, a: number, b: number, r: number | number[], c: string, garis = 2) => { g.beginPath(); g.roundRect(x, y, a, b, r); g.fillStyle = c; g.fill(); if (garis) { g.lineWidth = garis; g.strokeStyle = TINTA; g.stroke(); } };
    // badan plastiknya, lalu bingkai layar
    bulat(-q.w / 2, -q.h / 2, q.w, q.h, q.h < q.w ? 40 : [14, 14, 44, 14], '#c9c6b8', 3); bulat(-q.w / 2 + 5, -q.h / 2 + 4, q.w - 10, 5, 3, '#ffffff66', 0); bulat(q.lx - 14, q.ly - 15, W + 28, H + 31, q.h < q.w ? 12 : [8, 8, 30, 8], '#5d5f73');
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 6px "Baloo 2", sans-serif'; g.fillStyle = '#cfd0dc'; g.fillText('LAYAR HIJAU ASLI', 0, q.ly - 7.5); g.fillStyle = '#e2362c'; g.beginPath(); g.arc(q.lx - 7, q.ly + 46, 2.4, 0, 7); g.fill(); g.font = 'italic 800 12px "Baloo 2", sans-serif'; g.fillStyle = q.h < q.w ? '#e4e4ee' : '#3a3f86'; g.fillText('GIMBOT', 0, q.ly + H + (q.h < q.w ? 9 : 25));
    g.imageSmoothingEnabled = false; g.drawImage(this.lcd, q.lx, q.ly); g.strokeStyle = '#1e332030'; g.lineWidth = 0.14; g.beginPath(); for (let i = 1; i < W; i++) { g.moveTo(q.lx + i, q.ly); g.lineTo(q.lx + i, q.ly + H); } for (let i = 1; i < H; i++) { g.moveTo(q.lx, q.ly + i); g.lineTo(q.lx + W, q.ly + i); } g.stroke(); g.fillStyle = '#ffffff12'; g.beginPath(); g.moveTo(q.lx, q.ly); g.lineTo(q.lx + 62, q.ly); g.lineTo(q.lx + 14, q.ly + H); g.lineTo(q.lx, q.ly + H); g.fill();
    // tombol arah dan dua tombol bulat, turun sedikit waktu ditekan
    const k = layar.sentuh ? 1.25 : 1; g.save(); g.translate(q.dx, q.dy); g.scale(k, k); g.beginPath(); const a = 8.5, b = 26; for (const [x, y] of [[-a, -b], [a, -b], [a, -a], [b, -a], [b, a], [a, a], [a, b], [-a, b], [-a, a], [-b, a], [-b, -a], [-a, -a]]) g.lineTo(x, y); g.closePath(); g.fillStyle = '#33333d'; g.fill(); g.lineWidth = 2; g.strokeStyle = TINTA; g.stroke(); for (const [ya, x, y] of [[p.kiri, -1, 0], [p.kanan, 1, 0], [p.atas, 0, -1], [p.bawah, 0, 1]] as const) { g.fillStyle = ya ? '#ffd35a' : '#6b6b78'; g.beginPath(); g.moveTo(x * 22, y * 22); g.lineTo(x * 15 + y * 4.5, y * 15 + x * 4.5); g.lineTo(x * 15 - y * 4.5, y * 15 - x * 4.5); g.fill(); } g.restore();
    for (const [ya, x, y, n] of [[p.a, q.ax, q.ay, 'A'], [p.b, q.bx, q.by, 'B']] as const) { g.beginPath(); g.arc(x, y + (ya ? 1.5 : 0), q.r, 0, 7); g.fillStyle = ya ? '#7d2038' : '#a42c4c'; g.fill(); g.lineWidth = 2; g.strokeStyle = TINTA; g.stroke(); g.fillStyle = '#ffe3ea'; g.font = '800 13px "Baloo 2", sans-serif'; g.fillText(n, x, y + 1 + (ya ? 1.5 : 0)); }
    if (q.h > q.w) { g.strokeStyle = '#8d8a7c'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < 5; i++) { g.moveTo(44 + i * 9, 142); g.lineTo(54 + i * 9, 120); } g.stroke(); }
  }
  private lepas = (e: KeyboardEvent) => { this.kunci.delete(e.code); };
  private tekan = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.code === 'Tab') return; const t = setelan.tombol, k = e.code, fokus = document.activeElement as HTMLElement | null; e.preventDefault(); e.stopPropagation(); if (e.repeat) return;
    if (k === t.berhenti) { this.selesai = true; return; } if (k === 'Escape') return; /* Esc juga melepas kursor dan layar penuh, jadi tidak dipakai di sini */ if (k === t.tas) { if (this.main) this.keMenu(); else this.selesai = true; return; } if (k === t.jeda) return this.jeda(); if (k === 'Enter' && fokus?.closest?.('#gimbot button')) return fokus.click(); this.kunci.add(k); const n = ({ [t.kiri]: 'kiri', ArrowLeft: 'kiri', [t.kanan]: 'kanan', ArrowRight: 'kanan', [t.maju]: 'atas', ArrowUp: 'atas', [t.mundur]: 'bawah', ArrowDown: 'bawah', [t.interaksi]: 'a', [t.lompat]: 'a', Enter: 'a', [t.putarKiri]: 'b', Backspace: 'b' } as Record<string, Tekan>)[k]; if (n) this.ketuk.add(n); // ketukan yang lebih pendek dari satu gambar tetap dihitung
  };
}
