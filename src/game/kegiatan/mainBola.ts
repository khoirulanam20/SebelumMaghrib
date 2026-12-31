// Main bola di luar cerita. Bentuknya menurut anak yang sedang di lapangan: adu tendang, rebutan satu gawang, atau 2 lawan 2.
import * as THREE from 'three';
import { sfx } from '../../core/audio';
import { layar } from '../../core/setelan';
import { GAWANG } from '../../world/lapangan';
import { FIELD, walkHeight, type P2 } from '../../world/layout';
import { BATAS_MAIN, GOL_MENANG, JATAH_TENDANG, bagiTim, bentukMain, capekMain, hasilSkor, luarLapangan } from '../bolaAturan';
import { Pemeran, type Titik } from '../pemeran';
import { BUBAR_BOLA } from '../tokoh';
import { sandal } from './benda';
import type { Buat, Dunia, Kegiatan } from './jenis';
import { bertanding, type Badan, type Pemain } from './tanding';

const jarak = (a: P2, b: P2) => Math.hypot(a.x - b.x, a.z - b.z), jepit = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const GX = FIELD.x + FIELD.hw, CZ = FIELD.z, LEBAR = GAWANG.lebar, TOMBOL = 'Ketuk: oper. Tahan lalu lepas: tendang';
type Usai = (hasil?: string) => void;

export const mainBola: Buat = (d, usai) => {
  const q = d.pemainBola(), penjaga: Pemain = { nama: 'Penjaga gawang', n: d.ball.kiper }, bentuk = bentukMain(q.length + 1); d.s.hariIni.push('mainBola');
  return bentuk === 'tim' ? bertanding(d, usai, bagiTim(penjaga, q, (a) => a.nama === 'Kiper kecil')) : bentuk === 'rebutan' ? rebutan(d, usai, q[0]) : adu(d, usai);
};

/** Yang sama di adu tendang dan rebutan: berhenti kalau keluar, bubar sore, Farel bersorak, dan penutupnya. */
function dasar(d: Dunia, usai: Usai, skor: { kita: number; mereka: number }) {
  const { player: p, hud, s } = d, farel = new Pemeran('Farel', p.char, null); let t = -1, aktif = false, pernah = 0;
  const lihat = (q: Titik, v: THREE.Vector3) => (typeof q === 'string' ? p.char.kepala(v) : v.set(...q));
  return {
    farel, lihat, get bubar() { return t >= 0; },
    label(dt: number) { if (d.ball.dikuasai) pernah += dt; },
    get tulisan() { return t < 0 && d.ball.dikuasai && (pernah < 9 || layar.sentuh) ? TOMBOL : null; },
    selesai(tuntas: boolean) {
      if (t >= 0) return; t = 0; const h = hasilSkor(skor.kita, skor.mereka), papan = `${skor.kita} - ${skor.mereka}`; if (tuntas && h !== 'seri') (h === 'menang' ? sfx.win : sfx.fail)(); if (h === 'menang') farel.main('sorak');
      hud.toast(!tuntas ? `Udah sore, bubar dulu. Skornya ${papan}` : h === 'menang' ? `Menang ${papan}!` : h === 'seri' ? `Seri ${papan}. Main lagi, yuk!` : `Kalah ${papan}. Main lagi, yuk!`, 3.4);
    },
    /** true = permainannya sudah tidak berjalan. */
    langkah(dt: number): boolean {
      if (t >= 0) { const lalu = t; t += dt; if (t > 2.4 && lalu <= 2.4) { capekMain(s); usai(hasilSkor(skor.kita, skor.mereka)); } return true; }
      if (luarLapangan(p.pos) > BATAS_MAIN) { hud.toast('Kamu berhenti main', 2.4); d.batal(); return true; }
      if (s.hour >= BUBAR_BOLA) { this.selesai(false); return true; } return false;
    },
    akhir(dt: number) { const ya = farel.klip === 'sorak' && !p.riding && !p.aksi; if (aktif && !ya) p.char.usaiEkspresi(); aktif = ya; if (ya) { farel.mood = 'senang'; farel.update(dt, -1, lihat, true, d.ball.pos, p.speed > 0.2); } },
    tutup() { hud.ukur(null); hud.prompt(null); p.char.usaiEkspresi(); d.ball.gesit = 1; },
  };
}

