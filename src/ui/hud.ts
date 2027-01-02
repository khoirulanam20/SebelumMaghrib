import './style.css';
import { rupiah, type GameState } from '../game/state';
import { adaSenang, suasana } from '../game/senang';
import { ringkas } from '../game/misi';
import * as L from '../world/layout';
import type { Input } from '../core/input';
import { sfx, suaraDialog } from '../core/audio';
import { tampil } from '../core/ucapan';
import { hudMinimal, ikuti, layar, setelan, tulisanInteraksi, tulisanTombol } from '../core/setelan';
import { bangunanTerbuka, hurufUtara, panah, tanda, tandaSepeda } from './peta';

export interface Choice { text: string; run?: () => void }
type Line = [who: string, text: string];
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const SKALA = 2;
/** Pembicara untuk kalimat tanpa nama. */
export const NARATOR = 'Narator';

/** Ikon perut (nasi bungkus), tenaga (sandal), dan senang (layang-layang). */
export const IKON = {
  perut: '<svg viewBox="0 0 32 32"><path d="M5 25 14 7q2-3 4 0l9 18q0 2-2 2H7q-2 0-2-2z" fill="#c98f4e" stroke="#35231f" stroke-width="2" stroke-linejoin="round"/><path d="M16 6v21M9.5 17q6.500 3 13 0" fill="none" stroke="#35231f" stroke-width="1.600"/><path d="M8 21q8 4 16 0" fill="none" stroke="#d9382e" stroke-width="2.400"/></svg>',
  tenaga: '<svg viewBox="0 0 32 32"><path d="M11 4q8-3 10 5c1 5-2 7-1 12 1 6-3 8-6 8s-6-3-5-9c1-5-3-13 2-16z" fill="#2f8fc4" stroke="#35231f" stroke-width="2"/><path d="M16 8q-5 2-6 8M16 8q4 3 4 8" fill="none" stroke="#f7c93e" stroke-width="2.800" stroke-linecap="round"/></svg>',
  senang: '<svg viewBox="0 0 32 32"><path d="M13 21q-7 1-6 5t-4 4" fill="none" stroke="#35231f" stroke-width="1.600" stroke-linecap="round"/><path d="M27 4 25 18 13 21 11 9z" fill="#e2574c" stroke="#35231f" stroke-width="2" stroke-linejoin="round"/><path d="M27 4 11 9 13 21z" fill="#f7c93e"/><path d="M27 4 25 18 13 21 11 9zM27 4 13 21M11 9 25 18" fill="none" stroke="#35231f" stroke-width="1.600" stroke-linejoin="round"/></svg>',
};
/** Ikon di tengah lingkaran kegiatan, dan yang penuhnya berarti bahaya. */
const IKON_UKUR = {
  layang: IKON.senang,
  sapu: '<svg viewBox="0 0 32 32"><path d="M25 4 14 17" fill="none" stroke="#35231f" stroke-width="3.4" stroke-linecap="round"/><path d="M10 14l8 7-5 7q-6 1-9-3z" fill="#f0b43c" stroke="#35231f" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><path d="M12 19l-4 6M15 21l-4 6" fill="none" stroke="#35231f" stroke-width="1.4"/></svg>',
  kail: '<svg viewBox="0 0 32 32"><path d="M18 3v15a6 6 0 1 1-12-1l4 3" fill="none" stroke="#35231f" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M19 25q4-5 8 0-4 5-8 0zM27 25l3-3v6z" fill="#2f8fc4" stroke="#35231f" stroke-width="1.4" stroke-linejoin="round"/></svg>',
  kelereng: '<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="11" fill="#7cc7e8" stroke="#35231f" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><path d="M9 21q3-11 14-10-2 10-14 10z" fill="#e2574c"/><circle cx="12" cy="10.500" r="2" fill="#fff"/></svg>',
  tazos: '<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="12" fill="#f7c93e" stroke="#35231f" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><path d="m16 8 2.400 5.200 5.600.6-4.200 3.800 1.200 5.600-5-2.900-5 2.900 1.200-5.600L8 13.800l5.600-.6z" fill="#d9382e" stroke="#35231f" stroke-width="1.400" stroke-linejoin="round"/></svg>',
  air: '<svg viewBox="0 0 32 32"><path d="M16 4q9 11 9 16a9 9 0 0 1-18 0q0-5 9-16z" fill="#4aa9dc" stroke="#35231f" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><path d="M12 20q0 4 4 5" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>',
  jam: '<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="11.500" fill="#fff6dc" stroke="#35231f" stroke-width="2.400"/><path d="M16 9v7l5 3" fill="none" stroke="#d9382e" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  baju: '<svg viewBox="0 0 32 32"><path d="M11 5 3 10l3 6 4-2v13h12V14l4 2 3-6-8-5q-5 4-10 0z" fill="#e2574c" stroke="#35231f" stroke-width="2" stroke-linejoin="round"/><path d="M10 22h12" fill="none" stroke="#fff" stroke-width="2"/></svg>',
  permen: '<svg viewBox="0 0 32 32"><path d="M9 16 3 11v10zM23 16l6-5v10z" fill="#f7c93e" stroke="#35231f" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="16" cy="16" r="7.500" fill="#e2574c" stroke="#35231f" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><path d="M12 14q4-4 8 0" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>',
};
export type IkonUkur = keyof typeof IKON_UKUR; const RAWAN: IkonUkur[] = ['layang', 'kail', 'permen'];
const RENDAH = 0.25, NAMA_BADAN = ['Perut', 'Tenaga', 'Senang'];
/** Tulisan tombol yang berarti Farel di depan penjual, jadi uangnya tampil. */
const PENJUAL = /Rp|\b([Bb]eli|[Jj]ual|[Jj]ajan)\b|[Ll]ihat mainan/;
/** Lama tugas dan uang terlihat sesudah berubah, dan lama tanda honor (md). */
const LAMA_TUGAS = 6000, LAMA_UANG = 3000, LAMA_HONOR = 3200;

