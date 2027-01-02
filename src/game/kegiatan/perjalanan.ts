import { motorLewat } from '../../render/jejak';
import * as THREE from 'three';
import { Loop, hewan, sfx, suaraDialog } from '../../core/audio';
import { Critter } from '../../actors/critter';
import { wrap } from '../../actors/player';
import { N } from '../../actors/gerak';
import { YANTO, makeVehicle } from '../../actors/vehicles';
import { pointBlocked, resolveCircle } from '../../world/collision';
import { DESA, MELATI, PLACES, padaJalan, walkHeight, type P2 } from '../../world/layout';
import { dekatDi } from '../../world/jalur.ts';
import { Taburan, bersihkan, sandal } from './benda';
import type { Buat } from './jenis';
import { Pemeran, bacaan, type Titik } from '../pemeran';
import { LETAK } from '../tokoh';
import { LANTAI } from '../tenaga';

const jepit = THREE.MathUtils.clamp;
/** Obrolan di boncengan: [siapa, kalimat]. */
export const OBROLAN_OJEK: [string, string][] = [
  ['Farel', 'Mas, rumah Mbah masih jauh, ya?'], ['Mas Yanto', 'Lewat sawah, nyeberang kali, baru kampungnya. Tenang, aku hafal semua lubangnya.'],
  ['Farel', 'Mas kenal Mbahku?'], ['Mas Yanto', 'Sekampung kenal semua. Kalau lagi nggak punya uang, larinya ya ke warung Mbahmu.'],
  ['Mas Yanto', 'Tuh, batuk lagi motornya. Padahal baru diservis, mahal.'],
  ['Farel', 'Terus, kok aku gratis, Mas?'], ['Mas Yanto', 'Anggap aja bayar utang. Eh... jangan bilang Mbah, ya.'],
  ['Mas Yanto', 'Nah, ini kampungnya. Ingat, sebelum magrib harus udah pulang. Kalau Mbahmu nyari, sekampung ikut bangun.'],
];
/** Kalimat yang menunggu sampai masuk kampung (x lebih kecil dari ini), dan yang diucapkan sambil menaruh telunjuk di bibir. */
const MASUK = OBROLAN_OJEK.length - 1, GERBANG = 52, RAHASIA = MASUK - 1, /** Motornya batuk, dan lamanya (detik). */ BATUK = 4, LAMA_BATUK = 1.7;
/** Bidikan tiap kalimat: sudut dari depan motor, jarak, tinggi, tinggi yang dilihat, dan sudut pandang. Yang pertama sebelum ada yang bicara, yang terakhir saat menyeberang jembatan. */
const BIDIKAN: [sudut: number, jarak: number, tinggi: number, lihat: number, fov: number][] = [[1.5, 3.3, 1.42, 1.18, 42], [1.4, 2.35, 1.42, 1.18, 42], [1.05, 5.6, 1.15, 1.35, 44], [1.15, 2.2, 1.42, 1.2, 40], [0.95, 3.1, 1.2, 1.0, 42], [0.62, 2.3, 1.42, 1.18, 42], [1.4, 2.2, 1.42, 1.2, 40], [0.62, 2.15, 1.42, 1.18, 42], [0.75, 2.6, 1.5, 1.2, 44], [2.72, 5, 2.3, 1.1, 48]];
/** Kerasnya mulut 0..1 untuk kalimat yang sedang diucapkan. */
const mulut = (t: number) => (suaraDialog.sisa() === null ? jepit(0.45 + 0.75 * Math.sin(t * 17) * Math.sin(t * 5.3), 0, 1) : suaraDialog.keras());
/** Dibonceng Mas Yanto dari depan pasar sampai depan rumah Mbah. */
export const ojek: Buat = (d, usai) => {
  const titik: P2[] = [], mulai = LETAK.ojekPasar, ujung = DESA.panjang, belok = dekatDi(DESA, MELATI.x[0], MELATI.z[0]).s, rumah = dekatDi(MELATI, PLACES.rumah.x, PLACES.rumah.z).s;
  // dari depan gerbang pasar, lajur kiri jalan raya ke barat, lewat jembatan ke jalan desa, lalu Gang Melati sampai jembatan rumah Mbah
  titik.push({ x: mulai.x, z: mulai.z }, { x: mulai.x - 2.6, z: -1.6 }); for (let x = mulai.x - 8; x > padaJalan(DESA, ujung).x + 1; x -= 3) titik.push({ x, z: 1.3 }); for (let s = ujung; s > belok + 3; s -= 1.5) titik.push(padaJalan(DESA, s, 1.3));
  for (let s = 3; s <= rumah; s += 1.5) titik.push(padaJalan(MELATI, s, -0.4));
  const jalur = new THREE.CatmullRomCurve3(titik.map((q) => new THREE.Vector3(q.x, 0, q.z)), false, 'centripetal'); jalur.arcLengthDivisions = 1600; const panjang = jalur.getLength();
  const motor = makeVehicle('motor', 0x2b7a5c, YANTO), { g } = motor, mesin = new Loop('motor', { ref: 5 }); d.scene.add(g); motorLewat.g = g;
  const p = d.player, a = new THREE.Vector3(), b = new THREE.Vector3(), pinggang = new THREE.Vector3(); let u = 0, v = 0, y = 0, putar = 0, selesai = false, k = -1, kt = 0, lama = 0, bar = true, t = 0, terakhir = false, sela = 0, tahan = 0, shot = 0, gantian = 0, batuk = 0;
  const dua = new Pemeran('Farel', p.char, null), dia = new Pemeran('Mas Yanto', motor.orang[0], null), titikKepala = (q: Titik, ke: THREE.Vector3) => (q === 'Farel' ? p.char : motor.orang[0]).kepala(ke); d.hud.lakon(true); dua.mood = 'senang'; dia.mood = 'senang'; let yaw: number = mulai.yaw;
  if (p.riding) p.toggleBike();
  /** Kalimat berikutnya; sesudah yang terakhir bar hitamnya hilang. */
  const lanjut = () => {
    k++; kt = 0; sela = 0; const q = OBROLAN_OJEK[k]; if (!q) { bar = false; d.hud.lakon(false); dua.main(null); dia.main(null); dua.lihat = dia.lihat = null; return; }
    lama = bacaan(q[1]); d.hud.kataLakon(...q);
    shot = k + 1; gantian = 0; dua.lihat = 'Mas Yanto'; dia.lihat = q[0] === 'Mas Yanto' && k !== BATUK ? 'Farel' : null; if (k === BATUK) batuk = LAMA_BATUK; if (k === 0) dua.main('tunjuk');
  };
  return {
    bebas: false, terus: true, arah: -1, get fov() { return bar ? BIDIKAN[shot][4] : undefined; },
    update(dt) {
      t += dt; if (bar) {
        // ketuk = kalimat berikutnya, tahan = langsung sampai di gang rumah Mbah
        tahan = d.input.hit('interaksi') || (tahan > 0 && d.input.held('interaksi')) ? tahan + dt : 0; d.hud.lewati(jepit((tahan - 0.15) / 0.65, 0, 1));
        if (tahan > 0.8) { d.hud.lewati(0); k = OBROLAN_OJEK.length; lanjut(); u = Math.max(u, panjang - 16); v = Math.min(v, 5); jalur.getPointAt(u / panjang, a); jalur.getPointAt((u + 1.2) / panjang, b); yaw = Math.atan2(b.x - a.x, b.z - a.z); y = walkHeight(a.x, a.z); }
        else if (k < 0) { if (u > 9) lanjut(); }
        else if (sela > 0) { // tidak ada yang bicara: lihat jalannya sampai masuk kampung
          sela += dt; if (sela > 1.1 && shot !== BIDIKAN.length - 1) { shot = BIDIKAN.length - 1; gantian = 0; dua.lihat = dia.lihat = null; } if (a.x < GERBANG) lanjut();
        } else {
          kt += dt; const sisa = suaraDialog.sisa(); if (sisa !== null) lama = Math.min(kt + sisa, suaraDialog.lama(bacaan(OBROLAN_OJEK[k][1])) + 1);
          if (k === RAHASIA && kt > lama * 0.42 && !terakhir) { terakhir = true; dia.main('telunjuk'); dua.main('angguk'); }
          if (kt > lama + 0.35 || (kt > 0.3 && d.input.hit('interaksi'))) { if (k + 1 === MASUK && a.x > GERBANG) { d.hud.kataLakon(null); sela = 0.01; } else lanjut(); }
        }
      }
      // pelan sebelum tikungan: makin tajam belokan di depannya, makin rendah lajunya
      const sisa = panjang - u, arah = (s: number) => { jalur.getPointAt(jepit(s / panjang, 0, 0.998), a); jalur.getPointAt(jepit((s + 1.5) / panjang, 0.002, 1), b); return Math.atan2(b.x - a.x, b.z - a.z); }, tajam = Math.abs(wrap(arah(u + 5) - arah(u + 1))) / 4;
      const target = Math.min(a.x > 30 ? 10 : 6.8, Math.sqrt(4.2 / Math.max(tajam, 0.05)), Math.max(0, sisa * 1.4), batuk > 0 ? 5 : 99), sendat = (batuk = Math.max(0, batuk - dt)) > 0 && Math.sin(batuk * 15) > -0.2 ? 1 : 0; v += (target - v) * Math.min(1, dt * (target < v ? 2.4 : 1.3)); u = Math.min(panjang, u + v * dt);
      jalur.getPointAt(u / panjang, a); jalur.getPointAt(Math.min(1, (u + 1.2) / panjang), b); const yaw0 = yaw, y0 = y; if (sisa > 1.5) yaw += wrap(Math.atan2(b.x - a.x, b.z - a.z) - yaw) * Math.min(1, dt * 8); if (dt > 0) putar += ((yaw - yaw0) / dt - putar) * Math.min(1, dt * 8);
      y += (walkHeight(a.x, a.z) - y) * Math.min(1, dt * 14); g.position.set(a.x, y, a.z); g.rotation.set(0, yaw, 0); motor.maju(dt, v, { putar, naik: y - y0 }); for (const o of motor.orang) o.detail(1);
      mesin.atur((0.35 + 0.3 * Math.min(1.2, v / 6.8)) * (1 - 0.75 * sendat), (0.75 + 0.5 * Math.min(1.25, v / 6.8)) * (1 - 0.35 * sendat), g.position); gantian += dt;
      if (!selesai && sisa < 0.5 && !bar) { selesai = true; usai(); }
    },
    akhir(dt) { p.pos.set(a.x, y, a.z); p.yaw = yaw; motor.badan.updateWorldMatrix(true, false); motor.badan.localToWorld(p.char.root.position.set(0, 0.36, -0.47)); motor.badan.getWorldQuaternion(p.char.root.quaternion); p.char.dibonceng();
      const q = sela > 0 ? '' : OBROLAN_OJEK[k]?.[0], keras = bar && q ? mulut(t) : -1; dua.update(dt, q === 'Farel' ? keras : -1, titikKepala, bar, a, true);
      // kedua tangan Farel di pinggang Mas Yanto, kecuali yang sedang dipakai bicara
      for (const [n, s, i] of [['L', 1, N.bL], ['R', -1, N.bR]] as const) { p.char.raih(n, motor.badan.localToWorld(pinggang.set(s * 0.185, 1.0, -0.2)), dua.klip === 'tunjuk' ? 1 - jepit(dua.pegas.v[i], 0, 1) : 1); p.char.genggam(n, 0.4); }
      dia.update(dt, q === 'Mas Yanto' ? keras : -1, titikKepala, bar, a, true); for (const [n, i] of [['L', N.bL], ['R', N.bR]] as const) motor.orang[0].tahanSetang(n, dia.klip === 'telunjuk' ? 1 - jepit(dia.pegas.v[i], 0, 1) : 1);
      if (!bar) { p.char.usaiEkspresi(); motor.orang[0].usaiEkspresi(); }
    },
    kamera(c, lihat) {
      if (bar) { // berganti bidikan tiap kalimat, dan di tiap bidikan kameranya masih bergeser pelan
        const [sudut, l, tinggi, tuju] = BIDIKAN[shot], s = yaw + sudut - Math.min(0.2, gantian * 0.03), x = a.x + Math.sin(yaw) * -0.2, z = a.z + Math.cos(yaw) * -0.2;
        c.position.set(x + Math.sin(s) * l, y + tinggi, z + Math.cos(s) * l); lihat.set(x, y + tuju, z); return true;
      }
      // pelan-pelan ke belakang motor
      const t1 = Math.min(1, u / panjang), putaran = yaw + THREE.MathUtils.lerp(0.75, 2.75, THREE.MathUtils.smoothstep(t1, 0.1, 0.6)), jauh = 3.9;
      c.position.set(a.x + Math.sin(putaran) * jauh, y + 1.75, a.z + Math.cos(putaran) * jauh); lihat.set(a.x, y + 0.95, a.z); return true;
    },
    tutup() {
      if (bar) d.hud.lakon(false); p.char.usaiEkspresi(); motor.orang[0].usaiEkspresi(); p.teleport(PLACES.rumah.x, PLACES.rumah.z + 2.2);
      if (!selesai) { mesin.henti(); return motor.buang(); }
      // Farel sudah turun: Mas Yanto melanjutkan jalannya sampai jauh
      let s = rumah, v = 0, tunggu = 1.6; const sampai = Math.min(MELATI.panjang - 3, rumah + 60);
      d.titip({
        update(dt) {
          tunggu -= dt; if (tunggu < 0) v = Math.min(6.5, v + dt * 2); s += v * dt; const q = padaJalan(MELATI, s, -0.4), r = padaJalan(MELATI, s + 1.2, -0.4), lalu = g.rotation.y; g.position.set(q.x, walkHeight(q.x, q.z), q.z); if (v > 0.1) g.rotation.y += wrap(Math.atan2(r.x - q.x, r.z - q.z) - lalu) * Math.min(1, dt * 8);
          motor.maju(dt, v, { putar: dt > 0 ? wrap(g.rotation.y - lalu) / dt : 0 }); mesin.atur(0.35 + 0.3 * (v / 6.8), 0.75 + 0.5 * (v / 6.8), g.position); return s < sampai;
        },
        buang() { mesin.henti(); motor.buang(); },
      });
    },
  };
};

