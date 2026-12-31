import { aturSentuh, layar, setelan, type Aksi } from './setelan';

/** Tombol tambahan yang selalu berlaku, di luar tombol pilihan pemain. */
const TETAP: Partial<Record<Aksi, string>> = { maju: 'ArrowUp', mundur: 'ArrowDown', kiri: 'ArrowLeft', kanan: 'ArrowRight', jeda: 'Escape' };
/** Safari dan Chrome membuat gerakan mouse tiruan sesudah sentuhan. Dalam selang ini (ms) mouse tidak dipercaya. */
const TIRUAN = 800;
/** Di layar sentuh: kamera kembali ke belakang Farel setelah jalan selama ini tanpa memutar kamera (detik), dengan laju paling tinggi sekian radian per detik. */
const TENANG = 1.5, LAJU_IKUT = 0.6;
const kode = (e: KeyboardEvent) => (e.code === 'ShiftRight' ? 'ShiftLeft' : e.code);

export class Input {
  private down = new Set<string>(); private pressed = new Set<string>(); private sengaja = false; private nyala = false;
  /** Aksi yang sedang ditekan jari, dan yang baru ditekan di frame ini. */
  private jari = new Set<Aksi>(); private ketukan = new Set<Aksi>(); private tenang = 0;
  /** Joystick di layar: arah dikali seberapa jauh didorong (0..1). Diisi ui/sentuh.ts. */
  tongkat = { x: 0, y: 0, lari: false };
  /** Ada jari yang sedang memutar kamera. */
  memutar = false;
  /** Roda Mainan sedang menunggu arah: gerakan mouse dan jempol di tombolnya menunjuk bagian roda, dan kameranya diam. */
  private _memilih = false; arahRoda = { x: 0, y: 0 };
  get memilih() { return this._memilih; }
  set memilih(v: boolean) { if (v && !this._memilih) this.arahRoda = { x: 0, y: 0 }; this._memilih = v; }
  /** Tombol kiri mouse, hanya selama mouse-nya terkunci di permainan. */
  klik = { tahan: false, baru: false };
  yaw = 0; pitch = 0.28; dist = 5.2;
  /** Mouse terlepas bukan karena permintaan game, misalnya pemain menekan Esc. */
  saatLepas?: () => void;

