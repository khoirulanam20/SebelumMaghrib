import * as THREE from 'three';
import { N, PANJANG } from '../../actors/gerak';
import { Loop, mainkan, sfx, suaraDialog } from '../../core/audio';
import { layar, tulisanTombol } from '../../core/setelan';
import { LETAK_BETULKAN, SEPEDA_LUAR, TUNTUN } from '../../world/gudangLetak';
import { PLACES, TEMPAT, diTapak, diSelokan, tepiMelati, walkHeight, type P2 } from '../../world/layout';
import type { Pejalan } from '../pemandu';
import { Pemeran, bacaan, type Titik } from '../pemeran';
import { BAGIAN, KAPUR, Pompa, Rantai, lanjutBelajar, type Bagian } from '../sepedaTuaAturan';
import { LETAK } from '../tokoh';
import { berdiri, bersihkan, kotak, rakit, silinder } from './benda';
import type { Buat } from './jenis';

// Membetulkan sepeda Bapak di depan gudang, lalu belajar menaikinya di Gang Melati.
const jepit = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), G = TEMPAT.gudang, L = LETAK_BETULKAN;
const g3 = (u: number, y: number, v: number) => { const p = diTapak(G, u, v); return new THREE.Vector3(p.x, walkHeight(p.x, p.z) + y, p.z); }, arah = (a: P2, b: P2) => Math.atan2(b.x - a.x, b.z - a.z);
/** Tinggi gagang pompa di bawah, dan sejauh apa ia ditarik (m). */
const GAGANG = 0.45, TARIK = 0.27;
/** Geseran sejauh satu radian pandangan memutar pedal sejauh ini. */
const GESER = 2.4;

