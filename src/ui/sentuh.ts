import type { Input } from '../core/input';
import { layar, type Aksi } from '../core/setelan';
import { el } from './elemen';
import type { Hud } from './hud';
import type { Pegang } from '../game/roda';
import { gambarPegang } from './roda';

// Kontrol di layar sentuh. Semuanya masuk ke Input sebagai aksi yang sama dengan keyboard, jadi misi dan kegiatan tidak tahu bedanya.
/** Jarak joystick dari tengah sampai tepi (piksel), dan bagian tengah yang diabaikan (0..1). */
const JARI_JARI = 56, MATI = 0.16;
/** Mulai lari, dan berhenti lari. Dibedakan supaya tidak berganti-ganti di batasnya. */
const LARI = 0.94, JALAN = 0.8;
/** Bagian kiri layar untuk joystick; sisanya untuk kamera. */
const KIRI = 0.45;
/** Kepekaan geser jari dibanding mouse. */
const PEKA = 2.1;
/** Ketukan lebih pendek dari KETUK (detik) berarti lanjut. Ditahan selama TAHAN berarti lewati semuanya. */
const KETUK = 0.35, TAHAN = 0.8;
/** Ketukan sesaat setelah layarnya berganti (detik) tidak dihitung: jarinya masih untuk urusan sebelumnya. */
const JEDA = 0.25;

type Keadaan = 'mati' | 'main' | 'dialog' | 'hitung' | 'adegan';
interface Jari { peran: 'jalan' | 'kamera' | 'ketuk' | 'tombol'; x: number; y: number; /** Tengah joystick. */ x0: number; y0: number; lama: number; aksi?: Aksi; tombol?: HTMLElement }

export class Sentuh {
  private akar = el('div'); private alas = el('div', 'alas', el('i')); private putarHP = el('div', '', el('i'), el('p', '', 'Putar HP-mu ke samping'));
  private aksi: HTMLButtonElement; private lompat: HTMLButtonElement; private mainan: HTMLButtonElement; private henti: HTMLButtonElement;
  /** Tiap jari dicatat sendiri, jadi jalan, memutar kamera, dan menekan tombol bisa bersamaan. */
  private jari = new Map<number, Jari>(); private keadaan: Keadaan = 'mati'; private sejak = 0; private lari = false; private tegak = false;

  /** `saatTegak` dipanggil saat HP mulai atau selesai dipegang tegak. */
  constructor(private input: Input, private hud: Hud, private saatTegak: (ya: boolean) => void) {
    const tombol = (aksi: Aksi, kelas: string, nama: string, tulisan = '') => { const b = el('button', kelas, ...(tulisan ? [el('span', '', tulisan)] : [])); b.type = 'button'; b.tabIndex = -1; b.dataset.aksi = aksi; b.setAttribute('aria-label', nama); this.akar.append(b); return b; };
    this.akar.id = 'sentuh'; this.akar.dataset.keadaan = 'mati'; this.putarHP.id = 'putar-hp'; this.putarHP.hidden = true; this.alas.hidden = true; this.akar.append(this.alas);
    tombol('buku', 'buku-tugas', 'Buku Tulis'); tombol('peta', 'peta-kecil', 'Buka peta'); tombol('jeda', 'jeda', 'Jeda'); tombol('tas', 'tas-kecil', 'Buka tas');
    this.mainan = tombol('mainan', 'mainan-kecil', 'Roda Mainan'); this.bawa('kosong');
    this.lompat = tombol('lompat', 'lompat', 'Lompat', 'Lompat'); this.aksi = tombol('interaksi', 'aksi', '', ' ');
    this.henti = tombol('berhenti', 'berhenti', 'Berhenti main', 'Tahan: berhenti main'); this.henti.hidden = true;
    document.getElementById('hud')!.before(this.akar); document.body.append(this.putarHP); // di bawah HUD, supaya pilihan dialog tetap bisa diketuk

    const milikku = (e: Event) => e.target instanceof Node && (this.akar.contains(e.target) || (e.target as Element).id === 'game');
    addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' && milikku(e)) this.turun(e); });
    addEventListener('pointermove', (e) => { const j = this.jari.get(e.pointerId); if (j) this.geser(j, e); });
    addEventListener('pointerup', (e) => this.naik(e.pointerId, true)); addEventListener('pointercancel', (e) => this.naik(e.pointerId, false));
    addEventListener('blur', () => this.lepas()); addEventListener('visibilitychange', () => { if (document.hidden) this.lepas(); });

    // tanpa ini Safari membuat klik susulan yang bisa mengenai menu yang baru terbuka, memperbesar halaman, atau menggulirnya
    const tahan = { passive: false } as const;
    for (const n of ['touchstart', 'touchend'] as const) addEventListener(n, (e) => { if (milikku(e) && e.cancelable) e.preventDefault(); }, tahan);
    addEventListener('touchmove', (e) => { if (e.cancelable && (e.touches.length > 1 || !(e.target as Element).closest?.('#menu .gulung, #menu .rak, #menu .buku, #menu input, #tas .deret'))) e.preventDefault(); }, tahan);
    for (const n of ['gesturestart', 'gesturechange', 'dblclick', 'contextmenu']) document.addEventListener(n, (e) => { if (layar.sentuh) e.preventDefault(); }, tahan);
  }

