import * as THREE from 'three';
import { KANVAS, soft } from '../core/materials';
import type { Builder } from './builder';
import { HOUSES, TEMPAT, diTapak } from './layout';

// Lukisan iklan lama di tembok gang dan pasar, dan papan jadwal ronda. Semua mereknya karangan. Satu gambar untuk semuanya, satu mesh untuk kampung dan satu untuk pasar.

type G = CanvasRenderingContext2D;
const LEBAR = 2048, TINGGI = 1024, SKALA = 0.75;
/** Kotak tiap gambar di kanvas: kiri, atas, lebar, tinggi. */
const KOTAK = { kopi: [4, 4, 900, 500], cat: [912, 4, 900, 540], obat: [4, 552, 640, 400], sabun: [652, 552, 760, 228], jamu: [652, 788, 760, 228], ronda: [1420, 552, 620, 460] } as const;
type Nama = keyof typeof KOTAK;
let benih = 7; const acak = () => { benih = (benih * 16807) % 2147483647; return benih / 2147483647; };
const isi = (g: G, w: string, f: () => void) => { g.fillStyle = w; g.beginPath(); f(); g.fill(); }, garis = (g: G, w: string, l: number, f: () => void) => { g.strokeStyle = w; g.lineWidth = l; g.beginPath(); f(); g.stroke(); };
const segi = (g: G, ...q: number[]) => { for (let i = 0; i < q.length; i += 2) g.lineTo(q[i], q[i + 1]); g.closePath(); };
/** Huruf kuas: bayangan tebal ke kanan bawah, garis tepi, lalu isinya. `m` = miring. */
function huruf(g: G, t: string, x: number, y: number, b: number, w: string, { tepi, bayang, font = '"Baloo 2", sans-serif', maks = 9999, m = 0, tebal = 800, ganjal = 8 }: { tepi?: string; bayang?: string; font?: string; maks?: number; m?: number; tebal?: number | string; ganjal?: number } = {}) {
  g.save(); g.translate(x, y); g.transform(1, 0, m, 1, 0, 0); let k = b; do g.font = `${tebal} ${k}px ${font}`; while (g.measureText(t).width > maks && --k > 8); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  if (bayang) { g.fillStyle = bayang; for (let i = ganjal; i > 0; i--) g.fillText(t, i, i); } if (tepi) { g.strokeStyle = tepi; g.lineWidth = b * 0.11; g.strokeText(t, 0, 0); } g.fillStyle = w; g.fillText(t, 0, 0); g.restore();
}
const LUKIS: Record<Nama, (g: G, w: number, h: number) => void> = {
  kopi: (g, w, h) => {
    g.fillStyle = '#7a2a1c'; g.fillRect(0, 0, w, h); g.fillStyle = '#e9c98c'; g.fillRect(16, 16, w - 32, h - 32); g.fillStyle = '#8c3020'; g.fillRect(26, 26, w - 52, h - 52);
    // jempol di lingkaran, di kirinya cangkir
    isi(g, '#ecd3a0', () => g.arc(218, 232, 168, 0, 7)); garis(g, '#4a1c12', 7, () => g.arc(218, 232, 152, 0, 7));
    g.lineJoin = 'round'; for (const b of [0, 1]) { g.beginPath(); g.moveTo(150, 318); g.lineTo(150, 226); g.quadraticCurveTo(196, 206, 204, 122); g.quadraticCurveTo(216, 96, 240, 116); g.quadraticCurveTo(252, 142, 238, 204); g.lineTo(296, 204); g.quadraticCurveTo(318, 212, 306, 234); g.quadraticCurveTo(318, 248, 304, 264); g.quadraticCurveTo(312, 282, 296, 294); g.quadraticCurveTo(298, 318, 272, 320); g.closePath(); if (b) { g.fillStyle = '#d99a6a'; g.fill(); } else { g.strokeStyle = '#4a1c12'; g.lineWidth = 14; g.stroke(); } }
    for (const y of [234, 264, 293]) garis(g, '#4a1c12', 5, () => { g.moveTo(248, y); g.lineTo(304, y); }); garis(g, '#f0c49a', 6, () => { g.moveTo(214, 132); g.quadraticCurveTo(210, 180, 192, 212); }); isi(g, '#2c5a86', () => segi(g, 108, 216, 148, 216, 148, 330, 108, 330)); isi(g, '#f0e2bd', () => g.arc(128, 306, 7, 0, 7));
    huruf(g, 'KOPI', 626, 112, 132, '#f6deA4', { bayang: '#3a130c', maks: 440, ganjal: 10 }); huruf(g, 'JEMPOL', 626, 232, 158, '#f2b62e', { bayang: '#3a130c', tepi: '#3a130c', maks: 470, ganjal: 12 });
    huruf(g, 'Hitam, kental, bikin melek', 626, 334, 50, '#f6e6c0', { font: 'Georgia, serif', tebal: 'italic 700', maks: 450 });
    g.fillStyle = '#e9c98c'; g.fillRect(26, h - 96, w - 52, 70); huruf(g, 'SESEDUH · SEJEMPOL · SEMANGAT', w / 2, h - 58, 46, '#6a2016', { maks: w - 120 });
  },
  cat: (g, w, h) => {
    g.fillStyle = '#2b5f93'; g.fillRect(0, 0, w, h); const P = ['#c8402e', '#dc8a2c', '#e6c63c', '#4f9550', '#3a86b4', '#7a558e'];
    P.forEach((q, i) => isi(g, q, () => { const y = 322 + i * 24; g.moveTo(0, y); g.bezierCurveTo(250, y - 90, 420, y + 70, 610, y - 40); g.lineTo(610, y - 16); g.bezierCurveTo(420, y + 94, 250, y - 66, 0, y + 24); }));
    // kuas besar di ujung pelanginya
    g.save(); g.translate(600, 340); g.rotate(-0.32); isi(g, '#3a2a20', () => g.roundRect(-6, -84, 96, 168, 8)); for (let i = 0; i < 12; i++) garis(g, '#6a5440', 3, () => { g.moveTo(0, -74 + i * 13); g.lineTo(84, -76 + i * 13.6); }); isi(g, '#c9ccc8', () => g.rect(90, -88, 44, 176)); for (const y of [-60, 0, 60]) isi(g, '#6d7478', () => g.arc(112, y, 6, 0, 7)); isi(g, '#c98a4a', () => { g.moveTo(134, -70); g.quadraticCurveTo(190, -60, 196, -24); g.lineTo(300, -18); g.quadraticCurveTo(322, 0, 300, 18); g.lineTo(196, 24); g.quadraticCurveTo(190, 60, 134, 70); }); g.restore();
    huruf(g, 'CAT TEMBOK', 300, 62, 62, '#f2ead2', { maks: 520 }); huruf(g, 'PELANGI JAYA', w / 2, 160, 140, '#fff3cf', { bayang: '#12304e', tepi: '#b43426', maks: w - 90, ganjal: 12 });
    g.fillStyle = '#f0e6c8'; g.fillRect(0, h - 84, w, 84); huruf(g, 'Sekali kuas, tetangga menoleh', w / 2, h - 40, 52, '#b43426', { font: 'Georgia, serif', tebal: 'italic 700', maks: w - 70 });
  },
  obat: (g, w, h) => {
    g.fillStyle = '#e8dfc4'; g.fillRect(0, 0, w, h); g.fillStyle = '#b8362c'; g.fillRect(0, 0, w, 116); g.fillRect(0, h - 64, w, 64); huruf(g, 'SAKIT KEPALA?', w / 2, 64, 92, '#fbf0cf', { bayang: '#6a1812', maks: w - 50, ganjal: 7 });
    // orang memegang kepala
    g.save(); g.translate(128, 236); isi(g, '#33608c', () => { g.moveTo(-92, 100); g.quadraticCurveTo(-84, 62, -30, 58); g.lineTo(30, 58); g.quadraticCurveTo(84, 62, 92, 100); }); isi(g, '#c98d5e', () => g.rect(-16, 40, 32, 26)); isi(g, '#d9a070', () => g.ellipse(0, 4, 42, 50, 0, 0, 7)); isi(g, '#2a1c16', () => { g.moveTo(-43, 2); g.quadraticCurveTo(-48, -56, 0, -56); g.quadraticCurveTo(48, -56, 43, 2); g.quadraticCurveTo(34, -26, 0, -26); g.quadraticCurveTo(-34, -26, -43, 2); });
    for (const s of [-1, 1]) { isi(g, '#d9a070', () => g.ellipse(s * 42, -10, 11, 25, s * 0.35, 0, 7)); garis(g, '#33608c', 24, () => { g.moveTo(s * 52, 14); g.lineTo(s * 78, 74); }); garis(g, '#2a1c16', 5, () => { g.moveTo(s * 8, -6); g.lineTo(s * 25, 2); g.lineTo(s * 8, 9); }); garis(g, '#b8362c', 6, () => { g.moveTo(s * 62, -42); g.lineTo(s * 82, -56); g.moveTo(s * 38, -66); g.lineTo(s * 48, -86); }); } garis(g, '#2a1c16', 5, () => g.arc(0, 36, 12, Math.PI + 0.4, -0.4)); g.restore();
    huruf(g, 'PUSINGGO', 418, 186, 94, '#1f5a3c', { bayang: '#bdb08a', maks: 380, ganjal: 5 }); huruf(g, 'satu tablet, pusing minggat', 418, 252, 36, '#3a2a20', { font: 'Georgia, serif', tebal: 'italic 700', maks: 372 });
    g.save(); g.translate(418, 300); for (const x of [-52, 52]) { isi(g, '#b9ac88', () => g.ellipse(x + 3, 4, 38, 20, 0, 0, 7)); isi(g, '#fbf7ea', () => g.ellipse(x, 0, 38, 20, 0, 0, 7)); garis(g, '#1f5a3c', 4, () => { g.ellipse(x, 0, 38, 20, 0, 0, 7); g.moveTo(x, -18); g.lineTo(x, 18); }); } g.restore(); huruf(g, 'TERSEDIA DI WARUNG TERDEKAT', w / 2, h - 30, 36, '#fbf0cf', { maks: w - 60 });
  },
  sabun: (g, w, h) => {
    g.fillStyle = '#3f8a86'; g.fillRect(0, 0, w, h); g.fillStyle = '#f0e6cc'; g.fillRect(0, h - 52, w, 52); g.fillRect(0, 0, w, 10);
    for (const [x, y, r] of [[60, 58, 30], [118, 34, 17], [34, 128, 19], [214, 44, 22], [700, 40, 24], [732, 96, 15], [664, 140, 20], [252, 138, 13]]) { isi(g, 'rgba(240,250,246,.5)', () => g.arc(x, y, r, 0, 7)); garis(g, '#eaf6f0', 3, () => g.arc(x, y, r, 0, 7)); isi(g, '#ffffff', () => g.ellipse(x - r * 0.35, y - r * 0.4, r * 0.22, r * 0.14, -0.6, 0, 7)); }
    g.save(); g.translate(148, 104); g.rotate(-0.12); isi(g, '#b86a7c', () => g.roundRect(-72, -32, 148, 78, 24)); isi(g, '#eda6b2', () => g.roundRect(-76, -40, 148, 74, 24)); garis(g, '#b86a7c', 4, () => g.roundRect(-62, -28, 120, 50, 16)); huruf(g, 'WANGI', -2, -1, 34, '#a04a60'); g.restore();
    huruf(g, 'SABUN KINCLONG', 486, 84, 92, '#fff6dc', { bayang: '#174a48', tepi: '#174a48', maks: 470, ganjal: 7 }); huruf(g, 'busanya melimpah, dakinya pindah rumah', w / 2 + 20, h - 24, 34, '#9a3040', { font: 'Georgia, serif', tebal: 'italic 700', maks: w - 80 });
  },
  jamu: (g, w, h) => {
    g.fillStyle = '#d8a63a'; g.fillRect(0, 0, w, h); g.fillStyle = '#2f5f3a'; g.fillRect(0, 0, w, 14); g.fillRect(0, h - 48, w, 48);
    // botol jamu, kunyit, dan daun
    for (const [a, q] of [[-0.9, '#3a7a44'], [-0.4, '#4f8f4e'], [0.5, '#3a7a44'], [1, '#4f8f4e']] as const) { g.save(); g.translate(104, 168); g.rotate(a); isi(g, q, () => { g.moveTo(0, 0); g.quadraticCurveTo(-26, -66, 0, -128); g.quadraticCurveTo(26, -66, 0, 0); }); garis(g, '#24502e', 3, () => { g.moveTo(0, 0); g.lineTo(0, -112); }); g.restore(); }
    isi(g, '#7a3a1a', () => { g.moveTo(76, 176); g.lineTo(76, 92); g.quadraticCurveTo(76, 74, 92, 66); g.lineTo(92, 36); g.lineTo(116, 36); g.lineTo(116, 66); g.quadraticCurveTo(132, 74, 132, 92); g.lineTo(132, 176); }); isi(g, '#e9d9b0', () => g.rect(90, 24, 28, 14)); isi(g, '#f0e2bd', () => g.rect(76, 102, 56, 50)); huruf(g, 'JAMU', 104, 128, 22, '#7a2a1c');
    for (const [x, y, a] of [[178, 160, 0.3], [206, 142, -0.5], [34, 164, -0.2]]) { g.save(); g.translate(x, y); g.rotate(a); isi(g, '#8a4a18', () => g.ellipse(0, 2, 27, 14, 0, 0, 7)); isi(g, '#d07a20', () => g.ellipse(0, 0, 26, 12, 0, 0, 7)); for (const k of [-12, 0, 12]) garis(g, '#8a4a18', 2, () => { g.moveTo(k, -10); g.lineTo(k, 10); }); g.restore(); }
    huruf(g, 'JAMU MBOK SEGER', 480, 82, 88, '#8c2a1c', { bayang: '#7a5414', tepi: '#f6e6b4', maks: 500, ganjal: 6 }); huruf(g, 'PEGAL LINU · MASUK ANGIN', 480, 148, 36, '#24502e', { maks: 480 }); huruf(g, 'diminum pahit, badan gesit', w / 2, h - 23, 34, '#f6e6b4', { font: 'Georgia, serif', tebal: 'italic 700', maks: w - 80 });
  },
  // papan tulis di pos ronda, bukan iklan: kapur putih dan kuning
  ronda: (g, w, h) => {
    g.fillStyle = '#2b332e'; g.fillRect(0, 0, w, h); for (let i = 0; i < 46; i++) { const x = acak() * w, y = acak() * h; g.save(); g.translate(x, y); g.rotate(-0.3 + acak() * 0.3); g.fillStyle = `rgba(214,222,212,${0.015 + acak() * 0.03})`; g.fillRect(-90, -12, 120 + acak() * 130, 18 + acak() * 26); g.restore(); }
    const kapur = (t: string, x: number, y: number, b: number, q: string, rata: CanvasTextAlign = 'left') => { g.save(); g.translate(x, y); g.rotate((acak() - 0.5) * 0.02); g.font = `700 ${b}px "Comic Sans MS", "Patrick Hand", cursive`; g.textAlign = rata; g.textBaseline = 'middle'; g.fillStyle = q; g.globalAlpha = 0.5; g.fillText(t, 1.5, 1); g.globalAlpha = 0.9; g.fillText(t, 0, 0); g.restore(); };
    kapur('JADWAL RONDA', w / 2, 34, 44, '#f4e7a0', 'center'); garis(g, 'rgba(244,231,160,.8)', 3, () => { g.moveTo(130, 60); g.quadraticCurveTo(310, 66, 492, 58); });
    JADWAL_RONDA.forEach(([h_, ...n], i) => { const y = 90 + i * 46; kapur(h_, 26, y, 31, '#f0c9a0'); kapur(':', 148, y, 31, '#eef0e8'); kapur(n.join(', '), 168, y, 31, '#eef0e8'); });
    kapur('Kumpul jam 9. Telat = bawa gorengan!', w / 2, h - 28, 28, '#f4e7a0', 'center'); g.globalCompositeOperation = 'destination-out'; g.globalCompositeOperation = 'source-over'; for (let i = 0; i < 1400; i++) { g.fillStyle = 'rgba(43,51,46,.55)'; g.fillRect(acak() * w, acak() * h, 1.6, 1.6); }
  },
};
/** Giliran ronda tiap malam, semuanya bapak-bapak dari daftar warga (game/warga.ts). Pak RT ikut tiap malam. */
export const JADWAL_RONDA = [['Senin', 'Slamet, Hadi, Joko'], ['Selasa', 'Nurdin, Teguh, Agus'], ['Rabu', 'Samsul, Edi, Supri'], ['Kamis', 'Tarno, Arif, Bambang'], ['Jumat', 'Slamet, Gino, Sugeng'], ['Sabtu', 'Nurdin, Tejo, Widodo'], ['Minggu', 'Samsul, Basuki, Karta']];
/** Cat yang pudar dan mengelupas: tepinya tidak rata, ada bercak yang hilang, dan temboknya tembus di mana-mana. */
function tua(g: G, w: number, h: number) {
  g.fillStyle = 'rgba(226,210,176,.24)'; g.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { const x = acak() * w, l = 5 + acak() * 22, c = g.createLinearGradient(0, 0, 0, h); c.addColorStop(0, `rgba(70,56,40,${0.05 + acak() * 0.13})`); c.addColorStop(0.3 + acak() * 0.6, 'rgba(70,56,40,0)'); g.fillStyle = c; g.fillRect(x, 0, l, h); }
  { const c = g.createLinearGradient(0, h * 0.72, 0, h); c.addColorStop(0, 'rgba(96,74,46,0)'); c.addColorStop(1, 'rgba(96,74,46,.4)'); g.fillStyle = c; g.fillRect(0, h * 0.72, w, h * 0.28); }
  g.globalCompositeOperation = 'destination-out'; const koyak = (x: number, y: number, r: number, a: number) => { g.fillStyle = `rgba(0,0,0,${a})`; g.beginPath(); for (let i = 0; i < 13; i++) { const q = (i / 13) * 6.283, k = r * (0.5 + acak() * 0.75); g.lineTo(x + Math.cos(q) * k * 1.3, y + Math.sin(q) * k); } g.closePath(); g.fill(); };
  for (let i = 0; i < w / 9; i++) { const s = acak() < 0.5; koyak(acak() * w, s ? 0 : h, 3 + acak() * 9, 1); } for (let i = 0; i < h / 9; i++) koyak(acak() < 0.5 ? 0 : w, acak() * h, 3 + acak() * 9, 1);
  for (let i = 0; i < (w * h) / 50000; i++) { const x = acak() * w, y = h * (0.1 + acak() * 0.9); for (let k = 0; k < 7; k++) koyak(x + (acak() - 0.5) * 70, y + (acak() - 0.5) * 42, 3 + acak() * 11, 0.92); } for (let i = 0; i < (w * h) / 1700; i++) koyak(acak() * w, acak() * h, 0.8 + acak() * 2.6, 0.75);
  for (let i = 0; i < 5; i++) { let x = acak() * w, y = acak() * h * 0.5; g.strokeStyle = 'rgba(0,0,0,.8)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 9; k++) g.lineTo((x += (acak() - 0.5) * 26), (y += 8 + acak() * 16)); g.stroke(); }
  g.fillStyle = 'rgba(0,0,0,.1)'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over';
}
let bahan: THREE.Material | null = null;
function bahannya() {
  if (bahan) return bahan; const c = document.createElement('canvas'); c.width = LEBAR * SKALA; c.height = TINGGI * SKALA; const g = c.getContext('2d', KANVAS)!; g.scale(SKALA, SKALA); g.lineCap = 'round';
  for (const n of Object.keys(KOTAK) as Nama[]) { const [x, y, w, h] = KOTAK[n]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); LUKIS[n](g, w, h); if (n !== 'ronda') tua(g, w, h); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return (bahan = soft({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
}
/** Satu gambar: titik tengahnya di dunia, arah hadapnya, dan lebarnya dalam meter. Tingginya mengikuti gambarnya. */
type Tempel = [nama: Nama, x: number, y: number, z: number, hadap: number, lebar: number];
const TEMBOK = (i: number, sisi: number, v: number): { x: number; z: number; yaw: number } => { const h = HOUSES[i], q = diTapak(h, sisi, v); return { ...q, yaw: h.rot + Math.sign(sisi) * Math.PI / 2 }; };
/** Celah dari temboknya (m). */
const CELAH = 0.006;
function pasang(scene: THREE.Scene, daftar: Tempel[]) {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
  for (const [n, x, y, z, a, l] of daftar) { const [kx, ky, kw, kh] = KOTAK[n], t = (l * kh) / kw, s = Math.sin(a), c = Math.cos(a), k = pos.length / 3; for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(x + (c * p * l) / 2, y + (q * t) / 2, z - (s * p * l) / 2); nor.push(s, 0, c); uv.push((kx + 1 + ((p + 1) / 2) * (kw - 2)) / LEBAR, 1 - (ky + 1 + ((1 - q) / 2) * (kh - 2)) / TINGGI); } idx.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); const m = new THREE.Mesh(g, bahannya()); m.receiveShadow = true; m.name = 'iklan'; scene.add(m);
}
/** Papan tulis di pagar belakang pos ronda, dan radio kecil di tikarnya. Koordinat pos ronda. */
const PAPAN = { y: 1.62, z: -1.075, w: 1.24, h: 0.92 };
export function posRonda(b: Builder) {
  const { y, z, w, h } = PAPAN; b.box(w + 0.02, h + 0.02, 0.022, 0, y - h / 2 - 0.01, z - 0.012, 0x3a423c); for (const s of [-1, 1]) { b.box(w + 0.1, 0.045, 0.04, 0, y + s * (h / 2 + 0.02) - 0.0225, z - 0.004, 0x8a5f3a); b.box(0.045, h + 0.085, 0.04, s * (w / 2 + 0.0275), y - h / 2 - 0.0425, z - 0.004, 0x7d5532); }
  b.box(w * 0.7, 0.014, 0.06, 0, y - h / 2 - 0.045, z + 0.035, 0x8a5f3a); for (const [x, c] of [[-0.2, 0xf4f2ea], [-0.11, 0xf0dc80]]) b.cyl(0.006, 0.006, 0.05, x, y - h / 2 - 0.025, z + 0.04, c, 6, [0, 0, Math.PI / 2]); b.box(0.09, 0.03, 0.04, 0.2, y - h / 2 - 0.031, z + 0.036, 0x6b5138);
  for (const s of [-0.45, 0.45]) b.box(0.008, 2.5 - y - h / 2, 0.008, s, y + h / 2 + 0.02, z - 0.02, 0xd9c49a); // digantung di bambu atapnya
  b.at(0.72, 0.6975, -0.45, -0.3, () => {
    b.box(0.25, 0.15, 0.07, 0, 0.006, 0, 0x8a2f26); b.box(0.235, 0.136, 0.006, 0, 0.013, 0.036, 0xd8cfb8); for (const s of [-1, 1]) b.box(0.03, 0.006, 0.06, s * 0.09, 0, 0, 0x2a2422); b.cyl(0.046, 0.046, 0.005, -0.056, 0.0785, 0.041, 0x2a2624, 18, [Math.PI / 2, 0, 0]);
    for (let i = -3; i < 4; i++) { const t = Math.sqrt(0.043 ** 2 - (i * 0.0115) ** 2); b.box(t * 2, 0.003, 0.003, -0.056, 0.0795 + i * 0.0115, 0.0445, 0xb9b2a0); } b.box(0.1, 0.03, 0.004, 0.058, 0.105, 0.0405, 0xf4e8c4); for (let i = 0; i < 9; i++) b.box(0.0016, i % 2 ? 0.008 : 0.014, 0.002, 0.018 + i * 0.01, 0.112, 0.0425, 0x3a2e26); b.box(0.002, 0.026, 0.003, 0.071, 0.107, 0.0428, 0xc8322a);
    for (const x of [0.032, 0.084]) b.cyl(0.016, 0.014, 0.012, x, 0.055, 0.0445, 0x3a3532, 14, [Math.PI / 2, 0, 0]); for (const s of [-1, 1]) b.box(0.01, 0.035, 0.012, s * 0.1, 0.156, 0, 0x2a2422); b.box(0.21, 0.01, 0.014, 0, 0.187, 0, 0x2a2422); b.cyl(0.0022, 0.0016, 0.3, 0.155, 0.285, -0.025, 0xcfd5d6, 6, [0, 0, -0.35]); b.cyl(0.005, 0.005, 0.012, 0.104, 0.15, -0.025, 0x8d9095, 8);
  });
}
export function iklanKampung(scene: THREE.Scene) {
  const rumah = (n: Nama, i: number, s: number, v: number, y: number, l: number): Tempel => { const q = TEMBOK(i, s * (3.1 + CELAH), v); return [n, q.x, y, q.z, q.yaw, l]; }, pos = TEMPAT.pos, p = diTapak(pos, 0, PAPAN.z + 0.004);
  pasang(scene, [rumah('kopi', 3, -1, -0.95, 1.62, 3.3), ['sabun', -30.9, 0.5, -31.446, Math.PI, 2.45], ['jamu', -21.8, 0.5, -31.446, Math.PI, 2.45], ['ronda', p.x, PAPAN.y, p.z, pos.rot, PAPAN.w]]);
}
export function iklanPasar(scene: THREE.Scene) { pasang(scene, [['cat', 233 - CELAH, 1.55, 12.7, -Math.PI / 2, 4], ['obat', 246.29, 1.55, -16, -Math.PI / 2, 2.6]]); }
