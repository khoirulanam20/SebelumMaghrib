import { setelan, type Aksi } from './setelan';

/** Tombol tambahan yang selalu berlaku, di luar tombol pilihan pemain. */
const TETAP: Partial<Record<Aksi, string>> = { maju: 'ArrowUp', mundur: 'ArrowDown', kiri: 'ArrowLeft', kanan: 'ArrowRight', jeda: 'Escape' };
const kode = (e: KeyboardEvent) => (e.code === 'ShiftRight' ? 'ShiftLeft' : e.code);

export class Input {
  private down = new Set<string>(); private pressed = new Set<string>(); private sengaja = false; private nyala = false;
  yaw = 0; pitch = 0.28; dist = 5.2;
  /** Mouse terlepas bukan karena permintaan game, misalnya pemain menekan Esc. */
  saatLepas?: () => void;

  constructor(private canvas: HTMLCanvasElement) {
    addEventListener('keydown', (e) => {
      if (!this.nyala) return; // menu terbuka: tombol milik menu
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault();
      if (!e.repeat) this.pressed.add(kode(e));
      this.down.add(kode(e));
    });
    addEventListener('keyup', (e) => this.down.delete(kode(e)));
    addEventListener('blur', () => this.down.clear());
    let drag = false;
    canvas.addEventListener('pointerdown', () => { drag = true; this.kunci(); });
    addEventListener('pointerup', () => (drag = false));
    document.addEventListener('pointerlockchange', () => {
      if (document.pointerLockElement) return;
      const s = this.sengaja; this.sengaja = false;
      if (!s) this.saatLepas?.();
    });
    addEventListener('mousemove', (e) => {
      if (!this.nyala || (document.pointerLockElement !== canvas && !drag)) return;
      const k = setelan.sensitivitas, batas = (v: number) => Math.max(-80, Math.min(80, v)) * k;
      this.yaw -= batas(e.movementX) * 0.0028;
      this.pitch = Math.max(-0.25, Math.min(1.25, this.pitch + batas(e.movementY) * 0.0022 * (setelan.balikY ? -1 : 1)));
    });
    canvas.addEventListener('wheel', (e) => { e.preventDefault(); this.dist = Math.max(2.4, Math.min(11, this.dist + e.deltaY * 0.005)); }, { passive: false });
  }
  /** Mati selama menu terbuka. */
  set aktif(v: boolean) { this.nyala = v; this.down.clear(); this.pressed.clear(); }
  get terkunci() { return document.pointerLockElement === this.canvas; }
  kunci() {
    // sebagian browser menolak pointer lock; geser-mouse tetap jalan sebagai cadangan
    try { (this.canvas.requestPointerLock() as unknown as Promise<void> | undefined)?.catch?.(() => {}); } catch { /* cadangan: drag */ }
  }
  lepas() { if (document.pointerLockElement) { this.sengaja = true; document.exitPointerLock(); } }

  held(a: Aksi) { return this.down.has(setelan.tombol[a]) || (a in TETAP && this.down.has(TETAP[a]!)); }
  hit(a: Aksi) { return this.pressed.has(setelan.tombol[a]) || (a in TETAP && this.pressed.has(TETAP[a]!)); }
  hitKode(...c: string[]) { return c.some((k) => this.pressed.has(k)); }
  axis() {
    const x = +this.held('kanan') - +this.held('kiri'), y = +this.held('maju') - +this.held('mundur');
    const l = Math.hypot(x, y) || 1;
    return { x: x / l, y: y / l };
  }
  endFrame() { this.pressed.clear(); }
}
