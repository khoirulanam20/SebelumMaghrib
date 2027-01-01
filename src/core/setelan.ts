import { KUALITAS, rapikan, type Khusus, type Tingkat } from '../render/kualitas';

// Setelan pemain, disimpan terpisah dari progres supaya berlaku untuk semua kaleng.
export type Aksi = 'maju' | 'mundur' | 'kiri' | 'kanan' | 'lari' | 'lompat' | 'interaksi' | 'putarKiri' | 'putarKanan' | 'peta' | 'buku' | 'tas' | 'mainan' | 'berhenti' | 'jeda';
/** Otomatis = mulai dari sedang, lalu turun sendiri kalau game lambat. */
export type Grafis = 'otomatis' | Tingkat;
/** Otomatis = gambarnya sedikit diperkecil kalau fps di bawah target. Angka = pengali ukuran gambar yang tetap. */
export type Tajam = 'otomatis' | 1 | 0.85 | 0.7 | 0.5;
export interface Setelan {
  volume: number; efek: number; suasana: number; dialog: number; /** Jingle di layar memuat dan menu awal. */ musik: number;
  grafis: Grafis; /** Yang diubah sendiri dari tingkat di `grafis`. Selalu kosong saat otomatis. */ khusus: Khusus; ketajaman: Tajam; /** Fps yang dijaga ketajaman otomatis. Bukan batas. */ targetFps: 30 | 60 | 120;
  sensitivitas: number; balikY: boolean;
  teks: number; hud: 'bertahap' | 'lengkap' | 'minimal'; /** Peta kecil tampil. */ petaKecil: boolean; fps: boolean; /** Tampilan HUD terakhir yang sudah dikenal pemain. */ tampilan: number; /** Buku Tulis memakai huruf biasa, bukan tulisan tangan. */ bukuPolos: boolean;
  tombol: Record<Aksi, string>;
}
export const NAMA_AKSI: Record<Aksi, string> = {
  maju: 'Maju', mundur: 'Mundur', kiri: 'Kiri', kanan: 'Kanan', lari: 'Lari', lompat: 'Lompat',
  interaksi: 'Interaksi', putarKiri: 'Putar kamera kiri', putarKanan: 'Putar kamera kanan', peta: 'Peta', buku: 'Buku Tulis', tas: 'Tas', mainan: 'Roda Mainan', berhenti: 'Berhenti main (tahan)', jeda: 'Jeda',
};
/** 2 = pojok atas yang bersih. 3 = HUD bertahap: lengkap selama hari 1, lalu minimal. Setelan dari sebelum ini dipindahkan satu kali, kecuali HUD Lengkap yang dipilih sendiri sesudah versi 2. */
const TAMPILAN = 3;
export const BAWAAN: Setelan = {
  volume: 0.8, efek: 1, suasana: 1, dialog: 1, musik: 0.8, grafis: 'otomatis', khusus: {}, ketajaman: 'otomatis', targetFps: 60, sensitivitas: 1, balikY: false, teks: 1, hud: 'bertahap', petaKecil: true, fps: false, tampilan: TAMPILAN, bukuPolos: false,
  tombol: { maju: 'KeyW', mundur: 'KeyS', kiri: 'KeyA', kanan: 'KeyD', lari: 'ShiftLeft', lompat: 'Space', interaksi: 'KeyE', putarKiri: 'KeyQ', putarKanan: 'KeyR', peta: 'KeyM', buku: 'KeyB', tas: 'KeyT', mainan: 'Tab', berhenti: 'KeyX', jeda: 'KeyP' },
};
export const UKURAN_TEKS = [1, 1.15, 1.3];

const KUNCI = 'bocil.setelan';
const AKSI = Object.keys(NAMA_AKSI) as Aksi[];
/** Tombol yang boleh dipasang. Panah, Enter, Esc, dan angka punya fungsi tetap; Ctrl, Alt, dan F1-F12 milik browser. */
export const bolehDipakai = (kode: string) => /^(Key[A-Z]|Space|Tab|ShiftLeft|Comma|Period|Slash|Semicolon|Quote|BracketLeft|BracketRight|Backslash|Minus|Equal|Backquote|CapsLock)$/.test(kode);

/** HUD yang sedang berlaku: yang bertahap mengikuti hari ceritanya. */
export const hudMinimal = (s: Setelan, hari: number) => s.hud === 'minimal' || (s.hud === 'bertahap' && hari > 1);

