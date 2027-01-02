import * as THREE from 'three';
import { KANVAS } from '../core/materials';
import { PILIHAN, type Aku } from '../game/aku';

// Wajah dan pakaian digambar ke canvas, jadi pilihan baru cukup menambah fungsi gambar.
export type Mood = 'biasa' | 'senang' | 'kaget' | 'kesal' | 'sedih' | 'malu' | 'makan';
/** Bentuk mulut saat berbicara. 0 = mengikuti ekspresinya. Saat makan: 0 = tertutup, 1 = pipinya menggembung mengunyah, 2 = terbuka. */
export type Bibir = 0 | 1 | 2;
export type Eyes = 'buka' | 'tutup';
export interface Outfit extends Features {
  style: Aku['rambut']; extra: Aku['aksesori'];
  shirt: Aku['baju']; sleeve: string; body: string; collar: string;
  skirt: boolean; pants: string; shoes: boolean; feet: string; bag: string | null;
}
type Kaus = Pick<Outfit, 'sleeve' | 'body' | 'collar'>;
/**
 * Kain yang sudah sering dicuci dan dijemur: warnanya tidak lebih menyala dari cat rumah, dan sedikit berdebu (docs/PLAN-SENADA.md, tokoh senada).
 * Semua warna pakaian lewat sini, supaya baju yang dilukis, yang diwarnai per titik, dan versi ringannya dari jauh tetap sama.
 */
const DEBU = new THREE.Color('#b3a189'), hsl = { h: 0, s: 0, l: 0 };
export function pudar(c: string | number, k = 1) {
  const w = new THREE.Color(c); w.getHSL(hsl, THREE.SRGBColorSpace); w.setHSL(hsl.h, Math.min(hsl.s * (1 - 0.12 * k), 0.64), hsl.l, THREE.SRGBColorSpace);
  return '#' + w.lerp(DEBU, 0.055 * k).getHexString();
}
/** Anyaman kain tipis di kotak [x, y, w, h]; `langkah` = jarak benangnya. Dua goresan saja, jadi murah dilukis ulang. */
export function anyaman(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, langkah: number) {
  g.save(); g.lineWidth = langkah * 0.3; g.lineCap = 'butt';
  g.strokeStyle = 'rgba(40,26,20,0.03)'; g.beginPath(); for (let i = x; i < x + w; i += langkah) { g.moveTo(i, y); g.lineTo(i, y + h); } g.stroke();
  g.strokeStyle = 'rgba(255,244,226,0.028)'; g.beginPath(); for (let i = y; i < y + h; i += langkah) { g.moveTo(x, i); g.lineTo(x + w, i); } g.stroke(); g.restore();
}
/** Debu jalan di ujung kain: paling pekat di `dari`, habis di `sampai` (sumbu tegak kanvas). */
export function debuKain(g: CanvasRenderingContext2D, x: number, w: number, dari: number, sampai: number, pekat = 0.3) {
  const q = g.createLinearGradient(0, dari, 0, sampai); q.addColorStop(0, `rgba(176,150,118,${pekat})`); q.addColorStop(0.45, `rgba(176,150,118,${pekat * 0.35})`); q.addColorStop(1, 'rgba(176,150,118,0)');
  g.save(); g.fillStyle = q; g.fillRect(x, Math.min(dari, sampai), w, Math.abs(sampai - dari)); g.restore();
}
const polos = (c: string): Kaus => ({ body: c, sleeve: c, collar: shade(c, 0.78) }), raglan = (c: string): Kaus => ({ body: '#f3ebe2', sleeve: c, collar: c });
const KAUS: Record<Aku['baju'], () => Kaus> = {
  mobil: () => raglan('#cb3a37'), hijau: () => raglan('#3f7d4c'), bintang: () => polos('#efb437'), nomor: () => polos('#2c5cb0'), dino: () => polos('#f2c94a'), bunga: () => polos('#fbefe8'),
  saku: () => ({ ...polos('#efe3d2'), collar: '#b9573f' }), garis: () => ({ ...polos('#4f8f57'), collar: '#3a6c43' }),
};
const BAWAHAN: Record<Aku['bawahan'], [warna: string, rok: boolean]> = { hijau: ['#6f6c48', false], jin: ['#40639c', false], krem: ['#c3a272', false], merah: ['#b5382f', false], hitam: ['#3c3b46', false], rokMerahMuda: ['#e2718f', true], rokJin: ['#4a6fa8', true], rokMerah: ['#b8352f', true] };
const ALAS: Record<Aku['alas'], [warna: string, sepatu: boolean]> = { sandalBiru: ['#3d63a6', false], sandalCokelat: ['#8a5a36', false], sandalMerah: ['#cf4a3e', false], sepatuHitam: ['#38343c', true], sepatuMerah: ['#cf4436', true], sepatuCokelat: ['#7d5233', true] };
const TAS: Record<Aku['tas'], string | null> = { biru: '#35508c', merah: '#c04a55', cokelat: '#7a5136', tanpa: null };
/** Dari pilihan pemain ke warna dan bagian yang digambar. */
export function dandan(a: Aku): Outfit {
  const [pants, skirt] = BAWAHAN[a.bawahan], [feet, shoes] = ALAS[a.alas], k = KAUS[a.baju](), tas = TAS[a.tas];
  return {
    skin: PILIHAN.kulit[a.kulit].warna, hair: PILIHAN.warnaRambut[a.warnaRambut].warna, style: a.rambut, extra: a.aksesori, shirt: a.baju, body: pudar(k.body), sleeve: pudar(k.sleeve), collar: pudar(k.collar),
    pants: pudar(pants), skirt, feet: pudar(feet, shoes ? 1 : 1.6), shoes, bag: tas && pudar(tas), eye: { besar: 1.12, sayu: 0.98, tajam: 0.95 }[a.mata as string] ?? 1, lash: a.mata === 'lentik', lid: a.mata === 'sayu' ? 'sayu' : a.mata === 'tajam' ? 'tajam' : undefined, brow: a.alis, mouth: a.mulut,
  };
}

