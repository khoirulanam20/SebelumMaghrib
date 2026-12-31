import * as THREE from 'three';
import { sfx } from '../../core/audio';
import { wrap } from '../../actors/player';
import { PLACES, TEMPAT, diTapak, walkHeight } from '../../world/layout';
import { rupiah } from '../state';
import { catatKabar } from '../kabar';
import { geser, tindakan } from '../timbangan';
import { ANTRE, kelebihan, kembalian, mintaBarang } from '../lakonHari2';
import { DEPAN_TOPLES, depanToples, ketahuan, segenggam } from '../lakonHari4';
import type { Lakon } from '../sutradara';
import { berdiri } from './benda';
import type { Buat } from './jenis';

const W = TEMPAT.warung, DEPAN = PLACES.warung, TOPLES = DEPAN_TOPLES;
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

/** Tantangan Rangga: permen di toples, Mbah di depan rak. Memilihnya lewat cutscene; mengambilnya dimainkan: tahan tombol hanya selagi Mbah menunduk. */
export const permen: Buat = (d, usai) => {
  const p = d.player, h = d.hud, m = d.orang('Mbah')!, HARGA = 500; let main = false, isi = 0, t = 0, lihat = false, ganti = 0, ingat = 0, bunyi = 0;
  if (p.riding) p.toggleBike(); m.patuh = true; const biasa = m.yaw, sibuk = biasa + 2.5;
  const akhiri = (hasil: string, n: number) => { geser(d.s, n); usai(hasil); };
  const tanya = (l: Lakon) => d.lakon(l, (j) => {
    if (j === 'bayar') { d.s.money -= HARGA; return akhiri('bayar', -4); } if (j !== 'ambil') return akhiri('tolak', 8);
    main = true; isi = t = ingat = 0; ganti = 1.6; lihat = false; d.input.yaw = W.rot + 0.35;
  }, [['ambil', 'Ambil diam-diam'], ...(d.s.money >= HARGA ? [['bayar', `Ambil, tapi selipkan ${rupiah(HARGA)} di bawah toples`] as [string, string]] : []), ['tolak', 'Nggak jadi. Ini warung Mbah']]);
  tanya(depanToples);
  return {
    bebas: false, terus: true,
    update(dt) {
      if (!main) return; const mau = lihat ? Math.atan2(p.pos.x - m.x, p.pos.z - m.z) : sibuk; m.yaw += wrap(mau - m.yaw) * Math.min(1, dt * 6);
      t += dt; const tahan = d.input.held('interaksi');
      // sebelum menoleh, Mbah berhenti bergerak dulu: ada waktu melepas tombol
      if (t > ganti && !lihat && !ingat) ingat = t + 0.75;
      if (ingat && t > ingat) { ingat = 0; lihat = true; ganti = t + 1.5 + Math.random() * 0.8; }
      if (lihat && t > ganti) { lihat = false; ganti = t + 1.5 + Math.random() * 1.6; }
      if (tahan && !lihat) { isi += dt / 3.4; if ((bunyi -= dt) < 0) { bunyi = 0.45; sfx.kelereng(0.05); } }
      h.ukur(isi, lihat ? 'Mbah melihat ke arahmu' : ingat ? 'Mbah berhenti menata rak...' : 'Tahan untuk meraih permen'); h.prompt(lihat || ingat ? 'Lepas dulu!' : 'Tahan: raih permen');
      if ((tahan && lihat && t - (ganti - 2.3) > 0.9) || isi >= 1) { main = false; h.ukur(null); h.prompt(null); m.yaw = isi >= 1 ? sibuk : m.yaw; if (isi >= 1) { const ada = d.saksi(); catatKabar(d.s, 'markas', 'geng', ada); d.lakon(segenggam, () => { akhiri('ambil', -8); if (ada.length) h.toast('Ada yang melihatmu mengambil permen', 4); }); } else { sfx.fail(); tanya(ketahuan); } }
    },
    akhir() {
      if (!main) return; berdiri(p, TOPLES.x, TOPLES.z, W.rot + Math.PI);
      if (isi > 0 && !lihat) p.char.lengan('R', -1.35 - Math.min(1, isi) * 0.45, -0.12, -0.3);
    },
    kamera(c, arah, dt) {
      if (!main) return false; const a = diTapak(W, 2.5, 3.9), b = diTapak(W, 0.75, 0.6), y = walkHeight(DEPAN.x, DEPAN.z), k = Math.min(1, dt * 4); c.position.lerp(new THREE.Vector3(a.x, y + 1.55, a.z), k); arah.lerp(new THREE.Vector3(b.x, y + 1.15, b.z), k); return true;
    },
    tutup() { m.patuh = false; m.yaw = biasa; h.ukur(null); h.prompt(null); },
  };
};
