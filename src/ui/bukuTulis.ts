import './bukuTulis.css';
import { sfx } from '../core/audio';
import { setelan, ubah } from '../core/setelan';
import { MISI, TOKOH, berjalan, catatan, ringkas, tawaran, tugasKini } from '../game/misi';
import { terdengar } from '../game/sampingan';
import { LACAK, tugasBantuan } from '../game/bantuanAturan';
import type { GameState } from '../game/state';
import { coretan } from './coretan';
import { el, tombol } from './elemen';

// Halaman Buku Tulis: kiri coretan pulpen, kanan tulisan tangan Farel. Gerakan mengeluarkan bukunya ada di game/bacaBuku.ts.
/** Isi halaman tambahan. `null` atau kosong = halamannya tidak ada. */
export type IsiHalaman = (s: GameState) => HTMLElement[] | null;
interface Tambahan { judul: string; isi: IsiHalaman; gambar: string; urutan: number }
const TAMBAHAN: Tambahan[] = [];
/** Daftarkan halaman di belakang tugas dan catatan, sekali saja saat permainan dibuat. `isi` dipanggil tiap buku dibuka. `urutan` kecil lebih depan: warga 1, koleksi 2, hasil terbaik 3. */
export function halamanTambahan(judul: string, isi: IsiHalaman, { gambar = 'pensil', urutan = 9 }: { /** Nama coretan di halaman kiri. */ gambar?: string; urutan?: number } = {}) {
  const lama = TAMBAHAN.findIndex((q) => q.judul === judul); if (lama >= 0) TAMBAHAN.splice(lama, 1);
  TAMBAHAN.push({ judul, isi, gambar, urutan }); TAMBAHAN.sort((a, b) => a.urutan - b.urutan);
}

/** Dua halaman yang berhadapan. `bab` = tulisan penandanya. */
interface Lembar { bab: string; judul: string; kiri: Node[]; kanan: Node[]; /** Lanjutan yang kedua halamannya berisi tulisan. */ penuh?: boolean }
/** Layar kecil hanya memuat satu halaman. Sama dengan di bukuTulis.css. */
const SATU = '(max-width: 900px), (max-height: 520px)';
/** Lama satu halaman dibalik (md), geseran jari yang membalik (piksel), dan jeda antara dua putaran roda mouse (md). */
const BALIK = 460, GESER = 45, RODA = 420;
const cocok = (q: string) => matchMedia(q).matches;

/** Belah satu catatan yang lebih tinggi dari halamannya: sebanyak yang muat di `g`, dan sisanya. */
function belah(n: HTMLElement, g: HTMLElement, muat: () => boolean): [HTMLElement, HTMLElement | null] {
  if (n.querySelector?.('button')) return [n, null];
  const a = n.cloneNode(false) as HTMLElement, b = n.cloneNode(false) as HTMLElement, anak = [...n.childNodes]; g.append(a);
  while (anak.length) {
    const q = anak[0]; a.append(q); if (muat()) { anak.shift(); continue; }
    q.remove(); if (q.nodeType !== Node.TEXT_NODE) { if (!a.childNodes.length || (q as HTMLElement).tagName === 'P') { const [x, y] = belah(q as HTMLElement, a, muat); if (x.textContent) a.append(x); anak.shift(); if (y) anak.unshift(y); } break; }
    const kata = q.textContent!.split(' '), t = document.createTextNode(''); a.append(t); let k = 0; while (k < kata.length) { t.data = kata.slice(0, k + 1).join(' '); if (!muat()) { t.data = kata.slice(0, k).join(' '); break; } k++; }
    anak.shift(); if (!k && !g.previousSibling && !t.data) { t.data = kata.join(' '); k = kata.length; } if (k < kata.length) anak.unshift(document.createTextNode(kata.slice(k).join(' '))); break;
  }
  a.remove(); b.append(...anak); return [a, b.childNodes.length ? b : null];
}

export class BukuTulis {
  readonly akar: HTMLElement; private kertas = el('div', 'kertas'); private penanda = el('div', 'penanda-buku'); private nomor = el('p', 'nomor'); private mundur: HTMLButtonElement; private maju: HTMLButtonElement;
  private lembar: Lembar[] = []; private luas = ''; private i = 0; private gerak: Animation | null = null; private tahanRoda = 0; private jari: { id: number; x: number; y: number } | null = null; private tergeser = false;

