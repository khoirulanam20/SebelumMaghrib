import * as THREE from 'three';
import { KANVAS } from '../core/materials';

// Isi rumah yang terlihat dari pintu yang terbuka: satu lukisan di bidang datar, dengan perspektif ruang tamu. Jauh lebih ringan daripada ruangan sungguhan.
const W = 448, H = 1000, KX = 84, KN = 372, AT = 250, BW = 655; // dinding belakang
const teks = (c: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const kanvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', KANVAS)!] as const; };

let ruang: THREE.Texture | null = null;
export function lukisanRuang() {
  if (ruang) return ruang; const [c, g] = kanvas(W, H);
  const bidang = (warna: string | CanvasGradient, ...t: number[]) => { g.fillStyle = warna; g.beginPath(); for (let i = 0; i < t.length; i += 2) g.lineTo(t[i], t[i + 1]); g.closePath(); g.fill(); };
  const kotak = (warna: string, x: number, y: number, w: number, h: number) => { g.fillStyle = warna; g.fillRect(x, y, w, h); };
  const pudar = (x0: number, y0: number, x1: number, y1: number, ...w: string[]) => { const p = g.createLinearGradient(x0, y0, x1, y1); w.forEach((q, i) => p.addColorStop(i / (w.length - 1), q)); return p; };
  // langit-langit anyaman, dua dinding samping, dinding belakang dua warna
  bidang(pudar(0, 0, 0, AT, '#5d4936', '#8d7454'), 0, 0, W, 0, KN, AT, KX, AT); g.strokeStyle = 'rgba(60,42,26,.5)'; g.lineWidth = 3; for (let i = 0; i <= 6; i++) { g.beginPath(); g.moveTo((W * i) / 6, 0); g.lineTo(KX + ((KN - KX) * i) / 6, AT); g.stroke(); } for (const k of [0.3, 0.58, 0.8]) { g.beginPath(); g.moveTo(KX * k, AT * k); g.lineTo(W - (W - KN) * k, AT * k); g.stroke(); }
  bidang(pudar(0, 0, KX, 0, '#6f7f62', '#a3b18d'), 0, 0, KX, AT, KX, BW, 0, H); bidang(pudar(KN, 0, W, 0, '#98a683', '#65745a'), KN, AT, W, 0, W, H, KN, BW);
  kotak('#bfc9a4', KX, AT, KN - KX, BW - AT); const batas = AT + 235; kotak('#7f9a76', KX, batas, KN - KX, BW - batas); kotak('#5f7a59', KX, batas - 4, KN - KX, 7); kotak('#5a4632', KX, BW - 12, KN - KX, 12);
  bidang('#5f7a59', 0, 520, KX, batas - 4, KX, batas + 3, 0, 532); bidang('#4f6749', KN, batas - 4, W, 522, W, 534, KN, batas + 3);
  // lantai tegel: garisnya lari ke satu titik di tengah
  bidang(pudar(0, BW, 0, H, '#a8704c', '#c98d62'), KX, BW, KN, BW, W, H, 0, H); g.save(); g.beginPath(); g.moveTo(KX, BW); g.lineTo(KN, BW); g.lineTo(W, H); g.lineTo(0, H); g.clip(); g.strokeStyle = 'rgba(84,48,30,.6)'; g.lineWidth = 2.5;
  for (let i = -8; i <= 16; i++) { g.beginPath(); g.moveTo(KX + ((KN - KX) * i) / 7, BW); g.lineTo(W / 2 + (KX + ((KN - KX) * i) / 7 - W / 2) * 1.72, H); g.stroke(); } for (const y of [676, 704, 740, 788, 850, 930]) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); } g.restore();
  // tikar pandan
  bidang('#d3b878', 150, 738, 318, 738, 362, 872, 112, 872); g.strokeStyle = '#a5503c'; g.lineWidth = 5; g.beginPath(); g.moveTo(158, 745); g.lineTo(311, 745); g.lineTo(349, 864); g.lineTo(126, 864); g.closePath(); g.stroke(); g.strokeStyle = 'rgba(140,108,58,.5)'; g.lineWidth = 1.5; for (let i = 1; i < 12; i++) { g.beginPath(); g.moveTo(150 + i * 14, 740); g.lineTo(112 + i * 20.8, 870); g.stroke(); }
  // pintu ke dapur bertirai kembang
  kotak('#5b4029', 262, 336, 92, BW - 336); kotak('#2c211a', 270, 346, 76, BW - 346); for (let i = 0; i < 6; i++) { g.fillStyle = pudar(270 + i * 12.7, 0, 283 + i * 12.7, 0, '#8f3b42', '#cf6a63', '#8f3b42'); g.fillRect(270 + i * 12.7, 350, 13, 262 + (i % 2) * 7); } g.fillStyle = '#f2d8a4'; for (let i = 0; i < 26; i++) { g.beginPath(); g.arc(276 + ((i * 29) % 66), 362 + ((i * 47) % 240), 3.4, 0, 7); g.fill(); } kotak('#c9a45c', 264, 344, 88, 5);
  // lemari kaca berisi piring, radio di atasnya
  kotak('#4a3020', 98, 396, 128, BW - 396); kotak('#70492d', 104, 402, 116, 150); kotak('#33424a', 110, 409, 104, 136); for (const y of [452, 498]) kotak('#70492d', 110, y, 104, 4);
  for (const [y, n] of [[452, 4], [498, 3], [545, 4]]) for (let i = 0; i < n; i++) { g.fillStyle = ['#e9e3d2', '#d8ddd9', '#e2c98f'][(i + y) % 3]; g.beginPath(); g.ellipse(122 + i * (80 / (n - 1)), y - 16, 11, 15, 0, 0, 7); g.fill(); } kotak('rgba(255,255,255,.14)', 118, 409, 12, 136); kotak('#70492d', 161, 402, 4, 150); for (const x of [104, 164]) kotak('#7d5436', x, 560, 56, 84); for (const x of [154, 168]) kotak('#d9b45c', x, 598, 5, 9);
  kotak('#39332f', 116, 366, 62, 30); kotak('#8d8578', 121, 371, 26, 20); kotak('#c8b98f', 152, 373, 20, 5); g.fillStyle = '#c9543f'; g.beginPath(); g.arc(163, 386, 4, 0, 7); g.fill();
  // kalender, foto keluarga, jam dinding, lampu bohlam
  kotak('#f3ecd9', 196, 318, 40, 54); kotak('#c2463a', 196, 318, 40, 15); g.fillStyle = '#55504a'; for (let i = 0; i < 20; i++) g.fillRect(200 + (i % 5) * 7, 339 + Math.floor(i / 5) * 8, 4, 4); kotak('#5d3d26', 112, 302, 58, 44); kotak('#d9cfb4', 117, 307, 48, 34); for (const [x, h] of [[128, 15], [141, 18], [154, 13]]) { g.fillStyle = '#6a4a3a'; g.beginPath(); g.arc(x, 341 - h - 3, 5, 0, 7); g.fill(); kotak('#54728a', x - 6, 341 - h + 2, 12, h - 2); }
  g.fillStyle = '#3c3a38'; g.beginPath(); g.arc(308, 300, 20, 0, 7); g.fill(); g.fillStyle = '#f1ead8'; g.beginPath(); g.arc(308, 300, 16, 0, 7); g.fill(); g.strokeStyle = '#332f2c'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(308, 289); g.lineTo(308, 300); g.lineTo(316, 304); g.stroke();
  g.strokeStyle = '#2f2721'; g.lineWidth = 3; g.beginPath(); g.moveTo(232, 120); g.lineTo(232, 205); g.stroke(); g.fillStyle = 'rgba(255,226,150,.28)'; g.beginPath(); g.arc(232, 220, 40, 0, 7); g.fill(); g.fillStyle = '#ffe9b4'; g.beginPath(); g.arc(232, 220, 13, 0, 7); g.fill();
  // makin ke dalam dan ke sudut makin remang; cahaya siang jatuh di lantai dekat pintu
  const s = g.createRadialGradient(W / 2, 540, 120, W / 2, 540, 560); s.addColorStop(0, 'rgba(28,18,12,0)'); s.addColorStop(1, 'rgba(28,18,12,.62)'); g.fillStyle = s; g.fillRect(0, 0, W, H); g.fillStyle = pudar(0, 760, 0, H, 'rgba(255,232,186,0)', 'rgba(255,232,186,.34)'); g.fillRect(0, 760, W, 240);
  return (ruang = teks(c));
}