/** Memompa ban lalu memasang rantai. Mbah memegangi sepedanya. */
export const betulkan: Buat = (d, usai) => {
  const { player: p, input, hud, gudang } = d, b = gudang.sepeda, mbah = d.orang('Mbah')!, asal = { patuh: mbah.patuh }, pompa = new Pompa(), rantai = new Rantai(), angin = new Loop('angin'), yaw = arah(L.farel, SEPEDA_LUAR), hadapRantai = arah(L.rantai, diTapak(G, -0.1, 2.3)); let jongkok = 1;
  let tahap: 'pompa' | 'pindah' | 'rantai' | 'jadi' = 'pompa', t = 0, /** Lama bannya sudah keras. */ keras = 0, desis = 0, tarik = 0, geser = 0, yawLalu = input.yaw, ketuk = 0, diam = 0, naik = 0, tekan = 0; if (p.riding) p.toggleBike(); hud.prompt(null);
  const badanPompa = rakit([[silinder(0.023, 0.023, 0.42, 0, 0.235, 0, 12), 0x3a74b8], [silinder(0.026, 0.026, 0.02, 0, 0.44, 0, 12), 0xb9c0c4], [kotak(0.2, 0.016, 0.07, 0, 0.012), 0x4a4f55]]), gagang = rakit([[silinder(0.014, 0.014, 0.25, 0, 0, 0, 8).rotateZ(Math.PI / 2), 0x3a2d24], [silinder(0.007, 0.007, 0.4, 0, -0.2, 0, 8), 0xb9c0c4]]);
  const alas = g3(-0.92, 0, 2.32), pentil = g3(-0.5, 0.09, 2.34), selang = rakit([[new THREE.TubeGeometry(new THREE.CatmullRomCurve3([alas.clone().setY(alas.y + 0.06), g3(-0.8, 0.02, 2.43), g3(-0.62, 0.02, 2.45), pentil]), 16, 0.008, 5), 0x2c2a29]]);
  const lepas = rakit([[new THREE.TubeGeometry(new THREE.CatmullRomCurve3([alas.clone().setY(alas.y + 0.06), g3(-0.86, 0.014, 2.46), g3(-0.74, 0.012, 2.62), g3(-0.6, 0.012, 2.6)]), 16, 0.008, 5), 0x2c2a29]]); lepas.visible = false; d.scene.add(lepas); // selangnya sesudah dicabut
  badanPompa.position.copy(alas); badanPompa.rotation.y = gagang.rotation.y = yaw; d.scene.add(badanPompa, gagang, selang);
  const badan = new Float32Array(PANJANG), v = new THREE.Vector3(), w = new THREE.Vector3(), dudukan = (x: number, y: number, z: number, ke: THREE.Vector3) => b.root.localToWorld(ke.set(x, y, z)), roda = g3(-0.44, 0.2, 2.3), wajah = new THREE.Vector3();
  const dia = new Pemeran('Mbah', mbah.c, mbah), titik = (q: Titik, ke: THREE.Vector3) => (typeof q === 'string' ? p.char.kepala(ke) : ke.set(...q)); Object.assign(mbah, { ...L.mbah, patuh: true, dipegang: true, ke: undefined, duduk: undefined, yaw: G.rot }); mbah.c.root.rotation.y = mbah.yaw;
  dia.main('merendah'); dia.tuju = (ke) => dudukan(0.04, 0.64, -0.27, ke); dia.raihKe = 1; dia.tujuKiri = (ke) => dudukan(0.17, 0.77, 0.1, ke); dia.lihat = [roda.x, roda.y, roda.z];
  gudang.angkat(0); b.kempiskan(1); b.bengkel(0, 1); berdiri(p, L.farel.x, L.farel.z, yaw);
  const caraRantai = () => hud.toast(layar.sentuh ? 'Geser jari pelan untuk memutar pedalnya' : `Geser mouse pelan, atau tahan ${tulisanTombol('kiri')} atau ${tulisanTombol('kanan')}`, 5);
  /** Farel mencabut selangnya, lalu berjalan memutari roda belakang ke rantainya. Pompanya ditinggal berdiri. */
  const mulaiPindah = () => {
    tahap = 'pindah'; t = 0; hud.prompt(null); selang.visible = false; lepas.visible = true; mainkan('klik', { vol: 0.4 }); p.terpaku = false; p.char.root.rotation.x = 0; const lewat = [diTapak(G, -0.95, 2.95), L.rantai]; let k = 0;
    p.kendali = (dt) => {
      const q = lewat[0], dx = q.x - p.pos.x, dz = q.z - p.pos.z, l = Math.hypot(dx, dz), v = lewat.length > 1 ? 1.35 : Math.min(1.35, 0.4 + l * 4); k += dt; if (l < (lewat.length > 1 ? 0.2 : 0.05) || k > 4) { if (lewat.length > 1 && k <= 4) return void lewat.shift(); p.kendali = null; p.speed = 0; return mulaiRantai(); }
      p.pos.x += (dx / l) * Math.min(l, v * dt); p.pos.z += (dz / l) * Math.min(l, v * dt); p.pos.y = walkHeight(p.pos.x, p.pos.z); p.yaw += Math.atan2(Math.sin(arah(p.pos, q) - p.yaw), Math.cos(arah(p.pos, q) - p.yaw)) * Math.min(1, dt * 9); p.speed = v; p.pose = 'jalan'; p.sync(dt);
    };
  };
  const mulaiRantai = () => { tahap = 'rantai'; t = diam = 0; hud.prompt(null); gudang.angkat(1); berdiri(p, L.rantai.x, L.rantai.z, p.yaw); jongkok = 0; yawLalu = input.yaw; geser = 0; caraRantai(); };
  const kam = { pompa: [g3(-0.35, 0.95, 4.85), g3(-0.5, 0.5, 2.3), 40], pindah: [g3(-0.8, 1.05, 4.7), g3(-0.25, 0.5, 2.35), 42], rantai: [g3(-1.0, 0.62, 3.35), g3(-0.12, 0.27, 2.3), 38], jadi: [g3(-1.25, 0.42, 3.45), g3(-0.3, 0.33, 2.3), 40] } as const; let baru = true;
  return {
    bebas: false, get fov() { return kam[tahap][2]; },
    update(dt) {
      t += dt; const tahan = input.held('interaksi') || input.klik.tahan; if (tahap === 'rantai' || tahap === 'jadi') berdiri(p, L.rantai.x, L.rantai.z, p.yaw + Math.atan2(Math.sin(hadapRantai - p.yaw), Math.cos(hadapRantai - p.yaw)) * Math.min(1, dt * 8)); else if (tahap === 'pompa') berdiri(p, L.farel.x, L.farel.z, yaw);
      if (tahap === 'pompa') {
        const lalu = pompa.tarik, bunyi = pompa.langkah(dt, tahan && t > 0.35); tarik = pompa.tarik; tekan = Math.max(0, lalu - tarik) / Math.max(dt, 1e-3); hud.prompt(pompa.penuh ? null : tahan ? 'Lepas untuk menekan' : 'Tahan untuk menarik');
        if (bunyi === 'tarik') mainkan('langkah_rumput_jalan', { vol: 0.45, laju: 1.25 - 0.4 * pompa.keras }); if (bunyi === 'tekan' || bunyi === 'desis') mainkan('langkah_tanah_jalan', { vol: 0.5, laju: 0.95 - 0.35 * pompa.keras });
        if (bunyi === 'desis') { desis = 0.7; hud.toast('Pentilnya mendesis. Tarik sampai penuh.', 2.6); }
        desis = Math.max(0, desis - dt); angin.atur(desis > 0 ? 0.5 * Math.min(1, desis * 3) : Math.min(0.4, tekan * 0.14), desis > 0 ? 2.6 : 1.7 - 0.7 * pompa.keras); b.kempiskan(1 - pompa.keras);
        if (!pompa.penuh || tarik > 0) keras = 0; else if ((keras += dt) > 1) { angin.henti(); mulaiPindah(); }
      } else if (tahap === 'rantai') {
        const mentah = (Math.abs(input.yaw - yawLalu) / Math.max(dt, 1e-3)) * GESER; yawLalu = input.yaw; geser += (Math.min(mentah, 8) - geser) * (1 - Math.exp(-dt * 7)); if (geser < 0.05) geser = 0;
        const lepas = rantai.langkah(dt, Math.min(1, Math.abs(input.axis().x)), geser), maju = rantai.laju * dt; b.bengkel(maju, 1 - rantai.masuk);
        if (lepas) { sfx.guncang(0.35); mainkan('klik', { vol: 0.6, laju: 0.7 }); geser = 0; hud.toast('Kecepatan. Rantainya lepas lagi.', 2.4); diam = 0; } else if ((ketuk += maju) > 0.55) { ketuk = 0; mainkan('klik', { vol: 0.28, laju: 1.5 + rantai.masuk * 0.4 }); }
        diam = rantai.laju > 0.1 ? 0 : diam + dt; if (diam > 7) { diam = 0; caraRantai(); }
        if (rantai.terpasang) { tahap = 'jadi'; t = 0; b.bengkel(0, 0); gudang.putar(13); mainkan('klik', { vol: 0.7, laju: 1 }); sfx.bell(); }
      } else if (t > 1.9) return usai();
      jongkok += (1 - jongkok) * Math.min(1, dt * 6); naik += ((tahap === 'rantai' || tahap === 'jadi' ? 1 : 0) - naik) * Math.min(1, dt * 5);
    },
    akhir(dt) {
      const k = p.char; badan.fill(0);
      if (tahap === 'pompa') {
        const u = tarik; badan[N.dada] = 0.62 - 0.36 * u; badan[N.leher] = -0.12 + 0.1 * u; badan[N.jongkok] = 0.2 * (1 - u) + 0.02; badan[N.pinggul] = 0.05 * (1 - u); k.lakon(badan); gagang.position.copy(alas).y += GAGANG + TARIK * u; k.root.updateMatrixWorld(true);
        for (const n of ['L', 'R'] as const) { v.set(n === 'L' ? 0.085 : -0.085, 0.02, 0).applyAxisAngle(w.set(0, 1, 0), yaw).add(gagang.position); k.genggam(n); k.raih(n, v, 1); } k.ekspresi(pompa.keras > 0.6 && u < 0.5 ? 'kesal' : 'biasa', 0, 0, false);
      } else if (tahap !== 'pindah') {
        badan[N.jongkok] = jongkok; badan[N.dada] = 0.38 * jongkok + Math.sin(b.pedalKanan.position.z * 9) * 0.05; badan[N.leher] = 0.12; k.lakon(badan); k.root.updateMatrixWorld(true);
        if (tahap === 'rantai') { b.root.localToWorld(v.copy(b.pedalKanan.position)); k.genggam('R'); k.raih('R', v, naik); dudukan(-0.05, 0.36, 0.08, v); k.raih('L', v, naik * 0.9); } k.ekspresi(tahap === 'jadi' ? 'senang' : 'biasa', 0, 0, false);
      }
      dia.mood = tahap === 'jadi' ? 'senang' : 'biasa'; dia.lihat = tahap === 'jadi' ? 'Farel' : [roda.x, roda.y, roda.z]; dia.update(dt, -1, titik, true, wajah);
    },
    kamera(c, lihat, dt) {
      const [dari, ke] = kam[tahap], q = baru ? 1 : 1 - Math.exp(-dt * 3.4); baru = false; c.position.lerp(dari, q); lihat.lerp(ke, q); return true;
    },
    tutup() {
      angin.henti(); hud.prompt(null); p.terpaku = false; if (tahap === 'pindah') p.kendali = null; p.char.usaiEkspresi(); mbah.c.usaiEkspresi(); bersihkan(badanPompa, gagang, selang, lepas); Object.assign(mbah, { patuh: asal.patuh, dipegang: false, ke: undefined });
    },
  };
};