export function canvas(w: number, h: number) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', KANVAS)!] as const; }
export function texture(c: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 8;
  return t;
}

/** Wajah dalam satuan meter: x = kiri tokoh, y = tinggi. Kotaknya sama dengan UV kepala di budi.py. */
export function drawFace(o: Outfit, mood: Mood, eyes: Eyes, look = 0, S = 1024, bibir: Bibir = 0) {
  const [c, g] = canvas(S, S); paintFace(g, 0, 0, S, o, mood, eyes, look, bibir);
  return texture(c);
}
/** Ciri wajah warga. Tanpa ciri = wajah anak seperti Budi. */
export interface Features { skin: string; hair: string; eye?: number; lash?: boolean; moustache?: boolean; lines?: boolean; smirk?: boolean; /** Kelopak menutup sebagian mata. */ lid?: 'sayu' | 'tajam'; brow?: Aku['alis']; mouth?: Aku['mulut'] }
/** Gambar wajah di satu kotak kanvas berukuran S. */
export function paintFace(g: CanvasRenderingContext2D, x0: number, y0: number, S: number, o: Features, mood: Mood, eyes: Eyes, look = 0, bibir: Bibir = 0) {
  const k = S / 0.44, size = o.eye ?? 1;
  g.save(); g.beginPath(); g.rect(x0, y0, S, S); g.clip();
  g.fillStyle = o.skin; g.fillRect(x0, y0, S, S);
  g.transform(k, 0, 0, -k, x0 + S / 2, y0 + S * (1.25 / 0.44)); g.lineCap = g.lineJoin = 'round';
  const glow = (x: number, y: number, r: number, col: string) => {
    const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, col); q.addColorStop(1, col.slice(0, 7) + '00');
    g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  };
  for (const s of [-1, 1]) glow(s * 0.135, 0.925, 0.055, mood === 'malu' ? '#e8594f88' : '#e8694f36');
  glow(0, 0.955, 0.03, '#e26a4a38');
  const ink = '#33211f', closed = eyes === 'tutup' || mood === 'senang' && eyes !== 'buka';
  for (const s of [-1, 1]) {
    const ex = s * 0.096, ey = 1.005;
    g.save(); g.translate(ex, ey); g.scale(size, size);
    if (o.lash) { g.strokeStyle = ink; g.lineWidth = 0.006; for (const [a, l] of closed ? [[-0.15, 0.016], [0.25, 0.015]] : [[0.42, 0.02], [0.78, 0.018]]) { const c = Math.cos(a), n = Math.sin(a), y = closed ? -0.004 : 0; g.beginPath(); g.moveTo(s * c * 0.05, y + n * 0.052); g.lineTo(s * (c * 0.05 + l), y + n * 0.052 + l * 0.7); g.stroke(); } }
    if (closed) {
      g.strokeStyle = ink; g.lineWidth = 0.0085; g.beginPath();
      if (mood === 'senang') g.ellipse(0, -0.016, 0.043, 0.032, 0, 0.35, Math.PI - 0.35); else g.ellipse(0, 0.012, 0.043, 0.03, 0, Math.PI + 0.3, -0.3);
      g.stroke();
    } else {
      const rx = mood === 'kaget' ? 0.06 : 0.058, ry = mood === 'kaget' ? 0.066 : 0.061, iris = mood === 'kaget' ? 0.86 : 1;
      const white = new Path2D(); white.ellipse(0, 0, rx, ry, 0, 0, 7);
      g.save(); g.clip(white);
      const w = g.createLinearGradient(0, ry, 0, -ry); w.addColorStop(0, '#d9cfcd'); w.addColorStop(0.4, '#fffdfa'); g.fillStyle = w; g.fillRect(-1, -1, 2, 2);
      const ix = -s * 0.006 + look * 0.014, iy = -0.002;
      const e = (r: number, r2: number, col: string | CanvasGradient, x = ix, y = iy) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, r, r2, 0, 0, 7); g.fill(); };
      const br = g.createLinearGradient(0, 0.03, 0, -0.04); br.addColorStop(0, '#2b1613'); br.addColorStop(1, '#6b3a28');
      e(0.0345 * iris, 0.0405 * iris, '#24130f'); e(0.031 * iris, 0.037 * iris, br); e(0.0195 * iris, 0.024 * iris, '#170b0a');
      e(0.0095, 0.011, '#ffffff', ix + 0.012, iy + 0.017); e(0.004, 0.005, '#ffffffb0', ix - 0.012, iy - 0.018);
      if (mood === 'kesal') { g.fillStyle = o.skin; g.beginPath(); g.moveTo(-s * 0.08, -0.012); g.lineTo(s * 0.08, 0.034); g.lineTo(s * 0.08, 0.1); g.lineTo(-s * 0.08, 0.1); g.fill(); }
      const lid = mood === 'biasa' || mood === 'senang' ? o.lid : undefined, tepi = (x: number) => (lid === 'sayu' ? 0.026 : 0.034 + s * x * 0.26);
      if (lid) { g.fillStyle = o.skin; g.beginPath(); g.moveTo(-0.08, tepi(-0.08)); g.lineTo(0.08, tepi(0.08)); g.lineTo(0.08, 0.1); g.lineTo(-0.08, 0.1); g.fill(); g.strokeStyle = ink; g.lineWidth = 0.0085; g.beginPath(); g.moveTo(-0.08, tepi(-0.08)); g.lineTo(0.08, tepi(0.08)); g.stroke(); }
      g.restore();
      if (!lid) { g.strokeStyle = ink; g.lineWidth = 0.0068; g.beginPath();
      if (mood === 'kesal') { g.moveTo(-s * 0.05, -0.004); g.lineTo(s * 0.053, 0.0255); } else g.ellipse(0, 0, rx, ry, 0, 0.22, Math.PI - 0.22);
      g.stroke(); }
      g.strokeStyle = '#a8573c60'; g.lineWidth = 0.003; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, Math.PI + 0.3, -0.3); g.stroke();
    }
    g.restore();
    // alis: tebal di tengah, meruncing di ujung
    const [inY, outY, arch] = { biasa: [1.092, 1.088, 0.024], senang: [1.1, 1.092, 0.03], kaget: [1.116, 1.094, 0.024], kesal: [1.05, 1.092, 0.004], sedih: [1.108, 1.07, 0.012], malu: [1.106, 1.078, 0.014], makan: [1.096, 1.09, 0.028] }[mood], brow = o.brow ?? 'biasa';
    const lengkung = brow === 'datar' ? -arch * 0.9 : brow === 'tinggi' ? 0.016 : 0, tebal = { biasa: 1, tebal: 1.75, tipis: 0.45, datar: 1.1, tinggi: 0.85 }[brow], naik = brow === 'tinggi' ? 0.004 : 0;
    const x0 = s * 0.052, x1 = s * 0.142, mx = (x0 + x1) / 2, my = (inY + outY) / 2 + arch + lengkung + naik;
    g.fillStyle = o.hair; g.strokeStyle = o.hair; g.lineWidth = 0.006 * Math.min(1.2, tebal); g.beginPath(); g.moveTo(x0, inY - 0.005); g.quadraticCurveTo(mx, my - 0.004 + 0.016 * tebal, x1, outY); g.quadraticCurveTo(mx, my - 0.004 - 0.016 * tebal, x0, inY - 0.005); g.fill(); g.stroke();
  }
  if (o.lines) { // garis senyum dan kerut mata
    g.strokeStyle = '#8a4a3066'; g.lineWidth = 0.0035;
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 0.052, 0.95); g.quadraticCurveTo(s * 0.078, 0.93, s * 0.074, 0.9); g.stroke(); g.beginPath(); g.moveTo(s * 0.06, 0.95); g.quadraticCurveTo(s * 0.1, 0.932, s * 0.135, 0.948); g.stroke(); }
  }
  // mulut
  const lip = '#8c3a2c', open = (w: number, top: number, bottom: number, y: number) => {
    const m = new Path2D(); m.moveTo(-w, y); m.quadraticCurveTo(0, y + top, w, y); m.bezierCurveTo(w * 0.8, y + bottom, -w * 0.8, y + bottom, -w, y); m.closePath();
    g.save(); g.clip(m); g.fillStyle = '#6d1f1f'; g.fillRect(-1, 0, 2, 2);
    g.fillStyle = '#dd6a5c'; g.beginPath(); g.ellipse(0, y + bottom * 0.86, w * 0.62, Math.abs(bottom) * 0.38, 0, 0, 7); g.fill();
    g.fillStyle = '#fffaf2'; g.beginPath(); g.ellipse(0, y + top * 0.5 + 0.004, w * 0.86, 0.0125, 0, 0, 7); g.fill();
    if (o.mouth === 'ompong') { g.fillStyle = '#6d1f1f'; g.fillRect(0.003, y - 0.03, 0.013, 0.06); } g.restore();
    g.strokeStyle = lip; g.lineWidth = 0.004; g.stroke(m);
  };
  const garis = (w: number, turun: number, y = 0.9) => { g.strokeStyle = lip; g.lineWidth = 0.0058; g.beginPath(); g.moveTo(-w, y); g.quadraticCurveTo(0, y - turun, w, y); g.stroke(); };
  if (mood === 'makan' && bibir < 2) { // mulutnya rapat; saat mengunyah bergeser ke satu sisi dan pipi itu menggembung
    const x = bibir ? 0.012 : 0; g.strokeStyle = lip; g.lineWidth = 0.0058; g.beginPath(); g.moveTo(x - 0.03, 0.897); g.quadraticCurveTo(x, 0.889 - x * 0.25, x + 0.031, 0.898 + x * 0.35); g.stroke();
    if (bibir) { glow(0.1, 0.9, 0.05, '#fff0dc4c'); g.strokeStyle = '#a8573c78'; g.lineWidth = 0.0045; g.beginPath(); g.ellipse(0.094, 0.898, 0.04, 0.036, 0, -1.25, 0.75); g.stroke(); }
  }
  else if (bibir) { const senyum = mood === 'senang' ? 0.01 : 0; bibir === 1 ? open(0.036 + senyum, -0.004, -0.04, 0.9) : open(0.04 + senyum, 0.016, -0.068, 0.9); }
  else if (mood === 'malu') { g.strokeStyle = lip; g.lineWidth = 0.0055; g.beginPath(); g.moveTo(-0.032, 0.888); g.quadraticCurveTo(-0.016, 0.9, 0, 0.888); g.quadraticCurveTo(0.016, 0.876, 0.032, 0.888); g.stroke(); }
  else if (mood === 'biasa' && o.mouth === 'tipis') garis(0.043, 0.03, 0.902);
  else if (mood === 'biasa' && o.mouth === 'datar') garis(0.032, 0, 0.892);
  else if (mood === 'biasa' && (o.smirk || o.mouth === 'miring')) { g.strokeStyle = lip; g.lineWidth = 0.006; g.beginPath(); g.moveTo(-0.046, 0.9); g.quadraticCurveTo(0.006, 0.872, 0.05, 0.908); g.stroke(); }
  else if (mood === 'biasa') open(0.039, -0.014, -0.036, 0.908);
  else if (mood === 'senang') open(0.054, -0.014, -0.066, 0.914);
  else if (mood === 'kaget') open(0.034, 0.034, -0.05, 0.89);
  else { g.strokeStyle = lip; g.lineWidth = 0.0055; g.beginPath(); g.moveTo(-0.03, 0.884); g.quadraticCurveTo(0, 0.902, 0.03, 0.884); g.stroke(); }
  if (o.moustache) { g.fillStyle = o.hair; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, 0.932); g.quadraticCurveTo(s * 0.03, 0.944, s * 0.062, 0.906); g.quadraticCurveTo(s * 0.034, 0.914, 0, 0.912); g.fill(); } }
  g.restore();
}