  /** Tombol mainan bergambar benda yang sedang dipegang. */
  bawa(n: Pegang) { this.mainan.replaceChildren(gambarPegang(n)); this.mainan.classList.toggle('isi', n !== 'kosong'); }
  private turun(e: PointerEvent) {
    if (this.keadaan === 'mati') return; const { input } = this, x = e.clientX, y = e.clientY, b = (e.target as Element).closest<HTMLElement>('[data-aksi]');
    const j: Jari = { peran: 'ketuk', x, y, x0: x, y0: y, lama: 0 };
    if (b) { Object.assign(j, { peran: 'tombol', aksi: b.dataset.aksi, tombol: b }); b.classList.add('ditekan'); input.tekan(j.aksi!, true); }
    else if (this.keadaan === 'main') { j.peran = x < innerWidth * KIRI && !this.ada('jalan') ? 'jalan' : 'kamera'; if (j.peran === 'jalan') this.lari = false; }
    else if (this.sejak < JEDA) return;
    else if (this.keadaan !== 'dialog') { j.aksi = 'interaksi'; input.tekan('interaksi', true); } // adegan mengukur sendiri lama tekannya
    this.jari.set(e.pointerId, j);
  }
  private geser(j: Jari, e: PointerEvent) {
    if (j.peran === 'kamera' && this.keadaan === 'main') this.input.putar(e.clientX - j.x, e.clientY - j.y, PEKA);
    if (j.aksi === 'mainan') this.input.arahRoda = { x: e.clientX - j.x0, y: e.clientY - j.y0 };
    j.x = e.clientX; j.y = e.clientY; if (j.peran !== 'jalan') return;
    // jempol yang meleset jauh menarik joysticknya, supaya berbalik arah tetap cepat
    const dx = j.x - j.x0, dy = j.y - j.y0, d = Math.hypot(dx, dy), lebih = d - JARI_JARI * 1.3; if (lebih > 0) { j.x0 += (dx / d) * lebih; j.y0 += (dy / d) * lebih; }
  }
  private naik(id: number, sengaja: boolean) {
    const j = this.jari.get(id); if (!j) return; this.jari.delete(id); j.tombol?.classList.remove('ditekan');
    if (j.aksi && ![...this.jari.values()].some((q) => q.aksi === j.aksi)) this.input.tekan(j.aksi, false);
    if (sengaja && j.peran === 'ketuk' && !j.aksi && this.keadaan === 'dialog' && j.lama < KETUK) { this.input.tekan('interaksi', true); this.input.tekan('interaksi', false); }
  }
  private lepas() { for (const id of [...this.jari.keys()]) this.naik(id, false); this.input.lepasJari(); }
  private ada(peran: Jari['peran']) { for (const j of this.jari.values()) if (j.peran === peran) return j; return null; }