/** Kalimat selama belajar, supaya rekamannya dimuat lebih dulu. */
export const KATA_BELAJAR: [string, string][] = [['Rizky', 'Kayuh terus! Kalau pelan malah jatuh!'], ['Rizky', 'Awas selokan!']];
const [KAYUH, AWAS] = KATA_BELAJAR, SIMPAN = 'utangYanto.belajar', TEPI = -32.35, MENUNGGU: P2 = { x: -18.1, z: -32.3 }, B = PLACES.belajar;
const CARA: Record<Bagian, string> = { naik: 'Naik ke sepedamu', kayuh: 'Kayuh lurus sampai garis kapur', belok: 'Putar balik, ikuti garis kapurnya', rem: 'Rem, berhenti di kotak kapur' };
/** Pita kapur di atas jalan: garis finis, lengkungan putar balik, dan kotak berhenti. */
function kapurJalan() {
  const titik: number[] = [], pita = (q: P2[]) => { for (let i = 1; i < q.length; i++) { const [a, c] = [q[i - 1], q[i]], l = Math.hypot(c.x - a.x, c.z - a.z), n = Math.ceil(l / 0.3), nx = ((c.z - a.z) / l) * 0.04, nz = (-(c.x - a.x) / l) * 0.04, t = (k: number, s: number) => { const x = a.x + ((c.x - a.x) * k) / n + nx * s, z = a.z + ((c.z - a.z) * k) / n + nz * s; return [x, walkHeight(x, z) + 0.014, z]; };
    for (let k = 0; k < n; k++) titik.push(...t(k, 1), ...t(k + 1, 1), ...t(k + 1, -1), ...t(k, 1), ...t(k + 1, -1), ...t(k, -1)); } };
  const { garis: g, putar: q, kotak: o } = KAPUR; pita([{ x: g.x, z: g.z0 }, { x: g.x, z: g.z1 }]); pita(Array.from({ length: 15 }, (_, i) => ({ x: q.x + Math.sin((i / 14) * Math.PI) * q.r + 0.25, z: q.z - Math.cos((i / 14) * Math.PI) * q.r })));
  const e = q.z + q.r; pita([[0.35, -0.22], [0, 0], [0.35, 0.22]].map(([x, z]) => ({ x: q.x - 0.4 + x, z: e + z }))); pita([[o.x0, o.z0], [o.x1, o.z0], [o.x1, o.z1], [o.x0, o.z1], [o.x0, o.z0]].map(([x, z]) => ({ x, z })));
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(titik, 3)); const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xf4f1e6, transparent: true, opacity: 0.78, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); return m;
}

