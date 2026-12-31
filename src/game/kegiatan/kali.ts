import * as THREE from 'three';
import { wrap } from '../../actors/player';
import type { Mood } from '../../actors/wardrobe';
import { mainkan, sfx } from '../../core/audio';
import { layar, tulisanTombol as T } from '../../core/setelan';
import { DERMAGA, PLACES, walkHeight, type P2 } from '../../world/layout';
import { JAM } from '../hari';
import { turunDuduk } from '../mainan';
import { AIR, HADAP_KALI, Pancing } from '../mancing';
import { sedang } from '../misi';
import { Pemeran } from '../pemeran';
import { MENIT_PER_DETIK } from '../state';
import { besarIkan } from '../warungAturan';
import { RAK_JORAN, bertanda } from '../sampingan';
import { serah } from './siMbah';
import { SEKOTAK, muat, ukuranIkan } from '../tas';
import { bersihkan, rakit, silinder } from './benda';
import type { Buat, Kegiatan } from './jenis';
import { tangkap, tangkapan } from './tangkap';

const acak = (a: number, b: number) => a + Math.random() * (b - a), jepit = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
/** Jarak pelampung dari tepi dermaga: lemparan paling pelan dan paling kuat (m). */
const DEKAT = 1.5, JAUH = 5.6;
/** Peluang mendapat ikan dan barang bekas; sisanya umpannya habis tanpa hasil. Lemparan yang jauh menambah peluang ikan. */
const IKAN = 0.5, BEKAS = 0.15, TAMBAH_JAUH = 0.15;
/** Barang yang kadang tersangkut di kail. */
const SAMPAH: [string, () => THREE.Mesh][] = [
  ['Yah, cuma sandal jepit bekas.', () => rakit([[new THREE.CapsuleGeometry(0.045, 0.13, 4, 12).scale(1, 1, 0.22), 0x3d6f9e], [new THREE.TorusGeometry(0.035, 0.007, 5, 12, Math.PI).rotateX(1.1).translate(0, 0.02, 0.012), 0xe8e2d0]])],
  ['Yah, cuma ranting.', () => rakit([[silinder(0.013, 0.007, 0.34, 0, 0, 0, 6), 0x6b4a32], [silinder(0.008, 0.004, 0.15, 0, 0, 0, 5).rotateZ(0.8).translate(0.05, 0.05, 0), 0x6b4a32]])],
  ['Yah, cuma plastik bekas.', () => rakit([[new THREE.SphereGeometry(0.075, 8, 6).scale(1, 1.35, 0.45), 0xd8dde0], [silinder(0.012, 0.03, 0.07, 0, 0.12, 0, 6), 0xc2c9cd]])],
];
type Fase = 'keRak' | 'ambil' | 'keTepi' | 'duduk' | 'umpan' | 'bidik' | 'lempar' | 'tunggu' | 'goyang' | 'sambar' | 'adu' | 'dapat' | 'bekas' | 'bangun' | 'pulang' | 'taruh';
const DI_AIR: Fase[] = ['bidik', 'lempar', 'tunggu', 'goyang', 'sambar', 'adu', 'dapat', 'bekas'];

/** Mancing di dermaga. Farel mengambil joran dari rak, duduk di tepi, memasang cacing, lalu melempar: tombol ditahan untuk mengatur jauhnya.
 * Umpannya bisa cuma digoyang, disambar, atau habis tanpa hasil. Yang tersambar masih harus ditarik: ditahan saat ikannya lemah, dilepas saat ia melawan.
 * Di misi selesai setelah ikan pertama. Di luar misi berlanjut sampai pemain berjalan pergi, plastiknya penuh, atau harinya sudah sore. */