/** Atlas depan (kiri) dan belakang (kanan). Kotak UV sama dengan budi.py. */
function atlas(x0: number, x1: number, z0: number, z1: number, paint: (g: CanvasRenderingContext2D, front: boolean) => void) {
  const W = 1024, H = Math.round((W * (z1 - z0)) / (x1 - x0)), [c, g] = canvas(W * 2, H), k = W / (x1 - x0);
  for (const front of [true, false]) {
    g.save(); g.beginPath(); g.rect(front ? 0 : W, 0, W, H); g.clip();
    g.transform(k, 0, 0, -k, (front ? 0 : W) - x0 * k, z1 * k); g.lineCap = g.lineJoin = 'round';
    paint(g, front); g.restore();
  }
  return texture(c);
}
export const shade = (hex: string, m: number) => '#' + new THREE.Color(hex).multiplyScalar(m).getHexString();

export const drawShirt = (o: Outfit) => atlas(-0.26, 0.26, 0.45, 0.82, (g, front) => {
  g.fillStyle = o.body; g.fillRect(-1, 0, 2, 2);
  if (o.shirt === 'garis') { g.fillStyle = '#a9cf8f'; for (let y = 0.47; y < 0.8; y += 0.074) g.fillRect(-1, y, 2, 0.036); }
  g.fillStyle = o.collar; g.beginPath(); g.ellipse(0, front ? 0.787 : 0.8, 0.082, 0.026, 0, 0, 7); g.fill();
  g.strokeStyle = shade(o.body, 0.72); g.lineWidth = 0.0018; g.beginPath(); g.moveTo(-0.2, 0.482); g.lineTo(0.2, 0.482); g.stroke();
  if (o.shirt === 'mobil' && front) car(g, 0, 0.615, 0.093);
  if (o.shirt === 'bintang' && front) bintang(g, 0, 0.62, 0.066);
  if (o.shirt === 'nomor') { g.save(); g.translate(0, 0.568); g.scale(front ? 0.001 : -0.001, -0.001); /* sisi belakang tercermin */ g.fillStyle = '#fbf6ea'; g.textAlign = 'center'; g.font = `800 ${front ? 120 : 150}px "Baloo 2", sans-serif`; g.fillText('10', 0, 0); g.restore(); }
  if (o.shirt === 'saku' && front) saku(g);
  if (o.shirt === 'dino' && front) dino(g, 0, 0.615, 0.082);
  if (o.shirt === 'bunga' && front) bunga(g, 0, 0.622, 0.058);
  anyaman(g, -0.27, 0.44, 0.54, 0.39, 0.0042);
});
const isi = (g: CanvasRenderingContext2D, warna: string, tepi: string, lebar: number) => { g.fillStyle = warna; g.fill(); g.strokeStyle = tepi; g.lineWidth = lebar; g.stroke(); };
function bintang(g: CanvasRenderingContext2D, x: number, y: number, r: number) {
  g.beginPath(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.52 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); isi(g, '#b9713a', '#94552a', 0.006);
}
function bunga(g: CanvasRenderingContext2D, x: number, y: number, r: number) {
  for (let i = 0; i < 5; i++) { const a = Math.PI / 2 + (i * Math.PI * 2) / 5; g.beginPath(); g.arc(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, r * 0.44, 0, 7); isi(g, '#ee86a4', '#cf5f80', 0.004); }
  g.beginPath(); g.arc(x, y, r * 0.34, 0, 7); isi(g, '#f6c945', '#d9a02c', 0.003);
}
function saku(g: CanvasRenderingContext2D) {
  g.beginPath(); g.moveTo(0.04, 0.68); g.lineTo(0.108, 0.68); g.lineTo(0.108, 0.622); g.quadraticCurveTo(0.074, 0.596, 0.04, 0.622); g.closePath(); isi(g, '#b9573f', '#8f3f2d', 0.0025);
  g.beginPath(); g.moveTo(0.04, 0.668); g.lineTo(0.108, 0.668); g.stroke();
}
function dino(g: CanvasRenderingContext2D, x: number, y: number, r: number) {
  g.save(); g.translate(x, y); g.scale(r, r); const tepi = '#2f7a3c';
  const bentuk = (p: string, f: string) => { const q = new Path2D(p); g.fillStyle = f; g.fill(q); g.strokeStyle = tepi; g.lineWidth = 0.055; g.stroke(q); };
  bentuk('M.1 .98 L.3 .82 L.42 1 Z M.4 .7 L.62 .6 L.64 .82 Z M.5 .3 L.74 .24 L.7 .46 Z M.55 -.1 L.8 -.12 L.74 .1 Z', '#f08a3c');
  bentuk('M-.72 .42 C-.8 .8 -.4 1 -.02 .92 C.38 .84 .46 .5 .5 .2 C.56 -.14 .72 -.4 .98 -.5 C.82 -.74 .56 -.72 .4 -.62 L.4 -.9 L.08 -.9 L.08 -.74 L-.18 -.74 L-.18 -.9 L-.5 -.9 L-.5 -.5 C-.6 -.2 -.44 0 -.3 .14 C-.56 .1 -.7 .2 -.72 .42 Z', '#62b757');
  g.fillStyle = '#d9efae'; g.beginPath(); g.ellipse(-0.14, -0.34, 0.24, 0.32, 0, 0, 7); g.fill();
  g.fillStyle = '#22351f'; g.beginPath(); g.arc(-0.34, 0.6, 0.075, 0, 7); g.fill();
  g.strokeStyle = tepi; g.lineWidth = 0.05; g.beginPath(); g.moveTo(-0.62, 0.36); g.quadraticCurveTo(-0.42, 0.24, -0.24, 0.38); g.stroke(); g.restore();
}
/** Lengan raglan diwarnai di shader dari jarak ke jahitan (UV kedua), jadi garisnya mulus dari segala arah. */
export function paintSleeves(mat: THREE.Material, o: Outfit) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.uSleeve = { value: new THREE.Color(o.sleeve) };
    s.vertexShader = 'attribute vec2 uv1; varying vec2 vSeam;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSeam = vec2(uv1.x, 1. - uv1.y);');
    s.fragmentShader = 'uniform vec3 uSleeve; varying vec2 vSeam;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      float fw = max(fwidth(vSeam.x), .0004), arm = smoothstep(-fw, fw, vSeam.x);
      diffuseColor.rgb = mix(diffuseColor.rgb, uSleeve, arm);
      float line = 1. - smoothstep(.0008, .0008 + fw * 1.5, abs(vSeam.x)), hem = arm * (1. - smoothstep(.0008, .0008 + fw * 1.5, abs(vSeam.y - .108)));
      diffuseColor.rgb *= 1. - .3 * max(line, hem);`);
  };
}
function car(g: CanvasRenderingContext2D, x: number, y: number, r: number) {
  g.save(); g.translate(x, y); g.scale(r, r); const line = '#2f4a78'; g.strokeStyle = line; g.lineWidth = 0.055;
  const shape = (p: string, f: string) => { const q = new Path2D(p); g.fillStyle = f; g.fill(q); g.stroke(q); };
  shape('M-.62 .1 C-.6 .5 -.5 .68 -.2 .7 L.2 .7 C.45 .68 .55 .45 .6 .1 Z', '#f0b73f');
  shape('M-.48 .12 C-.46 .42 -.38 .55 -.2 .56 L-.06 .56 L-.06 .12 Z', '#a9d3ea'); shape('M.06 .12 L.06 .56 L.2 .56 C.36 .54 .42 .36 .46 .12 Z', '#a9d3ea');
  shape('M-.95 -.3 C-1 .02 -.92 .14 -.6 .14 L.6 .14 C.92 .12 1 .02 .97 -.3 C.96 -.4 .9 -.42 .8 -.42 L-.8 -.42 C-.9 -.42 -.95 -.4 -.95 -.3 Z', '#e8673a');
  g.lineWidth = 0.035; g.beginPath(); g.moveTo(0, 0.12); g.lineTo(0, -0.36); g.moveTo(0.1, -0.02); g.lineTo(0.2, -0.02); g.stroke(); g.lineWidth = 0.055;
  g.fillStyle = '#f7d774'; g.beginPath(); g.arc(0.86, -0.08, 0.07, 0, 7); g.fill(); g.stroke();
  for (const q of [-0.52, 0.52]) { g.fillStyle = '#4d7db8'; g.beginPath(); g.arc(q, -0.42, 0.25, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#f3e6c8'; g.beginPath(); g.arc(q, -0.42, 0.1, 0, 7); g.fill(); g.stroke(); }
  g.restore();
}
export const drawPants = (o: Outfit) => atlas(-0.26, 0.26, 0.22, 0.52, (g, front) => {
  g.fillStyle = o.pants; g.fillRect(-1, 0, 2, 2); g.strokeStyle = shade(o.pants, 0.62); g.lineWidth = 0.002;
  const l = (...p: number[]) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
  l(-0.2, 0.276, 0.2, 0.276); l(0, 0.5, 0, 0.36); l(-0.2, 0.452, 0.2, 0.452);
  for (const s of [-1, 1]) if (front) { g.beginPath(); g.moveTo(s * 0.085, 0.452); g.quadraticCurveTo(s * 0.1, 0.405, s * 0.155, 0.55); g.stroke(); }
    else l(s * 0.04, 0.42, s * 0.105, 0.42, s * 0.105, 0.36, s * 0.072, 0.345, s * 0.04, 0.36, s * 0.04, 0.42);
  if (front) { g.beginPath(); g.moveTo(0.024, 0.452); g.lineTo(0.024, 0.395); g.quadraticCurveTo(0.02, 0.376, 0, 0.372); g.stroke(); }
  anyaman(g, -0.27, 0.21, 0.54, 0.32, 0.0042); debuKain(g, -0.27, 0.54, 0.22, 0.33, 0.26);
});

/** Kain rok, melingkari badan: u 0..1 satu putaran dengan bagian depan di 0,5. */
export function drawSkirt(o: Outfit) {
  const W = 1024, H = 256, [c, g] = canvas(W, H); g.fillStyle = o.pants; g.fillRect(0, 0, W, H);
  g.strokeStyle = shade(o.pants, 0.7); g.lineWidth = 3; for (const y of [0.13, 0.93]) { g.beginPath(); g.moveTo(0, y * H); g.lineTo(W, y * H); g.stroke(); }
  const lipit = g.createLinearGradient(0, 0.13 * H, 0, H); lipit.addColorStop(0, '#0000'); lipit.addColorStop(1, '#00000024'); g.strokeStyle = lipit; g.lineWidth = 9;
  for (let i = 0; i < 16; i++) { g.beginPath(); g.moveTo((i + 0.5) * W / 16, 0.14 * H); g.lineTo((i + 0.5) * W / 16, 0.92 * H); g.stroke(); }
  anyaman(g, 0, 0, W, H, 8); debuKain(g, 0, W, H, 0.62 * H, 0.24);
  const t = texture(c); t.wrapS = THREE.RepeatWrapping; return t;
}

/** Rambut pahat: dari garis rambut (bawah) warnanya tumbuh dari warna kulit lewat helai-helai halus, lalu serat dan kilau. `v` 0,6 = 5 cm dari garis rambut, lihat mesh_rambut() di anak.py. */
export function lukisGaris(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, hair: string, skin: string) {
  const acak = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); }, L = Math.max(1, w / 380), bening = (c: string) => c.slice(0, 7) + '00';
  g.fillStyle = hair; g.fillRect(x, y, w, h);
  const q = g.createLinearGradient(0, y + h, 0, y); for (const [t, a] of [[0.3, 0], [0.62, 0.03], [0.76, 0.13], [0.88, 0.03], [1, 0]]) q.addColorStop(t, `rgba(255,214,186,${a})`); g.fillStyle = q; g.fillRect(x, y, w, h);
  for (let i = 0, n = Math.round(w / L / 2.2); i < n; i++) { const gelap = i % 3 > 0, a = gelap ? 0.16 : 0.045, c = gelap ? '18,7,7' : '255,214,186', p = (0.3 + 0.4 * acak(i, 2)) * h, a0 = y + (acak(i, 3) * 1.2 - 0.3) * h, s = g.createLinearGradient(0, a0, 0, a0 + p); s.addColorStop(0, `rgba(${c},0)`); s.addColorStop(0.5, `rgba(${c},${a})`); s.addColorStop(1, `rgba(${c},0)`); g.fillStyle = s; g.fillRect(x + acak(i, 1) * w, a0, L * (1 + 2 * acak(i, 4)), p); }
  for (let i = 0; i * L < w; i++) { const a = 0.02 + 0.09 * acak(i, 7) * (0.5 + 0.5 * acak(Math.floor(i / 5), 8)), b = a + 0.07 + 0.08 * acak(i, 9), s = g.createLinearGradient(0, y + h * (1 - a), 0, y + h * (1 - b)); s.addColorStop(0, skin); s.addColorStop(1, bening(skin)); g.fillStyle = s; g.fillRect(x + i * L, y + h * (1 - b), L + 0.5, h * b + 4); }
}
/** Gambar untuk rambut pahat Farel. `rona` = hanya bagian yang berupa kulit, untuk rona hangatnya. */
export function drawGaris(o: Pick<Outfit, 'hair' | 'skin'>, rona = false) { const [c, g] = canvas(512, 256); if (rona) lukisGaris(g, 0, 0, 512, 256, '#000000', '#ffffff'); else lukisGaris(g, 0, 0, 512, 256, o.hair, o.skin); return texture(c); }

/** Serat rambut searah helai: pangkalnya gelap, kilaunya melingkar di sekitar ubun-ubun, dan ujungnya sedikit lebih terang. */
export function drawHair(o: Outfit) {
  const S = 512, [c, g] = canvas(S, S); g.fillStyle = o.hair; g.fillRect(0, 0, S, S);
  const serat = (x: number, y0: number, y1: number, w: number, warna: string, a: number) => { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, `rgba(${warna},0)`); q.addColorStop(0.5, `rgba(${warna},${a})`); q.addColorStop(1, `rgba(${warna},0)`); g.strokeStyle = q; g.lineWidth = w; g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y1); g.stroke(); };
  const acak = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
  const kilau = g.createLinearGradient(0, S, 0, 0); // ujung bawah gambar = pangkal helai
  for (const [t, a] of [[0, 0], [0.34, 0.02], [0.56, 0.1], [0.74, 0.03], [1, 0.05]]) kilau.addColorStop(t, `rgba(255,206,172,${a})`); g.fillStyle = kilau; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 90; i++) { const gelap = i % 5 < 3, x = acak(i, 1) * S, p = (0.35 + 0.5 * acak(i, 2)) * S, y = acak(i, 3) * S - p * 0.3; serat(x, y, y + p, 1.5 + 4 * acak(i, 4), gelap ? '18,7,7' : '255,210,180', gelap ? 0.13 : 0.05); }
  for (let i = 0; i < 26; i++) { const y = (0.3 + 0.1 * acak(i, 6)) * S; serat(acak(i, 5) * S, y, y + (0.16 + 0.14 * acak(i, 7)) * S, 2 + 5 * acak(i, 8), '255,214,186', 0.12); } // kilaunya terputus-putus mengikuti serat
  const t = texture(c); t.wrapS = THREE.RepeatWrapping; return t;
}