/** Tempat beras Bu Tejo dengan jendela kaca: isinya tinggal selapis. Kakinya di bawah gambar, jadi berdiri di lantai. */
export function lukisanBeras() {
  const [c, g] = kanvas(192, 288), kotak = (w: string, x: number, y: number, a: number, b: number) => { g.fillStyle = w; g.fillRect(x, y, a, b); };
  const p = g.createLinearGradient(16, 0, 150, 0); p.addColorStop(0, '#f0e6ca'); p.addColorStop(0.75, '#dccfae'); p.addColorStop(1, '#a99b7c');
  g.fillStyle = p; g.fillRect(16, 28, 128, 244); kotak('#c4503f', 10, 10, 140, 26); kotak('#dd6f5a', 10, 10, 140, 7); kotak('#4b4038', 20, 270, 22, 16); kotak('#4b4038', 118, 270, 22, 16);
  kotak('#8b7d61', 34, 54, 92, 150); kotak('#3f4c55', 39, 59, 82, 140); kotak('#fbf7ea', 39, 183, 82, 16); g.fillStyle = '#e6dfc8'; for (let i = 0; i < 34; i++) g.fillRect(41 + ((i * 23) % 78), 185 + ((i * 7) % 12), 4, 2); g.strokeStyle = 'rgba(230,236,238,.55)'; g.lineWidth = 2; for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(39, 59 + i * 26); g.lineTo(53, 59 + i * 26); g.stroke(); } g.fillStyle = 'rgba(255,255,255,.16)'; g.beginPath(); g.moveTo(70, 59); g.lineTo(92, 59); g.lineTo(64, 199); g.lineTo(42, 199); g.fill();
  kotak('#c4503f', 52, 220, 56, 26); kotak('#8f3327', 52, 240, 56, 6); kotak('#3a2f2a', 60, 226, 40, 9); kotak('#8fb7c9', 156, 236, 28, 50); kotak('#b9d6e0', 160, 236, 7, 50); kotak('#5f8596', 156, 236, 28, 5); return teks(c);
}
