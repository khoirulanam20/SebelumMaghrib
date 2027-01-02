// Gambar terakhir ditahan di atas layar lalu memudar, supaya pergantian cahaya saat dunianya ditukar tidak terlihat sebagai kedipan.
export class Larut {
  private c = document.createElement('canvas'); private k = 0; private lama = 0.3; private minta: (() => void) | null = null;
  constructor() { this.c.id = 'larut'; this.c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;display:none'; document.getElementById('hud')!.before(this.c); }
  /** Salin gambar berikutnya; `siap` dipanggil sesudah tersalin. */
  tahan(siap: () => void) { this.minta = siap; }
  /** Dipanggil main.ts tepat sesudah layarnya digambar. */
  tergambar(dari: HTMLCanvasElement) {
    const f = this.minta; if (!f) return; this.minta = null; const { c } = this, s = Math.min(1, 1600 / dari.width); c.width = Math.round(dari.width * s); c.height = Math.round(dari.height * s); c.getContext('2d')!.drawImage(dari, 0, 0, c.width, c.height);
    c.style.display = 'block'; c.style.opacity = '1'; this.k = 0; f();
  }
  /** Mulai memudar. */
  lepas(lama: number) { if (this.c.style.display === 'none') return; this.lama = lama; this.k = 1; }
  update(dt: number) {
    if (this.k <= 0) return; this.k -= dt / this.lama; if (this.k > 0) { const u = this.k; this.c.style.opacity = String(u * u * (3 - 2 * u)); return; }
    this.c.style.display = 'none'; this.c.width = this.c.height = 1;
  }
}