/** Bergantian menendang dan jadi kiper, tiga kali masing-masing. Temannya anak yang biasa menjaga gawang bambu. */
function adu(d: Dunia, usai: Usai): Kegiatan {
  const { ball, player: p, hud } = d, k = ball.kiper as Badan, m = new Pemeran('Penjaga gawang', k.c, k), skor = { kita: 0, mereka: 0 }, D = dasar(d, usai, skor), P: P2 = { x: GX - 9, z: CZ };
  let fase: 'ambil' | 'siap' | 'terbang' | 'hasil' = 'ambil', t = 0, giliran = 0, pegang = false, milikku = false, ingat = 0, ayun = -1, bidik = 0, siapT = 0; const kali = [0, 0];
  const tanda = sandal(p.char); tanda.scale.setScalar(1.75); tanda.position.set(P.x - 0.1, walkHeight(P.x, P.z) + 0.03, P.z + 0.75); d.scene.add(tanda); m.mood = 'senang';
  const ganti = (f: typeof fase) => { fase = f; t = 0; siapT = 0; ayun = -1; pegang = false; };
  const lepaskan = () => { if (!milikku) return; milikku = false; Object.assign(k, { patuh: false, ke: undefined, laju: undefined }); };
  /** Ia berpapasan dengan Farel waktu bertukar tempat: menyisih, tidak menembus. */
  const menyisih = () => { const x = k.x - p.pos.x, z = k.z - p.pos.z, l = Math.hypot(x, z) || 1; if (l < 0.75) { k.x += (x / l) * (0.75 - l); k.z += (z / l) * (0.75 - l) + 0.02; } };
  const papan = () => `Kamu ${skor.kita}, dia ${skor.mereka}`;
  const nilai = (masuk: boolean) => {
    kali[giliran]++; if (masuk) giliran ? skor.mereka++ : skor.kita++; const senang = giliran ? masuk : !masuk; m.main(senang ? 'sorak' : null); if (senang === false) D.farel.main('sorak');
    hud.toast(`${giliran ? (masuk ? 'Kebobolan!' : ball.dikuasai ? 'Ketangkap!' : 'Nggak masuk!') : masuk ? 'GOOOL!' : 'Nggak masuk!'} ${papan()}`); ganti('hasil');
  };
  hud.toast('Adu tendang! Tiga kali bergantian. Mau berhenti? Keluar lapangan saja', 4.5);
  return {
    bebas: true,
    get bola() { return { boleh: !D.bubar && giliran === 0 && fase === 'siap', label: giliran === 0 && fase === 'siap' ? D.tulisan : null }; },
    gol() { if (ball.jala < 0 || D.bubar || !(fase === 'terbang' || (fase === 'siap' && !giliran))) return false; const lawan = giliran === 1; nilai(true); return lawan ? 'lawan' : false; },
    update(dt) {
      if (D.langkah(dt)) return; t += dt; D.label(dt); ball.gesit = 1.35; const b = ball.pos, l = jarak(b, P); menyisih();
      if (fase === 'ambil') {
        if (giliran && !milikku && !k.patuh) { milikku = true; k.patuh = true; }
        const siap = giliran ? milikku : !k.patuh && Math.abs(k.x - (GX - 0.9)) < 0.1;
        if (siap && (l < 0.4 || (l < 1.2 && ball.dikuasai))) { ganti('siap'); hud.toast(giliran ? 'Giliranmu jaga gawang. Berdiri di depannya!' : 'Giliranmu menendang!'); ingat = 0; return; }
        if (t > 16) return ball.taruh(P.x, P.z); if (t > 0.6 && l >= 0.4 && !(l < 1.2 && ball.dikuasai) && (ball.dikuasai || (ball.lepas && !ball.diluar && !ball.jala))) { if (l > 25) ball.taruh(P.x, P.z); else ball.gulir(b, P, jepit(l / 6, 0.5, 1.8)); }
      }
      if (giliran && milikku && fase !== 'terbang' && fase !== 'hasil') { const q = { x: P.x - 0.55, z: P.z }; k.laju = 3.4; if (jarak(k, q) > 0.08) k.ke = q; else { k.ke = undefined; k.yaw = Math.PI / 2; } }
      if (fase === 'siap' && !giliran) {
        if (pegang && !ball.dikuasai && ball.vel.x > 6) return ganti('terbang'); pegang = ball.dikuasai;
        if (b.x > P.x + 4 || (l > 4 && !ball.dikuasai)) { hud.toast('Tendangnya dari dekat sandal, jangan digiring', 2.8); ganti('ambil'); }
      } else if (fase === 'siap') { // bolanya menunggu di titiknya sampai Farel berdiri di gawang
        ball.giring(P.x, P.z); const jaga = Math.abs(p.pos.x - (GX - 0.9)) < 1.9 && Math.abs(p.pos.z - CZ) < LEBAR + 0.4; if (!jaga && (ingat += dt) > 7) { ingat = 0; hud.toast('Berdiri di depan gawang dulu'); }
        if (ayun >= 0) { if ((ayun += dt) > 0.13) { ball.sodor({ x: GX + 0.3, z: CZ + bidik }, 8.6 + kali[1] * 0.8); sfx.kick(); ganti('terbang'); } return; }
        siapT = jaga && !k.ke ? siapT + dt : 0; if (siapT > 1.1) { ayun = 0; bidik = Math.random() < 0.15 ? (Math.random() < 0.5 ? -1 : 1) * (LEBAR + 0.8) : (Math.random() - 0.5) * 2 * (LEBAR - 0.5); m.main('tendang'); }
      } else if (fase === 'terbang') { if (t > 0.2 && (ball.dikuasai || ball.vel.x < 1 || ball.diluar > 0.2 || t > 3)) nilai(false); }
      else if (fase === 'hasil' && t > 1.8) { lepaskan(); m.main(null); if (D.farel.klip) D.farel.main(null); if (kali[0] >= JATAH_TENDANG && kali[1] >= JATAH_TENDANG) { m.main(skor.mereka > skor.kita ? 'sorak' : null); return D.selesai(true); } giliran = 1 - giliran; ganti('ambil'); }
    },
    akhir(dt) { D.akhir(dt); m.lihat = [ball.pos.x, ball.pos.y, ball.pos.z]; if (k.c.root.visible && (milikku || !k.patuh)) m.update(dt, -1, D.lihat, true, ball.pos, milikku ? !!k.ke : !m.klip); },
    tutup() { lepaskan(); k.c.usaiEkspresi(); tanda.removeFromParent(); tanda.geometry.dispose(); D.tutup(); },
  };
}