export const pancing: Buat = (d, usai) => {
  const p = d.player, h = d.hud, S = DERMAGA.farel, A = PLACES.mancing, misi = sedang(d.s, 'temanPertama', 'pancing'), /** Joran pemberian Rizky: ikan besar lebih sering menyambar. */ punya = !misi && bertanda(d.s, 'joranRizky'), rak = d.scene.getObjectByName(punya ? 'joran Rizky' : 'joran pinjaman'), aku = new Pemeran('Farel', p.char, null);
  const UMPAN = new THREE.Vector3(DERMAGA.umpan.x, DERMAGA.h + 0.15, DERMAGA.umpan.z), KAIL = new THREE.Vector3(S.x + 0.27, DERMAGA.h + 0.42, S.z - 0.04), RAK = new THREE.Vector3(punya ? RAK_JORAN.x : DERMAGA.rak.x + 0.08, DERMAGA.h + 0.78, punya ? RAK_JORAN.z : DERMAGA.rak.z); if (punya) serah.dipakai = true;
  const alat = new Pancing(d.scene, punya ? 0x3f7f5a : 0x5a3b2c), pelampung = alat.pelampung, ikan = tangkapan('ikan', 1.6); ikan.visible = false; d.scene.add(ikan); alat.tampak(false);
  let fase: Fase = 'keRak', t = 0, sampai = 9, simpan: Kegiatan | null = null, bekas: { kata: string; m: THREE.Mesh } | null = null, pegang = false, mood: Mood = 'biasa', moodT = 0; const jamAwal = d.s.hour, Q = new THREE.Vector3(S.x + 3, AIR, S.z), dari = new THREE.Vector3(), V = new THREE.Vector3();
  let hasil: 'ikan' | 'bekas' | 'kosong' = 'ikan', besar = 0.55, cium = 0, coba = 0, sial = 0, tenaga = 0, tahan = 0; // yang akan terjadi pada lemparan ini
  let maju = 0, tegang = 0, melawan = false, ganti = 0, naik = 0, samping = 0, henti = 0;
  const pindah = (f: Fase, lama = 9) => { fase = f; t = 0; sampai = lama; }, rasa = (m: Mood, lama = 1.6) => { mood = m; moodT = lama; }, diAir = () => DI_AIR.includes(fase);
  const dekatRizky = () => { const r = d.orang('Rizky'); return !!r && !r.pergi && Math.hypot(r.x - S.x, r.z - S.z) < 5; };
  let ditunjuk = false; const petunjuk = (ya: boolean) => { if (ya === ditunjuk) return; ditunjuk = ya; h.ajar(ya ? [layar.sentuh ? ['Jempol kiri', 'berhenti mancing'] : [`${T('maju')} ${T('kiri')} ${T('mundur')} ${T('kanan')}`, 'berhenti mancing']] : null); };
  /** Farel berjalan sendiri ke titik itu, lalu `lalu`. */
  const jalan = (di: P2, lalu: () => void) => { let k = 0; p.kendali = (dt) => {
    const dx = di.x - p.pos.x, dz = di.z - p.pos.z, l = Math.hypot(dx, dz), v = Math.min(1.7, 0.5 + l * 4); k += dt; if (l < 0.06 || k > 5) { p.kendali = null; p.pos.set(di.x, walkHeight(di.x, di.z), di.z); p.speed = 0; p.pose = 'diam'; p.sync(0); return lalu(); }
    p.pos.x += (dx / l) * Math.min(l, v * dt); p.pos.z += (dz / l) * Math.min(l, v * dt); p.pos.y += (walkHeight(p.pos.x, p.pos.z) - p.pos.y) * Math.min(1, dt * 18); if (l > 0.12) p.yaw += wrap(Math.atan2(dx, dz) - p.yaw) * Math.min(1, dt * 9); p.speed = v; p.pose = v > 0.6 ? 'jalan' : 'diam'; p.sync(dt);
  }; };
  let u = 0, umur = 0;
  /** Badannya dipegang pose duduk sampai `berdiri` lagi. */
  const duduki = (ke: 0 | 1) => { p.kendali = (dt) => {
    umur += dt; u = jepit(u + (ke ? dt : -dt) / 0.9); const g = turunDuduk(u, umur), c = p.char; c.dudukan = g; p.pose = 'duduk'; p.speed = 0; p.yaw += wrap(HADAP_KALI - p.yaw) * Math.min(1, dt * 10);
    p.pos.set(S.x, DERMAGA.h + g.pinggul.y - 0.43, S.z); c.root.position.set(S.x, DERMAGA.h, S.z); c.root.rotation.set(0, p.yaw, 0); c.update(dt, 'duduk', 0);
  }; };
  const berdiri = () => { p.kendali = null; p.terpaku = false; p.char.dudukan = null; p.pos.set(S.x, DERMAGA.h, S.z); p.pose = 'diam'; };
  const pulang = () => { petunjuk(false); h.prompt(null); h.ukur(null); alat.tampak(true, false); alat.lengkung(0); d.temanMancing.tengok = false; pindah('bangun', 0.95); duduki(0); };
  const pasang = () => { alat.tampak(true, false); alat.lengkung(0); h.ukur(null); pindah('umpan', 1.9); };
  /** Hasil lemparan ditentukan saat pelampungnya menyentuh air. Yang belum pernah berhasil di misi, atau sudah sial dua kali, pasti disambar. */
  const undi = () => {
    const pelet = !misi && d.s.umpan > 0; if (pelet) d.s.umpan--; // satu lemparan, satu butir
    const r = Math.random(), i = IKAN + TAMBAH_JAUH * tenaga; hasil = misi || sial >= 2 || r < i ? 'ikan' : r < i + BEKAS ? 'bekas' : 'kosong'; besar = misi ? 0.5 : besarIkan(tenaga, punya ? Math.max(Math.random(), Math.random()) : Math.random(), pelet); cium = hasil === 'bekas' ? 0 : hasil === 'kosong' ? 1 + Math.floor(acak(0, 2)) : misi ? 1 + Math.floor(acak(0, 2)) : Math.floor(acak(0, 4));
    // kadang sebentar, kadang lama; pagi dan sore ikannya lebih lapar
    const lapar = d.s.hour < 9 || d.s.hour > 15.5 ? 0.7 : 1; pindah('tunggu', misi ? acak(2, 4.5) : jepit(1.8 - Math.log(1 - Math.random()) * 4.2, 1.8, 15) * lapar);
  };
  const gagal = (kata: string, umpanHabis = true) => { coba++; sial++; rasa('sedih'); sfx.fail(); h.toast(kata, 2.4); h.ukur(null); d.temanMancing.tengok = false; if (umpanHabis) pasang(); else { alat.lengkung(0); tahan = 0; pindah('bidik'); } };
  const adu = () => { rasa('kaget', 0.7); sfx.splash(); alat.denyut = 1; maju = 0.22; tegang = 0; melawan = hasil === 'ikan'; ganti = melawan ? 0.7 : 99; dari.copy(Q); d.temanMancing.tengok = true; pindah('adu', 24); };
  pindah('keRak'); jalan(DERMAGA.ambil, () => pindah('ambil', 0.8));

  /** Tangan dan joran di luar saat umpannya di air. */
  const siap = (dt: number) => {
    const k = p.char, diRak = (fase === 'ambil' && t < 0.6) || (fase === 'taruh' && t < 0.55), mau = fase === 'umpan', cacing = mau && t < 0.95;
    aku.lihat = diRak || mau ? 'tujuan' : null; aku.raihKe = diRak ? 1 : 0; aku.tuju = (v) => v.copy(RAK); aku.tujuKiri = mau && t < sampai - 0.25 ? (v) => v.copy(cacing ? UMPAN : KAIL) : null;
    aku.update(dt, -1, (_, v) => v.copy(diRak ? RAK : cacing ? UMPAN : KAIL), true, UMPAN, true); alat.tampak(pegang, false); if (!pegang || diRak) { if (pegang) { k.genggam('R'); k.telapakTangan('R', alat.joran.position); alat.joran.rotation.set(0.1, p.yaw, 0, 'YXZ'); } return; }
    k.lengan('R', mau ? -0.6 : -0.35, 0.05, mau ? -0.9 : -1.3, 0.1); k.genggam('R'); k.telapakTangan('R', alat.joran.position); alat.joran.rotation.set(mau ? 0.75 : 0.16, p.yaw, 0, 'YXZ');
  };
  return {
    bebas: false,
    update(dt) {
      if (!misi) d.s.hour += (dt * MENIT_PER_DETIK) / 60; if ((moodT -= dt) < 0) mood = 'biasa';
      if (simpan) return simpan.update(dt);
      t += dt; const { input } = d, tekan = input.held('interaksi'), baru = input.hit('interaksi'); alat.denyut = Math.max(0, alat.denyut);
      if (!diAir()) {
        h.prompt(null); if (fase === 'ambil' || fase === 'taruh') { p.terpaku = true; p.yaw += wrap(Math.atan2(RAK.x - p.pos.x, RAK.z - p.pos.z) - p.yaw) * Math.min(1, dt * 10); }
        if (fase === 'ambil') { if (t > 0.5 && !pegang) { pegang = true; if (rak) rak.visible = false; mainkan('klik', { vol: 0.35 }); } if (t > sampai) { pindah('keTepi'); jalan(S, () => { pindah('duduk', 1); duduki(1); }); } }
        else if (fase === 'duduk' && t > sampai) pasang();
        else if (fase === 'umpan' && t > sampai) { tahan = 0; pindah('bidik'); if (!misi) petunjuk(true); }
        else if (fase === 'bangun' && t > sampai) { berdiri(); pindah('pulang'); jalan(DERMAGA.ambil, () => pindah('taruh', 0.75)); }
        else if (fase === 'taruh') { if (t > 0.45 && pegang) { pegang = false; if (rak) rak.visible = true; mainkan('klik', { vol: 0.35 }); } if (t > sampai) usai(); }
        return;
      }
      if (!misi && (fase === 'bidik' || fase === 'tunggu' || fase === 'goyang')) {
        const q = input.axis(), sore = [JAM.dipanggil, JAM.khawatir, JAM.dicari, JAM.ngantuk].some((j) => jamAwal < j && d.s.hour >= j); if (Math.hypot(q.x, q.y) > 0.4 || sore) return pulang();
      }
      const ombak = AIR + Math.sin(t * 2.2) * 0.012;
      if (fase === 'bidik') { // tombol ditahan: tenaganya naik turun, dilepas: dilempar
        if (tekan && (tahan || baru)) { tahan += dt; const k = (tahan * 0.8) % 2; tenaga = k > 1 ? 2 - k : k; } else if (tahan) { tahan = 0; h.ukur(null); Q.set(S.x + DEKAT + tenaga * (JAUH - DEKAT), AIR, S.z - 0.15); dari.copy(pelampung.position); mainkan('plung', { vol: 0.25, laju: 1.5 }); return pindah('lempar', 0.55 + tenaga * 0.35); }
        h.prompt(tahan ? 'Lepas untuk melempar' : 'Tahan untuk melempar'); h.ukur(tahan ? tenaga : null, '', true); return;
      }
      if (fase === 'lempar') { h.prompt(null); const k = Math.min(1, t / sampai); pelampung.position.lerpVectors(dari, Q, k); pelampung.position.y += Math.sin(k * Math.PI) * (0.8 + tenaga); if (k >= 1) { alat.denyut = 1; mainkan('plung', { vol: 0.6 }); undi(); } return; }
      if (fase === 'tunggu' || fase === 'goyang') {
        h.prompt('Tarik pancing'); const goyang = fase === 'goyang'; pelampung.position.set(Q.x, ombak + (goyang ? Math.sin(t * 26) * 0.045 : 0), Q.z);
        if (baru && t > 0.15) {
          if (coba === 0 && (misi || dekatRizky())) h.gumam('Rizky', 'Kalau umpannya goyang, jangan langsung ditarik. Tunggu dulu.', 4.5);
          return gagal(goyang ? 'Kecepetan! Ikannya baru nyium umpan' : 'Belum ada ikannya. Lempar lagi', false);
        }
        if (t <= sampai) return; if (goyang) return pindah('tunggu', cium ? acak(0.5, 2.4) : hasil === 'kosong' ? acak(3, 5) : acak(0.3, 1.5));
        if (cium) { cium--; alat.denyut = 1; mainkan('plung', { vol: 0.25, laju: 1.4 }); return pindah('goyang', acak(0.45, 1.1)); }
        if (hasil === 'kosong') return gagal('Sepi lagi. Umpannya sudah habis dimakan');
        alat.denyut = 1; if (hasil === 'ikan') sfx.splash(); else mainkan('plung', { vol: 0.4, laju: 0.8 }); return pindah('sambar', hasil === 'bekas' ? 2.4 : misi && coba ? 1.9 : 1.45 - besar * 0.5);
      }
      if (fase === 'sambar') { h.prompt('TARIK!'); pelampung.position.set(Q.x, AIR - (hasil === 'bekas' ? 0.12 : 0.3), Q.z); if (baru) return adu(); if (t > sampai) gagal(hasil === 'bekas' ? 'Yang nyangkut lepas lagi' : 'Yah, umpannya dimakan, ikannya pergi'); return; }
      if (fase === 'adu') { // ditahan = digulung. Saat ikannya melawan, menahan terus membuat senarnya makin tegang
        const berat = 0.6 + besar * (misi ? 0.5 : 1); if ((ganti -= dt) <= 0) { melawan = !melawan; ganti = melawan ? acak(0.7, 1.1 + besar) : acak(0.9, 2.1); if (melawan) { alat.denyut = 1; mainkan('plung', { vol: 0.5, laju: 0.9 }); } }
        maju += dt * (tekan ? (melawan ? 0.05 : 0.4 / berat) : melawan ? -0.09 : -0.05); tegang = jepit(tegang + dt * (tekan && melawan ? (misi ? 0.7 : 0.85) * berat : -1.3)); henti = tekan ? 0 : henti + dt;
        samping += ((melawan ? Math.sin(t * 5.3) * 0.7 : 0) - samping) * Math.min(1, dt * 4); const k = jepit(maju); pelampung.position.set(dari.x + (S.x + 0.75 - dari.x) * k, AIR - 0.12 - (melawan ? 0.12 : 0) + Math.sin(t * 17) * 0.02, dari.z + samping * (1 - k * 0.6));
        h.prompt(melawan ? 'Melawan! Lepas dulu' : 'Tahan untuk menarik'); h.ukur(k, tegang > 0.55 ? 'Senarnya mau putus!' : melawan ? 'Ikannya melawan' : hasil === 'bekas' ? 'Berat, tapi diam saja' : 'Ikannya mulai capek');
        if (tegang >= 1) return gagal('Senarnya kepeleset, ikannya lepas!'); if (maju <= 0 || t > sampai) return gagal('Yah, ikannya lepas');
        if (maju >= 1) { h.prompt(null); h.ukur(null); sfx.splash(); dari.copy(pelampung.position); alat.lengkung(0); sial = 0; if (hasil === 'ikan') { sfx.win(); rasa('senang', 6); ikan.scale.setScalar(besar); ikan.visible = true; pindah('dapat', 0.95); } else { const [kata, buat] = SAMPAH[Math.floor(Math.random() * SAMPAH.length)]; bekas = { kata, m: buat() }; d.scene.add(bekas.m); d.temanMancing.tengok = true; pindah('bekas', 2.6); } }
        return;
      }
      const k = Math.min(1, t / 0.9), o = fase === 'dapat' ? ikan : bekas!.m; h.prompt(null); pelampung.position.lerpVectors(dari, V.set(S.x + 0.72, p.pos.y + 1.1, S.z), k); pelampung.position.y += Math.sin(k * Math.PI) * 0.7 + (fase === 'bekas' && k >= 1 ? Math.sin(t * 3) * 0.01 : 0);
      o.position.copy(pelampung.position); o.position.y -= 0.14; if (fase === 'dapat') o.rotation.set(-1.35 + Math.sin(t * 22) * 0.35, 0.4, 0, 'YXZ'); else o.rotation.set(0.15, t * 1.4, Math.sin(t * 5) * 0.2 * (1 - k * 0.7), 'YXZ');
      if (fase === 'bekas') { if (t - dt < 0.9 && t >= 0.9) { rasa('malu', 1.8); h.toast(bekas!.kata, 2.4); } if (t > sampai) { bersihkan(bekas!.m); bekas = null; d.temanMancing.tengok = false; pasang(); } return; }
      if (t <= sampai) return;
      if (misi) { if (muat(d.s, 'ikan')) d.s.ikan += ukuranIkan(besar); sfx.coin(); return usai(); } // ikan pertama: sisanya cutscene
      petunjuk(false); ikan.visible = false; alat.taruh(S.x - 0.35, S.z + 0.5); // jorannya diletakkan, ikannya diambil dengan tangan
      simpan = tangkap(d, () => { // satu lagi, selama plastiknya masih muat
        simpan!.tutup(); simpan = null; d.temanMancing.tengok = false; if (muat(d.s, 'ikan')) return pasang();
        h.toast('Tasnya penuh. Ikannya bisa dijual di los ikan pasar.', 3.4); pulang();
      }, { jenis: 'ikan', di: ikan.position.clone(), besar, isi: d.s.ikan.length % SEKOTAK.ikan, kail: true, dapat: () => { d.s.ikan += ukuranIkan(besar); sfx.coin(); } });
    },
    akhir(dt) {
      if (simpan) return simpan.akhir?.(dt); if (!diAir()) return siap(dt);
      const k = p.char, tarik = fase === 'adu', kuat = tarik ? (d.input.held('interaksi') ? 1 : 0.35) : 0, mau = fase === 'bidik' ? (tahan ? 0.35 + tenaga * 0.6 : 0.1) : fase === 'lempar' ? -0.12 : tarik ? 0.18 + kuat * 0.2 + Math.sin(t * 13) * 0.02 : fase === 'dapat' || fase === 'bekas' ? 0.5 : fase === 'sambar' ? -0.06 : 0;
      naik += (mau - naik) * Math.min(1, dt * (fase === 'lempar' ? 16 : 9)); aku.mood = mood; aku.lihat = 'pelampung'; aku.raihKe = 0; aku.tujuKiri = null; aku.update(dt, -1, (_, v) => v.copy(pelampung.position), true, UMPAN, true);
      const geter = tarik && melawan ? Math.sin(t * 31) * 0.025 : 0; k.lengan('R', -0.75 - naik * 0.8 + geter, 0.02, -0.75, 0.3); k.lengan('L', -0.95 - naik * 0.8 + geter, 0.02, -0.55, 0.45);
      alat.tampak(true); alat.lengkung(tarik ? 0.16 + kuat * 0.2 + (melawan ? 0.22 : 0) + tegang * 0.2 : fase === 'sambar' && hasil === 'ikan' ? 0.2 : fase === 'dapat' || fase === 'bekas' ? 0.1 : 0);
      if (fase === 'bidik') { k.telapakTangan('R', V); V.x += 1.5 - naik * 0.9; V.y += 1.15 + naik * 0.5; pelampung.position.lerp(V, Math.min(1, dt * 14)); if (pelampung.position.distanceToSquared(V) > 9) pelampung.position.copy(V); }
      alat.pegang(k, naik, tarik || fase === 'dapat' || fase === 'bekas' || fase === 'sambar' ? 0 : fase === 'bidik' ? 0.03 : 0.35, dt);
    },
    get fov() { return simpan?.fov; },
    kamera(c, lihat, dt) {
      if (simpan) return simpan.kamera!(c, lihat, dt); const k = Math.min(1, dt * 3), x = diAir() && fase !== 'dapat' && fase !== 'bekas' ? 1.1 + (Q.x - S.x) * 0.3 : 0.25, duduk = u > 0.5;
      c.position.lerp(V.set(S.x - (duduk ? 2.35 : 3.1), DERMAGA.h + (duduk ? 1.7 : 2), S.z - (duduk ? 2 : 2.5)), k); lihat.lerp(V.set((duduk ? S.x : A.x) + x, DERMAGA.h + (duduk ? 0.35 : 0.5), S.z + (duduk ? 0.6 : 0.25)), k); return true;
    },
    tutup() {
      simpan?.tutup(); petunjuk(false); h.prompt(null); h.ukur(null); d.temanMancing.tengok = false; if (rak) rak.visible = true; if (punya) serah.dipakai = false; if (u > 0) berdiri(); else p.kendali = null; p.char.usaiEkspresi(); alat.buang(); bersihkan(ikan); if (bekas) bersihkan(bekas.m);
      if (misi) { p.teleport(A.x, A.z); p.yaw = HADAP_KALI; } else { p.sync(0); d.input.yaw = Math.atan2(-2.1, -2.5); d.luncur(); }
    },
  };
};