export class Hud {
  private lines: Line[] = []; private choices: Choice[] | null = null; private after?: () => void;
  private mini: { t: number; speed: number; zone: number; width: number; done: (ok: boolean) => void } | null = null;
  private toastT = 0; private base = document.createElement('canvas');
  busyFade = false; /** Adegan pendek tanpa bar hitam: tulisan layarnya tetap, tombolnya menunggu. */ tahan = false; started = false; private clicked = false;

  /** Mengisi nama pemain di teks dialog. */
  isi = (t: string) => t;
  /** Mouse dibutuhkan untuk memilih jawaban. */
  lepasMouse?: () => void;

  constructor() {
    $('hud').innerHTML = `
      <div id="quest"><b></b><span></span></div>
      <div id="status"><div id="bag"></div><div id="clock"></div><div id="money"><b></b><small></small></div></div>
      <canvas id="map" width="180" height="180"></canvas>
      <div id="badan"><div role="img">${IKON.perut}</div><div role="img">${IKON.tenaga}</div><div role="img" hidden>${IKON.senang}</div></div>
      <div id="tersimpan">Tersimpan</div>
      <div id="toast" role="status"></div><div id="keadaan" role="status"><i></i><span></span></div><div id="prompt"></div><div id="ajar" role="status" hidden></div>
      <div id="honor"><i></i><b></b><span role="status"></span></div>
      <div id="mini" class="card" hidden><div class="txt"></div><div class="bar"><div class="zone"></div><div class="pin"></div></div></div>
      <div id="ukur" hidden><div class="lingkar"></div><span></span><div class="bar"><i></i></div></div><div id="gumam" role="status"><b></b><span></span></div>
      <div id="kabar" role="status"><small></small><b></b><span></span></div>
      <div id="bar-atas" class="bar-adegan"></div><div id="bar-bawah" class="bar-adegan"></div><div id="kata-lakon"><b></b><span></span></div><div id="pilih-lakon"></div><div id="lewati"><i></i><span></span></div><div id="hari-baru"></div><div id="berhenti"><i></i><kbd></kbd><span>Tahan untuk berhenti</span></div>
      <div id="kartu"><small></small><b></b></div>
      <div id="dialog" class="card" hidden></div>
      <div id="fade"></div>`;
    $('dialog').addEventListener('click', () => { if (!this.choices || this.lines.length) this.clicked = true; });
    this.setVisible(false);
    ikuti((s) => {
      document.documentElement.style.setProperty('--teks', String(s.teks)); $('hud').classList.toggle('minimal', hudMinimal(s, this.hari)); $('hud').classList.toggle('tanpa-peta', !s.petaKecil);
      // tulisan tombol yang sedang tampil ikut berganti
      delete $('prompt').dataset.t; document.querySelectorAll('#hud kbd.aksi').forEach((e) => (e.textContent = tulisanInteraksi())); this.tulisLewati();
    });
    // di layar sentuh, tulisan tugas bisa diketuk, dan ukurannya berubah-ubah
    new ResizeObserver(() => { const q = $('quest'), g = $('hud').parentElement!.style; g.setProperty('--bawah-tugas', `${q.offsetTop + q.offsetHeight}px`); g.setProperty('--lebar-tugas', `${q.offsetWidth}px`); }).observe($('quest'));
    this.drawBase();
  }
  mulai() { this.started = true; this.uangLalu = -1; this.tertunda.clear(); for (const e of $('quest').children) e.textContent = ''; this.setVisible(true); }
  private setVisible(v: boolean) { for (const i of ['quest', 'status', 'map', 'badan']) $(i).hidden = !v; }
  get blocking() { return !!this.lines.length || !!this.choices || !!this.mini || this.busyFade || this.tahan || this.adegan || !this.started; }
  /** Nama yang sedang berbicara, untuk kamera dialog. */
  get pembicara() { return this.lines.length ? this.lines[0][0] || NARATOR : this.choices ? this.penanya || NARATOR : null; }
  private penanya: string | null = null; private _adegan = false;
  /** Cutscene: bar hitam, dan hanya dialog yang tampil. */
  get adegan() { return this._adegan; }
  set adegan(v: boolean) {
    this._adegan = v; $('hud').classList.toggle('adegan', v); if (!v) { this.lines = []; this.after = undefined; $('dialog').hidden = true; suaraDialog.henti(); }
    this.tulisLewati(); this.lewati(0);
  }
  private tulisLewati(lakon = $('hud').classList.contains('lakon')) {
    $('lewati').lastElementChild!.replaceChildren(...(layar.sentuh ? [lakon ? 'Ketuk untuk lanjut, tahan untuk lewati' : 'Tahan layar untuk lewati'] : lakon ? [this.kbd(), 'lanjut, tahan untuk lewati'] : ['Tahan ', this.kbd(), 'untuk lewati']));
  }
  /** Cutscene yang mengalir sendiri: kalimatnya ada di bar hitam. */
  lakon(v: boolean, petunjuk = true) {
    this.prompt(null); this.gumam(null); this.adegan = v; $('hud').classList.toggle('lakon', v); this.tutupPilihan(); this.kataLakon(null); const l = $('lewati'); l.classList.remove('on');
    this.tulisLewati(v); if (v && petunjuk) this.kilas(l, 'on', 3500);
  }
  kataLakon(siapa: string | null, teks = '') {
    const k = $('kata-lakon'); k.classList.toggle('on', !!teks); suaraDialog.henti(); if (!teks) return;
    k.children[0].textContent = siapa; k.children[1].textContent = this.isi(tampil(teks)); suaraDialog.ucap(teks);
  }
  private opsiLakon: Choice[] | null = null;
  /** Pilihan di bar hitam, dijawab dengan tombol 1, 2, 3. */
  pilihLakon(opsi: Choice[]) {
    this.opsiLakon = opsi; $('pilih-lakon').replaceChildren(...opsi.map((c, i) => { const b = document.createElement('button'), k = document.createElement('kbd'); k.textContent = String(i + 1); b.append(k, c.text); b.onclick = () => this.jawabLakon(i); return b; })); $('pilih-lakon').classList.add('on');
  }
  private jawabLakon(i: number) { const c = this.opsiLakon?.[i]; if (!c) return; this.tutupPilihan(); sfx.blip(); c.run?.(); }
  private tutupPilihan() { this.opsiLakon = null; $('pilih-lakon').classList.remove('on'); }
  /** Isi lingkar tombol lewati, 0..1. */
  lewati(t: number) { $('lewati').classList.toggle('tahan', t > 0); ($('lewati').firstElementChild as HTMLElement).style.setProperty('--isi', String(t)); }
  /** Kartu bab, tampil sebentar tanpa menghentikan permainan. */
  kartu(kecil: string, besar: string) { const k = $('kartu'); k.children[0].textContent = kecil; k.children[1].textContent = besar; this.kilas(k, 'on', 4200); }
  kabar(kecil: string, judul: string, isi = '') { const k = $('kabar'); [kecil, judul, isi].forEach((t, i) => (k.children[i].textContent = t)); k.style.top = `${$('quest').offsetTop + $('quest').offsetHeight + 14}px`; this.kilas(k, 'on', 4500); }