  /** Dipanggil di awal tiap frame. Mengembalikan true selama HP dipegang tegak: permainannya berhenti dulu. */
  update(dt: number, dijeda: boolean, bisaLompat: boolean, bel = false) {
    const { hud, input } = this, tegak = layar.sentuh && innerHeight > innerWidth;
    if (tegak !== this.tegak) { this.tegak = tegak; this.putarHP.hidden = !tegak; this.saatTegak(tegak); }
    const kini: Keadaan = !layar.sentuh || tegak || dijeda || !hud.started ? 'mati' : hud.adegan ? 'adegan' : hud.menghitung ? 'hitung' : hud.blocking ? 'dialog' : 'main';
    this.sejak += dt; if (kini !== this.keadaan) this.ganti(kini); if (kini === 'mati') return tegak;

    const j = kini === 'main' ? this.ada('jalan') : null; input.memutar = kini === 'main' && !!this.ada('kamera');
    this.alas.hidden = !j; if (j) this.dorong(j); else input.tongkat = { x: 0, y: 0, lari: false };
    this.aksi.hidden = kini !== 'main' || !hud.tawaran; if (hud.tawaran && this.aksi.textContent !== hud.tawaran) { this.aksi.firstElementChild!.textContent = hud.tawaran; this.aksi.setAttribute('aria-label', hud.tawaran); }
    this.henti.hidden = !hud.bisaBerhenti;
    this.lompat.hidden = kini !== 'main' || !(bisaLompat || bel); const tulisan = bel ? 'Bel' : 'Lompat'; if (this.lompat.textContent !== tulisan) { this.lompat.firstElementChild!.textContent = tulisan; this.lompat.setAttribute('aria-label', tulisan); } // di atas sepeda tombolnya jadi bel
    if (kini === 'dialog') {
      const q = this.ada('ketuk'); if (q) q.lama += dt; const isi = q && hud.berkalimat ? Math.max(0, q.lama - KETUK) / (TAHAN - KETUK) : 0; hud.lewati(Math.min(1, isi));
      if (isi >= 1) { hud.lewatiKalimat(); this.jari.forEach((v, id) => v === q && this.jari.delete(id)); hud.lewati(0); }
    }
    return false;
  }
  private ganti(k: Keadaan) {
    if (this.keadaan === 'dialog') this.hud.lewati(0);
    this.keadaan = k; this.sejak = 0; this.akar.dataset.keadaan = k; if (k === 'mati') return this.lepas();
    // jempol di joystick tetap berlaku sesudah dialog atau layar gelap, sama seperti tombol yang masih ditekan
    if (k === 'main') for (const [id, j] of this.jari) if (j.peran === 'ketuk') this.naik(id, false);
  }
  private dorong(j: Jari) {
    const dx = j.x - j.x0, dy = j.y - j.y0, d = Math.hypot(dx, dy), m = Math.min(1, d / JARI_JARI), s = this.alas.style, k = d ? Math.min(d, JARI_JARI) / d : 0;
    this.lari = m > (this.lari ? JALAN : LARI); this.alas.classList.toggle('lari', this.lari);
    s.transform = `translate(${j.x0}px, ${j.y0}px)`; (this.alas.firstElementChild as HTMLElement).style.transform = `translate(${dx * k}px, ${dy * k}px)`;
    const v = m < MATI ? 0 : this.lari ? 1 : Math.min(1, 0.4 + (0.6 * (m - MATI)) / (0.8 - MATI));
    this.input.tongkat = d ? { x: (dx / d) * v, y: (-dy / d) * v, lari: this.lari } : { x: 0, y: 0, lari: false };
  }
}
