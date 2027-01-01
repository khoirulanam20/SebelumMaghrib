import { DERMAGA, DESA, MELATI, TEMPAT, TERRAIN, padaJalan, riverX, type P2, type Tapak } from '../world/layout';
import type { Jalur } from '../world/jalur';
import { setelan } from '../core/setelan';
import { TEMPAT_PETA } from '../game/tempatPeta';

/** Tempat yang sedang dituju tugas ikut bernama walau ceritanya belum tamat (m). */ const DEKAT_TUJUAN = 14;

/** Yang ditampilkan peta besar. Dunia berhenti selama peta terbuka, jadi cukup dibaca sekali. */
export interface DataPeta {
  dasar: HTMLCanvasElement; tugas: string;
  pemain: P2 & { yaw: number }; tujuan: P2 | null; sepeda: P2 | null; penanda: P2 | null;
  /** Misi yang sudah tamat, untuk tempat yang baru muncul sesudahnya. */ tamat: Record<string, unknown>;
  /** Rumah orang yang sudah dikenal. Yang tidak muat tidak ditulis. */ rumah?: [string, P2][];
}
type G = CanvasRenderingContext2D;
const TINTA = '#35231f', KUNING = '#f7c93e', BIRU = '#2466ab', MERAH = '#d9382e', HIJAU = '#1f7a4a';

/** Bangunan yang baru tergambar di peta sesudah misinya tamat: [tapak, warna, misi]. Sebelum itu tempatnya sudah ada di dunia, hanya belum ada di peta. */
const BANGUNAN: [Pick<Tapak, 'x' | 'z' | 'w' | 'd' | 'rot'>, string, string][] = [[TEMPAT.warung, '#f7c93e', 'pagiMbah'], [TEMPAT.pos, '#8a6a4a', 'turunBus'], [TEMPAT.markas, '#8a6a4a', 'markas'], [TEMPAT.benteng, '#b5762f', 'temanPertama'], [{ ...DERMAGA.lantai, rot: 0 }, '#b5762f', 'temanPertama'], [{ ...DERMAGA.jalan, rot: 0 }, '#b5762f', 'temanPertama']];
/** Menggambar bangunan yang sudah terbuka. `g` memakai satuan meter dunia. */
export function bangunanTerbuka(g: G, tamat: Record<string, unknown>) {
  for (const [t, warna, misi] of BANGUNAN) if (misi in tamat) { g.save(); g.translate(t.x, t.z); g.rotate(-t.rot); g.fillStyle = warna; g.fillRect(-t.w / 2, -t.d / 2, t.w, t.d); g.restore(); }
}
const tengah = (j: Jalur, t: number): [P2, number] => { const a = padaJalan(j, j.panjang * t - 2), b = padaJalan(j, j.panjang * t + 2), r = Math.atan2(b.z - a.z, b.x - a.x); return [padaJalan(j, j.panjang * t), Math.abs(r) > Math.PI / 2 ? r + Math.PI : r]; };
/** Nama jalan dan kali ditulis miring mengikuti arahnya. */
const ALUR: [string, P2, number][] = [['Gang Melati', ...tengah(MELATI, 0.5)], ['Jalan Desa', ...tengah(DESA, 0.3)], ['Kali', { x: riverX(-70), z: -70 }, Math.PI / 2]];