  say(lines: Line[], after?: () => void) { this.lines = [...lines]; this.after = after; this.choices = null; this.render(); void suaraDialog.siap(lines.map((l) => l[1])); }
  ask(who: string, text: string, choices: Choice[]) { this.lines = []; this.choices = choices; this.penanya = who; this.after = undefined; this.render([who, text]); }
  private render(l: Line = this.lines[0]) {
    const d = $('dialog');
    d.hidden = !l; if (!l) return;
    this.gumam(null); if (!suaraDialog.ucap(l[1])) sfx.blip(); d.replaceChildren(); d.classList.toggle('narasi', !l[0]);
    const who = document.createElement('div'); who.className = 'who'; who.textContent = l[0]; who.hidden = !l[0];
    const p = document.createElement('div'); p.textContent = this.isi(tampil(l[1])); d.append(who, p);
    if (this.choices) this.choices.forEach((c, i) => {
      const b = document.createElement('button'); b.innerHTML = `<kbd>${i + 1}</kbd>`; b.append(c.text); b.onclick = (e) => { e.stopPropagation(); this.pick(i); }; d.append(b);
    });
    else { const n = document.createElement('div'); n.className = 'next'; n.append(this.kbd(), 'lanjut'); d.append(n); }
    if (this.choices) this.lepasMouse?.();
  }
  private kbd() { const k = document.createElement('kbd'); k.className = 'aksi'; k.textContent = tulisanInteraksi(); return k; }
  private pick(i: number) { const c = this.choices![i]; this.choices = null; $('dialog').hidden = true; suaraDialog.henti(); c.run?.(); }
  /** Sedang menunggu ketukan yang tepat waktunya. */
  get menghitung() { return !!this.mini; }
  /** Ada kalimat yang bisa dilanjutkan atau dilewati, bukan pilihan. */
  get berkalimat() { return !!this.lines.length && !this.adegan; }
  /** Tutup dialog tanpa membaca sisanya. Kelanjutan ceritanya tetap jalan. */
  lewatiKalimat() { if (this.lines.length) { this.lines.length = 1; this.clicked = true; } }
  /** Ucapan yang lewat begitu saja: tampil di bawah layar tanpa menghentikan permainan. */
  gumam(siapa: string | null, teks = '', detik = 3.5, /** Suaranya dibunyikan sendiri, misalnya lewat toa. */ bisu = false) {
    const g = $('gumam'); if (siapa === null) { g.classList.remove('on'); this.gumamT = 0; $('hud').style.removeProperty('--tinggi-gumam'); return; }
    g.children[0].textContent = siapa; g.children[1].textContent = this.isi(tampil(teks)); g.classList.add('on'); this.gumamT = detik; $('hud').style.setProperty('--tinggi-gumam', `${g.offsetHeight + 10}px`); if (!bisu) suaraDialog.ucap(teks); // petunjuk dan tanda honor naik ke atasnya
  }
  private gumamT = 0;
  /** Masih ada ucapan lewat yang tampil. */ get bergumam() { return this.gumamT > 0; }
  /** Batang kemajuan kegiatan, 0..1. null = sembunyikan. */
  /** Bilah tenaga atau kemajuan. `tipis` = hanya bilahnya, di tepi bawah layar, supaya yang di tengah tetap terlihat. */
  /** Ukuran kegiatan (0..1): lingkaran berikon di dekat perut dan tenaga. `true` = garis tipis di bawah, untuk kuatnya lemparan dan tendangan. */
  ukur(v: number | null, teks = '', gaya: IkonUkur | true = true) {
    const u = $('ukur'); u.hidden = v === null; if (v === null) return; const isi = Math.max(0, Math.min(1, v)), tipis = gaya === true; u.classList.toggle('tipis', tipis);
    const [ring, kata, bar] = u.children as unknown as HTMLElement[], tulis = tipis ? teks : teks.replaceAll('  ·  ', '\n'); if (kata.textContent !== tulis) kata.textContent = tulis;
    if (tipis) return void ((bar.firstElementChild as HTMLElement).style.width = `${isi * 100}%`);
    if (ring.dataset.ikon !== gaya) { ring.dataset.ikon = gaya; ring.innerHTML = IKON_UKUR[gaya]; } ring.style.setProperty('--isi', `${isi * 100}%`); ring.classList.toggle('rawan', gaya === 'jam' ? isi < 0.25 : isi > 0.75 && RAWAN.includes(gaya));
  }