  constructor(private canvas: HTMLCanvasElement) {
    let sentuhan = -TIRUAN;
    // layar yang hanya bisa disentuh langsung memakai tata letak sentuh, supaya menu pertamanya sudah pas
    aturSentuh(matchMedia('(hover: none) and (pointer: coarse)').matches);
    for (const n of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'] as const) addEventListener(n, (e) => {
      if (e.pointerType !== 'mouse') { sentuhan = performance.now(); if (n === 'pointerdown') aturSentuh(true); }
      else if (performance.now() - sentuhan > TIRUAN && (n === 'pointerdown' || e.movementX || e.movementY)) aturSentuh(false);
    }, true);
    addEventListener('keydown', (e) => { if (e.code) aturSentuh(false); }, true);
    addEventListener('keydown', (e) => {
      if (!this.nyala) return; // menu terbuka: tombol milik menu
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault();
      if (!e.repeat) this.pressed.add(kode(e));
      this.down.add(kode(e));
    });
    addEventListener('keyup', (e) => this.down.delete(kode(e)));
    addEventListener('blur', () => { this.down.clear(); this.lepasJari(); });
    let drag = false;
    canvas.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') return; drag = true; if (e.button === 0 && this.terkunci && this.nyala) this.klik = { tahan: true, baru: true }; this.kunci(); });
    addEventListener('pointerup', () => { drag = false; this.klik.tahan = false; });
    document.addEventListener('pointerlockchange', () => {
      if (document.pointerLockElement) return;
      const s = this.sengaja; this.sengaja = false;
      if (!s) this.saatLepas?.();
    });
    addEventListener('mousemove', (e) => {
      if (layar.sentuh || (document.pointerLockElement !== canvas && !drag && !this._memilih)) return;
      if (this._memilih) { const q = this.arahRoda, x = q.x + e.movementX, y = q.y + e.movementY, k = Math.min(1, 80 / (Math.hypot(x, y) || 1)); this.arahRoda = { x: x * k, y: y * k }; return; }
      this.putar(e.movementX, e.movementY);
    });
    canvas.addEventListener('wheel', (e) => { e.preventDefault(); this.dist = Math.max(2.4, Math.min(11, this.dist + e.deltaY * 0.005)); }, { passive: false });
  }
  /** Mati selama menu terbuka. */
  set aktif(v: boolean) { this.nyala = v; this.down.clear(); this.pressed.clear(); this.klik = { tahan: false, baru: false }; this.lepasJari(); this._memilih = false; }
  /** Putar kamera sejauh geseran (piksel). `kali` = kepekaan dibanding mouse. */
  putar(dx: number, dy: number, kali = 1) {
    if (!this.nyala) return;
    const k = setelan.sensitivitas * kali, batas = (v: number) => Math.max(-80, Math.min(80, v)) * k;
    this.yaw -= batas(dx) * 0.0028;
    this.pitch = Math.max(-0.25, Math.min(1.25, this.pitch + batas(dy) * 0.0022 * (setelan.balikY ? -1 : 1)));
  }
  /** Jari menekan atau melepas sebuah aksi. */
  tekan(a: Aksi, ya: boolean) { if (!ya) this.jari.delete(a); else if (this.nyala) { this.jari.add(a); this.ketukan.add(a); } }
  lepasJari() { this.jari.clear(); this.ketukan.clear(); this.tongkat = { x: 0, y: 0, lari: false }; this.memutar = false; this.tenang = 0; }
  /** Layar sentuh: kamera pelan-pelan kembali ke `yaw`, yaitu di belakang Farel. Tidak berlaku saat ia berjalan ke arah kamera, supaya kameranya tidak berputar terus. */
  ikuti(dt: number, yaw: number) {
    const { x, y } = this.tongkat, l = Math.hypot(x, y); if (!layar.sentuh || this.memutar || !l) { this.tenang = 0; return; }
    if ((this.tenang += dt) < TENANG) return;
    const beda = Math.atan2(Math.sin(yaw - this.yaw), Math.cos(yaw - this.yaw)), maju = Math.max(0, Math.min(1, 0.5 + (y / l) * 0.9)), mulai = Math.min(1, (this.tenang - TENANG) / 0.8);
    this.yaw += Math.max(-LAJU_IKUT, Math.min(LAJU_IKUT, beda * 0.9)) * maju * mulai * dt;
  }
  get terkunci() { return document.pointerLockElement === this.canvas; }
  kunci() {
    if (layar.sentuh) return;
    // sebagian browser menolak pointer lock; geser-mouse tetap jalan sebagai cadangan
    try { (this.canvas.requestPointerLock() as unknown as Promise<void> | undefined)?.catch?.(() => {}); } catch { /* cadangan: drag */ }
  }
  lepas() { if (document.pointerLockElement) { this.sengaja = true; document.exitPointerLock(); } }

  private tombol(a: Aksi) { return this.down.has(setelan.tombol[a]) || (a in TETAP && this.down.has(TETAP[a]!)); }
  held(a: Aksi) {
    const { x, y, lari } = this.tongkat; if (this.tombol(a) || this.jari.has(a)) return true;
    return a === 'lari' ? lari : a === 'maju' ? y > 0.2 : a === 'mundur' ? y < -0.2 : a === 'kanan' ? x > 0.2 : a === 'kiri' ? x < -0.2 : false;
  }
  hit(a: Aksi) { return this.pressed.has(setelan.tombol[a]) || (a in TETAP && this.pressed.has(TETAP[a]!)) || this.ketukan.has(a); }
  hitKode(...c: string[]) { return c.some((k) => this.pressed.has(k)); }
  /** Arah gerak. Dari tombol panjangnya selalu penuh; dari joystick mengikuti seberapa jauh didorong. */
  axis() {
    const x = +this.tombol('kanan') - +this.tombol('kiri'), y = +this.tombol('maju') - +this.tombol('mundur');
    if (!x && !y) return { x: this.tongkat.x, y: this.tongkat.y };
    const l = Math.hypot(x, y);
    return { x: x / l, y: y / l };
  }
  endFrame() { this.pressed.clear(); this.ketukan.clear(); this.klik.baru = false; }
}