export function panah(g: G, x: number, y: number, yaw: number, s = 1) {
  g.save(); g.translate(x, y); g.rotate(Math.PI - yaw); g.scale(s, s);
  g.beginPath(); g.moveTo(0, -10); g.lineTo(7, 8); g.lineTo(0, 4); g.lineTo(-7, 8); g.closePath(); g.fillStyle = MERAH; g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#fff'; g.stroke(); g.restore();
}
/** Tujuan quest berbentuk bulat, penanda pemain berbentuk wajik, jadi tidak hanya dibedakan warna. */
export function tanda(g: G, x: number, y: number, jenis: 'tujuan' | 'penanda', s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s); g.beginPath();
  if (jenis === 'tujuan') g.arc(0, 0, 7, 0, 7); else { g.moveTo(0, -9); g.lineTo(8, 0); g.lineTo(0, 9); g.lineTo(-8, 0); g.closePath(); }
  g.fillStyle = jenis === 'tujuan' ? KUNING : BIRU; g.fill(); g.lineWidth = 3; g.strokeStyle = jenis === 'tujuan' ? TINTA : '#fff'; g.stroke(); g.restore();
}
/** Letak terakhir sepeda Farel: bulatan hijau bergambar sepeda. */
export function tandaSepeda(g: G, x: number, y: number, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s); g.beginPath(); g.arc(0, 0, 9.5, 0, 7); g.fillStyle = HIJAU; g.fill(); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke();
  g.lineWidth = 1.4; g.lineCap = g.lineJoin = 'round'; g.beginPath(); for (const x of [-4.2, 4.2]) { g.moveTo(x + 2.6, 2); g.arc(x, 2, 2.6, 0, 7); }
  g.moveTo(-4.2, 2); g.lineTo(-1.8, -2.4); g.lineTo(2.6, -2.4); g.lineTo(0, 2); g.closePath(); g.moveTo(0, 2); g.lineTo(-2.3, -4); g.moveTo(-3.6, -4); g.lineTo(-1, -4); g.moveTo(4.2, 2); g.lineTo(2.2, -4.6); g.lineTo(4, -4.8); g.stroke(); g.restore();
}

/** Huruf U di utara (x, y), sejauh `r`. Petanya selalu menghadap utara. */
export function hurufUtara(g: G, x: number, y: number, r: number, besar: number) {
  g.save(); g.font = `800 ${besar}px "Baloo 2"`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = besar * 0.3; g.strokeStyle = '#fff6df';
  const b = y - r + besar * 0.06; g.strokeText('U', x, b); g.fillStyle = MERAH; g.fillText('U', x, b); g.restore();
}
/** Kompas: bulatan dengan jarum yang merah di utara. */
function kompas(g: G, x: number, y: number, r: number) {
  g.save(); g.translate(x, y); g.beginPath(); g.arc(0, 0, r, 0, 7); g.fillStyle = '#fff6dfee'; g.fill(); g.lineWidth = 3; g.strokeStyle = TINTA; g.stroke();
  g.translate(0, r * 0.2); for (const [dy, warna] of [[-1, MERAH], [1, '#b9a68c']] as const) { g.beginPath(); g.moveTo(-r * 0.19, 0); g.lineTo(0, dy * r * 0.56); g.lineTo(r * 0.19, 0); g.closePath(); g.fillStyle = warna; g.fill(); }
  g.restore(); hurufUtara(g, x, y, r * 0.66, r * 0.48);
}

const ZOOM_MAKS = 9, W = TERRAIN.maxX - TERRAIN.minX, H = TERRAIN.maxZ - TERRAIN.minZ;
/** Peta yang bisa digeser dan di-zoom. Digambar ulang hanya saat ada yang berubah. */
export class Peta {
  readonly kanvas = document.createElement('canvas');
  private x: number; private z: number; private k = 3.4; private w = 0; private h = 0;
  /** Pemain sedang memakai keyboard: tampilkan bidikan di tengah. */
  bidik = false;

