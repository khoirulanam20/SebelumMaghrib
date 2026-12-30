import * as THREE from 'three';
import { sfx } from '../../core/audio';
import type { Look } from '../../actors/character';
import { wrap } from '../../actors/player';
import { WARGA } from '../../actors/warga';
import { PLACES, TEMPAT, diTapak, walkHeight } from '../../world/layout';
import { rupiah } from '../state';
import { geser, tindakan } from '../timbangan';
import type { Kata } from '../misi';
import { berdiri } from './benda';
import type { Buat, Orang } from './jenis';

const W = TEMPAT.warung, DEPAN = PLACES.warung, MUKA = diTapak(W, 0.72, 2.2), TOPLES = diTapak(W, 0.95, 1.85);
interface Pembeli { look: Look; minta: string; barang: string[]; benar: number; salah: string; harga: number; uang: number; kembali?: number[]; pas?: string }
const ANTRE: Pembeli[] = [
  { look: WARGA.anakKecil, minta: 'Bang, permen susu tiga. Ini uangku.', barang: ['Permen susu tiga', 'Kerupuk satu', 'Obat nyamuk'], benar: 0, salah: 'Itu bukan permen, Bang...', harga: 300, uang: 500, kembali: [100, 200, 500], pas: 'Makasih, Bang! Abang cucunya Mbah, ya?' },
  { look: WARGA.bapak, minta: 'Kopi sachet dua, Le. Uangnya seribu, ya.', barang: ['Teh celup', 'Kopi sachet dua', 'Gula setengah kilo'], benar: 1, salah: 'Lho, saya mintanya kopi. Buat ronda ini.', harga: 600, uang: 1000, kembali: [600, 300, 400], pas: 'Pinter ngitungnya. Salam buat Mbahmu.' },
  { look: WARGA.ibuPasar, minta: 'Beli gula setengah kilo, Dek. Ini uangnya.', barang: ['Garam sebungkus', 'Tepung setengah kilo', 'Gula setengah kilo'], benar: 2, salah: 'Bukan yang itu, Dek. Gula.', harga: 2500, uang: 3000 },
];
/** Menjaga warung sendirian: ambilkan barangnya, hitung kembaliannya. Pembeli terakhir uangnya kelebihan. */
export const jaga: Buat = (d, usai) => {
  const p = d.player, h = d.hud, datang = diTapak(W, 1.6, 9), balik = diTapak(W, -5, 8.5), kabur = diTapak(W, 0.02, 0.3); let n: Orang | null = null, ke = -1, jeda = 0.8, bicara = false, pulang = false;
  if (p.riding) p.toggleBike(); p.teleport(kabur.x, kabur.z); berdiri(p, kabur.x, kabur.z, W.rot);
  const pergi = () => { n!.ke = balik; pulang = true; bicara = false; jeda = 2.2; }, kata = (u: Kata[], lalu: () => void) => h.say(u, lalu);
  const hitung = (q: Pembeli) => h.ask('', `Uangnya ${rupiah(q.uang)}, belanjanya ${rupiah(q.harga)}. Kembaliannya berapa?`, q.kembali!.map((k) => ({ text: rupiah(k), run: () => {
    if (k === q.uang - q.harga) { sfx.coin(); return kata([['Pembeli', q.pas!]], pergi); }
    sfx.fail(); kata([['Pembeli', k > q.uang - q.harga ? 'Eh, kebanyakan ini. Hitung lagi coba.' : 'Kayaknya kurang, deh. Coba hitung lagi.']], () => hitung(q));
  } })));
  const lebih = () => h.ask('', 'Ibu itu sudah berbalik. Harganya Rp2.500, tapi uang di tanganmu Rp3.000. Kelebihan Rp500.', [
    { text: 'Panggil dan kembalikan', run: () => { tindakan(d.s, 'kembalikanUang'); geser(d.s, 2); kata([['Farel', 'Bu, ini uangnya kelebihan lima ratus.'], ['Pembeli', 'Eh, jujur banget. Makasih, ya, Nak.']], () => { pergi(); hasil = 'kembalikan'; }); } },
    { text: 'Diam saja, masukkan ke saku', run: () => { tindakan(d.s, 'simpanUang'); geser(d.s, -2); d.s.money += 500; kata([['Farel', 'Lima ratus... nggak ada yang lihat, kan?']], () => { pergi(); hasil = 'simpan'; }); } },
  ]);
  const ambilkan = (q: Pembeli) => h.ask('', 'Ambilkan yang mana?', q.barang.map((b, i) => ({ text: b, run: () => { if (i !== q.benar) { sfx.fail(); return kata([['Pembeli', q.salah]], () => ambilkan(q)); } sfx.tabur(); q.kembali ? hitung(q) : lebih(); } })));
  let hasil = '';
  return {
    bebas: false, terus: true,
    update(dt) {
      if (h.pembicara) return;
      if (pulang) { if ((jeda -= dt) > 0) return; d.pamitkan('Pembeli'); n = null; pulang = false; jeda = 0.7; if (hasil) return usai(hasil); }
      if (!n) { if ((jeda -= dt) > 0) return; ke++; n = d.tamu('Pembeli', ANTRE[ke].look, datang, W.rot + Math.PI); n.patuh = true; n.ke = MUKA; return; }
      if (!bicara && !n.ke) { bicara = true; n.yaw = Math.atan2(p.pos.x - n.x, p.pos.z - n.z); const q = ANTRE[ke]; kata([['Pembeli', q.minta]], () => ambilkan(q)); }
    },
    akhir() { berdiri(p, kabur.x, kabur.z, W.rot); },
    kamera(c, lihat) { // dari balik meja, di atas bahu Farel
      const q = diTapak(W, 0.68, -1.0), t = diTapak(W, 0.5, 2.6), y = walkHeight(kabur.x, kabur.z); c.position.set(q.x, y + 1.72, q.z); lihat.set(t.x, y + 0.85, t.z); return true;
    },
    tutup() { d.pamitkan('Pembeli'); p.teleport(DEPAN.x, DEPAN.z); p.yaw = W.rot + Math.PI; d.input.yaw = W.rot + 0.35; },
  };
};