  timing(text: string, speed: number, width: number, done: (ok: boolean) => void) {
    this.mini = { t: 0, speed, width, zone: 0.2 + Math.random() * (0.72 - width), done };
    const m = $('mini'); m.hidden = false; m.querySelector('.txt')!.replaceChildren(text + ' ', this.kbd());
    const z = m.querySelector<HTMLElement>('.zone')!; z.style.left = this.mini.zone * 100 + '%'; z.style.width = width * 100 + '%';
  }
  update(dt: number, input: Input) {
    const ok = input.hit('interaksi') || input.hitKode('Space', 'Enter') || this.clicked; this.clicked = false;
    if (this.opsiLakon && !this.choices) for (let i = 0; i < this.opsiLakon.length; i++) if (input.hitKode(`Digit${i + 1}`, `Numpad${i + 1}`)) { this.jawabLakon(i); break; }
    if (this.opsiGagal) { const i = this.opsiGagal.findIndex((_, i) => input.hitKode(`Digit${i + 1}`, `Numpad${i + 1}`)); if (i >= 0 || ok) this.pilihGagal(this.opsiGagal[Math.max(0, i)]); }
    if (this.toastT > 0 && (this.toastT -= dt) <= 0) $('toast').classList.remove('on');
    if (this.gumamT > 0 && (this.gumamT -= dt) <= 0) this.gumam(null);
    if (this.mini) {
      const m = this.mini; m.t += dt * m.speed;
      const x = 1 - Math.abs((m.t % 2) - 1);
      $('mini').querySelector<HTMLElement>('.pin')!.style.left = x * 100 + '%';
      if (ok && m.t > 0.12) { this.mini = null; $('mini').hidden = true; m.done(x >= m.zone && x <= m.zone + m.width); }
    } else if (this.lines.length) {
      if (ok) { this.lines.shift(); if (this.lines.length) this.render(); else { $('dialog').hidden = true; suaraDialog.henti(); const a = this.after; this.after = undefined; a?.(); } }
    } else if (this.choices) for (let i = 0; i < this.choices.length; i++) if (input.hitKode(`Digit${i + 1}`, `Numpad${i + 1}`)) { this.pick(i); break; }
  }
  /** Keadaan yang terus tampil selama kegiatan, misalnya apakah Pak RT sudah sendirian. `bagus` = saatnya bertindak. */
  keadaan(t: string | null, bagus = false) { const e = $('keadaan'); e.classList.toggle('on', !!t); e.classList.toggle('bagus', !!t && bagus); if (t && e.lastElementChild!.textContent !== t) e.lastElementChild!.textContent = t; }
  toast(t: string, s = 2.6) { $('toast').textContent = t; $('toast').classList.add('on'); this.toastT = s; }
  /** Interaksi yang bisa dipakai sekarang, untuk tombol di layar sentuh. */
  tawaran: string | null = null;
  /** Kegiatan yang sedang berjalan bisa dihentikan dengan menahan tombolnya. */
  bisaBerhenti = false;
  berhenti(ya: boolean, isi = 0) {
    const b = $('berhenti'), k = tulisanTombol('berhenti'); if (ya !== this.bisaBerhenti || (ya && b.dataset.t !== k)) { this.bisaBerhenti = ya; b.dataset.t = k; b.children[1].textContent = k; b.classList.toggle('on', ya); }
    document.body.style.setProperty('--berhenti', String(isi)); b.classList.toggle('tahan', isi > 0);
  }
  /** `ringkas` = pemain sudah hafal, cukup tombolnya. */
  prompt(t: string | null, ringkas = false, redup = false) { this.tawaran = t; document.body.classList.toggle('redup', redup); const p = $('prompt'), k = `${+ringkas}${t}`; p.classList.toggle('on', !!t); if (t && p.dataset.t !== k) { p.dataset.t = k; p.setAttribute('aria-label', t); p.replaceChildren(this.kbd(), ringkas ? '' : t); } }
  /** Petunjuk tombol yang sedang dibutuhkan: pasangan tombol dan gunanya. */
  ajar(isi: [tombol: string, kata: string][] | null) {
    const a = $('ajar'); a.hidden = !isi; $('hud').classList.toggle('tunjuk-tugas', !!isi?.some(([t]) => t === 'Ketuk tugas')); if (!isi) return; // yang harus diketuk ikut tampil
    a.replaceChildren(...isi.map(([tombol, kata]) => { const p = document.createElement('span'); p.append(...[...(tombol.split(' ').every((q) => q.length === 1) ? tombol.split(' ') : [tombol]).map((q) => { const k = document.createElement('kbd'); k.textContent = q; return k; }), kata]); return p; }));
  }
  /** Nomor hari di pojok, sebentar. */
  hariBaru(n: number) { const e = $('hari-baru'); e.textContent = `Hari ${n}`; this.kilas(e, 'on', 3600); }
  /** Layar gelap sebentar. `detik` = lama teksnya tampil. */
  /** Layar digelapkan sebanyak `k` (0..1) oleh cutscene, mengikuti waktu adegannya. null = diserahkan lagi ke `fade`. */
  redup(k: number | null) { const f = $('fade'); f.style.transition = k === null ? '' : 'none'; f.style.opacity = k === null ? '' : String(k); if (k) f.textContent = ''; }
  fade(text: string, mid: () => void, detik = 1.3) {
    if (this.busyFade) return;
    this.busyFade = true; const f = $('fade'); f.textContent = text; f.classList.add('on');
    setTimeout(() => { mid(); setTimeout(() => { f.classList.remove('on'); this.busyFade = false; }, detik * 1000); }, 500);
  }
  /** Bagian misi gagal: layar menggelap, alasannya, lalu pilihan. Sesudah dipilih, `run` dijalankan selagi masih gelap. */
  gagal(alasan: string, opsi: Choice[]) {
    if (this.busyFade) return; this.busyFade = true; this.gumam(null); this.prompt(null);
    const f = $('fade'), judul = document.createElement('b'), kata = document.createElement('span'), baris = document.createElement('div'); judul.textContent = 'Gagal'; kata.textContent = alasan;
    const pilih = (c: Choice) => { if (this.opsiGagal !== opsi) return; this.opsiGagal = null; sfx.blip(); f.classList.remove('gagal'); f.replaceChildren(); c.run?.(); setTimeout(() => { f.classList.remove('on'); this.busyFade = false; }, 450); };
    baris.append(...opsi.map((c, i) => { const b = document.createElement('button'), k = document.createElement('kbd'); k.textContent = String(i + 1); b.append(k, c.text); b.onclick = () => pilih(c); return b; }));
    f.replaceChildren(judul, kata, baris); f.classList.add('on', 'gagal'); setTimeout(() => { this.opsiGagal = opsi; this.pilihGagal = pilih; this.lepasMouse?.(); }, 900);
  }
  private opsiGagal: Choice[] | null = null; private pilihGagal: (c: Choice) => void = () => {};
  /** Penanda honor bergeser dari satu letak ke letak lain di garisnya (persen), lalu hilang. */
  honor(dari: number, ke: number) {
    const h = $('honor'), naik = ke > dari, g = h.style; h.className = naik ? 'naik' : 'turun'; h.lastElementChild!.textContent = naik ? 'Nama baik naik' : 'Nama baik turun';
    g.setProperty('--dari', `${dari}%`); g.setProperty('--ke', `${ke}%`); g.setProperty('--kiri', `${Math.min(dari, ke)}%`); g.setProperty('--panjang', `${Math.abs(ke - dari)}%`); void h.offsetWidth; // gerakannya diulang dari awal
    this.kilas(h, 'on', LAMA_HONOR); sfx.honor(naik);
  }
  private kilas(e: HTMLElement, kelas: string, ms: number) {
    e.classList.add(kelas); clearTimeout(this.jam.get(e)); this.jam.set(e, setTimeout(() => e.classList.remove(kelas), ms));
  }
  private jam = new Map<HTMLElement, ReturnType<typeof setTimeout>>();
  /** Tampilkan semua bagian HUD sebentar, walau sedang minimal. */
  intip(detik = 4) { this.kilas($('hud'), 'intip', detik * 1000); }
  tersimpan() { this.kilas($('tersimpan'), 'on', 1600); }
  /** Hari cerita terakhir, untuk HUD bertahap. */ private hari = 1;
  status(s: GameState) {
    if (s.day !== this.hari) { this.hari = s.day; $('hud').classList.toggle('minimal', hudMinimal(setelan, s.day)); }
    const set = (e: Element, t: string) => { if (e.textContent === t) return false; e.textContent = t; return true; };
    // selama adegan dan layar gelap perubahannya ditahan, supaya munculnya tidak terlewat
    const pojok = [[$('quest'), LAMA_TUGAS], [$('money'), LAMA_UANG]] as const;
    if (this.adegan || this.busyFade) { for (const [e] of pojok) if (e.classList.contains('baru')) { e.classList.remove('baru'); this.tertunda.add(e); } } // yang sedang tampil saat adegannya mulai diulang sesudahnya
    else { for (const [e, ms] of pojok) if (this.tertunda.delete(e)) this.kilas(e, 'baru', ms); const q = ringkas(s), a = set($('quest').children[0], q.judul), b = set($('quest').children[1], q.tugas); if (a || b) this.kilas($('quest'), 'baru', LAMA_TUGAS); this.uang(s.money); }
    const h = Math.floor(s.hour), m = Math.floor((s.hour % 1) * 6) * 10;
    set($('clock'), `${String(h).padStart(2, '0')}.${String(m).padStart(2, '0')}`); $('clock').className = s.hour >= 17.5 ? 'late' : this.jamMakan ? 'tampak' : ''; this.badan(s);
    // uangnya tampil selama ada yang bisa dibeli atau dijual
    $('money').classList.toggle('tampak', (!!this.tawaran && PENJUAL.test(this.tawaran)) || !!this.choices?.some((c) => c.text.includes('Rp')));
    const bag = [s.garam && 'Garam', s.ikan && `Ikan ${s.ikan.length}`, s.kepiting && `Yuyu ${s.kepiting}`, s.kelereng && `Kelereng ${s.kelereng}`, s.jagung && `Jagung ${s.jagung}`, s.bekal.length && `Jajan ${s.bekal.length}`, s.mainan && 'Mobil balap'].filter(Boolean).join(' · ');
    set($('bag'), bag); $('bag').hidden = !bag;
  }