  constructor(private g: { readonly s: GameState; lacak(id: string): void }, private balik: () => void, bab?: string) {
    const panah = (t: string, nama: string, arah: number) => { const b = el('button', 'panah', t); b.type = 'button'; b.onclick = () => this.ke(this.i + arah); b.setAttribute('aria-label', nama); return b; };
    this.mundur = panah('‹', 'Halaman sebelumnya', -1); this.maju = panah('›', 'Halaman berikutnya', 1); this.nomor.setAttribute('role', 'status');
    this.penanda.setAttribute('role', 'group'); this.penanda.setAttribute('aria-label', 'Lembar buku');
    const polos = tombol('Huruf biasa', () => { ubah({ bukuPolos: !setelan.bukuPolos }); huruf(); }), huruf = () => { polos.setAttribute('aria-pressed', String(setelan.bukuPolos)); this.akar.classList.toggle('polos', setelan.bukuPolos); this.tata(true); };
    this.akar = el('section', 'buku-tulis', el('header', '', this.penanda, polos, tombol('Tutup', balik)), this.mundur, this.kertas, this.maju, this.nomor); this.susun(); this.i = Math.max(0, this.lembar.findIndex((l) => l.bab === bab)); this.gambar(); huruf();
    this.akar.setAttribute('role', 'dialog'); this.akar.setAttribute('aria-label', 'Buku Tulis');
    this.akar.addEventListener('wheel', (e) => this.roda(e), { passive: true });
    const k = this.kertas;
    k.addEventListener('pointerdown', (e) => { this.tergeser = false; if (e.pointerType !== 'mouse') this.jari = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
    k.addEventListener('pointermove', (e) => {
      const j = this.jari; if (!j || j.id !== e.pointerId) return; const dx = e.clientX - j.x, dy = e.clientY - j.y;
      if (Math.abs(dx) > GESER && Math.abs(dx) > Math.abs(dy) * 1.6) { this.jari = null; this.tergeser = true; this.ke(this.i - Math.sign(dx)); }
    });
    for (const n of ['pointerup', 'pointercancel'] as const) k.addEventListener(n, () => { this.jari = null; });
    k.addEventListener('click', (e) => { if (this.tergeser) { e.preventDefault(); e.stopPropagation(); this.tergeser = false; } }, true); // jari yang membalik halaman tidak sekaligus menekan tombol
    new ResizeObserver(() => this.tata()).observe(k);
  }
  /** Yang pertama mendapat fokus: penanda halaman yang terbuka. */
  get fokus() { return this.penanda.querySelector<HTMLElement>('[aria-pressed=true]')!; }

  // ---------- isi ----------
  private susun() {
    const { s } = this.g; this.lembar = [this.tugas(s), ...this.harian(s)];
    for (const { judul, isi, gambar } of TAMBAHAN) { const a = isi(s); if (a?.length) this.lembar.push({ bab: judul, judul, kiri: [el('h2', 'tangan', judul), coretan(gambar)], kanan: a }); }
    if (this.luas) this.lembar = this.lembar.flatMap((l) => this.bagi(l));
  }
  /** Hitung ulang pembagian halamannya kalau ukuran kertas atau hurufnya berubah. */
  private tata(paksa = false) {
    const { clientWidth: w, clientHeight: h } = this.kertas, luas = `${w}x${h}`; if (!w || !h || (luas === this.luas && !paksa)) return; this.luas = luas;
    const { bab, judul } = this.lembar[this.i] ?? {}; this.gerak?.finish(); this.susun(); this.i = Math.max(0, this.lembar.findIndex((l) => l.bab === bab && l.judul === judul)); this.gambar();
  }
  /** Tulisan yang tidak muat pindah ke halaman berikutnya. Tidak ada halaman yang digulung. */
  private bagi(l: Lembar): Lembar[] {
    const sempit = cocok(SATU), hasil: Lembar[] = []; let sisa = [...l.kanan], ukur!: HTMLElement;
    const isi = (kiri: Node[]) => { const { akar, gulung } = this.rakit({ ...l, kiri, kanan: [] }); akar.classList.add('ukur'); this.kertas.append(akar); ukur = akar; return gulung; };
    /** Isi satu halaman sebanyak yang muat. */
    const penuhi = (g: HTMLElement) => {
      const muat = () => g.scrollHeight <= g.clientHeight + 2, ada: Node[] = [];
      while (sisa.length) {
        const n = sisa[0]; g.append(n); if (muat()) { ada.push(n); sisa.shift(); continue; }
        n.parentNode!.removeChild(n); if (ada.length) break;
        const [a, b] = belah(n as HTMLElement, g, muat); ada.push(a); sisa.shift(); if (b) sisa.unshift(b); break;
      }
      return ada;
    };
    do {
      const pertama = !hasil.length, kiri = pertama || sempit ? l.kiri.map((n) => n.cloneNode(true)) : []; const kiriIsi = pertama || sempit ? kiri : (() => { const a = penuhi(isi([])); ukur.remove(); return a; })();
      const kanan = penuhi(isi(kiri)); ukur!.remove(); hasil.push({ ...l, kiri: kiriIsi, kanan, penuh: !pertama && !sempit });
    } while (sisa.length && hasil.length < 60);
    return hasil;
  }
  private rakit({ kiri, kanan, penuh }: Lembar) { const gulung = el('div', 'gulung', ...kanan); return { gulung, akar: el('div', 'lembar', penuh ? el('div', 'hal kiri tulisan', el('div', 'gulung', ...kiri)) : el('div', 'hal kiri', ...kiri), el('div', 'hal kanan', gulung)) }; }
  private tugas(s: GameState): Lembar {
    const semua = berjalan(s), dilacak = semua[0], kanan: Node[] = [];
    for (const id of semua) {
      const m = MISI[id], ini = id === dilacak && !(s.lacak === LACAK && s.bantuan.kini), b = tombol(ini ? 'Dilacak' : 'Lacak', () => { this.g.lacak(id); this.susun(); this.gambar(); this.kertas.querySelector<HTMLElement>('.tugas button')?.focus(); }); b.setAttribute('aria-pressed', String(ini)); b.setAttribute('aria-label', `Lacak ${m.judul}`);
      kanan.push(el('div', 'tugas', el('div', '', el('h3', '', m.judul), el('small', '', m.bab ? 'Cerita utama' : 'Sampingan'), el('p', 'tangan', tugasKini(s, id).tugas)), b));
    }
    const bantu = tugasBantuan(s); if (bantu) { // pekerjaan dari warga yang sudah disetujui
      const ya = s.lacak === LACAK || !dilacak, b = tombol(ya ? 'Dilacak' : 'Lacak', () => { this.g.lacak(LACAK); this.susun(); this.gambar(); this.kertas.querySelector<HTMLElement>('.tugas button')?.focus(); }); b.setAttribute('aria-pressed', String(ya)); b.setAttribute('aria-label', `Lacak ${bantu.judul}`);
      kanan.push(el('div', 'tugas', el('div', '', el('h3', '', bantu.judul), el('small', '', 'Bantu warga'), el('p', 'tangan', bantu.tugas)), b));
    }
    if (!semua.length && !bantu) kanan.push(el('p', 'tangan', `${ringkas(s).tugas} Kalau sudah puas, pulang dan tidur di rumah.`));
    for (const k of terdengar(s)) kanan.push(el('p', 'bisik', k)); // side quest yang pernah dilihat, belum dibantu
    const minta = TOKOH.filter((t) => tawaran(s, t)); if (minta.length) kanan.push(el('p', 'bisik', `${minta.join(' dan ')} sepertinya butuh bantuan. Coba disapa.`));
    return { bab: 'Tugas', judul: 'Tugas sekarang', kiri: [el('h2', 'tangan', `Hari ${s.day}`), coretan(dilacak ? MISI[dilacak].gambar : 'rumah')], kanan };
  }
  /** Satu lembar tiap hari, yang terbaru paling depan: misi yang tamat hari itu, lalu kalimat malamnya. */
  private harian(s: GameState): Lembar[] {
    const hari = [...new Set([...Object.values(s.tamat), ...Object.keys(s.buku).map(Number)])].sort((a, b) => b - a);
    if (!hari.length) return [{ bab: 'Catatan', judul: 'Catatan', kiri: [el('h2', 'tangan', 'Catatan'), coretan('pensil')], kanan: [el('p', 'tangan', 'Masih kosong. Nanti kuisi kalau ada yang seru.')] }];
    return hari.map((h) => {
      const misi = Object.keys(s.tamat).filter((id) => s.tamat[id] === h), malam = s.buku[h];
      return { bab: 'Catatan', judul: `Catatan hari ${h}`, kiri: [el('h2', 'tangan', `Hari ${h}`), ...(misi.length ? misi.map((id) => coretan(MISI[id].gambar)) : [coretan('malam')])],
        kanan: [...misi.map((id) => el('article', '', el('h3', '', MISI[id].judul), el('p', 'tangan', catatan(s, id)))), ...(malam ? [el('article', '', el('small', '', `Malam hari ${h}`), el('p', 'tangan', malam))] : [])] };
    });
  }

  // ---------- membalik ----------
  private ke(n: number) {
    if (n === this.i || !this.lembar[n]) return; const maju = n > this.i, lama = this.halaman; this.gerak?.finish();
    this.i = n; sfx.kertas(); const f = document.activeElement; this.gambar(); if (lama && !cocok('(prefers-reduced-motion: reduce)')) this.lipat(lama, maju);
    if (f === this.mundur && this.mundur.disabled) this.maju.focus(); else if (f === this.maju && this.maju.disabled) this.mundur.focus();
  }
  private get halaman() { return this.kertas.querySelector<HTMLElement>(':scope > .lembar'); }
  private gambar() {
    const { bab, judul } = this.lembar[this.i], babs = [...new Set(this.lembar.map((l) => l.bab))];
    this.kertas.replaceChildren(this.rakit(this.lembar[this.i]).akar);
    if (this.penanda.children.length !== babs.length) this.penanda.replaceChildren(...babs.map((b) => { const t = el('button', '', b); t.type = 'button'; t.onclick = () => this.ke(this.lembar.findIndex((l) => l.bab === b)); return t; }));
    babs.forEach((b, k) => this.penanda.children[k].setAttribute('aria-pressed', String(b === bab))); const p = this.penanda, t = this.fokus as HTMLElement | null; if (t) p.scrollLeft = Math.max(Math.min(p.scrollLeft, t.offsetLeft), t.offsetLeft + t.offsetWidth - p.clientWidth);
    this.mundur.disabled = this.i === 0; this.maju.disabled = this.i === this.lembar.length - 1; this.nomor.textContent = `${judul}, halaman ${this.i + 1} dari ${this.lembar.length}`;
  }
  /** Gerakan kertas di atas halaman yang sudah berganti. Yang bergerak hanya salinannya, jadi boleh diputus kapan saja. */
  private lipat(lama: HTMLElement, maju: boolean) {
    const baru = this.halaman!, salin = (h: HTMLElement, kelas: string) => { const c = h.cloneNode(true) as HTMLElement; c.className += ` ${kelas}`; return c; }, hal = (h: HTMLElement, sisi: 'kiri' | 'kanan') => h.querySelector<HTMLElement>(`:scope > .${sisi}`)!;
    let daun: HTMLElement, alas: HTMLElement[] = [], dari: string, ke: string;
    if (cocok(SATU)) { daun = el('div', 'daun satu', salin(maju ? lama : baru, 'muka')); [dari, ke] = maju ? ['rotateY(0deg)', 'rotateY(-105deg)'] : ['rotateY(-105deg)', 'rotateY(0deg)']; }
    else {
      // halaman di seberang masih yang lama sampai daunnya mendarat menutupinya
      const sini = maju ? 'kanan' : 'kiri', sana = maju ? 'kiri' : 'kanan'; alas = [salin(hal(lama, sana), 'alas-lama')];
      daun = el('div', `daun ${sini}`, salin(hal(lama, sini), 'muka'), salin(hal(baru, sana), 'muka belakang')); [dari, ke] = ['rotateY(0deg)', `rotateY(${maju ? -180 : 180}deg)`];
    }
    for (const q of [daun, ...alas]) { q.inert = true; q.setAttribute('aria-hidden', 'true'); } this.kertas.append(...alas, daun);
    const a = (this.gerak = daun.animate([{ transform: dari }, { transform: ke }], { duration: BALIK, easing: 'cubic-bezier(.45,.05,.4,1)' }));
    for (const m of daun.children) m.animate([{ filter: 'none' }, { filter: 'brightness(.85)' }, { filter: 'none' }], BALIK); // di daunnya sendiri akan meratakan 3D-nya
    a.onfinish = () => { daun.remove(); for (const q of alas) q.remove(); if (this.gerak === a) this.gerak = null; };
  }

  // ---------- masukan ----------
  private roda(e: WheelEvent) {
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY, t = performance.now(), arah = Math.sign(d); if (Math.abs(d) < 4) return;
    if (t < this.tahanRoda) { this.tahanRoda = Math.max(this.tahanRoda, t + 90); return; } // sisa luncuran trackpad bukan putaran baru
    this.tahanRoda = t + RODA; this.ke(this.i + arah);
  }
  /** Tombol keyboard selama buku terbuka. Mengembalikan true kalau dipakai. */
  tekan(e: KeyboardEvent) {
    const t = setelan.tombol, k = e.code; if (e.ctrlKey || e.metaKey || e.altKey) return false;
    if (k === t.buku) { if (!e.repeat) this.balik(); return true; }
    const arah = +(k === t.kanan || k === 'ArrowRight') - +(k === t.kiri || k === 'ArrowLeft'); if (arah) { if (!e.repeat) this.ke(this.i + arah); return true; }
    return false; // panah atas dan bawah memindahkan fokus seperti di menu lain
  }
}