/** Tambahan tenaga yang terpakai karena panik (per detik), dan batas Farel harus mengatur napas sesudahnya. */
const TAKUT = 0.06, CAPEK = 0.35;
/** Dikejar ayam jago galak di jalan menuju balai desa. */
export const dikejar: Buat = (d, usai) => {
  const c = new Critter('jago'), q = c.root.position, p = d.player, bulu = new Taburan(d.scene, new THREE.PlaneGeometry(0.05, 0.1), 0xf3e6d0, 40, 2.4), rumah = { x: 0, z: 0 };
  // muncul di samping depan, supaya terlihat datangnya
  const arah = p.yaw + 0.9; q.set(p.pos.x + Math.sin(arah) * 7, 0, p.pos.z + Math.cos(arah) * 7); resolveCircle(q, 0.25); Object.assign(rumah, { x: q.x, z: q.z }); d.scene.add(c.root);
  let t = 0, patuk = 0, jeda = 0.4, pulang = 0, yaw = arah + 0.6;
  // sekilas dulu: Farel bingung di jalan, ayamnya menoleh, lalu mengejar
  let u = 0, babak = 0; const yaw0 = p.yaw, aku = new Pemeran('Farel', p.char, null), titik = (_: Titik, ke: THREE.Vector3) => ke.set(q.x, q.y + 0.4, q.z), P0 = p.pos.clone(), kepala = new THREE.Vector3();
  /** Tempat kamera di sekitar `o`, dimajukan kalau ada tembok. */
  const tempat = (c: THREE.PerspectiveCamera, o: { x: number; y: number; z: number }, sudut: number, l: number, y: number) => { while (l > 0.9 && pointBlocked(o.x + Math.sin(sudut) * l, o.y + y, o.z + Math.cos(sudut) * l)) l -= 0.15; c.position.set(o.x + Math.sin(sudut) * l, o.y + y, o.z + Math.cos(sudut) * l); };
  const lepas = () => { babak = 3; p.yaw = yaw0; d.input.yaw = yaw0 + Math.PI; d.hud.lakon(false); d.luncur(); hewan('ayam_ribut', q, 1, 9); d.hud.gumam('Farel', 'Eh, eh, ayamnya ngejar! MBAAAH!', 3.6); d.hud.toast('Lari!', 2); };
  if (p.riding) p.toggleBike(); d.hud.lakon(true); aku.main('garuk'); d.hud.lewati(0);
  return {
    get bebas() { return babak > 2; }, get sepi() { return babak < 3; }, get ajar() { return babak > 2 && !pulang ? 'lari' as const : undefined; }, terus: true, get fov() { return babak < 3 ? 38 : undefined; },
    update(dt) {
      if (babak < 3) {
        u += dt; q.y = walkHeight(q.x, q.z); c.root.rotation.y = yaw; c.near(4); const g = jepit((u - 2) * 5, 0, 1); c.j.kepala.set(u < 2 ? 0.95 + Math.sin(u * 13) * 0.15 : 0.95 - g * 1.0); c.j.kakiL.set(0); c.j.kakiR.set(0);
        if (babak === 0 && u > 1.75) { babak = 1; } if (u > 2) yaw += wrap(arah + Math.PI - yaw) * Math.min(1, dt * 7);
        if (babak === 1 && u > 3) { babak = 2; hewan('jago', q, 1, 9); aku.main('kaget'); aku.mood = 'kaget'; aku.lihat = 'ayam'; } if (babak === 2) p.yaw += wrap(arah - p.yaw) * Math.min(1, dt * 7);
        if (u > 4.3 || (u > 0.4 && d.input.hit('interaksi'))) lepas(); return;
      }
      t += dt; jeda -= dt; bulu.update(dt); if (!pulang && p.berlari) d.s.tenaga = Math.max(LANTAI, d.s.tenaga - dt * TAKUT); // panik lebih cepat bikin capek, jadi ikon tenaganya kelihatan turun
      const ke = pulang ? rumah : p.pos, dx = ke.x - q.x, dz = ke.z - q.z, l = Math.hypot(dx, dz) || 1, laju = pulang ? 2.4 : jeda > 0 ? 0.6 : Math.min(5.2, 3.9 + t * 0.12);
      if (l > 0.45) { q.x += (dx / l) * laju * dt; q.z += (dz / l) * laju * dt; } resolveCircle(q, 0.2); q.y = walkHeight(q.x, q.z) + Math.abs(Math.sin(t * 17)) * 0.12;
      yaw += wrap(Math.atan2(dx, dz) - yaw) * Math.min(1, dt * 9); c.root.rotation.y = yaw; c.near(4);
      const ayun = Math.sin(t * 25) * 0.8; c.j.kakiL.set(ayun); c.j.kakiR.set(-ayun); c.j.badan.set(0.18); c.j.kepala.set(jeda > 0 ? 0.9 : 0.1);
      if (!pulang && jeda <= 0 && l < 0.7) {
        jeda = 1.5; patuk++; hewan('ayam_ribut', q, 1, 4); sfx.guncang(1.2); bulu.lempar(q.x, q.y + 0.5, q.z, yaw, 9, 1.6, walkHeight(q.x, q.z)); p.vel.x += (dx / l) * 4.5; p.vel.z += (dz / l) * 4.5;
        d.hud.toast(['Aduh! Dipatuk!', 'Lagi?!', 'Betismu merah semua!'][Math.min(patuk - 1, 2)], 1.4);
      }
      const diBalai = Math.hypot(p.pos.x - PLACES.balai.x, p.pos.z - PLACES.balai.z) < 6; // sudah di depan Pak RT: ayamnya tidak berani lagi
      if (!pulang && (t > 11 || l > 15 || diBalai)) { pulang = t; d.hud.toast(patuk ? 'Ayamnya bosan sendiri. Bajumu penuh bulu.' : 'Ayamnya nyerah! Tapi bulunya nempel semua.', 3.2); }
      if (pulang && (diBalai || t > pulang + 2.4)) { if (d.s.tenaga < CAPEK) { d.s.tenaga = Math.min(d.s.tenaga, 0.06); d.s.lelah = true; } usai(); } // berhenti sebentar mengatur napas
    },
    akhir(dt) { if (babak < 3) aku.update(dt, -1, titik, true, q); else if (t < 1) { aku.update(dt, -1, titik, false, q); p.char.usaiEkspresi(); } },
    kamera(c, lihat) {
      if (babak > 2) return false; p.char.kepala(kepala);
      if (babak === 1) { tempat(c, q, arah + Math.PI + 0.35 - (u - 1.75) * 0.08, 1.15, 0.34); lihat.set(q.x, q.y + 0.3, q.z); }
      else { tempat(c, P0, yaw0 + (babak ? 0.55 : 0.3), babak ? 1.5 : 2.3 - u * 0.12, 1.02); lihat.set(kepala.x, kepala.y - 0.16, kepala.z); }
      return true;
    },
    tutup() {
      if (babak < 3) d.hud.lakon(false); p.char.usaiEkspresi(); let w = 0; const sudut = Math.atan2(q.x - p.pos.x, q.z - p.pos.z);
      d.titip({ // ayamnya berjalan menjauh, baru hilang sesudah tidak terlihat
        update(dt) {
          w += dt; bulu.update(dt); q.x += Math.sin(yaw) * 2.2 * dt; q.z += Math.cos(yaw) * 2.2 * dt; resolveCircle(q, 0.2); const a = Math.hypot(rumah.x - q.x, rumah.z - q.z) > 1.5 && w < 12 ? Math.atan2(rumah.x - q.x, rumah.z - q.z) : sudut; yaw += wrap(a - yaw) * Math.min(1, dt * 4);
          q.y = walkHeight(q.x, q.z); c.root.rotation.y = yaw; c.near(4); const ayun = Math.sin(w * 15) * 0.6; c.j.kakiL.set(ayun); c.j.kakiR.set(-ayun); c.j.badan.set(0.05); c.j.kepala.set(0.1); return w < 2 || d.terlihat({ x: q.x, z: q.z });
        },
        buang() { c.root.removeFromParent(); bulu.buang(); },
      });
    },
  };
};

