import { perluDipasang } from './layarPenuh';
import { KALENG, buka, hapus, terakhir, type Kaleng, type Simpanan } from '../core/simpan';
import { BAWAAN, NAMA_AKSI, UKURAN_TEKS, bolehDipakai, pasangTombol, setelan, tulisanTombol, ubah, type Aksi, type Setelan } from '../core/setelan';
import { rupiah, type GameState } from '../game/state';
import { MISI, TOKOH, berjalan, catatan, ringkas, tawaran, tugasKini } from '../game/misi';
import { el, tombol, type Anak } from './elemen';
import { Cermin } from './cermin';
import type { Panggung } from './panggung';
import { BAWAAN_AKU, type Aku } from '../game/aku';
import { coretan } from './coretan';
import { sfx, suaraDialog } from '../core/audio';
import type { P2 } from '../world/layout';
import { Peta, type DataPeta } from './peta';

/** Yang dibutuhkan menu dari game. */
export interface Tuan {
  mulai(k: Kaleng, data: Simpanan | null, aku?: Aku): void;
  lanjut(): void;
  simpan(): boolean;
  /** Benar kalau tidak sedang di tengah dialog atau minigame, jadi progres boleh disimpan. */
  readonly aman: boolean;
  dataPeta(): DataPeta;
  tandai(p: P2 | null): void;
  readonly s: GameState;
  lacak(id: string): void;
  /** Buka ruang cermin; `null` menutupnya. */
  panggung(a: Aku, bingkai: HTMLElement): Panggung;
  tutupPanggung(): void;
  gantiAku(a: Aku): void;
}