/** Farel lawan satu anak, satu gawang yang dijaga. Siapa pun yang dua gol duluan menang. */
function rebutan(d: Dunia, usai: Usai, lawan: Pemain): Kegiatan {
  const { ball, player: p, hud } = d, { n } = lawan, m = new Pemeran(lawan.nama, n.c, n), skor = { kita: 0, mereka: 0 }, D = dasar(d, usai, skor), AWAL: P2 = { x: GX - 13, z: CZ };
  let babak: 'siap' | 'main' | 'gol' = 'siap', t = 0, tanpaGol = 0, kaki = false, putar = false, pegang = 0, jeda = 0, rebutKu = 0, rebutDia = 0, lama = 0, giring = 0, ayun = -1, bidik = 0, kena: 'kita' | 'mereka' = 'kita', petunjuk = false;
  Object.assign(n, { patuh: true, dipegang: true, ke: undefined, duduk: undefined, path: undefined }); m.mood = 'senang';
  /** Lawan makin lambat kalau lama tidak ada gol, dan selagi ia unggul. */
  const malas = () => jepit(1 - Math.max(0, tanpaGol - 15) / 60, 0.5, 1) * (skor.mereka > skor.kita ? 0.85 : 1);
  const ke = (q: P2, laju: number) => { const l = jarak(n, q); if (l < 0.3) { n.ke = undefined; return; } n.ke = { x: jepit(q.x, FIELD.x - 6, GX - 1.5), z: jepit(q.z, CZ - 15, CZ + 15) }; n.laju = l < 1 ? Math.min(laju, 2) : laju; n.lari = n.laju > 2.6; };
  const ambil = () => { kaki = true; kena = 'mereka'; pegang = rebutDia = rebutKu = 0; ayun = -1; putar = ball.pos.x > GX - 9; ball.giring(ball.pos.x, ball.pos.z); sfx.operBola(); }, lepas = (j: number) => { kaki = false; jeda = j; ayun = -1; };
  const bawa = (dt: number) => {
    const v = n.ke ? (n.laju ?? 2) : 0, lalu = giring; giring += dt * (0.5 + v * 0.42); if (v > 0.6 && Math.floor(giring) !== Math.floor(lalu)) sfx.giringBola(v);
    const y = n.c.root.rotation.y, s = Math.sin(y), c = Math.cos(y), l = 0.42 + Math.abs(Math.sin(giring * Math.PI)) * v * 0.05, q = 1 - Math.exp(-dt * 16); ball.giring(ball.pos.x + (n.x + s * l + c * 0.1 - ball.pos.x) * q, ball.pos.z + (n.z + c * l - s * 0.1 - ball.pos.z) * q);
  };
  const bermain = (dt: number) => {
    const b = ball.pos, f = p.pos, L = malas(), keluar = ball.diluar > 0.4 || !!ball.jala; tanpaGol += dt; jeda -= dt; ball.gesit = kena === 'mereka' ? 0.9 : 1.35;
    if (ball.dikuasai) { kena = 'kita'; if (kaki) lepas(0.8); lama += dt; } else lama = 0;
    if (kaki) {
      pegang += dt; bawa(dt); if (!petunjuk && pegang > 0.8) { petunjuk = true; hud.toast('Dekati dia untuk merebut bolanya', 3); }
      if (ayun >= 0) { if ((ayun += dt) > 0.13) { lepas(0.8); ball.sodor({ x: GX + 0.3, z: bidik }, 10.5 + Math.random() * 1.5); sfx.kick(); } return; }
      rebutKu = jarak(f, b) < 0.95 && !p.riding && !p.aksi && pegang > 0.5 ? rebutKu + dt : 0; if (rebutKu > 0.22) { lepas(1.6); rebutKu = 0; ball.rebut(); return; }
      const l = jarak(n, { x: GX, z: CZ }), sisi = Math.sign(n.z - f.z || 1); if (putar && (n.x < GX - 10 || pegang > 4)) putar = false;
      if (putar) return ke({ x: GX - 12, z: n.z + (CZ + sisi * 4 - n.z) * 0.5 }, 2.9 * L); // dibawa keluar dulu, baru menyerang lagi
      ke({ x: Math.min(GX - 4.5, n.x + 4), z: n.z + (jarak(f, n) < 3 && f.x > n.x - 0.5 ? sisi * 2.6 : (CZ - n.z) * 0.25) }, 2.9 * L);
      if (l < 8.5 && pegang > 1.4) { const s = ball.kiper.z > CZ ? -1 : 1; bidik = CZ + s * (Math.random() < 0.3 ? LEBAR + 0.5 + Math.random() : 1.1 + Math.random() * (LEBAR - 1.5)); n.ke = undefined; n.yaw = Math.atan2(GX - n.x, bidik - n.z); m.main('tendang'); ayun = 0; } return;
    }
    if (keluar) return ke({ x: GX - 11, z: CZ + 2 }, 3);
    if (ball.lepas) { if (jeda <= 0 && jarak(n, b) < 0.7 && b.y < 1.1 && Math.hypot(ball.vel.x, ball.vel.z) < 9) return ambil(); return ke({ x: b.x + ball.vel.x * 0.3, z: b.z + ball.vel.z * 0.3 }, 3.9 * L); }
    const l = jarak(b, { x: GX, z: CZ }) || 1; ke({ x: b.x + ((GX - b.x) / l) * 0.45, z: b.z + ((CZ - b.z) / l) * 0.45 }, 4.7 * L);
    rebutDia = lama > 1.4 && jeda <= 0 && jarak(n, b) < 0.85 ? rebutDia + dt : Math.max(0, rebutDia - dt); if (rebutDia > (p.speed > 4.5 ? 0.22 : 0.9) / L ** 2) ambil(); // sambil lari bolanya lebih gampang direbut
  };
  if (jarak(ball.pos, AWAL) > 25 || ball.jala) ball.taruh(AWAL.x, AWAL.z); else ball.gulir(ball.pos, AWAL, jepit(jarak(ball.pos, AWAL) / 6, 0.4, 2.6));
  hud.toast('Rebutan bola. Dua gol duluan menang! Mau berhenti? Keluar lapangan saja', 4.5);
  return {
    bebas: true,
    get bola() { return { boleh: !D.bubar && babak === 'main', label: babak === 'main' ? D.tulisan : null }; },
    gol() {
      if (ball.jala < 0 || babak !== 'main' || D.bubar) return false; const dia = kena === 'mereka'; dia ? skor.mereka++ : skor.kita++; if (kaki) lepas(0); babak = 'gol'; t = 0; m.mood = dia ? 'senang' : 'kesal'; m.main(dia ? 'sorak' : null); if (!dia) D.farel.main('sorak');
      hud.toast(`${dia ? 'Kebobolan!' : 'GOOOL!'} ${skor.kita} - ${skor.mereka}`); return dia ? 'lawan' : false;
    },
    update(dt) {
      if (D.langkah(dt)) { if (D.bubar) n.ke = undefined; return; } t += dt; D.label(dt);
      if (babak === 'main') return bermain(dt);
      if (babak === 'siap') { ke({ x: AWAL.x + 3, z: AWAL.z + 2.5 }, 3.8); if (!n.ke) n.yaw = Math.atan2(ball.pos.x - n.x, ball.pos.z - n.z); if (t > 2.2) babak = 'main'; return; }
      tanpaGol = 0; if (t > 1) ke({ x: GX - 12, z: CZ + 3 }, 2.6); else n.ke = undefined;
      if (t > 2.2) { if (D.farel.klip) D.farel.main(null); if (m.klip === 'sorak') m.main(null); if (Math.max(skor.kita, skor.mereka) >= GOL_MENANG) { n.ke = undefined; m.main(skor.mereka > skor.kita ? 'sorak' : null); return D.selesai(true); } }
      if (t > 4.4 && !ball.jala) { babak = 'main'; m.mood = 'senang'; jeda = 0.8; }
    },
    akhir(dt) { D.akhir(dt); m.lihat = babak === 'main' && !kaki ? [ball.pos.x, ball.pos.y, ball.pos.z] : null; if (n.c.root.visible) m.update(dt, -1, D.lihat, true, ball.pos, !!n.ke); },
    tutup() { if (kaki) lepas(0); n.c.usaiEkspresi(); Object.assign(n, { patuh: false, dipegang: false, lari: false, laju: undefined, ke: undefined }); D.tutup(); },
  };
}