/** Tantangan Rangga: permen di toples, Mbah di depan rak. Tahan tombol hanya selagi Mbah menunduk. */
export const permen: Buat = (d, usai) => {
  const p = d.player, h = d.hud, m = d.orang('Mbah')!, HARGA = 500; let mode: 'pilih' | 'intai' | 'selesai' = 'pilih', isi = 0, t = 0, lihat = false, ganti = 0, ingat = 0, bunyi = 0;
  if (p.riding) p.toggleBike(); m.patuh = true; const biasa = m.yaw, sibuk = biasa + 2.5;
  const akhiri = (hasil: string, n: number) => { mode = 'selesai'; h.ukur(null); h.prompt(null); geser(d.s, n); usai(hasil); };
  const tanya = () => {
    mode = 'pilih'; h.ukur(null); h.prompt(null);
    h.ask('', 'Toples permen susu ada di ujung meja. Mbah sedang menata rak, membelakangimu. Di markas, Rangga menunggu.', [
      { text: 'Ambil diam-diam', run: () => { mode = 'intai'; isi = 0; t = 0; ganti = 1.6; lihat = false; } },
      ...(d.s.money >= HARGA ? [{ text: `Ambil, tapi selipkan ${rupiah(HARGA)} di bawah toples`, run: () => { d.s.money -= HARGA; sfx.coin(); h.say([['Farel', 'Uangnya kutaruh di sini. Yang penting mereka nggak tahu.']], () => akhiri('bayar', -4)); } }] : []),
      { text: 'Nggak jadi. Ini warung Mbah', run: () => h.say([['', 'Mbah menoleh dan tersenyum. Kamu balas senyum, lalu mundur pelan-pelan.']], () => akhiri('tolak', 8)) },
    ]);
  };
  tanya();
  return {
    bebas: false, terus: true,
    update(dt) {
      const mau = mode === 'intai' && lihat ? Math.atan2(p.pos.x - m.x, p.pos.z - m.z) : mode === 'selesai' ? biasa : sibuk; m.yaw += wrap(mau - m.yaw) * Math.min(1, dt * 6);
      if (mode !== 'intai' || h.pembicara) return;
      t += dt; const tahan = d.input.held('interaksi');
      // sebelum menoleh, Mbah berhenti bergerak dan berdeham dulu: ada waktu melepas tombol
      if (t > ganti && !lihat && !ingat) { ingat = t + 0.75; h.gumam('', 'Mbah berhenti menata rak...', 1.3); }
      if (ingat && t > ingat) { ingat = 0; lihat = true; ganti = t + 1.5 + Math.random() * 0.8; }
      else if (lihat && t > ganti) { lihat = false; ganti = t + 1.5 + Math.random() * 1.6; }
      if (tahan && !lihat) { isi += dt / 3.4; if ((bunyi -= dt) < 0) { bunyi = 0.45; sfx.kelereng(0.05); } }
      h.ukur(isi, lihat ? 'Mbah melihat ke arahmu' : 'Tahan untuk meraih permen'); h.prompt(lihat ? 'Lepas dulu!' : 'Tahan: raih permen');
      if (tahan && lihat && t - (ganti - 2.3) > 0.9) { h.ukur(null); h.prompt(null); mode = 'pilih'; sfx.fail(); return h.say([['Mbah', 'Mau jajan apa, Le?'], ['', 'Tanganmu buru-buru pindah ke kaleng kerupuk. Mbah tidak curiga sama sekali. Itu malah lebih nggak enak.']], tanya); }
      if (isi >= 1) { mode = 'selesai'; h.ukur(null); h.prompt(null); h.say([['Farel', 'Maaf ya, Mbah... satu genggam aja.']], () => akhiri('ambil', -8)); }
    },
    akhir() {
      berdiri(p, TOPLES.x, TOPLES.z, W.rot + Math.PI);
      if (mode === 'intai' && isi > 0 && !lihat) p.char.lengan('R', -1.35 - Math.min(1, isi) * 0.45, -0.12, -0.3);
    },
    kamera(c, arah, dt) {
      const a = diTapak(W, 2.5, 3.9), b = diTapak(W, 0.75, 0.6), y = walkHeight(DEPAN.x, DEPAN.z), k = Math.min(1, dt * 4); c.position.lerp(new THREE.Vector3(a.x, y + 1.55, a.z), k); arah.lerp(new THREE.Vector3(b.x, y + 1.15, b.z), k); return true;
    },
    tutup() { m.patuh = false; m.yaw = biasa; h.ukur(null); h.prompt(null); },
  };
};
