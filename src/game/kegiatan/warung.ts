import * as THREE from 'three';
import { sfx } from '../../core/audio';
import { wrap } from '../../actors/player';
import { PLACES, TEMPAT, diTapak, walkHeight } from '../../world/layout';
import { rupiah } from '../state';
import { geser, tindakan } from '../timbangan';
import { ANTRE, kelebihan, kembalian, mintaBarang } from '../lakonHari2';
import { berdiri } from './benda';
import type { Buat } from './jenis';

const W = TEMPAT.warung, DEPAN = PLACES.warung, TOPLES = diTapak(W, 0.95, 1.85);
/** Menjaga warung sendirian: ambilkan barangnya, hitung kembaliannya. Pembeli terakhir uangnya kelebihan. Semuanya cutscene yang disambung dengan pilihan. */
export const jaga: Buat = (d, usai) => {
  const p = d.player; if (p.riding) p.toggleBike();
  const nomor = (j?: string) => Number(j?.slice(1) ?? 0);
  const layani = (i: number): void => { const q = ANTRE[i]; q ? minta(i) : usai('kembalikan'); };
  const minta = (i: number, lagi = false): void => { const q = ANTRE[i]; d.lakon(mintaBarang(q, lagi), (j) => (nomor(j) !== q.benar ? minta(i, true) : q.kembali ? hitung(i) : lebih(i)), q.barang.map(([t], k) => [`b${k}`, t])); };
  const hitung = (i: number, lagi = false): void => { const q = ANTRE[i]; d.lakon(kembalian(q, lagi), (j) => (q.kembali![nomor(j)] === q.uang - q.harga ? layani(i + 1) : hitung(i, true)), q.kembali!.map((k, n) => [`k${n}`, rupiah(k)])); };
  const lebih = (i: number) => d.lakon(kelebihan(ANTRE[i]), (j) => {
    if (j === 'simpan') { tindakan(d.s, 'simpanUang'); geser(d.s, -2); d.s.money += 500; } else { tindakan(d.s, 'kembalikanUang'); geser(d.s, 2); }
    usai(j === 'simpan' ? 'simpan' : 'kembalikan');
  }, [['kembalikan', 'Panggil dan kembalikan'], ['simpan', 'Diam saja, masukkan ke saku']]);
  layani(0);
  return { bebas: false, update() {}, tutup() { d.pamitkan('Pembeli'); p.teleport(DEPAN.x, DEPAN.z); p.yaw = W.rot + Math.PI; d.input.yaw = W.rot + 0.35; } };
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