  /** `tandai` dipanggil saat pemain memasang (P2) atau menghapus (null) penanda. */
  constructor(private d: DataPeta, private tandai: (p: P2 | null) => void) {
    const c = this.kanvas; this.x = d.pemain.x; this.z = d.pemain.z;
    c.tabIndex = 0; c.setAttribute('role', 'application'); c.setAttribute('aria-label', 'Peta kampung. Panah untuk geser, plus dan minus untuk zoom, Enter untuk memasang penanda di tengah.');
    new ResizeObserver(() => { this.w = c.clientWidth; this.h = c.clientHeight; const r = Math.min(devicePixelRatio, 2); c.width = this.w * r; c.height = this.h * r; this.gambar(); }).observe(c);
    // satu jari atau mouse menggeser, dua jari mencubit; ketukan tanpa geser memasang penanda
    const jari = new Map<number, { x: number; y: number }>(); let geser = false;
    c.addEventListener('pointerdown', (e) => { if (e.button) return; this.bidik = false; c.setPointerCapture(e.pointerId); jari.set(e.pointerId, { x: e.clientX, y: e.clientY }); geser = jari.size > 1; });
    c.addEventListener('pointermove', (e) => {
      const j = jari.get(e.pointerId); if (!j) return;
      const dx = e.clientX - j.x, dy = e.clientY - j.y; if (!geser && Math.hypot(dx, dy) < (e.pointerType === 'mouse' ? 5 : 10)) return;
      const lain = [...jari.values()].find((q) => q !== j); geser = true; this.geser(-dx / jari.size, -dy / jari.size);
      if (lain) { const b = c.getBoundingClientRect(), dari = Math.hypot(j.x - lain.x, j.y - lain.y), ke = Math.hypot(e.clientX - lain.x, e.clientY - lain.y); if (dari > 1) this.zoom(ke / dari, (e.clientX + lain.x) / 2 - b.left, (e.clientY + lain.y) / 2 - b.top); }
      j.x = e.clientX; j.y = e.clientY;
    });
    c.addEventListener('pointerup', (e) => { if (jari.delete(e.pointerId) && !geser) { const b = c.getBoundingClientRect(); this.tunjuk(e.clientX - b.left, e.clientY - b.top, e.pointerType === 'mouse' ? 14 : 26); } });
    c.addEventListener('pointercancel', (e) => { jari.delete(e.pointerId); });
    c.addEventListener('wheel', (e) => { e.preventDefault(); const b = c.getBoundingClientRect(); this.zoom(Math.exp(-e.deltaY * 0.0015), e.clientX - b.left, e.clientY - b.top); }, { passive: false });
  }
  get penanda() { return this.d.penanda; }
  pasang(p: P2 | null) { this.d.penanda = p; this.tandai(p); this.gambar(); }
  geser(dx: number, dy: number) { this.x += dx / this.k; this.z += dy / this.k; this.gambar(); }
  /** Titik di bawah (px, py) tetap di tempatnya saat zoom. */
  zoom(kali: number, px = this.w / 2, py = this.h / 2) {
    const k = Math.max(this.zoomMin, Math.min(ZOOM_MAKS, this.k * kali)), dx = px - this.w / 2, dy = py - this.h / 2;
    this.x += dx / this.k - dx / k; this.z += dy / this.k - dy / k; this.k = k; this.gambar();
  }
  keSaya() { this.x = this.d.pemain.x; this.z = this.d.pemain.z; this.k = Math.max(this.k, 3.4); this.gambar(); }
  /** Pasang penanda di titik layar; kalau yang ditunjuk penanda lama, hapus. */
  tunjuk(px = this.w / 2, py = this.h / 2, dekat = 14) {
    const q = this.d.penanda;
    if (q && Math.hypot(this.px(q) - px, this.py(q) - py) < dekat) return this.pasang(null);
    const jepit = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
    this.pasang({ x: jepit(this.x + (px - this.w / 2) / this.k, TERRAIN.minX, TERRAIN.maxX), z: jepit(this.z + (py - this.h / 2) / this.k, TERRAIN.minZ, TERRAIN.maxZ) });
  }

