import * as THREE from 'three';
import { KANVAS, soft } from '../core/materials';
import type { Builder } from './builder';
import { FIELD, HOUSES, MELATI, TEMPAT, diTapak, padaJalan, type P2 } from './layout';
import { batang } from './pusat';

// Iklan lama dan papan jadwal ronda. Semua mereknya karangan. Tempatnya seperti di kampung sungguhan: spanduk kain di antara dua bambu, kertas yang dilem ke tiang listrik,
// dan lukisan tembok hanya di tempat yang memang menjualnya. Satu gambar untuk semuanya, satu mesh untuk kampung dan satu untuk pasar.

type G = CanvasRenderingContext2D;
const LEBAR = 2048, TINGGI = 1280, SKALA = 0.75;
/** Kotak tiap gambar di kanvas: kiri, atas, lebar, tinggi. */
const KOTAK = { cat: [912, 4, 900, 540], obat: [4, 552, 640, 400], sabun: [652, 552, 760, 228], ronda: [1420, 552, 620, 460], kopiKain: [4, 1028, 860, 232], sedot: [880, 1028, 180, 244], servis: [1068, 1028, 180, 244], jamuKecil: [1256, 1028, 180, 244], sabunKecil: [1444, 1028, 180, 244] } as const;
type Nama = keyof typeof KOTAK;
let benih = 7; const acak = () => { benih = (benih * 16807) % 2147483647; return benih / 2147483647; };
const isi = (g: G, w: string, f: () => void) => { g.fillStyle = w; g.beginPath(); f(); g.fill(); }, garis = (g: G, w: string, l: number, f: () => void) => { g.strokeStyle = w; g.lineWidth = l; g.beginPath(); f(); g.stroke(); };
/** Huruf kuas: bayangan tebal ke kanan bawah, garis tepi, lalu isinya. `m` = miring. */
function huruf(g: G, t: string, x: number, y: number, b: number, w: string, { tepi, bayang, font = '"Baloo 2", sans-serif', maks = 9999, m = 0, tebal = 800, ganjal = 8 }: { tepi?: string; bayang?: string; font?: string; maks?: number; m?: number; tebal?: number | string; ganjal?: number } = {}) {
  g.save(); g.translate(x, y); g.transform(1, 0, m, 1, 0, 0); let k = b; do g.font = `${tebal} ${k}px ${font}`; while (g.measureText(t).width > maks && --k > 8); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  if (bayang) { g.fillStyle = bayang; for (let i = ganjal; i > 0; i--) g.fillText(t, i, i); } if (tepi) { g.strokeStyle = tepi; g.lineWidth = b * 0.11; g.strokeText(t, 0, 0); } g.fillStyle = w; g.fillText(t, 0, 0); g.restore();
}
const LUKIS: Record<Nama, (g: G, w: number, h: number) => void> = {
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
  kopiKain: (g, w, h) => {
    g.fillStyle = '#8c3020'; g.fillRect(0, 0, w, h); g.fillStyle = '#f2b62e'; g.fillRect(0, 0, w, 12); g.fillRect(0, h - 50, w, 50);
    for (const k of [0, 1, 2]) garis(g, 'rgba(246,222,164,.75)', 6, () => { const x = 84 + k * 30; g.moveTo(x, 70); g.bezierCurveTo(x - 16, 54, x + 16, 42, x, 22); }); isi(g, '#f6e6c0', () => { g.moveTo(48, 82); g.lineTo(184, 82); g.quadraticCurveTo(178, 158, 138, 160); g.lineTo(94, 160); g.quadraticCurveTo(54, 158, 48, 82); }); garis(g, '#f6e6c0', 12, () => g.arc(186, 112, 22, -1.3, 1.5)); isi(g, '#3a130c', () => g.ellipse(116, 84, 62, 9, 0, 0, 7)); isi(g, '#f6e6c0', () => g.ellipse(116, 168, 84, 8, 0, 0, 7));
    huruf(g, 'KOPI JEMPOL', 540, 96, 118, '#fff3cf', { bayang: '#3a130c', tepi: '#3a130c', maks: 590, ganjal: 8 }); huruf(g, 'Hitam, kental, bikin melek. Ada di Warung Mbah!', w / 2, h - 23, 36, '#6a2016', { font: 'Georgia, serif', tebal: 'italic 700', maks: w - 70 });
  },
  // kertas kecil di tiang listrik
  sedot: (g, w, h) => { g.fillStyle = '#f2cf2e'; g.fillRect(0, 0, w, h); huruf(g, 'SEDOT', w / 2, 46, 56, '#1c1a18', { font: 'Arial Black, Arial, sans-serif', maks: 164 }); huruf(g, 'WC', w / 2, 110, 86, '#c0281e', { font: 'Arial Black, Arial, sans-serif', maks: 150 }); huruf(g, 'MAMPET? PENUH?', w / 2, 168, 24, '#1c1a18', { maks: 166 }); g.fillStyle = '#1c1a18'; g.fillRect(0, 188, w, 56); huruf(g, 'LANGSUNG DATANG', w / 2, 216, 24, '#f2cf2e', { maks: 168 }); },
  servis: (g, w, h) => { g.fillStyle = '#f1eee4'; g.fillRect(0, 0, w, h); g.fillStyle = '#1d5fa8'; g.fillRect(0, 0, w, 58); huruf(g, 'SERVIS', w / 2, 31, 44, '#ffffff', { font: 'Arial Black, Arial, sans-serif', maks: 160 }); isi(g, '#33414f', () => g.roundRect(38, 84, 104, 74, 8)); isi(g, '#a9cbd8', () => g.roundRect(46, 92, 66, 58, 10)); for (const y of [104, 122]) isi(g, '#f1eee4', () => g.arc(127, y, 6, 0, 7)); garis(g, '#33414f', 4, () => { g.moveTo(66, 66); g.lineTo(88, 84); g.lineTo(112, 64); }); huruf(g, 'TV · RADIO · TAPE', w / 2, 182, 24, '#c0281e', { maks: 166 }); huruf(g, 'bisa dipanggil ke rumah', w / 2, 212, 20, '#33414f', { maks: 164 }); },
  jamuKecil: (g, w, h) => { g.fillStyle = '#d8a63a'; g.fillRect(0, 0, w, h); g.fillStyle = '#2f5f3a'; g.fillRect(0, 0, w, 12); g.fillRect(0, h - 46, w, 46); huruf(g, 'JAMU', w / 2, 50, 60, '#8c2a1c', { tepi: '#f6e6b4', maks: 150 }); huruf(g, 'MBOK SEGER', w / 2, 102, 34, '#8c2a1c', { maks: 164 }); isi(g, '#7a3a1a', () => { g.moveTo(68, 192); g.lineTo(68, 148); g.lineTo(82, 138); g.lineTo(82, 124); g.lineTo(98, 124); g.lineTo(98, 138); g.lineTo(112, 148); g.lineTo(112, 192); }); isi(g, '#f0e2bd', () => g.rect(68, 156, 44, 26)); huruf(g, 'PEGAL LINU', w / 2, h - 22, 28, '#f6e6b4', { maks: 160 }); },
  sabunKecil: (g, w, h) => { g.fillStyle = '#3f8a86'; g.fillRect(0, 0, w, h); for (const [x, y, r] of [[28, 34, 16], [150, 30, 20], [156, 190, 15], [26, 176, 20]]) garis(g, '#eaf6f0', 3, () => g.arc(x, y, r, 0, 7)); isi(g, '#eda6b2', () => g.roundRect(44, 38, 92, 50, 18)); garis(g, '#b86a7c', 3, () => g.roundRect(54, 46, 72, 34, 12)); huruf(g, 'SABUN', w / 2, 116, 42, '#fff6dc', { maks: 150 }); huruf(g, 'KINCLONG', w / 2, 158, 44, '#fff6dc', { bayang: '#174a48', maks: 160, ganjal: 3 }); g.fillStyle = '#f0e6cc'; g.fillRect(0, h - 40, w, 40); huruf(g, 'busa melimpah', w / 2, h - 19, 24, '#9a3040', { maks: 160 }); },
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
/** Kain spanduk: warnanya pudar sedikit dan kusut, tetapi tidak berlubang. */
function kusam(g: G, w: number, h: number) {
  g.fillStyle = 'rgba(238,226,200,.13)'; g.fillRect(0, 0, w, h); for (let i = 0; i < 14; i++) { const x = (i + acak()) * w / 14, l = 14 + acak() * 30, c = g.createLinearGradient(x, 0, x + l, 0), q = acak() < 0.5 ? '40,30,24' : '255,250,236'; c.addColorStop(0, `rgba(${q},0)`); c.addColorStop(0.5, `rgba(${q},.13)`); c.addColorStop(1, `rgba(${q},0)`); g.fillStyle = c; g.fillRect(x, 0, l, h); }
  // debu jalan menempel di tepi bawah kainnya
  { const c = g.createLinearGradient(0, h * 0.68, 0, h); c.addColorStop(0, 'rgba(122,98,66,0)'); c.addColorStop(1, 'rgba(122,98,66,.34)'); g.fillStyle = c; g.fillRect(0, h * 0.68, w, h * 0.32); }
}
const KAIN: Nama[] = ['sabun', 'kopiKain'];
let bahan: THREE.Material | null = null;
function bahannya() {
  if (bahan) return bahan; const c = document.createElement('canvas'); c.width = LEBAR * SKALA; c.height = TINGGI * SKALA; const g = c.getContext('2d', KANVAS)!; g.scale(SKALA, SKALA); g.lineCap = 'round';
  for (const n of Object.keys(KOTAK) as Nama[]) { const [x, y, w, h] = KOTAK[n]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); LUKIS[n](g, w, h); if (KAIN.includes(n)) kusam(g, w, h); else if (n !== 'ronda') tua(g, w, h); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; /* padat, bukan tembus pandang: kalau tidak, garis lapangan dan dagangan di belakangnya ikut tergambar di atas kainnya */ return (bahan = soft({ map: t, alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
}
/** Satu gambar datar: titik tengahnya di dunia, arah hadapnya, dan lebarnya dalam meter. Tingginya mengikuti gambarnya. */
type Tempel = [nama: Nama, x: number, y: number, z: number, hadap: number, lebar: number];
const TEMBOK = (i: number, sisi: number, v: number): { x: number; z: number; yaw: number } => { const h = HOUSES[i], q = diTapak(h, sisi, v); return { ...q, yaw: h.rot + Math.sign(sisi) * Math.PI / 2 }; };
/** Celah dari temboknya (m). */
const CELAH = 0.006;
/** Lembaran yang boleh melengkung. `di(p, q)`: p dari kiri ke kanan dan q dari bawah ke atas, 0 sampai 1. */
interface Lembar { nama: Nama; ruas: number; di(p: number, q: number): THREE.Vector3; arah(p: number): { x: number; z: number }; /** Kain juga terlihat dari belakang, dan tulisannya ikut dicetak di sana. */ bolak?: boolean }
const datar = ([nama, x, y, z, a, l]: Tempel): Lembar => { const t = (l * KOTAK[nama][3]) / KOTAK[nama][2], s = Math.sin(a), c = Math.cos(a); return { nama, ruas: 1, di: (p, q) => new THREE.Vector3(x + c * (p - 0.5) * l, y + (q - 0.5) * t, z - s * (p - 0.5) * l), arah: () => ({ x: s, z: c }) }; };
function pasang(scene: THREE.Scene, daftar: Lembar[]) {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
  for (const d of daftar) for (const m of d.bolak ? [1, -1] : [1]) {
    const [kx, ky, kw, kh] = KOTAK[d.nama], k = pos.length / 3;
    for (let i = 0; i <= d.ruas; i++) for (const q of [0, 1]) { const p = i / d.ruas, u = m > 0 ? p : 1 - p, v = d.di(u, q), n = d.arah(u), c = d.bolak ? 0.004 * m : 0; pos.push(v.x + n.x * c, v.y, v.z + n.z * c); nor.push(n.x * m, 0, n.z * m); uv.push((kx + 1 + p * (kw - 2)) / LEBAR, 1 - (ky + 1 + (1 - q) * (kh - 2)) / TINGGI); }
    for (let i = 0; i < d.ruas; i++) { const a = k + i * 2; idx.push(a, a + 2, a + 3, a, a + 3, a + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); const m = new THREE.Mesh(g, bahannya()); m.receiveShadow = true; m.name = 'iklan'; scene.add(m);
}
/** Spanduk kain di antara dua tiang bambu, keempat sudutnya diikat tali. `bawah` = tinggi tepi bawah kainnya (m). Dari depan, `kiri` ada di sebelah kiri. */
function spanduk(b: Builder, nama: Nama, kiri: P2, kanan: P2, bawah: number, lebar: number): Lembar {
  const t = (lebar * KOTAK[nama][3]) / KOTAK[nama][2], jarak = Math.hypot(kanan.x - kiri.x, kanan.z - kiri.z), ux = (kanan.x - kiri.x) / jarak, uz = (kanan.z - kiri.z) / jarak, mx = (kiri.x + kanan.x) / 2, mz = (kiri.z + kanan.z) / 2, n = { x: -uz, z: ux };
  const di = (p: number, q: number) => { const e = Math.sin(p * Math.PI), g = Math.sin(p * 15.5 + q * 1.3) * 0.022 * e + e * 0.05; return new THREE.Vector3(mx + ux * (p - 0.5) * lebar + n.x * g, bawah + q * t - e * 0.1, mz + uz * (p - 0.5) * lebar + n.z * g); };
  for (const [s, q] of [[0, kiri], [1, kanan]] as const) {
    b.pakai('kayu', () => { b.cyl(0.05, 0.036, bawah + t + 0.45, q.x, 0, q.z, s ? 0xc2a257 : 0xb39448, 8); for (let y = 0.45; y < bawah + t + 0.3; y += 0.46) b.cyl(0.053, 0.053, 0.022, q.x, y, q.z, 0x9c7f3f, 8); }); b.at(q.x, 0, q.z, 0, () => b.collide(0.12, 0.12, 0, 0, 2.6));
    for (const v of [0, 1]) { const a = di(s, v), y = a.y + (v ? 0.12 : -0.08); batang(b, [a.x, a.y, a.z], [q.x, y, q.z], 0.007, 0xe6dfcc, 4); b.cyl(0.05, 0.05, 0.05, q.x, y - 0.025, q.z, 0xe6dfcc, 8); }
  }
  return { nama, ruas: 20, bolak: true, di, arah: () => n };
}
/** Tiang listrik yang sudah berdiri, didaftarkan oleh pembuatnya. */
export const TIANG_LISTRIK: (P2 & { /** Arah ke jalannya. */ hadap: number; /** Jari-jari pangkal tiangnya (m). */ r: number })[] = [];
/** Kertas yang dilem melingkari tiang listrik. */
function diTiang(nama: Nama, t: P2 & { r: number }, hadap: number, y: number, lebar = 0.3): Lembar {
  const r = t.r - 0.0055 * y + 0.006, l = lebar / r, h = (lebar * KOTAK[nama][3]) / KOTAK[nama][2], arah = (p: number) => { const a = hadap + (p - 0.5) * l; return { x: Math.sin(a), z: Math.cos(a) }; };
  return { nama, ruas: 8, arah, di: (p, q) => { const a = arah(p); return new THREE.Vector3(t.x + a.x * r, y + (q - 0.5) * h, t.z + a.z * r); } };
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
/** Dipanggil sesudah semua tiang listrik berdiri. */
export function iklanKampung(scene: THREE.Scene, b: Builder) {
  const pos = TEMPAT.pos, p = diTapak(pos, 0, PAPAN.z + 0.004), h = MELATI.lebar / 2, jamu = TEMBOK(7, 3.45 + CELAH, -2.6) /* dinding rumah_a di Blender ada di 3,45 m, lebih sempit daripada tapaknya */, lap = FIELD.z - FIELD.hd - 2.6;
  const KERTAS: Nama[][] = [['sedot', 'sabunKecil'], ['servis'], ['jamuKecil', 'sedot'], ['sabunKecil'], ['servis', 'jamuKecil']];
  pasang(scene, [
    datar(['ronda', p.x, PAPAN.y, p.z, pos.rot, PAPAN.w]), datar(['jamuKecil', jamu.x, 1.66, jamu.z, jamu.yaw, 0.72]), // Warga 7: rumah Bu Painem, penjual jamu gendong
    spanduk(b, 'sabun', padaJalan(MELATI, 24, -h - 0.55), padaJalan(MELATI, 24, h + 1.3), 3.15, 4.3), spanduk(b, 'kopiKain', { x: FIELD.x + 10, z: lap }, { x: FIELD.x + 5, z: lap }, 2.0, 4.2),
    // tidak semua tiang ditempeli, dan kertasnya menghadap orang yang lewat
    ...TIANG_LISTRIK.filter((_, i) => i % 3 !== 2).flatMap((t, i) => KERTAS[i % KERTAS.length].map((n, k) => diTiang(n, t, t.hadap + (k ? -1.25 : 0.55), 1.52 + ((i * 7) % 4) * 0.07 + k * 0.12))),
  ]);
}
export function iklanPasar(scene: THREE.Scene) { pasang(scene, [datar(['cat', 233 - CELAH, 1.55, 12.7, -Math.PI / 2, 4]), datar(['obat', 246.29, 1.55, -16, -Math.PI / 2, 2.6])]); }