/** `ya` = pemain lama baru saja dipindahkan dari HUD Lengkap, jadi perlu diberi tahu. */
export const dipindahkan = { ya: false };
export function bacaSetelan(): Setelan {
  dipindahkan.ya = false;
  const s: Setelan = { ...BAWAAN, tombol: { ...BAWAAN.tombol } };
  let d: Partial<Setelan> | null = null;
  try { d = JSON.parse(localStorage.getItem(KUNCI) ?? 'null'); } catch { /* pakai bawaan */ }
  if (!d || typeof d !== 'object') {
    try { dipindahkan.ya = [1, 2, 3].some((k) => localStorage.getItem(`bocil.kaleng.${k}`) !== null); localStorage.setItem(KUNCI, JSON.stringify(s)); } catch { /* pakai bawaan */ }
    return s;
  }
  const angka = (v: unknown, lama: number, min: number, max: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : lama);
  s.volume = angka(d.volume, s.volume, 0, 1); s.efek = angka(d.efek, s.efek, 0, 1); s.suasana = angka(d.suasana, s.suasana, 0, 1); s.dialog = angka(d.dialog, s.dialog, 0, 1); s.musik = angka(d.musik, s.musik, 0, 1); s.sensitivitas = angka(d.sensitivitas, s.sensitivitas, 0.2, 3);
  if (typeof d.grafis === 'string' && (d.grafis === 'otomatis' || Object.hasOwn(KUALITAS, d.grafis))) s.grafis = d.grafis;
  s.khusus = s.grafis === 'otomatis' ? {} : rapikan(s.grafis, d.khusus);
  if ((['otomatis', 1, 0.85, 0.7, 0.5] as unknown[]).includes(d.ketajaman)) s.ketajaman = d.ketajaman!; if (d.targetFps === 30 || d.targetFps === 60 || d.targetFps === 120) s.targetFps = d.targetFps;
  if (UKURAN_TEKS.includes(d.teks!)) s.teks = d.teks!;
  s.hud = d.hud === 'minimal' || d.hud === 'bertahap' ? d.hud : 'lengkap'; s.petaKecil = typeof d.petaKecil === 'boolean' ? d.petaKecil : s.hud === 'lengkap'; // HUD minimal yang lama memang tanpa peta
  const lama = d.tampilan !== TAMPILAN; if (lama && !(d.tampilan === 2 && s.hud === 'lengkap')) { dipindahkan.ya = s.hud === 'lengkap'; s.hud = 'bertahap'; } s.tampilan = TAMPILAN;
  s.balikY = d.balikY === true; s.bukuPolos = d.bukuPolos === true; if (typeof d.fps === 'boolean') s.fps = d.fps;
  const t = { ...s.tombol }, baru: Aksi[] = [];
  for (const a of AKSI) { const k = d.tombol?.[a]; if (typeof k === 'string' && bolehDipakai(k)) t[a] = k; else baru.push(a); }
  // aksi yang belum ada di setelan lama tidak boleh merebut tombol pilihan pemain: cari huruf yang masih kosong
  for (const a of baru) if (AKSI.some((b) => b !== a && t[b] === t[a])) t[a] = [...'NBGHJKLTYUIOZXCV'].map((h) => `Key${h}`).find((k) => !Object.values(t).includes(k)) ?? t[a];
  if (new Set(Object.values(t)).size === AKSI.length) s.tombol = t; // satu tombol untuk dua aksi: kembali ke bawaan
  if (lama) try { localStorage.setItem(KUNCI, JSON.stringify(s)); } catch { /* dipindahkan lagi lain kali */ }
  return s;
}

export const setelan = bacaSetelan();
const pendengar: ((s: Setelan) => void)[] = [];
/** Cara main sekarang: `sentuh` menyala saat layar disentuh, dan mati saat keyboard atau mouse dipakai (input.ts). */
export const layar = { sentuh: false };
/** Ganti cara main. Yang mengikuti setelan ikut diberi tahu, karena tulisan tombolnya berganti. */
export function aturSentuh(v: boolean) {
  if (v === layar.sentuh) return; layar.sentuh = v;
  document.documentElement.classList.toggle('sentuh', v); for (const fn of pendengar) fn(setelan);
}
/** Jalankan sekarang dan setiap kali setelan berubah. */
export function ikuti(fn: (s: Setelan) => void) { pendengar.push(fn); fn(setelan); }
export function ubah(d: Partial<Setelan>) {
  Object.assign(setelan, d);
  try { localStorage.setItem(KUNCI, JSON.stringify(setelan)); } catch { /* tetap berlaku sampai halaman ditutup */ }
  for (const fn of pendengar) fn(setelan);
}
/** Pasang tombol baru. Kalau sudah dipakai aksi lain, keduanya bertukar. */
export function pasangTombol(aksi: Aksi, kode: string) {
  const t = { ...setelan.tombol }, lain = AKSI.find((a) => t[a] === kode);
  if (lain) t[lain] = t[aksi];
  t[aksi] = kode; ubah({ tombol: t });
}

const TULISAN: Record<string, string> = { Space: 'Spasi', ShiftLeft: 'Shift', Comma: ',', Period: '.', Slash: '/', Semicolon: ';', Quote: "'", BracketLeft: '[', BracketRight: ']', Backslash: '\\', Minus: '-', Equal: '=', Backquote: '`', CapsLock: 'Caps Lock' };
export const tulisanTombol = (aksi: Aksi) => { const k = setelan.tombol[aksi]; return TULISAN[k] ?? k.replace('Key', ''); };
/** Tulisan untuk interaksi menurut cara mainnya: tombolnya, atau "Ketuk" di layar sentuh. */
export const tulisanInteraksi = () => (layar.sentuh ? 'Ketuk' : tulisanTombol('interaksi'));
