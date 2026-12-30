import { BAGIAN, BAWAAN_AKU, opsi, type Aku, type Bagian, type Gender } from '../game/aku';
import { sfx } from '../core/audio';
import { el, tombol } from './elemen';
import type { Panggung } from './panggung';

const JUDUL: Record<Bagian, string> = { kulit: 'Kulit', rambut: 'Rambut', warnaRambut: 'Warna rambut', mata: 'Mata', alis: 'Alis', mulut: 'Mulut', baju: 'Baju', bawahan: 'Bawahan', alas: 'Alas kaki', aksesori: 'Aksesori', tas: 'Tas' };
/** Kelompok isian. Bagian kepala mendekatkan cermin ke wajah. */
const LEMBAR: [string, Bagian[]][] = [['Wajah', ['kulit', 'mata', 'alis', 'mulut']], ['Rambut', ['rambut', 'warnaRambut', 'aksesori']], ['Pakaian', ['baju', 'bawahan', 'alas', 'tas']]];
const acak = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)];

/** Isian layar cermin. `buat` dipanggil setelah bingkainya ada, karena kamera mengikuti ukuran bingkai itu. */
export class Cermin {
  readonly akar = el('section', 'cermin'); private a: Aku; private lain: Partial<Record<Gender, Aku>> = {}; private lembar = 0; private isi = el('div', 'gulung'); private arah = 1; private p: Panggung;
  constructor(awal: Aku, buat: (a: Aku, bingkai: HTMLElement) => Panggung, selesai: (a: Aku) => void, batal: [string, () => void]) {
    this.a = { ...awal };
    const kaca = el('div', 'kaca'), putar = el('div', 'putar');
    for (const [t, n, d] of [['↺', 'Putar ke kiri', -1], ['↻', 'Putar ke kanan', 1]] as const) {
      const b = tombol(t, () => this.p.geser(d * 0.35)); b.setAttribute('aria-label', n); putar.append(b);
      b.onpointerdown = () => (this.p.putar = d); b.onpointerup = b.onpointerleave = b.onpointercancel = () => (this.p.putar = 0);
    }
    let jari = -1, x = 0; // dihitung dari letaknya, karena movementX tidak selalu diisi untuk sentuhan
    kaca.onpointerdown = (e) => { if (e.target === kaca) { kaca.setPointerCapture(e.pointerId); jari = e.pointerId; x = e.clientX; } }; kaca.onpointermove = (e) => { if (e.pointerId === jari) { this.p.geser((e.clientX - x) * 0.011); x = e.clientX; } };
    kaca.onpointerup = kaca.onpointercancel = (e) => { if (e.pointerId === jari) jari = -1; };
    kaca.append(putar);
    const g = el('div', 'pilih'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', 'Anak laki-laki atau perempuan');
    const tanda = () => [...g.children].forEach((b, i) => b.setAttribute('aria-pressed', String((i ? 'perempuan' : 'laki') === this.a.gender)));
    for (const [k, t] of [['laki', 'Laki-laki'], ['perempuan', 'Perempuan']] as const) g.append(tombol(t, () => { this.ganti(k); tanda(); }));
    tanda();
    const tab = el('div', 'pilih tab'); tab.setAttribute('role', 'group'); tab.setAttribute('aria-label', 'Bagian yang diganti');
    LEMBAR.forEach(([t], i) => tab.append(tombol(t, () => { this.lembar = i; pilihTab(); this.gambar(); })));
    const pilihTab = () => [...tab.children].forEach((b, i) => b.setAttribute('aria-pressed', String(i === this.lembar))); pilihTab();
    const kembali = tombol(batal[0], batal[1]), jadi = tombol('Selesai', () => { selesai(this.a); }, 'pokok');
    const panel = el('div', 'buku', el('h2', '', 'Penampilan Farel'), el('div', 'atur', el('span', '', 'Anak'), g), tab, this.isi, el('div', 'kaki', tombol('Acak', () => this.acak()), kembali, jadi));
    this.akar.append(kaca, panel); this.akar.setAttribute('role', 'dialog'); this.akar.setAttribute('aria-label', 'Cermin');
    this.p = buat(this.a, kaca); this.gambar();
  }
  /** Panah kiri dan kanan mengganti pilihan di baris yang sedang dipilih. */
  tekan(e: KeyboardEvent) {
    const d = e.code === 'ArrowRight' ? 1 : e.code === 'ArrowLeft' ? -1 : 0, b = (document.activeElement as HTMLElement | null)?.closest<HTMLElement>('[data-bagian]');
    if (!d || !b) return false;
    this.langkah(b.dataset.bagian as Bagian, d); return true;
  }
  private langkah(b: Bagian, d: number) { this.arah = d; const k = opsi(b).map(([id]) => id); this.pilih(b, k[(k.indexOf(this.a[b]) + d + k.length) % k.length]); }
  private pilih(b: Bagian, id: string) { (this.a as Record<string, string>)[b] = id; sfx.blip(); this.p.pakai(this.a); this.p.gaya(); this.gambar(b); }
  /** Berpindah gender memakai bawaan gender itu; pilihan yang sudah dibuat tetap diingat. */
  private ganti(g: Gender) {
    if (g === this.a.gender) return;
    const dari = this.a, bawaan = BAWAAN_AKU[g]; this.lain[dari.gender] = { ...dari };
    this.a = { ...(this.lain[g] ?? { ...bawaan, kulit: dari.kulit, warnaRambut: dari.warnaRambut }) };
    this.p.pakai(this.a); this.p.gaya(); this.gambar();
  }
  private acak() { for (const b of BAGIAN) (this.a as Record<string, string>)[b] = acak(opsi(b))[0]; this.p.pakai(this.a); this.p.gaya(); this.gambar(); }
  private gambar(fokus?: Bagian) {
    const bagian = LEMBAR[this.lembar][1]; this.p.dekat(this.lembar < 2 ? 1 : 0);
    this.isi.replaceChildren(...bagian.map((b) => {
      const semua = opsi(b), kini = semua.find(([id]) => id === this.a[b])!, baris = el('div', 'atur');
      baris.dataset.bagian = b; baris.setAttribute('role', 'group'); baris.setAttribute('aria-label', JUDUL[b]);
      if (kini[1].warna) {
        const w = el('div', 'pilih'); for (const [id, o] of semua) { const t = tombol('', () => this.pilih(b, id), 'warna'); t.style.background = o.warna!; t.title = o.nama; t.setAttribute('aria-label', o.nama); t.setAttribute('aria-pressed', String(id === this.a[b])); w.append(t); }
        baris.append(el('span', '', JUDUL[b]), w); return baris;
      }
      const arah = (t: string, d: number, n: string) => { const x = tombol(t, () => this.langkah(b, d)); x.setAttribute('aria-label', `${JUDUL[b]} ${n}`); x.dataset.arah = String(d); return x; };
      const nilai = el('output', '', kini[1].nama); baris.append(el('span', '', JUDUL[b]), el('div', 'geser', arah('‹', -1, 'sebelumnya'), nilai, arah('›', 1, 'berikutnya'))); return baris;
    }));
    // tombol yang tadi ditekan dibuat ulang, jadi fokusnya dikembalikan
    if (fokus) { const r = this.isi.querySelector<HTMLElement>(`[data-bagian=${fokus}]`)!; (r.querySelector<HTMLElement>('[aria-pressed=true]') ?? r.querySelector<HTMLElement>(`[data-arah="${this.arah}"]`) ?? r.querySelector('button'))!.focus(); }
  }
}