/** Tendangan pertama Farel: bolanya pelan, sandalnya jauh. */
export const tendang: Buat = (d, usai) => {
  const m = sandal(d.player.char), v = new THREE.Vector3(), putar = new THREE.Vector3(); let t = -1, mendarat = false;
  m.visible = false; d.scene.add(m); d.ball.taruh(PLACES.bola.x, PLACES.bola.z);
  d.ball.saatTendang = () => {
    if (t >= 0) return; t = 0; const p = d.player, y = p.yaw; d.ball.lemah();
    m.visible = true; m.position.set(p.pos.x + Math.sin(y) * 0.3, p.pos.y + 0.25, p.pos.z + Math.cos(y) * 0.3); v.set(Math.sin(y) * 2.6, 8.2, Math.cos(y) * 2.6); putar.set(11, 3, 5); p.char.sandalSebelah(true); p.char.mood = 'kaget';
  };
  return {
    bebas: true,
    update(dt) {
      if (t < 0) { // bola yang terlalu jauh digulirkan balik
        if (Math.hypot(d.ball.pos.x - PLACES.bola.x, d.ball.pos.z - PLACES.bola.z) > 1.5) d.ball.taruh(PLACES.bola.x, PLACES.bola.z); return;
      }
      t += dt; if (!mendarat) { v.y -= 9.8 * dt; m.position.addScaledVector(v, dt); m.rotation.x += putar.x * dt; m.rotation.y += putar.y * dt; m.rotation.z += putar.z * dt; }
      const g = walkHeight(m.position.x, m.position.z) + 0.02; if (!mendarat && m.position.y < g) { mendarat = true; m.position.y = g; m.rotation.set(0, 1.2, 0); sfx.guncang(0.8); }
      if (t > 1.05) usai(); // sandalnya masih di udara: jatuhnya dilanjutkan cutscene
    },
    kamera(c, lihat, dt) {
      if (t < 0) return false; const p = d.player; lihat.lerp(m.position, Math.min(1, dt * 9)); c.position.lerp(new THREE.Vector3(p.pos.x - Math.sin(p.yaw) * 4, p.pos.y + 1.1, p.pos.z - Math.cos(p.yaw) * 4), Math.min(1, dt * 5)); return true;
    },
    tutup() { d.ball.saatTendang = undefined; d.player.char.mood = null; bersihkan(m); },
  };
};
