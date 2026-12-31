import { WARNA, type Layangan } from '../game/layangAturan';

// Gambar layangan dari sifatnya: yang berat sebelah terlihat miring, yang asal ditempel keriput dan belepotan lem.

type G = CanvasRenderingContext2D;
const TINTA = '#2b2024';
/** Empat ujungnya, setengah tingginya = 1: atas, kanan, bawah, kiri. Sayap yang berat turun dan melebar. */
export function ujung(l: Pick<Layangan, 'miring'>): [number, number][] { const m = l.miring; return [[0, -1], [0.82 * (1 + m * 0.1), -0.27 + m * 0.13], [0, 1], [-0.82 * (1 - m * 0.1), -0.27 - m * 0.13]]; }
const acak = (n: number) => { const v = Math.sin(n * 91.7) * 43758.5; return v - Math.floor(v); };
const GAMBARNYA: ((g: G, w: string) => void)[] = [
  () => {},
  (g, w) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.13 : 0.31; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fillStyle = w; g.fill(); g.stroke(); },
  (g, w) => { for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 0.25, 0, 0.17, 0.2, 0, 0, 7); g.fillStyle = '#fff'; g.fill(); g.stroke(); g.beginPath(); g.arc(s * 0.22, 0.04, 0.085, 0, 7); g.fillStyle = TINTA; g.fill(); } g.beginPath(); g.moveTo(-0.24, 0.32); g.quadraticCurveTo(0, 0.5, 0.24, 0.32); g.lineTo(0.12, 0.34); g.lineTo(0.06, 0.44); g.lineTo(0, 0.37); g.lineTo(-0.06, 0.44); g.lineTo(-0.12, 0.34); g.closePath(); g.fillStyle = w; g.fill(); g.stroke(); },
  (g, w) => { g.beginPath(); g.moveTo(-0.36, 0); g.quadraticCurveTo(-0.08, -0.3, 0.2, 0); g.lineTo(0.38, -0.18); g.lineTo(0.38, 0.18); g.lineTo(0.2, 0); g.quadraticCurveTo(-0.08, 0.3, -0.36, 0); g.closePath(); g.fillStyle = w; g.fill(); g.stroke(); g.beginPath(); g.arc(-0.2, -0.04, 0.035, 0, 7); g.fillStyle = TINTA; g.fill(); },
  (g, w) => { g.beginPath(); for (const [x, y] of [[0.06, -0.42], [-0.22, 0.06], [-0.02, 0.06], [-0.1, 0.46], [0.24, -0.08], [0.04, -0.08], [0.18, -0.42]]) g.lineTo(x, y); g.closePath(); g.fillStyle = w; g.fill(); g.stroke(); },
];
/** Bagian yang sudah jadi saat dirakit: 0 = rangka, 1 = berkertas. */
export function lukisLayangan(g: G, l: Layangan, R: number, kertas = 1) {
  const [atas, kanan, bawah, kiri] = ujung(l), a = WARNA[l.a], b = WARNA[l.b], bidang = (...q: [number, number][]) => { g.beginPath(); for (const [x, y] of q) g.lineTo(x, y); g.closePath(); }, tengah: [number, number] = [0, (kanan[1] + kiri[1]) / 2]; g.save(); g.scale(R, R); g.lineJoin = 'round'; g.lineCap = 'round';
  if (kertas > 0) {
    g.save(); g.globalAlpha *= kertas; bidang(atas, kanan, bawah, kiri); g.clip(); g.fillStyle = a; g.fillRect(-1.1, -1.1, 2.2, 2.2); g.fillStyle = b;
    if (l.motif === 1) { bidang([0, -1.1], [1.1, -1.1], [1.1, 1.1], [0, 1.1]); g.fill(); } else if (l.motif === 2) { bidang(atas, [1.1, -1.1], kanan, tengah); g.fill(); bidang(bawah, [-1.1, 1.1], kiri, tengah); g.fill(); } else if (l.motif === 3) for (const y of [-0.5, 0.15, 0.8]) { bidang([-1.1, y + 0.4], [1.1, y - 0.4], [1.1, y - 0.12], [-1.1, y + 0.68]); g.fill(); }
    // kertas keriput: lipatan gelap dan terang dari pinggir ke tengah
    const k = 1 - l.rapi; for (let i = 0, n = Math.round(k * 16); i < n; i++) { const s = acak(i + 1) * 6.3, r = 0.35 + acak(i + 40) * 0.5, x = Math.cos(s) * r * 0.7, y = Math.sin(s) * r - 0.05, p = 0.1 + acak(i + 80) * 0.22; g.lineWidth = 0.022; for (const [d, w] of [[0, '#00000050'], [0.022, '#ffffff70']] as const) { g.strokeStyle = w; g.beginPath(); g.moveTo(x + d, y + d); g.quadraticCurveTo(x * 0.8 + d, y * 0.7 + p * 0.5 + d, x * 0.55 + d, y * 0.55 + d); g.stroke(); } }
    for (let i = 0, n = Math.round(Math.max(0, k - 0.15) * 11); i < n; i++) { const t = acak(i + 7), [p, q] = [[atas, kanan], [kanan, bawah], [bawah, kiri], [kiri, atas]][i % 4], x = (p[0] + (q[0] - p[0]) * t) * 0.9, y = (p[1] + (q[1] - p[1]) * t) * 0.9; g.beginPath(); g.ellipse(x, y, 0.05 + acak(i + 19) * 0.06, 0.04, t * 3, 0, 7); g.fillStyle = '#fffbe6d0'; g.fill(); }
    g.save(); g.translate(0, 0.06); g.scale(1.15, 1.15); g.strokeStyle = TINTA; g.lineWidth = 0.035; GAMBARNYA[l.gambar](g, l.gambar === 2 ? '#fff' : l.motif === 0 ? b : WARNA[l.a === 4 || l.b === 4 ? 1 : 4]); g.restore(); g.restore();
    bidang(atas, kanan, bawah, kiri); g.lineWidth = 0.035; g.strokeStyle = TINTA; g.globalAlpha = kertas; g.stroke(); g.globalAlpha = 1;
  }
  // bilah tegak dan bilah lengkung. Yang berat lebih tebal
  const tebal = 0.03 + 0.045 * l.berat, bilah = () => { g.beginPath(); g.moveTo(...atas); g.lineTo(...bawah); g.moveTo(...kiri); g.quadraticCurveTo(0, -0.27 - 0.42, ...kanan); g.stroke(); }; g.strokeStyle = TINTA; g.lineWidth = tebal + 0.03; bilah(); g.strokeStyle = '#d7b066'; g.lineWidth = tebal; bilah(); g.restore();
}
/** Kanvas persegi untuk layangan di dunia. Tepinya tembus pandang. */
export function kanvasLayangan(l: Layangan, besar = 256) { const c = document.createElement('canvas'); c.width = c.height = besar; const g = c.getContext('2d')!; g.translate(besar / 2, besar / 2); lukisLayangan(g, l, besar * 0.48); return c; }