const lamaMain = (d: number) => { const m = Math.floor(d / 60), j = Math.floor(m / 60); return j ? `${j} jam ${m % 60} menit` : m ? `${m} menit` : 'kurang dari semenit'; };
const tanggal = (ms: number) => new Date(ms).toLocaleString('id', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export class Menu {
  private akar = el('div'); private balik: (() => void) | null = null; private dibuka = 0;
  private tangkap: ((kode: string) => void) | null = null;
  /** Tombol khusus halaman yang terbuka. Mengembalikan true kalau tombolnya dipakai. */
  private khusus: ((e: KeyboardEvent) => boolean) | null = null;

  constructor(private g: Tuan) {
    this.akar.id = 'menu'; this.akar.hidden = true; document.body.append(this.akar);
    // ditangkap paling awal supaya Esc yang menutup menu tidak langsung membuka jeda lagi
    addEventListener('keydown', (e) => {
      if (this.akar.hidden) return;
      if (this.tangkap) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) this.tangkap(e.code); return; }
      if (this.khusus?.(e)) { e.preventDefault(); e.stopPropagation(); return; }
      if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); if (!e.repeat && performance.now() - this.dibuka > 250) this.balik?.(); }
      const arah = e.code === 'ArrowDown' ? 1 : e.code === 'ArrowUp' ? -1 : 0;
      if (arah) {
        e.preventDefault(); const f = [...this.akar.querySelectorAll<HTMLElement>('button:not(:disabled), input')], i = f.indexOf(document.activeElement as HTMLElement);
        f[(i + arah + f.length) % f.length]?.focus();
      }
    }, true);
  }
  tutup() { this.akar.hidden = true; this.akar.replaceChildren(); this.balik = this.tangkap = this.khusus = null; document.getElementById('hud')!.inert = false; }
  private tampil(isi: HTMLElement, balik: (() => void) | null, fokus?: HTMLElement) {
    this.tangkap = this.khusus = null; this.balik = balik; this.akar.replaceChildren(isi); this.akar.hidden = false;
    document.getElementById('hud')!.inert = true;
    (fokus ?? isi.querySelector<HTMLElement>('button:not(:disabled), input'))?.focus();
  }
  /** Halaman buku tulis dengan judul dan tombol kembali. */
  private halaman(judul: string, balik: () => void, ...isi: Anak[]) {
    const h = el('section', 'buku', el('h2', '', judul), ...isi, el('div', 'kaki', tombol('Kembali', balik)));
    h.setAttribute('role', 'dialog'); h.setAttribute('aria-label', judul); return h;
  }
  private tanya(teks: string, ya: string, lakukan: () => void, batal: () => void) {
    const b = tombol('Batal', batal), h = el('section', 'buku kecil', el('p', '', teks), el('div', 'kaki', tombol(ya, lakukan, 'bahaya'), b));
    h.setAttribute('role', 'alertdialog'); this.tampil(h, batal, b);
  }

  utama() {
    const t = terakhir(), ini = () => this.utama(), isi = el('div', 'judul');
    const h = el('h1'); h.append('Sebelum', el('br'), 'Magrib'); isi.append(h, el('p', '', 'Liburan sekolah, awal 2000-an. Uang jajan pas-pasan, kampung luas, dan magrib harus sudah di rumah.'));
    if (t) isi.append(tombol('Lanjutkan', () => this.g.mulai(t.k, t.data), 'pokok'), el('small', '', `Kaleng ${t.k} · Hari ${t.data.s.day} · ${ringkas(t.data.s).judul}`));
    isi.append(tombol('Main Baru', () => this.kaleng('baru', ini), t ? '' : 'pokok'));
    if (KALENG.some((k) => buka(k).jenis !== 'kosong')) isi.append(tombol('Pilih Kaleng', () => this.kaleng('muat', ini)));
    isi.append(tombol('Setelan', () => this.setelan(ini)), tombol('Kredit', () => this.kredit(ini)));
    if (perluDipasang()) isi.querySelector('p')!.replaceWith(el('p', 'pasang', 'Supaya layarnya penuh: ketuk Bagikan di Safari, pilih "Tambah ke Layar Utama", lalu buka game dari ikonnya.'));
    this.tampil(isi, null);
  }
  jeda() {
    this.dibuka = performance.now();
    const ini = () => this.jeda(), aman = this.g.aman, kabar = el('p', 'kabar', aman ? '' : 'Selesaikan dulu yang sedang berjalan supaya bisa menyimpan.'); kabar.setAttribute('role', 'status');
    const s = tombol('Simpan', () => { kabar.textContent = this.g.simpan() ? 'Tersimpan di kaleng.' : 'Gagal menyimpan. Penyimpanan browser penuh atau diblokir.'; }); s.disabled = !aman;
    // memuat ulang halaman menjamin dunia bersih saat kaleng lain dibuka
    const keluar = () => {
      if (aman && this.g.simpan()) return location.reload();
      this.tanya(aman ? 'Progres gagal disimpan. Tetap keluar?' : 'Yang sedang berjalan belum tersimpan. Kamu akan kembali ke simpanan terakhir. Tetap keluar?', 'Keluar', () => location.reload(), ini);
    };
    const lanjut = () => this.g.lanjut();
    const h = el('section', 'buku kecil', el('h2', '', 'Istirahat Dulu'), el('div', 'daftar', tombol('Lanjut', lanjut, 'pokok'), tombol('Peta', () => this.peta(ini)), tombol('Buku Tulis', () => this.buku(ini)), tombol('Cermin', () => this.cermin(this.g.s.aku, (a) => { this.g.gantiAku(a); ini(); }, ['Batal', ini])), s, tombol('Setelan', () => this.setelan(ini)), tombol('Keluar ke Menu', keluar)), kabar);
    h.setAttribute('role', 'dialog'); h.setAttribute('aria-label', 'Jeda'); this.tampil(h, lanjut);
  }

  /** Peta besar. `balik` = menu jeda, atau langsung ke permainan kalau dibuka dengan tombol peta. */
  peta(balik: () => void = () => this.g.lanjut()) {
    this.dibuka = performance.now();
    const d = this.g.dataPeta(), kabar = el('p', 'kabar'); kabar.setAttribute('role', 'status');
    const p = new Peta(d, (q) => { this.g.tandai(q); sfx.blip(); kabar.textContent = q ? 'Penanda dipasang.' : 'Penanda dihapus.'; hapus.disabled = !q; });
    const hapus = tombol('Hapus penanda', () => { p.pasang(null); p.kanvas.focus(); }); hapus.disabled = !d.penanda;
    const ikon = (t: string, nama: string, klik: () => void) => { const b = tombol(t, klik); b.setAttribute('aria-label', nama); return b; };
    const h = el('section', 'peta', el('header', '', el('h2', '', 'Peta'), el('span', '', d.tugas)), p.kanvas,
      el('p', 'kunci-peta', el('i', 'tujuan'), 'Tujuan', el('i', 'penanda'), 'Penandamu', el('span', 'hanya-tombol', 'Klik untuk menandai, geser untuk melihat, scroll untuk zoom.'), el('span', 'hanya-sentuh', 'Ketuk untuk menandai, geser untuk melihat, cubit untuk zoom.')),
      el('div', 'kaki', kabar, ikon('−', 'Perkecil', () => p.zoom(1 / 1.4)), ikon('+', 'Perbesar', () => p.zoom(1.4)), tombol('Posisiku', () => p.keSaya()), hapus, tombol('Tutup', balik, 'pokok')));
    h.setAttribute('role', 'dialog'); h.setAttribute('aria-label', 'Peta'); this.tampil(h, balik, p.kanvas);
    this.khusus = (e) => {
      const t = setelan.tombol, k = e.code, dx = +(k === t.kanan || k === 'ArrowRight') - +(k === t.kiri || k === 'ArrowLeft'), dy = +(k === t.mundur || k === 'ArrowDown') - +(k === t.maju || k === 'ArrowUp');
      if (k === t.peta) { if (!e.repeat) balik(); return true; }
      p.bidik = document.activeElement === p.kanvas;
      if (dx || dy) p.geser(dx * 48, dy * 48);
      else if (k === 'Equal' || k === 'NumpadAdd') p.zoom(1.2);
      else if (k === 'Minus' || k === 'NumpadSubtract') p.zoom(1 / 1.2);
      else if ((k === 'Enter' || k === 'Space') && document.activeElement === p.kanvas) { if (!e.repeat) p.tunjuk(); }
      else return false;
      return true;
    };
  }

  /** Buku Tulis: tugas yang berjalan dan catatan yang terisi sendiri setelah misi tamat. */
  buku(balik: () => void = () => this.g.lanjut(), lembar: 'tugas' | 'catatan' = 'tugas') {
    this.dibuka = performance.now();
    const s = this.g.s, isi = el('div', 'gulung'), pilih = el('div', 'pilih');
    pilih.setAttribute('role', 'group'); pilih.setAttribute('aria-label', 'Lembar buku');
    for (const [k, t] of [['tugas', 'Tugas'], ['catatan', 'Catatan']] as const) { const b = tombol(t, () => this.buku(balik, k)); b.setAttribute('aria-pressed', String(k === lembar)); pilih.append(b); }
    if (lembar === 'tugas') {
      const semua = berjalan(s), dilacak = semua[0];
      for (const id of semua) {
        const m = MISI[id], b = tombol(id === dilacak ? 'Dilacak' : 'Lacak', () => { this.g.lacak(id); this.buku(balik); }); b.setAttribute('aria-pressed', String(id === dilacak)); b.setAttribute('aria-label', `Lacak ${m.judul}`);
        isi.append(el('div', 'tugas', el('div', '', el('h3', '', m.judul), el('small', '', m.bab ? 'Cerita utama' : 'Sampingan'), el('p', '', tugasKini(s, id).tugas)), b));
      }
      if (!semua.length) isi.append(el('p', '', `${ringkas(s).tugas} Kalau sudah puas, pulang dan tidur di rumah.`));
      const minta = TOKOH.filter((t) => tawaran(s, t));
      if (minta.length) isi.append(el('p', 'bisik', `${minta.join(' dan ')} sepertinya butuh bantuan. Coba disapa.`));
    } else {
      // tiap hari: kalimat malamnya dulu, lalu cerita hari itu
      const c = Object.entries(s.tamat).reverse(), malam = new Set(Object.keys(s.buku)), tulisMalam = (hari: string) => { if (malam.delete(hari)) isi.append(el('article', 'catatan', el('div', '', el('small', '', `Malam hari ${hari}`), el('p', 'tangan', s.buku[hari])))); };
      const terbaru = [...malam].sort((a, b) => +b - +a);
      for (const [id, hari] of c) { for (const h of terbaru) if (+h >= hari) tulisMalam(h); isi.append(el('article', 'catatan', coretan(MISI[id].gambar), el('div', '', el('h3', '', `Hari ${hari}: ${MISI[id].judul}`), el('p', 'tangan', catatan(s, id))))); }
      for (const h of terbaru) tulisMalam(h);
      if (!c.length && !terbaru.length) isi.append(el('p', 'tangan', 'Masih kosong. Nanti kuisi kalau ada yang seru.'));
    }
    const h = this.halaman('Buku Tulis', balik, pilih, isi); h.classList.add('tulis');
    this.tampil(h, balik, pilih.children[lembar === 'tugas' ? 0 : 1] as HTMLElement);
    this.khusus = (e) => { if (e.code !== setelan.tombol.buku) return false; if (!e.repeat) balik(); return true; };
  }

  /** Layar cermin: penampilan Farel. */
  cermin(awal: Aku, selesai: (a: Aku) => void, [teks, balik]: [string, () => void]) {
    const tutup = (lalu: () => void) => () => { this.g.tutupPanggung(); lalu(); }, batal = tutup(balik);
    const c = new Cermin(awal, (a, bingkai) => this.g.panggung(a, bingkai), (a) => tutup(() => selesai(a))(), [teks, batal]);
    this.tampil(c.akar, batal); this.khusus = (e) => c.tekan(e);
  }

  private kaleng(mode: 'baru' | 'muat', balik: () => void) {
    const ini = () => this.kaleng(mode, balik), rak = el('div', 'rak');
    for (const k of KALENG) {
      const i = buka(k), d = i.jenis === 'isi' ? i.data : null;
      const teks = el('span', '', el('b', '', `Kaleng ${k}`));
      if (d) teks.append(el('span', '', `Hari ${d.s.day} · ${ringkas(d.s).judul} · ${rupiah(d.s.money)}`), el('small', '', `Main ${lamaMain(d.lama)} · ${tanggal(d.waktu)}`));
      else teks.append(el('span', '', 'sebab' in i ? i.sebab : 'Kosong'));
      const b = tombol(teks, () => {
        if (mode === 'muat') return this.g.mulai(k, d);
        const baru = () => this.cermin(BAWAAN_AKU.laki, (a) => this.g.mulai(k, null, a), ['Kembali', ini]);
        if (i.jenis === 'kosong') return baru();
        this.tanya(`Kaleng ${k} ${i.jenis === 'lama' ? 'berisi cerita lama' : 'sudah ada isinya'}. Kalau dipakai untuk main baru, isi lamanya hilang dan tidak bisa dikembalikan.`, 'Timpa', baru, ini);
      }, `kaleng ${i.jenis}`);
      b.disabled = mode === 'muat' && !d;
      const baris = el('div', 'baris', b);
      if (mode === 'muat' && i.jenis !== 'kosong') {
        const x = tombol('Hapus', () => this.tanya(`Hapus isi Kaleng ${k}? Progresnya tidak bisa dikembalikan.`, 'Hapus', () => { hapus(k); if (KALENG.every((n) => buka(n).jenis === 'kosong')) balik(); else ini(); }, ini), 'bahaya');
        x.setAttribute('aria-label', `Hapus Kaleng ${k}`); baris.append(x);
      }
      rak.append(baris);
    }
    this.tampil(this.halaman(mode === 'baru' ? 'Main Baru' : 'Pilih Kaleng', balik, el('p', '', mode === 'baru' ? 'Pilih kaleng biskuit untuk menyimpan ceritamu.' : 'Buka kaleng untuk melanjutkan ceritanya.'), rak), balik);
  }

  private setelan(balik: () => void) {
    const baris = (nama: string, isi: HTMLElement) => el('div', 'atur', el('span', '', nama), isi);
    const kabar = el('p', 'kabar'); kabar.setAttribute('role', 'status');
    const coba = () => { kabar.textContent = 'Memuat suara Mbah...'; void suaraDialog.coba().then((t) => (kabar.textContent = t)); };
    const geser = (nama: string, k: 'volume' | 'efek' | 'suasana' | 'dialog' | 'sensitivitas', min: number, max: number) => {
      const i = el('input'), o = el('output'), tulis = () => (o.textContent = `${Math.round(setelan[k] * 100)}%`);
      i.type = 'range'; i.min = String(min); i.max = String(max); i.step = '0.05'; i.value = String(setelan[k]); i.setAttribute('aria-label', nama);
      i.oninput = () => { ubah({ [k]: Number(i.value) }); tulis(); }; if (k === 'dialog') i.onchange = coba; else if (k !== 'sensitivitas') i.onchange = () => sfx.coin();
      tulis(); return baris(nama, el('div', 'geser', i, o));
    };
    const pilih = <K extends 'grafis' | 'balikY' | 'teks' | 'hud' | 'fps'>(nama: string, k: K, opsi: [Setelan[K], string][]) => {
      const g = el('div', 'pilih'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', nama);
      const tanda = () => opsi.forEach(([v], n) => g.children[n].setAttribute('aria-pressed', String(setelan[k] === v)));
      opsi.forEach(([v, t]) => g.append(tombol(t, () => { ubah({ [k]: v }); tanda(); }))); tanda(); return baris(nama, g);
    };
    const kotak = el('div', 'tombol-tombol hanya-tombol'), semua = new Map<Aksi, HTMLButtonElement>();
    const segarkan = () => semua.forEach((b, a) => { b.textContent = tulisanTombol(a); b.setAttribute('aria-label', `${NAMA_AKSI[a]}: ${tulisanTombol(a)}`); });
    for (const a of Object.keys(NAMA_AKSI) as Aksi[]) {
      const b = tombol('', () => {
        segarkan(); b.textContent = 'Tekan...'; kabar.textContent = `Tekan tombol baru untuk ${NAMA_AKSI[a]}. Esc untuk batal.`;
        this.tangkap = (kode) => {
          const k = kode === 'ShiftRight' ? 'ShiftLeft' : kode;
          if (kode !== 'Escape' && !bolehDipakai(k)) { kabar.textContent = 'Tombol itu sudah punya fungsi tetap. Coba yang lain.'; return; }
          this.tangkap = null; if (kode !== 'Escape') pasangTombol(a, k); segarkan(); kabar.textContent = '';
        };
        b.onblur = () => { if (this.tangkap) { this.tangkap = null; segarkan(); kabar.textContent = ''; } };
      });
      semua.set(a, b); kotak.append(baris(NAMA_AKSI[a], b));
    }
    segarkan();
    const ulang = () => this.tanya('Kembalikan semua setelan ke awal? Progres ceritamu tidak terpengaruh.', 'Kembalikan', () => { ubah({ ...BAWAAN, tombol: { ...BAWAAN.tombol } }); this.setelan(balik); }, () => this.setelan(balik));
    this.tampil(this.halaman('Setelan', balik, el('div', 'gulung',
      el('h3', '', 'Suara'), geser('Volume utama', 'volume', 0, 1), geser('Efek suara', 'efek', 0, 1), geser('Suasana dan adzan', 'suasana', 0, 1), geser('Suara dialog', 'dialog', 0, 1), baris('Coba suara dialog', el('div', 'pilih', tombol('Putar suara Mbah', coba))),
      el('h3', '', 'Tampilan'), pilih('Grafis', 'grafis', [['otomatis', 'Otomatis'], ['irit', 'Irit'], ['rendah', 'Rendah'], ['sedang', 'Sedang'], ['tinggi', 'Tinggi']]),
      pilih('Ukuran teks', 'teks', UKURAN_TEKS.map((v, i) => [v, ['Normal', 'Besar', 'Sangat besar'][i]])), pilih('HUD', 'hud', [['lengkap', 'Lengkap'], ['minimal', 'Minimal']]), pilih('Tampilkan FPS', 'fps', [[true, 'Ya'], [false, 'Tidak']]),
      el('h3', '', 'Kamera'), geser('Kecepatan', 'sensitivitas', 0.2, 3), pilih('Atas-bawah', 'balikY', [[false, 'Biasa'], [true, 'Terbalik']]),
      el('h3', 'hanya-tombol', 'Tombol'), el('h3', 'hanya-sentuh', 'Kontrol'), el('ul', 'hanya-sentuh', ...['Geser jempol kiri untuk jalan. Dorong sampai tepi untuk lari.', 'Geser sisi kanan layar untuk memutar kamera.', 'Tombol A untuk yang tertulis di sampingnya, tombol B untuk lompat.', 'Ketuk layar untuk lanjut, tahan untuk melewati dialog atau adegan.', 'Ketuk peta kecil untuk membukanya, dan ketuk tugas untuk membuka Buku Tulis.'].map((t) => el('li', '', t))), kotak, tombol('Kembalikan semua ke awal', ulang)), kabar), balik);
  }
  private kredit(balik: () => void) {
    this.tampil(this.halaman('Kredit', balik, el('p', '', 'Sebelum Magrib, prototipe kampung.'), el('p', '', 'Dibuat dengan Three.js. Huruf Baloo 2 oleh The Baloo 2 Project Authors, lisensi SIL Open Font License 1.1.'), el('p', '', 'Efek suara dibuat dengan ElevenLabs. Rekaman adzan oleh 3bagbrew di Freesound, lisensi CC0.')), balik);
  }
}