/** Naik, mengayuh lurus, memutar balik, lalu mengerem. Rizky berlari kecil di tepi gang. */
export const belajar: Buat = (d, usai) => {
  const { player: p, hud, input } = d, n = d.orang('Rizky') as Pejalan & { lari?: boolean; laju?: number }, asal = { ...LETAK.rizkyBelajar, patuh: n.patuh }, dia = new Pemeran('Rizky', n.c, n), kapur = kapurJalan(), sandal = new THREE.Vector3(), simpanan = d.s.pilih[SIMPAN] as Bagian;
  let b: Bagian = BAGIAN.includes(simpanan) ? simpanan : 'naik', jatuh = 0, terjatuh = false, pelan = 0, beres = 0, kini: [string, string] | null = null, kt = 0, lama = 0, jam = 20, ulang = 0, pernah = false; const terakhir = new Map<string, number>();
  d.scene.add(kapur); Object.assign(n, { patuh: true, dipegang: true, ke: undefined, duduk: undefined }); dia.lihat = 'Farel'; dia.mood = 'senang'; void suaraDialog.siap(KATA_BELAJAR.map((k) => k[1]));
  // sepedanya entah di mana, atau di dalam halaman: diantar ke gang, supaya latihannya selalu bisa dimulai
  const m = p.milik.root.position; if (!p.riding && (Math.hypot(m.x - B.x, m.z - B.z) > 14 || tepiMelati(m.x, m.z) > 0)) p.parkBike(TUNTUN.parkir.x, TUNTUN.parkir.z, TUNTUN.yaw);
  // Rizky ikut di tepi gang, hanya maju. Arah sepedanya tidak dilihat: Farel yang berbelok-belok membuatnya bolak-balik
  let ikut: number = asal.x, minggir: P2 | null = null, mt = 0; n.tepikan = (x, z) => { if (mt > 0) return; minggir = { x: n.x + x, z: n.z + z }; mt = 1.1; };
  const kata = (k: [string, string], jeda: number) => { if (kini || jam - (terakhir.get(k[1]) ?? -99) < jeda) return; terakhir.set(k[1], jam); kini = k; kt = 0; lama = bacaan(k[1]); hud.gumam(k[0], k[1], 30); };
  const ke = (q: P2) => { const l = Math.hypot(n.x - q.x, n.z - q.z); if (l < 0.45) { n.ke = undefined; return; } if (n.ke || l > 1.1) { n.ke = { x: q.x, z: q.z }; n.lari = l > 2; n.laju = n.lari ? 3.6 : 1.7; } };
  const bisaNaik = () => !p.riding && !p.aksi && Math.hypot(m.x - p.pos.x, m.z - p.pos.z) < 1.5; hud.toast(CARA[b], 4);
  return {
    bebas: true, get label() { return beres || p.riding ? null : bisaNaik() ? 'Naik sepeda' : null; }, get ajar() { return beres ? undefined : !p.riding ? 'naik' : b === 'rem' ? 'rem' : 'kayuh'; },
    update(dt) {
      jam += dt; if (Math.hypot(p.pos.x - B.x + 6, p.pos.z - B.z) > 42) return d.batal(); // pergi jauh: dilanjutkan nanti
      if (kini) { kt += dt; const sisa = suaraDialog.sisa(); if (sisa !== null) lama = Math.min(kt + sisa, suaraDialog.lama(bacaan(kini[1])) + 1); if (kt >= lama) { kini = null; hud.gumam(null); } }
      if (beres) { if (!n.ke) n.yaw = arah(n, p.pos); if ((beres += dt) > 1.9 && !kini && !p.aksi) usai(); return; }
      if (bisaNaik() && input.hit('interaksi')) p.naikTurun(p.milik);
      const roboh = p.aksi?.tahap === 'jatuh'; if (roboh && !terjatuh) { jatuh++; dia.main('kaget'); dia.mood = 'kaget'; kata(KAYUH, 5); } if (!roboh && terjatuh) { dia.mood = 'senang'; hud.toast(CARA[b], 3); } terjatuh = roboh;
      const naik = p.riding && !p.aksi && p.bike === p.milik; if (naik) {
        const { x, z } = p.pos; pelan = p.speed < 0.4 && b !== 'rem' ? pelan + dt : 0; if (pelan > 5) { pelan = 0; kata(KAYUH, 14); }
        if (p.speed > 0.8 && (diSelokan(x + Math.sin(p.yaw) * 1.1, z + Math.cos(p.yaw) * 1.1) || diSelokan(x, z - 0.55))) kata(AWAS, 12);
      }
      const q = lanjutBelajar(b, { x: p.pos.x, z: p.pos.z, yaw: p.yaw, laju: p.speed, naik }, jatuh, n);
      if (q === 'bisa') { beres = 0.01; d.s.pilih[SIMPAN] = 'selesai'; dia.main('sorak'); n.ke = undefined; sfx.win(); return; } if (q !== b) { b = q; ulang = 0; d.s.pilih[SIMPAN] = b; hud.toast(CARA[b], 4.5); if (b !== 'kayuh') dia.main('sorak'); }
      if ((ulang += dt) > 18) { ulang = 0; hud.toast(CARA[b], 4); }
      if (dia.klip === 'sorak' && ulang > 1.5) dia.main(null);
      if (naik && b !== 'rem') ikut = Math.max(ikut, jepit(p.pos.x - 1, asal.x, -16.7));
      if (mt > 0 && minggir) { mt -= dt; if (Math.hypot(n.x - minggir.x, n.z - minggir.z) > 0.12) { n.ke = { ...minggir }; n.lari = true; n.laju = 3; } else n.ke = undefined; } else if (b === 'rem') ke(MENUNGGU); else if (naik || pernah) ke({ x: ikut, z: TEPI }); else ke(asal); pernah ||= naik; if (!n.ke) n.yaw = arah(n, p.pos);
    },
    akhir(dt) {
      const keras = !kini ? -1 : suaraDialog.sisa() === null ? jepit(0.45 + 0.75 * Math.sin(kt * 17) * Math.sin(kt * 5.3), 0, 1) : suaraDialog.keras(); if (n.c.root.visible) dia.update(dt, keras, (q: Titik, v) => (typeof q === 'string' ? p.char.kepala(v) : v.set(...q)), true, sandal, !!n.ke);
    },
    tutup() { if (kini) hud.gumam(null); hud.prompt(null); kapur.removeFromParent(); kapur.geometry.dispose(); (kapur.material as THREE.Material).dispose(); n.c.usaiEkspresi(); Object.assign(n, { tepikan: undefined, patuh: asal.patuh, laju: 1.8, lari: false, dipegang: false, ke: undefined }); },
  };
};
