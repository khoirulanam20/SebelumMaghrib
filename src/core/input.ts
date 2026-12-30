export class Input {
  private down = new Set<string>(); private pressed = new Set<string>();
  yaw = 0; pitch = 0.28; dist = 5.2;
  constructor(canvas: HTMLCanvasElement) {
    addEventListener('keydown', (e) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.down.add(e.code);
    });
    addEventListener('keyup', (e) => this.down.delete(e.code));
    addEventListener('blur', () => this.down.clear());
    let drag = false;
    canvas.addEventListener('pointerdown', () => {
      drag = true;
      // sebagian browser menolak pointer lock; geser-mouse tetap jalan sebagai cadangan
      try { (canvas.requestPointerLock() as unknown as Promise<void> | undefined)?.catch?.(() => {}); } catch { /* cadangan: drag */ }
    });
    addEventListener('pointerup', () => (drag = false));
    addEventListener('mousemove', (e) => {
      if (document.pointerLockElement !== canvas && !drag) return;
      this.yaw -= Math.max(-80, Math.min(80, e.movementX)) * 0.0028;
      this.pitch = Math.max(-0.25, Math.min(1.25, this.pitch + Math.max(-80, Math.min(80, e.movementY)) * 0.0022));
    });
    canvas.addEventListener('wheel', (e) => { e.preventDefault(); this.dist = Math.max(2.4, Math.min(11, this.dist + e.deltaY * 0.005)); }, { passive: false });
  }
  held(...c: string[]) { return c.some((k) => this.down.has(k)); }
  hit(...c: string[]) { return c.some((k) => this.pressed.has(k)); }
  axis() {
    const x = +this.held('KeyD', 'ArrowRight') - +this.held('KeyA', 'ArrowLeft'), y = +this.held('KeyW', 'ArrowUp') - +this.held('KeyS', 'ArrowDown');
    const l = Math.hypot(x, y) || 1;
    return { x: x / l, y: y / l };
  }
  endFrame() { this.pressed.clear(); }
}