  private tertunda = new Set<HTMLElement>(); private uangLalu = -1; private beda = 0;
  /** Uang sekarang, dan di bawahnya perubahan yang baru terjadi. */
  private uang(n: number) {
    if (n === this.uangLalu) return; const m = $('money'), awal = this.uangLalu < 0; this.beda = awal ? 0 : (m.classList.contains('baru') ? this.beda : 0) + n - this.uangLalu; this.uangLalu = n;
    m.children[0].textContent = rupiah(n); m.children[1].textContent = this.beda ? `${this.beda > 0 ? '+' : '-'}${rupiah(Math.abs(this.beda))}` : ''; m.classList.toggle('kurang', this.beda < 0); if (!awal) this.kilas(m, 'baru', LAMA_UANG);
  }
  /** Ikon perut dan tenaga tetap terlihat selama sedang dikenalkan. */
  kenalkan(...on: boolean[]) { on.forEach((v, i) => $('badan').children[i].classList.toggle('tampak', v)); }
  private isiBadan = [-1, -1, -1]; /** Jam makan dan sedang di rumah: jamnya ikut tampil. */ jamMakan = false;
  private badan(s: GameState) {
    const ada = adaSenang(s); ($('badan').children[2] as HTMLElement).hidden = !ada; if (!ada) this.isiBadan[2] = -2;
    [s.perut, s.tenaga, ...(ada ? [s.senang] : [])].forEach((v, i) => {
      const e = $('badan').children[i] as HTMLElement, n = Math.round(v * 100), lama = this.isiBadan[i]; if (n === lama) return; this.isiBadan[i] = n;
      e.style.setProperty('--isi', `${n}%`); e.classList.toggle('rendah', i < 2 && v <= RENDAH); e.classList.toggle('sepi', i === 2 && suasana(s) === 'habis'); e.setAttribute('aria-label', `${NAMA_BADAN[i]} ${n} persen`);
      // senang berubah pelan, jadi hanya tampil saat pertama kali ada, saat melonjak, dan saat melewati seperempatnya
      if (i === 2) { if (lama === -2 || (lama >= 0 && (Math.abs(n - lama) >= 4 || Math.floor(n / 25) !== Math.floor(lama / 25)))) this.kilas(e, 'baru', 6000); return; }
      // tenaga tampil selama berubah; perut berkurang terus, jadi hanya tampil saat terisi atau saat turun melewati seperempat, setengah, dan tiga perempat
      if (lama >= 0 && (i || n > lama || Math.floor(n / 25) !== Math.floor(lama / 25))) this.kilas(e, 'baru', i ? 2500 : 6000);
    });
  }