  private get zoomMin() { return Math.min(this.w / W, this.h / H, ZOOM_MAKS); }
  private px(p: P2) { return this.w / 2 + (p.x - this.x) * this.k; }
  private py(p: P2) { return this.h / 2 + (p.z - this.z) * this.k; }
  private gambar() {
    const { w, h, d } = this, g = this.kanvas.getContext('2d')!; if (!w || !h) return;
    this.k = Math.max(this.k, this.zoomMin);
    // jangan geser melewati tepi dunia
    const pusat = (v: number, a: number, b: number, s: number) => (b - a <= s * 2 ? (a + b) / 2 : Math.max(a + s, Math.min(b - s, v)));
    this.x = pusat(this.x, TERRAIN.minX, TERRAIN.maxX, w / 2 / this.k); this.z = pusat(this.z, TERRAIN.minZ, TERRAIN.maxZ, h / 2 / this.k);
    const r = this.kanvas.width / w; g.setTransform(r, 0, 0, r, 0, 0);
    g.fillStyle = '#20304e'; g.fillRect(0, 0, w, h);
    g.imageSmoothingQuality = 'high'; g.drawImage(d.dasar, this.px({ x: TERRAIN.minX, z: 0 }), this.py({ x: 0, z: TERRAIN.minZ }), W * this.k, H * this.k);
    g.save(); g.translate(this.px({ x: 0, z: 0 }), this.py({ x: 0, z: 0 })); g.scale(this.k, this.k); bangunanTerbuka(g, d.tamat); g.restore();

    const teks = setelan.teks, isi: number[][] = []; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const muat = (x: number, y: number, l: number, t: number) => { const b = [x - l / 2, y - t / 2, x + l / 2, y + t / 2]; if (isi.some((q) => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1])) return false; isi.push(b); return true; };
    const tulis = (t: string, x: number, y: number, warna: string, tepi: string) => { g.lineWidth = 4; g.strokeStyle = tepi; g.strokeText(t, x, y); g.fillStyle = warna; g.fillText(t, x, y); };
    const rM = Math.min(46, Math.max(30, h * 0.08)) * Math.sqrt(teks), xM = w - rM - 12, yM = rM + 12; isi.push([xM - rM, yM - rM, xM + rM, yM + rM]); // nama tempat tidak ditulis di bawah mata angin
    const u = 15 * teks; g.font = `800 ${u}px "Baloo 2"`;
    for (const p of [d.pemain, d.tujuan, d.penanda, d.sepeda]) if (p) isi.push([this.px(p) - 9, this.py(p) - 9, this.px(p) + 9, this.py(p) + 9]);
    const nama: [string, P2][] = TEMPAT_PETA.filter(([, p, misi]) => !misi || misi in d.tamat || (d.tujuan && Math.hypot(p.x - d.tujuan.x, p.z - d.tujuan.z) < DEKAT_TUJUAN)).map(([t, p]) => [t, p]);
    for (const [, p] of nama) isi.push([this.px(p) - 5, this.py(p) - 5, this.px(p) + 5, this.py(p) + 5]);
    for (const [t, p] of nama) {
      const x = this.px(p), y = this.py(p), l = g.measureText(t).width + 8;
      g.beginPath(); g.arc(x, y, 4, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 2; g.strokeStyle = TINTA; g.stroke();
      const di = [y - u * 0.95, y + u * 1.05].find((v) => muat(x, v, l, u)); if (di !== undefined) tulis(t, x, di, TINTA, '#fff6df');
    }
    const kecil = 12 * teks; g.font = `700 ${kecil}px "Baloo 2"`;
    for (const [t, p] of d.rumah ?? []) { const x = this.px(p), y = this.py(p), l = g.measureText(t).width + 6, di = [y - kecil * 0.95, y + kecil * 1.05].find((v) => muat(x, v, l, kecil)); if (di !== undefined) tulis(t, x, di, '#6b3f26', '#fff6df'); }
    g.font = `600 ${14 * teks}px "Baloo 2"`;
    for (const [t, p, a] of ALUR) {
      const x = this.px(p), y = this.py(p), l = g.measureText(t).width; if (!muat(x, y, Math.abs(Math.cos(a)) * l + 16, Math.abs(Math.sin(a)) * l + 16)) continue;
      g.save(); g.translate(x, y); g.rotate(a); tulis(t, 0, 0, '#fff', '#3b4350'); g.restore();
    }
    if (d.sepeda) tandaSepeda(g, this.px(d.sepeda), this.py(d.sepeda), 1.35);
    if (d.tujuan) tanda(g, this.px(d.tujuan), this.py(d.tujuan), 'tujuan', 1.25);
    if (d.penanda) tanda(g, this.px(d.penanda), this.py(d.penanda), 'penanda', 1.25);
    panah(g, this.px(d.pemain), this.py(d.pemain), d.pemain.yaw, 1.3);
    kompas(g, xM, yM, rM);
    if (this.bidik) {
      const x = w / 2, y = h / 2; g.beginPath(); g.moveTo(x - 12, y); g.lineTo(x + 12, y); g.moveTo(x, y - 12); g.lineTo(x, y + 12);
      g.lineWidth = 5; g.strokeStyle = '#fff'; g.stroke(); g.lineWidth = 2; g.strokeStyle = TINTA; g.stroke();
    }
  }
}