  private besar: HTMLCanvasElement | null = null;
  /** Gambar peta yang sama dengan minimap, lebih tajam untuk peta besar. */
  get petaBesar() { if (!this.besar) this.drawBase((this.besar = document.createElement('canvas')), 5); return this.besar!; }
  private drawBase(c = this.base, SC = SKALA) {
    const T = L.TERRAIN, g = c.getContext('2d')!;
    c.width = (T.maxX - T.minX) * SC; c.height = (T.maxZ - T.minZ) * SC;
    g.scale(SC, SC); g.translate(-T.minX, -T.minZ);
    const r = (x: number, z: number, w: number, d: number, f: string) => { g.fillStyle = f; g.fillRect(x - w / 2, z - d / 2, w, d); };
    r(110, 0, 600, 400, '#86c653'); r(L.PASAR.x, L.PASAR.z, L.PASAR.hw * 2, L.PASAR.hd * 2, '#d8bd8a');
    g.strokeStyle = '#4bb7d8'; g.lineWidth = 13; g.beginPath(); for (let z = -130; z <= 130; z += 4) g.lineTo(L.riverX(z), z); g.stroke();
    for (const p of L.PADDIES) for (let i = 0; i < p.nx; i++) for (let j = 0; j < p.nz; j++) r(p.x0 + i * 14 + 7.5, p.z0 + j * 14 + 7.5, 12.6, 12.6, '#c5dc58');
    g.fillStyle = '#c5dc58'; for (const h of L.HAMPARAN) { g.beginPath(); h.forEach(([x, z]) => g.lineTo(x, z)); g.fill(); }
    g.fillStyle = '#8fc9c9'; for (const q of L.PETAK_BERAIR) for (const t of q.titik) g.fillRect(t.x - 0.5, t.z - 0.5, 1, 1);
    g.strokeStyle = '#4bb7d8'; g.lineWidth = 2; g.beginPath(); L.SALURAN.x.forEach((x, i) => g.lineTo(x, L.SALURAN.z[i])); g.stroke();
    r(L.FIELD.x, L.FIELD.z, 54, 38, '#b5d971');
    g.lineCap = g.lineJoin = 'round';
    for (const j of [...L.JALUR].sort((a, b) => L.TINGGI_JALAN[a.jenis] - L.TINGGI_JALAN[b.jenis])) {
      g.strokeStyle = j.jenis === 'aspal' ? '#6a6f78' : j.jenis === 'paving' ? '#cfc8b8' : '#e3cfa8'; g.lineWidth = Math.max(j.lebar, 2.4);
      g.beginPath(); j.x.forEach((x, i) => g.lineTo(x, j.z[i])); g.stroke();
    }
    for (const s of L.ROADS) r(s.x, s.z, s.w, s.d, '#6a6f78');
    const kotak = (t: L.Tapak, f: string) => { g.save(); g.translate(t.x, t.z); g.rotate(-t.rot); g.fillStyle = f; g.fillRect(-t.w / 2, -t.d / 2, t.w, t.d); g.restore(); };
    r(72, 0, 24, 8, '#a9adb3');
    for (const h of L.HOUSES) kotak(h, h.kind === 'rumah' ? '#d9382e' : '#c4552f');
    kotak(L.TEMPAT.rental, '#4a55b8'); /* warung, pos, markas, benteng, dan dermaga menyusul sesudah misinya: bangunanTerbuka */ for (const q of Object.values(L.PUSAT)) kotak(q, q === L.SEKOLAH ? '#b8443a' : '#e9e2d2'); kotak(L.TEMPAT.musala, '#2f9e6b'); for (const [x, z] of [[244, -25], [244, -36.4], [281, -24], [282, -40], [244, -52], [280, -58]]) r(x, z, 24, 5, '#d9762e');
  }
  map(x: number, z: number, yaw: number, target: L.P2 | null, penanda: L.P2 | null, sepeda: L.P2 | null, tamat: Record<string, unknown>) {
    // digambar serapat layarnya, supaya tidak buram di HP; angkanya tetap dalam kotak 180 x 180
    const c = $<HTMLCanvasElement>('map'), R = Math.min(devicePixelRatio || 1, 2), g = c.getContext('2d')!, k = 1.35, T = L.TERRAIN; if (c.width !== Math.round(180 * R)) c.width = c.height = Math.round(180 * R);
    g.setTransform(R, 0, 0, R, 0, 0); g.fillStyle = '#86c653'; g.fillRect(0, 0, 180, 180);
    g.drawImage(this.base, 90 - (x - T.minX) * k, 90 - (z - T.minZ) * k, (this.base.width * k) / SKALA, (this.base.height * k) / SKALA);
    g.save(); g.transform(k, 0, 0, k, 90 - x * k, 90 - z * k); bangunanTerbuka(g, tamat); g.restore(); hurufUtara(g, 90, 90, layar.sentuh ? 77 : 79, layar.sentuh ? 21 : 17); // di HP petanya separuh lebih kecil
    for (const [p, jenis] of [[sepeda, 'sepeda'], [penanda, 'penanda'], [target, 'tujuan']] as const) if (p) {
      let dx = (p.x - x) * k, dz = (p.z - z) * k; const d = Math.hypot(dx, dz);
      if (d > 60) { dx *= 60 / d; dz *= 60 / d; } // di dalam huruf utara
      if (jenis === 'sepeda') tandaSepeda(g, 90 + dx, 90 + dz); else tanda(g, 90 + dx, 90 + dz, jenis);
    }
    panah(g, 90, 90, yaw);
  }
}
